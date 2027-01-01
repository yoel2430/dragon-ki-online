export type RaceId = 'terricola' | 'namekiano' | 'saiyan';

export type ZoneId =
  | 'pueblo_aru'
  | 'montana_paozu'
  | 'planeta_namek'
  | 'planeta_yardrat'
  | 'yermo_guerreros'
  | 'planeta_kaio'
  | 'mundo_androide'
  | 'reino_supremo'
  | 'planeta_bills'
  | 'excursion_dimensional'
  | 'cuartel_patrulla_roja'
  | 'habitacion_tiempo'
  | 'raid_futuro';

export type StatKey = 'maxHp' | 'maxKi' | 'attack' | 'defense' | 'critChance';

export type SkillSlot = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

export type ItemId =
  | 'senzu'
  | 'capsula_ki'
  | 'traje_entrenamiento'
  | 'armadura_saiyan'
  | 'pantalones_entrenamiento'
  | 'botas_gravedad'
  | 'guantes_ki'
  | 'scouter_tactico'
  | 'radar_dragon'
  | 'pendientes_pothala'
  | 'piedra_mejora'
  | 'esfera_fragmento'
  | 'llave_excursion'
  | 'esencia_ki'
  | 'aleacion_galactica'
  | 'fragmento_estelar'
  | 'nucleo_supremo'
  | 'armadura_divina_yardrat'
  | 'guantes_espirales'
  | 'botas_teletransporte'
  | 'visera_estelar'
  | 'llave_raid_futuro'
  | 'esencia_hakai'
  | 'pluma_celestial'
  | 'armadura_dios_destruccion'
  | 'halo_angelical_celestial'
  | 'grebas_angelicales'
  | 'ropa_broly_legendario'
  | 'pantalones_broly'
  | 'corona_control_broly'
  | 'casco_rey_ox'
  | 'traje_tao_pai_pai'
  | 'armadura_raditz'
  | 'armadura_freezer'
  | 'traje_ginyu'
  | 'chaqueta_androide'
  | 'coraza_cell'
  | 'armadura_cooler'
  | 'pantalones_majin_buu'
  | 'pergamino_namek_bestia'
  | 'pergamino_ssj_blue'
  | 'pergamino_gohan_bestia';

export type EquipmentRarity =
  | 'comun'
  | 'poco_comun'
  | 'raro'
  | 'epico'
  | 'legendario'
  | 'mitico'
  | 'god'
  | 'angel';

export interface EquipmentSubStats {
  critDamagePct?: number;
  lifestealPct?: number;
  maxKiPct?: number;
  reflectPct?: number;
  bonusAtk?: number;
  bonusDef?: number;
  bonusHp?: number;
}

export interface EquipmentRollData {
  rarity: EquipmentRarity;
  stars: number; // 0..7 (perforated star slots)
  enhanceLevel?: number; // 0..8 (+96% base stat at +8)
  socketedGems?: Array<'red' | 'yellow' | 'green' | 'blue' | 'purple' | 'white'>;
  starPityCount?: number;
  subStats: EquipmentSubStats;
}

export interface OwnedSkillBook {
  bookId: string;
  skillId: string;
  targetLevel: number;
  count: number;
}

export interface PendingSkillLearn {
  skillId: string;
  targetLevel: number;
  startedAt: number;
  endsAt: number;
}

export interface PlayerBuffState {
  kaiokenUntil?: number;
  kaiokenBonusPct?: number;
  shieldUntil?: number;
  shieldHp?: number;
  regenUntil?: number;
  guaranteedCritsLeft?: number;
  furyUntil?: number;
  furyBonusPct?: number;
  transformEndsAt?: number;
  transformDamageMult?: number;
  transformHpBonus?: number;
  readingUntil?: number;
  readingSkillName?: string;
}

export interface SummonedPetState {
  active: boolean;
  name: string;
  zoneId: ZoneId;
  position: Vec3;
  rotationY: number;
  hp: number;
  maxHp: number;
  attack: number;
  endsAt: number;
  lastAttackAt: number;
}

export type EquipmentSlot = 'armor' | 'accessory' | 'pants' | 'boots' | 'gloves' | 'radar';
export type DiscipleSlot = 'armor' | 'pants' | 'boots' | 'gloves' | 'radar';
export type DiscipleMode = 'follow' | 'protect' | 'attack' | 'home';
export type SaveSlotId = 'Slot1' | 'Slot2' | 'Slot3';

export interface AppearanceConfig {
  skinIndex: number;
  hairColorIndex: number;
  outfitIndex: number;
}

export interface SaveSlotSummary {
  slotId: SaveSlotId;
  empty: boolean;
  name?: string;
  race?: RaceId;
  powerLevel?: number;
  zeni?: number;
  zoneId?: ZoneId;
  updatedAt?: number;
  savedState?: Partial<PlayerState>;
  appearance?: AppearanceConfig;
  discipleName?: string;
  clanTag?: string | null;
}

export interface DiscipleEquippedState {
  armor?: ItemId;
  pants?: ItemId;
  boots?: ItemId;
  gloves?: ItemId;
  radar?: ItemId;
}

export interface DiscipleState {
  name: string;
  race: RaceId;
  powerLevel: number;
  potentialPoints: number;
  stats: CharacterStats;
  upgrades: StatUpgrades;
  equipped: DiscipleEquippedState;
  mode: DiscipleMode;
  position: Vec3;
  rotationY: number;
  alive: boolean;
  respawnAt: number;
  lastAttackAt: number;
  hitFlashUntil: number;
  kills: number;
  unlocked?: boolean;
  xp?: number;
  xpToNext?: number;
  totalXp?: number;
  autoUpgradesCount?: number;
  lastAutoUpgrade?: { stat: StatKey; at: number };
  unlockedSkills?: string[];
  skillCooldowns?: Record<string, number>;
  lastSkillUsed?: { skillId: string; name: string; color: string; at: number };
}

export interface DiscipleSkillDefinition {
  id: string;
  tier: 1 | 2 | 3 | 4;
  name: string;
  description: string;
  type: 'beam' | 'aoe_stun' | 'heal' | 'ultimate';
  unlockPL: number;
  unlockTotalXp: number;
  kiCost: number;
  cooldownMs: number;
  range: number;
  damageMultiplier: number;
  stunMs?: number;
  healPct?: number;
  bonusCritPct?: number;
  color: string;
}

export interface FusionState {
  active: boolean;
  kind: 'none' | 'pothala' | 'dance';
  fusionName: string;
  endsAt: number;
  cooldownUntil: number;
  bonusDamageMult: number;
  partnerId?: string;
  partnerName?: string;
  partnerRace?: RaceId;
  isCopilot?: boolean;
  bonusCritPct?: number;
  statFormula?: 'disciple_dance' | 'disciple_potara' | 'player_dance' | 'player_potara';
  danceStartedAt?: number;
  partnerStatsBonus?: { maxHp: number; maxKi: number; attack: number; defense: number };
  partnerEquipped?: DiscipleEquippedState;
}

export interface FusionRequestState {
  id: string;
  fromId: string;
  fromName: string;
  fromRace: RaceId;
  fromPL: number;
  toId: string;
  kind: 'dance' | 'pothala';
  createdAt: number;
  expiresAt: number;
}

export type ClanRole = 'leader' | 'captain' | 'member';

export interface ClanPassiveBuffs {
  plGainPct: number;
  hpKiPct: number;
  dmgDefPct: number;
  bossDropPct: number;
  allStatsPct: number;
}

export interface ClanMemberInfo {
  id: string;
  name: string;
  race: RaceId;
  powerLevel: number;
  role: ClanRole;
  contribution?: number;
  online?: boolean;
  zoneId?: ZoneId;
}

export interface ClanChatMessage {
  id: string;
  sender: string;
  text: string;
  at: number;
  kind?: 'chat' | 'system' | 'senzu_request';
  requestId?: string;
  requestedBy?: string;
  donatedCount?: number;
  targetCount?: number;
}

export interface ClanState {
  id: string;
  name: string;
  tag: string;
  leaderId: string;
  leaderName: string;
  level: number;
  xp?: number;
  xpToNext?: number;
  maxMembers?: number;
  donations: number;
  treasuryZeni?: number;
  treasuryGems?: number;
  emblemColor?: string;
  members: ClanMemberInfo[];
  chatLog: ClanChatMessage[];
  defBonusPct: number;
  kiRegenBonusPct: number;
  passiveBuffs?: ClanPassiveBuffs;
  dungeonLastRunDay?: string;
  supremeTitleUntil?: number;
  warWins?: number;
}

export interface ClanWarCrystal {
  id: 'norte' | 'centro' | 'sur';
  name: string;
  ownerClanId: string | null;
  ownerClanTag: string | null;
  ownerClanName: string | null;
  capturePct: number;
  color: string;
}

export interface ClanWarState {
  active: boolean;
  warId: string;
  startedAt: number;
  endsAt: number;
  targetScore: number;
  clanA: { id: string; name: string; tag: string; score: number; members: string[] } | null;
  clanB: { id: string; name: string; tag: string; score: number; members: string[] } | null;
  crystals: ClanWarCrystal[];
  winnerClanId: string | null;
  winnerClanName: string | null;
  statusText: string;
  nextScheduleText: string;
}

export interface PartyMemberState {
  id: string;
  name: string;
  race: RaceId;
  hp: number;
  maxHp: number;
  ki: number;
  maxKi: number;
  powerLevel: number;
  zoneId: ZoneId;
}

export interface PartyState {
  id: string;
  leaderId: string;
  members: PartyMemberState[];
}

export interface TournamentState {
  active: boolean;
  phase: 'idle' | 'countdown' | 'fighting' | 'ended';
  countdownEndsAt: number;
  opponentId: string;
  opponentName: string;
  opponentRace: RaceId;
  opponentHp: number;
  opponentMaxHp: number;
  opponentPowerLevel: number;
  isBot: boolean;
  lastResult?: string;
  wins: number;
  points: number;
}

export interface TournamentRankEntry {
  playerId: string;
  name: string;
  race: RaceId;
  points: number;
  wins: number;
}

export interface TradeOffer {
  zeni: number;
  items: Array<{ id: ItemId; count: number }>;
}

export interface TradeSessionState {
  active: boolean;
  id: string;
  partnerId: string;
  partnerName: string;
  partnerIsBot: boolean;
  myOffer: TradeOffer;
  theirOffer: TradeOffer;
  myLocked: boolean;
  theirLocked: boolean;
  myConfirmed: boolean;
  theirConfirmed: boolean;
  confirmUnlockAt: number;
  status: 'open' | 'completed' | 'cancelled';
  message?: string;
}

export type WishId =
  | 'power_boost'
  | 'zeni_fortune'
  | 'exclusive_power'
  | 'skill_book_high'
  | 'mythic_gear'
  | 'disciple_boost'
  | 'unique_transformation';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface CharacterStats {
  hp: number;
  maxHp: number;
  ki: number;
  maxKi: number;
  attack: number;
  defense: number;
  critChance: number; // percentage 0..75
  critMultiplier: number; // e.g. 1.75
}

export interface StatUpgrades {
  maxHp: number;
  maxKi: number;
  attack: number;
  defense: number;
  critChance: number;
}

export interface InventoryItem {
  id: ItemId;
  name: string;
  count: number;
}

export interface ItemDefinition {
  id: ItemId;
  name: string;
  kind: 'consumable' | 'equipment' | 'key';
  slot?: EquipmentSlot;
  priceZeni: number;
  description: string;
  inShop: boolean;
  bonuses?: {
    attack?: number;
    defense?: number;
    maxHp?: number;
    maxKi?: number;
  };
}

export interface EquippedState {
  armor?: ItemId;
  accessory?: ItemId;
  pants?: ItemId;
  boots?: ItemId;
  gloves?: ItemId;
  radar?: ItemId;
}

export interface WishDefinition {
  id: WishId;
  title: string;
  description: string;
  accentColor: string;
}

export interface WorldDragonBall {
  id: string;
  star: number;
  zoneId: ZoneId;
  position: Vec3;
}

export interface DangerZoneEvent {
  id: string;
  zoneId: ZoneId;
  position: Vec3;
  radius: number;
  durationMs: number;
  explodeAt: number;
  damage: number;
}

export interface PlayerTransformation {
  active: boolean;
  name: string;
  damageMultiplier: number;
  speedMultiplier: number;
  kiDrainPerSec: number;
  auraColor: string;
  hairColor: string;
  lightning: boolean;
}

export interface SenzuPlantState {
  level: number; // 1..10 (synced with player.senzuLevel)
  readyBeans: number; // 0..maxBeans
  maxBeans: number; // starts at 5 at level 1
  lastSproutAt: number; // epoch ms of last sprout cycle anchor
  upgradingToLevel: number | null;
  upgradeStartedAt: number | null;
  upgradeEndsAt: number | null;
}

export interface PlayerState {
  id: string;
  name: string;
  race: RaceId;
  powerLevel: number;
  powerLimitTier?: number; // 0..6 (unlocked with El Gran Patriarca in Namek)
  powerLimit?: number; // Current PL cap
  totalXp?: number;
  unlockedSkills?: string[];
  potentialPoints: number;
  zeni: number;
  gems?: number; // Moneda especial: Cristales Divinos (difícil de conseguir)
  stats: CharacterStats;
  upgrades: StatUpgrades;
  zoneId: ZoneId;
  position: Vec3;
  rotationY: number;
  isFlying: boolean;
  isCharging: boolean;
  transformed: boolean;
  transformation: PlayerTransformation;
  uniqueTransformUnlocked?: boolean;
  uniqueTransformActive?: boolean;
  inventory: InventoryItem[];
  equipped: EquippedState;
  equipmentMeta?: Partial<Record<ItemId, EquipmentRollData>>;
  dailyActivities?: DailyActivitiesState;
  senzuLevel?: number; // 1..10 (Lv1: 500, Lv5: 15,000, Lv10: 100%)
  senzuPlant?: SenzuPlantState;
  activeAmulets?: ActiveAmuletsMap;
  currentSubZoneId?: string;
  storyQuestIndex?: number; // 0..35 (36 misiones principales)
  storyQuestProgress?: { questIndex: number; kills: number; bossKills: number };
  activeBounty?: { id: string; kills: number; targetKills: number } | null;
  bountyCooldowns?: Record<string, number>;
  castLockUntil?: number;
  unlockedRegions?: string[]; // ['tierra', 'namek', 'espacio', 'divino']
  defeatedRegionalBosses?: string[];
  excursion?: ExcursionRunState | null;
  bestExcursionPhase?: number;
  skillLevels?: Record<string, number>;
  skillBooks?: OwnedSkillBook[];
  learningSkills?: PendingSkillLearn[];
  scrollFragments?: number;
  safeguardStones?: number;
  starGems?: Partial<Record<'red' | 'yellow' | 'green' | 'blue' | 'purple' | 'white', number>>;
  activeBuffs?: PlayerBuffState;
  summonedPet?: SummonedPetState | null;
  dragonSummonCooldownUntil?: number;
  shenlongAuraUnlocked?: boolean;
  shenlongAuraEquipped?: boolean;
  disciplePermanentBoostPct?: number;
  timeChamberUnlocked?: boolean;
  dragonBalls: number[]; // unique stars 1..7
  hasShenlongPower: boolean;
  questIndex: number;
  questProgress: number;
  questReadyToTurnIn: boolean;
  cooldowns: Record<SkillSlot, number>; // absolute ms epoch when ready
  meleeComboStep: number;
  lastMeleeAt: number;
  actionCooldowns?: {
    meleeUntil?: number;
    kiBlastUntil?: number;
    chargeUntil?: number;
    flightUntil?: number;
  };
  kills: number;
  dragonBallsCollected: number;
  claimedMilestones?: string[];
  appearance: AppearanceConfig;
  disciple: DiscipleState;
  fusion: FusionState;
  clanId: string | null;
  clanTag: string | null;
  partyId: string | null;
  isTrading: boolean;
  tournamentPoints: number;
  tournamentWins: number;
  tournamentActive: boolean;
  isDead?: boolean;
  respawnAt?: number;
  knowsFusionDance?: boolean;
  leaderTeleportCooldownUntil?: number;
  supremeClanTitleUntil?: number;
  copilotHostId?: string | null;
}

export interface RaceConfig {
  id: RaceId;
  name: string;
  title: string;
  description: string;
  specialty: string;
  passiveLabel: string;
  baseStats: CharacterStats;
  perPointGain: Record<StatKey, number>;
  pointCostBase: Record<StatKey, number>;
  giColor: string;
  accentColor: string;
  skinColor: string;
  hairColor: string;
  auraColor: string;
  transformation: {
    name: string;
    requiredPL: number;
    damageMultiplier: number;
    speedMultiplier: number;
    kiDrainPerSec: number;
    auraColor: string;
    hairColor: string;
    lightning: boolean;
  };
  kiBlastColor: string;
  beamColor: string;
  beamName: string;
  regenPerSec: number;
  kiChargeMultiplier: number;
}

export interface SkillDefinition {
  slot: SkillSlot;
  id: string;
  name: string;
  shortDesc: string;
  kiCost: number;
  cooldownMs: number;
  range: number;
  damageMultiplier: number;
  type: 'beam' | 'aoe_stun' | 'heal' | 'rush' | 'transform';
  color: string;
  unlockPL: number;
  unlockTotalXp?: number;
}

export interface MobTemplate {
  id: string;
  name: string;
  archetype: 'saibaman' | 'wolf' | 'ogre' | 'bandit' | 'soldier' | 'elite' | 'boss';
  maxHp: number;
  attack: number;
  defense: number;
  powerReward: number;
  potentialReward: number;
  zeniMin: number;
  zeniMax: number;
  aggroRadius: number;
  attackRange: number;
  attackCooldownMs: number;
  moveSpeed: number;
  respawnMs: number;
  primaryColor: string;
  accentColor: string;
  scale: number;
  isSuperBoss?: boolean;
}

export interface MobState {
  instanceId: string;
  templateId: string;
  zoneId: ZoneId;
  name: string;
  archetype: MobTemplate['archetype'];
  position: Vec3;
  spawnPos: Vec3;
  patrolTarget: Vec3;
  rotationY: number;
  hp: number;
  maxHp: number;
  attack: number;
  defense: number;
  alive: boolean;
  respawnAt: number;
  targetPlayerId: string | null;
  aiState: 'patrol' | 'chase' | 'windup' | 'attack' | 'stunned';
  windupUntil: number;
  stunnedUntil: number;
  nextAttackAt: number;
  scale: number;
  primaryColor: string;
  accentColor: string;
  hitFlashUntil: number;
  chocolateUntil?: number;
  sealedUntil?: number;
  isSuperBoss?: boolean;
  isEventMob?: boolean;
  isSuperVariant?: boolean;
  baseScale?: number;
  excursionOwnerId?: string;
  excursionPhase?: number;
  regionalBossId?: string;
  regionalSubZoneId?: string;
  isStoryBoss?: boolean;
  aggroDialogText?: string;
  aggroAlertProgress?: number;
  aggroDialogStage?: number;
  isPopoTrialBoss?: boolean;
  popoOwnerId?: string;
}

export interface LootDrop {
  id: string;
  zoneId: ZoneId;
  kind: 'zeni' | ItemId;
  label: string;
  amount: number;
  position: Vec3;
  createdAt: number;
  ownerId?: string;
  ownerName?: string;
  protectedUntil?: number;
  rolledMeta?: EquipmentRollData;
  excursionOwnerId?: string;
  rarityTier?: 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary' | 'mythic' | 'god' | 'angel';
  bookId?: string;
  gemColor?: 'red' | 'yellow' | 'green' | 'blue' | 'purple' | 'white';
  isScrollFragment?: boolean;
  isSafeguard?: boolean;
}

export interface ZonePortal {
  id: string;
  targetZoneId: ZoneId;
  targetSubZoneId?: string;
  portalKind?: 'area' | 'zone';
  label: string;
  position: Vec3;
  color: string;
  requiredPL: number;
  travelCostZeni?: number;
}

export interface ZoneNpc {
  id: string;
  name: string;
  title: string;
  position: Vec3;
  robeColor: string;
  accentColor: string;
  greeting: string;
}

export interface ZoneConfig {
  id: ZoneId;
  name: string;
  planet: string;
  requiredPL: number;
  travelCostZeni: number;
  radius: number;
  spawnPoint: Vec3;
  spaceshipPos: Vec3;
  altarPos?: Vec3;
  skyTop: string;
  skyHorizon: string;
  fogColor: string;
  fogDensity: number;
  groundPrimary: string;
  groundSecondary: string;
  waterColor: string;
  sunColor: string;
  sunIntensity: number;
  hemiSky: string;
  hemiGround: string;
  treeStyle: 'earth' | 'mountain' | 'namek' | 'yardrat' | 'wasteland';
  npc: ZoneNpc;
  portals: ZonePortal[];
  mobSpawns: { templateId: string; position: Vec3 }[];
}

export interface QuestDefinition {
  id: string;
  title: string;
  npcZoneId: ZoneId;
  npcName: string;
  description: string;
  objectiveType: 'talk' | 'kill_any' | 'collect_loot' | 'reach_pl' | 'kill_boss';
  targetCount: number;
  targetZoneId?: ZoneId;
  rewardPL: number;
  rewardPotential: number;
  rewardZeni: number;
  rewardSenzu: number;
  dialogueStart: string;
  dialogueComplete: string;
}

export type CombatActionType =
  | 'melee'
  | 'ki_blast'
  | 'skill'
  | 'use_senzu'
  | 'use_capsule';

export interface CombatActionRequest {
  playerId: string;
  action: CombatActionType;
  targetMobId?: string;
  skillSlot?: SkillSlot;
  playerPos: Vec3;
  aimDir?: Vec3;
}

export interface DamageEvent {
  sourceId: string;
  targetId: string;
  targetKind: 'mob' | 'player';
  rawDamage: number;
  mitigatedDamage: number;
  isCrit: boolean;
  label?: string;
  position: Vec3;
  color: string;
  timestamp: number;
}

export interface CombatActionResponse {
  ok: boolean;
  reason?: string;
  player: PlayerState;
  mob?: MobState;
  affectedMobs?: MobState[];
  damageEvents: DamageEvent[];
  lootSpawned: LootDrop[];
  powerLevelGained: number;
  potentialGained: number;
  knockbackDir?: Vec3;
  comboStep?: number;
  hitstopMs?: number;
  vfx?: string;
  vfxOrigin?: Vec3;
  vfxTarget?: Vec3;
  vfxColor?: string;
  vfxSecondaryColor?: string;
  skillId?: string;
  hitCount?: number;
  aoeRadius?: number;
  castTimeMs?: number;
  castCategory?: string;
}

export interface RemotePlayerSnapshot {
  id: string;
  name: string;
  race: RaceId;
  powerLevel: number;
  zoneId: ZoneId;
  currentSubZoneId?: string;
  towerDeck?: 'ground' | 'karin' | 'kami';
  position: Vec3;
  rotationY: number;
  isFlying: boolean;
  isCharging: boolean;
  transformed: boolean;
  uniqueTransformActive?: boolean;
  isDead?: boolean;
  hasShenlongPower?: boolean;
  appearance?: AppearanceConfig;
  clanTag?: string | null;
  fusionActive?: boolean;
  fusionName?: string;
  equipped?: EquippedState;
  equipmentMeta?: Partial<Record<ItemId, EquipmentRollData>>;
  equippedArmorId?: ItemId;
  equippedArmorRarity?: EquipmentRarity;
  maxEnhanceLevel?: number;
  shenlongAuraEquipped?: boolean;
  kaiokenActive?: boolean;
  shieldActive?: boolean;
  furyActive?: boolean;
  regenActive?: boolean;
  fusionKind?: 'none' | 'pothala' | 'dance';
  fusionPartnerRace?: RaceId;
  fusionPartnerEquipped?: DiscipleEquippedState;
  clanLevel?: number;
  supremeTitle?: boolean;
  disciple?: {
    name: string;
    race: RaceId;
    position: Vec3;
    rotationY: number;
    alive: boolean;
    mode: DiscipleMode;
  };
}

export type ChatChannel = 'global' | 'zone' | 'clan';

export interface ChatMessage {
  id: string;
  channel: ChatChannel;
  senderId: string;
  senderName: string;
  senderRace: RaceId;
  clanTag?: string | null;
  zoneId: ZoneId;
  subZoneName?: string;
  clanId?: string | null;
  text: string;
  timestamp: number;
  supremeTitle?: boolean;
}

export type WsClientMessage =
  | {
      type: 'join';
      playerId: string;
      zoneId: ZoneId;
    }
  | {
      type: 'move';
      playerId: string;
      position: Vec3;
      rotationY: number;
      isFlying: boolean;
      isCharging: boolean;
    }
  | {
      type: 'chat';
      playerId: string;
      channel: ChatChannel;
      text: string;
    };

export type WsServerMessage =
  | {
      type: 'time_chamber_reward';
      pl: number;
      potential: number;
      zeni: number;
      rareDropText?: string;
      player: PlayerState;
    }
  | {
      type: 'zone_state';
      zoneId: ZoneId;
      mobs: MobState[];
      loot: LootDrop[];
      dragonBalls: WorldDragonBall[];
      players: RemotePlayerSnapshot[];
    }
  | {
      type: 'player_updated';
      player: RemotePlayerSnapshot;
    }
  | {
      type: 'player_left';
      playerId: string;
    }
  | {
      type: 'player_damaged';
      playerId: string;
      damageEvent: DamageEvent;
      hp: number;
      maxHp: number;
      respawnAt?: number;
    }
  | {
      type: 'disciple_damaged';
      playerId: string;
      damageEvent: DamageEvent;
      hp: number;
      maxHp: number;
      alive: boolean;
      respawnAt: number;
    }
  | {
      type: 'mob_updated';
      mob: MobState;
    }
  | {
      type: 'loot_updated';
      loot: LootDrop[];
    }
  | {
      type: 'dragon_balls_updated';
      dragonBalls: WorldDragonBall[];
    }
  | {
      type: 'danger_zone_spawn';
      dangerZone: DangerZoneEvent;
    }
  | {
      type: 'global_announcement';
      message: string;
      tone: 'boss' | 'dragon' | 'info';
    }
  | {
      type: 'shenlong_summon';
      zoneId: ZoneId;
      position: Vec3;
      durationMs: number;
      summonerName: string;
      wishTitle: string;
    }
  | {
      type: 'combat_vfx';
      sourceId: string;
      vfx: string;
      origin: Vec3;
      target: Vec3;
      color: string;
      secondaryColor?: string;
      castCategory?: string;
      castTimeMs?: number;
      comboStep?: number;
    }
  | {
      type: 'social_updated';
      playerId: string;
      clanId: string | null;
      clanTag: string | null;
      partyId: string | null;
    }
  | {
      type: 'clan_chat';
      clanId: string;
      message: ClanChatMessage;
    }
  | {
      type: 'self_state_sync';
      playerId: string;
      player: PlayerState;
      toast?: string;
    }
  | {
      type: 'excursion_updated';
      playerId: string;
      excursion: ExcursionRunState | null;
      toast?: string;
    }
  | {
      type: 'world_event_updated';
      event: WorldEventState | null;
    }
  | {
      type: 'chat_message';
      message: ChatMessage;
    }
  | {
      type: 'chat_history';
      messages: ChatMessage[];
    }
  | {
      type: 'raid_summary';
      playerId: string;
      summary: RaidRunSummary;
    };

export type WorldEventId =
  | 'lluvia_ki'
  | 'fiebre_zeni'
  | 'invasion_enemiga'
  | 'despertar_esferas';

export interface WorldEventState {
  id: WorldEventId;
  name: string;
  description: string;
  accentColor: string;
  startedAt: number;
  endsAt: number;
  zoneId?: ZoneId;
  zoneName?: string;
  bonusLabel: string;
  remainingInvaders?: number;
}

export interface DailyGoalProgress {
  kills: number;
  bossKills: number;
  activities: number;
  quests: number;
}

export type PlayerGoalMetric =
  | 'daily_kills'
  | 'daily_boss_kills'
  | 'daily_activities'
  | 'daily_quests'
  | 'total_kills'
  | 'power_level'
  | 'best_phase'
  | 'dragon_balls'
  | 'disciple_unlocked';

export interface PlayerGoalDef {
  id: string;
  category: 'daily' | 'progress';
  title: string;
  description: string;
  metric: PlayerGoalMetric;
  target: number;
  rewardZeni: number;
  rewardStones?: number;
  rewardSenzu?: number;
  rewardPotential?: number;
  rewardGems?: number;
}

export interface DailyActivitiesState {
  dateKey: string; // YYYY-MM-DD
  dungeonEntriesLeft: number; // max 2/day
  timeChamberSecondsLeft: number; // legacy field retained for backwards compatibility
  timeChamberActive: boolean; // disabled in favor of Metas
  openedChests: Record<string, number>; // legacy field retained for backwards compatibility
  dailyProgress?: DailyGoalProgress;
  claimedDailyGoals?: string[];
  dailyMobCrystalClaimed?: boolean; // +2 Cristales Divinos al matar 1 mob cada día
}

export interface DungeonRoomState {
  room: 1 | 2 | 3;
  name: string;
  enemiesRemaining: number;
  enemiesTotal: number;
  bossName?: string;
}

export interface DungeonState {
  active: boolean;
  id: string;
  partyMode: boolean;
  startedAt: number;
  endsAt: number; // 15 min limit
  currentRoom: 1 | 2 | 3;
  rooms: DungeonRoomState[];
  completed: boolean;
  chestClaimed: boolean;
  lastMessage?: string;
}

export type RaidDifficultyId = 'normal' | 'dificil' | 'extremo' | 'divino';

export interface RaidLootEntry {
  label: string;
  rarity: EquipmentRarity;
  count: number;
  isMaterial?: boolean;
}

export interface RaidRunSummary {
  difficulty: RaidDifficultyId;
  difficultyLabel: string;
  completed: boolean;
  zonesCleared: number;
  totalZones: number;
  bossesDefeated: number;
  totalZeniEarned: number;
  totalPlEarned: number;
  totalGemsEarned: number;
  lootItems: RaidLootEntry[];
  materials: RaidLootEntry[];
  returnCountdownEndsAt?: number;
  returnedAt?: number;
}

export interface ExcursionRunState {
  active: boolean;
  mode?: 'excursion' | 'red_ribbon' | 'raid_futuro';
  id: string;
  phase: number;
  totalZones?: number;
  raidDifficulty?: RaidDifficultyId;
  raidDifficultyLabel?: string;
  isMiniBoss?: boolean;
  bossesDefeated?: number;
  completed?: boolean;
  returnCountdownEndsAt?: number;
  raidLoot?: RaidLootEntry[];
  raidMaterials?: RaidLootEntry[];
  enemiesRemaining: number;
  enemiesTotal: number;
  isBossPhase: boolean;
  bossName?: string;
  returnZoneId: ZoneId;
  returnSubZoneId?: string;
  returnPos: Vec3;
  startedAt: number;
  endsAt: number;
  totalZeniEarned: number;
  totalPlEarned: number;
  totalGemsEarned?: number;
  dropsEarned: string[];
  highestPhase: number;
  nextPhaseAt?: number;
  lastMessage?: string;
}

export interface HiddenChestDef {
  id: string;
  name: string;
  zoneId: ZoneId;
  zoneLabel: string;
  heightHint: string;
  zeniReward: number;
  stonesReward: number;
  senzuReward: number;
  cooldownMs: number;
}

export type AmuletId =
  | 'bua_tri_tue'
  | 'bua_manh_me'
  | 'bua_da_trau'
  | 'bua_thu_hut'
  | 'bua_de_tu';

export type AmuletDurationKey = '1h' | '8h';

export type ActiveAmuletsMap = Partial<Record<AmuletId, number>>;

export interface AmuletDefinition {
  id: AmuletId;
  name: string;
  nroName: string;
  shortLabel: string;
  description: string;
  effectLabel: string;
  price1h: number;
  price8h: number;
  color: string;
  badgeClass: string;
}
