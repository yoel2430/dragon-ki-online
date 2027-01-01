import { Lock, Sparkles, Unlock, X } from 'lucide-react';
import { useState } from 'react';
import { POWER_LIMIT_TIERS, getPowerLimitForTier } from '../shared/gameConfig.ts';
import type { PlayerState } from '../shared/types.ts';

interface GranPatriarcaModalProps {
  player: PlayerState;
  onUnlockLimit: () => Promise<{ ok: boolean; message?: string }>;
  onClose: () => void;
}

export function GranPatriarcaModal({
  player,
  onUnlockLimit,
  onClose,
}: GranPatriarcaModalProps) {
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const currentTier = Math.max(
    0,
    Math.min(POWER_LIMIT_TIERS.length - 1, Math.round(player.powerLimitTier ?? 0)),
  );
  const currentLimit = player.powerLimit ?? getPowerLimitForTier(currentTier);
  const nextTierCfg = POWER_LIMIT_TIERS[currentTier + 1] ?? null;
  const stonesCount = player.inventory.find((i) => i.id === 'piedra_mejora')?.count ?? 0;
  const ownedGems = Math.max(0, Math.round(player.gems ?? 0));
  const maxTierCfg = POWER_LIMIT_TIERS[POWER_LIMIT_TIERS.length - 1];
  const inNamek = player.zoneId === 'planeta_namek';
  const canAfford =
    nextTierCfg !== null &&
    inNamek &&
    player.zeni >= nextTierCfg.costZeni &&
    stonesCount >= nextTierCfg.costStones &&
    ownedGems >= nextTierCfg.costGems;

  const handleUnlock = async () => {
    if (!canAfford || busy) return;
    setBusy(true);
    try {
      const res = await onUnlockLimit();
      if (res.message) setFeedback(res.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/65 p-4">
      <div className="max-h-[90vh] w-full max-w-[560px] overflow-y-auto rounded-2xl hud-surface-strong p-6 shadow-2xl">
        <div className="flex items-start justify-between border-b border-white/10 pb-3.5">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Planeta Namek · Ritual Sagrado</span>
            </div>
            <h2 className="mt-0.5 font-display text-xl font-bold text-white">
              El Gran Patriarca
            </h2>
            <p className="mt-1 text-xs text-slate-300">
              Tu poder está sellado temporalmente. Ofrece Zeni, Piedras ★ y Cristales para despertar tu potencial oculto y elevar tu límite máximo de PL.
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

        {/* Current status */}
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-emerald-400/35 bg-emerald-950/35 p-3">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-emerald-200">
              Poder / Límite Actual
            </div>
            <div className="font-mono-num mt-1 text-lg font-bold text-white">
              {player.powerLevel.toLocaleString('es-ES')} / {currentLimit.toLocaleString('es-ES')}
            </div>
            <div className="text-[11px] text-emerald-300">
              {POWER_LIMIT_TIERS[currentTier].label}
            </div>
          </div>
          <div className="rounded-xl border border-white/10 bg-slate-950/75 p-3">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Tus Recursos
            </div>
            <div className="font-mono-num mt-1 text-sm font-bold text-amber-300">
              {player.zeni.toLocaleString('es-ES')} Zeni
            </div>
            <div className="font-mono-num text-xs font-bold text-purple-300">
              {stonesCount} Piedras ★ · <span className="text-cyan-300">{ownedGems.toLocaleString('es-ES')} Cristales</span>
            </div>
          </div>
        </div>

        {feedback && (
          <div className="mt-3 rounded-xl border border-emerald-400/50 bg-emerald-950/50 px-3.5 py-2 text-xs font-semibold text-emerald-200">
            {feedback}
          </div>
        )}

        {/* Next break action */}
        {nextTierCfg ? (
          <div className="mt-4 rounded-2xl border border-amber-400/50 bg-amber-950/25 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                  Siguiente Despertar
                </div>
                <div className="font-display text-base font-bold text-white">
                  {nextTierCfg.label} →{' '}
                  <span className="font-mono-num text-emerald-300">
                    {nextTierCfg.maxPL.toLocaleString('es-ES')} PL
                  </span>
                </div>
                <div className="mt-1 text-xs text-slate-200">
                  Costo:{' '}
                  <span
                    className={`font-mono-num font-bold ${
                      player.zeni >= nextTierCfg.costZeni ? 'text-amber-300' : 'text-red-400'
                    }`}
                  >
                    {nextTierCfg.costZeni.toLocaleString('es-ES')} Zeni
                  </span>{' '}
                  +{' '}
                  <span
                    className={`font-mono-num font-bold ${
                      stonesCount >= nextTierCfg.costStones ? 'text-purple-300' : 'text-red-400'
                    }`}
                  >
                    {nextTierCfg.costStones} Piedras ★
                  </span>{' '}
                  +{' '}
                  <span
                    className={`font-mono-num font-bold ${
                      ownedGems >= nextTierCfg.costGems ? 'text-cyan-300' : 'text-red-400'
                    }`}
                  >
                    {nextTierCfg.costGems} Cristales
                  </span>
                </div>
              </div>
              <button
                type="button"
                disabled={!canAfford || busy}
                onClick={() => void handleUnlock()}
                className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 px-4 py-2.5 font-display text-xs font-bold text-slate-950 shadow-lg hover:brightness-110 disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-500"
              >
                <Unlock className="h-4 w-4" />
                <span>{busy ? 'Despertando...' : 'Desbloquear Límite'}</span>
              </button>
            </div>
            {!inNamek && (
              <p className="mt-2 text-[11px] font-semibold text-red-300">
                Debes estar en el Planeta Namek para recibir el ritual.
              </p>
            )}
          </div>
        ) : (
          <div className="mt-4 rounded-xl border border-yellow-400/50 bg-yellow-950/35 p-4 text-center font-display text-sm font-bold text-yellow-200">
            ¡Alcanzaste el límite máximo ({maxTierCfg.maxPL.toLocaleString('es-ES')} PL)!
          </div>
        )}

        {/* Full tier ladder */}
        <div className="mt-4 space-y-1.5">
          {POWER_LIMIT_TIERS.map((t) => {
            const unlocked = t.tier <= currentTier;
            const isNext = t.tier === currentTier + 1;
            return (
              <div
                key={t.tier}
                className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs ${
                  unlocked
                    ? 'border-emerald-500/35 bg-emerald-950/20 text-emerald-200'
                    : isNext
                      ? 'border-amber-400/50 bg-amber-950/25 text-white'
                      : 'border-white/10 bg-slate-950/60 text-slate-400'
                }`}
              >
                <div className="flex items-center gap-2">
                  {unlocked ? (
                    <Unlock className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Lock className="h-3.5 w-3.5 text-slate-500" />
                  )}
                  <span className="font-semibold">{t.label}</span>
                </div>
                <div className="flex items-center gap-3 font-mono-num">
                  <span className="font-bold">{t.maxPL.toLocaleString('es-ES')} PL</span>
                  {t.tier > 0 && (
                    <span className="text-[10px] opacity-85">
                      {t.costZeni.toLocaleString('es-ES')} Z · {t.costStones}★ ·{' '}
                      <span className="text-cyan-300">{t.costGems} C</span>
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
