import { Clock, Gift, KeyRound, ShieldAlert, Swords, Truck, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { EXCURSION_CONSTANTS, HIDDEN_CHESTS, getExcursionOddsForPhase } from '../shared/gameConfig.ts';
import type {
  DailyActivitiesState,
  DungeonState,
  EscortState,
  PlayerState,
} from '../shared/types.ts';

interface ActivitiesModalProps {
  player: PlayerState;
  onPlayerSync: (p: PlayerState) => void;
  onEnterExcursion: () => Promise<boolean>;
  onToast: (text: string, tone?: 'info' | 'success' | 'warn') => void;
  onClose: () => void;
}

type TabKey = 'excursion' | 'dungeon' | 'escort' | 'chests';

export function ActivitiesModal({
  player,
  onPlayerSync,
  onEnterExcursion,
  onToast,
  onClose,
}: ActivitiesModalProps) {
  const [tab, setTab] = useState<TabKey>('excursion');
  const [daily, setDaily] = useState<DailyActivitiesState | null>(
    player.dailyActivities ?? null,
  );
  const [dungeon, setDungeon] = useState<DungeonState | null>(null);
  const [escort, setEscort] = useState<EscortState | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = async () => {
    try {
      const res = await fetch(`/api/adventure/state/${player.id}`);
      const data = (await res.json()) as {
        ok: boolean;
        daily?: DailyActivitiesState;
        dungeon?: DungeonState | null;
        escort?: EscortState | null;
        player?: PlayerState;
      };
      if (data.ok) {
        if (data.daily) setDaily(data.daily);
        setDungeon(data.dungeon ?? null);
        setEscort(data.escort ?? null);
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
        dungeon?: DungeonState | null;
        escort?: EscortState | null;
        player?: PlayerState;
      };
      if (data.daily) setDaily(data.daily);
      if (data.dungeon !== undefined) setDungeon(data.dungeon);
      if (data.escort !== undefined) setEscort(data.escort);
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
  const dgRemainSecs =
    dungeon && dungeon.active ? Math.max(0, Math.ceil((dungeon.endsAt - Date.now()) / 1000)) : 0;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/60 p-4">
      <div className="flex max-h-[88vh] w-full max-w-[680px] flex-col rounded-2xl hud-surface-strong p-6 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-white/10 pb-3.5">
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              Aventuras Diarias y Mazmorras
            </h2>
            <p className="mt-0.5 text-xs text-slate-300">
              Cuartel Patrulla Roja ({daily?.dungeonEntriesLeft ?? 2}/2 hoy) · Habitación del Tiempo:{' '}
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
            onClick={() => setTab('dungeon')}
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 font-display text-xs font-semibold ${
              tab === 'dungeon'
                ? 'bg-red-500 text-white'
                : 'bg-slate-900/80 text-slate-300 hover:text-white'
            }`}
          >
            <Swords className="h-3.5 w-3.5" />
            <span>Cuartel Patrulla Roja</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('escort')}
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 font-display text-xs font-semibold ${
              tab === 'escort'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-slate-900/80 text-slate-300 hover:text-white'
            }`}
          >
            <Truck className="h-3.5 w-3.5" />
            <span>Escolta de Carga</span>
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
                      Te teletransporta en tiempo real a la Grieta Cósmica con tu Discípulo. Supera fases progresivas cada vez más difíciles (Jefe cada 3 fases): mientras más lejos llegues, mayores rarezas, Zeni, Piedras ★ y Esferas del Dragón caerán al suelo.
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

          {tab === 'dungeon' && (
            <div className="space-y-3">
              {!dungeon || !dungeon.active ? (
                <div className="rounded-xl border border-red-400/35 bg-slate-950/75 p-4">
                  <h3 className="font-display text-base font-bold text-red-300">
                    Cuartel de la Patrulla Roja (Doanh Trại)
                  </h3>
                  <p className="mt-1 text-xs text-slate-300">
                    Mazmorra cooperativa de 3 salas con límite de 15 minutos y máximo 2 entradas diarias por jugador. Avanza oleada por oleada hasta derrotar al Comandante Rojo y abrir el cofre con equipo de alta rareza.
                  </p>
                  {dungeon?.lastMessage && (
                    <p className="mt-2 text-xs font-semibold text-amber-300">{dungeon.lastMessage}</p>
                  )}
                  <div className="mt-3 flex items-center justify-between">
                    <span className="font-mono-num text-xs text-slate-300">
                      Entradas disponibles hoy:{' '}
                      <strong className="text-amber-300">{daily?.dungeonEntriesLeft ?? 2}/2</strong>
                    </span>
                    <button
                      type="button"
                      disabled={busy || (daily?.dungeonEntriesLeft ?? 0) <= 0}
                      onClick={() => void callAction('/api/adventure/dungeon/start', {})}
                      className="rounded-xl bg-red-500 px-4 py-2 font-display text-xs font-bold text-white hover:bg-red-400 disabled:bg-slate-800 disabled:text-slate-500"
                    >
                      Entrar al Cuartel RR
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3 rounded-xl border border-red-400/50 bg-slate-950/85 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-sm font-bold text-red-300">
                      {dungeon.rooms[dungeon.currentRoom - 1].name}
                    </h3>
                    <span className="font-mono-num text-xs text-amber-300">
                      Tiempo: {Math.floor(dgRemainSecs / 60)}:{(dgRemainSecs % 60).toString().padStart(2, '0')}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {dungeon.rooms.map((r) => (
                      <div
                        key={r.room}
                        className={`rounded-lg border p-2 text-center text-[11px] ${
                          r.room === dungeon.currentRoom && !dungeon.completed
                            ? 'border-red-400 bg-red-950/45 text-white'
                            : r.enemiesRemaining === 0
                              ? 'border-emerald-400/60 bg-emerald-950/35 text-emerald-300'
                              : 'border-white/10 bg-slate-900/70 text-slate-400'
                        }`}
                      >
                        <div className="font-bold">Sala {r.room}</div>
                        <div className="font-mono-num">
                          {r.enemiesRemaining}/{r.enemiesTotal}
                        </div>
                      </div>
                    ))}
                  </div>

                  {dungeon.lastMessage && (
                    <p className="text-xs font-semibold text-amber-200">{dungeon.lastMessage}</p>
                  )}

                  <div className="flex flex-wrap gap-2">
                    {!dungeon.completed ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void callAction('/api/adventure/dungeon/attack', {})}
                        className="rounded-xl bg-red-500 px-4 py-2 font-display text-xs font-bold text-white hover:bg-red-400"
                      >
                        Atacar Oleada
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={busy || dungeon.chestClaimed}
                        onClick={() => void callAction('/api/adventure/dungeon/claim', {})}
                        className="rounded-xl bg-amber-500 px-4 py-2 font-display text-xs font-bold text-slate-950 hover:bg-amber-400"
                      >
                        Abrir Cofre de Recompensas
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void callAction('/api/adventure/dungeon/leave', {})}
                      className="rounded-xl bg-slate-800 px-4 py-2 font-display text-xs font-semibold text-slate-300 hover:bg-slate-700"
                    >
                      Salir
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'escort' && (
            <div className="rounded-xl border border-amber-400/35 bg-slate-950/75 p-4">
              <h3 className="font-display text-base font-bold text-amber-300">
                Misión de Transporte / Escolta de Carga
              </h3>
              <p className="mt-1 text-xs text-slate-300">
                Acompaña la nave de carga desde la zona actual hasta el punto de entrega y repele las emboscadas de bandidos para ganar +4,500 Zeni, +22 PotentialPoints y +1,200 PL.
              </p>

              {!escort || !escort.active ? (
                <div className="mt-3 space-y-2">
                  {escort?.lastMessage && (
                    <p className={`text-xs font-semibold ${escort.completed ? 'text-emerald-300' : 'text-red-300'}`}>
                      {escort.lastMessage}
                    </p>
                  )}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void callAction('/api/adventure/escort/start', {})}
                    className="rounded-xl bg-amber-500 px-4 py-2 font-display text-xs font-bold text-slate-950 hover:bg-amber-400"
                  >
                    Iniciar Escolta
                  </button>
                </div>
              ) : (
                <div className="mt-3 space-y-3">
                  <div className="flex items-center justify-between text-xs text-slate-200">
                    <span>{escort.fromZoneName} → {escort.toZoneName}</span>
                    <span className="font-mono-num font-bold text-amber-300">
                      {Math.round(escort.progressPct)}%
                    </span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-slate-900">
                    <div
                      className="h-full bg-amber-400 transition-all"
                      style={{ width: `${Math.min(100, escort.progressPct)}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-emerald-300">
                      Integridad Carga: {escort.cartHp}/{escort.cartMaxHp} HP
                    </span>
                    {escort.ambushActive && (
                      <span className="flex items-center gap-1 font-bold text-red-400">
                        <ShieldAlert className="h-3.5 w-3.5" />
                        ¡Emboscada ({escort.ambushBanditsRemaining})!
                      </span>
                    )}
                  </div>
                  {escort.lastMessage && (
                    <p className="text-xs font-semibold text-amber-200">{escort.lastMessage}</p>
                  )}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void callAction('/api/adventure/escort/defend', {})}
                    className={`rounded-xl px-4 py-2 font-display text-xs font-bold ${
                      escort.ambushActive
                        ? 'bg-red-500 text-white hover:bg-red-400'
                        : 'bg-sky-500 text-slate-950 hover:bg-sky-400'
                    }`}
                  >
                    {escort.ambushActive ? 'Repeler Bandido' : 'Escolta Rápida (+Avance)'}
                  </button>
                </div>
              )}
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
