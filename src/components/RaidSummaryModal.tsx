import { Award, CheckCircle2, Clock, Sparkles, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { RARITY_CONFIG } from '../shared/gameConfig.ts';
import type { RaidRunSummary } from '../shared/types.ts';

interface RaidSummaryModalProps {
  summary: RaidRunSummary;
  stillInsideRaid: boolean;
  onReturnNow: () => void;
  onClose: () => void;
}

export function RaidSummaryModal({
  summary,
  stillInsideRaid,
  onReturnNow,
  onClose,
}: RaidSummaryModalProps) {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, []);

  const secondsLeft =
    stillInsideRaid && summary.returnCountdownEndsAt
      ? Math.max(0, Math.ceil((summary.returnCountdownEndsAt - now) / 1000))
      : 0;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="flex max-h-[88vh] w-full max-w-[660px] flex-col overflow-hidden rounded-2xl border border-yellow-200/55 hud-surface-strong shadow-[0_28px_90px_rgba(0,0,0,0.88)]">
        {/* Hero */}
        <div className="flex items-start justify-between border-b border-yellow-200/25 bg-gradient-to-r from-indigo-950/95 via-purple-950/85 to-amber-950/75 px-6 py-4">
          <div>
            <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-yellow-200">
              <Award className="h-4 w-4 text-yellow-300" />
              <span>Raid del Futuro · Dificultad {summary.difficultyLabel}</span>
            </div>
            <h2 className="mt-1 font-display text-2xl font-extrabold text-white">
              {summary.completed ? '¡Raid Completada! (10/10 Zonas)' : `Resumen de Raid (${summary.zonesCleared}/${summary.totalZones})`}
            </h2>
          </div>
          {!stillInsideRaid && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-white/10 bg-slate-900/70 p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Countdown Banner */}
        <div
          className={`flex items-center justify-between gap-3 border-b px-6 py-2.5 text-xs font-bold ${
            stillInsideRaid
              ? 'border-sky-400/35 bg-sky-950/55 text-sky-100'
              : 'border-emerald-400/35 bg-emerald-950/45 text-emerald-100'
          }`}
        >
          <div className="flex items-center gap-2">
            {stillInsideRaid ? (
              <>
                <Clock className="h-4 w-4 animate-pulse text-sky-300" />
                <span>
                  Regresando con <strong className="text-white">Trunks del Futuro</strong> en{' '}
                  <span className="font-mono-num text-base text-yellow-200">{secondsLeft}s</span>
                </span>
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                <span>Has regresado con Trunks del Futuro en Templo Pybara.</span>
              </>
            )}
          </div>
          {stillInsideRaid && (
            <button
              type="button"
              onClick={onReturnNow}
              className="rounded-lg bg-sky-400 px-3 py-1 font-display text-[11px] font-extrabold text-slate-950 hover:bg-sky-300"
            >
              Volver Ahora
            </button>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {/* Totals */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-xl border border-amber-400/30 bg-slate-950/80 p-3 text-center">
              <div className="text-[10px] uppercase text-slate-400">Zeni</div>
              <div className="font-mono-num text-sm font-extrabold text-amber-300">
                +{summary.totalZeniEarned.toLocaleString('es-ES')}
              </div>
            </div>
            <div className="rounded-xl border border-sky-400/30 bg-slate-950/80 p-3 text-center">
              <div className="text-[10px] uppercase text-slate-400">Poder (PL)</div>
              <div className="font-mono-num text-sm font-extrabold text-sky-300">
                +{summary.totalPlEarned.toLocaleString('es-ES')}
              </div>
            </div>
            <div className="rounded-xl border border-fuchsia-400/30 bg-slate-950/80 p-3 text-center">
              <div className="text-[10px] uppercase text-slate-400">Cristales</div>
              <div className="font-mono-num text-sm font-extrabold text-fuchsia-300">
                +{summary.totalGemsEarned}
              </div>
            </div>
            <div className="rounded-xl border border-rose-400/30 bg-slate-950/80 p-3 text-center">
              <div className="text-[10px] uppercase text-slate-400">Jefes</div>
              <div className="font-mono-num text-sm font-extrabold text-rose-300">
                {summary.bossesDefeated}
              </div>
            </div>
          </div>

          {/* Materials earned */}
          <div>
            <h3 className="mb-1.5 flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider text-fuchsia-200">
              <Sparkles className="h-3.5 w-3.5 text-fuchsia-300" />
              <span>Materiales Conseguidos (Uranai Baba)</span>
            </h3>
            {summary.materials.length > 0 ? (
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {summary.materials.map((m, i) => {
                  const rCfg = RARITY_CONFIG[m.rarity];
                  return (
                    <div
                      key={`${m.label}_${i}`}
                      className="flex items-center justify-between rounded-lg border bg-slate-950/80 px-3 py-2 text-xs"
                      style={{ borderColor: `${rCfg.colorHex}66` }}
                    >
                      <span className="truncate font-semibold" style={{ color: rCfg.colorHex }}>
                        {m.label}
                      </span>
                      <span className="ml-2 shrink-0 font-mono-num font-bold text-white">×{m.count}</span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="rounded-lg border border-white/10 bg-slate-950/60 px-3 py-2 text-xs text-slate-400">
                No se registraron materiales adicionales.
              </p>
            )}
          </div>

          {/* Equipment / Loot earned */}
          <div>
            <h3 className="mb-1.5 font-display text-xs font-bold uppercase tracking-wider text-amber-200">
              Botín y Equipamiento Conseguido
            </h3>
            {summary.lootItems.length > 0 ? (
              <div className="max-h-48 space-y-1.5 overflow-y-auto pr-1">
                {summary.lootItems.map((it, i) => {
                  const rCfg = RARITY_CONFIG[it.rarity];
                  return (
                    <div
                      key={`${it.label}_${i}`}
                      className="flex items-center justify-between rounded-lg border bg-slate-950/85 px-3 py-1.5 text-xs"
                      style={{ borderColor: `${rCfg.colorHex}77` }}
                    >
                      <div className="min-w-0">
                        <span className="font-semibold text-white">{it.label}</span>
                        <span
                          className="ml-2 rounded px-1.5 py-0.5 text-[9px] font-bold uppercase"
                          style={{ backgroundColor: `${rCfg.colorHex}26`, color: rCfg.colorHex }}
                        >
                          {rCfg.label}
                        </span>
                      </div>
                      <span className="ml-2 shrink-0 font-mono-num font-bold text-amber-200">×{it.count}</span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="rounded-lg border border-white/10 bg-slate-950/60 px-3 py-2 text-xs text-slate-400">
                Revisa tu inventario para ver todo el equipo recogido.
              </p>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end border-t border-white/10 bg-slate-950/90 px-5 py-3">
          {stillInsideRaid ? (
            <button
              type="button"
              onClick={onReturnNow}
              className="rounded-xl bg-gradient-to-r from-sky-500 to-blue-500 px-5 py-2 font-display text-xs font-extrabold text-white hover:brightness-110"
            >
              Volver con Trunks ({secondsLeft}s)
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-5 py-2 font-display text-xs font-extrabold text-slate-950 hover:brightness-110"
            >
              Cerrar Resumen
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
