import { Clock, Gift, KeyRound, Skull, Swords, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  EXCURSION_CONSTANTS,
  HIDDEN_CHESTS,
  RED_RIBBON_CONSTANTS,
  getExcursionOddsForPhase,
  getRedRibbonOddsForPhase,
} from '../shared/gameConfig.ts';
import type { DailyActivitiesState, PlayerState } from '../shared/types.ts';

interface ActivitiesModalProps {
  player: PlayerState;
  onPlayerSync: (p: PlayerState) => void;
  onEnterExcursion: () => Promise<boolean>;
  onEnterRedRibbonRaid: () => Promise<boolean>;
  onToast: (text: string, tone?: 'info' | 'success' | 'warn') => void;
  onClose: () => void;
}

type TabKey = 'excursion' | 'red_ribbon' | 'chests';

export function ActivitiesModal({
  player,
  onPlayerSync,
  onEnterExcursion,
  onEnterRedRibbonRaid,
  onToast,
  onClose,
}: ActivitiesModalProps) {
  const [tab, setTab] = useState<TabKey>('red_ribbon');
  const [daily, setDaily] = useState<DailyActivitiesState | null>(
    player.dailyActivities ?? null,
  );
  const [busy, setBusy] = useState(false);

  const refresh = async () => {
    try {
      const res = await fetch(`/api/adventure/state/${player.id}`);
      const data = (await res.json()) as {
        ok: boolean;
        daily?: DailyActivitiesState;
        player?: PlayerState;
      };
      if (data.ok) {
        if (data.daily) setDaily(data.daily);
        if (data.player) onPlayerSync(data.player);
      }
    } catch {
      // ignore transient poll error
    }
  };

  useEffect(() => {
    void refresh();
    const timer = window.setInterval(() => {
      void refresh();
    }, 1500);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [player.id]);

  const callAction = async (url: string, body: Record<string, unknown>) => {
    setBusy(true);
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId: player.id, ...body }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        reason?: string;
        message?: string;
        daily?: DailyActivitiesState;
        player?: PlayerState;
      };
      if (data.daily) setDaily(data.daily);
      if (data.player) onPlayerSync(data.player);
      if (!data.ok && data.reason) onToast(data.reason, 'warn');
      else if (data.message) onToast(data.message, 'success');
    } catch {
      onToast('Error de conexión con actividades.', 'warn');
    } finally {
      setBusy(false);
    }
  };

  const tcSecs = Math.max(0, Math.round(daily?.timeChamberSecondsLeft ?? 600));
  const tcMin = Math.floor(tcSecs / 60);
  const tcRem = tcSecs % 60;
  const keyCount = player.inventory.find((i) => i.id === 'llave_excursion')?.count ?? 0;
  const rrEntriesLeft = daily?.dungeonEntriesLeft ?? RED_RIBBON_CONSTANTS.DAILY_LIMIT;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/60 p-4">
      <div className="flex max-h-[88vh] w-full max-w-[680px] flex-col rounded-2xl hud-surface-strong p-6 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-white/10 pb-3.5">
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              Aventuras Diarias e Incursiones 3D
            </h2>
            <p className="mt-0.5 text-xs text-slate-300">
              Cuartel Patrulla Roja ({rrEntriesLeft}/{RED_RIBBON_CONSTANTS.DAILY_LIMIT} hoy) · Habitación del Tiempo:{' '}
              <span className="font-mono-num font-bold text-sky-300">
                {tcMin}:{tcRem.toString().padStart(2, '0')}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana de aventuras"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="mt-3.5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab('red_ribbon')}
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 font-display text-xs font-semibold ${
              tab === 'red_ribbon'
                ? 'bg-red-500 text-white'
                : 'bg-slate-900/80 text-slate-300 hover:text-white'
            }`}
          >
            <Swords className="h-3.5 w-3.5" />
            <span>Cuartel Patrulla Roja ({rrEntriesLeft}/{RED_RIBBON_CONSTANTS.DAILY_LIMIT})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('excursion')}
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 font-display text-xs font-semibold ${
              tab === 'excursion'
                ? 'bg-purple-500 text-white'
                : 'bg-slate-900/80 text-slate-300 hover:text-white'
            }`}
          >
            <KeyRound className="h-3.5 w-3.5" />
            <span>Excursión ({keyCount})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('chests')}
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 font-display text-xs font-semibold ${
              tab === 'chests'
                ? 'bg-sky-500 text-slate-950'
                : 'bg-slate-900/80 text-slate-300 hover:text-white'
            }`}
          >
            <Gift className="h-3.5 w-3.5" />
            <span>Cofres & Tiempo</span>
          </button>
        </div>

        {/* Body */}
        <div className="mt-4 flex-1 space-y-3 overflow-y-auto pr-1">
          {tab === 'red_ribbon' && (
            <div className="space-y-3">
              <div className="rounded-xl border border-red-400/55 bg-slate-950/85 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="max-w-[460px]">
                    <h3 className="flex items-center gap-1.5 font-display text-base font-bold text-red-300">
                      <Skull className="h-4 w-4 text-amber-300" />
                      <span>Asalto al Cuartel Patrulla Roja (Mapa 3D Difícil)</span>
                    </h3>
                    <p className="mt-1 text-xs text-slate-300">
                      Entra en tiempo real con tu Discípulo a la fortaleza militar de la Patrulla Roja. Enemigos mucho más fuertes que en la Excursión Dimensional ({RED_RIBBON_CONSTANTS.HP_MULT}× HP · {RED_RIBBON_CONSTANTS.ATK_MULT}× ATK), pero con recompensas muy superiores.
                    </p>
                  </div>
                  <div className="rounded-lg border border-red-400/40 bg-red-950/40 px-3 py-1.5 text-center">
                    <div className="text-[10px] uppercase tracking-wider text-red-200">Hoy</div>
                    <div className="font-mono-num text-lg font-bold text-amber-300">
                      {rrEntriesLeft}/{RED_RIBBON_CONSTANTS.DAILY_LIMIT}
                    </div>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 text-[11px] sm:grid-cols-4">
                  <div className="rounded-lg border border-cyan-400/25 bg-cyan-950/25 p-2">
                    <div className="text-slate-300">Jefe de Fase</div>
                    <div className="font-mono-num font-bold text-cyan-300">+{RED_RIBBON_CONSTANTS.BOSS_GEMS_BASE} Cristales</div>
                  </div>
                  <div className="rounded-lg border border-amber-400/25 bg-amber-950/25 p-2">
                    <div className="text-slate-300">Bono Zeni</div>
                    <div className="font-mono-num font-bold text-amber-300">+{Math.round((RED_RIBBON_CONSTANTS.ZENI_MULT - 1) * 100)}% Zeni</div>
                  </div>
                  <div className="rounded-lg border border-emerald-400/25 bg-emerald-950/25 p-2">
                    <div className="text-slate-300">Bono Poder</div>
                    <div className="font-mono-num font-bold text-emerald-300">+{Math.round((RED_RIBBON_CONSTANTS.PL_MULT - 1) * 100)}% PL</div>
                  </div>
                  <div className="rounded-lg border border-purple-400/25 bg-purple-950/25 p-2">
                    <div className="text-slate-300">Llave Excursión</div>
                    <div className="font-mono-num font-bold text-purple-300">{RED_RIBBON_CONSTANTS.BOSS_KEY_DROP_PCT}% Jefe</div>
                  </div>
                </div>

                <div className="mt-3 rounded-lg border border-white/10 bg-slate-900/60 p-2.5">
                  <div className="text-[11px] font-semibold text-red-200">
                    Jefes cada 3 Fases: Comandante Rojo · General Blue · Tao Pai Pai · Androide 16 · Cell Perfecto
                  </div>
                  <div className="mt-2 text-[10px] font-semibold text-amber-200">
                    Probabilidades Mejoradas de Equipo por Fase
                  </div>
                  <div className="mt-1 space-y-1 text-[10px]">
                    {[1, 3, 5, 7, 10].map((ph) => {
                      const o = getRedRibbonOddsForPhase(ph);
                      return (
                        <div key={ph} className="flex flex-wrap items-center justify-between gap-2 text-slate-300">
                          <span className="font-bold text-white">Fase {ph}{ph >= 10 ? '+' : ''}</span>
                          <span className="flex flex-wrap gap-2 font-mono-num">
                            <span className="text-slate-400">Com {o.comun}%</span>
                            <span className="text-emerald-300">Raro {o.raro}%</span>
                            <span className="text-sky-300">Épico {o.epico}%</span>
                            <span className="text-purple-300">Leg {o.legendario}%</span>
                            <span className="text-amber-300">Act {o.activado}%</span>
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[10px] text-slate-400">
                    15 minutos por asalto · Piedras ★ extra · Hasta 45% probabilidad de Esfera por Jefe.
                  </span>
                  <button
                    type="button"
                    disabled={busy || rrEntriesLeft <= 0}
                    onClick={() => {
                      setBusy(true);
                      void onEnterRedRibbonRaid().then((ok) => {
                        setBusy(false);
                        if (ok) onClose();
                      });
                    }}
                    className="rounded-xl bg-gradient-to-r from-red-600 to-rose-500 px-4 py-2 font-display text-xs font-bold text-white hover:brightness-110 disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-500"
                  >
                    {rrEntriesLeft > 0 ? 'Entrar al Cuartel (3D)' : 'Sin Entradas Hoy'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab === 'excursion' && (
            <div className="space-y-3">
              <div className="rounded-xl border border-purple-400/50 bg-slate-950/85 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="flex items-center gap-1.5 font-display text-base font-bold text-purple-300">
                      <KeyRound className="h-4 w-4 text-amber-300" />
                      <span>Excursión Dimensional (Mapa 3D Aparte)</span>
                    </h3>
                    <p className="mt-1 text-xs text-slate-300">
                      Te teletransporta en tiempo real a la Grieta Cósmica con tu Discípulo. Supera fases progresivas cada vez más difíciles (Jefe cada 3 fases): mientras más lejos llegues, mayores rarezas, Zeni, Piedras ★, Cristales Divinos y Esferas del Dragón caerán al suelo.
                    </p>
                  </div>
                  <div className="rounded-lg border border-amber-400/40 bg-amber-950/35 px-3 py-1.5 text-center">
                    <div className="text-[10px] uppercase tracking-wider text-amber-200">Llaves</div>
                    <div className="font-mono-num text-lg font-bold text-amber-300">{keyCount}</div>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-1 gap-2 text-[11px] sm:grid-cols-3">
                  <div className="rounded-lg border border-white/10 bg-slate-900/75 p-2">
                    <div className="text-slate-400">Super Bosses (Zona 3+)</div>
                    <div className="font-mono-num font-bold text-amber-300">{EXCURSION_CONSTANTS.SUPER_BOSS_KEY_DROP_PCT}% Llave</div>
                  </div>
                  <div className="rounded-lg border border-white/10 bg-slate-900/75 p-2">
                    <div className="text-slate-400">Élites Mundo</div>
                    <div className="font-mono-num font-bold text-amber-300">{EXCURSION_CONSTANTS.ELITE_MOB_KEY_DROP_PCT}% Llave</div>
                  </div>
                  <div className="rounded-lg border border-white/10 bg-slate-900/75 p-2">
                    <div className="text-slate-400">Jefe de Fase Exc.</div>
                    <div className="font-mono-num font-bold text-emerald-300">{EXCURSION_CONSTANTS.EXCURSION_BOSS_KEY_DROP_PCT}% Llave</div>
                  </div>
                </div>

                <div className="mt-3 rounded-lg border border-white/10 bg-slate-900/60 p-2.5">
                  <div className="text-[11px] font-semibold text-purple-200">
                    Escalado de Botín por Fase (Récord: Fase {player.bestExcursionPhase ?? 0})
                  </div>
                  <div className="mt-1.5 space-y-1 text-[10px]">
                    {[1, 3, 5, 7, 10].map((ph) => {
                      const o = getExcursionOddsForPhase(ph);
                      return (
                        <div key={ph} className="flex flex-wrap items-center justify-between gap-2 text-slate-300">
                          <span className="font-bold text-white">Fase {ph}{ph >= 10 ? '+' : ''}</span>
                          <span className="flex flex-wrap gap-2 font-mono-num">
                            <span className="text-slate-400">Com {o.comun}%</span>
                            <span className="text-emerald-300">Raro {o.raro}%</span>
                            <span className="text-sky-300">Épico {o.epico}%</span>
                            <span className="text-purple-300">Leg {o.legendario}%</span>
                            <span className="text-amber-300">Act {o.activado}%</span>
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[10px] text-slate-400">
                    Esferas balanceadas: 45% por oleada (cada 30m) · 18% Super Boss · hasta 35% Jefe de Fase.
                  </span>
                  <button
                    type="button"
                    disabled={busy || keyCount <= 0}
                    onClick={() => {
                      setBusy(true);
                      void onEnterExcursion().then((ok) => {
                        setBusy(false);
                        if (ok) onClose();
                      });
                    }}
                    className="rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-500 px-4 py-2 font-display text-xs font-bold text-white hover:brightness-110 disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-500"
                  >
                    {keyCount > 0 ? 'Teletransportarse (1 Llave)' : 'Sin Llaves (Derrota Jefes)'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab === 'chests' && (
            <div className="space-y-3">
              {/* Habitación del Tiempo */}
              <div className="rounded-xl border border-sky-400/50 bg-slate-950/85 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="flex items-center gap-1.5 font-display text-sm font-bold text-sky-300">
                      <Clock className="h-4 w-4" />
                      <span>Habitación del Tiempo (2x PowerLevel)</span>
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-300">
                      Entrena durante 10 minutos diarios con el doble de ganancia de PowerLevel al combatir.
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="font-mono-num text-sm font-bold text-white">
                      {tcMin}:{tcRem.toString().padStart(2, '0')}
                    </div>
                    <button
                      type="button"
                      disabled={busy || (!daily?.timeChamberActive && tcSecs <= 0)}
                      onClick={() => void callAction('/api/adventure/timechamber/toggle', {})}
                      className={`mt-1 rounded-lg px-3 py-1.5 font-display text-xs font-bold ${
                        daily?.timeChamberActive
                          ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                          : 'bg-sky-500 text-slate-950 hover:bg-sky-400 disabled:bg-slate-800 disabled:text-slate-500'
                      }`}
                    >
                      {daily?.timeChamberActive ? 'Salir (Activo 2x)' : 'Entrar (2x PL)'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Cofres Ocultos */}
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {HIDDEN_CHESTS.map((ch) => {
                  const readyAt = daily?.openedChests?.[ch.id] ?? 0;
                  const onCooldown = Date.now() < readyAt;
                  const minsLeft = onCooldown ? Math.ceil((readyAt - Date.now()) / 60_000) : 0;
                  return (
                    <div
                      key={ch.id}
                      className="rounded-xl border border-white/10 bg-slate-950/75 p-3"
                    >
                      <div className="font-display text-xs font-bold text-amber-300">
                        {ch.name}
                      </div>
                      <div className="text-[11px] text-slate-300">
                        {ch.zoneLabel} · {ch.heightHint}
                      </div>
                      <div className="mt-1 text-[10px] text-emerald-300">
                        +{ch.zeniReward} Zeni · +{ch.stonesReward} Piedras ★ · +{ch.senzuReward} Semillas
                      </div>
                      <button
                        type="button"
                        disabled={busy || onCooldown}
                        onClick={() =>
                          void callAction('/api/adventure/chest/open', { chestId: ch.id })
                        }
                        className="mt-2 w-full rounded-lg bg-amber-500 py-1.5 font-display text-xs font-bold text-slate-950 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500"
                      >
                        {onCooldown ? `Reaparece en ${minsLeft}m` : 'Abrir Cofre'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
