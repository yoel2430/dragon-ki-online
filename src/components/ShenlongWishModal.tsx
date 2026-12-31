import { Clock, Sparkles, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { WISH_CATALOG } from '../shared/gameConfig.ts';
import { DRAGON_WISH_TIMER_MS } from '../shared/nroSkills.ts';
import type { PlayerState, WishId } from '../shared/types.ts';

interface ShenlongWishModalProps {
  player: PlayerState;
  onSelectWish: (wishId: WishId, wishIds?: WishId[]) => void;
  onToggleAura?: () => Promise<void>;
  onClose: () => void;
}

export function ShenlongWishModal({
  player,
  onSelectWish,
  onToggleAura,
  onClose,
}: ShenlongWishModalProps) {
  const isAtAltar =
    player.zoneId === 'pueblo_aru' && (player.currentSubZoneId ?? 'aldea_aru') === 'aldea_aru';
  const [now, setNow] = useState(() => Date.now());
  const [openedAt] = useState(() => Date.now());
  const [auraBusy, setAuraBusy] = useState(false);

  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(t);
  }, []);

  const cdRemainingMs = Math.max(0, (player.dragonSummonCooldownUntil ?? 0) - now);
  const onCooldown = cdRemainingMs > 0;
  const hasAllBalls = player.dragonBalls.length >= 7;
  const ready = hasAllBalls && !onCooldown && isAtAltar;
  const timerRemSec = Math.max(0, Math.ceil((openedAt + DRAGON_WISH_TIMER_MS - now) / 1000));

  useEffect(() => {
    if (ready && timerRemSec <= 0) {
      onClose();
    }
  }, [ready, timerRemSec, onClose]);

  const formatCd = (ms: number) => {
    const totalSec = Math.ceil(ms / 1000);
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    return `${h}h ${m.toString().padStart(2, '0')}m ${s.toString().padStart(2, '0')}s`;
  };

  const handlePick = (wishId: WishId) => {
    if (!ready) return;
    onSelectWish(wishId, [wishId]);
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4">
      <div className="max-h-[90vh] w-full max-w-[580px] overflow-y-auto rounded-2xl border border-emerald-400/50 bg-[#071f1a] p-6 shadow-2xl">
        <div className="flex items-start justify-between border-b border-emerald-400/20 pb-3.5">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-yellow-300" />
              <h2 className="font-display text-xl font-bold text-yellow-300">
                Altar de Shenlong · Aldea Aru
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-emerald-100/80">
              Esferas reunidas: {player.dragonBalls.length} / 7 ·{' '}
              {onCooldown
                ? `En enfriamiento: ${formatCd(cdRemainingMs)}`
                : !isAtAltar
                  ? 'El Altar del Dragón solo se encuentra en Aldea Aru.'
                  : ready
                    ? '¡Ya puedes invocar al Dragón Eterno y elegir tu deseo!'
                    : 'Las esferas 1★–5★ reaparecen cada 30 min en todos los planetas.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar altar"
            className="rounded-lg p-1.5 text-emerald-200/70 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Countdown / Cooldown / Location bar */}
        {!isAtAltar ? (
          <div className="mt-3 flex items-center justify-center gap-2 rounded-lg border border-emerald-400/40 bg-emerald-950/50 py-1.5 text-xs font-semibold text-emerald-200">
            <span>Para invocar a Shenlong, ve al Altar del Dragón en Aldea Aru.</span>
          </div>
        ) : ready ? (
          <div className="mt-3 flex items-center justify-center gap-2 rounded-lg border border-yellow-400/40 bg-yellow-950/35 py-1.5 text-xs font-bold text-yellow-200">
            <Clock className="h-3.5 w-3.5" />
            <span className="font-mono-num">Tiempo restante para pedir tu deseo: {timerRemSec}s</span>
          </div>
        ) : onCooldown ? (
          <div className="mt-3 flex items-center justify-center gap-2 rounded-lg border border-amber-400/40 bg-amber-950/40 py-1.5 text-xs font-bold text-amber-200">
            <Clock className="h-3.5 w-3.5" />
            <span className="font-mono-num">Próxima invocación disponible en: {formatCd(cdRemainingMs)}</span>
          </div>
        ) : null}

        {/* 7 Star Progress Dots */}
        <div className="mt-4 flex flex-col items-center gap-2">
          <div className="flex items-center justify-center gap-2.5">
            {[1, 2, 3, 4, 5, 6, 7].map((star) => {
              const owned = player.dragonBalls.includes(star);
              const isRR = star >= 6;
              return (
                <div key={star} className="flex flex-col items-center gap-0.5">
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-full border font-display text-sm font-bold ${
                      owned
                        ? 'border-yellow-200 bg-gradient-to-br from-yellow-300 to-orange-500 text-red-900 shadow-lg'
                        : isRR
                          ? 'border-red-500/45 bg-red-950/40 text-red-300/80'
                          : 'border-white/15 bg-slate-900/70 text-slate-500'
                    }`}
                  >
                    {star}★
                  </div>
                  {isRR && (
                    <span className="text-[9px] font-semibold text-red-300">RR</span>
                  )}
                </div>
              );
            })}
          </div>
          <p className="text-[11px] text-slate-300">
            <span className="text-amber-300">1★–5★</span>: Planetas ·{' '}
            <span className="font-semibold text-red-300">6★–7★ (RR)</span>: Exclusivas del{' '}
            <strong className="text-white">Cuartel Patrulla Roja</strong> (Yajirobe en Torre de Karin)
          </p>
        </div>

        {/* Unlocked Shenlong Aura Toggle */}
        {player.shenlongAuraUnlocked && onToggleAura && (
          <div className="mt-4 flex items-center justify-between rounded-xl border border-yellow-400/40 bg-amber-950/30 px-3.5 py-2.5">
            <div>
              <div className="font-display text-xs font-bold text-yellow-300">
                Aura Divina de Shenlong (+10% Todas las Estadísticas)
              </div>
              <div className="text-[11px] text-amber-100/80">
                Estado visual: {player.shenlongAuraEquipped ? 'Activa' : 'Oculta'}
              </div>
            </div>
            <button
              type="button"
              disabled={auraBusy}
              onClick={async () => {
                setAuraBusy(true);
                try {
                  await onToggleAura();
                } finally {
                  setAuraBusy(false);
                }
              }}
              className="rounded-lg bg-yellow-400 px-3 py-1.5 font-display text-xs font-bold text-slate-950 hover:bg-yellow-300 disabled:opacity-50"
            >
              {player.shenlongAuraEquipped ? 'Ocultar' : 'Mostrar'}
            </button>
          </div>
        )}

        {/* 6 Wishes */}
        <div className="mt-4 space-y-2.5">
          {WISH_CATALOG.map((wish) => (
            <div
              key={wish.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-slate-950/75 p-3.5 transition-colors"
            >
              <div>
                <div
                  className="font-display text-sm font-bold"
                  style={{ color: wish.accentColor }}
                >
                  {wish.title}
                </div>
                <p className="mt-0.5 text-xs text-slate-300">{wish.description}</p>
              </div>
              <button
                type="button"
                disabled={!ready}
                onClick={() => handlePick(wish.id)}
                className="shrink-0 rounded-lg px-3.5 py-2 font-display text-xs font-bold text-slate-950 transition-transform hover:brightness-110 active:scale-[0.98] disabled:bg-slate-800 disabled:text-slate-500"
                style={ready ? { backgroundColor: wish.accentColor } : undefined}
              >
                Elegir
              </button>
            </div>
          ))}
        </div>

      </div>
    </div>
  );
}
