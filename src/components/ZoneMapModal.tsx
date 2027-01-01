import { CheckCircle2, Compass, Lock, MapPin, Navigation, ScrollText, Sparkles, Swords, X } from 'lucide-react';
import { useState } from 'react';
import {
  MAIN_QUEST_CHAIN_26,
  REPEATABLE_BOUNTIES,
  SUB_ZONES,
  SUB_ZONE_MAP,
  WORLD_REGIONS,
  getRegionUnlockGuide,
  getStoryQuestRequirement,
  type RegionId,
} from '../shared/worldExpansion.ts';
import { QUEST_CHAIN } from '../shared/gameConfig.ts';
import type { PlayerState } from '../shared/types.ts';

interface ZoneMapModalProps {
  player: PlayerState;
  viaSpaceship?: boolean;
  initialTab?: 'map' | 'quests';
  onTravelSubZone: (subZoneId: string) => void;
  onAcceptBounty: (bountyId: string) => Promise<{ ok: boolean; message?: string }>;
  onCompleteBounty: (bountyId: string) => Promise<{ ok: boolean; message?: string }>;
  onClose: () => void;
}

const REGION_ACCENTS: Record<RegionId, string> = {
  tierra: 'from-amber-500/20 via-orange-500/10 to-transparent border-amber-400/35',
  namek: 'from-emerald-500/25 via-teal-500/10 to-transparent border-emerald-400/40',
  espacio: 'from-purple-500/25 via-indigo-500/10 to-transparent border-purple-400/40',
  divino: 'from-yellow-400/25 via-rose-500/10 to-transparent border-yellow-300/45',
};

export function ZoneMapModal({
  player,
  viaSpaceship = false,
  initialTab = 'map',
  onTravelSubZone,
  onAcceptBounty,
  onCompleteBounty,
  onClose,
}: ZoneMapModalProps) {
  const [tab, setTab] = useState<'map' | 'quests'>(initialTab);
  const [selectedRegion, setSelectedRegion] = useState<RegionId>('tierra');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const unlocked = player.unlockedRegions ?? ['tierra'];
  const currentSubZone = player.currentSubZoneId ?? 'aldea_aru';
  const storyIdx = Math.min(MAIN_QUEST_CHAIN_26.length, Math.max(0, Math.round(player.storyQuestIndex ?? 0)));
  const activeQuest = MAIN_QUEST_CHAIN_26[storyIdx] ?? null;

  const regionSubZones = SUB_ZONES.filter((s) => s.regionId === selectedRegion);
  const regionUnlocked = selectedRegion === 'tierra' || unlocked.includes(selectedRegion);

  // Story quest progress calculation
  const qReq = activeQuest ? getStoryQuestRequirement(activeQuest) : null;
  const qProg =
    player.storyQuestProgress && player.storyQuestProgress.questIndex === storyIdx
      ? player.storyQuestProgress
      : { questIndex: storyIdx, kills: 0, bossKills: 0 };
  const targetSub = activeQuest ? SUB_ZONE_MAP[activeQuest.subZoneId] : undefined;
  const qInTargetZone = Boolean(
    activeQuest &&
      (player.currentSubZoneId ?? 'aldea_aru') === activeQuest.subZoneId &&
      (!targetSub || player.zoneId === targetSub.zoneId),
  );
  const qCurrentVal = qReq
    ? qReq.kind === 'explore'
      ? qInTargetZone
        ? 1
        : 0
      : qReq.kind === 'boss'
        ? Math.min(qReq.target, qProg.bossKills)
        : Math.min(qReq.target, qProg.kills)
    : 0;
  const qTargetVal = qReq?.target ?? 1;
  const qPct = Math.min(100, Math.round((qCurrentVal / Math.max(1, qTargetVal)) * 100));
  const qMeetsPL = activeQuest ? player.powerLevel >= activeQuest.requiredPL : false;
  const qCanComplete = Boolean(activeQuest && qMeetsPL && qCurrentVal >= qTargetVal);

  const activeBounty = player.activeBounty ?? null;
  const nowMs = Date.now();

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/65 p-4 backdrop-blur-[2px]">
      <div className="flex max-h-[88vh] w-full max-w-[800px] flex-col overflow-hidden rounded-2xl border border-amber-400/25 hud-surface-strong shadow-[0_24px_80px_rgba(0,0,0,0.75)]">
        {/* Stylized Hero Header */}
        <div
          className={`flex items-start justify-between border-b border-white/10 bg-gradient-to-r px-6 py-4 ${
            tab === 'map' ? REGION_ACCENTS[selectedRegion] : 'from-emerald-500/20 via-amber-500/10 to-transparent'
          }`}
        >
          <div>
            <h2 className="font-display text-xl font-extrabold tracking-wide text-white drop-shadow">
              Mundo Abierto · 4 Regiones y {MAIN_QUEST_CHAIN_26.length} Misiones
            </h2>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-200">
              <span>
                Poder:{' '}
                <strong className="font-mono-num text-amber-300">
                  {player.powerLevel.toLocaleString('es-ES')}
                </strong>
              </span>
              <span>
                Zeni:{' '}
                <strong className="font-mono-num text-amber-400">
                  {player.zeni.toLocaleString('es-ES')}
                </strong>
              </span>
              <span>
                Historia:{' '}
                <strong className="font-mono-num text-emerald-300">
                  {storyIdx}/{MAIN_QUEST_CHAIN_26.length}
                </strong>
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar mapa"
            className="rounded-lg border border-white/10 bg-black/25 p-1.5 text-slate-300 transition hover:bg-white/15 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content wrapper */}
        <div className="flex flex-1 flex-col overflow-hidden p-5">
          {/* Main Tabs */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setTab('map')}
              className={`flex items-center gap-1.5 rounded-xl px-4 py-2 font-display text-xs font-bold transition ${
                tab === 'map'
                  ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 shadow-lg shadow-amber-500/20'
                  : 'border border-white/10 bg-slate-900/80 text-slate-300 hover:border-white/25 hover:text-white'
              }`}
            >
              <Compass className="h-3.5 w-3.5" />
              <span>20 Áreas (5 por planeta)</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('quests')}
              className={`flex items-center gap-1.5 rounded-xl px-4 py-2 font-display text-xs font-bold transition ${
                tab === 'quests'
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 shadow-lg shadow-emerald-500/20'
                  : 'border border-white/10 bg-slate-900/80 text-emerald-200 hover:border-emerald-400/35 hover:text-white'
              }`}
            >
              <ScrollText className="h-3.5 w-3.5" />
              <span>Misiones ({MAIN_QUEST_CHAIN_26.length}) y Cazas</span>
            </button>
          </div>

          {feedback && (
            <div className="mt-3 rounded-xl border border-amber-400/45 bg-amber-950/45 px-3.5 py-2 text-xs font-semibold text-amber-200">
              {feedback}
            </div>
          )}

          {/* Body */}
          <div className="mt-4 flex-1 space-y-3 overflow-y-auto pr-1">
            {tab === 'map' && (
              <>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {WORLD_REGIONS.map((reg) => {
                    const isUnl = reg.id === 'tierra' || unlocked.includes(reg.id);
                    const active = selectedRegion === reg.id;
                    return (
                      <button
                        key={reg.id}
                        type="button"
                        onClick={() => setSelectedRegion(reg.id)}
                        className={`rounded-xl border bg-gradient-to-br p-3 text-left transition ${
                          active
                            ? `${REGION_ACCENTS[reg.id]} scale-[1.01] border-2 shadow-md`
                            : 'border-white/10 from-slate-900/80 to-slate-950/90 text-slate-300 hover:border-white/30'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-display text-xs font-extrabold text-white">
                            {reg.name}
                          </span>
                          {!isUnl && <Lock className="h-3.5 w-3.5 text-slate-400" />}
                        </div>
                        <div className="mt-0.5 text-[10px] text-slate-300/85">{reg.subtitle}</div>
                        {reg.id === 'namek' && (
                          <div className="mt-1.5 text-[10px] font-semibold text-amber-300">
                            Broly (Base → SSJ · 40m) · Discípulo
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Roadmap de desbloqueo de planetas */}
                <div className="rounded-xl border border-white/10 bg-slate-950/75 p-3">
                  <div className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                    <Navigation className="h-3 w-3" />
                    <span>Ruta de Desbloqueo de Planetas</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                    {WORLD_REGIONS.map((reg, idx) => {
                      const isUnl = reg.id === 'tierra' || unlocked.includes(reg.id);
                      const guide = getRegionUnlockGuide(reg.id);
                      return (
                        <div key={reg.id} className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedRegion(reg.id)}
                            className={`flex items-center gap-1 rounded-lg border px-2 py-1 font-semibold transition ${
                              isUnl
                                ? 'border-emerald-400/50 bg-emerald-950/45 text-emerald-200'
                                : 'border-white/15 bg-slate-900/80 text-slate-300 hover:border-amber-400/45'
                            }`}
                          >
                            {isUnl ? (
                              <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                            ) : (
                              <Lock className="h-3 w-3 text-amber-400" />
                            )}
                            <span>{reg.name}</span>
                            {!isUnl && guide && (
                              <span className="text-amber-300">· M#{guide.questNumber} {guide.bossName}</span>
                            )}
                          </button>
                          {idx < WORLD_REGIONS.length - 1 && (
                            <span className="text-slate-500">→</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {!regionUnlocked && (() => {
                  const guide = getRegionUnlockGuide(selectedRegion);
                  if (!guide) {
                    return (
                      <div className="rounded-xl border border-amber-500/40 bg-amber-950/30 p-3 text-xs text-amber-200">
                        Esta región se desbloquea al derrotar el jefe correspondiente en la historia principal.
                      </div>
                    );
                  }
                  const bossSub = SUB_ZONE_MAP[guide.subZoneId];
                  const bossRegionUnlocked =
                    !bossSub || bossSub.regionId === 'tierra' || unlocked.includes(bossSub.regionId);
                  const meetsBossPL = !bossSub || player.powerLevel >= bossSub.minPL;
                  const alreadyInBossZone = currentSubZone === guide.subZoneId;
                  return (
                    <div className="rounded-xl border border-amber-400/50 bg-gradient-to-r from-amber-950/55 via-slate-950/85 to-slate-950 p-3.5 text-xs text-amber-100">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-1.5 font-display text-xs font-extrabold text-amber-300">
                          <Lock className="h-3.5 w-3.5" />
                          <span>Cómo desbloquear {guide.unlocksLabel}</span>
                        </div>
                        <p className="text-[11px] text-slate-200">
                          Completa la <strong>Misión #{guide.questNumber}</strong> derrotando al Jefe{' '}
                          <strong className="text-rose-300">{guide.bossName}</strong> en{' '}
                          <strong className="text-cyan-200">{guide.subZoneName}</strong> ({guide.regionName}).
                        </p>
                        <div className="text-[10px] text-amber-200/90">
                          Poder recomendado: <span className="font-mono-num font-bold">{guide.requiredPL.toLocaleString('es-ES')} PL</span>
                          {!bossRegionUnlocked && ` · Primero desbloquea ${guide.regionName}.`}
                          {bossRegionUnlocked && !meetsBossPL && bossSub && ` · Necesitas ${bossSub.minPL.toLocaleString('es-ES')} PL para entrar a ${guide.subZoneName}.`}
                          {bossRegionUnlocked && meetsBossPL && !alreadyInBossZone && ' · Sigue la flecha discreta en pantalla para llegar.'}
                        </div>
                      </div>
                    </div>
                  );
                })()}

                <div className="space-y-2.5">
                  {regionSubZones.map((sz) => {
                    const isHere = currentSubZone === sz.id;
                    const meetsPL = player.powerLevel >= sz.minPL;
                    const canEnter = !isHere && regionUnlocked && meetsPL;
                    return (
                      <div
                        key={sz.id}
                        className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5 transition ${
                          isHere
                            ? 'border-amber-400/70 bg-gradient-to-r from-amber-500/18 to-slate-950/75 shadow-inner'
                            : 'border-white/10 bg-slate-950/75 hover:border-white/25'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-display text-sm font-bold text-white">
                              {sz.name}
                            </span>
                            <span className="rounded-md border border-amber-300/25 bg-amber-500/10 px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-amber-300">
                              Tier {sz.tier}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[11px] text-slate-300">{sz.description}</p>
                          <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[10px]">
                            <span className={meetsPL ? 'font-semibold text-emerald-400' : 'font-semibold text-red-400'}>
                              {sz.minPL > 0 ? `Req. ${sz.minPL.toLocaleString('es-ES')} PL` : 'Inicial'}
                            </span>
                            <span className="text-slate-400">NPC: {sz.npcName}</span>
                            <span className="text-sky-300">Música: {sz.musicMood}</span>
                            <span className="text-slate-400">Enemigos: {sz.enemiesLabel}</span>
                            {sz.neighbors.length > 0 && (
                              <span className="text-amber-300/90">
                                Portales: {sz.neighbors.map((nId) => SUB_ZONE_MAP[nId]?.name ?? nId).join(' · ')}
                              </span>
                            )}
                          </div>
                        </div>
                        {viaSpaceship ? (
                          <button
                            type="button"
                            disabled={!canEnter}
                            onClick={() => {
                              onTravelSubZone(sz.id);
                              onClose();
                            }}
                            className="shrink-0 rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 px-4 py-2 font-display text-xs font-bold text-slate-950 shadow transition hover:brightness-110 disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-500"
                          >
                            {isHere ? 'Aquí' : !regionUnlocked ? 'Sin Pase' : meetsPL ? 'Viajar' : 'Bloqueado'}
                          </button>
                        ) : (
                          <span
                            className={`shrink-0 rounded-xl border px-3 py-1.5 font-display text-[11px] font-bold ${
                              isHere
                                ? 'border-amber-400/60 bg-amber-500/20 text-amber-200'
                                : !regionUnlocked || !meetsPL
                                  ? 'border-white/10 bg-slate-900/80 text-slate-400'
                                  : 'border-sky-400/35 bg-sky-950/50 text-sky-200'
                            }`}
                          >
                            {isHere ? 'Aquí' : !regionUnlocked ? 'Sin Pase' : meetsPL ? 'Usa la Nave' : 'Bloqueado'}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {tab === 'quests' && (
              <div className="space-y-4">
                {/* Active Main Story Mission */}
                <div className="rounded-2xl border border-emerald-400/45 bg-gradient-to-br from-emerald-950/60 via-slate-950/85 to-slate-950 p-4 shadow-lg">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                        <span>Misión Principal · {storyIdx} / {MAIN_QUEST_CHAIN_26.length}</span>
                        {qCanComplete && (
                          <span className="rounded bg-emerald-500/25 px-1.5 py-0.5 text-emerald-200">
                            ¡Lista!
                          </span>
                        )}
                      </div>
                      {activeQuest && qReq ? (
                        <>
                          <h3 className="mt-0.5 font-display text-base font-extrabold text-white">
                            #{activeQuest.index}: {activeQuest.title}
                          </h3>
                          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10px]">
                            <span className="inline-flex items-center gap-1 rounded-md border border-cyan-400/40 bg-cyan-950/45 px-2 py-0.5 font-semibold text-cyan-200">
                              <MapPin className="h-3 w-3" />
                              {qReq.subZoneName} · {qReq.regionName}
                            </span>
                            {qReq.bossName && (
                              <span className="inline-flex items-center gap-1 rounded-md border border-rose-400/45 bg-rose-950/45 px-2 py-0.5 font-semibold text-rose-200">
                                <Swords className="h-3 w-3" />
                                Jefe: {qReq.bossName}
                              </span>
                            )}
                          </div>
                          <p className="mt-1.5 text-xs text-emerald-100/85">
                            {activeQuest.objectiveLabel} · NPC: {activeQuest.npcName} · Req.{' '}
                            <span className={`font-mono-num font-bold ${qMeetsPL ? 'text-amber-300' : 'text-red-400'}`}>
                              {activeQuest.requiredPL.toLocaleString('es-ES')} PL
                            </span>
                          </p>
                          <div className="mt-2.5 flex items-center justify-between text-[11px]">
                            <span className="text-slate-300">{qReq.label}</span>
                            <span className="font-mono-num font-bold text-white">
                              {qCurrentVal}/{qTargetVal}
                            </span>
                          </div>
                          <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-800/90">
                            <div
                              className={`h-full rounded-full transition-all ${
                                qCurrentVal >= qTargetVal ? 'bg-emerald-400' : 'bg-amber-400'
                              }`}
                              style={{ width: `${qPct}%` }}
                            />
                          </div>
                          <p className="mt-2 text-[11px] font-medium text-amber-200">
                            Recompensa: +{activeQuest.rewardZeni.toLocaleString('es-ES')} Z · +{activeQuest.rewardPL} PL · +{activeQuest.rewardPotential} PT
                            {activeQuest.rewardStones > 0 ? ` · +${activeQuest.rewardStones} Piedras ★` : ''}
                            {activeQuest.objectiveType === 'boss' ? ' · +1 Cristal' : ''}
                          </p>
                        </>
                      ) : (
                        <h3 className="mt-1 flex items-center gap-1.5 font-display text-base font-bold text-yellow-300">
                          <CheckCircle2 className="h-4 w-4" />
                          <span>¡Completaste las {MAIN_QUEST_CHAIN_26.length} Misiones Principales!</span>
                        </h3>
                      )}
                    </div>
                    {activeQuest && (
                      <div className="flex shrink-0 flex-col items-end gap-1.5">
                        <span
                          className={`rounded-xl border px-3.5 py-2 font-display text-[11px] font-bold ${
                            qCanComplete
                              ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                              : qMeetsPL
                                ? 'border-white/10 bg-slate-900/80 text-slate-300'
                                : 'border-rose-400/40 bg-rose-950/40 text-rose-200'
                          }`}
                        >
                          {qCanComplete
                            ? `Habla con ${activeQuest.npcName} (E)`
                            : qMeetsPL
                              ? 'En progreso'
                              : `Req. ${activeQuest.requiredPL.toLocaleString('es-ES')} PL`}
                        </span>
                        <div className="text-right text-[10px] text-cyan-200/85">
                          {qCanComplete
                            ? 'Se entrega directamente con el NPC'
                            : 'Sigue la flecha en pantalla'}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Active Starter / Guide Mission (QUEST_CHAIN) so no mission progress is ever hidden */}
                {(() => {
                  const starterQ = QUEST_CHAIN[player.questIndex];
                  if (!starterQ) return null;
                  const sCur = Math.min(starterQ.targetCount, player.questProgress ?? 0);
                  const sPct = Math.min(100, Math.round((sCur / Math.max(1, starterQ.targetCount)) * 100));
                  return (
                    <div className="rounded-2xl border border-sky-400/40 bg-gradient-to-br from-sky-950/50 via-slate-950/85 to-slate-950 p-4 shadow-md">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-sky-300">
                            <span>Misión Guía · {player.questIndex + 1} / {QUEST_CHAIN.length}</span>
                            {player.questReadyToTurnIn && (
                              <span className="rounded bg-sky-500/25 px-1.5 py-0.5 text-sky-200">
                                Lista con {starterQ.npcName}
                              </span>
                            )}
                          </div>
                          <h3 className="mt-0.5 font-display text-sm font-extrabold text-white">
                            {starterQ.title}
                          </h3>
                          <p className="mt-0.5 text-xs text-slate-300">
                            {player.questReadyToTurnIn
                              ? `Vuelve con ${starterQ.npcName} y habla con él (pulsa E) para reclamar tu recompensa.`
                              : starterQ.description}
                          </p>
                          <div className="mt-2 flex items-center justify-between text-[11px]">
                            <span className="text-slate-300">Progreso actual</span>
                            <span className="font-mono-num font-bold text-white">
                              {sCur}/{starterQ.targetCount}
                            </span>
                          </div>
                          <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                            <div
                              className={`h-full rounded-full transition-all ${
                                player.questReadyToTurnIn ? 'bg-sky-400' : 'bg-cyan-400'
                              }`}
                              style={{ width: `${sPct}%` }}
                            />
                          </div>
                          <p className="mt-1.5 text-[10px] text-amber-200">
                            Recompensa: +{starterQ.rewardZeni.toLocaleString('es-ES')} Z · +{starterQ.rewardPL} PL · +{starterQ.rewardPotential} PT · +{starterQ.rewardSenzu} Senzu
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {/* Repeatable Bounties with Accept -> Hunt -> Turn-In -> Cooldown */}
                <div>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-300">
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Contratos de Caza (Recompensas Balanceadas · 10m enfriamiento)</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {REPEATABLE_BOUNTIES.map((b) => {
                      const canMeetPL = player.powerLevel >= b.minPL;
                      const readyAt = player.bountyCooldowns?.[b.id] ?? 0;
                      const onCooldown = nowMs < readyAt;
                      const minsLeft = onCooldown ? Math.ceil((readyAt - nowMs) / 60_000) : 0;
                      const isActive = activeBounty?.id === b.id;
                      const curKills = isActive ? Math.min(b.targetKills, activeBounty.kills) : 0;
                      const readyToClaim = isActive && curKills >= b.targetKills;
                      const pct = Math.min(100, Math.round((curKills / Math.max(1, b.targetKills)) * 100));

                      return (
                        <div
                          key={b.id}
                          className={`flex flex-col justify-between gap-2.5 rounded-xl border p-3.5 transition ${
                            readyToClaim
                              ? 'border-emerald-400/60 bg-emerald-950/25'
                              : isActive
                                ? 'border-amber-400/55 bg-amber-950/20'
                                : 'border-white/10 bg-slate-950/75'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="flex items-center gap-1.5 font-display text-xs font-bold text-white">
                                <Swords className="h-3.5 w-3.5 text-amber-300" />
                                {b.title}
                              </span>
                              {isActive && (
                                <span className="font-mono-num text-[10px] font-bold text-amber-300">
                                  {curKills}/{b.targetKills}
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 text-[11px] text-slate-300">
                              Objetivo: {b.targetLabel} · <span className="text-sky-300">{SUB_ZONE_MAP[b.subZoneId]?.name ?? b.subZoneId}</span>
                            </div>
                            {isActive && (
                              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                                <div
                                  className={`h-full rounded-full transition-all ${
                                    readyToClaim ? 'bg-emerald-400' : 'bg-amber-400'
                                  }`}
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            )}
                            <div className="mt-1.5 text-[10px] font-medium text-amber-200/95">
                              +{b.rewardZeni.toLocaleString('es-ES')} Z · +{b.rewardPL} PL · +{b.rewardStones} Piedra{b.rewardStones > 1 ? 's' : ''} ★ · Equipo {b.equipChestChancePct}%
                            </div>
                          </div>

                          {readyToClaim ? (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={async () => {
                                setBusy(true);
                                try {
                                  const r = await onCompleteBounty(b.id);
                                  if (r.message) setFeedback(r.message);
                                } finally {
                                  setBusy(false);
                                }
                              }}
                              className="w-full rounded-lg bg-emerald-500 py-1.5 font-display text-[11px] font-bold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-60"
                            >
                              Entregar Caza
                            </button>
                          ) : isActive ? (
                            <button
                              type="button"
                              disabled
                              className="w-full rounded-lg bg-slate-800 py-1.5 font-display text-[11px] font-bold text-amber-200"
                            >
                              Cazando ({curKills}/{b.targetKills})
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={busy || !canMeetPL || onCooldown}
                              onClick={async () => {
                                setBusy(true);
                                try {
                                  const r = await onAcceptBounty(b.id);
                                  if (r.message) setFeedback(r.message);
                                } finally {
                                  setBusy(false);
                                }
                              }}
                              className="w-full rounded-lg bg-amber-500 py-1.5 font-display text-[11px] font-bold text-slate-950 transition hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500"
                            >
                              {!canMeetPL
                                ? `Req. ${b.minPL.toLocaleString('es-ES')} PL`
                                : onCooldown
                                  ? `Enfriamiento (${minsLeft}m)`
                                  : 'Aceptar Caza'}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
