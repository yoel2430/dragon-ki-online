import { useCallback, useEffect, useState } from 'react';
import { ArrowLeftRight, Shield, Swords, Trophy, Users, X } from 'lucide-react';
import { formatPowerLevel } from '../shared/combatMath.ts';
import { ITEM_CATALOG, RACE_CONFIGS, SOCIAL_CONSTANTS } from '../shared/gameConfig.ts';
import {
  CLAN_CREATE_COST_GEMS,
  CLAN_CREATE_COST_ZENI,
  CLAN_LEVEL_TABLE,
  CLAN_WAR_CRYSTAL_META,
  FUSION_CONFIG,
} from '../shared/clanFusionConfig.ts';
import type {
  ClanState,
  ClanWarState,
  FusionRequestState,
  ItemId,
  PartyState,
  PlayerState,
  RaceId,
  TournamentRankEntry,
  TournamentState,
  TradeSessionState,
} from '../shared/types.ts';

interface SocialSnapshot {
  party: PartyState | null;
  clan: ClanState | null;
  clans: Array<{
    id: string;
    name: string;
    tag: string;
    level: number;
    memberCount: number;
    defBonusPct: number;
    kiRegenBonusPct: number;
  }>;
  nearbyPlayers: Array<{
    id: string;
    name: string;
    race: RaceId;
    powerLevel: number;
    clanTag: string | null;
  }>;
  tournament: TournamentState;
  ranking: TournamentRankEntry[];
  trade: TradeSessionState | null;
  pendingFusionRequests?: FusionRequestState[];
  clanWar?: ClanWarState | null;
}

interface SocialHubModalProps {
  player: PlayerState;
  initialTab?: 'party' | 'clan' | 'tournament' | 'trade';
  onPlayerSync: (player: PlayerState) => void;
  onToast: (text: string, tone?: 'info' | 'success' | 'warn') => void;
  onClose: () => void;
}

export function SocialHubModal({
  player,
  initialTab = 'party',
  onPlayerSync,
  onToast,
  onClose,
}: SocialHubModalProps) {
  const [tab, setTab] = useState<'party' | 'clan' | 'tournament' | 'trade'>(initialTab);
  const [clanSubTab, setClanSubTab] = useState<'members' | 'buffs' | 'war'>('members');
  const [createPayWith, setCreatePayWith] = useState<'zeni' | 'gems'>('zeni');
  const [snap, setSnap] = useState<SocialSnapshot | null>(null);
  const [clanName, setClanName] = useState('');
  const [clanTag, setClanTag] = useState('');
  const [chatText, setChatText] = useState('');
  const [offerZeni, setOfferZeni] = useState(0);
  const [nowTick, setNowTick] = useState(Date.now());

  const refresh = useCallback(async () => {
    try {
      const res = await fetch(`/api/social/${player.id}`);
      const data = (await res.json()) as { ok: boolean } & SocialSnapshot;
      if (data.ok) setSnap(data);
    } catch {
      // ignore
    }
  }, [player.id]);

  useEffect(() => {
    void refresh();
    const t = window.setInterval(() => {
      setNowTick(Date.now());
      void refresh();
    }, 1000);
    return () => window.clearInterval(t);
  }, [refresh]);

  const callApi = async (url: string, body: Record<string, unknown>) => {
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
        player?: PlayerState;
      };
      if (data.player) onPlayerSync(data.player);
      if (!data.ok && data.reason) onToast(data.reason, 'warn');
      else if (data.message) onToast(data.message, 'success');
      await refresh();
    } catch {
      onToast('Error de red en función social.', 'warn');
    }
  };

  const tradeUnlockRem = snap?.trade
    ? Math.max(0, Math.ceil((snap.trade.confirmUnlockAt - nowTick) / 1000))
    : 0;
  const tourCountdownRem = snap?.tournament?.phase === 'countdown'
    ? Math.max(0, Math.ceil((snap.tournament.countdownEndsAt - nowTick) / 1000))
    : 0;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-4">
      <div className="max-h-[90vh] w-full max-w-[780px] overflow-y-auto rounded-2xl hud-surface-strong p-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-amber-400" />
            <h2 className="font-display text-lg font-bold text-white">
              Social, Clan, Torneo PvP y Comercio
            </h2>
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

        {/* Tabs */}
        <div className="mt-3 grid grid-cols-4 gap-2">
          {([
            { id: 'party', label: 'Party (PT)', icon: Users },
            { id: 'clan', label: 'Clan', icon: Shield },
            { id: 'tournament', label: 'Torneo PvP', icon: Trophy },
            { id: 'trade', label: 'Comercio', icon: ArrowLeftRight },
          ] as const).map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-bold transition-colors ${
                  active
                    ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                    : 'border-white/12 bg-slate-950/60 text-slate-300 hover:border-white/30'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* PARTY TAB */}
        {tab === 'party' && (
          <div className="mt-4 space-y-3">
            <div className="rounded-xl border border-white/10 bg-slate-950/60 p-3.5">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-display text-sm font-bold text-white">
                    Grupo Actual ({snap?.party?.members.length ?? 0} / {SOCIAL_CONSTANTS.PARTY_MAX_MEMBERS})
                  </div>
                  <p className="text-xs text-slate-400">
                    Sin fuego amigo · +15% Power Level y Zeni compartido en rango cercano.
                  </p>
                </div>
                {snap?.party ? (
                  <button
                    type="button"
                    onClick={() => void callApi('/api/party/leave', {})}
                    className="rounded-lg border border-red-400/50 bg-red-950/60 px-3 py-1.5 text-xs font-semibold text-red-200"
                  >
                    Salir del Grupo
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void callApi('/api/party/invite', {})}
                    className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
                  >
                    Crear Grupo
                  </button>
                )}
              </div>
              {snap?.party && (
                <div className="mt-3 space-y-2">
                  {snap.party.members.map((m) => (
                    <div key={m.id} className="rounded-lg border border-white/10 bg-slate-900/75 p-2.5 text-xs">
                      <div className="flex justify-between">
                        <span className="font-bold text-white">
                          {m.name} ({RACE_CONFIGS[m.race].name})
                        </span>
                        <span className="font-mono-num text-amber-300">
                          PL {formatPowerLevel(m.powerLevel)}
                        </span>
                      </div>
                      <div className="mt-1.5 grid grid-cols-2 gap-2 text-[10px]">
                        <div>
                          <div className="h-2 overflow-hidden rounded bg-slate-800">
                            <div
                              className="h-full bg-emerald-500"
                              style={{ width: `${Math.min(100, (m.hp / Math.max(1, m.maxHp)) * 100)}%` }}
                            />
                          </div>
                          <span className="text-emerald-300">HP {m.hp}/{m.maxHp}</span>
                        </div>
                        <div>
                          <div className="h-2 overflow-hidden rounded bg-slate-800">
                            <div
                              className="h-full bg-sky-500"
                              style={{ width: `${Math.min(100, (m.ki / Math.max(1, m.maxKi)) * 100)}%` }}
                            />
                          </div>
                          <span className="text-sky-300">KI {m.ki}/{m.maxKi}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-xl border border-white/10 bg-slate-950/60 p-3.5">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Guerreros Conectados
              </div>
              {snap && snap.nearbyPlayers.length > 0 ? (
                <div className="mt-2 space-y-1.5">
                  {snap.nearbyPlayers.map((np) => (
                    <div key={np.id} className="flex items-center justify-between rounded-lg bg-slate-900/70 px-3 py-2 text-xs">
                      <span className="text-white">
                        {np.clanTag && <span className="mr-1 text-amber-300">[{np.clanTag}]</span>}
                        {np.name} · PL {formatPowerLevel(np.powerLevel)}
                      </span>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => void callApi('/api/party/invite', { targetPlayerId: np.id })}
                          className="rounded bg-sky-600 px-2 py-1 text-[10px] font-bold text-white"
                        >
                          Invitar PT
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setTab('trade');
                            void callApi('/api/trade/open', { partnerId: np.id });
                          }}
                          className="rounded bg-amber-600 px-2 py-1 text-[10px] font-bold text-white"
                        >
                          Comerciar
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-1 text-xs text-slate-500">
                  No hay otros jugadores en esta sesión todavía. Abre otra pestaña para probar multijugador o prueba el Torneo/Comercio con bots.
                </p>
              )}
            </div>

            {/* Fusion Controls (Metamoru Dance / Potara / Disciple) */}
            <div className="rounded-xl border border-amber-400/35 bg-gradient-to-r from-amber-950/35 via-slate-950/75 to-sky-950/35 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-display text-sm font-bold text-amber-300">
                    Fusión Metamoru / Pendientes Potara
                  </div>
                  <p className="text-[11px] text-slate-300">
                    Danza: ×1.25 (10 min, diff ≤20% PL) · Potara: ×1.40 (+15% Crítico, 15 min, sin restricción PL)
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {!player.knowsFusionDance && (
                    <button
                      type="button"
                      disabled={player.zeni < FUSION_CONFIG.DANCE_LEARN_COST_ZENI}
                      onClick={() => void callApi('/api/fusion/learn-dance', {})}
                      className="rounded-lg bg-sky-500 px-3 py-1.5 text-[11px] font-bold text-slate-950 hover:bg-sky-400 disabled:bg-slate-800 disabled:text-slate-500"
                    >
                      Aprender Danza ({FUSION_CONFIG.DANCE_LEARN_COST_ZENI.toLocaleString('es-ES')} Z)
                    </button>
                  )}
                  {player.fusion?.active ? (
                    <button
                      type="button"
                      onClick={() => void callApi('/api/fusion/cancel', {})}
                      className="rounded-lg bg-rose-500 px-3 py-1.5 text-[11px] font-bold text-white"
                    >
                      Separar Fusión
                    </button>
                  ) : (
                    player.disciple?.unlocked && (
                      <>
                        <button
                          type="button"
                          onClick={() => void callApi('/api/fusion/pothala', { method: 'dance' })}
                          className="rounded-lg bg-sky-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-sky-500"
                        >
                          Danza c/ Discípulo
                        </button>
                        <button
                          type="button"
                          onClick={() => void callApi('/api/fusion/pothala', { method: 'pothala' })}
                          className="rounded-lg bg-amber-400 px-2.5 py-1.5 text-[11px] font-bold text-slate-950 hover:bg-amber-300"
                        >
                          Potara c/ Discípulo
                        </button>
                      </>
                    )
                  )}
                </div>
              </div>

              {(snap?.pendingFusionRequests ?? []).length > 0 && (
                <div className="mt-2.5 space-y-1.5">
                  {(snap?.pendingFusionRequests ?? []).map((req) => (
                    <div
                      key={req.id}
                      className="flex items-center justify-between rounded-lg border border-yellow-400/50 bg-yellow-950/35 px-3 py-2 text-xs"
                    >
                      <span className="text-yellow-100">
                        <strong>{req.fromName}</strong> solicita Fusión{' '}
                        <span className="font-bold text-yellow-300">
                          {req.kind === 'pothala' ? 'Potara' : 'Danza Metamoru'}
                        </span>
                      </span>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => void callApi('/api/fusion/respond', { requestId: req.id, accept: true })}
                          className="rounded bg-emerald-500 px-2.5 py-1 text-[10px] font-bold text-slate-950"
                        >
                          Aceptar
                        </button>
                        <button
                          type="button"
                          onClick={() => void callApi('/api/fusion/respond', { requestId: req.id, accept: false })}
                          className="rounded bg-rose-600 px-2.5 py-1 text-[10px] font-bold text-white"
                        >
                          Rechazar
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* CLAN TAB (3 Sub-Tabs: Miembros, Habilidades/Buffs, Guerra y Mazmorras) */}
        {tab === 'clan' && (
          <div className="mt-4 space-y-3">
            {snap?.clan ? (() => {
              const myMember = snap.clan.members.find((m) => m.id === player.id);
              const myRole = myMember?.role ?? 'member';
              const isLeader = myRole === 'leader';
              const isOfficer = myRole === 'leader' || myRole === 'captain';
              const war = snap.clanWar;
              const tpCdSec = Math.max(0, Math.ceil(((player.leaderTeleportCooldownUntil ?? 0) - nowTick) / 1000));
              const roleBadge = (r: string) =>
                r === 'leader' ? 'Líder' : r === 'captain' ? 'Sub-Líder' : 'Miembro';

              return (
                <div className="space-y-3">
                  {/* Clan Header */}
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-400/35 bg-slate-950/70 px-4 py-2.5">
                    <div>
                      <div className="font-display text-base font-bold text-amber-300">
                        [{snap.clan.tag}] {snap.clan.name} · Nv.{snap.clan.level}
                      </div>
                      <div className="text-[11px] text-slate-300">
                        Miembros: {snap.clan.members.length}/{snap.clan.maxMembers ?? 15} · Tesoro:{' '}
                        <span className="font-mono-num text-amber-300">{(snap.clan.treasuryZeni ?? snap.clan.donations).toLocaleString('es-ES')} Z</span> ·{' '}
                        <span className="font-mono-num text-cyan-300">{snap.clan.treasuryGems ?? 0} Crist.</span> · Victorias Guerra: {snap.clan.warWins ?? 0}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void callApi('/api/clan/leave', {})}
                      className="rounded border border-red-400/50 px-2.5 py-1 text-[11px] font-semibold text-red-300 hover:bg-red-950/50"
                    >
                      Salir del Clan
                    </button>
                  </div>

                  {/* 3 Clan Sub-Tabs */}
                  <div className="grid grid-cols-3 gap-2">
                    {([
                      { id: 'members', label: 'Miembros' },
                      { id: 'buffs', label: 'Habilidades / Buffs' },
                      { id: 'war', label: 'Guerra y Mazmorras' },
                    ] as const).map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setClanSubTab(st.id)}
                        className={`rounded-lg border py-1.5 font-display text-xs font-bold transition-colors ${
                          clanSubTab === st.id
                            ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                            : 'border-white/10 bg-slate-950/60 text-slate-400 hover:text-white'
                        }`}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>

                  {clanSubTab === 'members' && (
                    <div className="grid gap-3 md:grid-cols-2">
                      <div className="rounded-xl border border-white/10 bg-slate-950/60 p-3.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                            Lista de Miembros
                          </span>
                          {!isLeader && (
                            <button
                              type="button"
                              disabled={tpCdSec > 0}
                              onClick={() => void callApi('/api/clan/teleport-leader', {})}
                              className="rounded bg-sky-600 px-2 py-1 text-[10px] font-bold text-white disabled:opacity-40"
                            >
                              {tpCdSec > 0 ? `TP Líder (${tpCdSec}s)` : 'TP al Líder'}
                            </button>
                          )}
                        </div>
                        <div className="mt-2 max-h-52 space-y-1.5 overflow-y-auto">
                          {snap.clan.members.map((m) => (
                            <div
                              key={m.id}
                              className="flex flex-wrap items-center justify-between gap-1 rounded-lg bg-slate-900/65 px-2.5 py-1.5 text-xs"
                            >
                              <div className="min-w-0">
                                <span className="font-semibold text-white">{m.name}</span>{' '}
                                <span className="text-[10px] text-amber-300">[{roleBadge(m.role)}]</span>
                                <div className="text-[10px] text-slate-400">
                                  PL {formatPowerLevel(m.powerLevel)} · Aporte: {(m.contribution ?? 0).toLocaleString('es-ES')}
                                </div>
                              </div>
                              {isOfficer && m.id !== player.id && m.role !== 'leader' && (
                                <div className="flex gap-1">
                                  {isLeader && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        void callApi('/api/clan/promote', {
                                          targetPlayerId: m.id,
                                          newRole: m.role === 'captain' ? 'member' : 'captain',
                                        })
                                      }
                                      className="rounded bg-amber-600 px-1.5 py-0.5 text-[9px] font-bold text-white"
                                    >
                                      {m.role === 'captain' ? 'Degradar' : 'Sub-Líder'}
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void callApi('/api/clan/kick', { targetPlayerId: m.id })
                                    }
                                    className="rounded bg-rose-700 px-1.5 py-0.5 text-[9px] font-bold text-white"
                                  >
                                    Expulsar
                                  </button>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="flex flex-col rounded-xl border border-white/10 bg-slate-950/60 p-3.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold uppercase tracking-wider text-sky-300">
                            Chat Privado (/c)
                          </span>
                          <button
                            type="button"
                            onClick={() => void callApi('/api/clan/senzu/request', {})}
                            className="rounded bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white hover:bg-emerald-500"
                          >
                            Pedir Senzu
                          </button>
                        </div>
                        <div className="mt-2 h-44 flex-1 space-y-1.5 overflow-y-auto rounded-lg bg-slate-900/70 p-2.5 text-xs">
                          {snap.clan.chatLog.map((c) => (
                            <div key={c.id} className={c.kind === 'senzu_request' ? 'rounded border border-emerald-500/40 bg-emerald-950/40 p-1.5' : ''}>
                              <span className="font-bold text-amber-300">{c.sender}: </span>
                              <span className="text-slate-200">{c.text}</span>
                              {c.kind === 'senzu_request' && c.requestId && (
                                <div className="mt-1 flex items-center justify-between text-[10px]">
                                  <span className="text-emerald-300">
                                    Donadas: {c.donatedCount ?? 0}/{c.targetCount ?? 5}
                                  </span>
                                  {(c.donatedCount ?? 0) < (c.targetCount ?? 5) && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        void callApi('/api/clan/senzu/donate', { requestId: c.requestId })
                                      }
                                      className="rounded bg-emerald-500 px-2 py-0.5 font-bold text-slate-950"
                                    >
                                      Donar 1 Senzu
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                        <form
                          className="mt-2 flex gap-2"
                          onSubmit={(e) => {
                            e.preventDefault();
                            if (!chatText.trim()) return;
                            void callApi('/api/clan/chat', { text: chatText });
                            setChatText('');
                          }}
                        >
                          <input
                            type="text"
                            value={chatText}
                            onChange={(e) => setChatText(e.target.value)}
                            placeholder="/c ¡Hola clan!"
                            className="flex-1 rounded-lg border border-white/15 bg-slate-900 px-2.5 py-1.5 text-xs text-white outline-none focus:border-sky-400"
                          />
                          <button
                            type="submit"
                            className="rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-bold text-white"
                          >
                            Enviar
                          </button>
                        </form>
                      </div>
                    </div>
                  )}

                  {clanSubTab === 'buffs' && (
                    <div className="space-y-3 rounded-xl border border-white/10 bg-slate-950/60 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="font-display text-sm font-bold text-amber-300">
                            Nivel del Clan {snap.clan.level} / 10
                          </div>
                          <div className="text-xs text-slate-300">
                            XP Clan: {snap.clan.xp ?? 0} / {snap.clan.xpToNext ?? 1000} · Defensa Base: +{snap.clan.defBonusPct}% · Ki Regen: +{snap.clan.kiRegenBonusPct}%
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => void callApi('/api/clan/donate', { amount: 5000 })}
                          className="rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
                        >
                          Donar 5,000 Zeni (+XP)
                        </button>
                      </div>
                      <div className="h-2.5 overflow-hidden rounded bg-slate-800">
                        <div
                          className="h-full bg-gradient-to-r from-amber-500 to-yellow-300"
                          style={{
                            width: `${Math.min(100, ((snap.clan.xp ?? 0) / Math.max(1, snap.clan.xpToNext ?? 1000)) * 100)}%`,
                          }}
                        />
                      </div>
                      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                        {CLAN_LEVEL_TABLE.filter((l) => l.level % 2 === 0).map((lvl) => {
                          const unlocked = snap.clan!.level >= lvl.level;
                          return (
                            <div
                              key={lvl.level}
                              className={`rounded-lg border p-2.5 text-xs ${
                                unlocked
                                  ? 'border-emerald-400/60 bg-emerald-950/35 text-emerald-100'
                                  : 'border-white/10 bg-slate-900/60 text-slate-400'
                              }`}
                            >
                              <div className="font-bold">
                                Nv.{lvl.level} · {lvl.maxMembers} miembros
                              </div>
                              <div className="mt-0.5 text-[11px]">
                                {[
                                  lvl.plGainPct > 0 ? `+${lvl.plGainPct}% SM/Pot` : '',
                                  lvl.hpKiPct > 0 ? `+${lvl.hpKiPct}% HP/Ki` : '',
                                  lvl.dmgDefPct > 0 ? `+${lvl.dmgDefPct}% Daño/DEF` : '',
                                  lvl.bossDropPct > 0 ? `+${lvl.bossDropPct}% Drop Jefe` : '',
                                  lvl.allStatsPct > 0 ? `+${lvl.allStatsPct}% Todas Stats` : '',
                                ].filter(Boolean).join(' · ')}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {clanSubTab === 'war' && (
                    <div className="grid gap-3 md:grid-cols-2">
                      {/* Daily Clan Dungeon */}
                      <div className="rounded-xl border border-red-400/40 bg-red-950/25 p-3.5">
                        <div className="font-display text-sm font-bold text-red-300">
                          Mazmorra: Asalto a la Base Red Ribbon
                        </div>
                        <p className="mt-1 text-xs text-slate-300">
                          1 vez al día (30 min). Solo el Líder o Sub-Líder puede iniciar la incursión para el clan.
                        </p>
                        <button
                          type="button"
                          disabled={!isOfficer}
                          onClick={() => void callApi('/api/clan/dungeon/red-ribbon', {})}
                          className="mt-3 w-full rounded-xl bg-red-600 py-2 font-display text-xs font-bold text-white hover:bg-red-500 disabled:bg-slate-800 disabled:text-slate-500"
                        >
                          {isOfficer ? 'Iniciar Asalto del Clan' : 'Solo Líder / Sub-Líder'}
                        </button>
                      </div>

                      {/* Clan War PvP */}
                      <div className="rounded-xl border border-purple-400/40 bg-purple-950/25 p-3.5">
                        <div className="font-display text-sm font-bold text-purple-200">
                          Guerra de Clanes PvP (15v15 · 2,000 Pts)
                        </div>
                        {war?.active ? (
                          <div className="mt-2 space-y-2 text-xs">
                            <div className="flex justify-between font-bold">
                              <span className="text-sky-300">{war.clanA?.name ?? 'Equipo A'}: {war.clanA?.score ?? 0}</span>
                              <span className="text-rose-300">{war.clanB?.name ?? 'Esperando rival'}: {war.clanB?.score ?? 0}</span>
                            </div>
                            <div className="grid grid-cols-3 gap-1.5">
                              {war.crystals.map((cr) => {
                                const meta = CLAN_WAR_CRYSTAL_META[cr.id as keyof typeof CLAN_WAR_CRYSTAL_META];
                                const ownerName = cr.ownerClanId
                                  ? cr.ownerClanId === war.clanA?.id
                                    ? war.clanA.name
                                    : war.clanB?.name ?? cr.ownerClanId
                                  : 'Neutral';
                                return (
                                  <button
                                    key={cr.id}
                                    type="button"
                                    onClick={() =>
                                      void callApi('/api/clan/war/capture', { crystalId: cr.id })
                                    }
                                    className="rounded-lg border border-white/15 bg-slate-900/80 px-1.5 py-2 text-center text-[10px] hover:border-amber-400"
                                  >
                                    <div className="font-bold text-white">{meta?.name ?? cr.name}</div>
                                    <div className="text-amber-300">{ownerName}</div>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        ) : (
                          <>
                            <p className="mt-1 text-xs text-slate-300">
                              Captura los 3 Cristales de Energía (+10 pts/5s) y derrota rivales (+5 pts). Premio: Título Clan Supremo (7d) + 2% impuesto tiendas.
                            </p>
                            <button
                              type="button"
                              onClick={() => void callApi('/api/clan/war/join', {})}
                              className="mt-3 w-full rounded-xl bg-purple-600 py-2 font-display text-xs font-bold text-white hover:bg-purple-500"
                            >
                              Unirse / Declarar Guerra
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })() : (
              <div className="grid gap-3 md:grid-cols-2">
                <div className="rounded-xl border border-white/10 bg-slate-950/60 p-3.5">
                  <div className="font-display text-sm font-bold text-white">
                    Unirse a un Clan
                  </div>
                  <div className="mt-2 space-y-2">
                    {snap?.clans.map((c) => (
                      <div key={c.id} className="flex items-center justify-between rounded-lg bg-slate-900/75 px-3 py-2 text-xs">
                        <div>
                          <div className="font-bold text-amber-300">
                            [{c.tag}] {c.name} · Nv.{c.level}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            +{c.defBonusPct}% DEF · +{c.kiRegenBonusPct}% Ki · {c.memberCount} miembros
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => void callApi('/api/clan/join', { clanId: c.id })}
                          className="rounded bg-emerald-600 px-2.5 py-1 text-[10px] font-bold text-white"
                        >
                          Unirme
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="rounded-xl border border-white/10 bg-slate-950/60 p-3.5">
                  <div className="font-display text-sm font-bold text-white">
                    Fundar Clan (Administrador de Clanes)
                  </div>
                  <div className="mt-2 space-y-2">
                    <input
                      type="text"
                      maxLength={20}
                      value={clanName}
                      onChange={(e) => setClanName(e.target.value)}
                      placeholder="Nombre del clan"
                      className="w-full rounded-lg border border-white/15 bg-slate-900 px-3 py-1.5 text-xs text-white outline-none"
                    />
                    <input
                      type="text"
                      maxLength={4}
                      value={clanTag}
                      onChange={(e) => setClanTag(e.target.value.toUpperCase())}
                      placeholder="TAG (2–4 letras)"
                      className="w-full rounded-lg border border-white/15 bg-slate-900 px-3 py-1.5 text-xs text-white outline-none"
                    />
                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      <button
                        type="button"
                        onClick={() => setCreatePayWith('zeni')}
                        className={`rounded-lg border py-1.5 font-bold ${
                          createPayWith === 'zeni'
                            ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                            : 'border-white/10 bg-slate-900 text-slate-400'
                        }`}
                      >
                        {CLAN_CREATE_COST_ZENI.toLocaleString('es-ES')} Zeni
                      </button>
                      <button
                        type="button"
                        onClick={() => setCreatePayWith('gems')}
                        className={`rounded-lg border py-1.5 font-bold ${
                          createPayWith === 'gems'
                            ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                            : 'border-white/10 bg-slate-900 text-slate-400'
                        }`}
                      >
                        {CLAN_CREATE_COST_GEMS} Cristales
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        void callApi('/api/clan/create', {
                          name: clanName,
                          tag: clanTag,
                          payWith: createPayWith,
                        })
                      }
                      className="w-full rounded-lg bg-amber-500 py-2 text-xs font-bold text-slate-950"
                    >
                      Crear Clan
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TOURNAMENT TAB */}
        {tab === 'tournament' && snap && (
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            <div className="rounded-xl border border-white/10 bg-slate-950/60 p-3.5">
              <div className="flex items-center justify-between">
                <div className="font-display text-sm font-bold text-amber-300">
                  Torneo de las Artes Marciales (1v1)
                </div>
                <span className="font-mono-num text-xs text-emerald-300">
                  {snap.tournament.points} Pts · {snap.tournament.wins} Vic.
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-400">
                HP mínimo protegido en 1. Consumibles bloqueados durante el duelo.
              </p>

              {snap.tournament.active ? (
                <div className="mt-3 space-y-3 rounded-xl border border-amber-400/40 bg-slate-900/80 p-3">
                  <div className="text-center font-display text-sm font-bold text-white">
                    {snap.tournament.phase === 'countdown'
                      ? `¡Comienza en ${tourCountdownRem}s!`
                      : `VS ${snap.tournament.opponentName}`}
                  </div>
                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <span>{player.name}</span>
                      <span className="text-emerald-300">{Math.round(player.stats.hp)} / {player.stats.maxHp}</span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded bg-slate-800">
                      <div
                        className="h-full bg-emerald-500"
                        style={{ width: `${(player.stats.hp / Math.max(1, player.stats.maxHp)) * 100}%` }}
                      />
                    </div>
                    <div className="flex justify-between pt-1">
                      <span>{snap.tournament.opponentName}</span>
                      <span className="text-red-300">{snap.tournament.opponentHp} / {snap.tournament.opponentMaxHp}</span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded bg-slate-800">
                      <div
                        className="h-full bg-red-500"
                        style={{ width: `${(snap.tournament.opponentHp / Math.max(1, snap.tournament.opponentMaxHp)) * 100}%` }}
                      />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={snap.tournament.phase !== 'fighting'}
                      onClick={() => void callApi('/api/tournament/strike', { power: 'normal' })}
                      className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-orange-600 py-2 text-xs font-bold text-white disabled:opacity-40"
                    >
                      <Swords className="h-3.5 w-3.5" /> Golpe Rápido
                    </button>
                    <button
                      type="button"
                      disabled={snap.tournament.phase !== 'fighting'}
                      onClick={() => void callApi('/api/tournament/strike', { power: 'heavy' })}
                      className="flex-1 rounded-lg bg-sky-600 py-2 text-xs font-bold text-white disabled:opacity-40"
                    >
                      Onda Ki (36 KI)
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => void callApi('/api/tournament/leave', {})}
                    className="w-full rounded-lg border border-white/15 py-1 text-[11px] text-slate-300"
                  >
                    Abandonar Arena
                  </button>
                </div>
              ) : (
                <div className="mt-3 space-y-2">
                  {snap.tournament.lastResult && (
                    <div className="rounded-lg border border-emerald-400/40 bg-emerald-950/60 p-2 text-xs text-emerald-200">
                      {snap.tournament.lastResult}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => void callApi('/api/tournament/start', {})}
                    className="w-full rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 py-2.5 font-display text-sm font-bold text-slate-950"
                  >
                    Entrar al Torneo 1v1
                  </button>
                </div>
              )}
            </div>

            <div className="rounded-xl border border-white/10 bg-slate-950/60 p-3.5">
              <div className="font-display text-sm font-bold text-white">
                Clasificación del Torneo
              </div>
              <div className="mt-2 space-y-1.5">
                {snap.ranking.map((r, i) => (
                  <div key={r.playerId} className="flex items-center justify-between rounded-lg bg-slate-900/70 px-3 py-1.5 text-xs">
                    <span className="text-white">
                      <span className="mr-2 font-mono-num text-amber-300">#{i + 1}</span>
                      {r.name}
                    </span>
                    <span className="font-mono-num text-emerald-300">
                      {r.points} pts ({r.wins}V)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TRADE TAB */}
        {tab === 'trade' && snap && (
          <div className="mt-4 space-y-3">
            {!snap.trade || !snap.trade.active ? (
              <div className="rounded-xl border border-white/10 bg-slate-950/60 p-4 text-center">
                {snap.trade?.message && (
                  <p className="mb-2 text-xs font-semibold text-emerald-300">{snap.trade.message}</p>
                )}
                <p className="text-xs text-slate-300">
                  Al abrir comercio se activa <strong className="text-amber-300">IsTrading = true</strong> en el servidor, bloqueando el uso y compra de ítems, con doble confirmación y bloqueo de 3s.
                </p>
                <button
                  type="button"
                  onClick={() => void callApi('/api/trade/open', { partnerId: 'bot_capsule' })}
                  className="mt-3 rounded-xl bg-amber-500 px-5 py-2 font-display text-xs font-bold text-slate-950 hover:bg-amber-400"
                >
                  Probar Comercio Seguro (Mercader Capsule)
                </button>
              </div>
            ) : (
              <div className="rounded-xl border border-amber-400/50 bg-slate-950/70 p-4">
                <div className="flex items-center justify-between">
                  <span className="font-display text-sm font-bold text-amber-300">
                    Comercio con {snap.trade.partnerName} · Inventario Bloqueado
                  </span>
                  <button
                    type="button"
                    onClick={() => void callApi('/api/trade/cancel', {})}
                    className="rounded border border-red-400/50 px-2.5 py-1 text-[10px] font-bold text-red-300"
                  >
                    Cancelar
                  </button>
                </div>
                {snap.trade.message && (
                  <div className="mt-1.5 text-xs text-sky-300">{snap.trade.message}</div>
                )}

                <div className="mt-3 grid gap-3 md:grid-cols-2">
                  <div className="rounded-lg border border-white/10 bg-slate-900/80 p-3 text-xs">
                    <div className="font-bold text-white">Tu Oferta ({snap.trade.myLocked ? 'FIJADA' : 'Editando'})</div>
                    <label className="mt-2 block text-[11px] text-slate-400">
                      Zeni (tienes {player.zeni})
                      <input
                        type="number"
                        min={0}
                        max={player.zeni}
                        value={offerZeni}
                        onChange={(e) => setOfferZeni(Number(e.target.value) || 0)}
                        className="mt-1 w-full rounded border border-white/15 bg-slate-950 px-2 py-1 text-white"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        void callApi('/api/trade/offer', { offer: { zeni: offerZeni, items: [] } })
                      }
                      className="mt-2 w-full rounded bg-slate-700 py-1 text-[11px] font-semibold text-white hover:bg-slate-600"
                    >
                      Actualizar Oferta (Reinicia 3s)
                    </button>
                  </div>

                  <div className="rounded-lg border border-white/10 bg-slate-900/80 p-3 text-xs">
                    <div className="font-bold text-emerald-300">
                      Oferta de {snap.trade.partnerName} ({snap.trade.theirLocked ? 'FIJADA' : 'Editando'})
                    </div>
                    <div className="mt-2 space-y-1 text-slate-200">
                      <div>Zeni: {snap.trade.theirOffer.zeni}</div>
                      {snap.trade.theirOffer.items.map((it) => (
                        <div key={it.id}>
                          • {ITEM_CATALOG[it.id as ItemId]?.name ?? it.id} ×{it.count}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    disabled={snap.trade.myLocked}
                    onClick={() => void callApi('/api/trade/lock', {})}
                    className="flex-1 rounded-lg bg-sky-600 py-2 text-xs font-bold text-white disabled:opacity-40"
                  >
                    1. Fijar Oferta
                  </button>
                  <button
                    type="button"
                    disabled={!snap.trade.myLocked || tradeUnlockRem > 0}
                    onClick={() => void callApi('/api/trade/confirm', {})}
                    className="flex-1 rounded-lg bg-emerald-600 py-2 text-xs font-bold text-white disabled:opacity-40"
                  >
                    {tradeUnlockRem > 0 ? `2. Confirmar (${tradeUnlockRem}s)` : '2. Confirmar Intercambio'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
