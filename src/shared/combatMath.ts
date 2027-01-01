import {
  COMBAT_CONSTANTS,
  EQUIPMENT_STAR_BONUS_PER_STAR,
  ITEM_CATALOG,
  RACE_CONFIGS,
  RARITY_CONFIG,
  UNIQUE_TRANSFORM_CONFIGS,
  hasActiveAmulet,
} from './gameConfig.ts';
import { FUSION_CONFIG } from './clanFusionConfig.ts';
import { STAR_GEM_CATALOG, calcEnhanceStat } from './nroSkills.ts';
import type { DiscipleState, ItemId, PlayerState, RaceId, StatKey, Vec3 } from './types.ts';

/**
 * Pure distance helper for server-side anti-cheat range verification.
 */
export function distance3D(a: Vec3, b: Vec3): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = a.z - b.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

/**
 * Defense mitigation formula (hybrid percentage + gentle flat reduction).
 * Example:
 *  - DEF 20 => ~16% reduction
 *  - DEF 50 => ~33% reduction
 *  - DEF 100 => ~50% reduction
 */
export function calculateMitigatedDamage(
  rawDamage: number,
  targetDefense: number,
  isNamekianTarget = false,
): number {
  const effectiveDef = isNamekianTarget ? targetDefense * 1.3 : targetDefense;
  const mitigationRatio = 100 / (100 + Math.max(0, effectiveDef));
  const flatReduction = Math.min(rawDamage * 0.12, effectiveDef * 0.18);
  const reduced = rawDamage * mitigationRatio - flatReduction;
  return Math.max(1, Math.round(reduced));
}

/**
 * Calculates damage percentage mitigated for display in the Stats panel.
 */
export function getMitigationPercent(defense: number, race?: RaceId): number {
  const effectiveDef = race === 'namekiano' ? defense * 1.3 : defense;
  return Math.round((1 - 100 / (100 + Math.max(0, effectiveDef))) * 100);
}

/**
 * Computes potential point cost for upgrading a stat (scales softly as upgrades grow).
 */
export function getStatUpgradeCost(race: RaceId, stat: StatKey, currentUpgrades: number): number {
  const base = RACE_CONFIGS[race].pointCostBase[stat];
  const scaling = Math.floor(currentUpgrades / 5);
  return base + scaling;
}

/**
 * Recomputes a player's derived base attributes from race base + spent upgrades + equipped gear + Shenlong bonus.
 * Preserves current HP/KI within clamped bounds.
 */
export function recalculateStats(player: PlayerState): void {
  const cfg = RACE_CONFIGS[player.race];
  const prevMaxHp = player.stats.maxHp || cfg.baseStats.maxHp;
  const prevMaxKi = player.stats.maxKi || cfg.baseStats.maxKi;

  let gearHp = 0;
  let gearKi = 0;
  let gearAtk = 0;
  let gearDef = 0;
  let maxKiPctBonus = 0;
  let critDmgPctBonus = 0;
  let gemCritBonus = 0;
  if (player.equipped) {
    for (const itemId of Object.values(player.equipped) as Array<ItemId | undefined>) {
      if (!itemId) continue;
      const def = ITEM_CATALOG[itemId];
      if (!def?.bonuses) continue;
      const meta = player.equipmentMeta?.[itemId];
      const rarityMult = meta ? RARITY_CONFIG[meta.rarity].statMult : 1.0;
      const starMult = 1 + (meta?.stars ?? 0) * EQUIPMENT_STAR_BONUS_PER_STAR;
      const enhLv = meta?.enhanceLevel ?? 0;
      const mult = rarityMult * starMult;
      gearHp += calcEnhanceStat((def.bonuses.maxHp ?? 0) * mult, enhLv) + (meta?.subStats.bonusHp ?? 0);
      gearKi += calcEnhanceStat((def.bonuses.maxKi ?? 0) * mult, enhLv);
      gearAtk += calcEnhanceStat((def.bonuses.attack ?? 0) * mult, enhLv) + (meta?.subStats.bonusAtk ?? 0);
      gearDef += calcEnhanceStat((def.bonuses.defense ?? 0) * mult, enhLv) + (meta?.subStats.bonusDef ?? 0);
      maxKiPctBonus += meta?.subStats.maxKiPct ?? 0;
      critDmgPctBonus += meta?.subStats.critDamagePct ?? 0;
      if (meta?.socketedGems) {
        for (const g of meta.socketedGems) {
          if (g === 'yellow') gemCritBonus += STAR_GEM_CATALOG.yellow.bonusValue;
        }
      }
    }
  }

  const shenlongMult = player.shenlongAuraUnlocked ? 1.1 : 1.0;
  const now = Date.now();
  const transformHpMult =
    player.transformed && player.activeBuffs?.transformEndsAt && player.activeBuffs.transformEndsAt > now
      ? 2.0
      : 1.0;
  const furyHpMult =
    player.activeBuffs?.furyUntil && player.activeBuffs.furyUntil > now
      ? 1 + (player.activeBuffs.furyBonusPct ?? 20) / 100
      : 1.0;

  const uniqueCfg =
    player.uniqueTransformUnlocked && player.uniqueTransformActive
      ? UNIQUE_TRANSFORM_CONFIGS[player.race]
      : null;

  const newMaxHp = Math.round(
    (cfg.baseStats.maxHp + player.upgrades.maxHp * cfg.perPointGain.maxHp + gearHp) *
      shenlongMult *
      transformHpMult *
      furyHpMult *
      (uniqueCfg ? uniqueCfg.hpMult : 1.0),
  );
  const rawMaxKi =
    (cfg.baseStats.maxKi + player.upgrades.maxKi * cfg.perPointGain.maxKi + gearKi) *
    (1 + maxKiPctBonus / 100) *
    shenlongMult;
  const newMaxKi = Math.round(player.hasShenlongPower ? rawMaxKi * 1.2 : rawMaxKi);
  const newAttack = Math.round(
    (cfg.baseStats.attack + player.upgrades.attack * cfg.perPointGain.attack + gearAtk) *
      shenlongMult *
      (uniqueCfg ? uniqueCfg.atkMult : 1.0),
  );
  const newDefense = Math.round(
    (cfg.baseStats.defense + player.upgrades.defense * cfg.perPointGain.defense + gearDef) *
      shenlongMult *
      (uniqueCfg ? uniqueCfg.defMult : 1.0),
  );
  const newCritChance = Math.min(
    COMBAT_CONSTANTS.MAX_CRIT_CHANCE,
    Number(
      (
        cfg.baseStats.critChance +
        player.upgrades.critChance * cfg.perPointGain.critChance +
        gemCritBonus +
        (uniqueCfg ? uniqueCfg.critBonus : 0)
      ).toFixed(1),
    ),
  );

  let finalMaxHp = newMaxHp;
  let finalMaxKi = newMaxKi;
  let finalAttack = newAttack;
  let finalDefense = newDefense;
  let finalCrit = newCritChance;

  if (player.fusion?.active) {
    if (player.fusion.partnerStatsBonus) {
      const fMult = player.fusion.kind === 'pothala' ? 1.4 : 1.25;
      finalMaxHp = Math.round((finalMaxHp + player.fusion.partnerStatsBonus.maxHp) * fMult);
      finalMaxKi = Math.round((finalMaxKi + player.fusion.partnerStatsBonus.maxKi) * fMult);
      finalAttack = Math.round((finalAttack + player.fusion.partnerStatsBonus.attack) * fMult);
      finalDefense = Math.round((finalDefense + player.fusion.partnerStatsBonus.defense) * fMult);
      if (player.fusion.kind === 'pothala') {
        finalCrit = Math.min(90, Number((finalCrit + (player.fusion.bonusCritPct ?? 15)).toFixed(1)));
      }
    } else if (player.disciple?.unlocked) {
      const share =
        player.fusion.kind === 'pothala'
          ? FUSION_CONFIG.POTARA_DISCIPLE_SHARE
          : FUSION_CONFIG.DANCE_DISCIPLE_SHARE;
      finalMaxHp = Math.round(finalMaxHp + player.disciple.stats.maxHp * share);
      finalMaxKi = Math.round(finalMaxKi + player.disciple.stats.maxKi * share);
      finalAttack = Math.round(finalAttack + player.disciple.stats.attack * share);
      finalDefense = Math.round(finalDefense + player.disciple.stats.defense * share);
      finalCrit = Math.min(
        COMBAT_CONSTANTS.MAX_CRIT_CHANCE,
        Number((finalCrit + player.disciple.stats.critChance * share).toFixed(1)),
      );
    }
  }

  player.stats.maxHp = finalMaxHp;
  player.stats.maxKi = finalMaxKi;
  player.stats.attack = finalAttack;
  player.stats.defense = finalDefense;
  player.stats.critChance = finalCrit;
  player.stats.critMultiplier = Number(
    (cfg.baseStats.critMultiplier + critDmgPctBonus / 100).toFixed(2),
  );

  const hpGain = Math.max(0, finalMaxHp - prevMaxHp);
  const kiGain = Math.max(0, finalMaxKi - prevMaxKi);
  player.stats.hp = Math.min(finalMaxHp, player.stats.hp + hpGain);
  player.stats.ki = Math.min(finalMaxKi, player.stats.ki + kiGain);
}

/**
 * Sums special combat sub-stats across all equipped pieces (Fase 14).
 */
export function getEquippedSpecialStats(player: PlayerState): {
  lifestealPct: number;
  reflectPct: number;
  critDamagePct: number;
  maxKiPct: number;
} {
  let lifestealPct = 0;
  let reflectPct = 0;
  let critDamagePct = 0;
  let maxKiPct = 0;
  if (player.equipped && player.equipmentMeta) {
    for (const itemId of Object.values(player.equipped) as Array<ItemId | undefined>) {
      if (!itemId) continue;
      const meta = player.equipmentMeta[itemId];
      if (!meta?.subStats) continue;
      lifestealPct += meta.subStats.lifestealPct ?? 0;
      reflectPct += meta.subStats.reflectPct ?? 0;
      critDamagePct += meta.subStats.critDamagePct ?? 0;
      maxKiPct += meta.subStats.maxKiPct ?? 0;
    }
  }
  return {
    lifestealPct: Math.min(45, lifestealPct),
    reflectPct: Math.min(40, reflectPct),
    critDamagePct,
    maxKiPct,
  };
}

/**
 * Calculates outgoing raw damage with transformation (+0.5x Aura Divina bonus), combo/skill multiplier, variance and crit roll.
 */
export function getEquippedGemBonuses(player: PlayerState): {
  dmgPct: number;
  critPct: number;
  lifestealPct: number;
  kiStealPct: number;
  dmgReducePct: number;
  plGainPct: number;
} {
  const out = { dmgPct: 0, critPct: 0, lifestealPct: 0, kiStealPct: 0, dmgReducePct: 0, plGainPct: 0 };
  if (!player.equipped || !player.equipmentMeta) return out;
  for (const itemId of Object.values(player.equipped) as Array<ItemId | undefined>) {
    if (!itemId) continue;
    const gems = player.equipmentMeta[itemId]?.socketedGems;
    if (!gems) continue;
    for (const g of gems) {
      const def = STAR_GEM_CATALOG[g];
      if (!def) continue;
      out[def.statKey] += def.bonusValue;
    }
  }
  return out;
}

export function rollPlayerDamage(
  player: PlayerState,
  skillMultiplier: number,
  rng: () => number = Math.random,
  opts?: { bonusCritPct?: number; critMultiplierOverride?: number; forceCrit?: boolean },
): { rawDamage: number; isCrit: boolean } {
  const now = Date.now();
  const baseTransformMult = player.activeBuffs?.transformDamageMult ?? player.transformation.damageMultiplier;
  const uniqueActive = Boolean(player.uniqueTransformUnlocked && player.uniqueTransformActive);
  const transformMult = uniqueActive
    ? UNIQUE_TRANSFORM_CONFIGS[player.race].damageMultiplier + (player.hasShenlongPower ? 0.5 : 0)
    : player.transformed
      ? baseTransformMult + (player.hasShenlongPower ? 0.5 : 0)
      : 1.0;
  const fusionMult = player.fusion?.active ? player.fusion.bonusDamageMult : 1.0;
  const amuletAtkMult = hasActiveAmulet(player, 'bua_manh_me') ? 1.3 : 1.0;
  const kaiokenMult =
    player.activeBuffs?.kaiokenUntil && player.activeBuffs.kaiokenUntil > now
      ? 1 + (player.activeBuffs.kaiokenBonusPct ?? 20) / 100
      : 1.0;
  const furyMult =
    player.activeBuffs?.furyUntil && player.activeBuffs.furyUntil > now
      ? 1 + (player.activeBuffs.furyBonusPct ?? 20) / 100
      : 1.0;
  const gems = getEquippedGemBonuses(player);
  const gemDmgMult = 1 + gems.dmgPct / 100;
  const variance = 0.92 + rng() * 0.16; // ±8%
  const hasGuarantee = (player.activeBuffs?.guaranteedCritsLeft ?? 0) > 0;
  const effectiveCritChance = Math.min(100, player.stats.critChance + (opts?.bonusCritPct ?? 0));
  const isCrit = Boolean(opts?.forceCrit || hasGuarantee || rng() * 100 < effectiveCritChance);
  const critMult = isCrit ? (opts?.critMultiplierOverride ?? player.stats.critMultiplier) : 1.0;

  const zenkaiMult =
    player.race === 'saiyan' && player.stats.maxHp > 0 && player.stats.hp / player.stats.maxHp <= 0.3
      ? 1.2
      : 1.0;
  const rawDamage = Math.round(
    player.stats.attack *
      skillMultiplier *
      transformMult *
      fusionMult *
      amuletAtkMult *
      kaiokenMult *
      furyMult *
      gemDmgMult *
      zenkaiMult *
      critMult *
      variance,
  );
  return { rawDamage: Math.max(1, rawDamage), isCrit };
}

/**
 * Recomputes derived attributes for a player's Discípulo (Đệ Tử) from race base + upgrades + 5 equipment slots.
 */
export function recalculateDiscipleStats(disciple: DiscipleState): void {
  const cfg = RACE_CONFIGS[disciple.race];
  const prevMaxHp = disciple.stats.maxHp || Math.round(cfg.baseStats.maxHp * 0.72);
  const prevMaxKi = disciple.stats.maxKi || Math.round(cfg.baseStats.maxKi * 0.72);

  let gearHp = 0;
  let gearKi = 0;
  let gearAtk = 0;
  let gearDef = 0;
  if (disciple.equipped) {
    for (const itemId of Object.values(disciple.equipped) as Array<ItemId | undefined>) {
      if (!itemId) continue;
      const def = ITEM_CATALOG[itemId];
      if (!def?.bonuses) continue;
      gearHp += def.bonuses.maxHp ?? 0;
      gearKi += def.bonuses.maxKi ?? 0;
      gearAtk += def.bonuses.attack ?? 0;
      gearDef += def.bonuses.defense ?? 0;
    }
  }

  const newMaxHp = Math.round(
    cfg.baseStats.maxHp * 0.72 + disciple.upgrades.maxHp * cfg.perPointGain.maxHp * 0.85 + gearHp,
  );
  const newMaxKi = Math.round(
    cfg.baseStats.maxKi * 0.72 + disciple.upgrades.maxKi * cfg.perPointGain.maxKi * 0.85 + gearKi,
  );
  const newAttack = Math.round(
    cfg.baseStats.attack * 0.72 + disciple.upgrades.attack * cfg.perPointGain.attack * 0.9 + gearAtk,
  );
  const newDefense = Math.round(
    cfg.baseStats.defense * 0.72 + disciple.upgrades.defense * cfg.perPointGain.defense * 0.9 + gearDef,
  );
  const newCritChance = Math.min(
    COMBAT_CONSTANTS.MAX_CRIT_CHANCE,
    Number(
      (
        cfg.baseStats.critChance +
        disciple.upgrades.critChance * cfg.perPointGain.critChance
      ).toFixed(1),
    ),
  );

  disciple.stats.maxHp = newMaxHp;
  disciple.stats.maxKi = newMaxKi;
  disciple.stats.attack = newAttack;
  disciple.stats.defense = newDefense;
  disciple.stats.critChance = newCritChance;
  disciple.stats.critMultiplier = cfg.baseStats.critMultiplier;

  disciple.stats.hp = Math.min(newMaxHp, disciple.stats.hp + Math.max(0, newMaxHp - prevMaxHp));
  disciple.stats.ki = Math.min(newMaxKi, disciple.stats.ki + Math.max(0, newMaxKi - prevMaxKi));
}

/**
 * Computes Power Level gain on hitting enemies (classic NRO feeling where every hit grows power!).
 */
export function calculateHitPowerGain(
  damageDealt: number,
  isCrit: boolean,
  isTransformed: boolean,
): number {
  const scaled = Math.max(0.3, damageDealt * 0.011);
  const soft = scaled > 22 ? 22 + Math.sqrt(scaled - 22) * 3.1 : scaled;
  const critBonus = isCrit ? 0.5 : 0;
  const formBonus = isTransformed ? 1.08 : 1.0;
  return Math.max(1, Math.round((soft + critBonus) * formBonus));
}

/**
 * Computes Ki & HP recovery for one authoritative charge tick.
 */
export function calculateKiChargeRecovery(
  player: PlayerState,
  dtSeconds: number,
): { hpGain: number; kiGain: number } {
  const cfg = RACE_CONFIGS[player.race];
  const safeDt = Math.min(Math.max(dtSeconds, 0), 0.75);
  const kiGain =
    player.stats.maxKi *
    COMBAT_CONSTANTS.CHARGE_KI_PERCENT_PER_SEC *
    cfg.kiChargeMultiplier *
    safeDt;
  const hpGain =
    player.stats.maxHp * COMBAT_CONSTANTS.CHARGE_HP_PERCENT_PER_SEC * safeDt;
  return { hpGain, kiGain };
}

/**
 * Computes passive regeneration (Namekian HP regen) and Ki drains (flight + transformation).
 */
export function calculateResourceTick(
  player: PlayerState,
  dtSeconds: number,
): {
  hpDelta: number;
  kiDelta: number;
  shouldDeactivateTransform: boolean;
  shouldStopFlight: boolean;
} {
  const cfg = RACE_CONFIGS[player.race];
  const safeDt = Math.min(Math.max(dtSeconds, 0), 0.75);

  let hpDelta = cfg.regenPerSec * safeDt;
  let kiDelta = 0;

  if (player.isCharging) {
    const charge = calculateKiChargeRecovery(player, safeDt);
    hpDelta += charge.hpGain;
    kiDelta += charge.kiGain;
  } else {
    // Gentle baseline Ki recovery when standing calm on ground
    if (!player.isFlying && !player.transformed && !player.uniqueTransformActive) {
      kiDelta += player.stats.maxKi * 0.025 * safeDt;
    }
  }

  if (player.isFlying) {
    kiDelta -= COMBAT_CONSTANTS.FLIGHT_KI_DRAIN_PER_SEC * safeDt;
  }

  if (player.transformed) {
    kiDelta -= player.transformation.kiDrainPerSec * safeDt;
  }
  if (player.uniqueTransformActive && player.uniqueTransformUnlocked) {
    kiDelta -= UNIQUE_TRANSFORM_CONFIGS[player.race].kiDrainPerSec * safeDt;
  }

  const nextKi = player.stats.ki + kiDelta;
  const shouldDeactivateTransform = (player.transformed || Boolean(player.uniqueTransformActive)) && nextKi <= 0.5;
  const shouldStopFlight = player.isFlying && nextKi <= 0.5;

  return { hpDelta, kiDelta, shouldDeactivateTransform, shouldStopFlight };
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function formatPowerLevel(pl: number): string {
  if (pl >= 1_000_000) return `${(pl / 1_000_000).toFixed(2)}M`;
  if (pl >= 10_000) return `${(pl / 1_000).toFixed(1)}K`;
  return Math.floor(pl).toLocaleString('es-ES');
}
