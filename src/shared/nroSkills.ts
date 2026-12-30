import type { RaceId, SkillSlot } from './types.ts';

export type NroSkillCategory =
  | 'melee'
  | 'beam'
  | 'aoe_stun'
  | 'buff'
  | 'ultimate_aoe'
  | 'shield'
  | 'bind'
  | 'precision'
  | 'secret_line'
  | 'heal'
  | 'barrage'
  | 'pierce_beam'
  | 'summon'
  | 'chocolate'
  | 'vortex'
  | 'aoe_orb'
  | 'regen_channel'
  | 'transform'
  | 'self_destruct'
  | 'party_buff';

export type NroVfxKind =
  | 'melee'
  | 'beam'
  | 'spiral_beam'
  | 'super_beam'
  | 'solar_flare'
  | 'kaioken'
  | 'genkidama'
  | 'shield'
  | 'bind'
  | 'dodonpa'
  | 'heal'
  | 'barrage'
  | 'egg_summon'
  | 'chocolate'
  | 'vortex'
  | 'atomic_orb'
  | 'regen'
  | 'transform'
  | 'self_destruct'
  | 'rage_whistle'
  | 'vegeta_barrage'
  | 'kienzan'
  | 'light_grenade'
  | 'tri_beam'
  | 'stretch_punch'
  | 'explosive_wave'
  | 'galick_beam'
  | 'masenko_beam'
  | 'big_bang';

export interface NroSkillDef {
  id: string;
  slot: SkillSlot;
  race: RaceId;
  name: string;
  nroName: string;
  shortDesc: string;
  category: NroSkillCategory;
  vfxKind: NroVfxKind;
  color: string;
  secondaryColor: string;
  range: number;
  aoeRadius?: number;
  castTimeSec: number;
  baseMultPct: number; // Lv 1 percentage (e.g., 150)
  perLvMultPct: number; // added per level above 1
  baseCooldownSec: number;
  minCooldownSec: number;
  kiCostFixed?: number;
  kiCostFixedPerLv?: number;
  kiCostPctMax?: number; // e.g., 0.12 = 12% MaxKi
  baseDurationSec?: number;
  perLvDurationSec?: number;
  bonusCritPct?: number;
  critMultiplierOverride?: number;
  ignoreDefRatio?: number; // 0.5 = 50%, 1.0 = 100%
  hitCount?: number;
  isSecret?: boolean;
  defaultUnlocked?: boolean;
}

export const SKILL_MAX_LEVEL = 7;

export const SKILL_LEVEL_SM_GATES: Record<number, number> = {
  1: 0,
  2: 15_000,
  3: 150_000,
  4: 1_500_000,
  5: 15_000_000,
  6: 150_000_000,
  7: 1_500_000_000,
};

// Tiempo de estudio en segundos al consumir un libro de habilidad (Nv.1 es instantáneo)
export const SKILL_LEARN_DURATION_SEC: Record<number, number> = {
  1: 0,
  2: 120, // 2 min
  3: 300, // 5 min
  4: 900, // 15 min
  5: 1800, // 30 min
  6: 3600, // 1 h
  7: 7200, // 2 h
};

// Costo base en cristales para saltar instantáneamente el aprendizaje de un libro
export const SKILL_LEARN_INSTANT_GEMS: Record<number, number> = {
  1: 0,
  2: 2,
  3: 4,
  4: 8,
  5: 15,
  6: 25,
  7: 40,
};

export function getSkillLearnDurationMs(targetLevel: number): number {
  const sec = SKILL_LEARN_DURATION_SEC[targetLevel] ?? 0;
  return Math.max(0, sec * 1000);
}

export function calcInstantLearnCrystalCost(targetLevel: number, remainingMs: number): number {
  if (targetLevel <= 1 || remainingMs <= 0) return 0;
  const baseGems = SKILL_LEARN_INSTANT_GEMS[targetLevel] ?? 2;
  const totalMs = Math.max(1000, getSkillLearnDurationMs(targetLevel));
  const ratio = Math.min(1, Math.max(0, remainingMs / totalMs));
  return Math.max(1, Math.ceil(baseGems * ratio));
}

export function formatStudyCountdown(remainingMs: number): string {
  const totalSec = Math.max(0, Math.ceil(remainingMs / 1000));
  if (totalSec <= 0) return '¡Listo!';
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) return `${h}h ${m.toString().padStart(2, '0')}m`;
  if (m > 0) return `${m}:${s.toString().padStart(2, '0')}`;
  return `${s}s`;
}

export const NRO_SKILLS_BY_RACE: Record<RaceId, NroSkillDef[]> = {
  terricola: [
    {
      id: 'ter_1_dragon',
      slot: 1,
      race: 'terricola',
      name: 'Golpe Dragón',
      nroName: 'Đấm Dragon',
      shortDesc: 'Puñetazo rápido imbuido en Ki dorado (100%–160%).',
      category: 'melee',
      vfxKind: 'melee',
      color: '#fbbf24',
      secondaryColor: '#fef08a',
      range: 5.8,
      castTimeSec: 0,
      baseMultPct: 100,
      perLvMultPct: 10,
      baseCooldownSec: 0.8,
      minCooldownSec: 0.62,
      kiCostFixed: 6,
      kiCostFixedPerLv: 1,
      defaultUnlocked: true,
    },
    {
      id: 'ter_2_kame',
      slot: 2,
      race: 'terricola',
      name: 'Kamehameha',
      nroName: 'Kamejoko',
      shortDesc: 'Rayo concentrado azul de alto daño (150%–300%).',
      category: 'beam',
      vfxKind: 'beam',
      color: '#0ea5e9',
      secondaryColor: '#e0f2fe',
      range: 34,
      castTimeSec: 0.5,
      baseMultPct: 150,
      perLvMultPct: 25,
      baseCooldownSec: 3.0,
      minCooldownSec: 2.3,
      kiCostFixed: 36,
      kiCostFixedPerLv: 6,
    },
    {
      id: 'ter_3_taiyoken',
      slot: 3,
      race: 'terricola',
      name: 'Destello Solar',
      nroName: 'Thái Dương Hạ San',
      shortDesc: 'Ciega y aturde a todos los enemigos cercanos (3s–7s).',
      category: 'aoe_stun',
      vfxKind: 'solar_flare',
      color: '#fef08a',
      secondaryColor: '#ffffff',
      range: 16,
      aoeRadius: 16,
      castTimeSec: 0,
      baseMultPct: 60,
      perLvMultPct: 10,
      baseCooldownSec: 25,
      minCooldownSec: 18,
      kiCostFixed: 48,
      kiCostFixedPerLv: 8,
      baseDurationSec: 3,
      perLvDurationSec: 0.67,
    },
    {
      id: 'ter_4_kaioken',
      slot: 4,
      race: 'terricola',
      name: 'Kaioken',
      nroName: 'Kaioken',
      shortDesc: 'Aura roja: +20% a +50% daño y velocidad; drena HP/Ki al golpear.',
      category: 'buff',
      vfxKind: 'kaioken',
      color: '#ef4444',
      secondaryColor: '#fca5a5',
      range: 0,
      castTimeSec: 0,
      baseMultPct: 20,
      perLvMultPct: 5,
      baseCooldownSec: 14,
      minCooldownSec: 10,
      kiCostPctMax: 0.08,
      baseDurationSec: 18,
      perLvDurationSec: 3,
    },
    {
      id: 'ter_5_genkidama',
      slot: 5,
      race: 'terricola',
      name: 'Kikoho (Tri-Rayo)',
      nroName: 'Tri-Rayo Definitivo',
      shortDesc: 'Rayo triangular devastador que inmoviliza al objetivo (consume Ki y 5% HP).',
      category: 'ultimate_aoe',
      vfxKind: 'tri_beam',
      color: '#f59e0b',
      secondaryColor: '#fef08a',
      range: 34,
      aoeRadius: 15,
      castTimeSec: 1.4,
      baseMultPct: 330,
      perLvMultPct: 52,
      baseCooldownSec: 36,
      minCooldownSec: 26,
      kiCostPctMax: 0.16,
      baseDurationSec: 2.5,
      perLvDurationSec: 0.35,
    },
    {
      id: 'ter_6_escudo',
      slot: 6,
      race: 'terricola',
      name: 'Escudo de Ki',
      nroName: 'Khiên Năng Lượng',
      shortDesc: 'Barrera esférica que absorbe el 100% del daño (5s–12s).',
      category: 'shield',
      vfxKind: 'shield',
      color: '#22d3ee',
      secondaryColor: '#a5f3fc',
      range: 0,
      castTimeSec: 0,
      baseMultPct: 100,
      perLvMultPct: 25,
      baseCooldownSec: 35,
      minCooldownSec: 27,
      kiCostPctMax: 0.12,
      baseDurationSec: 5,
      perLvDurationSec: 1.17,
    },
    {
      id: 'ter_7_mafuba',
      slot: 7,
      race: 'terricola',
      name: 'Contención (Trói)',
      nroName: 'Trói',
      shortDesc: 'Lazo de energía que inmoviliza un objetivo o Jefe (4s–8s).',
      category: 'bind',
      vfxKind: 'bind',
      color: '#f59e0b',
      secondaryColor: '#fde68a',
      range: 26,
      castTimeSec: 0,
      baseMultPct: 80,
      perLvMultPct: 15,
      baseCooldownSec: 30,
      minCooldownSec: 23,
      kiCostPctMax: 0.1,
      baseDurationSec: 4,
      perLvDurationSec: 0.67,
    },
    {
      id: 'ter_8_dodonpa',
      slot: 8,
      race: 'terricola',
      name: 'Kienzan (Disco Destructor)',
      nroName: 'Disco Cortante',
      shortDesc: 'Disco de Ki teledirigido: +45% crítico e ignora 60% DEF/escudos.',
      category: 'precision',
      vfxKind: 'kienzan',
      color: '#facc15',
      secondaryColor: '#ffffff',
      range: 36,
      castTimeSec: 0.35,
      baseMultPct: 185,
      perLvMultPct: 26,
      baseCooldownSec: 6.5,
      minCooldownSec: 4.8,
      kiCostFixed: 40,
      kiCostFixedPerLv: 6,
      bonusCritPct: 45,
      ignoreDefRatio: 0.6,
    },
    {
      id: 'ter_9_super_kame',
      slot: 9,
      race: 'terricola',
      name: 'Super Kamehameha',
      nroName: 'Skill 9 Secreto',
      shortDesc: 'Haz gigante eléctrico que atraviesa enemigos e ignora 50% DEF.',
      category: 'secret_line',
      vfxKind: 'super_beam',
      color: '#0284c7',
      secondaryColor: '#7dd3fc',
      range: 42,
      castTimeSec: 0.6,
      baseMultPct: 340,
      perLvMultPct: 55,
      baseCooldownSec: 40,
      minCooldownSec: 30,
      kiCostPctMax: 0.22,
      ignoreDefRatio: 0.5,
      isSecret: true,
    },
  ],

  namekiano: [
    {
      id: 'nam_1_demon',
      slot: 1,
      race: 'namekiano',
      name: 'Estiramiento de Brazos',
      nroName: 'Golpe Elástico Namek',
      shortDesc: 'Brazo extensible de rango medio que aturde brevemente y recupera +2% Ki.',
      category: 'melee',
      vfxKind: 'stretch_punch',
      color: '#22c55e',
      secondaryColor: '#c084fc',
      range: 14.5,
      castTimeSec: 0,
      baseMultPct: 105,
      perLvMultPct: 11,
      baseCooldownSec: 1.0,
      minCooldownSec: 0.72,
      kiCostFixed: 0,
      defaultUnlocked: true,
    },
    {
      id: 'nam_2_masenko',
      slot: 2,
      race: 'namekiano',
      name: 'Masenko',
      nroName: 'Masenko',
      shortDesc: 'Ráfaga veloz amarillo/verde lanzada desde la frente (145%–285%).',
      category: 'beam',
      vfxKind: 'masenko_beam',
      color: '#facc15',
      secondaryColor: '#4ade80',
      range: 34,
      castTimeSec: 0.25,
      baseMultPct: 145,
      perLvMultPct: 23,
      baseCooldownSec: 2.5,
      minCooldownSec: 1.9,
      kiCostFixed: 32,
      kiCostFixedPerLv: 5,
    },
    {
      id: 'nam_3_curacion',
      slot: 3,
      race: 'namekiano',
      name: 'Curación',
      nroName: 'Trị Thương',
      shortDesc: 'Restaura 20%–60% HP y Ki a ti y aliados cercanos; revive caídos.',
      category: 'heal',
      vfxKind: 'heal',
      color: '#4ade80',
      secondaryColor: '#bbf7d0',
      range: 18,
      aoeRadius: 18,
      castTimeSec: 0,
      baseMultPct: 20,
      perLvMultPct: 6.7,
      baseCooldownSec: 15,
      minCooldownSec: 11,
      kiCostPctMax: 0.14,
    },
    {
      id: 'nam_4_rafaga',
      slot: 4,
      race: 'namekiano',
      name: 'Granadas de Luz',
      nroName: 'Aliento Explosivo',
      shortDesc: '6 esferas de Ki verde rodean al objetivo y explotan al unísono.',
      category: 'barrage',
      vfxKind: 'light_grenade',
      color: '#10b981',
      secondaryColor: '#fef08a',
      range: 30,
      aoeRadius: 11,
      castTimeSec: 0.35,
      baseMultPct: 48,
      perLvMultPct: 7.5,
      baseCooldownSec: 4.5,
      minCooldownSec: 3.3,
      kiCostFixed: 44,
      kiCostFixedPerLv: 7,
      hitCount: 6,
    },
    {
      id: 'nam_5_makanko',
      slot: 5,
      race: 'namekiano',
      name: 'Makankosappo',
      nroName: 'Laze Espiral',
      shortDesc: 'Rayo espiral perforante que ignora el 100% de la defensa rival.',
      category: 'pierce_beam',
      vfxKind: 'spiral_beam',
      color: '#a855f7',
      secondaryColor: '#fde047',
      range: 38,
      castTimeSec: 1.5,
      baseMultPct: 260,
      perLvMultPct: 50,
      baseCooldownSec: 30,
      minCooldownSec: 23,
      kiCostPctMax: 0.16,
      ignoreDefRatio: 1.0,
    },
    {
      id: 'nam_6_huevo',
      slot: 6,
      race: 'namekiano',
      name: 'Poner Huevo',
      nroName: 'Đẻ Trứng',
      shortDesc: 'Invoca un guerrero Namekiano aliado durante 45s–90s.',
      category: 'summon',
      vfxKind: 'egg_summon',
      color: '#84cc16',
      secondaryColor: '#fef08a',
      range: 0,
      castTimeSec: 0.4,
      baseMultPct: 80,
      perLvMultPct: 18,
      baseCooldownSec: 40,
      minCooldownSec: 30,
      kiCostPctMax: 0.14,
      baseDurationSec: 45,
      perLvDurationSec: 7.5,
    },
    {
      id: 'nam_7_chocolate',
      slot: 7,
      race: 'namekiano',
      name: 'Transformar Chocolate',
      nroName: 'Biến Sôcôla',
      shortDesc: 'Convierte al enemigo en chocolate (5s–10s), inactivo y -30% DEF.',
      category: 'chocolate',
      vfxKind: 'chocolate',
      color: '#ec4899',
      secondaryColor: '#78350f',
      range: 26,
      castTimeSec: 0.2,
      baseMultPct: 40,
      perLvMultPct: 8,
      baseCooldownSec: 30,
      minCooldownSec: 22,
      kiCostPctMax: 0.1,
      baseDurationSec: 5,
      perLvDurationSec: 0.84,
    },
    {
      id: 'nam_8_escudo',
      slot: 8,
      race: 'namekiano',
      name: 'Escudo de Ki',
      nroName: 'Khiên Năng Lượng',
      shortDesc: 'Cúpula verde protectora que bloquea el 100% del daño (5s–12s).',
      category: 'shield',
      vfxKind: 'shield',
      color: '#22c55e',
      secondaryColor: '#86efac',
      range: 0,
      castTimeSec: 0,
      baseMultPct: 100,
      perLvMultPct: 25,
      baseCooldownSec: 35,
      minCooldownSec: 27,
      kiCostPctMax: 0.12,
      baseDurationSec: 5,
      perLvDurationSec: 1.17,
    },
    {
      id: 'nam_9_mafuba',
      slot: 9,
      race: 'namekiano',
      name: 'Ma Phong Ba',
      nroName: 'Onda Demoníaca',
      shortDesc: 'Torbellino espiral verde que sella y daña continuamente en área.',
      category: 'vortex',
      vfxKind: 'vortex',
      color: '#10b981',
      secondaryColor: '#d9f99d',
      range: 28,
      aoeRadius: 14,
      castTimeSec: 0.8,
      baseMultPct: 220,
      perLvMultPct: 40,
      baseCooldownSec: 38,
      minCooldownSec: 28,
      kiCostPctMax: 0.2,
      baseDurationSec: 4,
      perLvDurationSec: 0.67,
      isSecret: true,
    },
  ],

  saiyan: [
    {
      id: 'sai_1_galick',
      slot: 1,
      race: 'saiyan',
      name: 'Golpe Meteoro',
      nroName: 'Embestida Saiyajin',
      shortDesc: 'Embestida veloz con combo brutal y crítico 2.5× que lanza al enemigo.',
      category: 'melee',
      vfxKind: 'melee',
      color: '#c084fc',
      secondaryColor: '#f43f5e',
      range: 10.5,
      castTimeSec: 0,
      baseMultPct: 112,
      perLvMultPct: 12.5,
      baseCooldownSec: 0.85,
      minCooldownSec: 0.62,
      kiCostFixed: 8,
      kiCostFixedPerLv: 1,
      critMultiplierOverride: 2.5,
      defaultUnlocked: true,
    },
    {
      id: 'sai_2_atomico',
      slot: 2,
      race: 'saiyan',
      name: 'Ráfaga Galick',
      nroName: 'Cañón Galick',
      shortDesc: 'Haz de energía púrpura de alto impacto y empuje (155%–310%).',
      category: 'beam',
      vfxKind: 'galick_beam',
      color: '#a855f7',
      secondaryColor: '#f472b6',
      range: 34,
      aoeRadius: 9,
      castTimeSec: 0.45,
      baseMultPct: 155,
      perLvMultPct: 26,
      baseCooldownSec: 3.0,
      minCooldownSec: 2.3,
      kiCostFixed: 40,
      kiCostFixedPerLv: 6,
    },
    {
      id: 'sai_3_regeneracion',
      slot: 3,
      race: 'saiyan',
      name: 'Onda Explosiva',
      nroName: 'Explosión de Ki',
      shortDesc: 'Libera Ki alrededor para repeler y aturdir enemigos cercanos (1.5s–3.5s).',
      category: 'aoe_stun',
      vfxKind: 'explosive_wave',
      color: '#facc15',
      secondaryColor: '#f97316',
      range: 15,
      aoeRadius: 15,
      castTimeSec: 0,
      baseMultPct: 135,
      perLvMultPct: 22,
      baseCooldownSec: 16,
      minCooldownSec: 11,
      kiCostFixed: 38,
      kiCostFixedPerLv: 6,
      baseDurationSec: 1.5,
      perLvDurationSec: 0.34,
    },
    {
      id: 'sai_4_transformacion',
      slot: 4,
      race: 'saiyan',
      name: 'Super Saiyajin / Ozaru',
      nroName: 'Transformación Legendaria',
      shortDesc: 'Duplica HP (2×) y multiplica daño (1.2×–2.1×) por 60s–120s.',
      category: 'transform',
      vfxKind: 'transform',
      color: '#facc15',
      secondaryColor: '#fef08a',
      range: 0,
      castTimeSec: 0,
      baseMultPct: 120,
      perLvMultPct: 15,
      baseCooldownSec: 12,
      minCooldownSec: 8,
      kiCostPctMax: 0.1,
      baseDurationSec: 60,
      perLvDurationSec: 10,
    },
    {
      id: 'sai_5_autodestruccion',
      slot: 5,
      race: 'saiyan',
      name: 'Bomba Big Bang',
      nroName: 'Big Bang Definitiva',
      shortDesc: 'Esfera masiva de Ki con daño en área devastador y aturdimiento.',
      category: 'ultimate_aoe',
      vfxKind: 'big_bang',
      color: '#38bdf8',
      secondaryColor: '#fef08a',
      range: 34,
      aoeRadius: 18,
      castTimeSec: 1.35,
      baseMultPct: 340,
      perLvMultPct: 55,
      baseCooldownSec: 38,
      minCooldownSec: 28,
      kiCostPctMax: 0.2,
      baseDurationSec: 2.0,
      perLvDurationSec: 0.35,
    },
    {
      id: 'sai_6_silbato',
      slot: 6,
      race: 'saiyan',
      name: 'Silbato Furia',
      nroName: 'Huýt Sáo',
      shortDesc: 'Aumenta HP Máx y Daño de todo tu grupo (+20% a +50%).',
      category: 'party_buff',
      vfxKind: 'rage_whistle',
      color: '#fb7185',
      secondaryColor: '#fde047',
      range: 22,
      aoeRadius: 22,
      castTimeSec: 0,
      baseMultPct: 20,
      perLvMultPct: 5,
      baseCooldownSec: 35,
      minCooldownSec: 26,
      kiCostPctMax: 0.12,
      baseDurationSec: 25,
      perLvDurationSec: 3.3,
    },
    {
      id: 'sai_7_escudo',
      slot: 7,
      race: 'saiyan',
      name: 'Escudo de Ki',
      nroName: 'Khiên Năng Lượng',
      shortDesc: 'Barrera esférica que absorbe el 100% del daño (5s–12s).',
      category: 'shield',
      vfxKind: 'shield',
      color: '#f59e0b',
      secondaryColor: '#fef08a',
      range: 0,
      castTimeSec: 0,
      baseMultPct: 100,
      perLvMultPct: 25,
      baseCooldownSec: 35,
      minCooldownSec: 27,
      kiCostPctMax: 0.12,
      baseDurationSec: 5,
      perLvDurationSec: 1.17,
    },
    {
      id: 'sai_8_presion',
      slot: 8,
      race: 'saiyan',
      name: 'Presión de Ki (Trói)',
      nroName: 'Trói',
      shortDesc: 'Inmoviliza a un enemigo o Jefe con gravedad de Ki (4s–8s).',
      category: 'bind',
      vfxKind: 'bind',
      color: '#e11d48',
      secondaryColor: '#fda4af',
      range: 26,
      castTimeSec: 0,
      baseMultPct: 85,
      perLvMultPct: 15,
      baseCooldownSec: 30,
      minCooldownSec: 23,
      kiCostPctMax: 0.1,
      baseDurationSec: 4,
      perLvDurationSec: 0.67,
    },
    {
      id: 'sai_9_rafaga_vegeta',
      slot: 9,
      race: 'saiyan',
      name: 'Ráfaga Vegeta',
      nroName: 'Skill 9 Secreto',
      shortDesc: 'Descarga de 8 impactos dorados ultra rápidos con +30% crítico.',
      category: 'barrage',
      vfxKind: 'vegeta_barrage',
      color: '#facc15',
      secondaryColor: '#f97316',
      range: 34,
      castTimeSec: 0.3,
      baseMultPct: 55,
      perLvMultPct: 8.3,
      baseCooldownSec: 36,
      minCooldownSec: 26,
      kiCostPctMax: 0.2,
      bonusCritPct: 30,
      hitCount: 8,
      isSecret: true,
    },
  ],
};

export const NRO_SKILL_MAP: Record<string, NroSkillDef> = {};
for (const list of Object.values(NRO_SKILLS_BY_RACE)) {
  for (const sk of list) NRO_SKILL_MAP[sk.id] = sk;
}

export function getNroSkillsForRace(race: RaceId): NroSkillDef[] {
  return NRO_SKILLS_BY_RACE[race] ?? NRO_SKILLS_BY_RACE.saiyan;
}

export function getNroSkillBySlot(race: RaceId, slot: SkillSlot): NroSkillDef | undefined {
  return getNroSkillsForRace(race).find((s) => s.slot === slot);
}

export function calcSkillMultPct(skill: NroSkillDef, level: number): number {
  const lv = Math.max(1, Math.min(SKILL_MAX_LEVEL, Math.round(level)));
  return Math.round(skill.baseMultPct + skill.perLvMultPct * (lv - 1));
}

export function calcSkillCooldownMs(skill: NroSkillDef, level: number): number {
  const lv = Math.max(1, Math.min(SKILL_MAX_LEVEL, Math.round(level)));
  const ratio = (lv - 1) / (SKILL_MAX_LEVEL - 1);
  const sec = skill.baseCooldownSec - (skill.baseCooldownSec - skill.minCooldownSec) * ratio;
  return Math.max(300, Math.round(sec * 1000));
}

export function calcSkillKiCost(skill: NroSkillDef, level: number, maxKi: number): number {
  const lv = Math.max(1, Math.min(SKILL_MAX_LEVEL, Math.round(level)));
  if (skill.kiCostPctMax && skill.kiCostPctMax > 0) {
    return Math.max(1, Math.round(maxKi * skill.kiCostPctMax));
  }
  const fixed = (skill.kiCostFixed ?? 0) + (skill.kiCostFixedPerLv ?? 0) * (lv - 1);
  return Math.max(0, Math.round(fixed));
}

export function calcSkillDurationSec(skill: NroSkillDef, level: number): number {
  if (!skill.baseDurationSec) return 0;
  const lv = Math.max(1, Math.min(SKILL_MAX_LEVEL, Math.round(level)));
  return Number((skill.baseDurationSec + (skill.perLvDurationSec ?? 0) * (lv - 1)).toFixed(1));
}

export function getPlayerSkillLevel(
  skillLevels: Record<string, number> | undefined,
  skill: NroSkillDef,
): number {
  const saved = skillLevels?.[skill.id];
  if (typeof saved === 'number' && saved >= 1) {
    return Math.min(SKILL_MAX_LEVEL, Math.round(saved));
  }
  return skill.defaultUnlocked ? 1 : 0;
}

export function getBookRarityForLevel(targetLevel: number, isSecret?: boolean): {
  label: string;
  colorHex: string;
  borderClass: string;
  textClass: string;
} {
  if (isSecret) {
    return { label: 'Angel', colorHex: '#fef08a', borderClass: 'border-yellow-200', textClass: 'text-yellow-100' };
  }
  if (targetLevel >= 7) {
    return { label: 'God', colorHex: '#e879f9', borderClass: 'border-fuchsia-400/95', textClass: 'text-fuchsia-200' };
  }
  if (targetLevel === 6) {
    return { label: 'Mítica', colorHex: '#f43f5e', borderClass: 'border-rose-400/90', textClass: 'text-rose-300' };
  }
  if (targetLevel === 5) {
    return { label: 'Legendaria', colorHex: '#f59e0b', borderClass: 'border-amber-400/90', textClass: 'text-amber-300' };
  }
  if (targetLevel === 4) {
    return { label: 'Épica', colorHex: '#a855f7', borderClass: 'border-purple-400/85', textClass: 'text-purple-300' };
  }
  if (targetLevel === 3) {
    return { label: 'Rara', colorHex: '#38bdf8', borderClass: 'border-sky-400/80', textClass: 'text-sky-300' };
  }
  if (targetLevel === 2) {
    return { label: 'Poco Común', colorHex: '#22c55e', borderClass: 'border-emerald-400/75', textClass: 'text-emerald-300' };
  }
  return { label: 'Común', colorHex: '#94a3b8', borderClass: 'border-slate-500/60', textClass: 'text-slate-300' };
}

export interface SkillBookDef {
  bookId: string; // Book_<skillId>_Lv<N>
  skillId: string;
  targetLevel: number;
  requiredRace: RaceId;
  requiredPowerLevel: number;
  priceZeni: number;
  priceGems?: number;
  shopSold: boolean;
  tradeable: boolean;
}

export function makeBookId(skillId: string, targetLevel: number): string {
  return `Book_${skillId}_Lv${targetLevel}`;
}

export function parseBookId(bookId: string): { skillId: string; targetLevel: number } | null {
  const m = /^Book_(.+)_Lv([1-7])$/.exec(bookId);
  if (!m) return null;
  if (!(m[1] in NRO_SKILL_MAP)) return null;
  return { skillId: m[1], targetLevel: Number(m[2]) };
}

export function getSkillBookDef(skillId: string, targetLevel: number): SkillBookDef | null {
  const sk = NRO_SKILL_MAP[skillId];
  if (!sk) return null;
  const lv = Math.max(1, Math.min(SKILL_MAX_LEVEL, Math.round(targetLevel)));
  const isAdvancedSlot = sk.slot >= 5 && sk.slot <= 8;
  let priceZeni = 5_000;
  let priceGems: number | undefined;
  let shopSold = false;

  if (sk.isSecret) {
    priceZeni = 0;
    shopSold = false;
  } else if (lv === 1) {
    if (sk.slot === 1) {
      priceZeni = 1_000;
      shopSold = false;
    } else if (isAdvancedSlot) {
      priceZeni = 500_000;
      priceGems = 10;
      shopSold = true;
    } else {
      priceZeni = 5_000;
      shopSold = true;
    }
  } else if (lv === 2) {
    priceZeni = 25_000;
    shopSold = true;
  } else if (lv === 3) {
    priceZeni = 150_000;
    shopSold = true;
  } else if (lv === 4) {
    priceZeni = 1_000_000;
    shopSold = true;
  }

  return {
    bookId: makeBookId(skillId, lv),
    skillId,
    targetLevel: lv,
    requiredRace: sk.race,
    requiredPowerLevel: SKILL_LEVEL_SM_GATES[lv] ?? 0,
    priceZeni,
    priceGems,
    shopSold,
    tradeable: true,
  };
}

export const MASTER_NPCS_BY_RACE: Record<RaceId, { id: string; name: string; title: string; zoneName: string }> = {
  terricola: {
    id: 'maestro_roshi',
    name: 'Maestro Roshi / Kaio-sama',
    title: 'Escuela Tortuga y Otro Mundo',
    zoneName: 'Pueblo Aru / Planeta Kaio',
  },
  namekiano: {
    id: 'gran_patriarca',
    name: 'Gran Patriarca / Moori',
    title: 'Sabios de Namekusei',
    zoneName: 'Planeta Namek',
  },
  saiyan: {
    id: 'rey_vegeta',
    name: 'Rey Vegeta / Whis',
    title: 'Linaje Real Saiyajin',
    zoneName: 'Yermo de los Guerreros / Planeta Bills',
  },
};

// ===== Equipment Enhancement (+1..+8), Safeguard, Star Perforation (1★..7★) & Gem Socketing =====

export interface EnhanceTierConfig {
  targetLevel: number;
  stonesCost: number;
  goldCost: number;
  successPct: number;
  degradesOnFail: boolean;
}

export const ENHANCE_MAX_LEVEL = 8;

export const ENHANCE_TIERS: EnhanceTierConfig[] = [
  { targetLevel: 1, stonesCost: 2, goldCost: 2_000, successPct: 90, degradesOnFail: false },
  { targetLevel: 2, stonesCost: 4, goldCost: 5_000, successPct: 75, degradesOnFail: false },
  { targetLevel: 3, stonesCost: 6, goldCost: 12_000, successPct: 60, degradesOnFail: false },
  { targetLevel: 4, stonesCost: 10, goldCost: 30_000, successPct: 45, degradesOnFail: true },
  { targetLevel: 5, stonesCost: 15, goldCost: 75_000, successPct: 30, degradesOnFail: true },
  { targetLevel: 6, stonesCost: 25, goldCost: 180_000, successPct: 18, degradesOnFail: true },
  { targetLevel: 7, stonesCost: 40, goldCost: 450_000, successPct: 10, degradesOnFail: true },
  { targetLevel: 8, stonesCost: 60, goldCost: 1_000_000, successPct: 5, degradesOnFail: true },
];

export function calcEnhanceStat(baseStat: number, enhanceLevel: number): number {
  const lv = Math.max(0, Math.min(ENHANCE_MAX_LEVEL, Math.round(enhanceLevel)));
  return Math.floor(baseStat * (1 + 0.12 * lv));
}

export const STAR_PERFORATE_TABLE: Array<{
  targetStar: number;
  stonesCost: number;
  zeniCost: number;
  successPct: number;
  pityLimit: number;
}> = [
  { targetStar: 1, stonesCost: 1, zeniCost: 2_500, successPct: 75, pityLimit: 3 },
  { targetStar: 2, stonesCost: 2, zeniCost: 8_000, successPct: 55, pityLimit: 5 },
  { targetStar: 3, stonesCost: 3, zeniCost: 20_000, successPct: 38, pityLimit: 8 },
  { targetStar: 4, stonesCost: 4, zeniCost: 50_000, successPct: 24, pityLimit: 15 },
  { targetStar: 5, stonesCost: 5, zeniCost: 120_000, successPct: 14, pityLimit: 30 },
  { targetStar: 6, stonesCost: 7, zeniCost: 280_000, successPct: 8, pityLimit: 75 },
  { targetStar: 7, stonesCost: 10, zeniCost: 600_000, successPct: 4, pityLimit: 150 },
];

export type StarGemColor = 'red' | 'yellow' | 'green' | 'blue' | 'purple' | 'white';

export interface StarGemDef {
  id: StarGemColor;
  name: string;
  label: string;
  hex: string;
  statKey: 'dmgPct' | 'critPct' | 'lifestealPct' | 'kiStealPct' | 'dmgReducePct' | 'plGainPct';
  bonusValue: number;
  priceGems: number;
}

export const STAR_GEM_CATALOG: Record<StarGemColor, StarGemDef> = {
  red: { id: 'red', name: 'Rubí de Ataque', label: '+3% Daño', hex: '#ef4444', statKey: 'dmgPct', bonusValue: 3, priceGems: 4 },
  yellow: { id: 'yellow', name: 'Topacio Crítico', label: '+2% Crítico', hex: '#facc15', statKey: 'critPct', bonusValue: 2, priceGems: 4 },
  green: { id: 'green', name: 'Esmeralda Vital', label: '+3% Robo HP', hex: '#22c55e', statKey: 'lifestealPct', bonusValue: 3, priceGems: 4 },
  blue: { id: 'blue', name: 'Zafiro de Ki', label: '+3% Robo Ki', hex: '#38bdf8', statKey: 'kiStealPct', bonusValue: 3, priceGems: 4 },
  purple: { id: 'purple', name: 'Amatista Escudo', label: '+5% Red. Daño', hex: '#a855f7', statKey: 'dmgReducePct', bonusValue: 5, priceGems: 5 },
  white: { id: 'white', name: 'Diamante Sabio', label: '+5% Poder/Pot', hex: '#f8fafc', statKey: 'plGainPct', bonusValue: 5, priceGems: 6 },
};

export const STAR_GEM_IDS: StarGemColor[] = ['red', 'yellow', 'green', 'blue', 'purple', 'white'];

export const SCROLL_FRAGMENTS_FOR_SKILL9 = 99;
export const DRAGON_SUMMON_COOLDOWN_MS = 2 * 60 * 60_000; // 2 hours
export const DRAGON_WISH_TIMER_MS = 60_000; // 60 seconds
