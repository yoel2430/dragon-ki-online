import { useEffect, useRef, useState } from 'react';
import { ActivitiesModal } from './components/ActivitiesModal.tsx';
import { CharacterModal } from './components/CharacterModal.tsx';
import { DiscipleModal } from './components/DiscipleModal.tsx';
import { GameHud } from './components/GameHud.tsx';
import { GranPatriarcaModal } from './components/GranPatriarcaModal.tsx';
import { InventoryShopModal } from './components/InventoryShopModal.tsx';
import { ShenlongWishModal } from './components/ShenlongWishModal.tsx';
import { SocialHubModal } from './components/SocialHubModal.tsx';
import { TitleScreen } from './components/TitleScreen.tsx';
import { ZoneMapModal } from './components/ZoneMapModal.tsx';
import { soundEngine } from './game/audio.ts';
import {
  DragonBallEngine,
  type FloatingText,
  type NearbyPrompt,
} from './game/DragonBallEngine.ts';
import type {
  AmuletDurationKey,
  AmuletId,
  AppearanceConfig,
  ItemId,
  MobState,
  PlayerState,
  RaceId,
  SaveSlotId,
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
  const [defeated, setDefeated] = useState(false);
  const [deathNow, setDeathNow] = useState(() => Date.now());

  useEffect(() => {
    if (!defeated && !player?.isDead) return;
    setDeathNow(Date.now());
    const t = window.setInterval(() => setDeathNow(Date.now()), 500);
    return () => window.clearInterval(t);
  }, [defeated, player?.isDead]);

  const [activeModal, setActiveModal] = useState<
    'none' | 'stats' | 'bag' | 'shop' | 'map' | 'wish' | 'disciple' | 'social' | 'activities' | 'gran_patriarca'
  >('none');
  const [dialogue, setDialogue] = useState<{ npc: string; text: string } | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [announcement, setAnnouncement] = useState<AnnouncementMessage | null>(null);
  const [zoneTransition, setZoneTransition] = useState<string | null>(null);
  const [worldEvent, setWorldEvent] = useState<WorldEventState | null>(null);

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
      onOpenMap: () => setActiveModal('map'),
      onOpenWish: () => setActiveModal('wish'),
      onOpenGranPatriarca: () => setActiveModal('gran_patriarca'),
      onZoneTransition: (zoneName) => setZoneTransition(zoneName),
      onWorldEvent: (ev) => setWorldEvent(ev),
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

  const handleSelectRace = (race: RaceId) => {
    setSelectedRace(race);
    engineRef.current?.setPreviewRace(race, appearance);
  };

  const handleChangeAppearance = (next: AppearanceConfig) => {
    setAppearance(next);
    engineRef.current?.setPreviewAppearance(next);
  };

  const handleStart = async (
    name: string,
    race: RaceId,
    slotId: SaveSlotId,
    appCfg: AppearanceConfig,
  ) => {
    setStarting(true);
    const ok = await engineRef.current?.startSession(name, race, slotId, appCfg);
    setStarting(false);
    if (ok) {
      setMode('playing');
    }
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

  const handleInteractPrompt = () => {
    if (!nearbyPrompt) return;
    if (nearbyPrompt.kind === 'dragonball' && nearbyPrompt.ballId) {
      void engineRef.current?.collectDragonBall(nearbyPrompt.ballId);
    } else if (nearbyPrompt.kind === 'altar') {
      setActiveModal('wish');
    } else if (nearbyPrompt.kind === 'spaceship') {
      setActiveModal('map');
    } else if (nearbyPrompt.kind === 'npc') {
      void engineRef.current?.interactNpc();
    } else if (nearbyPrompt.kind === 'portal' && nearbyPrompt.zoneId) {
      void engineRef.current?.travelZone(nearbyPrompt.zoneId);
    }
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#0b101b]">
      {/* Isolated WebGL mount container */}
      <div ref={canvasMountRef} className="absolute inset-0 h-full w-full" />

      {mode === 'title' && (
        <TitleScreen
          selectedRace={selectedRace}
          appearance={appearance}
          onSelectRace={handleSelectRace}
          onChangeAppearance={handleChangeAppearance}
          onStart={(name, race, slotId, appCfg) => void handleStart(name, race, slotId, appCfg)}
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
          onToggleMute={handleToggleMute}
          onOpenStats={() => setActiveModal(activeModal === 'stats' ? 'none' : 'stats')}
          onOpenBag={() => setActiveModal(activeModal === 'bag' ? 'none' : 'bag')}
          onOpenShop={() => setActiveModal(activeModal === 'shop' ? 'none' : 'shop')}
          onOpenMap={() => setActiveModal(activeModal === 'map' ? 'none' : 'map')}
          onOpenWish={() => setActiveModal(activeModal === 'wish' ? 'none' : 'wish')}
          onOpenDisciple={() => setActiveModal(activeModal === 'disciple' ? 'none' : 'disciple')}
          onOpenSocial={() => setActiveModal(activeModal === 'social' ? 'none' : 'social')}
          onOpenAdventures={() => setActiveModal(activeModal === 'activities' ? 'none' : 'activities')}
          onMelee={() => void engineRef.current?.triggerMelee()}
          onKiBlast={() => void engineRef.current?.triggerKiBlast()}
          onChargeStart={() => engineRef.current?.setCharging(true)}
          onChargeEnd={() => engineRef.current?.setCharging(false)}
          onToggleFlight={() => engineRef.current?.toggleFlight()}
          onSkill={(slot: SkillSlot) => void engineRef.current?.triggerSkill(slot)}
          onUseSenzu={() => void engineRef.current?.useItem('use_senzu')}
          onInteractPrompt={handleInteractPrompt}
          onLeaveExcursion={() => void engineRef.current?.leaveExcursion()}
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

      {(activeModal === 'bag' || activeModal === 'shop') && player && (
        <InventoryShopModal
          player={player}
          initialTab={activeModal === 'shop' ? 'shop' : 'bag'}
          onUseConsumable={(kind) => void engineRef.current?.useItem(kind)}
          onToggleEquip={(itemId: ItemId) => void engineRef.current?.toggleEquipItem(itemId)}
          onBuy={(itemId: ItemId) => void engineRef.current?.buyShopItem(itemId)}
          onBuyGemOffer={async (offerId: string) =>
            (await engineRef.current?.buyGemShopItem(offerId)) ?? { ok: false }
          }
          onUpgradeStar={async (itemId: ItemId) =>
            (await engineRef.current?.upgradeEquipmentStar(itemId)) ?? { ok: false }
          }
          onBuyAmulet={async (amuletId: AmuletId, durationKey: AmuletDurationKey) =>
            (await engineRef.current?.buyAmulet(amuletId, durationKey)) ?? { ok: false }
          }
          onUpgradeSenzu={async () =>
            (await engineRef.current?.upgradeSenzuLevel()) ?? { ok: false }
          }
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'map' && player && (
        <ZoneMapModal
          player={player}
          onTravelSubZone={(subZoneId) => void engineRef.current?.travelSubZone(subZoneId)}
          onCompleteStoryQuest={async () =>
            (await engineRef.current?.completeStoryQuest()) ?? { ok: false }
          }
          onCompleteBounty={async (bountyId) =>
            (await engineRef.current?.completeBounty(bountyId)) ?? { ok: false }
          }
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'wish' && player && (
        <ShenlongWishModal
          player={player}
          onSelectWish={(wishId: WishId) => {
            void engineRef.current?.grantWish(wishId).then((ok) => {
              if (ok) setActiveModal('none');
            });
          }}
          onClose={() => setActiveModal('none')}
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
