import { Compass, Lock, ScrollText, Sparkles, X } from 'lucide-react';
import { useState } from 'react';
import {
  MAIN_QUEST_CHAIN_26,
  REPEATABLE_BOUNTIES,
  SUB_ZONES,
  WORLD_REGIONS,
  type RegionId,
} from '../shared/worldExpansion.ts';
import type { PlayerState } from '../shared/types.ts';

interface ZoneMapModalProps {
  player: PlayerState;
  onTravelSubZone: (subZoneId: string) => void;
  onCompleteStoryQuest: () => Promise<{ ok: boolean; message?: string }>;
  onCompleteBounty: (bountyId: string) => Promise<{ ok: boolean; message?: string }>;
  onClose: () => void;
}

export function ZoneMapModal({
  player,
  onTravelSubZone,
  onCompleteStoryQuest,
  onCompleteBounty,
  onClose,
}: ZoneMapModalProps) {
  const [tab, setTab] = useState<'map' | 'quests'>('map');
  const [selectedRegion, setSelectedRegion] = useState<RegionId>('tierra');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const unlocked = player.unlockedRegions ?? ['tierra'];
  const currentSubZone = player.currentSubZoneId ?? 'aldea_aru';
  const storyIdx = Math.min(MAIN_QUEST_CHAIN_26.length, Math.max(0, Math.round(player.storyQuestIndex ?? 0)));
  const activeQuest = MAIN_QUEST_CHAIN_26[storyIdx] ?? null;

  const regionSubZones = SUB_ZONES.filter((s) => s.regionId === selectedRegion);
  const regionUnlocked = selectedRegion === 'tierra' || unlocked.includes(selectedRegion);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/60 p-4">
      <div className="flex max-h-[88vh] w-full max-w-[780px] flex-col rounded-2xl hud-surface-strong p-6 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-white/10 pb-3.5">
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              Mundo Abierto · 4 Regiones y {MAIN_QUEST_CHAIN_26.length} Misiones
            </h2>
            <p className="mt-0.5 text-xs text-slate-300">
              Poder:{' '}
              <span className="font-mono-num font-bold text-amber-300">
                {player.powerLevel.toLocaleString('es-ES')}
              </span>{' '}
              · Zeni:{' '}
              <span className="font-mono-num font-bold text-amber-400">
                {player.zeni.toLocaleString('es-ES')}
              </span>{' '}
              · Historia:{' '}
              <span className="font-mono-num font-bold text-emerald-300">
                {storyIdx}/{MAIN_QUEST_CHAIN_26.length}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar mapa"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Main Tabs */}
        <div className="mt-3.5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab('map')}
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 font-display text-xs font-semibold transition-colors ${
              tab === 'map' ? 'bg-amber-500 text-slate-950' : 'bg-slate-900/80 text-slate-300 hover:text-white'
            }`}
          >
            <Compass className="h-3.5 w-3.5" />
            <span>16 Sub-zonas</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('quests')}
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 font-display text-xs font-semibold transition-colors ${
              tab === 'quests' ? 'bg-emerald-500 text-slate-950' : 'bg-slate-900/80 text-emerald-200 hover:text-white'
            }`}
          >
            <ScrollText className="h-3.5 w-3.5" />
            <span>Misiones ({MAIN_QUEST_CHAIN_26.length}) y Cazas</span>
          </button>
        </div>

        {feedback && (
          <div className="mt-3 rounded-lg border border-amber-400/50 bg-amber-950/40 px-3 py-2 text-xs font-semibold text-amber-200">
            {feedback}
          </div>
        )}

        {/* Body */}
        <div className="mt-4 flex-1 space-y-3 overflow-y-auto pr-1">
          {tab === 'map' && (
            <>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {WORLD_REGIONS.map((reg) => {
                  const isUnl = reg.id === 'tierra' || unlocked.includes(reg.id);
                  const active = selectedRegion === reg.id;
                  return (
                    <button
                      key={reg.id}
                      type="button"
                      onClick={() => setSelectedRegion(reg.id)}
                      className={`rounded-xl border p-2.5 text-left transition-colors ${
                        active ? `${reg.badgeClass} border-2` : 'border-white/10 bg-slate-950/75 text-slate-300 hover:border-white/30'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-display text-xs font-bold">{reg.name}</span>
                        {!isUnl && <Lock className="h-3 w-3 text-slate-400" />}
                      </div>
                      <div className="mt-0.5 text-[10px] opacity-80">{reg.subtitle}</div>
                      {reg.id === 'namek' && (
                        <div className="mt-1 text-[10px] font-semibold text-amber-300">
                          Jefe especial: Super Broly SSJ (Desbloquea Discípulo)
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>

              {!regionUnlocked && (
                <div className="rounded-xl border border-amber-500/40 bg-amber-950/30 p-3 text-xs text-amber-200">
                  Esta región se desbloquea al avanzar en la cadena de misiones principales.
                </div>
              )}

              <div className="space-y-2">
                {regionSubZones.map((sz) => {
                  const isHere = currentSubZone === sz.id;
                  const meetsPL = player.powerLevel >= sz.minPL;
                  const canEnter = !isHere && regionUnlocked && meetsPL;
                  return (
                    <div
                      key={sz.id}
                      className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5 ${
                        isHere ? 'border-amber-400 bg-amber-500/15' : 'border-white/10 bg-slate-950/75'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-display text-sm font-bold text-white">
                            {sz.name}
                          </span>
                          <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono-num text-[10px] text-amber-300">
                            Tier {sz.tier}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-300">{sz.description}</p>
                        <div className="mt-1 flex flex-wrap gap-x-3 text-[10px]">
                          <span className={meetsPL ? 'font-semibold text-emerald-400' : 'font-semibold text-red-400'}>
                            {sz.minPL > 0 ? `Req. ${sz.minPL.toLocaleString('es-ES')} PL` : 'Inicial'}
                          </span>
                          <span className="text-slate-400">NPC: {sz.npcName}</span>
                          <span className="text-sky-300">Música: {sz.musicMood}</span>
                          <span className="text-slate-400">Enemigos: {sz.enemiesLabel}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!canEnter}
                        onClick={() => {
                          onTravelSubZone(sz.id);
                          onClose();
                        }}
                        className="shrink-0 rounded-lg bg-orange-600 px-3.5 py-1.5 font-display text-xs font-bold text-white hover:bg-orange-500 disabled:bg-slate-800 disabled:text-slate-500"
                      >
                        {isHere ? 'Aquí' : !regionUnlocked ? 'Sin Pase' : meetsPL ? 'Entrar' : 'Bloqueado'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {tab === 'quests' && (
            <div className="space-y-4">
              {/* Active Main Story Mission (1..26) */}
              <div className="rounded-2xl border border-emerald-400/50 bg-emerald-950/35 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                      Misión Principal · {storyIdx} / {MAIN_QUEST_CHAIN_26.length}
                    </div>
                    {activeQuest ? (
                      <>
                        <h3 className="font-display text-base font-bold text-white">
                          #{activeQuest.index}: {activeQuest.title}
                        </h3>
                        <p className="mt-0.5 text-xs text-emerald-100/85">
                          {activeQuest.objectiveLabel} · NPC: {activeQuest.npcName} · Req.{' '}
                          <span className="font-mono-num font-bold text-amber-300">
                            {activeQuest.requiredPL.toLocaleString('es-ES')} PL
                          </span>
                        </p>
                        <p className="mt-1 text-[11px] text-amber-200">
                          Recompensa: {activeQuest.rewardZeni.toLocaleString('es-ES')} Z · +{activeQuest.rewardPL} PL · +{activeQuest.rewardPotential} PT
                          {activeQuest.rewardStones > 0 ? ` · +${activeQuest.rewardStones} Piedras ★` : ''}
                        </p>
                      </>
                    ) : (
                      <h3 className="font-display text-base font-bold text-yellow-300">
                        ¡Completaste la Cadena de {MAIN_QUEST_CHAIN_26.length} Misiones Principales!
                      </h3>
                    )}
                  </div>
                  {activeQuest && (
                    <button
                      type="button"
                      disabled={busy || player.powerLevel < activeQuest.requiredPL}
                      onClick={async () => {
                        setBusy(true);
                        try {
                          const r = await onCompleteStoryQuest();
                          if (r.message) setFeedback(r.message);
                        } finally {
                          setBusy(false);
                        }
                      }}
                      className="rounded-xl bg-emerald-500 px-4 py-2 font-display text-xs font-bold text-slate-950 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500"
                    >
                      Completar Misión
                    </button>
                  )}
                </div>
              </div>

              {/* Repeatable Bounties */}
              <div>
                <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                  <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                  <span>Misiones Secundarias Repetibles (Bounties)</span>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {REPEATABLE_BOUNTIES.map((b) => {
                    const canDo = player.powerLevel >= b.minPL;
                    return (
                      <div
                        key={b.id}
                        className="flex flex-col justify-between gap-2 rounded-xl border border-white/10 bg-slate-950/75 p-3"
                      >
                        <div>
                          <div className="font-display text-xs font-bold text-white">{b.title}</div>
                          <div className="text-[11px] text-slate-400">Objetivo: {b.targetLabel}</div>
                          <div className="mt-1 text-[10px] text-amber-200">
                            +{b.rewardZeni.toLocaleString('es-ES')} Z · +{b.rewardStones} Piedras ★ · Cofre Equipo {b.equipChestChancePct}%
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={busy || !canDo}
                          onClick={async () => {
                            setBusy(true);
                            try {
                              const r = await onCompleteBounty(b.id);
                              if (r.message) setFeedback(r.message);
                            } finally {
                              setBusy(false);
                            }
                          }}
                          className="w-full rounded-lg bg-amber-500 py-1.5 font-display text-[11px] font-bold text-slate-950 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500"
                        >
                          {canDo ? 'Completar Caza' : `Req. ${b.minPL.toLocaleString('es-ES')} PL`}
                        </button>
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
  );
}
