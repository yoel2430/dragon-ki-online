import { useEffect, useState } from 'react';
import { Lock, Shield, Sparkles, Swords, UserPlus, X } from 'lucide-react';
import { formatPowerLevel } from '../shared/combatMath.ts';
import {
  EXCURSION_CONSTANTS,
  ITEM_CATALOG,
  RACE_CONFIGS,
  RACE_LIST,
  getDiscipleSkillsForRace,
  getDiscipleXpToNext,
} from '../shared/gameConfig.ts';
import type {
  DiscipleMode,
  DiscipleSlot,
  ItemId,
  PlayerState,
  RaceId,
  StatKey,
} from '../shared/types.ts';

interface DiscipleModalProps {
  player: PlayerState;
  onAction: (url: string, body: Record<string, unknown>) => Promise<void>;
  onClose: () => void;
}

const MODE_LIST: Array<{ id: DiscipleMode; label: string; desc: string }> = [
  { id: 'follow', label: 'Seguir', desc: 'Te acompaña y se regenera' },
  { id: 'protect', label: 'Proteger', desc: 'Ataca a quien te acecha' },
  { id: 'attack', label: 'Atacar', desc: 'Caza enemigos cercanos' },
  { id: 'home', label: 'Descansar', desc: 'Se oculta para recuperar HP' },
];

const SLOTS: Array<{ key: DiscipleSlot; label: string }> = [
  { key: 'armor', label: 'Armadura' },
  { key: 'pants', label: 'Pantalones' },
  { key: 'boots', label: 'Botas' },
  { key: 'gloves', label: 'Guantes' },
  { key: 'radar', label: 'Radar / Acc.' },
];

const STAT_ROWS: Array<{ key: StatKey; label: string; color: string }> = [
  { key: 'maxHp', label: 'HP Máx', color: '#22c55e' },
  { key: 'maxKi', label: 'KI Máx', color: '#38bdf8' },
  { key: 'attack', label: 'Ataque', color: '#f97316' },
  { key: 'defense', label: 'Defensa', color: '#eab308' },
  { key: 'critChance', label: 'Crítico %', color: '#ec4899' },
];

export function DiscipleModal({ player, onAction, onClose }: DiscipleModalProps) {
  const d = player.disciple;
  const [nameInput, setNameInput] = useState(d.name);
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  const discipleDead = Boolean(d.unlocked) && !d.alive;
  const discipleRespawnSec = discipleDead ? Math.max(0, Math.ceil((d.respawnAt - now) / 1000)) : 0;

  useEffect(() => {
    if (!discipleDead) return;
    const t = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(t);
  }, [discipleDead]);

  const hasPothala = (player.inventory.find((i) => i.id === 'pendientes_pothala')?.count ?? 0) > 0;
  const fusionActive = player.fusion.active;
  const fusionRemSec = Math.max(0, Math.ceil((player.fusion.endsAt - now) / 1000));
  const cdRemSec = Math.max(0, Math.ceil((player.fusion.cooldownUntil - now) / 1000));

  const equippableFromBag = player.inventory.filter((inv) => {
    if (inv.count <= 0) return false;
    const def = ITEM_CATALOG[inv.id];
    return def?.kind === 'equipment' && Boolean(def.slot);
  });

  const run = async (url: string, body: Record<string, unknown>) => {
    setBusy(true);
    try {
      await onAction(url, body);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-4">
      <div className="max-h-[90vh] w-full max-w-[780px] overflow-y-auto rounded-2xl hud-surface-strong p-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2.5">
            <UserPlus className="h-5 w-5 text-sky-400" />
            <div>
              <h2 className="font-display text-lg font-bold text-white">
                {d.unlocked ? `Discípulo (Đệ Tử) · ${d.name}` : 'Discípulo (Đệ Tử) · Bloqueado'}
              </h2>
              <p className="text-xs text-slate-300">
                {d.unlocked ? (
                  <>
                    Raza {RACE_CONFIGS[d.race].name} · PL {formatPowerLevel(d.powerLevel)} · {d.kills} bajas ·{' '}
                    <span className="font-semibold text-sky-300">
                      {(d.totalXp ?? 0).toLocaleString('es-ES')} XP Total
                    </span>
                  </>
                ) : (
                  'Derrota a Broly (Base → Super Saiyajin) en Planeta Namek para activarlo'
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
            aria-label="Cerrar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!d.unlocked ? (
          <div className="mt-5 flex flex-col items-center rounded-2xl border border-emerald-400/35 bg-gradient-to-b from-emerald-950/50 to-slate-950/90 px-6 py-8 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full border border-emerald-400/50 bg-emerald-500/15 text-emerald-300 shadow-lg">
              <Lock className="h-7 w-7" />
            </div>
            <h3 className="mt-4 font-display text-xl font-bold text-white">
              Discípulo Bloqueado
            </h3>
            <p className="mt-2 max-w-md text-sm text-slate-200">
              Al iniciar tu aventura aún no tienes un Discípulo (Đệ Tử). Para desbloquearlo debes derrotar a{' '}
              <span className="font-bold text-emerald-300">Broly (Fase Base)</span> y luego a su{' '}
              <span className="font-bold text-amber-300">Fase Super Saiyajin</span> en{' '}
              <span className="font-bold text-emerald-300">Planeta Namek</span>.
            </p>
            <div className="mt-4 rounded-xl border border-amber-400/35 bg-slate-900/80 px-4 py-2.5 text-xs text-slate-300">
              <div>
                <span className="font-semibold text-emerald-300">Ubicación:</span> Planeta Namek (aparece cada 40 minutos)
              </div>
              <div className="mt-1">
                <span className="font-semibold text-amber-300">Recompensa:</span> Activación automática de tu Discípulo, auto-entrenamiento y habilidades únicas
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="mt-5 rounded-xl bg-gradient-to-r from-emerald-500 to-amber-400 px-5 py-2.5 font-display text-sm font-bold text-slate-950 hover:brightness-110"
            >
              Entendido, iré a cazarlo
            </button>
          </div>
        ) : (
        <>
        {discipleDead && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-500/50 bg-red-950/55 px-4 py-3 text-xs text-red-200">
            <div>
              <div className="font-display text-sm font-bold text-red-300">
                ¡{d.name} ha caído en combate!
              </div>
              <div className="mt-0.5 text-red-100/90">
                Podrá volver a luchar cuando termine el enfriamiento de resurrección (1 min).
              </div>
            </div>
            <div className="rounded-lg border border-red-400/40 bg-slate-950/70 px-3 py-1.5 font-mono-num text-sm font-bold text-amber-300">
              {discipleRespawnSec}s
            </div>
          </div>
        )}
        {/* 4 AI Modes */}
        <div className="mt-4">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Modo de Inteligencia Artificial
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {MODE_LIST.map((m) => {
              const active = d.mode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  disabled={busy}
                  onClick={() => void run('/api/disciple/mode', { playerId: player.id, mode: m.id })}
                  className={`rounded-xl border px-3 py-2 text-left transition-colors ${
                    active
                      ? 'border-sky-400 bg-sky-500/20 text-white'
                      : 'border-white/12 bg-slate-950/60 text-slate-300 hover:border-white/30'
                  }`}
                >
                  <div className="font-display text-xs font-bold">{m.label}</div>
                  <div className="text-[10px] text-slate-400">{m.desc}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Fusión Metamoru / Pothala Banner */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/40 bg-gradient-to-r from-amber-950/60 to-sky-950/50 p-3.5">
          <div>
            <div className="flex items-center gap-1.5 font-display text-sm font-bold text-amber-300">
              <Sparkles className="h-4 w-4" />
              <span>Fusión con Discípulo ({hasPothala ? 'Pothala listos' : 'Requiere Pendientes Pothala'})</span>
            </div>
            <p className="mt-0.5 text-xs text-slate-200">
              {fusionActive
                ? `¡Fusionado como ${player.fusion.fusionName}! Tiempo restante: ${fusionRemSec}s (${
                    player.fusion.kind === 'pothala'
                      ? 'Potara: +100% stats del Discípulo'
                      : 'Danza: +50% stats del Discípulo'
                  } · equipo mezclado)`
                : cdRemSec > 0
                  ? `Enfriamiento de Danza: ${cdRemSec}s · Usa Pendientes Pothala para fusionarte sin cooldown.`
                  : 'Danza transfiere el 50% y Pothala el 100% de todas las stats del Discípulo, mezclando sus equipamientos. Consigue los Pothala con Kaiosama (1.000 Cristales).'}
            </p>
          </div>
          {fusionActive ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => void run('/api/fusion/cancel', { playerId: player.id })}
              className="rounded-lg border border-red-400/60 bg-red-950/60 px-3.5 py-2 font-display text-xs font-bold text-red-200 hover:bg-red-900/60"
            >
              Separar Fusión
            </button>
          ) : (
            <div className="flex gap-2">
              <button
                type="button"
                disabled={busy || cdRemSec > 0 || discipleDead}
                onClick={() => void run('/api/fusion/pothala', { playerId: player.id, kind: 'dance' })}
                className="rounded-lg border border-sky-400/50 bg-sky-950/70 px-3 py-2 font-display text-xs font-bold text-sky-200 hover:border-sky-300 disabled:opacity-45"
              >
                {cdRemSec > 0 ? `Danza (${cdRemSec}s)` : 'Danza (+50%)'}
              </button>
              <button
                type="button"
                disabled={busy || !hasPothala || discipleDead}
                onClick={() => void run('/api/fusion/pothala', { playerId: player.id, kind: 'pothala' })}
                className="rounded-lg bg-gradient-to-r from-amber-500 to-yellow-400 px-3.5 py-2 font-display text-xs font-bold text-slate-950 hover:brightness-110 disabled:opacity-45"
              >
                Pothala (+100%)
              </button>
            </div>
          )}
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {/* Left: Stats & Customize */}
          <div className="rounded-xl border border-white/10 bg-slate-950/60 p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-300">
              <Swords className="h-3.5 w-3.5" />
              <span>Atributos y Entrenamiento</span>
            </div>

            <div className="mt-2.5 flex gap-2">
              <input
                type="text"
                maxLength={18}
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                className="flex-1 rounded-lg border border-white/15 bg-slate-900 px-2.5 py-1.5 text-xs text-white outline-none focus:border-sky-400"
              />
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  void run('/api/disciple/customize', { playerId: player.id, name: nameInput })
                }
                className="rounded-lg bg-sky-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-sky-500"
              >
                Renombrar
              </button>
            </div>
            <div className="mt-2 grid grid-cols-3 gap-1.5">
              {RACE_LIST.map((r: RaceId) => (
                <button
                  key={r}
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void run('/api/disciple/customize', { playerId: player.id, race: r })
                  }
                  className={`rounded-lg border py-1 text-[11px] font-medium ${
                    d.race === r
                      ? 'border-sky-400 bg-sky-500/20 text-white'
                      : 'border-white/10 bg-slate-900 text-slate-300 hover:border-white/25'
                  }`}
                >
                  {RACE_CONFIGS[r].name}
                </button>
              ))}
            </div>

            {/* Crecimiento Automático (IA) */}
            {(() => {
              const totalUp =
                d.upgrades.maxHp +
                d.upgrades.maxKi +
                d.upgrades.attack +
                d.upgrades.defense +
                d.upgrades.critChance;
              const xpCur = d.xp ?? 0;
              const xpMax = d.xpToNext ?? getDiscipleXpToNext(totalUp);
              const xpPct = Math.max(0, Math.min(100, (xpCur / Math.max(1, xpMax)) * 100));
              const weights = EXCURSION_CONSTANTS.DISCIPLE_STAT_WEIGHTS[d.race];
              const lastLabel = d.lastAutoUpgrade
                ? STAT_ROWS.find((r) => r.key === d.lastAutoUpgrade?.stat)?.label ?? d.lastAutoUpgrade.stat
                : null;
              return (
                <div className="mt-3 rounded-lg border border-sky-400/35 bg-sky-950/30 p-2.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-sky-300">Auto-Entrenamiento (IA)</span>
                    <span className="font-mono-num text-slate-200">
                      XP {xpCur}/{xpMax}
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-900">
                    <div
                      className="h-full bg-gradient-to-r from-sky-500 to-amber-400 transition-all"
                      style={{ width: `${xpPct}%` }}
                    />
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1 text-[10px] text-slate-300">
                    <span>Subidas automáticas: <strong className="text-amber-300">{d.autoUpgradesCount ?? 0}</strong></span>
                    {lastLabel && (
                      <span className="text-emerald-300">Última: +1 {lastLabel}</span>
                    )}
                  </div>
                  <p className="mt-1 text-[10px] text-slate-400">
                    El discípulo elige y sube sus propias estadísticas según su raza al ganar experiencia.
                  </p>
                  <div className="mt-2 space-y-1.5">
                    {STAT_ROWS.map((row) => {
                      const val = d.stats[row.key];
                      const prio = weights[row.key] ?? 0;
                      return (
                        <div key={row.key} className="flex items-center justify-between text-xs">
                          <span className="text-slate-300">
                            {row.label}{' '}
                            <span className="text-[10px] text-slate-500">({prio}%)</span>
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] text-slate-400">Nv.{d.upgrades[row.key]}</span>
                            <span className="font-mono-num font-bold" style={{ color: row.color }}>
                              {val}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Right: 5 Equipment Slots + Bag transfer */}
          <div className="rounded-xl border border-white/10 bg-slate-950/60 p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-300">
              <Shield className="h-3.5 w-3.5" />
              <span>Equipo Propio (5 Ranuras)</span>
            </div>

            <div className="mt-2.5 space-y-1.5">
              {SLOTS.map((s) => {
                const itemId = d.equipped[s.key];
                const def = itemId ? ITEM_CATALOG[itemId] : undefined;
                return (
                  <div
                    key={s.key}
                    className="flex items-center justify-between rounded-lg border border-white/10 bg-slate-900/75 px-2.5 py-1.5 text-xs"
                  >
                    <div>
                      <span className="text-slate-400">{s.label}: </span>
                      <span className={def ? 'font-semibold text-white' : 'text-slate-500'}>
                        {def ? def.name : 'Vacío'}
                      </span>
                    </div>
                    {def && (
                      <button
                        type="button"
                        disabled={busy || player.isTrading}
                        onClick={() =>
                          void run('/api/disciple/unequip', { playerId: player.id, slot: s.key })
                        }
                        className="rounded border border-white/15 px-2 py-0.5 text-[10px] text-amber-300 hover:border-amber-400 disabled:opacity-40"
                      >
                        Quitar
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="mt-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Equipar desde tu Mochila
            </div>
            {equippableFromBag.length === 0 ? (
              <p className="mt-1 text-xs text-slate-500">
                Compra armaduras, pantalones, botas, guantes o radar en la Tienda para equipar a tu Discípulo.
              </p>
            ) : (
              <div className="mt-1.5 max-h-32 space-y-1 overflow-y-auto pr-1">
                {equippableFromBag.map((it) => (
                  <div
                    key={it.id}
                    className="flex items-center justify-between rounded border border-white/10 bg-slate-900/60 px-2.5 py-1 text-xs"
                  >
                    <span className="text-slate-200">
                      {it.name} <span className="text-slate-400">×{it.count}</span>
                    </span>
                    <button
                      type="button"
                      disabled={busy || player.isTrading}
                      onClick={() =>
                        void run('/api/disciple/equip', {
                          playerId: player.id,
                          itemId: it.id as ItemId,
                        })
                      }
                      className="rounded bg-emerald-600/80 px-2 py-0.5 text-[10px] font-semibold text-white hover:bg-emerald-500 disabled:opacity-40"
                    >
                      Pasar
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Habilidades Únicas del Discípulo por Experiencia */}
        {(() => {
          const skills = getDiscipleSkillsForRace(d.race);
          const totalXp = d.totalXp ?? 0;
          const unlockedSet = new Set(d.unlockedSkills ?? []);
          const typeLabel: Record<string, string> = {
            beam: 'Rayo Ki',
            aoe_stun: 'Área + Stun',
            heal: 'Curación',
            ultimate: 'Definitiva',
          };
          return (
            <div className="mt-4 rounded-xl border border-purple-400/35 bg-slate-950/70 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-purple-300">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Habilidades Únicas de {RACE_CONFIGS[d.race].name}</span>
                </div>
                <span className="text-[11px] text-slate-400">
                  Se desbloquean y usan automáticamente en combate al entrenar
                </span>
              </div>
              <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                {skills.map((sk) => {
                  const isUnlocked =
                    unlockedSet.has(sk.id) ||
                    totalXp >= sk.unlockTotalXp ||
                    d.powerLevel >= sk.unlockPL;
                  const xpRatio = Math.min(1, totalXp / Math.max(1, sk.unlockTotalXp));
                  const plRatio = Math.min(1, d.powerLevel / Math.max(1, sk.unlockPL));
                  const bestPct = Math.round(Math.max(xpRatio, plRatio) * 100);
                  const isLastUsed = d.lastSkillUsed?.skillId === sk.id;
                  return (
                    <div
                      key={sk.id}
                      className={`rounded-lg border p-2.5 transition-colors ${
                        isUnlocked
                          ? 'bg-slate-900/90'
                          : 'border-white/10 bg-slate-950/60 opacity-85'
                      }`}
                      style={isUnlocked ? { borderColor: `${sk.color}aa` } : undefined}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5 font-display text-xs font-bold" style={{ color: isUnlocked ? sk.color : '#94a3b8' }}>
                            <span>{sk.tier}. {sk.name}</span>
                            {isLastUsed && (
                              <span className="rounded bg-white/10 px-1 py-0.5 text-[9px] text-emerald-300">
                                Última usada
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 text-[10px] text-slate-300">
                            {sk.description}
                          </div>
                        </div>
                        <span
                          className={`shrink-0 rounded px-1.5 py-0.5 text-[9px] font-bold ${
                            isUnlocked
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {isUnlocked ? 'ACTIVA' : 'BLOQUEADA'}
                        </span>
                      </div>

                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400">
                        <span>{typeLabel[sk.type]} · CD {Math.round(sk.cooldownMs / 1000)}s</span>
                        {sk.damageMultiplier > 0 && (
                          <span className="font-mono-num text-amber-300">×{sk.damageMultiplier.toFixed(2)} daño</span>
                        )}
                      </div>

                      {!isUnlocked && (
                        <div className="mt-2">
                          <div className="flex justify-between text-[9px] text-slate-400">
                            <span>
                              Meta: {formatPowerLevel(sk.unlockPL)} PL ó {sk.unlockTotalXp.toLocaleString('es-ES')} XP
                            </span>
                            <span className="font-mono-num text-purple-300">{bestPct}%</span>
                          </div>
                          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-900">
                            <div
                              className="h-full transition-all"
                              style={{ width: `${bestPct}%`, backgroundColor: sk.color }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}
        </>
        )}
      </div>
    </div>
  );
}
