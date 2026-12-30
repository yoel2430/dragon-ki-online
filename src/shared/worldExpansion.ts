import type { EquipmentRarity, EquipmentRollData, EquipmentSubStats, ItemId, ZoneId } from './types.ts';

export type RegionId = 'tierra' | 'namek' | 'espacio' | 'divino';

export interface RegionDefinition {
  id: RegionId;
  name: string;
  subtitle: string;
  accentColor: string;
  badgeClass: string;
  requiredPassBossId?: string;
}

export interface SubZoneDefinition {
  id: string;
  regionId: RegionId;
  zoneId: ZoneId; // Escena 3D base en Web
  name: string;
  minPL: number;
  tier: number; // 1..20 (escala sub-stats de equipamiento)
  npcName: string;
  enemiesLabel: string;
  ambientHex: string;
  fogHex: string;
  musicMood: string;
  neighbors: string[];
  regionalBossId?: string;
  description: string;
}

export interface RarityOdds {
  comun: number;
  poco_comun: number;
  raro: number;
  epico: number;
  legendario: number;
  mitico: number;
  god: number;
  angel: number;
}

export interface RegionalBossDefinition {
  id: string;
  name: string;
  subZoneId: string;
  regionId: RegionId;
  recommendedPL: number;
  hp: number;
  attack: number;
  rewardZeni: number;
  rewardPL: number;
  rewardPotential: number;
  rewardStones: number;
  unlocksRegionId?: RegionId;
  dropItems: ItemId[];
  rarityOdds: RarityOdds;
  dropChancePct: number;
  keyDropChancePct?: number;
}

export interface ExtendedQuestDef {
  id: string;
  index: number; // 1..26
  regionId: RegionId;
  subZoneId: string;
  title: string;
  npcName: string;
  objectiveType: 'explore' | 'wave' | 'boss' | 'collect';
  objectiveLabel: string;
  rewardZeni: number;
  rewardPL: number;
  rewardPotential: number;
  rewardStones: number;
  requiredPL: number;
}

export interface RepeatableBountyDef {
  id: string;
  regionId: RegionId;
  subZoneId: string;
  title: string;
  targetLabel: string;
  targetKills: number;
  rewardZeni: number;
  rewardPL: number;
  rewardStones: number;
  equipChestChancePct: number;
  minPL: number;
}

export const BOUNTY_COOLDOWN_MS = 10 * 60_000;

export function getStoryQuestRequirement(q: ExtendedQuestDef): {
  kind: 'explore' | 'kills' | 'boss';
  target: number;
  label: string;
  bossName?: string;
  subZoneName: string;
  regionName: string;
} {
  const sz = SUB_ZONE_MAP[q.subZoneId];
  const reg = WORLD_REGIONS.find((r) => r.id === q.regionId);
  const bossDef = sz?.regionalBossId ? REGIONAL_BOSS_MAP[sz.regionalBossId] : undefined;
  const subZoneName = sz?.name ?? q.subZoneId;
  const regionName = reg?.name ?? q.regionId;
  if (q.objectiveType === 'boss') {
    const bossName = bossDef?.name;
    return {
      kind: 'boss',
      target: 1,
      label: bossName
        ? `Derrota al Jefe ${bossName} en ${subZoneName}`
        : `Derrota 1 Jefe en ${subZoneName}`,
      bossName,
      subZoneName,
      regionName,
    };
  }
  if (q.objectiveType === 'wave') {
    return {
      kind: 'kills',
      target: 5,
      label: `Derrota 5 enemigos (${subZoneName})`,
      subZoneName,
      regionName,
    };
  }
  if (q.objectiveType === 'collect') {
    return {
      kind: 'kills',
      target: 4,
      label: `Derrota 4 enemigos para reunir esencia (${subZoneName})`,
      subZoneName,
      regionName,
    };
  }
  return {
    kind: 'explore',
    target: 1,
    label: `Viaja a ${subZoneName} (${regionName})`,
    subZoneName,
    regionName,
  };
}

export function getRegionUnlockGuide(regionId: RegionId): {
  questNumber: number;
  bossName: string;
  subZoneId: string;
  subZoneName: string;
  regionName: string;
  requiredPL: number;
  unlocksLabel: string;
} | null {
  const build = (
    questNumber: number,
    fallbackBoss: string,
    subZoneId: string,
    requiredPL: number,
    unlocksRegionId: RegionId,
  ) => {
    const sz = SUB_ZONE_MAP[subZoneId];
    const bossDef = sz?.regionalBossId ? REGIONAL_BOSS_MAP[sz.regionalBossId] : undefined;
    const bossReg = sz ? WORLD_REGIONS.find((r) => r.id === sz.regionId) : undefined;
    const targetReg = WORLD_REGIONS.find((r) => r.id === unlocksRegionId);
    return {
      questNumber,
      bossName: bossDef?.name ?? fallbackBoss,
      subZoneId,
      subZoneName: sz?.name ?? subZoneId,
      regionName: bossReg?.name ?? sz?.regionId ?? 'Tierra',
      requiredPL,
      unlocksLabel: targetReg?.name ?? unlocksRegionId,
    };
  };
  if (regionId === 'namek') {
    return build(10, 'Raditz', 'torre_karin', 620, 'namek');
  }
  if (regionId === 'espacio') {
    return build(17, 'Freezer', 'namek_crater', 1350, 'espacio');
  }
  if (regionId === 'divino') {
    return build(22, 'Cell', 'cinturon_asteroides', 2200, 'divino');
  }
  return null;
}

export const AI_OPTIMIZATION_CONSTANTS = {
  ROBLOX_ACTIVE_STUDS: 400,
  WEB_ACTIVE_RADIUS: 48, // Equivalente a ~400 studs para hibernar IA lejana
};

export const WORLD_REGIONS: RegionDefinition[] = [
  {
    id: 'tierra',
    name: 'Tierra',
    subtitle: 'Origen Marcial (5 áreas · Tiers 1–5)',
    accentColor: '#22c55e',
    badgeClass: 'border-emerald-400/50 bg-emerald-950/45 text-emerald-200',
  },
  {
    id: 'namek',
    name: 'Planeta Namek',
    subtitle: 'Imperio de Freezer (5 áreas · Tiers 6–10)',
    accentColor: '#06b6d4',
    badgeClass: 'border-cyan-400/50 bg-cyan-950/45 text-cyan-200',
    requiredPassBossId: 'boss_raditz',
  },
  {
    id: 'espacio',
    name: 'Yardrat y Espacio',
    subtitle: 'Guerra Galáctica (5 áreas · Tiers 11–15)',
    accentColor: '#a855f7',
    badgeClass: 'border-purple-400/50 bg-purple-950/45 text-purple-200',
    requiredPassBossId: 'boss_freezer',
  },
  {
    id: 'divino',
    name: 'Reino Divino',
    subtitle: 'Cima del Multiverso (5 áreas · Tiers 16–20)',
    accentColor: '#f59e0b',
    badgeClass: 'border-amber-400/50 bg-amber-950/45 text-amber-200',
    requiredPassBossId: 'boss_cell',
  },
];

export const SUB_ZONES: SubZoneDefinition[] = [
  // --- TIERRA (5 áreas únicas · solo portales internos) ---
  {
    id: 'aldea_aru',
    regionId: 'tierra',
    zoneId: 'pueblo_aru',
    name: 'Aldea Aru',
    minPL: 0,
    tier: 1,
    npcName: 'Maestro Roshi',
    enemiesLabel: 'Saibaman, Lobos de Ki',
    ambientHex: '#2563eb',
    fogHex: '#a8dcf8',
    musicMood: 'Aldea Serena',
    neighbors: ['bosque_bambu'],
    description: 'Valle inicial rodeado de colinas verdes donde entrenan los jóvenes guerreros.',
  },
  {
    id: 'bosque_bambu',
    regionId: 'tierra',
    zoneId: 'pueblo_aru',
    name: 'Bosque de Bambú',
    minPL: 150,
    tier: 2,
    npcName: 'Explorador Yamcha',
    enemiesLabel: 'Lobos Alfa, Bandidos del Bosque',
    ambientHex: '#15803d',
    fogHex: '#86efac',
    musicMood: 'Sendero del Viento',
    neighbors: ['aldea_aru', 'montana_paoz'],
    regionalBossId: 'boss_rey_ox',
    description: 'Sendero espeso custodiado por bestias ágiles y el imponente Rey Ox.',
  },
  {
    id: 'montana_paoz',
    regionId: 'tierra',
    zoneId: 'montana_paozu',
    name: 'Sendero de Paozu',
    minPL: 220,
    tier: 3,
    npcName: 'Abuelo Gohan',
    enemiesLabel: 'Bandidos Red Ribbon, Ogros',
    ambientHex: '#1d4ed8',
    fogHex: '#e2d2ba',
    musicMood: 'Cumbre Marcial',
    neighbors: ['bosque_bambu', 'llanura_red_ribbon'],
    regionalBossId: 'boss_tao_pai_pai',
    description: 'Picos rocosos infestados por la Patrulla Roja y el asesino Tao Pai Pai.',
  },
  {
    id: 'llanura_red_ribbon',
    regionId: 'tierra',
    zoneId: 'montana_paozu',
    name: 'Llanura Patrulla Roja',
    minPL: 340,
    tier: 4,
    npcName: 'Exploradora Bulma',
    enemiesLabel: 'Mercenarios RR, Ogros Blindados',
    ambientHex: '#b45309',
    fogHex: '#fcd34d',
    musicMood: 'Frente de Acero',
    neighbors: ['montana_paoz', 'torre_karin'],
    description: 'Explanada militarizada de la Patrulla Roja rumbo a la sagrada Cumbre de Karin.',
  },
  {
    id: 'torre_karin',
    regionId: 'tierra',
    zoneId: 'montana_paozu',
    name: 'Cumbre de Karin',
    minPL: 480,
    tier: 5,
    npcName: 'Maestro Karin',
    enemiesLabel: 'Guerreros Saiyan Exploradores',
    ambientHex: '#0284c7',
    fogHex: '#bae6fd',
    musicMood: 'Santuario Celeste',
    neighbors: ['llanura_red_ribbon'],
    regionalBossId: 'boss_raditz',
    description: 'Altar sagrado sobre la torre. Vence a Raditz y aborda la Nave Espacial para ir a Namek.',
  },

  // --- PLANETA NAMEK (5 áreas únicas · solo portales internos) ---
  {
    id: 'namek_llanura',
    regionId: 'namek',
    zoneId: 'planeta_namek',
    name: 'Pradera Turquesa',
    minPL: 700,
    tier: 6,
    npcName: 'El Gran Patriarca',
    enemiesLabel: 'Soldados de Freezer',
    ambientHex: '#0e7490',
    fogHex: '#6ee7b7',
    musicMood: 'Brisa Namekiana',
    neighbors: ['namek_aldea'],
    description: 'Praderas turquesa donde El Gran Patriarca desbloquea tu límite de poder.',
  },
  {
    id: 'namek_aldea',
    regionId: 'namek',
    zoneId: 'planeta_namek',
    name: 'Aldea del Patriarca',
    minPL: 850,
    tier: 7,
    npcName: 'Nail',
    enemiesLabel: 'Escuadrón de Élite Dodoria',
    ambientHex: '#0f766e',
    fogHex: '#5eead4',
    musicMood: 'Resistencia Namek',
    neighbors: ['namek_llanura', 'namek_isla'],
    regionalBossId: 'boss_dodoria',
    description: 'Último bastión pacífico asediado por la brutalidad de Dodoria.',
  },
  {
    id: 'namek_isla',
    regionId: 'namek',
    zoneId: 'planeta_namek',
    name: 'Archipiélago Esmeralda',
    minPL: 1000,
    tier: 8,
    npcName: 'Dende',
    enemiesLabel: 'Guardia Imperial Zarbon',
    ambientHex: '#0d9488',
    fogHex: '#99f6e4',
    musicMood: 'Mareas Verdes',
    neighbors: ['namek_aldea', 'namek_canon'],
    regionalBossId: 'boss_zarbon',
    description: 'Archipiélago donde Zarbon protege el paso hacia el cañón sagrado.',
  },
  {
    id: 'namek_canon',
    regionId: 'namek',
    zoneId: 'planeta_namek',
    name: 'Cañón del Despertar',
    minPL: 1100,
    tier: 9,
    npcName: 'Anciano Moori',
    enemiesLabel: 'Exploradores Élite Imperiales',
    ambientHex: '#047857',
    fogHex: '#6ee7b7',
    musicMood: 'Eco de los Dragones',
    neighbors: ['namek_isla', 'namek_crater'],
    description: 'Desfiladero de cristal verde donde resuenan las energías de las Esferas de Namek.',
  },
  {
    id: 'namek_crater',
    regionId: 'namek',
    zoneId: 'planeta_namek',
    name: 'Cráter de Freezer',
    minPL: 1250,
    tier: 10,
    npcName: 'Guerrero Piccolo',
    enemiesLabel: 'Fuerzas Especiales Élite',
    ambientHex: '#7c3aed',
    fogHex: '#c4b5fd',
    musicMood: 'Choque Imperial',
    neighbors: ['namek_canon'],
    regionalBossId: 'boss_freezer',
    description: 'Campo devastado. Derrota a Freezer y regresa a la Nave Espacial para viajar a Yardrat.',
  },

  // --- YARDRAT Y ESPACIO (5 áreas únicas · solo portales internos) ---
  {
    id: 'yardrat_valle',
    regionId: 'espacio',
    zoneId: 'planeta_yardrat',
    name: 'Valle Espiritual de Yardrat',
    minPL: 1350,
    tier: 11,
    npcName: 'Maestro Pybara',
    enemiesLabel: 'Discípulos Sombra, Drones',
    ambientHex: '#4c1d95',
    fogHex: '#fde68a',
    musicMood: 'Ritmo Dimensional',
    neighbors: ['yardrat_templo'],
    description: 'Terrazas violetas donde se perfecciona el control del espíritu y el Ki.',
  },
  {
    id: 'yardrat_templo',
    regionId: 'espacio',
    zoneId: 'planeta_yardrat',
    name: 'Templo Pybara',
    minPL: 1500,
    tier: 12,
    npcName: 'Sabio Hatok',
    enemiesLabel: 'Capitanes Ginyu',
    ambientHex: '#6d28d9',
    fogHex: '#ddd6fe',
    musicMood: 'Ecos de la Teletransportación',
    neighbors: ['yardrat_valle', 'yardrat_oraculo'],
    regionalBossId: 'boss_ginyu',
    description: 'Cúpula antigua invadida por los supervivientes de las Fuerzas Ginyu.',
  },
  {
    id: 'yardrat_oraculo',
    regionId: 'espacio',
    zoneId: 'planeta_yardrat',
    name: 'Mirador del Oráculo',
    minPL: 1600,
    tier: 13,
    npcName: 'Uranai Baba',
    enemiesLabel: 'Guardianes Astrales, Soldados Élite',
    ambientHex: '#7e22ce',
    fogHex: '#f5d0fe',
    musicMood: 'Bazar del Espíritu',
    neighbors: ['yardrat_templo', 'nave_espacial'],
    description: 'Santuario místico de Uranai Baba: forja equipo especial y mejora tus armas con piedras.',
  },
  {
    id: 'nave_espacial',
    regionId: 'espacio',
    zoneId: 'yermo_guerreros',
    name: 'Cubierta Imperial',
    minPL: 1750,
    tier: 14,
    npcName: 'Trunks del Futuro',
    enemiesLabel: 'Androides de Reconocimiento',
    ambientHex: '#334155',
    fogHex: '#94a3b8',
    musicMood: 'Cubierta Metálica',
    neighbors: ['yardrat_oraculo', 'cinturon_asteroides'],
    regionalBossId: 'boss_androides',
    description: 'Fortaleza orbital custodiada por los gemelos Androide 17 y 18.',
  },
  {
    id: 'cinturon_asteroides',
    regionId: 'espacio',
    zoneId: 'yermo_guerreros',
    name: 'Yermo de Asteroides',
    minPL: 1950,
    tier: 15,
    npcName: 'Gohan del Futuro',
    enemiesLabel: 'Bio-Clones Cell Jr.',
    ambientHex: '#7c2d12',
    fogHex: '#fdba74',
    musicMood: 'Última Arena',
    neighbors: ['nave_espacial'],
    regionalBossId: 'boss_cell',
    description: 'Roca flotante extrema. Vence a Cell Perfecto y usa la Nave Espacial hacia el Reino Divino.',
  },

  // --- REINO DIVINO (5 áreas únicas · solo portales internos) ---
  {
    id: 'planeta_kaiosama',
    regionId: 'divino',
    zoneId: 'planeta_kaio',
    name: 'Pradera de Kaiosama',
    minPL: 3500,
    tier: 16,
    npcName: 'Kaiosama del Norte',
    enemiesLabel: 'Cell Jr., Bio-Androide',
    ambientHex: '#0369a1',
    fogHex: '#bae6fd',
    musicMood: 'Camino de la Serpiente',
    neighbors: ['santuario_supremo'],
    description: 'Pradera celestial de gravedad x10 con enemigos muy superiores al Yermo.',
  },
  {
    id: 'santuario_supremo',
    regionId: 'divino',
    zoneId: 'mundo_androide',
    name: 'Avenida en Ruinas',
    minPL: 8000,
    tier: 17,
    npcName: 'Trunks del Futuro',
    enemiesLabel: 'Bio-Androide, Guerreros Majin',
    ambientHex: '#334155',
    fogHex: '#fda4af',
    musicMood: 'Futuro Alterno',
    neighbors: ['planeta_kaiosama', 'torre_tiempo'],
    description: 'Metrópolis devastada donde habitan androides mejorados y tropas Majin.',
  },
  {
    id: 'torre_tiempo',
    regionId: 'divino',
    zoneId: 'mundo_androide',
    name: 'Torre del Tiempo Fracturado',
    minPL: 14000,
    tier: 18,
    npcName: 'Kaioshin del Tiempo',
    enemiesLabel: 'Majin Élite, Centinelas Temporales',
    ambientHex: '#be123c',
    fogHex: '#fecdd3',
    musicMood: 'Grieta del Destino',
    neighbors: ['santuario_supremo', 'arena_dimensional'],
    description: 'Aguja suspendida entre líneas temporales con enemigos cada vez más imponentes.',
  },
  {
    id: 'arena_dimensional',
    regionId: 'divino',
    zoneId: 'reino_supremo',
    name: 'Planicie Kaioshin',
    minPL: 22000,
    tier: 19,
    npcName: 'Shin (Kaioshin)',
    enemiesLabel: 'Demonio Élite, Aprendiz Celestial',
    ambientHex: '#ca8a04',
    fogHex: '#fef08a',
    musicMood: 'Planicie Eterna',
    neighbors: ['torre_tiempo', 'trono_divino'],
    description: 'Santuario sagrado custodiado por demonios élite y aprendices celestiales.',
  },
  {
    id: 'trono_divino',
    regionId: 'divino',
    zoneId: 'planeta_bills',
    name: 'Santuario de Bills',
    minPL: 60000,
    tier: 20,
    npcName: 'Whis',
    enemiesLabel: 'Aprendiz Celestial, Titán de Destrucción',
    ambientHex: '#6b21a8',
    fogHex: '#e879f9',
    musicMood: 'Nebulosa Divina',
    neighbors: ['arena_dimensional'],
    description: 'El mundo más peligroso: requiere romper tu límite de poder con El Gran Patriarca.',
  },
];

export const SUB_ZONE_MAP: Record<string, SubZoneDefinition> = Object.fromEntries(
  SUB_ZONES.map((sz) => [sz.id, sz]),
);

const ALL_EQUIP_ITEMS: ItemId[] = [
  'traje_entrenamiento',
  'armadura_saiyan',
  'pantalones_entrenamiento',
  'botas_gravedad',
  'guantes_ki',
  'scouter_tactico',
  'radar_dragon',
];

export const REGIONAL_BOSSES: RegionalBossDefinition[] = [
  {
    id: 'boss_rey_ox',
    name: 'Rey Ox',
    subZoneId: 'bosque_bambu',
    regionId: 'tierra',
    recommendedPL: 180,
    hp: 1950,
    attack: 82,
    rewardZeni: 900,
    rewardPL: 110,
    rewardPotential: 5,
    rewardStones: 1,
    dropItems: ['traje_entrenamiento', 'pantalones_entrenamiento', 'guantes_ki'],
    rarityOdds: { comun: 42, poco_comun: 30, raro: 18, epico: 7, legendario: 2.3, mitico: 0.55, god: 0.13, angel: 0.02 },
    dropChancePct: 38,
    keyDropChancePct: 5,
  },
  {
    id: 'boss_tao_pai_pai',
    name: 'Tao Pai Pai',
    subZoneId: 'montana_paoz',
    regionId: 'tierra',
    recommendedPL: 320,
    hp: 3200,
    attack: 115,
    rewardZeni: 1400,
    rewardPL: 175,
    rewardPotential: 7,
    rewardStones: 2,
    dropItems: ['guantes_ki', 'botas_gravedad', 'traje_entrenamiento'],
    rarityOdds: { comun: 36, poco_comun: 30, raro: 20, epico: 9, legendario: 3.6, mitico: 1.1, god: 0.25, angel: 0.05 },
    dropChancePct: 42,
    keyDropChancePct: 6,
  },
  {
    id: 'boss_raditz',
    name: 'Raditz',
    subZoneId: 'torre_karin',
    regionId: 'tierra',
    recommendedPL: 620,
    hp: 5400,
    attack: 162,
    rewardZeni: 2400,
    rewardPL: 320,
    rewardPotential: 10,
    rewardStones: 3,
    unlocksRegionId: 'namek',
    dropItems: ['armadura_saiyan', 'scouter_tactico', 'botas_gravedad'],
    rarityOdds: { comun: 30, poco_comun: 29, raro: 22, epico: 11.5, legendario: 5.0, mitico: 1.9, god: 0.5, angel: 0.1 },
    dropChancePct: 48,
    keyDropChancePct: 6,
  },
  {
    id: 'boss_dodoria',
    name: 'Dodoria',
    subZoneId: 'namek_aldea',
    regionId: 'namek',
    recommendedPL: 900,
    hp: 7600,
    attack: 205,
    rewardZeni: 3200,
    rewardPL: 430,
    rewardPotential: 13,
    rewardStones: 3,
    dropItems: ['armadura_saiyan', 'pantalones_entrenamiento', 'guantes_ki'],
    rarityOdds: { comun: 24, poco_comun: 27, raro: 24, epico: 14, legendario: 7.0, mitico: 2.9, god: 0.9, angel: 0.2 },
    dropChancePct: 52,
    keyDropChancePct: 6,
  },
  {
    id: 'boss_zarbon',
    name: 'Zarbon',
    subZoneId: 'namek_isla',
    regionId: 'namek',
    recommendedPL: 1100,
    hp: 9200,
    attack: 235,
    rewardZeni: 4100,
    rewardPL: 540,
    rewardPotential: 15,
    rewardStones: 4,
    dropItems: ['scouter_tactico', 'botas_gravedad', 'armadura_saiyan'],
    rarityOdds: { comun: 19, poco_comun: 25, raro: 25, epico: 16.5, legendario: 9.0, mitico: 3.8, god: 1.35, angel: 0.35 },
    dropChancePct: 56,
    keyDropChancePct: 7,
  },
  {
    id: 'boss_freezer',
    name: 'Freezer',
    subZoneId: 'namek_crater',
    regionId: 'namek',
    recommendedPL: 1350,
    hp: 13200,
    attack: 292,
    rewardZeni: 6500,
    rewardPL: 860,
    rewardPotential: 20,
    rewardStones: 6,
    unlocksRegionId: 'espacio',
    dropItems: ALL_EQUIP_ITEMS,
    rarityOdds: { comun: 13, poco_comun: 21, raro: 25, epico: 19.5, legendario: 12.5, mitico: 6.0, god: 2.35, angel: 0.65 },
    dropChancePct: 65,
    keyDropChancePct: 8,
  },
  {
    id: 'boss_ginyu',
    name: 'Fuerzas Especiales Ginyu',
    subZoneId: 'yardrat_templo',
    regionId: 'espacio',
    recommendedPL: 1600,
    hp: 15200,
    attack: 320,
    rewardZeni: 7400,
    rewardPL: 980,
    rewardPotential: 22,
    rewardStones: 6,
    dropItems: ['scouter_tactico', 'radar_dragon', 'guantes_ki', 'botas_gravedad'],
    rarityOdds: { comun: 10, poco_comun: 18, raro: 24, epico: 22, legendario: 15, mitico: 7.2, god: 2.9, angel: 0.9 },
    dropChancePct: 68,
    keyDropChancePct: 8,
  },
  {
    id: 'boss_androides',
    name: 'Androide 17 y 18',
    subZoneId: 'nave_espacial',
    regionId: 'espacio',
    recommendedPL: 1850,
    hp: 17800,
    attack: 358,
    rewardZeni: 8800,
    rewardPL: 1180,
    rewardPotential: 24,
    rewardStones: 7,
    dropItems: ALL_EQUIP_ITEMS,
    rarityOdds: { comun: 7, poco_comun: 14, raro: 23, epico: 24, legendario: 17.5, mitico: 9.3, god: 3.9, angel: 1.3 },
    dropChancePct: 70,
    keyDropChancePct: 8,
  },
  {
    id: 'boss_cell',
    name: 'Cell Perfecto',
    subZoneId: 'cinturon_asteroides',
    regionId: 'espacio',
    recommendedPL: 2200,
    hp: 23000,
    attack: 412,
    rewardZeni: 12500,
    rewardPL: 1680,
    rewardPotential: 30,
    rewardStones: 10,
    unlocksRegionId: 'divino',
    dropItems: ALL_EQUIP_ITEMS,
    rarityOdds: { comun: 4, poco_comun: 10, raro: 19, epico: 25, legendario: 21, mitico: 12.5, god: 6.2, angel: 2.3 },
    dropChancePct: 75,
    keyDropChancePct: 9,
  },
];

export const REGIONAL_BOSS_MAP: Record<string, RegionalBossDefinition> = Object.fromEntries(
  REGIONAL_BOSSES.map((b) => [b.id, b]),
);

export const LOOT_TABLE_CONFIG = {
  normalMobDropChancePct: 9,
  getOddsForTier(tier: number): RarityOdds {
    if (tier >= 13) {
      return { comun: 12, poco_comun: 20, raro: 25, epico: 21, legendario: 12.5, mitico: 6.2, god: 2.5, angel: 0.8 };
    }
    if (tier >= 9) {
      return { comun: 22, poco_comun: 26, raro: 24, epico: 15.5, legendario: 7.8, mitico: 3.4, god: 1.05, angel: 0.25 };
    }
    if (tier >= 5) {
      return { comun: 34, poco_comun: 29, raro: 21, epico: 10.5, legendario: 3.9, mitico: 1.25, god: 0.3, angel: 0.05 };
    }
    return { comun: 49, poco_comun: 28, raro: 14.5, epico: 5.8, legendario: 1.9, mitico: 0.65, god: 0.13, angel: 0.02 };
  },
  rollRarity(odds: RarityOdds, rng: () => number = Math.random): EquipmentRarity {
    const total =
      odds.comun +
      odds.poco_comun +
      odds.raro +
      odds.epico +
      odds.legendario +
      odds.mitico +
      odds.god +
      odds.angel;
    let roll = rng() * total;
    if ((roll -= odds.angel) < 0) return 'angel';
    if ((roll -= odds.god) < 0) return 'god';
    if ((roll -= odds.mitico) < 0) return 'mitico';
    if ((roll -= odds.legendario) < 0) return 'legendario';
    if ((roll -= odds.epico) < 0) return 'epico';
    if ((roll -= odds.raro) < 0) return 'raro';
    if ((roll -= odds.poco_comun) < 0) return 'poco_comun';
    return 'comun';
  },
  rollEquipment(
    tier: number,
    customOdds?: RarityOdds,
    itemsPool: ItemId[] = ALL_EQUIP_ITEMS,
    rng: () => number = Math.random,
  ): { itemId: ItemId; meta: EquipmentRollData } {
    const itemId = itemsPool[Math.floor(rng() * itemsPool.length)];
    const rarity = LOOT_TABLE_CONFIG.rollRarity(
      customOdds ?? LOOT_TABLE_CONFIG.getOddsForTier(tier),
      rng,
    );
    const scale = 1 + Math.max(0, tier - 1) * 0.14;
    const rarityBonus =
      rarity === 'angel'
        ? 3.1
        : rarity === 'god'
          ? 2.55
          : rarity === 'mitico'
            ? 2.1
            : rarity === 'legendario'
              ? 1.75
              : rarity === 'epico'
                ? 1.45
                : rarity === 'raro'
                  ? 1.24
                  : rarity === 'poco_comun'
                    ? 1.1
                    : 1.0;

    const subStats: EquipmentSubStats = {
      bonusAtk: Math.max(2, Math.round((3 + rng() * 5) * scale * rarityBonus)),
      bonusDef: Math.max(2, Math.round((2 + rng() * 4) * scale * rarityBonus)),
      bonusHp: Math.max(15, Math.round((22 + rng() * 30) * scale * rarityBonus)),
    };
    if (
      rarity === 'epico' ||
      rarity === 'legendario' ||
      rarity === 'mitico' ||
      rarity === 'god' ||
      rarity === 'angel'
    ) {
      subStats.critDamagePct = Math.round((6 + rng() * 14) * rarityBonus * 0.58);
      subStats.lifestealPct = Math.round((2 + rng() * 6) * rarityBonus * 0.5);
    }
    if (rarity === 'legendario' || rarity === 'mitico' || rarity === 'god' || rarity === 'angel') {
      subStats.maxKiPct = Math.round((5 + rng() * 10) * rarityBonus * 0.52);
      subStats.reflectPct = Math.round((3 + rng() * 7) * rarityBonus * 0.45);
    }

    return {
      itemId,
      meta: {
        rarity,
        stars: 0,
        subStats,
      },
    };
  },
};

// 36 Misiones Principales Secuenciales (Recompensas moderadas y progreso real)
export const MAIN_QUEST_CHAIN_26: ExtendedQuestDef[] = [
  { id: 'mq01', index: 1, regionId: 'tierra', subZoneId: 'aldea_aru', title: 'Despertar en Aldea Aru', npcName: 'Maestro Roshi', objectiveType: 'explore', objectiveLabel: 'Habla con Roshi en Aldea Aru', rewardZeni: 150, rewardPL: 28, rewardPotential: 2, rewardStones: 0, requiredPL: 0 },
  { id: 'mq02', index: 2, regionId: 'tierra', subZoneId: 'aldea_aru', title: 'Limpieza de Saibaman', npcName: 'Maestro Roshi', objectiveType: 'wave', objectiveLabel: 'Repele la oleada en Aldea Aru', rewardZeni: 240, rewardPL: 40, rewardPotential: 2, rewardStones: 1, requiredPL: 0 },
  { id: 'mq03', index: 3, regionId: 'tierra', subZoneId: 'bosque_bambu', title: 'Ruta al Bosque de Bambú', npcName: 'Explorador Yamcha', objectiveType: 'explore', objectiveLabel: 'Viaja al Bosque de Bambú', rewardZeni: 280, rewardPL: 45, rewardPotential: 2, rewardStones: 1, requiredPL: 150 },
  { id: 'mq04', index: 4, regionId: 'tierra', subZoneId: 'bosque_bambu', title: 'Manada de Lobos Alfa', npcName: 'Explorador Yamcha', objectiveType: 'wave', objectiveLabel: 'Derrota 5 enemigos en combate', rewardZeni: 360, rewardPL: 60, rewardPotential: 3, rewardStones: 1, requiredPL: 150 },
  { id: 'mq05', index: 5, regionId: 'tierra', subZoneId: 'bosque_bambu', title: 'Prueba del Rey Ox', npcName: 'Explorador Yamcha', objectiveType: 'boss', objectiveLabel: 'Derrota 1 Jefe para probar tu fuerza', rewardZeni: 550, rewardPL: 90, rewardPotential: 4, rewardStones: 1, requiredPL: 180 },
  { id: 'mq06', index: 6, regionId: 'tierra', subZoneId: 'montana_paoz', title: 'Ascenso a Paozu', npcName: 'Abuelo Gohan', objectiveType: 'explore', objectiveLabel: 'Viaja a Montaña Paozu', rewardZeni: 420, rewardPL: 70, rewardPotential: 3, rewardStones: 1, requiredPL: 220 },
  { id: 'mq07', index: 7, regionId: 'tierra', subZoneId: 'montana_paoz', title: 'Patrulla Roja en la Cumbre', npcName: 'Abuelo Gohan', objectiveType: 'wave', objectiveLabel: 'Derrota 5 soldados o enemigos', rewardZeni: 520, rewardPL: 85, rewardPotential: 3, rewardStones: 1, requiredPL: 240 },
  { id: 'mq08', index: 8, regionId: 'tierra', subZoneId: 'montana_paoz', title: 'El Asesino Tao Pai Pai', npcName: 'Abuelo Gohan', objectiveType: 'boss', objectiveLabel: 'Derrota 1 Jefe', rewardZeni: 800, rewardPL: 130, rewardPotential: 5, rewardStones: 2, requiredPL: 320 },
  { id: 'mq09', index: 9, regionId: 'tierra', subZoneId: 'torre_karin', title: 'Agua Sagrada de Karin', npcName: 'Maestro Karin', objectiveType: 'collect', objectiveLabel: 'Reúne esencia venciendo 4 enemigos', rewardZeni: 720, rewardPL: 115, rewardPotential: 4, rewardStones: 1, requiredPL: 450 },
  { id: 'mq10', index: 10, regionId: 'tierra', subZoneId: 'torre_karin', title: 'Permiso a Namek: Raditz', npcName: 'Maestro Karin', objectiveType: 'boss', objectiveLabel: 'Derrota 1 Jefe y obtén el pase a Namek', rewardZeni: 1300, rewardPL: 200, rewardPotential: 6, rewardStones: 2, requiredPL: 620 },

  { id: 'mq11', index: 11, regionId: 'namek', subZoneId: 'namek_llanura', title: 'Aterrizaje en Namek', npcName: 'Anciano Moori', objectiveType: 'explore', objectiveLabel: 'Viaja al Planeta Namek', rewardZeni: 950, rewardPL: 140, rewardPotential: 4, rewardStones: 1, requiredPL: 700 },
  { id: 'mq12', index: 12, regionId: 'namek', subZoneId: 'namek_llanura', title: 'Invasores de Freezer', npcName: 'Anciano Moori', objectiveType: 'wave', objectiveLabel: 'Derrota 5 invasores', rewardZeni: 1150, rewardPL: 175, rewardPotential: 5, rewardStones: 1, requiredPL: 720 },
  { id: 'mq13', index: 13, regionId: 'namek', subZoneId: 'namek_aldea', title: 'Escudo del Patriarca', npcName: 'Nail', objectiveType: 'wave', objectiveLabel: 'Derrota 5 enemigos para proteger Namek', rewardZeni: 1300, rewardPL: 200, rewardPotential: 6, rewardStones: 2, requiredPL: 850 },
  { id: 'mq14', index: 14, regionId: 'namek', subZoneId: 'namek_aldea', title: 'Furia de Dodoria', npcName: 'Nail', objectiveType: 'boss', objectiveLabel: 'Derrota 1 Jefe', rewardZeni: 1850, rewardPL: 260, rewardPotential: 7, rewardStones: 2, requiredPL: 900 },
  { id: 'mq15', index: 15, regionId: 'namek', subZoneId: 'namek_isla', title: 'Esferas en las Islas', npcName: 'Dende', objectiveType: 'collect', objectiveLabel: 'Vence 4 enemigos rastreando Esferas', rewardZeni: 1500, rewardPL: 230, rewardPotential: 6, rewardStones: 2, requiredPL: 1000 },
  { id: 'mq16', index: 16, regionId: 'namek', subZoneId: 'namek_isla', title: 'Duelista Zarbon', npcName: 'Dende', objectiveType: 'boss', objectiveLabel: 'Derrota 1 Jefe', rewardZeni: 2200, rewardPL: 320, rewardPotential: 8, rewardStones: 2, requiredPL: 1100 },
  { id: 'mq17', index: 17, regionId: 'namek', subZoneId: 'namek_crater', title: 'Emperador del Mal', npcName: 'Guerrero Piccolo', objectiveType: 'boss', objectiveLabel: 'Derrota 1 Jefe (desbloquea Espacio)', rewardZeni: 3400, rewardPL: 480, rewardPotential: 10, rewardStones: 3, requiredPL: 1350 },

  { id: 'mq18', index: 18, regionId: 'espacio', subZoneId: 'yardrat_valle', title: 'Secretos de Yardrat', npcName: 'Maestro Pybara', objectiveType: 'explore', objectiveLabel: 'Viaja al Valle Yardrat', rewardZeni: 2100, rewardPL: 300, rewardPotential: 7, rewardStones: 2, requiredPL: 1350 },
  { id: 'mq19', index: 19, regionId: 'espacio', subZoneId: 'yardrat_templo', title: 'Posturas de Combate', npcName: 'Sabio Hatok', objectiveType: 'boss', objectiveLabel: 'Derrota 1 Jefe', rewardZeni: 3600, rewardPL: 520, rewardPotential: 10, rewardStones: 3, requiredPL: 1600 },
  { id: 'mq20', index: 20, regionId: 'espacio', subZoneId: 'nave_espacial', title: 'Alerta en la Nave', npcName: 'Trunks del Futuro', objectiveType: 'wave', objectiveLabel: 'Derrota 5 enemigos', rewardZeni: 2800, rewardPL: 400, rewardPotential: 8, rewardStones: 2, requiredPL: 1700 },
  { id: 'mq21', index: 21, regionId: 'espacio', subZoneId: 'nave_espacial', title: 'Los Gemelos Androides', npcName: 'Trunks del Futuro', objectiveType: 'boss', objectiveLabel: 'Derrota 1 Jefe', rewardZeni: 4200, rewardPL: 620, rewardPotential: 12, rewardStones: 3, requiredPL: 1850 },
  { id: 'mq22', index: 22, regionId: 'espacio', subZoneId: 'cinturon_asteroides', title: 'Perfección Desatada', npcName: 'Gohan del Futuro', objectiveType: 'boss', objectiveLabel: 'Derrota 1 Jefe (pase Divino)', rewardZeni: 5800, rewardPL: 850, rewardPotential: 15, rewardStones: 4, requiredPL: 2200 },

  { id: 'mq23', index: 23, regionId: 'divino', subZoneId: 'planeta_kaiosama', title: 'Gravedad Celestial x10', npcName: 'Kaiosama del Norte', objectiveType: 'wave', objectiveLabel: 'Derrota 5 enemigos en combate', rewardZeni: 4600, rewardPL: 680, rewardPotential: 12, rewardStones: 3, requiredPL: 3500 },
  { id: 'mq24', index: 24, regionId: 'divino', subZoneId: 'planeta_kaiosama', title: 'Despertar del Límite I', npcName: 'El Gran Patriarca', objectiveType: 'collect', objectiveLabel: 'Vence 4 enemigos tras romper tu límite', rewardZeni: 5800, rewardPL: 820, rewardPotential: 14, rewardStones: 3, requiredPL: 5000 },
  { id: 'mq25', index: 25, regionId: 'divino', subZoneId: 'santuario_supremo', title: 'Cenizas del Futuro', npcName: 'Trunks del Futuro', objectiveType: 'explore', objectiveLabel: 'Viaja a la Ciudad en Ruinas', rewardZeni: 7200, rewardPL: 1050, rewardPotential: 16, rewardStones: 3, requiredPL: 8000 },
  { id: 'mq26', index: 26, regionId: 'divino', subZoneId: 'santuario_supremo', title: 'Plaga de Bio-Androides', npcName: 'Trunks del Futuro', objectiveType: 'wave', objectiveLabel: 'Derrota 5 Bio-Androides o enemigos', rewardZeni: 8800, rewardPL: 1300, rewardPotential: 18, rewardStones: 4, requiredPL: 10500 },
  { id: 'mq27', index: 27, regionId: 'divino', subZoneId: 'santuario_supremo', title: 'Despertar del Límite II', npcName: 'El Gran Patriarca', objectiveType: 'collect', objectiveLabel: 'Vence 4 enemigos con +15,500 PL', rewardZeni: 11000, rewardPL: 1550, rewardPotential: 20, rewardStones: 4, requiredPL: 15500 },
  { id: 'mq28', index: 28, regionId: 'divino', subZoneId: 'arena_dimensional', title: 'Puertas del Reino Kaioshin', npcName: 'Shin (Kaioshin)', objectiveType: 'explore', objectiveLabel: 'Viaja al Reino Kaioshin', rewardZeni: 13500, rewardPL: 1950, rewardPotential: 24, rewardStones: 5, requiredPL: 22000 },
  { id: 'mq29', index: 29, regionId: 'divino', subZoneId: 'arena_dimensional', title: 'Legión del Demonio Élite', npcName: 'Shin (Kaioshin)', objectiveType: 'wave', objectiveLabel: 'Derrota 5 enemigos élite', rewardZeni: 16500, rewardPL: 2500, rewardPotential: 28, rewardStones: 5, requiredPL: 28000 },
  { id: 'mq30', index: 30, regionId: 'divino', subZoneId: 'arena_dimensional', title: 'Ruptura Galáctica', npcName: 'El Gran Patriarca', objectiveType: 'collect', objectiveLabel: 'Vence 4 enemigos con +42,000 PL', rewardZeni: 20000, rewardPL: 3100, rewardPotential: 32, rewardStones: 6, requiredPL: 42000 },
  { id: 'mq31', index: 31, regionId: 'divino', subZoneId: 'trono_divino', title: 'Planeta de Bills', npcName: 'Whis', objectiveType: 'explore', objectiveLabel: 'Viaja al Planeta de Bills', rewardZeni: 25000, rewardPL: 4000, rewardPotential: 36, rewardStones: 6, requiredPL: 60000 },
  { id: 'mq32', index: 32, regionId: 'divino', subZoneId: 'trono_divino', title: 'Aprendices Celestiales', npcName: 'Whis', objectiveType: 'wave', objectiveLabel: 'Derrota 5 enemigos celestiales', rewardZeni: 31000, rewardPL: 5200, rewardPotential: 42, rewardStones: 7, requiredPL: 78000 },
  { id: 'mq33', index: 33, regionId: 'divino', subZoneId: 'trono_divino', title: 'Titán de la Destrucción', npcName: 'Whis', objectiveType: 'wave', objectiveLabel: 'Derrota 5 enemigos en combate intenso', rewardZeni: 38000, rewardPL: 6800, rewardPotential: 48, rewardStones: 8, requiredPL: 105000 },
  { id: 'mq34', index: 34, regionId: 'divino', subZoneId: 'trono_divino', title: 'Ruptura Suprema', npcName: 'El Gran Patriarca', objectiveType: 'collect', objectiveLabel: 'Vence 4 enemigos con +140,000 PL', rewardZeni: 46000, rewardPL: 8500, rewardPotential: 55, rewardStones: 9, requiredPL: 140000 },
  { id: 'mq35', index: 35, regionId: 'divino', subZoneId: 'trono_divino', title: 'Aura de los Dioses', npcName: 'Whis', objectiveType: 'wave', objectiveLabel: 'Derrota 5 enemigos del templo cósmico', rewardZeni: 58000, rewardPL: 11000, rewardPotential: 65, rewardStones: 10, requiredPL: 210000 },
  { id: 'mq36', index: 36, regionId: 'divino', subZoneId: 'trono_divino', title: 'Leyenda Multiversal', npcName: 'Whis', objectiveType: 'explore', objectiveLabel: 'Visita el Planeta de Bills para consagrarte', rewardZeni: 75000, rewardPL: 15000, rewardPotential: 80, rewardStones: 12, requiredPL: 320000 },
];

export const REPEATABLE_BOUNTIES: RepeatableBountyDef[] = [
  { id: 'bounty_tierra_1', regionId: 'tierra', subZoneId: 'bosque_bambu', title: 'Caza en el Bosque', targetLabel: 'Derrota 6 enemigos', targetKills: 6, rewardZeni: 280, rewardPL: 40, rewardStones: 1, equipChestChancePct: 12, minPL: 0 },
  { id: 'bounty_tierra_2', regionId: 'tierra', subZoneId: 'montana_paoz', title: 'Redada Patrulla Roja', targetLabel: 'Derrota 8 enemigos', targetKills: 8, rewardZeni: 450, rewardPL: 65, rewardStones: 1, equipChestChancePct: 15, minPL: 220 },
  { id: 'bounty_namek_1', regionId: 'namek', subZoneId: 'namek_llanura', title: 'Contención Namek', targetLabel: 'Derrota 8 enemigos', targetKills: 8, rewardZeni: 750, rewardPL: 110, rewardStones: 1, equipChestChancePct: 18, minPL: 700 },
  { id: 'bounty_namek_2', regionId: 'namek', subZoneId: 'namek_crater', title: 'Caza Élite Imperial', targetLabel: 'Derrota 10 enemigos', targetKills: 10, rewardZeni: 1100, rewardPL: 160, rewardStones: 1, equipChestChancePct: 20, minPL: 1100 },
  { id: 'bounty_espacio_1', regionId: 'espacio', subZoneId: 'yardrat_valle', title: 'Rondas de Yardrat', targetLabel: 'Derrota 10 enemigos', targetKills: 10, rewardZeni: 1500, rewardPL: 220, rewardStones: 2, equipChestChancePct: 22, minPL: 1350 },
  { id: 'bounty_espacio_2', regionId: 'espacio', subZoneId: 'nave_espacial', title: 'Desmantelar Androides', targetLabel: 'Derrota 10 enemigos', targetKills: 10, rewardZeni: 2000, rewardPL: 290, rewardStones: 2, equipChestChancePct: 25, minPL: 1700 },
  { id: 'bounty_divino_1', regionId: 'divino', subZoneId: 'planeta_kaiosama', title: 'Caza de Cell Jr.', targetLabel: 'Derrota 12 enemigos', targetKills: 12, rewardZeni: 3200, rewardPL: 450, rewardStones: 2, equipChestChancePct: 28, minPL: 3500 },
  { id: 'bounty_divino_2', regionId: 'divino', subZoneId: 'santuario_supremo', title: 'Patrulla del Futuro', targetLabel: 'Derrota 12 enemigos', targetKills: 12, rewardZeni: 5500, rewardPL: 780, rewardStones: 2, equipChestChancePct: 32, minPL: 8000 },
  { id: 'bounty_divino_3', regionId: 'divino', subZoneId: 'arena_dimensional', title: 'Purga Kaioshin', targetLabel: 'Derrota 14 enemigos', targetKills: 14, rewardZeni: 9500, rewardPL: 1350, rewardStones: 3, equipChestChancePct: 36, minPL: 22000 },
  { id: 'bounty_divino_4', regionId: 'divino', subZoneId: 'trono_divino', title: 'Caza de la Destrucción', targetLabel: 'Derrota 15 enemigos', targetKills: 15, rewardZeni: 16000, rewardPL: 2400, rewardStones: 3, equipChestChancePct: 40, minPL: 60000 },
];
