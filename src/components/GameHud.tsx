import {
  Backpack,
  Clock,
  Feather,
  Flame,
  Gem,
  Heart,
  Lock,
  Magnet,
  MapPin,
  Moon,
  Navigation,
  Settings,
  Shield,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Sun,
  Swords,
  UserPlus,
  Users,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { MobileControls } from './MobileControls.tsx';
import { DAILY_MOB_CRYSTAL_REWARD, getGameClockState } from '../shared/gameClock.ts';
import { formatKeyShort, type GameSettings } from '../shared/settings.ts';
import { formatPowerLevel } from '../shared/combatMath.ts';
import {
  AMULET_CATALOG,
  AMULET_IDS,
  COMBAT_CONSTANTS,
  QUEST_CHAIN,
  RACE_CONFIGS,
  UNIQUE_TRANSFORM_CONFIGS,
  ZONES,
  formatAmuletRemaining,
  getPowerLimitForTier,
} from '../shared/gameConfig.ts';
import {
  calcSkillKiCost,
  formatStudyCountdown,
  getNroSkillsForRace,
  getPlayerSkillLevel,
} from '../shared/nroSkills.ts';
import {
  MAIN_QUEST_CHAIN_26,
  SUB_ZONE_MAP,
  WORLD_REGIONS,
  getStoryQuestRequirement,
} from '../shared/worldExpansion.ts';
import type {
  AmuletId,
  FusionRequestState,
  MobState,
  PlayerState,
  RemotePlayerSnapshot,
  SkillSlot,
  WorldEventState,
} from '../shared/types.ts';
import type { FloatingText, NearbyPrompt, ObjectiveGuide } from '../game/DragonBallEngine.ts';

interface GameHudProps {
  player: PlayerState;
  targetMob: MobState | null;
  floatingTexts: FloatingText[];
  nearbyPrompt: NearbyPrompt | null;
  onlineCount: number;
  muted: boolean;
  onToggleMute: () => void;
  mobileMode: boolean;
  onToggleMobileMode: () => void;
  onMobileMove: (x: number, y: number) => void;
  onMobileVertical: (ascend: boolean, descend: boolean) => void;
  onMobileJump: () => void;
  onMobileDash: () => void;
  onMobileCycleTarget: () => void;
  onMobileInteract: () => void;
  onOpenStats: () => void;
  onOpenBag: () => void;
  onOpenShop: () => void;
  onOpenWish: () => void;
  onOpenDisciple: () => void;
  onOpenSocial: () => void;
  onOpenClan?: () => void;
  onOpenMap?: () => void;
  onOpenSettings: () => void;
  settings: GameSettings;
  onMelee: () => void;
  onKiBlast: () => void;
  onChargeStart: () => void;
  onChargeEnd: () => void;
  onToggleFlight: () => void;
  onToggleUniqueTransform?: () => void;
  onSkill: (slot: SkillSlot) => void;
  onUseSenzu: () => void;
  onInteractPrompt: () => void;
  onLeaveExcursion?: () => void;
  worldEvent?: WorldEventState | null;
  radarBalls?: Array<{ dx: number; dz: number; star: number }>;
  objectiveGuide?: ObjectiveGuide | null;
  pendingFusionRequests?: FusionRequestState[];
  onRespondFusion?: (requestId: string, accept: boolean) => void;
  onCopilotAction?: (action: 'heal' | 'ki' | 'blast') => void;
  onCancelFusion?: () => void;
  selectedRemote?: { snap: RemotePlayerSnapshot; x: number; y: number } | null;
  onCloseRemoteMenu?: () => void;
  onRemoteAction?: (
    action: 'party' | 'fusion_dance' | 'fusion_potara' | 'clan' | 'trade',
    targetId: string,
  ) => void;
}

export function GameHud({
  player,
  targetMob,
  floatingTexts,
  nearbyPrompt,
  onlineCount,
  muted,
  onToggleMute,
  mobileMode,
  onToggleMobileMode,
  onMobileMove,
  onMobileVertical,
  onMobileJump,
  onMobileDash,
  onMobileCycleTarget,
  onMobileInteract,
  onOpenStats,
  onOpenBag,
  onOpenShop,
  onOpenWish,
  onOpenDisciple,
  onOpenSocial,
  onOpenClan,
  onOpenMap,
  onOpenSettings,
  settings,
  onMelee,
  onKiBlast,
  onChargeStart,
  onChargeEnd,
  onToggleFlight,
  onToggleUniqueTransform,
  onSkill,
  onUseSenzu,
  onInteractPrompt,
  onLeaveExcursion,
  worldEvent,
  radarBalls = [],
  objectiveGuide = null,
  pendingFusionRequests = [],
  onRespondFusion,
  onCopilotAction,
  onCancelFusion,
  selectedRemote,
  onCloseRemoteMenu,
  onRemoteAction,
}: GameHudProps) {
  const raceCfg = RACE_CONFIGS[player.race];
  const zone = ZONES[player.zoneId];
  const nroSkills = getNroSkillsForRace(player.race);
  const senzuCount = player.inventory.find((i) => i.id === 'senzu')?.count ?? 0;
  const senzuLevel = Math.min(10, Math.max(1, Math.round(player.senzuLevel ?? 1)));

  const [clockOffsetMs, setClockOffsetMs] = useState(0);
  const [nowEpoch, setNowEpoch] = useState(() => Date.now());

  // Sync game clock offset once with server so every player sees the same live game hour
  useEffect(() => {
    let alive = true;
    void fetch('/api/clock')
      .then((r) => r.json())
      .then((data: { ok?: boolean; epochMs?: number; clock?: { epochMs?: number } }) => {
        const srvMs = typeof data.epochMs === 'number' ? data.epochMs : data.clock?.epochMs;
        if (alive && typeof srvMs === 'number' && Number.isFinite(srvMs)) {
          const offset = srvMs - Date.now();
          setClockOffsetMs(offset);
          setNowEpoch(Date.now() + offset);
        }
      })
      .catch(() => {
        // fallback to local clock if offline
      });
    return () => {
      alive = false;
    };
  }, []);

  const actionCds = player.actionCooldowns;
  const hasActionCd = Boolean(
    (actionCds?.meleeUntil ?? 0) > nowEpoch ||
      (actionCds?.kiBlastUntil ?? 0) > nowEpoch ||
      (actionCds?.chargeUntil ?? 0) > nowEpoch ||
      (actionCds?.flightUntil ?? 0) > nowEpoch,
  );
  const hasSkillCd = Object.values(player.cooldowns ?? {}).some((t) => (t ?? 0) > nowEpoch);
  // Always keep ticking every 1s so the real-time game clock advances continuously (100ms while cooldowns are active)
  useEffect(() => {
    const intervalMs = hasActionCd || hasSkillCd ? 100 : 1000;
    const t = window.setInterval(() => setNowEpoch(Date.now() + clockOffsetMs), intervalMs);
    return () => window.clearInterval(t);
  }, [hasActionCd, hasSkillCd, clockOffsetMs]);

  const activeAmuletBadges = AMULET_IDS.map((id) => {
    const exp = player.activeAmulets?.[id] ?? 0;
    return { id, remainingMs: exp - nowEpoch };
  }).filter((item) => item.remainingMs > 0);

  const renderAmuletIcon = (id: AmuletId) => {
    if (id === 'bua_tri_tue') return <Zap className="h-3 w-3 shrink-0" />;
    if (id === 'bua_manh_me') return <Swords className="h-3 w-3 shrink-0" />;
    if (id === 'bua_da_trau') return <Shield className="h-3 w-3 shrink-0" />;
    if (id === 'bua_thu_hut') return <Magnet className="h-3 w-3 shrink-0" />;
    return <Users className="h-3 w-3 shrink-0" />;
  };

  const hpPct = Math.max(0, Math.min(100, (player.stats.hp / Math.max(1, player.stats.maxHp)) * 100));
  const kiPct = Math.max(0, Math.min(100, (player.stats.ki / Math.max(1, player.stats.maxKi)) * 100));
  const now = nowEpoch;

  const hudScale = settings.hudScale;
  const actionBarScale = settings.actionBarScale;
  const panelOpacity = settings.panelOpacity;
  const kb = settings.keybinds;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
      {/* Floating projected damage numbers */}
      {settings.showDamageNumbers && floatingTexts.map((ft) => (
        <div
          key={ft.id}
          className="fixed -translate-x-1/2 -translate-y-1/2 text-center font-display font-bold leading-none drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]"
          style={{
            left: `${ft.x}px`,
            top: `${ft.y}px`,
            color: ft.color,
            opacity: Math.max(0, ft.life),
            transform: `translate(-50%, -50%) scale(${ft.isCrit ? 1.25 : 1})`,
          }}
        >
          <div className={ft.isCrit ? 'text-2xl' : 'text-lg'}>{ft.text}</div>
          {ft.sub && (
            <div className="text-[10px] tracking-wider uppercase">{ft.sub}</div>
          )}
        </div>
      ))}

      {/* Live Excursion / Cuartel Patrulla Roja / Raid del Futuro Phase Banner */}
      {player.excursion?.active && (() => {
        const isRR = player.excursion.mode === 'red_ribbon';
        const isRaid = player.excursion.mode === 'raid_futuro';
        const totalZ = player.excursion.totalZones ?? 10;
        const bossBadge = isRaid
          ? player.excursion.phase >= totalZ
            ? 'JEFE FINAL'
            : player.excursion.isMiniBoss
              ? 'MINI-JEFE'
              : ''
          : player.excursion.isBossPhase
            ? 'JEFE'
            : '';
        const borderCls = isRaid
          ? 'border-cyan-300/80 shadow-[0_0_24px_rgba(56,189,248,0.3)]'
          : isRR
            ? 'border-red-400/80'
            : 'border-purple-400/75';
        const titleCls = isRaid
          ? 'text-cyan-200'
          : isRR
            ? 'text-red-200'
            : 'text-purple-200';
        const titleText = isRaid
          ? `Raid del Futuro${player.excursion.raidDifficultyLabel ? ` (${player.excursion.raidDifficultyLabel})` : ''} · Zona ${Math.min(totalZ, player.excursion.phase)}/${totalZ}`
          : `${isRR ? 'Cuartel Patrulla Roja' : 'Excursión'} · Fase ${player.excursion.phase}`;
        return (
          <div
            className={`pointer-events-auto absolute top-4 left-1/2 z-20 flex -translate-x-1/2 items-center gap-3 rounded-xl border bg-slate-950/92 px-4 py-2 shadow-2xl backdrop-blur-md ${borderCls}`}
          >
            <div>
              <div className={`flex flex-wrap items-center gap-2 font-display text-xs font-bold ${titleCls}`}>
                <span>{titleText}</span>
                {bossBadge && (
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-extrabold ${
                      bossBadge === 'JEFE FINAL'
                        ? 'bg-yellow-400/25 text-yellow-200'
                        : 'bg-rose-500/30 text-rose-200'
                    }`}
                  >
                    {bossBadge}
                  </span>
                )}
                <span className="font-mono-num text-amber-300">
                  {(() => {
                    const targetTs =
                      isRaid && player.excursion.returnCountdownEndsAt
                        ? player.excursion.returnCountdownEndsAt
                        : player.excursion.endsAt;
                    const s = Math.max(0, Math.ceil((targetTs - nowEpoch) / 1000));
                    return `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`;
                  })()}
                </span>
              </div>
              <div className="text-[10px] text-slate-300">
                {isRaid && player.excursion.completed
                  ? '¡Raid completada! Regresando con Trunks del Futuro...'
                  : `Enemigos: ${player.excursion.enemiesRemaining}/${player.excursion.enemiesTotal} · Zeni: +${player.excursion.totalZeniEarned.toLocaleString('es-ES')}`}
                {(player.excursion.totalGemsEarned ?? 0) > 0
                  ? ` · Cristales: +${player.excursion.totalGemsEarned}`
                  : ''}
              </div>
            </div>
            {onLeaveExcursion && (
              <button
                type="button"
                onClick={onLeaveExcursion}
                className={`rounded-lg px-3 py-1.5 font-display text-[11px] font-bold ${
                  isRaid
                    ? 'bg-cyan-400 text-slate-950 hover:bg-cyan-300'
                    : isRR
                      ? 'bg-red-500 text-white hover:bg-red-400'
                      : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                }`}
              >
                {isRaid ? 'Retirarse' : 'Retirarse y Cobrar'}
              </button>
            )}
          </div>
        );
      })()}

      {/* Live Global World Event Banner */}
      {worldEvent && worldEvent.endsAt > nowEpoch && (
        <div
          className={`pointer-events-auto absolute left-1/2 z-20 flex -translate-x-1/2 items-center gap-3 rounded-xl border bg-slate-950/90 px-3.5 py-1.5 shadow-xl backdrop-blur-md ${
            player.excursion?.active ? 'top-[74px]' : 'top-4'
          }`}
          style={{ borderColor: `${worldEvent.accentColor}99` }}
        >
          <Flame className="h-4 w-4 shrink-0" style={{ color: worldEvent.accentColor }} />
          <div>
            <div className="flex items-center gap-2 font-display text-xs font-bold text-white">
              <span style={{ color: worldEvent.accentColor }}>{worldEvent.name}</span>
              <span className="rounded bg-white/10 px-1.5 py-0.5 text-[9px] text-slate-200">
                {worldEvent.bonusLabel}
              </span>
              <span className="font-mono-num text-[11px] text-amber-300">
                {(() => {
                  const s = Math.max(0, Math.ceil((worldEvent.endsAt - nowEpoch) / 1000));
                  return `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`;
                })()}
              </span>
            </div>
            <div className="text-[10px] text-slate-300">
              {worldEvent.description}
              {typeof worldEvent.remainingInvaders === 'number'
                ? ` · Restantes: ${worldEvent.remainingInvaders}`
                : ''}
            </div>
          </div>
        </div>
      )}

      {/* TOP-LEFT: Player Status Cluster */}
      <div
        className="pointer-events-auto absolute top-4 left-4 w-[278px] origin-top-left rounded-xl hud-surface p-3 shadow-lg"
        style={{ transform: `scale(${hudScale})`, opacity: panelOpacity }}
      >
        <div className="flex items-baseline justify-between gap-2">
          <div className="truncate font-display text-base font-bold text-white">
            {player.clanTag && (
              <span className="mr-1 text-xs text-amber-300">[{player.clanTag}]</span>
            )}
            {player.fusion?.active ? player.fusion.fusionName : player.name}
          </div>
          <div className="text-xs font-medium text-amber-300 whitespace-nowrap">
            {raceCfg.name}
          </div>
        </div>

        {/* Power Level readout */}
        {(() => {
          const cap = player.powerLimit ?? getPowerLimitForTier(player.powerLimitTier);
          const atCap = player.powerLevel >= cap;
          return (
            <div className="mt-1">
              <div className="flex items-center justify-between text-xs text-slate-300">
                <span>Nivel de Poder</span>
                <span className={`font-mono-num text-sm font-semibold ${atCap ? 'text-rose-300' : 'text-amber-400'}`}>
                  {formatPowerLevel(player.powerLevel)}{' '}
                  <span className="text-[10px] font-normal text-slate-400">
                    / {formatPowerLevel(cap)}
                  </span>
                </span>
              </div>
              {atCap && (
                <div className="mt-0.5 text-[10px] font-semibold text-amber-300">
                  Límite alcanzado · Ve a El Gran Patriarca (Namek)
                </div>
              )}
            </div>
          );
        })()}

        {/* HP Bar */}
        <div className="mt-2">
          <div className="hud-bar-track relative h-4 w-full overflow-hidden rounded">
            <div
              className="h-full bg-gradient-to-r from-emerald-600 to-emerald-400 transition-[width] duration-100"
              style={{ width: `${hpPct}%` }}
            />
            <div className="font-mono-num absolute inset-0 flex items-center justify-between px-2 text-[10px] font-semibold text-white drop-shadow">
              <span>HP</span>
              <span>
                {Math.round(player.stats.hp)} / {player.stats.maxHp}
              </span>
            </div>
          </div>
        </div>

        {/* KI Bar */}
        <div className="mt-1.5">
          <div className="hud-bar-track relative h-3.5 w-full overflow-hidden rounded">
            <div
              className="h-full bg-gradient-to-r from-sky-600 to-cyan-300 transition-[width] duration-100"
              style={{ width: `${kiPct}%` }}
            />
            <div className="font-mono-num absolute inset-0 flex items-center justify-between px-2 text-[10px] font-semibold text-white drop-shadow">
              <span>KI</span>
              <span>
                {Math.round(player.stats.ki)} / {player.stats.maxKi}
              </span>
            </div>
          </div>
        </div>

        {/* Clean inline metadata */}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[11px] text-slate-300">
          <span className="font-mono-num text-amber-300">{player.zeni.toLocaleString('es-ES')} Z</span>
          <span className="font-mono-num font-semibold text-cyan-300">{player.gems ?? 0} Cristales</span>
          <span className="font-mono-num text-emerald-300">
            {senzuCount} Senzu
          </span>
          <span className={player.potentialPoints > 0 ? 'font-semibold text-amber-400' : 'text-slate-400'}>
            {player.potentialPoints} Pts
          </span>
        </div>

        {(player.transformed ||
          player.isFlying ||
          player.hasShenlongPower ||
          player.shenlongAuraEquipped ||
          player.fusion?.active ||
          player.isTrading ||
          (player.supremeClanTitleUntil ?? 0) > now ||
          (player.activeBuffs?.kaiokenUntil ?? 0) > now ||
          (player.activeBuffs?.shieldUntil ?? 0) > now ||
          (player.activeBuffs?.furyUntil ?? 0) > now ||
          (player.activeBuffs?.regenUntil ?? 0) > now) && (
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider">
            {player.fusion?.active && (
              <span className="rounded bg-yellow-500/20 px-1.5 py-0.5 text-yellow-300">
                {player.fusion.kind === 'dance' ? 'Metamoru' : 'Potara'}{' '}
                {Math.max(0, Math.ceil((player.fusion.endsAt - now) / 1000))}s
              </span>
            )}
            {(player.activeBuffs?.kaiokenUntil ?? 0) > now && (
              <span className="rounded bg-red-500/25 px-1.5 py-0.5 text-red-300">
                Kaioken {Math.ceil(((player.activeBuffs?.kaiokenUntil ?? 0) - now) / 1000)}s
              </span>
            )}
            {(player.activeBuffs?.shieldUntil ?? 0) > now && (
              <span className="rounded bg-cyan-500/25 px-1.5 py-0.5 text-cyan-200">
                Escudo {Math.ceil(((player.activeBuffs?.shieldUntil ?? 0) - now) / 1000)}s
              </span>
            )}
            {(player.activeBuffs?.furyUntil ?? 0) > now && (
              <span className="rounded bg-pink-500/25 px-1.5 py-0.5 text-pink-200">
                Furia {Math.ceil(((player.activeBuffs?.furyUntil ?? 0) - now) / 1000)}s
              </span>
            )}
            {(player.activeBuffs?.regenUntil ?? 0) > now && (
              <span className="rounded bg-emerald-500/25 px-1.5 py-0.5 text-emerald-200">
                Regen {Math.ceil(((player.activeBuffs?.regenUntil ?? 0) - now) / 1000)}s
              </span>
            )}
            {(player.supremeClanTitleUntil ?? 0) > now && (
              <span className="rounded bg-amber-400/25 px-1.5 py-0.5 text-amber-200">
                Clan Supremo
              </span>
            )}
            {player.transformed && (
              <span className="text-amber-300">{player.transformation.name}</span>
            )}
            {player.uniqueTransformUnlocked && player.uniqueTransformActive && (
              <span
                className="rounded px-1.5 py-0.5 font-bold text-slate-950"
                style={{ backgroundColor: UNIQUE_TRANSFORM_CONFIGS[player.race].auraColor }}
              >
                {UNIQUE_TRANSFORM_CONFIGS[player.race].name}
              </span>
            )}
            {(player.hasShenlongPower || player.shenlongAuraEquipped) && (
              <span className="text-emerald-300">Aura Divina</span>
            )}
            {player.isFlying && <span className="text-sky-300">Volando</span>}
            {player.isTrading && <span className="text-rose-300">Comerciando</span>}
          </div>
        )}

        {/* Compact Live Story & Starter Mission Tracker */}
        {settings.showQuestTracker && (() => {
          const sIdx = Math.min(MAIN_QUEST_CHAIN_26.length, Math.max(0, Math.round(player.storyQuestIndex ?? 0)));
          const activeStory = MAIN_QUEST_CHAIN_26[sIdx] ?? null;
          const starterQuest = QUEST_CHAIN[player.questIndex] ?? null;
          if (!activeStory && !starterQuest) return null;
          const req = activeStory ? getStoryQuestRequirement(activeStory) : null;
          const prog =
            player.storyQuestProgress && player.storyQuestProgress.questIndex === sIdx
              ? player.storyQuestProgress
              : { questIndex: sIdx, kills: 0, bossKills: 0 };
          const targetSub = activeStory ? SUB_ZONE_MAP[activeStory.subZoneId] : undefined;
          const inZone = Boolean(
            activeStory &&
              (player.currentSubZoneId ?? 'aldea_aru') === activeStory.subZoneId &&
              (!targetSub || player.zoneId === targetSub.zoneId),
          );
          const curVal =
            activeStory && req
              ? req.kind === 'explore'
                ? inZone
                  ? 1
                  : 0
                : req.kind === 'boss'
                  ? Math.min(req.target, prog.bossKills)
                  : Math.min(req.target, prog.kills)
              : 0;
          const targetVal = req?.target ?? 1;
          const pct = Math.min(100, Math.round((curVal / Math.max(1, targetVal)) * 100));
          const meetsPL = activeStory ? player.powerLevel >= activeStory.requiredPL : true;
          const ready = Boolean(activeStory && meetsPL && curVal >= targetVal);

          const instructionText = activeStory && req
            ? curVal >= targetVal
              ? meetsPL
                ? `Completada · Habla con ${activeStory.npcName} (E) para entregar`
                : `Entrena hasta ${activeStory.requiredPL.toLocaleString('es-ES')} PL (tienes ${player.powerLevel.toLocaleString('es-ES')})`
              : req.kind === 'boss' && inZone && !objectiveGuide
                ? `Busca al Jefe ${req.bossName ?? ''} en ${req.subZoneName}`
                : req.label
            : '';

          return (
            <div className="mt-2.5 space-y-1.5">
              {activeStory && req && (
                <button
                  type="button"
                  onClick={onOpenMap}
                  className={`w-full rounded-lg border px-2.5 py-2 text-left transition ${
                    ready
                      ? 'border-emerald-400/70 bg-emerald-950/50 hover:bg-emerald-900/55'
                      : 'border-white/10 bg-slate-950/60 hover:border-amber-400/50'
                  }`}
                  title="Ver detalles y entregar misión"
                >
                  <div className="flex items-center justify-between gap-2 text-[10px]">
                    <span className={`truncate font-display font-bold ${ready ? 'text-emerald-300' : 'text-amber-300'}`}>
                      Historia #{activeStory.index}: {activeStory.title}
                    </span>
                    <span className={`shrink-0 font-mono-num font-bold ${ready ? 'text-emerald-200' : 'text-white'}`}>
                      {curVal}/{targetVal}
                    </span>
                  </div>
                  <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-slate-800/90">
                    <div
                      className={`h-full rounded-full transition-all ${ready ? 'bg-emerald-400' : 'bg-amber-400'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="mt-1 text-[10px] leading-tight text-slate-200">
                    {instructionText}
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-1.5 text-[10px] text-slate-300">
                    <div className="flex min-w-0 items-center gap-1">
                      <MapPin className="h-2.5 w-2.5 shrink-0 text-cyan-300" />
                      <span className="truncate">
                        {req.subZoneName} · {req.regionName}
                      </span>
                    </div>
                    {objectiveGuide && (
                      <span
                        className={`flex shrink-0 items-center gap-0.5 font-mono-num text-[10px] font-semibold ${
                          objectiveGuide.kind === 'boss'
                            ? 'text-rose-300'
                            : objectiveGuide.kind === 'npc'
                              ? 'text-emerald-300'
                              : objectiveGuide.kind === 'spaceship'
                                ? 'text-amber-300'
                                : 'text-cyan-300'
                        }`}
                        title={objectiveGuide.label}
                      >
                        <Navigation
                          className="h-2.5 w-2.5 fill-current transition-transform duration-75"
                          style={{ transform: `rotate(${Math.round(objectiveGuide.angleDeg)}deg)` }}
                        />
                        {objectiveGuide.distanceM}m
                      </span>
                    )}
                  </div>
                </button>
              )}

              {starterQuest && (
                <button
                  type="button"
                  onClick={onOpenMap}
                  className={`w-full rounded-lg border px-2.5 py-1.5 text-left transition ${
                    player.questReadyToTurnIn
                      ? 'border-sky-400/70 bg-sky-950/50 hover:bg-sky-900/55'
                      : 'border-white/10 bg-slate-950/55 hover:border-sky-400/45'
                  }`}
                  title="Progreso de Misión Inicial"
                >
                  <div className="flex items-center justify-between gap-2 text-[10px]">
                    <span className="truncate font-display font-semibold text-sky-300">
                      Guía: {starterQuest.title}
                    </span>
                    <span className="shrink-0 font-mono-num font-bold text-white">
                      {Math.min(starterQuest.targetCount, player.questProgress)}/{starterQuest.targetCount}
                    </span>
                  </div>
                  <div className="mt-0.5 truncate text-[9px] text-slate-300">
                    {player.questReadyToTurnIn
                      ? `Vuelve con ${starterQuest.npcName} para reclamar`
                      : starterQuest.description}
                  </div>
                </button>
              )}
            </div>
          );
        })()}
      </div>

      {/* Tiny unobtrusive top-edge compass arrow (only when no banner/target occupies top-center) */}
      {settings.showQuestTracker &&
        objectiveGuide &&
        !targetMob?.alive &&
        !player.excursion?.active &&
        !(worldEvent && worldEvent.endsAt > nowEpoch) && (
          <div className="pointer-events-none absolute top-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-white/15 bg-slate-950/60 px-2.5 py-0.5 opacity-90 backdrop-blur-[2px]">
            <Navigation
              className={`h-3 w-3 shrink-0 fill-current transition-transform duration-75 ${
                objectiveGuide.kind === 'boss'
                  ? 'text-rose-300'
                  : objectiveGuide.kind === 'npc'
                    ? 'text-emerald-300'
                    : objectiveGuide.kind === 'spaceship'
                      ? 'text-amber-300'
                      : 'text-cyan-300'
              }`}
              style={{ transform: `rotate(${Math.round(objectiveGuide.angleDeg)}deg)` }}
            />
            <span className="max-w-[200px] truncate text-[10px] font-medium text-slate-100">
              {objectiveGuide.label}
            </span>
            <span className="font-mono-num text-[10px] text-emerald-300">
              {objectiveGuide.progressText}
            </span>
            <span className="font-mono-num text-[10px] text-amber-200/90">
              {objectiveGuide.distanceM}m
            </span>
          </div>
        )}

      {/* TOP-CENTER: Locked-on Target Bar */}
      {targetMob && targetMob.alive && (
        <div className="absolute top-4 left-1/2 w-[260px] -translate-x-1/2 rounded-xl hud-surface p-2.5 shadow-lg">
          <div className="flex items-center justify-between text-xs">
            <span className="font-display font-semibold text-white truncate">
              {targetMob.name}
            </span>
            <span className="font-mono-num text-[11px] text-red-300">
              DEF {targetMob.defense}
            </span>
          </div>
          <div className="hud-bar-track relative mt-1.5 h-3.5 w-full overflow-hidden rounded">
            <div
              className="h-full bg-gradient-to-r from-red-600 to-orange-500 transition-[width] duration-100"
              style={{
                width: `${Math.max(0, Math.min(100, (targetMob.hp / Math.max(1, targetMob.maxHp)) * 100))}%`,
              }}
            />
            <span className="font-mono-num absolute inset-0 flex items-center justify-center text-[10px] font-semibold text-white drop-shadow">
              {targetMob.hp} / {targetMob.maxHp}
            </span>
          </div>
        </div>
      )}

      {/* TOP-RIGHT: Zone Label, 7 Dragon Balls & Minimal Utility Buttons */}
      <div
        className="pointer-events-auto absolute top-4 right-4 flex origin-top-right flex-col items-end gap-2"
        style={{ transform: `scale(${hudScale})`, opacity: panelOpacity }}
      >
        <div className="rounded-xl hud-surface px-3.5 py-2 text-right shadow-lg">
          <div className="font-display text-sm font-bold text-white">
            {SUB_ZONE_MAP[player.currentSubZoneId ?? 'aldea_aru']?.name ?? zone.name}
          </div>
          <div className="text-[11px] text-slate-300">
            {WORLD_REGIONS.find(
              (r) => r.id === (SUB_ZONE_MAP[player.currentSubZoneId ?? 'aldea_aru']?.regionId ?? 'tierra'),
            )?.name ?? zone.planet}{' '}
            · {onlineCount} en línea
          </div>
        </div>

        {/* Horario del Juego + Recompensa Diaria de 2 Cristales */}
        {settings.showClock && (() => {
          const clk = getGameClockState(nowEpoch);
          const dailyClaimed = Boolean(
            player.dailyActivities?.dateKey === clk.dateKey &&
              player.dailyActivities?.dailyMobCrystalClaimed,
          );
          const isNight = clk.period === 'noche' || clk.period === 'madrugada';
          return (
            <div
              className="flex items-center gap-2 rounded-xl hud-surface px-2.5 py-1 text-[11px] shadow-lg"
              title={`Horario del juego (${clk.dateKey}) · Reinicio diario en ${clk.resetCountdown}`}
            >
              {isNight ? (
                <Moon className="h-3.5 w-3.5 shrink-0 text-indigo-300" />
              ) : (
                <Sun className="h-3.5 w-3.5 shrink-0 text-amber-300" />
              )}
              <span className="font-mono-num font-bold text-white">{clk.formattedTime}</span>
              <span className="text-[10px] text-slate-400">{clk.periodLabel}</span>
              <span className="h-3 w-px bg-white/15" />
              <span
                className={`flex items-center gap-0.5 font-mono-num text-[10px] font-bold ${
                  dailyClaimed ? 'text-emerald-300' : 'text-cyan-300'
                }`}
                title={
                  dailyClaimed
                    ? `Ya reclamaste tus +${DAILY_MOB_CRYSTAL_REWARD} Cristales diarios · Reinicia en ${clk.resetCountdown}`
                    : `Derrota 1 enemigo hoy para recibir +${DAILY_MOB_CRYSTAL_REWARD} Cristales Divinos`
                }
              >
                <Gem className="h-3 w-3" />
                {dailyClaimed ? '✓' : `+${DAILY_MOB_CRYSTAL_REWARD}`}
              </span>
              <Clock className="h-3 w-3 shrink-0 text-slate-400" />
            </div>
          );
        })()}

        {/* 7 Esferas del Dragón Widget */}
        <button
          type="button"
          onClick={onOpenWish}
          className={`flex items-center gap-1.5 rounded-xl hud-surface px-2.5 py-1.5 shadow-lg transition-colors hover:border-yellow-300 ${
            player.dragonBalls.length >= 7 ? 'border-yellow-300' : ''
          }`}
          title="Ver tus 7 Esferas del Dragón / Altar de Shenlong"
        >
          <span className="mr-1 text-[10px] font-semibold uppercase tracking-wider text-yellow-300">
            {player.dragonBalls.length}/7
          </span>
          {[1, 2, 3, 4, 5, 6, 7].map((s) => {
            const owned = player.dragonBalls.includes(s);
            return (
              <span
                key={s}
                className={`flex h-5 w-5 items-center justify-center rounded-full font-mono-num text-[9px] font-bold ${
                  owned
                    ? 'bg-gradient-to-br from-yellow-300 to-orange-500 text-red-900'
                    : 'bg-slate-800/90 text-slate-500'
                }`}
              >
                {s}
              </span>
            );
          })}
        </button>

        {/* Indicadores de Amuletos Activos (HH:MM:SS) - Fase 16 */}
        {activeAmuletBadges.length > 0 && (
          <div className="flex max-w-[260px] flex-wrap justify-end gap-1">
            {activeAmuletBadges.map(({ id, remainingMs }) => {
              const def = AMULET_CATALOG[id];
              return (
                <div
                  key={id}
                  title={`${def.name} (${def.nroName}): ${def.effectLabel}`}
                  className={`flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[10px] font-bold shadow ${def.badgeClass}`}
                >
                  {renderAmuletIcon(id)}
                  <span className="font-display tracking-tight">{def.shortLabel}</span>
                  <span className="font-mono-num text-white/95">
                    {formatAmuletRemaining(remainingMs)}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        <div className="flex flex-wrap justify-end items-start gap-1.5">
          <button
            type="button"
            onClick={onOpenStats}
            className="flex items-center gap-1.5 rounded-lg hud-surface px-2.5 py-1.5 text-xs font-medium text-white hover:border-amber-400"
          >
            <Shield className="h-3.5 w-3.5 text-amber-400" />
            <span>Stats</span>
            {player.potentialPoints > 0 && (
              <span className="font-mono-num text-amber-300">({player.potentialPoints})</span>
            )}
          </button>
          <button
            type="button"
            onClick={onOpenBag}
            className="flex items-center gap-1.5 rounded-lg hud-surface px-2.5 py-1.5 text-xs font-medium text-white hover:border-amber-400"
            title="Mochila y Equipo (B)"
          >
            <Backpack className="h-3.5 w-3.5 text-emerald-400" />
            <span>Mochila</span>
          </button>
          <button
            type="button"
            onClick={onOpenShop}
            className="flex items-center gap-1.5 rounded-lg hud-surface px-2.5 py-1.5 text-xs font-medium text-white hover:border-amber-400"
          >
            <ShoppingBag className="h-3.5 w-3.5 text-amber-300" />
            <span>Tienda</span>
          </button>
          <button
            type="button"
            onClick={onOpenDisciple}
            className="flex items-center gap-1.5 rounded-lg hud-surface px-2.5 py-1.5 text-xs font-medium text-white hover:border-sky-400"
            title="Discípulo (Đệ Tử) y Fusión Pothala"
          >
            <UserPlus className="h-3.5 w-3.5 text-sky-400" />
            <span>Discípulo</span>
          </button>
          <button
            type="button"
            onClick={onOpenSocial}
            className="flex items-center gap-1.5 rounded-lg hud-surface px-2.5 py-1.5 text-xs font-medium text-white hover:border-amber-400"
            title="Party, Clan (G), Torneo PvP y Comercio"
          >
            <Users className="h-3.5 w-3.5 text-amber-400" />
            <span>Social</span>
          </button>
          {onOpenClan && (
            <button
              type="button"
              onClick={onOpenClan}
              className="flex items-center gap-1.5 rounded-lg hud-surface px-2.5 py-1.5 text-xs font-medium text-amber-200 hover:border-amber-400"
              title={`Panel de Clan (Tecla ${formatKeyShort(kb.clan)})`}
            >
              <Shield className="h-3.5 w-3.5 text-amber-300" />
              <span>Clan{settings.showKeyHints ? ` (${formatKeyShort(kb.clan)})` : ''}</span>
            </button>
          )}
          <div className="flex flex-col items-end gap-1">
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Abrir ajustes"
              title="Ajustes (controles, audio, interfaz y cámara)"
              className="rounded-lg hud-surface p-1.5 text-amber-300 hover:border-amber-400"
            >
              <Settings className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Activar audio' : 'Silenciar audio'}
              title={muted ? 'Activar audio' : 'Silenciar audio'}
              className="rounded-lg hud-surface p-1.5 text-slate-200 hover:border-amber-400"
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={onToggleMobileMode}
              aria-label={mobileMode ? 'Desactivar modo móvil' : 'Activar modo móvil'}
              title={mobileMode ? 'Desactivar modo móvil' : 'Activar modo móvil'}
              className={`rounded-lg border p-1.5 transition-colors ${
                mobileMode
                  ? 'border-amber-400 bg-amber-500/25 text-amber-300 shadow-[0_0_10px_rgba(245,158,11,0.35)]'
                  : 'hud-surface text-slate-200 hover:border-amber-400'
              }`}
            >
              <Smartphone className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Circular Dragon Radar */}
        {settings.showRadar && (
        <div
          className="relative mt-1 flex h-[84px] w-[84px] items-center justify-center overflow-hidden rounded-full border-2 border-emerald-400/70 bg-emerald-950/75 shadow-lg backdrop-blur-sm"
          title="Radar del Dragón"
        >
          <div className="pointer-events-none absolute inset-0 rounded-full border border-emerald-400/20" />
          <div className="pointer-events-none absolute h-px w-full bg-emerald-400/25" />
          <div className="pointer-events-none absolute h-full w-px bg-emerald-400/25" />
          <div className="h-1.5 w-1.5 rounded-full bg-white shadow" />
          {radarBalls.map((b, i) => {
            const scale = 0.55;
            const px = Math.max(-34, Math.min(34, b.dx * scale));
            const py = Math.max(-34, Math.min(34, b.dz * scale));
            return (
              <span
                key={`${b.star}_${i}`}
                className="absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-yellow-300 shadow-[0_0_6px_#facc15]"
                style={{ left: `calc(50% + ${px}px)`, top: `calc(50% + ${py}px)` }}
              />
            );
          })}
        </div>
        )}
      </div>

      {/* Pending Fusion Request Floating Banner */}
      {pendingFusionRequests.length > 0 && onRespondFusion && (
        <div className="pointer-events-auto absolute top-28 left-1/2 z-30 flex -translate-x-1/2 flex-col gap-1.5">
          {pendingFusionRequests.map((req) => (
            <div
              key={req.id}
              className="flex items-center gap-3 rounded-xl border-2 border-yellow-300 bg-slate-950/95 px-4 py-2 text-xs shadow-2xl"
            >
              <span className="font-display font-bold text-yellow-200">
                {req.fromName} solicita Fusión{' '}
                {req.kind === 'pothala' ? 'Potara' : 'Danza Metamoru'}
              </span>
              <button
                type="button"
                onClick={() => onRespondFusion(req.id, true)}
                className="rounded-lg bg-emerald-500 px-2.5 py-1 font-bold text-slate-950 hover:bg-emerald-400"
              >
                Aceptar
              </button>
              <button
                type="button"
                onClick={() => onRespondFusion(req.id, false)}
                className="rounded-lg bg-rose-600 px-2.5 py-1 font-bold text-white hover:bg-rose-500"
              >
                Rechazar
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Copilot / Artillero Action Bar when fused as guest */}
      {player.fusion?.active && player.fusion.isCopilot && onCopilotAction && (
        <div className="pointer-events-auto absolute bottom-20 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-xl border border-yellow-300/70 bg-slate-950/92 px-3 py-1.5 shadow-xl">
          <span className="text-[11px] font-bold text-yellow-300">Copiloto:</span>
          <button
            type="button"
            onClick={() => onCopilotAction('heal')}
            className="rounded-lg bg-emerald-500 px-2.5 py-1 text-[11px] font-bold text-slate-950"
          >
            Curar
          </button>
          <button
            type="button"
            onClick={() => onCopilotAction('ki')}
            className="rounded-lg bg-sky-500 px-2.5 py-1 text-[11px] font-bold text-slate-950"
          >
            Recargar Ki
          </button>
          <button
            type="button"
            onClick={() => onCopilotAction('blast')}
            className="rounded-lg bg-amber-400 px-2.5 py-1 text-[11px] font-bold text-slate-950"
          >
            Disparo de Apoyo
          </button>
          {onCancelFusion && (
            <button
              type="button"
              onClick={onCancelFusion}
              className="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white"
            >
              Separar
            </button>
          )}
        </div>
      )}

      {/* Radial Player Interaction Menu (click on remote player) */}
      {selectedRemote && onRemoteAction && onCloseRemoteMenu && (
        <div
          className="pointer-events-auto fixed z-40 w-[200px] rounded-2xl border border-amber-400/70 bg-slate-950/95 p-2.5 shadow-2xl"
          style={{
            left: Math.min(window.innerWidth - 220, Math.max(16, selectedRemote.x + 12)),
            top: Math.min(window.innerHeight - 220, Math.max(16, selectedRemote.y - 20)),
          }}
        >
          <div className="mb-1.5 flex items-center justify-between border-b border-white/10 pb-1">
            <span className="truncate font-display text-xs font-bold text-amber-300">
              {selectedRemote.snap.name}
            </span>
            <button
              type="button"
              onClick={onCloseRemoteMenu}
              className="text-slate-400 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="flex flex-col gap-1 text-[11px]">
            <button
              type="button"
              onClick={() => onRemoteAction('party', selectedRemote.snap.id)}
              className="rounded-lg bg-sky-600/80 px-2.5 py-1.5 text-left font-semibold text-white hover:bg-sky-500"
            >
              Invitar a Party
            </button>
            <button
              type="button"
              onClick={() => onRemoteAction('fusion_dance', selectedRemote.snap.id)}
              className="rounded-lg bg-cyan-600/80 px-2.5 py-1.5 text-left font-semibold text-white hover:bg-cyan-500"
            >
              Solicitar Fusión Danza
            </button>
            <button
              type="button"
              onClick={() => onRemoteAction('fusion_potara', selectedRemote.snap.id)}
              className="rounded-lg bg-amber-500/90 px-2.5 py-1.5 text-left font-semibold text-slate-950 hover:bg-amber-400"
            >
              Solicitar Fusión Potara
            </button>
            <button
              type="button"
              onClick={() => onRemoteAction('clan', selectedRemote.snap.id)}
              className="rounded-lg bg-purple-600/80 px-2.5 py-1.5 text-left font-semibold text-white hover:bg-purple-500"
            >
              Invitar a Clan
            </button>
            <button
              type="button"
              onClick={() => onRemoteAction('trade', selectedRemote.snap.id)}
              className="rounded-lg bg-emerald-600/80 px-2.5 py-1.5 text-left font-semibold text-white hover:bg-emerald-500"
            >
              Intercambiar
            </button>
          </div>
        </div>
      )}

      {/* Quest tracker moved under top-left player card for cleaner layout */}

      {/* Nearby Interact Prompt */}
      {nearbyPrompt && (
        <div className="pointer-events-auto absolute bottom-28 left-1/2 -translate-x-1/2">
          <button
            type="button"
            onClick={onInteractPrompt}
            className="rounded-xl border border-amber-400 bg-slate-950/92 px-4 py-2 font-display text-sm font-semibold text-amber-300 shadow-lg hover:bg-amber-500/20"
          >
            {nearbyPrompt.label}
          </button>
        </div>
      )}

      {/* BOTTOM: Either full touch Mobile Controls OR desktop quick combat bar */}
      {mobileMode ? (
        <MobileControls
          player={player}
          now={now}
          hasNearbyPrompt={Boolean(nearbyPrompt)}
          onMove={onMobileMove}
          onVertical={onMobileVertical}
          onJump={onMobileJump}
          onToggleFlight={onToggleFlight}
          onMelee={onMelee}
          onKiBlast={onKiBlast}
          onChargeStart={onChargeStart}
          onChargeEnd={onChargeEnd}
          onDash={onMobileDash}
          onCycleTarget={onMobileCycleTarget}
          onInteract={onMobileInteract}
          onUseSenzu={onUseSenzu}
          onSkill={onSkill}
        />
      ) : (
      <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center px-2">
      <div
        className="pointer-events-auto flex origin-bottom flex-wrap items-center justify-center gap-1.5 rounded-2xl hud-surface p-2 shadow-2xl"
        style={{
          transform: `scale(${actionBarScale})`,
          maxWidth: `calc(96vw / ${actionBarScale})`,
          opacity: panelOpacity,
        }}
      >
        {/* Core Actions */}
        <div className="flex shrink-0 items-center gap-1.5">
        {(() => {
          const meleeRem = Math.max(0, ((player.actionCooldowns?.meleeUntil ?? 0) - now) / 1000);
          const kiRem = Math.max(0, ((player.actionCooldowns?.kiBlastUntil ?? 0) - now) / 1000);
          const chargeRem = Math.max(0, ((player.actionCooldowns?.chargeUntil ?? 0) - now) / 1000);
          const flightRem = Math.max(0, ((player.actionCooldowns?.flightUntil ?? 0) - now) / 1000);
          const cdPct = (rem: number, maxMs: number) => Math.min(100, (rem / (maxMs / 1000)) * 100);
          return (
            <>
              <button
                type="button"
                onClick={onMelee}
                disabled={meleeRem > 0}
                className="relative flex h-12 w-12 shrink-0 flex-col items-center justify-center overflow-hidden rounded-lg border border-white/15 bg-slate-900/90 text-[10px] font-semibold text-white hover:border-orange-400 disabled:border-white/10 disabled:opacity-75"
                title={`Combo M1 (3 golpes · ${formatKeyShort(kb.melee)} · 1.0s CD tras finisher)`}
              >
                {meleeRem > 0 && (
                  <div
                    className="pointer-events-none absolute inset-x-0 bottom-0 bg-black/65"
                    style={{
                      height: `${cdPct(meleeRem, COMBAT_CONSTANTS.MELEE_COMBO_FINISHER_COOLDOWN_MS)}%`,
                    }}
                  />
                )}
                <Swords className="relative h-4 w-4 text-orange-400" />
                <span className="relative mt-0.5 font-mono-num">
                  {meleeRem > 0 ? `${meleeRem.toFixed(1)}` : settings.showKeyHints ? formatKeyShort(kb.melee) : ''}
                </span>
              </button>
              <button
                type="button"
                onClick={onKiBlast}
                disabled={kiRem > 0}
                className="relative flex h-12 w-12 shrink-0 flex-col items-center justify-center overflow-hidden rounded-lg border border-white/15 bg-slate-900/90 text-[10px] font-semibold text-white hover:border-sky-400 disabled:border-sky-900 disabled:opacity-75"
                title={`Ráfaga Ki (${formatKeyShort(kb.kiBlast)} · ${COMBAT_CONSTANTS.KI_BLAST_COST} KI · ${(COMBAT_CONSTANTS.KI_BLAST_COOLDOWN_MS / 1000).toFixed(1)}s CD)`}
              >
                {kiRem > 0 && (
                  <div
                    className="pointer-events-none absolute inset-x-0 bottom-0 bg-black/70"
                    style={{ height: `${cdPct(kiRem, COMBAT_CONSTANTS.KI_BLAST_COOLDOWN_MS)}%` }}
                  />
                )}
                <Zap className="relative h-4 w-4 text-sky-400" />
                <span className="relative mt-0.5 font-mono-num">
                  {kiRem > 0 ? `${kiRem.toFixed(1)}` : settings.showKeyHints ? formatKeyShort(kb.kiBlast) : ''}
                </span>
              </button>
              <button
                type="button"
                onPointerDown={onChargeStart}
                onPointerUp={onChargeEnd}
                onPointerLeave={onChargeEnd}
                className={`relative flex h-12 w-12 shrink-0 flex-col items-center justify-center overflow-hidden rounded-lg border text-[10px] font-semibold transition-colors ${
                  player.isCharging
                    ? 'border-amber-400 bg-amber-500/25 text-amber-200'
                    : chargeRem > 0
                      ? 'border-white/10 bg-slate-900/80 text-slate-400'
                      : 'border-white/15 bg-slate-900/90 text-white hover:border-amber-400'
                }`}
                title={`Mantén ${formatKeyShort(kb.charge)} para cargar Ki y HP`}
              >
                {chargeRem > 0 && !player.isCharging && (
                  <div
                    className="pointer-events-none absolute inset-x-0 bottom-0 bg-black/65"
                    style={{ height: `${cdPct(chargeRem, COMBAT_CONSTANTS.CHARGE_COOLDOWN_MS)}%` }}
                  />
                )}
                <Flame className="relative h-4 w-4 text-amber-400" />
                <span className="relative mt-0.5 font-mono-num">
                  {chargeRem > 0 && !player.isCharging ? `${chargeRem.toFixed(1)}` : settings.showKeyHints ? formatKeyShort(kb.charge) : ''}
                </span>
              </button>
              <button
                type="button"
                onClick={onToggleFlight}
                disabled={flightRem > 0}
                className={`relative flex h-12 w-12 shrink-0 flex-col items-center justify-center overflow-hidden rounded-lg border text-[10px] font-semibold ${
                  player.isFlying
                    ? 'border-sky-400 bg-sky-500/25 text-sky-200'
                    : flightRem > 0
                      ? 'border-white/10 bg-slate-900/80 text-slate-400'
                      : 'border-white/15 bg-slate-900/90 text-white hover:border-sky-400'
                }`}
                title={`Alternar Vuelo 3D (${formatKeyShort(kb.flight)})`}
              >
                {flightRem > 0 && (
                  <div
                    className="pointer-events-none absolute inset-x-0 bottom-0 bg-black/65"
                    style={{ height: `${cdPct(flightRem, COMBAT_CONSTANTS.FLIGHT_COOLDOWN_MS)}%` }}
                  />
                )}
                <Feather className="relative h-4 w-4 text-sky-300" />
                <span className="relative mt-0.5 font-mono-num">
                  {flightRem > 0 ? `${flightRem.toFixed(1)}` : settings.showKeyHints ? formatKeyShort(kb.flight) : ''}
                </span>
              </button>
            </>
          );
        })()}
        </div>

        <div className="mx-0.5 hidden h-8 w-px shrink-0 bg-white/15 md:block" />

        {/* NRO Skill Slots 1-9 */}
        <div className="flex flex-wrap items-center justify-center gap-1.5">
        {([1, 2, 3, 4, 5, 6, 7, 8, 9] as SkillSlot[]).map((slot) => {
          const sk = nroSkills.find((s) => s.slot === slot);
          if (!sk) return null;
          const lv = getPlayerSkillLevel(player.skillLevels, sk);
          const locked = lv < 1;
          const readyAt = player.cooldowns[slot] ?? 0;
          const remSec = Math.max(0, (readyAt - now) / 1000);
          const kiCost = calcSkillKiCost(sk, Math.max(1, lv), player.stats.maxKi);
          const isTransformActive = sk.category === 'transform' && player.transformed;
          const activeStudy = (player.learningSkills ?? []).find((l) => l.skillId === sk.id);
          const studyRemMs = activeStudy ? Math.max(0, activeStudy.endsAt - now) : 0;
          return (
            <button
              key={slot}
              type="button"
              onClick={() => onSkill(slot)}
              disabled={locked}
              title={
                locked
                  ? `${sk.name} (BLOQUEADA) — Consigue su Libro en el Maestro${sk.isSecret ? ' o 99 Fragmentos de Pergamino' : ''}`
                  : activeStudy
                    ? `${sk.name} Nv.${lv} (Estudiando Nv.${activeStudy.targetLevel}: ${formatStudyCountdown(studyRemMs)})`
                    : `${sk.name} Nv.${lv}: ${sk.shortDesc} (${kiCost} KI)`
              }
              className={`relative flex h-12 w-[54px] shrink-0 flex-col items-center justify-center overflow-hidden rounded-lg border px-1 text-center transition-colors ${
                locked
                  ? 'border-white/10 bg-slate-950/80 text-slate-500'
                  : isTransformActive
                    ? 'border-amber-300 bg-amber-500/30 text-white'
                    : sk.isSecret
                      ? 'border-yellow-400/75 bg-amber-950/55 text-yellow-100 hover:border-yellow-300'
                      : 'border-white/20 bg-slate-900/90 text-white hover:border-amber-400'
              }`}
            >
              <span className="absolute top-0.5 left-1 font-mono-num text-[8px] text-slate-400">
                {slot}
              </span>
              {locked ? (
                <>
                  <Lock className="h-3 w-3 text-slate-500" />
                  <span className="w-full truncate text-[8px] font-semibold text-slate-500">
                    Libro
                  </span>
                </>
              ) : (
                <>
                  <span className="absolute top-0.5 right-0.5 font-mono-num text-[8px] font-bold text-amber-300">
                    {lv}
                  </span>
                  {sk.isSecret && <Sparkles className="h-3 w-3" style={{ color: sk.color }} />}
                  <span className="mt-1 w-full truncate text-[8px] font-semibold">{sk.name}</span>
                  <span className="font-mono-num text-[8px] text-sky-300">
                    {kiCost} KI
                  </span>
                </>
              )}
              {activeStudy && remSec <= 0.1 && (
                <div className="font-mono-num absolute inset-x-0 bottom-0 bg-cyan-950/90 text-[7px] font-bold text-cyan-300">
                  ↑{activeStudy.targetLevel} · {formatStudyCountdown(studyRemMs)}
                </div>
              )}
              {remSec > 0.1 && (
                <div className="font-mono-num absolute inset-0 flex items-center justify-center bg-slate-950/80 text-xs font-bold text-amber-300">
                  {remSec.toFixed(1)}
                </div>
              )}
            </button>
          );
        })}
        </div>

        <div className="mx-0.5 hidden h-8 w-px shrink-0 bg-white/15 md:block" />

        {/* Senzu quick heal */}
        <button
          type="button"
          onClick={onUseSenzu}
          disabled={senzuCount <= 0}
          title={`Usar Semilla del Ermitaño Nv.${senzuLevel} (${formatKeyShort(kb.senzu)}) — Cura Jugador y Discípulo`}
          className="relative flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-lg border border-emerald-500/40 bg-emerald-950/60 text-[10px] font-semibold text-emerald-200 hover:border-emerald-400 disabled:opacity-40"
        >
          <span className="absolute -top-1.5 -right-1 rounded bg-emerald-500 px-1 font-mono-num text-[8px] font-bold text-slate-950">
            Nv.{senzuLevel}
          </span>
          <Heart className="h-4 w-4 text-emerald-400" />
          <span className="font-mono-num mt-0.5">{senzuCount}</span>
        </button>

        {player.uniqueTransformUnlocked && onToggleUniqueTransform && (() => {
          const uCfg = UNIQUE_TRANSFORM_CONFIGS[player.race];
          const active = Boolean(player.uniqueTransformActive);
          return (
            <button
              type="button"
              onClick={onToggleUniqueTransform}
              title={`Activar o desactivar ${uCfg.name} (Tecla T)`}
              className={`relative flex h-12 min-w-[66px] shrink-0 flex-col items-center justify-center rounded-lg border px-1.5 text-[9px] font-bold transition ${
                active
                  ? 'border-white bg-slate-900/90 text-white shadow-lg'
                  : 'border-white/20 bg-slate-900/80 text-slate-100 hover:border-amber-300'
              }`}
              style={
                active
                  ? {
                      borderColor: uCfg.auraColor,
                      boxShadow: `0 0 14px ${uCfg.auraColor}80`,
                    }
                  : undefined
              }
            >
              <span
                className="absolute -top-1.5 -right-1 rounded px-1 font-mono-num text-[8px] font-bold text-slate-950"
                style={{ backgroundColor: uCfg.auraColor }}
              >
                T
              </span>
              <Sparkles className="h-3.5 w-3.5" style={{ color: uCfg.auraColor }} />
              <span className="mt-0.5 max-w-[62px] truncate">{uCfg.name}</span>
            </button>
          );
        })()}
      </div>
      </div>
      )}
    </div>
  );
}
