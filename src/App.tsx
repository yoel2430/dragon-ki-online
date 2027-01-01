import { useEffect, useRef, useState } from 'react';
import { ActivitiesModal } from './components/ActivitiesModal.tsx';
import { CharacterModal } from './components/CharacterModal.tsx';
import { DiscipleModal } from './components/DiscipleModal.tsx';
import { GameHud } from './components/GameHud.tsx';
import { GranPatriarcaModal } from './components/GranPatriarcaModal.tsx';
import { InventoryShopModal } from './components/InventoryShopModal.tsx';
import { MasterBooksModal } from './components/MasterBooksModal.tsx';
import { PlayerChatPanel } from './components/PlayerChatPanel.tsx';
import { SenzuPlantModal } from './components/SenzuPlantModal.tsx';
import { SettingsModal } from './components/SettingsModal.tsx';
import { ShenlongWishModal } from './components/ShenlongWishModal.tsx';
import { SocialHubModal } from './components/SocialHubModal.tsx';
import { TitleScreen } from './components/TitleScreen.tsx';
import { RaidSummaryModal } from './components/RaidSummaryModal.tsx';
import { TowerAscentModal } from './components/TowerAscentModal.tsx';
import { TrunksRaidModal } from './components/TrunksRaidModal.tsx';
import { UranaiBabaModal } from './components/UranaiBabaModal.tsx';
import { ZoneMapModal } from './components/ZoneMapModal.tsx';
import { useFirebaseAuth } from './components/FirebaseProvider.tsx';
import {
  loadAccountCharacter,
  saveCharacterToCloud,
  signOutAccount,
  type CharacterSaveDoc,
  type LoadedAccountResult,
  type UserProfileDoc,
} from './lib/characterDb.ts';
import { soundEngine } from './game/audio.ts';
import {
  loadGameSettings,
  saveGameSettings,
  type GameSettings,
} from './shared/settings.ts';
import {
  DragonBallEngine,
  type FloatingText,
  type NearbyPrompt,
  type ObjectiveGuide,
} from './game/DragonBallEngine.ts';
import type {
  AmuletDurationKey,
  AmuletId,
  AppearanceConfig,
  ChatMessage,
  FusionRequestState,
  ItemId,
  MobState,
  PlayerState,
  RaceId,
  RaidRunSummary,
  RemotePlayerSnapshot,
  SkillSlot,
  StatKey,
  WishId,
  WorldEventState,
} from './shared/types.ts';

interface ToastMessage {
  id: number;
  text: string;
  tone: 'info' | 'success' | 'warn';
}

interface AnnouncementMessage {
  id: number;
  text: string;
  tone: 'boss' | 'dragon' | 'info';
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<DragonBallEngine | null>(null);

  const { user: fbUser, authReady } = useFirebaseAuth();
  const [account, setAccount] = useState<LoadedAccountResult | null>(null);
  const [accountLoading, setAccountLoading] = useState(false);
  const activeProfileRef = useRef<UserProfileDoc | null>(null);
  const lastSavedSigRef = useRef<string>('');
  const pendingSaveTimerRef = useRef<number | null>(null);
  const latestPlayerRef = useRef<PlayerState | null>(null);

  const [mode, setMode] = useState<'title' | 'playing'>('title');
  const [selectedRace, setSelectedRace] = useState<RaceId>('saiyan');
  const [appearance, setAppearance] = useState<AppearanceConfig>({
    skinIndex: 0,
    hairColorIndex: 0,
    outfitIndex: 0,
  });
  const [starting, setStarting] = useState(false);

  const [player, setPlayer] = useState<PlayerState | null>(null);
  const [targetMob, setTargetMob] = useState<MobState | null>(null);
  const [floatingTexts, setFloatingTexts] = useState<FloatingText[]>([]);
  const [nearbyPrompt, setNearbyPrompt] = useState<NearbyPrompt | null>(null);
  const [onlineCount, setOnlineCount] = useState(1);
  const [muted, setMuted] = useState(false);
  const [mobileMode, setMobileMode] = useState(() => {
    try {
      return localStorage.getItem('dragon_ki_mobile_mode') === '1';
    } catch {
      return false;
    }
  });
  const [defeated, setDefeated] = useState(false);
  const [deathNow, setDeathNow] = useState(() => Date.now());

  useEffect(() => {
    if (!defeated && !player?.isDead) return;
    setDeathNow(Date.now());
    const t = window.setInterval(() => setDeathNow(Date.now()), 500);
    return () => window.clearInterval(t);
  }, [defeated, player?.isDead]);

  const [settings, setSettings] = useState<GameSettings>(() => loadGameSettings());
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const [activeModal, setActiveModal] = useState<
    'none' | 'stats' | 'bag' | 'shop' | 'gem_shop' | 'map' | 'wish' | 'senzu_plant' | 'disciple' | 'social' | 'activities' | 'gran_patriarca' | 'master' | 'uranai_baba' | 'karin_tower' | 'trunks_raid' | 'settings'
  >('none');
  const [mapViaSpaceship, setMapViaSpaceship] = useState(false);
  const [mapInitialTab, setMapInitialTab] = useState<'map' | 'quests'>('map');
  const [raidSummary, setRaidSummary] = useState<RaidRunSummary | null>(null);
  const [towerDeck, setTowerDeck] = useState<'ground' | 'karin' | 'kami'>('ground');
  const [overrideMaster, setOverrideMaster] = useState<{
    name: string;
    title: string;
    zoneName: string;
  } | null>(null);
  const [timeChamberTotals, setTimeChamberTotals] = useState({
    pl: 0,
    potential: 0,
    zeni: 0,
    drops: 0,
  });
  const [socialTab, setSocialTab] = useState<'party' | 'clan' | 'tournament' | 'trade'>('party');
  const [radarBalls, setRadarBalls] = useState<Array<{ dx: number; dz: number; star: number }>>([]);
  const [objectiveGuide, setObjectiveGuide] = useState<ObjectiveGuide | null>(null);
  const [selectedRemote, setSelectedRemote] = useState<{ snap: RemotePlayerSnapshot; x: number; y: number } | null>(null);
  const [pendingFusionRequests, setPendingFusionRequests] = useState<FusionRequestState[]>([]);
  const [dialogue, setDialogue] = useState<{ npc: string; text: string } | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [announcement, setAnnouncement] = useState<AnnouncementMessage | null>(null);
  const [zoneTransition, setZoneTransition] = useState<string | null>(null);
  const [worldEvent, setWorldEvent] = useState<WorldEventState | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [castLock, setCastLock] = useState<{
    name: string;
    color: string;
    pct: number;
    remainingSec: number;
  } | null>(null);

  useEffect(() => {
    if (mode !== 'playing' || !player?.id) return;
    let alive = true;
    const poll = async () => {
      try {
        const res = await fetch(`/api/social/${player.id}`);
        const data = (await res.json()) as { ok: boolean; pendingFusionRequests?: FusionRequestState[] };
        if (alive && data.ok) {
          setPendingFusionRequests(data.pendingFusionRequests ?? []);
        }
      } catch {
        // ignore
      }
    };
    void poll();
    const id = window.setInterval(() => void poll(), 4000);
    return () => {
      alive = false;
      window.clearInterval(id);
    };
  }, [mode, player?.id]);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    let toastSeq = 1;
    let toastTimer: number | undefined;
    let announceSeq = 1;
    let announceTimer: number | undefined;

    const engine = new DragonBallEngine(mount, {
      onPlayerUpdate: (p) => setPlayer(p),
      onTargetUpdate: (m) => setTargetMob(m),
      onFloatingTexts: (list) => setFloatingTexts(list),
      onNearbyPrompt: (pr) => setNearbyPrompt(pr),
      onOnlineCount: (c) => setOnlineCount(c),
      onDefeated: (d) => setDefeated(d),
      onToggleInventory: () =>
        setActiveModal((cur) => (cur === 'bag' ? 'none' : 'bag')),
      onOpenMap: () => {
        setMapViaSpaceship(true);
        setMapInitialTab('map');
        setActiveModal('map');
      },
      onOpenWish: () => setActiveModal('wish'),
      onOpenSenzuPlant: () => setActiveModal('senzu_plant'),
      onOpenGranPatriarca: () => setActiveModal('gran_patriarca'),
      onOpenClan: () => {
        setSocialTab('clan');
        setActiveModal((cur) => (cur === 'social' ? 'none' : 'social'));
      },
      onOpenMaster: (ov) => {
        setOverrideMaster(ov ?? null);
        setActiveModal('master');
      },
      onOpenAdventures: () => setActiveModal((cur) => (cur === 'activities' ? 'none' : 'activities')),
      onOpenUranaiBaba: () => setActiveModal((cur) => (cur === 'uranai_baba' ? 'none' : 'uranai_baba')),
      onOpenKarinTower: () => setActiveModal((cur) => (cur === 'karin_tower' ? 'none' : 'karin_tower')),
      onOpenTrunksRaid: () => setActiveModal((cur) => (cur === 'trunks_raid' ? 'none' : 'trunks_raid')),
      onRaidSummary: (summary) => setRaidSummary(summary),
      onTowerDeckChange: (d) => setTowerDeck(d),
      onTimeChamberReward: (ev) =>
        setTimeChamberTotals((cur) => ({
          pl: cur.pl + ev.pl,
          potential: cur.potential + ev.potential,
          zeni: cur.zeni + ev.zeni,
          drops: cur.drops + (ev.rareDropText ? 1 : 0),
        })),
      onSelectRemotePlayer: (snap, x, y) => setSelectedRemote({ snap, x, y }),
      onRadarBalls: (dots) => setRadarBalls(dots),
      onObjectiveGuide: (g) => setObjectiveGuide(g),
      onZoneTransition: (zoneName) => setZoneTransition(zoneName),
      onWorldEvent: (ev) => setWorldEvent(ev),
      onCastLock: (st) => setCastLock(st),
      onChatHistory: (msgs) => setChatMessages(msgs.slice(-80)),
      onChatMessage: (msg) =>
        setChatMessages((cur) => {
          if (cur.some((m) => m.id === msg.id)) return cur;
          return [...cur, msg].slice(-80);
        }),
      onDialogue: (npc, text) => {
        setDialogue({ npc, text });
      },
      onAnnouncement: (text, tone) => {
        const id = announceSeq++;
        setAnnouncement({ id, text, tone });
        window.clearTimeout(announceTimer);
        announceTimer = window.setTimeout(() => {
          setAnnouncement((cur) => (cur && cur.id === id ? null : cur));
        }, 5500);
      },
      onToast: (text, tone = 'info') => {
        const id = toastSeq++;
        setToast({ id, text, tone });
        window.clearTimeout(toastTimer);
        toastTimer = window.setTimeout(() => {
          setToast((cur) => (cur && cur.id === id ? null : cur));
        }, 3200);
      },
    });
    engineRef.current = engine;
    engine.applySettings(settingsRef.current);

    const onEsc = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        setActiveModal('none');
        setDialogue(null);
      }
    };
    window.addEventListener('keydown', onEsc);

    return () => {
      window.removeEventListener('keydown', onEsc);
      window.clearTimeout(toastTimer);
      window.clearTimeout(announceTimer);
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    saveGameSettings(settings);
    engineRef.current?.applySettings(settings);
  }, [settings]);

  const handleSelectRace = (race: RaceId) => {
    setSelectedRace(race);
    engineRef.current?.setPreviewRace(race, appearance);
  };

  const handleChangeAppearance = (next: AppearanceConfig) => {
    setAppearance(next);
    engineRef.current?.setPreviewAppearance(next);
  };

  // Load Firestore profile & character whenever Firebase Auth user changes
  useEffect(() => {
    if (!authReady) return;
    if (!fbUser) {
      setAccount(null);
      setAccountLoading(false);
      activeProfileRef.current = null;
      return;
    }
    let alive = true;
    setAccountLoading(true);
    loadAccountCharacter(fbUser.uid)
      .then((res) => {
        if (!alive) return;
        setAccount((prev) => {
          if (prev && prev.uid === fbUser.uid && prev.profile && res.needsCharacterSetup) {
            return prev;
          }
          if (res.profile) activeProfileRef.current = res.profile;
          return res;
        });
      })
      .catch((err) => {
        console.error('Error loading Firebase account:', err);
        if (alive) {
          setToast({
            id: Date.now(),
            text: 'No se pudo cargar tu cuenta desde Firebase.',
            tone: 'warn',
          });
        }
      })
      .finally(() => {
        if (alive) setAccountLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [authReady, fbUser?.uid]);

  const computeSaveSignature = (p: PlayerState): string =>
    JSON.stringify([
      Math.round(p.powerLevel ?? 0),
      p.powerLimitTier ?? 0,
      Math.round(p.zeni ?? 0),
      Math.round(p.gems ?? 0),
      p.potentialPoints ?? 0,
      p.kills ?? 0,
      p.zoneId,
      p.currentSubZoneId ?? '',
      p.storyQuestIndex ?? 0,
      p.storyQuestProgress?.kills ?? 0,
      p.storyQuestProgress?.bossKills ?? 0,
      p.questIndex ?? 0,
      p.questProgress ?? 0,
      p.questReadyToTurnIn ? 1 : 0,
      p.senzuLevel ?? 1,
      p.dragonBalls ?? [],
      p.dragonBallsCollected ?? 0,
      p.upgrades,
      p.equipped,
      p.inventory.map((i) => `${i.id}:${i.count}`),
      p.equipmentMeta,
      p.appearance,
      p.disciple?.unlocked ? 1 : 0,
      p.disciple?.name ?? '',
      p.disciple?.race ?? '',
      Math.round(p.disciple?.powerLevel ?? 0),
      p.disciple?.equipped ?? {},
      p.skillLevels ?? {},
      p.skillBooks?.length ?? 0,
      p.learningSkills?.length ?? 0,
      p.scrollFragments ?? 0,
      p.safeguardStones ?? 0,
      p.starGems ?? {},
      p.claimedMilestones?.length ?? 0,
      p.defeatedRegionalBosses?.length ?? 0,
      p.hasShenlongPower ? 1 : 0,
      p.shenlongAuraUnlocked ? 1 : 0,
      p.shenlongAuraEquipped ? 1 : 0,
      p.knowsFusionDance ? 1 : 0,
      p.uniqueTransformUnlocked ? 1 : 0,
      p.tournamentPoints ?? 0,
      p.tournamentWins ?? 0,
      p.activeBounty?.id ?? '',
      p.activeBounty?.kills ?? 0,
      p.clanId ?? '',
    ]);

  const flushCloudSave = async (): Promise<void> => {
    if (pendingSaveTimerRef.current !== null) {
      window.clearTimeout(pendingSaveTimerRef.current);
      pendingSaveTimerRef.current = null;
    }
    const profile = activeProfileRef.current;
    const p = latestPlayerRef.current;
    if (!profile || !p) return;
    const sig = computeSaveSignature(p);
    if (sig === lastSavedSigRef.current) return;
    lastSavedSigRef.current = sig;
    try {
      await saveCharacterToCloud(profile, p);
    } catch (err) {
      console.error('Cloud save error:', err);
      lastSavedSigRef.current = '';
    }
  };

  // Fixed max-wait throttle (2.5s) so continuous combat/farming always flushes to Firestore
  useEffect(() => {
    latestPlayerRef.current = player;
    if (mode !== 'playing' || !player || !activeProfileRef.current) return;
    const sig = computeSaveSignature(player);
    if (sig === lastSavedSigRef.current) return;
    if (pendingSaveTimerRef.current !== null) return;
    pendingSaveTimerRef.current = window.setTimeout(() => {
      pendingSaveTimerRef.current = null;
      void flushCloudSave();
    }, 2500);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [player, mode]);

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        void flushCloudSave();
      }
    };
    const onPageHide = () => {
      void flushCloudSave();
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onPageHide);
      if (pendingSaveTimerRef.current !== null) {
        window.clearTimeout(pendingSaveTimerRef.current);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleEnterWorld = async (
    profile: UserProfileDoc,
    character: CharacterSaveDoc | null,
    overrideSavedState?: Partial<PlayerState>,
  ) => {
    setStarting(true);
    activeProfileRef.current = profile;
    const savedState = (overrideSavedState ?? character?.saveData ?? undefined) as
      | Partial<PlayerState>
      | undefined;
    const effectiveRace = (savedState?.race ?? profile.race) as RaceId;
    const effectiveAppearance = (savedState?.appearance ?? profile.appearance) as AppearanceConfig;
    const ok = await engineRef.current?.startSession(
      profile.username,
      effectiveRace,
      'Slot1',
      effectiveAppearance,
      {
        playerId: profile.uid,
        savedState,
      },
    );
    setStarting(false);
    if (ok) {
      lastSavedSigRef.current = '';
      setMode('playing');
    }
  };

  const handleSignOut = async () => {
    await flushCloudSave();
    try {
      await signOutAccount();
    } catch {
      // ignore
    }
    activeProfileRef.current = null;
    latestPlayerRef.current = null;
    lastSavedSigRef.current = '';
    setAccount(null);
    setPlayer(null);
    setActiveModal('none');
    setMode('title');
    setToast({ id: Date.now(), text: 'Sesión cerrada y personaje guardado.', tone: 'info' });
  };

  const handleServerAction = async (url: string, body: Record<string, unknown>) => {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = (await res.json()) as {
        ok: boolean;
        reason?: string;
        message?: string;
        player?: PlayerState;
      };
      if (data.player) engineRef.current?.applyPlayerState(data.player);
      if (url.includes('/api/fusion/pothala') && data.ok) {
        soundEngine.playFusion();
      }
      if (!data.ok && data.reason) {
        setToast({ id: Date.now(), text: data.reason, tone: 'warn' });
      } else if (data.message) {
        setToast({ id: Date.now(), text: data.message, tone: 'success' });
      }
    } catch {
      setToast({ id: Date.now(), text: 'Error de red con el servidor.', tone: 'warn' });
    }
  };

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
  };

  const handleToggleMobileMode = () => {
    setMobileMode((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('dragon_ki_mobile_mode', next ? '1' : '0');
      } catch {
        // ignore
      }
      if (!next) {
        engineRef.current?.setVirtualMove(0, 0);
        engineRef.current?.setVirtualVertical(false, false);
        engineRef.current?.setCharging(false);
      }
      setToast({
        id: Date.now(),
        text: next ? 'Modo móvil activado.' : 'Modo móvil desactivado.',
        tone: 'info',
      });
      return next;
    });
  };

  const handleInteractPrompt = () => {
    if (!nearbyPrompt) return;
    if (nearbyPrompt.kind === 'dragonball' && nearbyPrompt.ballId) {
      void engineRef.current?.collectDragonBall(nearbyPrompt.ballId);
    } else if (nearbyPrompt.kind === 'altar') {
      setActiveModal('wish');
    } else if (nearbyPrompt.kind === 'senzu_plant') {
      setActiveModal('senzu_plant');
    } else if (nearbyPrompt.kind === 'spaceship') {
      setMapViaSpaceship(true);
      setMapInitialTab('map');
      setActiveModal('map');
    } else if (nearbyPrompt.kind === 'npc') {
      void engineRef.current?.interactNpc();
    } else if (nearbyPrompt.kind === 'adventure_npc') {
      setActiveModal('activities');
    } else if (nearbyPrompt.kind === 'uranai_baba') {
      setActiveModal('uranai_baba');
    } else if (nearbyPrompt.kind === 'karin_tower') {
      setActiveModal('karin_tower');
    } else if (nearbyPrompt.kind === 'trunks_raid') {
      setActiveModal('trunks_raid');
    } else if (nearbyPrompt.kind === 'master_override' && nearbyPrompt.masterInfo) {
      if (nearbyPrompt.masterInfo.name === 'Maestro Karin') {
        void engineRef.current?.interactKarinMaster();
      } else {
        setOverrideMaster(nearbyPrompt.masterInfo);
        setActiveModal('master');
      }
    } else if (nearbyPrompt.kind === 'time_chamber_enter') {
      setTimeChamberTotals({ pl: 0, potential: 0, zeni: 0, drops: 0 });
      void engineRef.current?.enterTimeChamber();
    } else if (nearbyPrompt.kind === 'time_chamber_exit') {
      void engineRef.current?.exitTimeChamber();
    } else if (nearbyPrompt.kind === 'portal') {
      if (nearbyPrompt.subZoneId) {
        void engineRef.current?.travelSubZone(nearbyPrompt.subZoneId);
      } else if (nearbyPrompt.zoneId) {
        void engineRef.current?.travelZone(nearbyPrompt.zoneId);
      }
    }
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#0b101b]">
      {/* Isolated WebGL mount container */}
      <div ref={canvasMountRef} className="absolute inset-0 h-full w-full touch-none" />

      {mode === 'title' && (
        <TitleScreen
          selectedRace={selectedRace}
          appearance={appearance}
          authReady={authReady}
          accountLoading={accountLoading}
          account={account}
          onAccountChange={setAccount}
          onSelectRace={handleSelectRace}
          onChangeAppearance={handleChangeAppearance}
          onEnterWorld={(profile, character) => void handleEnterWorld(profile, character)}
          starting={starting}
        />
      )}

      {mode === 'playing' && player && (
        <GameHud
          player={player}
          targetMob={targetMob}
          floatingTexts={floatingTexts}
          nearbyPrompt={nearbyPrompt}
          onlineCount={onlineCount}
          muted={muted}
          worldEvent={worldEvent}
          settings={settings}
          onToggleMute={handleToggleMute}
          onOpenSettings={() =>
            setActiveModal(activeModal === 'settings' ? 'none' : 'settings')
          }
          mobileMode={mobileMode}
          onToggleMobileMode={handleToggleMobileMode}
          onMobileMove={(x, y) => engineRef.current?.setVirtualMove(x, y)}
          onMobileVertical={(a, d) => engineRef.current?.setVirtualVertical(a, d)}
          onMobileJump={() => engineRef.current?.triggerJump()}
          onMobileDash={() => engineRef.current?.triggerDash()}
          onMobileCycleTarget={() => engineRef.current?.triggerCycleTarget()}
          onMobileInteract={() => engineRef.current?.triggerInteract()}
          onOpenStats={() => setActiveModal(activeModal === 'stats' ? 'none' : 'stats')}
          onOpenBag={() => setActiveModal(activeModal === 'bag' ? 'none' : 'bag')}
          onOpenShop={() => setActiveModal(activeModal === 'shop' ? 'none' : 'shop')}
          onOpenWish={() => setActiveModal(activeModal === 'wish' ? 'none' : 'wish')}
          onOpenDisciple={() => setActiveModal(activeModal === 'disciple' ? 'none' : 'disciple')}
          onOpenSocial={() => {
            setSocialTab('party');
            setActiveModal(activeModal === 'social' ? 'none' : 'social');
          }}
          onOpenClan={() => {
            setSocialTab('clan');
            setActiveModal(activeModal === 'social' && socialTab === 'clan' ? 'none' : 'social');
          }}
          onOpenMap={() => {
            setMapViaSpaceship(false);
            setMapInitialTab('quests');
            setActiveModal(activeModal === 'map' && !mapViaSpaceship ? 'none' : 'map');
          }}
          onMelee={() => void engineRef.current?.triggerMelee()}
          onKiBlast={() => void engineRef.current?.triggerKiBlast()}
          onChargeStart={() => engineRef.current?.setCharging(true)}
          onChargeEnd={() => engineRef.current?.setCharging(false)}
          onToggleFlight={() => engineRef.current?.toggleFlight()}
          onToggleUniqueTransform={() => void engineRef.current?.toggleUniqueTransform()}
          onSkill={(slot: SkillSlot) => void engineRef.current?.triggerSkill(slot)}
          onUseSenzu={() => void engineRef.current?.useItem('use_senzu')}
          onInteractPrompt={handleInteractPrompt}
          onLeaveExcursion={() => void engineRef.current?.leaveExcursion()}
          radarBalls={radarBalls}
          objectiveGuide={objectiveGuide}
          pendingFusionRequests={pendingFusionRequests}
          onRespondFusion={(requestId, accept) => {
            void handleServerAction('/api/fusion/respond', {
              playerId: player.id,
              requestId,
              accept,
            });
            setPendingFusionRequests((cur) => cur.filter((r) => r.id !== requestId));
          }}
          onCopilotAction={(action) =>
            void handleServerAction('/api/fusion/copilot', { playerId: player.id, action })
          }
          onCancelFusion={() =>
            void handleServerAction('/api/fusion/cancel', { playerId: player.id })
          }
          selectedRemote={selectedRemote}
          onCloseRemoteMenu={() => setSelectedRemote(null)}
          onRemoteAction={(action, targetId) => {
            setSelectedRemote(null);
            if (action === 'party') {
              void handleServerAction('/api/party/invite', { playerId: player.id, targetPlayerId: targetId });
            } else if (action === 'fusion_dance') {
              void handleServerAction('/api/fusion/request', { playerId: player.id, targetPlayerId: targetId, kind: 'dance' });
            } else if (action === 'fusion_potara') {
              void handleServerAction('/api/fusion/request', { playerId: player.id, targetPlayerId: targetId, kind: 'pothala' });
            } else if (action === 'clan') {
              setSocialTab('clan');
              setActiveModal('social');
              setToast({ id: Date.now(), text: 'Usa el panel de Clan para gestionar invitaciones.', tone: 'info' });
            } else if (action === 'trade') {
              setSocialTab('trade');
              setActiveModal('social');
              void handleServerAction('/api/trade/open', { playerId: player.id, partnerId: targetId });
            }
          }}
        />
      )}

      {mode === 'playing' && player && activeModal === 'none' && (
        <PlayerChatPanel
          messages={chatMessages}
          currentPlayerId={player.id}
          currentZoneId={player.zoneId}
          hasClan={Boolean(player.clanId)}
          mobileMode={mobileMode}
          chatScale={settings.chatScale}
          panelOpacity={settings.panelOpacity}
          chatKey={settings.keybinds.chat}
          onSend={(channel, text) => engineRef.current?.sendChat(channel, text) ?? false}
        />
      )}

      {/* Global Announcement Ribbon (Fase 13: NRO Top Yellow/Red Marquee) */}
      {announcement && (
        <div
          className={`nro-ribbon-enter pointer-events-none fixed top-3 left-1/2 z-50 w-[94vw] max-w-[760px] overflow-hidden rounded-full border-2 shadow-2xl ${
            announcement.tone === 'dragon'
              ? 'border-yellow-300 bg-gradient-to-r from-emerald-950/95 via-emerald-700/95 to-emerald-950/95'
              : announcement.tone === 'boss'
                ? 'border-yellow-400 bg-gradient-to-r from-red-950/95 via-red-700/95 to-red-950/95'
                : 'border-slate-400 bg-gradient-to-r from-slate-950/95 via-slate-800/95 to-slate-950/95'
          }`}
        >
          <div className="flex items-center justify-center px-5 py-2">
            <span
              className={`nro-ribbon-marquee whitespace-nowrap font-display text-sm font-extrabold tracking-wide drop-shadow ${
                announcement.tone === 'boss'
                  ? 'text-yellow-300'
                  : announcement.tone === 'dragon'
                    ? 'text-yellow-200'
                    : 'text-white'
              }`}
            >
              {announcement.text}
            </span>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="pointer-events-none fixed top-20 left-1/2 z-40 -translate-x-1/2">
          <div
            className={`rounded-lg border px-4 py-1.5 text-xs font-semibold shadow-lg ${
              toast.tone === 'success'
                ? 'border-emerald-400/50 bg-emerald-950/92 text-emerald-200'
                : toast.tone === 'warn'
                  ? 'border-amber-400/50 bg-amber-950/92 text-amber-200'
                  : 'border-white/20 bg-slate-950/92 text-white'
            }`}
          >
            {toast.text}
          </div>
        </div>
      )}

      {/* Skill Cast-Lock Bar */}
      {castLock && mode === 'playing' && (
        <div className="pointer-events-none fixed bottom-28 left-1/2 z-30 w-[260px] -translate-x-1/2">
          <div className="rounded-xl border border-white/20 bg-slate-950/88 px-3 py-2 shadow-2xl backdrop-blur">
            <div className="mb-1 flex items-center justify-between text-[11px] font-bold">
              <span className="font-display text-white">{castLock.name}</span>
              <span className="font-mono-num text-amber-300">
                {castLock.remainingSec.toFixed(1)}s
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full transition-[width] duration-75"
                style={{
                  width: `${castLock.pct}%`,
                  backgroundColor: castLock.color || '#38bdf8',
                  boxShadow: `0 0 12px ${castLock.color || '#38bdf8'}`,
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Fade-to-Black Planet Transition Overlay */}
      {zoneTransition && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black transition-opacity duration-300">
          <div className="font-display text-2xl font-bold text-amber-300">
            Aterrizando en {zoneTransition}...
          </div>
        </div>
      )}

      {/* NPC Dialogue Banner */}
      {dialogue && (
        <div className="fixed bottom-32 left-1/2 z-30 w-[92vw] max-w-[540px] -translate-x-1/2 rounded-2xl hud-surface-strong p-4 shadow-2xl">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="font-display text-sm font-bold text-amber-400">
                {dialogue.npc}
              </div>
              <p className="mt-1 text-sm leading-relaxed text-slate-100">
                {dialogue.text}
              </p>
            </div>
            <div className="flex shrink-0 flex-col gap-1.5">
              {dialogue.npc.toLowerCase().includes('roshi') && (
                <button
                  type="button"
                  onClick={() => {
                    setDialogue(null);
                    setActiveModal('master');
                  }}
                  className="rounded-lg bg-yellow-400 px-3 py-1.5 font-display text-xs font-bold text-slate-950 hover:bg-yellow-300"
                >
                  Libros de Habilidad
                </button>
              )}
              {dialogue.npc.toLowerCase().includes('patriarca') && (
                <button
                  type="button"
                  onClick={() => {
                    setDialogue(null);
                    setActiveModal('gran_patriarca');
                  }}
                  className="rounded-lg bg-purple-400 px-3 py-1.5 font-display text-xs font-bold text-slate-950 hover:bg-purple-300"
                >
                  Despertar Límite
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setDialogue(null);
                  setMapViaSpaceship(false);
                  setMapInitialTab('quests');
                  setActiveModal('map');
                }}
                className="rounded-lg bg-sky-400 px-3 py-1.5 font-display text-xs font-bold text-slate-950 hover:bg-sky-300"
              >
                Ver Misiones
              </button>
              <button
                type="button"
                onClick={() => {
                  setDialogue(null);
                  setActiveModal('shop');
                }}
                className="rounded-lg bg-emerald-500 px-3 py-1.5 font-display text-xs font-bold text-slate-950 hover:bg-emerald-400"
              >
                Abrir Tienda
              </button>
              <button
                type="button"
                onClick={() => setDialogue(null)}
                className="rounded-lg bg-amber-500 px-3 py-1.5 font-display text-xs font-bold text-slate-950 hover:bg-amber-400"
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      {activeModal === 'stats' && player && (
        <CharacterModal
          player={player}
          onUpgrade={(stat: StatKey) => void engineRef.current?.upgradeStat(stat)}
          onClose={() => setActiveModal('none')}
        />
      )}

      {(activeModal === 'bag' || activeModal === 'shop' || activeModal === 'gem_shop') && player && (
        <InventoryShopModal
          player={player}
          initialTab={
            activeModal === 'gem_shop' ? 'gems' : activeModal === 'shop' ? 'shop' : 'bag'
          }
          allowGemShop={activeModal === 'gem_shop'}
          onUseConsumable={(kind) => void engineRef.current?.useItem(kind)}
          onToggleEquip={(itemId: ItemId) => void engineRef.current?.toggleEquipItem(itemId)}
          onBuy={(itemId: ItemId) => void engineRef.current?.buyShopItem(itemId)}
          onBuyGemOffer={async (offerId: string) =>
            (await engineRef.current?.buyGemShopItem(offerId)) ?? { ok: false }
          }
          onBuyAmulet={async (amuletId: AmuletId, durationKey: AmuletDurationKey) =>
            (await engineRef.current?.buyAmulet(amuletId, durationKey)) ?? { ok: false }
          }
          onOpenUranaiBaba={() => setActiveModal('uranai_baba')}
          onPlayerSync={(p) => engineRef.current?.applyPlayerState(p)}
          onToast={(text, tone = 'info') => setToast({ id: Date.now(), text, tone })}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'map' && player && (
        <ZoneMapModal
          player={player}
          viaSpaceship={mapViaSpaceship}
          initialTab={mapInitialTab}
          onTravelSubZone={(subZoneId) => void engineRef.current?.travelSubZone(subZoneId)}
          onAcceptBounty={async (bountyId) =>
            (await engineRef.current?.acceptBounty(bountyId)) ?? { ok: false }
          }
          onCompleteBounty={async (bountyId) =>
            (await engineRef.current?.completeBounty(bountyId)) ?? { ok: false }
          }
          onClose={() => {
            setMapViaSpaceship(false);
            setActiveModal('none');
          }}
        />
      )}

      {activeModal === 'wish' && player && (
        <ShenlongWishModal
          player={player}
          onSelectWish={(wishId: WishId, wishIds?: WishId[]) => {
            void engineRef.current?.grantWish(wishId, wishIds).then((ok) => {
              if (ok) setActiveModal('none');
            });
          }}
          onToggleAura={async () => {
            await handleServerAction('/api/shenlong/toggle-aura', { playerId: player.id });
          }}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'senzu_plant' && player && (
        <SenzuPlantModal
          player={player}
          onHarvest={async () =>
            (await engineRef.current?.harvestSenzuPlant()) ?? { ok: false }
          }
          onUpgrade={async () =>
            (await engineRef.current?.upgradeSenzuLevel()) ?? { ok: false }
          }
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'master' && player && (
        <MasterBooksModal
          player={player}
          overrideMaster={overrideMaster}
          onChallengePopo={async () => (await engineRef.current?.challengeMrPopo()) ?? false}
          onOpenGemShop={() => {
            setOverrideMaster(null);
            setActiveModal('gem_shop');
          }}
          onPlayerSync={(p) => engineRef.current?.applyPlayerState(p)}
          onToast={(text, tone = 'info') => setToast({ id: Date.now(), text, tone })}
          onClose={() => {
            setOverrideMaster(null);
            setActiveModal('none');
          }}
        />
      )}

      {activeModal === 'gran_patriarca' && player && (
        <GranPatriarcaModal
          player={player}
          onUnlockLimit={async () =>
            (await engineRef.current?.unlockPowerLimit()) ?? { ok: false }
          }
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'disciple' && player && (
        <DiscipleModal
          player={player}
          onAction={handleServerAction}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'social' && player && (
        <SocialHubModal
          player={player}
          initialTab={socialTab}
          onPlayerSync={(p) => engineRef.current?.applyPlayerState(p)}
          onToast={(text, tone = 'info') => setToast({ id: Date.now(), text, tone })}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'activities' && player && (
        <ActivitiesModal
          player={player}
          onPlayerSync={(p) => engineRef.current?.applyPlayerState(p)}
          onEnterExcursion={async () => (await engineRef.current?.enterExcursion()) ?? false}
          onEnterRedRibbonRaid={async () => (await engineRef.current?.enterRedRibbonRaid()) ?? false}
          onToast={(text, tone = 'info') => setToast({ id: Date.now(), text, tone })}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'uranai_baba' && player && (
        <UranaiBabaModal
          player={player}
          onUpgradeStar={async (itemId: ItemId) =>
            (await engineRef.current?.upgradeEquipmentStar(itemId)) ?? { ok: false }
          }
          onPlayerSync={(p) => engineRef.current?.applyPlayerState(p)}
          onToast={(text, tone = 'info') => setToast({ id: Date.now(), text, tone })}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'karin_tower' && player && (
        <TowerAscentModal
          player={player}
          currentDeck={towerDeck}
          onAscendKarin={() => engineRef.current?.ascendTowerDeck('karin')}
          onAscendKami={() => engineRef.current?.ascendTowerDeck('kami')}
          onEnterTimeChamber={async () => {
            setTimeChamberTotals({ pl: 0, potential: 0, zeni: 0, drops: 0 });
            await engineRef.current?.enterTimeChamber();
          }}
          onTravelKaiosama={async () => {
            await engineRef.current?.travelSubZone('planeta_kaiosama', true);
          }}
          onDescendGround={() => engineRef.current?.ascendTowerDeck('ground')}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'trunks_raid' && player && (
        <TrunksRaidModal
          player={player}
          onEnterRaid={async (difficulty) =>
            (await engineRef.current?.enterFutureRaid(difficulty)) ?? false
          }
          onClose={() => setActiveModal('none')}
        />
      )}

      {raidSummary && player && (
        <RaidSummaryModal
          summary={raidSummary}
          stillInsideRaid={player.zoneId === 'raid_futuro'}
          onReturnNow={() => void engineRef.current?.leaveExcursion()}
          onClose={() => setRaidSummary(null)}
        />
      )}

      {activeModal === 'settings' && (
        <SettingsModal
          settings={settings}
          muted={muted}
          mobileMode={mobileMode}
          onChange={setSettings}
          onToggleMute={handleToggleMute}
          onToggleMobileMode={handleToggleMobileMode}
          accountUsername={account?.profile?.username}
          onSignOut={mode === 'playing' ? () => void handleSignOut() : undefined}
          onClose={() => setActiveModal('none')}
        />
      )}

      {mode === 'playing' && player?.zoneId === 'habitacion_tiempo' && (
        <div className="fixed left-1/2 top-20 z-20 flex -translate-x-1/2 flex-wrap items-center justify-center gap-2 rounded-full border border-cyan-300/60 bg-slate-950/88 px-4 py-1.5 text-xs shadow-lg backdrop-blur">
          <span className="font-display font-bold text-cyan-200">
            Habitación del Tiempo · AFK
          </span>
          <span className="font-mono-num text-emerald-300">+{timeChamberTotals.pl.toLocaleString('es-ES')} PL</span>
          <span className="font-mono-num text-sky-300">+{timeChamberTotals.potential} PT</span>
          <span className="font-mono-num text-amber-300">+{timeChamberTotals.zeni.toLocaleString('es-ES')} Z</span>
          {timeChamberTotals.drops > 0 && (
            <span className="font-mono-num text-fuchsia-300">★{timeChamberTotals.drops}</span>
          )}
          <button
            type="button"
            onClick={() => void engineRef.current?.exitTimeChamber()}
            className="rounded-full bg-cyan-400 px-2.5 py-0.5 font-display text-[11px] font-bold text-slate-950 hover:brightness-110"
          >
            Salir al Palacio
          </button>
        </div>
      )}

      {mode === 'playing' && towerDeck !== 'ground' && player?.currentSubZoneId === 'torre_karin' && (
        <div className="fixed left-1/2 top-20 z-20 flex -translate-x-1/2 items-center gap-2 rounded-full border border-sky-300/45 bg-slate-950/85 px-4 py-1.5 text-xs shadow-lg backdrop-blur">
          <span className="font-display font-bold text-sky-200">
            {towerDeck === 'kami' ? 'Palacio de Kamisama' : 'Santuario de Karin'}
          </span>
          <button
            type="button"
            onClick={() => setActiveModal('karin_tower')}
            className="rounded-full bg-amber-400/90 px-2.5 py-0.5 font-display text-[11px] font-bold text-slate-950 hover:brightness-110"
          >
            Subir / Bajar
          </button>
        </div>
      )}

      {/* Defeated Respawn Overlay */}
      {(defeated || player?.isDead) && (() => {
        const respawnRemSec = Math.max(
          0,
          Math.ceil(((player?.respawnAt ?? 0) - deathNow) / 1000),
        );
        return (
          <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4">
            <div className="w-full max-w-[400px] rounded-2xl hud-surface-strong p-6 text-center shadow-2xl">
              <h2 className="font-display text-2xl font-bold text-red-400">
                Has caído en combate
              </h2>
              <p className="mt-2 text-sm text-slate-300">
                Revivirás automáticamente en <span className="font-semibold text-emerald-300">Aldea Aru</span> (aldea de principiantes) con tu energía restaurada.
              </p>
              <div className="mt-4 rounded-xl border border-red-400/35 bg-slate-950/75 py-3">
                <div className="text-[11px] uppercase tracking-wider text-slate-400">
                  Tiempo de resurrección
                </div>
                <div className="font-mono-num mt-1 text-3xl font-bold text-amber-300">
                  {respawnRemSec}s
                </div>
              </div>
              <button
                type="button"
                disabled={respawnRemSec > 0}
                onClick={() => void engineRef.current?.respawn()}
                className="mt-5 w-full rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 py-2.5 font-display text-sm font-bold text-slate-950 hover:brightness-110 disabled:cursor-not-allowed disabled:from-slate-700 disabled:to-slate-800 disabled:text-slate-400"
              >
                {respawnRemSec > 0
                  ? `Revivir en Aldea Aru (${respawnRemSec}s)`
                  : 'Revivir en Aldea Aru'}
              </button>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
