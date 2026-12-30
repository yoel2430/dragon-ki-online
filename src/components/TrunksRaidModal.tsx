import { KeyRound, ShieldAlert, Sparkles, Swords, X } from 'lucide-react';
import { useState } from 'react';
import {
  ITEM_CATALOG,
  RAID_DIFFICULTIES,
  RAID_DIFFICULTY_ORDER,
  RAID_KEY_SUPER_BOSS_DROP_PCT,
  RAID_KEY_WORLD_BOSS_DROP_PCT,
  RAID_TOTAL_ZONES,
} from '../shared/gameConfig.ts';
import type { PlayerState, RaidDifficultyId } from '../shared/types.ts';
import { ItemIconBadge, getDisplayRarityForItem } from './ItemIconBadge.tsx';

interface TrunksRaidModalProps {
  player: PlayerState;
  onEnterRaid: (difficulty: RaidDifficultyId) => Promise<boolean>;
  onClose: () => void;
}

export function TrunksRaidModal({ player, onEnterRaid, onClose }: TrunksRaidModalProps) {
  const [difficulty, setDifficulty] = useState<RaidDifficultyId>('normal');
  const [busy, setBusy] = useState(false);

  const keyCount = player.inventory.find((i) => i.id === 'llave_raid_futuro')?.count ?? 0;
  const hakaiCount = player.inventory.find((i) => i.id === 'esencia_hakai')?.count ?? 0;
  const featherCount = player.inventory.find((i) => i.id === 'pluma_celestial')?.count ?? 0;
  const selected = RAID_DIFFICULTIES[difficulty];
  const canEnter = keyCount >= selected.keyCost && !busy;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/70 p-4 backdrop-blur-[2px]">
      <div className="flex max-h-[90vh] w-full max-w-[780px] flex-col overflow-hidden rounded-2xl border border-sky-400/45 hud-surface-strong shadow-[0_24px_80px_rgba(0,0,0,0.8)]">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-sky-400/20 bg-gradient-to-r from-blue-950/90 via-slate-950/90 to-purple-950/60 px-6 py-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="rounded-md border border-sky-400/50 bg-sky-500/20 px-2 py-0.5 font-display text-[10px] font-bold uppercase tracking-wider text-sky-200">
                Templo Pybara · Yardrat
              </span>
              <span className="rounded-md border border-amber-400/45 bg-amber-500/15 px-2 py-0.5 font-mono-num text-[10px] font-bold text-amber-300">
                {RAID_TOTAL_ZONES} Zonas
              </span>
            </div>
            <h2 className="mt-1 font-display text-xl font-extrabold text-white">
              Trunks del Futuro · Raid Temporal
            </h2>
            <p className="mt-0.5 text-xs text-sky-100/80">
              Cruza el portal hacia el Campo de Batalla del Futuro. Derrota mini-jefes y al Jefe Final para conseguir equipo hasta <strong className="text-yellow-200">Angel</strong> y materiales para <strong className="text-fuchsia-300">Uranai Baba</strong>.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="ml-3 rounded-lg border border-white/10 bg-slate-900/70 p-1.5 text-slate-300 transition hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {/* Key & Materials Status */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <div className="flex items-center gap-3 rounded-xl border border-amber-400/45 bg-amber-950/25 p-3">
              <ItemIconBadge itemId="llave_raid_futuro" rarity={getDisplayRarityForItem('llave_raid_futuro')} size="md" />
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-amber-200">
                  Llave Temporal
                </div>
                <div className="font-mono-num text-lg font-extrabold text-amber-300">
                  {keyCount} <span className="text-[10px] font-medium text-slate-300">/ req. {selected.keyCost}</span>
                </div>
                <div className="text-[10px] text-slate-300">
                  Drop: {RAID_KEY_WORLD_BOSS_DROP_PCT}% Jefes · {RAID_KEY_SUPER_BOSS_DROP_PCT}% Super Jefes
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-fuchsia-400/40 bg-fuchsia-950/20 p-3">
              <ItemIconBadge itemId="esencia_hakai" rarity="god" size="md" />
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-fuchsia-200">
                  {ITEM_CATALOG.esencia_hakai.name}
                </div>
                <div className="font-mono-num text-lg font-extrabold text-fuchsia-300">{hakaiCount}</div>
                <div className="text-[10px] text-slate-300">Material God · Uranai Baba</div>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-yellow-200/45 bg-amber-950/20 p-3">
              <ItemIconBadge itemId="pluma_celestial" rarity="angel" size="md" />
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-yellow-100">
                  {ITEM_CATALOG.pluma_celestial.name}
                </div>
                <div className="font-mono-num text-lg font-extrabold text-yellow-200">{featherCount}</div>
                <div className="text-[10px] text-slate-300">Material Angel · Uranai Baba</div>
              </div>
            </div>
          </div>

          {/* Difficulty selector */}
          <div>
            <div className="mb-2 flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider text-sky-200">
              <Swords className="h-3.5 w-3.5 text-sky-300" />
              <span>Elige la Dificultad de la Raid</span>
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {RAID_DIFFICULTY_ORDER.map((id) => {
                const cfg = RAID_DIFFICULTIES[id];
                const isSel = difficulty === id;
                const meetsRec = player.powerLevel >= cfg.recommendedPL;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setDifficulty(id)}
                    className={`rounded-xl border p-3.5 text-left transition ${
                      isSel
                        ? 'scale-[1.01] border-2 bg-slate-900/95 shadow-lg'
                        : 'border-white/10 bg-slate-950/75 hover:border-white/25'
                    }`}
                    style={isSel ? { borderColor: cfg.color, boxShadow: `0 0 22px ${cfg.color}33` } : undefined}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-sm font-extrabold" style={{ color: cfg.color }}>
                        {cfg.label}
                      </span>
                      <span className={`font-mono-num text-[10px] font-bold ${meetsRec ? 'text-emerald-300' : 'text-rose-300'}`}>
                        PL rec. {cfg.recommendedPL.toLocaleString('es-ES')}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-300">{cfg.description}</p>
                    <div className="mt-2 flex flex-wrap gap-x-3 gap-y-0.5 font-mono-num text-[10px] text-slate-300">
                      <span>HP ×{cfg.hpMult.toFixed(1)}</span>
                      <span>ATK ×{cfg.atkMult.toFixed(1)}</span>
                      <span className="text-amber-300">Zeni ×{cfg.zeniMult.toFixed(1)}</span>
                      <span className="text-fuchsia-300">Hakai +{cfg.hakaiBonus * 2} Final</span>
                      <span className="text-yellow-100">Pluma +{cfg.featherBossGuaranteed} Final</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 10 Zones preview */}
          <div className="rounded-xl border border-white/10 bg-slate-950/75 p-3.5">
            <div className="flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider text-amber-200">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              <span>Estructura de las 10 Zonas · Mini-Jefes y Jefe Final</span>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-1.5 text-[10px] sm:grid-cols-5">
              {[
                { z: 'Z1–Z2', label: 'Vanguardia', tone: 'text-slate-300 border-white/10' },
                { z: 'Z3', label: 'Androide 17', tone: 'text-sky-300 border-sky-400/40 bg-sky-950/25' },
                { z: 'Z5', label: 'Zamasu Sombrío', tone: 'text-emerald-300 border-emerald-400/40 bg-emerald-950/25' },
                { z: 'Z7', label: 'Cell Bio-Oscuro', tone: 'text-purple-300 border-purple-400/40 bg-purple-950/25' },
                { z: 'Z9', label: 'Black Goku Rosé', tone: 'text-rose-300 border-rose-400/45 bg-rose-950/25' },
              ].map((s) => (
                <div key={s.z} className={`rounded-lg border px-2 py-1.5 text-center ${s.tone}`}>
                  <div className="font-mono-num font-bold">{s.z}</div>
                  <div className="truncate text-[9px] opacity-90">{s.label}</div>
                </div>
              ))}
            </div>
            <div className="mt-2 rounded-lg border border-yellow-200/45 bg-gradient-to-r from-fuchsia-950/50 via-purple-950/40 to-amber-950/40 px-3 py-2 text-center text-[11px] font-bold text-yellow-100">
              ZONA 10 · JEFE FINAL: Zamasu Fusión Divina — Botín Legendaria→Angel + Esencia Hakai + Pluma Celestial
            </div>
          </div>

          {keyCount <= 0 && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-400/40 bg-amber-950/30 px-3.5 py-2.5 text-xs text-amber-100">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
              <span>
                No tienes ninguna <strong>Llave Temporal del Futuro</strong>. Derrota jefes en cualquier mapa del mundo ({RAID_KEY_WORLD_BOSS_DROP_PCT}% prob.) o Super Jefes ({RAID_KEY_SUPER_BOSS_DROP_PCT}% prob.) para obtenerla.
              </span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-slate-950/90 px-5 py-3.5">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-300">
            <KeyRound className="h-3.5 w-3.5 text-amber-300" />
            <span>Costo de entrada: <strong className="text-amber-300">1 Llave Temporal [Legendaria]</strong></span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/15 bg-slate-900 px-4 py-2 font-display text-xs font-bold text-slate-200 hover:bg-slate-800"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={!canEnter}
              onClick={async () => {
                setBusy(true);
                try {
                  const ok = await onEnterRaid(difficulty);
                  if (ok) onClose();
                } finally {
                  setBusy(false);
                }
              }}
              className="rounded-xl bg-gradient-to-r from-sky-500 via-blue-500 to-indigo-500 px-5 py-2 font-display text-xs font-extrabold text-white shadow-lg transition hover:brightness-110 disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-500"
            >
              {busy ? 'Abriendo portal...' : canEnter ? `Entrar (${selected.label})` : 'Sin Llave Temporal'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
