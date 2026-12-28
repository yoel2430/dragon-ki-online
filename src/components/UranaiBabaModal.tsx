import { Flame, Hammer, MapPin, ShieldCheck, Sparkles, Star, X } from 'lucide-react';
import { useState } from 'react';
import {
  CRAFTING_MATERIAL_IDS,
  CRAFTING_RECIPES,
  ITEM_CATALOG,
  RARITY_CONFIG,
  STAR_UPGRADE_TABLE,
} from '../shared/gameConfig.ts';
import {
  ENHANCE_MAX_LEVEL,
  ENHANCE_TIERS,
  STAR_GEM_CATALOG,
  STAR_GEM_IDS,
  STAR_PERFORATE_TABLE,
} from '../shared/nroSkills.ts';
import type { EquipmentRarity, ItemId, PlayerState } from '../shared/types.ts';
import { ItemIconBadge, getDisplayRarityForItem } from './ItemIconBadge.tsx';

interface UranaiBabaModalProps {
  player: PlayerState;
  onUpgradeStar: (itemId: ItemId) => Promise<{ ok: boolean; upgraded?: boolean; message?: string }>;
  onPlayerSync: (player: PlayerState) => void;
  onToast: (text: string, tone?: 'info' | 'success' | 'warn') => void;
  onClose: () => void;
}

export function UranaiBabaModal({
  player,
  onUpgradeStar,
  onPlayerSync,
  onToast,
  onClose,
}: UranaiBabaModalProps) {
  const [mainTab, setMainTab] = useState<'craft' | 'enhance'>('craft');
  const [forgeSubTab, setForgeSubTab] = useState<'enhance' | 'perforate' | 'socket'>('enhance');
  const [useSafeguard, setUseSafeguard] = useState(false);
  const [busy, setBusy] = useState(false);
  const [lastResult, setLastResult] = useState<{ ok: boolean; upgraded?: boolean; message?: string } | null>(null);

  const ownedGear = player.inventory.filter(
    (i) => i.count > 0 && i.id in ITEM_CATALOG && ITEM_CATALOG[i.id].kind === 'equipment',
  );
  const stonesCount = player.inventory.find((i) => i.id === 'piedra_mejora')?.count ?? 0;
  const safeguards = player.safeguardStones ?? 0;
  const isInYardrat = player.zoneId === 'planeta_yardrat';

  const [selectedGearId, setSelectedGearId] = useState<ItemId | null>(ownedGear[0]?.id ?? null);
  const activeGearId =
    selectedGearId && ownedGear.some((g) => g.id === selectedGearId)
      ? selectedGearId
      : (ownedGear[0]?.id ?? null);

  const getMaterialCount = (id: ItemId) => player.inventory.find((i) => i.id === id)?.count ?? 0;

  const callApi = async (url: string, body: Record<string, unknown>) => {
    if (busy) return;
    setBusy(true);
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
      if (data.player) onPlayerSync(data.player);
      const msg = data.message ?? data.reason;
      if (msg) {
        const succeeded = data.ok && (data.success ?? true);
        setLastResult({
          ok: data.ok,
          upgraded: Boolean(data.success ?? data.upgraded ?? data.ok),
          message: msg,
        });
        onToast(msg, succeeded ? 'success' : 'warn');
      }
    } catch {
      onToast('Error de red al hablar con Uranai Baba.', 'warn');
    } finally {
      setBusy(false);
    }
  };

  const handleStarUpgrade = async () => {
    if (!activeGearId || busy) return;
    setBusy(true);
    try {
      const res = await onUpgradeStar(activeGearId);
      setLastResult(res);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/70 p-4 backdrop-blur-[2px]">
      <div className="flex max-h-[92vh] w-full max-w-[920px] flex-col rounded-2xl border border-fuchsia-400/45 bg-gradient-to-b from-[#1a1033]/98 via-[#120b24]/98 to-[#0b0718]/98 p-5 shadow-[0_0_50px_rgba(168,85,247,0.28)]">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-fuchsia-400/20 pb-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-fuchsia-300/70 bg-gradient-to-br from-fuchsia-500/35 via-purple-600/35 to-indigo-900/70 shadow-[0_0_24px_rgba(232,121,249,0.45)]">
              <Sparkles className="h-6 w-6 text-fuchsia-200" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-xl font-bold text-white">
                  Uranai Baba
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full border border-fuchsia-400/40 bg-fuchsia-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-fuchsia-200">
                  <MapPin className="h-3 w-3" /> Planeta Yardrat
                </span>
              </div>
              <p className="mt-0.5 text-xs text-fuchsia-100/75">
                Forja de equipamiento especial con reliquias de jefes y mejora de piezas con piedras.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana de Uranai Baba"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Location warning */}
        {!isInYardrat && (
          <div className="mt-3 rounded-xl border border-amber-400/50 bg-amber-950/50 px-3.5 py-2 text-xs text-amber-200">
            Debes viajar al <strong>Planeta Yardrat</strong> usando la Nave Espacial para forjar o mejorar equipo con Uranai Baba.
          </div>
        )}

        {/* Currency & Materials Ribbon */}
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-8">
          <div className="rounded-xl border border-white/10 bg-slate-950/70 px-2.5 py-1.5">
            <div className="text-[9px] font-bold uppercase text-slate-400">Zeni</div>
            <div className="font-mono-num text-xs font-bold text-amber-300">
              {player.zeni.toLocaleString('es-ES')}
            </div>
          </div>
          <div className="rounded-xl border border-white/10 bg-slate-950/70 px-2.5 py-1.5">
            <div className="text-[9px] font-bold uppercase text-slate-400">Cristales</div>
            <div className="font-mono-num text-xs font-bold text-cyan-300">
              {(player.gems ?? 0).toLocaleString('es-ES')}
            </div>
          </div>
          <div className="rounded-xl border border-white/10 bg-slate-950/70 px-2.5 py-1.5">
            <div className="text-[9px] font-bold uppercase text-slate-400">Piedras ★</div>
            <div className="font-mono-num text-xs font-bold text-purple-300">
              {stonesCount}
            </div>
          </div>
          <div className="rounded-xl border border-white/10 bg-slate-950/70 px-2.5 py-1.5">
            <div className="text-[9px] font-bold uppercase text-slate-400">Salvaguardas</div>
            <div className="font-mono-num text-xs font-bold text-emerald-300">
              {safeguards}
            </div>
          </div>
          {CRAFTING_MATERIAL_IDS.map((mId) => {
            const mDef = ITEM_CATALOG[mId];
            const count = getMaterialCount(mId);
            const rar = getDisplayRarityForItem(mId);
            return (
              <div
                key={mId}
                className="flex items-center gap-1.5 rounded-xl border border-fuchsia-400/20 bg-slate-950/75 px-2 py-1"
                title={mDef.description}
              >
                <ItemIconBadge itemId={mId} rarity={rar} size="sm" />
                <div className="min-w-0">
                  <div className="truncate text-[9px] font-bold text-slate-300">
                    {mDef.name.replace(' de Ki', '').replace('Galáctica', 'Gal.')}
                  </div>
                  <div className="font-mono-num text-xs font-bold text-white">
                    {count}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Main Tabs */}
        <div className="mt-3.5 flex gap-2">
          <button
            type="button"
            onClick={() => {
              setMainTab('craft');
              setLastResult(null);
            }}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 font-display text-xs font-bold transition-all ${
              mainTab === 'craft'
                ? 'bg-gradient-to-r from-fuchsia-500 to-amber-500 text-slate-950 shadow-lg shadow-fuchsia-500/25'
                : 'border border-white/10 bg-slate-900/75 text-fuchsia-100 hover:bg-slate-800/80'
            }`}
          >
            <Flame className="h-4 w-4" />
            <span>Crafteo Especial (Evento)</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMainTab('enhance');
              setLastResult(null);
            }}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 font-display text-xs font-bold transition-all ${
              mainTab === 'enhance'
                ? 'bg-gradient-to-r from-purple-500 to-indigo-500 text-white shadow-lg shadow-purple-500/25'
                : 'border border-white/10 bg-slate-900/75 text-purple-100 hover:bg-slate-800/80'
            }`}
          >
            <Hammer className="h-4 w-4" />
            <span>Mejorar Equipo (Piedras)</span>
          </button>
        </div>

        {/* Body */}
        <div className="mt-4 flex-1 space-y-3 overflow-y-auto pr-1">
          {mainTab === 'craft' && (
            <>
              <div className="rounded-xl border border-fuchsia-400/25 bg-fuchsia-950/25 px-3.5 py-2.5 text-xs text-fuchsia-100/85">
                Los enemigos y élites de todo el universo sueltan <strong>Esencia de Ki</strong> y <strong>Aleación Galáctica</strong>. Los <strong>Jefes y Super Jefes</strong> otorgan <strong>Fragmentos Estelares</strong> y <strong>Núcleos Supremos</strong>.
              </div>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {CRAFTING_RECIPES.map((recipe) => {
                  const resDef = ITEM_CATALOG[recipe.resultItemId];
                  const rCfg = RARITY_CONFIG[recipe.targetRarity];
                  const hasZeni = player.zeni >= recipe.zeniCost;
                  const hasAllMats = recipe.materials.every(
                    (req) => getMaterialCount(req.itemId) >= req.count,
                  );
                  const canCraft = isInYardrat && hasZeni && hasAllMats && !busy;
                  const alreadyOwned = getMaterialCount(recipe.resultItemId) > 0;

                  return (
                    <div
                      key={recipe.id}
                      className={`flex flex-col justify-between rounded-2xl border p-4 transition-all ${rCfg.borderClass} bg-gradient-to-br from-slate-950/92 via-[#17102a]/90 to-slate-950/95`}
                    >
                      <div>
                        <div className="flex items-start gap-3">
                          <ItemIconBadge
                            itemId={recipe.resultItemId}
                            rarity={recipe.targetRarity}
                            size="lg"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="rounded bg-fuchsia-500/25 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-fuchsia-200">
                                {recipe.eventTag}
                              </span>
                              <span className={`text-[10px] font-bold ${rCfg.textClass}`}>
                                [{rCfg.label}]
                              </span>
                              {alreadyOwned && (
                                <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-bold text-emerald-300">
                                  En mochila
                                </span>
                              )}
                            </div>
                            <h3 className={`mt-1 font-display text-sm font-bold ${rCfg.textClass}`}>
                              {resDef.name}
                            </h3>
                            <p className="mt-0.5 text-[11px] leading-snug text-slate-300">
                              {recipe.lore}
                            </p>
                          </div>
                        </div>

                        {/* Bonuses */}
                        {resDef.bonuses && (
                          <div className="mt-2.5 flex flex-wrap gap-1.5 text-[10px] font-bold">
                            {resDef.bonuses.attack ? (
                              <span className="rounded border border-rose-400/35 bg-rose-950/40 px-2 py-0.5 text-rose-200">
                                +{resDef.bonuses.attack} ATK
                              </span>
                            ) : null}
                            {resDef.bonuses.defense ? (
                              <span className="rounded border border-sky-400/35 bg-sky-950/40 px-2 py-0.5 text-sky-200">
                                +{resDef.bonuses.defense} DEF
                              </span>
                            ) : null}
                            {resDef.bonuses.maxHp ? (
                              <span className="rounded border border-emerald-400/35 bg-emerald-950/40 px-2 py-0.5 text-emerald-200">
                                +{resDef.bonuses.maxHp} HP
                              </span>
                            ) : null}
                            {resDef.bonuses.maxKi ? (
                              <span className="rounded border border-cyan-400/35 bg-cyan-950/40 px-2 py-0.5 text-cyan-200">
                                +{resDef.bonuses.maxKi} KI
                              </span>
                            ) : null}
                          </div>
                        )}

                        {/* Material requirements */}
                        <div className="mt-3 space-y-1.5 border-t border-white/10 pt-2.5">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Materiales requeridos
                          </div>
                          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                            {recipe.materials.map((req) => {
                              const mDef = ITEM_CATALOG[req.itemId];
                              const owned = getMaterialCount(req.itemId);
                              const enough = owned >= req.count;
                              return (
                                <div
                                  key={req.itemId}
                                  className={`flex items-center justify-between rounded-lg border px-2 py-1 text-[11px] ${
                                    enough
                                      ? 'border-emerald-400/35 bg-emerald-950/25'
                                      : 'border-rose-400/30 bg-rose-950/20'
                                  }`}
                                >
                                  <span className="truncate text-slate-200">{mDef.name}</span>
                                  <span
                                    className={`ml-2 shrink-0 font-mono-num font-bold ${
                                      enough ? 'text-emerald-300' : 'text-rose-300'
                                    }`}
                                  >
                                    {owned}/{req.count}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/10 pt-2.5">
                        <div className="text-[11px]">
                          Costo:{' '}
                          <span
                            className={`font-mono-num font-bold ${
                              hasZeni ? 'text-amber-300' : 'text-rose-300'
                            }`}
                          >
                            {recipe.zeniCost.toLocaleString('es-ES')} Zeni
                          </span>
                        </div>
                        <button
                          type="button"
                          disabled={!canCraft}
                          onClick={() =>
                            void callApi('/api/uranai/craft', { recipeId: recipe.id })
                          }
                          className="rounded-xl bg-gradient-to-r from-fuchsia-500 to-amber-500 px-4 py-1.5 font-display text-xs font-bold text-slate-950 transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-500"
                        >
                          {busy ? 'Forjando...' : 'Craftear'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {mainTab === 'enhance' && (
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
                  No tienes piezas de equipamiento todavía. Craftea equipo especial arriba, compra en la Tienda NPC o derrota Jefes.
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {ownedGear.map((entry) => {
                      const def = ITEM_CATALOG[entry.id];
                      const meta = player.equipmentMeta?.[entry.id];
                      const rCfg = RARITY_CONFIG[meta?.rarity ?? 'comun'];
                      const selected = activeGearId === entry.id;
                      return (
                        <button
                          key={entry.id}
                          type="button"
                          onClick={() => {
                            setSelectedGearId(entry.id);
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

                  {activeGearId && (() => {
                    const def = ITEM_CATALOG[activeGearId];
                    const meta = player.equipmentMeta?.[activeGearId] ?? {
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
                                  disabled={!isInYardrat || busy || player.zeni < enhTier.goldCost || stonesCount < enhTier.stonesCost}
                                  onClick={() =>
                                    void callApi('/api/forge/enhance', {
                                      itemId: activeGearId,
                                      useSafeguard: enhTier.degradesOnFail && useSafeguard,
                                    })
                                  }
                                  className="rounded-xl bg-purple-500 px-5 py-2 font-display text-xs font-bold text-white hover:bg-purple-400 disabled:bg-slate-800 disabled:text-slate-500"
                                >
                                  {busy ? 'Reforzando...' : `Reforzar a +${enhTier.targetLevel}`}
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
                                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" />
                                  <span>Usar Piedra Salvaguarda (protege nivel en +4..+8)</span>
                                </label>
                                <button
                                  type="button"
                                  disabled={busy || (player.gems ?? 0) < 6}
                                  onClick={() => void callApi('/api/forge/buy-safeguard', { qty: 1 })}
                                  className="rounded bg-cyan-400 px-2.5 py-1 text-[10px] font-bold text-slate-950 disabled:bg-slate-800 disabled:text-slate-500"
                                >
                                  Comprar Salvaguarda (6 Crist.)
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
                                    disabled={!isInYardrat || busy || player.zeni < perfTier.zeniCost || stonesCount < perfTier.stonesCost}
                                    onClick={() =>
                                      void callApi('/api/forge/perforate', { itemId: activeGearId })
                                    }
                                    className="rounded-xl bg-amber-500 px-4 py-2 font-display text-xs font-bold text-slate-950 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500"
                                  >
                                    {busy ? 'Perforando...' : `Perforar ${perfTier.targetStar}★`}
                                  </button>
                                  {oldTier && (
                                    <button
                                      type="button"
                                      disabled={!isInYardrat || busy || player.zeni < oldTier.zeniCost || stonesCount < oldTier.stonesCost}
                                      onClick={() => void handleStarUpgrade()}
                                      className="inline-flex items-center gap-1 rounded-xl border border-purple-400/50 bg-purple-950/60 px-3 py-2 font-display text-[11px] font-bold text-purple-200 hover:bg-purple-900/60 disabled:opacity-40"
                                    >
                                      <Star className="h-3.5 w-3.5" />
                                      <span>Mejora {oldTier.targetStar}★</span>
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
                                <span className="ml-2 inline-flex flex-wrap gap-1">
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
                                        disabled={!isInYardrat || busy || owned <= 0 || socketed.length >= meta.stars}
                                        onClick={() =>
                                          void callApi('/api/forge/socket', {
                                            itemId: activeGearId,
                                            gemColor: color,
                                          })
                                        }
                                        className="rounded bg-emerald-500 px-2 py-1 text-[10px] font-bold text-slate-950 disabled:bg-slate-800 disabled:text-slate-500"
                                      >
                                        Engarzar
                                      </button>
                                      <button
                                        type="button"
                                        disabled={busy || (player.gems ?? 0) < g.priceGems}
                                        onClick={() =>
                                          void callApi('/api/forge/buy-gem', {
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
                      </div>
                    );
                  })()}
                </>
              )}
            </div>
          )}

          {lastResult?.message && (
            <div
              className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
                lastResult.upgraded
                  ? 'border-emerald-400/70 bg-emerald-950/50 text-emerald-200'
                  : 'border-rose-400/60 bg-rose-950/45 text-rose-200'
              }`}
            >
              {lastResult.message}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
