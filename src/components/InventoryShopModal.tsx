import { Backpack, Clock, Gem, Lock, Magnet, Shield, ShoppingBag, Sparkles, Star, Swords, Users, X, Zap } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  AMULET_CATALOG,
  AMULET_IDS,
  CRAFTING_MATERIAL_IDS,
  GEM_SHOP_ITEMS,
  ITEM_CATALOG,
  RARITY_CONFIG,
  SHOP_ITEM_IDS,
  formatAmuletRemaining,
} from '../shared/gameConfig.ts';
import { DAILY_MOB_CRYSTAL_REWARD, getGameClockState } from '../shared/gameClock.ts';
import { formatPowerLevel } from '../shared/combatMath.ts';
import {
  NRO_SKILL_MAP,
  SCROLL_FRAGMENTS_FOR_SKILL9,
  SKILL_LEVEL_SM_GATES,
  calcInstantLearnCrystalCost,
  formatStudyCountdown,
  getBookRarityForLevel,
  getPlayerSkillLevel,
  getSkillLearnDurationMs,
} from '../shared/nroSkills.ts';
import type {
  AmuletDurationKey,
  AmuletId,
  EquipmentRarity,
  EquipmentSlot,
  EquipmentSubStats,
  ItemId,
  PlayerState,
} from '../shared/types.ts';
import { CharacterPaperdoll3D } from './CharacterPaperdoll3D.tsx';
import {
  ItemIconBadge,
  SlotSilhouetteIcon,
  SpecialLootBadge,
  getDisplayRarityForItem,
  getSlotLabel,
} from './ItemIconBadge.tsx';

interface InventoryShopModalProps {
  player: PlayerState;
  initialTab?: 'bag' | 'shop' | 'gems' | 'upgrade' | 'amulets';
  allowGemShop?: boolean;
  onUseConsumable: (kind: 'use_senzu' | 'use_capsule') => void;
  onToggleEquip: (itemId: ItemId) => void;
  onBuy: (itemId: ItemId) => void;
  onBuyGemOffer?: (offerId: string) => Promise<{ ok: boolean; message?: string }>;
  onBuyAmulet: (amuletId: AmuletId, durationKey: AmuletDurationKey) => Promise<{ ok: boolean; message?: string }>;
  onOpenUranaiBaba?: () => void;
  onPlayerSync?: (player: PlayerState) => void;
  onToast?: (text: string, tone?: 'info' | 'success' | 'warn') => void;
  onClose: () => void;
}

const LEFT_PAPERDOLL_SLOTS: Array<{ key: EquipmentSlot; label: string }> = [
  { key: 'accessory', label: 'Accesorio' },
  { key: 'armor', label: 'Armadura' },
  { key: 'gloves', label: 'Guantes' },
];

const RIGHT_PAPERDOLL_SLOTS: Array<{ key: EquipmentSlot; label: string }> = [
  { key: 'radar', label: 'Radar' },
  { key: 'pants', label: 'Pantalones' },
  { key: 'boots', label: 'Botas' },
];

const ALL_SIX_SLOTS: Array<{ key: EquipmentSlot; label: string }> = [
  ...LEFT_PAPERDOLL_SLOTS,
  ...RIGHT_PAPERDOLL_SLOTS,
];

function formatSubStats(sub: EquipmentSubStats | undefined): string[] {
  if (!sub) return [];
  const lines: string[] = [];
  if (sub.critDamagePct) lines.push(`+${sub.critDamagePct}% Daño Crítico`);
  if (sub.lifestealPct) lines.push(`+${sub.lifestealPct}% Robo de Vida`);
  if (sub.maxKiPct) lines.push(`+${sub.maxKiPct}% KI Máx`);
  if (sub.reflectPct) lines.push(`+${sub.reflectPct}% Reflejo de Daño`);
  if (sub.bonusAtk) lines.push(`+${sub.bonusAtk} ATK`);
  if (sub.bonusDef) lines.push(`+${sub.bonusDef} DEF`);
  if (sub.bonusHp) lines.push(`+${sub.bonusHp} HP`);
  return lines;
}

export function InventoryShopModal({
  player,
  initialTab = 'bag',
  allowGemShop = false,
  onUseConsumable,
  onToggleEquip,
  onBuy,
  onBuyGemOffer,
  onBuyAmulet,
  onOpenUranaiBaba,
  onPlayerSync,
  onToast,
  onClose,
}: InventoryShopModalProps) {
  const [tab, setTab] = useState<'bag' | 'shop' | 'gems' | 'upgrade' | 'amulets'>(
    initialTab === 'gems' && !allowGemShop ? 'bag' : initialTab,
  );
  const [gemBusy, setGemBusy] = useState(false);
  const [nowEpoch, setNowEpoch] = useState(() => Date.now());
  const [amuletBusy, setAmuletBusy] = useState(false);
  const [bagCategory, setBagCategory] = useState<'all' | 'equipment' | 'consumable' | 'key'>('all');
  const [slotFilter, setSlotFilter] = useState<EquipmentSlot | null>(null);

  const hasLearningSkills = (player.learningSkills?.length ?? 0) > 0;
  useEffect(() => {
    if (tab !== 'amulets' && tab !== 'gems' && !(tab === 'bag' && hasLearningSkills)) return;
    let alive = true;
    let offsetMs = 0;
    void fetch('/api/clock')
      .then((r) => r.json())
      .then((data: { ok?: boolean; epochMs?: number; clock?: { epochMs?: number } }) => {
        const srvMs = typeof data.epochMs === 'number' ? data.epochMs : data.clock?.epochMs;
        if (alive && typeof srvMs === 'number' && Number.isFinite(srvMs)) {
          offsetMs = srvMs - Date.now();
          setNowEpoch(Date.now() + offsetMs);
        }
      })
      .catch(() => {
        // fallback to local clock if offline
      });
    const t = window.setInterval(() => setNowEpoch(Date.now() + offsetMs), 1000);
    return () => {
      alive = false;
      window.clearInterval(t);
    };
  }, [tab, hasLearningSkills]);

  const ownedItems = player.inventory.filter((i) => i.count > 0 && i.id in ITEM_CATALOG);
  const ownedGear = ownedItems.filter((i) => ITEM_CATALOG[i.id].kind === 'equipment');
  const stonesCount = player.inventory.find((i) => i.id === 'piedra_mejora')?.count ?? 0;
  const [upgradeBusy, setUpgradeBusy] = useState(false);

  const callForgeApi = async (url: string, body: Record<string, unknown>) => {
    if (upgradeBusy) return;
    setUpgradeBusy(true);
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId: player.id, ...body }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        success?: boolean;
        upgraded?: boolean;
        reason?: string;
        message?: string;
        player?: PlayerState;
      };
      if (data.player) onPlayerSync?.(data.player);
      const msg = data.message ?? data.reason;
      if (msg) {
        onToast?.(msg, data.ok && (data.success ?? true) ? 'success' : 'warn');
      }
    } catch {
      onToast?.('Error de red en la Forja.', 'warn');
    } finally {
      setUpgradeBusy(false);
    }
  };

  const equippedCount = ALL_SIX_SLOTS.filter((s) => Boolean(player.equipped[s.key])).length;
  const emptyCount = ALL_SIX_SLOTS.length - equippedCount;

  const filteredBagItems = ownedItems.filter((entry) => {
    const def = ITEM_CATALOG[entry.id];
    if (slotFilter) return def.kind === 'equipment' && def.slot === slotFilter;
    if (bagCategory !== 'all' && def.kind !== bagCategory) return false;
    return true;
  });

  const renderPaperdollSlot = (slot: { key: EquipmentSlot; label: string }) => {
    const eqId = player.equipped[slot.key];
    const eqDef = eqId ? ITEM_CATALOG[eqId] : undefined;
    const meta = eqId ? player.equipmentMeta?.[eqId] : undefined;
    const rarity: EquipmentRarity = meta?.rarity ?? 'comun';
    const rCfg = RARITY_CONFIG[rarity];
    const stars = meta?.stars ?? 0;
    const enh = meta?.enhanceLevel ?? 0;
    const isFilteringThis = slotFilter === slot.key;
    const hasMatchInBag =
      !eqId && ownedGear.some((g) => ITEM_CATALOG[g.id].slot === slot.key);

    return (
      <div
        key={slot.key}
        role="button"
        tabIndex={0}
        onClick={() => {
          setBagCategory('equipment');
          setSlotFilter((prev) => (prev === slot.key ? null : slot.key));
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setBagCategory('equipment');
            setSlotFilter((prev) => (prev === slot.key ? null : slot.key));
          }
        }}
        className={`group relative flex cursor-pointer items-center gap-2.5 rounded-xl border p-2 text-left transition-all ${
          eqId
            ? `${rCfg.borderClass} ${rCfg.bgClass} hover:brightness-110`
            : hasMatchInBag
              ? 'border-dashed border-amber-400/60 bg-amber-950/20 hover:border-amber-300 hover:bg-amber-950/35'
              : 'border-dashed border-white/15 bg-slate-950/55 hover:border-white/35'
        } ${isFilteringThis ? 'ring-2 ring-amber-400/90' : ''}`}
      >
        {eqId ? (
          <ItemIconBadge
            itemId={eqId}
            rarity={rarity}
            stars={stars}
            enhanceLevel={enh}
            equipped
            size="md"
          />
        ) : (
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-dashed ${
              hasMatchInBag
                ? 'border-amber-400/60 bg-amber-500/10 text-amber-300'
                : 'border-white/15 bg-slate-900/70 text-slate-600'
            }`}
          >
            <SlotSilhouetteIcon slot={slot.key} className="h-5 w-5" />
          </div>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              {slot.label}
            </span>
            {eqId && (
              <button
                type="button"
                title="Quitar equipo"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleEquip(eqId);
                }}
                className="rounded bg-slate-900/80 px-1.5 py-0.5 text-[9px] font-bold text-rose-300 opacity-80 transition hover:bg-rose-500 hover:text-slate-950 hover:opacity-100"
              >
                Quitar
              </button>
            )}
          </div>
          {eqDef ? (
            <>
              <div className={`truncate font-display text-xs font-bold ${rCfg.textClass}`}>
                {eqDef.name}
              </div>
              <div className="mt-0.5 flex items-center gap-1.5 text-[10px]">
                <span className={`font-semibold ${rCfg.textClass}`}>{rCfg.label.split(' ')[0]}</span>
                {stars > 0 && (
                  <span className="font-mono-num flex items-center gap-0.5 text-amber-300">
                    <Star className="h-2.5 w-2.5 fill-amber-400 text-amber-400" />
                    {stars}★
                  </span>
                )}
              </div>
            </>
          ) : (
            <>
              <div className={`font-display text-xs font-semibold ${hasMatchInBag ? 'text-amber-300' : 'text-slate-500'}`}>
                Vacío
              </div>
              <div className="text-[9px] text-slate-500">
                {hasMatchInBag ? 'Tienes equipo → clic' : 'Sin equipar'}
              </div>
            </>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/65 p-4">
      <div className="flex max-h-[90vh] w-full max-w-[860px] flex-col rounded-2xl hud-surface-strong p-5 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-white/10 pb-3">
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              Mochila y Equipo 3D
            </h2>
            <p className="mt-0.5 text-xs text-slate-300">
              Saldo:{' '}
              <span className="font-mono-num font-bold text-amber-400">
                {player.zeni.toLocaleString('es-ES')} Zeni
              </span>{' '}
              · Cristales:{' '}
              <span className="font-mono-num font-bold text-cyan-300">
                {(player.gems ?? 0).toLocaleString('es-ES')}
              </span>{' '}
              · Piedras ★:{' '}
              <span className="font-mono-num font-bold text-purple-300">
                {stonesCount}
              </span>{' '}
              · Esferas:{' '}
              <span className="font-mono-num font-bold text-yellow-300">
                {player.dragonBalls.length}/7
              </span>{' '}
              · Equipo:{' '}
              <span className={`font-mono-num font-bold ${emptyCount === 0 ? 'text-emerald-300' : 'text-amber-300'}`}>
                {equippedCount}/6
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Compact 6-slot strip for non-bag tabs so status is always visible */}
        {tab !== 'bag' && (
          <div className="mt-3 grid grid-cols-3 gap-1.5 sm:grid-cols-6">
            {ALL_SIX_SLOTS.map((slot) => {
              const eqId = player.equipped[slot.key];
              const eqDef = eqId ? ITEM_CATALOG[eqId] : undefined;
              const meta = eqId ? player.equipmentMeta?.[eqId] : undefined;
              const rarity: EquipmentRarity = meta?.rarity ?? 'comun';
              const rCfg = RARITY_CONFIG[rarity];
              return (
                <div
                  key={slot.key}
                  className={`flex items-center gap-1.5 rounded-lg border px-2 py-1.5 ${
                    eqId
                      ? `${rCfg.borderClass} ${rCfg.bgClass}`
                      : 'border-dashed border-white/15 bg-slate-950/60'
                  }`}
                >
                  {eqId ? (
                    <ItemIconBadge itemId={eqId} rarity={rarity} stars={meta?.stars ?? 0} size="sm" />
                  ) : (
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-dashed border-white/15 text-slate-600">
                      <SlotSilhouetteIcon slot={slot.key} className="h-3.5 w-3.5" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="truncate text-[9px] font-bold uppercase text-slate-400">
                      {slot.label}
                    </div>
                    <div className={`truncate text-[10px] font-bold ${eqId ? rCfg.textClass : 'text-slate-600'}`}>
                      {eqDef ? eqDef.name : 'Vacío'}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Tabs */}
        <div className="mt-3.5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab('bag')}
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 font-display text-xs font-semibold transition-colors ${
              tab === 'bag'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-slate-900/80 text-slate-300 hover:text-white'
            }`}
          >
            <Backpack className="h-3.5 w-3.5" />
            <span>Mochila y Equipo</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('upgrade')}
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 font-display text-xs font-semibold transition-colors ${
              tab === 'upgrade'
                ? 'bg-purple-500 text-white'
                : 'bg-slate-900/80 text-purple-200 hover:text-white'
            }`}
          >
            <Star className="h-3.5 w-3.5" />
            <span>Uranai Baba</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('amulets')}
            title={
              allowGemShop
                ? 'Amuletos exclusivos de Kaiosama'
                : 'Habla con Kaiosama en la Torre de Karin para comprar amuletos'
            }
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 font-display text-xs font-semibold transition-colors ${
              tab === 'amulets'
                ? 'bg-emerald-500 text-slate-950'
                : allowGemShop
                  ? 'bg-slate-900/80 text-emerald-200 hover:text-white'
                  : 'bg-slate-900/60 text-slate-400 hover:text-slate-200'
            }`}
          >
            {allowGemShop ? <Sparkles className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
            <span>Amuletos</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('shop')}
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 font-display text-xs font-semibold transition-colors ${
              tab === 'shop'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-slate-900/80 text-slate-300 hover:text-white'
            }`}
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span>Tienda NPC</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('gems')}
            title={
              allowGemShop
                ? 'Tienda de Cristales de Kaiosama'
                : 'Habla con Kaiosama en la Torre de Karin para acceder'
            }
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 font-display text-xs font-semibold transition-colors ${
              tab === 'gems'
                ? 'bg-cyan-400 text-slate-950'
                : allowGemShop
                  ? 'bg-slate-900/80 text-cyan-200 hover:text-white'
                  : 'bg-slate-900/60 text-slate-400 hover:text-slate-200'
            }`}
          >
            {allowGemShop ? <Gem className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
            <span>Cristales ({player.gems ?? 0})</span>
          </button>
        </div>

        {/* Body */}
        <div className="mt-4 flex-1 space-y-2.5 overflow-y-auto pr-1">
          {tab === 'bag' && (
            <>
              {/* Live 3D Character NPC Paperdoll flanked by all 6 Equipment Slots */}
              <div className="rounded-2xl border border-white/10 bg-slate-950/65 p-3">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-display text-xs font-bold uppercase tracking-wider text-amber-300">
                      Equipamiento del Personaje
                    </span>
                    <span className="text-[11px] text-slate-400">
                      ({equippedCount}/6 equipados ·{' '}
                      <strong className={emptyCount > 0 ? 'text-amber-300' : 'text-emerald-300'}>
                        {emptyCount} {emptyCount === 1 ? 'ranura vacía' : 'ranuras vacías'}
                      </strong>
                      )
                    </span>
                  </div>
                  {slotFilter && (
                    <button
                      type="button"
                      onClick={() => setSlotFilter(null)}
                      className="rounded-lg bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-300 hover:bg-amber-500/30"
                    >
                      Filtro: {getSlotLabel(slotFilter)} ✕
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 items-center gap-2.5 md:grid-cols-[1fr_220px_1fr]">
                  {/* Left 3 Slots */}
                  <div className="flex flex-col gap-2">
                    {LEFT_PAPERDOLL_SLOTS.map(renderPaperdollSlot)}
                  </div>

                  {/* Center Live 3D NPC Avatar */}
                  <CharacterPaperdoll3D
                    race={player.race}
                    appearance={player.appearance}
                    equipped={player.equipped}
                    equipmentMeta={player.equipmentMeta}
                    fusionVisual={
                      player.fusion?.active
                        ? {
                            active: true,
                            kind: player.fusion.kind,
                            partnerRace: player.fusion.partnerRace ?? player.disciple?.race,
                            partnerEquipped:
                              player.fusion.partnerEquipped ?? player.disciple?.equipped,
                          }
                        : undefined
                    }
                    name={player.name}
                  />

                  {/* Right 3 Slots */}
                  <div className="flex flex-col gap-2">
                    {RIGHT_PAPERDOLL_SLOTS.map(renderPaperdollSlot)}
                  </div>
                </div>
              </div>

              {/* Materials Summary Bar */}
              <div className="grid grid-cols-3 gap-2 rounded-xl border border-white/10 bg-slate-950/65 p-2.5 text-[11px]">
                <div className="flex items-center gap-2">
                  <SpecialLootBadge kind="scroll" colorHex="#facc15" size="sm" />
                  <div>
                    <div className="text-[10px] text-slate-400">Frag. Pergamino</div>
                    <div className="font-mono-num font-bold text-yellow-300">
                      {player.scrollFragments ?? 0} / {SCROLL_FRAGMENTS_FOR_SKILL9}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <SpecialLootBadge kind="safeguard" colorHex="#38bdf8" size="sm" />
                  <div>
                    <div className="text-[10px] text-slate-400">Salvaguardas</div>
                    <div className="font-mono-num font-bold text-cyan-300">
                      {player.safeguardStones ?? 0}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <SpecialLootBadge kind="gem" colorHex="#c084fc" size="sm" />
                  <div>
                    <div className="text-[10px] text-slate-400">Gemas Estrella</div>
                    <div className="font-mono-num font-bold text-purple-300">
                      {Object.values(player.starGems ?? {}).reduce((a, b) => a + (b ?? 0), 0)}
                    </div>
                  </div>
                </div>
              </div>

              {/* Active Skill Studies (Nv.2+ countdown + instant crystal skip) */}
              {(player.learningSkills ?? []).length > 0 && (bagCategory === 'all' || bagCategory === 'key') && !slotFilter && (
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
                    <Clock className="h-3 w-3" />
                    Aprendiendo Técnicas
                  </div>
                  {(player.learningSkills ?? []).map((ls) => {
                    const sk = NRO_SKILL_MAP[ls.skillId];
                    const totalMs = Math.max(1000, getSkillLearnDurationMs(ls.targetLevel));
                    const remainingMs = Math.max(0, ls.endsAt - nowEpoch);
                    const pct = Math.min(100, Math.max(0, ((totalMs - remainingMs) / totalMs) * 100));
                    const gemCost = calcInstantLearnCrystalCost(ls.targetLevel, remainingMs);
                    const canAfford = (player.gems ?? 0) >= gemCost && !upgradeBusy;
                    return (
                      <div
                        key={ls.skillId}
                        className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-cyan-400/50 bg-cyan-950/35 p-2.5"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-display text-xs font-bold text-cyan-200">
                              {sk?.name ?? ls.skillId} Nv.{ls.targetLevel}
                            </span>
                            <span className="font-mono-num text-[11px] font-bold text-amber-300">
                              {formatStudyCountdown(remainingMs)}
                            </span>
                          </div>
                          <div className="mt-1 h-1.5 w-full overflow-hidden rounded bg-slate-900">
                            <div
                              className="h-full bg-gradient-to-r from-cyan-400 to-sky-300 transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() =>
                            void callForgeApi('/api/skills/finish-book-instant', { skillId: ls.skillId })
                          }
                          className="flex shrink-0 items-center gap-1 rounded-lg bg-cyan-400 px-3 py-1.5 font-display text-[11px] font-bold text-slate-950 hover:bg-cyan-300 disabled:bg-slate-800 disabled:text-slate-500"
                        >
                          <Gem className="h-3 w-3" />
                          {gemCost > 0 ? `Instantáneo (${gemCost})` : 'Completar'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Owned Skill Books */}
              {(player.skillBooks ?? []).length > 0 && (bagCategory === 'all' || bagCategory === 'key') && !slotFilter && (
                <div className="space-y-1.5">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-amber-300">
                    Libros de Habilidad en Mochila
                  </div>
                  {(player.skillBooks ?? []).map((ob) => {
                    const sk = NRO_SKILL_MAP[ob.skillId];
                    const rarity = getBookRarityForLevel(ob.targetLevel, sk?.isSecret);
                    const curLv = sk ? getPlayerSkillLevel(player.skillLevels, sk) : 0;
                    const reqSM = SKILL_LEVEL_SM_GATES[ob.targetLevel] ?? 0;
                    const isStudying = Boolean(
                      (player.learningSkills ?? []).some((l) => l.skillId === ob.skillId),
                    );
                    const durationMs = getSkillLearnDurationMs(ob.targetLevel);
                    const canLearn =
                      Boolean(sk) &&
                      sk.race === player.race &&
                      !isStudying &&
                      ob.targetLevel === curLv + 1 &&
                      player.powerLevel >= reqSM &&
                      !upgradeBusy;
                    return (
                      <div
                        key={ob.bookId}
                        className={`flex items-center justify-between gap-2.5 rounded-xl border bg-slate-950/75 p-2.5 ${rarity.borderClass}`}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <SpecialLootBadge
                            kind="book"
                            colorHex={rarity.colorHex}
                            label={`Nv.${ob.targetLevel}`}
                            size="md"
                          />
                          <div className="min-w-0">
                            <div className={`font-display text-xs font-bold ${rarity.textClass}`}>
                              {sk?.name ?? ob.skillId} Nv.{ob.targetLevel}{' '}
                              <span className="font-mono-num text-amber-300">x{ob.count}</span>
                            </div>
                            <div className="text-[10px] text-slate-300">
                              [{rarity.label}] · Actual: Nv.{curLv} · Req: {formatPowerLevel(reqSM)} PL ·{' '}
                              <span className={durationMs > 0 ? 'text-cyan-300' : 'text-emerald-300'}>
                                {durationMs > 0 ? `Estudio: ${formatStudyCountdown(durationMs)}` : 'Instantáneo'}
                              </span>
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={!canLearn}
                          onClick={() => void callForgeApi('/api/skills/learn-book', { bookId: ob.bookId })}
                          className="shrink-0 rounded-lg bg-emerald-500 px-3 py-1 font-display text-[11px] font-bold text-slate-950 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500"
                        >
                          {isStudying ? 'En estudio' : durationMs > 0 ? 'Estudiar' : 'Aprender'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Category Filters */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap gap-1.5">
                  {([
                    { id: 'all', label: `Todo (${ownedItems.length})` },
                    { id: 'equipment', label: `Equipo (${ownedGear.length})` },
                    {
                      id: 'consumable',
                      label: `Consumibles (${ownedItems.filter((i) => ITEM_CATALOG[i.id].kind === 'consumable').length})`,
                    },
                    {
                      id: 'key',
                      label: `Clave (${ownedItems.filter((i) => ITEM_CATALOG[i.id].kind === 'key').length})`,
                    },
                  ] as const).map((cat) => {
                    const active = !slotFilter && bagCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          setSlotFilter(null);
                          setBagCategory(cat.id);
                        }}
                        className={`rounded-lg px-2.5 py-1 font-display text-[11px] font-bold transition-colors ${
                          active
                            ? 'bg-amber-500 text-slate-950'
                            : 'bg-slate-900/80 text-slate-300 hover:text-white'
                        }`}
                      >
                        {cat.label}
                      </button>
                    );
                  })}
                </div>
                <span className="text-[10px] text-slate-400">
                  Clic en una ranura del personaje para filtrar
                </span>
              </div>

              {filteredBagItems.length === 0 ? (
                <div className="rounded-xl border border-dashed border-white/15 bg-slate-950/60 p-6 text-center text-xs text-slate-400">
                  {slotFilter
                    ? `No tienes piezas para la ranura "${getSlotLabel(slotFilter)}" en tu mochila. Consíguelas derrotando enemigos o en la Tienda NPC.`
                    : 'No hay objetos en esta categoría.'}
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredBagItems.map((entry) => {
                    const def = ITEM_CATALOG[entry.id];
                    const isEquipped =
                      def.slot !== undefined && player.equipped[def.slot] === entry.id;
                    const slotIsEmpty =
                      def.slot !== undefined && !player.equipped[def.slot];
                    const meta = def.kind === 'equipment' ? player.equipmentMeta?.[entry.id] : undefined;
                    const effectiveRarity = getDisplayRarityForItem(entry.id, meta?.rarity);
                    const rCfg = RARITY_CONFIG[effectiveRarity];
                    const subLines = formatSubStats(meta?.subStats);
                    const stars = meta?.stars ?? 0;
                    const enhLv = meta?.enhanceLevel ?? 0;

                    return (
                      <div
                        key={entry.id}
                        className={`flex items-center justify-between gap-3 rounded-xl border p-2.5 transition-colors ${rCfg.borderClass} ${rCfg.bgClass}`}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <ItemIconBadge
                            itemId={entry.id}
                            rarity={effectiveRarity}
                            stars={stars}
                            enhanceLevel={enhLv}
                            equipped={isEquipped}
                            count={entry.count}
                            size="lg"
                          />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className={`font-display text-sm font-bold ${rCfg.textClass}`}>
                                {def.name}
                              </span>
                              <span className="font-mono-num text-xs text-amber-300">
                                x{entry.count}
                              </span>
                              <span className={`text-[10px] font-bold uppercase tracking-wide ${rCfg.textClass}`}>
                                [{rCfg.label.split(' ')[0]}]
                              </span>
                              {def.slot && (
                                <span className="rounded bg-black/40 px-1.5 py-0.5 text-[10px] font-semibold text-slate-300">
                                  {getSlotLabel(def.slot)}
                                </span>
                              )}
                              {isEquipped && (
                                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                                  • Equipado
                                </span>
                              )}
                              {slotIsEmpty && (
                                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                                  • Ranura vacía
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 text-[11px] text-slate-300">
                              {def.description}
                            </p>
                            {subLines.length > 0 && (
                              <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[10px] font-semibold text-amber-200">
                                {subLines.map((line) => (
                                  <span key={line}>{line}</span>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>

                        {def.kind === 'consumable' &&
                          (def.id === 'senzu' || def.id === 'capsula_ki') && (
                            <button
                              type="button"
                              onClick={() =>
                                onUseConsumable(
                                  def.id === 'senzu' ? 'use_senzu' : 'use_capsule',
                                )
                              }
                              className="shrink-0 rounded-lg bg-emerald-500 px-3 py-1.5 font-display text-xs font-bold text-slate-950 hover:bg-emerald-400"
                            >
                              Usar
                            </button>
                          )}
                        {(def.id === 'pergamino_namek_bestia' ||
                          def.id === 'pergamino_ssj_blue' ||
                          def.id === 'pergamino_gohan_bestia') && (
                          <button
                            type="button"
                            disabled={upgradeBusy || Boolean(player.uniqueTransformUnlocked)}
                            onClick={() => void callForgeApi('/api/transform/learn-scroll', {})}
                            className="shrink-0 rounded-lg bg-gradient-to-r from-amber-400 via-orange-400 to-cyan-400 px-3.5 py-1.5 font-display text-xs font-bold text-slate-950 shadow hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {player.uniqueTransformUnlocked ? 'Ya aprendida' : 'Aprender'}
                          </button>
                        )}
                        {def.kind === 'equipment' && (
                          <button
                            type="button"
                            onClick={() => onToggleEquip(def.id)}
                            className={`shrink-0 rounded-lg px-3.5 py-1.5 font-display text-xs font-bold transition ${
                              isEquipped
                                ? 'bg-slate-700 text-slate-100 hover:bg-slate-600'
                                : slotIsEmpty
                                  ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                                  : 'bg-sky-500 text-slate-950 hover:bg-sky-400'
                            }`}
                          >
                            {isEquipped ? 'Quitar' : 'Equipar'}
                          </button>
                        )}
                        {def.id === 'pendientes_pothala' && (
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                const res = await fetch('/api/fusion/pothala', {
                                  method: 'POST',
                                  headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify({ playerId: player.id, kind: 'pothala' }),
                                });
                                const data = (await res.json()) as {
                                  ok: boolean;
                                  reason?: string;
                                  message?: string;
                                  player?: PlayerState;
                                };
                                if (data.ok && data.player) {
                                  onPlayerSync?.(data.player);
                                  onToast?.(data.message ?? '¡Fusión Potara activada!', 'success');
                                  onClose();
                                } else {
                                  onToast?.(
                                    data.reason ?? 'No se pudo activar la Fusión Potara.',
                                    'warn',
                                  );
                                }
                              } catch {
                                onToast?.('Error al usar Pendientes Pothala.', 'warn');
                              }
                            }}
                            className="shrink-0 rounded-lg bg-amber-400 px-3.5 py-1.5 font-display text-xs font-bold text-slate-950 shadow hover:bg-amber-300"
                          >
                            Usar
                          </button>
                        )}
                        {def.kind === 'key' && def.id !== 'pendientes_pothala' && (
                          <span className="flex shrink-0 items-center gap-1 text-[11px] font-semibold text-amber-300">
                            <Sparkles className="h-3.5 w-3.5" />
                            Clave
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {tab === 'upgrade' && (
            <div className="space-y-4 rounded-2xl border border-fuchsia-400/40 bg-gradient-to-br from-[#1d1138]/90 via-slate-950/92 to-[#120b24]/95 p-6 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border-2 border-fuchsia-300/70 bg-fuchsia-500/20 shadow-[0_0_30px_rgba(232,121,249,0.35)]">
                <Sparkles className="h-8 w-8 text-fuchsia-200" />
              </div>
              <div className="mx-auto max-w-md">
                <h3 className="font-display text-lg font-bold text-white">
                  Forja y Mejoras con Uranai Baba
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  La mejora de equipamiento con piedras, la perforación de estrellas (1★–7★), el engarce de gemas y el{' '}
                  <strong className="text-fuchsia-200">crafteo de equipamiento especial</strong> ahora se realizan exclusivamente con{' '}
                  <strong className="text-amber-300">Uranai Baba</strong> en el{' '}
                  <strong className="text-cyan-300">Planeta Yardrat</strong>.
                </p>
              </div>

              <div className="mx-auto grid max-w-lg grid-cols-2 gap-2 sm:grid-cols-3">
                <div className="rounded-xl border border-purple-400/30 bg-slate-950/75 px-3 py-2">
                  <div className="text-[10px] font-bold uppercase text-slate-400">Piedras ★</div>
                  <div className="font-mono-num text-base font-bold text-purple-300">{stonesCount}</div>
                </div>
                {CRAFTING_MATERIAL_IDS.map((mId) => {
                  const mDef = ITEM_CATALOG[mId];
                  const cnt = player.inventory.find((i) => i.id === mId)?.count ?? 0;
                  return (
                    <div key={mId} className="flex items-center gap-2 rounded-xl border border-fuchsia-400/25 bg-slate-950/75 px-2.5 py-2 text-left">
                      <ItemIconBadge itemId={mId} rarity={getDisplayRarityForItem(mId)} size="sm" />
                      <div className="min-w-0">
                        <div className="truncate text-[9px] font-bold text-slate-300">{mDef.name}</div>
                        <div className="font-mono-num text-xs font-bold text-white">{cnt}</div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="pt-1">
                {player.zoneId === 'planeta_yardrat' && onOpenUranaiBaba ? (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenUranaiBaba();
                    }}
                    className="rounded-xl bg-gradient-to-r from-fuchsia-500 to-amber-500 px-6 py-2.5 font-display text-xs font-bold text-slate-950 shadow-lg hover:brightness-110"
                  >
                    Abrir Uranai Baba
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onClose}
                    className="rounded-xl border border-fuchsia-400/50 bg-fuchsia-950/50 px-5 py-2 font-display text-xs font-bold text-fuchsia-200 hover:bg-fuchsia-900/50"
                  >
                    Viajar a Planeta Yardrat con la Nave Espacial
                  </button>
                )}
              </div>
            </div>
          )}

          {tab === 'amulets' && !allowGemShop && (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-emerald-400/35 bg-emerald-950/25 px-6 py-10 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full border border-emerald-400/40 bg-slate-950/80 text-emerald-300">
                <Lock className="h-6 w-6" />
              </div>
              <h3 className="mt-3 font-display text-base font-bold text-white">
                Tienda de Amuletos Exclusiva
              </h3>
              <p className="mt-1.5 max-w-md text-xs text-slate-300">
                Solo puedes comprar Amuletos hablando directamente con{' '}
                <span className="font-semibold text-cyan-300">Kaiosama del Norte</span> en la{' '}
                <span className="font-semibold text-amber-300">Torre de Karin (Palacio de Kamisama)</span>.
              </p>
              <p className="mt-2 max-w-md text-[11px] text-emerald-200/80">
                Para cosechar o mejorar tus <span className="font-semibold text-emerald-300">Semillas del Ermitaño</span>, acércate directamente al árbol en la aldea.
              </p>
            </div>
          )}

          {tab === 'amulets' && allowGemShop && (() => {
            const iconFor = (id: AmuletId) => {
              if (id === 'bua_tri_tue') return <Zap className="h-4 w-4 text-purple-300" />;
              if (id === 'bua_manh_me') return <Swords className="h-4 w-4 text-red-300" />;
              if (id === 'bua_da_trau') return <Shield className="h-4 w-4 text-sky-300" />;
              if (id === 'bua_thu_hut') return <Magnet className="h-4 w-4 text-amber-300" />;
              return <Users className="h-4 w-4 text-emerald-300" />;
            };

            return (
              <div className="space-y-3">
                {/* Tienda de Amuletos (Bùa) - Exclusiva de Kaiosama */}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                      Tienda de Amuletos (Bùa) · Cristales Divinos
                    </div>
                    <div className="flex items-center gap-1 rounded-lg border border-cyan-400/40 bg-cyan-950/40 px-2 py-0.5 font-mono-num text-[11px] font-bold text-cyan-200">
                      <Gem className="h-3.5 w-3.5 text-cyan-300" />
                      {Math.max(0, Math.round(player.gems ?? 0)).toLocaleString('es-ES')} Cristales
                    </div>
                  </div>
                  {AMULET_IDS.map((amuletId) => {
                    const def = AMULET_CATALOG[amuletId];
                    const exp = player.activeAmulets?.[amuletId] ?? 0;
                    const remainingMs = Math.max(0, exp - nowEpoch);
                    const isActive = remainingMs > 0;
                    const ownedGems = Math.max(0, Math.round(player.gems ?? 0));
                    return (
                      <div
                        key={amuletId}
                        className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 ${
                          isActive ? def.badgeClass : 'border-white/10 bg-slate-950/75'
                        }`}
                      >
                        <div className="flex min-w-0 flex-1 items-start gap-2.5">
                          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-black/30">
                            {iconFor(amuletId)}
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-display text-sm font-bold text-white">
                                {def.name}
                              </span>
                              <span className="text-[11px] font-semibold text-amber-300">
                                ({def.nroName})
                              </span>
                              {isActive && (
                                <span className="font-mono-num rounded bg-black/45 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                                  {formatAmuletRemaining(remainingMs)}
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 text-[11px] text-slate-300">{def.description}</p>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            disabled={amuletBusy || ownedGems < def.price1h}
                            onClick={async () => {
                              setAmuletBusy(true);
                              try {
                                await onBuyAmulet(amuletId, '1h');
                              } finally {
                                setAmuletBusy(false);
                              }
                            }}
                            className="flex items-center gap-1 rounded-lg bg-cyan-400 px-2.5 py-1.5 font-display text-[11px] font-bold text-slate-950 hover:bg-cyan-300 disabled:bg-slate-800 disabled:text-slate-500"
                          >
                            <Gem className="h-3 w-3" />
                            1h · {def.price1h}
                          </button>
                          <button
                            type="button"
                            disabled={amuletBusy || ownedGems < def.price8h}
                            onClick={async () => {
                              setAmuletBusy(true);
                              try {
                                await onBuyAmulet(amuletId, '8h');
                              } finally {
                                setAmuletBusy(false);
                              }
                            }}
                            className="flex items-center gap-1 rounded-lg bg-purple-500 px-2.5 py-1.5 font-display text-[11px] font-bold text-white hover:bg-purple-400 disabled:bg-slate-800 disabled:text-slate-500"
                          >
                            <Gem className="h-3 w-3" />
                            8h · {def.price8h}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {tab === 'shop' &&
            SHOP_ITEM_IDS.map((itemId) => {
              const def = ITEM_CATALOG[itemId];
              const canBuy = player.zeni >= def.priceZeni;
              const effRarity = getDisplayRarityForItem(itemId);
              const rCfg = RARITY_CONFIG[effRarity];
              const slotEmpty = def.slot !== undefined && !player.equipped[def.slot];
              return (
                <div
                  key={itemId}
                  className={`flex items-center justify-between gap-3 rounded-xl border p-2.5 ${rCfg.borderClass} ${rCfg.bgClass}`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <ItemIconBadge itemId={itemId} rarity={effRarity} size="md" />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className={`font-display text-sm font-bold ${rCfg.textClass}`}>
                          {def.name}
                        </span>
                        <span className="text-[10px] uppercase tracking-wider text-slate-400">
                          · {def.slot ? getSlotLabel(def.slot) : def.kind === 'consumable' ? 'Consumible' : 'Ítem Clave'}
                        </span>
                        {slotEmpty && (
                          <span className="text-[10px] font-bold uppercase text-amber-300">
                            • Ranura vacía
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-300">
                        {def.description}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!canBuy}
                    onClick={() => onBuy(itemId)}
                    className="shrink-0 rounded-lg bg-amber-500 px-3 py-1.5 font-display text-xs font-bold text-slate-950 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500"
                  >
                    {def.priceZeni} Zeni
                  </button>
                </div>
              );
            })}

          {tab === 'gems' && !allowGemShop && (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-cyan-400/35 bg-cyan-950/25 px-6 py-10 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full border border-cyan-400/40 bg-slate-950/80 text-cyan-300">
                <Lock className="h-6 w-6" />
              </div>
              <h3 className="mt-3 font-display text-base font-bold text-white">
                Tienda de Cristales Exclusiva
              </h3>
              <p className="mt-1.5 max-w-md text-xs text-slate-300">
                Solo puedes acceder a la Tienda de Cristales hablando directamente con{' '}
                <span className="font-semibold text-cyan-300">Kaiosama del Norte</span> en la{' '}
                <span className="font-semibold text-amber-300">Torre de Karin (Palacio de Kamisama)</span>.
              </p>
            </div>
          )}

          {tab === 'gems' && allowGemShop && (
            <div className="space-y-2.5">
              <div className="rounded-xl border border-cyan-400/40 bg-cyan-950/30 p-3 text-xs text-cyan-100">
                {(() => {
                  const clk = getGameClockState(nowEpoch);
                  const claimed = Boolean(
                    player.dailyActivities?.dateKey === clk.dateKey &&
                      player.dailyActivities?.dailyMobCrystalClaimed,
                  );
                  return (
                    <>
                      Los <span className="font-bold text-cyan-300">Cristales Divinos</span> son la moneda suprema del juego: obtienes{' '}
                      <span className="font-bold text-amber-300">+{DAILY_MOB_CRYSTAL_REWARD} diarios</span> al derrotar 1 enemigo (reinicia a las{' '}
                      <span className="font-mono-num">00:00</span> · en {clk.resetCountdown} —{' '}
                      <span className={claimed ? 'font-bold text-emerald-300' : 'font-bold text-amber-300'}>
                        {claimed ? 'Reclamado hoy' : 'Disponible hoy'}
                      </span>
                      ), además de Super Bosses, Jefes de Zona, Excursiones y Misiones de Jefe. Úsalos aquí con <span className="font-semibold">Kaiosama</span>, en <span className="font-semibold">Amuletos (Bùa)</span> y con <span className="font-semibold">El Gran Patriarca</span>.
                    </>
                  );
                })()}
              </div>
              {GEM_SHOP_ITEMS.map((offer) => {
                const owned = player.gems ?? 0;
                const ownsUnique =
                  (offer.itemId === 'pendientes_pothala' || offer.itemId === 'radar_dragon') &&
                  player.inventory.some((i) => i.id === offer.itemId && i.count > 0);
                const canBuy = !gemBusy && !ownsUnique && owned >= offer.priceGems;
                const offerRarity = getDisplayRarityForItem(offer.itemId);
                return (
                  <div
                    key={offer.id}
                    className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 ${
                      offer.highlight
                        ? 'border-cyan-400/70 bg-gradient-to-r from-cyan-950/60 to-purple-950/40'
                        : 'border-white/10 bg-slate-950/75'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <ItemIconBadge itemId={offer.itemId} rarity={offerRarity} size="md" />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-display text-sm font-bold text-white">
                            {offer.name}
                          </span>
                          {offer.badge && (
                            <span
                              className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                                offer.highlight
                                  ? 'bg-amber-500/20 text-amber-300'
                                  : 'bg-cyan-500/15 text-cyan-300'
                              }`}
                            >
                              {offer.badge}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-300">{offer.description}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!canBuy}
                      onClick={async () => {
                        if (!onBuyGemOffer) return;
                        setGemBusy(true);
                        try {
                          await onBuyGemOffer(offer.id);
                        } finally {
                          setGemBusy(false);
                        }
                      }}
                      className="flex shrink-0 items-center gap-1 rounded-lg bg-cyan-400 px-3 py-1.5 font-display text-xs font-bold text-slate-950 hover:bg-cyan-300 disabled:bg-slate-800 disabled:text-slate-500"
                    >
                      {ownsUnique ? (
                        'Adquirido'
                      ) : (
                        <>
                          <Gem className="h-3.5 w-3.5" />
                          <span>{offer.priceGems.toLocaleString('es-ES')}</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
