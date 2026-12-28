import { Backpack, Gem, Heart, Magnet, Shield, ShoppingBag, Sparkles, Star, Swords, Users, X, Zap } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  AMULET_CATALOG,
  AMULET_IDS,
  GEM_SHOP_ITEMS,
  ITEM_CATALOG,
  RARITY_CONFIG,
  SENZU_LEVEL_TABLE,
  SENZU_MAX_LEVEL,
  SHOP_ITEM_IDS,
  STAR_UPGRADE_TABLE,
  formatAmuletRemaining,
} from '../shared/gameConfig.ts';
import { formatPowerLevel } from '../shared/combatMath.ts';
import {
  ENHANCE_MAX_LEVEL,
  ENHANCE_TIERS,
  NRO_SKILL_MAP,
  SCROLL_FRAGMENTS_FOR_SKILL9,
  SKILL_LEVEL_SM_GATES,
  STAR_GEM_CATALOG,
  STAR_GEM_IDS,
  STAR_PERFORATE_TABLE,
  getBookRarityForLevel,
  getPlayerSkillLevel,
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
  onUseConsumable: (kind: 'use_senzu' | 'use_capsule') => void;
  onToggleEquip: (itemId: ItemId) => void;
  onBuy: (itemId: ItemId) => void;
  onBuyGemOffer?: (offerId: string) => Promise<{ ok: boolean; message?: string }>;
  onUpgradeStar: (itemId: ItemId) => Promise<{ ok: boolean; upgraded?: boolean; message?: string }>;
  onBuyAmulet: (amuletId: AmuletId, durationKey: AmuletDurationKey) => Promise<{ ok: boolean; message?: string }>;
  onUpgradeSenzu: () => Promise<{ ok: boolean; message?: string }>;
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
  onUseConsumable,
  onToggleEquip,
  onBuy,
  onBuyGemOffer,
  onUpgradeStar,
  onBuyAmulet,
  onUpgradeSenzu,
  onPlayerSync,
  onToast,
  onClose,
}: InventoryShopModalProps) {
  const [tab, setTab] = useState<'bag' | 'shop' | 'gems' | 'upgrade' | 'amulets'>(initialTab);
  const [forgeSubTab, setForgeSubTab] = useState<'enhance' | 'perforate' | 'socket'>('enhance');
  const [useSafeguard, setUseSafeguard] = useState(false);
  const [gemBusy, setGemBusy] = useState(false);
  const [nowEpoch, setNowEpoch] = useState(() => Date.now());
  const [amuletBusy, setAmuletBusy] = useState(false);
  const [bagCategory, setBagCategory] = useState<'all' | 'equipment' | 'consumable' | 'key'>('all');
  const [slotFilter, setSlotFilter] = useState<EquipmentSlot | null>(null);

  useEffect(() => {
    if (tab !== 'amulets') return;
    const t = window.setInterval(() => setNowEpoch(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [tab]);

  const ownedItems = player.inventory.filter((i) => i.count > 0 && i.id in ITEM_CATALOG);
  const ownedGear = ownedItems.filter((i) => ITEM_CATALOG[i.id].kind === 'equipment');
  const stonesCount = player.inventory.find((i) => i.id === 'piedra_mejora')?.count ?? 0;

  const [selectedUpgradeId, setSelectedUpgradeId] = useState<ItemId | null>(
    ownedGear[0]?.id ?? null,
  );
  const [upgradeBusy, setUpgradeBusy] = useState(false);
  const [lastResult, setLastResult] = useState<{ ok: boolean; upgraded?: boolean; message?: string } | null>(null);

  const activeUpgradeId =
    selectedUpgradeId && ownedGear.some((g) => g.id === selectedUpgradeId)
      ? selectedUpgradeId
      : (ownedGear[0]?.id ?? null);

  const handleUpgrade = async () => {
    if (!activeUpgradeId || upgradeBusy) return;
    setUpgradeBusy(true);
    try {
      const res = await onUpgradeStar(activeUpgradeId);
      setLastResult(res);
    } finally {
      setUpgradeBusy(false);
    }
  };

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
        setLastResult({
          ok: data.ok,
          upgraded: Boolean(data.success ?? data.upgraded ?? data.ok),
          message: msg,
        });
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
              Mochila, Equipo 3D y Bà Hạt Mít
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
            <span>Bà Hạt Mít (0–7★)</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('amulets')}
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 font-display text-xs font-semibold transition-colors ${
              tab === 'amulets'
                ? 'bg-emerald-500 text-slate-950'
                : 'bg-slate-900/80 text-emerald-200 hover:text-white'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Amuletos y Semillas</span>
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
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 font-display text-xs font-semibold transition-colors ${
              tab === 'gems'
                ? 'bg-cyan-400 text-slate-950'
                : 'bg-slate-900/80 text-cyan-200 hover:text-white'
            }`}
          >
            <Gem className="h-3.5 w-3.5" />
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
                    const canLearn =
                      Boolean(sk) &&
                      sk.race === player.race &&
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
                              [{rarity.label}] · Actual: Nv.{curLv} · Req: {formatPowerLevel(reqSM)} PL
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={!canLearn}
                          onClick={() => void callForgeApi('/api/skills/learn-book', { bookId: ob.bookId })}
                          className="shrink-0 rounded-lg bg-emerald-500 px-3 py-1 font-display text-[11px] font-bold text-slate-950 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500"
                        >
                          Aprender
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
                        {def.kind === 'key' && (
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
            <div className="space-y-3">
              {/* 3 Forge Sub-Tabs */}
              <div className="grid grid-cols-3 gap-2">
                {([
                  { id: 'enhance', label: 'Reforzar (+1..+8)' },
                  { id: 'perforate', label: 'Perforar (1★–7★)' },
                  { id: 'socket', label: 'Engarzar Gemas' },
                ] as const).map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => {
                      setForgeSubTab(st.id);
                      setLastResult(null);
                    }}
                    className={`rounded-lg border py-1.5 font-display text-xs font-bold transition-colors ${
                      forgeSubTab === st.id
                        ? 'border-purple-400 bg-purple-500/25 text-purple-100'
                        : 'border-white/10 bg-slate-950/60 text-slate-400 hover:text-white'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>

              {ownedGear.length === 0 ? (
                <div className="rounded-xl border border-white/10 bg-slate-950/60 p-6 text-center text-xs text-slate-400">
                  No tienes piezas de equipamiento todavía. Compra equipo en la Tienda NPC o derrota Super Bosses.
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {ownedGear.map((entry) => {
                      const def = ITEM_CATALOG[entry.id];
                      const meta = player.equipmentMeta?.[entry.id];
                      const rCfg = RARITY_CONFIG[meta?.rarity ?? 'comun'];
                      const selected = activeUpgradeId === entry.id;
                      return (
                        <button
                          key={entry.id}
                          type="button"
                          onClick={() => {
                            setSelectedUpgradeId(entry.id);
                            setLastResult(null);
                          }}
                          className={`flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition-colors ${
                            selected
                              ? 'border-amber-400 bg-amber-950/40'
                              : `${rCfg.borderClass} ${rCfg.bgClass} hover:border-white/40`
                          }`}
                        >
                          <ItemIconBadge
                            itemId={entry.id}
                            rarity={meta?.rarity}
                            stars={meta?.stars ?? 0}
                            enhanceLevel={meta?.enhanceLevel ?? 0}
                            size="sm"
                          />
                          <div className="min-w-0 flex-1">
                            <div className={`truncate font-display text-xs font-bold ${rCfg.textClass}`}>
                              {def.name} {(meta?.enhanceLevel ?? 0) > 0 ? `+${meta?.enhanceLevel}` : ''}
                            </div>
                            <div className="mt-0.5 flex items-center justify-between text-[11px]">
                              <span className="text-slate-300">{rCfg.label.split(' ')[0]}</span>
                              <span className="font-mono-num font-bold text-amber-300">
                                {meta?.stars ?? 0}★/7★ · {meta?.socketedGems?.length ?? 0}/{meta?.stars ?? 0}
                              </span>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {activeUpgradeId && (() => {
                    const def = ITEM_CATALOG[activeUpgradeId];
                    const meta = player.equipmentMeta?.[activeUpgradeId] ?? {
                      rarity: 'comun' as EquipmentRarity,
                      stars: 0,
                      subStats: {},
                      enhanceLevel: 0,
                      socketedGems: [],
                      starPityCount: 0,
                    };
                    const rCfg = RARITY_CONFIG[meta.rarity];
                    const enhLv = meta.enhanceLevel ?? 0;
                    const enhTier = enhLv < ENHANCE_MAX_LEVEL ? ENHANCE_TIERS[enhLv] : null;
                    const perfTier = meta.stars < 7 ? STAR_PERFORATE_TABLE[meta.stars] : null;
                    const oldTier = meta.stars < 7 ? STAR_UPGRADE_TABLE[meta.stars] : null;
                    const safeguards = player.safeguardStones ?? 0;
                    const pityCount = meta.starPityCount ?? 0;
                    const socketed = meta.socketedGems ?? [];

                    return (
                      <div className="rounded-2xl border border-purple-400/50 bg-slate-950/85 p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <h3 className={`font-display text-base font-bold ${rCfg.textClass}`}>
                              {def.name} {enhLv > 0 ? `+${enhLv}` : ''} · [{rCfg.label}]
                            </h3>
                            <p className="font-mono-num text-xs text-amber-300">
                              Refuerzo +{enhLv}/{ENHANCE_MAX_LEVEL} (+{enhLv * 12}%) · Huecos {meta.stars}★
                            </p>
                          </div>
                          <div className="text-right text-[11px] text-slate-300">
                            <div>Zeni: {player.zeni.toLocaleString('es-ES')}</div>
                            <div>Piedras: {stonesCount} · Salvaguardas: {safeguards}</div>
                          </div>
                        </div>

                        {forgeSubTab === 'enhance' && (
                          enhTier ? (
                            <div className="mt-3 space-y-2.5 border-t border-white/10 pt-3">
                              <div className="flex flex-wrap items-center justify-between gap-3">
                                <div className="space-y-0.5 text-xs text-slate-200">
                                  <div>
                                    Siguiente: <span className="font-bold text-purple-300">+{enhTier.targetLevel}</span>{' '}
                                    · Éxito: <span className="font-mono-num font-bold text-emerald-300">{enhTier.successPct}%</span>
                                    {enhTier.degradesOnFail && (
                                      <span className="ml-1.5 text-[10px] text-rose-300">(Puede bajar si falla)</span>
                                    )}
                                  </div>
                                  <div>
                                    Costo: <span className="font-mono-num text-amber-300">{enhTier.goldCost.toLocaleString('es-ES')} Z</span> +{' '}
                                    <span className="font-mono-num text-purple-300">{enhTier.stonesCost} Piedra(s)</span>
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  disabled={upgradeBusy || player.zeni < enhTier.goldCost || stonesCount < enhTier.stonesCost}
                                  onClick={() =>
                                    void callForgeApi('/api/forge/enhance', {
                                      itemId: activeUpgradeId,
                                      useSafeguard: enhTier.degradesOnFail && useSafeguard,
                                    })
                                  }
                                  className="rounded-xl bg-purple-500 px-5 py-2 font-display text-xs font-bold text-white hover:bg-purple-400 disabled:bg-slate-800 disabled:text-slate-500"
                                >
                                  {upgradeBusy ? 'Reforzando...' : `Reforzar a +${enhTier.targetLevel}`}
                                </button>
                              </div>
                              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-900/70 px-3 py-2 text-xs">
                                <label className="flex cursor-pointer items-center gap-2 text-slate-200">
                                  <input
                                    type="checkbox"
                                    checked={useSafeguard}
                                    onChange={(e) => setUseSafeguard(e.target.checked)}
                                    disabled={safeguards <= 0}
                                  />
                                  <span>Usar Piedra Salvaguarda (protege nivel en +4..+8)</span>
                                </label>
                                <button
                                  type="button"
                                  disabled={upgradeBusy || (player.gems ?? 0) < 3}
                                  onClick={() => void callForgeApi('/api/forge/buy-safeguard', { qty: 1 })}
                                  className="rounded bg-cyan-400 px-2.5 py-1 text-[10px] font-bold text-slate-950 disabled:bg-slate-800 disabled:text-slate-500"
                                >
                                  Comprar Salvaguarda (3 Crist.)
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="mt-3 rounded-lg border border-yellow-400/50 bg-amber-950/35 p-3 text-center font-display text-xs font-bold text-yellow-300">
                              ¡Pieza reforzada al máximo (+8)!
                            </div>
                          )
                        )}

                        {forgeSubTab === 'perforate' && (
                          perfTier ? (
                            <div className="mt-3 space-y-2.5 border-t border-white/10 pt-3">
                              <div className="flex flex-wrap items-center justify-between gap-3">
                                <div className="space-y-0.5 text-xs text-slate-200">
                                  <div>
                                    Perforar hueco <span className="font-bold text-amber-300">{perfTier.targetStar}★</span> · Éxito:{' '}
                                    <span className="font-mono-num font-bold text-emerald-300">{perfTier.successPct}%</span>
                                  </div>
                                  <div>
                                    Costo: <span className="font-mono-num text-amber-300">{perfTier.zeniCost.toLocaleString('es-ES')} Z</span> +{' '}
                                    <span className="font-mono-num text-purple-300">{perfTier.stonesCost} Piedra(s)</span>
                                  </div>
                                </div>
                                <div className="flex gap-2">
                                  <button
                                    type="button"
                                    disabled={upgradeBusy || player.zeni < perfTier.zeniCost || stonesCount < perfTier.stonesCost}
                                    onClick={() =>
                                      void callForgeApi('/api/forge/perforate', { itemId: activeUpgradeId })
                                    }
                                    className="rounded-xl bg-amber-500 px-4 py-2 font-display text-xs font-bold text-slate-950 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500"
                                  >
                                    {upgradeBusy ? 'Perforando...' : `Perforar ${perfTier.targetStar}★`}
                                  </button>
                                  {oldTier && (
                                    <button
                                      type="button"
                                      disabled={upgradeBusy || player.zeni < oldTier.zeniCost || stonesCount < oldTier.stonesCost}
                                      onClick={() => void handleUpgrade()}
                                      className="rounded-xl border border-purple-400/50 bg-purple-950/60 px-3 py-2 font-display text-[11px] font-bold text-purple-200 hover:bg-purple-900/60 disabled:opacity-40"
                                    >
                                      Bà Hạt Mít
                                    </button>
                                  )}
                                </div>
                              </div>
                              <div>
                                <div className="flex justify-between text-[10px] text-slate-300">
                                  <span>Piedad (garantizado al llenar)</span>
                                  <span className="font-mono-num text-amber-300">{pityCount} / {perfTier.pityLimit}</span>
                                </div>
                                <div className="mt-1 h-2 overflow-hidden rounded bg-slate-800">
                                  <div
                                    className="h-full bg-gradient-to-r from-amber-500 to-yellow-300"
                                    style={{ width: `${Math.min(100, (pityCount / perfTier.pityLimit) * 100)}%` }}
                                  />
                                </div>
                              </div>
                            </div>
                          ) : (
                            <div className="mt-3 rounded-lg border border-yellow-400/50 bg-amber-950/35 p-3 text-center font-display text-xs font-bold text-yellow-300">
                              ¡Esta pieza alcanzó el máximo de 7 Estrellas (7 huecos)!
                            </div>
                          )
                        )}

                        {forgeSubTab === 'socket' && (
                          <div className="mt-3 space-y-2.5 border-t border-white/10 pt-3">
                            <div className="text-xs text-slate-300">
                              Huecos engarzados: <strong className="text-amber-300">{socketed.length} / {meta.stars}</strong>
                              {socketed.length > 0 && (
                                <span className="ml-2 inline-flex gap-1">
                                  {socketed.map((gc, idx) => {
                                    const gDef = STAR_GEM_CATALOG[gc as keyof typeof STAR_GEM_CATALOG];
                                    return (
                                      <span
                                        key={`${gc}_${idx}`}
                                        className="rounded px-1.5 py-0.5 text-[10px] font-bold text-slate-950"
                                        style={{ backgroundColor: gDef?.hex ?? '#fff' }}
                                      >
                                        {gDef?.label ?? gc}
                                      </span>
                                    );
                                  })}
                                </span>
                              )}
                            </div>
                            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                              {STAR_GEM_IDS.map((color) => {
                                const g = STAR_GEM_CATALOG[color];
                                const owned = player.starGems?.[color] ?? 0;
                                return (
                                  <div
                                    key={color}
                                    className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-slate-900/75 px-2.5 py-2 text-[11px]"
                                  >
                                    <div>
                                      <div className="flex items-center gap-1.5 font-bold" style={{ color: g.hex }}>
                                        <span>●</span> {g.name} ({owned})
                                      </div>
                                      <div className="text-[10px] text-slate-400">{g.label}</div>
                                    </div>
                                    <div className="flex gap-1">
                                      <button
                                        type="button"
                                        disabled={upgradeBusy || owned <= 0 || socketed.length >= meta.stars}
                                        onClick={() =>
                                          void callForgeApi('/api/forge/socket', {
                                            itemId: activeUpgradeId,
                                            gemColor: color,
                                          })
                                        }
                                        className="rounded bg-emerald-500 px-2 py-1 text-[10px] font-bold text-slate-950 disabled:bg-slate-800 disabled:text-slate-500"
                                      >
                                        Engarzar
                                      </button>
                                      <button
                                        type="button"
                                        disabled={upgradeBusy || (player.gems ?? 0) < g.priceGems}
                                        onClick={() =>
                                          void callForgeApi('/api/forge/buy-gem', {
                                            gemColor: color,
                                            qty: 1,
                                          })
                                        }
                                        className="rounded bg-cyan-400 px-2 py-1 text-[10px] font-bold text-slate-950 disabled:bg-slate-800 disabled:text-slate-500"
                                      >
                                        {g.priceGems}C
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {lastResult?.message && (
                          <div
                            className={`mt-3 rounded-lg border px-3 py-2 text-xs font-semibold ${
                              lastResult.upgraded
                                ? 'border-emerald-400/70 bg-emerald-950/50 text-emerald-200'
                                : 'border-red-400/60 bg-red-950/45 text-red-200'
                            }`}
                          >
                            {lastResult.message}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </>
              )}
            </div>
          )}

          {tab === 'amulets' && (() => {
            const senzuLv = Math.min(SENZU_MAX_LEVEL, Math.max(1, Math.round(player.senzuLevel ?? 1)));
            const currentSenzu = SENZU_LEVEL_TABLE[senzuLv] ?? SENZU_LEVEL_TABLE[1];
            const nextSenzu = senzuLv < SENZU_MAX_LEVEL ? SENZU_LEVEL_TABLE[senzuLv + 1] : null;
            const senzuCount = player.inventory.find((i) => i.id === 'senzu')?.count ?? 0;

            const iconFor = (id: AmuletId) => {
              if (id === 'bua_tri_tue') return <Zap className="h-4 w-4 text-purple-300" />;
              if (id === 'bua_manh_me') return <Swords className="h-4 w-4 text-red-300" />;
              if (id === 'bua_da_trau') return <Shield className="h-4 w-4 text-sky-300" />;
              if (id === 'bua_thu_hut') return <Magnet className="h-4 w-4 text-amber-300" />;
              return <Users className="h-4 w-4 text-emerald-300" />;
            };

            return (
              <div className="space-y-3">
                {/* Árbol de Semillas del Ermitaño (Niveles 1–10) */}
                <div className="rounded-2xl border border-emerald-400/50 bg-emerald-950/35 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-400/50 bg-emerald-900/60">
                        <Heart className="h-5 w-5 text-emerald-300" />
                      </div>
                      <div>
                        <h3 className="font-display text-sm font-bold text-emerald-200">
                          Semillas del Ermitaño · Nivel {senzuLv} / {SENZU_MAX_LEVEL}
                        </h3>
                        <p className="text-[11px] text-emerald-100/80">
                          Cura actual: <strong className="text-white">{currentSenzu.label}</strong> (Jugador + Discípulo) · Tienes{' '}
                          <span className="font-mono-num font-bold text-amber-300">{senzuCount}</span> semillas · Tecla <kbd className="rounded bg-black/40 px-1 font-mono text-[10px]">H</kbd>
                        </p>
                      </div>
                    </div>
                    {nextSenzu ? (
                      <button
                        type="button"
                        disabled={amuletBusy || player.zeni < currentSenzu.upgradeCostZeni}
                        onClick={async () => {
                          setAmuletBusy(true);
                          try {
                            await onUpgradeSenzu();
                          } finally {
                            setAmuletBusy(false);
                          }
                        }}
                        className="rounded-xl bg-emerald-500 px-3.5 py-2 font-display text-xs font-bold text-slate-950 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500"
                      >
                        Subir a Nv.{senzuLv + 1} ({nextSenzu.label}) · {currentSenzu.upgradeCostZeni.toLocaleString('es-ES')} Z
                      </button>
                    ) : (
                      <span className="rounded-lg border border-emerald-300/60 bg-emerald-900/60 px-2.5 py-1 text-[11px] font-bold text-emerald-200">
                        MÁXIMO (100%)
                      </span>
                    )}
                  </div>
                </div>

                {/* Tienda de Amuletos (Bùa) - NPC Bà Hạt Mít */}
                <div className="space-y-2">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                    Tienda de Amuletos (Bùa) · NPC Bà Hạt Mít
                  </div>
                  {AMULET_IDS.map((amuletId) => {
                    const def = AMULET_CATALOG[amuletId];
                    const exp = player.activeAmulets?.[amuletId] ?? 0;
                    const remainingMs = Math.max(0, exp - nowEpoch);
                    const isActive = remainingMs > 0;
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
                            disabled={amuletBusy || player.zeni < def.price1h}
                            onClick={async () => {
                              setAmuletBusy(true);
                              try {
                                await onBuyAmulet(amuletId, '1h');
                              } finally {
                                setAmuletBusy(false);
                              }
                            }}
                            className="rounded-lg bg-amber-500 px-2.5 py-1.5 font-display text-[11px] font-bold text-slate-950 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500"
                          >
                            1h · {def.price1h.toLocaleString('es-ES')} Z
                          </button>
                          <button
                            type="button"
                            disabled={amuletBusy || player.zeni < def.price8h}
                            onClick={async () => {
                              setAmuletBusy(true);
                              try {
                                await onBuyAmulet(amuletId, '8h');
                              } finally {
                                setAmuletBusy(false);
                              }
                            }}
                            className="rounded-lg bg-purple-500 px-2.5 py-1.5 font-display text-[11px] font-bold text-white hover:bg-purple-400 disabled:bg-slate-800 disabled:text-slate-500"
                          >
                            8h · {def.price8h.toLocaleString('es-ES')} Z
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

          {tab === 'gems' && (
            <div className="space-y-2.5">
              <div className="rounded-xl border border-cyan-400/40 bg-cyan-950/30 p-3 text-xs text-cyan-100">
                Los <span className="font-bold text-cyan-300">Cristales Divinos</span> son una moneda rara: se consiguen derrotando <span className="font-semibold">Super Bosses (+5)</span>, <span className="font-semibold">Jefes de Zona (+2)</span>, <span className="font-semibold">Jefes de Excursión (+2+)</span>, <span className="font-semibold">Misiones de Jefe (+2)</span> y raramente de <span className="font-semibold">Élites (5%)</span> e <span className="font-semibold">Invasores (35%)</span>.
              </div>
              {GEM_SHOP_ITEMS.map((offer) => {
                const owned = player.gems ?? 0;
                const ownsPotara =
                  offer.itemId === 'pendientes_pothala' &&
                  player.inventory.some((i) => i.id === 'pendientes_pothala' && i.count > 0);
                const canBuy = !gemBusy && !ownsPotara && owned >= offer.priceGems;
                return (
                  <div
                    key={offer.id}
                    className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 ${
                      offer.highlight
                        ? 'border-cyan-400/70 bg-gradient-to-r from-cyan-950/60 to-purple-950/40'
                        : 'border-white/10 bg-slate-950/75'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Gem className="h-4 w-4 text-cyan-300" />
                        <span className="font-display text-sm font-bold text-white">
                          {offer.name}
                        </span>
                        {offer.highlight && (
                          <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold uppercase text-amber-300">
                            Sin Cooldown
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-300">{offer.description}</p>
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
                      className="shrink-0 rounded-lg bg-cyan-400 px-3 py-1.5 font-display text-xs font-bold text-slate-950 hover:bg-cyan-300 disabled:bg-slate-800 disabled:text-slate-500"
                    >
                      {ownsPotara ? 'Adquirido' : `${offer.priceGems} Cristales`}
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
