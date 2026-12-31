import { ArrowUpCircle, Clock, Heart, Leaf, Sparkles, Sprout, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  SENZU_LEVEL_TABLE,
  SENZU_MAX_LEVEL,
  SENZU_SPROUT_INTERVAL_MS,
  formatSenzuDuration,
  syncSenzuPlantState,
} from '../shared/gameConfig.ts';
import type { PlayerState } from '../shared/types.ts';

interface SenzuPlantModalProps {
  player: PlayerState;
  onHarvest: () => Promise<{ ok: boolean; message?: string }>;
  onUpgrade: () => Promise<{ ok: boolean; message?: string }>;
  onClose: () => void;
}

export function SenzuPlantModal({
  player,
  onHarvest,
  onUpgrade,
  onClose,
}: SenzuPlantModalProps) {
  const [now, setNow] = useState(() => Date.now());
  const [busy, setBusy] = useState<'harvest' | 'upgrade' | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const t = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(t);
  }, []);

  const { plant } = syncSenzuPlantState(player.senzuPlant, player.senzuLevel, now);
  const currentLevel = plant.level;
  const entry = SENZU_LEVEL_TABLE[currentLevel] ?? SENZU_LEVEL_TABLE[1];
  const nextEntry = currentLevel < SENZU_MAX_LEVEL ? SENZU_LEVEL_TABLE[currentLevel + 1] : null;
  const bagCount = player.inventory.find((i) => i.id === 'senzu')?.count ?? 0;

  const isFull = plant.readyBeans >= plant.maxBeans;
  const sproutElapsedMs = Math.max(0, Math.min(SENZU_SPROUT_INTERVAL_MS, now - plant.lastSproutAt));
  const sproutRemainingMs = isFull ? 0 : Math.max(0, SENZU_SPROUT_INTERVAL_MS - sproutElapsedMs);
  const sproutPct = isFull ? 100 : (sproutElapsedMs / SENZU_SPROUT_INTERVAL_MS) * 100;

  const isUpgrading = Boolean(plant.upgradingToLevel && plant.upgradeEndsAt && plant.upgradeEndsAt > now);
  const upgradeTotalMs = Math.max(
    1000,
    (plant.upgradeEndsAt ?? 0) - (plant.upgradeStartedAt ?? 0) || entry.upgradeDurationMs || 1000,
  );
  const upgradeRemainingMs = isUpgrading ? Math.max(0, (plant.upgradeEndsAt ?? 0) - now) : 0;
  const upgradePct = isUpgrading
    ? Math.min(100, Math.max(0, ((upgradeTotalMs - upgradeRemainingMs) / upgradeTotalMs) * 100))
    : 0;
  const upgradeTargetEntry = plant.upgradingToLevel ? SENZU_LEVEL_TABLE[plant.upgradingToLevel] : nextEntry;

  const canAfford = nextEntry ? player.zeni >= entry.upgradeCostZeni : false;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4 backdrop-blur-[2px]">
      <div className="w-full max-w-[560px] overflow-hidden rounded-2xl border border-emerald-400/45 hud-surface-strong shadow-[0_24px_80px_rgba(0,0,0,0.75)]">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-emerald-400/20 bg-gradient-to-r from-emerald-500/25 via-green-600/15 to-transparent px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-emerald-300/50 bg-emerald-950/75 shadow-inner">
              <Sprout className="h-6 w-6 text-emerald-300" />
            </div>
            <div>
              <h2 className="font-display text-xl font-extrabold text-emerald-200">
                Planta de Semillas del Ermitaño
              </h2>
              <p className="mt-0.5 text-xs text-emerald-100/80">
                Aldea Aru · Nivel{' '}
                <strong className="font-mono-num text-white">
                  {currentLevel} / {SENZU_MAX_LEVEL}
                </strong>{' '}
                · En tu bolsa:{' '}
                <strong className="font-mono-num text-amber-300">{bagCount}</strong>{' '}
                · Zeni:{' '}
                <strong className="font-mono-num text-amber-300">
                  {player.zeni.toLocaleString('es-ES')}
                </strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="rounded-lg border border-white/10 bg-black/25 p-1.5 text-slate-300 transition hover:bg-white/15 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          {/* Cosecha de Semillas (5 base + 1 cada 5 min) */}
          <div className="rounded-2xl border border-emerald-400/35 bg-emerald-950/35 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Leaf className="h-4 w-4 text-emerald-300" />
                <span className="font-display text-sm font-bold text-white">
                  Cosecha disponible
                </span>
              </div>
              <span className="rounded-lg border border-emerald-400/40 bg-emerald-900/50 px-2.5 py-0.5 font-mono-num text-xs font-bold text-emerald-200">
                {plant.readyBeans} / {plant.maxBeans} semillas
              </span>
            </div>

            {/* Bean pod slots */}
            <div className="mt-3 grid grid-cols-5 gap-2">
              {Array.from({ length: plant.maxBeans }).map((_, idx) => {
                const ready = idx < plant.readyBeans;
                return (
                  <div
                    key={idx}
                    className={`flex flex-col items-center justify-center rounded-xl border py-2.5 transition ${
                      ready
                        ? 'border-emerald-300/70 bg-gradient-to-b from-emerald-500/30 to-emerald-900/50 shadow-[0_0_16px_rgba(52,211,153,0.28)]'
                        : 'border-white/10 bg-slate-950/60 opacity-70'
                    }`}
                  >
                    <div
                      className={`h-5 w-4 rounded-full transition ${
                        ready
                          ? 'bg-gradient-to-br from-lime-200 via-emerald-400 to-green-700 shadow-[0_0_10px_#34d399]'
                          : 'border border-dashed border-emerald-500/40 bg-slate-900'
                      }`}
                    />
                    <span
                      className={`mt-1 text-[10px] font-bold ${
                        ready ? 'text-emerald-200' : 'text-slate-400'
                      }`}
                    >
                      {ready ? 'Lista' : 'Brote'}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* 5-min sprout countdown */}
            <div className="mt-3">
              <div className="flex items-center justify-between text-[11px]">
                <span className="inline-flex items-center gap-1 text-emerald-100/80">
                  <Clock className="h-3.5 w-3.5 text-emerald-300" />
                  {isFull
                    ? 'Planta llena · Recoge tus semillas para que broten más'
                    : 'Siguiente semilla brota en:'}
                </span>
                {!isFull && (
                  <span className="font-mono-num font-bold text-amber-300">
                    {formatSenzuDuration(sproutRemainingMs)}
                  </span>
                )}
              </div>
              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-900">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 via-lime-400 to-emerald-300 transition-all duration-300"
                  style={{ width: `${sproutPct}%` }}
                />
              </div>
            </div>

            <button
              type="button"
              disabled={plant.readyBeans <= 0 || busy !== null}
              onClick={async () => {
                setBusy('harvest');
                try {
                  await onHarvest();
                } finally {
                  setBusy(null);
                }
              }}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-lime-300 py-2.5 font-display text-sm font-bold text-slate-950 shadow transition hover:brightness-110 disabled:bg-slate-800 disabled:bg-none disabled:text-slate-500"
            >
              <Sparkles className="h-4 w-4" />
              {plant.readyBeans > 0
                ? `Recoger ${plant.readyBeans} Semilla${plant.readyBeans === 1 ? '' : 's'} del Ermitaño`
                : 'Esperando próximo brote (5 min)'}
            </button>
          </div>

          {/* Curación actual & Mejora con Temporizador (Planta + Semillas) */}
          <div className="rounded-2xl border border-amber-400/35 bg-slate-950/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Heart className="h-4 w-4 text-emerald-300" />
                <span className="font-display text-sm font-bold text-white">
                  Mejora de Planta y Semillas
                </span>
              </div>
              <span className="text-xs text-emerald-200">
                Cura actual: <strong>{entry.label}</strong>
              </span>
            </div>

            {isUpgrading && upgradeTargetEntry ? (
              <div className="mt-3 rounded-xl border border-amber-300/45 bg-amber-950/35 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-xs font-bold text-amber-200">
                    Mejorando a Nivel {plant.upgradingToLevel} ({upgradeTargetEntry.label} · Cap. {upgradeTargetEntry.capacity})
                  </span>
                  <span className="font-mono-num text-sm font-bold text-amber-300">
                    {formatSenzuDuration(upgradeRemainingMs)}
                  </span>
                </div>
                <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-900">
                  <div
                    className="h-full bg-gradient-to-r from-amber-500 via-yellow-300 to-amber-200 transition-all duration-300"
                    style={{ width: `${upgradePct}%` }}
                  />
                </div>
                <p className="mt-1.5 text-[11px] text-amber-100/80">
                  Al terminar el temporizador, subirán de nivel tanto la planta como tus Semillas del Ermitaño.
                </p>
              </div>
            ) : nextEntry ? (
              <div className="mt-3 space-y-3">
                <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
                  <div className="rounded-xl border border-white/10 bg-white/5 p-2">
                    <div className="text-slate-400">Próxima cura</div>
                    <div className="mt-0.5 font-mono-num font-bold text-emerald-300">
                      {nextEntry.label}
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/5 p-2">
                    <div className="text-slate-400">Capacidad</div>
                    <div className="mt-0.5 font-mono-num font-bold text-white">
                      {plant.maxBeans} → {nextEntry.capacity}
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/5 p-2">
                    <div className="text-slate-400">Tiempo</div>
                    <div className="mt-0.5 font-mono-num font-bold text-amber-300">
                      {formatSenzuDuration(entry.upgradeDurationMs)}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!canAfford || busy !== null}
                  onClick={async () => {
                    setBusy('upgrade');
                    try {
                      await onUpgrade();
                    } finally {
                      setBusy(null);
                    }
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 py-2.5 font-display text-sm font-bold text-slate-950 shadow transition hover:brightness-110 disabled:bg-slate-800 disabled:bg-none disabled:text-slate-500"
                >
                  <ArrowUpCircle className="h-4 w-4" />
                  Mejorar Planta y Semillas a Nv.{currentLevel + 1} ·{' '}
                  {entry.upgradeCostZeni.toLocaleString('es-ES')} Zeni
                </button>
              </div>
            ) : (
              <div className="mt-3 rounded-xl border border-emerald-300/50 bg-emerald-900/40 p-3 text-center font-display text-xs font-bold text-emerald-200">
                ¡Nivel Máximo alcanzado! (Nv.10 · Cura 100% HP/KI · 10 semillas)
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
