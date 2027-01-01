import type {
  AmuletDefinition,
  AmuletDurationKey,
  AmuletId,
  EquipmentRarity,
  EquipmentRollData,
  EquipmentSubStats,
  ItemDefinition,
  ItemId,
  MobTemplate,
  PlayerGoalDef,
  PlayerState,
  QuestDefinition,
  RaceConfig,
  RaceId,
  SkillDefinition,
  SkillSlot,
  StatKey,
  WishDefinition,
  ZoneConfig,
  ZoneId,
} from './types.ts';

export const RACE_LIST: RaceId[] = ['terricola', 'namekiano', 'saiyan'];

export const RACE_CONFIGS: Record<RaceId, RaceConfig> = {
  terricola: {
    id: 'terricola',
    name: 'Terrícola',
    title: 'Maestro del Ki',
    description:
      'Especialista en energía pura, ataques a distancia precisos y técnicas de apoyo.',
    specialty: 'Energía y Apoyo',
    passiveLabel: 'Maestría Marcial: +35% recarga Ki, -15% costo de habilidades y +crítico',
    baseStats: {
      hp: 420,
      maxHp: 420,
      ki: 360,
      maxKi: 360,
      attack: 44,
      defense: 16,
      critChance: 18,
      critMultiplier: 1.72,
    },
    perPointGain: {
      maxHp: 35,
      maxKi: 40,
      attack: 6,
      defense: 3,
      critChance: 1.5,
    },
    pointCostBase: {
      maxHp: 1,
      maxKi: 1,
      attack: 1,
      defense: 1,
      critChance: 2,
    },
    giColor: '#ea580c',
    accentColor: '#1d4ed8',
    skinColor: '#f1c29b',
    hairColor: '#1e1b24',
    auraColor: '#38bdf8',
    transformation: {
      name: 'Estado Místico',
      requiredPL: 450_000,
      damageMultiplier: 1.55,
      speedMultiplier: 1.28,
      kiDrainPerSec: 11,
      auraColor: '#e2e8f0',
      hairColor: '#f8fafc',
      lightning: true,
    },
    kiBlastColor: '#38bdf8',
    beamColor: '#0ea5e9',
    beamName: 'Kamehameha',
    regenPerSec: 3,
    kiChargeMultiplier: 1.35,
  },
  namekiano: {
    id: 'namekiano',
    name: 'Namekiano',
    title: 'Guardián Esmeralda',
    description:
      'Resistencia superior, regeneración natural constante y defensa de vanguardia.',
    specialty: 'Regeneración y Tanque',
    passiveLabel: 'Regeneración Celular: cura HP pasivo, +5% HP al usar Ki y mayor reserva',
    baseStats: {
      hp: 560,
      maxHp: 560,
      ki: 340,
      maxKi: 340,
      attack: 40,
      defense: 26,
      critChance: 8,
      critMultiplier: 1.6,
    },
    perPointGain: {
      maxHp: 55,
      maxKi: 28,
      attack: 5,
      defense: 5,
      critChance: 1.2,
    },
    pointCostBase: {
      maxHp: 1,
      maxKi: 1,
      attack: 1,
      defense: 1,
      critChance: 2,
    },
    giColor: '#4c1d95',
    accentColor: '#f8fafc',
    skinColor: '#22c55e',
    hairColor: '#16a34a',
    auraColor: '#4ade80',
    transformation: {
      name: 'Despertar Namek',
      requiredPL: 450_000,
      damageMultiplier: 1.48,
      speedMultiplier: 1.22,
      kiDrainPerSec: 9.5,
      auraColor: '#86efac',
      hairColor: '#4ade80',
      lightning: false,
    },
    kiBlastColor: '#fde047',
    beamColor: '#facc15',
    beamName: 'Makankosappo',
    regenPerSec: 11,
    kiChargeMultiplier: 1.08,
  },
  saiyan: {
    id: 'saiyan',
    name: 'Saiyan',
    title: 'Guerrero Estelar',
    description:
      'Daño cuerpo a cuerpo explosivo, altos golpes críticos y transformación legendaria.',
    specialty: 'Cuerpo a Cuerpo y Crítico',
    passiveLabel: 'Zenkai: +20% daño al bajar de 30% HP y golpes críticos devastadores',
    baseStats: {
      hp: 460,
      maxHp: 460,
      ki: 260,
      maxKi: 260,
      attack: 54,
      defense: 18,
      critChance: 16,
      critMultiplier: 1.9,
    },
    perPointGain: {
      maxHp: 40,
      maxKi: 26,
      attack: 8,
      defense: 3,
      critChance: 2.0,
    },
    pointCostBase: {
      maxHp: 1,
      maxKi: 1,
      attack: 1,
      defense: 1,
      critChance: 2,
    },
    giColor: '#1e293b',
    accentColor: '#e2e8f0',
    skinColor: '#efc097',
    hairColor: '#0f172a',
    auraColor: '#fbbf24',
    transformation: {
      name: 'Super Saiyan',
      requiredPL: 450_000,
      damageMultiplier: 1.75,
      speedMultiplier: 1.35,
      kiDrainPerSec: 13.5,
      auraColor: '#facc15',
      hairColor: '#fde047',
      lightning: true,
    },
    kiBlastColor: '#fbbf24',
    beamColor: '#f59e0b',
    beamName: 'Final Flash',
    regenPerSec: 2,
    kiChargeMultiplier: 1.0,
  },
};

export const ITEM_CATALOG: Record<ItemId, ItemDefinition> = {
  senzu: {
    id: 'senzu',
    name: 'Semilla del Ermitaño',
    kind: 'consumable',
    priceZeni: 80,
    description: 'Restaura el 100% de HP y KI al instante.',
    inShop: true,
  },
  capsula_ki: {
    id: 'capsula_ki',
    name: 'Cápsula de Ki',
    kind: 'consumable',
    priceZeni: 45,
    description: 'Recupera 80% de tu energía KI máxima.',
    inShop: true,
  },
  traje_entrenamiento: {
    id: 'traje_entrenamiento',
    name: 'Traje de Entrenamiento',
    kind: 'equipment',
    slot: 'armor',
    priceZeni: 240,
    description: 'Aumenta +14 ATK, +12 DEF y +80 HP al equiparlo.',
    inShop: true,
    bonuses: { attack: 14, defense: 12, maxHp: 80 },
  },
  armadura_saiyan: {
    id: 'armadura_saiyan',
    name: 'Armadura Saiyan Real',
    kind: 'equipment',
    slot: 'armor',
    priceZeni: 1250,
    description: 'Equipo élite (también cae de Jefes): +36 ATK, +28 DEF, +220 HP.',
    inShop: true,
    bonuses: { attack: 36, defense: 28, maxHp: 220 },
  },
  scouter_tactico: {
    id: 'scouter_tactico',
    name: 'Scouter Táctico',
    kind: 'equipment',
    slot: 'accessory',
    priceZeni: 320,
    description: 'Rastreador de combate: +18 ATK y +60 KI al equiparlo.',
    inShop: true,
    bonuses: { attack: 18, maxKi: 60 },
  },
  pantalones_entrenamiento: {
    id: 'pantalones_entrenamiento',
    name: 'Pantalones Pesados',
    kind: 'equipment',
    slot: 'pants',
    priceZeni: 220,
    description: 'Ropa de entrenamiento para ti o tu Discípulo: +90 HP y +10 DEF.',
    inShop: true,
    bonuses: { maxHp: 90, defense: 10 },
  },
  botas_gravedad: {
    id: 'botas_gravedad',
    name: 'Botas de Gravedad',
    kind: 'equipment',
    slot: 'boots',
    priceZeni: 260,
    description: 'Fortalecen el paso en combate (compatible con Discípulo): +8 DEF y +50 KI.',
    inShop: true,
    bonuses: { defense: 8, maxKi: 50 },
  },
  guantes_ki: {
    id: 'guantes_ki',
    name: 'Guantes de Ki',
    kind: 'equipment',
    slot: 'gloves',
    priceZeni: 280,
    description: 'Canalizan impacto directo (compatible con Discípulo): +16 ATK y +35 KI.',
    inShop: true,
    bonuses: { attack: 16, maxKi: 35 },
  },
  radar_dragon: {
    id: 'radar_dragon',
    name: 'Radar del Dragón',
    kind: 'equipment',
    slot: 'radar',
    priceZeni: 500,
    description: 'Detecta la energía dorada de las 7 Esferas del Dragón (+40 KI al equipar).',
    inShop: true,
    bonuses: { maxKi: 40 },
  },
  pendientes_pothala: {
    id: 'pendientes_pothala',
    name: 'Pendientes Pothala',
    kind: 'key',
    priceZeni: 0,
    description:
      'Artefacto Supremo de los Kaioshin (1.000 Cristales): pulsa "Usar" en tu inventario para fusionarte con tu Discípulo SIN cooldown.',
    inShop: false,
  },
  piedra_mejora: {
    id: 'piedra_mejora',
    name: 'Piedra de Mejora',
    kind: 'key',
    priceZeni: 350,
    description: 'Mineral sagrado de Bà Hạt Mít: sube equipamiento de 0 a 7 Estrellas (+10% stats por ★).',
    inShop: true,
  },
  esfera_fragmento: {
    id: 'esfera_fragmento',
    name: 'Fragmento de Esfera',
    kind: 'key',
    priceZeni: 0,
    description: 'Reliquia energética obtenida de guerreros élite y jefes.',
    inShop: false,
  },
  llave_excursion: {
    id: 'llave_excursion',
    name: 'Llave de Excursión',
    kind: 'key',
    priceZeni: 0,
    description: 'Abre un portal en tiempo real a la Excursión Dimensional. Muy raro drop de Jefes Únicos (6%–10%).',
    inShop: false,
  },
  // === Materiales de Crafteo (Uranai Baba · Planeta Yardrat) ===
  esencia_ki: {
    id: 'esencia_ki',
    name: 'Esencia de Ki',
    kind: 'key',
    priceZeni: 0,
    description: 'Energía condensada que sueltan los enemigos y élites de todos los mapas. Usada por Uranai Baba.',
    inShop: false,
  },
  aleacion_galactica: {
    id: 'aleacion_galactica',
    name: 'Aleación Galáctica',
    kind: 'key',
    priceZeni: 0,
    description: 'Metal alienígena resistente caído de élites y jefes. Material clave de forja en Planeta Yardrat.',
    inShop: false,
  },
  fragmento_estelar: {
    id: 'fragmento_estelar',
    name: 'Fragmento Estelar',
    kind: 'key',
    priceZeni: 0,
    description: 'Trozo luminoso de estrella caído de Jefes y Super Jefes. Requerido para equipo especial.',
    inShop: false,
  },
  nucleo_supremo: {
    id: 'nucleo_supremo',
    name: 'Núcleo Supremo',
    kind: 'key',
    priceZeni: 0,
    description: 'Reliquia rarísima obtenida al derrotar Jefes y Super Jefes en todo el universo.',
    inShop: false,
  },
  // === Equipamiento Especial de Crafteo (Exclusivo Uranai Baba) ===
  armadura_divina_yardrat: {
    id: 'armadura_divina_yardrat',
    name: 'Armadura Divina de Yardrat',
    kind: 'equipment',
    slot: 'armor',
    priceZeni: 0,
    description: 'Forjada por Uranai Baba con reliquias del cosmos: +85 ATK, +68 DEF, +580 HP y +160 KI.',
    inShop: false,
    bonuses: { attack: 85, defense: 68, maxHp: 580, maxKi: 160 },
  },
  guantes_espirales: {
    id: 'guantes_espirales',
    name: 'Guantes Espirales de Ki',
    kind: 'equipment',
    slot: 'gloves',
    priceZeni: 0,
    description: 'Canalizan el espíritu de Yardrat en cada golpe: +62 ATK, +24 DEF y +180 KI.',
    inShop: false,
    bonuses: { attack: 62, defense: 24, maxKi: 180 },
  },
  botas_teletransporte: {
    id: 'botas_teletransporte',
    name: 'Botas de Teletransporte',
    kind: 'equipment',
    slot: 'boots',
    priceZeni: 0,
    description: 'Grebas místicas de velocidad instantánea: +42 DEF, +220 HP y +200 KI.',
    inShop: false,
    bonuses: { defense: 42, maxHp: 220, maxKi: 200 },
  },
  visera_estelar: {
    id: 'visera_estelar',
    name: 'Visera Estelar Baba',
    kind: 'equipment',
    slot: 'accessory',
    priceZeni: 0,
    description: 'Artefacto profético imbuido con bola de cristal: +75 ATK, +300 HP y +240 KI.',
    inShop: false,
    bonuses: { attack: 75, maxHp: 300, maxKi: 240 },
  },
  // === Raid del Futuro (Trunks del Futuro · Templo Pybara) ===
  llave_raid_futuro: {
    id: 'llave_raid_futuro',
    name: 'Llave Temporal del Futuro',
    kind: 'key',
    priceZeni: 0,
    description: 'Llave coleccionable legendaria que sueltan los jefes del mapa con baja probabilidad. Abre la Raid de Trunks del Futuro en Templo Pybara.',
    inShop: false,
  },
  esencia_hakai: {
    id: 'esencia_hakai',
    name: 'Esencia Divina Hakai',
    kind: 'key',
    priceZeni: 0,
    description: 'Energía pura de destrucción obtenida en la Raid del Futuro. Material indispensable para forjar equipo God y Angel con Uranai Baba.',
    inShop: false,
  },
  pluma_celestial: {
    id: 'pluma_celestial',
    name: 'Pluma Celestial Angel',
    kind: 'key',
    priceZeni: 0,
    description: 'Reliquia angelical rarísima de los jefes de la Raid del Futuro. Permite forjar equipamiento Angel con Uranai Baba.',
    inShop: false,
  },
  armadura_dios_destruccion: {
    id: 'armadura_dios_destruccion',
    name: 'Armadura Dios de la Destrucción',
    kind: 'equipment',
    slot: 'armor',
    priceZeni: 0,
    description: 'Forjada con Esencia Hakai por Uranai Baba: +145 ATK, +115 DEF, +920 HP y +260 KI.',
    inShop: false,
    bonuses: { attack: 145, defense: 115, maxHp: 920, maxKi: 260 },
  },
  // === Atuendos Exclusivos de Jefes (Drops según rareza) ===
  ropa_broly_legendario: {
    id: 'ropa_broly_legendario',
    name: 'Atuendo Legendario de Broly',
    kind: 'equipment',
    slot: 'armor',
    priceZeni: 0,
    description: 'Vestimenta del Super Saiyajin Legendario: +68 ATK, +46 DEF, +420 HP y +110 KI.',
    inShop: false,
    bonuses: { attack: 68, defense: 46, maxHp: 420, maxKi: 110 },
  },
  pantalones_broly: {
    id: 'pantalones_broly',
    name: 'Pantalones de Broly',
    kind: 'equipment',
    slot: 'pants',
    priceZeni: 0,
    description: 'Pantalones con faja carmesí de Broly: +32 ATK, +28 DEF y +260 HP.',
    inShop: false,
    bonuses: { attack: 32, defense: 28, maxHp: 260 },
  },
  corona_control_broly: {
    id: 'corona_control_broly',
    name: 'Diadema de Control Saiyajin',
    kind: 'equipment',
    slot: 'accessory',
    priceZeni: 0,
    description: 'Corona dorada de contención usada por Broly (Base): +42 ATK, +18 DEF y +120 KI.',
    inShop: false,
    bonuses: { attack: 42, defense: 18, maxKi: 120 },
  },
  casco_rey_ox: {
    id: 'casco_rey_ox',
    name: 'Casco Cornudo del Rey Ox',
    kind: 'equipment',
    slot: 'accessory',
    priceZeni: 0,
    description: 'Yelmo guerrero del Rey Ox: +22 ATK, +24 DEF y +160 HP.',
    inShop: false,
    bonuses: { attack: 22, defense: 24, maxHp: 160 },
  },
  traje_tao_pai_pai: {
    id: 'traje_tao_pai_pai',
    name: 'Túnica Carmesí de Tao Pai Pai',
    kind: 'equipment',
    slot: 'armor',
    priceZeni: 0,
    description: 'Túnica clásica del asesino de la Patrulla Roja: +30 ATK, +18 DEF, +170 HP y +55 KI.',
    inShop: false,
    bonuses: { attack: 30, defense: 18, maxHp: 170, maxKi: 55 },
  },
  armadura_raditz: {
    id: 'armadura_raditz',
    name: 'Armadura Saiyajin de Raditz',
    kind: 'equipment',
    slot: 'armor',
    priceZeni: 0,
    description: 'Coraza de combate de Raditz: +38 ATK, +30 DEF y +230 HP.',
    inShop: false,
    bonuses: { attack: 38, defense: 30, maxHp: 230 },
  },
  armadura_freezer: {
    id: 'armadura_freezer',
    name: 'Armadura Imperial de Freezer',
    kind: 'equipment',
    slot: 'armor',
    priceZeni: 0,
    description: 'Blindaje real del Imperio de Freezer: +56 ATK, +44 DEF, +340 HP y +95 KI.',
    inShop: false,
    bonuses: { attack: 56, defense: 44, maxHp: 340, maxKi: 95 },
  },
  traje_ginyu: {
    id: 'traje_ginyu',
    name: 'Armadura Élite Ginyu',
    kind: 'equipment',
    slot: 'armor',
    priceZeni: 0,
    description: 'Equipo táctico de las Fuerzas Especiales Ginyu: +52 ATK, +48 DEF, +310 HP y +80 KI.',
    inShop: false,
    bonuses: { attack: 52, defense: 48, maxHp: 310, maxKi: 80 },
  },
  chaqueta_androide: {
    id: 'chaqueta_androide',
    name: 'Chaqueta Cibernética 17/18',
    kind: 'equipment',
    slot: 'armor',
    priceZeni: 0,
    description: 'Vestimenta urbana de energía infinita de los Androides: +64 ATK, +52 DEF, +390 HP y +135 KI.',
    inShop: false,
    bonuses: { attack: 64, defense: 52, maxHp: 390, maxKi: 135 },
  },
  coraza_cell: {
    id: 'coraza_cell',
    name: 'Coraza Bio-Perfecta de Cell',
    kind: 'equipment',
    slot: 'armor',
    priceZeni: 0,
    description: 'Exoesqueleto esmeralda del ser perfecto: +82 ATK, +66 DEF, +520 HP y +150 KI.',
    inShop: false,
    bonuses: { attack: 82, defense: 66, maxHp: 520, maxKi: 150 },
  },
  armadura_cooler: {
    id: 'armadura_cooler',
    name: 'Blindaje Forma Final Cooler',
    kind: 'equipment',
    slot: 'armor',
    priceZeni: 0,
    description: 'Coraza metálica de la Forma Final de Cooler: +88 ATK, +72 DEF, +560 HP y +165 KI.',
    inShop: false,
    bonuses: { attack: 88, defense: 72, maxHp: 560, maxKi: 165 },
  },
  pantalones_majin_buu: {
    id: 'pantalones_majin_buu',
    name: 'Pantalones Bombachos Majin',
    kind: 'equipment',
    slot: 'pants',
    priceZeni: 0,
    description: 'Vestimenta elástica del temible Majin Buu: +58 ATK, +50 DEF, +480 HP y +140 KI.',
    inShop: false,
    bonuses: { attack: 58, defense: 50, maxHp: 480, maxKi: 140 },
  },
  pergamino_namek_bestia: {
    id: 'pergamino_namek_bestia',
    name: 'Pergamino: Modo Bestia (Namek)',
    kind: 'consumable',
    priceZeni: 0,
    description:
      'Deseo único de Shenlong para Namekianos. Desbloquea el Modo Bestia: gran aumento muscular, +85% HP, +80% DEF, +70% ATK y ×2.35 daño.',
    inShop: false,
  },
  pergamino_ssj_blue: {
    id: 'pergamino_ssj_blue',
    name: 'Pergamino: SSJ Dios Blue',
    kind: 'consumable',
    priceZeni: 0,
    description:
      'Deseo único de Shenlong para Saiyajin. Desbloquea el Super Saiyajin Dios Blue: cabello azul erizado, +95% ATK, +55% HP, +20% Crítico y ×2.65 daño.',
    inShop: false,
  },
  pergamino_gohan_bestia: {
    id: 'pergamino_gohan_bestia',
    name: 'Pergamino: Gohan Bestia',
    kind: 'consumable',
    priceZeni: 0,
    description:
      'Deseo único de Shenlong para Humanos. Desbloquea Gohan Bestia: cabello blanco puntiagudo, ojos rojos brillantes, +90% ATK, +60% HP, +22% Crítico y ×2.55 daño.',
    inShop: false,
  },
  halo_angelical_celestial: {
    id: 'halo_angelical_celestial',
    name: 'Halo Angelical Celestial',
    kind: 'equipment',
    slot: 'accessory',
    priceZeni: 0,
    description: 'Artefacto supremo de los ángeles forjado por Uranai Baba: +210 ATK, +150 DEF, +1250 HP y +420 KI.',
    inShop: false,
    bonuses: { attack: 210, defense: 150, maxHp: 1250, maxKi: 420 },
  },
  grebas_angelicales: {
    id: 'grebas_angelicales',
    name: 'Grebas del Instinto Angel',
    kind: 'equipment',
    slot: 'boots',
    priceZeni: 0,
    description: 'Botas divinas forjadas con Plumas Celestiales: +160 ATK, +135 DEF, +980 HP y +380 KI.',
    inShop: false,
    bonuses: { attack: 160, defense: 135, maxHp: 980, maxKi: 380 },
  },
};

export const CRAFTING_MATERIAL_IDS: ItemId[] = [
  'esencia_ki',
  'aleacion_galactica',
  'fragmento_estelar',
  'nucleo_supremo',
  'esencia_hakai',
  'pluma_celestial',
];

export const URANAI_BABA_POS = { x: 6, y: 0, z: 33 };
export const TRUNKS_FUTURE_POS = { x: -7, y: 0, z: -12 };
export const TRUNKS_PORTAL_POS = { x: -7, y: 0, z: -17.2 };
export const KARIN_TOWER_POS = { x: -24, y: 0, z: -20 };
export const KARIN_TOWER_NPC_POS = { x: -16, y: 0, z: -15 };
export const KARIN_DECK_HEIGHT = 42.2;
export const KARIN_DECK_RADIUS = 19.5;
export const KARIN_DECK_WALK_RADIUS = 17.6;
export const KAMI_DECK_HEIGHT = 74.5;
export const KAMI_DECK_RADIUS = 28.5;
export const KAMI_DECK_WALK_RADIUS = 26.0;

export interface CraftingRecipe {
  id: string;
  resultItemId: ItemId;
  targetRarity: EquipmentRarity;
  eventTag: string;
  zeniCost: number;
  materials: Array<{ itemId: ItemId; count: number }>;
  lore: string;
}

export const CRAFTING_RECIPES: CraftingRecipe[] = [
  {
    id: 'craft_guantes_espirales',
    resultItemId: 'guantes_espirales',
    targetRarity: 'legendario',
    eventTag: 'Forja Espiritual',
    zeniCost: 8_000,
    materials: [
      { itemId: 'esencia_ki', count: 12 },
      { itemId: 'aleacion_galactica', count: 5 },
      { itemId: 'fragmento_estelar', count: 1 },
    ],
    lore: 'Condensa el Ki de todo el planeta en puños capaces de perforar armaduras élite.',
  },
  {
    id: 'craft_botas_teletransporte',
    resultItemId: 'botas_teletransporte',
    targetRarity: 'legendario',
    eventTag: 'Evento Yardrat',
    zeniCost: 10_000,
    materials: [
      { itemId: 'esencia_ki', count: 14 },
      { itemId: 'aleacion_galactica', count: 6 },
      { itemId: 'fragmento_estelar', count: 2 },
    ],
    lore: 'Selladas con el arte del Control del Espíritu para pasos veloces y gran reserva de Ki.',
  },
  {
    id: 'craft_armadura_divina_yardrat',
    resultItemId: 'armadura_divina_yardrat',
    targetRarity: 'god',
    eventTag: 'Reliquia Divina',
    zeniCost: 22_000,
    materials: [
      { itemId: 'esencia_ki', count: 24 },
      { itemId: 'aleacion_galactica', count: 10 },
      { itemId: 'fragmento_estelar', count: 4 },
      { itemId: 'nucleo_supremo', count: 2 },
    ],
    lore: 'Coraza bendecida por Uranai Baba con el poder de los jefes más temibles de la galaxia.',
  },
  {
    id: 'craft_visera_estelar',
    resultItemId: 'visera_estelar',
    targetRarity: 'mitico',
    eventTag: 'Evento Oráculo',
    zeniCost: 18_000,
    materials: [
      { itemId: 'esencia_ki', count: 18 },
      { itemId: 'aleacion_galactica', count: 8 },
      { itemId: 'fragmento_estelar', count: 3 },
      { itemId: 'nucleo_supremo', count: 1 },
    ],
    lore: 'Visera mística vinculada a la bola de cristal: multiplica precisión, energía y vitalidad.',
  },
  {
    id: 'craft_armadura_dios_destruccion',
    resultItemId: 'armadura_dios_destruccion',
    targetRarity: 'god',
    eventTag: 'Raid del Futuro · God',
    zeniCost: 48_000,
    materials: [
      { itemId: 'esencia_hakai', count: 5 },
      { itemId: 'nucleo_supremo', count: 4 },
      { itemId: 'aleacion_galactica', count: 14 },
      { itemId: 'esencia_ki', count: 30 },
    ],
    lore: 'Coraza forjada con la energía destructora de la Raid de Trunks del Futuro.',
  },
  {
    id: 'craft_grebas_angelicales',
    resultItemId: 'grebas_angelicales',
    targetRarity: 'angel',
    eventTag: 'Raid del Futuro · Angel',
    zeniCost: 85_000,
    materials: [
      { itemId: 'pluma_celestial', count: 4 },
      { itemId: 'esencia_hakai', count: 6 },
      { itemId: 'fragmento_estelar', count: 6 },
      { itemId: 'aleacion_galactica', count: 18 },
    ],
    lore: 'Botas celestiales que canalizan la agilidad absoluta de los ángeles del universo.',
  },
  {
    id: 'craft_halo_angelical_celestial',
    resultItemId: 'halo_angelical_celestial',
    targetRarity: 'angel',
    eventTag: 'Reliquia Suprema · Angel',
    zeniCost: 120_000,
    materials: [
      { itemId: 'pluma_celestial', count: 6 },
      { itemId: 'esencia_hakai', count: 8 },
      { itemId: 'nucleo_supremo', count: 5 },
      { itemId: 'fragmento_estelar', count: 8 },
    ],
    lore: 'El artefacto más poderoso de Uranai Baba: símbolo de maestría absoluta sobre el Ki divino.',
  },
];

export interface RaidDifficultyConfig {
  id: import('./types.ts').RaidDifficultyId;
  label: string;
  color: string;
  recommendedPL: number;
  hpMult: number;
  atkMult: number;
  defMult: number;
  zeniMult: number;
  plMult: number;
  keyCost: number;
  bossGems: number;
  hakaiBonus: number;
  featherChancePct: number;
  featherBossGuaranteed: number;
  description: string;
}

export const RAID_TOTAL_ZONES = 10;
export const RAID_DURATION_MS = 25 * 60 * 1000;
export const RAID_RETURN_COUNTDOWN_MS = 15_000;
export const RAID_KEY_WORLD_BOSS_DROP_PCT = 8;
export const RAID_KEY_SUPER_BOSS_DROP_PCT = 18;

export const RAID_DIFFICULTIES: Record<
  import('./types.ts').RaidDifficultyId,
  RaidDifficultyConfig
> = {
  normal: {
    id: 'normal',
    label: 'Normal',
    color: '#38bdf8',
    recommendedPL: 1800,
    hpMult: 1.0,
    atkMult: 1.0,
    defMult: 1.0,
    zeniMult: 1.25,
    plMult: 1.2,
    keyCost: 1,
    bossGems: 3,
    hakaiBonus: 1,
    featherChancePct: 18,
    featherBossGuaranteed: 1,
    description: '10 zonas progresivas · Botín hasta Legendaria/Mítica (chance God/Angel) y materiales para Uranai Baba.',
  },
  dificil: {
    id: 'dificil',
    label: 'Difícil',
    color: '#f59e0b',
    recommendedPL: 3800,
    hpMult: 1.75,
    atkMult: 1.4,
    defMult: 1.25,
    zeniMult: 1.8,
    plMult: 1.65,
    keyCost: 1,
    bossGems: 5,
    hakaiBonus: 2,
    featherChancePct: 35,
    featherBossGuaranteed: 2,
    description: 'Enemigos reforzados · Alta probabilidad de Mítica y God, materiales extra.',
  },
  extremo: {
    id: 'extremo',
    label: 'Extremo',
    color: '#f43f5e',
    recommendedPL: 7000,
    hpMult: 2.8,
    atkMult: 1.85,
    defMult: 1.5,
    zeniMult: 2.6,
    plMult: 2.25,
    keyCost: 1,
    bossGems: 8,
    hakaiBonus: 3,
    featherChancePct: 55,
    featherBossGuaranteed: 3,
    description: 'Desafío de élite · Drops frecuentes God y buena probabilidad Angel en jefes.',
  },
  divino: {
    id: 'divino',
    label: 'Divino',
    color: '#fef08a',
    recommendedPL: 12000,
    hpMult: 4.2,
    atkMult: 2.4,
    defMult: 1.85,
    zeniMult: 3.8,
    plMult: 3.1,
    keyCost: 1,
    bossGems: 12,
    hakaiBonus: 5,
    featherChancePct: 80,
    featherBossGuaranteed: 4,
    description: 'Máxima dificultad · Lluvia de equipo Legendario a Angel y doble botín de materiales divinos.',
  },
};

export const RAID_DIFFICULTY_ORDER: import('./types.ts').RaidDifficultyId[] = [
  'normal',
  'dificil',
  'extremo',
  'divino',
];

export function getRaidOddsForZoneAndDifficulty(
  zoneNum: number,
  difficulty: import('./types.ts').RaidDifficultyId,
): import('./worldExpansion.ts').RarityOdds {
  const z = Math.max(1, Math.min(RAID_TOTAL_ZONES, zoneNum));
  const diffBonus =
    difficulty === 'divino' ? 3 : difficulty === 'extremo' ? 2 : difficulty === 'dificil' ? 1 : 0;
  const score = z + diffBonus * 2;
  if (score >= 14) {
    return { comun: 0, poco_comun: 0, raro: 0, epico: 8, legendario: 26, mitico: 30, god: 22, angel: 14 };
  }
  if (score >= 11) {
    return { comun: 0, poco_comun: 0, raro: 4, epico: 14, legendario: 32, mitico: 28, god: 15, angel: 7 };
  }
  if (score >= 8) {
    return { comun: 0, poco_comun: 2, raro: 10, epico: 22, legendario: 34, mitico: 20, god: 9, angel: 3 };
  }
  if (score >= 5) {
    return { comun: 2, poco_comun: 6, raro: 16, epico: 28, legendario: 30, mitico: 13, god: 4, angel: 1 };
  }
  return { comun: 6, poco_comun: 12, raro: 22, epico: 28, legendario: 22, mitico: 8, god: 1.7, angel: 0.3 };
}

export interface GemShopOffer {
  id: string;
  itemId: ItemId;
  name: string;
  description: string;
  qty: number;
  priceGems: number;
  highlight?: boolean;
  badge?: string;
}

export const GEM_SHOP_ITEMS: GemShopOffer[] = [
  {
    id: 'gem_potara',
    itemId: 'pendientes_pothala',
    name: 'Pendientes Pothala',
    description: 'Ítem reutilizable supremo: pulsa "Usar" para Fusión Potara con tu Discípulo SIN cooldown (15 min, +100% de todas sus stats y equipo mezclado).',
    qty: 1,
    priceGems: 1000,
    highlight: true,
    badge: 'Supremo · Sin CD',
  },
  {
    id: 'gem_llave_raid',
    itemId: 'llave_raid_futuro',
    name: 'Llave Temporal del Futuro',
    description: 'Abre la Raid de Trunks del Futuro en Templo Pybara para farmear Esencia Hakai y Plumas Celestiales.',
    qty: 1,
    priceGems: 55,
    highlight: true,
    badge: 'Raid',
  },
  {
    id: 'gem_llave_exc',
    itemId: 'llave_excursion',
    name: 'Llave de Excursión',
    description: 'Abre un portal a la Excursión Dimensional al instante sin depender del drop de jefes.',
    qty: 1,
    priceGems: 25,
    badge: 'Portal',
  },
  {
    id: 'gem_radar',
    itemId: 'radar_dragon',
    name: 'Radar del Dragón',
    description: 'Muestra la ubicación exacta de las Esferas del Dragón 1★–5★ y en qué planeta han aparecido.',
    qty: 1,
    priceGems: 45,
    badge: 'Único',
  },
  {
    id: 'gem_piedras_5',
    itemId: 'piedra_mejora',
    name: 'Pack Piedras de Mejora (×5)',
    description: 'Cinco piedras místicas para mejorar el rango ★ de tu equipo con Uranai Baba y romper límites.',
    qty: 5,
    priceGems: 20,
  },
  {
    id: 'gem_piedras_20',
    itemId: 'piedra_mejora',
    name: 'Cofre Piedras de Mejora (×20)',
    description: 'Veinte piedras de mejora con descuento por volumen para subir rápido tu equipamiento ★.',
    qty: 20,
    priceGems: 65,
    badge: 'Ahorro',
  },
  {
    id: 'gem_frag_esfera_5',
    itemId: 'esfera_fragmento',
    name: 'Pack Fragmentos de Esfera (×5)',
    description: 'Cinco fragmentos energéticos para avanzar más rápido en reliquias y objetivos del dragón.',
    qty: 5,
    priceGems: 35,
  },
  {
    id: 'gem_esencia_ki_10',
    itemId: 'esencia_ki',
    name: 'Pack Esencia de Ki (×10)',
    description: 'Diez unidades de energía condensada para la forja de equipamiento en Planeta Yardrat.',
    qty: 10,
    priceGems: 28,
    badge: 'Forja',
  },
  {
    id: 'gem_aleacion_6',
    itemId: 'aleacion_galactica',
    name: 'Pack Aleación Galáctica (×6)',
    description: 'Seis lingotes alienígenas resistentes usados por Uranai Baba para forjar equipo especial.',
    qty: 6,
    priceGems: 42,
    badge: 'Forja',
  },
  {
    id: 'gem_frag_estelar_3',
    itemId: 'fragmento_estelar',
    name: 'Pack Fragmento Estelar (×3)',
    description: 'Tres fragmentos caídos de Jefes y Super Jefes, indispensables para recetas avanzadas.',
    qty: 3,
    priceGems: 58,
    badge: 'Raro',
  },
  {
    id: 'gem_nucleo_supremo',
    itemId: 'nucleo_supremo',
    name: 'Núcleo Supremo',
    description: 'Reliquia rarísima de Super Jefes requerida para forjar equipo Yardrat de élite.',
    qty: 1,
    priceGems: 85,
    badge: 'Legendario',
  },
  {
    id: 'gem_esencia_hakai_2',
    itemId: 'esencia_hakai',
    name: 'Pack Esencia Divina Hakai (×2)',
    description: 'Energía de destrucción de la Raid del Futuro para forjar armaduras de rango God y Angel.',
    qty: 2,
    priceGems: 140,
    highlight: true,
    badge: 'God',
  },
  {
    id: 'gem_pluma_celestial',
    itemId: 'pluma_celestial',
    name: 'Pluma Celestial Angel',
    description: 'Reliquia angelical rarísima para forjar el equipamiento más poderoso del universo.',
    qty: 1,
    priceGems: 260,
    highlight: true,
    badge: 'Angel',
  },
  {
    id: 'gem_senzu_5',
    itemId: 'senzu',
    name: 'Pack Semillas Senzu (×5)',
    description: 'Cinco semillas milagrosas de curación inmediata en combate (mejoran con tu planta de Aru).',
    qty: 5,
    priceGems: 12,
  },
  {
    id: 'gem_ki_5',
    itemId: 'capsula_ki',
    name: 'Pack Cápsulas Ki (×5)',
    description: 'Cinco cápsulas para recargar tu Ki al instante.',
    qty: 5,
    priceGems: 10,
  },
];

export const SHOP_ITEM_IDS: ItemId[] = [
  'senzu',
  'capsula_ki',
  'traje_entrenamiento',
  'pantalones_entrenamiento',
  'botas_gravedad',
  'guantes_ki',
  'scouter_tactico',
  'armadura_saiyan',
  'radar_dragon',
  'piedra_mejora',
];

export const RARITY_ORDER: Record<EquipmentRarity, number> = {
  comun: 0,
  poco_comun: 1,
  raro: 2,
  epico: 3,
  legendario: 4,
  mitico: 5,
  god: 6,
  angel: 7,
};

export function normalizeRarity(value: unknown): EquipmentRarity {
  if (typeof value !== 'string') return 'comun';
  if (value === 'activado') return 'mitico';
  if (value in RARITY_ORDER) return value as EquipmentRarity;
  return 'comun';
}

export const RARITY_CONFIG: Record<
  EquipmentRarity,
  {
    label: string;
    colorHex: string;
    borderClass: string;
    textClass: string;
    bgClass: string;
    statMult: number;
    subStatCount: number;
  }
> = {
  comun: {
    label: 'Común',
    colorHex: '#94a3b8',
    borderClass: 'border-slate-500/60',
    textClass: 'text-slate-300',
    bgClass: 'bg-slate-900/75',
    statMult: 1.0,
    subStatCount: 0,
  },
  poco_comun: {
    label: 'Poco Común',
    colorHex: '#22c55e',
    borderClass: 'border-emerald-400/75',
    textClass: 'text-emerald-300',
    bgClass: 'bg-emerald-950/35',
    statMult: 1.1,
    subStatCount: 1,
  },
  raro: {
    label: 'Rara',
    colorHex: '#38bdf8',
    borderClass: 'border-sky-400/80',
    textClass: 'text-sky-300',
    bgClass: 'bg-sky-950/40',
    statMult: 1.22,
    subStatCount: 2,
  },
  epico: {
    label: 'Épica',
    colorHex: '#a855f7',
    borderClass: 'border-purple-400/85',
    textClass: 'text-purple-300',
    bgClass: 'bg-purple-950/45',
    statMult: 1.38,
    subStatCount: 3,
  },
  legendario: {
    label: 'Legendaria',
    colorHex: '#f59e0b',
    borderClass: 'border-amber-400/90',
    textClass: 'text-amber-300',
    bgClass: 'bg-amber-950/45',
    statMult: 1.58,
    subStatCount: 4,
  },
  mitico: {
    label: 'Mítica',
    colorHex: '#f43f5e',
    borderClass: 'border-rose-400/90',
    textClass: 'text-rose-300',
    bgClass: 'bg-rose-950/45',
    statMult: 1.82,
    subStatCount: 5,
  },
  god: {
    label: 'God',
    colorHex: '#e879f9',
    borderClass: 'border-fuchsia-400/95',
    textClass: 'text-fuchsia-200',
    bgClass: 'bg-fuchsia-950/50',
    statMult: 2.15,
    subStatCount: 6,
  },
  angel: {
    label: 'Angel',
    colorHex: '#fef08a',
    borderClass: 'border-yellow-200',
    textClass: 'text-yellow-100',
    bgClass: 'bg-gradient-to-br from-amber-950/60 via-slate-900/80 to-sky-950/60',
    statMult: 2.6,
    subStatCount: 7,
  },
};

export const STAR_UPGRADE_TABLE: Array<{
  targetStar: number;
  zeniCost: number;
  stonesCost: number;
  successPct: number;
}> = [
  { targetStar: 1, zeniCost: 250, stonesCost: 1, successPct: 95 },
  { targetStar: 2, zeniCost: 500, stonesCost: 1, successPct: 80 },
  { targetStar: 3, zeniCost: 900, stonesCost: 2, successPct: 65 },
  { targetStar: 4, zeniCost: 1500, stonesCost: 2, successPct: 50 },
  { targetStar: 5, zeniCost: 2500, stonesCost: 3, successPct: 35 },
  { targetStar: 6, zeniCost: 4000, stonesCost: 4, successPct: 22 },
  { targetStar: 7, zeniCost: 6500, stonesCost: 5, successPct: 12 },
];

export const EQUIPMENT_STAR_BONUS_PER_STAR = 0.1; // +10% stats per star

export interface BossOutfitDropEntry {
  itemId: ItemId;
  chancePct: number;
  highTierRoll?: boolean;
  minRarity: EquipmentRarity;
  maxRarity: EquipmentRarity;
}

export const BOSS_OUTFIT_DROPS: Record<string, BossOutfitDropEntry[]> = {
  // Broly (2 fases · ropa compartida con quienes ayudaron)
  broly_base: [
    { itemId: 'corona_control_broly', chancePct: 24, highTierRoll: false, minRarity: 'poco_comun', maxRarity: 'epico' },
    { itemId: 'pantalones_broly', chancePct: 18, highTierRoll: false, minRarity: 'comun', maxRarity: 'raro' },
  ],
  super_broly_ssj: [
    { itemId: 'ropa_broly_legendario', chancePct: 28, highTierRoll: true, minRarity: 'raro', maxRarity: 'mitico' },
    { itemId: 'pantalones_broly', chancePct: 32, highTierRoll: true, minRarity: 'poco_comun', maxRarity: 'legendario' },
    { itemId: 'botas_gravedad', chancePct: 20, highTierRoll: true, minRarity: 'poco_comun', maxRarity: 'epico' },
  ],
  // Jefes Regionales / de Historia
  boss_rey_ox: [
    { itemId: 'casco_rey_ox', chancePct: 28, highTierRoll: false, minRarity: 'comun', maxRarity: 'raro' },
    { itemId: 'traje_entrenamiento', chancePct: 20, highTierRoll: false, minRarity: 'comun', maxRarity: 'poco_comun' },
  ],
  boss_tao_pai_pai: [
    { itemId: 'traje_tao_pai_pai', chancePct: 26, highTierRoll: false, minRarity: 'comun', maxRarity: 'epico' },
    { itemId: 'guantes_ki', chancePct: 18, highTierRoll: false, minRarity: 'comun', maxRarity: 'raro' },
  ],
  boss_raditz: [
    { itemId: 'armadura_raditz', chancePct: 24, highTierRoll: false, minRarity: 'poco_comun', maxRarity: 'epico' },
    { itemId: 'scouter_tactico', chancePct: 22, highTierRoll: false, minRarity: 'poco_comun', maxRarity: 'raro' },
  ],
  boss_dodoria: [
    { itemId: 'armadura_freezer', chancePct: 18, highTierRoll: false, minRarity: 'poco_comun', maxRarity: 'epico' },
    { itemId: 'scouter_tactico', chancePct: 22, highTierRoll: false, minRarity: 'poco_comun', maxRarity: 'epico' },
  ],
  boss_zarbon: [
    { itemId: 'armadura_freezer', chancePct: 20, highTierRoll: false, minRarity: 'poco_comun', maxRarity: 'legendario' },
    { itemId: 'botas_gravedad', chancePct: 20, highTierRoll: false, minRarity: 'poco_comun', maxRarity: 'epico' },
  ],
  boss_freezer: [
    { itemId: 'armadura_freezer', chancePct: 26, highTierRoll: true, minRarity: 'raro', maxRarity: 'mitico' },
    { itemId: 'scouter_tactico', chancePct: 20, highTierRoll: true, minRarity: 'raro', maxRarity: 'legendario' },
  ],
  boss_ginyu: [
    { itemId: 'traje_ginyu', chancePct: 26, highTierRoll: true, minRarity: 'poco_comun', maxRarity: 'legendario' },
    { itemId: 'scouter_tactico', chancePct: 18, highTierRoll: false, minRarity: 'poco_comun', maxRarity: 'epico' },
  ],
  boss_androides: [
    { itemId: 'chaqueta_androide', chancePct: 26, highTierRoll: true, minRarity: 'raro', maxRarity: 'mitico' },
    { itemId: 'guantes_ki', chancePct: 20, highTierRoll: true, minRarity: 'raro', maxRarity: 'legendario' },
  ],
  boss_cell: [
    { itemId: 'coraza_cell', chancePct: 24, highTierRoll: true, minRarity: 'epico', maxRarity: 'god' },
    { itemId: 'botas_gravedad', chancePct: 20, highTierRoll: true, minRarity: 'raro', maxRarity: 'mitico' },
  ],
  // Super Jefes Aleatorios
  cell_perfecto: [
    { itemId: 'coraza_cell', chancePct: 30, highTierRoll: true, minRarity: 'epico', maxRarity: 'god' },
    { itemId: 'guantes_ki', chancePct: 22, highTierRoll: true, minRarity: 'raro', maxRarity: 'mitico' },
  ],
  super_cooler: [
    { itemId: 'armadura_cooler', chancePct: 30, highTierRoll: true, minRarity: 'epico', maxRarity: 'god' },
    { itemId: 'botas_gravedad', chancePct: 22, highTierRoll: true, minRarity: 'raro', maxRarity: 'mitico' },
  ],
  majin_buu: [
    { itemId: 'pantalones_majin_buu', chancePct: 30, highTierRoll: true, minRarity: 'epico', maxRarity: 'god' },
    { itemId: 'guantes_ki', chancePct: 22, highTierRoll: true, minRarity: 'raro', maxRarity: 'mitico' },
  ],
};

const RARITY_LADDER: EquipmentRarity[] = [
  'comun',
  'poco_comun',
  'raro',
  'epico',
  'legendario',
  'mitico',
  'god',
  'angel',
];

export function rollBossEquipmentMeta(
  minRarity: EquipmentRarity,
  maxRarity: EquipmentRarity,
  highTier = false,
): EquipmentRollData {
  const rolled = rollEquipmentMeta(undefined, highTier);
  const minIdx = Math.max(0, RARITY_LADDER.indexOf(minRarity));
  const maxIdx = Math.max(minIdx, RARITY_LADDER.indexOf(maxRarity));
  const curIdx = RARITY_LADDER.indexOf(rolled.rarity);
  const clampedIdx = Math.min(maxIdx, Math.max(minIdx, curIdx));
  if (clampedIdx === curIdx) return rolled;
  return rollEquipmentMeta(RARITY_LADDER[clampedIdx], highTier);
}

export function rollEquipmentMeta(
  forcedRarity?: EquipmentRarity,
  highTier = false,
): EquipmentRollData {
  let rarity: EquipmentRarity = forcedRarity ?? 'comun';
  if (!forcedRarity) {
    const r = Math.random();
    if (highTier) {
      if (r < 0.008) rarity = 'angel';
      else if (r < 0.03) rarity = 'god';
      else if (r < 0.09) rarity = 'mitico';
      else if (r < 0.22) rarity = 'legendario';
      else if (r < 0.44) rarity = 'epico';
      else if (r < 0.72) rarity = 'raro';
      else rarity = 'poco_comun';
    } else {
      if (r < 0.0005) rarity = 'angel';
      else if (r < 0.003) rarity = 'god';
      else if (r < 0.012) rarity = 'mitico';
      else if (r < 0.04) rarity = 'legendario';
      else if (r < 0.11) rarity = 'epico';
      else if (r < 0.26) rarity = 'raro';
      else if (r < 0.56) rarity = 'poco_comun';
      else rarity = 'comun';
    }
  }
  const cfg = RARITY_CONFIG[rarity];
  const pool: Array<keyof EquipmentSubStats> = [
    'critDamagePct',
    'lifestealPct',
    'maxKiPct',
    'reflectPct',
    'bonusAtk',
    'bonusDef',
    'bonusHp',
  ];
  const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, cfg.subStatCount);
  const subStats: EquipmentSubStats = {};
  const tierScale =
    rarity === 'angel'
      ? 2.75
      : rarity === 'god'
        ? 2.25
        : rarity === 'mitico'
          ? 1.85
          : rarity === 'legendario'
            ? 1.55
            : rarity === 'epico'
              ? 1.32
              : rarity === 'raro'
                ? 1.15
                : rarity === 'poco_comun'
                  ? 1.0
                  : 0.9;

  for (const key of shuffled) {
    if (key === 'critDamagePct') subStats.critDamagePct = Math.round((10 + Math.random() * 12) * tierScale);
    else if (key === 'lifestealPct') subStats.lifestealPct = Math.round((4 + Math.random() * 9) * tierScale);
    else if (key === 'maxKiPct') subStats.maxKiPct = Math.round((8 + Math.random() * 14) * tierScale);
    else if (key === 'reflectPct') subStats.reflectPct = Math.round((5 + Math.random() * 10) * tierScale);
    else if (key === 'bonusAtk') subStats.bonusAtk = Math.round((8 + Math.random() * 16) * tierScale);
    else if (key === 'bonusDef') subStats.bonusDef = Math.round((6 + Math.random() * 12) * tierScale);
    else if (key === 'bonusHp') subStats.bonusHp = Math.round((45 + Math.random() * 90) * tierScale);
  }

  return { rarity, stars: 0, subStats };
}

export const APPEARANCE_PALETTES: Record<
  RaceId,
  {
    skins: string[];
    hairs: string[];
    outfits: Array<{ label: string; gi: string; accent: string }>;
  }
> = {
  terricola: {
    skins: ['#f1c29b', '#e0ac82', '#c68652', '#8d5524'],
    hairs: ['#1e1b24', '#3f2718', '#1e3a8a', '#7f1d1d', '#cbd5e1'],
    outfits: [
      { label: 'Tortuga Naranja', gi: '#ea580c', accent: '#1d4ed8' },
      { label: 'Grulla Esmeralda', gi: '#059669', accent: '#f59e0b' },
      { label: 'Torneo Carmesí', gi: '#b91c1c', accent: '#f8fafc' },
      { label: 'Místico Índigo', gi: '#312e81', accent: '#38bdf8' },
    ],
  },
  namekiano: {
    skins: ['#4d9a3e', '#65a30d', '#15803d', '#0f766e'],
    hairs: ['#4d9a3e', '#365314', '#166534', '#115e59', '#84cc16'],
    outfits: [
      { label: 'Demonio Púrpura', gi: '#581c87', accent: '#f8fafc' },
      { label: 'Sabio Esmeralda', gi: '#065f46', accent: '#fbbf24' },
      { label: 'Guardián Azul', gi: '#1e3a8a', accent: '#e2e8f0' },
      { label: 'Guerrero Oscuro', gi: '#1f2937', accent: '#c084fc' },
    ],
  },
  saiyan: {
    skins: ['#f3c6a5', '#e4b088', '#c68652', '#9a6338'],
    hairs: ['#0f172a', '#271c19', '#475569', '#7c2d12', '#1e293b'],
    outfits: [
      { label: 'Príncipe Élite', gi: '#1e3a8a', accent: '#f8fafc' },
      { label: 'Armadura Dorada', gi: '#0f172a', accent: '#eab308' },
      { label: 'Escuadrón Carmesí', gi: '#450a0a', accent: '#f59e0b' },
      { label: 'Batalla Celeste', gi: '#0f172a', accent: '#38bdf8' },
    ],
  },
};

export const SOCIAL_CONSTANTS = {
  PARTY_MAX_MEMBERS: 5,
  PARTY_SHARE_RANGE: 48,
  PARTY_BONUS_MULT: 1.15,
  CLAN_CREATE_COST_ZENI: 50_000,
  CLAN_DONATE_AMOUNT: 5_000,
  FUSION_DURATION_MS: 3 * 60 * 1000,
  FUSION_COOLDOWN_MS: 10 * 60 * 1000,
  FUSION_DAMAGE_MULT: 1.55,
  POTHALA_DAMAGE_MULT: 1.75,
  TRADE_CONFIRM_LOCK_MS: 3_000,
  TOURNAMENT_COUNTDOWN_MS: 3_000,
  DISCIPLE_RESPAWN_MS: 12_000,
  DISCIPLE_ATTACK_COOLDOWN_MS: 1_150,
  DISCIPLE_ATTACK_RANGE: 5.5,
  DISCIPLE_AGGRO_RANGE: 22,
};

export const ADVENTURE_CONSTANTS = {
  DUNGEON_DAILY_LIMIT: 2,
  DUNGEON_DURATION_MS: 15 * 60_000,
  TIME_CHAMBER_DAILY_SECONDS: 600, // 10 min/day 2x PL
};

export const RED_RIBBON_CONSTANTS = {
  DAILY_LIMIT: 2,
  DURATION_MS: 15 * 60_000,
  PHASE_BREATHER_MS: 2_600,
  HP_MULT: 1.65,
  ATK_MULT: 1.45,
  DEF_MULT: 1.3,
  ZENI_MULT: 1.8,
  PL_MULT: 1.55,
  BOSS_GEMS_BASE: 3,
  BOSS_STONES_BONUS: 2,
  BOSS_KEY_DROP_PCT: 22,
  BOSS_DRAGON_BALL_BASE_PCT: 0.9, // 0.90% exacto para esferas 6★ y 7★ en Red Ribbon
  DRAGON_BALL_67_DROP_PCT: 0.9, // 0.90% de probabilidad de dropeo
  NORMAL_EQUIP_DROP_BASE_PCT: 30,
};

export const EXCURSION_CONSTANTS = {
  DURATION_MS: 15 * 60_000,
  PHASE_BREATHER_MS: 2_600,
  REGIONAL_BOSS_KEY_DROP_PCT: 6, // 6% drop en Jefes Regionales únicos
  SUPER_BOSS_KEY_DROP_PCT: 10, // 10% drop en Super Bosses aleatorios
  ELITE_MOB_KEY_DROP_PCT: 1, // 1% drop muy bajo en élites de mundo
  EXCURSION_BOSS_KEY_DROP_PCT: 12, // 12% en jefe de fase de excursión (cada 3 fases)
  NORMAL_SENZU_DROP_PCT: 0, // Las Semillas del Ermitaño ahora se recogen únicamente en la Planta Senzu de Aldea Aru
  NORMAL_CAPSULE_DROP_PCT: 18,
  NORMAL_BOSS_SHARD_DROP_PCT: 35,
  SUPER_BOSS_DRAGON_BALL_PCT: 18, // rebalanceado desde 75%
  DRAGON_BALL_WORLD_SPAWN_CHANCE: 1.0, // solo 2 esferas aleatorias (1★–5★) aparecen cada 40 min
  DRAGON_BALL_WORLD_MIN_SPAWN: 2,
  DISCIPLE_STAT_WEIGHTS: {
    saiyan: { attack: 38, critChance: 24, maxHp: 18, maxKi: 12, defense: 8 },
    namekiano: { maxHp: 34, maxKi: 26, defense: 18, attack: 14, critChance: 8 },
    terricola: { attack: 24, maxHp: 22, maxKi: 22, defense: 16, critChance: 16 },
  } as Record<RaceId, Record<StatKey, number>>,
};

export function getExcursionOddsForPhase(phase: number): import('./worldExpansion.ts').RarityOdds {
  if (phase >= 10) return { comun: 2, poco_comun: 6, raro: 14, epico: 24, legendario: 28, mitico: 18, god: 6, angel: 2 };
  if (phase >= 7) return { comun: 6, poco_comun: 12, raro: 20, epico: 26, legendario: 22, mitico: 10.5, god: 3, angel: 0.5 };
  if (phase >= 5) return { comun: 12, poco_comun: 18, raro: 26, epico: 24, legendario: 14, mitico: 4.8, god: 1, angel: 0.2 };
  if (phase >= 3) return { comun: 22, poco_comun: 24, raro: 26, epico: 17, legendario: 8, mitico: 2.5, god: 0.45, angel: 0.05 };
  return { comun: 36, poco_comun: 28, raro: 21, epico: 10, legendario: 3.8, mitico: 1, god: 0.18, angel: 0.02 };
}

export function getRedRibbonOddsForPhase(phase: number): import('./worldExpansion.ts').RarityOdds {
  if (phase >= 10) return { comun: 0, poco_comun: 3, raro: 10, epico: 22, legendario: 29, mitico: 24, god: 9, angel: 3 };
  if (phase >= 7) return { comun: 2, poco_comun: 6, raro: 15, epico: 26, legendario: 28, mitico: 16.5, god: 5.5, angel: 1 };
  if (phase >= 5) return { comun: 5, poco_comun: 11, raro: 22, epico: 27, legendario: 21, mitico: 10.5, god: 3, angel: 0.5 };
  if (phase >= 3) return { comun: 10, poco_comun: 17, raro: 26, epico: 25, legendario: 15, mitico: 5.5, god: 1.3, angel: 0.2 };
  return { comun: 18, poco_comun: 24, raro: 26, epico: 19, legendario: 9.5, mitico: 2.8, god: 0.6, angel: 0.1 };
}

export function getDiscipleXpToNext(totalUpgrades: number): number {
  return Math.round(55 + totalUpgrades * 24);
}

export const DISCIPLE_SKILLS_BY_RACE: Record<RaceId, import('./types.ts').DiscipleSkillDefinition[]> = {
  saiyan: [
    {
      id: 'd_sai_rafaga',
      tier: 1,
      name: 'Ráfaga Príncipe',
      description: 'Proyecta una ráfaga rápida de energía dorada contra su objetivo.',
      type: 'beam',
      unlockPL: 1_500,
      unlockTotalXp: 150,
      kiCost: 22,
      cooldownMs: 6_000,
      range: 16,
      damageMultiplier: 1.9,
      color: '#facc15',
    },
    {
      id: 'd_sai_onda',
      tier: 2,
      name: 'Onda Explosiva',
      description: 'Detona Ki alrededor del enemigo golpeando en área y aturdiendo 2.2s.',
      type: 'aoe_stun',
      unlockPL: 12_000,
      unlockTotalXp: 1_200,
      kiCost: 42,
      cooldownMs: 11_000,
      range: 12,
      damageMultiplier: 2.15,
      stunMs: 2_200,
      color: '#f97316',
    },
    {
      id: 'd_sai_final_flash',
      tier: 3,
      name: 'Final Flash',
      description: 'Concentra un rayo masivo de poder con daño devastador.',
      type: 'beam',
      unlockPL: 85_000,
      unlockTotalXp: 6_000,
      kiCost: 75,
      cooldownMs: 14_000,
      range: 22,
      damageMultiplier: 3.1,
      color: '#fde047',
    },
    {
      id: 'd_sai_ssj_burst',
      tier: 4,
      name: 'Despertar Super Saiyan',
      description: 'Libera un estallido legendario ×4.2 y recupera 20% de HP/KI.',
      type: 'ultimate',
      unlockPL: 450_000,
      unlockTotalXp: 25_000,
      kiCost: 110,
      cooldownMs: 24_000,
      range: 20,
      damageMultiplier: 4.2,
      healPct: 0.2,
      bonusCritPct: 25,
      color: '#fbbf24',
    },
  ],
  namekiano: [
    {
      id: 'd_nam_rayo',
      tier: 1,
      name: 'Rayo Místico',
      description: 'Dispara un haz esmeralda preciso que atraviesa la guardia enemiga.',
      type: 'beam',
      unlockPL: 1_500,
      unlockTotalXp: 150,
      kiCost: 22,
      cooldownMs: 6_000,
      range: 17,
      damageMultiplier: 1.8,
      color: '#34d399',
    },
    {
      id: 'd_nam_cura',
      tier: 2,
      name: 'Cura Namekiana',
      description: 'Sana 25% de HP al Maestro y al Discípulo cuando alguno cae bajo el 70%.',
      type: 'heal',
      unlockPL: 12_000,
      unlockTotalXp: 1_200,
      kiCost: 48,
      cooldownMs: 13_000,
      range: 30,
      damageMultiplier: 0,
      healPct: 0.25,
      color: '#10b981',
    },
    {
      id: 'd_nam_makanko',
      tier: 3,
      name: 'Makankosappo',
      description: 'Rayo espiral perforante con enorme multiplicador y crítico extra.',
      type: 'beam',
      unlockPL: 85_000,
      unlockTotalXp: 6_000,
      kiCost: 75,
      cooldownMs: 14_000,
      range: 24,
      damageMultiplier: 3.25,
      bonusCritPct: 20,
      color: '#c084fc',
    },
    {
      id: 'd_nam_furia',
      tier: 4,
      name: 'Furia del Guardián',
      description: 'Impacto ancestral en área (×4.0) que regenera 30% de HP a ambos.',
      type: 'ultimate',
      unlockPL: 450_000,
      unlockTotalXp: 25_000,
      kiCost: 110,
      cooldownMs: 24_000,
      range: 20,
      damageMultiplier: 4.0,
      stunMs: 2_500,
      healPct: 0.3,
      color: '#22c55e',
    },
  ],
  terricola: [
    {
      id: 'd_ter_kikoho',
      tier: 1,
      name: 'Kikoho Rápido',
      description: 'Cañón de energía espiritual concentrada de gran empuje.',
      type: 'beam',
      unlockPL: 1_500,
      unlockTotalXp: 150,
      kiCost: 22,
      cooldownMs: 6_000,
      range: 16,
      damageMultiplier: 1.85,
      color: '#38bdf8',
    },
    {
      id: 'd_ter_tayoken',
      tier: 2,
      name: 'Destello Solar (Tayoken)',
      description: 'Ciega y aturde 2.8s a los enemigos cercanos infligiendo daño en área.',
      type: 'aoe_stun',
      unlockPL: 12_000,
      unlockTotalXp: 1_200,
      kiCost: 38,
      cooldownMs: 11_000,
      range: 14,
      damageMultiplier: 1.7,
      stunMs: 2_800,
      color: '#fef08a',
    },
    {
      id: 'd_ter_kienzan',
      tier: 3,
      name: 'Kienzan',
      description: 'Disco cortante de Ki con altísima probabilidad de golpe crítico (+30%).',
      type: 'beam',
      unlockPL: 85_000,
      unlockTotalXp: 6_000,
      kiCost: 70,
      cooldownMs: 13_000,
      range: 23,
      damageMultiplier: 3.15,
      bonusCritPct: 30,
      color: '#f472b6',
    },
    {
      id: 'd_ter_kame',
      tier: 4,
      name: 'Super Kamehameha Solar',
      description: 'Técnica definitiva terrícola ×4.4 daño con impacto crítico mejorado.',
      type: 'ultimate',
      unlockPL: 450_000,
      unlockTotalXp: 25_000,
      kiCost: 110,
      cooldownMs: 22_000,
      range: 24,
      damageMultiplier: 4.4,
      bonusCritPct: 25,
      color: '#0ea5e9',
    },
  ],
};

export function getDiscipleSkillsForRace(race: RaceId) {
  return DISCIPLE_SKILLS_BY_RACE[race] ?? DISCIPLE_SKILLS_BY_RACE.saiyan;
}

// ==================== FASE 16: SEMILLAS POR NIVEL (1–10) Y AMULETOS (BÙA) ====================

export const ARU_SENZU_PLANT_POS = { x: 10.5, y: 0, z: 2.5 } as const;
export const SENZU_SPROUT_INTERVAL_MS = 5 * 60_000; // 1 semilla brota cada 5 minutos

export interface SenzuLevelEntry {
  level: number;
  healFlat: number | null; // null = 100% HP/KI
  healPct: number; // 1.0 at level 10
  capacity: number; // máximo de semillas acumuladas en la planta
  upgradeCostZeni: number; // cost to upgrade FROM level -> level + 1
  upgradeDurationMs: number; // temporizador de mejora en ms
  label: string;
}

export const SENZU_LEVEL_TABLE: Record<number, SenzuLevelEntry> = {
  1: { level: 1, healFlat: 500, healPct: 0, capacity: 5, upgradeCostZeni: 1_500, upgradeDurationMs: 60_000, label: '500 HP/KI' },
  2: { level: 2, healFlat: 1_500, healPct: 0, capacity: 5, upgradeCostZeni: 3_000, upgradeDurationMs: 180_000, label: '1,500 HP/KI' },
  3: { level: 3, healFlat: 3_500, healPct: 0, capacity: 6, upgradeCostZeni: 6_000, upgradeDurationMs: 300_000, label: '3,500 HP/KI' },
  4: { level: 4, healFlat: 7_500, healPct: 0, capacity: 6, upgradeCostZeni: 10_000, upgradeDurationMs: 600_000, label: '7,500 HP/KI' },
  5: { level: 5, healFlat: 15_000, healPct: 0, capacity: 7, upgradeCostZeni: 16_000, upgradeDurationMs: 900_000, label: '15,000 HP/KI' },
  6: { level: 6, healFlat: 28_000, healPct: 0, capacity: 7, upgradeCostZeni: 24_000, upgradeDurationMs: 1_200_000, label: '28,000 HP/KI' },
  7: { level: 7, healFlat: 48_000, healPct: 0, capacity: 8, upgradeCostZeni: 35_000, upgradeDurationMs: 1_800_000, label: '48,000 HP/KI' },
  8: { level: 8, healFlat: 75_000, healPct: 0, capacity: 8, upgradeCostZeni: 50_000, upgradeDurationMs: 2_700_000, label: '75,000 HP/KI' },
  9: { level: 9, healFlat: 120_000, healPct: 0, capacity: 9, upgradeCostZeni: 75_000, upgradeDurationMs: 3_600_000, label: '120,000 HP/KI' },
  10: { level: 10, healFlat: null, healPct: 1.0, capacity: 10, upgradeCostZeni: 0, upgradeDurationMs: 0, label: '100% HP/KI' },
};

export const SENZU_MAX_LEVEL = 10;

export function createInitialSenzuPlant(
  senzuLevel: number | undefined,
  now = Date.now(),
): import('./types.ts').SenzuPlantState {
  const level = Math.min(SENZU_MAX_LEVEL, Math.max(1, Math.round(senzuLevel ?? 1)));
  const capacity = SENZU_LEVEL_TABLE[level]?.capacity ?? 5;
  return {
    level,
    readyBeans: capacity,
    maxBeans: capacity,
    lastSproutAt: now,
    upgradingToLevel: null,
    upgradeStartedAt: null,
    upgradeEndsAt: null,
  };
}

export function formatSenzuDuration(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function syncSenzuPlantState(
  rawPlant: import('./types.ts').SenzuPlantState | undefined,
  senzuLevel: number | undefined,
  now = Date.now(),
): { plant: import('./types.ts').SenzuPlantState; upgradedToLevel: number | null; sproutedCount: number } {
  const baseLevel = Math.min(SENZU_MAX_LEVEL, Math.max(1, Math.round(rawPlant?.level ?? senzuLevel ?? 1)));
  const baseCap = SENZU_LEVEL_TABLE[baseLevel]?.capacity ?? 5;
  const plant: import('./types.ts').SenzuPlantState = rawPlant
    ? {
        level: baseLevel,
        readyBeans: Math.min(baseCap, Math.max(0, Math.round(rawPlant.readyBeans ?? 0))),
        maxBeans: baseCap,
        lastSproutAt: Number.isFinite(rawPlant.lastSproutAt) ? rawPlant.lastSproutAt : now,
        upgradingToLevel:
          rawPlant.upgradingToLevel && rawPlant.upgradingToLevel > baseLevel
            ? Math.min(SENZU_MAX_LEVEL, Math.round(rawPlant.upgradingToLevel))
            : null,
        upgradeStartedAt: rawPlant.upgradeStartedAt ?? null,
        upgradeEndsAt: rawPlant.upgradeEndsAt ?? null,
      }
    : createInitialSenzuPlant(senzuLevel, now);

  let upgradedToLevel: number | null = null;
  if (plant.upgradingToLevel && plant.upgradeEndsAt && now >= plant.upgradeEndsAt) {
    const targetLv = Math.min(SENZU_MAX_LEVEL, Math.max(plant.level + 1, plant.upgradingToLevel));
    plant.level = targetLv;
    plant.maxBeans = SENZU_LEVEL_TABLE[targetLv]?.capacity ?? plant.maxBeans;
    plant.upgradingToLevel = null;
    plant.upgradeStartedAt = null;
    plant.upgradeEndsAt = null;
    upgradedToLevel = targetLv;
  }

  let sproutedCount = 0;
  if (plant.readyBeans >= plant.maxBeans) {
    plant.readyBeans = plant.maxBeans;
    plant.lastSproutAt = now;
  } else if (now > plant.lastSproutAt) {
    const elapsed = now - plant.lastSproutAt;
    const grown = Math.floor(elapsed / SENZU_SPROUT_INTERVAL_MS);
    if (grown > 0) {
      const canAdd = Math.min(grown, plant.maxBeans - plant.readyBeans);
      plant.readyBeans += canAdd;
      sproutedCount = canAdd;
      if (plant.readyBeans >= plant.maxBeans) {
        plant.lastSproutAt = now;
      } else {
        plant.lastSproutAt += grown * SENZU_SPROUT_INTERVAL_MS;
      }
    }
  }

  return { plant, upgradedToLevel, sproutedCount };
}

export const AMULET_DURATIONS: Record<AmuletDurationKey, { label: string; ms: number; seconds: number }> = {
  '1h': { label: '1 Hora', ms: 3_600_000, seconds: 3600 },
  '8h': { label: '8 Horas', ms: 28_800_000, seconds: 28800 },
};

export const AMULET_MAGNET_RANGE = 20; // ~60 studs en Roblox

export const AMULET_CATALOG: Record<AmuletId, AmuletDefinition> = {
  bua_tri_tue: {
    id: 'bua_tri_tue',
    name: 'Amuleto de Poder',
    nroName: 'Bùa Trí Tuệ',
    shortLabel: 'x2 PL/PT',
    description: 'Duplica (x2) el PowerLevel y PotentialPoints ganados en combate.',
    effectLabel: 'x2 PL y Potencial',
    price1h: 40,
    price8h: 220,
    color: '#a855f7',
    badgeClass: 'border-purple-400/70 bg-purple-950/75 text-purple-200',
  },
  bua_manh_me: {
    id: 'bua_manh_me',
    name: 'Amuleto de Fuerza',
    nroName: 'Bùa Mạnh Mẽ',
    shortLabel: '+30% ATQ',
    description: 'Aumenta +30% el daño base (BaseDamage) del jugador en todos sus ataques.',
    effectLabel: '+30% Daño Base',
    price1h: 45,
    price8h: 245,
    color: '#ef4444',
    badgeClass: 'border-red-400/70 bg-red-950/75 text-red-200',
  },
  bua_da_trau: {
    id: 'bua_da_trau',
    name: 'Amuleto de Protección',
    nroName: 'Bùa Da Trâu',
    shortLabel: '-30% DAÑO',
    description: 'Reduce -30% el daño recibido de enemigos, zonas peligrosas y jefes.',
    effectLabel: '-30% Daño Recibido',
    price1h: 35,
    price8h: 195,
    color: '#38bdf8',
    badgeClass: 'border-sky-400/70 bg-sky-950/75 text-sky-200',
  },
  bua_thu_hut: {
    id: 'bua_thu_hut',
    name: 'Amuleto de Atracción',
    nroName: 'Bùa Thu Hút',
    shortLabel: 'IMÁN',
    description: 'Atrae y recoge automáticamente el Zeni y drops cercanos (60 studs).',
    effectLabel: 'Auto-loot 60 studs',
    price1h: 25,
    price8h: 140,
    color: '#f59e0b',
    badgeClass: 'border-amber-400/70 bg-amber-950/75 text-amber-200',
  },
  bua_de_tu: {
    id: 'bua_de_tu',
    name: 'Amuleto de Discípulo',
    nroName: 'Bùa Đệ Tử',
    shortLabel: 'x2 ĐỆ TỬ',
    description: 'Duplica (x2) el PowerLevel que gana tu Discípulo (Đệ Tử) al entrenar.',
    effectLabel: 'x2 PL Discípulo',
    price1h: 38,
    price8h: 210,
    color: '#22c55e',
    badgeClass: 'border-emerald-400/70 bg-emerald-950/75 text-emerald-200',
  },
};

export const AMULET_IDS: AmuletId[] = [
  'bua_tri_tue',
  'bua_manh_me',
  'bua_da_trau',
  'bua_thu_hut',
  'bua_de_tu',
];

export function hasActiveAmulet(
  player: Pick<PlayerState, 'activeAmulets'>,
  amuletId: AmuletId,
  now: number = Date.now(),
): boolean {
  const expiresAt = player.activeAmulets?.[amuletId];
  return typeof expiresAt === 'number' && expiresAt > now;
}

export function getSenzuHealAmounts(
  senzuLevel: number | undefined,
  maxHp: number,
  maxKi: number,
): { level: number; hp: number; ki: number; label: string } {
  const level = Math.min(SENZU_MAX_LEVEL, Math.max(1, Math.round(senzuLevel ?? 1)));
  const entry = SENZU_LEVEL_TABLE[level] ?? SENZU_LEVEL_TABLE[1];
  if (entry.healFlat === null) {
    return {
      level,
      hp: Math.max(1, Math.round(maxHp * entry.healPct)),
      ki: Math.max(1, Math.round(maxKi * entry.healPct)),
      label: entry.label,
    };
  }
  return {
    level,
    hp: entry.healFlat,
    ki: entry.healFlat,
    label: entry.label,
  };
}

export function formatAmuletRemaining(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const HIDDEN_CHESTS = [
  {
    id: 'chest_aru_cliff',
    name: 'Cofre del Risco Aru',
    zoneId: 'pueblo_aru' as const,
    zoneLabel: 'Pueblo Aru',
    heightHint: 'Cima alta (requiere Vuelo [F])',
    zeniReward: 1200,
    stonesReward: 2,
    senzuReward: 2,
    cooldownMs: 10 * 60_000,
  },
  {
    id: 'chest_paozu_peak',
    name: 'Cofre del Pico Paozu',
    zoneId: 'montana_paozu' as const,
    zoneLabel: 'Montaña Paozu',
    heightHint: 'Roca flotante norte (requiere Vuelo)',
    zeniReward: 1800,
    stonesReward: 2,
    senzuReward: 2,
    cooldownMs: 10 * 60_000,
  },
  {
    id: 'chest_namek_island',
    name: 'Cofre de la Isla Namek',
    zoneId: 'planeta_namek' as const,
    zoneLabel: 'Planeta Namek',
    heightHint: 'Islote elevado sobre el mar verde',
    zeniReward: 2600,
    stonesReward: 3,
    senzuReward: 3,
    cooldownMs: 10 * 60_000,
  },
  {
    id: 'chest_yardrat_temple',
    name: 'Cofre del Templo Yardrat',
    zoneId: 'planeta_yardrat' as const,
    zoneLabel: 'Planeta Yardrat',
    heightHint: 'Cúpula oculta del templo',
    zeniReward: 3500,
    stonesReward: 4,
    senzuReward: 3,
    cooldownMs: 10 * 60_000,
  },
];

export const PLAYER_GOALS: PlayerGoalDef[] = [
  // Metas Diarias (se reinician cada día, recompensas moderadas)
  {
    id: 'daily_kills_15',
    category: 'daily',
    title: 'Calentamiento',
    description: 'Derrota 15 enemigos hoy en combate real.',
    metric: 'daily_kills',
    target: 15,
    rewardZeni: 450,
    rewardSenzu: 1,
  },
  {
    id: 'daily_kills_40',
    category: 'daily',
    title: 'Guerrero Constante',
    description: 'Derrota 40 enemigos hoy.',
    metric: 'daily_kills',
    target: 40,
    rewardZeni: 950,
    rewardStones: 1,
  },
  {
    id: 'daily_boss_2',
    category: 'daily',
    title: 'Cazador de Jefes',
    description: 'Derrota 2 jefes hoy (mundo o incursión).',
    metric: 'daily_boss_kills',
    target: 2,
    rewardZeni: 1200,
    rewardStones: 1,
    rewardSenzu: 2,
  },
  {
    id: 'daily_activity_1',
    category: 'daily',
    title: 'Incursión del Día',
    description: 'Entra al Cuartel Patrulla Roja o a una Excursión.',
    metric: 'daily_activities',
    target: 1,
    rewardZeni: 800,
    rewardStones: 1,
  },
  {
    id: 'daily_quest_1',
    category: 'daily',
    title: 'Disciplina Marcial',
    description: 'Completa 1 misión o capítulo de historia hoy.',
    metric: 'daily_quests',
    target: 1,
    rewardZeni: 600,
    rewardSenzu: 2,
    rewardPotential: 2,
  },
  // Metas de Progreso (una sola vez, acompañan tu avance)
  {
    id: 'prog_kills_50',
    category: 'progress',
    title: 'Primeras Batallas',
    description: 'Acumula 50 enemigos derrotados.',
    metric: 'total_kills',
    target: 50,
    rewardZeni: 800,
    rewardStones: 1,
    rewardPotential: 3,
  },
  {
    id: 'prog_kills_200',
    category: 'progress',
    title: 'Veterano del Combate',
    description: 'Acumula 200 enemigos derrotados.',
    metric: 'total_kills',
    target: 200,
    rewardZeni: 2200,
    rewardStones: 2,
    rewardPotential: 6,
  },
  {
    id: 'prog_kills_500',
    category: 'progress',
    title: 'Leyenda de la Arena',
    description: 'Acumula 500 enemigos derrotados.',
    metric: 'total_kills',
    target: 500,
    rewardZeni: 5000,
    rewardStones: 4,
    rewardGems: 1,
  },
  {
    id: 'prog_pl_2500',
    category: 'progress',
    title: 'Superando la Prueba',
    description: 'Alcanza 2,500 de Power Level.',
    metric: 'power_level',
    target: 2500,
    rewardZeni: 1200,
    rewardStones: 2,
    rewardSenzu: 2,
  },
  {
    id: 'prog_pl_10000',
    category: 'progress',
    title: 'Aura de Élite',
    description: 'Alcanza 10,000 de Power Level.',
    metric: 'power_level',
    target: 10000,
    rewardZeni: 3000,
    rewardStones: 3,
    rewardGems: 1,
  },
  {
    id: 'prog_pl_50000',
    category: 'progress',
    title: 'Guerrero Cósmico',
    description: 'Alcanza 50,000 de Power Level.',
    metric: 'power_level',
    target: 50000,
    rewardZeni: 6500,
    rewardStones: 5,
    rewardGems: 2,
  },
  {
    id: 'prog_excursion_3',
    category: 'progress',
    title: 'Explorador Dimensional',
    description: 'Llega a la Fase 3 en Excursión o Cuartel RR.',
    metric: 'best_phase',
    target: 3,
    rewardZeni: 1500,
    rewardStones: 2,
    rewardSenzu: 3,
  },
  {
    id: 'prog_excursion_6',
    category: 'progress',
    title: 'Conquistador de la Grieta',
    description: 'Llega a la Fase 6 en Excursión o Cuartel RR.',
    metric: 'best_phase',
    target: 6,
    rewardZeni: 3500,
    rewardStones: 3,
    rewardGems: 1,
  },
  {
    id: 'prog_db_7',
    category: 'progress',
    title: 'Buscador de Esferas',
    description: 'Reúne 7 Esferas del Dragón en total.',
    metric: 'dragon_balls',
    target: 7,
    rewardZeni: 1800,
    rewardStones: 2,
    rewardGems: 1,
  },
  {
    id: 'prog_disciple',
    category: 'progress',
    title: 'Maestro y Alumno',
    description: 'Desbloquea a tu Discípulo.',
    metric: 'disciple_unlocked',
    target: 1,
    rewardZeni: 1400,
    rewardStones: 2,
    rewardSenzu: 3,
  },
];

export const WISH_CATALOG: WishDefinition[] = [
  {
    id: 'power_boost',
    title: 'Poder Supremo',
    description: 'Aumenta +25,000 Power Level, +40 Pts de Potencial y +10 Piedras de Mejora.',
    accentColor: '#fbbf24',
  },
  {
    id: 'zeni_fortune',
    title: 'Fortuna Galáctica',
    description: 'Obtén +100,000 Zeni y +15 Cristales Divinos para tu progresión.',
    accentColor: '#38bdf8',
  },
  {
    id: 'exclusive_power',
    title: 'Aura de Shenlong',
    description:
      'Desbloquea Aura Divina y Dragones Dorados (+10% todos los stats, +0.5x transformado, +20% KI Máx).',
    accentColor: '#34d399',
  },
  {
    id: 'skill_book_high',
    title: 'Sabiduría Marcial',
    description:
      'Recibe un Libro de Técnica Nivel 6 de tu raza (20% de probabilidad de Skill 9 Secreto).',
    accentColor: '#c084fc',
  },
  {
    id: 'mythic_gear',
    title: 'Armadura Legendaria +4',
    description:
      'Obtén una pieza Legendaria o Mítica reforzada a +4 con sub-estadísticas elevadas.',
    accentColor: '#f97316',
  },
  {
    id: 'disciple_boost',
    title: 'Despertar del Discípulo',
    description:
      'Aumenta permanentemente +20% las estadísticas de tu Discípulo (Đệ Tử) y le otorga +20 Pts.',
    accentColor: '#22d3ee',
  },
  {
    id: 'unique_transformation',
    title: 'Transformación Única de Raza',
    description:
      'Entrega el Pergamino secreto en tu mochila: Modo Bestia (Namekiano), SSJ Dios Blue (Saiyan) o Gohan Bestia (Humano).',
    accentColor: '#60a5fa',
  },
];

export interface UniqueTransformConfig {
  formId: 'namek_bestia' | 'ssj_blue' | 'gohan_bestia';
  scrollItemId: ItemId;
  name: string;
  shortDesc: string;
  hpMult: number;
  atkMult: number;
  defMult: number;
  damageMultiplier: number;
  critBonus: number;
  speedMultiplier: number;
  kiDrainPerSec: number;
  auraColor: string;
  auraOuterColor: string;
  hairColor: string;
  eyeColor?: string;
  muscleBodyScale?: [number, number, number];
  muscleArmScale?: [number, number, number];
  muscleLegScale?: [number, number, number];
  lightning: boolean;
}

export const UNIQUE_TRANSFORM_CONFIGS: Record<RaceId, UniqueTransformConfig> = {
  namekiano: {
    formId: 'namek_bestia',
    scrollItemId: 'pergamino_namek_bestia',
    name: 'Modo Bestia',
    shortDesc: 'Incremento muscular masivo, +85% HP, +80% DEF, +70% ATK y ×2.35 daño.',
    hpMult: 1.85,
    atkMult: 1.7,
    defMult: 1.8,
    damageMultiplier: 2.35,
    critBonus: 12,
    speedMultiplier: 1.32,
    kiDrainPerSec: 11.5,
    auraColor: '#f97316',
    auraOuterColor: '#fbbf24',
    hairColor: '#fb923c',
    muscleBodyScale: [1.28, 1.13, 1.26],
    muscleArmScale: [1.4, 1.08, 1.4],
    muscleLegScale: [1.22, 1.03, 1.22],
    lightning: true,
  },
  saiyan: {
    formId: 'ssj_blue',
    scrollItemId: 'pergamino_ssj_blue',
    name: 'SSJ Dios Blue',
    shortDesc: 'Cabello azul erizado hacia arriba, +95% ATK, +55% HP, +20% Crítico y ×2.65 daño.',
    hpMult: 1.55,
    atkMult: 1.95,
    defMult: 1.45,
    damageMultiplier: 2.65,
    critBonus: 20,
    speedMultiplier: 1.48,
    kiDrainPerSec: 13.0,
    auraColor: '#0ea5e9',
    auraOuterColor: '#38bdf8',
    hairColor: '#00c8ff',
    lightning: true,
  },
  terricola: {
    formId: 'gohan_bestia',
    scrollItemId: 'pergamino_gohan_bestia',
    name: 'Gohan Bestia',
    shortDesc: 'Cabello blanco hacia arriba y ojos rojos brillantes, +90% ATK, +60% HP, +22% Crítico y ×2.55 daño.',
    hpMult: 1.6,
    atkMult: 1.9,
    defMult: 1.5,
    damageMultiplier: 2.55,
    critBonus: 22,
    speedMultiplier: 1.44,
    kiDrainPerSec: 12.0,
    auraColor: '#e2e8f0',
    auraOuterColor: '#ef4444',
    hairColor: '#f8fafc',
    eyeColor: '#ff1e1e',
    lightning: true,
  },
};

export function getSkillsForRace(race: RaceId): Record<1 | 2 | 3 | 4 | 5, SkillDefinition> {
  const cfg = RACE_CONFIGS[race];
  return {
    1: {
      slot: 1,
      id: 'beam_signature',
      name: cfg.beamName,
      shortDesc: 'Rayo de energía de alto daño hacia el objetivo fijado.',
      kiCost: 48,
      cooldownMs: 3800,
      range: 34,
      damageMultiplier: 2.45,
      type: 'beam',
      color: cfg.beamColor,
      unlockPL: 1_500,
      unlockTotalXp: 150,
    },
    2: {
      slot: 2,
      id: 'solar_flare',
      name: 'Taiyoken',
      shortDesc: 'Destello cegador en área que aturde enemigos cercanos.',
      kiCost: 38,
      cooldownMs: 8500,
      range: 14,
      damageMultiplier: 0.75,
      type: 'aoe_stun',
      color: '#fef08a',
      unlockPL: 12_000,
      unlockTotalXp: 1_200,
    },
    3: {
      slot: 3,
      id: 'ki_heal',
      name: race === 'namekiano' ? 'Regeneración' : 'Pulso Vital',
      shortDesc:
        race === 'namekiano'
          ? 'Restaura gran cantidad de HP al instante.'
          : 'Canaliza Ki interior para recuperar salud.',
      kiCost: 42,
      cooldownMs: 9500,
      range: 0,
      damageMultiplier: race === 'namekiano' ? 0.42 : 0.28,
      type: 'heal',
      color: '#4ade80',
      unlockPL: 45_000,
      unlockTotalXp: 3_500,
    },
    4: {
      slot: 4,
      id: 'meteor_rush',
      name: 'Golpe Meteoro',
      shortDesc: 'Embestida veloz de combo crítico con fuerte retroceso.',
      kiCost: 52,
      cooldownMs: 6000,
      range: 20,
      damageMultiplier: 2.9,
      type: 'rush',
      color: '#fb923c',
      unlockPL: 120_000,
      unlockTotalXp: 9_000,
    },
    5: {
      slot: 5,
      id: 'transform',
      name: cfg.transformation.name,
      shortDesc: `Multiplica daño ×${cfg.transformation.damageMultiplier.toFixed(2)} y velocidad. Drena Ki.`,
      kiCost: 25,
      cooldownMs: 2000,
      range: 0,
      damageMultiplier: cfg.transformation.damageMultiplier,
      type: 'transform',
      color: cfg.transformation.auraColor,
      unlockPL: cfg.transformation.requiredPL,
      unlockTotalXp: 25_000,
    },
  };
}

export function isPlayerSkillUnlocked(
  player: { powerLevel: number; totalXp?: number; unlockedSkills?: string[] },
  skill: SkillDefinition,
): boolean {
  if (player.unlockedSkills?.includes(skill.id)) return true;
  if (player.powerLevel >= skill.unlockPL) return true;
  if (skill.unlockTotalXp != null && (player.totalXp ?? 0) >= skill.unlockTotalXp) return true;
  return false;
}

export const MOB_TEMPLATES: Record<string, MobTemplate> = {
  saibaman: {
    id: 'saibaman',
    name: 'Saibaman Salvaje',
    archetype: 'saibaman',
    maxHp: 420,
    attack: 36,
    defense: 16,
    powerReward: 14,
    potentialReward: 1,
    zeniMin: 45,
    zeniMax: 95,
    aggroRadius: 15,
    attackRange: 3.1,
    attackCooldownMs: 1700,
    moveSpeed: 6.0,
    respawnMs: 7500,
    primaryColor: '#65a30d',
    accentColor: '#d9f99d',
    scale: 0.95,
  },
  wolf: {
    id: 'wolf',
    name: 'Lobo de Ki',
    archetype: 'wolf',
    maxHp: 580,
    attack: 48,
    defense: 24,
    powerReward: 20,
    potentialReward: 1,
    zeniMin: 65,
    zeniMax: 120,
    aggroRadius: 17,
    attackRange: 3.6,
    attackCooldownMs: 1480,
    moveSpeed: 7.6,
    respawnMs: 8000,
    primaryColor: '#475569',
    accentColor: '#38bdf8',
    scale: 1.05,
  },
  ogre: {
    id: 'ogre',
    name: 'Ogro de Hierro',
    archetype: 'ogre',
    maxHp: 1180,
    attack: 78,
    defense: 42,
    powerReward: 36,
    potentialReward: 2,
    zeniMin: 120,
    zeniMax: 210,
    aggroRadius: 18,
    attackRange: 4.1,
    attackCooldownMs: 2000,
    moveSpeed: 5.4,
    respawnMs: 9500,
    primaryColor: '#9a3412',
    accentColor: '#fbbf24',
    scale: 1.38,
  },
  bandit: {
    id: 'bandit',
    name: 'Bandido Red Ribbon',
    archetype: 'bandit',
    maxHp: 920,
    attack: 72,
    defense: 34,
    powerReward: 32,
    potentialReward: 2,
    zeniMin: 110,
    zeniMax: 195,
    aggroRadius: 20,
    attackRange: 10.5,
    attackCooldownMs: 1800,
    moveSpeed: 6.6,
    respawnMs: 9000,
    primaryColor: '#dc2626',
    accentColor: '#1e293b',
    scale: 1.08,
  },
  soldier: {
    id: 'soldier',
    name: 'Soldado de Freezer',
    archetype: 'soldier',
    maxHp: 2050,
    attack: 118,
    defense: 64,
    powerReward: 62,
    potentialReward: 3,
    zeniMin: 220,
    zeniMax: 360,
    aggroRadius: 22,
    attackRange: 12,
    attackCooldownMs: 1650,
    moveSpeed: 7.4,
    respawnMs: 11000,
    primaryColor: '#6d28d9',
    accentColor: '#f8fafc',
    scale: 1.15,
  },
  elite: {
    id: 'elite',
    name: 'Élite Namekiano',
    archetype: 'elite',
    maxHp: 2900,
    attack: 145,
    defense: 82,
    powerReward: 92,
    potentialReward: 4,
    zeniMin: 300,
    zeniMax: 520,
    aggroRadius: 24,
    attackRange: 4.5,
    attackCooldownMs: 1550,
    moveSpeed: 8.0,
    respawnMs: 13000,
    primaryColor: '#ec4899',
    accentColor: '#fde047',
    scale: 1.32,
  },
  boss: {
    id: 'boss',
    name: 'Príncipe Guerrero',
    archetype: 'boss',
    maxHp: 7200,
    attack: 205,
    defense: 108,
    powerReward: 260,
    potentialReward: 8,
    zeniMin: 800,
    zeniMax: 1400,
    aggroRadius: 28,
    attackRange: 13,
    attackCooldownMs: 1420,
    moveSpeed: 8.8,
    respawnMs: 22000,
    primaryColor: '#1d4ed8',
    accentColor: '#fbbf24',
    scale: 1.55,
  },
  broly_base: {
    id: 'broly_base',
    name: 'Broly (Base)',
    archetype: 'boss',
    maxHp: 7800,
    attack: 185,
    defense: 82,
    powerReward: 380,
    potentialReward: 10,
    zeniMin: 1800,
    zeniMax: 3200,
    aggroRadius: 28,
    attackRange: 12.5,
    attackCooldownMs: 1450,
    moveSpeed: 8.8,
    respawnMs: 999_999_999,
    primaryColor: '#1f2937',
    accentColor: '#22c55e',
    scale: 1.72,
  },
  super_broly: {
    id: 'super_broly',
    name: 'Super Broly',
    archetype: 'boss',
    maxHp: 20500,
    attack: 310,
    defense: 138,
    powerReward: 680,
    potentialReward: 20,
    zeniMin: 4500,
    zeniMax: 8500,
    aggroRadius: 34,
    attackRange: 15,
    attackCooldownMs: 1280,
    moveSpeed: 10.0,
    respawnMs: 999999999,
    primaryColor: '#16a34a',
    accentColor: '#fde047',
    scale: 2.05,
    isSuperBoss: true,
  },
  super_broly_ssj: {
    id: 'super_broly_ssj',
    name: 'Broly Super Saiyajin',
    archetype: 'boss',
    maxHp: 12500,
    attack: 235,
    defense: 102,
    powerReward: 580,
    potentialReward: 16,
    zeniMin: 3200,
    zeniMax: 5800,
    aggroRadius: 30,
    attackRange: 14,
    attackCooldownMs: 1380,
    moveSpeed: 9.4,
    respawnMs: 999_999_999,
    primaryColor: '#16a34a',
    accentColor: '#fde047',
    scale: 2.05,
  },
  super_cooler: {
    id: 'super_cooler',
    name: 'Cooler Forma Final',
    archetype: 'boss',
    maxHp: 19000,
    attack: 295,
    defense: 148,
    powerReward: 620,
    potentialReward: 18,
    zeniMin: 4000,
    zeniMax: 7800,
    aggroRadius: 32,
    attackRange: 16,
    attackCooldownMs: 1320,
    moveSpeed: 9.6,
    respawnMs: 999999999,
    primaryColor: '#6d28d9',
    accentColor: '#f8fafc',
    scale: 1.9,
    isSuperBoss: true,
  },
  cell_perfecto: {
    id: 'cell_perfecto',
    name: 'Cell Perfecto',
    archetype: 'boss',
    maxHp: 20000,
    attack: 305,
    defense: 152,
    powerReward: 660,
    potentialReward: 19,
    zeniMin: 4200,
    zeniMax: 8200,
    aggroRadius: 33,
    attackRange: 15,
    attackCooldownMs: 1250,
    moveSpeed: 9.8,
    respawnMs: 999999999,
    primaryColor: '#047857',
    accentColor: '#84cc16',
    scale: 1.88,
    isSuperBoss: true,
  },
  majin_buu: {
    id: 'majin_buu',
    name: 'Majin Buu',
    archetype: 'boss',
    maxHp: 22500,
    attack: 290,
    defense: 132,
    powerReward: 720,
    potentialReward: 21,
    zeniMin: 5000,
    zeniMax: 9200,
    aggroRadius: 34,
    attackRange: 15,
    attackCooldownMs: 1380,
    moveSpeed: 9.4,
    respawnMs: 999999999,
    primaryColor: '#ec4899',
    accentColor: '#fef08a',
    scale: 1.92,
    isSuperBoss: true,
  },
  cell_jr: {
    id: 'cell_jr',
    name: 'Cell Jr.',
    archetype: 'elite',
    maxHp: 4800,
    attack: 185,
    defense: 95,
    powerReward: 210,
    potentialReward: 8,
    zeniMin: 480,
    zeniMax: 860,
    aggroRadius: 30,
    attackRange: 10,
    attackCooldownMs: 1450,
    moveSpeed: 9.2,
    respawnMs: 13_000,
    primaryColor: '#0284c7',
    accentColor: '#38bdf8',
    scale: 1.05,
  },
  androide_18_mob: {
    id: 'androide_18_mob',
    name: 'Bio-Androide',
    archetype: 'elite',
    maxHp: 7200,
    attack: 225,
    defense: 118,
    powerReward: 340,
    potentialReward: 11,
    zeniMin: 780,
    zeniMax: 1380,
    aggroRadius: 32,
    attackRange: 11,
    attackCooldownMs: 1400,
    moveSpeed: 9.4,
    respawnMs: 15_000,
    primaryColor: '#475569',
    accentColor: '#f43f5e',
    scale: 1.18,
  },
  majin_guard: {
    id: 'majin_guard',
    name: 'Guerrero Majin',
    archetype: 'elite',
    maxHp: 11500,
    attack: 275,
    defense: 142,
    powerReward: 560,
    potentialReward: 16,
    zeniMin: 1200,
    zeniMax: 2100,
    aggroRadius: 33,
    attackRange: 11,
    attackCooldownMs: 1380,
    moveSpeed: 9.5,
    respawnMs: 16_000,
    primaryColor: '#9333ea',
    accentColor: '#f472b6',
    scale: 1.32,
  },
  dabura_minion: {
    id: 'dabura_minion',
    name: 'Demonio Élite',
    archetype: 'elite',
    maxHp: 16500,
    attack: 340,
    defense: 168,
    powerReward: 880,
    potentialReward: 22,
    zeniMin: 1850,
    zeniMax: 3200,
    aggroRadius: 34,
    attackRange: 12,
    attackCooldownMs: 1350,
    moveSpeed: 9.6,
    respawnMs: 18_000,
    primaryColor: '#991b1b',
    accentColor: '#fbbf24',
    scale: 1.4,
  },
  dios_aprendiz: {
    id: 'dios_aprendiz',
    name: 'Aprendiz Celestial',
    archetype: 'elite',
    maxHp: 26000,
    attack: 430,
    defense: 205,
    powerReward: 1450,
    potentialReward: 30,
    zeniMin: 2900,
    zeniMax: 5200,
    aggroRadius: 35,
    attackRange: 13,
    attackCooldownMs: 1300,
    moveSpeed: 10.0,
    respawnMs: 18_000,
    primaryColor: '#6d28d9',
    accentColor: '#e879f9',
    scale: 1.48,
  },
  titan_destruccion: {
    id: 'titan_destruccion',
    name: 'Titán de Destrucción',
    archetype: 'boss',
    maxHp: 42000,
    attack: 560,
    defense: 255,
    powerReward: 2800,
    potentialReward: 48,
    zeniMin: 6800,
    zeniMax: 12500,
    aggroRadius: 38,
    attackRange: 15,
    attackCooldownMs: 1420,
    moveSpeed: 9.8,
    respawnMs: 42_000,
    primaryColor: '#4c1d95',
    accentColor: '#facc15',
    scale: 1.95,
  },
  rr_comandante_rojo: {
    id: 'rr_comandante_rojo',
    name: 'Comandante Rojo',
    archetype: 'boss',
    maxHp: 5800,
    attack: 175,
    defense: 92,
    powerReward: 320,
    potentialReward: 10,
    zeniMin: 950,
    zeniMax: 1650,
    aggroRadius: 30,
    attackRange: 13,
    attackCooldownMs: 1480,
    moveSpeed: 7.8,
    respawnMs: 999_999_999,
    primaryColor: '#b91c1c',
    accentColor: '#facc15',
    scale: 1.52,
  },
  rr_general_blue: {
    id: 'rr_general_blue',
    name: 'General Blue',
    archetype: 'boss',
    maxHp: 7400,
    attack: 210,
    defense: 112,
    powerReward: 420,
    potentialReward: 12,
    zeniMin: 1250,
    zeniMax: 2150,
    aggroRadius: 32,
    attackRange: 13,
    attackCooldownMs: 1380,
    moveSpeed: 8.6,
    respawnMs: 999_999_999,
    primaryColor: '#2563eb',
    accentColor: '#facc15',
    scale: 1.58,
  },
  rr_tao_pai_pai: {
    id: 'rr_tao_pai_pai',
    name: 'Tao Pai Pai',
    archetype: 'boss',
    maxHp: 9400,
    attack: 255,
    defense: 128,
    powerReward: 560,
    potentialReward: 15,
    zeniMin: 1650,
    zeniMax: 2800,
    aggroRadius: 34,
    attackRange: 14,
    attackCooldownMs: 1280,
    moveSpeed: 9.8,
    respawnMs: 999_999_999,
    primaryColor: '#db2777',
    accentColor: '#0f172a',
    scale: 1.62,
  },
  rr_androide_16: {
    id: 'rr_androide_16',
    name: 'Androide 16',
    archetype: 'boss',
    maxHp: 13200,
    attack: 295,
    defense: 162,
    powerReward: 780,
    potentialReward: 19,
    zeniMin: 2400,
    zeniMax: 4100,
    aggroRadius: 35,
    attackRange: 15,
    attackCooldownMs: 1400,
    moveSpeed: 8.4,
    respawnMs: 999_999_999,
    primaryColor: '#15803d',
    accentColor: '#ea580c',
    scale: 1.88,
  },
  // --- Guardián de la Habitación del Tiempo (Prueba invocada con Kaiosama) ---
  boss_mr_popo: {
    id: 'boss_mr_popo',
    name: 'Mr. Popo',
    archetype: 'boss',
    maxHp: 3800,
    attack: 120,
    defense: 44,
    powerReward: 260,
    potentialReward: 10,
    zeniMin: 800,
    zeniMax: 1400,
    aggroRadius: 24,
    attackRange: 10.5,
    attackCooldownMs: 1380,
    moveSpeed: 8.4,
    respawnMs: 999_999_999,
    primaryColor: '#111827',
    accentColor: '#dc2626',
    scale: 1.48,
  },
  // --- 9 Jefes Permanentes de Historia / Misiones (Respawn 40s · Patrulla · Alerta de Diálogo) ---
  boss_rey_ox: {
    id: 'boss_rey_ox',
    name: 'Rey Ox',
    archetype: 'boss',
    maxHp: 1950,
    attack: 82,
    defense: 36,
    powerReward: 140,
    potentialReward: 6,
    zeniMin: 600,
    zeniMax: 1100,
    aggroRadius: 14,
    attackRange: 10,
    attackCooldownMs: 1550,
    moveSpeed: 7.4,
    respawnMs: 40_000,
    primaryColor: '#7f1d1d',
    accentColor: '#f59e0b',
    scale: 1.78,
  },
  boss_tao_pai_pai: {
    id: 'boss_tao_pai_pai',
    name: 'Tao Pai Pai',
    archetype: 'boss',
    maxHp: 3200,
    attack: 115,
    defense: 48,
    powerReward: 210,
    potentialReward: 8,
    zeniMin: 900,
    zeniMax: 1600,
    aggroRadius: 14,
    attackRange: 11,
    attackCooldownMs: 1480,
    moveSpeed: 8.2,
    respawnMs: 40_000,
    primaryColor: '#db2777',
    accentColor: '#0f172a',
    scale: 1.56,
  },
  boss_raditz: {
    id: 'boss_raditz',
    name: 'Raditz',
    archetype: 'boss',
    maxHp: 5400,
    attack: 162,
    defense: 66,
    powerReward: 340,
    potentialReward: 11,
    zeniMin: 1500,
    zeniMax: 2600,
    aggroRadius: 14,
    attackRange: 12,
    attackCooldownMs: 1420,
    moveSpeed: 8.8,
    respawnMs: 40_000,
    primaryColor: '#1e293b',
    accentColor: '#facc15',
    scale: 1.66,
  },
  boss_dodoria: {
    id: 'boss_dodoria',
    name: 'Dodoria',
    archetype: 'boss',
    maxHp: 7600,
    attack: 205,
    defense: 82,
    powerReward: 460,
    potentialReward: 13,
    zeniMin: 2100,
    zeniMax: 3400,
    aggroRadius: 14,
    attackRange: 12,
    attackCooldownMs: 1460,
    moveSpeed: 8.0,
    respawnMs: 40_000,
    primaryColor: '#ec4899',
    accentColor: '#7e22ce',
    scale: 1.76,
  },
  boss_zarbon: {
    id: 'boss_zarbon',
    name: 'Zarbon',
    archetype: 'boss',
    maxHp: 9200,
    attack: 235,
    defense: 96,
    powerReward: 560,
    potentialReward: 15,
    zeniMin: 2700,
    zeniMax: 4300,
    aggroRadius: 14,
    attackRange: 13,
    attackCooldownMs: 1380,
    moveSpeed: 8.9,
    respawnMs: 40_000,
    primaryColor: '#0d9488',
    accentColor: '#fde047',
    scale: 1.68,
  },
  boss_freezer: {
    id: 'boss_freezer',
    name: 'Freezer',
    archetype: 'boss',
    maxHp: 13200,
    attack: 292,
    defense: 118,
    powerReward: 880,
    potentialReward: 20,
    zeniMin: 4200,
    zeniMax: 6800,
    aggroRadius: 14,
    attackRange: 14,
    attackCooldownMs: 1320,
    moveSpeed: 9.4,
    respawnMs: 40_000,
    primaryColor: '#f8fafc',
    accentColor: '#7e22ce',
    scale: 1.72,
  },
  boss_ginyu: {
    id: 'boss_ginyu',
    name: 'Fuerzas Especiales Ginyu',
    archetype: 'boss',
    maxHp: 15200,
    attack: 320,
    defense: 130,
    powerReward: 980,
    potentialReward: 22,
    zeniMin: 5000,
    zeniMax: 7800,
    aggroRadius: 14,
    attackRange: 13,
    attackCooldownMs: 1340,
    moveSpeed: 9.1,
    respawnMs: 40_000,
    primaryColor: '#9333ea',
    accentColor: '#facc15',
    scale: 1.74,
  },
  boss_androides: {
    id: 'boss_androides',
    name: 'Androide 17 y 18',
    archetype: 'boss',
    maxHp: 17800,
    attack: 358,
    defense: 142,
    powerReward: 1180,
    potentialReward: 24,
    zeniMin: 6000,
    zeniMax: 9200,
    aggroRadius: 14,
    attackRange: 14,
    attackCooldownMs: 1300,
    moveSpeed: 9.6,
    respawnMs: 40_000,
    primaryColor: '#1d4ed8',
    accentColor: '#38bdf8',
    scale: 1.66,
  },
  boss_cell: {
    id: 'boss_cell',
    name: 'Cell Perfecto',
    archetype: 'boss',
    maxHp: 23000,
    attack: 412,
    defense: 165,
    powerReward: 1680,
    potentialReward: 30,
    zeniMin: 8500,
    zeniMax: 13500,
    aggroRadius: 14,
    attackRange: 15,
    attackCooldownMs: 1280,
    moveSpeed: 9.8,
    respawnMs: 40_000,
    primaryColor: '#15803d',
    accentColor: '#a855f7',
    scale: 1.92,
  },
};

export interface PowerLimitTierConfig {
  tier: number;
  maxPL: number;
  costZeni: number;
  costStones: number;
  costGems: number;
  label: string;
}

export const POWER_LIMIT_TIERS: PowerLimitTierConfig[] = [
  { tier: 0, maxPL: 5_000, costZeni: 0, costStones: 0, costGems: 0, label: 'Límite Inicial' },
  { tier: 1, maxPL: 15_000, costZeni: 12_000, costStones: 2, costGems: 5, label: 'Potencial Despierto I' },
  { tier: 2, maxPL: 40_000, costZeni: 35_000, costStones: 5, costGems: 12, label: 'Potencial Despierto II' },
  { tier: 3, maxPL: 100_000, costZeni: 90_000, costStones: 10, costGems: 25, label: 'Ruptura Galáctica' },
  { tier: 4, maxPL: 250_000, costZeni: 220_000, costStones: 18, costGems: 45, label: 'Ruptura Suprema' },
  { tier: 5, maxPL: 600_000, costZeni: 500_000, costStones: 30, costGems: 75, label: 'Aura Divina' },
  { tier: 6, maxPL: 2_000_000, costZeni: 1_200_000, costStones: 50, costGems: 120, label: 'Límite Multiversal I' },
  { tier: 7, maxPL: 20_000_000, costZeni: 3_000_000, costStones: 80, costGems: 180, label: 'Límite Multiversal II' },
  { tier: 8, maxPL: 200_000_000, costZeni: 8_000_000, costStones: 120, costGems: 260, label: 'Dominio Celestial' },
  { tier: 9, maxPL: 2_000_000_000, costZeni: 20_000_000, costStones: 180, costGems: 380, label: 'Dios del Universo' },
];

export function getPowerLimitForTier(tier?: number): number {
  const idx = Math.max(0, Math.min(POWER_LIMIT_TIERS.length - 1, Math.round(tier ?? 0)));
  return POWER_LIMIT_TIERS[idx].maxPL;
}

export const WORLD_EVENT_CONSTANTS = {
  FIRST_EVENT_DELAY_MS: 20_000, // 20s after server boot
  INTERVAL_BETWEEN_EVENTS_MS: 90_000, // 1.5 min cooldown between events
  EVENT_DURATION_MS: 180_000, // 3 min active duration
  KI_STORM_MULT: 1.45, // +45% PL & XP
  ZENI_FEVER_MULT: 2.0, // x2 Zeni
  DRAGON_RESONANCE_SHARD_PCT: 8, // +8% extra fragment drop
  INVASION_COUNT: 5,
} as const;

export const SUPER_BOSS_IDS = [
  'super_cooler',
  'cell_perfecto',
  'majin_buu',
] as const;

export const BROLY_EVENT_CONSTANTS = {
  SPAWN_INTERVAL_MS: 40 * 60_000, // Aparece cada 40 minutos (no permanente)
  ZONE_ID: 'planeta_namek' as ZoneId,
  SPAWN_POS: { x: 0, y: 0, z: -30 },
};

export const SUPER_BOSS_CONSTANTS = {
  FIRST_SPAWN_DELAY_MS: 45_000,
  SPAWN_INTERVAL_MS: 15 * 60_000,
  IDLE_REGEN_DELAY_MS: 30_000,
  IDLE_REGEN_PCT_PER_SEC: 0.04,
  LOOT_PROTECT_MS: 15_000,
  AOE_COOLDOWN_MS: 4_200,
};

export const ZONE_ORDER: ZoneId[] = [
  'pueblo_aru',
  'montana_paozu',
  'planeta_namek',
  'planeta_yardrat',
  'yermo_guerreros',
  'planeta_kaio',
  'mundo_androide',
  'reino_supremo',
  'planeta_bills',
];

export const ZONE_PROGRESSION_SCALE: Record<ZoneId, { statMult: number; sizeMult: number }> = {
  pueblo_aru: { statMult: 1.0, sizeMult: 1.0 },
  montana_paozu: { statMult: 1.18, sizeMult: 1.08 },
  planeta_namek: { statMult: 1.38, sizeMult: 1.16 },
  planeta_yardrat: { statMult: 1.58, sizeMult: 1.24 },
  yermo_guerreros: { statMult: 1.82, sizeMult: 1.32 },
  planeta_kaio: { statMult: 2.05, sizeMult: 1.38 },
  mundo_androide: { statMult: 2.25, sizeMult: 1.44 },
  reino_supremo: { statMult: 2.45, sizeMult: 1.49 },
  planeta_bills: { statMult: 2.65, sizeMult: 1.54 },
  excursion_dimensional: { statMult: 1.0, sizeMult: 1.0 },
  cuartel_patrulla_roja: { statMult: 1.0, sizeMult: 1.0 },
  habitacion_tiempo: { statMult: 1.0, sizeMult: 1.0 },
  raid_futuro: { statMult: 1.0, sizeMult: 1.0 },
};

export const ZONES: Record<ZoneId, ZoneConfig> = {
  pueblo_aru: {
    id: 'pueblo_aru',
    name: 'Pueblo Aru',
    planet: 'Tierra',
    requiredPL: 0,
    travelCostZeni: 0,
    radius: 78,
    spawnPoint: { x: 0, y: 0, z: 14 },
    spaceshipPos: { x: 11, y: 0, z: 11 },
    altarPos: { x: -12, y: 0, z: 16 },
    skyTop: '#2563eb',
    skyHorizon: '#bae6fd',
    fogColor: '#a8dcf8',
    fogDensity: 0.0052,
    groundPrimary: '#4d9b42',
    groundSecondary: '#c6a569',
    waterColor: '#0284c7',
    sunColor: '#fff6d8',
    sunIntensity: 2.3,
    hemiSky: '#93c5fd',
    hemiGround: '#547338',
    treeStyle: 'earth',
    npc: {
      id: 'maestro_roshi',
      name: 'Maestro Roshi',
      title: 'Sabio de la Tortuga',
      position: { x: -8, y: 0, z: 5 },
      robeColor: '#ea580c',
      accentColor: '#fef3c7',
      greeting:
        '¡Bienvenido, joven guerrero! Entrena tu Ki y derrota a los Saibaman del valle.',
    },
    portals: [],
    mobSpawns: [
      { templateId: 'saibaman', position: { x: 14, y: 0, z: -12 } },
      { templateId: 'saibaman', position: { x: -16, y: 0, z: -18 } },
      { templateId: 'saibaman', position: { x: 24, y: 0, z: -26 } },
      { templateId: 'saibaman', position: { x: -26, y: 0, z: -30 } },
      { templateId: 'wolf', position: { x: 10, y: 0, z: -38 } },
      { templateId: 'wolf', position: { x: -10, y: 0, z: -42 } },
    ],
  },
  montana_paozu: {
    id: 'montana_paozu',
    name: 'Montaña Paozu',
    planet: 'Tierra',
    requiredPL: 220,
    travelCostZeni: 0,
    radius: 82,
    spawnPoint: { x: 0, y: 0, z: 46 },
    spaceshipPos: { x: 11, y: 0, z: 40 },
    skyTop: '#1d4ed8',
    skyHorizon: '#fed7aa',
    fogColor: '#e2d2ba',
    fogDensity: 0.0056,
    groundPrimary: '#658b45',
    groundSecondary: '#9c7853',
    waterColor: '#0369a1',
    sunColor: '#ffe8bd',
    sunIntensity: 2.4,
    hemiSky: '#bfdbfe',
    hemiGround: '#6b533b',
    treeStyle: 'mountain',
    npc: {
      id: 'abuelo_gohan',
      name: 'Abuelo Gohan',
      title: 'Guardián de la Montaña',
      position: { x: -10, y: 0, z: 34 },
      robeColor: '#0f766e',
      accentColor: '#fde68a',
      greeting:
        'Los bandidos Red Ribbon invaden Paozu. Desbloquea tu transformación al llegar a 300 de Poder.',
    },
    portals: [],
    mobSpawns: [
      { templateId: 'bandit', position: { x: 16, y: 0, z: 12 } },
      { templateId: 'bandit', position: { x: -18, y: 0, z: 6 } },
      { templateId: 'ogre', position: { x: 0, y: 0, z: -12 } },
      { templateId: 'ogre', position: { x: 24, y: 0, z: -26 } },
      { templateId: 'bandit', position: { x: -24, y: 0, z: -28 } },
      { templateId: 'ogre', position: { x: 0, y: 0, z: -40 } },
    ],
  },
  planeta_namek: {
    id: 'planeta_namek',
    name: 'Planeta Namek',
    planet: 'Namekusei',
    requiredPL: 700,
    travelCostZeni: 250,
    radius: 86,
    spawnPoint: { x: 0, y: 0, z: 48 },
    spaceshipPos: { x: 12, y: 0, z: 42 },
    skyTop: '#0e7490',
    skyHorizon: '#6ee7b7',
    fogColor: '#5ec9b0',
    fogDensity: 0.0052,
    groundPrimary: '#16a34a',
    groundSecondary: '#0f766e',
    waterColor: '#059669',
    sunColor: '#e0f2fe',
    sunIntensity: 2.25,
    hemiSky: '#67e8f9',
    hemiGround: '#115e59',
    treeStyle: 'namek',
    npc: {
      id: 'gran_patriarca',
      name: 'El Gran Patriarca',
      title: 'Despertar del Límite de Poder',
      position: { x: -11, y: 0, z: 36 },
      robeColor: '#f8fafc',
      accentColor: '#7c3aed',
      greeting:
        'Puedo despertar tu potencial oculto y romper tu límite de poder a cambio de una ofrenda de Zeni y Piedras ★.',
    },
    portals: [],
    mobSpawns: [
      { templateId: 'soldier', position: { x: 18, y: 0, z: 10 } },
      { templateId: 'soldier', position: { x: -20, y: 0, z: 4 } },
      { templateId: 'soldier', position: { x: 26, y: 0, z: -20 } },
      { templateId: 'elite', position: { x: -14, y: 0, z: -24 } },
      { templateId: 'elite', position: { x: 12, y: 0, z: -38 } },
      { templateId: 'soldier', position: { x: -26, y: 0, z: -40 } },
    ],
  },
  planeta_yardrat: {
    id: 'planeta_yardrat',
    name: 'Planeta Yardrat',
    planet: 'Yardrat',
    requiredPL: 1200,
    travelCostZeni: 600,
    radius: 82,
    spawnPoint: { x: 0, y: 0, z: 46 },
    spaceshipPos: { x: 11, y: 0, z: 39 },
    skyTop: '#4c1d95',
    skyHorizon: '#fde68a',
    fogColor: '#c4b5fd',
    fogDensity: 0.0054,
    groundPrimary: '#84cc16',
    groundSecondary: '#d97706',
    waterColor: '#7c3aed',
    sunColor: '#fef9c3',
    sunIntensity: 2.35,
    hemiSky: '#e9d5ff',
    hemiGround: '#4d7c0f',
    treeStyle: 'yardrat',
    npc: {
      id: 'maestro_pybara',
      name: 'Maestro Pybara',
      title: 'Anciano de Yardrat',
      position: { x: -10, y: 0, z: 35 },
      robeColor: '#be185d',
      accentColor: '#fde047',
      greeting:
        'Domina tu espíritu en Yardrat. Aquí entrenan quienes desean superar al Príncipe Guerrero.',
    },
    portals: [],
    mobSpawns: [
      { templateId: 'soldier', position: { x: 18, y: 0, z: 12 } },
      { templateId: 'elite', position: { x: -16, y: 0, z: 2 } },
      { templateId: 'elite', position: { x: 20, y: 0, z: -18 } },
      { templateId: 'elite', position: { x: -14, y: 0, z: -34 } },
      { templateId: 'soldier', position: { x: 6, y: 0, z: -40 } },
    ],
  },
  yermo_guerreros: {
    id: 'yermo_guerreros',
    name: 'Yermo de los Guerreros',
    planet: 'Planeta Roca',
    requiredPL: 1800,
    travelCostZeni: 1000,
    radius: 84,
    spawnPoint: { x: 0, y: 0, z: 46 },
    spaceshipPos: { x: 12, y: 0, z: 40 },
    skyTop: '#7c2d12',
    skyHorizon: '#fdba74',
    fogColor: '#d98a55',
    fogDensity: 0.0058,
    groundPrimary: '#b45309',
    groundSecondary: '#78350f',
    waterColor: '#ea580c',
    sunColor: '#ffedd5',
    sunIntensity: 2.55,
    hemiSky: '#fdba74',
    hemiGround: '#5c2d12',
    treeStyle: 'wasteland',
    npc: {
      id: 'maestro_kaiosama',
      name: 'Guardián del Torneo',
      title: 'Árbitro Élite',
      position: { x: -9, y: 0, z: 36 },
      robeColor: '#1e293b',
      accentColor: '#f59e0b',
      greeting:
        'Has llegado a la arena suprema. El Príncipe Guerrero espera tu desafío final.',
    },
    portals: [],
    mobSpawns: [
      { templateId: 'elite', position: { x: 18, y: 0, z: 4 } },
      { templateId: 'elite', position: { x: -18, y: 0, z: 0 } },
      { templateId: 'boss', position: { x: 0, y: 0, z: -26 } },
    ],
  },
  planeta_kaio: {
    id: 'planeta_kaio',
    name: 'Planeta de Kaiosama',
    planet: 'Otro Mundo',
    requiredPL: 3500,
    travelCostZeni: 2000,
    radius: 80,
    spawnPoint: { x: 0, y: 0, z: 46 },
    spaceshipPos: { x: 11, y: 0, z: 39 },
    skyTop: '#0369a1',
    skyHorizon: '#bae6fd',
    fogColor: '#a5f3fc',
    fogDensity: 0.0048,
    groundPrimary: '#22c55e',
    groundSecondary: '#84cc16',
    waterColor: '#0284c7',
    sunColor: '#e0f2fe',
    sunIntensity: 2.4,
    hemiSky: '#bae6fd',
    hemiGround: '#166534',
    treeStyle: 'earth',
    npc: {
      id: 'kaiosama_norte',
      name: 'Kaiosama del Norte',
      title: 'Maestro Celestial',
      position: { x: -10, y: 0, z: 35 },
      robeColor: '#0ea5e9',
      accentColor: '#fde047',
      greeting:
        '¡Aquí la gravedad es diez veces mayor! Si llegas a tu límite de poder, regresa con El Gran Patriarca en Namek.',
    },
    portals: [],
    mobSpawns: [
      { templateId: 'cell_jr', position: { x: 16, y: 0, z: 12 } },
      { templateId: 'cell_jr', position: { x: -16, y: 0, z: 6 } },
      { templateId: 'cell_jr', position: { x: 22, y: 0, z: -18 } },
      { templateId: 'cell_jr', position: { x: -20, y: 0, z: -26 } },
      { templateId: 'androide_18_mob', position: { x: 0, y: 0, z: -34 } },
    ],
  },
  mundo_androide: {
    id: 'mundo_androide',
    name: 'Ciudad en Ruinas',
    planet: 'Futuro Alterno',
    requiredPL: 8000,
    travelCostZeni: 4500,
    radius: 84,
    spawnPoint: { x: 0, y: 0, z: 46 },
    spaceshipPos: { x: 12, y: 0, z: 40 },
    skyTop: '#1e293b',
    skyHorizon: '#f43f5e',
    fogColor: '#475569',
    fogDensity: 0.0062,
    groundPrimary: '#334155',
    groundSecondary: '#1f2937',
    waterColor: '#475569',
    sunColor: '#fda4af',
    sunIntensity: 1.9,
    hemiSky: '#94a3b8',
    hemiGround: '#1e293b',
    treeStyle: 'wasteland',
    npc: {
      id: 'trunks_futuro',
      name: 'Trunks del Futuro',
      title: 'Viajero del Tiempo',
      position: { x: -10, y: 0, z: 35 },
      robeColor: '#1d4ed8',
      accentColor: '#cbd5e1',
      greeting:
        'Los androides y los guerreros Majin arrasan esta época. Entrena duro y rompe tus límites en Namek.',
    },
    portals: [],
    mobSpawns: [
      { templateId: 'androide_18_mob', position: { x: 18, y: 0, z: 10 } },
      { templateId: 'androide_18_mob', position: { x: -18, y: 0, z: 4 } },
      { templateId: 'majin_guard', position: { x: 22, y: 0, z: -18 } },
      { templateId: 'majin_guard', position: { x: -20, y: 0, z: -24 } },
      { templateId: 'androide_18_mob', position: { x: 4, y: 0, z: -38 } },
    ],
  },
  reino_supremo: {
    id: 'reino_supremo',
    name: 'Reino Kaioshin',
    planet: 'Planicie Sagrada',
    requiredPL: 22000,
    travelCostZeni: 12000,
    radius: 86,
    spawnPoint: { x: 0, y: 0, z: 46 },
    spaceshipPos: { x: 12, y: 0, z: 40 },
    skyTop: '#0f766e',
    skyHorizon: '#fef08a',
    fogColor: '#fde68a',
    fogDensity: 0.0046,
    groundPrimary: '#65a30d',
    groundSecondary: '#d97706',
    waterColor: '#0d9488',
    sunColor: '#fef9c3',
    sunIntensity: 2.5,
    hemiSky: '#fde68a',
    hemiGround: '#3f6212',
    treeStyle: 'yardrat',
    npc: {
      id: 'shin_kaioshin',
      name: 'Shin (Kaioshin)',
      title: 'Dios de la Creación',
      position: { x: -10, y: 0, z: 35 },
      robeColor: '#7e22ce',
      accentColor: '#fde047',
      greeting:
        'Pocos mortales pisan este santuario. Más allá aguarda el Planeta de Bills.',
    },
    portals: [],
    mobSpawns: [
      { templateId: 'majin_guard', position: { x: 18, y: 0, z: 10 } },
      { templateId: 'dabura_minion', position: { x: -18, y: 0, z: 6 } },
      { templateId: 'dabura_minion', position: { x: 24, y: 0, z: -18 } },
      { templateId: 'dabura_minion', position: { x: -22, y: 0, z: -26 } },
      { templateId: 'dios_aprendiz', position: { x: 0, y: 0, z: -38 } },
    ],
  },
  planeta_bills: {
    id: 'planeta_bills',
    name: 'Planeta de Bills',
    planet: 'Nebulosa Divina',
    requiredPL: 60000,
    travelCostZeni: 30000,
    radius: 88,
    spawnPoint: { x: 0, y: 0, z: 48 },
    spaceshipPos: { x: 12, y: 0, z: 42 },
    skyTop: '#2e1065',
    skyHorizon: '#e879f9',
    fogColor: '#581c87',
    fogDensity: 0.0052,
    groundPrimary: '#5b21b6',
    groundSecondary: '#312e81',
    waterColor: '#c026d3',
    sunColor: '#f5d0fe',
    sunIntensity: 2.3,
    hemiSky: '#d8b4fe',
    hemiGround: '#1e1b4b',
    treeStyle: 'yardrat',
    npc: {
      id: 'whis_angel',
      name: 'Whis',
      title: 'Ángel Guía del Universo 7',
      position: { x: -10, y: 0, z: 36 },
      robeColor: '#6b21a8',
      accentColor: '#38bdf8',
      greeting:
        'Has alcanzado el reino de la destrucción. Solo quienes rompen todos sus límites sobreviven aquí.',
    },
    portals: [],
    mobSpawns: [
      { templateId: 'dios_aprendiz', position: { x: 20, y: 0, z: 12 } },
      { templateId: 'dios_aprendiz', position: { x: -20, y: 0, z: 8 } },
      { templateId: 'dios_aprendiz', position: { x: 24, y: 0, z: -20 } },
      { templateId: 'dios_aprendiz', position: { x: -24, y: 0, z: -24 } },
      { templateId: 'titan_destruccion', position: { x: 0, y: 0, z: -36 } },
    ],
  },
  excursion_dimensional: {
    id: 'excursion_dimensional',
    name: 'Excursión Dimensional',
    planet: 'Grieta Cósmica',
    requiredPL: 0,
    travelCostZeni: 0,
    radius: 44,
    spawnPoint: { x: 0, y: 0, z: 18 },
    spaceshipPos: { x: 0, y: 0, z: 34 },
    skyTop: '#090418',
    skyHorizon: '#4c1d95',
    fogColor: '#1e1036',
    fogDensity: 0.0085,
    groundPrimary: '#1e1b2e',
    groundSecondary: '#312e81',
    waterColor: '#4c1d95',
    sunColor: '#f0abfc',
    sunIntensity: 1.5,
    hemiSky: '#a855f7',
    hemiGround: '#1e1b4b',
    treeStyle: 'wasteland',
    npc: {
      id: 'guardian_grieta',
      name: 'Guardián de la Grieta',
      title: 'Maestro de Excursiones',
      position: { x: 0, y: 0, z: 28 },
      robeColor: '#312e81',
      accentColor: '#facc15',
      greeting:
        'Cada fase trae enemigos más fuertes y botín de mayor rareza. Usa el botón de retirarte para asegurar tu recompensa.',
    },
    portals: [],
    mobSpawns: [],
  },
  cuartel_patrulla_roja: {
    id: 'cuartel_patrulla_roja',
    name: 'Cuartel Patrulla Roja',
    planet: 'Base Militar RR',
    requiredPL: 0,
    travelCostZeni: 0,
    radius: 44,
    spawnPoint: { x: 0, y: 0, z: 18 },
    spaceshipPos: { x: 0, y: 0, z: 34 },
    skyTop: '#16070a',
    skyHorizon: '#7f1d1d',
    fogColor: '#2a0b0e',
    fogDensity: 0.0082,
    groundPrimary: '#262930',
    groundSecondary: '#3f3f46',
    waterColor: '#7f1d1d',
    sunColor: '#fca5a5',
    sunIntensity: 1.65,
    hemiSky: '#f87171',
    hemiGround: '#18181b',
    treeStyle: 'wasteland',
    npc: {
      id: 'infiltrado_rr',
      name: 'Agente Infiltrado',
      title: 'Inteligencia Patrulla Roja',
      position: { x: 0, y: 0, z: 28 },
      robeColor: '#1f2937',
      accentColor: '#ef4444',
      greeting:
        'Esta fortaleza es más dura que la Excursión Dimensional. ¡Avanza fase tras fase para arrasar con Cristales Divinos y equipo de élite!',
    },
    portals: [],
    mobSpawns: [],
  },
  raid_futuro: {
    id: 'raid_futuro',
    name: 'Campo de Batalla del Futuro',
    planet: 'Línea Temporal Alterada',
    requiredPL: 0,
    travelCostZeni: 0,
    radius: 48,
    spawnPoint: { x: 0, y: 0, z: 22 },
    spaceshipPos: { x: 0, y: 0, z: 36 },
    skyTop: '#04091a',
    skyHorizon: '#1e3a8a',
    fogColor: '#0f172a',
    fogDensity: 0.0074,
    groundPrimary: '#1e293b',
    groundSecondary: '#334155',
    waterColor: '#0ea5e9',
    sunColor: '#bae6fd',
    sunIntensity: 1.75,
    hemiSky: '#38bdf8',
    hemiGround: '#0f172a',
    treeStyle: 'wasteland',
    npc: {
      id: 'trunks_futuro',
      name: 'Trunks del Futuro',
      title: 'Guardián del Tiempo',
      position: { x: 0, y: 0, z: 32 },
      robeColor: '#1d4ed8',
      accentColor: '#facc15',
      greeting:
        '¡Avanza por las 10 zonas de la grieta! Derrota a los mini-jefes y al jefe final para conseguir botín Angel y materiales divinos.',
    },
    portals: [],
    mobSpawns: [],
  },
  habitacion_tiempo: {
    id: 'habitacion_tiempo',
    name: 'Habitación del Tiempo',
    planet: 'Palacio de Kamisama',
    requiredPL: 0,
    travelCostZeni: 0,
    radius: 52,
    spawnPoint: { x: 0, y: 0, z: 6 },
    spaceshipPos: { x: 0, y: 0, z: 999 },
    skyTop: '#dbeafe',
    skyHorizon: '#f8fafc',
    fogColor: '#eef2f6',
    fogDensity: 0.0082,
    groundPrimary: '#f8fafc',
    groundSecondary: '#e2e8f0',
    waterColor: '#bae6fd',
    sunColor: '#ffffff',
    sunIntensity: 2.1,
    hemiSky: '#ffffff',
    hemiGround: '#cbd5e1',
    treeStyle: 'wasteland',
    npc: {
      id: 'mr_popo_ht',
      name: 'Mr. Popo',
      title: 'Guardián de la Habitación',
      position: { x: -5, y: 0, z: 12 },
      robeColor: '#1e1b4b',
      accentColor: '#facc15',
      greeting:
        'Un día afuera es un año aquí. Descansa y medita en paz: tu poder, potencial y Zeni crecerán solos.',
    },
    portals: [],
    mobSpawns: [],
  },
};

export const QUEST_CHAIN: QuestDefinition[] = [
  {
    id: 'q1_hablar_roshi',
    title: 'Saluda al Maestro Roshi',
    npcZoneId: 'pueblo_aru',
    npcName: 'Maestro Roshi',
    description: 'Acércate al Maestro Roshi en Pueblo Aru y pulsa E o haz clic en Hablar.',
    objectiveType: 'talk',
    targetCount: 1,
    targetZoneId: 'pueblo_aru',
    rewardPL: 85,
    rewardPotential: 4,
    rewardZeni: 150,
    rewardSenzu: 3,
    dialogueStart: '¡Demuestra tu espíritu marcial! Ven a saludarme antes de partir.',
    dialogueComplete: 'Excelente. Toma estas Semillas del Ermitaño y limpia el valle.',
  },
  {
    id: 'q2_derrotar_saibaman',
    title: 'Amenaza en Pueblo Aru',
    npcZoneId: 'pueblo_aru',
    npcName: 'Maestro Roshi',
    description: 'Derrota 4 enemigos en Pueblo Aru usando golpes (J) y ondas de Ki (K).',
    objectiveType: 'kill_any',
    targetCount: 4,
    targetZoneId: 'pueblo_aru',
    rewardPL: 180,
    rewardPotential: 6,
    rewardZeni: 320,
    rewardSenzu: 3,
    dialogueStart: 'Los Saibaman y Lobos de Ki invaden el campo. ¡Derrota a 4 de ellos!',
    dialogueComplete: '¡Tu poder crece rápido! Ya puedes cruzar el portal hacia Montaña Paozu.',
  },
  {
    id: 'q3_despertar_poder',
    title: 'Supera los 400 de Poder',
    npcZoneId: 'montana_paozu',
    npcName: 'Abuelo Gohan',
    description:
      'Entrena y gasta Puntos de Potencial hasta alcanzar 400 de Poder. Luego usa la tecla 5.',
    objectiveType: 'reach_pl',
    targetCount: 400,
    targetZoneId: 'montana_paozu',
    rewardPL: 260,
    rewardPotential: 8,
    rewardZeni: 480,
    rewardSenzu: 4,
    dialogueStart: 'Alcanza 400 de Nivel de Poder para dominar tu aura interior.',
    dialogueComplete: '¡Asombroso! Ahora estás listo para viajar al Planeta Namek.',
  },
  {
    id: 'q4_defensa_namek',
    title: 'Defiende el Planeta Namek',
    npcZoneId: 'planeta_namek',
    npcName: 'Anciano Moori',
    description: 'Derrota 5 invasores en el Planeta Namek.',
    objectiveType: 'kill_any',
    targetCount: 5,
    targetZoneId: 'planeta_namek',
    rewardPL: 620,
    rewardPotential: 12,
    rewardZeni: 950,
    rewardSenzu: 5,
    dialogueStart: 'Los soldados de Freezer se acercan. ¡Derrota a 5 invasores!',
    dialogueComplete: 'Namek te agradece eternamente. ¡El portal a Yardrat está abierto!',
  },
  {
    id: 'q5_desafio_supremo',
    title: 'El Príncipe Guerrero',
    npcZoneId: 'yermo_guerreros',
    npcName: 'Guardián del Torneo',
    description: 'Derrota al Príncipe Guerrero en el Yermo de los Guerreros.',
    objectiveType: 'kill_boss',
    targetCount: 1,
    targetZoneId: 'yermo_guerreros',
    rewardPL: 1500,
    rewardPotential: 20,
    rewardZeni: 2500,
    rewardSenzu: 8,
    dialogueStart: 'Demuestra quién es el guerrero más fuerte del universo.',
    dialogueComplete: '¡Victoria legendaria! Tu leyenda vivirá por siempre.',
  },
];

export const COMBAT_CONSTANTS = {
  MELEE_RANGE: 4.9,
  MELEE_COOLDOWN_MS: 0,
  MELEE_COMBO_FINISHER_COOLDOWN_MS: 1000,
  MELEE_COMBO_HITS: 3,
  MELEE_COMBO_RESET_MS: 1200,
  MELEE_COMBO_MULTIPLIERS: [1.0, 1.15, 1.55] as const,
  KI_BLAST_COST: 22,
  KI_BLAST_COOLDOWN_MS: 1150,
  KI_BLAST_RANGE: 32,
  KI_BLAST_MULTIPLIER: 1.15,
  CHARGE_COOLDOWN_MS: 1200,
  FLIGHT_COOLDOWN_MS: 1800,
  FLIGHT_KI_DRAIN_PER_SEC: 4.2,
  CHARGE_KI_PERCENT_PER_SEC: 0.24,
  CHARGE_HP_PERCENT_PER_SEC: 0.08,
  DASH_KI_COST: 12,
  LOOT_LIFETIME_MS: 60_000,
  LOOT_PICKUP_RANGE: 4.5,
  DRAGON_BALL_PICKUP_RANGE: 4.8,
  DRAGON_BALL_RESPAWN_MS: 40 * 60 * 1000, // 2 esferas aleatorias cada 40 min
  SHENLONG_DURATION_MS: 20_000,
  BOSS_TELEGRAPH_MS: 1500,
  PLAYER_RESPAWN_COOLDOWN_MS: 25_000,
  DISCIPLE_RESPAWN_COOLDOWN_MS: 60_000,
  MAX_CRIT_CHANCE: 75,
  SENZU_HEAL_PERCENT: 1.0, // Semilla del Ermitaño restaura 100% HP y KI
  SENZU_KI_PERCENT: 1.0,
  CAPSULE_KI_PERCENT: 0.8,
  STARTER_POWER_LEVEL: 100,
  STARTER_POTENTIAL_POINTS: 6,
  SUPER_MOB_RESPAWN_CHANCE: 0.025, // 2.5% de probabilidad de reaparecer como Súper Mob (x2 stats)
};

/**
 * Deterministic terrain height helper shared conceptually across world generation.
 * Keeps center clear for spawns, NPCs and village landmarks, with gentle outer hills.
 */
export function getGroundHeight(x: number, z: number, zoneId: ZoneId): number {
  const distSq = x * x + z * z;
  const centerBlend = Math.min(1, Math.max(0, (Math.sqrt(distSq) - 18) / 36));
  if (zoneId === 'planeta_namek') {
    const wave =
      Math.sin(x * 0.06) * Math.cos(z * 0.055) * 1.45 +
      Math.sin(x * 0.12 + z * 0.09) * 0.45;
    return Math.max(-0.2, wave * centerBlend);
  }
  if (zoneId === 'planeta_yardrat') {
    const terrace =
      Math.sin(x * 0.055) * Math.sin(z * 0.05) * 1.7 +
      Math.cos(x * 0.09 - z * 0.08) * 0.4;
    return Math.max(0, terrace * centerBlend);
  }
  if (zoneId === 'montana_paozu') {
    const ridge =
      Math.sin(x * 0.055) * Math.cos(z * 0.05) * 2.2 +
      Math.cos(x * 0.1 + 1.2) * 0.55;
    return Math.max(0, ridge * centerBlend);
  }
  if (
    zoneId === 'excursion_dimensional' ||
    zoneId === 'cuartel_patrulla_roja' ||
    zoneId === 'habitacion_tiempo'
  ) {
    return 0;
  }
  if (zoneId === 'yermo_guerreros') {
    const mesa =
      Math.sin(x * 0.048) * Math.sin(z * 0.052) * 1.9 +
      Math.cos(x * 0.11 - z * 0.08) * 0.4;
    return Math.max(0, mesa * centerBlend);
  }
  if (zoneId === 'planeta_kaio') {
    const dome = Math.sin(x * 0.06) * Math.cos(z * 0.06) * 1.5;
    return Math.max(0, dome * centerBlend);
  }
  if (zoneId === 'mundo_androide') {
    const rubble = Math.sin(x * 0.08) * Math.sin(z * 0.08) * 1.1;
    return Math.max(0, rubble * centerBlend);
  }
  if (zoneId === 'reino_supremo') {
    const hill = Math.sin(x * 0.05) * Math.cos(z * 0.045) * 1.8;
    return Math.max(0, hill * centerBlend);
  }
  if (zoneId === 'planeta_bills') {
    const temple = Math.sin(x * 0.045) * Math.cos(z * 0.05) * 1.6;
    return Math.max(0, temple * centerBlend);
  }
  // pueblo_aru
  const gentle =
    Math.sin(x * 0.05) * Math.cos(z * 0.05) * 1.2 +
    Math.sin(x * 0.09 - z * 0.07) * 0.35;
  return Math.max(0, gentle * centerBlend);
}
