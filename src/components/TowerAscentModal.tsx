import { ArrowDown, Cloud, Crown, Lock, Sparkles, X } from 'lucide-react';
import type { PlayerState } from '../shared/types.ts';

interface TowerAscentModalProps {
  player: PlayerState;
  currentDeck: 'ground' | 'karin' | 'kami';
  onAscendKarin: () => void;
  onAscendKami: () => void;
  onEnterTimeChamber: () => Promise<void>;
  onTravelKaiosama: () => Promise<void>;
  onDescendGround: () => void;
  onClose: () => void;
}

export function TowerAscentModal({
  player,
  currentDeck,
  onAscendKarin,
  onAscendKami,
  onEnterTimeChamber,
  onTravelKaiosama,
  onDescendGround,
  onClose,
}: TowerAscentModalProps) {
  const canKaiosama = player.powerLevel >= 3500;
  const timeChamberUnlocked = Boolean(player.timeChamberUnlocked);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/65 p-4 backdrop-blur-[2px]">
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-sky-400/35 hud-surface-strong shadow-[0_24px_80px_rgba(0,0,0,0.75)]">
        <div className="flex items-start justify-between border-b border-white/10 bg-gradient-to-r from-sky-500/25 via-amber-400/15 to-transparent px-6 py-4">
          <div>
            <h2 className="font-display text-xl font-extrabold tracking-wide text-white drop-shadow">
              Torre de Karin · Ascenso Sagrado
            </h2>
            <p className="mt-0.5 text-xs text-sky-100/90">
              Upa, Guardián de la Torre · Poder actual:{' '}
              <strong className="font-mono-num text-amber-300">
                {player.powerLevel.toLocaleString('es-ES')}
              </strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ascenso"
            className="rounded-lg border border-white/10 bg-black/25 p-1.5 text-slate-300 transition hover:bg-white/15 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-3 p-5">
          {/* Torre de Karin */}
          <div className="flex items-center justify-between gap-3 rounded-xl border border-sky-400/30 bg-slate-950/75 p-4">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <Cloud className="h-4 w-4 text-sky-300" />
                <span className="font-display text-sm font-bold text-white">
                  Santuario de Karin
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-300">
                Sube a la terraza entre las nubes en lo alto del pilar sagrado de la Torre de Karin.
              </p>
            </div>
            <button
              type="button"
              disabled={currentDeck === 'karin'}
              onClick={() => {
                onAscendKarin();
                onClose();
              }}
              className="shrink-0 rounded-xl bg-gradient-to-r from-sky-500 to-cyan-400 px-4 py-2 font-display text-xs font-bold text-slate-950 shadow transition hover:brightness-110 disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-500"
            >
              {currentDeck === 'karin' ? 'Aquí' : 'Subir'}
            </button>
          </div>

          {/* Palacio de Kamisama */}
          <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-300/35 bg-slate-950/75 p-4">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <Crown className="h-4 w-4 text-amber-300" />
                <span className="font-display text-sm font-bold text-white">
                  Palacio de Kamisama
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-300">
                Asciende hasta la cima celestial sobre las nubes y contempla toda Cumbre de Karin desde el palacio blanco.
              </p>
            </div>
            <button
              type="button"
              disabled={currentDeck === 'kami'}
              onClick={() => {
                onAscendKami();
                onClose();
              }}
              className="shrink-0 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 px-4 py-2 font-display text-xs font-bold text-slate-950 shadow transition hover:brightness-110 disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-500"
            >
              {currentDeck === 'kami' ? 'Aquí' : 'Subir'}
            </button>
          </div>

          {/* Habitación del Tiempo (AFK sin combate) */}
          <div
            className={`flex items-center justify-between gap-3 rounded-xl border p-4 ${
              timeChamberUnlocked
                ? 'border-cyan-300/40 bg-slate-950/75'
                : 'border-red-400/35 bg-slate-950/80'
            }`}
          >
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                {timeChamberUnlocked ? (
                  <Sparkles className="h-4 w-4 text-cyan-200" />
                ) : (
                  <Lock className="h-4 w-4 text-red-300" />
                )}
                <span className="font-display text-sm font-bold text-white">
                  Habitación del Tiempo (AFK)
                </span>
                {timeChamberUnlocked ? (
                  <span className="rounded bg-cyan-500/20 px-1.5 py-0.5 text-[10px] font-bold text-cyan-200">
                    Desbloqueada
                  </span>
                ) : (
                  <span className="rounded bg-red-500/20 px-1.5 py-0.5 text-[10px] font-bold text-red-200">
                    Vence a Mr. Popo
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-slate-300">
                {timeChamberUnlocked
                  ? 'Zona de entrenamiento pasivo dentro del Palacio de Kamisama. Gana Poder, Potencial y Zeni de forma moderada (sin drops de equipamiento).'
                  : 'Bloqueada. Sube al Palacio de Kamisama, habla con Kaiosama y elige pelear con Mr. Popo para desbloquearla.'}
              </p>
            </div>
            <button
              type="button"
              onClick={async () => {
                await onEnterTimeChamber();
                if (timeChamberUnlocked) onClose();
              }}
              className={`shrink-0 rounded-xl px-4 py-2 font-display text-xs font-bold shadow transition hover:brightness-110 ${
                timeChamberUnlocked
                  ? 'bg-gradient-to-r from-cyan-400 to-sky-300 text-slate-950'
                  : 'border border-red-400/40 bg-slate-800 text-red-200'
              }`}
            >
              {timeChamberUnlocked ? 'Entrar' : 'Bloqueada'}
            </button>
          </div>

          {/* Camino de la Serpiente -> Planeta de Kaiosama */}
          <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-400/35 bg-slate-950/75 p-4">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-emerald-300" />
                <span className="font-display text-sm font-bold text-white">
                  Planeta de Kaiosama
                </span>
                <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-emerald-200">
                  Req. 3,500 PL
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-300">
                Cruza el Camino de la Serpiente directo hacia la Pradera de Kaiosama (requiere el pase del Reino Divino).
              </p>
            </div>
            <button
              type="button"
              onClick={async () => {
                await onTravelKaiosama();
                onClose();
              }}
              className={`shrink-0 rounded-xl px-4 py-2 font-display text-xs font-bold shadow transition hover:brightness-110 ${
                canKaiosama
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950'
                  : 'border border-white/10 bg-slate-800 text-slate-300'
              }`}
            >
              Ir
            </button>
          </div>

          {currentDeck !== 'ground' && (
            <button
              type="button"
              onClick={() => {
                onDescendGround();
                onClose();
              }}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 py-2.5 font-display text-xs font-bold text-slate-100 transition hover:bg-white/15"
            >
              <ArrowDown className="h-4 w-4" />
              <span>Bajar al suelo (Cumbre de Karin)</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
