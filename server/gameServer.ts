import crypto from 'node:crypto';
import type { WebSocket } from 'ws';
import {
  DAILY_MOB_CRYSTAL_REWARD,
  getGameClockState,
} from '../src/shared/gameClock.ts';
import {
  calculateHitPowerGain,
  calculateMitigatedDamage,
  calculateResourceTick,
  clamp,
  distance3D,
  getEquippedGemBonuses,
  getEquippedSpecialStats,
  getStatUpgradeCost,
  recalculateDiscipleStats,
  recalculateStats,
  rollPlayerDamage,
} from '../src/shared/combatMath.ts';
import {
  DRAGON_SUMMON_COOLDOWN_MS,
  ENHANCE_MAX_LEVEL,
  ENHANCE_TIERS,
  MASTER_NPCS_BY_RACE,
  NRO_SKILLS_BY_RACE,
  NRO_SKILL_MAP,
  SCROLL_FRAGMENTS_FOR_SKILL9,
  SKILL_LEVEL_SM_GATES,
  calcInstantLearnCrystalCost,
  formatStudyCountdown,
  getSkillLearnDurationMs,
  SKILL_MAX_LEVEL,
  STAR_GEM_CATALOG,
  STAR_GEM_IDS,
  STAR_PERFORATE_TABLE,
  calcSkillCooldownMs,
  calcSkillDurationSec,
  calcSkillKiCost,
  calcSkillMultPct,
  getBookRarityForLevel,
  getNroSkillBySlot,
  getNroSkillsForRace,
  getPlayerSkillLevel,
  getSkillBookDef,
  makeBookId,
  parseBookId,
  type StarGemColor,
} from '../src/shared/nroSkills.ts';
import {
  CLAN_CREATE_COST_GEMS,
  CLAN_CREATE_COST_ZENI,
  CLAN_LEADER_TELEPORT_COOLDOWN_MS,
  CLAN_MAX_LEVEL,
  CLAN_WAR_CONFIG,
  CLAN_WAR_CRYSTAL_META,
  FUSION_CONFIG,
  applyClanLevelStats,
  canPerformDanceFusion,
  makeFusionName,
} from '../src/shared/clanFusionConfig.ts';
import {
  ADVENTURE_CONSTANTS,
  AMULET_CATALOG,
  AMULET_DURATIONS,
  AMULET_MAGNET_RANGE,
  APPEARANCE_PALETTES,
  COMBAT_CONSTANTS,
  CRAFTING_RECIPES,
  EXCURSION_CONSTANTS,
  GEM_SHOP_ITEMS,
  ITEM_CATALOG,
  KAMI_DECK_HEIGHT,
  KAMI_DECK_WALK_RADIUS,
  KARIN_DECK_HEIGHT,
  KARIN_DECK_WALK_RADIUS,
  KARIN_TOWER_NPC_POS,
  KARIN_TOWER_POS,
  MOB_TEMPLATES,
  PLAYER_GOALS,
  POWER_LIMIT_TIERS,
  QUEST_CHAIN,
  RACE_CONFIGS,
  RAID_DIFFICULTIES,
  RAID_DURATION_MS,
  RAID_KEY_SUPER_BOSS_DROP_PCT,
  RAID_KEY_WORLD_BOSS_DROP_PCT,
  RAID_RETURN_COUNTDOWN_MS,
  RAID_TOTAL_ZONES,
  RARITY_CONFIG,
  RARITY_ORDER,
  normalizeRarity,
  RED_RIBBON_CONSTANTS,
  ARU_SENZU_PLANT_POS,
  BOSS_OUTFIT_DROPS,
  BROLY_EVENT_CONSTANTS,
  SENZU_LEVEL_TABLE,
  SENZU_MAX_LEVEL,
  SENZU_SPROUT_INTERVAL_MS,
  SOCIAL_CONSTANTS,
  STAR_UPGRADE_TABLE,
  SUPER_BOSS_CONSTANTS,
  SUPER_BOSS_IDS,
  TRUNKS_FUTURE_POS,
  UNIQUE_TRANSFORM_CONFIGS,
  WISH_CATALOG,
  WORLD_EVENT_CONSTANTS,
  ZONES,
  ZONE_ORDER,
  ZONE_PROGRESSION_SCALE,
  formatSenzuDuration,
  getDiscipleSkillsForRace,
  getDiscipleXpToNext,
  getExcursionOddsForPhase,
  getGroundHeight,
  getPowerLimitForTier,
  getRaidOddsForZoneAndDifficulty,
  getRedRibbonOddsForPhase,
  getSenzuHealAmounts,
  getSkillsForRace,
  hasActiveAmulet,
  isPlayerSkillUnlocked,
  rollBossEquipmentMeta,
  rollEquipmentMeta,
  syncSenzuPlantState,
} from '../src/shared/gameConfig.ts';
import {
  AI_OPTIMIZATION_CONSTANTS,
  BOUNTY_COOLDOWN_MS,
  LOOT_TABLE_CONFIG,
  MAIN_QUEST_CHAIN_26,
  REGIONAL_BOSSES,
  REGIONAL_BOSS_MAP,
  REPEATABLE_BOUNTIES,
  SUB_ZONE_MAP,
  WORLD_REGIONS,
  getRegionUnlockGuide,
  getStoryQuestRequirement,
  type RegionId,
} from '../src/shared/worldExpansion.ts';
import type {
  ActiveAmuletsMap,
  AmuletDurationKey,
  AmuletId,
  AppearanceConfig,
  ChatChannel,
  ChatMessage,
  ClanState,
  CombatActionRequest,
  CombatActionResponse,
  DailyActivitiesState,
  DamageEvent,
  DangerZoneEvent,
  DiscipleMode,
  DiscipleSlot,
  DiscipleState,
  EquipmentRollData,
  ExcursionRunState,
  ItemId,
  LootDrop,
  MobState,
  PartyState,
  PlayerState,
  RaceId,
  RaidDifficultyId,
  RaidLootEntry,
  RaidRunSummary,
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
  private playerLastSeen = new Map<string, number>();
  private globalChatLog: ChatMessage[] = [];
  private zoneChatLogs = new Map<ZoneId, ChatMessage[]>();
  private lastChatAt = new Map<string, number>();
  private tickTimer: NodeJS.Timeout | null = null;
  private lastTickAt = Date.now();
  private mobBroadcastCounter = 0;
  private nextDragonBallWaveAt = 0;
  private nextBossSpecialAt = new Map<string, number>();
  private bossTauntState = new Map<
    string,
    { targetId: string; startedAt: number; stage: number; provoked?: boolean; bubbleClearAt?: number }
  >();
  private nextSuperBossAt = Date.now() + SUPER_BOSS_CONSTANTS.FIRST_SPAWN_DELAY_MS;
  private activeSuperBossId: string | null = null;
  private activeBrolyId: string | null = null;
  private nextBrolySpawnAt = 0;
  private mobLastHitAt = new Map<string, number>();
  private clans = new Map<string, ClanState>();
  private parties = new Map<string, PartyState>();
  private tournaments = new Map<string, TournamentState>();
  private trades = new Map<string, TradeSessionState>();
  private nextTournamentBotAttackAt = new Map<string, number>();
  private activeWorldEvent: WorldEventState | null = null;
  private nextWorldEventAt = Date.now() + WORLD_EVENT_CONSTANTS.FIRST_EVENT_DELAY_MS;
  private lastWorldEventId: WorldEventId | null = null;
  private lastPowerCapNoticeAt = new Map<string, number>();
  private fusionRequests = new Map<string, import('../src/shared/types.ts').FusionRequestState[]>();
  private clanWar: import('../src/shared/types.ts').ClanWarState = {
    active: false,
    warId: 'war_idle',
    startedAt: 0,
    endsAt: 0,
    targetScore: CLAN_WAR_CONFIG.TARGET_SCORE,
    clanA: null,
    clanB: null,
    crystals: CLAN_WAR_CONFIG.CRYSTAL_IDS.map((id) => ({
      id,
      name: CLAN_WAR_CRYSTAL_META[id].name,
      ownerClanId: null,
      ownerClanTag: null,
      ownerClanName: null,
      capturePct: 0,
      color: CLAN_WAR_CRYSTAL_META[id].color,
    })),
    winnerClanId: null,
    winnerClanName: null,
    statusText: 'Próxima guerra: Sábados y Domingos (o inicia una práctica desde el Panel de Clan).',
    nextScheduleText: 'Sáb y Dom · 20:00 (20 min · 15 vs 15 · 3 Cristales)',
  };
  private nextClanWarTickAt = 0;
  private supremeClanId: string | null = null;
  private supremeClanUntil = 0;
  private nextTimeChamberTickAt = new Map<string, number>();
  private playerTowerDeck = new Map<string, 'ground' | 'karin' | 'kami'>();

  private isOnTowerDeck(player: PlayerState): boolean {
    if (player.currentSubZoneId !== 'torre_karin' || player.zoneId !== 'montana_paozu') {
      return false;
    }
    const deck = this.playerTowerDeck.get(player.id) ?? 'ground';
    if (deck !== 'ground') return true;
    const baseY = getGroundHeight(KARIN_TOWER_POS.x, KARIN_TOWER_POS.z, 'montana_paozu');
    return player.position.y >= baseY + 32;
  }

  private getTowerDeckY(player: PlayerState): number | null {
    if (player.currentSubZoneId !== 'torre_karin' || player.zoneId !== 'montana_paozu') {
      return null;
    }
    const deck = this.playerTowerDeck.get(player.id) ?? 'ground';
    if (deck === 'ground') return null;
    const baseY = getGroundHeight(KARIN_TOWER_POS.x, KARIN_TOWER_POS.z, 'montana_paozu');
    return baseY + (deck === 'kami' ? KAMI_DECK_HEIGHT : KARIN_DECK_HEIGHT);
  }

  private isPrivateRunZone(zoneId: ZoneId): boolean {
    return (
      zoneId === 'excursion_dimensional' ||
      zoneId === 'cuartel_patrulla_roja' ||
      zoneId === 'raid_futuro'
    );
  }

  constructor() {
    this.initZones();
    this.spawnDragonBallWave(false);
    this.spawnBrolyBase(false);
    this.seedDefaultClan();
  }

  private seedDefaultClan(): void {
    const id = 'clan_guerreros_z';
    const clan: ClanState = {
      id,
      name: 'Guerreros Z',
      tag: 'GZ',
      leaderId: 'npc_roshi',
      leaderName: 'Maestro Roshi',
      level: 2,
      xp: 350,
      xpToNext: 2500,
      maxMembers: 18,
      donations: 10000,
      treasuryZeni: 50000,
      treasuryGems: 5,
      emblemColor: '#facc15',
      members: [
        {
          id: 'npc_roshi',
          name: 'Maestro Roshi',
          race: 'terricola',
          powerLevel: 1200,
          role: 'leader',
          contribution: 100,
          online: true,
          zoneId: 'pueblo_aru',
        },
      ],
      chatLog: [
        {
          id: 'msg_welcome',
          sender: 'Maestro Roshi',
          text: '¡Bienvenidos al Clan Guerreros Z! Usa /c para hablar con tus aliados.',
          at: Date.now(),
          kind: 'system',
        },
      ],
      defBonusPct: 8,
      kiRegenBonusPct: 10,
      passiveBuffs: { plGainPct: 5, hpKiPct: 0, dmgDefPct: 0, bossDropPct: 0, allStatsPct: 0 },
      warWins: 0,
    };
    applyClanLevelStats(clan);
    this.clans.set(id, clan);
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

  private getPlanetRegionForZone(zoneId: ZoneId): RegionId {
    if (zoneId === 'pueblo_aru' || zoneId === 'montana_paozu') return 'tierra';
    if (zoneId === 'planeta_namek') return 'namek';
    if (zoneId === 'planeta_yardrat' || zoneId === 'yermo_guerreros') return 'espacio';
    if (
      zoneId === 'planeta_kaio' ||
      zoneId === 'mundo_androide' ||
      zoneId === 'reino_supremo' ||
      zoneId === 'planeta_bills'
    ) {
      return 'divino';
    }
    return 'tierra';
  }

  private isNearSpaceship(player: PlayerState): boolean {
    const zone = ZONES[player.zoneId];
    if (!zone?.spaceshipPos) return false;
    return distance3D(player.position, zone.spaceshipPos) <= 10.5;
  }

  private getScaledMobStats(zoneId: ZoneId, tpl: (typeof MOB_TEMPLATES)[string]): {
    maxHp: number;
    attack: number;
    defense: number;
    scale: number;
  } {
    const prog = ZONE_PROGRESSION_SCALE[zoneId] ?? { statMult: 1, sizeMult: 1 };
    const sizeMult =
      tpl.archetype === 'boss' || tpl.isSuperBoss
        ? Math.min(1.22, 1 + (prog.sizeMult - 1) * 0.35)
        : prog.sizeMult;
    return {
      maxHp: Math.round(tpl.maxHp * prog.statMult),
      attack: Math.round(tpl.attack * prog.statMult),
      defense: Math.round(tpl.defense * prog.statMult),
      scale: Number((tpl.scale * sizeMult).toFixed(2)),
    };
  }

  private initZones(): void {
    for (const zoneId of ZONE_ORDER) {
      const zone = ZONES[zoneId];
      const mobs: MobState[] = zone.mobSpawns.map((spawn, idx) => {
        const tpl = MOB_TEMPLATES[spawn.templateId];
        const groundY = getGroundHeight(spawn.position.x, spawn.position.z, zoneId);
        const scaled = this.getScaledMobStats(zoneId, tpl);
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
          hp: scaled.maxHp,
          maxHp: scaled.maxHp,
          attack: scaled.attack,
          defense: scaled.defense,
          alive: true,
          respawnAt: 0,
          targetPlayerId: null,
          aiState: 'patrol',
          windupUntil: 0,
          stunnedUntil: 0,
          nextAttackAt: 0,
          scale: scaled.scale,
          baseScale: scaled.scale,
          primaryColor: tpl.primaryColor,
          accentColor: tpl.accentColor,
          hitFlashUntil: 0,
          isSuperVariant: false,
        };
      });
      this.mobsByZone.set(zoneId, mobs);
      this.lootByZone.set(zoneId, []);
      this.dragonBallsByZone.set(zoneId, []);
    }

    // Spawn permanente de los 9 Jefes de Historia / Misiones en su sub-zona exacta (respawn 40s)
    for (const bossDef of REGIONAL_BOSSES) {
      const sz = SUB_ZONE_MAP[bossDef.subZoneId];
      if (!sz) continue;
      const zoneId = sz.zoneId;
      const tpl = MOB_TEMPLATES[bossDef.id];
      if (!tpl) continue;
      const zone = ZONES[zoneId];
      const spawnX = Math.max(-20, Math.min(20, (zone.npc.position.x > 0 ? -16 : 16)));
      const spawnZ = Math.max(-zone.radius + 20, -24);
      const groundY = getGroundHeight(spawnX, spawnZ, zoneId);
      const list = this.mobsByZone.get(zoneId) ?? [];
      list.push({
        instanceId: `story_boss_${bossDef.id}`,
        templateId: bossDef.id,
        zoneId,
        name: bossDef.name,
        archetype: 'boss',
        position: { x: spawnX, y: groundY, z: spawnZ },
        spawnPos: { x: spawnX, y: groundY, z: spawnZ },
        patrolTarget: { x: spawnX, y: groundY, z: spawnZ },
        rotationY: 0,
        hp: bossDef.hp,
        maxHp: bossDef.hp,
        attack: bossDef.attack,
        defense: tpl.defense,
        alive: true,
        respawnAt: 0,
        targetPlayerId: null,
        aiState: 'patrol',
        windupUntil: 0,
        stunnedUntil: 0,
        nextAttackAt: 0,
        scale: tpl.scale,
        baseScale: tpl.scale,
        primaryColor: tpl.primaryColor,
        accentColor: tpl.accentColor,
        hitFlashUntil: 0,
        isSuperVariant: false,
        isStoryBoss: true,
        regionalBossId: bossDef.id,
        regionalSubZoneId: bossDef.subZoneId,
        aggroAlertProgress: 0,
        aggroDialogStage: 0,
        aggroDialogText: undefined,
      });
      this.mobsByZone.set(zoneId, list);
    }
  }

  private spawnDragonBallWave(announce = true): void {
    for (const z of ZONE_ORDER) this.dragonBallsByZone.set(z, []);
    // Solo 2 esferas aleatorias (1★–5★) aparecen en los planetas cada 40 min; 6★ y 7★ tienen 0.90% de drop en Cuartel Patrulla Roja.
    const starsPool = [1, 2, 3, 4, 5].sort(() => Math.random() - 0.5);
    const stars = starsPool.slice(0, EXCURSION_CONSTANTS.DRAGON_BALL_WORLD_MIN_SPAWN);
    const shuffledZones = [...ZONE_ORDER].sort(() => Math.random() - 0.5);
    const now = Date.now();
    for (let i = 0; i < stars.length; i++) {
      const star = stars[i];
      const zoneId = shuffledZones[i % shuffledZones.length];
      const zone = ZONES[zoneId];
      // Elegir una posición aleatoria despejada dentro del radio del planeta lejos del spawn/NPC/nave
      let px = 0;
      let pz = 0;
      const minR = 16;
      const maxR = Math.max(minR + 10, Math.min(zone.radius - 14, 56));
      for (let attempt = 0; attempt < 18; attempt++) {
        const angle = Math.random() * Math.PI * 2;
        const dist = minR + Math.random() * (maxR - minR);
        const cx = Math.cos(angle) * dist;
        const cz = Math.sin(angle) * dist;
        const farSpawn = Math.hypot(cx - zone.spawnPoint.x, cz - zone.spawnPoint.z) > 12;
        const farShip = Math.hypot(cx - zone.spaceshipPos.x, cz - zone.spaceshipPos.z) > 10;
        const farNpc = Math.hypot(cx - zone.npc.position.x, cz - zone.npc.position.z) > 10;
        const farAltar = !zone.altarPos || Math.hypot(cx - zone.altarPos.x, cz - zone.altarPos.z) > 12;
        px = cx;
        pz = cz;
        if (farSpawn && farShip && farNpc && farAltar) break;
      }
      const gy = getGroundHeight(px, pz, zoneId);
      const list = this.dragonBallsByZone.get(zoneId) ?? [];
      list.push({
        id: `db_${star}_${now}_${i}`,
        star,
        zoneId,
        position: { x: px, y: gy + 0.9, z: pz },
      });
      this.dragonBallsByZone.set(zoneId, list);
    }
    this.nextDragonBallWaveAt = now + COMBAT_CONSTANTS.DRAGON_BALL_RESPAWN_MS;
    for (const z of ZONE_ORDER) {
      this.broadcastToZone(z, {
        type: 'dragon_balls_updated',
        dragonBalls: this.getZoneDragonBalls(z),
      });
    }
    if (announce) {
      this.broadcastGlobal({
        type: 'global_announcement',
        message:
          '¡2 Esferas del Dragón (1★–5★) han aparecido en distintos planetas! Aparecen cada 40 min. Las 6★ y 7★ tienen 0.90% de drop en el Cuartel Patrulla Roja.',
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

  private hasActiveSocket(playerId: string): boolean {
    for (const s of this.sockets) {
      if (s.playerId === playerId && s.ws.readyState === 1) return true;
    }
    return false;
  }

  private broadcastPlayerUpdate(player: PlayerState, excludeId?: string): void {
    this.playerLastSeen.set(player.id, Date.now());
    this.broadcastToZone(
      player.zoneId,
      { type: 'player_updated', player: this.toSnapshot(player) },
      excludeId,
    );
  }

  private emitPlayerCombatVfx(
    player: PlayerState,
    vfx: string,
    origin: Vec3,
    target: Vec3,
    color: string,
    extra?: {
      secondaryColor?: string;
      castCategory?: string;
      castTimeMs?: number;
      comboStep?: number;
    },
  ): void {
    this.broadcastToZone(
      player.zoneId,
      {
        type: 'combat_vfx',
        sourceId: player.id,
        vfx,
        origin,
        target,
        color,
        ...extra,
      },
      player.id,
    );
  }

  unregisterSocket(client: ClientSocket): void {
    this.sockets.delete(client);
    if (client.playerId && !this.hasActiveSocket(client.playerId)) {
      this.playerLastSeen.delete(client.playerId);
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
    this.playerLastSeen.set(playerId, Date.now());
    const oldZone = client.zoneId;
    if (oldZone !== player.zoneId && !this.hasActiveSocket(playerId)) {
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
      players: this.isPrivateRunZone(player.zoneId) ? [] : this.getZoneRemotePlayers(player.zoneId, playerId),
    });

    if (!this.isPrivateRunZone(player.zoneId)) {
      this.broadcastPlayerUpdate(player, playerId);
    }
    this.sendToClient(client, {
      type: 'world_event_updated',
      event: this.getActiveWorldEvent(),
    });
    const history: ChatMessage[] = [
      ...this.globalChatLog.slice(-25),
      ...(this.zoneChatLogs.get(player.zoneId) ?? []).slice(-20),
    ];
    if (player.clanId) {
      const clan = this.clans.get(player.clanId);
      if (clan) {
        for (const cm of clan.chatLog.slice(-20)) {
          if (cm.kind === 'system') continue;
          const memberMatch = clan.members.find((m) => m.name === cm.sender);
          history.push({
            id: cm.id,
            channel: 'clan',
            senderId: memberMatch?.id ?? cm.sender,
            senderName: cm.sender,
            senderRace: memberMatch?.race ?? 'terricola',
            clanTag: clan.tag,
            zoneId: player.zoneId,
            clanId: clan.id,
            text: cm.text,
            timestamp: cm.at,
          });
        }
      }
    }
    history.sort((a, b) => a.timestamp - b.timestamp);
    this.sendToClient(client, {
      type: 'chat_history',
      messages: history.slice(-50),
    });
  }

  handleWsChat(
    client: ClientSocket,
    playerId: string,
    channel: ChatChannel,
    rawText: string,
  ): void {
    const player = this.players.get(playerId);
    if (!player || client.playerId !== playerId) return;
    const now = Date.now();
    this.playerLastSeen.set(playerId, now);
    const prev = this.lastChatAt.get(playerId) ?? 0;
    if (now - prev < 650) return;

    const clean = String(rawText ?? '')
      .replace(/[\u0000-\u001f\u007f]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 160);
    if (!clean) return;

    const safeChannel: ChatChannel =
      channel === 'zone' || channel === 'clan' ? channel : 'global';

    if (safeChannel === 'clan' && !player.clanId) {
      return;
    }
    this.lastChatAt.set(playerId, now);

    const subZone = player.currentSubZoneId ? SUB_ZONE_MAP[player.currentSubZoneId] : undefined;
    const msg: ChatMessage = {
      id: `chat_${now}_${Math.random().toString(36).slice(2, 7)}`,
      channel: safeChannel,
      senderId: player.id,
      senderName: player.fusion.active && player.fusion.fusionName ? player.fusion.fusionName : player.name,
      senderRace: player.race,
      clanTag: player.clanTag ?? null,
      zoneId: player.zoneId,
      subZoneName: subZone?.name ?? ZONES[player.zoneId]?.name,
      clanId: safeChannel === 'clan' ? player.clanId : null,
      text: clean,
      timestamp: now,
      supremeTitle: Boolean(player.clanId && player.clanId === this.supremeClanId && now < this.supremeClanUntil),
    };

    if (safeChannel === 'global') {
      this.globalChatLog.push(msg);
      if (this.globalChatLog.length > 60) {
        this.globalChatLog.splice(0, this.globalChatLog.length - 60);
      }
      this.broadcastGlobal({ type: 'chat_message', message: msg });
    } else if (safeChannel === 'zone') {
      const log = this.zoneChatLogs.get(player.zoneId) ?? [];
      log.push(msg);
      if (log.length > 40) log.splice(0, log.length - 40);
      this.zoneChatLogs.set(player.zoneId, log);
      this.broadcastToZone(player.zoneId, { type: 'chat_message', message: msg });
    } else if (safeChannel === 'clan' && player.clanId) {
      const clan = this.clans.get(player.clanId);
      if (clan) {
        clan.chatLog.push({
          id: msg.id,
          sender: msg.senderName,
          text: clean,
          at: now,
          kind: 'chat',
        });
        if (clan.chatLog.length > 60) {
          clan.chatLog.splice(0, clan.chatLog.length - 60);
        }
        const memberSet = new Set(clan.members.map((m) => m.id));
        for (const s of this.sockets) {
          if (s.playerId && memberSet.has(s.playerId)) {
            this.sendToClient(s, { type: 'chat_message', message: msg });
          }
        }
      }
    }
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
    const deckY = this.getTowerDeckY(player);
    // Anti-cheat: clamp max speed/distance delta & map bounds
    const maxStep = 14 * (player.transformed ? player.transformation.speedMultiplier : 1);
    const dist = distance3D(player.position, pos);
    if (dist <= maxStep) {
      if (deckY !== null) {
        const deck = this.playerTowerDeck.get(player.id) ?? 'karin';
        const deckRadius = deck === 'kami' ? KAMI_DECK_WALK_RADIUS : KARIN_DECK_WALK_RADIUS;
        let dx = pos.x - KARIN_TOWER_POS.x;
        let dz = pos.z - KARIN_TOWER_POS.z;
        const dr = Math.hypot(dx, dz);
        if (dr > deckRadius) {
          const s = deckRadius / dr;
          dx *= s;
          dz *= s;
        }
        const nx = KARIN_TOWER_POS.x + dx;
        const nz = KARIN_TOWER_POS.z + dz;
        const allowFly = isFlying && player.stats.ki > 1;
        const ny = allowFly ? clamp(pos.y, deckY, deckY + 20) : clamp(pos.y, deckY, deckY + 10);
        player.position = { x: nx, y: ny, z: nz };
        player.isFlying = allowFly;
      } else {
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
    }

    player.rotationY = Number.isFinite(rotationY) ? rotationY : player.rotationY;
    player.isCharging = Boolean(isCharging) && !player.isFlying;
    this.playerLastSeen.set(playerId, Date.now());
    if (client.zoneId !== player.zoneId) {
      client.zoneId = player.zoneId;
    }

    if (!this.isPrivateRunZone(player.zoneId)) {
      this.broadcastToZone(
        player.zoneId,
        { type: 'player_updated', player: this.toSnapshot(player) },
        playerId,
      );
    }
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
        Math.min(
          POWER_LIMIT_TIERS[POWER_LIMIT_TIERS.length - 1].maxPL,
          Math.round(input.savedState?.powerLevel ?? COMBAT_CONSTANTS.STARTER_POWER_LEVEL),
        ),
      ),
      ...(() => {
        const savedPl = Math.round(input.savedState?.powerLevel ?? COMBAT_CONSTANTS.STARTER_POWER_LEVEL);
        const savedTier = clamp(
          Math.round(input.savedState?.powerLimitTier ?? 0),
          0,
          POWER_LIMIT_TIERS.length - 1,
        );
        const inferredTier = POWER_LIMIT_TIERS.findIndex((t) => savedPl <= t.maxPL);
        const minTierForPl = inferredTier === -1 ? POWER_LIMIT_TIERS.length - 1 : inferredTier;
        const resolvedTier = Math.max(savedTier, minTierForPl);
        return {
          powerLimitTier: resolvedTier,
          powerLimit: getPowerLimitForTier(resolvedTier),
        };
      })(),
      totalXp: Math.max(0, Math.round(input.savedState?.totalXp ?? 0)),
      unlockedSkills: Array.isArray(input.savedState?.unlockedSkills)
        ? [...input.savedState.unlockedSkills]
        : [],
      potentialPoints: Math.max(
        0,
        Math.min(500, Math.round(input.savedState?.potentialPoints ?? COMBAT_CONSTANTS.STARTER_POTENTIAL_POINTS)),
      ),
      zeni: Math.max(0, Math.round(input.savedState?.zeni ?? 100)),
      gems: Math.max(0, Math.round(input.savedState?.gems ?? 0)),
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
      uniqueTransformUnlocked: Boolean(input.savedState?.uniqueTransformUnlocked),
      uniqueTransformActive: false,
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
      equipmentMeta: (() => {
        if (!input.savedState?.equipmentMeta) return {};
        const parsed = JSON.parse(JSON.stringify(input.savedState.equipmentMeta)) as Record<
          string,
          { rarity?: unknown; stars?: number; subStats?: Record<string, number> }
        >;
        for (const meta of Object.values(parsed)) {
          if (meta) meta.rarity = normalizeRarity(meta.rarity);
        }
        return parsed as PlayerState['equipmentMeta'];
      })(),
      dailyActivities: this.ensureDailyActivities(input.savedState?.dailyActivities),
      senzuLevel: clamp(Math.round(input.savedState?.senzuLevel ?? 1), 1, SENZU_MAX_LEVEL),
      senzuPlant: syncSenzuPlantState(
        input.savedState?.senzuPlant,
        input.savedState?.senzuLevel,
        Date.now(),
      ).plant,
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
      shenlongAuraUnlocked: Boolean(input.savedState?.shenlongAuraUnlocked),
      shenlongAuraEquipped: Boolean(input.savedState?.shenlongAuraEquipped),
      disciplePermanentBoostPct: Math.max(0, Math.round(input.savedState?.disciplePermanentBoostPct ?? 0)),
      scrollFragments: Math.max(0, Math.round(input.savedState?.scrollFragments ?? 0)),
      safeguardStones: Math.max(0, Math.round(input.savedState?.safeguardStones ?? 0)),
      starGems: input.savedState?.starGems ? { ...input.savedState.starGems } : {},
      skillLevels: (() => {
        const levels: Record<string, number> = {};
        for (const sk of getNroSkillsForRace(race)) {
          if (sk.defaultUnlocked) levels[sk.id] = 1;
        }
        if (input.savedState?.skillLevels && typeof input.savedState.skillLevels === 'object') {
          for (const [k, v] of Object.entries(input.savedState.skillLevels)) {
            if (typeof v === 'number' && v >= 1) {
              levels[k] = Math.min(SKILL_MAX_LEVEL, Math.round(v));
            }
          }
        }
        return levels;
      })(),
      skillBooks: Array.isArray(input.savedState?.skillBooks)
        ? input.savedState.skillBooks
            .filter((b) => b && typeof b.bookId === 'string' && b.count > 0)
            .map((b) => ({
              bookId: b.bookId,
              skillId: b.skillId,
              targetLevel: clamp(Math.round(b.targetLevel), 1, SKILL_MAX_LEVEL),
              count: clamp(Math.round(b.count), 1, 99),
            }))
        : [],
      learningSkills: Array.isArray(input.savedState?.learningSkills)
        ? input.savedState.learningSkills
            .filter(
              (l) =>
                l &&
                typeof l.skillId === 'string' &&
                typeof l.targetLevel === 'number' &&
                l.targetLevel >= 2 &&
                l.targetLevel <= SKILL_MAX_LEVEL &&
                typeof l.endsAt === 'number',
            )
            .map((l) => ({
              skillId: l.skillId,
              targetLevel: clamp(Math.round(l.targetLevel), 2, SKILL_MAX_LEVEL),
              startedAt: typeof l.startedAt === 'number' ? l.startedAt : Date.now(),
              endsAt: l.endsAt,
            }))
        : [],
      activeBuffs: {},
      summonedPet: null,
      dragonSummonCooldownUntil: Math.max(0, input.savedState?.dragonSummonCooldownUntil ?? 0),
      questIndex: clamp(Math.round(input.savedState?.questIndex ?? 0), 0, QUEST_CHAIN.length),
      questProgress: Math.max(0, Math.round(input.savedState?.questProgress ?? 0)),
      questReadyToTurnIn: Boolean(input.savedState?.questReadyToTurnIn ?? false),
      storyQuestProgress: input.savedState?.storyQuestProgress
        ? {
            questIndex: Math.max(0, Math.round(input.savedState.storyQuestProgress.questIndex ?? 0)),
            kills: Math.max(0, Math.round(input.savedState.storyQuestProgress.kills ?? 0)),
            bossKills: Math.max(0, Math.round(input.savedState.storyQuestProgress.bossKills ?? 0)),
          }
        : { questIndex: clamp(Math.round(input.savedState?.storyQuestIndex ?? 0), 0, MAIN_QUEST_CHAIN_26.length), kills: 0, bossKills: 0 },
      activeBounty: input.savedState?.activeBounty
        ? {
            id: input.savedState.activeBounty.id,
            kills: Math.max(0, Math.round(input.savedState.activeBounty.kills ?? 0)),
            targetKills: Math.max(1, Math.round(input.savedState.activeBounty.targetKills ?? 8)),
          }
        : null,
      bountyCooldowns: input.savedState?.bountyCooldowns ? { ...input.savedState.bountyCooldowns } : {},
      cooldowns: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0 },
      meleeComboStep: 0,
      lastMeleeAt: 0,
      kills: Math.max(0, Math.round(input.savedState?.kills ?? 0)),
      dragonBallsCollected: Math.max(0, Math.round(input.savedState?.dragonBallsCollected ?? 0)),
      claimedMilestones: Array.isArray(input.savedState?.claimedMilestones)
        ? [...new Set(input.savedState.claimedMilestones.filter((id): id is string => typeof id === 'string'))]
        : [],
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
    const list = this.isPrivateRunZone(zoneId)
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
    const list = this.isPrivateRunZone(zoneId)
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
    const now = Date.now();
    for (const p of this.players.values()) {
      if (p.zoneId !== zoneId || p.id === excludeId) continue;
      const lastSeen = this.playerLastSeen.get(p.id) ?? 0;
      if (!this.hasActiveSocket(p.id) && now - lastSeen > 12_000) continue;
      list.push(this.toSnapshot(p));
    }
    return list;
  }

  private toSnapshot(p: PlayerState): RemotePlayerSnapshot {
    const now = Date.now();
    const buffs = p.activeBuffs;
    const equipMetaCopy: Partial<Record<ItemId, EquipmentRollData>> = {};
    if (p.equipmentMeta) {
      for (const id of Object.values(p.equipped) as Array<ItemId | undefined>) {
        if (id && p.equipmentMeta[id]) {
          equipMetaCopy[id] = { ...p.equipmentMeta[id]! };
        }
      }
    }
    return {
      id: p.id,
      name: p.name,
      race: p.race,
      powerLevel: p.powerLevel,
      zoneId: p.zoneId,
      currentSubZoneId: p.currentSubZoneId ?? 'aldea_aru',
      towerDeck: this.playerTowerDeck.get(p.id) ?? 'ground',
      position: { ...p.position },
      rotationY: p.rotationY,
      isFlying: p.isFlying,
      isCharging: p.isCharging,
      transformed: p.transformed,
      uniqueTransformActive: Boolean(p.uniqueTransformUnlocked && p.uniqueTransformActive),
      isDead: Boolean(p.isDead),
      hasShenlongPower: p.hasShenlongPower,
      appearance: { ...p.appearance },
      clanTag: p.clanTag,
      fusionActive: p.fusion.active,
      fusionKind: p.fusion.kind,
      fusionName: p.fusion.active ? p.fusion.fusionName : undefined,
      fusionPartnerRace: p.fusion.active ? p.fusion.partnerRace : undefined,
      fusionPartnerEquipped: p.fusion.active && p.fusion.partnerEquipped ? { ...p.fusion.partnerEquipped } : undefined,
      clanLevel: p.clanId ? this.clans.get(p.clanId)?.level : undefined,
      supremeTitle: Boolean(p.clanId && p.clanId === this.supremeClanId && now < this.supremeClanUntil),
      equipped: { ...p.equipped },
      equipmentMeta: equipMetaCopy,
      equippedArmorId: p.equipped.armor,
      equippedArmorRarity: p.equipped.armor ? p.equipmentMeta?.[p.equipped.armor]?.rarity : undefined,
      maxEnhanceLevel: (() => {
        let best = 0;
        for (const id of Object.values(p.equipped) as Array<ItemId | undefined>) {
          if (!id) continue;
          best = Math.max(best, p.equipmentMeta?.[id]?.enhanceLevel ?? 0);
        }
        return best;
      })(),
      shenlongAuraEquipped: Boolean(p.shenlongAuraEquipped),
      kaiokenActive: Boolean(buffs?.kaiokenUntil && buffs.kaiokenUntil > now),
      shieldActive: Boolean(buffs?.shieldUntil && buffs.shieldUntil > now),
      furyActive: Boolean(buffs?.furyUntil && buffs.furyUntil > now),
      regenActive: Boolean(buffs?.regenUntil && buffs.regenUntil > now),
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
      uniqueTransformUnlocked: Boolean(p.uniqueTransformUnlocked),
      uniqueTransformActive: Boolean(p.uniqueTransformActive),
      cooldowns: { ...p.cooldowns },
      equipped: { ...p.equipped },
      equipmentMeta: p.equipmentMeta
        ? Object.fromEntries(
            Object.entries(p.equipmentMeta).map(([k, v]) => [
              k,
              v
                ? {
                    ...v,
                    subStats: { ...v.subStats },
                    socketedGems: v.socketedGems ? [...v.socketedGems] : [],
                  }
                : undefined,
            ]),
          )
        : {},
      skillLevels: p.skillLevels ? { ...p.skillLevels } : {},
      skillBooks: p.skillBooks ? p.skillBooks.map((b) => ({ ...b })) : [],
      learningSkills: p.learningSkills ? p.learningSkills.map((l) => ({ ...l })) : [],
      scrollFragments: Math.max(0, Math.round(p.scrollFragments ?? 0)),
      safeguardStones: Math.max(0, Math.round(p.safeguardStones ?? 0)),
      starGems: p.starGems ? { ...p.starGems } : {},
      activeBuffs: p.activeBuffs ? { ...p.activeBuffs } : {},
      summonedPet: p.summonedPet ? { ...p.summonedPet, position: { ...p.summonedPet.position } } : null,
      dragonSummonCooldownUntil: Math.max(0, p.dragonSummonCooldownUntil ?? 0),
      shenlongAuraUnlocked: Boolean(p.shenlongAuraUnlocked),
      shenlongAuraEquipped: Boolean(p.shenlongAuraEquipped),
      disciplePermanentBoostPct: Math.max(0, Math.round(p.disciplePermanentBoostPct ?? 0)),
      knowsFusionDance: Boolean(p.knowsFusionDance),
      leaderTeleportCooldownUntil: Math.max(0, p.leaderTeleportCooldownUntil ?? 0),
      supremeClanTitleUntil: Math.max(0, p.supremeClanTitleUntil ?? 0),
      copilotHostId: p.copilotHostId ?? null,
      dailyActivities: p.dailyActivities
        ? {
            ...p.dailyActivities,
            openedChests: { ...p.dailyActivities.openedChests },
            dailyProgress: p.dailyActivities.dailyProgress
              ? { ...p.dailyActivities.dailyProgress }
              : { kills: 0, bossKills: 0, activities: 0, quests: 0 },
            claimedDailyGoals: [...(p.dailyActivities.claimedDailyGoals ?? [])],
          }
        : this.ensureDailyActivities(),
      senzuLevel: clamp(Math.round(p.senzuLevel ?? 1), 1, SENZU_MAX_LEVEL),
      senzuPlant: p.senzuPlant
        ? { ...p.senzuPlant }
        : syncSenzuPlantState(undefined, p.senzuLevel, Date.now()).plant,
      activeAmulets: p.activeAmulets ? { ...p.activeAmulets } : {},
      currentSubZoneId: p.currentSubZoneId ?? 'aldea_aru',
      gems: Math.max(0, Math.round(p.gems ?? 0)),
      powerLimitTier: clamp(Math.round(p.powerLimitTier ?? 0), 0, POWER_LIMIT_TIERS.length - 1),
      powerLimit: getPowerLimitForTier(p.powerLimitTier),
      storyQuestIndex: clamp(Math.round(p.storyQuestIndex ?? 0), 0, MAIN_QUEST_CHAIN_26.length),
      storyQuestProgress: p.storyQuestProgress
        ? { ...p.storyQuestProgress }
        : { questIndex: clamp(Math.round(p.storyQuestIndex ?? 0), 0, MAIN_QUEST_CHAIN_26.length), kills: 0, bossKills: 0 },
      activeBounty: p.activeBounty ? { ...p.activeBounty } : null,
      bountyCooldowns: p.bountyCooldowns ? { ...p.bountyCooldowns } : {},
      castLockUntil: p.castLockUntil ?? 0,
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
      claimedMilestones: [...(p.claimedMilestones ?? [])],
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

    const limit = this.getPlayerPowerLimit(player);
    const currentTier = clamp(
      Math.round(player.powerLimitTier ?? 0),
      0,
      POWER_LIMIT_TIERS.length - 1,
    );
    if (player.powerLevel >= limit && currentTier < POWER_LIMIT_TIERS.length - 1) {
      return {
        ok: false,
        reason: `¡Alcanzaste tu límite de ${limit.toLocaleString('es-ES')} PL! Visita a El Gran Patriarca en el Planeta Namek para romper tu límite y volver a subir estadísticas.`,
      };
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
    this.addPlayerPower(player, 5);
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

    if (player.isDead) {
      const rem = Math.max(0, Math.ceil(((player.respawnAt ?? now) - now) / 1000));
      return baseFail(
        rem > 0
          ? `Has caído en combate. Revivirás en Aldea Aru en ${rem}s.`
          : 'Has caído en combate. Presiona Revivir para volver a Aldea Aru.',
      );
    }

    if (
      (req.action === 'melee' || req.action === 'ki_blast' || req.action === 'skill') &&
      now < (player.castLockUntil ?? 0)
    ) {
      return baseFail('Estás lanzando una técnica...');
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
    const mobs = this.isPrivateRunZone(player.zoneId)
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
    if (
      player.zoneId === 'habitacion_tiempo' &&
      (req.action === 'melee' || req.action === 'ki_blast' || req.action === 'skill')
    ) {
      return baseFail('Habitación del Tiempo: zona pacífica AFK sin combate.');
    }

    if (req.action === 'melee') {
      if (!player.actionCooldowns) player.actionCooldowns = {};
      const meleeReadyAt = player.actionCooldowns.meleeUntil ?? 0;
      if (meleeReadyAt > 0 && now < meleeReadyAt) {
        return baseFail('Ataque en enfriamiento.');
      }
      if (now - player.lastMeleeAt > COMBAT_CONSTANTS.MELEE_COMBO_RESET_MS) {
        player.meleeComboStep = 0;
      }
      const comboHits = COMBAT_CONSTANTS.MELEE_COMBO_HITS;
      const step = player.meleeComboStep % comboHits;
      const isFinisher = step === comboHits - 1;
      player.meleeComboStep = (step + 1) % comboHits;
      const castTimeMs = isFinisher ? 340 : step === 1 ? 210 : 190;
      player.lastMeleeAt = now;
      player.actionCooldowns.meleeUntil = isFinisher
        ? now + COMBAT_CONSTANTS.MELEE_COMBO_FINISHER_COOLDOWN_MS
        : 0;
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
        const res = this.applyDamageToMob(player, hitMob, mult, now, isFinisher ? 'FINISHER' : undefined);
        damageEvents.push(res.event);
        lootSpawned.push(...res.loot);
        totalPL += res.plGain;
        totalPotential += res.potGain;
        affectedMobs.push({ ...hitMob });

        // Slight knockback on finisher (Bosses resist knockback!)
        const dx = hitMob.position.x - player.position.x;
        const dz = hitMob.position.z - player.position.z;
        const len = Math.hypot(dx, dz) || 1;
        if (isFinisher && hitMob.archetype !== 'boss') {
          hitMob.position.x += (dx / len) * 2.2;
          hitMob.position.z += (dz / len) * 2.2;
        }
        this.broadcastToZone(player.zoneId, { type: 'mob_updated', mob: hitMob });
        this.emitPlayerCombatVfx(
          player,
          'melee',
          { ...player.position, y: player.position.y + 1.2 },
          { ...hitMob.position, y: hitMob.position.y + 1.2 },
          RACE_CONFIGS[player.race].auraColor,
          { castCategory: 'melee', comboStep: step, castTimeMs },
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
          knockbackDir: { x: dx / len, y: 0, z: dz / len },
          comboStep: step,
          hitstopMs: isFinisher || res.event.isCrit ? 52 : 22,
          vfx: 'melee',
          vfxOrigin: { ...player.position },
          vfxTarget: { ...hitMob.position },
          vfxColor: RACE_CONFIGS[player.race].auraColor,
        };
      }

      this.emitPlayerCombatVfx(
        player,
        'melee',
        { ...player.position, y: player.position.y + 1.2 },
        {
          x: player.position.x + Math.sin(player.rotationY) * 2.8,
          y: player.position.y + 1.2,
          z: player.position.z + Math.cos(player.rotationY) * 2.8,
        },
        RACE_CONFIGS[player.race].auraColor,
        { castCategory: 'melee', comboStep: step, castTimeMs },
      );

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
      if (!player.actionCooldowns) player.actionCooldowns = {};
      const kiReadyAt = player.actionCooldowns.kiBlastUntil ?? 0;
      if (now < kiReadyAt) {
        const rem = ((kiReadyAt - now) / 1000).toFixed(1);
        return baseFail(`Ráfaga Ki en enfriamiento (${rem}s).`);
      }
      if (now - player.lastMeleeAt < 220) {
        return baseFail('Espera un instante.');
      }
      if (player.stats.ki < COMBAT_CONSTANTS.KI_BLAST_COST) {
        return baseFail('Ki insuficiente. Mantén C para recargar.');
      }
      player.stats.ki = Math.max(0, player.stats.ki - COMBAT_CONSTANTS.KI_BLAST_COST);
      player.isCharging = false;
      player.actionCooldowns.kiBlastUntil = now + COMBAT_CONSTANTS.KI_BLAST_COOLDOWN_MS;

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

        this.emitPlayerCombatVfx(
          player,
          'ki_blast',
          { ...player.position, y: player.position.y + 1.4 },
          { ...hitMob.position, y: hitMob.position.y + 1.2 },
          blastColor,
          { castCategory: 'ki_blast', castTimeMs: 360 },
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
      const missTarget = {
        x: player.position.x + dir.x * 20,
        y: player.position.y + 1.4,
        z: player.position.z + dir.z * 20,
      };
      this.emitPlayerCombatVfx(
        player,
        'ki_blast',
        { ...player.position, y: player.position.y + 1.4 },
        missTarget,
        blastColor,
        { castCategory: 'ki_blast', castTimeMs: 360 },
      );
      return {
        ok: true,
        player: this.clonePlayer(player),
        damageEvents: [],
        lootSpawned: [],
        powerLevelGained: 0,
        potentialGained: 0,
        vfx: 'ki_blast',
        vfxOrigin: { ...player.position, y: player.position.y + 1.4 },
        vfxTarget: missTarget,
        vfxColor: blastColor,
      };
    }

    // 3. SPECIAL SKILLS (SLOTS 1 - 9 — Complete NRO System Lv.1-7)
    if (req.action === 'skill' && req.skillSlot) {
      const slot = req.skillSlot as SkillSlot;
      const skill = getNroSkillBySlot(player.race, slot);
      if (!skill) return baseFail('Habilidad inválida.');

      const level = getPlayerSkillLevel(player.skillLevels, skill);
      if (level <= 0) {
        return baseFail(`Aún no has aprendido ${skill.name}. Compra su Libro de Técnica con tu Maestro.`);
      }

      if (now < (player.cooldowns[slot] ?? 0)) {
        const rem = Math.max(1, Math.ceil((player.cooldowns[slot] - now) / 1000));
        return baseFail(`${skill.name} en enfriamiento (${rem}s).`);
      }

      const rawKiCost = calcSkillKiCost(skill, level, player.stats.maxKi);
      // Pasiva Terrícola (Maestría Marcial): -15% costo de Ki en habilidades
      const kiCost = player.race === 'terricola' ? Math.max(1, Math.round(rawKiCost * 0.85)) : rawKiCost;
      if (!player.activeBuffs) player.activeBuffs = {};

      // Toggle off transformation cleanly if already active
      if (skill.category === 'transform' && player.transformed) {
        player.transformed = false;
        player.transformation.active = false;
        player.activeBuffs.transformEndsAt = 0;
        player.activeBuffs.transformDamageMult = undefined;
        recalculateStats(player);
        player.cooldowns[slot] = now + 800;
        this.broadcastPlayerUpdate(player, player.id);
        this.emitPlayerCombatVfx(
          player,
          'transform',
          { ...player.position },
          { ...player.position },
          '#94a3b8',
          { castCategory: 'transform', castTimeMs: 420 },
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
          skillId: skill.id,
        };
      }

      if (player.stats.ki < kiCost) {
        return baseFail(`Ki insuficiente (${kiCost} KI requerido).`);
      }

      const multPct = calcSkillMultPct(skill, level);
      const mult = multPct / 100;
      const cdMs = calcSkillCooldownMs(skill, level);
      const durSec = calcSkillDurationSec(skill, level);

      player.stats.ki = Math.max(0, player.stats.ki - kiCost);
      // Pasiva Namekiano (Regeneración Celular): recupera +5% HP máx al usar habilidades de Ki
      if (player.race === 'namekiano' && skill.category !== 'melee' && player.stats.hp > 0 && player.stats.hp < player.stats.maxHp) {
        const regenHp = Math.max(1, Math.round(player.stats.maxHp * 0.05));
        player.stats.hp = Math.min(player.stats.maxHp, player.stats.hp + regenHp);
        damageEvents.push({
          sourceId: player.id,
          targetId: player.id,
          targetKind: 'player',
          rawDamage: regenHp,
          mitigatedDamage: regenHp,
          isCrit: false,
          label: `+${regenHp} HP (CEL)`,
          position: { ...player.position, y: player.position.y + 2.5 },
          color: '#4ade80',
          timestamp: now,
        });
      }
      player.cooldowns[slot] = now + cdMs;
      player.isCharging = false;

      const rawCastMs = Math.round(skill.castTimeSec * 1000);
      const isClientCharged =
        skill.category === 'beam' ||
        skill.category === 'pierce_beam' ||
        skill.category === 'secret_line' ||
        skill.category === 'ultimate_aoe' ||
        skill.category === 'aoe_orb' ||
        skill.category === 'vortex' ||
        skill.category === 'self_destruct';
      // Charged skills already run their full cast animation on the client before sending
      // the release request, so only apply a short follow-through recoil lock server-side.
      const castTimeMs = isClientCharged
        ? skill.category === 'ultimate_aoe' || skill.category === 'self_destruct'
          ? 380
          : 300
        : skill.category === 'melee'
          ? 320
          : skill.category === 'barrage' ||
              skill.category === 'precision' ||
              skill.category === 'bind' ||
              skill.category === 'chocolate'
            ? Math.max(520, rawCastMs + 240)
            : Math.max(460, rawCastMs + 200);
      player.castLockUntil = now + castTimeMs;
      const pickTarget = (): MobState | undefined => {
        if (targetMob && distance3D(player.position, targetMob.position) <= skill.range + targetMob.scale) {
          return targetMob;
        }
        return mobs
          .filter((m) => m.alive && distance3D(player.position, m.position) <= skill.range + m.scale)
          .sort(
            (a, b) =>
              distance3D(player.position, a.position) -
              distance3D(player.position, b.position),
          )[0];
      };

      // A) MELEE (Golpe Dragón / Golpe Demoníaco / Golpe Galick)
      if (skill.category === 'melee') {
        const comboHits = COMBAT_CONSTANTS.MELEE_COMBO_HITS;
        const step = player.meleeComboStep % comboHits;
        player.meleeComboStep = (step + 1) % comboHits;
        player.lastMeleeAt = now;
        const hitMob = pickTarget();
        if (hitMob) {
          const res = this.applyDamageToMob(player, hitMob, mult, now, skill.name.toUpperCase(), {
            critMultiplierOverride: skill.critMultiplierOverride,
            bonusCritPct: skill.bonusCritPct,
            restoreKiPctOnHit: skill.id === 'nam_1_demon' ? 0.02 : 0,
          });
          damageEvents.push(res.event);
          lootSpawned.push(...res.loot);
          totalPL += res.plGain;
          totalPotential += res.potGain;
          affectedMobs.push({ ...hitMob });
          const dx = hitMob.position.x - player.position.x;
          const dz = hitMob.position.z - player.position.z;
          const len = Math.hypot(dx, dz) || 1;
          if (skill.id === 'nam_1_demon') {
            // Estiramiento de Brazos: aturde brevemente y atrae al enemigo hacia el Namekiano
            hitMob.stunnedUntil = Math.max(hitMob.stunnedUntil ?? 0, now + 900);
            hitMob.aiState = 'stunned';
            if (hitMob.archetype !== 'boss' && len > 3.5) {
              const pull = Math.min(3.0, len - 2.8);
              hitMob.position.x -= (dx / len) * pull;
              hitMob.position.z -= (dz / len) * pull;
            }
          } else if (skill.id === 'sai_1_galick' && hitMob.archetype !== 'boss') {
            // Golpe Meteoro: embestida que lanza al enemigo hacia atrás
            hitMob.position.x += (dx / len) * 2.6;
            hitMob.position.z += (dz / len) * 2.6;
          } else if (step === 3 && hitMob.archetype !== 'boss') {
            hitMob.position.x += (dx / len) * 2.0;
            hitMob.position.z += (dz / len) * 2.0;
          }
          this.broadcastToZone(player.zoneId, { type: 'mob_updated', mob: hitMob });
          this.emitPlayerCombatVfx(
            player,
            skill.vfxKind,
            { ...player.position, y: player.position.y + 1.3 },
            { ...hitMob.position, y: hitMob.position.y + 1.2 },
            skill.color,
            { secondaryColor: skill.secondaryColor, castCategory: 'melee', castTimeMs, comboStep: step },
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
            comboStep: step,
            hitstopMs: step === 3 || res.event.isCrit ? 52 : 26,
            vfx: skill.vfxKind,
            vfxOrigin: { ...player.position, y: player.position.y + 1.3 },
            vfxTarget: { ...hitMob.position, y: hitMob.position.y + 1.2 },
            vfxColor: skill.color,
            vfxSecondaryColor: skill.secondaryColor,
            castTimeMs,
            skillId: skill.id,
          };
        }
        const missReach = skill.id === 'nam_1_demon' ? Math.min(11, skill.range * 0.78) : 2.8;
        const missTarget = {
          x: player.position.x + Math.sin(player.rotationY) * missReach,
          y: player.position.y + 1.2,
          z: player.position.z + Math.cos(player.rotationY) * missReach,
        };
        this.emitPlayerCombatVfx(
          player,
          skill.vfxKind,
          { ...player.position, y: player.position.y + 1.3 },
          missTarget,
          skill.color,
          { secondaryColor: skill.secondaryColor, castCategory: 'melee', castTimeMs, comboStep: step },
        );
        return {
          ok: true,
          player: this.clonePlayer(player),
          damageEvents: [],
          lootSpawned: [],
          powerLevelGained: 0,
          potentialGained: 0,
          comboStep: step,
          vfx: skill.vfxKind,
          vfxOrigin: { ...player.position, y: player.position.y + 1.3 },
          vfxTarget: missTarget,
          vfxColor: skill.color,
          vfxSecondaryColor: skill.secondaryColor,
          castTimeMs,
          skillId: skill.id,
        };
      }

      // B) KAIOKEN BUFF
      if (skill.category === 'buff') {
        player.activeBuffs.kaiokenUntil = now + durSec * 1000;
        player.activeBuffs.kaiokenBonusPct = multPct;
        this.broadcastPlayerUpdate(player, player.id);
        this.emitPlayerCombatVfx(
          player,
          skill.vfxKind,
          { ...player.position },
          { ...player.position },
          skill.color,
          { secondaryColor: skill.secondaryColor, castCategory: 'buff', castTimeMs },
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
              label: `KAIOKEN +${multPct}% (${durSec}s)`,
              position: { ...player.position, y: player.position.y + 2.8 },
              color: skill.color,
              timestamp: now,
            },
          ],
          lootSpawned: [],
          powerLevelGained: 0,
          potentialGained: 0,
          hitstopMs: 55,
          vfx: skill.vfxKind,
          vfxOrigin: { ...player.position },
          vfxColor: skill.color,
          vfxSecondaryColor: skill.secondaryColor,
          castTimeMs,
          skillId: skill.id,
        };
      }

      // C) ESCUDO DE KI
      if (skill.category === 'shield') {
        player.activeBuffs.shieldUntil = now + durSec * 1000;
        player.activeBuffs.shieldHp = Math.round(player.stats.maxHp * mult);
        this.broadcastPlayerUpdate(player, player.id);
        this.emitPlayerCombatVfx(
          player,
          'shield',
          { ...player.position },
          { ...player.position },
          skill.color,
          { secondaryColor: skill.secondaryColor, castCategory: 'shield', castTimeMs },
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
              isCrit: false,
              label: `ESCUDO DE KI (${durSec}s)`,
              position: { ...player.position, y: player.position.y + 2.8 },
              color: skill.color,
              timestamp: now,
            },
          ],
          lootSpawned: [],
          powerLevelGained: 0,
          potentialGained: 0,
          vfx: 'shield',
          vfxOrigin: { ...player.position },
          vfxColor: skill.color,
          vfxSecondaryColor: skill.secondaryColor,
          castTimeMs,
          skillId: skill.id,
        };
      }

      // D) TRANSFORMACIÓN OZARU / SUPER SAIYAJIN
      if (skill.category === 'transform') {
        player.transformed = true;
        player.transformation.active = true;
        player.activeBuffs.transformEndsAt = now + durSec * 1000;
        player.activeBuffs.transformDamageMult = mult;
        recalculateStats(player);
        player.stats.hp = Math.min(player.stats.maxHp, player.stats.hp * 2);
        this.broadcastPlayerUpdate(player, player.id);
        this.emitPlayerCombatVfx(
          player,
          'transform',
          { ...player.position },
          { ...player.position },
          skill.color,
          { secondaryColor: skill.secondaryColor, castCategory: 'transform', castTimeMs },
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
              label: `${skill.name.toUpperCase()} ×${mult.toFixed(2)}`,
              position: { ...player.position, y: player.position.y + 3.1 },
              color: skill.color,
              timestamp: now,
            },
          ],
          lootSpawned: [],
          powerLevelGained: 0,
          potentialGained: 0,
          hitstopMs: 75,
          vfx: 'transform',
          vfxOrigin: { ...player.position },
          vfxColor: skill.color,
          vfxSecondaryColor: skill.secondaryColor,
          castTimeMs,
          skillId: skill.id,
        };
      }

      // E) CURACIÓN EN ÁREA (Namekiano)
      if (skill.category === 'heal') {
        const pct = Math.min(0.8, mult);
        const healHp = Math.round(player.stats.maxHp * pct);
        const healKi = Math.round(player.stats.maxKi * pct);
        player.stats.hp = Math.min(player.stats.maxHp, player.stats.hp + healHp);
        player.stats.ki = Math.min(player.stats.maxKi, player.stats.ki + healKi);
        damageEvents.push({
          sourceId: player.id,
          targetId: player.id,
          targetKind: 'player',
          rawDamage: healHp,
          mitigatedDamage: healHp,
          isCrit: false,
          label: `+${healHp} HP · +${healKi} KI`,
          position: { ...player.position, y: player.position.y + 2.6 },
          color: skill.color,
          timestamp: now,
        });
        if (player.partyId) {
          const party = this.parties.get(player.partyId);
          if (party) {
            for (const member of party.members) {
              if (member.id === player.id) continue;
              const ally = this.players.get(member.id);
              if (!ally || ally.zoneId !== player.zoneId) continue;
              if (distance3D(player.position, ally.position) <= (skill.aoeRadius ?? 18)) {
                ally.isDead = false;
                ally.respawnAt = 0;
                const aHp = Math.round(ally.stats.maxHp * pct);
                const aKi = Math.round(ally.stats.maxKi * pct);
                ally.stats.hp = Math.min(ally.stats.maxHp, ally.stats.hp + aHp);
                ally.stats.ki = Math.min(ally.stats.maxKi, ally.stats.ki + aKi);
                this.pushSelfSync(ally, `${player.name} te curó +${aHp} HP con Curación.`);
              }
            }
          }
        }
        this.emitPlayerCombatVfx(
          player,
          'heal',
          { ...player.position },
          { ...player.position },
          skill.color,
          { secondaryColor: skill.secondaryColor, castCategory: 'heal', castTimeMs },
        );
        return {
          ok: true,
          player: this.clonePlayer(player),
          damageEvents,
          lootSpawned: [],
          powerLevelGained: 8,
          potentialGained: 0,
          vfx: 'heal',
          vfxOrigin: { ...player.position },
          vfxColor: skill.color,
          vfxSecondaryColor: skill.secondaryColor,
          castTimeMs,
          skillId: skill.id,
        };
      }

      // F) REGENERACIÓN DE ENERGÍA (Saiyajin: channel + 3 guaranteed crits!)
      if (skill.category === 'regen_channel') {
        const healHp = Math.round(player.stats.maxHp * Math.min(0.75, mult));
        const healKi = Math.round(player.stats.maxKi * 0.6);
        player.stats.hp = Math.min(player.stats.maxHp, player.stats.hp + healHp);
        player.stats.ki = Math.min(player.stats.maxKi, player.stats.ki + healKi);
        player.activeBuffs.regenUntil = now + durSec * 1000;
        player.activeBuffs.guaranteedCritsLeft = 3;
        this.broadcastPlayerUpdate(player, player.id);
        this.emitPlayerCombatVfx(
          player,
          'regen',
          { ...player.position },
          { ...player.position },
          skill.color,
          { secondaryColor: skill.secondaryColor, castCategory: 'regen_channel', castTimeMs },
        );
        return {
          ok: true,
          player: this.clonePlayer(player),
          damageEvents: [
            {
              sourceId: player.id,
              targetId: player.id,
              targetKind: 'player',
              rawDamage: healHp,
              mitigatedDamage: healHp,
              isCrit: true,
              label: `REGENERACIÓN · 3 CRÍTICOS`,
              position: { ...player.position, y: player.position.y + 2.8 },
              color: skill.color,
              timestamp: now,
            },
          ],
          lootSpawned: [],
          powerLevelGained: 5,
          potentialGained: 0,
          vfx: 'regen',
          vfxOrigin: { ...player.position },
          vfxColor: skill.color,
          vfxSecondaryColor: skill.secondaryColor,
          castTimeMs,
          skillId: skill.id,
        };
      }

      // G) SILBATO FURIA (Party HP & DMG buff)
      if (skill.category === 'party_buff') {
        player.activeBuffs.furyUntil = now + durSec * 1000;
        player.activeBuffs.furyBonusPct = multPct;
        recalculateStats(player);
        player.stats.hp = Math.min(player.stats.maxHp, Math.round(player.stats.hp * (1 + multPct / 100)));
        if (player.partyId) {
          const party = this.parties.get(player.partyId);
          if (party) {
            for (const member of party.members) {
              if (member.id === player.id) continue;
              const ally = this.players.get(member.id);
              if (!ally || ally.zoneId !== player.zoneId) continue;
              if (distance3D(player.position, ally.position) <= (skill.aoeRadius ?? 22)) {
                if (!ally.activeBuffs) ally.activeBuffs = {};
                ally.activeBuffs.furyUntil = now + durSec * 1000;
                ally.activeBuffs.furyBonusPct = multPct;
                recalculateStats(ally);
                this.pushSelfSync(ally, `¡Silbato Furia de ${player.name}: +${multPct}% HP y Daño (${durSec}s)!`);
              }
            }
          }
        }
        this.broadcastPlayerUpdate(player, player.id);
        this.emitPlayerCombatVfx(
          player,
          'rage_whistle',
          { ...player.position },
          { ...player.position },
          skill.color,
          { secondaryColor: skill.secondaryColor, castCategory: 'party_buff', castTimeMs },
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
              label: `SILBATO FURIA +${multPct}%`,
              position: { ...player.position, y: player.position.y + 2.8 },
              color: skill.color,
              timestamp: now,
            },
          ],
          lootSpawned: [],
          powerLevelGained: 0,
          potentialGained: 0,
          vfx: 'rage_whistle',
          vfxOrigin: { ...player.position },
          vfxColor: skill.color,
          vfxSecondaryColor: skill.secondaryColor,
          castTimeMs,
          skillId: skill.id,
          aoeRadius: skill.aoeRadius,
        };
      }

      // H) PONER HUEVO (Namekian Summoned Warrior Pet)
      if (skill.category === 'summon') {
        player.summonedPet = {
          active: true,
          name: `Guerrero Huevo Nv.${level}`,
          zoneId: player.zoneId,
          position: {
            x: player.position.x + Math.cos(player.rotationY) * 2.5,
            y: player.position.y,
            z: player.position.z + Math.sin(player.rotationY) * 2.5,
          },
          rotationY: player.rotationY,
          hp: Math.round(player.stats.maxHp * 1.4),
          maxHp: Math.round(player.stats.maxHp * 1.4),
          attack: Math.round(player.stats.attack * mult),
          endsAt: now + durSec * 1000,
          lastAttackAt: now,
        };
        this.emitPlayerCombatVfx(
          player,
          'egg_summon',
          { ...player.summonedPet.position },
          { ...player.summonedPet.position },
          skill.color,
          { secondaryColor: skill.secondaryColor, castCategory: 'summon', castTimeMs },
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
              isCrit: false,
              label: `INVOCACIÓN (${durSec}s)`,
              position: { ...player.position, y: player.position.y + 2.8 },
              color: skill.color,
              timestamp: now,
            },
          ],
          lootSpawned: [],
          powerLevelGained: 0,
          potentialGained: 0,
          vfx: 'egg_summon',
          vfxOrigin: { ...player.summonedPet.position },
          vfxColor: skill.color,
          vfxSecondaryColor: skill.secondaryColor,
          castTimeMs,
          skillId: skill.id,
        };
      }

      // I) AUTODESTRUCCIÓN (Saiyan % MaxHP AoE, leaves 1 HP!)
      if (skill.category === 'self_destruct') {
        const radius = skill.aoeRadius ?? 20;
        const selfDmg = Math.max(100, Math.round(player.stats.maxHp * mult));
        player.stats.hp = 1;
        const inRange = mobs.filter((m) => m.alive && distance3D(player.position, m.position) <= radius);
        for (const m of inRange) {
          const res = this.applyDamageToMob(player, m, 1, now, 'AUTODESTRUCCIÓN', {
            overrideRawDamage: selfDmg,
            ignoreDefRatio: 0.35,
          });
          damageEvents.push(res.event);
          lootSpawned.push(...res.loot);
          totalPL += res.plGain;
          totalPotential += res.potGain;
          affectedMobs.push({ ...m });
          this.broadcastToZone(player.zoneId, { type: 'mob_updated', mob: m });
        }
        this.emitPlayerCombatVfx(
          player,
          'self_destruct',
          { ...player.position, y: player.position.y + 1.4 },
          { ...player.position, y: player.position.y + 1.4 },
          skill.color,
          { secondaryColor: skill.secondaryColor, castCategory: 'self_destruct', castTimeMs },
        );
        return {
          ok: true,
          player: this.clonePlayer(player),
          affectedMobs,
          damageEvents,
          lootSpawned,
          powerLevelGained: totalPL,
          potentialGained: totalPotential,
          hitstopMs: 95,
          vfx: 'self_destruct',
          vfxOrigin: { ...player.position, y: player.position.y + 1.4 },
          vfxColor: skill.color,
          vfxSecondaryColor: skill.secondaryColor,
          aoeRadius: radius,
          castTimeMs,
          skillId: skill.id,
        };
      }

      // J) AoE STUN / VORTEX / GENKIDAMA / ATOMIC ORB
      if (
        skill.category === 'aoe_stun' ||
        skill.category === 'ultimate_aoe' ||
        skill.category === 'vortex' ||
        skill.category === 'aoe_orb'
      ) {
        const centerMob = skill.category === 'aoe_stun' ? undefined : pickTarget();
        const dir = req.aimDir ?? { x: Math.sin(player.rotationY), y: 0, z: Math.cos(player.rotationY) };
        const center =
          skill.category === 'aoe_stun'
            ? player.position
            : centerMob
              ? centerMob.position
              : {
                  x: player.position.x + dir.x * Math.min(18, skill.range),
                  y: player.position.y,
                  z: player.position.z + dir.z * Math.min(18, skill.range),
                };
        // Kikoho (Tri-Rayo): consume 5% de HP máx además de Ki (mínimo 1 HP)
        if (skill.id === 'ter_5_genkidama') {
          const hpCost = Math.round(player.stats.maxHp * 0.05);
          player.stats.hp = Math.max(1, player.stats.hp - hpCost);
        }
        const radius = skill.aoeRadius ?? 14;
        const inRange = mobs.filter((m) => m.alive && distance3D(center, m.position) <= radius + m.scale);
        for (const m of inRange) {
          if (skill.category === 'aoe_stun' || skill.category === 'ultimate_aoe') {
            m.stunnedUntil = now + (durSec || 3) * 1000;
            m.aiState = 'stunned';
          }
          // Onda Explosiva (Saiyajin): repele radialmente a los enemigos cercanos
          if (skill.id === 'sai_3_regeneracion' && m.archetype !== 'boss') {
            const dx = m.position.x - player.position.x;
            const dz = m.position.z - player.position.z;
            const len = Math.hypot(dx, dz) || 1;
            m.position.x += (dx / len) * 5.2;
            m.position.z += (dz / len) * 5.2;
          }
          if (skill.category === 'vortex') {
            m.sealedUntil = now + (durSec || 4) * 1000;
            m.stunnedUntil = now + (durSec || 4) * 1000;
            m.aiState = 'stunned';
          }
          const lbl =
            skill.id === 'sai_3_regeneracion'
              ? 'REPELIDO'
              : skill.id === 'ter_5_genkidama'
                ? 'INMOVILIZADO'
                : skill.category === 'aoe_stun'
                  ? 'ATURDIDO'
                  : skill.category === 'vortex'
                    ? 'SELLADO'
                    : skill.name.toUpperCase();
          const res = this.applyDamageToMob(player, m, mult, now, lbl);
          damageEvents.push(res.event);
          lootSpawned.push(...res.loot);
          totalPL += res.plGain;
          totalPotential += res.potGain;
          affectedMobs.push({ ...m });
          this.broadcastToZone(player.zoneId, { type: 'mob_updated', mob: m });
        }
        this.emitPlayerCombatVfx(
          player,
          skill.vfxKind,
          { ...player.position, y: player.position.y + 1.8 },
          { ...center, y: center.y + 1.2 },
          skill.color,
          { secondaryColor: skill.secondaryColor, castCategory: skill.category, castTimeMs },
        );
        return {
          ok: true,
          player: this.clonePlayer(player),
          affectedMobs,
          damageEvents,
          lootSpawned,
          powerLevelGained: totalPL,
          potentialGained: totalPotential,
          hitstopMs: skill.category === 'ultimate_aoe' ? 85 : 55,
          vfx: skill.vfxKind,
          vfxOrigin: { ...player.position, y: player.position.y + 1.8 },
          vfxTarget: { ...center, y: center.y + 1.2 },
          vfxColor: skill.color,
          vfxSecondaryColor: skill.secondaryColor,
          aoeRadius: radius,
          castTimeMs,
          skillId: skill.id,
        };
      }

      // K) BARRAGE (Ráfaga Continua 6 hits / Ráfaga Vegeta 8 hits)
      if (skill.category === 'barrage') {
        const hitMob = pickTarget();
        const hits = skill.hitCount ?? 6;
        if (hitMob) {
          for (let h = 0; h < hits; h++) {
            if (!hitMob.alive) break;
            const res = this.applyDamageToMob(player, hitMob, mult, now, h === hits - 1 ? skill.name.toUpperCase() : undefined, {
              bonusCritPct: skill.bonusCritPct,
            });
            damageEvents.push({
              ...res.event,
              position: {
                x: hitMob.position.x + (Math.random() - 0.5) * 1.4,
                y: hitMob.position.y + 1.6 + h * 0.25,
                z: hitMob.position.z + (Math.random() - 0.5) * 1.4,
              },
            });
            lootSpawned.push(...res.loot);
            totalPL += res.plGain;
            totalPotential += res.potGain;
          }
          affectedMobs.push({ ...hitMob });
          this.broadcastToZone(player.zoneId, { type: 'mob_updated', mob: hitMob });
        }
        const dir = req.aimDir ?? { x: Math.sin(player.rotationY), y: 0, z: Math.cos(player.rotationY) };
        const end = hitMob
          ? { ...hitMob.position, y: hitMob.position.y + 1.2 }
          : {
              x: player.position.x + dir.x * skill.range * 0.7,
              y: player.position.y + 1.4,
              z: player.position.z + dir.z * skill.range * 0.7,
            };
        this.emitPlayerCombatVfx(
          player,
          skill.vfxKind,
          { ...player.position, y: player.position.y + 1.5 },
          end,
          skill.color,
          { secondaryColor: skill.secondaryColor, castCategory: 'barrage', castTimeMs },
        );
        return {
          ok: true,
          player: this.clonePlayer(player),
          mob: hitMob ? { ...hitMob } : undefined,
          affectedMobs,
          damageEvents,
          lootSpawned,
          powerLevelGained: totalPL,
          potentialGained: totalPotential,
          hitstopMs: 55,
          vfx: skill.vfxKind,
          vfxOrigin: { ...player.position, y: player.position.y + 1.5 },
          vfxTarget: end,
          vfxColor: skill.color,
          vfxSecondaryColor: skill.secondaryColor,
          hitCount: hits,
          castTimeMs,
          skillId: skill.id,
        };
      }

      // L) BIND (Trói / Contención / Presión de Ki) & CHOCOLATE
      if (skill.category === 'bind' || skill.category === 'chocolate') {
        const hitMob = pickTarget();
        if (hitMob) {
          if (skill.category === 'chocolate') {
            hitMob.chocolateUntil = now + (durSec || 5) * 1000;
            hitMob.stunnedUntil = now + (durSec || 5) * 1000;
          } else {
            hitMob.sealedUntil = now + (durSec || 4) * 1000;
            hitMob.stunnedUntil = now + (durSec || 4) * 1000;
          }
          hitMob.aiState = 'stunned';
          const lbl = skill.category === 'chocolate' ? 'CHOCOLATE -30% DEF' : 'INMOVILIZADO';
          const res = this.applyDamageToMob(player, hitMob, mult, now, lbl);
          damageEvents.push(res.event);
          lootSpawned.push(...res.loot);
          totalPL += res.plGain;
          totalPotential += res.potGain;
          affectedMobs.push({ ...hitMob });
          this.broadcastToZone(player.zoneId, { type: 'mob_updated', mob: hitMob });
        }
        const dir = req.aimDir ?? { x: Math.sin(player.rotationY), y: 0, z: Math.cos(player.rotationY) };
        const end = hitMob
          ? { ...hitMob.position, y: hitMob.position.y + 1.2 }
          : {
              x: player.position.x + dir.x * skill.range * 0.7,
              y: player.position.y + 1.4,
              z: player.position.z + dir.z * skill.range * 0.7,
            };
        this.emitPlayerCombatVfx(
          player,
          skill.vfxKind,
          { ...player.position, y: player.position.y + 1.5 },
          end,
          skill.color,
          { secondaryColor: skill.secondaryColor, castCategory: skill.category, castTimeMs },
        );
        return {
          ok: true,
          player: this.clonePlayer(player),
          mob: hitMob ? { ...hitMob } : undefined,
          affectedMobs,
          damageEvents,
          lootSpawned,
          powerLevelGained: totalPL,
          potentialGained: totalPotential,
          hitstopMs: 42,
          vfx: skill.vfxKind,
          vfxOrigin: { ...player.position, y: player.position.y + 1.5 },
          vfxTarget: end,
          vfxColor: skill.color,
          vfxSecondaryColor: skill.secondaryColor,
          castTimeMs,
          skillId: skill.id,
        };
      }

      // M) BEAMS: Kamehameha / Masenko / Dodonpa / Makankosappo (100% DEF ignore) / Super Kamehameha (pierce line 50% DEF ignore)
      const hitMob = pickTarget();
      const dir = hitMob
        ? (() => {
            const dx = hitMob.position.x - player.position.x;
            const dz = hitMob.position.z - player.position.z;
            const len = Math.hypot(dx, dz) || 1;
            return { x: dx / len, y: 0, z: dz / len };
          })()
        : (req.aimDir ?? { x: Math.sin(player.rotationY), y: 0, z: Math.cos(player.rotationY) });
      const endPos = {
        x: player.position.x + dir.x * skill.range,
        y: hitMob ? hitMob.position.y + 1.3 : player.position.y + 1.5,
        z: player.position.z + dir.z * skill.range,
      };

      if (skill.category === 'secret_line') {
        // Pierce all mobs along beam line!
        const hitList = mobs.filter((m) => {
          if (!m.alive) return false;
          const vx = m.position.x - player.position.x;
          const vz = m.position.z - player.position.z;
          const proj = vx * dir.x + vz * dir.z;
          if (proj < -1 || proj > skill.range + m.scale) return false;
          const perp = Math.abs(vx * dir.z - vz * dir.x);
          return perp <= 4.2 + m.scale;
        });
        for (const m of hitList) {
          const res = this.applyDamageToMob(player, m, mult, now, skill.name.toUpperCase(), {
            ignoreDefRatio: skill.ignoreDefRatio,
            bonusCritPct: skill.bonusCritPct,
          });
          damageEvents.push(res.event);
          lootSpawned.push(...res.loot);
          totalPL += res.plGain;
          totalPotential += res.potGain;
          affectedMobs.push({ ...m });
          this.broadcastToZone(player.zoneId, { type: 'mob_updated', mob: m });
        }
      } else if (hitMob) {
        const res = this.applyDamageToMob(player, hitMob, mult, now, skill.name.toUpperCase(), {
          ignoreDefRatio: skill.ignoreDefRatio,
          bonusCritPct: skill.bonusCritPct,
        });
        damageEvents.push(res.event);
        lootSpawned.push(...res.loot);
        totalPL += res.plGain;
        totalPotential += res.potGain;
        affectedMobs.push({ ...hitMob });
        this.broadcastToZone(player.zoneId, { type: 'mob_updated', mob: hitMob });
      }

      this.emitPlayerCombatVfx(
        player,
        skill.vfxKind,
        { ...player.position, y: player.position.y + 1.5 },
        hitMob && skill.category !== 'secret_line' ? { ...hitMob.position, y: hitMob.position.y + 1.3 } : endPos,
        skill.color,
        { secondaryColor: skill.secondaryColor, castCategory: skill.category, castTimeMs },
      );

      return {
        ok: true,
        player: this.clonePlayer(player),
        mob: hitMob ? { ...hitMob } : undefined,
        affectedMobs,
        damageEvents,
        lootSpawned,
        powerLevelGained: totalPL,
        potentialGained: totalPotential,
        hitstopMs: skill.category === 'secret_line' || skill.category === 'pierce_beam' ? 78 : 52,
        vfx: skill.vfxKind,
        vfxOrigin: { ...player.position, y: player.position.y + 1.5 },
        vfxTarget: hitMob && skill.category !== 'secret_line' ? { ...hitMob.position, y: hitMob.position.y + 1.3 } : endPos,
        vfxColor: skill.color,
        vfxSecondaryColor: skill.secondaryColor,
        castTimeMs,
        skillId: skill.id,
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
    opts?: {
      ignoreDefRatio?: number;
      bonusCritPct?: number;
      critMultiplierOverride?: number;
      overrideRawDamage?: number;
      restoreKiPctOnHit?: number;
    },
  ): { event: DamageEvent; loot: LootDrop[]; plGain: number; potGain: number } {
    const hadGuarantee = (player.activeBuffs?.guaranteedCritsLeft ?? 0) > 0;
    const rolled =
      opts?.overrideRawDamage !== undefined
        ? { rawDamage: opts.overrideRawDamage, isCrit: true }
        : rollPlayerDamage(player, skillMultiplier, Math.random, {
            bonusCritPct: opts?.bonusCritPct,
            critMultiplierOverride: opts?.critMultiplierOverride,
          });
    if (hadGuarantee && player.activeBuffs && (player.activeBuffs.guaranteedCritsLeft ?? 0) > 0) {
      player.activeBuffs.guaranteedCritsLeft = Math.max(0, (player.activeBuffs.guaranteedCritsLeft ?? 0) - 1);
    }
    const { rawDamage, isCrit } = rolled;
    const isChocolate = Boolean(mob.chocolateUntil && mob.chocolateUntil > now);
    const chocoDefMult = isChocolate ? 0.7 : 1.0;
    const effectiveDef = Math.max(0, mob.defense * chocoDefMult * (1 - (opts?.ignoreDefRatio ?? 0)));
    const mitigated = calculateMitigatedDamage(rawDamage, effectiveDef, false);
    mob.hp = Math.max(0, mob.hp - mitigated);
    mob.targetPlayerId = player.id;
    mob.hitFlashUntil = now + 180;
    this.mobLastHitAt.set(mob.instanceId, now);
    if (mob.isStoryBoss) {
      this.bossTauntState.set(mob.instanceId, {
        targetId: player.id,
        startedAt: now - 4000,
        stage: 3,
        provoked: true,
        bubbleClearAt: now + 2600,
      });
      mob.aggroDialogStage = 3;
      mob.aggroAlertProgress = 1;
      mob.aggroDialogText = 'Te matare!!!!';
    }
    if (mob.aiState === 'patrol') mob.aiState = 'chase';

    // Kaioken drains HP & Ki per hit performed
    if (player.activeBuffs?.kaiokenUntil && player.activeBuffs.kaiokenUntil > now) {
      player.stats.hp = Math.max(1, player.stats.hp - Math.round(player.stats.maxHp * 0.02));
      player.stats.ki = Math.max(0, player.stats.ki - Math.round(player.stats.maxKi * 0.03));
    }

    // Namekian Golpe Demoníaco restores +2% MaxKi on hit
    if (opts?.restoreKiPctOnHit && opts.restoreKiPctOnHit > 0) {
      player.stats.ki = Math.min(player.stats.maxKi, player.stats.ki + Math.round(player.stats.maxKi * opts.restoreKiPctOnHit));
    }

    // Record shared damage ledger for Bosses
    if (mob.archetype === 'boss') {
      let ledger = this.bossDamageLedger.get(mob.instanceId);
      if (!ledger) {
        ledger = new Map<string, number>();
        this.bossDamageLedger.set(mob.instanceId, ledger);
      }
      ledger.set(player.id, (ledger.get(player.id) ?? 0) + mitigated);
    }

    const gemBonuses = getEquippedGemBonuses(player);
    const basePlGain = calculateHitPowerGain(mitigated, isCrit, player.transformed);
    const tcMult = 1; // Habitación del Tiempo desactivada en favor del sistema balanceado de Metas
    const triTueMult = hasActiveAmulet(player, 'bua_tri_tue', now) ? 2 : 1;
    const eventPlMult = this.activeWorldEvent?.id === 'lluvia_ki' ? WORLD_EVENT_CONSTANTS.KI_STORM_MULT : 1;
    const gemPlMult = 1 + gemBonuses.plGainPct / 100;
    const plGain = this.addPlayerPower(player, Math.max(1, Math.round(basePlGain * tcMult * triTueMult * eventPlMult * gemPlMult)));
    this.grantPlayerXp(player, Math.max(3, Math.round(mitigated * 0.09)) * tcMult * triTueMult * eventPlMult, now);

    // Lifesteal & Ki Steal (sub-stats + socketed gems)
    const specials = getEquippedSpecialStats(player);
    const totalLifesteal = specials.lifestealPct + gemBonuses.lifestealPct;
    if (totalLifesteal > 0 && mitigated > 0 && player.stats.hp > 0) {
      const healAmt = Math.max(1, Math.round(mitigated * (totalLifesteal / 100)));
      player.stats.hp = Math.min(player.stats.maxHp, player.stats.hp + healAmt);
    }
    if (gemBonuses.kiStealPct > 0 && mitigated > 0) {
      const kiAmt = Math.max(1, Math.round(mitigated * (gemBonuses.kiStealPct / 100)));
      player.stats.ki = Math.min(player.stats.maxKi, player.stats.ki + kiAmt);
    }
    let potGain = 0;
    const loot: LootDrop[] = [];

    if (mob.hp <= 0) {
      const tpl = MOB_TEMPLATES[mob.templateId];
      mob.alive = false;
      mob.respawnAt =
        mob.isEventMob ||
        mob.isPopoTrialBoss ||
        mob.templateId === 'broly_base' ||
        mob.templateId === 'super_broly_ssj'
          ? now + 999_999_999
          : mob.isStoryBoss
            ? now + 40_000
            : now + tpl.respawnMs;
      mob.targetPlayerId = null;
      mob.aiState = 'patrol';
      if (mob.isStoryBoss) {
        this.bossTauntState.delete(mob.instanceId);
        mob.aggroDialogStage = 0;
        mob.aggroAlertProgress = 0;
        mob.aggroDialogText = undefined;
      }
      player.kills += 1;
      this.recordDailyProgress(player, 'kills', 1);
      this.recordStoryAndBountyKill(player, mob);
      if (tpl.archetype === 'boss') {
        this.recordDailyProgress(player, 'bossKills', 1);
      }
      const bossEventMult =
        this.activeWorldEvent?.id === 'despertar_esferas' && tpl.archetype === 'boss' ? 1.35 : 1;
      const runModeMult =
        mob.excursionOwnerId && player.excursion?.mode === 'red_ribbon'
          ? RED_RIBBON_CONSTANTS.PL_MULT
          : 1;
      const superVarMult = mob.isSuperVariant ? 2 : 1;
      const killPlReward = this.addPlayerPower(
        player,
        Math.max(1, Math.round(tpl.powerReward * 0.55 * triTueMult * eventPlMult * runModeMult * superVarMult)),
      );
      this.grantPlayerXp(
        player,
        Math.max(
          10,
          Math.round(tpl.powerReward * 0.28 * triTueMult * eventPlMult * bossEventMult * runModeMult * superVarMult),
        ),
        now,
      );
      potGain = tpl.potentialReward * triTueMult * superVarMult;
      player.potentialPoints += potGain;

      const totalPlAdded = plGain + killPlReward;
      if (mob.isSuperVariant) {
        this.pushSelfSync(
          player,
          `¡Derrotaste al raro ${mob.name}! Recompensas x2 y materiales extra.`,
        );
      }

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
        const gotCrystal = Math.random() < 0.35;
        if (gotCrystal) this.addPlayerGems(player, 1);
        this.pushSelfSync(
          player,
          `¡Invasor derrotado! +1 Piedra de Mejora${gotCrystal ? ' y +1 Cristal Divino' : ''} (${rem} restantes).`,
        );
        if (rem <= 0) {
          this.endWorldEvent(now, `¡La invasión en ${this.activeWorldEvent.zoneName} ha sido repelida!`);
        } else {
          this.broadcastGlobal({ type: 'world_event_updated', event: this.getActiveWorldEvent() });
        }
      }

      // Rare Cristales Divinos drop from Elite world mobs (5%)
      if (tpl.archetype === 'elite' && !mob.excursionOwnerId && Math.random() < 0.05) {
        this.addPlayerGems(player, 1);
        this.pushSelfSync(player, `¡Obtuviste +1 Cristal Divino raro de ${mob.name}!`);
      }

      // Broly 2-phase event (Base -> Super Saiyajin -> unlocks Disciple + 40 min respawn)
      const isBrolyPhase =
        mob.templateId === 'broly_base' || mob.templateId === 'super_broly_ssj';
      if (isBrolyPhase) {
        this.handleBrolyDefeated(player, mob, now);
      }

      // Boss shared rewards + rare Saiyan Armor (35%) + missing Dragon Ball (40%)
      let protectedOwnerId: string | undefined;
      let protectedOwnerName: string | undefined;
      const isExcursionMob = Boolean(mob.excursionOwnerId);
      const exc = isExcursionMob && player.excursion?.active ? player.excursion : null;

      if (mob.isPopoTrialBoss) {
        this.handlePopoTrialDefeated(player, mob);
      }

      if (tpl.archetype === 'boss' && !isExcursionMob && !mob.isPopoTrialBoss && !isBrolyPhase) {
        const ledger = this.bossDamageLedger.get(mob.instanceId);
        let topWinner = player;
        let topDamage = -1;
        const contributors = new Set<PlayerState>([player]);
        if (ledger) {
          for (const [uid, dealt] of ledger.entries()) {
            if (dealt <= 0) continue;
            const contributor = this.players.get(uid);
            if (!contributor) continue;
            contributors.add(contributor);
            if (dealt > topDamage) {
              topDamage = dealt;
              topWinner = contributor;
            }
            if (contributor.id !== player.id) {
              this.addPlayerPower(contributor, Math.max(1, Math.round(tpl.powerReward * 0.55)));
              contributor.potentialPoints += 8;
              contributor.zeni += 1000;
              if (tpl.isSuperBoss) this.addPlayerGems(contributor, 2);
            }
            if (!tpl.isSuperBoss) {
              if (Math.random() < 0.14) {
                this.grantRandomMissingDragonBall(contributor, mob.name);
              }
            }
          }
          this.bossDamageLedger.delete(mob.instanceId);
        }
        // Roll boss-specific outfit drops independently for each participant (respecting equipment rarities)
        this.rollAndGrantBossOutfitDrops(contributors, mob.templateId, mob.name);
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
          this.addPlayerGems(topWinner, 5);
          this.broadcastGlobal({
            type: 'global_announcement',
            message: `¡${topWinner.name} ha derrotado al Jefe ${mob.name} (+5 Cristales Divinos)!`,
            tone: 'boss',
          });
        } else {
          this.addPlayerGems(topWinner, 2);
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
            message: `¡${mob.name} ha sido derrotado por ${player.name} (+2 Cristales Divinos)! Reaparecerá pronto.`,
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
          { id: 'botas_gravedad', label: 'Botas de Gravedad', amount: 1 },
          { id: 'guantes_ki', label: 'Guantes de Ki', amount: 1 },
          { id: 'piedra_mejora', label: 'Piedra de Mejora', amount: 3 },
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
            rarityTier: r.id === 'piedra_mejora' ? 'rare' : 'legendary',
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
          eventZeniMult *
          superVarMult,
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

      // Las Semillas del Ermitaño ya no caen de enemigos: se recogen en la Planta Senzu de Aldea Aru.

      if (isExcursionMob && exc) {
        const isRR = exc.mode === 'red_ribbon';
        const isRaid = exc.mode === 'raid_futuro';
        const raidDiffCfg = isRaid ? RAID_DIFFICULTIES[exc.raidDifficulty ?? 'normal'] : null;
        const isPhaseBoss = tpl.archetype === 'boss';
        const isFinalRaidBoss = isRaid && exc.phase >= RAID_TOTAL_ZONES && isPhaseBoss;
        if (isRR) {
          const bonusZeni = Math.round(zeniAmt * (RED_RIBBON_CONSTANTS.ZENI_MULT - 1));
          if (bonusZeni > 0) {
            player.zeni += bonusZeni;
            exc.totalZeniEarned += bonusZeni;
          }
        } else if (isRaid && raidDiffCfg) {
          const bonusZeni = Math.round(zeniAmt * (raidDiffCfg.zeniMult - 1));
          if (bonusZeni > 0) {
            player.zeni += bonusZeni;
            exc.totalZeniEarned += bonusZeni;
          }
        }
        if (isPhaseBoss) {
          if (isRaid) {
            exc.bossesDefeated = (exc.bossesDefeated ?? 0) + 1;
          }
          const gemBonus = isRaid && raidDiffCfg
            ? raidDiffCfg.bossGems * (isFinalRaidBoss ? 2 : 1)
            : (isRR ? RED_RIBBON_CONSTANTS.BOSS_GEMS_BASE : 2) + Math.floor(exc.phase / 6);
          this.addPlayerGems(player, gemBonus);
          exc.totalGemsEarned = (exc.totalGemsEarned ?? 0) + gemBonus;
          this.pushSelfSync(
            player,
            isRaid
              ? `¡${isFinalRaidBoss ? 'Jefe Final' : 'Mini-Jefe'} Zona ${exc.phase}/${RAID_TOTAL_ZONES} derrotado! +${gemBonus} Cristales Divinos.`
              : `¡Jefe ${isRR ? 'RR ' : ''}de Fase ${exc.phase} vencido! +${gemBonus} Cristales Divinos.`,
          );
        }
        const equipChance = isPhaseBoss
          ? 100
          : isRaid
            ? Math.min(82, 42 + exc.phase * 4)
            : isRR
              ? Math.min(72, RED_RIBBON_CONSTANTS.NORMAL_EQUIP_DROP_BASE_PCT + exc.phase * 4.5)
              : Math.min(58, 22 + exc.phase * 4);
        if (Math.random() * 100 < equipChance) {
          const odds = isRaid
            ? getRaidOddsForZoneAndDifficulty(exc.phase, exc.raidDifficulty ?? 'normal')
            : isRR
              ? getRedRibbonOddsForPhase(exc.phase)
              : getExcursionOddsForPhase(exc.phase);
          const rolled = LOOT_TABLE_CONFIG.rollEquipment(
            isRaid ? Math.min(24, 12 + exc.phase) : Math.min(18, (isRR ? 6 : 4) + exc.phase),
            odds,
          );
          if (isFinalRaidBoss && RARITY_ORDER[rolled.meta.rarity] < RARITY_ORDER.legendario) {
            rolled.meta.rarity = exc.raidDifficulty === 'divino' ? 'angel' : 'legendario';
          }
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
            rarityTier:
              rolled.meta.rarity === 'angel'
                ? 'angel'
                : rolled.meta.rarity === 'god'
                  ? 'god'
                  : rolled.meta.rarity === 'mitico'
                    ? 'mythic'
                    : rolled.meta.rarity === 'legendario'
                      ? 'legendary'
                      : rolled.meta.rarity === 'epico'
                        ? 'epic'
                        : rolled.meta.rarity === 'raro'
                          ? 'rare'
                          : rolled.meta.rarity === 'poco_comun'
                            ? 'uncommon'
                            : 'common',
          };
          zoneLoot.push(eqDrop);
          loot.push(eqDrop);
        }
        // Exclusive Raid del Futuro God & Angel crafting material drops for Uranai Baba
        if (isRaid && raidDiffCfg) {
          const dropRaidMat = (matId: ItemId, amount: number, rarity: LootDrop['rarityTier']) => {
            const mDef = ITEM_CATALOG[matId];
            const matDrop: LootDrop = {
              id: `loot_${crypto.randomBytes(4).toString('hex')}`,
              zoneId: player.zoneId,
              kind: matId,
              label: amount > 1 ? `${mDef.name} ×${amount}` : mDef.name,
              amount,
              position: {
                x: mob.position.x + (Math.random() - 0.5) * 3.6,
                y: mob.position.y + 0.72,
                z: mob.position.z + (Math.random() - 0.5) * 3.6,
              },
              createdAt: now,
              excursionOwnerId: player.id,
              rarityTier: rarity,
            };
            zoneLoot.push(matDrop);
            loot.push(matDrop);
          };
          if (isFinalRaidBoss) {
            dropRaidMat('esencia_hakai', raidDiffCfg.hakaiBonus * 2, 'god');
            dropRaidMat('pluma_celestial', raidDiffCfg.featherBossGuaranteed, 'angel');
            dropRaidMat('nucleo_supremo', Math.max(2, raidDiffCfg.hakaiBonus), 'god');
          } else if (isPhaseBoss) {
            dropRaidMat('esencia_hakai', raidDiffCfg.hakaiBonus, 'god');
            if (Math.random() * 100 < raidDiffCfg.featherChancePct) {
              dropRaidMat('pluma_celestial', 1, 'angel');
            }
          } else {
            if (Math.random() * 100 < (exc.phase >= 6 ? 26 : 14)) {
              dropRaidMat('esencia_hakai', 1, 'god');
            }
            if (exc.phase >= 7 && Math.random() * 100 < raidDiffCfg.featherChancePct * 0.22) {
              dropRaidMat('pluma_celestial', 1, 'angel');
            }
          }
        }
        if (isPhaseBoss) {
          const stoneAmt = isRaid && raidDiffCfg
            ? 2 + Math.floor(exc.phase / 2) + raidDiffCfg.hakaiBonus
            : isRR
              ? RED_RIBBON_CONSTANTS.BOSS_STONES_BONUS + Math.floor(exc.phase / 2)
              : 1 + Math.floor(exc.phase / 3);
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

          if (!isRaid) {
            const ballChance = isRR
              ? RED_RIBBON_CONSTANTS.DRAGON_BALL_67_DROP_PCT // 0.90% exacto para esferas 6★ y 7★
              : Math.min(35, 6 + exc.phase * 2.5);
            if (Math.random() * 100 < ballChance) {
              this.grantRandomMissingDragonBall(
                player,
                `${isRR ? 'Cuartel Patrulla Roja' : 'Excursión'} Fase ${exc.phase}`,
                isRR,
              );
            }
            const keyChance = isRR
              ? RED_RIBBON_CONSTANTS.BOSS_KEY_DROP_PCT
              : EXCURSION_CONSTANTS.EXCURSION_BOSS_KEY_DROP_PCT;
            if (Math.random() * 100 < keyChance) {
              this.addInventoryItem(player, 'llave_excursion', 1, false);
              exc.dropsEarned.push('Llave de Excursión');
              this.pushSelfSync(
                player,
                `¡El Jefe de Fase ${exc.phase} soltó 1 Llave de Excursión!`,
              );
            }
          }
        }
        // Ultra-rare 0.90% chance for Dragon Balls 6★ and 7★ on Red Ribbon non-boss enemies
        if (
          isRR &&
          !isPhaseBoss &&
          !isRaid &&
          Math.random() * 100 < RED_RIBBON_CONSTANTS.DRAGON_BALL_67_DROP_PCT
        ) {
          this.grantRandomMissingDragonBall(
            player,
            `Cuartel Patrulla Roja Fase ${exc.phase}`,
            true,
          );
        }
        // Decrement private run phase enemy counter
        const zoneMobs = this.mobsByZone.get(player.zoneId);
        if (zoneMobs) {
          const idx = zoneMobs.findIndex((m) => m.instanceId === mob.instanceId);
          if (idx !== -1) zoneMobs.splice(idx, 1);
        }
        this.onPrivateRunPhaseCleared(player, now);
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
            rarityTier:
              rolled.meta.rarity === 'angel'
                ? 'angel'
                : rolled.meta.rarity === 'god'
                  ? 'god'
                  : rolled.meta.rarity === 'mitico'
                    ? 'mythic'
                    : rolled.meta.rarity === 'legendario'
                      ? 'legendary'
                      : rolled.meta.rarity === 'epico'
                        ? 'epic'
                        : rolled.meta.rarity === 'raro'
                          ? 'rare'
                          : rolled.meta.rarity === 'poco_comun'
                            ? 'uncommon'
                            : 'common',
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
            rarityTier: tpl.archetype === 'boss' ? 'epic' : 'common',
          };
          zoneLoot.push(shardDrop);
          loot.push(shardDrop);
        }
      }

      // Uranai Baba Crafting Material Drops across ALL maps
      const matDropList: Array<{ id: ItemId; amount: number; rarityTier: LootDrop['rarityTier'] }> = [];
      const szTier = SUB_ZONE_MAP[player.currentSubZoneId ?? 'aldea_aru']?.tier ?? 1;
      if (tpl.isSuperBoss) {
        matDropList.push(
          { id: 'esencia_ki', amount: 4, rarityTier: 'rare' },
          { id: 'aleacion_galactica', amount: 3, rarityTier: 'epic' },
          { id: 'fragmento_estelar', amount: 1 + (Math.random() < 0.55 ? 1 : 0), rarityTier: 'legendary' },
          { id: 'nucleo_supremo', amount: 1 + (Math.random() < 0.45 ? 1 : 0), rarityTier: 'god' },
        );
      } else if (tpl.archetype === 'boss') {
        matDropList.push(
          { id: 'esencia_ki', amount: 3, rarityTier: 'rare' },
          { id: 'aleacion_galactica', amount: 2, rarityTier: 'epic' },
        );
        if (Math.random() < 0.65) {
          matDropList.push({ id: 'fragmento_estelar', amount: 1, rarityTier: 'legendary' });
        }
        if (Math.random() < 0.30) {
          matDropList.push({ id: 'nucleo_supremo', amount: 1, rarityTier: 'god' });
        }
      } else if (tpl.archetype === 'elite') {
        matDropList.push({ id: 'esencia_ki', amount: 1 + (Math.random() < 0.5 ? 1 : 0), rarityTier: 'rare' });
        if (Math.random() < 0.25) {
          matDropList.push({ id: 'aleacion_galactica', amount: 1, rarityTier: 'epic' });
        }
        if (Math.random() < 0.07) {
          matDropList.push({ id: 'nucleo_supremo', amount: 1, rarityTier: 'god' });
        }
      } else {
        if (Math.random() < 0.24) {
          matDropList.push({ id: 'esencia_ki', amount: szTier >= 3 ? 2 : 1, rarityTier: 'rare' });
        }
        if (Math.random() < 0.05) {
          matDropList.push({ id: 'aleacion_galactica', amount: 1, rarityTier: 'epic' });
        }
      }
      if (mob.isSuperVariant) {
        matDropList.push(
          { id: 'esencia_ki', amount: 2, rarityTier: 'rare' },
          { id: 'aleacion_galactica', amount: 1, rarityTier: 'epic' },
        );
        if (Math.random() < 0.35) {
          matDropList.push({ id: 'fragmento_estelar', amount: 1, rarityTier: 'legendary' });
        }
      }
      const ownerLockUntil = now + SUPER_BOSS_CONSTANTS.LOOT_PROTECT_MS;
      const dropOwnerId = protectedOwnerId ?? player.id;
      const dropOwnerName = protectedOwnerName ?? player.name;
      // Legendary Future Raid Key drop on open-world bosses (low probability!)
      if (!isExcursionMob && (tpl.archetype === 'boss' || tpl.isSuperBoss)) {
        const raidKeyPct = tpl.isSuperBoss ? RAID_KEY_SUPER_BOSS_DROP_PCT : RAID_KEY_WORLD_BOSS_DROP_PCT;
        if (Math.random() * 100 < raidKeyPct) {
          const keyDrop: LootDrop = {
            id: `loot_${crypto.randomBytes(4).toString('hex')}`,
            zoneId: player.zoneId,
            kind: 'llave_raid_futuro',
            label: 'Llave Temporal del Futuro [Legendaria]',
            amount: 1,
            position: {
              x: mob.position.x + (Math.random() - 0.5) * 3.0,
              y: mob.position.y + 0.72,
              z: mob.position.z + (Math.random() - 0.5) * 3.0,
            },
            createdAt: now,
            ownerId: dropOwnerId,
            ownerName: dropOwnerName,
            protectedUntil: ownerLockUntil,
            rarityTier: 'legendary',
          };
          zoneLoot.push(keyDrop);
          loot.push(keyDrop);
          this.broadcastToZone(player.zoneId, {
            type: 'global_announcement',
            message: `¡DROP LEGENDARIO! ${player.name} obtuvo una [Llave Temporal del Futuro]!`,
            tone: 'dragon',
          });
        }
      }
      for (const mDrop of matDropList) {
        const mDef = ITEM_CATALOG[mDrop.id];
        const drop: LootDrop = {
          id: `loot_${crypto.randomBytes(4).toString('hex')}`,
          zoneId: player.zoneId,
          kind: mDrop.id,
          label: mDrop.amount > 1 ? `${mDef.name} ×${mDrop.amount}` : mDef.name,
          amount: mDrop.amount,
          position: {
            x: mob.position.x + (Math.random() - 0.5) * 3.8,
            y: mob.position.y + 0.65,
            z: mob.position.z + (Math.random() - 0.5) * 3.8,
          },
          createdAt: now,
          ownerId: protectedOwnerId ?? (tpl.archetype === 'boss' || tpl.isSuperBoss ? player.id : undefined),
          ownerName: protectedOwnerName ?? (tpl.archetype === 'boss' || tpl.isSuperBoss ? player.name : undefined),
          protectedUntil: protectedUntil ?? (tpl.archetype === 'boss' || tpl.isSuperBoss ? now + SUPER_BOSS_CONSTANTS.LOOT_PROTECT_MS : undefined),
          excursionOwnerId: mob.excursionOwnerId,
          rarityTier: mDrop.rarityTier,
        };
        zoneLoot.push(drop);
        loot.push(drop);
      }

      // NRO Loot Enhancements: Skill Books (Lv.5-7), Scroll Fragments, Safeguard Stones & Star Gems
      const isBossLike = tpl.archetype === 'boss' || Boolean(tpl.isSuperBoss);
      const isEliteLike = tpl.archetype === 'elite';

      // High-tier Skill Books (Lv.5-7) from bosses/elites/raids
      const bookChancePct = tpl.isSuperBoss ? 32 : isBossLike ? 18 : isEliteLike ? 4 : 0.6;
      if (Math.random() * 100 < bookChancePct) {
        const raceSkills = getNroSkillsForRace(player.race).filter((s) => !s.isSecret);
        const pickedSkill = raceSkills[Math.floor(Math.random() * raceSkills.length)];
        if (pickedSkill) {
          const rollLv = Math.random();
          const bookLv = tpl.isSuperBoss
            ? rollLv < 0.25 ? 7 : rollLv < 0.6 ? 6 : 5
            : isBossLike
              ? rollLv < 0.1 ? 7 : rollLv < 0.4 ? 6 : 5
              : 5;
          const bId = makeBookId(pickedSkill.id, bookLv);
          const rar = getBookRarityForLevel(bookLv, pickedSkill.isSecret);
          const rarityTier: LootDrop['rarityTier'] =
            pickedSkill.isSecret
              ? 'angel'
              : bookLv >= 7
                ? 'god'
                : bookLv === 6
                  ? 'mythic'
                  : 'legendary';
          const bookDrop: LootDrop = {
            id: `loot_${crypto.randomBytes(4).toString('hex')}`,
            zoneId: player.zoneId,
            kind: 'piedra_mejora',
            label: `Libro: ${pickedSkill.name} Nv.${bookLv}`,
            amount: 1,
            position: {
              x: mob.position.x + (Math.random() - 0.5) * 3.4,
              y: mob.position.y + 0.72,
              z: mob.position.z + (Math.random() - 0.5) * 3.4,
            },
            createdAt: now,
            ownerId: dropOwnerId,
            ownerName: dropOwnerName,
            protectedUntil: ownerLockUntil,
            excursionOwnerId: mob.excursionOwnerId,
            rarityTier,
            bookId: bId,
          };
          zoneLoot.push(bookDrop);
          loot.push(bookDrop);
          if (rarityTier === 'mythic' || rarityTier === 'god' || rarityTier === 'angel') {
            this.broadcastToZone(player.zoneId, {
              type: 'global_announcement',
              message: `¡DROP ${rar.label.toUpperCase()}! ${player.name} hizo caer [${bookDrop.label}] (${rar.label})!`,
              tone: 'dragon',
            });
          }
        }
      }

      // Ancient Scroll Fragments (for crafting Skill 9)
      const fragChancePct = tpl.isSuperBoss ? 85 : isBossLike ? 45 : isEliteLike ? 18 : 6;
      if (Math.random() * 100 < fragChancePct) {
        const fragAmt = tpl.isSuperBoss ? 5 : isBossLike ? 2 : 1;
        const fragDrop: LootDrop = {
          id: `loot_${crypto.randomBytes(4).toString('hex')}`,
          zoneId: player.zoneId,
          kind: 'esfera_fragmento',
          label: `Fragmento Pergamino ×${fragAmt}`,
          amount: fragAmt,
          position: {
            x: mob.position.x + (Math.random() - 0.5) * 3.0,
            y: mob.position.y + 0.65,
            z: mob.position.z + (Math.random() - 0.5) * 3.0,
          },
          createdAt: now,
          ownerId: dropOwnerId,
          ownerName: dropOwnerName,
          protectedUntil: ownerLockUntil,
          excursionOwnerId: mob.excursionOwnerId,
          rarityTier: isBossLike ? 'legendary' : 'rare',
          isScrollFragment: true,
        };
        zoneLoot.push(fragDrop);
        loot.push(fragDrop);
      }

      // Safeguard Stone (prevents degrade on +4..+8 enhance failure)
      const safeguardChancePct = tpl.isSuperBoss ? 25 : isBossLike ? 12 : isEliteLike ? 3 : 0;
      if (safeguardChancePct > 0 && Math.random() * 100 < safeguardChancePct) {
        const sgDrop: LootDrop = {
          id: `loot_${crypto.randomBytes(4).toString('hex')}`,
          zoneId: player.zoneId,
          kind: 'piedra_mejora',
          label: 'Piedra Salvaguarda',
          amount: 1,
          position: {
            x: mob.position.x + (Math.random() - 0.5) * 3.0,
            y: mob.position.y + 0.68,
            z: mob.position.z + (Math.random() - 0.5) * 3.0,
          },
          createdAt: now,
          ownerId: dropOwnerId,
          ownerName: dropOwnerName,
          protectedUntil: ownerLockUntil,
          excursionOwnerId: mob.excursionOwnerId,
          rarityTier: 'legendary',
          isSafeguard: true,
        };
        zoneLoot.push(sgDrop);
        loot.push(sgDrop);
      }

      // Star Gems for socketing into perforated ★ gear
      const gemChancePct = tpl.isSuperBoss ? 40 : isBossLike ? 20 : isEliteLike ? 7 : 1.5;
      if (Math.random() * 100 < gemChancePct) {
        const gemColor = STAR_GEM_IDS[Math.floor(Math.random() * STAR_GEM_IDS.length)];
        const gemDef = STAR_GEM_CATALOG[gemColor];
        const gemDrop: LootDrop = {
          id: `loot_${crypto.randomBytes(4).toString('hex')}`,
          zoneId: player.zoneId,
          kind: 'piedra_mejora',
          label: gemDef.name,
          amount: 1,
          position: {
            x: mob.position.x + (Math.random() - 0.5) * 2.8,
            y: mob.position.y + 0.66,
            z: mob.position.z + (Math.random() - 0.5) * 2.8,
          },
          createdAt: now,
          ownerId: dropOwnerId,
          ownerName: dropOwnerName,
          protectedUntil: ownerLockUntil,
          excursionOwnerId: mob.excursionOwnerId,
          rarityTier: gemColor === 'white' || gemColor === 'purple' ? 'epic' : 'rare',
          gemColor,
        };
        zoneLoot.push(gemDrop);
        loot.push(gemDrop);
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
          rarityTier: 'epic',
        };
        zoneLoot.push(bonusShard);
        loot.push(bonusShard);
      }

      // Disciple gains passive battle XP whenever master kills an enemy!
      this.grantDiscipleXp(player, Math.max(8, Math.round(tpl.powerReward * 0.2)), now);

      this.lootByZone.set(player.zoneId, zoneLoot);
      if (this.isPrivateRunZone(player.zoneId)) {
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
              this.addPlayerPower(ally, Math.round(tpl.powerReward * 0.15));
              ally.zeni += Math.round(zeniAmt * 0.15);
            }
          }
          this.addPlayerPower(player, Math.round(tpl.powerReward * 0.15));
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
    if (this.isPrivateRunZone(mob.zoneId) || mob.isEventMob || mob.isPopoTrialBoss) return;
    if (q.objectiveType === 'kill_any') {
      if (!q.targetZoneId || q.targetZoneId === mob.zoneId) {
        player.questProgress = Math.min(q.targetCount, player.questProgress + 1);
        if (player.questProgress >= q.targetCount) player.questReadyToTurnIn = true;
      }
    } else if (q.objectiveType === 'kill_boss' && mob.archetype === 'boss') {
      if (!q.targetZoneId || q.targetZoneId === mob.zoneId) {
        player.questProgress = q.targetCount;
        player.questReadyToTurnIn = true;
      }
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
    this.grantLootDropToPlayer(player, item);
    if (this.isPrivateRunZone(player.zoneId)) {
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
    const completedMessages: string[] = [];
    let completedAny = false;

    // 1. Check & complete active starter/guide mission (QUEST_CHAIN)
    const q = QUEST_CHAIN[player.questIndex];
    if (q) {
      if (q.objectiveType === 'talk' && q.npcZoneId === player.zoneId && !player.questReadyToTurnIn) {
        player.questProgress = 1;
        player.questReadyToTurnIn = true;
      }
      this.checkQuestAutoProgress(player);
      if (player.questReadyToTurnIn) {
        this.addPlayerPower(player, q.rewardPL);
        player.potentialPoints += q.rewardPotential;
        player.zeni += q.rewardZeni;
        const senzu = player.inventory.find((i) => i.id === 'senzu');
        if (senzu) senzu.count += q.rewardSenzu;
        player.questIndex += 1;
        player.questProgress = 0;
        player.questReadyToTurnIn = false;
        this.recordDailyProgress(player, 'quests', 1);
        player.stats.hp = player.stats.maxHp;
        player.stats.ki = player.stats.maxKi;
        this.checkQuestAutoProgress(player);
        completedAny = true;
        completedMessages.push(
          `${q.dialogueComplete} (+${q.rewardPL} Poder, +${q.rewardPotential} Potencial, +${q.rewardZeni} Zeni)`,
        );
      }
    }

    // 2. Check & complete active Main Story mission (MAIN_QUEST_CHAIN_26) directly at the zone NPC
    const sIdx = clamp(Math.round(player.storyQuestIndex ?? 0), 0, MAIN_QUEST_CHAIN_26.length);
    const sq = MAIN_QUEST_CHAIN_26[sIdx];
    let storyHint = '';
    if (sq) {
      const sReq = getStoryQuestRequirement(sq);
      const targetSub = SUB_ZONE_MAP[sq.subZoneId];
      const inTargetZone = Boolean(
        (player.currentSubZoneId ?? 'aldea_aru') === sq.subZoneId &&
          (!targetSub || player.zoneId === targetSub.zoneId),
      );
      if (!player.storyQuestProgress || player.storyQuestProgress.questIndex !== sIdx) {
        player.storyQuestProgress = { questIndex: sIdx, kills: 0, bossKills: 0 };
      }
      const curVal =
        sReq.kind === 'explore'
          ? inTargetZone
            ? 1
            : 0
          : sReq.kind === 'boss'
            ? player.storyQuestProgress.bossKills
            : player.storyQuestProgress.kills;
      const meetsPL = player.powerLevel >= sq.requiredPL;

      if (curVal >= sReq.target && meetsPL) {
        if (inTargetZone) {
          const res = this.completeStoryQuest(playerId);
          if (res.ok && res.message) {
            completedAny = true;
            completedMessages.push(res.message);
          }
        } else {
          storyHint = `Tu misión #${sq.index} "${sq.title}" está lista. Ve con ${sq.npcName} en ${sReq.subZoneName} (${sReq.regionName}) para entregarla.`;
        }
      } else if (curVal >= sReq.target && !meetsPL) {
        storyHint = `Misión #${sq.index} "${sq.title}": necesitas alcanzar ${sq.requiredPL.toLocaleString('es-ES')} PL (tienes ${player.powerLevel.toLocaleString('es-ES')}) para entregarla.`;
      } else {
        storyHint = `Historia #${sq.index} "${sq.title}": ${sReq.label} (${Math.min(sReq.target, curVal)}/${sReq.target}).`;
      }
    }

    const npcSpeaker = player.currentSubZoneId === 'torre_karin' ? 'Maestro Karin' : zone.npc.name;

    if (completedAny) {
      return {
        ok: true,
        completed: true,
        message: `${npcSpeaker}: ${completedMessages.join(' | ')}`,
        player: this.clonePlayer(player),
      };
    }

    if (storyHint) {
      const base = q ? `${q.dialogueStart} ` : '';
      return {
        ok: true,
        completed: false,
        message: `${npcSpeaker}: ${base}${storyHint}`,
        player: this.clonePlayer(player),
      };
    }

    if (!q) {
      return {
        ok: true,
        message: `${npcSpeaker}: ¡Has completado todas las misiones! Sigue entrenando tu Poder.`,
        player: this.clonePlayer(player),
      };
    }

    return {
      ok: true,
      completed: false,
      message: `${npcSpeaker}: ${q.dialogueStart}`,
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
        if (RARITY_ORDER[candidate.rarity] > RARITY_ORDER[cur.rarity]) {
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
    if (RARITY_ORDER[candidate.rarity] > RARITY_ORDER[cur.rarity]) {
      player.equipmentMeta[itemId] = {
        ...candidate,
        stars: cur.stars,
        subStats: { ...candidate.subStats },
      };
    }
  }

  private grantRandomMissingDragonBall(
    player: PlayerState,
    sourceLabel: string,
    onlyStars67 = false,
  ): number | null {
    // Las esferas 6★ y 7★ son exclusivas del Cuartel Patrulla Roja (0.90% de dropeo)
    const candidateStars = onlyStars67 ? [6, 7] : [1, 2, 3, 4, 5];
    const pickFrom = candidateStars.filter((s) => !player.dragonBalls.includes(s));
    if (pickFrom.length === 0) return null;
    const star = pickFrom[Math.floor(Math.random() * pickFrom.length)];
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
    // 2% symbolic tax goes into the Supreme Clan Treasury
    if (this.supremeClanId && Date.now() < this.supremeClanUntil) {
      const winnerClan = this.clans.get(this.supremeClanId);
      if (winnerClan) {
        const tax = Math.max(1, Math.round(def.priceZeni * (CLAN_WAR_CONFIG.CAPITAL_SHOP_TAX_PCT / 100)));
        winnerClan.treasuryZeni = (winnerClan.treasuryZeni ?? 0) + tax;
      }
    }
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
    if (player.zoneId !== 'planeta_yardrat') {
      return {
        ok: false,
        reason: 'Debes visitar a Uranai Baba en el Planeta Yardrat para mejorar equipamiento.',
      };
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
      this.broadcastPlayerUpdate(player, player.id);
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
    wishIds?: WishId[],
  ): { ok: boolean; reason?: string; message?: string; player?: PlayerState } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, reason: 'Jugador no encontrado.' };
    if (player.zoneId !== 'pueblo_aru' || (player.currentSubZoneId ?? 'aldea_aru') !== 'aldea_aru') {
      return {
        ok: false,
        reason: 'El Altar del Dragón solo se encuentra en Aldea Aru. Ve allí para invocar a Shenlong.',
      };
    }
    const now = Date.now();
    if ((player.dragonSummonCooldownUntil ?? 0) > now) {
      const mins = Math.max(1, Math.ceil(((player.dragonSummonCooldownUntil ?? 0) - now) / 60_000));
      return { ok: false, reason: `Las Esferas aún están en reposo (${mins} min restantes).` };
    }
    if (player.dragonBalls.length < 7) {
      return {
        ok: false,
        reason: `Necesitas las 7 Esferas del Dragón (${player.dragonBalls.length}/7).`,
      };
    }

    const maxWishes = 1;
    const requested: WishId[] = Array.isArray(wishIds) && wishIds.length > 0
      ? wishIds.slice(0, maxWishes)
      : [wishId];
    for (const wid of requested) {
      if (!WISH_CATALOG.some((w) => w.id === wid)) {
        return { ok: false, reason: 'Deseo inválido.' };
      }
    }
    const scale = 1.0;

    // Consume all 7 unique stars atomically & start 2h cooldown
    player.dragonBalls = [];
    player.dragonSummonCooldownUntil = now + DRAGON_SUMMON_COOLDOWN_MS;

    const messages: string[] = [];
    const dragonName = 'Shenlong';

    for (const wid of requested) {
      if (wid === 'power_boost') {
        const plGain = Math.round(50000 * scale);
        const potGain = Math.round(60 * scale);
        this.addPlayerPower(player, plGain);
        player.potentialPoints += potGain;
        messages.push(`+${plGain.toLocaleString('es-ES')} PL y +${potGain} Potencial`);
      } else if (wid === 'zeni_fortune') {
        const zeniGain = Math.round(150000 * scale);
        const gemGain = Math.max(1, Math.round(15 * scale));
        player.zeni += zeniGain;
        this.addPlayerGems(player, gemGain);
        messages.push(`+${zeniGain.toLocaleString('es-ES')} Zeni y +${gemGain} Cristales Divinos`);
      } else if (wid === 'exclusive_power') {
        if (player.shenlongAuraUnlocked) {
          const plGain = Math.round(40000 * scale);
          const zeniGain = Math.round(50000 * scale);
          this.addPlayerPower(player, plGain);
          player.zeni += zeniGain;
          messages.push(`Ya poseías el Aura: +${plGain.toLocaleString('es-ES')} PL y +${zeniGain.toLocaleString('es-ES')} Zeni`);
        } else {
          player.hasShenlongPower = true;
          player.shenlongAuraUnlocked = true;
          player.shenlongAuraEquipped = true;
          recalculateStats(player);
          player.stats.ki = player.stats.maxKi;
          messages.push('Aura de Shenlong desbloqueada (+10% a todas las stats + dragones orbitales)');
        }
      } else if (wid === 'skill_book_high') {
        const raceSkills = getNroSkillsForRace(player.race).filter((s) => !s.isSecret);
        const chosen = raceSkills[Math.floor(Math.random() * raceSkills.length)];
        if (chosen) {
          const bId = makeBookId(chosen.id, 6);
          this.addSkillBook(player, bId, 1);
          messages.push(`Libro Nv.6: ${chosen.name}`);
        }
        const fragGain = Math.round(20 * scale);
        player.scrollFragments = (player.scrollFragments ?? 0) + fragGain;
        messages.push(`+${fragGain} Fragmentos de Pergamino`);
      } else if (wid === 'mythic_gear') {
        const rolled = LOOT_TABLE_CONFIG.rollEquipment(14, {
          comun: 0,
          poco_comun: 0,
          raro: 6,
          epico: 18,
          legendario: 34,
          mitico: 26,
          god: 12,
          angel: 4,
        });
        rolled.meta.enhanceLevel = 4;
        this.applyRolledEquipmentMeta(player, rolled.itemId, rolled.meta);
        this.addInventoryItem(player, rolled.itemId, 1, false);
        messages.push(`${ITEM_CATALOG[rolled.itemId].name} +4 [${RARITY_CONFIG[rolled.meta.rarity].label}]`);
      } else if (wid === 'disciple_boost') {
        const boost = Math.round(20 * scale);
        player.disciplePermanentBoostPct = (player.disciplePermanentBoostPct ?? 0) + boost;
        if (player.disciple) {
          recalculateDiscipleStats(player.disciple);
          const mult = 1 + (player.disciplePermanentBoostPct ?? 0) / 100;
          player.disciple.stats.maxHp = Math.round(player.disciple.stats.maxHp * mult);
          player.disciple.stats.attack = Math.round(player.disciple.stats.attack * mult);
          player.disciple.stats.defense = Math.round(player.disciple.stats.defense * mult);
          player.disciple.stats.hp = player.disciple.stats.maxHp;
        }
        messages.push(`Discípulo +${boost}% stats permanentes`);
      } else if (wid === 'unique_transformation') {
        const uCfg = UNIQUE_TRANSFORM_CONFIGS[player.race];
        const hasScroll = player.inventory.some((i) => i.id === uCfg.scrollItemId && i.count > 0);
        if (player.uniqueTransformUnlocked) {
          const plGain = 40000;
          const zeniGain = 50000;
          this.addPlayerPower(player, plGain);
          player.zeni += zeniGain;
          messages.push(`Ya dominas ${uCfg.name}: +${plGain.toLocaleString('es-ES')} PL y +${zeniGain.toLocaleString('es-ES')} Zeni`);
        } else if (hasScroll) {
          const plGain = 25000;
          this.addPlayerPower(player, plGain);
          messages.push(`Ya tienes el ${ITEM_CATALOG[uCfg.scrollItemId].name} en tu mochila (+${plGain.toLocaleString('es-ES')} PL)`);
        } else {
          this.addInventoryItem(player, uCfg.scrollItemId, 1, false);
          messages.push(`Pergamino obtenido en mochila: ${ITEM_CATALOG[uCfg.scrollItemId].name} (ábrelo desde tu Mochila para aprender ${uCfg.name})`);
        }
      }
    }

    const message = `¡${dragonName} te concedió: ${messages.join(' | ')}!`;
    this.checkQuestAutoProgress(player);

    const primaryWish = WISH_CATALOG.find((w) => w.id === requested[0]);
    const altarPos = ZONES.pueblo_aru.altarPos ?? { x: -12, y: 0, z: 16 };
    this.broadcastGlobal({
      type: 'shenlong_summon',
      zoneId: 'pueblo_aru',
      position: altarPos,
      durationMs: COMBAT_CONSTANTS.SHENLONG_DURATION_MS,
      summonerName: player.name,
      wishTitle: `${dragonName}: ${primaryWish?.title ?? requested[0]}`,
    });
    this.broadcastGlobal({
      type: 'global_announcement',
      message: `¡${player.name} invocó a ${dragonName} en Aldea Aru y pidió: ${requested.map((r) => WISH_CATALOG.find((w) => w.id === r)?.title ?? r).join(' y ')}!`,
      tone: 'dragon',
    });
    // Respawn the 5 Dragon Balls across planets every 30 minutes
    this.nextDragonBallWaveAt = Date.now() + COMBAT_CONSTANTS.DRAGON_BALL_RESPAWN_MS;

    return {
      ok: true,
      message,
      player: this.clonePlayer(player),
    };
  }

  learnUniqueTransformScroll(
    playerId: string,
  ): { ok: boolean; reason?: string; message?: string; player?: PlayerState } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, reason: 'Jugador no encontrado.' };
    const uCfg = UNIQUE_TRANSFORM_CONFIGS[player.race];
    const scrollItem = player.inventory.find((i) => i.id === uCfg.scrollItemId && i.count > 0);
    if (!scrollItem) {
      return {
        ok: false,
        reason: `Necesitas el ${ITEM_CATALOG[uCfg.scrollItemId].name} (se obtiene únicamente mediante un deseo a Shenlong).`,
      };
    }
    if (player.uniqueTransformUnlocked) {
      return { ok: false, reason: `Ya desbloqueaste ${uCfg.name}.` };
    }
    scrollItem.count -= 1;
    player.inventory = player.inventory.filter((i) => i.count > 0);
    player.uniqueTransformUnlocked = true;
    recalculateStats(player);
    this.broadcastGlobal({
      type: 'global_announcement',
      message: `¡${player.name} ha aprendido la transformación única ${uCfg.name}!`,
      tone: 'dragon',
    });
    return {
      ok: true,
      message: `¡Transformación única ${uCfg.name} aprendida! Actívala con la tecla T o el botón del HUD.`,
      player: this.clonePlayer(player),
    };
  }

  toggleUniqueTransform(
    playerId: string,
  ): { ok: boolean; reason?: string; message?: string; player?: PlayerState } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, reason: 'Jugador no encontrado.' };
    if (player.isDead) return { ok: false, reason: 'No puedes transformarte mientras estás derrotado.' };
    const uCfg = UNIQUE_TRANSFORM_CONFIGS[player.race];
    if (!player.uniqueTransformUnlocked) {
      return {
        ok: false,
        reason: `Aún no desbloqueas ${uCfg.name}. Pide el deseo a Shenlong y aprende el pergamino.`,
      };
    }
    if (player.uniqueTransformActive) {
      player.uniqueTransformActive = false;
      recalculateStats(player);
      this.broadcastPlayerUpdate(player, player.id);
      return {
        ok: true,
        message: `${uCfg.name} desactivado.`,
        player: this.clonePlayer(player),
      };
    }
    const minKi = Math.max(25, Math.round(player.stats.maxKi * 0.1));
    if (player.stats.ki < minKi) {
      return { ok: false, reason: `Necesitas al menos ${minKi} de Ki para desatar ${uCfg.name}.` };
    }
    // Turn off standard transformation to avoid conflicting visual forms
    player.transformed = false;
    player.transformation.active = false;
    player.uniqueTransformActive = true;
    const hpRatio = player.stats.maxHp > 0 ? player.stats.hp / player.stats.maxHp : 1;
    recalculateStats(player);
    player.stats.hp = Math.min(player.stats.maxHp, Math.round(player.stats.maxHp * Math.max(hpRatio, 0.75)));
    this.broadcastPlayerUpdate(player, player.id);
    this.emitPlayerCombatVfx(
      player,
      'transform',
      { ...player.position },
      { ...player.position },
      uCfg.auraColor,
      { secondaryColor: uCfg.auraOuterColor, castCategory: 'transform', castTimeMs: 420 },
    );
    return {
      ok: true,
      message: `¡${uCfg.name.toUpperCase()} ACTIVADO!`,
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

    const oldZone = player.zoneId;
    const targetRegion = this.getPlanetRegionForZone(targetZoneId);
    const unlockedRegions = player.unlockedRegions ?? ['tierra'];
    if (
      !this.isPrivateRunZone(targetZoneId) &&
      targetRegion !== 'tierra' &&
      !unlockedRegions.includes(targetRegion)
    ) {
      const guide = getRegionUnlockGuide(targetRegion);
      const reqMsg = guide
        ? `🔒 ${guide.unlocksLabel} bloqueado: derrota al Jefe ${guide.bossName} en ${guide.subZoneName} (${guide.regionName}) · Misión #${guide.questNumber} (Req. ${guide.requiredPL.toLocaleString('es-ES')} PL).`
        : 'Debes avanzar en las misiones principales para desbloquear este planeta.';
      return { ok: false, reason: reqMsg };
    }
    const crossingPlanet =
      !this.isPrivateRunZone(oldZone) &&
      !this.isPrivateRunZone(targetZoneId) &&
      this.getPlanetRegionForZone(oldZone) !== targetRegion;
    if (crossingPlanet && !this.isNearSpaceship(player)) {
      return {
        ok: false,
        reason: 'Debes acercarte a la Nave Espacial para viajar a otro planeta.',
      };
    }

    if (cost > 0) player.zeni -= cost;

    this.broadcastToZone(oldZone, { type: 'player_left', playerId }, playerId);

    player.zoneId = targetZoneId;
    const defaultSubZoneByZone: Record<ZoneId, string> = {
      pueblo_aru: 'aldea_aru',
      montana_paozu: 'montana_paoz',
      planeta_namek: 'namek_llanura',
      planeta_yardrat: 'yardrat_valle',
      yermo_guerreros: 'nave_espacial',
      planeta_kaio: 'planeta_kaiosama',
      mundo_androide: 'santuario_supremo',
      reino_supremo: 'arena_dimensional',
      planeta_bills: 'trono_divino',
      excursion_dimensional: 'aldea_aru',
      cuartel_patrulla_roja: 'aldea_aru',
      raid_futuro: 'yardrat_templo',
      habitacion_tiempo: 'torre_karin',
    };
    if (this.isPrivateRunZone(oldZone) && !this.isPrivateRunZone(targetZoneId)) {
      this.clearPlayerExcursionEntities(playerId);
      player.excursion = null;
    }
    this.playerTowerDeck.delete(playerId);
    player.currentSubZoneId = defaultSubZoneByZone[targetZoneId];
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
  ): { ok: boolean; reason?: string; player?: PlayerState } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false };
    const now = Date.now();
    if (!player.actionCooldowns) player.actionCooldowns = {};
    const wantCharge = Boolean(isCharging) && !player.isFlying && !player.isDead;
    if (wantCharge && !player.isCharging) {
      const readyAt = player.actionCooldowns.chargeUntil ?? 0;
      if (now < readyAt) {
        const rem = ((readyAt - now) / 1000).toFixed(1);
        return { ok: false, reason: `Recarga de Ki en enfriamiento (${rem}s).`, player: this.clonePlayer(player) };
      }
    }
    if (!wantCharge && player.isCharging) {
      player.actionCooldowns.chargeUntil = now + COMBAT_CONSTANTS.CHARGE_COOLDOWN_MS;
    }
    player.isCharging = wantCharge;
    if (player.isCharging) {
      // Bonus trickle training PL on charge (classic NRO feeling!)
      if (Math.random() < 0.25 && player.stats.ki < player.stats.maxKi) {
        this.addPlayerPower(player, 1);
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
    player.castLockUntil = 0;
    player.transformed = false;
    player.transformation.active = false;
    this.playerTowerDeck.delete(player.id);
    if (this.isPrivateRunZone(player.zoneId) || player.excursion) {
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
    if (this.isPrivateRunZone(oldZone) || player.excursion) {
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
    this.playerTowerDeck.delete(player.id);
    player.zoneId = homeZone;
    player.currentSubZoneId = 'aldea_aru';
    player.position = { x: spawn.x, y: groundY, z: spawn.z };
    player.disciple.position = { x: spawn.x + 3.2, y: groundY, z: spawn.z + 0.8 };
    for (const c of this.sockets) {
      if (c.playerId === player.id) c.zoneId = homeZone;
    }

    player.isDead = false;
    player.respawnAt = 0;
    player.castLockUntil = 0;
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
        const hadUnique = Boolean(player.uniqueTransformActive);
        player.transformed = false;
        player.transformation.active = false;
        player.uniqueTransformActive = false;
        if (hadUnique) {
          recalculateStats(player);
          this.broadcastPlayerUpdate(player, player.id);
        }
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
        player.fusion.partnerRace = undefined;
        player.fusion.partnerEquipped = undefined;
        player.disciple.alive = true;
        recalculateStats(player);
        this.broadcastToZone(player.zoneId, {
          type: 'player_updated',
          player: this.toSnapshot(player),
        });
      }

      // Auto-complete skill book studies whose timer has expired
      if (player.learningSkills && player.learningSkills.length > 0) {
        const finished = player.learningSkills.filter((l) => now >= l.endsAt);
        if (finished.length > 0) {
          player.learningSkills = player.learningSkills.filter((l) => now < l.endsAt);
          if (!player.skillLevels) player.skillLevels = {};
          const learnedLabels: string[] = [];
          for (const entry of finished) {
            const sk = NRO_SKILL_MAP[entry.skillId];
            if (!sk || sk.race !== player.race) continue;
            const cur = getPlayerSkillLevel(player.skillLevels, sk);
            if (entry.targetLevel > cur) {
              player.skillLevels[sk.id] = entry.targetLevel;
              learnedLabels.push(`${sk.name} Nv.${entry.targetLevel}`);
            }
          }
          if (learnedLabels.length > 0) {
            this.broadcastToZone(player.zoneId, {
              type: 'combat_vfx',
              sourceId: player.id,
              vfx: 'book_learn',
              origin: { ...player.position, y: player.position.y + 1.2 },
              target: { ...player.position, y: player.position.y + 1.2 },
              color: '#facc15',
            });
            this.pushSelfSync(player, `¡Terminaste de aprender ${learnedLabels.join(', ')}!`);
          }
        }
      }

      // Tick NRO active buffs expiry & Regen tick
      if (player.activeBuffs) {
        let needsRecalc = false;
        let visualExpired = false;
        if (player.activeBuffs.transformEndsAt && now >= player.activeBuffs.transformEndsAt) {
          player.activeBuffs.transformEndsAt = 0;
          player.activeBuffs.transformDamageMult = undefined;
          player.transformed = false;
          player.transformation.active = false;
          needsRecalc = true;
          visualExpired = true;
        }
        if (player.activeBuffs.furyUntil && now >= player.activeBuffs.furyUntil) {
          player.activeBuffs.furyUntil = 0;
          player.activeBuffs.furyBonusPct = 0;
          needsRecalc = true;
          visualExpired = true;
        }
        if (player.activeBuffs.shieldUntil && now >= player.activeBuffs.shieldUntil) {
          player.activeBuffs.shieldUntil = 0;
          player.activeBuffs.shieldHp = 0;
          visualExpired = true;
        }
        if (player.activeBuffs.kaiokenUntil && now >= player.activeBuffs.kaiokenUntil) {
          player.activeBuffs.kaiokenUntil = 0;
          player.activeBuffs.kaiokenBonusPct = 0;
          visualExpired = true;
        }
        if (player.activeBuffs.regenUntil && now < player.activeBuffs.regenUntil) {
          player.stats.hp = Math.min(player.stats.maxHp, player.stats.hp + player.stats.maxHp * 0.1 * dt);
          player.stats.ki = Math.min(player.stats.maxKi, player.stats.ki + player.stats.maxKi * 0.12 * dt);
        } else if (player.activeBuffs.regenUntil && now >= player.activeBuffs.regenUntil) {
          player.activeBuffs.regenUntil = 0;
          visualExpired = true;
        }
        if (needsRecalc) {
          recalculateStats(player);
          this.pushSelfSync(player);
        }
        if (visualExpired && !this.isPrivateRunZone(player.zoneId)) {
          this.broadcastPlayerUpdate(player, player.id);
        }
      }

      // Tick Egg-summoned Namekian warrior pet
      if (player.summonedPet) {
        if (now >= player.summonedPet.endsAt || player.summonedPet.hp <= 0) {
          player.summonedPet = null;
          this.pushSelfSync(player, 'Tu guerrero Namekiano aliado se retiró.');
        } else {
          this.tickSummonedPet(player, dt, now);
        }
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
          const mitigated = this.applyPlayerIncomingDamage(player, baseMitigated, now);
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

      // Daily activities rollover check (Time Chamber disabled in favor of Metas)
      const da = this.ensureDailyActivities(player.dailyActivities);
      da.timeChamberActive = false;
      player.dailyActivities = da;

      // Planta Senzu de Aldea Aru: brote cada 5 minutos + temporizador de mejora
      this.resolveSenzuPlant(player, now, true);
    }

    // 1b. Dragon Ball periodic wave respawn (every 30 min across all planets)
    if (this.nextDragonBallWaveAt > 0 && now >= this.nextDragonBallWaveAt) {
      this.spawnDragonBallWave(true);
    }

    // 1b-2. Random Super Boss global wave spawner (Fase 13)
    if (!this.activeSuperBossId && now >= this.nextSuperBossAt) {
      this.spawnRandomSuperBoss();
    }

    // 1b-2b. Broly 2-phase event spawner (Base -> SSJ, cada 40 min en Planeta Namek)
    if (!this.activeBrolyId && this.nextBrolySpawnAt > 0 && now >= this.nextBrolySpawnAt) {
      this.spawnBrolyBase(true);
    }

    // 1b-3. Dynamic rotating World Events ticker
    this.tickWorldEvent(now);
    this.tickClanWar(now);

    // 1c. Detonate matured Boss 1.5s red danger zones (Fase 6)
    for (let i = this.activeDangerZones.length - 1; i >= 0; i--) {
      const dz = this.activeDangerZones[i];
      if (now < dz.explodeAt) continue;
      this.activeDangerZones.splice(i, 1);
      for (const p of this.players.values()) {
        if (p.zoneId !== dz.zoneId || p.isDead || p.stats.hp <= 0) continue;
        if (this.isOnTowerDeck(p)) continue;
        if (
          Math.abs(p.position.y - dz.position.y) <= 12 &&
          distance3D(p.position, dz.position) <= dz.radius
        ) {
          const clan = p.clanId ? this.clans.get(p.clanId) : undefined;
          const defMult = clan ? 1 + clan.defBonusPct / 100 : 1;
          const baseMitigated = calculateMitigatedDamage(
            dz.damage,
            p.stats.defense * defMult,
            p.race === 'namekiano',
          );
          const mitigated = this.applyPlayerIncomingDamage(p, baseMitigated, now);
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

    // 1c. Habitación del Tiempo AFK training tick (sin combate ni drops de equipo: PL, Potencial y Zeni moderados)
    for (const p of this.players.values()) {
      if (p.zoneId !== 'habitacion_tiempo' || p.isDead || p.stats.hp <= 0) continue;
      const nextAt = this.nextTimeChamberTickAt.get(p.id) ?? 0;
      if (now < nextAt) continue;
      this.nextTimeChamberTickAt.set(p.id, now + 10000);

      const effectiveStage = clamp(
        Math.floor(Math.log10(Math.max(100, p.powerLevel)) * 2.2) + (p.powerLimitTier ?? 0),
        1,
        20,
      );
      const rawPlGain = Math.max(
        5,
        Math.round(Math.min(p.powerLevel * 0.0008, 120 + effectiveStage * 40) + 5),
      );
      const gainedPl = this.addPlayerPower(p, rawPlGain);
      const gainedPt = 1;
      const gainedZeni = Math.max(40, Math.round(45 + effectiveStage * 12));
      p.potentialPoints += gainedPt;
      p.zeni += gainedZeni;
      p.stats.hp = p.stats.maxHp;
      p.stats.ki = p.stats.maxKi;

      let specialMsg: string | undefined;
      if (Math.random() < 0.025) {
        this.addInventoryItem(p, 'esencia_ki', 1, false);
        specialMsg = 'La meditación condensó +1 Esencia de Ki.';
      }

      const selfMsg = {
        type: 'time_chamber_reward' as const,
        pl: gainedPl,
        potential: gainedPt,
        zeni: gainedZeni,
        rareDropText: specialMsg,
        player: this.clonePlayer(p),
      };
      for (const c of this.sockets) {
        if (c.playerId === p.id && c.ws.readyState === c.ws.OPEN) {
          c.ws.send(JSON.stringify(selfMsg));
        }
      }
      if (specialMsg) {
        this.pushSelfSync(p, specialMsg);
      }
    }

    // 2. Update mobs AI per active zone (including instanced excursion_dimensional, cuartel_patrulla_roja & raid_futuro)
    const activeSimZones: ZoneId[] = [...ZONE_ORDER, 'excursion_dimensional', 'cuartel_patrulla_roja', 'raid_futuro'];
    for (const zoneId of activeSimZones) {
      const isExcursionZone = this.isPrivateRunZone(zoneId);
      const mobs = this.mobsByZone.get(zoneId) ?? [];
      const zonePlayers = [...this.players.values()].filter(
        (p) => p.zoneId === zoneId && !p.isDead && p.stats.hp > 0,
      );

      // Private run (Excursión / Cuartel Patrulla Roja / Raid del Futuro) phase progression & timer expiry
      if (isExcursionZone) {
        for (const p of [...this.players.values()]) {
          if (p.zoneId !== zoneId || !p.excursion?.active) continue;
          const runMode =
            p.excursion.mode ??
            (zoneId === 'raid_futuro'
              ? 'raid_futuro'
              : zoneId === 'cuartel_patrulla_roja'
                ? 'red_ribbon'
                : 'excursion');
          if (p.excursion.completed && p.excursion.returnCountdownEndsAt) {
            if (now >= p.excursion.returnCountdownEndsAt) {
              const summary = this.buildRaidSummary(p.excursion, now);
              const left = this.leaveExcursion(
                p.id,
                '¡Raid del Futuro completada! Has regresado con Trunks del Futuro en Templo Pybara.',
              );
              if (left.ok) {
                for (const c of this.sockets) {
                  if (c.playerId === p.id) {
                    this.sendToClient(c, {
                      type: 'zone_state',
                      zoneId: left.player?.zoneId ?? 'planeta_yardrat',
                      mobs: left.mobs ?? [],
                      loot: left.loot ?? [],
                      dragonBalls: left.dragonBalls ?? [],
                      players: left.players ?? [],
                    });
                    if (summary) {
                      this.sendToClient(c, {
                        type: 'raid_summary',
                        playerId: p.id,
                        summary: { ...summary, returnedAt: now },
                      });
                    }
                  }
                }
              }
            }
            continue;
          }
          if (now >= p.excursion.endsAt) {
            const left = this.leaveExcursion(
              p.id,
              runMode === 'raid_futuro'
                ? '¡Se agotó el tiempo en la Raid del Futuro! Botín asegurado.'
                : runMode === 'red_ribbon'
                  ? '¡Se agotó el tiempo en el Cuartel Patrulla Roja! Botín asegurado.'
                  : '¡Se agotó el tiempo de la Excursión Dimensional! Botín asegurado.',
            );
            if (runMode === 'raid_futuro' && left.ok) {
              for (const c of this.sockets) {
                if (c.playerId === p.id) {
                  this.sendToClient(c, {
                    type: 'zone_state',
                    zoneId: left.player?.zoneId ?? 'planeta_yardrat',
                    mobs: left.mobs ?? [],
                    loot: left.loot ?? [],
                    dragonBalls: left.dragonBalls ?? [],
                    players: left.players ?? [],
                  });
                }
              }
            }
            continue;
          }
          if (p.excursion.nextPhaseAt && now >= p.excursion.nextPhaseAt) {
            p.excursion.nextPhaseAt = undefined;
            const nextPhase = p.excursion.phase + 1;
            p.excursion.phase = nextPhase;
            p.excursion.highestPhase = Math.max(p.excursion.highestPhase, nextPhase);
            p.bestExcursionPhase = Math.max(p.bestExcursionPhase ?? 0, nextPhase);
            // Breather heal (+25% HP & KI, +35% inside Raid del Futuro)
            const healPct = runMode === 'raid_futuro' ? 0.35 : 0.25;
            p.stats.hp = Math.min(p.stats.maxHp, p.stats.hp + Math.round(p.stats.maxHp * healPct));
            p.stats.ki = Math.min(p.stats.maxKi, p.stats.ki + Math.round(p.stats.maxKi * 0.45));
            const spawned = this.spawnExcursionPhaseMobs(p, nextPhase, runMode);
            p.excursion.enemiesTotal = spawned.length;
            p.excursion.enemiesRemaining = spawned.length;
            if (runMode === 'raid_futuro') {
              p.excursion.isBossPhase = nextPhase === 10 || nextPhase === 3 || nextPhase === 5 || nextPhase === 7 || nextPhase === 9;
              p.excursion.isMiniBoss = p.excursion.isBossPhase && nextPhase < 10;
              p.excursion.bossName = p.excursion.isBossPhase ? spawned[0]?.name : undefined;
              p.excursion.lastMessage =
                nextPhase === 10
                  ? `¡ZONA FINAL 10/10! ¡Derrota a ${p.excursion.bossName}!`
                  : p.excursion.isMiniBoss
                    ? `¡Zona ${nextPhase}/10 (MINI-JEFE)! ¡Derrota a ${p.excursion.bossName}!`
                    : `¡Zona ${nextPhase}/10 iniciada! Enemigos más poderosos.`;
            } else {
              p.excursion.isBossPhase = nextPhase % 3 === 0;
              p.excursion.bossName = p.excursion.isBossPhase ? spawned[0]?.name : undefined;
              p.excursion.lastMessage = p.excursion.isBossPhase
                ? `¡Fase ${nextPhase} (JEFE)! ¡Derrota a ${p.excursion.bossName}!`
                : `¡Fase ${nextPhase} iniciada! Enemigos más fuertes y mejores drops.`;
            }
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
            this.grantLootDropToPlayer(p, drop);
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

      for (let mobIdx = mobs.length - 1; mobIdx >= 0; mobIdx--) {
        const mob = mobs[mobIdx];
        const tpl = MOB_TEMPLATES[mob.templateId];
        if (!mob.alive) {
          if (
            mob.isPopoTrialBoss ||
            mob.templateId === 'broly_base' ||
            mob.templateId === 'super_broly_ssj'
          ) {
            mobs.splice(mobIdx, 1);
            continue;
          }
          if (now >= mob.respawnAt) {
            const canRollSuper =
              !isExcursionZone &&
              !mob.isEventMob &&
              !mob.isSuperBoss &&
              !mob.isStoryBoss &&
              tpl.archetype !== 'boss';
            if (mob.isStoryBoss && mob.regionalBossId) {
              const bossDef = REGIONAL_BOSS_MAP[mob.regionalBossId];
              mob.alive = true;
              mob.isSuperVariant = false;
              mob.name = bossDef?.name ?? tpl.name;
              mob.maxHp = bossDef?.hp ?? tpl.maxHp;
              mob.hp = mob.maxHp;
              mob.attack = bossDef?.attack ?? tpl.attack;
              mob.defense = tpl.defense;
              mob.scale = tpl.scale;
              mob.baseScale = tpl.scale;
              mob.position = { ...mob.spawnPos };
              mob.patrolTarget = { ...mob.spawnPos };
              mob.aiState = 'patrol';
              mob.targetPlayerId = null;
              mob.aggroAlertProgress = 0;
              mob.aggroDialogStage = 0;
              mob.aggroDialogText = undefined;
              this.bossTauntState.delete(mob.instanceId);
              const subName = SUB_ZONE_MAP[mob.regionalSubZoneId ?? '']?.name ?? ZONES[zoneId].name;
              this.broadcastToZone(zoneId, { type: 'mob_updated', mob });
              this.broadcastToZone(zoneId, {
                type: 'global_announcement',
                message: `¡${mob.name} ha reaparecido en ${subName}!`,
                tone: 'boss',
              });
              continue;
            }
            const scaled = this.getScaledMobStats(zoneId, tpl);
            const rolledSuper =
              canRollSuper && Math.random() < COMBAT_CONSTANTS.SUPER_MOB_RESPAWN_CHANCE;
            mob.alive = true;
            mob.baseScale = scaled.scale;
            if (rolledSuper) {
              mob.isSuperVariant = true;
              mob.name = `★ Súper ${tpl.name}`;
              mob.maxHp = Math.round(scaled.maxHp * 2);
              mob.hp = mob.maxHp;
              mob.attack = Math.round(scaled.attack * 2);
              mob.defense = Math.round(scaled.defense * 2);
              mob.scale = Number((scaled.scale * 1.36).toFixed(2));
              const areaName =
                SUB_ZONE_MAP[zonePlayers[0]?.currentSubZoneId ?? '']?.name ?? ZONES[zoneId].name;
              this.broadcastToZone(zoneId, {
                type: 'global_announcement',
                message: `¡Ha aparecido un ${mob.name} en ${areaName} (Poder x2)!`,
                tone: 'boss',
              });
            } else {
              mob.isSuperVariant = false;
              mob.name = tpl.name;
              mob.maxHp = scaled.maxHp;
              mob.hp = mob.maxHp;
              mob.attack = scaled.attack;
              mob.defense = scaled.defense;
              mob.scale = scaled.scale;
            }
            mob.position = { ...mob.spawnPos };
            mob.patrolTarget = { ...mob.spawnPos };
            mob.aiState = 'patrol';
            mob.targetPlayerId = null;
            this.broadcastToZone(zoneId, { type: 'mob_updated', mob });
          }
          continue;
        }

        if ((mob.chocolateUntil && now < mob.chocolateUntil) || (mob.sealedUntil && now < mob.sealedUntil)) {
          continue;
        }
        if (mob.aiState === 'stunned') {
          if (now >= mob.stunnedUntil) mob.aiState = 'chase';
          continue;
        }

        // Clean up orphaned Mr. Popo trial bosses if owner left the Kami deck / zone / died
        if (mob.isPopoTrialBoss) {
          const owner = mob.popoOwnerId ? this.players.get(mob.popoOwnerId) : undefined;
          const ownerValid =
            owner &&
            !owner.isDead &&
            owner.zoneId === 'montana_paozu' &&
            owner.currentSubZoneId === 'torre_karin' &&
            this.playerTowerDeck.get(owner.id) === 'kami';
          if (!ownerValid) {
            mob.alive = false;
            mobs.splice(mobIdx, 1);
            this.mobLastHitAt.delete(mob.instanceId);
            this.nextBossSpecialAt.delete(mob.instanceId);
            this.bossDamageLedger.delete(mob.instanceId);
            this.broadcastToZone(zoneId, { type: 'mob_updated', mob });
            continue;
          }
        }

        // Fase 17: Anti-Lag AI Culling — skip simulation when no player is within ~400 studs (48 units)
        if (!mob.isSuperBoss && !mob.isStoryBoss && !mob.isPopoTrialBoss) {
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

        // Find target player within aggro radius (excursion mobs only target their owner;
        // story bosses only interact with players in their exact subZoneId;
        // Mr. Popo trial bosses fight on the Palacio de Kamisama deck;
        // players perched on Torre de Karin / Palacio de Kamisama decks are safe from ground mobs)
        const eligiblePlayers = mob.isPopoTrialBoss
          ? zonePlayers.filter(
              (p) =>
                p.currentSubZoneId === 'torre_karin' &&
                this.playerTowerDeck.get(p.id) === 'kami' &&
                (!mob.popoOwnerId || p.id === mob.popoOwnerId),
            )
          : (
              isExcursionZone
                ? zonePlayers.filter((p) => p.id === mob.excursionOwnerId)
                : mob.isStoryBoss && mob.regionalSubZoneId
                  ? zonePlayers.filter(
                      (p) => (p.currentSubZoneId ?? 'aldea_aru') === mob.regionalSubZoneId,
                    )
                  : zonePlayers
            ).filter((p) => !this.isOnTowerDeck(p));
        if (eligiblePlayers.length === 0) {
          mob.targetPlayerId = null;
          mob.aiState = 'patrol';
          if (mob.isStoryBoss) {
            this.bossTauntState.delete(mob.instanceId);
            mob.aggroAlertProgress = 0;
            mob.aggroDialogStage = 0;
            mob.aggroDialogText = undefined;
          }
          continue;
        }

        // Story bosses: wide area roaming + close-proximity 3-stage alert dialogue before attacking!
        let target: PlayerState | undefined;
        if (mob.isStoryBoss) {
          let taunt = this.bossTauntState.get(mob.instanceId);
          // Clear expired speech bubble while fighting
          if (taunt?.provoked && taunt.bubbleClearAt && now >= taunt.bubbleClearAt && mob.aggroDialogText) {
            mob.aggroDialogText = undefined;
          }

          // If already fighting a provoked target, maintain aggro until player runs far away
          if (taunt?.provoked) {
            const existingTarget = eligiblePlayers.find((p) => p.id === mob.targetPlayerId);
            if (
              existingTarget &&
              distance3D(mob.position, existingTarget.position) <= 34 &&
              Math.abs(mob.position.y - existingTarget.position.y) <= 14
            ) {
              target = existingTarget;
            } else {
              // Player disengaged -> calm down & resume roaming
              this.bossTauntState.delete(mob.instanceId);
              taunt = undefined;
              mob.targetPlayerId = null;
              mob.aggroAlertProgress = 0;
              mob.aggroDialogStage = 0;
              mob.aggroDialogText = undefined;
            }
          }

          if (!target) {
            // Check if any player is very close (<= 13.5 units) to trigger taunt sequence
            const closePlayer = eligiblePlayers
              .filter(
                (p) =>
                  Math.abs(mob.position.y - p.position.y) <= 12 &&
                  distance3D(mob.position, p.position) <= 13.5,
              )
              .sort(
                (a, b) =>
                  distance3D(mob.position, a.position) -
                  distance3D(mob.position, b.position),
              )[0];

            if (taunt && !taunt.provoked) {
              const tPlayer = eligiblePlayers.find((p) => p.id === taunt!.targetId);
              if (
                !tPlayer ||
                Math.abs(mob.position.y - tPlayer.position.y) > 12 ||
                distance3D(mob.position, tPlayer.position) > 22
              ) {
                // Player walked away before taunt finished -> cancel & keep patrolling
                this.bossTauntState.delete(mob.instanceId);
                taunt = undefined;
                mob.aggroAlertProgress = 0;
                mob.aggroDialogStage = 0;
                mob.aggroDialogText = undefined;
              } else {
                const elapsed = now - taunt.startedAt;
                // Face the player while delivering dialogue
                const dxT = tPlayer.position.x - mob.position.x;
                const dzT = tPlayer.position.z - mob.position.z;
                mob.rotationY = Math.atan2(dxT, dzT);
                mob.aiState = 'patrol';
                mob.aggroAlertProgress = Math.min(1, elapsed / 3900);
                if (elapsed >= 3900) {
                  // Finished "Te matare!!!!" -> NOW attack!
                  taunt.provoked = true;
                  taunt.stage = 3;
                  taunt.bubbleClearAt = now + 2400;
                  mob.aggroDialogStage = 3;
                  mob.aggroAlertProgress = 1;
                  mob.aggroDialogText = 'Te matare!!!!';
                  mob.targetPlayerId = tPlayer.id;
                  mob.aiState = 'chase';
                  target = tPlayer;
                  this.broadcastToZone(zoneId, { type: 'mob_updated', mob });
                } else if (elapsed >= 2700) {
                  if (taunt.stage !== 3) {
                    taunt.stage = 3;
                    mob.aggroDialogStage = 3;
                    mob.aggroDialogText = 'Te matare!!!!';
                    this.broadcastToZone(zoneId, { type: 'mob_updated', mob });
                  }
                  continue;
                } else if (elapsed >= 1350) {
                  if (taunt.stage !== 2) {
                    taunt.stage = 2;
                    mob.aggroDialogStage = 2;
                    mob.aggroDialogText = 'Algun problema?';
                    this.broadcastToZone(zoneId, { type: 'mob_updated', mob });
                  }
                  continue;
                } else {
                  if (taunt.stage !== 1) {
                    taunt.stage = 1;
                    mob.aggroDialogStage = 1;
                    mob.aggroDialogText = 'que me miras?';
                    this.broadcastToZone(zoneId, { type: 'mob_updated', mob });
                  }
                  continue;
                }
              }
            } else if (closePlayer) {
              // Start new 3-stage alert dialogue sequence
              this.bossTauntState.set(mob.instanceId, {
                targetId: closePlayer.id,
                startedAt: now,
                stage: 1,
                provoked: false,
              });
              mob.aggroDialogStage = 1;
              mob.aggroAlertProgress = 0.08;
              mob.aggroDialogText = 'que me miras?';
              const dxT = closePlayer.position.x - mob.position.x;
              const dzT = closePlayer.position.z - mob.position.z;
              mob.rotationY = Math.atan2(dxT, dzT);
              this.broadcastToZone(zoneId, { type: 'mob_updated', mob });
              continue;
            }
          }
        } else {
          target = eligiblePlayers.find((p) => p.id === mob.targetPlayerId);
          if (
            !target ||
            distance3D(mob.position, target.position) > tpl.aggroRadius * 1.45 ||
            (!isExcursionZone && Math.abs(mob.position.y - target.position.y) > 14)
          ) {
            target = eligiblePlayers
              .filter(
                (p) =>
                  isExcursionZone ||
                  (Math.abs(mob.position.y - p.position.y) <= 14 &&
                    distance3D(mob.position, p.position) <= tpl.aggroRadius),
              )
              .sort(
                (a, b) =>
                  distance3D(mob.position, a.position) -
                  distance3D(mob.position, b.position),
              )[0];
            mob.targetPlayerId = target ? target.id : null;
          }
        }

        if (!target) {
          // Story bosses roam across the ENTIRE area; regular mobs patrol gently near spawn
          mob.aiState = 'patrol';
          const dPatrol = distance3D(mob.position, mob.patrolTarget);
          if (dPatrol < 1.8) {
            if (mob.isStoryBoss) {
              const zone = ZONES[zoneId];
              const maxR = Math.max(18, Math.min(zone.radius - 16, 46));
              let tx = mob.spawnPos.x;
              let tz = mob.spawnPos.z;
              for (let att = 0; att < 12; att++) {
                const angle = Math.random() * Math.PI * 2;
                const rad = 10 + Math.random() * (maxR - 10);
                const cx = Math.cos(angle) * rad;
                const cz = Math.sin(angle) * rad;
                const farNpc = Math.hypot(cx - zone.npc.position.x, cz - zone.npc.position.z) > 11;
                const farShip = Math.hypot(cx - zone.spaceshipPos.x, cz - zone.spaceshipPos.z) > 11;
                tx = cx;
                tz = cz;
                if (farNpc && farShip) break;
              }
              mob.patrolTarget = { x: tx, y: getGroundHeight(tx, tz, zoneId), z: tz };
            } else {
              const angle = Math.random() * Math.PI * 2;
              const rad = 2 + Math.random() * 5.5;
              mob.patrolTarget = {
                x: mob.spawnPos.x + Math.cos(angle) * rad,
                y: mob.spawnPos.y,
                z: mob.spawnPos.z + Math.sin(angle) * rad,
              };
            }
          } else {
            const dx = mob.patrolTarget.x - mob.position.x;
            const dz = mob.patrolTarget.z - mob.position.z;
            const len = Math.hypot(dx, dz) || 1;
            const speedMult = mob.isStoryBoss ? 0.44 : 0.35;
            const step = Math.min(dPatrol, tpl.moveSpeed * speedMult * dt);
            mob.position.x += (dx / len) * step;
            mob.position.z += (dz / len) * step;
            if (mob.isPopoTrialBoss) {
              const tBaseY = getGroundHeight(KARIN_TOWER_POS.x, KARIN_TOWER_POS.z, 'montana_paozu');
              mob.position.y = tBaseY + KAMI_DECK_HEIGHT + 0.36;
              const rx = mob.position.x - KARIN_TOWER_POS.x;
              const rz = mob.position.z - KARIN_TOWER_POS.z;
              const rDist = Math.hypot(rx, rz);
              const maxR = KAMI_DECK_WALK_RADIUS - 2.2;
              if (rDist > maxR) {
                mob.position.x = KARIN_TOWER_POS.x + (rx / rDist) * maxR;
                mob.position.z = KARIN_TOWER_POS.z + (rz / rDist) * maxR;
              }
            } else {
              mob.position.y = getGroundHeight(mob.position.x, mob.position.z, zoneId);
            }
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
            const mobVfx = distToPlayer > 7 ? 'mob_ki_blast' : 'mob_strike';
            this.broadcastToZone(zoneId, {
              type: 'combat_vfx',
              sourceId: mob.instanceId,
              vfx: mobVfx,
              origin: { ...mob.position, y: mob.position.y + 1.5 },
              target: { ...targetPos, y: targetPos.y + 1.3 },
              color: mob.isSuperBoss ? '#facc15' : mob.archetype === 'boss' ? '#f43f5e' : '#fb923c',
            });
            const withinVerticalReach = Math.abs(mob.position.y - targetPos.y) <= 12;
            if (
              distToPlayer <= tpl.attackRange + 2.8 &&
              withinVerticalReach &&
              (mob.isPopoTrialBoss || !this.isOnTowerDeck(target))
            ) {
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
                const mitigated = this.applyPlayerIncomingDamage(target, baseMitigated, now);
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

        if (
          mob.archetype === 'boss' &&
          !mob.isPopoTrialBoss &&
          now >= (this.nextBossSpecialAt.get(mob.instanceId) ?? 0)
        ) {
          // Fase 6 & 13: Telegraphed red danger zone (devastating multi-blast for Super Bosses)
          const isSuper = Boolean(mob.isSuperBoss);
          this.nextBossSpecialAt.set(
            mob.instanceId,
            now + (isSuper ? SUPER_BOSS_CONSTANTS.AOE_COOLDOWN_MS : 5200),
          );
          const count = isSuper ? 4 : Math.random() < 0.5 ? 1 : 3;
          const radius = isSuper ? 7.2 : count === 1 ? 8.5 : 5.2;
          this.broadcastToZone(zoneId, {
            type: 'combat_vfx',
            sourceId: mob.instanceId,
            vfx: 'mob_skill',
            origin: { ...mob.position, y: mob.position.y + 2.0 },
            target: { ...target.position, y: target.position.y + 1.2 },
            color: isSuper ? '#facc15' : '#ef4444',
          });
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

        if (distToPlayer <= tpl.attackRange && Math.abs(mob.position.y - targetPos.y) <= 12) {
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
          if (mob.isPopoTrialBoss) {
            const tBaseY = getGroundHeight(KARIN_TOWER_POS.x, KARIN_TOWER_POS.z, 'montana_paozu');
            mob.position.y = tBaseY + KAMI_DECK_HEIGHT + 0.36;
            const rx = mob.position.x - KARIN_TOWER_POS.x;
            const rz = mob.position.z - KARIN_TOWER_POS.z;
            const rDist = Math.hypot(rx, rz);
            const maxR = KAMI_DECK_WALK_RADIUS - 2.2;
            if (rDist > maxR) {
              mob.position.x = KARIN_TOWER_POS.x + (rx / rDist) * maxR;
              mob.position.z = KARIN_TOWER_POS.z + (rz / rDist) * maxR;
            }
          } else {
            mob.position.y = getGroundHeight(mob.position.x, mob.position.z, zoneId);
          }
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

  spawnBrolyBase(announce = true): MobState | null {
    const zoneId = BROLY_EVENT_CONSTANTS.ZONE_ID;
    const tpl = MOB_TEMPLATES.broly_base;
    if (!tpl || !ZONES[zoneId]) return null;
    const zMobs = this.mobsByZone.get(zoneId) ?? [];
    // Clean any stale Broly instances before spawning a fresh Base phase
    for (let i = zMobs.length - 1; i >= 0; i--) {
      if (zMobs[i].templateId === 'broly_base' || zMobs[i].templateId === 'super_broly_ssj') {
        zMobs.splice(i, 1);
      }
    }
    const sp = BROLY_EVENT_CONSTANTS.SPAWN_POS;
    const sy = getGroundHeight(sp.x, sp.z, zoneId);
    const mob: MobState = {
      instanceId: `broly_base_${crypto.randomBytes(3).toString('hex')}`,
      templateId: 'broly_base',
      zoneId,
      name: tpl.name,
      archetype: 'boss',
      position: { x: sp.x, y: sy, z: sp.z },
      spawnPos: { x: sp.x, y: sy, z: sp.z },
      patrolTarget: { x: sp.x, y: sy, z: sp.z },
      rotationY: 0,
      hp: tpl.maxHp,
      maxHp: tpl.maxHp,
      attack: tpl.attack,
      defense: tpl.defense,
      alive: true,
      respawnAt: Date.now() + 999_999_999,
      targetPlayerId: null,
      aiState: 'patrol',
      windupUntil: 0,
      stunnedUntil: 0,
      nextAttackAt: 0,
      scale: tpl.scale,
      baseScale: tpl.scale,
      primaryColor: tpl.primaryColor,
      accentColor: tpl.accentColor,
      hitFlashUntil: 0,
    };
    zMobs.push(mob);
    this.mobsByZone.set(zoneId, zMobs);
    this.activeBrolyId = mob.instanceId;
    this.nextBrolySpawnAt = 0;
    this.broadcastToZone(zoneId, { type: 'mob_updated', mob });
    if (announce) {
      this.broadcastGlobal({
        type: 'global_announcement',
        message: '¡Broly (Fase Base) ha aparecido en Planeta Namek! Derrótalo para desatar su transformación Super Saiyajin.',
        tone: 'boss',
      });
    }
    return mob;
  }

  private rollAndGrantBossOutfitDrops(
    contributors: Set<PlayerState>,
    bossTemplateId: string,
    bossName: string,
  ): void {
    const table = BOSS_OUTFIT_DROPS[bossTemplateId];
    if (!table || table.length === 0) return;

    for (const participant of contributors) {
      const wonItems: string[] = [];
      for (const entry of table) {
        if (Math.random() * 100 >= entry.chancePct) continue;
        const def = ITEM_CATALOG[entry.itemId];
        if (!def) continue;
        const rolled = rollBossEquipmentMeta(
          entry.minRarity,
          entry.maxRarity,
          Boolean(entry.highTierRoll),
        );
        this.addInventoryItem(participant, entry.itemId, 1, false);
        this.applyRolledEquipmentMeta(participant, entry.itemId, rolled);
        const rarityLabel = RARITY_CONFIG[rolled.rarity]?.label ?? rolled.rarity;
        wonItems.push(`${def.name} (${rarityLabel})`);
      }
      if (wonItems.length > 0) {
        this.pushSelfSync(
          participant,
          `¡Botín de ${bossName}! Obtuviste: ${wonItems.join(', ')}.`,
        );
      }
    }
  }

  private handleBrolyDefeated(killer: PlayerState, mob: MobState, now: number): void {
    const zoneId = mob.zoneId;
    const zMobs = this.mobsByZone.get(zoneId);
    if (zMobs) {
      const idx = zMobs.findIndex((m) => m.instanceId === mob.instanceId);
      if (idx !== -1) zMobs.splice(idx, 1);
    }
    const ledger = this.bossDamageLedger.get(mob.instanceId);
    this.bossDamageLedger.delete(mob.instanceId);
    this.mobLastHitAt.delete(mob.instanceId);
    this.nextBossSpecialAt.delete(mob.instanceId);

    const contributors = new Set<PlayerState>([killer]);
    if (ledger) {
      for (const [uid, dealt] of ledger.entries()) {
        if (dealt <= 0) continue;
        const c = this.players.get(uid);
        if (c && c.zoneId === zoneId) contributors.add(c);
      }
    }

    // Shared outfit drops for EVERYONE who helped (each rolls independently with drop chance & rarity)
    this.rollAndGrantBossOutfitDrops(contributors, mob.templateId, mob.name);

    if (mob.templateId === 'broly_base') {
      // Transform instantaneously into Super Saiyajin phase at the exact spot!
      const ssjTpl = MOB_TEMPLATES.super_broly_ssj;
      const sx = mob.position.x;
      const sz = mob.position.z;
      const sy = getGroundHeight(sx, sz, zoneId);
      const ssj: MobState = {
        instanceId: `broly_ssj_${crypto.randomBytes(3).toString('hex')}`,
        templateId: 'super_broly_ssj',
        zoneId,
        name: ssjTpl.name,
        archetype: 'boss',
        position: { x: sx, y: sy, z: sz },
        spawnPos: { x: sx, y: sy, z: sz },
        patrolTarget: { x: sx, y: sy, z: sz },
        rotationY: Math.atan2(killer.position.x - sx, killer.position.z - sz),
        hp: ssjTpl.maxHp,
        maxHp: ssjTpl.maxHp,
        attack: ssjTpl.attack,
        defense: ssjTpl.defense,
        alive: true,
        respawnAt: now + 999_999_999,
        targetPlayerId: killer.id,
        aiState: 'chase',
        windupUntil: 0,
        stunnedUntil: 0,
        nextAttackAt: now + 1100,
        scale: ssjTpl.scale,
        baseScale: ssjTpl.scale,
        primaryColor: ssjTpl.primaryColor,
        accentColor: ssjTpl.accentColor,
        hitFlashUntil: 0,
      };
      const targetList = this.mobsByZone.get(zoneId) ?? [];
      targetList.push(ssj);
      this.mobsByZone.set(zoneId, targetList);
      this.activeBrolyId = ssj.instanceId;
      this.broadcastToZone(zoneId, { type: 'mob_updated', mob: ssj });
      this.broadcastToZone(zoneId, {
        type: 'combat_vfx',
        sourceId: ssj.instanceId,
        vfx: 'transform_burst',
        origin: { x: sx, y: sy + 1.4, z: sz },
        target: { x: sx, y: sy + 1.4, z: sz },
        color: '#a3e635',
      });
      this.broadcastGlobal({
        type: 'global_announcement',
        message: '¡Broly Fase Base ha caído! ¡Se transformó en Broly Super Saiyajin en Planeta Namek!',
        tone: 'boss',
      });
      return;
    }

    // Phase 2 (super_broly_ssj) defeated -> Disciple ONLY for the killing blow (killer)!
    this.activeBrolyId = null;
    this.nextBrolySpawnAt = now + BROLY_EVENT_CONSTANTS.SPAWN_INTERVAL_MS;

    if (!killer.disciple.unlocked) {
      killer.disciple.unlocked = true;
      killer.disciple.alive = true;
      killer.disciple.respawnAt = 0;
      killer.disciple.stats.hp = killer.disciple.stats.maxHp;
      killer.disciple.stats.ki = killer.disciple.stats.maxKi;
      killer.disciple.position = {
        x: killer.position.x + 3.0,
        y: killer.position.y,
        z: killer.position.z + 0.8,
      };
      this.pushSelfSync(
        killer,
        '¡Diste el golpe de muerte a Broly Super Saiyajin! ¡Tu Discípulo (Đệ Tử) se ha activado automáticamente!',
      );
    }
    this.addPlayerGems(killer, 2);
    this.broadcastGlobal({
      type: 'global_announcement',
      message: `¡${killer.name} dio el golpe final a Broly Super Saiyajin en Planeta Namek (+2 Cristales Divinos)! Próxima aparición en 40 minutos.`,
      tone: 'boss',
    });
  }

  // Fase 13: Spawn a random Super Boss (Cooler, CellPerfecto, MajinBuu) in Zone 3+ (never Aru Village or Paozu)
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
    const mobs = this.isPrivateRunZone(player.zoneId)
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

    const deckY = this.getTowerDeckY(player);
    if (deckY !== null) {
      const followAnchor: Vec3 = {
        x: player.position.x + Math.cos(player.rotationY + 1.2) * 2.4,
        y: deckY,
        z: player.position.z - Math.sin(player.rotationY + 1.2) * 2.4,
      };
      d.position = { ...followAnchor };
      d.rotationY = player.rotationY;
      return;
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

    if (targetMob && dist > 0.1) {
      d.rotationY = Math.atan2(dx, dz);
    }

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
        vfx: dist <= 6.2 ? 'disciple_melee' : 'ki_blast',
        origin: { ...d.position, y: d.position.y + 1.4 },
        target: { ...targetMob.position, y: targetMob.position.y + 1.3 },
        color: RACE_CONFIGS[d.race].kiBlastColor,
      });

      if (targetMob.hp <= 0) {
        const tpl = MOB_TEMPLATES[targetMob.templateId];
        targetMob.alive = false;
        targetMob.respawnAt =
          targetMob.isEventMob ||
          targetMob.isPopoTrialBoss ||
          targetMob.templateId === 'broly_base' ||
          targetMob.templateId === 'super_broly_ssj'
            ? now + 999_999_999
            : targetMob.isStoryBoss
              ? now + 40_000
              : now + tpl.respawnMs;
        targetMob.targetPlayerId = null;
        targetMob.aiState = 'patrol';
        if (targetMob.isPopoTrialBoss) {
          this.handlePopoTrialDefeated(player, targetMob);
        }
        if (
          targetMob.templateId === 'broly_base' ||
          targetMob.templateId === 'super_broly_ssj'
        ) {
          this.handleBrolyDefeated(player, targetMob, now);
        }
        if (targetMob.isStoryBoss) {
          this.bossTauntState.delete(targetMob.instanceId);
          targetMob.aggroDialogStage = 0;
          targetMob.aggroAlertProgress = 0;
          targetMob.aggroDialogText = undefined;
        }
        d.kills += 1;
        this.recordDailyProgress(player, 'kills', 1);
        this.recordStoryAndBountyKill(player, targetMob);
        if (tpl.archetype === 'boss') {
          this.recordDailyProgress(player, 'bossKills', 1);
        }
        d.powerLevel += Math.round(tpl.powerReward * 0.55) * deTuMult;
        this.grantDiscipleXp(player, Math.max(18, Math.round(tpl.powerReward * 0.32)) * deTuMult, now);
        this.addPlayerPower(player, Math.round(tpl.powerReward * 0.45));
        player.zeni += Math.round((tpl.zeniMin + tpl.zeniMax) * 0.25);
        this.advanceQuestOnKill(player, targetMob);
        if (this.isPrivateRunZone(player.zoneId) && player.excursion?.active) {
          const zMobs = this.mobsByZone.get(player.zoneId);
          if (zMobs) {
            const idx = zMobs.findIndex((m) => m.instanceId === targetMob.instanceId);
            if (idx !== -1) zMobs.splice(idx, 1);
          }
          this.onPrivateRunPhaseCleared(player, now);
        }
      }
      if (this.isPrivateRunZone(player.zoneId)) {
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
        reason: 'Derrota a Broly (Fase Base → Super Saiyajin) en Planeta Namek para desbloquear tu Discípulo.',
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
        reason: 'Derrota a Broly (Fase Base → Super Saiyajin) en Planeta Namek para desbloquear tu Discípulo.',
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
        reason: 'Derrota a Broly (Fase Base → Super Saiyajin) en Planeta Namek para desbloquear tu Discípulo.',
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
        reason: 'Derrota a Broly (Fase Base → Super Saiyajin) en Planeta Namek para desbloquear tu Discípulo.',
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
        reason: 'Derrota a Broly (Fase Base → Super Saiyajin) en Planeta Namek para desbloquear tu Discípulo.',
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

  // ==================== FASE 8 & 12: FUSIÓN (METAMORU / POTARA / DISCÍPULO / COPILOTO) ====================

  learnFusionDance(playerId: string): { ok: boolean; reason?: string; message?: string; player?: PlayerState } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, reason: 'Jugador no encontrado.' };
    if (player.knowsFusionDance) return { ok: false, reason: 'Ya conoces la Danza de Fusión Metamoru.' };
    if (player.zeni < FUSION_CONFIG.DANCE_LEARN_COST_ZENI) {
      return {
        ok: false,
        reason: `Aprender la Danza Metamoru cuesta ${FUSION_CONFIG.DANCE_LEARN_COST_ZENI.toLocaleString('es-ES')} Zeni.`,
      };
    }
    player.zeni -= FUSION_CONFIG.DANCE_LEARN_COST_ZENI;
    player.knowsFusionDance = true;
    return {
      ok: true,
      message: '¡Aprendiste la Danza de Fusión Metamoru!',
      player: this.clonePlayer(player),
    };
  }

  requestPlayerFusion(
    playerId: string,
    targetPlayerId: string,
    kind: 'dance' | 'pothala',
  ): { ok: boolean; reason?: string; message?: string; player?: PlayerState } {
    const player = this.players.get(playerId);
    const target = this.players.get(targetPlayerId);
    if (!player) return { ok: false, reason: 'Jugador no encontrado.' };
    if (!target) return { ok: false, reason: 'El jugador objetivo no está conectado.' };
    if (player.id === target.id) return { ok: false, reason: 'No puedes fusionarte contigo mismo.' };
    if (player.zoneId !== target.zoneId) return { ok: false, reason: 'Ambos jugadores deben estar en la misma zona.' };
    if (player.fusion.active || target.fusion.active) {
      return { ok: false, reason: 'Uno de los dos guerreros ya está fusionado.' };
    }
    const now = Date.now();
    if (kind === 'dance') {
      if (!player.partyId || player.partyId !== target.partyId) {
        return { ok: false, reason: 'Para la Danza Metamoru ambos deben estar en el mismo Grupo (Party).' };
      }
      if (now < player.fusion.cooldownUntil) {
        return { ok: false, reason: `Danza en enfriamiento (${Math.ceil((player.fusion.cooldownUntil - now) / 60_000)} min).` };
      }
      if (!canPerformDanceFusion(player.powerLevel, target.powerLevel)) {
        return {
          ok: false,
          reason: 'La diferencia de Poder (PL) supera el 20%. Nivelen su Ki o usen Pendientes Potara.',
        };
      }
      if (!player.knowsFusionDance) {
        return { ok: false, reason: 'Primero aprende la Danza Metamoru (500,000 Zeni) en el menú de Fusión.' };
      }
    } else {
      const hasA = player.inventory.some((i) => i.id === 'pendientes_pothala' && i.count > 0);
      if (!hasA) {
        return { ok: false, reason: 'Necesitas Pendientes Potara (Tienda Suprema o Super Bosses).' };
      }
    }

    const req: import('../src/shared/types.ts').FusionRequestState = {
      id: `freq_${crypto.randomBytes(3).toString('hex')}`,
      fromId: player.id,
      fromName: player.name,
      fromRace: player.race,
      fromPL: player.powerLevel,
      toId: target.id,
      kind,
      createdAt: now,
      expiresAt: now + 60_000,
    };
    const list = (this.fusionRequests.get(target.id) ?? []).filter((r) => r.expiresAt > now);
    list.push(req);
    this.fusionRequests.set(target.id, list);
    this.pushSelfSync(
      target,
      `¡${player.name} te envió una solicitud de Fusión ${kind === 'pothala' ? 'Potara' : 'Metamoru'}! Revisa tu Panel Social.`,
    );
    return {
      ok: true,
      message: `Solicitud de Fusión ${kind === 'pothala' ? 'Potara' : 'Metamoru'} enviada a ${target.name}.`,
      player: this.clonePlayer(player),
    };
  }

  respondPlayerFusion(
    playerId: string,
    requestId: string,
    accept: boolean,
  ): { ok: boolean; reason?: string; message?: string; player?: PlayerState } {
    const target = this.players.get(playerId);
    if (!target) return { ok: false, reason: 'Jugador no encontrado.' };
    const now = Date.now();
    const list = (this.fusionRequests.get(target.id) ?? []).filter((r) => r.expiresAt > now);
    const idx = list.findIndex((r) => r.id === requestId);
    if (idx === -1) return { ok: false, reason: 'Solicitud expirada o no encontrada.' };
    const [req] = list.splice(idx, 1);
    this.fusionRequests.set(target.id, list);

    const host = this.players.get(req.fromId);
    if (!host) return { ok: false, reason: 'El jugador que solicitó ya no está conectado.' };
    if (!accept) {
      this.pushSelfSync(host, `${target.name} rechazó la solicitud de Fusión.`);
      return { ok: true, message: 'Solicitud rechazada.', player: this.clonePlayer(target) };
    }

    const fusionName = makeFusionName(host.name, target.name);
    const durationMs = req.kind === 'pothala' ? FUSION_CONFIG.POTARA_DURATION_MS : FUSION_CONFIG.DANCE_DURATION_MS;
    const mult = req.kind === 'pothala' ? FUSION_CONFIG.POTARA_PLAYER_STAT_MULT : FUSION_CONFIG.DANCE_PLAYER_STAT_MULT;
    const bonusCrit = req.kind === 'pothala' ? FUSION_CONFIG.POTARA_BONUS_CRIT_PCT : 0;

    host.fusion = {
      active: true,
      kind: req.kind,
      fusionName,
      endsAt: now + durationMs,
      cooldownUntil: req.kind === 'pothala' ? 0 : now + FUSION_CONFIG.DANCE_COOLDOWN_MS,
      bonusDamageMult: mult,
      partnerId: target.id,
      partnerName: target.name,
      partnerRace: target.race,
      isCopilot: false,
      bonusCritPct: bonusCrit,
      statFormula: req.kind === 'pothala' ? 'player_potara' : 'player_dance',
      danceStartedAt: now,
      partnerStatsBonus: {
        maxHp: target.stats.maxHp,
        maxKi: target.stats.maxKi,
        attack: target.stats.attack,
        defense: target.stats.defense,
      },
    };
    target.fusion = {
      active: true,
      kind: req.kind,
      fusionName,
      endsAt: now + durationMs,
      cooldownUntil: req.kind === 'pothala' ? 0 : now + FUSION_CONFIG.DANCE_COOLDOWN_MS,
      bonusDamageMult: mult,
      partnerId: host.id,
      partnerName: host.name,
      partnerRace: host.race,
      isCopilot: true,
      bonusCritPct: bonusCrit,
      statFormula: req.kind === 'pothala' ? 'player_potara' : 'player_dance',
      danceStartedAt: now,
    };
    target.copilotHostId = host.id;
    recalculateStats(host);
    host.stats.hp = host.stats.maxHp;
    host.stats.ki = host.stats.maxKi;

    this.broadcastToZone(host.zoneId, {
      type: 'combat_vfx',
      sourceId: host.id,
      vfx: req.kind === 'pothala' ? 'potara_flash' : 'dance_flash',
      origin: { ...host.position, y: host.position.y + 1.5 },
      target: { ...host.position, y: host.position.y + 1.5 },
      color: req.kind === 'pothala' ? '#facc15' : '#fef08a',
    });
    this.broadcastToZone(host.zoneId, { type: 'player_updated', player: this.toSnapshot(host) });
    this.broadcastGlobal({
      type: 'global_announcement',
      message: `¡${host.name} y ${target.name} se fusionaron en ${fusionName} (${req.kind === 'pothala' ? 'POTARA ×1.40' : 'METAMORU ×1.25'})!`,
      tone: 'boss',
    });
    this.pushSelfSync(host, `¡Fusión ${fusionName} completa! Controlas el cuerpo (${Math.round(durationMs / 60_000)} min).`);
    return {
      ok: true,
      message: `¡Te fusionaste con ${host.name} como Copiloto / Artillero en ${fusionName}!`,
      player: this.clonePlayer(target),
    };
  }

  copilotSupportAction(
    playerId: string,
    action: 'heal' | 'recharge_ki' | 'support_blast',
  ): { ok: boolean; reason?: string; message?: string; player?: PlayerState } {
    const copilot = this.players.get(playerId);
    if (!copilot || !copilot.fusion.active || !copilot.fusion.isCopilot || !copilot.copilotHostId) {
      return { ok: false, reason: 'No estás en modo Copiloto de Fusión.' };
    }
    const host = this.players.get(copilot.copilotHostId);
    if (!host) return { ok: false, reason: 'El anfitrión ya no está conectado.' };
    const now = Date.now();
    if (action === 'heal') {
      const amt = Math.round(host.stats.maxHp * 0.18);
      host.stats.hp = Math.min(host.stats.maxHp, host.stats.hp + amt);
      this.pushSelfSync(host, `Copiloto ${copilot.name} te curó +${amt} HP.`);
      return { ok: true, message: `Curaste a ${host.name} (+${amt} HP).`, player: this.clonePlayer(copilot) };
    }
    if (action === 'recharge_ki') {
      const amt = Math.round(host.stats.maxKi * 0.25);
      host.stats.ki = Math.min(host.stats.maxKi, host.stats.ki + amt);
      this.pushSelfSync(host, `Copiloto ${copilot.name} recargó +${amt} Ki.`);
      return { ok: true, message: `Recargaste el Ki de ${host.name} (+${amt} Ki).`, player: this.clonePlayer(copilot) };
    }
    // support_blast
    const mobs = this.mobsByZone.get(host.zoneId) ?? [];
    const targetMob = mobs
      .filter((m) => m.alive)
      .sort((a, b) => distance3D(host.position, a.position) - distance3D(host.position, b.position))[0];
    if (!targetMob) return { ok: false, reason: 'No hay enemigos cerca para disparar.' };
    this.applyDamageToMob(host, targetMob, 1.5, now, 'ARTILLERO FUSIÓN');
    return { ok: true, message: `¡Disparaste fuego de apoyo sobre ${targetMob.name}!`, player: this.clonePlayer(copilot) };
  }

  triggerPothalaFusion(
    playerId: string,
    kind: 'pothala' | 'dance' = 'pothala',
  ): { ok: boolean; reason?: string; message?: string; player?: PlayerState } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, reason: 'Jugador no encontrado.' };
    if (!player.disciple.unlocked) {
      return {
        ok: false,
        reason: 'Derrota a Broly (Fase Base → Super Saiyajin) en Planeta Namek para desbloquear tu Discípulo.',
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
    if (kind !== 'pothala' && now < player.fusion.cooldownUntil) {
      const remMin = Math.max(1, Math.ceil((player.fusion.cooldownUntil - now) / 60_000));
      return { ok: false, reason: `Danza Metamoru en enfriamiento (${remMin} min). Usa Pendientes Potara para fusionarte sin cooldown.` };
    }
    if (kind === 'pothala') {
      const earrings = player.inventory.find((i) => i.id === 'pendientes_pothala' && i.count > 0);
      if (!earrings) {
        return {
          ok: false,
          reason:
            'Consigue los Pendientes Potara en la Tienda Suprema o derrotando Super Bosses.',
        };
      }
    }

    const fusionName = makeFusionName(player.name, player.disciple.name);
    const durationMs = kind === 'pothala' ? FUSION_CONFIG.POTARA_DURATION_MS : FUSION_CONFIG.DANCE_DURATION_MS;
    const mult = kind === 'pothala' ? FUSION_CONFIG.POTARA_DISCIPLE_STAT_MULT : FUSION_CONFIG.DANCE_DISCIPLE_STAT_MULT;
    player.fusion = {
      active: true,
      kind,
      fusionName,
      endsAt: now + durationMs,
      cooldownUntil: kind === 'pothala' ? 0 : now + FUSION_CONFIG.DANCE_COOLDOWN_MS,
      bonusDamageMult: mult,
      partnerName: player.disciple.name,
      partnerRace: player.disciple.race,
      partnerEquipped: { ...player.disciple.equipped },
      isCopilot: false,
      bonusCritPct: 0,
      statFormula: kind === 'pothala' ? 'disciple_potara' : 'disciple_dance',
      danceStartedAt: now,
    };
    recalculateStats(player);
    player.stats.hp = player.stats.maxHp;
    player.stats.ki = player.stats.maxKi;
    this.broadcastToZone(player.zoneId, {
      type: 'combat_vfx',
      sourceId: player.id,
      vfx: kind === 'pothala' ? 'potara_flash' : 'dance_flash',
      origin: { ...player.position, y: player.position.y + 1.5 },
      target: { ...player.position, y: player.position.y + 1.5 },
      color: kind === 'pothala' ? '#facc15' : '#fef08a',
    });
    this.broadcastToZone(player.zoneId, {
      type: 'player_updated',
      player: this.toSnapshot(player),
    });
    const transferPct = kind === 'pothala' ? 100 : 50;
    this.broadcastGlobal({
      type: 'global_announcement',
      message: `¡${player.name} y ${player.disciple.name} se fusionaron en ${fusionName} (${kind === 'pothala' ? 'Potara +100% Stats · Sin Cooldown' : 'Danza Metamoru +50% Stats'})!`,
      tone: 'info',
    });
    return {
      ok: true,
      message:
        kind === 'pothala'
          ? `¡Fusión Potara ${fusionName} activa 15 min (+${transferPct}% de todas las stats de tu Discípulo y equipo mezclado)!`
          : `¡Fusión Metamoru ${fusionName} activa 10 min (+${transferPct}% de todas las stats de tu Discípulo y equipo mezclado)!`,
      player: this.clonePlayer(player),
    };
  }

  cancelFusion(playerId: string): { ok: boolean; player?: PlayerState } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false };
    const partnerId = player.fusion.partnerId;
    player.fusion.active = false;
    player.fusion.kind = 'none';
    player.fusion.fusionName = '';
    player.fusion.bonusDamageMult = 1;
    player.fusion.partnerId = undefined;
    player.fusion.partnerName = undefined;
    player.fusion.partnerRace = undefined;
    player.fusion.partnerEquipped = undefined;
    player.fusion.partnerStatsBonus = undefined;
    player.fusion.bonusCritPct = 0;
    player.fusion.isCopilot = false;
    player.copilotHostId = null;
    recalculateStats(player);

    if (partnerId) {
      const partner = this.players.get(partnerId);
      if (partner) {
        partner.fusion.active = false;
        partner.fusion.kind = 'none';
        partner.fusion.fusionName = '';
        partner.fusion.bonusDamageMult = 1;
        partner.fusion.partnerId = undefined;
        partner.fusion.partnerName = undefined;
        partner.fusion.partnerStatsBonus = undefined;
        partner.fusion.bonusCritPct = 0;
        partner.fusion.isCopilot = false;
        partner.copilotHostId = null;
        recalculateStats(partner);
        this.pushSelfSync(partner, 'La fusión ha terminado.');
        this.broadcastToZone(partner.zoneId, { type: 'player_updated', player: this.toSnapshot(partner) });
      }
    }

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
    clans: Array<{ id: string; name: string; tag: string; level: number; memberCount: number; maxMembers: number; defBonusPct: number; kiRegenBonusPct: number }>;
    nearbyPlayers: Array<{ id: string; name: string; race: RaceId; powerLevel: number; clanTag: string | null; zoneId: ZoneId }>;
    tournament: TournamentState;
    ranking: TournamentRankEntry[];
    trade: TradeSessionState | null;
    pendingFusionRequests: import('../src/shared/types.ts').FusionRequestState[];
    clanWar: import('../src/shared/types.ts').ClanWarState;
  } {
    const player = this.players.get(playerId);
    const party = player?.partyId ? (this.parties.get(player.partyId) ?? null) : null;
    const clan = player?.clanId ? (this.clans.get(player.clanId) ?? null) : null;
    if (clan) {
      applyClanLevelStats(clan);
      clan.members = clan.members.map((m) => {
        const live = this.players.get(m.id);
        return {
          ...m,
          online: Boolean(live) || m.id.startsWith('npc_'),
          powerLevel: live ? live.powerLevel : m.powerLevel,
          zoneId: live ? live.zoneId : m.zoneId,
        };
      });
    }
    const clans = [...this.clans.values()].map((c) => {
      applyClanLevelStats(c);
      return {
        id: c.id,
        name: c.name,
        tag: c.tag,
        level: c.level,
        memberCount: c.members.length,
        maxMembers: c.maxMembers ?? 15,
        defBonusPct: c.defBonusPct,
        kiRegenBonusPct: c.kiRegenBonusPct,
      };
    });
    const nearbyPlayers = player
      ? [...this.players.values()]
          .filter((p) => p.id !== player.id)
          .map((p) => ({
            id: p.id,
            name: p.name,
            race: p.race,
            powerLevel: p.powerLevel,
            clanTag: p.clanTag,
            zoneId: p.zoneId,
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

    const now = Date.now();
    const pendingFusionRequests = (this.fusionRequests.get(playerId) ?? []).filter((r) => r.expiresAt > now);
    this.fusionRequests.set(playerId, pendingFusionRequests);

    return {
      party: party ? { ...party, members: party.members.map((m) => ({ ...m })) } : null,
      clan: clan
        ? { ...clan, members: [...clan.members], chatLog: clan.chatLog.slice(-30) }
        : null,
      clans,
      nearbyPlayers,
      tournament: this.getOrCreateTournament(playerId),
      ranking: this.getTournamentRanking(),
      trade: this.trades.get(playerId) ?? null,
      pendingFusionRequests,
      clanWar: { ...this.clanWar, crystals: this.clanWar.crystals.map((c) => ({ ...c })) },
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
    payWith: 'zeni' | 'gems' = 'zeni',
  ): { ok: boolean; reason?: string; clan?: ClanState; player?: PlayerState } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, reason: 'Jugador no encontrado.' };
    if (player.clanId) return { ok: false, reason: 'Ya perteneces a un clan.' };
    const cleanName = name.trim().slice(0, 20);
    const cleanTag = tag.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
    if (cleanName.length < 3 || cleanTag.length < 2) {
      return { ok: false, reason: 'Nombre mín. 3 letras y etiqueta de 2–4 caracteres.' };
    }
    if (payWith === 'gems') {
      if ((player.gems ?? 0) < CLAN_CREATE_COST_GEMS) {
        return { ok: false, reason: `Crear un clan cuesta ${CLAN_CREATE_COST_GEMS} Cristales Divinos.` };
      }
      player.gems = (player.gems ?? 0) - CLAN_CREATE_COST_GEMS;
    } else {
      if (player.zeni < CLAN_CREATE_COST_ZENI) {
        return {
          ok: false,
          reason: `Crear un clan cuesta ${CLAN_CREATE_COST_ZENI.toLocaleString('es-ES')} Zeni (o ${CLAN_CREATE_COST_GEMS} Cristales).`,
        };
      }
      player.zeni -= CLAN_CREATE_COST_ZENI;
    }
    const id = `clan_${crypto.randomBytes(3).toString('hex')}`;
    const clan: ClanState = {
      id,
      name: cleanName,
      tag: cleanTag,
      leaderId: player.id,
      leaderName: player.name,
      level: 1,
      xp: 0,
      xpToNext: 1000,
      maxMembers: 15,
      donations: 0,
      treasuryZeni: 0,
      treasuryGems: 0,
      emblemColor: '#38bdf8',
      members: [
        {
          id: player.id,
          name: player.name,
          race: player.race,
          powerLevel: player.powerLevel,
          role: 'leader',
          contribution: 100,
          online: true,
          zoneId: player.zoneId,
        },
      ],
      chatLog: [
        {
          id: `cmsg_${Date.now()}`,
          sender: 'Sistema',
          text: `¡Clan ${cleanName} [${cleanTag}] fundado por ${player.name}!`,
          at: Date.now(),
          kind: 'system',
        },
      ],
      defBonusPct: 6,
      kiRegenBonusPct: 8,
      warWins: 0,
    };
    applyClanLevelStats(clan);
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
    applyClanLevelStats(clan);
    if (clan.members.length >= (clan.maxMembers ?? 15)) {
      return { ok: false, reason: `Este clan está lleno (${clan.members.length}/${clan.maxMembers ?? 15}).` };
    }
    clan.members.push({
      id: player.id,
      name: player.name,
      race: player.race,
      powerLevel: player.powerLevel,
      role: 'member',
      contribution: 0,
      online: true,
      zoneId: player.zoneId,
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

  promoteClanMember(
    playerId: string,
    targetMemberId: string,
    newRole: 'captain' | 'member',
  ): { ok: boolean; reason?: string; message?: string; clan?: ClanState } {
    const player = this.players.get(playerId);
    if (!player || !player.clanId) return { ok: false, reason: 'No estás en un clan.' };
    const clan = this.clans.get(player.clanId);
    if (!clan || clan.leaderId !== player.id) return { ok: false, reason: 'Solo el Líder puede cambiar rangos.' };
    const member = clan.members.find((m) => m.id === targetMemberId);
    if (!member) return { ok: false, reason: 'Miembro no encontrado.' };
    if (member.role === 'leader') return { ok: false, reason: 'No puedes cambiar el rango del Líder.' };
    member.role = newRole;
    return {
      ok: true,
      message: `${member.name} ahora es ${newRole === 'captain' ? 'Sub-Líder / Capitán' : 'Miembro'}.`,
      clan,
    };
  }

  kickClanMember(
    playerId: string,
    targetMemberId: string,
  ): { ok: boolean; reason?: string; message?: string; clan?: ClanState } {
    const player = this.players.get(playerId);
    if (!player || !player.clanId) return { ok: false, reason: 'No estás en un clan.' };
    const clan = this.clans.get(player.clanId);
    if (!clan) return { ok: false, reason: 'Clan no encontrado.' };
    const me = clan.members.find((m) => m.id === player.id);
    if (!me || (me.role !== 'leader' && me.role !== 'captain')) {
      return { ok: false, reason: 'Solo el Líder o Sub-Líder puede expulsar miembros.' };
    }
    const target = clan.members.find((m) => m.id === targetMemberId);
    if (!target || target.role === 'leader') return { ok: false, reason: 'No puedes expulsar a este miembro.' };
    clan.members = clan.members.filter((m) => m.id !== targetMemberId);
    const live = this.players.get(targetMemberId);
    if (live) {
      live.clanId = null;
      live.clanTag = null;
      this.pushSelfSync(live, `Fuiste expulsado del clan ${clan.name}.`);
    }
    return { ok: true, message: `${target.name} fue expulsado del clan.`, clan };
  }

  private addClanXp(clan: ClanState, amount: number): boolean {
    if (clan.level >= CLAN_MAX_LEVEL) return false;
    clan.xp = (clan.xp ?? 0) + amount;
    let leveledUp = false;
    while (clan.level < CLAN_MAX_LEVEL) {
      applyClanLevelStats(clan);
      const needed = clan.xpToNext ?? 1000;
      if (needed <= 0 || (clan.xp ?? 0) < needed) break;
      clan.xp = (clan.xp ?? 0) - needed;
      clan.level += 1;
      leveledUp = true;
    }
    applyClanLevelStats(clan);
    if (leveledUp) {
      this.broadcastGlobal({
        type: 'global_announcement',
        message: `¡El Clan ${clan.name} [${clan.tag}] subió a Nivel ${clan.level}!`,
        tone: 'boss',
      });
    }
    return leveledUp;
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
    clan.treasuryZeni = (clan.treasuryZeni ?? 0) + SOCIAL_CONSTANTS.CLAN_DONATE_AMOUNT;
    const member = clan.members.find((m) => m.id === player.id);
    if (member) member.contribution = (member.contribution ?? 0) + 50;
    this.addClanXp(clan, 250);
    return {
      ok: true,
      message: `Donaste ${SOCIAL_CONSTANTS.CLAN_DONATE_AMOUNT} Zeni (+250 EXP Clan, +50 Contribución).`,
      clan,
      player: this.clonePlayer(player),
    };
  }

  teleportToClanLeader(playerId: string): { ok: boolean; reason?: string; message?: string; player?: PlayerState } {
    const player = this.players.get(playerId);
    if (!player || !player.clanId) return { ok: false, reason: 'No estás en un clan.' };
    const clan = this.clans.get(player.clanId);
    if (!clan) return { ok: false, reason: 'Clan no encontrado.' };
    const now = Date.now();
    if ((player.leaderTeleportCooldownUntil ?? 0) > now) {
      const rem = Math.max(1, Math.ceil(((player.leaderTeleportCooldownUntil ?? 0) - now) / 60_000));
      return { ok: false, reason: `Teletransporte al Líder en cooldown (${rem} min).` };
    }
    const leader = this.players.get(clan.leaderId);
    if (!leader) return { ok: false, reason: 'El Líder del clan no está conectado ahora.' };
    if (leader.id === player.id) return { ok: false, reason: 'Tú eres el Líder del clan.' };
    player.zoneId = leader.zoneId;
    player.position = { x: leader.position.x + 2.5, y: leader.position.y, z: leader.position.z + 2.0 };
    player.leaderTeleportCooldownUntil = now + CLAN_LEADER_TELEPORT_COOLDOWN_MS;
    for (const c of this.sockets) {
      if (c.playerId === player.id) c.zoneId = leader.zoneId;
    }
    return {
      ok: true,
      message: `Teletransportado junto al Líder ${leader.name}.`,
      player: this.clonePlayer(player),
    };
  }

  requestClanSenzu(playerId: string): { ok: boolean; reason?: string; clan?: ClanState } {
    const player = this.players.get(playerId);
    if (!player || !player.clanId) return { ok: false, reason: 'Únete a un clan primero.' };
    const clan = this.clans.get(player.clanId);
    if (!clan) return { ok: false, reason: 'Clan no encontrado.' };
    const reqMsg: import('../src/shared/types.ts').ClanChatMessage = {
      id: `srq_${Date.now()}`,
      sender: player.name,
      text: `${player.name} solicita Semillas del Ermitaño (0/3).`,
      at: Date.now(),
      kind: 'senzu_request',
      requestId: `senzu_${crypto.randomBytes(3).toString('hex')}`,
      requestedBy: player.id,
      donatedCount: 0,
      targetCount: 3,
    };
    clan.chatLog.push(reqMsg);
    if (clan.chatLog.length > 40) clan.chatLog.shift();
    this.broadcastGlobal({ type: 'clan_chat', clanId: clan.id, message: reqMsg });
    return { ok: true, clan };
  }

  donateClanSenzu(playerId: string, requestId: string): { ok: boolean; reason?: string; message?: string; clan?: ClanState; player?: PlayerState } {
    const player = this.players.get(playerId);
    if (!player || !player.clanId) return { ok: false, reason: 'Únete a un clan primero.' };
    const clan = this.clans.get(player.clanId);
    if (!clan) return { ok: false, reason: 'Clan no encontrado.' };
    const msg = clan.chatLog.find((m) => m.kind === 'senzu_request' && m.requestId === requestId);
    if (!msg) return { ok: false, reason: 'Solicitud de Semillas no encontrada.' };
    if ((msg.donatedCount ?? 0) >= (msg.targetCount ?? 3)) {
      return { ok: false, reason: 'Esta solicitud ya fue completada.' };
    }
    const senzu = player.inventory.find((i) => i.id === 'senzu');
    if (!senzu || senzu.count < 1) return { ok: false, reason: 'No tienes Semillas del Ermitaño.' };
    senzu.count -= 1;
    msg.donatedCount = (msg.donatedCount ?? 0) + 1;
    msg.text = `${msg.sender} solicita Semillas del Ermitaño (${msg.donatedCount}/${msg.targetCount ?? 3}).`;
    const requester = msg.requestedBy ? this.players.get(msg.requestedBy) : undefined;
    if (requester) {
      this.addInventoryItem(requester, 'senzu', 1, false);
      this.pushSelfSync(requester, `${player.name} te donó 1 Semilla del Ermitaño.`);
    }
    const member = clan.members.find((m) => m.id === player.id);
    if (member) member.contribution = (member.contribution ?? 0) + 25;
    this.addClanXp(clan, 80);
    return {
      ok: true,
      message: '¡Donaste 1 Semilla (+25 Contribución, +80 EXP Clan)!',
      clan,
      player: this.clonePlayer(player),
    };
  }

  enterClanRedRibbonDungeon(playerId: string): { ok: boolean; reason?: string; message?: string; player?: PlayerState; mobs?: MobState[]; loot?: LootDrop[]; players?: RemotePlayerSnapshot[] } {
    const player = this.players.get(playerId);
    if (!player || !player.clanId) return { ok: false, reason: 'Necesitas pertenecer a un clan.' };
    const clan = this.clans.get(player.clanId);
    if (!clan) return { ok: false, reason: 'Clan no encontrado.' };
    const me = clan.members.find((m) => m.id === player.id);
    if (!me || (me.role !== 'leader' && me.role !== 'captain')) {
      return { ok: false, reason: 'Solo el Líder o Sub-Líder puede abrir el Asalto de Clan.' };
    }
    const today = new Date().toISOString().slice(0, 10);
    if (clan.dungeonLastRunDay === today) {
      return { ok: false, reason: 'El Asalto de Clan a la Base Red Ribbon ya se completó hoy (1 vez/día).' };
    }
    clan.dungeonLastRunDay = today;
    this.addClanXp(clan, 350);
    clan.chatLog.push({
      id: `cdng_${Date.now()}`,
      sender: 'Sistema',
      text: `¡${player.name} abrió la Mazmorra de Clan: Asalto a la Base Red Ribbon!`,
      at: Date.now(),
      kind: 'system',
    });
    return this.enterRedRibbonRaid(playerId);
  }

  startOrJoinClanWar(playerId: string): { ok: boolean; reason?: string; message?: string; clanWar?: import('../src/shared/types.ts').ClanWarState } {
    const player = this.players.get(playerId);
    if (!player || !player.clanId) return { ok: false, reason: 'Únete a un clan para entrar a la Guerra de Clanes.' };
    const clan = this.clans.get(player.clanId);
    if (!clan) return { ok: false, reason: 'Clan no encontrado.' };
    const now = Date.now();
    if (!this.clanWar.active) {
      const otherClan = [...this.clans.values()].find((c) => c.id !== clan.id) ?? {
        id: 'clan_rival_z',
        name: 'Ejército Freezer',
        tag: 'FRZ',
      };
      this.clanWar = {
        active: true,
        warId: `war_${crypto.randomBytes(3).toString('hex')}`,
        startedAt: now,
        endsAt: now + CLAN_WAR_CONFIG.DURATION_MS,
        targetScore: CLAN_WAR_CONFIG.TARGET_SCORE,
        clanA: { id: clan.id, name: clan.name, tag: clan.tag, score: 0, members: [player.id] },
        clanB: { id: otherClan.id, name: otherClan.name, tag: otherClan.tag, score: 0, members: [] },
        crystals: CLAN_WAR_CONFIG.CRYSTAL_IDS.map((id) => ({
          id,
          name: CLAN_WAR_CRYSTAL_META[id].name,
          ownerClanId: null,
          ownerClanTag: null,
          ownerClanName: null,
          capturePct: 0,
          color: CLAN_WAR_CRYSTAL_META[id].color,
        })),
        winnerClanId: null,
        winnerClanName: null,
        statusText: `¡Guerra activa: ${clan.name} [${clan.tag}] vs ${otherClan.name} [${otherClan.tag}]!`,
        nextScheduleText: 'En curso — ¡Captura los 3 Cristales (Norte, Centro, Sur)!',
      };
      this.nextClanWarTickAt = now + CLAN_WAR_CONFIG.CRYSTAL_TICK_MS;
      this.broadcastGlobal({
        type: 'global_announcement',
        message: `¡GUERRA DE CLANES INICIADA! ${clan.name} vs ${otherClan.name} (Primero a 2,000 pts)!`,
        tone: 'boss',
      });
    } else if (this.clanWar.clanA?.id === clan.id) {
      if (!this.clanWar.clanA.members.includes(player.id) && this.clanWar.clanA.members.length < CLAN_WAR_CONFIG.MAX_PER_SIDE) {
        this.clanWar.clanA.members.push(player.id);
      }
    } else if (this.clanWar.clanB?.id === clan.id) {
      if (!this.clanWar.clanB.members.includes(player.id) && this.clanWar.clanB.members.length < CLAN_WAR_CONFIG.MAX_PER_SIDE) {
        this.clanWar.clanB.members.push(player.id);
      }
    }
    return {
      ok: true,
      message: `¡Ingresaste a la Guerra de Clanes! Captura los Cristales Norte, Centro y Sur.`,
      clanWar: this.clanWar,
    };
  }

  captureClanWarCrystal(
    playerId: string,
    crystalId: 'norte' | 'centro' | 'sur',
  ): { ok: boolean; reason?: string; message?: string; clanWar?: import('../src/shared/types.ts').ClanWarState } {
    const player = this.players.get(playerId);
    if (!player || !player.clanId) return { ok: false, reason: 'Necesitas un clan.' };
    if (!this.clanWar.active) return { ok: false, reason: 'No hay Guerra de Clanes activa ahora.' };
    const clan = this.clans.get(player.clanId);
    const crystal = this.clanWar.crystals.find((c) => c.id === crystalId);
    if (!clan || !crystal) return { ok: false, reason: 'Cristal inválido.' };
    crystal.ownerClanId = clan.id;
    crystal.ownerClanTag = clan.tag;
    crystal.ownerClanName = clan.name;
    crystal.capturePct = 100;
    if (this.clanWar.clanA?.id === clan.id) this.clanWar.clanA.score += CLAN_WAR_CONFIG.KILL_POINTS;
    else if (this.clanWar.clanB?.id === clan.id) this.clanWar.clanB.score += CLAN_WAR_CONFIG.KILL_POINTS;
    return {
      ok: true,
      message: `¡Tu clan [${clan.tag}] capturó ${crystal.name}! (+10 pts cada 5s)`,
      clanWar: this.clanWar,
    };
  }

  private tickClanWar(now: number): void {
    if (!this.clanWar.active) return;
    if (now >= this.nextClanWarTickAt) {
      this.nextClanWarTickAt = now + CLAN_WAR_CONFIG.CRYSTAL_TICK_MS;
      for (const c of this.clanWar.crystals) {
        if (!c.ownerClanId) continue;
        if (this.clanWar.clanA?.id === c.ownerClanId) this.clanWar.clanA.score += CLAN_WAR_CONFIG.CRYSTAL_POINTS_PER_TICK;
        else if (this.clanWar.clanB?.id === c.ownerClanId) this.clanWar.clanB.score += CLAN_WAR_CONFIG.CRYSTAL_POINTS_PER_TICK;
      }
    }
    const aScore = this.clanWar.clanA?.score ?? 0;
    const bScore = this.clanWar.clanB?.score ?? 0;
    if (now >= this.clanWar.endsAt || aScore >= this.clanWar.targetScore || bScore >= this.clanWar.targetScore) {
      const winner = aScore >= bScore ? this.clanWar.clanA : this.clanWar.clanB;
      this.clanWar.active = false;
      this.clanWar.winnerClanId = winner?.id ?? null;
      this.clanWar.winnerClanName = winner?.name ?? null;
      this.clanWar.statusText = winner ? `¡Victoria de ${winner.name} [${winner.tag}] (${Math.max(aScore, bScore)} pts)!` : 'Guerra finalizada.';
      if (winner) {
        this.supremeClanId = winner.id;
        this.supremeClanUntil = now + CLAN_WAR_CONFIG.SUPREME_TITLE_DURATION_MS;
        const winClan = this.clans.get(winner.id);
        if (winClan) {
          winClan.supremeTitleUntil = this.supremeClanUntil;
          winClan.warWins = (winClan.warWins ?? 0) + 1;
          winClan.treasuryGems = (winClan.treasuryGems ?? 0) + 20;
          this.addClanXp(winClan, 800);
        }
        // Grant War Chest rewards to participants
        for (const pid of winner.members) {
          const p = this.players.get(pid);
          if (!p) continue;
          this.addPlayerGems(p, 10);
          p.safeguardStones = (p.safeguardStones ?? 0) + 1;
          const raceSkills = getNroSkillsForRace(p.race).filter((s) => !s.isSecret);
          const pick = raceSkills[Math.floor(Math.random() * raceSkills.length)];
          if (pick) this.addSkillBook(p, makeBookId(pick.id, 5), 1);
          p.supremeClanTitleUntil = this.supremeClanUntil;
          this.pushSelfSync(p, '¡Cofre de Guerra recibido! +10 Cristales, +1 Salvaguarda, +1 Libro Nv.5 y título Clan Supremo (7d).');
        }
        this.broadcastGlobal({
          type: 'global_announcement',
          message: `¡${winner.name} es el nuevo CLAN SUPREMO DEL UNIVERSO por 7 días (+2% impuesto tiendas capitales)!`,
          tone: 'dragon',
        });
      }
    }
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
    const msg: import('../src/shared/types.ts').ClanChatMessage = {
      id: `cm_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      sender: player.name,
      text: clean,
      at: Date.now(),
      kind: 'chat',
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
      this.addPlayerPower(player, 180);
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

  // --- Actividades Diarias: Cuartel Patrulla Roja 3D, Cofres Ocultos y Habitación del Tiempo ---
  private todayKey(): string {
    return getGameClockState().dateKey;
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
        timeChamberSecondsLeft: 0,
        timeChamberActive: false,
        openedChests: saved.openedChests ? { ...saved.openedChests } : {},
        dailyProgress: {
          kills: Math.max(0, Math.round(saved.dailyProgress?.kills ?? 0)),
          bossKills: Math.max(0, Math.round(saved.dailyProgress?.bossKills ?? 0)),
          activities: Math.max(0, Math.round(saved.dailyProgress?.activities ?? 0)),
          quests: Math.max(0, Math.round(saved.dailyProgress?.quests ?? 0)),
        },
        claimedDailyGoals: Array.isArray(saved.claimedDailyGoals)
          ? [...new Set(saved.claimedDailyGoals.filter((id): id is string => typeof id === 'string'))]
          : [],
        dailyMobCrystalClaimed: Boolean(saved.dailyMobCrystalClaimed),
      };
    }
    return {
      dateKey: today,
      dungeonEntriesLeft: ADVENTURE_CONSTANTS.DUNGEON_DAILY_LIMIT,
      timeChamberSecondsLeft: 0,
      timeChamberActive: false,
      openedChests: {},
      dailyProgress: { kills: 0, bossKills: 0, activities: 0, quests: 0 },
      claimedDailyGoals: [],
      dailyMobCrystalClaimed: false,
    };
  }

  private cloneDailyActivities(daily: DailyActivitiesState): DailyActivitiesState {
    return {
      ...daily,
      openedChests: { ...daily.openedChests },
      dailyProgress: daily.dailyProgress
        ? { ...daily.dailyProgress }
        : { kills: 0, bossKills: 0, activities: 0, quests: 0 },
      claimedDailyGoals: [...(daily.claimedDailyGoals ?? [])],
      dailyMobCrystalClaimed: Boolean(daily.dailyMobCrystalClaimed),
    };
  }

  private recordDailyProgress(
    player: PlayerState,
    metric: 'kills' | 'bossKills' | 'activities' | 'quests',
    amount = 1,
  ): void {
    const da = this.ensureDailyActivities(player.dailyActivities);
    if (!da.dailyProgress) {
      da.dailyProgress = { kills: 0, bossKills: 0, activities: 0, quests: 0 };
    }
    da.dailyProgress[metric] = Math.max(0, (da.dailyProgress[metric] ?? 0) + amount);

    // Recompensa diaria del horario del juego: +2 Cristales Divinos al matar el primer enemigo del día
    let grantedDailyCrystals = false;
    if (metric === 'kills' && amount > 0 && !da.dailyMobCrystalClaimed) {
      da.dailyMobCrystalClaimed = true;
      player.gems = Math.max(0, Math.round(player.gems ?? 0)) + DAILY_MOB_CRYSTAL_REWARD;
      grantedDailyCrystals = true;
    }

    player.dailyActivities = da;
    if (grantedDailyCrystals) {
      this.pushSelfSync(
        player,
        `¡Recompensa diaria reclamada! +${DAILY_MOB_CRYSTAL_REWARD} Cristales Divinos por derrotar un enemigo hoy. Se reinicia a las 00:00 (Horario del juego).`,
      );
    }
  }

  private getGoalProgressValue(player: PlayerState, metric: string): number {
    const da = this.ensureDailyActivities(player.dailyActivities);
    const prog = da.dailyProgress ?? { kills: 0, bossKills: 0, activities: 0, quests: 0 };
    switch (metric) {
      case 'daily_kills':
        return prog.kills;
      case 'daily_boss_kills':
        return prog.bossKills;
      case 'daily_activities':
        return prog.activities;
      case 'daily_quests':
        return prog.quests;
      case 'total_kills':
        return player.kills;
      case 'power_level':
        return Math.floor(player.powerLevel);
      case 'best_phase':
        return player.bestExcursionPhase ?? 0;
      case 'dragon_balls':
        return player.dragonBallsCollected ?? 0;
      case 'disciple_unlocked':
        return player.disciple?.unlocked ? 1 : 0;
      default:
        return 0;
    }
  }

  getAdventureState(playerId: string): {
    ok: boolean;
    daily?: DailyActivitiesState;
    player?: PlayerState;
  } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false };
    player.dailyActivities = this.ensureDailyActivities(player.dailyActivities);
    return {
      ok: true,
      daily: this.cloneDailyActivities(player.dailyActivities),
      player: this.clonePlayer(player),
    };
  }

  claimGoal(
    playerId: string,
    goalId: string,
  ): {
    ok: boolean;
    reason?: string;
    message?: string;
    daily?: DailyActivitiesState;
    player?: PlayerState;
  } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, reason: 'Jugador no encontrado.' };
    const goal = PLAYER_GOALS.find((g) => g.id === goalId);
    if (!goal) return { ok: false, reason: 'Meta no encontrada.' };

    const daily = this.ensureDailyActivities(player.dailyActivities);
    player.dailyActivities = daily;
    if (!player.claimedMilestones) player.claimedMilestones = [];
    if (!daily.claimedDailyGoals) daily.claimedDailyGoals = [];

    const alreadyClaimed =
      goal.category === 'daily'
        ? daily.claimedDailyGoals.includes(goal.id)
        : player.claimedMilestones.includes(goal.id);
    if (alreadyClaimed) {
      return { ok: false, reason: 'Ya reclamaste la recompensa de esta meta.' };
    }

    const current = this.getGoalProgressValue(player, goal.metric);
    if (current < goal.target) {
      return {
        ok: false,
        reason: `Aún te falta progreso (${Math.min(current, goal.target)}/${goal.target}).`,
      };
    }

    if (goal.category === 'daily') {
      daily.claimedDailyGoals.push(goal.id);
    } else {
      player.claimedMilestones.push(goal.id);
    }

    const parts: string[] = [];
    if (goal.rewardZeni > 0) {
      player.zeni += goal.rewardZeni;
      parts.push(`+${goal.rewardZeni.toLocaleString('es-ES')} Zeni`);
    }
    if (goal.rewardStones && goal.rewardStones > 0) {
      this.addInventoryItem(player, 'piedra_mejora', goal.rewardStones, false);
      parts.push(`+${goal.rewardStones} Piedra${goal.rewardStones > 1 ? 's' : ''} ★`);
    }
    if (goal.rewardSenzu && goal.rewardSenzu > 0) {
      this.addInventoryItem(player, 'senzu', goal.rewardSenzu, false);
      parts.push(`+${goal.rewardSenzu} Semilla${goal.rewardSenzu > 1 ? 's' : ''}`);
    }
    if (goal.rewardPotential && goal.rewardPotential > 0) {
      player.potentialPoints += goal.rewardPotential;
      parts.push(`+${goal.rewardPotential} Potencial`);
    }
    if (goal.rewardGems && goal.rewardGems > 0) {
      this.addPlayerGems(player, goal.rewardGems);
      parts.push(`+${goal.rewardGems} Cristal${goal.rewardGems > 1 ? 'es' : ''}`);
    }

    return {
      ok: true,
      message: `¡Meta "${goal.title}" completada! ${parts.join(' · ')}`,
      daily: this.cloneDailyActivities(daily),
      player: this.clonePlayer(player),
    };
  }

  openHiddenChest(
    playerId: string,
    _chestId: string,
  ): {
    ok: boolean;
    reason?: string;
    message?: string;
    daily?: DailyActivitiesState;
    player?: PlayerState;
  } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, reason: 'Jugador no encontrado.' };
    return {
      ok: false,
      reason: 'Los cofres gratis fueron reemplazados por el sistema de Metas con recompensas balanceadas.',
    };
  }

  setTowerDeck(
    playerId: string,
    deck: 'ground' | 'karin' | 'kami',
  ): { ok: boolean; reason?: string; deck?: 'ground' | 'karin' | 'kami'; player?: PlayerState } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, reason: 'Jugador no encontrado.' };
    if (player.isDead) return { ok: false, reason: 'No puedes subir a la torre mientras estás derrotado.' };
    if (deck !== 'ground' && (player.zoneId !== 'montana_paozu' || player.currentSubZoneId !== 'torre_karin')) {
      return { ok: false, reason: 'Debes estar en Cumbre de Karin para subir a la torre.' };
    }

    const baseY = getGroundHeight(KARIN_TOWER_POS.x, KARIN_TOWER_POS.z, 'montana_paozu');
    if (deck === 'karin') {
      this.playerTowerDeck.set(playerId, 'karin');
      player.position = { x: KARIN_TOWER_POS.x, y: baseY + KARIN_DECK_HEIGHT + 0.1, z: KARIN_TOWER_POS.z + 10.5 };
    } else if (deck === 'kami') {
      this.playerTowerDeck.set(playerId, 'kami');
      player.position = { x: KARIN_TOWER_POS.x, y: baseY + KAMI_DECK_HEIGHT + 0.1, z: KARIN_TOWER_POS.z + 13.5 };
    } else {
      this.playerTowerDeck.delete(playerId);
      const gy = getGroundHeight(KARIN_TOWER_NPC_POS.x, KARIN_TOWER_NPC_POS.z + 4, 'montana_paozu');
      player.position = { x: KARIN_TOWER_NPC_POS.x, y: gy, z: KARIN_TOWER_NPC_POS.z + 4 };
    }
    player.isFlying = false;
    player.isCharging = false;

    if (deck !== 'ground') {
      if (player.disciple) {
        player.disciple.position = {
          x: player.position.x + 2.4,
          y: player.position.y,
          z: player.position.z,
        };
      }
      const zoneMobs = this.mobsByZone.get(player.zoneId) ?? [];
      for (const mob of zoneMobs) {
        if (mob.targetPlayerId === playerId) {
          mob.targetPlayerId = null;
          mob.aiState = 'patrol';
          mob.windupUntil = 0;
          this.broadcastToZone(player.zoneId, { type: 'mob_updated', mob });
        }
      }
    } else if (player.disciple) {
      player.disciple.position = {
        x: player.position.x + 2.8,
        y: player.position.y,
        z: player.position.z,
      };
    }

    this.broadcastToZone(
      player.zoneId,
      { type: 'player_updated', player: this.toSnapshot(player) },
      playerId,
    );
    return { ok: true, deck, player: this.clonePlayer(player) };
  }

  private handlePopoTrialDefeated(killer: PlayerState, mob: MobState): void {
    const zMobs = this.mobsByZone.get(mob.zoneId);
    if (zMobs) {
      const idx = zMobs.findIndex((m) => m.instanceId === mob.instanceId);
      if (idx !== -1) zMobs.splice(idx, 1);
    }
    this.mobLastHitAt.delete(mob.instanceId);
    this.nextBossSpecialAt.delete(mob.instanceId);
    this.bossDamageLedger.delete(mob.instanceId);

    const recipients = new Set<PlayerState>([killer]);
    if (mob.popoOwnerId) {
      const owner = this.players.get(mob.popoOwnerId);
      if (owner) recipients.add(owner);
    }

    for (const p of recipients) {
      if (!p.timeChamberUnlocked) {
        p.timeChamberUnlocked = true;
        this.pushSelfSync(
          p,
          '¡Venciste a Mr. Popo! Has desbloqueado permanentemente la Habitación del Tiempo.',
        );
        this.broadcastToZone('montana_paozu', {
          type: 'global_announcement',
          message: `¡${p.name} derrotó a Mr. Popo y desbloqueó la Habitación del Tiempo!`,
          tone: 'boss',
        });
      } else {
        this.pushSelfSync(
          p,
          '¡Volviste a vencer a Mr. Popo en el Palacio de Kamisama!',
        );
      }
    }
  }

  challengeMrPopo(playerId: string): {
    ok: boolean;
    reason?: string;
    message?: string;
    mob?: MobState;
    alreadyActive?: boolean;
  } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, reason: 'Jugador no encontrado.' };
    if (player.isDead || player.stats.hp <= 0) {
      return { ok: false, reason: 'No puedes desafiar a Mr. Popo mientras estás derrotado.' };
    }
    if (player.zoneId !== 'montana_paozu' || player.currentSubZoneId !== 'torre_karin') {
      return {
        ok: false,
        reason: 'Debes estar en el Palacio de Kamisama para desafiar a Mr. Popo.',
      };
    }

    const baseY = getGroundHeight(KARIN_TOWER_POS.x, KARIN_TOWER_POS.z, 'montana_paozu');
    const kamiDeckY = baseY + KAMI_DECK_HEIGHT + 0.36;
    if (this.playerTowerDeck.get(player.id) !== 'kami') {
      if (player.position.y >= baseY + KAMI_DECK_HEIGHT - 8) {
        this.playerTowerDeck.set(player.id, 'kami');
      } else {
        return {
          ok: false,
          reason: 'Sube al Palacio de Kamisama y habla con Kaiosama para pelear con Mr. Popo.',
        };
      }
    }

    const zoneMobs = this.mobsByZone.get('montana_paozu') ?? [];
    const existing = zoneMobs.find(
      (m) => m.alive && m.isPopoTrialBoss && m.popoOwnerId === player.id,
    );
    if (existing) {
      return {
        ok: true,
        alreadyActive: true,
        mob: existing,
        message: 'Mr. Popo ya está esperando en el Palacio de Kamisama.',
      };
    }

    const tpl = MOB_TEMPLATES.boss_mr_popo;
    const spawnPos = {
      x: KARIN_TOWER_POS.x,
      y: kamiDeckY,
      z: KARIN_TOWER_POS.z - 6.8,
    };
    const popo: MobState = {
      instanceId: `mob_popo_${crypto.randomBytes(3).toString('hex')}`,
      templateId: 'boss_mr_popo',
      name: tpl.name,
      archetype: 'boss',
      zoneId: 'montana_paozu',
      position: { ...spawnPos },
      spawnPos: { ...spawnPos },
      patrolTarget: { ...spawnPos },
      rotationY: Math.atan2(player.position.x - spawnPos.x, player.position.z - spawnPos.z),
      hp: tpl.maxHp,
      maxHp: tpl.maxHp,
      attack: tpl.attack,
      defense: tpl.defense,
      alive: true,
      respawnAt: Date.now() + 999_999_999,
      targetPlayerId: player.id,
      aiState: 'chase',
      windupUntil: 0,
      stunnedUntil: 0,
      nextAttackAt: Date.now() + 900,
      scale: tpl.scale,
      baseScale: tpl.scale,
      primaryColor: tpl.primaryColor,
      accentColor: tpl.accentColor,
      hitFlashUntil: 0,
      isPopoTrialBoss: true,
      popoOwnerId: player.id,
      regionalSubZoneId: 'torre_karin',
    };
    zoneMobs.push(popo);
    this.mobsByZone.set('montana_paozu', zoneMobs);
    this.broadcastToZone('montana_paozu', { type: 'mob_updated', mob: popo });

    return {
      ok: true,
      mob: popo,
      message: '¡Mr. Popo ha aparecido! Derrótalo para desbloquear la Habitación del Tiempo.',
    };
  }

  enterTimeChamber(playerId: string): {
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
    if (player.isDead) return { ok: false, reason: 'No puedes entrar mientras estás derrotado.' };
    if (player.zoneId === 'habitacion_tiempo') {
      return { ok: false, reason: 'Ya te encuentras dentro de la Habitación del Tiempo.' };
    }
    if (player.currentSubZoneId !== 'torre_karin') {
      return {
        ok: false,
        reason: 'Debes estar en el Palacio de Kamisama (Cumbre de Karin) para entrar a la Habitación del Tiempo.',
      };
    }
    if (!player.timeChamberUnlocked) {
      return {
        ok: false,
        reason: 'Habitación del Tiempo bloqueada. Habla con Kaiosama en el Palacio de Kamisama y vence a Mr. Popo.',
      };
    }
    this.playerTowerDeck.delete(player.id);
    const oldZone = player.zoneId;
    this.broadcastToZone(oldZone, { type: 'player_left', playerId }, playerId);
    player.zoneId = 'habitacion_tiempo';
    player.position = { ...ZONES.habitacion_tiempo.spawnPoint };
    player.isFlying = false;
    player.isCharging = false;
    player.stats.hp = player.stats.maxHp;
    player.stats.ki = player.stats.maxKi;
    this.syncDiscipleToZone(player);
    this.nextTimeChamberTickAt.set(player.id, Date.now() + 6000);
    for (const c of this.sockets) {
      if (c.playerId === playerId) c.zoneId = 'habitacion_tiempo';
    }
    this.broadcastToZone(
      'habitacion_tiempo',
      { type: 'player_updated', player: this.toSnapshot(player) },
      playerId,
    );
    return {
      ok: true,
      message: 'Entraste a la Habitación del Tiempo. Zona pacífica AFK: ganarás poder, potencial y Zeni automáticamente.',
      player: this.clonePlayer(player),
      mobs: [],
      loot: [],
      dragonBalls: [],
      players: this.getZoneRemotePlayers('habitacion_tiempo', playerId),
    };
  }

  exitTimeChamber(playerId: string): {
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
    this.nextTimeChamberTickAt.delete(player.id);
    this.playerTowerDeck.delete(player.id);
    const oldZone = player.zoneId;
    this.broadcastToZone(oldZone, { type: 'player_left', playerId }, playerId);
    player.zoneId = 'montana_paozu';
    player.currentSubZoneId = 'torre_karin';
    const spawn = ZONES.montana_paozu.spawnPoint;
    const gy = getGroundHeight(spawn.x, spawn.z, 'montana_paozu');
    player.position = { x: spawn.x, y: gy, z: spawn.z };
    player.isFlying = false;
    player.isCharging = false;
    this.syncDiscipleToZone(player);
    for (const c of this.sockets) {
      if (c.playerId === playerId) c.zoneId = 'montana_paozu';
    }
    this.broadcastToZone(
      'montana_paozu',
      { type: 'player_updated', player: this.toSnapshot(player) },
      playerId,
    );
    return {
      ok: true,
      message: 'Regresaste a Cumbre de Karin.',
      player: this.clonePlayer(player),
      mobs: this.getZoneMobs('montana_paozu'),
      loot: this.getZoneLoot('montana_paozu'),
      dragonBalls: this.getZoneDragonBalls('montana_paozu'),
      players: this.getZoneRemotePlayers('montana_paozu', playerId),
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
    return {
      ok: false,
      reason: 'La Habitación del Tiempo ahora está en lo alto del Palacio de Kamisama (Cumbre de Karin).',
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
    if (player.zoneId !== 'montana_paozu' || player.currentSubZoneId !== 'torre_karin') {
      return {
        ok: false,
        reason:
          'Debes hablar con Kaiosama en la Torre de Karin (Palacio de Kamisama) para comprar amuletos.',
      };
    }
    const def = AMULET_CATALOG[amuletId];
    if (!def) return { ok: false, reason: 'Amuleto inválido.' };
    const dur = AMULET_DURATIONS[durationKey];
    if (!dur) return { ok: false, reason: 'Duración inválida (usa 1h u 8h).' };

    const costGems = durationKey === '1h' ? def.price1h : def.price8h;
    const ownedGems = Math.max(0, Math.round(player.gems ?? 0));
    if (ownedGems < costGems) {
      return {
        ok: false,
        reason: `Necesitas ${costGems} Cristales Divinos para ${def.name} (${dur.label}). Tienes ${ownedGems}.`,
      };
    }

    player.gems = ownedGems - costGems;
    const now = Date.now();
    player.activeAmulets = player.activeAmulets ? { ...player.activeAmulets } : {};
    const currentExpiry = player.activeAmulets[amuletId] ?? 0;
    const baseTime = currentExpiry > now ? currentExpiry : now;
    player.activeAmulets[amuletId] = baseTime + dur.ms;

    return {
      ok: true,
      message: `¡Activaste ${def.name} (${def.nroName}) por ${dur.label} (-${costGems} Cristales Divinos)!`,
      player: this.clonePlayer(player),
    };
  }

  private resolveSenzuPlant(player: PlayerState, now = Date.now(), notify = false): void {
    const res = syncSenzuPlantState(player.senzuPlant, player.senzuLevel, now);
    player.senzuPlant = res.plant;
    if (res.upgradedToLevel !== null) {
      player.senzuLevel = res.upgradedToLevel;
      const entry = SENZU_LEVEL_TABLE[res.upgradedToLevel] ?? SENZU_LEVEL_TABLE[1];
      if (notify) {
        this.pushSelfSync(
          player,
          `¡Tu Planta Senzu y tus Semillas del Ermitaño subieron a Nivel ${res.upgradedToLevel}! (${entry.label} · Cap. ${entry.capacity})`,
        );
      }
    } else if (res.sproutedCount > 0 && notify) {
      this.pushSelfSync(
        player,
        `¡Brotó ${res.sproutedCount === 1 ? '1 Semilla del Ermitaño' : `${res.sproutedCount} Semillas del Ermitaño`} en tu planta de Aldea Aru (${res.plant.readyBeans}/${res.plant.maxBeans})!`,
      );
    } else {
      // Keep senzuLevel strictly aligned with plant level
      player.senzuLevel = Math.max(player.senzuLevel ?? 1, res.plant.level);
    }
  }

  harvestSenzuPlant(
    playerId: string,
  ): { ok: boolean; reason?: string; message?: string; collected?: number; player?: PlayerState } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, reason: 'Jugador no encontrado.' };
    const now = Date.now();
    this.resolveSenzuPlant(player, now, false);
    if (player.zoneId !== 'pueblo_aru' || (player.currentSubZoneId ?? 'aldea_aru') !== 'aldea_aru') {
      return {
        ok: false,
        reason: 'Debes viajar a Aldea Aru para recoger las semillas de tu planta.',
      };
    }
    const dist = Math.hypot(
      player.position.x - ARU_SENZU_PLANT_POS.x,
      player.position.z - ARU_SENZU_PLANT_POS.z,
    );
    if (dist > 14) {
      return {
        ok: false,
        reason: 'Acércate a la Planta Senzu en Aldea Aru para recoger las semillas.',
      };
    }
    const plant = player.senzuPlant!;
    if (plant.readyBeans <= 0) {
      const remaining = Math.max(0, SENZU_SPROUT_INTERVAL_MS - (now - plant.lastSproutAt));
      return {
        ok: false,
        reason: `Aún no hay semillas listas. La próxima brota en ${formatSenzuDuration(remaining)}.`,
        player: this.clonePlayer(player),
      };
    }
    const collected = plant.readyBeans;
    const wasFull = plant.readyBeans >= plant.maxBeans;
    plant.readyBeans = 0;
    if (wasFull || plant.lastSproutAt > now) {
      plant.lastSproutAt = now;
    }
    this.addInventoryItem(player, 'senzu', collected, false);
    return {
      ok: true,
      collected,
      message: `¡Recogiste ${collected} Semilla${collected === 1 ? '' : 's'} del Ermitaño de tu planta!`,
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
    const now = Date.now();
    this.resolveSenzuPlant(player, now, false);
    const plant = player.senzuPlant!;
    const current = clamp(Math.round(plant.level ?? player.senzuLevel ?? 1), 1, SENZU_MAX_LEVEL);
    if (current >= SENZU_MAX_LEVEL) {
      return { ok: false, reason: 'Tu Planta Senzu y tus Semillas ya están al nivel máximo (Nv. 10 - 100%).' };
    }
    if (plant.upgradingToLevel && plant.upgradeEndsAt && plant.upgradeEndsAt > now) {
      const rem = formatSenzuDuration(plant.upgradeEndsAt - now);
      return {
        ok: false,
        reason: `Ya hay una mejora en curso hacia Nivel ${plant.upgradingToLevel} (${rem} restantes).`,
        player: this.clonePlayer(player),
      };
    }
    const entry = SENZU_LEVEL_TABLE[current];
    const nextEntry = SENZU_LEVEL_TABLE[current + 1];
    if (player.zeni < entry.upgradeCostZeni) {
      return {
        ok: false,
        reason: `Necesitas ${entry.upgradeCostZeni.toLocaleString('es-ES')} Zeni para iniciar la mejora a Nivel ${current + 1}.`,
      };
    }
    player.zeni -= entry.upgradeCostZeni;
    plant.upgradingToLevel = current + 1;
    plant.upgradeStartedAt = now;
    plant.upgradeEndsAt = now + entry.upgradeDurationMs;
    const durLabel = formatSenzuDuration(entry.upgradeDurationMs);
    return {
      ok: true,
      message: `¡Mejora iniciada! Planta y Semillas subirán a Nivel ${current + 1} (${nextEntry.label}) en ${durLabel}.`,
      player: this.clonePlayer(player),
    };
  }

  // ==================== FASE 17: 16 SUB-ZONAS, 26 MISIONES, JEFES REGIONALES Y LOOT TABLES ====================

  travelSubZone(playerId: string, subZoneId: string, viaKarinTower = false): {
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
      const guide = getRegionUnlockGuide(sz.regionId);
      const reqMsg = guide
        ? `🔒 ${guide.unlocksLabel} bloqueado: derrota al Jefe ${guide.bossName} en ${guide.subZoneName} (${guide.regionName}) · Misión #${guide.questNumber} (Req. ${guide.requiredPL.toLocaleString('es-ES')} PL).`
        : 'Avanza en las misiones principales para desbloquear este planeta.';
      return { ok: false, reason: reqMsg };
    }

    if (player.powerLevel < sz.minPL) {
      return {
        ok: false,
        reason: `Necesitas ${sz.minPL.toLocaleString('es-ES')} de Poder para entrar a ${sz.name}.`,
      };
    }

    const currentRegion = this.getPlanetRegionForZone(player.zoneId);
    const crossingPlanet =
      !this.isPrivateRunZone(player.zoneId) && currentRegion !== sz.regionId;
    const isKarinSnakeWay =
      viaKarinTower &&
      player.currentSubZoneId === 'torre_karin' &&
      subZoneId === 'planeta_kaiosama' &&
      (this.isOnTowerDeck(player) || distance3D(player.position, KARIN_TOWER_NPC_POS) <= 16);
    if (crossingPlanet && !isKarinSnakeWay && !this.isNearSpaceship(player)) {
      return {
        ok: false,
        reason: 'Debes acercarte a la Nave Espacial para viajar a otro planeta.',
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

    this.playerTowerDeck.delete(player.id);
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

  private recordStoryAndBountyKill(player: PlayerState, mob: MobState): void {
    if (this.isPrivateRunZone(mob.zoneId) || mob.isEventMob || mob.isPopoTrialBoss) {
      return;
    }
    const tpl = MOB_TEMPLATES[mob.templateId];
    const isBoss = tpl?.archetype === 'boss' || mob.archetype === 'boss';
    const playerSubZone = player.currentSubZoneId ?? 'aldea_aru';
    const killSubZone = mob.regionalSubZoneId ?? playerSubZone;

    const qIdx = clamp(Math.round(player.storyQuestIndex ?? 0), 0, MAIN_QUEST_CHAIN_26.length);
    const activeStory = MAIN_QUEST_CHAIN_26[qIdx];
    if (activeStory) {
      if (!player.storyQuestProgress || player.storyQuestProgress.questIndex !== qIdx) {
        player.storyQuestProgress = { questIndex: qIdx, kills: 0, bossKills: 0 };
      }
      const storyTargetSub = SUB_ZONE_MAP[activeStory.subZoneId];
      const storyReq = getStoryQuestRequirement(activeStory);
      const inStoryArea = Boolean(
        storyTargetSub &&
          mob.zoneId === storyTargetSub.zoneId &&
          playerSubZone === activeStory.subZoneId &&
          killSubZone === activeStory.subZoneId,
      );
      if (inStoryArea) {
        if (storyReq.kind === 'kills') {
          player.storyQuestProgress.kills += 1;
        } else if (storyReq.kind === 'boss' && isBoss) {
          const matchesStoryBoss =
            !storyTargetSub?.regionalBossId ||
            !mob.regionalBossId ||
            mob.regionalBossId === storyTargetSub.regionalBossId;
          if (matchesStoryBoss) {
            player.storyQuestProgress.bossKills += 1;
          }
        }
      }
    }

    if (isBoss && mob.regionalBossId && (!mob.regionalSubZoneId || playerSubZone === mob.regionalSubZoneId)) {
      const bossSubId = mob.regionalSubZoneId ?? playerSubZone;
      const sz = SUB_ZONE_MAP[bossSubId];
      if (sz?.regionalBossId === mob.regionalBossId) {
        const list = new Set(player.defeatedRegionalBosses ?? []);
        list.add(sz.regionalBossId);
        player.defeatedRegionalBosses = [...list];
        const boss = REGIONAL_BOSS_MAP[sz.regionalBossId];
        if (boss?.unlocksRegionId) {
          const regs = new Set(player.unlockedRegions ?? ['tierra']);
          if (!regs.has(boss.unlocksRegionId)) {
            regs.add(boss.unlocksRegionId);
            player.unlockedRegions = [...regs];
            const targetRegName =
              WORLD_REGIONS.find((r) => r.id === boss.unlocksRegionId)?.name ??
              boss.unlocksRegionId;
            this.pushSelfSync(
              player,
              `¡Desbloqueaste ${targetRegName}! Derrotaste a ${boss.name} en ${sz.name}.`,
            );
          }
        }
      }
    }

    if (player.activeBounty && player.activeBounty.kills < player.activeBounty.targetKills) {
      const bounty = REPEATABLE_BOUNTIES.find((b) => b.id === player.activeBounty!.id);
      const bountySub = bounty ? SUB_ZONE_MAP[bounty.subZoneId] : undefined;
      if (
        bounty &&
        bountySub &&
        mob.zoneId === bountySub.zoneId &&
        playerSubZone === bounty.subZoneId &&
        killSubZone === bounty.subZoneId
      ) {
        player.activeBounty.kills = Math.min(
          player.activeBounty.targetKills,
          player.activeBounty.kills + 1,
        );
      }
    }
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
      return { ok: false, reason: `¡Completaste las ${MAIN_QUEST_CHAIN_26.length} misiones principales de la leyenda!` };
    }
    const q = MAIN_QUEST_CHAIN_26[idx];
    if (player.powerLevel < q.requiredPL) {
      return {
        ok: false,
        reason: `Necesitas ${q.requiredPL.toLocaleString('es-ES')} de Poder para completar "${q.title}".`,
      };
    }

    const req = getStoryQuestRequirement(q);
    if (!player.storyQuestProgress || player.storyQuestProgress.questIndex !== idx) {
      player.storyQuestProgress = { questIndex: idx, kills: 0, bossKills: 0 };
    }
    const targetSub = SUB_ZONE_MAP[q.subZoneId];
    if (req.kind === 'explore') {
      const inTarget =
        (player.currentSubZoneId ?? 'aldea_aru') === q.subZoneId &&
        (!targetSub || player.zoneId === targetSub.zoneId);
      if (!inTarget) {
        return {
          ok: false,
          reason: `Viaja primero a ${targetSub?.name ?? q.subZoneId} para completar esta misión.`,
        };
      }
    } else if (req.kind === 'kills') {
      if (player.storyQuestProgress.kills < req.target) {
        return {
          ok: false,
          reason: `Aún te falta derrotar enemigos en ${req.subZoneName} (${player.storyQuestProgress.kills}/${req.target}).`,
        };
      }
    } else if (req.kind === 'boss') {
      if (player.storyQuestProgress.bossKills < req.target) {
        return {
          ok: false,
          reason: `Debes derrotar al Jefe en ${req.subZoneName} (${player.storyQuestProgress.bossKills}/${req.target}).`,
        };
      }
    }

    player.storyQuestIndex = idx + 1;
    player.storyQuestProgress = { questIndex: idx + 1, kills: 0, bossKills: 0 };
    this.recordDailyProgress(player, 'quests', 1);
    player.zeni += q.rewardZeni;
    this.addPlayerPower(player, q.rewardPL);
    this.grantPlayerXp(player, Math.max(16, Math.round(q.rewardPL * 0.16)), Date.now());
    player.potentialPoints += q.rewardPotential;
    if (q.rewardStones > 0) {
      this.addInventoryItem(player, 'piedra_mejora', q.rewardStones, false);
    }
    let gemText = '';
    if (q.objectiveType === 'boss') {
      this.addPlayerGems(player, 1);
      gemText = ', +1 Cristal Divino';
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
      message: `Misión #${q.index} "${q.title}" completada: +${q.rewardZeni.toLocaleString('es-ES')} Z, +${q.rewardPL} PL, +${q.rewardPotential} PT${q.rewardStones > 0 ? `, +${q.rewardStones} Piedras ★` : ''}${gemText}.`,
      player: this.clonePlayer(player),
    };
  }

  acceptBounty(playerId: string, bountyId: string): {
    ok: boolean;
    reason?: string;
    message?: string;
    player?: PlayerState;
  } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, reason: 'Jugador no encontrado.' };
    const bounty = REPEATABLE_BOUNTIES.find((b) => b.id === bountyId);
    if (!bounty) return { ok: false, reason: 'Caza inválida.' };
    if (player.powerLevel < bounty.minPL) {
      return {
        ok: false,
        reason: `Necesitas ${bounty.minPL.toLocaleString('es-ES')} PL para "${bounty.title}".`,
      };
    }
    if (!player.bountyCooldowns) player.bountyCooldowns = {};
    const now = Date.now();
    const readyAt = player.bountyCooldowns[bountyId] ?? 0;
    if (now < readyAt) {
      const mins = Math.ceil((readyAt - now) / 60_000);
      return { ok: false, reason: `Esta caza estará disponible de nuevo en ${mins} min.` };
    }
    player.activeBounty = {
      id: bounty.id,
      kills: 0,
      targetKills: bounty.targetKills,
    };
    const bountySubName = SUB_ZONE_MAP[bounty.subZoneId]?.name ?? bounty.subZoneId;
    return {
      ok: true,
      message: `Caza "${bounty.title}" aceptada: derrota ${bounty.targetKills} enemigos en ${bountySubName}.`,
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
    if (!player.bountyCooldowns) player.bountyCooldowns = {};
    const now = Date.now();
    const readyAt = player.bountyCooldowns[bountyId] ?? 0;
    if (now < readyAt) {
      const mins = Math.ceil((readyAt - now) / 60_000);
      return { ok: false, reason: `Esta caza estará disponible de nuevo en ${mins} min.` };
    }
    if (!player.activeBounty || player.activeBounty.id !== bounty.id) {
      return { ok: false, reason: 'Primero acepta esta caza para empezar a contar derrotas.' };
    }
    if (player.activeBounty.kills < player.activeBounty.targetKills) {
      const bountySubName = SUB_ZONE_MAP[bounty.subZoneId]?.name ?? bounty.subZoneId;
      return {
        ok: false,
        reason: `Aún te falta derrotar enemigos en ${bountySubName} (${player.activeBounty.kills}/${player.activeBounty.targetKills}).`,
      };
    }

    player.activeBounty = null;
    player.bountyCooldowns[bounty.id] = now + BOUNTY_COOLDOWN_MS;
    const triTueMult = hasActiveAmulet(player, 'bua_tri_tue') ? 2 : 1;
    player.zeni += bounty.rewardZeni;
    this.addPlayerPower(player, bounty.rewardPL * triTueMult);
    this.grantPlayerXp(player, Math.max(14, Math.round(bounty.rewardPL * 0.14)) * triTueMult, now);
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
      message: `Caza "${bounty.title}" entregada: +${bounty.rewardZeni.toLocaleString('es-ES')} Z, +${bounty.rewardStones} Piedras ★${dropLabel ? ` y ${dropLabel}` : ''}.`,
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
          raidLoot: player.excursion.raidLoot ? [...player.excursion.raidLoot] : undefined,
          raidMaterials: player.excursion.raidMaterials ? [...player.excursion.raidMaterials] : undefined,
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

  private recordRaidLoot(
    exc: ExcursionRunState,
    label: string,
    rarity: RaidLootEntry['rarity'],
    count: number,
    isMaterial: boolean,
  ): void {
    if (exc.mode !== 'raid_futuro') return;
    const target = isMaterial ? (exc.raidMaterials ??= []) : (exc.raidLoot ??= []);
    const existing = target.find((e) => e.label === label && e.rarity === rarity);
    if (existing) {
      existing.count += count;
    } else {
      target.push({ label, rarity, count, isMaterial });
    }
  }

  private buildRaidSummary(exc: ExcursionRunState, now: number): RaidRunSummary | null {
    if (exc.mode !== 'raid_futuro') return null;
    const diff = exc.raidDifficulty ?? 'normal';
    const cfg = RAID_DIFFICULTIES[diff];
    return {
      difficulty: diff,
      difficultyLabel: cfg.label,
      completed: Boolean(exc.completed),
      zonesCleared: exc.completed ? RAID_TOTAL_ZONES : Math.max(0, exc.highestPhase - 1),
      totalZones: RAID_TOTAL_ZONES,
      bossesDefeated: exc.bossesDefeated ?? 0,
      totalZeniEarned: exc.totalZeniEarned,
      totalPlEarned: exc.totalPlEarned,
      totalGemsEarned: exc.totalGemsEarned ?? 0,
      lootItems: [...(exc.raidLoot ?? [])],
      materials: [...(exc.raidMaterials ?? [])],
      returnCountdownEndsAt: exc.returnCountdownEndsAt ?? now,
    };
  }

  private onPrivateRunPhaseCleared(player: PlayerState, now: number): void {
    const exc = player.excursion;
    if (!exc?.active) return;
    exc.enemiesRemaining = Math.max(
      0,
      (this.mobsByZone.get(player.zoneId) ?? []).filter(
        (m) => m.excursionOwnerId === player.id && m.alive,
      ).length,
    );
    if (exc.enemiesRemaining === 0 && !exc.completed) {
      if (exc.mode === 'raid_futuro' && exc.phase >= RAID_TOTAL_ZONES) {
        exc.completed = true;
        exc.nextPhaseAt = undefined;
        exc.returnCountdownEndsAt = now + RAID_RETURN_COUNTDOWN_MS;
        exc.lastMessage = `¡RAID COMPLETADA (${RAID_TOTAL_ZONES}/${RAID_TOTAL_ZONES})! Regresando con Trunks del Futuro...`;
        // Auto-collect any remaining raid loot dropped on the floor for this player
        const zLoot = this.lootByZone.get(player.zoneId) ?? [];
        const remainingLoot: LootDrop[] = [];
        for (const item of zLoot) {
          if (item.excursionOwnerId === player.id) {
            this.grantLootDropToPlayer(player, item);
          } else {
            remainingLoot.push(item);
          }
        }
        this.lootByZone.set(player.zoneId, remainingLoot);
        this.pushPrivateZoneLoot(player);
        const summary = this.buildRaidSummary(exc, now);
        if (summary) {
          for (const c of this.sockets) {
            if (c.playerId === player.id) {
              this.sendToClient(c, {
                type: 'raid_summary',
                playerId: player.id,
                summary,
              });
            }
          }
        }
        this.pushSelfSync(player, exc.lastMessage);
        this.pushExcursionUpdate(player, exc.lastMessage);
        return;
      }
      exc.nextPhaseAt = now + EXCURSION_CONSTANTS.PHASE_BREATHER_MS;
      exc.lastMessage =
        exc.mode === 'raid_futuro'
          ? `¡Zona ${exc.phase}/${RAID_TOTAL_ZONES} superada! Preparando Zona ${exc.phase + 1}/${RAID_TOTAL_ZONES}...`
          : `¡Fase ${exc.phase} superada! Preparando Fase ${exc.phase + 1}...`;
      this.pushExcursionUpdate(player, exc.lastMessage);
    } else {
      this.pushExcursionUpdate(player);
    }
  }

  private pushPrivateZoneLoot(player: PlayerState): void {
    const loot = this.getZoneLoot(player.zoneId, player.id);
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

    for (const slot of [1, 2, 3, 4, 5] as Array<1 | 2 | 3 | 4 | 5>) {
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
          vfx: 'heal',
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
          m.respawnAt =
            m.isEventMob ||
            m.isPopoTrialBoss ||
            m.templateId === 'broly_base' ||
            m.templateId === 'super_broly_ssj'
              ? now + 999_999_999
              : m.isStoryBoss
                ? now + 40_000
                : now + tpl.respawnMs;
          m.targetPlayerId = null;
          m.aiState = 'patrol';
          if (m.isPopoTrialBoss) {
            this.handlePopoTrialDefeated(player, m);
          }
          if (m.templateId === 'broly_base' || m.templateId === 'super_broly_ssj') {
            this.handleBrolyDefeated(player, m, now);
          }
          if (m.isStoryBoss) {
            this.bossTauntState.delete(m.instanceId);
            m.aggroDialogStage = 0;
            m.aggroAlertProgress = 0;
            m.aggroDialogText = undefined;
          }
          d.kills += 1;
          this.recordDailyProgress(player, 'kills', 1);
          this.recordStoryAndBountyKill(player, m);
          if (tpl.archetype === 'boss') {
            this.recordDailyProgress(player, 'bossKills', 1);
          }
          d.powerLevel += Math.round(tpl.powerReward * 0.65) * deTuMult;
          this.grantDiscipleXp(player, Math.max(22, Math.round(tpl.powerReward * 0.4)) * deTuMult, now);
          this.addPlayerPower(player, Math.round(tpl.powerReward * 0.45));
          player.zeni += Math.round((tpl.zeniMin + tpl.zeniMax) * 0.25);
          this.advanceQuestOnKill(player, m);
          if (this.isPrivateRunZone(player.zoneId) && player.excursion?.active) {
            const zMobs = this.mobsByZone.get(player.zoneId);
            if (zMobs) {
              const idx = zMobs.findIndex((xm) => xm.instanceId === m.instanceId);
              if (idx !== -1) zMobs.splice(idx, 1);
            }
            this.onPrivateRunPhaseCleared(player, now);
          }
        }
        if (this.isPrivateRunZone(player.zoneId)) {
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

      const skillVfx =
        sk.type === 'aoe_stun'
          ? 'solar_flare'
          : sk.type === 'ultimate'
            ? 'genkidama'
            : 'beam';
      const vfxMsg: WsServerMessage = {
        type: 'combat_vfx',
        sourceId: `${player.id}_disciple`,
        vfx: skillVfx,
        origin: { ...d.position, y: d.position.y + 1.5 },
        target: { ...targetMob.position, y: targetMob.position.y + 1.3 },
        color: sk.color,
      };
      if (this.isPrivateRunZone(player.zoneId)) {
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
    const privateZones: ZoneId[] = ['excursion_dimensional', 'cuartel_patrulla_roja', 'raid_futuro'];
    for (const zId of privateZones) {
      const mobs = this.mobsByZone.get(zId) ?? [];
      this.mobsByZone.set(
        zId,
        mobs.filter((m) => m.excursionOwnerId !== playerId),
      );
      const loot = this.lootByZone.get(zId) ?? [];
      this.lootByZone.set(
        zId,
        loot.filter((l) => l.excursionOwnerId !== playerId),
      );
    }
  }

  private spawnExcursionPhaseMobs(
    player: PlayerState,
    phase: number,
    mode: 'excursion' | 'red_ribbon' | 'raid_futuro' = 'excursion',
  ): MobState[] {
    const now = Date.now();
    const isRR = mode === 'red_ribbon';
    const isRaid = mode === 'raid_futuro';
    const raidDiff = isRaid ? (player.excursion?.raidDifficulty ?? 'normal') : 'normal';
    const raidCfg = isRaid ? RAID_DIFFICULTIES[raidDiff] : null;
    const targetZone: ZoneId = isRaid
      ? 'raid_futuro'
      : isRR
        ? 'cuartel_patrulla_roja'
        : 'excursion_dimensional';
    const isBossPhase = isRaid
      ? phase === 3 || phase === 5 || phase === 7 || phase === 9 || phase === 10
      : phase % 3 === 0;
    const scale = 1 + (phase - 1) * (isRaid ? 0.52 : isRR ? 0.42 : 0.34);
    const hpModeMult = isRaid && raidCfg ? raidCfg.hpMult : isRR ? RED_RIBBON_CONSTANTS.HP_MULT : 1;
    const atkModeMult = isRaid && raidCfg ? raidCfg.atkMult : isRR ? RED_RIBBON_CONSTANTS.ATK_MULT : 1;
    const defModeMult = isRaid && raidCfg ? raidCfg.defMult : isRR ? RED_RIBBON_CONSTANTS.DEF_MULT : 1;
    const created: MobState[] = [];

    const existing = (this.mobsByZone.get(targetZone) ?? []).filter(
      (m) => m.excursionOwnerId !== player.id,
    );

    const excBossNames = [
      'Guardián de la Grieta',
      'Sombra de Broly',
      'Eco de Freezer',
      'Clon de Cell Dorado',
      'Espectro Majin',
      'Señor Dimensional',
    ];
    const rrBossRotation = [
      { id: 'rr_comandante_rojo', name: 'Comandante Rojo' },
      { id: 'rr_general_blue', name: 'General Blue' },
      { id: 'rr_tao_pai_pai', name: 'Tao Pai Pai' },
      { id: 'rr_androide_16', name: 'Androide 16' },
      { id: 'cell_perfecto', name: 'Cell Perfecto RR' },
    ];
    const raidBossByZone: Record<number, { id: string; name: string; color: string; accent: string }> = {
      3: { id: 'androide_18_mob', name: 'Mini-Jefe: Androide 17 del Futuro', color: '#0f172a', accent: '#38bdf8' },
      5: { id: 'rr_androide_16', name: 'Mini-Jefe: Zamasu Sombrío', color: '#059669', accent: '#facc15' },
      7: { id: 'cell_perfecto', name: 'Mini-Jefe: Cell Bio-Oscuro', color: '#14532d', accent: '#e879f9' },
      9: { id: 'dios_aprendiz', name: 'Mini-Jefe: Black Goku Rosé', color: '#1f2937', accent: '#f43f5e' },
      10: { id: 'titan_destruccion', name: 'JEFE FINAL: Zamasu Fusión Divina', color: '#f8fafc', accent: '#e879f9' },
    };

    const addMob = (
      templateId: string,
      angle: number,
      dist: number,
      customName?: string,
      isBoss = false,
      customColors?: { primary: string; accent: string },
    ) => {
      const tpl = MOB_TEMPLATES[templateId] ?? MOB_TEMPLATES.elite;
      const x = Math.cos(angle) * dist;
      const z = Math.sin(angle) * dist - 6;
      const bossHpMult = isRaid && phase === 10 ? 2.55 : isBoss ? 1.65 : 0.9;
      const hp = Math.round(tpl.maxHp * scale * bossHpMult * hpModeMult);
      const atk = Math.round(tpl.attack * (1 + (phase - 1) * (isRaid ? 0.32 : isRR ? 0.28 : 0.22)) * atkModeMult);
      const def = Math.round(tpl.defense * (1 + (phase - 1) * (isRaid ? 0.22 : isRR ? 0.2 : 0.16)) * defModeMult);
      const mob: MobState = {
        instanceId: `${isRaid ? 'rf' : isRR ? 'rr' : 'exc'}_${player.id}_${phase}_${crypto.randomBytes(3).toString('hex')}`,
        templateId: tpl.id,
        zoneId: targetZone,
        name:
          customName ??
          `${isRaid ? `Guerrero del Futuro` : isRR ? tpl.name.replace('Bandido ', 'Soldado ') : tpl.name} (Z${phase})`,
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
        scale: isBoss ? Math.min(2.45, tpl.scale * (isRaid && phase === 10 ? 1.38 : 1.18)) : tpl.scale,
        primaryColor: customColors?.primary ?? tpl.primaryColor,
        accentColor: customColors?.accent ?? tpl.accentColor,
        hitFlashUntil: 0,
        excursionOwnerId: player.id,
        excursionPhase: phase,
      };
      created.push(mob);
    };

    if (isBossPhase) {
      if (isRaid) {
        const b = raidBossByZone[phase] ?? raidBossByZone[10];
        addMob(b.id, -Math.PI / 2, 16, b.name, true, { primary: b.color, accent: b.accent });
        addMob(phase >= 7 ? 'dios_aprendiz' : 'androide_18_mob', -Math.PI * 0.78, 19);
        addMob(phase >= 9 ? 'cell_jr' : 'elite', -Math.PI * 0.22, 19);
      } else if (isRR) {
        const b = rrBossRotation[(Math.floor(phase / 3) - 1) % rrBossRotation.length];
        addMob(b.id, -Math.PI / 2, 16, `${b.name} · F${phase}`, true);
        addMob(phase >= 9 ? 'androide_18_mob' : 'bandit', -Math.PI * 0.75, 19);
        addMob(phase >= 12 ? 'cell_jr' : phase >= 6 ? 'soldier' : 'ogre', -Math.PI * 0.25, 19);
      } else {
        const bName = excBossNames[(Math.floor(phase / 3) - 1) % excBossNames.length];
        addMob('boss', -Math.PI / 2, 16, `${bName} · F${phase}`, true);
        addMob('elite', -Math.PI * 0.75, 19);
        addMob('elite', -Math.PI * 0.25, 19);
      }
    } else {
      const count = isRaid
        ? Math.min(7, 4 + Math.floor(phase / 2))
        : isRR
          ? Math.min(7, 4 + Math.floor((phase - 1) / 2))
          : Math.min(6, 3 + Math.floor((phase - 1) / 2));
      for (let i = 0; i < count; i++) {
        const ang = -Math.PI * 0.85 + (i / Math.max(1, count - 1)) * (Math.PI * 0.7);
        const tplId = isRaid
          ? phase >= 6
            ? i % 2 === 0 ? 'dios_aprendiz' : 'cell_jr'
            : phase >= 3
              ? i === 0 ? 'androide_18_mob' : 'cell_jr'
              : i === 0 ? 'elite' : 'soldier'
          : isRR
            ? phase >= 7
              ? i % 2 === 0 ? 'cell_jr' : 'androide_18_mob'
              : phase >= 4
                ? i === 0 ? 'androide_18_mob' : 'soldier'
                : i === 0 ? 'ogre' : 'bandit'
            : phase >= 4 || i === 0
              ? 'elite'
              : phase >= 2
                ? 'soldier'
                : 'bandit';
        addMob(tplId, ang, 14 + (i % 2) * 5);
      }
    }

    this.mobsByZone.set(targetZone, [...existing, ...created]);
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
          'Necesitas 1 Llave de Excursión. Consíguela derrotando Super Bosses (10%), Élites (1%) o Jefes de Fase.',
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

    const spawned = this.spawnExcursionPhaseMobs(player, 1, 'excursion');
    const now = Date.now();
    player.excursion = {
      active: true,
      mode: 'excursion',
      id: `exc_${crypto.randomBytes(4).toString('hex')}`,
      phase: 1,
      enemiesRemaining: spawned.length,
      enemiesTotal: spawned.length,
      isBossPhase: false,
      returnZoneId: this.isPrivateRunZone(oldZone) ? 'pueblo_aru' : oldZone,
      returnSubZoneId,
      returnPos,
      startedAt: now,
      endsAt: now + EXCURSION_CONSTANTS.DURATION_MS,
      totalZeniEarned: 0,
      totalPlEarned: 0,
      totalGemsEarned: 0,
      dropsEarned: [],
      highestPhase: 1,
      lastMessage: '¡Fase 1 iniciada! Llega tan lejos como puedas para mejores drops.',
    };
    player.bestExcursionPhase = Math.max(player.bestExcursionPhase ?? 0, 1);
    this.recordDailyProgress(player, 'activities', 1);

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

  enterRedRibbonRaid(playerId: string): {
    ok: boolean;
    reason?: string;
    message?: string;
    player?: PlayerState;
    daily?: DailyActivitiesState;
    mobs?: MobState[];
    loot?: LootDrop[];
    dragonBalls?: WorldDragonBall[];
    players?: RemotePlayerSnapshot[];
  } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, reason: 'Jugador no encontrado.' };
    if (player.isTrading) return { ok: false, reason: 'Finaliza el comercio antes de entrar.' };

    const daily = this.ensureDailyActivities(player.dailyActivities);
    player.dailyActivities = daily;

    if (player.excursion?.active && player.zoneId === 'cuartel_patrulla_roja') {
      return {
        ok: true,
        message: `Ya estás en el Cuartel Patrulla Roja (Fase ${player.excursion.phase}).`,
        player: this.clonePlayer(player),
        daily,
        mobs: this.getZoneMobs('cuartel_patrulla_roja', player.id),
        loot: this.getZoneLoot('cuartel_patrulla_roja', player.id),
        dragonBalls: [],
        players: [],
      };
    }

    if (daily.dungeonEntriesLeft <= 0) {
      return {
        ok: false,
        reason: 'Ya usaste tus 2 entradas diarias al Cuartel Patrulla Roja. Vuelve mañana.',
      };
    }

    daily.dungeonEntriesLeft -= 1;
    const oldZone = player.zoneId;
    const returnPos = { ...player.position };
    const returnSubZoneId = player.currentSubZoneId ?? 'aldea_aru';
    this.broadcastToZone(oldZone, { type: 'player_left', playerId }, playerId);

    this.clearPlayerExcursionEntities(player.id);
    player.zoneId = 'cuartel_patrulla_roja';
    const spawn = ZONES.cuartel_patrulla_roja.spawnPoint;
    player.position = { x: spawn.x, y: 0, z: spawn.z };
    player.isFlying = false;
    player.isCharging = false;
    player.disciple.position = { x: spawn.x + 3.2, y: 0, z: spawn.z + 0.8 };
    if (player.disciple.unlocked && Date.now() >= player.disciple.respawnAt) {
      player.disciple.alive = true;
    }

    const spawned = this.spawnExcursionPhaseMobs(player, 1, 'red_ribbon');
    const now = Date.now();
    player.excursion = {
      active: true,
      mode: 'red_ribbon',
      id: `rr_${crypto.randomBytes(4).toString('hex')}`,
      phase: 1,
      enemiesRemaining: spawned.length,
      enemiesTotal: spawned.length,
      isBossPhase: false,
      returnZoneId: this.isPrivateRunZone(oldZone) ? 'pueblo_aru' : oldZone,
      returnSubZoneId,
      returnPos,
      startedAt: now,
      endsAt: now + RED_RIBBON_CONSTANTS.DURATION_MS,
      totalZeniEarned: 0,
      totalPlEarned: 0,
      totalGemsEarned: 0,
      dropsEarned: [],
      highestPhase: 1,
      lastMessage: '¡Asalto al Cuartel Patrulla Roja iniciado! Más difícil, mejores recompensas.',
    };
    player.bestExcursionPhase = Math.max(player.bestExcursionPhase ?? 0, 1);
    this.recordDailyProgress(player, 'activities', 1);

    for (const c of this.sockets) {
      if (c.playerId === playerId) c.zoneId = 'cuartel_patrulla_roja';
    }

    return {
      ok: true,
      message: '¡Teletransportado al Cuartel Patrulla Roja! Sobrevive a las oleadas para obtener Cristales Divinos y equipo Épico/Activado.',
      player: this.clonePlayer(player),
      daily,
      mobs: this.getZoneMobs('cuartel_patrulla_roja', player.id),
      loot: this.getZoneLoot('cuartel_patrulla_roja', player.id),
      dragonBalls: [],
      players: [],
    };
  }

  enterFutureRaid(
    playerId: string,
    difficulty: RaidDifficultyId = 'normal',
  ): {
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

    const cfg = RAID_DIFFICULTIES[difficulty] ?? RAID_DIFFICULTIES.normal;

    if (player.excursion?.active && player.zoneId === 'raid_futuro') {
      return {
        ok: true,
        message: `Ya estás en la Raid del Futuro (Zona ${player.excursion.phase}/${RAID_TOTAL_ZONES}).`,
        player: this.clonePlayer(player),
        mobs: this.getZoneMobs('raid_futuro', player.id),
        loot: this.getZoneLoot('raid_futuro', player.id),
        dragonBalls: [],
        players: [],
      };
    }

    const keySlot = player.inventory.find((i) => i.id === 'llave_raid_futuro' && i.count > 0);
    if (!keySlot || keySlot.count < cfg.keyCost) {
      return {
        ok: false,
        reason:
          'Necesitas 1 Llave Temporal del Futuro [Legendaria]. Consíguela derrotando jefes en cualquier mapa.',
      };
    }

    keySlot.count -= cfg.keyCost;
    const oldZone = player.zoneId;
    const returnPos = {
      x: TRUNKS_FUTURE_POS.x,
      y: getGroundHeight(TRUNKS_FUTURE_POS.x, TRUNKS_FUTURE_POS.z + 3.2, 'planeta_yardrat'),
      z: TRUNKS_FUTURE_POS.z + 3.2,
    };
    this.broadcastToZone(oldZone, { type: 'player_left', playerId }, playerId);

    this.clearPlayerExcursionEntities(player.id);
    player.zoneId = 'raid_futuro';
    const spawn = ZONES.raid_futuro.spawnPoint;
    player.position = { x: spawn.x, y: 0, z: spawn.z };
    player.isFlying = false;
    player.isCharging = false;
    player.disciple.position = { x: spawn.x + 3.2, y: 0, z: spawn.z + 0.8 };
    if (player.disciple.unlocked && Date.now() >= player.disciple.respawnAt) {
      player.disciple.alive = true;
    }

    const now = Date.now();
    player.excursion = {
      active: true,
      mode: 'raid_futuro',
      id: `rf_${crypto.randomBytes(4).toString('hex')}`,
      phase: 1,
      totalZones: RAID_TOTAL_ZONES,
      raidDifficulty: cfg.id,
      raidDifficultyLabel: cfg.label,
      isMiniBoss: false,
      bossesDefeated: 0,
      completed: false,
      raidLoot: [],
      raidMaterials: [],
      enemiesRemaining: 0,
      enemiesTotal: 0,
      isBossPhase: false,
      returnZoneId: 'planeta_yardrat',
      returnSubZoneId: 'yardrat_templo',
      returnPos,
      startedAt: now,
      endsAt: now + RAID_DURATION_MS,
      totalZeniEarned: 0,
      totalPlEarned: 0,
      totalGemsEarned: 0,
      dropsEarned: [],
      highestPhase: 1,
      lastMessage: `¡Raid del Futuro (${cfg.label}) iniciada! Supera las 10 zonas.`,
    };
    const spawned = this.spawnExcursionPhaseMobs(player, 1, 'raid_futuro');
    player.excursion.enemiesRemaining = spawned.length;
    player.excursion.enemiesTotal = spawned.length;
    this.recordDailyProgress(player, 'activities', 1);

    for (const c of this.sockets) {
      if (c.playerId === playerId) c.zoneId = 'raid_futuro';
    }

    return {
      ok: true,
      message: `¡Teletransportado al Campo de Batalla del Futuro (${cfg.label})! Zona 1/${RAID_TOTAL_ZONES}.`,
      player: this.clonePlayer(player),
      mobs: this.getZoneMobs('raid_futuro', player.id),
      loot: this.getZoneLoot('raid_futuro', player.id),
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
    const isRR = exc?.mode === 'red_ribbon' || player.zoneId === 'cuartel_patrulla_roja';
    const isRaid = exc?.mode === 'raid_futuro' || player.zoneId === 'raid_futuro';
    const retZone: ZoneId = isRaid
      ? 'planeta_yardrat'
      : exc?.returnZoneId && !this.isPrivateRunZone(exc.returnZoneId)
        ? exc.returnZoneId
        : 'pueblo_aru';
    const retSubZone = isRaid ? 'yardrat_templo' : (exc?.returnSubZoneId ?? 'aldea_aru');
    const retPos = isRaid
      ? { x: TRUNKS_FUTURE_POS.x, y: 0, z: TRUNKS_FUTURE_POS.z + 3.2 }
      : (exc?.returnPos ?? ZONES[retZone].spawnPoint);
    const reachedPhase = exc?.highestPhase ?? 1;
    const earnedZeni = exc?.totalZeniEarned ?? 0;
    const earnedGems = exc?.totalGemsEarned ?? 0;

    // Auto-collect remaining private raid drops if leaving after completion
    if (isRaid && exc?.completed) {
      const zLoot = this.lootByZone.get(player.zoneId) ?? [];
      for (const item of zLoot) {
        if (item.excursionOwnerId === player.id) {
          this.grantLootDropToPlayer(player, item);
        }
      }
    }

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
      (isRaid
        ? `Has regresado con Trunks del Futuro en Templo Pybara (Zona máx: ${reachedPhase}/${RAID_TOTAL_ZONES} · +${earnedZeni.toLocaleString('es-ES')} Zeni${earnedGems > 0 ? ` · +${earnedGems} Cristales` : ''}).`
        : `Saliste de ${isRR ? 'Cuartel Patrulla Roja' : 'la Excursión Dimensional'} (Fase máx: ${reachedPhase} · +${earnedZeni.toLocaleString('es-ES')} Zeni${earnedGems > 0 ? ` · +${earnedGems} Cristales` : ''}).`);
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

  getPlayerPowerLimit(player: PlayerState): number {
    const tier = clamp(Math.round(player.powerLimitTier ?? 0), 0, POWER_LIMIT_TIERS.length - 1);
    const limit = getPowerLimitForTier(tier);
    player.powerLimitTier = tier;
    player.powerLimit = limit;
    return limit;
  }

  private addPlayerPower(player: PlayerState, rawAmount: number): number {
    const amount = Math.max(0, Math.round(rawAmount));
    if (amount <= 0) return 0;
    const limit = this.getPlayerPowerLimit(player);
    if (player.powerLevel >= limit) {
      player.powerLevel = limit;
      const now = Date.now();
      const lastNotice = this.lastPowerCapNoticeAt.get(player.id) ?? 0;
      if (now - lastNotice >= 15_000 && (player.powerLimitTier ?? 0) < POWER_LIMIT_TIERS.length - 1) {
        this.lastPowerCapNoticeAt.set(player.id, now);
        this.sendToPlayer(player.id, {
          type: 'global_announcement',
          message: `¡Alcanzaste tu límite de ${limit.toLocaleString('es-ES')} PL! Visita a El Gran Patriarca en Planeta Namek para desbloquear más poder.`,
          tone: 'info',
        });
      }
      return 0;
    }
    const next = Math.min(limit, player.powerLevel + amount);
    const gained = next - player.powerLevel;
    player.powerLevel = next;
    return gained;
  }

  unlockPowerLimit(playerId: string): {
    ok: boolean;
    reason?: string;
    message?: string;
    player?: PlayerState;
  } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, reason: 'Jugador no encontrado.' };
    if (player.isDead) {
      return { ok: false, reason: 'No puedes desbloquear tu límite mientras estás muerto.' };
    }
    if (player.zoneId !== 'planeta_namek') {
      return {
        ok: false,
        reason: 'Debes viajar al Planeta Namek y hablar con El Gran Patriarca.',
      };
    }
    const currentTier = clamp(Math.round(player.powerLimitTier ?? 0), 0, POWER_LIMIT_TIERS.length - 1);
    const nextTier = currentTier + 1;
    if (nextTier >= POWER_LIMIT_TIERS.length) {
      return { ok: false, reason: '¡Ya alcanzaste el límite multiversal máximo!' };
    }
    const cfg = POWER_LIMIT_TIERS[nextTier];
    if (player.zeni < cfg.costZeni) {
      return {
        ok: false,
        reason: `Necesitas ${cfg.costZeni.toLocaleString('es-ES')} Zeni para romper este límite.`,
      };
    }
    const stoneSlot = player.inventory.find((i) => i.id === 'piedra_mejora');
    const ownedStones = stoneSlot?.count ?? 0;
    if (ownedStones < cfg.costStones) {
      return {
        ok: false,
        reason: `Necesitas ${cfg.costStones} Piedras ★ (tienes ${ownedStones}).`,
      };
    }
    const ownedGems = Math.max(0, Math.round(player.gems ?? 0));
    if (cfg.costGems > 0 && ownedGems < cfg.costGems) {
      return {
        ok: false,
        reason: `Necesitas ${cfg.costGems} Cristales Divinos para romper este límite (tienes ${ownedGems}).`,
      };
    }

    player.zeni -= cfg.costZeni;
    if (cfg.costStones > 0 && stoneSlot) {
      stoneSlot.count -= cfg.costStones;
    }
    if (cfg.costGems > 0) {
      player.gems = ownedGems - cfg.costGems;
    }
    player.powerLimitTier = nextTier;
    player.powerLimit = cfg.maxPL;
    recalculateStats(player);
    const message = `¡El Gran Patriarca despertó tu potencial (${cfg.label})! Nuevo límite: ${cfg.maxPL.toLocaleString('es-ES')} PL.`;
    this.sendToPlayer(player.id, {
      type: 'global_announcement',
      message,
      tone: 'boss',
    });
    return {
      ok: true,
      message,
      player: this.clonePlayer(player),
    };
  }

  private addPlayerGems(player: PlayerState, rawAmount: number): number {
    const amount = Math.max(0, Math.round(rawAmount));
    if (amount <= 0) return 0;
    player.gems = Math.max(0, Math.round(player.gems ?? 0)) + amount;
    return amount;
  }

  buyGemShopItem(
    playerId: string,
    offerId: string,
  ): { ok: boolean; reason?: string; message?: string; player?: PlayerState } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, reason: 'Jugador no encontrado.' };
    if (player.isTrading) return { ok: false, reason: 'No puedes comprar mientras comercias.' };
    if (player.zoneId !== 'montana_paozu' || player.currentSubZoneId !== 'torre_karin') {
      return {
        ok: false,
        reason:
          'Debes hablar con Kaiosama en la Torre de Karin (Palacio de Kamisama) para comprar en la Tienda de Cristales.',
      };
    }
    const offer = GEM_SHOP_ITEMS.find((o) => o.id === offerId);
    if (!offer) return { ok: false, reason: 'Oferta inválida.' };
    const ownedGems = Math.max(0, Math.round(player.gems ?? 0));
    if (ownedGems < offer.priceGems) {
      return {
        ok: false,
        reason: `Necesitas ${offer.priceGems} Cristales Divinos (tienes ${ownedGems}).`,
      };
    }
    if (offer.itemId === 'pendientes_pothala') {
      const existing = player.inventory.find((i) => i.id === 'pendientes_pothala' && i.count > 0);
      if (existing) {
        return { ok: false, reason: 'Ya posees los Pendientes Pothala.' };
      }
    }
    if (offer.itemId === 'radar_dragon') {
      const existing = player.inventory.find((i) => i.id === 'radar_dragon' && i.count > 0);
      if (existing) {
        return { ok: false, reason: 'Ya posees el Radar del Dragón.' };
      }
    }
    player.gems = ownedGems - offer.priceGems;
    this.addInventoryItem(player, offer.itemId, offer.qty, false);
    const message = `Compraste ${offer.name} por ${offer.priceGems} Cristales Divinos.`;
    return { ok: true, message, player: this.clonePlayer(player) };
  }

  // ==================== NRO SKILLS, BOOKS, LOOT & FORGE HELPERS ====================

  private applyPlayerIncomingDamage(player: PlayerState, baseMitigated: number, now: number): number {
    let dmg = baseMitigated;
    if (hasActiveAmulet(player, 'bua_da_trau', now)) {
      dmg = Math.max(1, Math.round(dmg * 0.7));
    }
    const gems = getEquippedGemBonuses(player);
    if (gems.dmgReducePct > 0) {
      dmg = Math.max(1, Math.round(dmg * Math.max(0.35, 1 - gems.dmgReducePct / 100)));
    }
    if (player.activeBuffs?.shieldUntil && player.activeBuffs.shieldUntil > now && (player.activeBuffs.shieldHp ?? 0) > 0) {
      const absorbed = Math.min(player.activeBuffs.shieldHp ?? 0, dmg);
      player.activeBuffs.shieldHp = Math.max(0, (player.activeBuffs.shieldHp ?? 0) - absorbed);
      dmg = Math.max(0, dmg - absorbed);
      if (player.activeBuffs.shieldHp <= 0) {
        player.activeBuffs.shieldUntil = 0;
      }
    }
    return dmg;
  }

  private addSkillBook(player: PlayerState, bookId: string, qty = 1): void {
    if (!player.skillBooks) player.skillBooks = [];
    const existing = player.skillBooks.find((b) => b.bookId === bookId);
    if (existing) {
      existing.count += qty;
    } else {
      const parsed = parseBookId(bookId);
      player.skillBooks.push({
        bookId,
        skillId: parsed?.skillId ?? bookId,
        targetLevel: parsed?.targetLevel ?? 1,
        count: qty,
      });
    }
  }

  private grantLootDropToPlayer(player: PlayerState, item: LootDrop): void {
    if (item.kind === 'zeni') {
      player.zeni += item.amount;
      return;
    }
    if (item.bookId) {
      this.addSkillBook(player, item.bookId, item.amount);
      if (player.excursion?.active && item.excursionOwnerId === player.id) {
        player.excursion.dropsEarned.push(item.label);
      }
      return;
    }
    if (item.gemColor) {
      if (!player.starGems) player.starGems = {};
      player.starGems[item.gemColor] = (player.starGems[item.gemColor] ?? 0) + item.amount;
      if (player.excursion?.active && item.excursionOwnerId === player.id) {
        player.excursion.dropsEarned.push(item.label);
      }
      return;
    }
    if (item.isScrollFragment) {
      player.scrollFragments = (player.scrollFragments ?? 0) + item.amount;
      if (player.excursion?.active && item.excursionOwnerId === player.id) {
        player.excursion.dropsEarned.push(item.label);
      }
      return;
    }
    if (item.isSafeguard) {
      player.safeguardStones = (player.safeguardStones ?? 0) + item.amount;
      if (player.excursion?.active && item.excursionOwnerId === player.id) {
        player.excursion.dropsEarned.push(item.label);
      }
      return;
    }
    if (item.rolledMeta) {
      this.applyRolledEquipmentMeta(player, item.kind, item.rolledMeta);
    }
    this.addInventoryItem(player, item.kind, item.amount, item.rolledMeta ? false : Boolean(item.ownerId));
    if (item.kind === 'esfera_fragmento') {
      player.dragonBallsCollected += item.amount;
    }
    if (player.excursion?.active && item.excursionOwnerId === player.id) {
      player.excursion.dropsEarned.push(item.label);
      if (player.excursion.mode === 'raid_futuro') {
        const isMat =
          item.kind === 'esencia_hakai' ||
          item.kind === 'pluma_celestial' ||
          item.kind === 'nucleo_supremo' ||
          item.kind === 'fragmento_estelar' ||
          item.kind === 'aleacion_galactica' ||
          item.kind === 'esencia_ki' ||
          item.kind === 'piedra_mejora';
        const rarityMap: Record<NonNullable<LootDrop['rarityTier']>, RaidLootEntry['rarity']> = {
          common: 'comun',
          uncommon: 'poco_comun',
          rare: 'raro',
          epic: 'epico',
          legendary: 'legendario',
          mythic: 'mitico',
          god: 'god',
          angel: 'angel',
        };
        const r: RaidLootEntry['rarity'] =
          item.rolledMeta?.rarity ?? (item.rarityTier ? rarityMap[item.rarityTier] : 'comun');
        this.recordRaidLoot(player.excursion, item.label.replace(/\s*×\d+$/, ''), r, item.amount, isMat);
      }
    }
  }

  private tickSummonedPet(player: PlayerState, dt: number, now: number): void {
    const pet = player.summonedPet;
    if (!pet) return;
    const mobs = this.mobsByZone.get(player.zoneId) ?? [];
    const target = mobs
      .filter((m) => m.alive && (!m.excursionOwnerId || m.excursionOwnerId === player.id))
      .sort((a, b) => distance3D(pet.position, a.position) - distance3D(pet.position, b.position))[0];
    const anchor = target ? target.position : { x: player.position.x + 2.5, y: player.position.y, z: player.position.z - 2.0 };
    const dist = distance3D(pet.position, anchor);
    if (dist > 3.2) {
      const dx = anchor.x - pet.position.x;
      const dz = anchor.z - pet.position.z;
      const len = Math.hypot(dx, dz) || 1;
      const step = Math.min(dist - 2.5, 11 * dt);
      pet.position.x += (dx / len) * step;
      pet.position.z += (dz / len) * step;
      pet.position.y = getGroundHeight(pet.position.x, pet.position.z, player.zoneId);
    }
    if (target && dist <= 7.5 && now >= pet.lastAttackAt + 1400) {
      pet.lastAttackAt = now;
      const dmg = Math.max(10, Math.round(pet.attack * (0.9 + Math.random() * 0.2)));
      target.hp = Math.max(0, target.hp - dmg);
      target.hitFlashUntil = now + 150;
      this.broadcastToZone(player.zoneId, {
        type: 'combat_vfx',
        sourceId: `${player.id}_pet`,
        vfx: 'ki_blast',
        origin: { ...pet.position, y: pet.position.y + 1.4 },
        target: { ...target.position, y: target.position.y + 1.3 },
        color: '#4ade80',
      });
      if (target.hp <= 0) {
        this.applyDamageToMob(player, target, 0.1, now, 'GUERRERO NAMEK');
      } else {
        this.broadcastToZone(player.zoneId, { type: 'mob_updated', mob: target });
      }
    }
  }

  getMasterBooks(playerId: string) {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, reason: 'Jugador no encontrado.', books: [] };
    const master = MASTER_NPCS_BY_RACE[player.race];
    const skills = getNroSkillsForRace(player.race);
    const books = [];
    for (const sk of skills) {
      if (sk.isSecret) continue;
      for (let lv = 1; lv <= 4; lv++) {
        const def = getSkillBookDef(sk.id, lv);
        if (!def || !def.shopSold) continue;
        books.push({
          ...def,
          skillName: sk.name,
          skillSlot: sk.slot,
          description: sk.shortDesc,
          rarity: getBookRarityForLevel(lv, sk.isSecret),
          currentLevel: getPlayerSkillLevel(player.skillLevels, sk),
        });
      }
    }
    return {
      ok: true,
      master,
      race: player.race,
      books,
      scrollFragments: player.scrollFragments ?? 0,
      fragmentsRequired: SCROLL_FRAGMENTS_FOR_SKILL9,
    };
  }

  buySkillBook(
    playerId: string,
    bookId: string,
    payWith: 'zeni' | 'gems' = 'zeni',
  ): { ok: boolean; reason?: string; message?: string; player?: PlayerState } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, reason: 'Jugador no encontrado.' };
    if (player.isTrading) return { ok: false, reason: 'Inventario bloqueado durante comercio.' };
    const parsed = parseBookId(bookId);
    if (!parsed) return { ok: false, reason: 'Libro inválido.' };
    const def = getSkillBookDef(parsed.skillId, parsed.targetLevel);
    const skill = NRO_SKILL_MAP[parsed.skillId];
    if (!def || !skill || !def.shopSold) {
      return { ok: false, reason: 'Este libro no se vende en el Maestro; consíguelo en jefes o crafteo.' };
    }
    if (def.requiredRace !== player.race) {
      return { ok: false, reason: `Este libro es exclusivo de la raza ${def.requiredRace}.` };
    }
    if (payWith === 'gems') {
      if (!def.priceGems) return { ok: false, reason: 'Este libro solo se compra con Zeni.' };
      if ((player.gems ?? 0) < def.priceGems) {
        return { ok: false, reason: `Necesitas ${def.priceGems} Cristales Divinos.` };
      }
      player.gems = (player.gems ?? 0) - def.priceGems;
    } else {
      if (player.zeni < def.priceZeni) {
        return { ok: false, reason: `Necesitas ${def.priceZeni.toLocaleString('es-ES')} Zeni.` };
      }
      player.zeni -= def.priceZeni;
    }
    this.addSkillBook(player, def.bookId, 1);
    return {
      ok: true,
      message: `Compraste Libro: ${skill.name} Nv.${parsed.targetLevel}.`,
      player: this.clonePlayer(player),
    };
  }

  learnSkillBook(
    playerId: string,
    bookId: string,
  ): {
    ok: boolean;
    reason?: string;
    message?: string;
    skillId?: string;
    newLevel?: number;
    pending?: boolean;
    endsAt?: number;
    player?: PlayerState;
  } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, reason: 'Jugador no encontrado.' };
    const parsed = parseBookId(bookId);
    if (!parsed) return { ok: false, reason: 'Libro inválido.' };
    const skill = NRO_SKILL_MAP[parsed.skillId];
    if (!skill) return { ok: false, reason: 'Habilidad no encontrada.' };
    if (skill.race !== player.race) {
      return { ok: false, reason: `Solo la raza ${skill.race} puede aprender ${skill.name}.` };
    }
    if (!player.skillBooks) player.skillBooks = [];
    if (!player.learningSkills) player.learningSkills = [];
    const owned = player.skillBooks.find((b) => b.bookId === bookId && b.count > 0);
    if (!owned) return { ok: false, reason: 'No posees este libro en tu mochila.' };
    const currentLv = getPlayerSkillLevel(player.skillLevels, skill);
    if (currentLv >= SKILL_MAX_LEVEL) {
      return { ok: false, reason: `${skill.name} ya alcanzó el Nivel máximo (7).` };
    }
    const existingStudy = player.learningSkills.find((l) => l.skillId === skill.id);
    if (existingStudy) {
      const rem = Math.max(0, existingStudy.endsAt - Date.now());
      return {
        ok: false,
        reason: `Ya estás aprendiendo ${skill.name} Nv.${existingStudy.targetLevel} (${formatStudyCountdown(rem)}). Usa Cristales para terminarlo al instante.`,
      };
    }
    if (parsed.targetLevel !== currentLv + 1) {
      return {
        ok: false,
        reason: `Aprendizaje secuencial: ${skill.name} está en Nv.${currentLv}. Necesitas el libro Nv.${currentLv + 1}.`,
      };
    }
    const reqSM = SKILL_LEVEL_SM_GATES[parsed.targetLevel] ?? 0;
    if (player.powerLevel < reqSM) {
      return {
        ok: false,
        reason: `Poder insuficiente: necesitas ${reqSM.toLocaleString('es-ES')} PL (tienes ${player.powerLevel.toLocaleString('es-ES')}).`,
      };
    }

    owned.count -= 1;
    if (owned.count <= 0) {
      player.skillBooks = player.skillBooks.filter((b) => b.count > 0);
    }

    // Nivel 1 se aprende al instante; a partir de Nivel 2 requiere tiempo de espera (saltable con Cristales)
    const durationMs = parsed.targetLevel <= 1 ? 0 : getSkillLearnDurationMs(parsed.targetLevel);
    if (durationMs <= 0) {
      if (!player.skillLevels) player.skillLevels = {};
      player.skillLevels[skill.id] = parsed.targetLevel;
      this.broadcastToZone(player.zoneId, {
        type: 'combat_vfx',
        sourceId: player.id,
        vfx: 'book_learn',
        origin: { ...player.position, y: player.position.y + 1.2 },
        target: { ...player.position, y: player.position.y + 1.2 },
        color: '#facc15',
      });
      return {
        ok: true,
        skillId: skill.id,
        newLevel: parsed.targetLevel,
        pending: false,
        message: `¡Aprendiste ${skill.name} Nv.${parsed.targetLevel}!`,
        player: this.clonePlayer(player),
      };
    }

    const now = Date.now();
    const endsAt = now + durationMs;
    player.learningSkills.push({
      skillId: skill.id,
      targetLevel: parsed.targetLevel,
      startedAt: now,
      endsAt,
    });
    return {
      ok: true,
      skillId: skill.id,
      newLevel: parsed.targetLevel,
      pending: true,
      endsAt,
      message: `Aprendiendo ${skill.name} Nv.${parsed.targetLevel} (${formatStudyCountdown(durationMs)}). Puedes completarlo al instante con cristales.`,
      player: this.clonePlayer(player),
    };
  }

  finishSkillBookInstant(
    playerId: string,
    skillId: string,
  ): {
    ok: boolean;
    reason?: string;
    message?: string;
    skillId?: string;
    newLevel?: number;
    gemsSpent?: number;
    player?: PlayerState;
  } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, reason: 'Jugador no encontrado.' };
    if (!player.learningSkills || player.learningSkills.length === 0) {
      return { ok: false, reason: 'No tienes ninguna técnica en aprendizaje.' };
    }
    const idx = player.learningSkills.findIndex((l) => l.skillId === skillId);
    if (idx < 0) return { ok: false, reason: 'Esa técnica no está en estudio.' };
    const entry = player.learningSkills[idx];
    const skill = NRO_SKILL_MAP[entry.skillId];
    if (!skill) {
      player.learningSkills.splice(idx, 1);
      return { ok: false, reason: 'Habilidad no encontrada.' };
    }

    const now = Date.now();
    const remainingMs = Math.max(0, entry.endsAt - now);
    const crystalCost = remainingMs > 0 ? calcInstantLearnCrystalCost(entry.targetLevel, remainingMs) : 0;
    const ownedGems = Math.max(0, player.gems ?? 0);
    if (crystalCost > 0 && ownedGems < crystalCost) {
      return {
        ok: false,
        reason: `Cristales insuficientes: necesitas ${crystalCost} cristales para aprender al instante (tienes ${ownedGems}).`,
      };
    }

    if (crystalCost > 0) {
      player.gems = ownedGems - crystalCost;
    }
    player.learningSkills.splice(idx, 1);
    if (!player.skillLevels) player.skillLevels = {};
    const curLv = getPlayerSkillLevel(player.skillLevels, skill);
    if (entry.targetLevel > curLv) {
      player.skillLevels[skill.id] = entry.targetLevel;
    }
    this.broadcastToZone(player.zoneId, {
      type: 'combat_vfx',
      sourceId: player.id,
      vfx: 'book_learn',
      origin: { ...player.position, y: player.position.y + 1.2 },
      target: { ...player.position, y: player.position.y + 1.2 },
      color: '#38bdf8',
    });
    return {
      ok: true,
      skillId: skill.id,
      newLevel: entry.targetLevel,
      gemsSpent: crystalCost,
      message:
        crystalCost > 0
          ? `¡Aprendizaje instantáneo! ${skill.name} Nv.${entry.targetLevel} desbloqueado (-${crystalCost} cristales).`
          : `¡Terminaste de aprender ${skill.name} Nv.${entry.targetLevel}!`,
      player: this.clonePlayer(player),
    };
  }

  craftSecretScroll(
    playerId: string,
  ): { ok: boolean; reason?: string; message?: string; player?: PlayerState } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, reason: 'Jugador no encontrado.' };
    const frags = player.scrollFragments ?? 0;
    if (frags < SCROLL_FRAGMENTS_FOR_SKILL9) {
      return {
        ok: false,
        reason: `Necesitas ${SCROLL_FRAGMENTS_FOR_SKILL9} Fragmentos de Pergamino (tienes ${frags}).`,
      };
    }
    const secretSkill = getNroSkillBySlot(player.race, 9);
    if (!secretSkill) return { ok: false, reason: 'Técnica secreta no encontrada.' };
    const currentLv = getPlayerSkillLevel(player.skillLevels, secretSkill);
    if (currentLv >= SKILL_MAX_LEVEL) {
      return { ok: false, reason: `${secretSkill.name} ya está en Nivel 7.` };
    }
    player.scrollFragments = frags - SCROLL_FRAGMENTS_FOR_SKILL9;
    const nextLv = currentLv + 1;
    const bId = makeBookId(secretSkill.id, nextLv);
    this.addSkillBook(player, bId, 1);
    return {
      ok: true,
      message: `¡Forjaste el Pergamino Secreto: ${secretSkill.name} Nv.${nextLv}!`,
      player: this.clonePlayer(player),
    };
  }

  enhanceEquipment(
    playerId: string,
    itemId: ItemId,
    useSafeguard: boolean,
  ): { ok: boolean; success?: boolean; degraded?: boolean; newLevel?: number; reason?: string; message?: string; player?: PlayerState } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, reason: 'Jugador no encontrado.' };
    if (player.isTrading) {
      return { ok: false, reason: 'Mejora bloqueada durante un Comercio Seguro.' };
    }
    if (player.zoneId !== 'planeta_yardrat') {
      return {
        ok: false,
        reason: 'Debes visitar a Uranai Baba en el Planeta Yardrat para mejorar equipamiento.',
      };
    }
    const def = ITEM_CATALOG[itemId];
    if (!def || def.kind !== 'equipment') return { ok: false, reason: 'Solo puedes reforzar equipo.' };
    const owned = player.inventory.find((i) => i.id === itemId && i.count > 0);
    const isEquipped = Object.values(player.equipped).includes(itemId);
    if (!owned && !isEquipped) return { ok: false, reason: 'No posees este equipo.' };

    if (!player.equipmentMeta) player.equipmentMeta = {};
    if (!player.equipmentMeta[itemId]) {
      player.equipmentMeta[itemId] = { rarity: 'comun', stars: 0, subStats: {}, enhanceLevel: 0, socketedGems: [] };
    }
    const meta = player.equipmentMeta[itemId]!;
    const currentLv = meta.enhanceLevel ?? 0;
    if (currentLv >= ENHANCE_MAX_LEVEL) {
      return { ok: false, reason: `${def.name} ya está al máximo (+${ENHANCE_MAX_LEVEL}).` };
    }
    const tier = ENHANCE_TIERS[currentLv];
    const stoneSlot = player.inventory.find((i) => i.id === 'piedra_mejora');
    if ((stoneSlot?.count ?? 0) < tier.stonesCost) {
      return { ok: false, reason: `Necesitas ${tier.stonesCost} Piedras de Mejora.` };
    }
    if (player.zeni < tier.goldCost) {
      return { ok: false, reason: `Necesitas ${tier.goldCost.toLocaleString('es-ES')} Zeni.` };
    }
    const needsSafeguard = Boolean(useSafeguard && tier.degradesOnFail);
    if (needsSafeguard && (player.safeguardStones ?? 0) < 1) {
      return { ok: false, reason: 'No tienes Piedra Salvaguarda.' };
    }

    if (stoneSlot) stoneSlot.count -= tier.stonesCost;
    player.zeni -= tier.goldCost;
    if (needsSafeguard) player.safeguardStones = Math.max(0, (player.safeguardStones ?? 0) - 1);

    const roll = Math.random() * 100;
    if (roll < tier.successPct) {
      meta.enhanceLevel = currentLv + 1;
      recalculateStats(player);
      return {
        ok: true,
        success: true,
        degraded: false,
        newLevel: meta.enhanceLevel,
        message: `¡ÉXITO! ${def.name} reforzado a +${meta.enhanceLevel}.`,
        player: this.clonePlayer(player),
      };
    }

    let degraded = false;
    if (tier.degradesOnFail && !needsSafeguard && currentLv > 0) {
      meta.enhanceLevel = currentLv - 1;
      degraded = true;
    }
    recalculateStats(player);
    return {
      ok: true,
      success: false,
      degraded,
      newLevel: meta.enhanceLevel ?? 0,
      message: degraded
        ? `Falló el refuerzo de ${def.name} y bajó a +${meta.enhanceLevel}.`
        : needsSafeguard
          ? `Falló el refuerzo de ${def.name}, pero la Piedra Salvaguarda evitó la degradación.`
          : `Falló el refuerzo de ${def.name} (se mantiene en +${meta.enhanceLevel ?? 0}).`,
      player: this.clonePlayer(player),
    };
  }

  perforateEquipmentStar(
    playerId: string,
    itemId: ItemId,
  ): { ok: boolean; success?: boolean; pityTriggered?: boolean; stars?: number; pityCount?: number; reason?: string; message?: string; player?: PlayerState } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, reason: 'Jugador no encontrado.' };
    if (player.isTrading) {
      return { ok: false, reason: 'Mejora bloqueada durante un Comercio Seguro.' };
    }
    if (player.zoneId !== 'planeta_yardrat') {
      return {
        ok: false,
        reason: 'Debes visitar a Uranai Baba en el Planeta Yardrat para perforar equipamiento.',
      };
    }
    const def = ITEM_CATALOG[itemId];
    if (!def || def.kind !== 'equipment') return { ok: false, reason: 'Solo puedes perforar equipo.' };
    const owned = player.inventory.find((i) => i.id === itemId && i.count > 0);
    const isEquipped = Object.values(player.equipped).includes(itemId);
    if (!owned && !isEquipped) return { ok: false, reason: 'No posees este equipo.' };

    if (!player.equipmentMeta) player.equipmentMeta = {};
    if (!player.equipmentMeta[itemId]) {
      player.equipmentMeta[itemId] = { rarity: 'comun', stars: 0, subStats: {}, enhanceLevel: 0, socketedGems: [], starPityCount: 0 };
    }
    const meta = player.equipmentMeta[itemId]!;
    const currentStars = meta.stars ?? 0;
    if (currentStars >= 7) {
      return { ok: false, reason: `${def.name} ya tiene el máximo de 7★.` };
    }
    const cfg = STAR_PERFORATE_TABLE[currentStars];
    const stoneSlot = player.inventory.find((i) => i.id === 'piedra_mejora');
    if ((stoneSlot?.count ?? 0) < cfg.stonesCost) {
      return { ok: false, reason: `Necesitas ${cfg.stonesCost} Piedras de Mejora.` };
    }
    if (player.zeni < cfg.zeniCost) {
      return { ok: false, reason: `Necesitas ${cfg.zeniCost.toLocaleString('es-ES')} Zeni.` };
    }

    if (stoneSlot) stoneSlot.count -= cfg.stonesCost;
    player.zeni -= cfg.zeniCost;
    const tries = (meta.starPityCount ?? 0) + 1;
    const pityTriggered = tries >= cfg.pityLimit;
    const success = pityTriggered || Math.random() * 100 < cfg.successPct;

    if (success) {
      meta.stars = currentStars + 1;
      meta.starPityCount = 0;
      recalculateStats(player);
      return {
        ok: true,
        success: true,
        pityTriggered,
        stars: meta.stars,
        pityCount: 0,
        message: pityTriggered
          ? `¡SUERTE GARANTIZADA (Pity)! ${def.name} alcanzó ${meta.stars}★.`
          : `¡ÉXITO! ${def.name} ahora tiene ${meta.stars}★ ranuras de gema.`,
        player: this.clonePlayer(player),
      };
    }

    meta.starPityCount = tries;
    return {
      ok: true,
      success: false,
      pityTriggered: false,
      stars: currentStars,
      pityCount: tries,
      message: `Falló la perforación de ${def.name}. Pity: ${tries}/${cfg.pityLimit}.`,
      player: this.clonePlayer(player),
    };
  }

  socketEquipmentGem(
    playerId: string,
    itemId: ItemId,
    gemColor: StarGemColor,
  ): { ok: boolean; reason?: string; message?: string; player?: PlayerState } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, reason: 'Jugador no encontrado.' };
    if (player.isTrading) {
      return { ok: false, reason: 'Mejora bloqueada durante un Comercio Seguro.' };
    }
    if (player.zoneId !== 'planeta_yardrat') {
      return {
        ok: false,
        reason: 'Debes visitar a Uranai Baba en el Planeta Yardrat para engarzar gemas.',
      };
    }
    if (!STAR_GEM_CATALOG[gemColor]) return { ok: false, reason: 'Gema inválida.' };
    const def = ITEM_CATALOG[itemId];
    if (!def || def.kind !== 'equipment') return { ok: false, reason: 'Equipo inválido.' };
    const ownedGems = player.starGems?.[gemColor] ?? 0;
    if (ownedGems < 1) return { ok: false, reason: `No tienes ${STAR_GEM_CATALOG[gemColor].name}.` };

    if (!player.equipmentMeta) player.equipmentMeta = {};
    const meta = player.equipmentMeta[itemId];
    if (!meta || (meta.stars ?? 0) < 1) {
      return { ok: false, reason: 'Primero perfora al menos 1★ en este equipo.' };
    }
    if (!meta.socketedGems) meta.socketedGems = [];
    if (meta.socketedGems.length >= (meta.stars ?? 0)) {
      return { ok: false, reason: `Todas las ranuras (${meta.stars}★) ya están ocupadas.` };
    }

    player.starGems![gemColor] = ownedGems - 1;
    meta.socketedGems.push(gemColor);
    recalculateStats(player);
    return {
      ok: true,
      message: `Engarzaste ${STAR_GEM_CATALOG[gemColor].name} (${STAR_GEM_CATALOG[gemColor].label}) en ${def.name} (100%).`,
      player: this.clonePlayer(player),
    };
  }

  buyStarGem(
    playerId: string,
    gemColor: StarGemColor,
  ): { ok: boolean; reason?: string; message?: string; player?: PlayerState } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, reason: 'Jugador no encontrado.' };
    const gem = STAR_GEM_CATALOG[gemColor];
    if (!gem) return { ok: false, reason: 'Gema inválida.' };
    if ((player.gems ?? 0) < gem.priceGems) {
      return { ok: false, reason: `Necesitas ${gem.priceGems} Cristales Divinos.` };
    }
    player.gems = (player.gems ?? 0) - gem.priceGems;
    if (!player.starGems) player.starGems = {};
    player.starGems[gemColor] = (player.starGems[gemColor] ?? 0) + 1;
    return {
      ok: true,
      message: `Compraste ${gem.name} por ${gem.priceGems} Cristales Divinos.`,
      player: this.clonePlayer(player),
    };
  }

  buySafeguardStone(
    playerId: string,
  ): { ok: boolean; reason?: string; message?: string; player?: PlayerState } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, reason: 'Jugador no encontrado.' };
    const price = 6;
    if ((player.gems ?? 0) < price) {
      return { ok: false, reason: `Necesitas ${price} Cristales Divinos.` };
    }
    player.gems = (player.gems ?? 0) - price;
    player.safeguardStones = (player.safeguardStones ?? 0) + 1;
    return {
      ok: true,
      message: `Compraste 1 Piedra Salvaguarda por ${price} Cristales Divinos.`,
      player: this.clonePlayer(player),
    };
  }

  craftSpecialEquipment(
    playerId: string,
    recipeId: string,
  ): { ok: boolean; reason?: string; message?: string; player?: PlayerState } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, reason: 'Jugador no encontrado.' };
    if (player.isTrading) {
      return { ok: false, reason: 'Crafteo bloqueado durante un Comercio Seguro.' };
    }
    if (player.zoneId !== 'planeta_yardrat') {
      return {
        ok: false,
        reason: 'Debes visitar a Uranai Baba en el Planeta Yardrat para craftear equipamiento especial.',
      };
    }
    const recipe = CRAFTING_RECIPES.find((r) => r.id === recipeId);
    if (!recipe) return { ok: false, reason: 'Receta de crafteo no encontrada.' };
    const resultDef = ITEM_CATALOG[recipe.resultItemId];
    if (!resultDef || resultDef.kind !== 'equipment') {
      return { ok: false, reason: 'Equipamiento de receta inválido.' };
    }
    if (player.zeni < recipe.zeniCost) {
      return {
        ok: false,
        reason: `Necesitas ${recipe.zeniCost.toLocaleString('es-ES')} Zeni para forjar ${resultDef.name}.`,
      };
    }
    for (const req of recipe.materials) {
      const owned = player.inventory.find((i) => i.id === req.itemId)?.count ?? 0;
      if (owned < req.count) {
        const mName = ITEM_CATALOG[req.itemId]?.name ?? req.itemId;
        return {
          ok: false,
          reason: `Necesitas ${req.count} ${mName} (tienes ${owned}).`,
        };
      }
    }

    // Deduct Zeni and materials
    player.zeni -= recipe.zeniCost;
    for (const req of recipe.materials) {
      const slot = player.inventory.find((i) => i.id === req.itemId);
      if (slot) slot.count = Math.max(0, slot.count - req.count);
    }

    // Grant item and guarantee high rarity with bonus substats
    this.addInventoryItem(player, recipe.resultItemId, 1, true);
    if (!player.equipmentMeta) player.equipmentMeta = {};
    const existing = player.equipmentMeta[recipe.resultItemId];
    const rolled = rollEquipmentMeta(recipe.targetRarity, true);
    const highFloor =
      recipe.targetRarity === 'angel'
        ? 3
        : recipe.targetRarity === 'god'
          ? 2.2
          : recipe.targetRarity === 'mitico'
            ? 1.6
            : 1;
    rolled.subStats = {
      ...rolled.subStats,
      critDamagePct: Math.max(rolled.subStats.critDamagePct ?? 0, Math.round(10 * highFloor)),
      bonusAtk: Math.max(rolled.subStats.bonusAtk ?? 0, Math.round(28 * highFloor)),
      bonusHp: Math.max(rolled.subStats.bonusHp ?? 0, Math.round(145 * highFloor)),
    };
    if (!existing || RARITY_ORDER[rolled.rarity] >= (RARITY_ORDER[existing.rarity] ?? 0)) {
      player.equipmentMeta[recipe.resultItemId] = {
        ...rolled,
        stars: existing?.stars ?? 0,
        enhanceLevel: existing?.enhanceLevel ?? 0,
        socketedGems: existing?.socketedGems ?? [],
        starPityCount: existing?.starPityCount ?? 0,
      };
    }

    recalculateStats(player);
    this.pushSelfSync(
      player,
      `¡Uranai Baba ha forjado ${resultDef.name} [${RARITY_CONFIG[recipe.targetRarity].label}]!`,
    );
    return {
      ok: true,
      message: `¡Éxito! Uranai Baba ha forjado ${resultDef.name} [${RARITY_CONFIG[recipe.targetRarity].label}].`,
      player: this.clonePlayer(player),
    };
  }

  toggleShenlongAura(
    playerId: string,
  ): { ok: boolean; reason?: string; message?: string; player?: PlayerState } {
    const player = this.players.get(playerId);
    if (!player) return { ok: false, reason: 'Jugador no encontrado.' };
    if (!player.shenlongAuraUnlocked) {
      return { ok: false, reason: 'Primero desbloquea el Aura de Shenlong pidiendo el deseo.' };
    }
    player.shenlongAuraEquipped = !player.shenlongAuraEquipped;
    this.broadcastToZone(player.zoneId, {
      type: 'player_updated',
      player: this.toSnapshot(player),
    });
    return {
      ok: true,
      message: player.shenlongAuraEquipped ? 'Aura de Shenlong equipada.' : 'Aura de Shenlong oculta.',
      player: this.clonePlayer(player),
    };
  }

  private sendToPlayer(playerId: string, msg: WsServerMessage): void {
    const serialized = JSON.stringify(msg);
    for (const c of this.sockets) {
      if (c.playerId === playerId && c.ws.readyState === 1) {
        c.ws.send(serialized);
      }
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
