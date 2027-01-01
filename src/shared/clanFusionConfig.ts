import type { ClanState, RaceId } from './types.ts';

export const FUSION_CONFIG = {
  DANCE_LEARN_COST_ZENI: 500_000,
  DANCE_MAX_PL_DIFF_RATIO: 0.2,
  DANCE_ANIM_MS: 3_500,
  DANCE_DURATION_MS: 10 * 60_000, // 10 min
  DANCE_COOLDOWN_MS: 15 * 60_000, // 15 min
  DANCE_PLAYER_STAT_MULT: 1.25,
  DANCE_DISCIPLE_STAT_MULT: 1.0,
  DANCE_DISCIPLE_SHARE: 0.5, // 50% of all disciple stats transferred

  POTARA_ANIM_MS: 1_000,
  POTARA_DURATION_MS: 15 * 60_000, // 15 min
  POTARA_PLAYER_STAT_MULT: 1.4,
  POTARA_DISCIPLE_STAT_MULT: 1.0,
  POTARA_DISCIPLE_SHARE: 1.0, // 100% of all disciple stats transferred
  POTARA_BONUS_CRIT_PCT: 15,
  POTARA_SHOP_PRICE_GEMS: 1000,
} as const;

export interface ClanLevelDef {
  level: number;
  maxMembers: number;
  xpToNext: number;
  plGainPct: number;
  hpKiPct: number;
  dmgDefPct: number;
  bossDropPct: number;
  allStatsPct: number;
}

export const CLAN_MAX_LEVEL = 10;
export const CLAN_CREATE_COST_ZENI = 1_000_000;
export const CLAN_CREATE_COST_GEMS = 50;
export const CLAN_LEADER_TELEPORT_COOLDOWN_MS = 5 * 60_000;
export const CLAN_DUNGEON_MAX_DURATION_MS = 30 * 60_000;

export const CLAN_LEVEL_TABLE: ClanLevelDef[] = [
  { level: 1, maxMembers: 15, xpToNext: 1_000, plGainPct: 0, hpKiPct: 0, dmgDefPct: 0, bossDropPct: 0, allStatsPct: 0 },
  { level: 2, maxMembers: 18, xpToNext: 2_500, plGainPct: 5, hpKiPct: 0, dmgDefPct: 0, bossDropPct: 0, allStatsPct: 0 },
  { level: 3, maxMembers: 22, xpToNext: 5_000, plGainPct: 5, hpKiPct: 0, dmgDefPct: 0, bossDropPct: 0, allStatsPct: 0 },
  { level: 4, maxMembers: 26, xpToNext: 9_000, plGainPct: 5, hpKiPct: 5, dmgDefPct: 0, bossDropPct: 0, allStatsPct: 0 },
  { level: 5, maxMembers: 30, xpToNext: 15_000, plGainPct: 5, hpKiPct: 5, dmgDefPct: 0, bossDropPct: 0, allStatsPct: 0 },
  { level: 6, maxMembers: 34, xpToNext: 24_000, plGainPct: 5, hpKiPct: 5, dmgDefPct: 5, bossDropPct: 0, allStatsPct: 0 },
  { level: 7, maxMembers: 38, xpToNext: 36_000, plGainPct: 5, hpKiPct: 5, dmgDefPct: 5, bossDropPct: 0, allStatsPct: 0 },
  { level: 8, maxMembers: 42, xpToNext: 52_000, plGainPct: 5, hpKiPct: 5, dmgDefPct: 5, bossDropPct: 10, allStatsPct: 0 },
  { level: 9, maxMembers: 46, xpToNext: 75_000, plGainPct: 5, hpKiPct: 5, dmgDefPct: 5, bossDropPct: 10, allStatsPct: 0 },
  { level: 10, maxMembers: 50, xpToNext: 0, plGainPct: 5, hpKiPct: 5, dmgDefPct: 5, bossDropPct: 10, allStatsPct: 10 },
];

export function getClanLevelDef(level: number): ClanLevelDef {
  const idx = Math.max(0, Math.min(CLAN_LEVEL_TABLE.length - 1, Math.round(level) - 1));
  return CLAN_LEVEL_TABLE[idx];
}

export function applyClanLevelStats(clan: ClanState): void {
  const def = getClanLevelDef(clan.level);
  clan.maxMembers = def.maxMembers;
  clan.xpToNext = def.xpToNext;
  clan.passiveBuffs = {
    plGainPct: def.plGainPct,
    hpKiPct: def.hpKiPct,
    dmgDefPct: def.dmgDefPct,
    bossDropPct: def.bossDropPct,
    allStatsPct: def.allStatsPct,
  };
  clan.defBonusPct = Math.max(4 + clan.level * 2, def.dmgDefPct + def.allStatsPct);
  clan.kiRegenBonusPct = Math.max(6 + clan.level * 2, def.hpKiPct + def.allStatsPct);
}

export const CLAN_WAR_CONFIG = {
  TARGET_SCORE: 2_000,
  DURATION_MS: 20 * 60_000,
  CRYSTAL_TICK_MS: 5_000,
  CRYSTAL_POINTS_PER_TICK: 10,
  KILL_POINTS: 5,
  MAX_PER_SIDE: 15,
  SUPREME_TITLE_DURATION_MS: 7 * 24 * 60 * 60_000,
  CAPITAL_SHOP_TAX_PCT: 2,
  CRYSTAL_IDS: ['norte', 'centro', 'sur'] as const,
} as const;

export const CLAN_WAR_CRYSTAL_META: Record<'norte' | 'centro' | 'sur', { name: string; color: string; x: number; z: number }> = {
  norte: { name: 'Cristal Norte', color: '#38bdf8', x: 0, z: -28 },
  centro: { name: 'Cristal Centro', color: '#facc15', x: 0, z: 0 },
  sur: { name: 'Cristal Sur', color: '#f43f5e', x: 0, z: 28 },
};

export function makeFusionName(nameA: string, nameB: string): string {
  const cleanA = (nameA || 'Gok').replace(/\s+/g, '');
  const cleanB = (nameB || 'eta').replace(/\s+/g, '');
  const first = cleanA.slice(0, Math.min(3, Math.max(2, Math.ceil(cleanA.length / 2))));
  const second = cleanB.slice(-Math.min(4, Math.max(2, Math.ceil(cleanB.length / 2))));
  return `${first}${second}`;
}

export function canPerformDanceFusion(plA: number, plB: number): boolean {
  const maxPl = Math.max(1, plA, plB);
  const diff = Math.abs(plA - plB);
  return diff / maxPl <= FUSION_CONFIG.DANCE_MAX_PL_DIFF_RATIO;
}

export const RACE_LABEL_ES: Record<RaceId, string> = {
  terricola: 'Terrícola',
  namekiano: 'Namekiano',
  saiyan: 'Saiyajin',
};
