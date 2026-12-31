import { CheckCircle2, KeyRound, Skull, Swords, Trophy, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  EXCURSION_CONSTANTS,
  PLAYER_GOALS,
  RED_RIBBON_CONSTANTS,
  getExcursionOddsForPhase,
  getRedRibbonOddsForPhase,
} from '../shared/gameConfig.ts';
import type { DailyActivitiesState, PlayerGoalDef, PlayerState } from '../shared/types.ts';

interface ActivitiesModalProps {
  player: PlayerState;
  onPlayerSync: (p: PlayerState) => void;
  onEnterExcursion: () => Promise<boolean>;
  onEnterRedRibbonRaid: () => Promise<boolean>;
  onToast: (text: string, tone?: 'info' | 'success' | 'warn') => void;
  onClose: () => void;
}

type TabKey = 'excursion' | 'red_ribbon' | 'goals';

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

  const keyCount = player.inventory.find((i) => i.id === 'llave_excursion')?.count ?? 0;
  const rrEntriesLeft = daily?.dungeonEntriesLeft ?? RED_RIBBON_CONSTANTS.DAILY_LIMIT;
  const dailyProgress = daily?.dailyProgress ?? { kills: 0, bossKills: 0, activities: 0, quests: 0 };
  const claimedDaily = new Set(daily?.claimedDailyGoals ?? []);
  const claimedProg = new Set(player.claimedMilestones ?? []);

  const getGoalCurrent = (goal: PlayerGoalDef): number => {
    switch (goal.metric) {
      case 'daily_kills':
        return dailyProgress.kills;
      case 'daily_boss_kills':
        return dailyProgress.bossKills;
      case 'daily_activities':
        return dailyProgress.activities;
      case 'daily_quests':
        return dailyProgress.quests;
      case 'total_kills':
        return player.kills;
      case 'power_level':
        return Math.floor(player.powerLevel);
      case 'best_phase':
        return player.bestExcursionPhase ?? 0;
      case 'dragon_balls':
        return player.dragonBallsCollected ?? 0;
      case 'disciple_unlocked':
        return player.disciple?.unlocked ? 1 : 0;
    }
  };

  const dailyGoals = PLAYER_GOALS.filter((g) => g.category === 'daily');
  const progressGoals = PLAYER_GOALS.filter((g) => g.category === 'progress');
  const readyGoalsCount = PLAYER_GOALS.filter((g) => {
    const claimed = g.category === 'daily' ? claimedDaily.has(g.id) : claimedProg.has(g.id);
    return !claimed && getGoalCurrent(g) >= g.target;
  }).length;

  const formatRewards = (g: PlayerGoalDef): string => {
    const parts: string[] = [];
    if (g.rewardZeni > 0) parts.push(`+${g.rewardZeni.toLocaleString('es-ES')} Zeni`);
    if (g.rewardStones) parts.push(`+${g.rewardStones} Piedra${g.rewardStones > 1 ? 's' : ''} ★`);
    if (g.rewardSenzu) parts.push(`+${g.rewardSenzu} Semilla${g.rewardSenzu > 1 ? 's' : ''}`);
    if (g.rewardPotential) parts.push(`+${g.rewardPotential} Potencial`);
    if (g.rewardGems) parts.push(`+${g.rewardGems} Cristal${g.rewardGems > 1 ? 'es' : ''}`);
    return parts.join(' · ');
  };

  const renderGoalCard = (g: PlayerGoalDef) => {
    const current = getGoalCurrent(g);
    const clamped = Math.min(current, g.target);
    const pct = Math.min(100, Math.round((clamped / Math.max(1, g.target)) * 100));
    const claimed = g.category === 'daily' ? claimedDaily.has(g.id) : claimedProg.has(g.id);
    const completed = current >= g.target;

    return (
      <div
        key={g.id}
        className={`rounded-xl border p-3 transition ${
          claimed
            ? 'border-white/10 bg-slate-950/45 opacity-75'
            : completed
              ? 'border-emerald-400/55 bg-emerald-950/20'
              : 'border-white/10 bg-slate-950/75'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 font-display text-xs font-bold text-white">
              {claimed && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />}
              <span className="truncate">{g.title}</span>
            </div>
            <p className="mt-0.5 text-[11px] text-slate-300">{g.description}</p>
          </div>
          <span className="shrink-0 font-mono-num text-[11px] font-bold text-slate-200">
            {clamped.toLocaleString('es-ES')}/{g.target.toLocaleString('es-ES')}
          </span>
        </div>

        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
          <div
            className={`h-full rounded-full transition-all ${
              claimed ? 'bg-emerald-500/60' : completed ? 'bg-emerald-400' : 'bg-amber-400'
            }`}
            style={{ width: `${pct}%` }}
          />
        </div>

        <div className="mt-2 flex items-center justify-between gap-2">
          <span className="text-[10px] font-medium text-amber-200">{formatRewards(g)}</span>
          <button
            type="button"
            disabled={busy || claimed || !completed}
            onClick={() => void callAction('/api/adventure/goal/claim', { goalId: g.id })}
            className={`shrink-0 rounded-lg px-2.5 py-1 font-display text-[11px] font-bold transition ${
              claimed
                ? 'bg-slate-800/80 text-emerald-300'
                : completed
                  ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                  : 'bg-slate-800 text-slate-400'
            }`}
          >
            {claimed ? 'Reclamada' : completed ? 'Reclamar' : 'En progreso'}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/60 p-4">
      <div className="flex max-h-[88vh] w-full max-w-[680px] flex-col rounded-2xl hud-surface-strong p-6 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-white/10 pb-3.5">
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              Yajirobe · Aventuras, Incursiones y Metas
            </h2>
            <p className="mt-0.5 text-xs text-slate-300">
              Torre de Karin · Cuartel Patrulla Roja ({rrEntriesLeft}/{RED_RIBBON_CONSTANTS.DAILY_LIMIT} hoy) · Metas listas:{' '}
              <span className="font-mono-num font-bold text-emerald-300">{readyGoalsCount}</span>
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
            onClick={() => setTab('goals')}
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 font-display text-xs font-semibold ${
              tab === 'goals'
                ? 'bg-emerald-500 text-slate-950'
                : 'bg-slate-900/80 text-slate-300 hover:text-white'
            }`}
          >
            <Trophy className="h-3.5 w-3.5" />
            <span>Metas{readyGoalsCount > 0 ? ` (${readyGoalsCount})` : ''}</span>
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
                <div className="mt-2 rounded-lg border border-yellow-400/40 bg-amber-950/35 px-3 py-1.5 text-[11px] font-semibold text-yellow-200">
                  Exclusivo aquí: los jefes del Cuartel Patrulla Roja son la única fuente de las{' '}
                  <strong className="text-amber-300">Esferas del Dragón 6★ y 7★</strong>.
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
                          <span className="flex flex-wrap gap-1.5 font-mono-num">
                            <span className="text-slate-400">Com {o.comun}%</span>
                            <span className="text-emerald-400">PC {o.poco_comun}%</span>
                            <span className="text-sky-400">Rara {o.raro}%</span>
                            <span className="text-purple-400">Ép {o.epico}%</span>
                            <span className="text-amber-400">Leg {o.legendario}%</span>
                            <span className="text-rose-400">Mít {o.mitico}%</span>
                            <span className="text-fuchsia-300">God {o.god}%</span>
                            <span className="text-yellow-100">Ang {o.angel}%</span>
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
                          <span className="flex flex-wrap gap-1.5 font-mono-num">
                            <span className="text-slate-400">Com {o.comun}%</span>
                            <span className="text-emerald-400">PC {o.poco_comun}%</span>
                            <span className="text-sky-400">Rara {o.raro}%</span>
                            <span className="text-purple-400">Ép {o.epico}%</span>
                            <span className="text-amber-400">Leg {o.legendario}%</span>
                            <span className="text-rose-400">Mít {o.mitico}%</span>
                            <span className="text-fuchsia-300">God {o.god}%</span>
                            <span className="text-yellow-100">Ang {o.angel}%</span>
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

          {tab === 'goals' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-emerald-400/35 bg-slate-950/75 px-3.5 py-2.5 text-xs text-slate-300">
                Completa metas reales mientras combates, superas misiones y exploras incursiones. Las metas diarias se reinician cada día y ofrecen recompensas equilibradas para cuidar el progreso del juego.
              </div>

              <div>
                <h3 className="mb-2 flex items-center justify-between font-display text-xs font-bold uppercase tracking-wider text-amber-300">
                  <span>Metas Diarias</span>
                  <span className="font-mono-num text-[11px] font-normal text-slate-400">
                    {dailyGoals.filter((g) => claimedDaily.has(g.id)).length}/{dailyGoals.length} completadas hoy
                  </span>
                </h3>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {dailyGoals.map(renderGoalCard)}
                </div>
              </div>

              <div>
                <h3 className="mb-2 flex items-center justify-between font-display text-xs font-bold uppercase tracking-wider text-sky-300">
                  <span>Metas de Progreso</span>
                  <span className="font-mono-num text-[11px] font-normal text-slate-400">
                    {progressGoals.filter((g) => claimedProg.has(g.id)).length}/{progressGoals.length} reclamadas
                  </span>
                </h3>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {progressGoals.map(renderGoalCard)}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
