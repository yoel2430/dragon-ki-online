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
import type {
  AmuletDurationKey,
  AmuletId,
  EquipmentRarity,
  EquipmentSlot,
  EquipmentSubStats,
  ItemId,
  PlayerState,
} from '../shared/types.ts';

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
  onClose: () => void;
}

const FIVE_SLOTS: Array<{ key: EquipmentSlot; label: string }> = [
  { key: 'armor', label: 'Armadura' },
  { key: 'pants', label: 'Pantalones' },
  { key: 'gloves', label: 'Guantes' },
  { key: 'boots', label: 'Botas' },
  { key: 'radar', label: 'Radar' },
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
  onClose,
}: InventoryShopModalProps) {
  const [tab, setTab] = useState<'bag' | 'shop' | 'gems' | 'upgrade' | 'amulets'>(initialTab);
  const [gemBusy, setGemBusy] = useState(false);
  const [nowEpoch, setNowEpoch] = useState(() => Date.now());
  const [amuletBusy, setAmuletBusy] = useState(false);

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

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/60 p-4">
      <div className="flex max-h-[88vh] w-full max-w-[680px] flex-col rounded-2xl hud-surface-strong p-6 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-white/10 pb-3.5">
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

        {/* 5 Equipment Slots Visual Strip (Fase 14) */}
        <div className="mt-3 grid grid-cols-5 gap-2">
          {FIVE_SLOTS.map((slot) => {
            const eqId = player.equipped[slot.key];
            const eqDef = eqId ? ITEM_CATALOG[eqId] : undefined;
            const meta = eqId ? player.equipmentMeta?.[eqId] : undefined;
            const rarity: EquipmentRarity = meta?.rarity ?? 'comun';
            const rCfg = RARITY_CONFIG[rarity];
            const stars = meta?.stars ?? 0;
            return (
              <div
                key={slot.key}
                className={`rounded-xl border p-2 text-center ${
                  eqId ? `${rCfg.borderClass} ${rCfg.bgClass}` : 'border-white/10 bg-slate-950/60'
                }`}
              >
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  {slot.label}
                </div>
                <div className={`mt-1 truncate font-display text-[11px] font-bold ${eqId ? rCfg.textClass : 'text-slate-600'}`}>
                  {eqDef ? eqDef.name : 'Vacío'}
                </div>
                {eqId && (
                  <div className="mt-0.5 flex items-center justify-center gap-0.5 text-[10px] text-amber-300">
                    <Star className="h-2.5 w-2.5 fill-amber-400 text-amber-400" />
                    <span className="font-mono-num">{stars}★</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>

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
              {ownedItems.length === 0 ? (
                <div className="rounded-xl border border-white/10 bg-slate-950/60 p-6 text-center text-xs text-slate-400">
                  Tu mochila está vacía. Derrota enemigos o visita la Tienda NPC.
                </div>
              ) : (
                ownedItems.map((entry) => {
                  const def = ITEM_CATALOG[entry.id];
                  const isEquipped =
                    def.slot !== undefined && player.equipped[def.slot] === entry.id;
                  const meta = def.kind === 'equipment' ? player.equipmentMeta?.[entry.id] : undefined;
                  const rCfg = RARITY_CONFIG[meta?.rarity ?? 'comun'];
                  const subLines = formatSubStats(meta?.subStats);
                  const stars = meta?.stars ?? 0;

                  return (
                    <div
                      key={entry.id}
                      className={`flex items-center justify-between gap-3 rounded-xl border p-3 ${
                        def.kind === 'equipment'
                          ? `${rCfg.borderClass} ${rCfg.bgClass}`
                          : 'border-white/10 bg-slate-950/75'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`font-display text-sm font-bold ${def.kind === 'equipment' ? rCfg.textClass : 'text-white'}`}>
                            {def.name}
                          </span>
                          <span className="font-mono-num text-xs text-amber-300">
                            x{entry.count}
                          </span>
                          {def.kind === 'equipment' && (
                            <>
                              <span className={`text-[10px] font-semibold uppercase tracking-wide ${rCfg.textClass}`}>
                                [{rCfg.label}]
                              </span>
                              <span className="font-mono-num text-[11px] font-bold text-amber-300">
                                {stars > 0 ? `${'★'.repeat(stars)} (${stars}★)` : '0★'}
                              </span>
                            </>
                          )}
                          {isEquipped && (
                            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                              Equipado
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
                          className={`shrink-0 rounded-lg px-3 py-1.5 font-display text-xs font-bold ${
                            isEquipped
                              ? 'bg-slate-700 text-slate-100 hover:bg-slate-600'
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
                })
              )}
            </>
          )}

          {tab === 'upgrade' && (
            <div className="space-y-3">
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
                          className={`rounded-xl border p-2.5 text-left transition-colors ${
                            selected
                              ? 'border-amber-400 bg-amber-950/40'
                              : `${rCfg.borderClass} ${rCfg.bgClass} hover:border-white/40`
                          }`}
                        >
                          <div className={`font-display text-xs font-bold ${rCfg.textClass}`}>
                            {def.name}
                          </div>
                          <div className="mt-0.5 flex items-center justify-between text-[11px]">
                            <span className="text-slate-300">{rCfg.label}</span>
                            <span className="font-mono-num font-bold text-amber-300">
                              {meta?.stars ?? 0}★ / 7★
                            </span>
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
                    };
                    const rCfg = RARITY_CONFIG[meta.rarity];
                    const isMax = meta.stars >= 7;
                    const tier = !isMax ? STAR_UPGRADE_TABLE[meta.stars] : null;
                    const canAfford =
                      tier !== null &&
                      player.zeni >= tier.zeniCost &&
                      stonesCount >= tier.stonesCost;

                    return (
                      <div className="rounded-2xl border border-purple-400/50 bg-slate-950/85 p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <h3 className={`font-display text-base font-bold ${rCfg.textClass}`}>
                              {def.name} · [{rCfg.label}]
                            </h3>
                            <p className="font-mono-num text-xs text-amber-300">
                              Nivel actual: {meta.stars}★ (+{meta.stars * 10}% estadísticas base)
                            </p>
                          </div>
                          <div className="text-right text-[11px] text-slate-300">
                            <div>Zeni: {player.zeni.toLocaleString('es-ES')}</div>
                            <div>Piedras de Mejora: {stonesCount}</div>
                          </div>
                        </div>

                        {tier ? (
                          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
                            <div className="space-y-0.5 text-xs text-slate-200">
                              <div>
                                Siguiente nivel:{' '}
                                <span className="font-bold text-amber-300">{tier.targetStar}★ (+{tier.targetStar * 10}%)</span>
                              </div>
                              <div>
                                Costo:{' '}
                                <span className="font-mono-num text-amber-300">{tier.zeniCost} Zeni</span>{' '}
                                +{' '}
                                <span className="font-mono-num text-purple-300">{tier.stonesCost} Piedra(s)</span>
                              </div>
                              <div>
                                Probabilidad de éxito:{' '}
                                <span className="font-mono-num font-bold text-emerald-300">{tier.successPct}%</span>
                              </div>
                            </div>
                            <button
                              type="button"
                              disabled={!canAfford || upgradeBusy}
                              onClick={() => void handleUpgrade()}
                              className="rounded-xl bg-purple-500 px-5 py-2.5 font-display text-sm font-bold text-white shadow-lg hover:bg-purple-400 disabled:bg-slate-800 disabled:text-slate-500"
                            >
                              {upgradeBusy ? 'Forjando...' : `Mejorar a ${tier.targetStar}★`}
                            </button>
                          </div>
                        ) : (
                          <div className="mt-3 rounded-lg border border-yellow-400/50 bg-amber-950/35 p-3 text-center font-display text-xs font-bold text-yellow-300">
                            ¡Esta pieza alcanzó el máximo poder de 7 Estrellas (+70%)!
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
              return (
                <div
                  key={itemId}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-slate-950/75 p-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-display text-sm font-bold text-white">
                        {def.name}
                      </span>
                      <span className="text-[10px] uppercase tracking-wider text-slate-400">
                        · {def.kind === 'consumable' ? 'Consumible' : def.kind === 'equipment' ? 'Equipo' : 'Ítem Clave'}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-300">
                      {def.description}
                    </p>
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
