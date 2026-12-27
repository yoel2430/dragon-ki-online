import crypto from 'node:crypto';
import type { WebSocket } from 'ws';
import {
  calculateHitPowerGain,
  calculateMitigatedDamage,
  calculateResourceTick,
  clamp,
  distance3D,
  getEquippedSpecialStats,
  getStatUpgradeCost,
  recalculateDiscipleStats,
  recalculateStats,
  rollPlayerDamage,
} from '../src/shared/combatMath.ts';
import {
  ADVENTURE_CONSTANTS,
  AMULET_CATALOG,
  AMULET_DURATIONS,
  AMULET_MAGNET_RANGE,
  APPEARANCE_PALETTES,
  COMBAT_CONSTANTS,
  EXCURSION_CONSTANTS,
  HIDDEN_CHESTS,
  ITEM_CATALOG,
  MOB_TEMPLATES,
  QUEST_CHAIN,
  RACE_CONFIGS,
  RARITY_CONFIG,
  SENZU_LEVEL_TABLE,
  SENZU_MAX_LEVEL,
  SOCIAL_CONSTANTS,
  STAR_UPGRADE_TABLE,
  SUPER_BOSS_CONSTANTS,
  SUPER_BOSS_IDS,
  WISH_CATALOG,
  WORLD_EVENT_CONSTANTS,
  ZONES,
  ZONE_ORDER,
  getDiscipleSkillsForRace,
  getDiscipleXpToNext,
  getExcursionOddsForPhase,
  getGroundHeight,
  getSenzuHealAmounts,
  getSkillsForRace,
  hasActiveAmulet,
  isPlayerSkillUnlocked,
  rollEquipmentMeta,
} from '../src/shared/gameConfig.ts';
import {
  AI_OPTIMIZATION_CONSTANTS,
  LOOT_TABLE_CONFIG,
  MAIN_QUEST_CHAIN_26,
  REGIONAL_BOSS_MAP,
  REPEATABLE_BOUNTIES,
  SUB_ZONE_MAP,
} from '../src/shared/worldExpansion.ts';
import type {
  ActiveAmuletsMap,
  AmuletDurationKey,
  AmuletId,
  AppearanceConfig,
  ClanState,
  CombatActionRequest,
  CombatActionResponse,
  DailyActivitiesState,
  DamageEvent,
  DangerZoneEvent,
  DiscipleMode,
  DiscipleSlot,
  DiscipleState,
  DungeonState,
  EscortState,
  ExcursionRunState,
  ItemId,
  LootDrop,
  MobState,
  PartyState,
  PlayerState,
  RaceId,
  RemotePlayerSnapshot,
  SkillSlot,
  StatKey,
  TournamentRankEntry,
  TournamentState,
  TradeOffer,
  TradeSessionState,
  Vec3,
  WishId,
  WorldDragonBall,
  WorldEventId,
  WorldEventState,
  WsServerMessage,
  ZoneId,
} from '../src/shared/types.ts';

interface ClientSocket {
  ws: WebSocket;
  playerId: string | null;
  zoneId: ZoneId;
}

export class AuthoritativeGameServer {
  private players = new Map<string, PlayerState>();
  private mobsByZone = new Map<ZoneId, MobState[]>();
  private lootByZone = new Map<ZoneId, LootDrop[]>();
  private dragonBallsByZone = new Map<ZoneId, WorldDragonBall[]>();
  private bossDamageLedger = new Map<string, Map<string, number>>();
  private activeDangerZones: DangerZoneEvent[] = [];
  private sockets = new Set<ClientSocket>();
  private tickTimer: NodeJS.Timeout | null = null;
  private lastTickAt = Date.now();
  private mobBroadcastCounter = 0;
  private nextDragonBallWaveAt = 0;
  private nextBossSpecialAt = new Map<string, number>();
  private nextSuperBossAt = Date.now() + SUPER_BOSS_CONSTANTS.FIRST_SPAWN_DELAY_MS;
  private activeSuperBossId: string | null = null;
  private mobLastHitAt = new Map<string, number>();
  private clans = new Map<string, ClanState>();
  private parties = new Map<string, PartyState>();
  private tournaments = new Map<string, TournamentState>();
  private trades = new Map<string, TradeSessionState>();
  private nextTournamentBotAttackAt = new Map<string, number>();
  private dungeons = new Map<string, DungeonState>();
  private escorts = new Map<string, EscortState>();
  private activeWorldEvent: WorldEventState | null = null;
  private nextWorldEventAt = Date.now() + WORLD_EVENT_CONSTANTS.FIRST_EVENT_DELAY_MS;
  private lastWorldEventId: WorldEventId | null = null;

  constructor() {
    this.initZones();
    this.spawnDragonBallWave(false);
    this.seedDefaultClan();
  }

  private seedDefaultClan(): void {
    const id = 'clan_guerreros_z';
    this.clans.set(id, {
      id,
      name: 'Guerreros Z',
      tag: 'GZ',
      leaderId: 'npc_roshi',
      leaderName: 'Maestro Roshi',
      level: 1,
      donations: 10000,
      members: [
        {
          id: 'npc_roshi',
          name: 'Maestro Roshi',
          race: 'terricola',
          powerLevel: 1200,
          role: 'leader',
        },
      ],
      chatLog: [
        {
          id: 'msg_welcome',
          sender: 'Maestro Roshi',
          text: '¡Bienvenidos al Clan Guerreros Z! Usa /c para hablar con tus aliados.',
          at: Date.now(),
        },
      ],
      defBonusPct: 6,
      kiRegenBonusPct: 8,
    });
  }

  private createDefaultDisciple(
    zoneId: ZoneId,
    spawn: Vec3,
    masterRace: RaceId,
    saved?: Partial<DiscipleState>,
  ): DiscipleState {
    const race: RaceId =
      saved?.race && saved.race in RACE_CONFIGS ? saved.race : masterRace;
    const cfg = RACE_CONFIGS[race];
    const gy = getGroundHeight(spawn.x + 3, spawn.z, zoneId);
    const disciple: DiscipleState = {
      unlocked: Boolean(saved?.unlocked),
      name: (saved?.name ?? 'Aprendiz Z').trim().slice(0, 18) || 'Aprendiz Z',
      race,
      powerLevel: Math.max(50, Math.round(saved?.powerLevel ?? 65)),
      potentialPoints: Math.max(0, Math.round(saved?.potentialPoints ?? 4)),
      stats: {
        hp: Math.round(cfg.baseStats.maxHp * 0.72),
        maxHp: Math.round(cfg.baseStats.maxHp * 0.72),
        ki: Math.round(cfg.baseStats.maxKi * 0.72),
        maxKi: Math.round(cfg.baseStats.maxKi * 0.72),
        attack: Math.round(cfg.baseStats.attack * 0.72),
        defense: Math.round(cfg.baseStats.defense * 0.72),
        critChance: cfg.baseStats.critChance,
        critMultiplier: cfg.baseStats.critMultiplier,
      },
      upgrades: {
        maxHp: clamp(Math.round(saved?.upgrades?.maxHp ?? 0), 0, 80),
        maxKi: clamp(Math.round(saved?.upgrades?.maxKi ?? 0), 0, 80),
        attack: clamp(Math.round(saved?.upgrades?.attack ?? 0), 0, 80),
        defense: clamp(Math.round(saved?.upgrades?.defense ?? 0), 0, 80),
        critChance: clamp(Math.round(saved?.upgrades?.critChance ?? 0), 0, 40),
      },
      equipped: {
        armor:
          saved?.equipped?.armor && saved.equipped.armor in ITEM_CATALOG
            ? saved.equipped.armor
            : undefined,
        pants:
          saved?.equipped?.pants && saved.equipped.pants in ITEM_CATALOG
            ? saved.equipped.pants
            : undefined,
        boots:
          saved?.equipped?.boots && saved.equipped.boots in ITEM_CATALOG
            ? saved.equipped.boots
            : undefined,
        gloves:
          saved?.equipped?.gloves && saved.equipped.gloves in ITEM_CATALOG
            ? saved.equipped.gloves
            : undefined,
        radar:
          saved?.equipped?.radar && saved.equipped.radar in ITEM_CATALOG
            ? saved.equipped.radar
            : undefined,
      },
      mode:
        saved?.mode && ['follow', 'protect', 'attack', 'home'].includes(saved.mode)
          ? saved.mode
          : 'protect',
      position: { x: spawn.x + 3.2, y: gy, z: spawn.z + 0.8 },
      rotationY: Math.PI,
      alive: Boolean(saved?.unlocked),
      respawnAt: 0,
      lastAttackAt: 0,
      hitFlashUntil: 0,
      kills: Math.max(0, Math.round(saved?.kills ?? 0)),
      xp: Math.max(0, Math.round(saved?.xp ?? 0)),
      xpToNext: Math.max(
        30,
        Math.round(
          saved?.xpToNext ??
            getDiscipleXpToNext(
              (saved?.upgrades?.maxHp ?? 0) +
                (saved?.upgrades?.maxKi ?? 0) +
                (saved?.upgrades?.attack ?? 0) +
                (saved?.upgrades?.defense ?? 0) +
                (saved?.upgrades?.critChance ?? 0),
            ),
        ),
      ),
      autoUpgradesCount: Math.max(0, Math.round(saved?.autoUpgradesCount ?? 0)),
      lastAutoUpgrade: saved?.lastAutoUpgrade ? { ...saved.lastAutoUpgrade } : undefined,
      totalXp: Math.max(0, Math.round(saved?.totalXp ?? 0)),
      unlockedSkills: saved?.unlockedSkills ? [...saved.unlockedSkills] : [],
      skillCooldowns: saved?.skillCooldowns ? { ...saved.skillCooldowns } : {},
      lastSkillUsed: saved?.lastSkillUsed ? { ...saved.lastSkillUsed } : undefined,
    };
    recalculateDiscipleStats(disciple);
    disciple.stats.hp = disciple.stats.maxHp;
    disciple.stats.ki = disciple.stats.maxKi;
    return disciple;
  }

  private sanitizeAppearance(race: RaceId, input?: Partial<AppearanceConfig>): AppearanceConfig {
    const pal = APPEARANCE_PALETTES[race];
    return {
      skinIndex: clamp(Math.round(input?.skinIndex ?? 0), 0, pal.skins.length - 1),
      hairColorIndex: clamp(Math.round(input?.hairColorIndex ?? 0), 0, pal.hairs.length - 1),
      outfitIndex: clamp(Math.round(input?.outfitIndex ?? 0), 0, pal.outfits.length - 1),
    };
  }

  private initZones(): void {
    for (const zoneId of ZONE_ORDER) {
      const zone = ZONES[zoneId];
      const mobs: MobState[] = zone.mobSpawns.map((spawn, idx) => {
        const tpl = MOB_TEMPLATES[spawn.templateId];
        const groundY = getGroundHeight(spawn.position.x, spawn.position.z, zoneId);
        return {
          instanceId: `${zoneId}_${spawn.templateId}_${idx}`,
          templateId: tpl.id,
          zoneId,
          name: tpl.name,
          archetype: tpl.archetype,
          position: { x: spawn.position.x, y: groundY, z: spawn.position.z },
          spawnPos: { x: spawn.position.x, y: groundY, z: spawn.position.z },
          patrolTarget: { x: spawn.position.x, y: groundY, z: spawn.position.z },
          rotationY: 0,
          hp: tpl.maxHp,
          maxHp: tpl.maxHp,
          attack: tpl.attack,
          defense: tpl.defense,
          alive: true,
          respawnAt: 0,
          targetPlayerId: null,
          aiState: 'patrol',
          windupUntil: 0,
          stunnedUntil: 0,
          nextAttackAt: 0,
          scale: tpl.scale,
          primaryColor: tpl.primaryColor,
          accentColor: tpl.accentColor,
          hitFlashUntil: 0,
        };
      });
      this.mobsByZone.set(zoneId, mobs);
      this.lootByZone.set(zoneId, []);
      this.dragonBallsByZone.set(zoneId, []);
    }
  }

  private spawnDragonBallWave(announce = true): void {
    const spots: Array<{ zoneId: ZoneId; x: number; z: number }> = [
      { zoneId: 'pueblo_aru', x: 26, z: 2 },
      { zoneId: 'pueblo_aru', x: -24, z: -8 },
      { zoneId: 'montana_paozu', x: 28, z: 18 },
      { zoneId: 'planeta_namek', x: 28, z: 24 },
      { zoneId: 'planeta_namek', x: -26, z: -12 },
      { zoneId: 'planeta_yardrat', x: 22, z: 16 },
      { zoneId: 'yermo_guerreros', x: -24, z: 18 },
    ];
    for (const z of ZONE_ORDER) this.dragonBallsByZone.set(z, []);
    // Rebalanceado: cada esfera tiene 45% de manifestarse por oleada (mínimo 2 por oleada)
    const spawnedStars: number[] = [];
    const candidateStars = [1, 2, 3, 4, 5, 6, 7].sort(() => Math.random() - 0.5);
    for (const star of candidateStars) {
      if (
        Math.random() < EXCURSION_CONSTANTS.DRAGON_BALL_WORLD_SPAWN_CHANCE ||
        spawnedStars.length < EXCURSION_CONSTANTS.DRAGON_BALL_WORLD_MIN_SPAWN
      ) {
        spawnedStars.push(star);
      }
    }
    for (const star of spawnedStars) {
      const s = spots[star - 1];
      const jitterX = (Math.random() - 0.5) * 6;
      const jitterZ = (Math.random() - 0.5) * 6;
      const px = s.x + jitterX;
      const pz = s.z + jitterZ;
      const gy = getGroundHeight(px, pz, s.zoneId);
      const list = this.dragonBallsByZone.get(s.zoneId) ?? [];
      list.push({
        id: `db_${star}_${Date.now()}`,
        star,
        zoneId: s.zoneId,
        position: { x: px, y: gy + 0.9, z: pz },
      });
      this.dragonBallsByZone.set(s.zoneId, list);
    }
    this.nextDragonBallWaveAt = Date.now() + COMBAT_CONSTANTS.DRAGON_BALL_RESPAWN_MS;
    for (const z of ZONE_ORDER) {
      this.broadcastToZone(z, {
        type: 'dragon_balls_updated',
        dragonBalls: this.getZoneDragonBalls(z),
      });
    }
    if (announce) {
      this.broadcastGlobal({
        type: 'global_announcement',
        message: '¡Las 7 Esferas del Dragón han reaparecido en los planetas!',
        tone: 'dragon',
      });
    }
  }

  start(): void {
    if (this.tickTimer) return;
    this.lastTickAt = Date.now();
    // 10 Hz authoritative simulation loop for mobs, respawn, resource drain, and regen
    this.tickTimer = setInterval(() => this.tick(), 100);
  }

  stop(): void {
    if (this.tickTimer) {
      clearInterval(this.tickTimer);
      this.tickTimer = null;
    }
  }

  registerSocket(ws: WebSocket): ClientSocket {
    const client: ClientSocket = { ws, playerId: null, zoneId: 'pueblo_aru' };
    this.sockets.add(client);
    return client;
  }

  unregisterSocket(client: ClientSocket): void {
    this.sockets.delete(client);
    if (client.playerId) {
      this.broadcastToZone(
        client.zoneId,
        { type: 'player_left', playerId: client.playerId },
        client.playerId,
      );
    }
  }

  handleWsJoin(client: ClientSocket, playerId: string, zoneId: ZoneId): void {
    const player = this.players.get(playerId);
    if (!player) return;
    const oldZone = client.zoneId;
    if (oldZone !== zoneId) {
      this.broadcastToZone(
        oldZone,
        { type: 'player_left', playerId },
        playerId,
      );
    }
    client.playerId = playerId;
    client.zoneId = player.zoneId;

    this.sendToClient(client, {
      type: 'zone_state',
      zoneId: player.zoneId,
      mobs: this.getZoneMobs(player.zoneId, playerId),
      loot: this.getZoneLoot(player.zoneId, playerId),
      dragonBalls: this.getZoneDragonBalls(player.zoneId),
      players: player.zoneId === 'excursion_dimensional' ? [] : this.getZoneRemotePlayers(player.zoneId, playerId),
    });

    this.broadcastToZone(
      player.zoneId,
      { type: 'player_updated', player: this.toSnapshot(player) },
      playerId,
    );
    this.sendToClient(client, {
      type: 'world_event_updated',
      event: this.getActiveWorldEvent(),
    });
  }

  handleWsMove(
    client: ClientSocket,
    playerId: string,
    pos: Vec3,
    rotationY: number,
    isFlying: boolean,
    isCharging: boolean,
  ): void {
    const player = this.players.get(playerId);
    if (!player || player.isDead) return;

    const zone = ZONES[player.zoneId];
    // Anti-cheat: clamp max speed/distance delta & map bounds
    const maxStep = 14 * (player.transformed ? player.transformation.speedMultiplier : 1);
    const dist = distance3D(player.position, pos);
    if (dist <= maxStep) {
      const groundY = getGroundHeight(pos.x, pos.z, player.zoneId);
      const r = Math.hypot(pos.x, pos.z);
      let nx = pos.x;
      let nz = pos.z;
      if (r > zone.radius - 3) {
        const s = (zone.radius - 3) / r;
        nx *= s;
        nz *= s;
      }
      const allowFly = isFlying && player.stats.ki > 1;
      const ny = allowFly ? clamp(pos.y, groundY, groundY + 34) : clamp(pos.y, groundY, groundY + 14);
      player.position = { x: nx, y: ny, z: nz };
      player.isFlying = allowFly;
    }

    player.rotationY = Number.isFinite(rotationY) ? rotationY : player.rotationY;
    player.isCharging = Boolean(isCharging) && !player.isFlying;

    this.broadcastToZone(
      player.zoneId,
      { type: 'player_updated', player: this.toSnapshot(player) },
      playerId,
    );
  }

  createOrLoadCharacter(input: {
    playerId?: string;
    name?: string;
    race?: RaceId;
    savedState?: Partial<PlayerState>;
  }): {
    player: PlayerState;
    mobs: MobState[];
    loot: LootDrop[];
    dragonBalls: WorldDragonBall[];
    players: RemotePlayerSnapshot[];
  } {
    const race: RaceId =
      input.race && input.race in RACE_CONFIGS ? input.race : 'saiyan';
    const existing = input.playerId ? this.players.get(input.playerId) : undefined;
    if (existing) {
      return {
        player: this.clonePlayer(existing),
        mobs: this.getZoneMobs(existing.zoneId),
        loot: this.getZoneLoot(existing.zoneId),
        dragonBalls: this.getZoneDragonBalls(existing.zoneId),
        players: this.getZoneRemotePlayers(existing.zoneId, existing.id),
      };
    }

    const cfg = RACE_CONFIGS[race];
    const id = input.playerId?.trim() || `p_${crypto.randomBytes(6).toString('hex')}`;
    const safeName = (input.name ?? 'Guerrero Z').trim().slice(0, 18) || 'Guerrero Z';
    const zoneId: ZoneId =
      input.savedState?.zoneId && input.savedState.zoneId in ZONES
        ? input.savedState.zoneId
        : 'pueblo_aru';
    const spawn = ZONES[zoneId].spawnPoint;
    const groundY = getGroundHeight(spawn.x, spawn.z, zoneId);

    const player: PlayerState = {
      id,
      name: safeName,
      race,
      powerLevel: Math.max(
        COMBAT_CONSTANTS.STARTER_POWER_LEVEL,
        Math.min(999_999, Math.round(input.savedState?.powerLevel ?? COMBAT_CONSTANTS.STARTER_POWER_LEVEL)),
      ),
      totalXp: Math.max(0, Math.round(input.savedState?.totalXp ?? 0)),
      unlockedSkills: Array.isArray(input.savedState?.unlockedSkills)
        ? [...input.savedState.unlockedSkills]
        : [],
      potentialPoints: Math.max(
        0,
        Math.min(500, Math.round(input.savedState?.potentialPoints ?? COMBAT_CONSTANTS.STARTER_POTENTIAL_POINTS)),
      ),
      zeni: Math.max(0, Math.round(input.savedState?.zeni ?? 100)),
      stats: { ...cfg.baseStats },
      upgrades: {
        maxHp: clamp(Math.round(input.savedState?.upgrades?.maxHp ?? 0), 0, 80),
        maxKi: clamp(Math.round(input.savedState?.upgrades?.maxKi ?? 0), 0, 80),
        attack: clamp(Math.round(input.savedState?.upgrades?.attack ?? 0), 0, 80),
        defense: clamp(Math.round(input.savedState?.upgrades?.defense ?? 0), 0, 80),
        critChance: clamp(Math.round(input.savedState?.upgrades?.critChance ?? 0), 0, 40),
      },
      zoneId,
      position: { x: spawn.x, y: groundY, z: spawn.z },
      rotationY: Math.PI,
      isFlying: false,
      isCharging: false,
      transformed: false,
      transformation: {
        active: false,
        name: cfg.transformation.name,
        damageMultiplier: cfg.transformation.damageMultiplier,
        speedMultiplier: cfg.transformation.speedMultiplier,
        kiDrainPerSec: cfg.transformation.kiDrainPerSec,
        auraColor: cfg.transformation.auraColor,
        hairColor: cfg.transformation.hairColor,
        lightning: cfg.transformation.lightning,
      },
      inventory: [
        { id: 'senzu', name: 'Semilla del Ermitaño', count: 5 },
        { id: 'capsula_ki', name: 'Cápsula de Ki', count: 3 },
        { id: 'esfera_fragmento', name: 'Fragmento de Esfera', count: 0 },
      ],
      equipped: {
        armor:
          input.savedState?.equipped?.armor && input.savedState.equipped.armor in ITEM_CATALOG
            ? input.savedState.equipped.armor
            : undefined,
        pants:
          input.savedState?.equipped?.pants && input.savedState.equipped.pants in ITEM_CATALOG
            ? input.savedState.equipped.pants
            : undefined,
        boots:
          input.savedState?.equipped?.boots && input.savedState.equipped.boots in ITEM_CATALOG
            ? input.savedState.equipped.boots
            : undefined,
        gloves:
          input.savedState?.equipped?.gloves && input.savedState.equipped.gloves in ITEM_CATALOG
            ? input.savedState.equipped.gloves
            : undefined,
        radar:
          input.savedState?.equipped?.radar && input.savedState.equipped.radar in ITEM_CATALOG
            ? input.savedState.equipped.radar
            : undefined,
        accessory:
          input.savedState?.equipped?.accessory &&
          input.savedState.equipped.accessory in ITEM_CATALOG
            ? input.savedState.equipped.accessory
            : undefined,
      },
      equipmentMeta: input.savedState?.equipmentMeta
        ? JSON.parse(JSON.stringify(input.savedState.equipmentMeta))
        : {},
      dailyActivities: this.ensureDailyActivities(input.savedState?.dailyActivities),
      senzuLevel: clamp(Math.round(input.savedState?.senzuLevel ?? 1), 1, SENZU_MAX_LEVEL),
      activeAmulets: this.sanitizeActiveAmulets(input.savedState?.activeAmulets),
      currentSubZoneId:
        typeof input.savedState?.currentSubZoneId === 'string' &&
        input.savedState.currentSubZoneId in SUB_ZONE_MAP
          ? input.savedState.currentSubZoneId
          : 'aldea_aru',
      storyQuestIndex: clamp(
        Math.round(input.savedState?.storyQuestIndex ?? 0),
        0,
        MAIN_QUEST_CHAIN_26.length,
      ),
      unlockedRegions: Array.isArray(input.savedState?.unlockedRegions)
        ? [...new Set(['tierra', ...input.savedState.unlockedRegions])]
        : ['tierra'],
      defeatedRegionalBosses: Array.isArray(input.savedState?.defeatedRegionalBosses)
        ? [...new Set(input.savedState.defeatedRegionalBosses)]
        : [],
      dragonBalls: Array.isArray(input.savedState?.dragonBalls)
        ? [...new Set(input.savedState.dragonBalls.filter((s) => s >= 1 && s <= 7))]
        : [],
      hasShenlongPower: Boolean(input.savedState?.hasShenlongPower),
      questIndex: clamp(Math.round(input.savedState?.questIndex ?? 0), 0, QUEST_CHAIN.length),
      questProgress: Math.max(0, Math.round(input.savedState?.questProgress ?? 0)),
      questReadyToTurnIn: Boolean(input.savedState?.questReadyToTurnIn ?? false),
      cooldowns: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
      meleeComboStep: 0,
      lastMeleeAt: 0,
      kills: Math.max(0, Math.round(input.savedState?.kills ?? 0)),
      dragonBallsCollected: Math.max(0, Math.round(input.savedState?.dragonBallsCollected ?? 0)),
      appearance: this.sanitizeAppearance(race, input.savedState?.appearance),
      disciple: this.createDefaultDisciple(zoneId, spawn, race, input.savedState?.disciple),
      fusion: {
        active: false,
        kind: 'none',
        fusionName: '',
        endsAt: 0,
        cooldownUntil: 0,
        bonusDamageMult: 1,
      },
      clanId:
        typeof input.savedState?.clanId === 'string' && this.clans.has(input.savedState.clanId)
          ? input.savedState.clanId
          : null,
      clanTag:
        typeof input.savedState?.clanId === 'string' && this.clans.has(input.savedState.clanId)
          ? (this.clans.get(input.savedState.clanId)?.tag ?? null)
          : null,
      partyId: null,
      isTrading: false,
      tournamentPoints: Math.max(0, Math.round(input.savedState?.tournamentPoints ?? 0)),
      tournamentWins: Math.max(0, Math.round(input.savedState?.tournamentWins ?? 0)),
      tournamentActive: false,
      isDead: false,
      respawnAt: 0,
    };

    if (input.savedState?.inventory) {
      for (const saved of input.savedState.inventory) {
        if (!(saved.id in ITEM_CATALOG) || !Number.isFinite(saved.count)) continue;
        const target = player.inventory.find((i) => i.id === saved.id);
        if (target) {
          target.count = clamp(Math.round(saved.count), 0, 999);
        } else if (saved.count > 0) {
          player.inventory.push({
            id: saved.id,
            name: ITEM_CATALOG[saved.id].name,
            count: clamp(Math.round(saved.count), 0, 999),
          });
        }
      }
    }

    recalculateStats(player);
    player.stats.hp = player.stats.maxHp;
    player.stats.ki = player.stats.maxKi;
    this.checkPlayerSkillUnlocks(player, Date.now(), false);
    this.checkQuestAutoProgress(player);
    this.players.set(id, player);

    return {
      player: this.clonePlayer(player),
      mobs: this.getZoneMobs(player.zoneId),
      loot: this.getZoneLoot(player.zoneId),
      dragonBalls: this.getZoneDragonBalls(player.zoneId),
      players: this.getZoneRemotePlayers(player.zoneId, id),
    };
  }

  getPlayer(playerId: string): PlayerState | undefined {
    const p = this.players.get(playerId);
    return p ? this.clonePlayer(p) : undefined;
  }

  getZoneMobs(zoneId: ZoneId, viewerId?: string): MobState[] {
    const raw = this.mobsByZone.get(zoneId) ?? [];
    const list =
      zoneId === 'excursion_dimensional'
        ? viewerId
          ? raw.filter((m) => m.excursionOwnerId === viewerId)
          : []
        : raw;
    return list.map((m) => ({
      ...m,
      position: { ...m.position },
      spawnPos: { ...m.spawnPos },
      patrolTarget: { ...m.patrolTarget },
    }));
  }

  getZoneLoot(zoneId: ZoneId, viewerId?: string): LootDrop[] {
    const raw = this.lootByZone.get(zoneId) ?? [];
    const list =
      zoneId === 'excursion_dimensional'
        ? viewerId
          ? raw.filter((l) => l.excursionOwnerId === viewerId)
          : []
        : raw;
    return list.map((l) => ({
      ...l,
      position: { ...l.position },
    }));
  }

  getZoneDragonBalls(zoneId: ZoneId): WorldDragonBall[] {
    return (this.dragonBallsByZone.get(zoneId) ?? []).map((b) => ({
      ...b,
      position: { ...b.position },
    }));
  }

  private getZoneRemotePlayers(zoneId: ZoneId, excludeId: string): RemotePlayerSnapshot[] {
    const list: RemotePlayerSnapshot[] = [];
    for (const p of this.players.values()) {
      if (p.zoneId === zoneId && p.id !== excludeId) {
        list.push(this.toSnapshot(p));
      }
    }
    return list;
  }

  private toSnapshot(p: PlayerState): RemotePlayerSnapshot {
    return {
      id: p.id,
      name: p.name,
      race: p.race,
      powerLevel: p.powerLevel,
      zoneId: p.zoneId,
      position: { ...p.position },
      rotationY: p.rotationY,
      isFlying: p.isFlying,
      isCharging: p.isCharging,
      transformed: p.transformed,
      hasShenlongPower: p.hasShenlongPower,
      appearance: { ...p.appearance },
      clanTag: p.clanTag,
      fusionActive: p.fusion.active,
      equippedArmorId: p.equipped.armor,
      equippedArmorRarity: p.equipped.armor ? p.equipmentMeta?.[p.equipped.armor]?.rarity : undefined,
      disciple: {
        name: p.disciple.name,
        race: p.disciple.race,
        position: { ...p.disciple.position },
        rotationY: p.disciple.rotationY,
        alive: Boolean(p.disciple.unlocked) && p.disciple.alive,
        mode: p.disciple.mode,
      },
    };
  }

  private clonePlayer(p: PlayerState): PlayerState {
    return {
      ...p,
      isDead: Boolean(p.isDead),
      respawnAt: Math.max(0, p.respawnAt ?? 0),
      totalXp: Math.max(0, Math.round(p.totalXp ?? 0)),
      unlockedSkills: p.unlockedSkills ? [...p.unlockedSkills] : [],
      stats: { ...p.stats },
      upgrades: { ...p.upgrades },
      position: { ...p.position },
      transformation: { ...p.transformation },
      cooldowns: { ...p.cooldowns },
      equipped: { ...p.equipped },
      equipmentMeta: p.equipmentMeta
        ? Object.fromEntries(
            Object.entries(p.equipmentMeta).map(([k, v]) => [
              k,
              v ? { ...v, subStats: { ...v.subStats } } : undefined,
            ]),
          )
        : {},
      dailyActivities: p.dailyActivities
        ? {
            ...p.dailyActivities,
            openedChests: { ...p.dailyActivities.openedChests },
          }
        : this.ensureDailyActivities(),
      senzuLevel: clamp(Math.round(p.senzuLevel ?? 1), 1, SENZU_MAX_LEVEL),
      activeAmulets: p.activeAmulets ? { ...p.activeAmulets } : {},
      currentSubZoneId: p.currentSubZoneId ?? 'aldea_aru',
      storyQuestIndex: clamp(Math.round(p.storyQuestIndex ?? 0), 0, MAIN_QUEST_CHAIN_26.length),
      unlockedRegions: p.unlockedRegions ? [...p.unlockedRegions] : ['tierra'],
      defeatedRegionalBosses: p.defeatedRegionalBosses ? [...p.defeatedRegionalBosses] : [],
      excursion: p.excursion
        ? {
            ...p.excursion,
            returnPos: { ...p.excursion.returnPos },
            dropsEarned: [...p.excursion.dropsEarned],
          }
        : null,
      bestExcursionPhase: Math.max(0, Math.round(p.bestExcursionPhase ?? 0)),
      dragonBalls: [...p.dragonBalls],
      inventory: p.inventory.map((i) => ({ ...i })),
      appearance: { ...p.appearance },
      disciple: {
        ...p.disciple,
        unlocked: Boolean(p.disciple.unlocked),
        stats: { ...p.disciple.stats },
        upgrades: { ...p.disciple.upgrades },
        equipped: { ...p.disciple.equipped },
        position: { ...p.disciple.position },
        lastAutoUpgrade: p.disciple.lastAutoUpgrade
          ? { ...p.disciple.lastAutoUpgrade }
          : undefined,
        totalXp: Math.max(0, Math.round(p.disciple.totalXp ?? 0)),
        unlockedSkills: p.disciple.unlockedSkills ? [...p.disciple.unlockedSkills] : [],
        skillCooldowns: p.disciple.skillCooldowns ? { ...p.disciple.skillCooldowns } : {},
        lastSkillUsed: p.disciple.lastSkillUsed ? { ...p.disciple.lastSkillUsed } : undefined,
      },
      fusion: { ...p.fusion },
    };
  }

  /**
   * Authoritative stat upgrade handler (validates Potential Points on server).
   */
  upgradeStat(
    playerId: string,
    stat: StatKey,
  ): { ok: boolean; reason?: string; player?: PlayerState } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, reason: 'Jugador no encontrado.' };

    const validStats: StatKey[] = ['maxHp', 'maxKi', 'attack', 'defense', 'critChance'];
    if (!validStats.includes(stat)) {
      return { ok: false, reason: 'Estadística inválida.' };
    }

    if (stat === 'critChance' && player.stats.critChance >= COMBAT_CONSTANTS.MAX_CRIT_CHANCE) {
      return { ok: false, reason: 'Probabilidad de crítico al máximo.' };
    }

    const cost = getStatUpgradeCost(player.race, stat, player.upgrades[stat]);
    if (player.potentialPoints < cost) {
      return { ok: false, reason: `Necesitas ${cost} Puntos de Potencial.` };
    }

    player.potentialPoints -= cost;
    player.upgrades[stat] += 1;
    recalculateStats(player);

    // Slight bonus PL when training stats directly
    player.powerLevel += 12;
    this.checkPlayerSkillUnlocks(player, Date.now(), true);
    this.checkQuestAutoProgress(player);

    return { ok: true, player: this.clonePlayer(player) };
  }

  /**
   * Authoritative combat action processor:
   * Validates cooldowns, KI consumption, distance ranges, damage mitigation, crit rolls,
   * Power Level growth, mob kills, quest progress, and loot drops on the server.
   */
  processCombatAction(req: CombatActionRequest): CombatActionResponse {
    const player = this.players.get(req.playerId);
    if (!player) {
      return {
        ok: false,
        reason: 'Sesión inválida.',
        player: null as unknown as PlayerState,
        damageEvents: [],
        lootSpawned: [],
        powerLevelGained: 0,
        potentialGained: 0,
      };
    }

    const now = Date.now();
    // Sync approximate position safely (capped against teleport hacks)
    if (req.playerPos && Number.isFinite(req.playerPos.x)) {
      const dist = distance3D(player.position, req.playerPos);
      if (dist < 18) {
        player.position = { ...req.playerPos };
      }
    }

    const baseFail = (reason: string): CombatActionResponse => ({
      ok: false,
      reason,
      player: this.clonePlayer(player),
      damageEvents: [],
      lootSpawned: [],
      powerLevelGained: 0,
      potentialGained: 0,
    });

    if (player.isDead && now < (player.respawnAt ?? 0)) {
      const rem = Math.max(1, Math.ceil(((player.respawnAt ?? now) - now) / 1000));
      return baseFail(`Has caído en combate. Revivirás en Aldea Aru en ${rem}s.`);
    }

    // Item use: Senzu Bean
    if (req.action === 'use_senzu') {
      if (player.isTrading) return baseFail('No puedes usar ítems mientras comercias.');
      if (player.tournamentActive) return baseFail('Consumibles prohibidos en el Torneo PvP.');
      const senzu = player.inventory.find((i) => i.id === 'senzu');
      if (!senzu || senzu.count <= 0) return baseFail('No tienes Semillas del Ermitaño.');
      senzu.count -= 1;
      const heal = getSenzuHealAmounts(player.senzuLevel, player.stats.maxHp, player.stats.maxKi);
      player.stats.hp = Math.min(player.stats.maxHp, player.stats.hp + heal.hp);
      player.stats.ki = Math.min(player.stats.maxKi, player.stats.ki + heal.ki);
      const healEvents: DamageEvent[] = [
        {
          sourceId: player.id,
          targetId: player.id,
          targetKind: 'player',
          rawDamage: heal.hp,
          mitigatedDamage: heal.hp,
          isCrit: false,
          label: `SEMILLA Nv.${heal.level} +${heal.hp.toLocaleString('es-ES')} HP/KI`,
          position: { ...player.position, y: player.position.y + 2.4 },
          color: '#4ade80',
          timestamp: now,
        },
      ];
      // Fase 16: Also heals the summoned Discípulo (Đệ Tử) simultaneously (only if alive — cannot bypass 1-min death cooldown)
      if (
        player.disciple &&
        player.disciple.unlocked &&
        player.disciple.alive &&
        player.disciple.mode !== 'home'
      ) {
        const dHeal = getSenzuHealAmounts(
          player.senzuLevel,
          player.disciple.stats.maxHp,
          player.disciple.stats.maxKi,
        );
        player.disciple.stats.hp = Math.min(
          player.disciple.stats.maxHp,
          player.disciple.stats.hp + dHeal.hp,
        );
        player.disciple.stats.ki = Math.min(
          player.disciple.stats.maxKi,
          player.disciple.stats.ki + dHeal.ki,
        );
        healEvents.push({
          sourceId: player.id,
          targetId: `${player.id}_disciple`,
          targetKind: 'player',
          rawDamage: dHeal.hp,
          mitigatedDamage: dHeal.hp,
          isCrit: false,
          label: `ĐỆ TỬ +${dHeal.hp.toLocaleString('es-ES')}`,
          position: { ...player.disciple.position, y: player.disciple.position.y + 2.1 },
          color: '#86efac',
          timestamp: now,
        });
      }
      return {
        ok: true,
        player: this.clonePlayer(player),
        damageEvents: healEvents,
        lootSpawned: [],
        powerLevelGained: 0,
        potentialGained: 0,
        vfx: 'heal',
        vfxOrigin: { ...player.position },
        vfxTarget: { ...player.position },
        vfxColor: '#4ade80',
      };
    }

    if (req.action === 'use_capsule') {
      if (player.isTrading) return baseFail('No puedes usar ítems mientras comercias.');
      if (player.tournamentActive) return baseFail('Consumibles prohibidos en el Torneo PvP.');
      const cap = player.inventory.find((i) => i.id === 'capsula_ki');
      if (!cap || cap.count <= 0) return baseFail('No tienes Cápsulas de Ki.');
      cap.count -= 1;
      const healKi = Math.round(player.stats.maxKi * COMBAT_CONSTANTS.CAPSULE_KI_PERCENT);
      player.stats.ki = Math.min(player.stats.maxKi, player.stats.ki + healKi);
      return {
        ok: true,
        player: this.clonePlayer(player),
        damageEvents: [
          {
            sourceId: player.id,
            targetId: player.id,
            targetKind: 'player',
            rawDamage: healKi,
            mitigatedDamage: healKi,
            isCrit: false,
            label: `+${healKi} KI`,
            position: { ...player.position, y: player.position.y + 2.4 },
            color: '#38bdf8',
            timestamp: now,
          },
        ],
        lootSpawned: [],
        powerLevelGained: 0,
        potentialGained: 0,
        vfx: 'heal',
        vfxOrigin: { ...player.position },
        vfxTarget: { ...player.position },
        vfxColor: '#38bdf8',
      };
    }

    const rawMobs = this.mobsByZone.get(player.zoneId) ?? [];
    const mobs =
      player.zoneId === 'excursion_dimensional'
        ? rawMobs.filter((m) => m.excursionOwnerId === player.id)
        : rawMobs;
    const targetMob = req.targetMobId
      ? mobs.find((m) => m.instanceId === req.targetMobId && m.alive)
      : undefined;

    const damageEvents: DamageEvent[] = [];
    const lootSpawned: LootDrop[] = [];
    const affectedMobs: MobState[] = [];
    let totalPL = 0;
    let totalPotential = 0;

    // 1. MELEE 4-HIT COMBO
    if (req.action === 'melee') {
      if (now - player.lastMeleeAt < COMBAT_CONSTANTS.MELEE_COOLDOWN_MS) {
        return baseFail('Ataque en enfriamiento.');
      }
      if (now - player.lastMeleeAt > COMBAT_CONSTANTS.MELEE_COMBO_RESET_MS) {
        player.meleeComboStep = 0;
      }
      const step = player.meleeComboStep % 4;
      player.meleeComboStep = (step + 1) % 4;
      player.lastMeleeAt = now;
      player.isCharging = false;

      const mult = COMBAT_CONSTANTS.MELEE_COMBO_MULTIPLIERS[step];
      // Select target mob or closest mob in melee reach
      let hitMob = targetMob;
      if (!hitMob || distance3D(player.position, hitMob.position) > COMBAT_CONSTANTS.MELEE_RANGE + hitMob.scale) {
        hitMob = mobs
          .filter((m) => m.alive)
          .sort(
            (a, b) =>
              distance3D(player.position, a.position) -
              distance3D(player.position, b.position),
          )[0];
      }

      if (hitMob && distance3D(player.position, hitMob.position) <= COMBAT_CONSTANTS.MELEE_RANGE + hitMob.scale) {
        const res = this.applyDamageToMob(player, hitMob, mult, now, step === 3 ? 'FINISHER' : undefined);
        damageEvents.push(res.event);
        lootSpawned.push(...res.loot);
        totalPL += res.plGain;
        totalPotential += res.potGain;
        affectedMobs.push({ ...hitMob });

        // Slight knockback on finisher (Bosses resist knockback!)
        const dx = hitMob.position.x - player.position.x;
        const dz = hitMob.position.z - player.position.z;
        const len = Math.hypot(dx, dz) || 1;
        if (step === 3 && hitMob.archetype !== 'boss') {
          hitMob.position.x += (dx / len) * 2.2;
          hitMob.position.z += (dz / len) * 2.2;
        }
        this.broadcastToZone(player.zoneId, { type: 'mob_updated', mob: hitMob });

        return {
          ok: true,
          player: this.clonePlayer(player),
          mob: { ...hitMob },
          affectedMobs,
          damageEvents,
          lootSpawned,
          powerLevelGained: totalPL,
          potentialGained: totalPotential,
          knockbackDir: { x: dx / len, y: 0, z: dz / len },
          comboStep: step,
          hitstopMs: step === 3 || res.event.isCrit ? 52 : 24,
          vfx: 'melee',
          vfxOrigin: { ...player.position },
          vfxTarget: { ...hitMob.position },
          vfxColor: RACE_CONFIGS[player.race].auraColor,
        };
      }

      return {
        ok: true,
        player: this.clonePlayer(player),
        damageEvents: [],
        lootSpawned: [],
        powerLevelGained: 0,
        potentialGained: 0,
        comboStep: step,
        vfx: 'melee',
        vfxOrigin: { ...player.position },
        vfxColor: RACE_CONFIGS[player.race].auraColor,
      };
    }

    // 2. RANGED KI BLAST
    if (req.action === 'ki_blast') {
      if (player.stats.ki < COMBAT_CONSTANTS.KI_BLAST_COST) {
        return baseFail('Ki insuficiente. Mantén C para recargar.');
      }
      if (now - player.lastMeleeAt < 180) {
        return baseFail('Espera un instante.');
      }
      player.stats.ki = Math.max(0, player.stats.ki - COMBAT_CONSTANTS.KI_BLAST_COST);
      player.isCharging = false;
      player.lastMeleeAt = now;

      let hitMob = targetMob;
      if (!hitMob) {
        hitMob = mobs
          .filter(
            (m) =>
              m.alive &&
              distance3D(player.position, m.position) <= COMBAT_CONSTANTS.KI_BLAST_RANGE,
          )
          .sort(
            (a, b) =>
              distance3D(player.position, a.position) -
              distance3D(player.position, b.position),
          )[0];
      }

      const blastColor = RACE_CONFIGS[player.race].kiBlastColor;
      if (
        hitMob &&
        distance3D(player.position, hitMob.position) <= COMBAT_CONSTANTS.KI_BLAST_RANGE
      ) {
        const res = this.applyDamageToMob(
          player,
          hitMob,
          COMBAT_CONSTANTS.KI_BLAST_MULTIPLIER,
          now,
        );
        damageEvents.push(res.event);
        lootSpawned.push(...res.loot);
        totalPL += res.plGain;
        totalPotential += res.potGain;
        affectedMobs.push({ ...hitMob });
        this.broadcastToZone(player.zoneId, { type: 'mob_updated', mob: hitMob });

        this.broadcastToZone(
          player.zoneId,
          {
            type: 'combat_vfx',
            sourceId: player.id,
            vfx: 'ki_blast',
            origin: { ...player.position, y: player.position.y + 1.4 },
            target: { ...hitMob.position, y: hitMob.position.y + 1.2 },
            color: blastColor,
          },
          player.id,
        );

        return {
          ok: true,
          player: this.clonePlayer(player),
          mob: { ...hitMob },
          affectedMobs,
          damageEvents,
          lootSpawned,
          powerLevelGained: totalPL,
          potentialGained: totalPotential,
          hitstopMs: res.event.isCrit ? 35 : 0,
          vfx: 'ki_blast',
          vfxOrigin: { ...player.position, y: player.position.y + 1.4 },
          vfxTarget: { ...hitMob.position, y: hitMob.position.y + 1.2 },
          vfxColor: blastColor,
        };
      }

      const dir = req.aimDir ?? { x: Math.sin(player.rotationY), y: 0, z: Math.cos(player.rotationY) };
      return {
        ok: true,
        player: this.clonePlayer(player),
        damageEvents: [],
        lootSpawned: [],
        powerLevelGained: 0,
        potentialGained: 0,
        vfx: 'ki_blast',
        vfxOrigin: { ...player.position, y: player.position.y + 1.4 },
        vfxTarget: {
          x: player.position.x + dir.x * 20,
          y: player.position.y + 1.4,
          z: player.position.z + dir.z * 20,
        },
        vfxColor: blastColor,
      };
    }

    // 3. SPECIAL SKILLS (SLOTS 1 - 5)
    if (req.action === 'skill' && req.skillSlot) {
      const slot = req.skillSlot as SkillSlot;
      const skills = getSkillsForRace(player.race);
      const skill = skills[slot];
      if (!skill) return baseFail('Habilidad inválida.');

      if (!isPlayerSkillUnlocked(player, skill)) {
        return baseFail(
          `Bloqueada: alcanza ${skill.unlockPL.toLocaleString('es-ES')} PL ó ${(skill.unlockTotalXp ?? 0).toLocaleString('es-ES')} XP Total.`,
        );
      }

      if (now < (player.cooldowns[slot] ?? 0)) {
        const rem = Math.ceil((player.cooldowns[slot] - now) / 1000);
        return baseFail(`${skill.name} en enfriamiento (${rem}s).`);
      }

      // Slot 5: Transformation toggle
      if (skill.type === 'transform') {
        if (player.transformed) {
          player.transformed = false;
          player.transformation.active = false;
          player.cooldowns[slot] = now + 800;
          this.broadcastToZone(
            player.zoneId,
            { type: 'player_updated', player: this.toSnapshot(player) },
            player.id,
          );
          return {
            ok: true,
            player: this.clonePlayer(player),
            damageEvents: [],
            lootSpawned: [],
            powerLevelGained: 0,
            potentialGained: 0,
            vfx: 'transform',
            vfxOrigin: { ...player.position },
            vfxColor: '#94a3b8',
          };
        }

        if (player.stats.ki < skill.kiCost) {
          return baseFail(`Necesitas ${skill.kiCost} Ki para transformarte.`);
        }
        player.stats.ki -= skill.kiCost;
        player.transformed = true;
        player.transformation.active = true;
        player.cooldowns[slot] = now + skill.cooldownMs;
        this.broadcastToZone(
          player.zoneId,
          { type: 'player_updated', player: this.toSnapshot(player) },
          player.id,
        );
        return {
          ok: true,
          player: this.clonePlayer(player),
          damageEvents: [
            {
              sourceId: player.id,
              targetId: player.id,
              targetKind: 'player',
              rawDamage: 0,
              mitigatedDamage: 0,
              isCrit: true,
              label: skill.name.toUpperCase(),
              position: { ...player.position, y: player.position.y + 3 },
              color: skill.color,
              timestamp: now,
            },
          ],
          lootSpawned: [],
          powerLevelGained: 0,
          potentialGained: 0,
          hitstopMs: 65,
          vfx: 'transform',
          vfxOrigin: { ...player.position },
          vfxColor: skill.color,
        };
      }

      if (player.stats.ki < skill.kiCost) {
        return baseFail(`Ki insuficiente (${skill.kiCost} requerido).`);
      }

      player.stats.ki = Math.max(0, player.stats.ki - skill.kiCost);
      player.cooldowns[slot] = now + skill.cooldownMs;
      player.isCharging = false;

      if (skill.type === 'heal') {
        const healAmt = Math.round(player.stats.maxHp * skill.damageMultiplier);
        player.stats.hp = Math.min(player.stats.maxHp, player.stats.hp + healAmt);
        return {
          ok: true,
          player: this.clonePlayer(player),
          damageEvents: [
            {
              sourceId: player.id,
              targetId: player.id,
              targetKind: 'player',
              rawDamage: healAmt,
              mitigatedDamage: healAmt,
              isCrit: false,
              label: `+${healAmt} HP`,
              position: { ...player.position, y: player.position.y + 2.5 },
              color: skill.color,
              timestamp: now,
            },
          ],
          lootSpawned: [],
          powerLevelGained: 6,
          potentialGained: 0,
          vfx: 'heal',
          vfxOrigin: { ...player.position },
          vfxColor: skill.color,
        };
      }

      if (skill.type === 'aoe_stun') {
        const inRange = mobs.filter(
          (m) => m.alive && distance3D(player.position, m.position) <= skill.range,
        );
        for (const m of inRange) {
          m.stunnedUntil = now + 3200;
          m.aiState = 'stunned';
          const res = this.applyDamageToMob(player, m, skill.damageMultiplier, now, 'ATURDIDO');
          damageEvents.push(res.event);
          lootSpawned.push(...res.loot);
          totalPL += res.plGain;
          totalPotential += res.potGain;
          affectedMobs.push({ ...m });
          this.broadcastToZone(player.zoneId, { type: 'mob_updated', mob: m });
        }
        return {
          ok: true,
          player: this.clonePlayer(player),
          affectedMobs,
          damageEvents,
          lootSpawned,
          powerLevelGained: totalPL,
          potentialGained: totalPotential,
          hitstopMs: 42,
          vfx: 'solar_flare',
          vfxOrigin: { ...player.position, y: player.position.y + 1.5 },
          vfxColor: skill.color,
        };
      }

      // Beam or Rush
      let hitMob = targetMob;
      if (!hitMob) {
        hitMob = mobs
          .filter((m) => m.alive && distance3D(player.position, m.position) <= skill.range)
          .sort(
            (a, b) =>
              distance3D(player.position, a.position) -
              distance3D(player.position, b.position),
          )[0];
      }

      if (hitMob && distance3D(player.position, hitMob.position) <= skill.range) {
        if (skill.type === 'rush') {
          const dx = hitMob.position.x - player.position.x;
          const dz = hitMob.position.z - player.position.z;
          const len = Math.hypot(dx, dz) || 1;
          player.position.x = hitMob.position.x - (dx / len) * 2.4;
          player.position.z = hitMob.position.z - (dz / len) * 2.4;
          if (hitMob.archetype !== 'boss') {
            hitMob.position.x += (dx / len) * 3.8;
            hitMob.position.z += (dz / len) * 3.8;
          }
        }
        const res = this.applyDamageToMob(
          player,
          hitMob,
          skill.damageMultiplier,
          now,
          skill.name.toUpperCase(),
        );
        damageEvents.push(res.event);
        lootSpawned.push(...res.loot);
        totalPL += res.plGain;
        totalPotential += res.potGain;
        affectedMobs.push({ ...hitMob });
        this.broadcastToZone(player.zoneId, { type: 'mob_updated', mob: hitMob });

        this.broadcastToZone(
          player.zoneId,
          {
            type: 'combat_vfx',
            sourceId: player.id,
            vfx: skill.type === 'beam' ? 'beam' : 'rush',
            origin: { ...player.position, y: player.position.y + 1.5 },
            target: { ...hitMob.position, y: hitMob.position.y + 1.3 },
            color: skill.color,
          },
          player.id,
        );

        return {
          ok: true,
          player: this.clonePlayer(player),
          mob: { ...hitMob },
          affectedMobs,
          damageEvents,
          lootSpawned,
          powerLevelGained: totalPL,
          potentialGained: totalPotential,
          hitstopMs: 65,
          vfx: skill.type === 'beam' ? 'beam' : 'rush',
          vfxOrigin: { ...player.position, y: player.position.y + 1.5 },
          vfxTarget: { ...hitMob.position, y: hitMob.position.y + 1.3 },
          vfxColor: skill.color,
        };
      }

      const dir = req.aimDir ?? { x: Math.sin(player.rotationY), y: 0, z: Math.cos(player.rotationY) };
      return {
        ok: true,
        player: this.clonePlayer(player),
        damageEvents: [],
        lootSpawned: [],
        powerLevelGained: 0,
        potentialGained: 0,
        vfx: skill.type === 'beam' ? 'beam' : 'rush',
        vfxOrigin: { ...player.position, y: player.position.y + 1.5 },
        vfxTarget: {
          x: player.position.x + dir.x * skill.range * 0.85,
          y: player.position.y + 1.5,
          z: player.position.z + dir.z * skill.range * 0.85,
        },
        vfxColor: skill.color,
      };
    }

    return baseFail('Acción desconocida.');
  }

  private applyDamageToMob(
    player: PlayerState,
    mob: MobState,
    skillMultiplier: number,
    now: number,
    label?: string,
  ): { event: DamageEvent; loot: LootDrop[]; plGain: number; potGain: number } {
    const { rawDamage, isCrit } = rollPlayerDamage(player, skillMultiplier);
    const mitigated = calculateMitigatedDamage(rawDamage, mob.defense, false);
    mob.hp = Math.max(0, mob.hp - mitigated);
    mob.targetPlayerId = player.id;
    mob.hitFlashUntil = now + 180;
    this.mobLastHitAt.set(mob.instanceId, now);
    if (mob.aiState === 'patrol') mob.aiState = 'chase';

    // Record shared damage ledger for Bosses (Fase 6)
    if (mob.archetype === 'boss') {
      let ledger = this.bossDamageLedger.get(mob.instanceId);
      if (!ledger) {
        ledger = new Map<string, number>();
        this.bossDamageLedger.set(mob.instanceId, ledger);
      }
      ledger.set(player.id, (ledger.get(player.id) ?? 0) + mitigated);
    }

    const basePlGain = calculateHitPowerGain(mitigated, isCrit, player.transformed);
    const tcMult =
      player.dailyActivities?.timeChamberActive &&
      player.dailyActivities.timeChamberSecondsLeft > 0
        ? 2
        : 1;
    const triTueMult = hasActiveAmulet(player, 'bua_tri_tue', now) ? 2 : 1;
    const eventPlMult = this.activeWorldEvent?.id === 'lluvia_ki' ? WORLD_EVENT_CONSTANTS.KI_STORM_MULT : 1;
    const plGain = Math.max(1, Math.round(basePlGain * tcMult * triTueMult * eventPlMult));
    player.powerLevel += plGain;
    this.grantPlayerXp(player, Math.max(3, Math.round(mitigated * 0.09)) * tcMult * triTueMult * eventPlMult, now);
    // Fase 14: Lifesteal sub-stat healing
    const specials = getEquippedSpecialStats(player);
    if (specials.lifestealPct > 0 && mitigated > 0 && player.stats.hp > 0) {
      const healAmt = Math.max(1, Math.round(mitigated * (specials.lifestealPct / 100)));
      player.stats.hp = Math.min(player.stats.maxHp, player.stats.hp + healAmt);
    }
    let potGain = 0;
    const loot: LootDrop[] = [];

    if (mob.hp <= 0) {
      const tpl = MOB_TEMPLATES[mob.templateId];
      mob.alive = false;
      mob.respawnAt = mob.isEventMob ? now + 999_999_999 : now + tpl.respawnMs;
      mob.targetPlayerId = null;
      mob.aiState = 'patrol';
      player.kills += 1;
      const bossEventMult =
        this.activeWorldEvent?.id === 'despertar_esferas' && tpl.archetype === 'boss' ? 1.35 : 1;
      const killPlReward = Math.max(1, Math.round(tpl.powerReward * triTueMult * eventPlMult));
      player.powerLevel += killPlReward;
      this.grantPlayerXp(
        player,
        Math.max(10, Math.round(tpl.powerReward * 0.28 * triTueMult * eventPlMult * bossEventMult)),
        now,
      );
      potGain = tpl.potentialReward * triTueMult;
      player.potentialPoints += potGain;

      const totalPlAdded = plGain + killPlReward;

      // Remove defeated invasion event mob and update remaining counter
      if (mob.isEventMob && this.activeWorldEvent?.id === 'invasion_enemiga') {
        const zMobs = this.mobsByZone.get(mob.zoneId);
        if (zMobs) {
          const idx = zMobs.findIndex((m) => m.instanceId === mob.instanceId);
          if (idx !== -1) zMobs.splice(idx, 1);
        }
        const rem = (this.mobsByZone.get(mob.zoneId) ?? []).filter((m) => m.isEventMob && m.alive).length;
        this.activeWorldEvent.remainingInvaders = rem;
        this.addInventoryItem(player, 'piedra_mejora', 1, false);
        this.pushSelfSync(player, `¡Invasor derrotado! +1 Piedra de Mejora (${rem} restantes).`);
        if (rem <= 0) {
          this.endWorldEvent(now, `¡La invasión en ${this.activeWorldEvent.zoneName} ha sido repelida!`);
        } else {
          this.broadcastGlobal({ type: 'world_event_updated', event: this.getActiveWorldEvent() });
        }
      }

      // Unlock Disciple automatically upon defeating Super Broly SSJ (Planeta Namek) or random Super Broly
      if (
        (mob.templateId === 'super_broly_ssj' || mob.templateId === 'super_broly') &&
        !player.disciple.unlocked
      ) {
        player.disciple.unlocked = true;
        player.disciple.alive = true;
        player.disciple.respawnAt = 0;
        player.disciple.stats.hp = player.disciple.stats.maxHp;
        player.disciple.stats.ki = player.disciple.stats.maxKi;
        player.disciple.position = {
          x: player.position.x + 3.0,
          y: player.position.y,
          z: player.position.z + 0.8,
        };
        this.pushSelfSync(
          player,
          `¡Has derrotado a ${mob.name}! ¡Tu Discípulo (Đệ Tử) se ha activado automáticamente!`,
        );
        this.broadcastGlobal({
          type: 'global_announcement',
          message: `¡${player.name} derrotó a ${mob.name} en Planeta Namek y despertó a su Discípulo!`,
          tone: 'boss',
        });
      }

      // Boss shared rewards + rare Saiyan Armor (35%) + missing Dragon Ball (40%)
      let protectedOwnerId: string | undefined;
      let protectedOwnerName: string | undefined;
      const isExcursionMob = Boolean(mob.excursionOwnerId);
      const exc = isExcursionMob && player.excursion?.active ? player.excursion : null;

      if (tpl.archetype === 'boss' && !isExcursionMob) {
        const ledger = this.bossDamageLedger.get(mob.instanceId);
        let topWinner = player;
        let topDamage = -1;
        if (ledger) {
          for (const [uid, dealt] of ledger.entries()) {
            if (dealt <= 0) continue;
            const contributor = this.players.get(uid);
            if (!contributor) continue;
            if (dealt > topDamage) {
              topDamage = dealt;
              topWinner = contributor;
            }
            if (contributor.id !== player.id) {
              contributor.powerLevel += tpl.powerReward;
              contributor.potentialPoints += 8;
              contributor.zeni += 1000;
            }
            if (!tpl.isSuperBoss) {
              if (Math.random() < 0.15) {
                this.addInventoryItem(contributor, 'armadura_saiyan', 1);
              }
              if (Math.random() < 0.14) {
                this.grantRandomMissingDragonBall(contributor, mob.name);
              }
            }
          }
          this.bossDamageLedger.delete(mob.instanceId);
        }
        this.mobLastHitAt.delete(mob.instanceId);
        this.nextBossSpecialAt.delete(mob.instanceId);

        if (tpl.isSuperBoss) {
          protectedOwnerId = topWinner.id;
          protectedOwnerName = topWinner.name;
          if (this.activeSuperBossId === mob.instanceId) {
            this.activeSuperBossId = null;
          }
          this.nextSuperBossAt = now + SUPER_BOSS_CONSTANTS.SPAWN_INTERVAL_MS;
          const zoneMobs = this.mobsByZone.get(mob.zoneId);
          if (zoneMobs) {
            const idx = zoneMobs.findIndex((m) => m.instanceId === mob.instanceId);
            if (idx !== -1) zoneMobs.splice(idx, 1);
          }
          if (Math.random() * 100 < EXCURSION_CONSTANTS.SUPER_BOSS_DRAGON_BALL_PCT) {
            this.grantRandomMissingDragonBall(topWinner, mob.name);
          }
          // Rare Llave de Excursión drop from Super Boss (10%)
          if (Math.random() * 100 < EXCURSION_CONSTANTS.SUPER_BOSS_KEY_DROP_PCT) {
            this.addInventoryItem(topWinner, 'llave_excursion', 1, false);
            this.pushSelfSync(
              topWinner,
              `¡Drop épico! Obtuviste 1 Llave de Excursión de ${mob.name}.`,
            );
          }
          this.broadcastGlobal({
            type: 'global_announcement',
            message: `¡${topWinner.name} ha derrotado al Jefe ${mob.name}!`,
            tone: 'boss',
          });
        } else {
          // Very low key drop on world zone boss (6%)
          if (Math.random() * 100 < EXCURSION_CONSTANTS.REGIONAL_BOSS_KEY_DROP_PCT) {
            this.addInventoryItem(topWinner, 'llave_excursion', 1, false);
            this.pushSelfSync(
              topWinner,
              `¡Suerte legendaria! ${mob.name} soltó 1 Llave de Excursión.`,
            );
          }
          this.broadcastGlobal({
            type: 'global_announcement',
            message: `¡${mob.name} ha sido derrotado por ${player.name}! Reaparecerá pronto.`,
            tone: 'boss',
          });
        }
      }

      // Spawn 3D Loot drops
      const zoneLoot = this.lootByZone.get(player.zoneId) ?? [];
      const protectedUntil = protectedOwnerId
        ? now + SUPER_BOSS_CONSTANTS.LOOT_PROTECT_MS
        : undefined;

      if (tpl.isSuperBoss && !isExcursionMob) {
        const rarePool: Array<{ id: ItemId; label: string; amount: number }> = [
          { id: 'armadura_saiyan', label: 'Armadura Saiyan', amount: 1 },
          { id: 'pendientes_pothala', label: 'Pendientes Pothala', amount: 1 },
          { id: 'botas_gravedad', label: 'Botas de Gravedad', amount: 1 },
          { id: 'guantes_ki', label: 'Guantes de Ki', amount: 1 },
          { id: 'piedra_mejora', label: 'Piedra de Mejora', amount: 3 },
          { id: 'senzu', label: 'Semilla del Ermitaño', amount: 2 },
          { id: 'esfera_fragmento', label: 'Fragmento de Esfera', amount: 1 },
        ];
        const shuffled = rarePool.sort(() => Math.random() - 0.5).slice(0, 3);
        for (const r of shuffled) {
          const drop: LootDrop = {
            id: `loot_${crypto.randomBytes(4).toString('hex')}`,
            zoneId: player.zoneId,
            kind: r.id,
            label: r.label,
            amount: r.amount,
            position: {
              x: mob.position.x + (Math.random() - 0.5) * 6.5,
              y: mob.position.y + 0.65,
              z: mob.position.z + (Math.random() - 0.5) * 6.5,
            },
            createdAt: now,
            ownerId: protectedOwnerId,
            ownerName: protectedOwnerName,
            protectedUntil,
          };
          zoneLoot.push(drop);
          loot.push(drop);
        }
      }

      const phaseMult = exc ? 1 + (exc.phase - 1) * 0.45 : 1;
      const eventZeniMult =
        this.activeWorldEvent?.id === 'fiebre_zeni'
          ? WORLD_EVENT_CONSTANTS.ZENI_FEVER_MULT
          : this.activeWorldEvent?.id === 'despertar_esferas' && tpl.archetype === 'boss'
            ? 1.35
            : 1;
      const zeniAmt = Math.round(
        (tpl.zeniMin + Math.floor(Math.random() * (tpl.zeniMax - tpl.zeniMin + 1))) *
          (exc ? phaseMult * 1.45 : 1) *
          eventZeniMult,
      );
      if (exc) {
        exc.totalZeniEarned += zeniAmt;
        exc.totalPlEarned += totalPlAdded;
      }
      const zeniDrop: LootDrop = {
        id: `loot_${crypto.randomBytes(4).toString('hex')}`,
        zoneId: player.zoneId,
        kind: 'zeni',
        label: `${zeniAmt} Zeni`,
        amount: zeniAmt,
        position: {
          x: mob.position.x + (Math.random() - 0.5) * 2.2,
          y: mob.position.y + 0.6,
          z: mob.position.z + (Math.random() - 0.5) * 2.2,
        },
        createdAt: now,
        excursionOwnerId: mob.excursionOwnerId,
      };
      zoneLoot.push(zeniDrop);
      loot.push(zeniDrop);

      if (Math.random() * 100 < EXCURSION_CONSTANTS.NORMAL_SENZU_DROP_PCT) {
        const senzuDrop: LootDrop = {
          id: `loot_${crypto.randomBytes(4).toString('hex')}`,
          zoneId: player.zoneId,
          kind: 'senzu',
          label: 'Semilla del Ermitaño',
          amount: 1,
          position: {
            x: mob.position.x + (Math.random() - 0.5) * 2.4,
            y: mob.position.y + 0.6,
            z: mob.position.z + (Math.random() - 0.5) * 2.4,
          },
          createdAt: now,
          excursionOwnerId: mob.excursionOwnerId,
        };
        zoneLoot.push(senzuDrop);
        loot.push(senzuDrop);
      }

      if (isExcursionMob && exc) {
        // Better loot the further you push in the Excursion!
        const isPhaseBoss = tpl.archetype === 'boss';
        const equipChance = isPhaseBoss ? 100 : Math.min(58, 22 + exc.phase * 4);
        if (Math.random() * 100 < equipChance) {
          const odds = getExcursionOddsForPhase(exc.phase);
          const rolled = LOOT_TABLE_CONFIG.rollEquipment(
            Math.min(16, 4 + exc.phase),
            odds,
          );
          const eqDrop: LootDrop = {
            id: `loot_${crypto.randomBytes(4).toString('hex')}`,
            zoneId: player.zoneId,
            kind: rolled.itemId,
            label: `${ITEM_CATALOG[rolled.itemId].name} [${RARITY_CONFIG[rolled.meta.rarity].label}]`,
            amount: 1,
            position: {
              x: mob.position.x + (Math.random() - 0.5) * 3.0,
              y: mob.position.y + 0.65,
              z: mob.position.z + (Math.random() - 0.5) * 3.0,
            },
            createdAt: now,
            rolledMeta: rolled.meta,
            excursionOwnerId: player.id,
          };
          zoneLoot.push(eqDrop);
          loot.push(eqDrop);
        }
        if (isPhaseBoss) {
          const stoneAmt = 1 + Math.floor(exc.phase / 3);
          const stoneDrop: LootDrop = {
            id: `loot_${crypto.randomBytes(4).toString('hex')}`,
            zoneId: player.zoneId,
            kind: 'piedra_mejora',
            label: `Piedra de Mejora ×${stoneAmt}`,
            amount: stoneAmt,
            position: {
              x: mob.position.x + (Math.random() - 0.5) * 3.2,
              y: mob.position.y + 0.65,
              z: mob.position.z + (Math.random() - 0.5) * 3.2,
            },
            createdAt: now,
            excursionOwnerId: player.id,
          };
          zoneLoot.push(stoneDrop);
          loot.push(stoneDrop);

          const ballChance = Math.min(35, 6 + exc.phase * 2.5);
          if (Math.random() * 100 < ballChance) {
            this.grantRandomMissingDragonBall(player, `Excursión Fase ${exc.phase}`);
          }
          if (Math.random() * 100 < EXCURSION_CONSTANTS.EXCURSION_BOSS_KEY_DROP_PCT) {
            this.addInventoryItem(player, 'llave_excursion', 1, false);
            exc.dropsEarned.push('Llave de Excursión');
            this.pushSelfSync(
              player,
              `¡El Jefe de Fase ${exc.phase} soltó 1 Llave de Excursión!`,
            );
          }
        }
        // Decrement excursion phase enemy counter
        const zoneMobs = this.mobsByZone.get('excursion_dimensional');
        if (zoneMobs) {
          const idx = zoneMobs.findIndex((m) => m.instanceId === mob.instanceId);
          if (idx !== -1) zoneMobs.splice(idx, 1);
        }
        exc.enemiesRemaining = Math.max(
          0,
          (this.mobsByZone.get('excursion_dimensional') ?? []).filter(
            (m) => m.excursionOwnerId === player.id && m.alive,
          ).length,
        );
        if (exc.enemiesRemaining === 0) {
          exc.nextPhaseAt = now + EXCURSION_CONSTANTS.PHASE_BREATHER_MS;
          exc.lastMessage = `¡Fase ${exc.phase} superada! Preparando Fase ${exc.phase + 1}...`;
          this.pushExcursionUpdate(player, exc.lastMessage);
        } else {
          this.pushExcursionUpdate(player);
        }
      } else {
        // Rebalanced open-world drops
        if (Math.random() * 100 < LOOT_TABLE_CONFIG.normalMobDropChancePct) {
          const sz = SUB_ZONE_MAP[player.currentSubZoneId ?? 'aldea_aru'];
          const rolled = LOOT_TABLE_CONFIG.rollEquipment(sz?.tier ?? 1);
          const eqDrop: LootDrop = {
            id: `loot_${crypto.randomBytes(4).toString('hex')}`,
            zoneId: player.zoneId,
            kind: rolled.itemId,
            label: `${ITEM_CATALOG[rolled.itemId].name} [${RARITY_CONFIG[rolled.meta.rarity].label}]`,
            amount: 1,
            position: {
              x: mob.position.x + (Math.random() - 0.5) * 2.2,
              y: mob.position.y + 0.6,
              z: mob.position.z + (Math.random() - 0.5) * 2.2,
            },
            createdAt: now,
            rolledMeta: rolled.meta,
          };
          zoneLoot.push(eqDrop);
          loot.push(eqDrop);
        }

        // Ultra-rare 1% key drop on world elites
        if (
          tpl.archetype === 'elite' &&
          Math.random() * 100 < EXCURSION_CONSTANTS.ELITE_MOB_KEY_DROP_PCT
        ) {
          this.addInventoryItem(player, 'llave_excursion', 1, false);
          this.pushSelfSync(
            player,
            `¡Drop ultra raro! Encontraste 1 Llave de Excursión.`,
          );
        }

        const shardHit =
          tpl.archetype === 'boss'
            ? Math.random() * 100 < EXCURSION_CONSTANTS.NORMAL_BOSS_SHARD_DROP_PCT
            : Math.random() * 100 < EXCURSION_CONSTANTS.NORMAL_CAPSULE_DROP_PCT;
        if (shardHit) {
          const shardDrop: LootDrop = {
            id: `loot_${crypto.randomBytes(4).toString('hex')}`,
            zoneId: player.zoneId,
            kind: tpl.archetype === 'boss' ? 'esfera_fragmento' : 'capsula_ki',
            label: tpl.archetype === 'boss' ? 'Fragmento de Esfera' : 'Cápsula de Ki',
            amount: 1,
            position: {
              x: mob.position.x + (Math.random() - 0.5) * 2.4,
              y: mob.position.y + 0.6,
              z: mob.position.z + (Math.random() - 0.5) * 2.4,
            },
            createdAt: now,
          };
          zoneLoot.push(shardDrop);
          loot.push(shardDrop);
        }
      }

      // World Event: Resonancia de las Esferas extra fragment chance
      if (
        this.activeWorldEvent?.id === 'despertar_esferas' &&
        !isExcursionMob &&
        Math.random() * 100 < WORLD_EVENT_CONSTANTS.DRAGON_RESONANCE_SHARD_PCT
      ) {
        const bonusShard: LootDrop = {
          id: `loot_${crypto.randomBytes(4).toString('hex')}`,
          zoneId: player.zoneId,
          kind: 'esfera_fragmento',
          label: 'Fragmento de Esfera (Evento)',
          amount: 1,
          position: {
            x: mob.position.x + (Math.random() - 0.5) * 2.8,
            y: mob.position.y + 0.65,
            z: mob.position.z + (Math.random() - 0.5) * 2.8,
          },
          createdAt: now,
        };
        zoneLoot.push(bonusShard);
        loot.push(bonusShard);
      }

      // Disciple gains passive battle XP whenever master kills an enemy!
      this.grantDiscipleXp(player, Math.max(8, Math.round(tpl.powerReward * 0.2)), now);

      this.lootByZone.set(player.zoneId, zoneLoot);
      if (player.zoneId === 'excursion_dimensional') {
        this.pushPrivateZoneLoot(player);
      } else {
        this.broadcastToZone(player.zoneId, {
          type: 'loot_updated',
          loot: this.getZoneLoot(player.zoneId),
        });
      }

      // Update quest progress
      this.advanceQuestOnKill(player, mob);

      // Fase 8: Party +15% bonus PL & Zeni share within range
      if (player.partyId) {
        const party = this.parties.get(player.partyId);
        if (party) {
          for (const member of party.members) {
            if (member.id === player.id) continue;
            const ally = this.players.get(member.id);
            if (
              ally &&
              ally.zoneId === player.zoneId &&
              distance3D(ally.position, mob.position) <= SOCIAL_CONSTANTS.PARTY_SHARE_RANGE
            ) {
              ally.powerLevel += Math.round(tpl.powerReward * 0.15);
              ally.zeni += Math.round(zeniAmt * 0.15);
            }
          }
          player.powerLevel += Math.round(tpl.powerReward * 0.15);
          player.zeni += Math.round(zeniAmt * 0.15);
        }
      }

      return {
        event: {
          sourceId: player.id,
          targetId: mob.instanceId,
          targetKind: 'mob',
          rawDamage,
          mitigatedDamage: mitigated,
          isCrit,
          label: isCrit ? 'CRÍTICO' : label,
          position: { ...mob.position, y: mob.position.y + 2.1 * mob.scale },
          color: isCrit ? '#fbbf24' : '#ffffff',
          timestamp: now,
        },
        loot,
        plGain: totalPlAdded,
        potGain,
      };
    }

    this.checkQuestAutoProgress(player);
    return {
      event: {
        sourceId: player.id,
        targetId: mob.instanceId,
        targetKind: 'mob',
        rawDamage,
        mitigatedDamage: mitigated,
        isCrit,
        label: isCrit ? 'CRÍTICO' : label,
        position: { ...mob.position, y: mob.position.y + 2.1 * mob.scale },
        color: isCrit ? '#fbbf24' : '#f8fafc',
        timestamp: now,
      },
      loot,
      plGain,
      potGain,
    };
  }

  private advanceQuestOnKill(player: PlayerState, mob: MobState): void {
    const q = QUEST_CHAIN[player.questIndex];
    if (!q || player.questReadyToTurnIn) return;
    if (q.objectiveType === 'kill_any') {
      if (!q.targetZoneId || q.targetZoneId === player.zoneId) {
        player.questProgress = Math.min(q.targetCount, player.questProgress + 1);
        if (player.questProgress >= q.targetCount) player.questReadyToTurnIn = true;
      }
    } else if (q.objectiveType === 'kill_boss' && mob.archetype === 'boss') {
      player.questProgress = q.targetCount;
      player.questReadyToTurnIn = true;
    }
    this.checkQuestAutoProgress(player);
  }

  private checkQuestAutoProgress(player: PlayerState): void {
    const q = QUEST_CHAIN[player.questIndex];
    if (!q || player.questReadyToTurnIn) return;
    if (q.objectiveType === 'reach_pl') {
      player.questProgress = Math.min(q.targetCount, player.powerLevel);
      if (player.powerLevel >= q.targetCount) {
        player.questReadyToTurnIn = true;
      }
    }
  }

  pickupLoot(
    playerId: string,
    lootId: string,
  ): {
    ok: boolean;
    reason?: string;
    player?: PlayerState;
    picked?: LootDrop;
    loot?: LootDrop[];
  } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, reason: 'Jugador no encontrado.' };
    const list = this.lootByZone.get(player.zoneId) ?? [];
    const idx = list.findIndex((l) => l.id === lootId);
    if (idx === -1) return { ok: false };
    const item = list[idx];
    if (item.excursionOwnerId && item.excursionOwnerId !== player.id) {
      return { ok: false };
    }
    const now = Date.now();
    if (item.ownerId && item.protectedUntil && now < item.protectedUntil && item.ownerId !== player.id) {
      const secs = Math.max(1, Math.ceil((item.protectedUntil - now) / 1000));
      return {
        ok: false,
        reason: `Botín protegido para ${item.ownerName ?? 'el ganador'} (${secs}s).`,
      };
    }
    if (distance3D(player.position, item.position) > COMBAT_CONSTANTS.LOOT_PICKUP_RANGE + 5) {
      return { ok: false };
    }
    list.splice(idx, 1);
    if (item.kind === 'zeni') {
      player.zeni += item.amount;
    } else {
      if (item.rolledMeta) {
        this.applyRolledEquipmentMeta(player, item.kind, item.rolledMeta);
      }
      this.addInventoryItem(player, item.kind, item.amount, item.rolledMeta ? false : Boolean(item.ownerId));
      if (item.kind === 'esfera_fragmento') {
        player.dragonBallsCollected += item.amount;
      }
      if (player.excursion?.active && item.excursionOwnerId === player.id) {
        player.excursion.dropsEarned.push(item.label);
      }
    }
    if (player.zoneId === 'excursion_dimensional') {
      this.pushPrivateZoneLoot(player);
    } else {
      this.broadcastToZone(player.zoneId, {
        type: 'loot_updated',
        loot: this.getZoneLoot(player.zoneId),
      });
    }
    return {
      ok: true,
      player: this.clonePlayer(player),
      picked: item,
      loot: this.getZoneLoot(player.zoneId, player.id),
    };
  }

  interactNpc(
    playerId: string,
  ): {
    ok: boolean;
    message: string;
    completed?: boolean;
    player?: PlayerState;
  } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, message: 'Jugador no encontrado.' };
    const zone = ZONES[player.zoneId];
    const q = QUEST_CHAIN[player.questIndex];
    if (!q) {
      return {
        ok: true,
        message: `${zone.npc.name}: ¡Has completado todas las misiones! Sigue entrenando tu Poder.`,
        player: this.clonePlayer(player),
      };
    }

    if (q.objectiveType === 'talk' && q.npcZoneId === player.zoneId && !player.questReadyToTurnIn) {
      player.questProgress = 1;
      player.questReadyToTurnIn = true;
    }

    this.checkQuestAutoProgress(player);

    if (player.questReadyToTurnIn) {
      player.powerLevel += q.rewardPL;
      player.potentialPoints += q.rewardPotential;
      player.zeni += q.rewardZeni;
      const senzu = player.inventory.find((i) => i.id === 'senzu');
      if (senzu) senzu.count += q.rewardSenzu;
      player.questIndex += 1;
      player.questProgress = 0;
      player.questReadyToTurnIn = false;
      player.stats.hp = player.stats.maxHp;
      player.stats.ki = player.stats.maxKi;
      this.checkQuestAutoProgress(player);
      return {
        ok: true,
        completed: true,
        message: `${zone.npc.name}: ${q.dialogueComplete} (+${q.rewardPL} Poder, +${q.rewardPotential} Potencial, +${q.rewardZeni} Zeni)`,
        player: this.clonePlayer(player),
      };
    }

    return {
      ok: true,
      completed: false,
      message: `${zone.npc.name}: ${q.dialogueStart}`,
      player: this.clonePlayer(player),
    };
  }

  private addInventoryItem(
    player: PlayerState,
    itemId: ItemId,
    amount: number,
    highTierRoll = false,
  ): void {
    const def = ITEM_CATALOG[itemId];
    if (!def || amount <= 0) return;
    const found = player.inventory.find((i) => i.id === itemId);
    if (found) found.count += amount;
    else player.inventory.push({ id: itemId, name: def.name, count: amount });

    // Fase 14: Ensure every equipment piece has randomized rarity + sub-stats
    if (def.kind === 'equipment') {
      if (!player.equipmentMeta) player.equipmentMeta = {};
      const cur = player.equipmentMeta[itemId];
      if (!cur) {
        player.equipmentMeta[itemId] = rollEquipmentMeta(undefined, highTierRoll);
      } else if (highTierRoll) {
        // Boss/Super Boss drop can upgrade rarity if higher than current
        const candidate = rollEquipmentMeta(undefined, true);
        const order = { comun: 0, raro: 1, epico: 2, legendario: 3, activado: 4 };
        if (order[candidate.rarity] > order[cur.rarity]) {
          player.equipmentMeta[itemId] = { ...candidate, stars: cur.stars };
        }
      }
    }
  }

  private applyRolledEquipmentMeta(
    player: PlayerState,
    itemId: ItemId,
    candidate: NonNullable<LootDrop['rolledMeta']>,
  ): void {
    const def = ITEM_CATALOG[itemId];
    if (!def || def.kind !== 'equipment') return;
    if (!player.equipmentMeta) player.equipmentMeta = {};
    const cur = player.equipmentMeta[itemId];
    if (!cur) {
      player.equipmentMeta[itemId] = { ...candidate, subStats: { ...candidate.subStats } };
      return;
    }
    const order = { comun: 0, raro: 1, epico: 2, legendario: 3, activado: 4 };
    if (order[candidate.rarity] > order[cur.rarity]) {
      player.equipmentMeta[itemId] = {
        ...candidate,
        stars: cur.stars,
        subStats: { ...candidate.subStats },
      };
    }
  }

  private grantRandomMissingDragonBall(player: PlayerState, sourceLabel: string): number | null {
    const missing: number[] = [];
    for (let s = 1; s <= 7; s++) {
      if (!player.dragonBalls.includes(s)) missing.push(s);
    }
    if (missing.length === 0) return null;
    const star = missing[Math.floor(Math.random() * missing.length)];
    player.dragonBalls = [...player.dragonBalls, star].sort((a, b) => a - b);
    player.dragonBallsCollected += 1;
    this.broadcastGlobal({
      type: 'global_announcement',
      message: `¡${player.name} obtuvo la Esfera de ${star}★ (${sourceLabel})! (${player.dragonBalls.length}/7)`,
      tone: 'dragon',
    });
    return star;
  }

  buyShopItem(
    playerId: string,
    itemId: ItemId,
  ): { ok: boolean; reason?: string; message?: string; player?: PlayerState } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, reason: 'Jugador no encontrado.' };
    if (player.isTrading) {
      return { ok: false, reason: 'Inventario bloqueado durante un Comercio Seguro.' };
    }
    const def = ITEM_CATALOG[itemId];
    if (!def || !def.inShop) return { ok: false, reason: 'Ítem no disponible en tienda.' };
    if (player.zeni < def.priceZeni) {
      return { ok: false, reason: `Zeni insuficiente (cuesta ${def.priceZeni} Zeni).` };
    }
    player.zeni -= def.priceZeni;
    this.addInventoryItem(player, itemId, 1);
    return {
      ok: true,
      message: `Compraste ${def.name} por ${def.priceZeni} Zeni.`,
      player: this.clonePlayer(player),
    };
  }

  toggleEquipItem(
    playerId: string,
    itemId: ItemId,
  ): { ok: boolean; reason?: string; message?: string; player?: PlayerState } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, reason: 'Jugador no encontrado.' };
    if (player.isTrading) {
      return { ok: false, reason: 'Inventario bloqueado durante un Comercio Seguro.' };
    }
    const def = ITEM_CATALOG[itemId];
    if (!def || def.kind !== 'equipment' || !def.slot) {
      return { ok: false, reason: 'Este ítem no es equipable.' };
    }
    const owned = player.inventory.find((i) => i.id === itemId && i.count > 0);
    if (!owned) {
      return { ok: false, reason: 'No posees este equipamiento.' };
    }
    let message = '';
    if (player.equipped[def.slot] === itemId) {
      delete player.equipped[def.slot];
      message = `Desequipaste ${def.name}.`;
    } else {
      player.equipped[def.slot] = itemId;
      message = `Equipaste ${def.name}.`;
    }
    recalculateStats(player);
    this.broadcastToZone(
      player.zoneId,
      { type: 'player_updated', player: this.toSnapshot(player) },
      player.id,
    );
    return {
      ok: true,
      message,
      player: this.clonePlayer(player),
    };
  }

  // Fase 14: NPC Bà Hạt Mít star enhancement (0 → 7★, +10% base stats per star)
  upgradeEquipmentStar(
    playerId: string,
    itemId: ItemId,
  ): {
    ok: boolean;
    upgraded?: boolean;
    stars?: number;
    reason?: string;
    message?: string;
    player?: PlayerState;
  } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, reason: 'Jugador no encontrado.' };
    if (player.isTrading) {
      return { ok: false, reason: 'Mejora bloqueada durante un Comercio Seguro.' };
    }
    const def = ITEM_CATALOG[itemId];
    if (!def || def.kind !== 'equipment') {
      return { ok: false, reason: 'Solo puedes mejorar piezas de equipamiento.' };
    }
    const owned = player.inventory.find((i) => i.id === itemId && i.count > 0);
    if (!owned) {
      return { ok: false, reason: 'No posees este equipamiento.' };
    }
    if (!player.equipmentMeta) player.equipmentMeta = {};
    if (!player.equipmentMeta[itemId]) {
      player.equipmentMeta[itemId] = rollEquipmentMeta();
    }
    const meta = player.equipmentMeta[itemId]!;
    if (meta.stars >= 7) {
      return { ok: false, reason: `${def.name} ya alcanzó el máximo de 7★.` };
    }
    const tier = STAR_UPGRADE_TABLE[meta.stars];
    if (!tier) return { ok: false, reason: 'Nivel de estrella inválido.' };
    if (player.zeni < tier.zeniCost) {
      return { ok: false, reason: `Necesitas ${tier.zeniCost} Zeni para mejorar a ${tier.targetStar}★.` };
    }
    const stones = player.inventory.find((i) => i.id === 'piedra_mejora');
    if (!stones || stones.count < tier.stonesCost) {
      return {
        ok: false,
        reason: `Necesitas ${tier.stonesCost} Piedra(s) de Mejora (disponible en Tienda NPC o Super Bosses).`,
      };
    }

    player.zeni -= tier.zeniCost;
    stones.count -= tier.stonesCost;
    const roll = Math.random() * 100;
    const success = roll < tier.successPct;
    if (success) {
      meta.stars += 1;
      recalculateStats(player);
      const rarityLabel = RARITY_CONFIG[meta.rarity].label;
      return {
        ok: true,
        upgraded: true,
        stars: meta.stars,
        message: `¡Éxito! ${def.name} (${rarityLabel}) subió a ${meta.stars}★ (+${meta.stars * 10}% stats).`,
        player: this.clonePlayer(player),
      };
    }
    return {
      ok: true,
      upgraded: false,
      stars: meta.stars,
      message: `Falló la mejora de ${def.name} (${tier.successPct}% prob.). La pieza se conserva en ${meta.stars}★.`,
      player: this.clonePlayer(player),
    };
  }

  collectDragonBall(
    playerId: string,
    ballId: string,
  ): {
    ok: boolean;
    reason?: string;
    star?: number;
    player?: PlayerState;
    dragonBalls?: WorldDragonBall[];
  } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, reason: 'Jugador no encontrado.' };
    const list = this.dragonBallsByZone.get(player.zoneId) ?? [];
    const idx = list.findIndex((b) => b.id === ballId);
    if (idx === -1) return { ok: false, reason: 'La esfera ya fue recogida.' };
    const ball = list[idx];
    if (distance3D(player.position, ball.position) > COMBAT_CONSTANTS.DRAGON_BALL_PICKUP_RANGE + 5) {
      return { ok: false, reason: 'Acércate un poco más a la esfera.' };
    }
    if (player.dragonBalls.includes(ball.star)) {
      return {
        ok: false,
        reason: `Ya posees la Esfera de ${ball.star}★. Déjala para otro guerrero.`,
      };
    }
    list.splice(idx, 1);
    player.dragonBalls = [...player.dragonBalls, ball.star].sort((a, b) => a - b);
    player.dragonBallsCollected += 1;
    this.broadcastToZone(player.zoneId, {
      type: 'dragon_balls_updated',
      dragonBalls: this.getZoneDragonBalls(player.zoneId),
    });
    return {
      ok: true,
      star: ball.star,
      player: this.clonePlayer(player),
      dragonBalls: this.getZoneDragonBalls(player.zoneId),
    };
  }

  summonWish(
    playerId: string,
    wishId: WishId,
  ): { ok: boolean; reason?: string; message?: string; player?: PlayerState } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, reason: 'Jugador no encontrado.' };
    const wish = WISH_CATALOG.find((w) => w.id === wishId);
    if (!wish) return { ok: false, reason: 'Deseo inválido.' };
    if (player.dragonBalls.length < 7) {
      return {
        ok: false,
        reason: `Necesitas las 7 Esferas del Dragón (${player.dragonBalls.length}/7).`,
      };
    }

    // Consume all 7 unique stars atomically
    player.dragonBalls = [];
    let message = '';
    if (wishId === 'power_boost') {
      player.powerLevel += 5000;
      player.potentialPoints += 25;
      message = '¡Shenlong te concedió +5,000 Power Level y +25 Puntos de Potencial!';
    } else if (wishId === 'zeni_fortune') {
      player.zeni += 15000;
      message = '¡Shenlong te concedió +15,000 Zeni!';
    } else if (wishId === 'exclusive_power') {
      if (player.hasShenlongPower) {
        player.powerLevel += 4000;
        player.potentialPoints += 20;
        player.zeni += 5000;
        message = 'Ya poseías Aura Divina: ¡+4,000 PL, +20 Pts y +5,000 Zeni!';
      } else {
        player.hasShenlongPower = true;
        recalculateStats(player);
        player.stats.ki = player.stats.maxKi;
        message =
          '¡Desbloqueaste Aura Divina de Shenlong (+0.5x daño transformado y +20% KI Máx)!';
      }
    }
    this.checkQuestAutoProgress(player);

    const altarPos = ZONES[player.zoneId].altarPos ?? { x: -12, y: 0, z: 16 };
    this.broadcastGlobal({
      type: 'shenlong_summon',
      zoneId: player.zoneId,
      position: altarPos,
      durationMs: COMBAT_CONSTANTS.SHENLONG_DURATION_MS,
      summonerName: player.name,
      wishTitle: wish.title,
    });
    this.broadcastGlobal({
      type: 'global_announcement',
      message: `¡${player.name} invocó a Shenlong y pidió: ${wish.title}!`,
      tone: 'dragon',
    });
    // Respawn a fresh set of 7 Dragon Balls across planets shortly after
    this.nextDragonBallWaveAt = Date.now() + 25_000;

    return {
      ok: true,
      message,
      player: this.clonePlayer(player),
    };
  }

  travelZone(
    playerId: string,
    targetZoneId: ZoneId,
  ): {
    ok: boolean;
    reason?: string;
    player?: PlayerState;
    mobs?: MobState[];
    loot?: LootDrop[];
    dragonBalls?: WorldDragonBall[];
    players?: RemotePlayerSnapshot[];
  } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, reason: 'Jugador no encontrado.' };
    if (player.isDead && Date.now() < (player.respawnAt ?? 0)) {
      const rem = Math.max(1, Math.ceil(((player.respawnAt ?? Date.now()) - Date.now()) / 1000));
      return { ok: false, reason: `No puedes viajar mientras esperas revivir (${rem}s).` };
    }
    if (!(targetZoneId in ZONES)) return { ok: false, reason: 'Zona inválida.' };

    const targetZone = ZONES[targetZoneId];
    if (player.zoneId === targetZoneId) {
      return { ok: false, reason: `Ya te encuentras en ${targetZone.name}.` };
    }
    if (player.powerLevel < targetZone.requiredPL) {
      return {
        ok: false,
        reason: `Necesitas ${targetZone.requiredPL} de Nivel de Poder para entrar a ${targetZone.name}.`,
      };
    }
    const cost = targetZone.travelCostZeni ?? 0;
    if (cost > 0 && player.zeni < cost) {
      return {
        ok: false,
        reason: `Zeni insuficiente para viajar a ${targetZone.name} (costo: ${cost} Zeni).`,
      };
    }

    if (cost > 0) player.zeni -= cost;

    const oldZone = player.zoneId;
    this.broadcastToZone(oldZone, { type: 'player_left', playerId }, playerId);

    player.zoneId = targetZoneId;
    const defaultSubZoneByZone: Record<ZoneId, string> = {
      pueblo_aru: 'aldea_aru',
      montana_paozu: 'montana_paoz',
      planeta_namek: 'namek_llanura',
      planeta_yardrat: 'yardrat_valle',
      yermo_guerreros: 'nave_espacial',
      excursion_dimensional: 'aldea_aru',
    };
    if (oldZone === 'excursion_dimensional' && targetZoneId !== 'excursion_dimensional') {
      this.clearPlayerExcursionEntities(playerId);
      player.excursion = null;
    }
    player.currentSubZoneId = defaultSubZoneByZone[targetZoneId];
    const szDest = SUB_ZONE_MAP[player.currentSubZoneId];
    if (szDest) {
      const unlocked = new Set(player.unlockedRegions ?? ['tierra']);
      unlocked.add(szDest.regionId);
      player.unlockedRegions = [...unlocked];
    }
    const spawn = targetZone.spawnPoint;
    const groundY = getGroundHeight(spawn.x, spawn.z, targetZoneId);
    player.position = { x: spawn.x, y: groundY, z: spawn.z };
    player.isFlying = false;
    player.isCharging = false;
    player.disciple.position = { x: spawn.x + 3.2, y: groundY, z: spawn.z + 0.8 };
    if (player.disciple.unlocked && Date.now() >= player.disciple.respawnAt) {
      player.disciple.alive = true;
    }

    for (const c of this.sockets) {
      if (c.playerId === playerId) c.zoneId = targetZoneId;
    }

    this.broadcastToZone(
      targetZoneId,
      { type: 'player_updated', player: this.toSnapshot(player) },
      playerId,
    );

    return {
      ok: true,
      player: this.clonePlayer(player),
      mobs: this.getZoneMobs(targetZoneId),
      loot: this.getZoneLoot(targetZoneId),
      dragonBalls: this.getZoneDragonBalls(targetZoneId),
      players: this.getZoneRemotePlayers(targetZoneId, playerId),
    };
  }

  chargeTick(
    playerId: string,
    isCharging: boolean,
  ): { ok: boolean; player?: PlayerState } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false };
    player.isCharging = Boolean(isCharging) && !player.isFlying;
    if (player.isCharging) {
      // Bonus trickle training PL on charge (classic NRO feeling!)
      if (Math.random() < 0.25 && player.stats.ki < player.stats.maxKi) {
        player.powerLevel += 1;
      }
    }
    return { ok: true, player: this.clonePlayer(player) };
  }

  private markPlayerDefeated(player: PlayerState, now: number): void {
    if (player.isDead || player.tournamentActive) return;
    player.isDead = true;
    player.stats.hp = 0;
    player.respawnAt = now + COMBAT_CONSTANTS.PLAYER_RESPAWN_COOLDOWN_MS;
    player.isFlying = false;
    player.isCharging = false;
    player.transformed = false;
    player.transformation.active = false;
    if (player.zoneId === 'excursion_dimensional' || player.excursion) {
      this.clearPlayerExcursionEntities(player.id);
      player.excursion = null;
    }
    this.broadcastToZone(player.zoneId, {
      type: 'player_updated',
      player: this.toSnapshot(player),
    });
    this.pushSelfSync(
      player,
      `Has caído en combate. Revivirás en Aldea Aru en ${Math.round(COMBAT_CONSTANTS.PLAYER_RESPAWN_COOLDOWN_MS / 1000)}s.`,
    );
  }

  private damageDisciple(
    player: PlayerState,
    raw: number,
    sourceId: string,
    now: number,
    label?: string,
  ): void {
    const d = player.disciple;
    if (!d || !d.unlocked || !d.alive || d.mode === 'home' || player.fusion.active) return;
    const mitigated = calculateMitigatedDamage(raw, d.stats.defense, d.race === 'namekiano');
    d.stats.hp = Math.max(0, d.stats.hp - mitigated);
    d.hitFlashUntil = now + 180;
    const died = d.stats.hp <= 0;
    if (died) {
      d.alive = false;
      d.stats.hp = 0;
      d.respawnAt = now + COMBAT_CONSTANTS.DISCIPLE_RESPAWN_COOLDOWN_MS;
    }
    this.broadcastToZone(player.zoneId, {
      type: 'disciple_damaged',
      playerId: player.id,
      damageEvent: {
        sourceId,
        targetId: `${player.id}_disciple`,
        targetKind: 'player',
        rawDamage: raw,
        mitigatedDamage: mitigated,
        isCrit: false,
        label: died ? `${d.name.toUpperCase()} CAÍDO` : label,
        position: { ...d.position, y: d.position.y + 2.1 },
        color: '#fb923c',
        timestamp: now,
      },
      hp: d.stats.hp,
      maxHp: d.stats.maxHp,
      alive: d.alive,
      respawnAt: d.respawnAt,
    });
    if (died) {
      this.broadcastToZone(player.zoneId, {
        type: 'player_updated',
        player: this.toSnapshot(player),
      });
      this.pushSelfSync(
        player,
        `¡${d.name} ha caído en combate! Revivirá en ${Math.round(COMBAT_CONSTANTS.DISCIPLE_RESPAWN_COOLDOWN_MS / 1000)}s.`,
      );
    }
  }

  respawnPlayer(playerId: string): { ok: boolean; reason?: string; respawnAt?: number; player?: PlayerState } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, reason: 'Jugador no encontrado.' };
    const now = Date.now();
    if (player.isDead && now < (player.respawnAt ?? 0)) {
      const rem = Math.max(1, Math.ceil(((player.respawnAt ?? now) - now) / 1000));
      return {
        ok: false,
        reason: `Aún debes esperar ${rem}s para revivir en Aldea Aru.`,
        respawnAt: player.respawnAt,
      };
    }

    const oldZone = player.zoneId;
    if (oldZone === 'excursion_dimensional' || player.excursion) {
      this.clearPlayerExcursionEntities(player.id);
      player.excursion = null;
    }

    // Always respawn in the beginner village (Aldea Aru / pueblo_aru)
    const homeZone: ZoneId = 'pueblo_aru';
    const spawn = ZONES[homeZone].spawnPoint;
    const groundY = getGroundHeight(spawn.x, spawn.z, homeZone);
    if (oldZone !== homeZone) {
      this.broadcastToZone(oldZone, { type: 'player_left', playerId }, playerId);
    }
    player.zoneId = homeZone;
    player.currentSubZoneId = 'aldea_aru';
    player.position = { x: spawn.x, y: groundY, z: spawn.z };
    player.disciple.position = { x: spawn.x + 3.2, y: groundY, z: spawn.z + 0.8 };
    for (const c of this.sockets) {
      if (c.playerId === player.id) c.zoneId = homeZone;
    }

    player.isDead = false;
    player.respawnAt = 0;
    player.stats.hp = player.stats.maxHp;
    player.stats.ki = Math.max(player.stats.ki, Math.round(player.stats.maxKi * 0.5));
    player.transformed = false;
    player.transformation.active = false;
    player.isFlying = false;
    player.isCharging = false;

    this.broadcastToZone(homeZone, {
      type: 'player_updated',
      player: this.toSnapshot(player),
    });
    return { ok: true, player: this.clonePlayer(player) };
  }

  private tick(): void {
    const now = Date.now();
    const dt = Math.min(0.25, Math.max(0.01, (now - this.lastTickAt) / 1000));
    this.lastTickAt = now;
    this.mobBroadcastCounter += 1;

    // 1. Update player resources (HP regen, Ki charge, flight drain, transform drain, fusion expiry, clan bonus)
    for (const player of this.players.values()) {
      if (player.isDead) {
        if (now >= (player.respawnAt ?? 0)) {
          const revived = this.respawnPlayer(player.id);
          if (revived.ok) {
            this.pushSelfSync(player, '¡Has revivido en Aldea Aru!');
          }
        }
        continue;
      }
      const res = calculateResourceTick(player, dt);
      const clan = player.clanId ? this.clans.get(player.clanId) : undefined;
      const clanKiBonus = clan ? 1 + clan.kiRegenBonusPct / 100 : 1;
      const adjustedKiDelta = res.kiDelta > 0 ? res.kiDelta * clanKiBonus : res.kiDelta;

      const minHp = player.tournamentActive ? 1 : 0;
      player.stats.hp = clamp(player.stats.hp + res.hpDelta, minHp, player.stats.maxHp);
      player.stats.ki = clamp(player.stats.ki + adjustedKiDelta, 0, player.stats.maxKi);
      if (res.shouldDeactivateTransform) {
        player.transformed = false;
        player.transformation.active = false;
      }
      if (res.shouldStopFlight) {
        player.isFlying = false;
      }

      // Auto-expire Pothala / Dance Fusion after duration
      if (player.fusion.active && now >= player.fusion.endsAt) {
        player.fusion.active = false;
        player.fusion.kind = 'none';
        player.fusion.bonusDamageMult = 1;
        player.fusion.fusionName = '';
        player.disciple.alive = true;
        recalculateStats(player);
        this.broadcastToZone(player.zoneId, {
          type: 'player_updated',
          player: this.toSnapshot(player),
        });
      }

      // Update Tournament sparring countdown & rival bot strikes
      const tour = this.tournaments.get(player.id);
      if (tour && tour.active) {
        if (tour.phase === 'countdown' && now >= tour.countdownEndsAt) {
          tour.phase = 'fighting';
          this.nextTournamentBotAttackAt.set(player.id, now + 1300);
        } else if (
          tour.phase === 'fighting' &&
          tour.isBot &&
          now >= (this.nextTournamentBotAttackAt.get(player.id) ?? 0)
        ) {
          this.nextTournamentBotAttackAt.set(player.id, now + 1650);
          const raw = Math.round(Math.max(18, player.stats.attack * 0.42) * (0.85 + Math.random() * 0.3));
          const defBonus = clan ? 1 + clan.defBonusPct / 100 : 1;
          const baseMitigated = calculateMitigatedDamage(
            raw,
            player.stats.defense * defBonus,
            player.race === 'namekiano',
          );
          const mitigated = hasActiveAmulet(player, 'bua_da_trau', now)
            ? Math.max(1, Math.round(baseMitigated * 0.7))
            : baseMitigated;
          player.stats.hp = Math.max(1, player.stats.hp - mitigated);
          if (player.stats.hp <= 1) {
            tour.phase = 'ended';
            tour.active = false;
            tour.lastResult = `Derrota contra ${tour.opponentName}. Tu HP quedó protegido en 1.`;
            player.tournamentActive = false;
          }
        }
      }

      // Update Discípulo (Đệ Tử) AI loop
      this.tickDisciple(player, dt, now);

      // Fase 15: Time Chamber 2x PL countdown
      const da = this.ensureDailyActivities(player.dailyActivities);
      player.dailyActivities = da;
      if (da.timeChamberActive) {
        da.timeChamberSecondsLeft = Math.max(0, da.timeChamberSecondsLeft - dt);
        if (da.timeChamberSecondsLeft <= 0) {
          da.timeChamberActive = false;
        }
      }

      // Fase 15: Escort cargo mission progression & bandit ambushes
      const esc = this.escorts.get(player.id);
      if (esc && esc.active && !esc.completed && !esc.failed) {
        if (esc.ambushActive) {
          esc.cartHp = Math.max(0, esc.cartHp - Math.round(14 * esc.ambushBanditsRemaining * dt));
          if (esc.cartHp <= 0) {
            esc.active = false;
            esc.failed = true;
            esc.lastMessage = 'La carga fue destruida por los bandidos. Intenta nuevamente.';
          }
        } else {
          esc.progressPct = Math.min(100, esc.progressPct + 3.2 * dt);
          if (
            (esc.progressPct >= 32 && esc.progressPct < 33.5) ||
            (esc.progressPct >= 68 && esc.progressPct < 69.5)
          ) {
            esc.ambushActive = true;
            esc.ambushBanditsRemaining = 2;
            esc.lastMessage = '¡Emboscada de bandidos! Defiende la carga.';
          } else if (esc.progressPct >= 100) {
            esc.active = false;
            esc.completed = true;
            player.zeni += ADVENTURE_CONSTANTS.ESCORT_REWARD_ZENI;
            player.potentialPoints += ADVENTURE_CONSTANTS.ESCORT_REWARD_POTENTIAL;
            player.powerLevel += ADVENTURE_CONSTANTS.ESCORT_REWARD_PL;
            esc.lastMessage = `¡Entrega completada! +${ADVENTURE_CONSTANTS.ESCORT_REWARD_ZENI} Zeni, +${ADVENTURE_CONSTANTS.ESCORT_REWARD_POTENTIAL} PT y +${ADVENTURE_CONSTANTS.ESCORT_REWARD_PL} PL.`;
          }
        }
      }
    }

    // 1b. Dragon Ball periodic wave respawn (15 min or 25s after wish)
    if (this.nextDragonBallWaveAt > 0 && now >= this.nextDragonBallWaveAt) {
      this.spawnDragonBallWave(true);
    }

    // 1b-2. Random Super Boss global wave spawner (Fase 13)
    if (!this.activeSuperBossId && now >= this.nextSuperBossAt) {
      this.spawnRandomSuperBoss();
    }

    // 1b-3. Dynamic rotating World Events ticker
    this.tickWorldEvent(now);

    // 1c. Detonate matured Boss 1.5s red danger zones (Fase 6)
    for (let i = this.activeDangerZones.length - 1; i >= 0; i--) {
      const dz = this.activeDangerZones[i];
      if (now < dz.explodeAt) continue;
      this.activeDangerZones.splice(i, 1);
      for (const p of this.players.values()) {
        if (p.zoneId !== dz.zoneId || p.isDead || p.stats.hp <= 0) continue;
        if (distance3D(p.position, dz.position) <= dz.radius) {
          const clan = p.clanId ? this.clans.get(p.clanId) : undefined;
          const defMult = clan ? 1 + clan.defBonusPct / 100 : 1;
          const baseMitigated = calculateMitigatedDamage(
            dz.damage,
            p.stats.defense * defMult,
            p.race === 'namekiano',
          );
          const mitigated = hasActiveAmulet(p, 'bua_da_trau', now)
            ? Math.max(1, Math.round(baseMitigated * 0.7))
            : baseMitigated;
          p.stats.hp = Math.max(p.tournamentActive ? 1 : 0, p.stats.hp - mitigated);
          if (p.stats.hp <= 0 && !p.tournamentActive) {
            this.markPlayerDefeated(p, now);
          }
          this.broadcastToZone(dz.zoneId, {
            type: 'player_damaged',
            playerId: p.id,
            damageEvent: {
              sourceId: dz.id,
              targetId: p.id,
              targetKind: 'player',
              rawDamage: dz.damage,
              mitigatedDamage: mitigated,
              isCrit: true,
              label: 'ONDA DEL JEFE',
              position: { ...p.position, y: p.position.y + 2.4 },
              color: '#ef4444',
              timestamp: now,
            },
            hp: p.stats.hp,
            maxHp: p.stats.maxHp,
            respawnAt: p.isDead ? p.respawnAt : undefined,
          });
        }
        // Disciple also takes boss danger-zone AoE damage if standing inside!
        if (
          p.disciple &&
          p.disciple.unlocked &&
          p.disciple.alive &&
          p.disciple.mode !== 'home' &&
          !p.fusion.active &&
          distance3D(p.disciple.position, dz.position) <= dz.radius
        ) {
          this.damageDisciple(p, dz.damage, dz.id, now, 'ONDA DEL JEFE');
        }
      }
    }

    // 2. Update mobs AI per active zone (including instanced excursion_dimensional)
    const activeSimZones: ZoneId[] = [...ZONE_ORDER, 'excursion_dimensional'];
    for (const zoneId of activeSimZones) {
      const isExcursionZone = zoneId === 'excursion_dimensional';
      const mobs = this.mobsByZone.get(zoneId) ?? [];
      const zonePlayers = [...this.players.values()].filter(
        (p) => p.zoneId === zoneId && !p.isDead && p.stats.hp > 0,
      );

      // Excursion phase progression & timer expiry
      if (isExcursionZone) {
        for (const p of [...this.players.values()]) {
          if (p.zoneId !== 'excursion_dimensional' || !p.excursion?.active) continue;
          if (now >= p.excursion.endsAt) {
            this.leaveExcursion(p.id, '¡Se agotó el tiempo de la Excursión Dimensional! Botín asegurado.');
            continue;
          }
          if (p.excursion.nextPhaseAt && now >= p.excursion.nextPhaseAt) {
            p.excursion.nextPhaseAt = undefined;
            const nextPhase = p.excursion.phase + 1;
            p.excursion.phase = nextPhase;
            p.excursion.highestPhase = Math.max(p.excursion.highestPhase, nextPhase);
            p.bestExcursionPhase = Math.max(p.bestExcursionPhase ?? 0, nextPhase);
            // Breather heal (+25% HP & KI)
            p.stats.hp = Math.min(p.stats.maxHp, p.stats.hp + Math.round(p.stats.maxHp * 0.25));
            p.stats.ki = Math.min(p.stats.maxKi, p.stats.ki + Math.round(p.stats.maxKi * 0.35));
            const spawned = this.spawnExcursionPhaseMobs(p, nextPhase);
            p.excursion.enemiesTotal = spawned.length;
            p.excursion.enemiesRemaining = spawned.length;
            p.excursion.isBossPhase = nextPhase % 3 === 0;
            p.excursion.bossName = p.excursion.isBossPhase ? spawned[0]?.name : undefined;
            p.excursion.lastMessage = p.excursion.isBossPhase
              ? `¡Fase ${nextPhase} (JEFE)! ¡Derrota a ${p.excursion.bossName}!`
              : `¡Fase ${nextPhase} iniciada! Enemigos más fuertes y mejores drops.`;
            this.pushExcursionUpdate(p, p.excursion.lastMessage);
            this.pushSelfSync(p);
          }
        }
      }

      // Clean expired loot
      const loot = this.lootByZone.get(zoneId) ?? [];
      let lootChanged = false;
      const freshLoot = loot.filter((l) => now - l.createdAt < COMBAT_CONSTANTS.LOOT_LIFETIME_MS);
      if (freshLoot.length !== loot.length) {
        lootChanged = true;
      }

      // Fase 16: Amuleto de Atracción (Bùa Thu Hút) — magnet auto-collect within ~60 studs (20 units)
      for (const p of zonePlayers) {
        if (!hasActiveAmulet(p, 'bua_thu_hut', now)) continue;
        let collectedCount = 0;
        let lastLabel = '';
        for (let i = freshLoot.length - 1; i >= 0; i--) {
          const drop = freshLoot[i];
          if (drop.excursionOwnerId && drop.excursionOwnerId !== p.id) {
            continue;
          }
          if (
            drop.ownerId &&
            drop.protectedUntil &&
            now < drop.protectedUntil &&
            drop.ownerId !== p.id
          ) {
            continue;
          }
          if (distance3D(p.position, drop.position) <= AMULET_MAGNET_RANGE) {
            freshLoot.splice(i, 1);
            lootChanged = true;
            collectedCount += 1;
            lastLabel = drop.label;
            if (drop.kind === 'zeni') {
              p.zeni += drop.amount;
            } else {
              if (drop.rolledMeta) {
                this.applyRolledEquipmentMeta(p, drop.kind, drop.rolledMeta);
              }
              this.addInventoryItem(p, drop.kind, drop.amount, drop.rolledMeta ? false : Boolean(drop.ownerId));
              if (drop.kind === 'esfera_fragmento') {
                p.dragonBallsCollected += drop.amount;
              }
            }
          }
        }
        if (collectedCount > 0) {
          for (const c of this.sockets) {
            if (c.playerId === p.id) {
              this.sendToClient(c, {
                type: 'self_state_sync',
                playerId: p.id,
                player: this.clonePlayer(p),
                toast:
                  collectedCount === 1
                    ? `Imán recogió ${lastLabel}`
                    : `Imán recogió ${collectedCount} objetos`,
              });
            }
          }
        }
      }

      if (lootChanged) {
        this.lootByZone.set(zoneId, freshLoot);
        if (isExcursionZone) {
          for (const p of zonePlayers) this.pushPrivateZoneLoot(p);
        } else {
          this.broadcastToZone(zoneId, { type: 'loot_updated', loot: this.getZoneLoot(zoneId) });
        }
      }

      if (zonePlayers.length === 0) continue;

      for (const mob of mobs) {
        const tpl = MOB_TEMPLATES[mob.templateId];
        if (!mob.alive) {
          if (now >= mob.respawnAt) {
            mob.alive = true;
            mob.hp = mob.maxHp;
            mob.position = { ...mob.spawnPos };
            mob.patrolTarget = { ...mob.spawnPos };
            mob.aiState = 'patrol';
            mob.targetPlayerId = null;
            this.broadcastToZone(zoneId, { type: 'mob_updated', mob });
          }
          continue;
        }

        if (mob.aiState === 'stunned') {
          if (now >= mob.stunnedUntil) mob.aiState = 'chase';
          continue;
        }

        // Fase 17: Anti-Lag AI Culling — skip simulation when no player is within ~400 studs (48 units)
        if (!mob.isSuperBoss) {
          const hasNearbyPlayer = zonePlayers.some(
            (p) => distance3D(p.position, mob.position) <= AI_OPTIMIZATION_CONSTANTS.WEB_ACTIVE_RADIUS,
          );
          if (!hasNearbyPlayer) continue;
        }

        // Fase 13: Super Bosses regenerate HP if nobody attacks them for 30s
        if (mob.isSuperBoss && mob.hp < mob.maxHp) {
          const lastHit = this.mobLastHitAt.get(mob.instanceId) ?? 0;
          if (now - lastHit >= SUPER_BOSS_CONSTANTS.IDLE_REGEN_DELAY_MS) {
            mob.hp = Math.min(
              mob.maxHp,
              mob.hp + mob.maxHp * SUPER_BOSS_CONSTANTS.IDLE_REGEN_PCT_PER_SEC * dt,
            );
          }
        }

        // Find target player within aggro radius (excursion mobs only target their owner)
        const eligiblePlayers = isExcursionZone
          ? zonePlayers.filter((p) => p.id === mob.excursionOwnerId)
          : zonePlayers;
        if (eligiblePlayers.length === 0) continue;

        let target = eligiblePlayers.find((p) => p.id === mob.targetPlayerId);
        if (!target || distance3D(mob.position, target.position) > tpl.aggroRadius * 1.45) {
          target = eligiblePlayers
            .filter((p) => isExcursionZone || distance3D(mob.position, p.position) <= tpl.aggroRadius)
            .sort(
              (a, b) =>
                distance3D(mob.position, a.position) -
                distance3D(mob.position, b.position),
            )[0];
          mob.targetPlayerId = target ? target.id : null;
        }

        if (!target) {
          // Gentle patrol near spawn point
          mob.aiState = 'patrol';
          const dPatrol = distance3D(mob.position, mob.patrolTarget);
          if (dPatrol < 1.2) {
            const angle = Math.random() * Math.PI * 2;
            const rad = 2 + Math.random() * 5.5;
            mob.patrolTarget = {
              x: mob.spawnPos.x + Math.cos(angle) * rad,
              y: mob.spawnPos.y,
              z: mob.spawnPos.z + Math.sin(angle) * rad,
            };
          } else {
            const dx = mob.patrolTarget.x - mob.position.x;
            const dz = mob.patrolTarget.z - mob.position.z;
            const len = Math.hypot(dx, dz) || 1;
            const step = Math.min(dPatrol, tpl.moveSpeed * 0.35 * dt);
            mob.position.x += (dx / len) * step;
            mob.position.z += (dz / len) * step;
            mob.position.y = getGroundHeight(mob.position.x, mob.position.z, zoneId);
            mob.rotationY = Math.atan2(dx, dz);
          }
          continue;
        }

        const discipleTargetable =
          Boolean(target.disciple?.unlocked) &&
          Boolean(target.disciple?.alive) &&
          target.disciple.mode !== 'home' &&
          !target.fusion.active;
        const distToPlayerRaw = distance3D(mob.position, target.position);
        const distToDisciple = discipleTargetable
          ? distance3D(mob.position, target.disciple.position)
          : Infinity;
        const attackingDisciple = discipleTargetable && distToDisciple < distToPlayerRaw;
        const targetPos = attackingDisciple ? target.disciple.position : target.position;
        const distToPlayer = attackingDisciple ? distToDisciple : distToPlayerRaw;
        const dx = targetPos.x - mob.position.x;
        const dz = targetPos.z - mob.position.z;
        mob.rotationY = Math.atan2(dx, dz);

        if (mob.aiState === 'windup') {
          if (now >= mob.windupUntil) {
            // Execute telegraph attack
            mob.aiState = 'chase';
            mob.nextAttackAt = now + tpl.attackCooldownMs;
            if (distToPlayer <= tpl.attackRange + 2.8) {
              const raw = Math.round(mob.attack * (0.9 + Math.random() * 0.2));
              if (attackingDisciple) {
                this.damageDisciple(target, raw, mob.instanceId, now);
              } else {
                const clan = target.clanId ? this.clans.get(target.clanId) : undefined;
                const defMult = clan ? 1 + clan.defBonusPct / 100 : 1;
                const baseMitigated = calculateMitigatedDamage(
                  raw,
                  target.stats.defense * defMult,
                  target.race === 'namekiano',
                );
                const mitigated = hasActiveAmulet(target, 'bua_da_trau', now)
                  ? Math.max(1, Math.round(baseMitigated * 0.7))
                  : baseMitigated;
                target.stats.hp = Math.max(target.tournamentActive ? 1 : 0, target.stats.hp - mitigated);
                if (target.stats.hp <= 0 && !target.tournamentActive) {
                  this.markPlayerDefeated(target, now);
                }
                // Fase 14: Damage Reflect sub-stat
                const defSpecials = getEquippedSpecialStats(target);
                if (defSpecials.reflectPct > 0 && mitigated > 0 && mob.hp > 0) {
                  const reflected = Math.max(1, Math.round(mitigated * (defSpecials.reflectPct / 100)));
                  mob.hp = Math.max(1, mob.hp - reflected);
                }
                const evt: DamageEvent = {
                  sourceId: mob.instanceId,
                  targetId: target.id,
                  targetKind: 'player',
                  rawDamage: raw,
                  mitigatedDamage: mitigated,
                  isCrit: false,
                  position: { ...target.position, y: target.position.y + 2.3 },
                  color: '#f87171',
                  timestamp: now,
                };
                this.broadcastToZone(zoneId, {
                  type: 'player_damaged',
                  playerId: target.id,
                  damageEvent: evt,
                  hp: target.stats.hp,
                  maxHp: target.stats.maxHp,
                  respawnAt: target.isDead ? target.respawnAt : undefined,
                });
              }
            }
          }
          continue;
        }

        if (mob.archetype === 'boss' && now >= (this.nextBossSpecialAt.get(mob.instanceId) ?? 0)) {
          // Fase 6 & 13: Telegraphed red danger zone (devastating multi-blast for Super Bosses)
          const isSuper = Boolean(mob.isSuperBoss);
          this.nextBossSpecialAt.set(
            mob.instanceId,
            now + (isSuper ? SUPER_BOSS_CONSTANTS.AOE_COOLDOWN_MS : 5200),
          );
          const count = isSuper ? 4 : Math.random() < 0.5 ? 1 : 3;
          const radius = isSuper ? 7.2 : count === 1 ? 8.5 : 5.2;
          for (let i = 0; i < count; i++) {
            const ox = count === 1 ? 0 : (Math.random() - 0.5) * (isSuper ? 18 : 14);
            const oz = count === 1 ? 0 : (Math.random() - 0.5) * (isSuper ? 18 : 14);
            const px = target.position.x + ox;
            const pz = target.position.z + oz;
            const dz: DangerZoneEvent = {
              id: `dz_${crypto.randomBytes(3).toString('hex')}`,
              zoneId,
              position: { x: px, y: getGroundHeight(px, pz, zoneId) + 0.12, z: pz },
              radius,
              durationMs: COMBAT_CONSTANTS.BOSS_TELEGRAPH_MS,
              explodeAt: now + COMBAT_CONSTANTS.BOSS_TELEGRAPH_MS,
              damage: Math.round(tpl.attack * (isSuper ? 1.65 : count === 1 ? 1.45 : 1.15)),
            };
            this.activeDangerZones.push(dz);
            this.broadcastToZone(zoneId, { type: 'danger_zone_spawn', dangerZone: dz });
          }
        }

        if (distToPlayer <= tpl.attackRange) {
          if (now >= mob.nextAttackAt) {
            mob.aiState = 'windup';
            mob.windupUntil = now + 520; // Visible red telegraph windup
            this.broadcastToZone(zoneId, { type: 'mob_updated', mob });
          }
        } else {
          mob.aiState = 'chase';
          const len = Math.hypot(dx, dz) || 1;
          const step = Math.min(distToPlayer - 2.0, tpl.moveSpeed * dt);
          mob.position.x += (dx / len) * step;
          mob.position.z += (dz / len) * step;
          mob.position.y = getGroundHeight(mob.position.x, mob.position.z, zoneId);
        }
      }

      // Broadcast mob positions every 200ms (5 Hz) to keep network crisp & light
      if (this.mobBroadcastCounter % 2 === 0) {
        if (isExcursionZone) {
          for (const p of zonePlayers) {
            for (const c of this.sockets) {
              if (c.playerId === p.id) {
                this.sendToClient(c, {
                  type: 'zone_state',
                  zoneId,
                  mobs: this.getZoneMobs(zoneId, p.id),
                  loot: this.getZoneLoot(zoneId, p.id),
                  dragonBalls: [],
                  players: [],
                });
              }
            }
          }
        } else {
          this.broadcastToZone(zoneId, {
            type: 'zone_state',
            zoneId,
            mobs: this.getZoneMobs(zoneId),
            loot: this.getZoneLoot(zoneId),
            dragonBalls: this.getZoneDragonBalls(zoneId),
            players: zonePlayers.map((p) => this.toSnapshot(p)),
          });
        }
      }
    }
  }

  // Fase 13: Spawn a random Super Boss (SuperBroly, Cooler, CellPerfecto, MajinBuu) in Zone 3+ (never Aru Village or Paozu)
  spawnRandomSuperBoss(preferredZoneId?: ZoneId, preferredBossId?: string): MobState | null {
    const bossId =
      preferredBossId && MOB_TEMPLATES[preferredBossId]?.isSuperBoss
        ? preferredBossId
        : SUPER_BOSS_IDS[Math.floor(Math.random() * SUPER_BOSS_IDS.length)];
    const tpl = MOB_TEMPLATES[bossId];
    if (!tpl) return null;
    const eligibleZones = ZONE_ORDER.slice(2);
    const zoneId =
      preferredZoneId && eligibleZones.includes(preferredZoneId) && ZONES[preferredZoneId]
        ? preferredZoneId
        : eligibleZones[Math.floor(Math.random() * eligibleZones.length)];
    const zone = ZONES[zoneId];
    const angle = Math.random() * Math.PI * 2;
    const dist = 16 + Math.random() * 14;
    const sx = zone.spawnPoint.x + Math.cos(angle) * dist;
    const sz = zone.spawnPoint.z + Math.sin(angle) * dist;
    const sy = getGroundHeight(sx, sz, zoneId);
    const now = Date.now();
    const mob: MobState = {
      instanceId: `superboss_${crypto.randomBytes(4).toString('hex')}`,
      templateId: tpl.id,
      zoneId,
      name: tpl.name,
      archetype: 'boss',
      position: { x: sx, y: sy, z: sz },
      spawnPos: { x: sx, y: sy, z: sz },
      patrolTarget: { x: sx, y: sy, z: sz },
      rotationY: 0,
      hp: tpl.maxHp,
      maxHp: tpl.maxHp,
      attack: tpl.attack,
      defense: tpl.defense,
      alive: true,
      respawnAt: 0,
      targetPlayerId: null,
      aiState: 'patrol',
      windupUntil: 0,
      stunnedUntil: 0,
      nextAttackAt: 0,
      scale: tpl.scale,
      primaryColor: tpl.primaryColor,
      accentColor: tpl.accentColor,
      hitFlashUntil: 0,
      isSuperBoss: true,
    };

    const list = this.mobsByZone.get(zoneId) ?? [];
    list.push(mob);
    this.mobsByZone.set(zoneId, list);
    this.activeSuperBossId = mob.instanceId;
    this.mobLastHitAt.set(mob.instanceId, now);
    this.nextBossSpecialAt.set(mob.instanceId, now + 3500);
    this.broadcastToZone(zoneId, { type: 'mob_updated', mob });
    this.broadcastGlobal({
      type: 'global_announcement',
      message: `¡El Jefe ${tpl.name} acaba de aparecer en ${zone.name}!`,
      tone: 'boss',
    });
    return mob;
  }

  getActiveWorldEvent(): WorldEventState | null {
    return this.activeWorldEvent ? { ...this.activeWorldEvent } : null;
  }

  private tickWorldEvent(now: number): void {
    if (this.activeWorldEvent) {
      if (now >= this.activeWorldEvent.endsAt) {
        this.endWorldEvent(now, `El evento "${this.activeWorldEvent.name}" ha finalizado.`);
      }
      return;
    }
    if (now >= this.nextWorldEventAt) {
      this.startRandomWorldEvent(now);
    }
  }

  startRandomWorldEvent(now = Date.now(), forcedId?: WorldEventId): WorldEventState {
    if (this.activeWorldEvent) {
      this.endWorldEvent(now);
    }
    const pool: WorldEventId[] = ['lluvia_ki', 'fiebre_zeni', 'invasion_enemiga', 'despertar_esferas'];
    const filtered = this.lastWorldEventId ? pool.filter((id) => id !== this.lastWorldEventId) : pool;
    const id = forcedId ?? filtered[Math.floor(Math.random() * filtered.length)];
    this.lastWorldEventId = id;

    let ev: WorldEventState;
    if (id === 'lluvia_ki') {
      ev = {
        id,
        name: 'Tormenta de Ki',
        description: '+45% de ganancia de Poder (PL) y XP en todos los mapas.',
        accentColor: '#38bdf8',
        startedAt: now,
        endsAt: now + WORLD_EVENT_CONSTANTS.EVENT_DURATION_MS,
        bonusLabel: '+45% PL / XP',
      };
    } else if (id === 'fiebre_zeni') {
      ev = {
        id,
        name: 'Fiebre de Zeni',
        description: 'Todos los enemigos sueltan el doble de Zeni (×2).',
        accentColor: '#facc15',
        startedAt: now,
        endsAt: now + WORLD_EVENT_CONSTANTS.EVENT_DURATION_MS,
        bonusLabel: '×2 Zeni',
      };
    } else if (id === 'despertar_esferas') {
      ev = {
        id,
        name: 'Resonancia de Esferas',
        description: 'Probabilidad extra de Fragmentos de Esfera y +35% XP/Zeni en jefes.',
        accentColor: '#fb923c',
        startedAt: now,
        endsAt: now + WORLD_EVENT_CONSTANTS.EVENT_DURATION_MS,
        bonusLabel: '+Fragmentos & Jefes',
      };
    } else {
      const targetZones: ZoneId[] = ['pueblo_aru', 'montana_paozu', 'planeta_namek'];
      const zId = targetZones[Math.floor(Math.random() * targetZones.length)];
      const zCfg = ZONES[zId];
      const tplId = zId === 'planeta_namek' ? 'soldier' : zId === 'montana_paozu' ? 'bandit' : 'saibaman';
      const tpl = MOB_TEMPLATES[tplId];
      const zMobs = this.mobsByZone.get(zId) ?? [];
      for (let i = 0; i < WORLD_EVENT_CONSTANTS.INVASION_COUNT; i++) {
        const ang = (i / WORLD_EVENT_CONSTANTS.INVASION_COUNT) * Math.PI * 2;
        const rad = 14 + Math.random() * 10;
        const x = zCfg.spawnPoint.x + Math.cos(ang) * rad;
        const z = zCfg.spawnPoint.z + Math.sin(ang) * rad;
        const y = getGroundHeight(x, z, zId);
        zMobs.push({
          instanceId: `ev_${crypto.randomBytes(4).toString('hex')}`,
          templateId: tplId,
          zoneId: zId,
          name: `${tpl.name} (Invasor)`,
          archetype: tpl.archetype,
          position: { x, y, z },
          spawnPos: { x, y, z },
          patrolTarget: { x, y, z },
          rotationY: 0,
          hp: Math.round(tpl.maxHp * 1.45),
          maxHp: Math.round(tpl.maxHp * 1.45),
          attack: Math.round(tpl.attack * 1.25),
          defense: Math.round(tpl.defense * 1.2),
          alive: true,
          respawnAt: now + 999_999_999,
          targetPlayerId: null,
          aiState: 'patrol',
          windupUntil: 0,
          stunnedUntil: 0,
          nextAttackAt: 0,
          scale: tpl.scale * 1.18,
          primaryColor: '#ef4444',
          accentColor: '#fde047',
          hitFlashUntil: 0,
          isEventMob: true,
        });
      }
      this.mobsByZone.set(zId, zMobs);
      ev = {
        id,
        name: `Invasión en ${zCfg.name}`,
        description: `¡Repele ${WORLD_EVENT_CONSTANTS.INVASION_COUNT} invasores para ganar Piedras de Mejora!`,
        accentColor: '#f87171',
        startedAt: now,
        endsAt: now + WORLD_EVENT_CONSTANTS.EVENT_DURATION_MS,
        zoneId: zId,
        zoneName: zCfg.name,
        bonusLabel: '+1 Piedra ★ / baja',
        remainingInvaders: WORLD_EVENT_CONSTANTS.INVASION_COUNT,
      };
    }

    this.activeWorldEvent = ev;
    this.broadcastGlobal({
      type: 'world_event_updated',
      event: this.getActiveWorldEvent(),
    });
    this.broadcastGlobal({
      type: 'global_announcement',
      message: `¡Evento Mundial: ${ev.name}! ${ev.description}`,
      tone: 'info',
    });
    return { ...ev };
  }

  private endWorldEvent(now: number, reason?: string): void {
    const prev = this.activeWorldEvent;
    if (!prev) return;
    if (prev.id === 'invasion_enemiga' && prev.zoneId) {
      const zMobs = this.mobsByZone.get(prev.zoneId);
      if (zMobs) {
        this.mobsByZone.set(
          prev.zoneId,
          zMobs.filter((m) => !m.isEventMob),
        );
      }
    }
    this.activeWorldEvent = null;
    this.nextWorldEventAt = now + WORLD_EVENT_CONSTANTS.INTERVAL_BETWEEN_EVENTS_MS;
    this.broadcastGlobal({
      type: 'world_event_updated',
      event: null,
    });
    if (reason) {
      this.broadcastGlobal({
        type: 'global_announcement',
        message: reason,
        tone: 'info',
      });
    }
  }

  private tickDisciple(player: PlayerState, dt: number, now: number): void {
    const d = player.disciple;
    if (!d || !d.unlocked) return;
    if (player.fusion.active || d.mode === 'home') {
      d.stats.hp = clamp(d.stats.hp + d.stats.maxHp * 0.04 * dt, 0, d.stats.maxHp);
      d.stats.ki = clamp(d.stats.ki + d.stats.maxKi * 0.06 * dt, 0, d.stats.maxKi);
      return;
    }

    if (!d.alive) {
      if (now >= d.respawnAt) {
        d.alive = true;
        d.respawnAt = 0;
        d.stats.hp = d.stats.maxHp;
        d.stats.ki = d.stats.maxKi;
        d.position = { ...player.position, x: player.position.x + 3.0 };
        this.broadcastToZone(player.zoneId, {
          type: 'player_updated',
          player: this.toSnapshot(player),
        });
        this.pushSelfSync(player, `¡${d.name} ha revivido y vuelve al combate!`);
      }
      return;
    }

    // Gentle passive regen
    const regenRate = d.race === 'namekiano' ? 0.035 : 0.015;
    d.stats.hp = clamp(d.stats.hp + d.stats.maxHp * regenRate * dt, 1, d.stats.maxHp);
    d.stats.ki = clamp(d.stats.ki + d.stats.maxKi * 0.04 * dt, 0, d.stats.maxKi);

    const rawMobs = this.mobsByZone.get(player.zoneId) ?? [];
    const mobs =
      player.zoneId === 'excursion_dimensional'
        ? rawMobs.filter((m) => m.excursionOwnerId === player.id)
        : rawMobs;
    let targetMob: MobState | undefined;

    if (d.mode === 'attack') {
      targetMob = mobs
        .filter((m) => m.alive && distance3D(player.position, m.position) <= SOCIAL_CONSTANTS.DISCIPLE_AGGRO_RANGE)
        .sort((a, b) => distance3D(d.position, a.position) - distance3D(d.position, b.position))[0];
    } else if (d.mode === 'protect') {
      targetMob = mobs
        .filter(
          (m) =>
            m.alive &&
            (m.targetPlayerId === player.id || distance3D(player.position, m.position) <= 13),
        )
        .sort((a, b) => distance3D(player.position, a.position) - distance3D(player.position, b.position))[0];
    }

    const followAnchor: Vec3 = {
      x: player.position.x + Math.cos(player.rotationY + 1.2) * 3.1,
      y: getGroundHeight(player.position.x + Math.cos(player.rotationY + 1.2) * 3.1, player.position.z - Math.sin(player.rotationY + 1.2) * 3.1, player.zoneId),
      z: player.position.z - Math.sin(player.rotationY + 1.2) * 3.1,
    };

    const dest = targetMob ? targetMob.position : followAnchor;
    const dx = dest.x - d.position.x;
    const dz = dest.z - d.position.z;
    const dist = Math.hypot(dx, dz);

    if (dist > (targetMob ? SOCIAL_CONSTANTS.DISCIPLE_ATTACK_RANGE - 1.2 : 1.0)) {
      const speed = targetMob ? 11.5 : 10.5;
      const step = Math.min(dist, speed * dt);
      d.position.x += (dx / (dist || 1)) * step;
      d.position.z += (dz / (dist || 1)) * step;
      d.position.y = getGroundHeight(d.position.x, d.position.z, player.zoneId);
      d.rotationY = Math.atan2(dx, dz);
    }

    // Teleport back if too far from master
    if (distance3D(d.position, player.position) > 36) {
      d.position = { ...followAnchor };
    }

    if (
      now >= d.lastAttackAt + SOCIAL_CONSTANTS.DISCIPLE_ATTACK_COOLDOWN_MS &&
      this.tryCastDiscipleUniqueSkill(player, targetMob, mobs, now)
    ) {
      d.lastAttackAt = now;
      return;
    }

    if (
      targetMob &&
      dist <= SOCIAL_CONSTANTS.DISCIPLE_ATTACK_RANGE &&
      now >= d.lastAttackAt + SOCIAL_CONSTANTS.DISCIPLE_ATTACK_COOLDOWN_MS
    ) {
      d.lastAttackAt = now;
      const isCrit = Math.random() * 100 < d.stats.critChance;
      const raw = Math.round(d.stats.attack * (isCrit ? d.stats.critMultiplier : 1) * (0.9 + Math.random() * 0.2));
      const dmg = calculateMitigatedDamage(raw, targetMob.defense, false);
      targetMob.hp = Math.max(0, targetMob.hp - dmg);
      targetMob.hitFlashUntil = now + 150;
      if (targetMob.aiState === 'patrol') targetMob.aiState = 'chase';

      // Disciple earns its own PL, XP & PotentialPoints and auto-upgrades stats! (x2 with Bùa Đệ Tử)
      const deTuMult = hasActiveAmulet(player, 'bua_de_tu', now) ? 2 : 1;
      d.powerLevel += Math.max(1, Math.round(dmg * 0.09)) * deTuMult;
      this.grantDiscipleXp(player, Math.max(4, Math.round(dmg * 0.14)) * deTuMult, now);

      this.broadcastToZone(player.zoneId, {
        type: 'combat_vfx',
        sourceId: `${player.id}_disciple`,
        vfx: 'ki_blast',
        origin: { ...d.position, y: d.position.y + 1.4 },
        target: { ...targetMob.position, y: targetMob.position.y + 1.3 },
        color: RACE_CONFIGS[d.race].kiBlastColor,
      });

      if (targetMob.hp <= 0) {
        const tpl = MOB_TEMPLATES[targetMob.templateId];
        targetMob.alive = false;
        targetMob.respawnAt = now + tpl.respawnMs;
        targetMob.targetPlayerId = null;
        targetMob.aiState = 'patrol';
        d.kills += 1;
        d.powerLevel += Math.round(tpl.powerReward * 0.55) * deTuMult;
        this.grantDiscipleXp(player, Math.max(18, Math.round(tpl.powerReward * 0.32)) * deTuMult, now);
        player.powerLevel += Math.round(tpl.powerReward * 0.45);
        player.zeni += Math.round((tpl.zeniMin + tpl.zeniMax) * 0.25);
        this.advanceQuestOnKill(player, targetMob);
        if (player.zoneId === 'excursion_dimensional' && player.excursion?.active) {
          const zMobs = this.mobsByZone.get('excursion_dimensional');
          if (zMobs) {
            const idx = zMobs.findIndex((m) => m.instanceId === targetMob.instanceId);
            if (idx !== -1) zMobs.splice(idx, 1);
          }
          player.excursion.enemiesRemaining = Math.max(
            0,
            (this.mobsByZone.get('excursion_dimensional') ?? []).filter(
              (m) => m.excursionOwnerId === player.id && m.alive,
            ).length,
          );
          if (player.excursion.enemiesRemaining === 0) {
            player.excursion.nextPhaseAt = now + EXCURSION_CONSTANTS.PHASE_BREATHER_MS;
            player.excursion.lastMessage = `¡Fase ${player.excursion.phase} superada! Preparando Fase ${player.excursion.phase + 1}...`;
          }
          this.pushExcursionUpdate(player, player.excursion.enemiesRemaining === 0 ? player.excursion.lastMessage : undefined);
        }
      }
      if (player.zoneId === 'excursion_dimensional') {
        for (const c of this.sockets) {
          if (c.playerId === player.id) {
            this.sendToClient(c, { type: 'mob_updated', mob: targetMob });
          }
        }
      } else {
        this.broadcastToZone(player.zoneId, { type: 'mob_updated', mob: targetMob });
      }
    }
  }

  // ==================== FASE 12: DISCÍPULO (ĐỆ TỬ) ====================

  setDiscipleMode(
    playerId: string,
    mode: DiscipleMode,
  ): { ok: boolean; reason?: string; player?: PlayerState; message?: string } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, reason: 'Jugador no encontrado.' };
    if (!player.disciple.unlocked) {
      return {
        ok: false,
        reason: 'Derrota a Super Broly SSJ en Planeta Namek para desbloquear tu Discípulo.',
      };
    }
    if (!['follow', 'protect', 'attack', 'home'].includes(mode)) {
      return { ok: false, reason: 'Modo inválido.' };
    }
    player.disciple.mode = mode;
    const labels: Record<DiscipleMode, string> = {
      follow: 'Seguir',
      protect: 'Proteger',
      attack: 'Atacar',
      home: 'Descansar',
    };
    return {
      ok: true,
      message: `${player.disciple.name} ahora está en modo ${labels[mode]}.`,
      player: this.clonePlayer(player),
    };
  }

  customizeDisciple(
    playerId: string,
    input: { name?: string; race?: RaceId },
  ): { ok: boolean; reason?: string; player?: PlayerState } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, reason: 'Jugador no encontrado.' };
    if (!player.disciple.unlocked) {
      return {
        ok: false,
        reason: 'Derrota a Super Broly SSJ en Planeta Namek para desbloquear tu Discípulo.',
      };
    }
    if (input.name && input.name.trim()) {
      player.disciple.name = input.name.trim().slice(0, 18);
    }
    if (input.race && input.race in RACE_CONFIGS) {
      player.disciple.race = input.race;
      player.disciple.unlockedSkills = [];
      recalculateDiscipleStats(player.disciple);
      this.checkDiscipleSkillUnlocks(player, Date.now(), false);
    }
    return { ok: true, player: this.clonePlayer(player) };
  }

  upgradeDiscipleStat(
    playerId: string,
    stat: StatKey,
  ): { ok: boolean; reason?: string; player?: PlayerState } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, reason: 'Jugador no encontrado.' };
    if (!player.disciple.unlocked) {
      return {
        ok: false,
        reason: 'Derrota a Super Broly SSJ en Planeta Namek para desbloquear tu Discípulo.',
      };
    }
    const validStats: StatKey[] = ['maxHp', 'maxKi', 'attack', 'defense', 'critChance'];
    if (!validStats.includes(stat)) return { ok: false, reason: 'Estadística inválida.' };
    const cost = getStatUpgradeCost(player.disciple.race, stat, player.disciple.upgrades[stat]);
    if (player.disciple.potentialPoints < cost) {
      return { ok: false, reason: `Tu Discípulo necesita ${cost} Pts.` };
    }
    player.disciple.potentialPoints -= cost;
    player.disciple.upgrades[stat] += 1;
    player.disciple.powerLevel += 10;
    recalculateDiscipleStats(player.disciple);
    return { ok: true, player: this.clonePlayer(player) };
  }

  equipDiscipleItem(
    playerId: string,
    itemId: ItemId,
  ): { ok: boolean; reason?: string; message?: string; player?: PlayerState } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, reason: 'Jugador no encontrado.' };
    if (!player.disciple.unlocked) {
      return {
        ok: false,
        reason: 'Derrota a Super Broly SSJ en Planeta Namek para desbloquear tu Discípulo.',
      };
    }
    if (player.isTrading) {
      return { ok: false, reason: 'Inventario bloqueado durante un Comercio Seguro.' };
    }
    const def = ITEM_CATALOG[itemId];
    if (!def || def.kind !== 'equipment' || !def.slot) {
      return { ok: false, reason: 'Este ítem no es equipable.' };
    }
    const discipleSlots: DiscipleSlot[] = ['armor', 'pants', 'boots', 'gloves', 'radar'];
    const targetSlot = def.slot === 'accessory' ? 'radar' : def.slot;
    if (!discipleSlots.includes(targetSlot as DiscipleSlot)) {
      return { ok: false, reason: 'Ranura incompatible con el Discípulo.' };
    }
    const owned = player.inventory.find((i) => i.id === itemId && i.count > 0);
    if (!owned) return { ok: false, reason: 'No tienes este equipo en tu mochila.' };

    const slot = targetSlot as DiscipleSlot;
    const prev = player.disciple.equipped[slot];
    if (prev) this.addInventoryItem(player, prev, 1);

    owned.count -= 1;
    player.disciple.equipped[slot] = itemId;
    recalculateDiscipleStats(player.disciple);
    return {
      ok: true,
      message: `Equipaste ${def.name} en ${player.disciple.name}.`,
      player: this.clonePlayer(player),
    };
  }

  unequipDiscipleSlot(
    playerId: string,
    slot: DiscipleSlot,
  ): { ok: boolean; reason?: string; message?: string; player?: PlayerState } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, reason: 'Jugador no encontrado.' };
    if (!player.disciple.unlocked) {
      return {
        ok: false,
        reason: 'Derrota a Super Broly SSJ en Planeta Namek para desbloquear tu Discípulo.',
      };
    }
    if (player.isTrading) {
      return { ok: false, reason: 'Inventario bloqueado durante un Comercio Seguro.' };
    }
    const current = player.disciple.equipped[slot];
    if (!current) return { ok: false, reason: 'Esa ranura está vacía.' };
    delete player.disciple.equipped[slot];
    this.addInventoryItem(player, current, 1);
    recalculateDiscipleStats(player.disciple);
    return {
      ok: true,
      message: `Recuperaste ${ITEM_CATALOG[current].name} a tu mochila.`,
      player: this.clonePlayer(player),
    };
  }

  // ==================== FASE 8 & 12: FUSIÓN POTHALA ====================

  triggerPothalaFusion(
    playerId: string,
    kind: 'pothala' | 'dance' = 'pothala',
  ): { ok: boolean; reason?: string; message?: string; player?: PlayerState } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, reason: 'Jugador no encontrado.' };
    if (!player.disciple.unlocked) {
      return {
        ok: false,
        reason: 'Derrota a Super Broly SSJ en Planeta Namek para desbloquear tu Discípulo.',
      };
    }
    if (!player.disciple.alive) {
      const rem = Math.max(1, Math.ceil((player.disciple.respawnAt - Date.now()) / 1000));
      return {
        ok: false,
        reason: `Tu Discípulo está caído. Revivirá en ${rem}s.`,
      };
    }
    const now = Date.now();
    if (player.fusion.active) {
      return { ok: false, reason: 'Ya estás fusionado.' };
    }
    if (now < player.fusion.cooldownUntil) {
      const remSec = Math.ceil((player.fusion.cooldownUntil - now) / 1000);
      return { ok: false, reason: `Fusión en enfriamiento (${remSec}s).` };
    }
    if (kind === 'pothala') {
      const earrings = player.inventory.find((i) => i.id === 'pendientes_pothala' && i.count > 0);
      if (!earrings) {
        return {
          ok: false,
          reason: 'Compra los Pendientes Pothala en la Tienda (900 Zeni) para fusionarte.',
        };
      }
    }

    const prefix = player.name.slice(0, 3).trim() || 'Gok';
    const suffix = player.disciple.name.slice(-3).trim() || 'eto';
    const fusionName = `${prefix}${suffix}`;
    player.fusion = {
      active: true,
      kind,
      fusionName,
      endsAt: now + SOCIAL_CONSTANTS.FUSION_DURATION_MS,
      cooldownUntil: now + SOCIAL_CONSTANTS.FUSION_COOLDOWN_MS,
      bonusDamageMult:
        kind === 'pothala' ? SOCIAL_CONSTANTS.POTHALA_DAMAGE_MULT : SOCIAL_CONSTANTS.FUSION_DAMAGE_MULT,
    };
    player.stats.hp = player.stats.maxHp;
    player.stats.ki = player.stats.maxKi;
    this.broadcastToZone(player.zoneId, {
      type: 'player_updated',
      player: this.toSnapshot(player),
    });
    this.broadcastGlobal({
      type: 'global_announcement',
      message: `¡${player.name} y ${player.disciple.name} se fusionaron en ${fusionName} (${kind === 'pothala' ? 'Pothala' : 'Danza'})!`,
      tone: 'info',
    });
    return {
      ok: true,
      message: `¡Fusión ${fusionName} activa por 3 minutos (×${player.fusion.bonusDamageMult.toFixed(2)} daño)!`,
      player: this.clonePlayer(player),
    };
  }

  cancelFusion(playerId: string): { ok: boolean; player?: PlayerState } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false };
    player.fusion.active = false;
    player.fusion.kind = 'none';
    player.fusion.fusionName = '';
    player.fusion.bonusDamageMult = 1;
    this.broadcastToZone(player.zoneId, {
      type: 'player_updated',
      player: this.toSnapshot(player),
    });
    return { ok: true, player: this.clonePlayer(player) };
  }

  // ==================== FASE 8: PARTY & CLANES (BANG HỘI) ====================

  getSocialSnapshot(playerId: string): {
    party: PartyState | null;
    clan: ClanState | null;
    clans: Array<{ id: string; name: string; tag: string; level: number; memberCount: number; defBonusPct: number; kiRegenBonusPct: number }>;
    nearbyPlayers: Array<{ id: string; name: string; race: RaceId; powerLevel: number; clanTag: string | null }>;
    tournament: TournamentState;
    ranking: TournamentRankEntry[];
    trade: TradeSessionState | null;
  } {
    const player = this.players.get(playerId);
    const party = player?.partyId ? (this.parties.get(player.partyId) ?? null) : null;
    const clan = player?.clanId ? (this.clans.get(player.clanId) ?? null) : null;
    const clans = [...this.clans.values()].map((c) => ({
      id: c.id,
      name: c.name,
      tag: c.tag,
      level: c.level,
      memberCount: c.members.length,
      defBonusPct: c.defBonusPct,
      kiRegenBonusPct: c.kiRegenBonusPct,
    }));
    const nearbyPlayers = player
      ? [...this.players.values()]
          .filter((p) => p.id !== player.id)
          .map((p) => ({
            id: p.id,
            name: p.name,
            race: p.race,
            powerLevel: p.powerLevel,
            clanTag: p.clanTag,
          }))
      : [];

    if (party) {
      party.members = party.members
        .map((m) => {
          const live = this.players.get(m.id);
          return live
            ? {
                id: live.id,
                name: live.name,
                race: live.race,
                hp: Math.round(live.stats.hp),
                maxHp: live.stats.maxHp,
                ki: Math.round(live.stats.ki),
                maxKi: live.stats.maxKi,
                powerLevel: live.powerLevel,
                zoneId: live.zoneId,
              }
            : m;
        })
        .filter((m) => this.players.has(m.id));
    }

    return {
      party: party ? { ...party, members: party.members.map((m) => ({ ...m })) } : null,
      clan: clan
        ? { ...clan, members: [...clan.members], chatLog: clan.chatLog.slice(-25) }
        : null,
      clans,
      nearbyPlayers,
      tournament: this.getOrCreateTournament(playerId),
      ranking: this.getTournamentRanking(),
      trade: this.trades.get(playerId) ?? null,
    };
  }

  inviteParty(
    playerId: string,
    targetPlayerId?: string,
  ): { ok: boolean; reason?: string; message?: string; party?: PartyState } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, reason: 'Jugador no encontrado.' };

    let party = player.partyId ? this.parties.get(player.partyId) : undefined;
    if (!party) {
      const id = `pt_${crypto.randomBytes(3).toString('hex')}`;
      party = {
        id,
        leaderId: player.id,
        members: [
          {
            id: player.id,
            name: player.name,
            race: player.race,
            hp: Math.round(player.stats.hp),
            maxHp: player.stats.maxHp,
            ki: Math.round(player.stats.ki),
            maxKi: player.stats.maxKi,
            powerLevel: player.powerLevel,
            zoneId: player.zoneId,
          },
        ],
      };
      this.parties.set(id, party);
      player.partyId = id;
    }

    if (targetPlayerId) {
      const target = this.players.get(targetPlayerId);
      if (!target) return { ok: false, reason: 'El jugador objetivo no está conectado.' };
      if (party.members.length >= SOCIAL_CONSTANTS.PARTY_MAX_MEMBERS) {
        return { ok: false, reason: 'Grupo lleno (máx. 5 miembros).' };
      }
      if (!party.members.some((m) => m.id === target.id)) {
        party.members.push({
          id: target.id,
          name: target.name,
          race: target.race,
          hp: Math.round(target.stats.hp),
          maxHp: target.stats.maxHp,
          ki: Math.round(target.stats.ki),
          maxKi: target.stats.maxKi,
          powerLevel: target.powerLevel,
          zoneId: target.zoneId,
        });
        target.partyId = party.id;
      }
      return { ok: true, message: `${target.name} se unió a tu Grupo (+15% PL/Zeni).`, party };
    }

    return { ok: true, message: 'Grupo listo (+15% PL y Zeni compartido con aliados).', party };
  }

  leaveParty(playerId: string): { ok: boolean; message?: string } {
    const player = this.players.get(playerId);
    if (!player || !player.partyId) return { ok: false };
    const party = this.parties.get(player.partyId);
    if (party) {
      party.members = party.members.filter((m) => m.id !== playerId);
      if (party.members.length === 0) this.parties.delete(party.id);
    }
    player.partyId = null;
    return { ok: true, message: 'Saliste del Grupo.' };
  }

  createClan(
    playerId: string,
    name: string,
    tag: string,
  ): { ok: boolean; reason?: string; clan?: ClanState; player?: PlayerState } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, reason: 'Jugador no encontrado.' };
    if (player.clanId) return { ok: false, reason: 'Ya perteneces a un clan.' };
    const cleanName = name.trim().slice(0, 20);
    const cleanTag = tag.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
    if (cleanName.length < 3 || cleanTag.length < 2) {
      return { ok: false, reason: 'Nombre mín. 3 letras y etiqueta de 2–4 caracteres.' };
    }
    if (player.zeni < SOCIAL_CONSTANTS.CLAN_CREATE_COST_ZENI) {
      return {
        ok: false,
        reason: `Crear un clan cuesta ${SOCIAL_CONSTANTS.CLAN_CREATE_COST_ZENI.toLocaleString('es-ES')} Zeni.`,
      };
    }
    player.zeni -= SOCIAL_CONSTANTS.CLAN_CREATE_COST_ZENI;
    const id = `clan_${crypto.randomBytes(3).toString('hex')}`;
    const clan: ClanState = {
      id,
      name: cleanName,
      tag: cleanTag,
      leaderId: player.id,
      leaderName: player.name,
      level: 1,
      donations: 0,
      members: [
        {
          id: player.id,
          name: player.name,
          race: player.race,
          powerLevel: player.powerLevel,
          role: 'leader',
        },
      ],
      chatLog: [
        {
          id: `cmsg_${Date.now()}`,
          sender: 'Sistema',
          text: `¡Clan ${cleanName} [${cleanTag}] fundado por ${player.name}!`,
          at: Date.now(),
        },
      ],
      defBonusPct: 6,
      kiRegenBonusPct: 8,
    };
    this.clans.set(id, clan);
    player.clanId = id;
    player.clanTag = cleanTag;
    this.broadcastToZone(player.zoneId, {
      type: 'player_updated',
      player: this.toSnapshot(player),
    });
    return { ok: true, clan, player: this.clonePlayer(player) };
  }

  joinClan(
    playerId: string,
    clanId: string,
  ): { ok: boolean; reason?: string; clan?: ClanState; player?: PlayerState } {
    const player = this.players.get(playerId);
    const clan = this.clans.get(clanId);
    if (!player || !clan) return { ok: false, reason: 'Clan no encontrado.' };
    if (player.clanId) return { ok: false, reason: 'Primero sal de tu clan actual.' };
    clan.members.push({
      id: player.id,
      name: player.name,
      race: player.race,
      powerLevel: player.powerLevel,
      role: 'member',
    });
    player.clanId = clan.id;
    player.clanTag = clan.tag;
    this.broadcastToZone(player.zoneId, {
      type: 'player_updated',
      player: this.toSnapshot(player),
    });
    return { ok: true, clan, player: this.clonePlayer(player) };
  }

  leaveClan(playerId: string): { ok: boolean; player?: PlayerState } {
    const player = this.players.get(playerId);
    if (!player || !player.clanId) return { ok: false };
    const clan = this.clans.get(player.clanId);
    if (clan) {
      clan.members = clan.members.filter((m) => m.id !== playerId);
    }
    player.clanId = null;
    player.clanTag = null;
    this.broadcastToZone(player.zoneId, {
      type: 'player_updated',
      player: this.toSnapshot(player),
    });
    return { ok: true, player: this.clonePlayer(player) };
  }

  donateClan(playerId: string): { ok: boolean; reason?: string; message?: string; clan?: ClanState; player?: PlayerState } {
    const player = this.players.get(playerId);
    if (!player || !player.clanId) return { ok: false, reason: 'No estás en un clan.' };
    const clan = this.clans.get(player.clanId);
    if (!clan) return { ok: false, reason: 'Clan no encontrado.' };
    if (player.zeni < SOCIAL_CONSTANTS.CLAN_DONATE_AMOUNT) {
      return { ok: false, reason: `Necesitas ${SOCIAL_CONSTANTS.CLAN_DONATE_AMOUNT} Zeni.` };
    }
    player.zeni -= SOCIAL_CONSTANTS.CLAN_DONATE_AMOUNT;
    clan.donations += SOCIAL_CONSTANTS.CLAN_DONATE_AMOUNT;
    clan.level = 1 + Math.floor(clan.donations / 20_000);
    clan.defBonusPct = Math.min(30, 4 + clan.level * 2);
    clan.kiRegenBonusPct = Math.min(40, 6 + clan.level * 2);
    return {
      ok: true,
      message: `Donaste ${SOCIAL_CONSTANTS.CLAN_DONATE_AMOUNT} Zeni (Clan Nv.${clan.level}: +${clan.defBonusPct}% DEF, +${clan.kiRegenBonusPct}% Ki).`,
      clan,
      player: this.clonePlayer(player),
    };
  }

  sendClanChat(
    playerId: string,
    text: string,
  ): { ok: boolean; reason?: string; clan?: ClanState } {
    const player = this.players.get(playerId);
    if (!player || !player.clanId) return { ok: false, reason: 'Únete a un clan primero.' };
    const clan = this.clans.get(player.clanId);
    if (!clan) return { ok: false, reason: 'Clan no encontrado.' };
    const clean = text.trim().replace(/^\/c\s+/i, '').slice(0, 120);
    if (!clean) return { ok: false, reason: 'Escribe un mensaje.' };
    const msg = {
      id: `cm_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      sender: player.name,
      text: clean,
      at: Date.now(),
    };
    clan.chatLog.push(msg);
    if (clan.chatLog.length > 40) clan.chatLog.shift();
    this.broadcastGlobal({ type: 'clan_chat', clanId: clan.id, message: msg });
    return { ok: true, clan };
  }

  // ==================== FASE 9: TORNEO PvP 1v1 ====================

  private getOrCreateTournament(playerId: string): TournamentState {
    const player = this.players.get(playerId);
    let t = this.tournaments.get(playerId);
    if (!t) {
      t = {
        active: false,
        phase: 'idle',
        countdownEndsAt: 0,
        opponentId: '',
        opponentName: '',
        opponentRace: 'saiyan',
        opponentHp: 0,
        opponentMaxHp: 0,
        opponentPowerLevel: 0,
        isBot: true,
        wins: player?.tournamentWins ?? 0,
        points: player?.tournamentPoints ?? 0,
      };
      this.tournaments.set(playerId, t);
    }
    if (player) {
      t.wins = player.tournamentWins;
      t.points = player.tournamentPoints;
    }
    return { ...t };
  }

  getTournamentRanking(): TournamentRankEntry[] {
    const entries: TournamentRankEntry[] = [...this.players.values()].map((p) => ({
      playerId: p.id,
      name: p.name,
      race: p.race,
      points: p.tournamentPoints,
      wins: p.tournamentWins,
    }));
    entries.sort((a, b) => b.points - a.points);
    return entries.slice(0, 8);
  }

  startTournament(
    playerId: string,
  ): { ok: boolean; reason?: string; tournament?: TournamentState; player?: PlayerState } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, reason: 'Jugador no encontrado.' };
    if (player.isTrading) return { ok: false, reason: 'Termina tu comercio primero.' };
    const maxHp = Math.max(380, Math.round(player.stats.maxHp * 0.92));
    const t: TournamentState = {
      active: true,
      phase: 'countdown',
      countdownEndsAt: Date.now() + SOCIAL_CONSTANTS.TOURNAMENT_COUNTDOWN_MS,
      opponentId: 'bot_rival_z',
      opponentName: 'Rival Z (Torneo)',
      opponentRace: player.race === 'saiyan' ? 'namekiano' : 'saiyan',
      opponentHp: maxHp,
      opponentMaxHp: maxHp,
      opponentPowerLevel: Math.round(player.powerLevel * 1.05),
      isBot: true,
      wins: player.tournamentWins,
      points: player.tournamentPoints,
    };
    this.tournaments.set(playerId, t);
    player.tournamentActive = true;
    player.stats.hp = player.stats.maxHp;
    player.stats.ki = player.stats.maxKi;
    return { ok: true, tournament: { ...t }, player: this.clonePlayer(player) };
  }

  tournamentStrike(
    playerId: string,
    power: 'normal' | 'heavy' = 'normal',
  ): { ok: boolean; reason?: string; tournament?: TournamentState; player?: PlayerState; damage?: number } {
    const player = this.players.get(playerId);
    const t = this.tournaments.get(playerId);
    if (!player || !t || !t.active || t.phase !== 'fighting') {
      return { ok: false, reason: 'El duelo aún no comienza o ya finalizó.' };
    }
    const mult = power === 'heavy' ? 1.85 : 1.0;
    const kiCost = power === 'heavy' ? 36 : 0;
    if (player.stats.ki < kiCost) return { ok: false, reason: 'Ki insuficiente.' };
    player.stats.ki -= kiCost;
    const { rawDamage } = rollPlayerDamage(player, mult);
    const dmg = calculateMitigatedDamage(rawDamage, 24, t.opponentRace === 'namekiano');
    t.opponentHp = Math.max(1, t.opponentHp - dmg);
    if (t.opponentHp <= 1) {
      t.phase = 'ended';
      t.active = false;
      player.tournamentActive = false;
      player.tournamentWins += 1;
      player.tournamentPoints += 120;
      player.zeni += 1200;
      player.powerLevel += 180;
      t.wins = player.tournamentWins;
      t.points = player.tournamentPoints;
      t.lastResult = `¡VICTORIA! +120 Pts Torneo, +1,200 Zeni y +180 Poder.`;
    }
    return { ok: true, tournament: { ...t }, player: this.clonePlayer(player), damage: dmg };
  }

  leaveTournament(playerId: string): { ok: boolean; tournament?: TournamentState; player?: PlayerState } {
    const player = this.players.get(playerId);
    const t = this.tournaments.get(playerId);
    if (t) {
      t.active = false;
      t.phase = 'idle';
    }
    if (player) player.tournamentActive = false;
    return { ok: true, tournament: this.getOrCreateTournament(playerId), player: player ? this.clonePlayer(player) : undefined };
  }

  // ==================== FASE 9: COMERCIO SEGURO (IS TRADING LOCK) ====================

  openTrade(
    playerId: string,
    partnerId = 'bot_capsule',
  ): { ok: boolean; reason?: string; trade?: TradeSessionState; player?: PlayerState } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, reason: 'Jugador no encontrado.' };
    if (player.tournamentActive) return { ok: false, reason: 'No puedes comerciar durante un torneo.' };
    const partner = this.players.get(partnerId);
    const isBot = !partner;
    const session: TradeSessionState = {
      active: true,
      id: `tr_${crypto.randomBytes(3).toString('hex')}`,
      partnerId: isBot ? 'bot_capsule' : partner.id,
      partnerName: isBot ? 'Mercader Capsule (Bot)' : partner.name,
      partnerIsBot: isBot,
      myOffer: { zeni: 0, items: [] },
      theirOffer: isBot ? { zeni: 0, items: [{ id: 'senzu', count: 2 }] } : { zeni: 0, items: [] },
      myLocked: false,
      theirLocked: isBot,
      myConfirmed: false,
      theirConfirmed: isBot,
      confirmUnlockAt: Date.now() + SOCIAL_CONSTANTS.TRADE_CONFIRM_LOCK_MS,
      status: 'open',
      message: 'Comercio seguro iniciado. Tu inventario está bloqueado (IsTrading = true).',
    };
    player.isTrading = true;
    this.trades.set(playerId, session);
    return { ok: true, trade: session, player: this.clonePlayer(player) };
  }

  updateTradeOffer(
    playerId: string,
    offer: TradeOffer,
  ): { ok: boolean; reason?: string; trade?: TradeSessionState } {
    const player = this.players.get(playerId);
    const session = this.trades.get(playerId);
    if (!player || !session || !session.active) return { ok: false, reason: 'No hay comercio activo.' };
    const safeZeni = clamp(Math.round(offer.zeni || 0), 0, player.zeni);
    const cleanItems: Array<{ id: ItemId; count: number }> = [];
    for (const it of offer.items ?? []) {
      const inv = player.inventory.find((i) => i.id === it.id);
      if (!inv || inv.count <= 0) continue;
      cleanItems.push({ id: it.id, count: clamp(Math.round(it.count), 1, inv.count) });
    }
    session.myOffer = { zeni: safeZeni, items: cleanItems };
    // Anti-scam: editing resets confirmation and restarts 3s lock timer
    session.myLocked = false;
    session.myConfirmed = false;
    session.confirmUnlockAt = Date.now() + SOCIAL_CONSTANTS.TRADE_CONFIRM_LOCK_MS;
    session.message = 'Oferta actualizada. Reiniciando bloqueo de seguridad de 3s.';
    return { ok: true, trade: session };
  }

  lockTrade(playerId: string): { ok: boolean; reason?: string; trade?: TradeSessionState } {
    const session = this.trades.get(playerId);
    if (!session || !session.active) return { ok: false, reason: 'No hay comercio activo.' };
    session.myLocked = true;
    session.confirmUnlockAt = Date.now() + SOCIAL_CONSTANTS.TRADE_CONFIRM_LOCK_MS;
    session.message = 'Oferta fijada. Espera 3 segundos y pulsa Confirmar.';
    return { ok: true, trade: session };
  }

  confirmTrade(
    playerId: string,
  ): { ok: boolean; reason?: string; trade?: TradeSessionState; player?: PlayerState } {
    const player = this.players.get(playerId);
    const session = this.trades.get(playerId);
    if (!player || !session || !session.active) return { ok: false, reason: 'No hay comercio activo.' };
    if (!session.myLocked) return { ok: false, reason: 'Primero bloquea (Fijar) tu oferta.' };
    if (Date.now() < session.confirmUnlockAt) {
      const rem = Math.ceil((session.confirmUnlockAt - Date.now()) / 1000);
      return { ok: false, reason: `Seguridad anti-estafa: espera ${rem}s.` };
    }
    session.myConfirmed = true;

    if (session.myConfirmed && session.theirConfirmed) {
      // Atomic transfer
      if (player.zeni < session.myOffer.zeni) {
        return { ok: false, reason: 'Zeni insuficiente para completar el intercambio.' };
      }
      player.zeni -= session.myOffer.zeni;
      for (const it of session.myOffer.items) {
        const inv = player.inventory.find((i) => i.id === it.id);
        if (inv) inv.count = Math.max(0, inv.count - it.count);
      }
      player.zeni += session.theirOffer.zeni;
      for (const it of session.theirOffer.items) {
        this.addInventoryItem(player, it.id, it.count);
      }
      session.active = false;
      session.status = 'completed';
      session.message = '¡Intercambio completado con éxito!';
      player.isTrading = false;
    }
    return { ok: true, trade: session, player: this.clonePlayer(player) };
  }

  cancelTrade(playerId: string): { ok: boolean; trade?: TradeSessionState; player?: PlayerState } {
    const player = this.players.get(playerId);
    const session = this.trades.get(playerId);
    if (session) {
      session.active = false;
      session.status = 'cancelled';
      session.message = 'Comercio cancelado. Inventario desbloqueado.';
    }
    if (player) player.isTrading = false;
    return { ok: true, trade: session, player: player ? this.clonePlayer(player) : undefined };
  }

  // --- Fase 15: Mazmorra Cuartel Patrulla Roja, Escolta, Cofres Ocultos y Habitación del Tiempo ---
  private todayKey(): string {
    return new Date().toISOString().slice(0, 10);
  }

  private ensureDailyActivities(saved?: Partial<DailyActivitiesState>): DailyActivitiesState {
    const today = this.todayKey();
    if (saved && saved.dateKey === today) {
      return {
        dateKey: today,
        dungeonEntriesLeft: clamp(
          Math.round(saved.dungeonEntriesLeft ?? ADVENTURE_CONSTANTS.DUNGEON_DAILY_LIMIT),
          0,
          ADVENTURE_CONSTANTS.DUNGEON_DAILY_LIMIT,
        ),
        timeChamberSecondsLeft: clamp(
          Number(saved.timeChamberSecondsLeft ?? ADVENTURE_CONSTANTS.TIME_CHAMBER_DAILY_SECONDS),
          0,
          ADVENTURE_CONSTANTS.TIME_CHAMBER_DAILY_SECONDS,
        ),
        timeChamberActive: Boolean(saved.timeChamberActive),
        openedChests: saved.openedChests ? { ...saved.openedChests } : {},
      };
    }
    return {
      dateKey: today,
      dungeonEntriesLeft: ADVENTURE_CONSTANTS.DUNGEON_DAILY_LIMIT,
      timeChamberSecondsLeft: ADVENTURE_CONSTANTS.TIME_CHAMBER_DAILY_SECONDS,
      timeChamberActive: false,
      openedChests: {},
    };
  }

  getAdventureState(playerId: string): {
    ok: boolean;
    daily?: DailyActivitiesState;
    dungeon?: DungeonState | null;
    escort?: EscortState | null;
    player?: PlayerState;
  } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false };
    player.dailyActivities = this.ensureDailyActivities(player.dailyActivities);
    const dg = this.dungeons.get(playerId) ?? null;
    if (dg && dg.active && Date.now() >= dg.endsAt) {
      dg.active = false;
      dg.lastMessage = 'Tiempo agotado (15 min) en el Cuartel Patrulla Roja.';
    }
    return {
      ok: true,
      daily: { ...player.dailyActivities, openedChests: { ...player.dailyActivities.openedChests } },
      dungeon: dg ? { ...dg, rooms: dg.rooms.map((r) => ({ ...r })) } : null,
      escort: this.escorts.get(playerId) ?? null,
      player: this.clonePlayer(player),
    };
  }

  startDungeon(playerId: string): {
    ok: boolean;
    reason?: string;
    dungeon?: DungeonState;
    daily?: DailyActivitiesState;
    player?: PlayerState;
  } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, reason: 'Jugador no encontrado.' };
    const daily = this.ensureDailyActivities(player.dailyActivities);
    player.dailyActivities = daily;
    if (daily.dungeonEntriesLeft <= 0) {
      return {
        ok: false,
        reason: 'Ya usaste tus 2 entradas diarias al Cuartel Patrulla Roja. Vuelve mañana.',
      };
    }
    const existing = this.dungeons.get(playerId);
    if (existing && existing.active) {
      return { ok: true, dungeon: existing, daily, player: this.clonePlayer(player) };
    }
    daily.dungeonEntriesLeft -= 1;
    const now = Date.now();
    const partyMode = Boolean(player.partyId);
    const dg: DungeonState = {
      active: true,
      id: `rr_${crypto.randomBytes(3).toString('hex')}`,
      partyMode,
      startedAt: now,
      endsAt: now + ADVENTURE_CONSTANTS.DUNGEON_DURATION_MS,
      currentRoom: 1,
      rooms: [
        { room: 1, name: 'Sala 1: Patio de Soldados RR', enemiesRemaining: 4, enemiesTotal: 4 },
        { room: 2, name: 'Sala 2: Hangar Blindado', enemiesRemaining: 5, enemiesTotal: 5 },
        { room: 3, name: 'Sala 3: Comandante Rojo', enemiesRemaining: 1, enemiesTotal: 1, bossName: 'Comandante Rojo' },
      ],
      completed: false,
      chestClaimed: false,
      lastMessage: partyMode
        ? '¡Mazmorra cooperativa iniciada con tu Party (+15% bono)!'
        : '¡Ingresaste al Cuartel Patrulla Roja! Tienes 15 minutos.',
    };
    this.dungeons.set(playerId, dg);
    return { ok: true, dungeon: dg, daily, player: this.clonePlayer(player) };
  }

  attackDungeonWave(playerId: string): {
    ok: boolean;
    reason?: string;
    dungeon?: DungeonState;
    player?: PlayerState;
  } {
    const player = this.players.get(playerId);
    const dg = this.dungeons.get(playerId);
    if (!player || !dg || !dg.active) {
      return { ok: false, reason: 'No estás dentro de una mazmorra activa.' };
    }
    if (Date.now() >= dg.endsAt) {
      dg.active = false;
      dg.lastMessage = 'Tiempo agotado (15 min).';
      return { ok: false, reason: dg.lastMessage, dungeon: dg };
    }
    if (dg.completed) {
      return { ok: true, dungeon: dg, player: this.clonePlayer(player) };
    }
    const roomObj = dg.rooms[dg.currentRoom - 1];
    roomObj.enemiesRemaining = Math.max(0, roomObj.enemiesRemaining - 1);
    const plReward = (dg.partyMode ? 190 : 165) * (player.dailyActivities?.timeChamberActive ? 2 : 1);
    player.powerLevel += plReward;
    player.zeni += 180;

    if (roomObj.enemiesRemaining <= 0) {
      if (dg.currentRoom < 3) {
        dg.currentRoom = (dg.currentRoom + 1) as 1 | 2 | 3;
        dg.lastMessage = `¡Sala despejada! Avanzas a ${dg.rooms[dg.currentRoom - 1].name}.`;
      } else {
        dg.completed = true;
        dg.lastMessage = '¡Comandante Rojo derrotado! Reclama el Cofre de Recompensas.';
        this.broadcastGlobal({
          type: 'global_announcement',
          message: `¡${player.name} conquistó el Cuartel Patrulla Roja!`,
          tone: 'info',
        });
      }
    } else {
      dg.lastMessage = `Enemigo abatido en Sala ${dg.currentRoom} (+${plReward} PL). Quedan ${roomObj.enemiesRemaining}.`;
    }
    return { ok: true, dungeon: dg, player: this.clonePlayer(player) };
  }

  claimDungeonChest(playerId: string): {
    ok: boolean;
    reason?: string;
    dungeon?: DungeonState;
    player?: PlayerState;
  } {
    const player = this.players.get(playerId);
    const dg = this.dungeons.get(playerId);
    if (!player || !dg || !dg.completed) {
      return { ok: false, reason: 'Completa las 3 salas primero para abrir el cofre.' };
    }
    if (dg.chestClaimed) {
      return { ok: false, reason: 'Ya reclamaste este cofre.' };
    }
    dg.chestClaimed = true;
    dg.active = false;
    player.zeni += 6500;
    player.potentialPoints += 30;
    player.powerLevel += 1800;
    this.addInventoryItem(player, 'piedra_mejora', 4);
    this.addInventoryItem(player, 'senzu', 3);
    this.addInventoryItem(player, 'armadura_saiyan', 1, true);
    dg.lastMessage = '¡Cofre abierto! +6,500 Zeni, +30 PT, +4 Piedras ★ y equipo de alta rareza.';
    return { ok: true, dungeon: dg, player: this.clonePlayer(player) };
  }

  leaveDungeon(playerId: string): { ok: boolean } {
    this.dungeons.delete(playerId);
    return { ok: true };
  }

  startEscort(playerId: string): { ok: boolean; reason?: string; escort?: EscortState } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, reason: 'Jugador no encontrado.' };
    const existing = this.escorts.get(playerId);
    if (existing && existing.active) return { ok: true, escort: existing };
    const escort: EscortState = {
      active: true,
      id: `esc_${crypto.randomBytes(3).toString('hex')}`,
      fromZoneName: ZONES[player.zoneId].name,
      toZoneName: player.zoneId === 'pueblo_aru' ? 'Montaña Paozu' : 'Puerto Espacial',
      progressPct: 0,
      cartHp: 1000,
      cartMaxHp: 1000,
      ambushActive: false,
      ambushBanditsRemaining: 0,
      lastMessage: 'La nave de carga inició su ruta. ¡Protégela de emboscadas!',
    };
    this.escorts.set(playerId, escort);
    return { ok: true, escort };
  }

  defendEscortAmbush(playerId: string): {
    ok: boolean;
    reason?: string;
    escort?: EscortState;
    player?: PlayerState;
  } {
    const player = this.players.get(playerId);
    const esc = this.escorts.get(playerId);
    if (!player || !esc || !esc.active) {
      return { ok: false, reason: 'No tienes una misión de escolta activa.' };
    }
    if (!esc.ambushActive) {
      esc.progressPct = Math.min(100, esc.progressPct + 6);
      esc.lastMessage = 'Aseguraste el camino y aceleraste el convoy.';
      return { ok: true, escort: esc, player: this.clonePlayer(player) };
    }
    esc.ambushBanditsRemaining = Math.max(0, esc.ambushBanditsRemaining - 1);
    player.powerLevel += 120;
    if (esc.ambushBanditsRemaining <= 0) {
      esc.ambushActive = false;
      esc.lastMessage = '¡Emboscada repelida! El convoy continúa avanzando.';
    } else {
      esc.lastMessage = `Bandido derrotado. Queda ${esc.ambushBanditsRemaining} atacando la carga.`;
    }
    return { ok: true, escort: esc, player: this.clonePlayer(player) };
  }

  openHiddenChest(
    playerId: string,
    chestId: string,
  ): {
    ok: boolean;
    reason?: string;
    message?: string;
    daily?: DailyActivitiesState;
    player?: PlayerState;
  } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, reason: 'Jugador no encontrado.' };
    const chest = HIDDEN_CHESTS.find((c) => c.id === chestId);
    if (!chest) return { ok: false, reason: 'Cofre no encontrado.' };
    const daily = this.ensureDailyActivities(player.dailyActivities);
    player.dailyActivities = daily;
    const now = Date.now();
    const readyAt = daily.openedChests[chestId] ?? 0;
    if (now < readyAt) {
      const mins = Math.ceil((readyAt - now) / 60_000);
      return {
        ok: false,
        reason: `Este cofre reaparecerá para ti en ${mins} min.`,
      };
    }
    daily.openedChests[chestId] = now + chest.cooldownMs;
    player.zeni += chest.zeniReward;
    this.addInventoryItem(player, 'piedra_mejora', chest.stonesReward);
    this.addInventoryItem(player, 'senzu', chest.senzuReward);
    return {
      ok: true,
      message: `¡Abriste ${chest.name}! +${chest.zeniReward} Zeni, +${chest.stonesReward} Piedras ★ y +${chest.senzuReward} Semillas.`,
      daily: { ...daily, openedChests: { ...daily.openedChests } },
      player: this.clonePlayer(player),
    };
  }

  toggleTimeChamber(playerId: string): {
    ok: boolean;
    reason?: string;
    message?: string;
    daily?: DailyActivitiesState;
    player?: PlayerState;
  } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, reason: 'Jugador no encontrado.' };
    const daily = this.ensureDailyActivities(player.dailyActivities);
    player.dailyActivities = daily;
    if (!daily.timeChamberActive && daily.timeChamberSecondsLeft <= 0) {
      return {
        ok: false,
        reason: 'Ya consumiste tus 10 minutos diarios de la Habitación del Tiempo.',
      };
    }
    daily.timeChamberActive = !daily.timeChamberActive;
    return {
      ok: true,
      message: daily.timeChamberActive
        ? 'Entraste a la Habitación del Tiempo: ¡2x PowerLevel activo!'
        : 'Saliste de la Habitación del Tiempo (tiempo restante guardado).',
      daily: { ...daily, openedChests: { ...daily.openedChests } },
      player: this.clonePlayer(player),
    };
  }

  // ==================== FASE 16: SEMILLAS (Nv. 1–10) Y AMULETOS (BÙA - BÀ HẠT MÍT) ====================

  private sanitizeActiveAmulets(raw?: ActiveAmuletsMap): ActiveAmuletsMap {
    const out: ActiveAmuletsMap = {};
    if (!raw || typeof raw !== 'object') return out;
    const now = Date.now();
    for (const [key, val] of Object.entries(raw)) {
      if (!(key in AMULET_CATALOG)) continue;
      if (typeof val === 'number' && Number.isFinite(val) && val > now) {
        out[key as AmuletId] = val;
      }
    }
    return out;
  }

  buyAmulet(
    playerId: string,
    amuletId: AmuletId,
    durationKey: AmuletDurationKey,
  ): { ok: boolean; reason?: string; message?: string; player?: PlayerState } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, reason: 'Jugador no encontrado.' };
    if (player.isTrading) return { ok: false, reason: 'No puedes comprar amuletos mientras comercias.' };
    const def = AMULET_CATALOG[amuletId];
    if (!def) return { ok: false, reason: 'Amuleto inválido.' };
    const dur = AMULET_DURATIONS[durationKey];
    if (!dur) return { ok: false, reason: 'Duración inválida (usa 1h u 8h).' };

    const cost = durationKey === '1h' ? def.price1h : def.price8h;
    if (player.zeni < cost) {
      return {
        ok: false,
        reason: `Necesitas ${cost.toLocaleString('es-ES')} Zeni para ${def.name} (${dur.label}).`,
      };
    }

    player.zeni -= cost;
    const now = Date.now();
    player.activeAmulets = player.activeAmulets ? { ...player.activeAmulets } : {};
    const currentExpiry = player.activeAmulets[amuletId] ?? 0;
    const baseTime = currentExpiry > now ? currentExpiry : now;
    player.activeAmulets[amuletId] = baseTime + dur.ms;

    return {
      ok: true,
      message: `¡Bà Hạt Mít activó ${def.name} (${def.nroName}) por ${dur.label}!`,
      player: this.clonePlayer(player),
    };
  }

  upgradeSenzuLevel(
    playerId: string,
  ): { ok: boolean; reason?: string; message?: string; player?: PlayerState } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, reason: 'Jugador no encontrado.' };
    if (player.isTrading) {
      return { ok: false, reason: 'No puedes mejorar el árbol de Semillas mientras comercias.' };
    }
    const current = clamp(Math.round(player.senzuLevel ?? 1), 1, SENZU_MAX_LEVEL);
    if (current >= SENZU_MAX_LEVEL) {
      return { ok: false, reason: 'Tus Semillas del Ermitaño ya están al nivel máximo (Nv. 10 - 100%).' };
    }
    const entry = SENZU_LEVEL_TABLE[current];
    const nextEntry = SENZU_LEVEL_TABLE[current + 1];
    if (player.zeni < entry.upgradeCostZeni) {
      return {
        ok: false,
        reason: `Necesitas ${entry.upgradeCostZeni.toLocaleString('es-ES')} Zeni para subir a Nivel ${current + 1}.`,
      };
    }
    player.zeni -= entry.upgradeCostZeni;
    player.senzuLevel = current + 1;
    return {
      ok: true,
      message: `¡Semillas del Ermitaño mejoradas a Nivel ${current + 1}! Ahora curan ${nextEntry.label}.`,
      player: this.clonePlayer(player),
    };
  }

  // ==================== FASE 17: 16 SUB-ZONAS, 26 MISIONES, JEFES REGIONALES Y LOOT TABLES ====================

  travelSubZone(playerId: string, subZoneId: string): {
    ok: boolean;
    reason?: string;
    message?: string;
    subZoneName?: string;
    regionId?: string;
    player?: PlayerState;
    mobs?: MobState[];
    loot?: LootDrop[];
    dragonBalls?: WorldDragonBall[];
    players?: RemotePlayerSnapshot[];
  } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, reason: 'Jugador no encontrado.' };
    const sz = SUB_ZONE_MAP[subZoneId];
    if (!sz) return { ok: false, reason: 'Sub-zona desconocida.' };

    const unlocked = player.unlockedRegions ?? ['tierra'];
    if (!unlocked.includes(sz.regionId) && sz.regionId !== 'tierra') {
      const reqMsg =
        sz.regionId === 'namek'
          ? 'Avanza en las misiones principales para desbloquear el Planeta Namek.'
          : sz.regionId === 'espacio'
            ? 'Avanza en las misiones principales para desbloquear Yardrat y el Espacio.'
            : 'Avanza en las misiones principales para abrir el Reino Divino.';
      return { ok: false, reason: reqMsg };
    }

    if (player.powerLevel < sz.minPL) {
      return {
        ok: false,
        reason: `Necesitas ${sz.minPL.toLocaleString('es-ES')} de Poder para entrar a ${sz.name}.`,
      };
    }

    // Move underlying 3D zone if different (ignoring Zeni cost when jumping sub-zones inside unlocked region)
    let zonePayload: {
      mobs?: MobState[];
      loot?: LootDrop[];
      dragonBalls?: WorldDragonBall[];
      players?: RemotePlayerSnapshot[];
    } = {
      mobs: this.getZoneMobs(sz.zoneId),
      loot: this.getZoneLoot(sz.zoneId),
      dragonBalls: this.getZoneDragonBalls(sz.zoneId),
      players: this.getZoneRemotePlayers(sz.zoneId, playerId),
    };

    if (player.zoneId !== sz.zoneId) {
      const oldZone = player.zoneId;
      this.broadcastToZone(oldZone, { type: 'player_left', playerId: player.id }, player.id);
      player.zoneId = sz.zoneId;
      const spawn = ZONES[sz.zoneId].spawnPoint;
      const groundY = getGroundHeight(spawn.x, spawn.z, sz.zoneId);
      player.position = { x: spawn.x, y: groundY, z: spawn.z };
      player.isFlying = false;
      player.isCharging = false;
      this.syncDiscipleToZone(player);
      for (const c of this.sockets) {
        if (c.playerId === player.id) c.zoneId = sz.zoneId;
      }
      this.broadcastToZone(
        sz.zoneId,
        { type: 'player_updated', player: this.toSnapshot(player) },
        player.id,
      );
      zonePayload = {
        mobs: this.getZoneMobs(sz.zoneId),
        loot: this.getZoneLoot(sz.zoneId),
        dragonBalls: this.getZoneDragonBalls(sz.zoneId),
        players: this.getZoneRemotePlayers(sz.zoneId, player.id),
      };
    }

    player.currentSubZoneId = sz.id;
    return {
      ok: true,
      message: `Entraste a ${sz.name}`,
      subZoneName: sz.name,
      regionId: sz.regionId,
      player: this.clonePlayer(player),
      ...zonePayload,
    };
  }

  private syncDiscipleToZone(player: PlayerState): void {
    if (!player.disciple) return;
    player.disciple.position = {
      x: player.position.x + 2,
      y: player.position.y,
      z: player.position.z + 1.5,
    };
  }

  completeStoryQuest(playerId: string): {
    ok: boolean;
    reason?: string;
    message?: string;
    player?: PlayerState;
  } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, reason: 'Jugador no encontrado.' };
    const idx = clamp(Math.round(player.storyQuestIndex ?? 0), 0, MAIN_QUEST_CHAIN_26.length);
    if (idx >= MAIN_QUEST_CHAIN_26.length) {
      return { ok: false, reason: '¡Completaste las 26 misiones principales de la leyenda!' };
    }
    const q = MAIN_QUEST_CHAIN_26[idx];
    if (player.powerLevel < q.requiredPL) {
      return {
        ok: false,
        reason: `Necesitas ${q.requiredPL.toLocaleString('es-ES')} de Poder para completar "${q.title}".`,
      };
    }
    player.storyQuestIndex = idx + 1;
    player.zeni += q.rewardZeni;
    player.powerLevel += q.rewardPL;
    this.grantPlayerXp(player, Math.max(20, Math.round(q.rewardPL * 0.18)), Date.now());
    player.potentialPoints += q.rewardPotential;
    if (q.rewardStones > 0) {
      this.addInventoryItem(player, 'piedra_mejora', q.rewardStones, false);
    }
    if (q.objectiveType === 'boss') {
      const sz = SUB_ZONE_MAP[q.subZoneId];
      if (sz?.regionalBossId) {
        const list = new Set(player.defeatedRegionalBosses ?? []);
        list.add(sz.regionalBossId);
        player.defeatedRegionalBosses = [...list];
        const boss = REGIONAL_BOSS_MAP[sz.regionalBossId];
        if (boss?.unlocksRegionId) {
          const regs = new Set(player.unlockedRegions ?? ['tierra']);
          regs.add(boss.unlocksRegionId);
          player.unlockedRegions = [...regs];
        }
      }
    }
    return {
      ok: true,
      message: `Misión #${q.index} "${q.title}" completada: +${q.rewardZeni.toLocaleString('es-ES')} Z, +${q.rewardPL} PL, +${q.rewardPotential} PT${q.rewardStones > 0 ? `, +${q.rewardStones} Piedras ★` : ''}.`,
      player: this.clonePlayer(player),
    };
  }

  completeBounty(playerId: string, bountyId: string): {
    ok: boolean;
    reason?: string;
    message?: string;
    dropLabel?: string;
    player?: PlayerState;
  } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, reason: 'Jugador no encontrado.' };
    if (player.isTrading) return { ok: false, reason: 'Bloqueado durante comercio.' };
    const bounty = REPEATABLE_BOUNTIES.find((b) => b.id === bountyId);
    if (!bounty) return { ok: false, reason: 'Misión secundaria inválida.' };
    if (player.powerLevel < bounty.minPL) {
      return {
        ok: false,
        reason: `Necesitas ${bounty.minPL.toLocaleString('es-ES')} PL para "${bounty.title}".`,
      };
    }

    const triTueMult = hasActiveAmulet(player, 'bua_tri_tue') ? 2 : 1;
    player.zeni += bounty.rewardZeni;
    player.powerLevel += bounty.rewardPL * triTueMult;
    this.grantPlayerXp(player, Math.max(18, Math.round(bounty.rewardPL * 0.16)) * triTueMult, Date.now());
    this.addInventoryItem(player, 'piedra_mejora', bounty.rewardStones, false);

    let dropLabel: string | undefined;
    if (Math.random() * 100 < bounty.equipChestChancePct) {
      const sz = SUB_ZONE_MAP[bounty.subZoneId];
      const rolled = LOOT_TABLE_CONFIG.rollEquipment(sz?.tier ?? 1);
      this.applyRolledEquipmentMeta(player, rolled.itemId, rolled.meta);
      this.addInventoryItem(player, rolled.itemId, 1, false);
      dropLabel = `${ITEM_CATALOG[rolled.itemId].name} [${RARITY_CONFIG[rolled.meta.rarity].label}]`;
    }

    return {
      ok: true,
      message: `Caza "${bounty.title}" completada: +${bounty.rewardZeni.toLocaleString('es-ES')} Z, +${bounty.rewardStones} Piedras ★${dropLabel ? ` y Cofre: ${dropLabel}` : ''}.`,
      dropLabel,
      player: this.clonePlayer(player),
    };
  }

  // ==================== EXCURSIÓN DIMENSIONAL EN TIEMPO REAL & AUTO-MEJORA DISCÍPULO ====================

  private pushSelfSync(player: PlayerState, toast?: string): void {
    const snap = this.clonePlayer(player);
    for (const c of this.sockets) {
      if (c.playerId === player.id) {
        this.sendToClient(c, {
          type: 'self_state_sync',
          playerId: player.id,
          player: snap,
          toast,
        });
      }
    }
  }

  private pushExcursionUpdate(player: PlayerState, toast?: string): void {
    const exc = player.excursion
      ? {
          ...player.excursion,
          returnPos: { ...player.excursion.returnPos },
          dropsEarned: [...player.excursion.dropsEarned],
        }
      : null;
    for (const c of this.sockets) {
      if (c.playerId === player.id) {
        this.sendToClient(c, {
          type: 'excursion_updated',
          playerId: player.id,
          excursion: exc,
          toast,
        });
      }
    }
  }

  private pushPrivateZoneLoot(player: PlayerState): void {
    const loot = this.getZoneLoot('excursion_dimensional', player.id);
    for (const c of this.sockets) {
      if (c.playerId === player.id) {
        this.sendToClient(c, {
          type: 'loot_updated',
          loot,
        });
      }
    }
  }

  private grantDiscipleXp(player: PlayerState, xpAmount: number, now: number): void {
    if (xpAmount <= 0 || !player.disciple.unlocked) return;
    const d = player.disciple;
    const totalUpgrades =
      d.upgrades.maxHp +
      d.upgrades.maxKi +
      d.upgrades.attack +
      d.upgrades.defense +
      d.upgrades.critChance;
    d.xp = (d.xp ?? 0) + xpAmount;
    d.totalXp = (d.totalXp ?? 0) + xpAmount;
    d.xpToNext = d.xpToNext ?? getDiscipleXpToNext(totalUpgrades);

    let upgradedStats: string[] = [];
    let guard = 0;
    while (d.xp >= d.xpToNext && guard < 5) {
      guard += 1;
      d.xp -= d.xpToNext;
      d.potentialPoints += 2;
      const chosen = this.autoUpgradeDiscipleIfReady(player, now);
      if (chosen) upgradedStats.push(chosen);
      const newTotal =
        d.upgrades.maxHp +
        d.upgrades.maxKi +
        d.upgrades.attack +
        d.upgrades.defense +
        d.upgrades.critChance;
      d.xpToNext = getDiscipleXpToNext(newTotal);
    }

    const newlyUnlocked = this.checkDiscipleSkillUnlocks(player, now, true);

    if (upgradedStats.length > 0 && newlyUnlocked.length === 0) {
      const labelMap: Record<string, string> = {
        maxHp: 'HP Máx',
        maxKi: 'KI Máx',
        attack: 'Ataque',
        defense: 'Defensa',
        critChance: 'Crítico',
      };
      const readable = upgradedStats.map((s) => labelMap[s] ?? s).join(', ');
      this.pushSelfSync(
        player,
        `¡${d.name} entrenó solo y se subió +${readable}!`,
      );
    }
  }

  private checkDiscipleSkillUnlocks(
    player: PlayerState,
    _now: number,
    announce: boolean,
  ): string[] {
    const d = player.disciple;
    if (!d.unlockedSkills) d.unlockedSkills = [];
    const unlockedSet = new Set(d.unlockedSkills);
    const totalXp = d.totalXp ?? 0;
    const skills = getDiscipleSkillsForRace(d.race);
    const newlyUnlocked: string[] = [];

    for (const sk of skills) {
      if (unlockedSet.has(sk.id)) continue;
      if (totalXp >= sk.unlockTotalXp || d.powerLevel >= sk.unlockPL) {
        unlockedSet.add(sk.id);
        newlyUnlocked.push(sk.name);
      }
    }

    if (newlyUnlocked.length > 0) {
      d.unlockedSkills = [...unlockedSet];
      if (announce) {
        this.pushSelfSync(
          player,
          `¡${d.name} desbloqueó ${newlyUnlocked.length === 1 ? 'su habilidad única' : 'nuevas habilidades'}: ${newlyUnlocked.join(', ')}!`,
        );
      }
    }
    return newlyUnlocked;
  }

  private grantPlayerXp(player: PlayerState, xpAmount: number, now: number): void {
    if (xpAmount <= 0) return;
    player.totalXp = (player.totalXp ?? 0) + xpAmount;
    this.checkPlayerSkillUnlocks(player, now, true);
  }

  private checkPlayerSkillUnlocks(
    player: PlayerState,
    _now: number,
    announce: boolean,
  ): string[] {
    if (!player.unlockedSkills) player.unlockedSkills = [];
    const unlockedSet = new Set(player.unlockedSkills);
    const skills = getSkillsForRace(player.race);
    const newlyUnlocked: string[] = [];

    for (const slot of [1, 2, 3, 4, 5] as SkillSlot[]) {
      const sk = skills[slot];
      if (!sk || unlockedSet.has(sk.id)) continue;
      if (isPlayerSkillUnlocked(player, sk)) {
        unlockedSet.add(sk.id);
        newlyUnlocked.push(sk.name);
      }
    }

    if (newlyUnlocked.length > 0) {
      player.unlockedSkills = [...unlockedSet];
      if (announce) {
        this.pushSelfSync(
          player,
          `¡Desbloqueaste ${newlyUnlocked.length === 1 ? 'una nueva habilidad' : 'nuevas habilidades'}: ${newlyUnlocked.join(', ')}!`,
        );
      }
    }
    return newlyUnlocked;
  }

  private tryCastDiscipleUniqueSkill(
    player: PlayerState,
    targetMob: MobState | undefined,
    zoneMobs: MobState[],
    now: number,
  ): boolean {
    const d = player.disciple;
    this.checkDiscipleSkillUnlocks(player, now, false);
    const unlockedIds = new Set(d.unlockedSkills ?? []);
    if (unlockedIds.size === 0) return false;
    if (!d.skillCooldowns) d.skillCooldowns = {};

    const raceSkills = [...getDiscipleSkillsForRace(d.race)].sort((a, b) => b.tier - a.tier);
    const masterLow = player.stats.hp < player.stats.maxHp * 0.7;
    const discLow = d.stats.hp < d.stats.maxHp * 0.7;
    const deTuMult = hasActiveAmulet(player, 'bua_de_tu', now) ? 2 : 1;

    for (const sk of raceSkills) {
      if (!unlockedIds.has(sk.id)) continue;
      if (now < (d.skillCooldowns[sk.id] ?? 0)) continue;
      if (d.stats.ki < sk.kiCost) continue;

      if (sk.type === 'heal') {
        if (!masterLow && !discLow) continue;
        d.stats.ki = Math.max(0, d.stats.ki - sk.kiCost);
        d.skillCooldowns[sk.id] = now + sk.cooldownMs;
        const pct = sk.healPct ?? 0.25;
        player.stats.hp = Math.min(player.stats.maxHp, player.stats.hp + Math.round(player.stats.maxHp * pct));
        d.stats.hp = Math.min(d.stats.maxHp, d.stats.hp + Math.round(d.stats.maxHp * pct));
        d.lastSkillUsed = { skillId: sk.id, name: sk.name, color: sk.color, at: now };
        this.broadcastToZone(player.zoneId, {
          type: 'combat_vfx',
          sourceId: `${player.id}_disciple`,
          vfx: 'ki_blast',
          origin: { ...d.position, y: d.position.y + 1.4 },
          target: { ...player.position, y: player.position.y + 1.3 },
          color: sk.color,
        });
        this.pushSelfSync(player, `¡${d.name} usó ${sk.name} (+${Math.round(pct * 100)}% HP)!`);
        return true;
      }

      if (!targetMob || !targetMob.alive) continue;
      const distToTarget = distance3D(d.position, targetMob.position);
      if (distToTarget > sk.range) continue;

      d.stats.ki = Math.max(0, d.stats.ki - sk.kiCost);
      d.skillCooldowns[sk.id] = now + sk.cooldownMs;
      d.lastSkillUsed = { skillId: sk.id, name: sk.name, color: sk.color, at: now };

      const targets: MobState[] =
        sk.type === 'aoe_stun' || (sk.type === 'ultimate' && sk.stunMs)
          ? zoneMobs.filter((m) => m.alive && distance3D(targetMob.position, m.position) <= sk.range * 0.75)
          : [targetMob];

      let totalDealt = 0;
      for (const m of targets) {
        const critRoll = Math.random() * 100 < d.stats.critChance + (sk.bonusCritPct ?? 0);
        const raw = Math.round(
          d.stats.attack *
            sk.damageMultiplier *
            (critRoll ? d.stats.critMultiplier : 1) *
            (0.92 + Math.random() * 0.16),
        );
        const dmg = calculateMitigatedDamage(raw, m.defense, false);
        totalDealt += dmg;
        m.hp = Math.max(0, m.hp - dmg);
        m.hitFlashUntil = now + 220;
        if (sk.stunMs) {
          m.aiState = 'stunned';
          m.stunnedUntil = now + sk.stunMs;
        } else if (m.aiState === 'patrol') {
          m.aiState = 'chase';
        }
        if (m.hp <= 0) {
          const tpl = MOB_TEMPLATES[m.templateId];
          m.alive = false;
          m.respawnAt = now + tpl.respawnMs;
          m.targetPlayerId = null;
          m.aiState = 'patrol';
          d.kills += 1;
          d.powerLevel += Math.round(tpl.powerReward * 0.65) * deTuMult;
          this.grantDiscipleXp(player, Math.max(22, Math.round(tpl.powerReward * 0.4)) * deTuMult, now);
          player.powerLevel += Math.round(tpl.powerReward * 0.45);
          player.zeni += Math.round((tpl.zeniMin + tpl.zeniMax) * 0.25);
          this.advanceQuestOnKill(player, m);
          if (player.zoneId === 'excursion_dimensional' && player.excursion?.active) {
            const zMobs = this.mobsByZone.get('excursion_dimensional');
            if (zMobs) {
              const idx = zMobs.findIndex((xm) => xm.instanceId === m.instanceId);
              if (idx !== -1) zMobs.splice(idx, 1);
            }
            player.excursion.enemiesRemaining = Math.max(
              0,
              (this.mobsByZone.get('excursion_dimensional') ?? []).filter(
                (xm) => xm.excursionOwnerId === player.id && xm.alive,
              ).length,
            );
            if (player.excursion.enemiesRemaining === 0) {
              player.excursion.nextPhaseAt = now + EXCURSION_CONSTANTS.PHASE_BREATHER_MS;
              player.excursion.lastMessage = `¡Fase ${player.excursion.phase} superada! Preparando Fase ${player.excursion.phase + 1}...`;
            }
            this.pushExcursionUpdate(
              player,
              player.excursion.enemiesRemaining === 0 ? player.excursion.lastMessage : undefined,
            );
          }
        }
        if (player.zoneId === 'excursion_dimensional') {
          for (const c of this.sockets) {
            if (c.playerId === player.id) this.sendToClient(c, { type: 'mob_updated', mob: m });
          }
        } else {
          this.broadcastToZone(player.zoneId, { type: 'mob_updated', mob: m });
        }
      }

      if (sk.healPct) {
        d.stats.hp = Math.min(d.stats.maxHp, d.stats.hp + Math.round(d.stats.maxHp * sk.healPct));
        d.stats.ki = Math.min(d.stats.maxKi, d.stats.ki + Math.round(d.stats.maxKi * sk.healPct * 0.6));
        if (sk.type === 'ultimate') {
          player.stats.hp = Math.min(player.stats.maxHp, player.stats.hp + Math.round(player.stats.maxHp * sk.healPct));
        }
      }

      d.powerLevel += Math.max(2, Math.round(totalDealt * 0.12)) * deTuMult;
      this.grantDiscipleXp(player, Math.max(8, Math.round(totalDealt * 0.16)) * deTuMult, now);

      const vfxMsg: WsServerMessage = {
        type: 'combat_vfx',
        sourceId: `${player.id}_disciple`,
        vfx: 'beam',
        origin: { ...d.position, y: d.position.y + 1.5 },
        target: { ...targetMob.position, y: targetMob.position.y + 1.3 },
        color: sk.color,
      };
      if (player.zoneId === 'excursion_dimensional') {
        for (const c of this.sockets) {
          if (c.playerId === player.id) this.sendToClient(c, vfxMsg);
        }
      } else {
        this.broadcastToZone(player.zoneId, vfxMsg);
      }

      this.pushSelfSync(
        player,
        `¡${d.name} lanzó [${sk.name}] (${totalDealt.toLocaleString('es-ES')} daño)!`,
      );
      return true;
    }
    return false;
  }

  private autoUpgradeDiscipleIfReady(player: PlayerState, now: number): StatKey | null {
    const d = player.disciple;
    const weights = EXCURSION_CONSTANTS.DISCIPLE_STAT_WEIGHTS[d.race];
    const candidates: StatKey[] = ['maxHp', 'maxKi', 'attack', 'defense', 'critChance'];
    const affordable = candidates.filter((stat) => {
      const cap = stat === 'critChance' ? 40 : 80;
      if (d.upgrades[stat] >= cap) return false;
      const cost = getStatUpgradeCost(d.race, stat, d.upgrades[stat]);
      return d.potentialPoints >= cost;
    });
    if (affordable.length === 0) return null;

    // Weighted autonomous choice based on the disciple's race instinct
    const totalWeight = affordable.reduce((sum, s) => sum + (weights[s] ?? 10), 0);
    let r = Math.random() * totalWeight;
    let chosen: StatKey = affordable[0];
    for (const s of affordable) {
      r -= weights[s] ?? 10;
      if (r <= 0) {
        chosen = s;
        break;
      }
    }

    const cost = getStatUpgradeCost(d.race, chosen, d.upgrades[chosen]);
    d.potentialPoints -= cost;
    d.upgrades[chosen] += 1;
    d.powerLevel += 12;
    d.autoUpgradesCount = (d.autoUpgradesCount ?? 0) + 1;
    d.lastAutoUpgrade = { stat: chosen, at: now };
    recalculateDiscipleStats(d);
    return chosen;
  }

  private clearPlayerExcursionEntities(playerId: string): void {
    const mobs = this.mobsByZone.get('excursion_dimensional') ?? [];
    this.mobsByZone.set(
      'excursion_dimensional',
      mobs.filter((m) => m.excursionOwnerId !== playerId),
    );
    const loot = this.lootByZone.get('excursion_dimensional') ?? [];
    this.lootByZone.set(
      'excursion_dimensional',
      loot.filter((l) => l.excursionOwnerId !== playerId),
    );
  }

  private spawnExcursionPhaseMobs(player: PlayerState, phase: number): MobState[] {
    const now = Date.now();
    const isBossPhase = phase % 3 === 0;
    const scale = 1 + (phase - 1) * 0.34;
    const created: MobState[] = [];

    const existing = (this.mobsByZone.get('excursion_dimensional') ?? []).filter(
      (m) => m.excursionOwnerId !== player.id,
    );

    const bossNames = [
      'Guardián de la Grieta',
      'Sombra de Broly',
      'Eco de Freezer',
      'Clon de Cell Dorado',
      'Espectro Majin',
      'Señor Dimensional',
    ];

    const addMob = (templateId: string, angle: number, dist: number, customName?: string, isBoss = false) => {
      const tpl = MOB_TEMPLATES[templateId] ?? MOB_TEMPLATES.elite;
      const x = Math.cos(angle) * dist;
      const z = Math.sin(angle) * dist - 6;
      const hp = Math.round(tpl.maxHp * scale * (isBoss ? 1.55 : 0.85));
      const atk = Math.round(tpl.attack * (1 + (phase - 1) * 0.22));
      const def = Math.round(tpl.defense * (1 + (phase - 1) * 0.16));
      const mob: MobState = {
        instanceId: `exc_${player.id}_${phase}_${crypto.randomBytes(3).toString('hex')}`,
        templateId: tpl.id,
        zoneId: 'excursion_dimensional',
        name: customName ?? `${tpl.name} (F${phase})`,
        archetype: isBoss ? 'boss' : tpl.archetype,
        position: { x, y: 0, z },
        spawnPos: { x, y: 0, z },
        patrolTarget: { x, y: 0, z },
        rotationY: 0,
        hp,
        maxHp: hp,
        attack: atk,
        defense: def,
        alive: true,
        respawnAt: now + 99_999_999,
        targetPlayerId: player.id,
        aiState: 'chase',
        windupUntil: 0,
        stunnedUntil: 0,
        nextAttackAt: now + 1200,
        scale: isBoss ? Math.min(2.1, tpl.scale * 1.18) : tpl.scale,
        primaryColor: isBoss ? '#a855f7' : '#6366f1',
        accentColor: isBoss ? '#facc15' : '#38bdf8',
        hitFlashUntil: 0,
        excursionOwnerId: player.id,
        excursionPhase: phase,
      };
      created.push(mob);
    };

    if (isBossPhase) {
      const bName = bossNames[(Math.floor(phase / 3) - 1) % bossNames.length];
      addMob('boss', -Math.PI / 2, 16, `${bName} · F${phase}`, true);
      addMob('elite', -Math.PI * 0.75, 19);
      addMob('elite', -Math.PI * 0.25, 19);
    } else {
      const count = Math.min(6, 3 + Math.floor((phase - 1) / 2));
      for (let i = 0; i < count; i++) {
        const ang = -Math.PI * 0.85 + (i / Math.max(1, count - 1)) * (Math.PI * 0.7);
        const tplId = phase >= 4 || i === 0 ? 'elite' : phase >= 2 ? 'soldier' : 'bandit';
        addMob(tplId, ang, 14 + (i % 2) * 5);
      }
    }

    this.mobsByZone.set('excursion_dimensional', [...existing, ...created]);
    return created;
  }

  enterExcursion(playerId: string): {
    ok: boolean;
    reason?: string;
    message?: string;
    player?: PlayerState;
    mobs?: MobState[];
    loot?: LootDrop[];
    dragonBalls?: WorldDragonBall[];
    players?: RemotePlayerSnapshot[];
  } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, reason: 'Jugador no encontrado.' };
    if (player.isTrading) return { ok: false, reason: 'Finaliza el comercio antes de entrar.' };

    if (player.excursion?.active && player.zoneId === 'excursion_dimensional') {
      return {
        ok: true,
        message: `Ya estás en la Excursión Dimensional (Fase ${player.excursion.phase}).`,
        player: this.clonePlayer(player),
        mobs: this.getZoneMobs('excursion_dimensional', player.id),
        loot: this.getZoneLoot('excursion_dimensional', player.id),
        dragonBalls: [],
        players: [],
      };
    }

    const keySlot = player.inventory.find((i) => i.id === 'llave_excursion' && i.count > 0);
    if (!keySlot) {
      return {
        ok: false,
        reason:
          'Necesitas 1 Llave de Excursión. Consíguela derrotando Super Bosses (10%), Élites (1%) o Jefes de Fase en Excursión.',
      };
    }

    keySlot.count -= 1;
    const oldZone = player.zoneId;
    const returnPos = { ...player.position };
    const returnSubZoneId = player.currentSubZoneId ?? 'aldea_aru';
    this.broadcastToZone(oldZone, { type: 'player_left', playerId }, playerId);

    this.clearPlayerExcursionEntities(player.id);
    player.zoneId = 'excursion_dimensional';
    const spawn = ZONES.excursion_dimensional.spawnPoint;
    player.position = { x: spawn.x, y: 0, z: spawn.z };
    player.isFlying = false;
    player.isCharging = false;
    player.disciple.position = { x: spawn.x + 3.2, y: 0, z: spawn.z + 0.8 };
    player.disciple.alive = true;

    const spawned = this.spawnExcursionPhaseMobs(player, 1);
    const now = Date.now();
    player.excursion = {
      active: true,
      id: `exc_${crypto.randomBytes(4).toString('hex')}`,
      phase: 1,
      enemiesRemaining: spawned.length,
      enemiesTotal: spawned.length,
      isBossPhase: false,
      returnZoneId: oldZone === 'excursion_dimensional' ? 'pueblo_aru' : oldZone,
      returnSubZoneId,
      returnPos,
      startedAt: now,
      endsAt: now + EXCURSION_CONSTANTS.DURATION_MS,
      totalZeniEarned: 0,
      totalPlEarned: 0,
      dropsEarned: [],
      highestPhase: 1,
      lastMessage: '¡Fase 1 iniciada! Llega tan lejos como puedas para mejores drops.',
    };
    player.bestExcursionPhase = Math.max(player.bestExcursionPhase ?? 0, 1);

    for (const c of this.sockets) {
      if (c.playerId === playerId) c.zoneId = 'excursion_dimensional';
    }

    return {
      ok: true,
      message: '¡Teletransportado a la Excursión Dimensional! Fase 1 activa.',
      player: this.clonePlayer(player),
      mobs: this.getZoneMobs('excursion_dimensional', player.id),
      loot: this.getZoneLoot('excursion_dimensional', player.id),
      dragonBalls: [],
      players: [],
    };
  }

  leaveExcursion(playerId: string, customMessage?: string): {
    ok: boolean;
    reason?: string;
    message?: string;
    player?: PlayerState;
    mobs?: MobState[];
    loot?: LootDrop[];
    dragonBalls?: WorldDragonBall[];
    players?: RemotePlayerSnapshot[];
  } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, reason: 'Jugador no encontrado.' };
    const exc = player.excursion;
    const retZone: ZoneId = exc?.returnZoneId && exc.returnZoneId !== 'excursion_dimensional'
      ? exc.returnZoneId
      : 'pueblo_aru';
    const retSubZone = exc?.returnSubZoneId ?? 'aldea_aru';
    const retPos = exc?.returnPos ?? ZONES[retZone].spawnPoint;
    const reachedPhase = exc?.highestPhase ?? 1;
    const earnedZeni = exc?.totalZeniEarned ?? 0;

    this.clearPlayerExcursionEntities(player.id);
    player.zoneId = retZone;
    player.currentSubZoneId = retSubZone;
    player.position = {
      x: retPos.x,
      y: getGroundHeight(retPos.x, retPos.z, retZone),
      z: retPos.z,
    };
    player.isFlying = false;
    player.isCharging = false;
    player.disciple.position = {
      x: player.position.x + 3.2,
      y: player.position.y,
      z: player.position.z + 0.8,
    };
    player.excursion = null;

    for (const c of this.sockets) {
      if (c.playerId === playerId) c.zoneId = retZone;
    }

    const msg =
      customMessage ??
      `Saliste de la Excursión Dimensional (Fase máxima: ${reachedPhase} · Botín: +${earnedZeni.toLocaleString('es-ES')} Zeni).`;
    this.pushExcursionUpdate(player, msg);
    this.pushSelfSync(player, msg);

    this.broadcastToZone(
      retZone,
      { type: 'player_updated', player: this.toSnapshot(player) },
      playerId,
    );

    return {
      ok: true,
      message: msg,
      player: this.clonePlayer(player),
      mobs: this.getZoneMobs(retZone),
      loot: this.getZoneLoot(retZone),
      dragonBalls: this.getZoneDragonBalls(retZone),
      players: this.getZoneRemotePlayers(retZone, playerId),
    };
  }

  private sendToClient(client: ClientSocket, msg: WsServerMessage): void {
    if (client.ws.readyState === 1) {
      client.ws.send(JSON.stringify(msg));
    }
  }

  private broadcastToZone(zoneId: ZoneId, msg: WsServerMessage, excludePlayerId?: string): void {
    const serialized = JSON.stringify(msg);
    for (const c of this.sockets) {
      if (c.zoneId === zoneId && c.ws.readyState === 1 && c.playerId !== excludePlayerId) {
        c.ws.send(serialized);
      }
    }
  }

  private broadcastGlobal(msg: WsServerMessage): void {
    const serialized = JSON.stringify(msg);
    for (const c of this.sockets) {
      if (c.ws.readyState === 1) {
        c.ws.send(serialized);
      }
    }
  }
}
