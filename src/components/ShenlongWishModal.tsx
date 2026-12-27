import { Sparkles, X } from 'lucide-react';
import { WISH_CATALOG } from '../shared/gameConfig.ts';
import type { PlayerState, WishId } from '../shared/types.ts';

interface ShenlongWishModalProps {
  player: PlayerState;
  onSelectWish: (wishId: WishId) => void;
  onClose: () => void;
}

export function ShenlongWishModal({
  player,
  onSelectWish,
  onClose,
}: ShenlongWishModalProps) {
  const ready = player.dragonBalls.length >= 7;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-[520px] rounded-2xl border border-emerald-400/50 bg-[#071f1a] p-6 shadow-2xl">
        <div className="flex items-start justify-between border-b border-emerald-400/20 pb-3.5">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-yellow-300" />
              <h2 className="font-display text-xl font-bold text-yellow-300">
                Altar de Shenlong
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-emerald-100/80">
              Esferas reunidas: {player.dragonBalls.length} / 7 ·{' '}
              {ready
                ? '¡Ya puedes invocar al Dragón Eterno y elegir tu deseo!'
                : 'Busca las esferas doradas en los planetas o derrota Jefes.'}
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

        {/* 7 Star Progress Dots */}
        <div className="mt-4 flex items-center justify-center gap-2.5">
          {[1, 2, 3, 4, 5, 6, 7].map((star) => {
            const owned = player.dragonBalls.includes(star);
            return (
              <div
                key={star}
                className={`flex h-9 w-9 items-center justify-center rounded-full border font-display text-sm font-bold ${
                  owned
                    ? 'border-yellow-200 bg-gradient-to-br from-yellow-300 to-orange-500 text-red-900 shadow-lg'
                    : 'border-white/15 bg-slate-900/70 text-slate-500'
                }`}
              >
                {star}★
              </div>
            );
          })}
        </div>

        {/* 3 Wishes */}
        <div className="mt-5 space-y-2.5">
          {WISH_CATALOG.map((wish) => (
            <div
              key={wish.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-slate-950/75 p-3.5"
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
                onClick={() => onSelectWish(wish.id)}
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
