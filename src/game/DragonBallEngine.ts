import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  clamp,
  distance3D,
  formatPowerLevel,
} from '../shared/combatMath.ts';
import {
  ARU_SENZU_PLANT_POS,
  COMBAT_CONSTANTS,
  KAMI_DECK_HEIGHT,
  KAMI_DECK_WALK_RADIUS,
  KARIN_DECK_HEIGHT,
  KARIN_DECK_WALK_RADIUS,
  KARIN_TOWER_NPC_POS,
  KARIN_TOWER_POS,
  QUEST_CHAIN,
  RACE_CONFIGS,
  TRUNKS_FUTURE_POS,
  TRUNKS_PORTAL_POS,
  UNIQUE_TRANSFORM_CONFIGS,
  URANAI_BABA_POS,
  ZONES,
  getGroundHeight,
  syncSenzuPlantState,
} from '../shared/gameConfig.ts';
import {
  MAIN_QUEST_CHAIN_26,
  SUB_ZONE_MAP,
  getStoryQuestRequirement,
} from '../shared/worldExpansion.ts';
import { DEFAULT_KEYBINDS, DEFAULT_SETTINGS, type GameSettings } from '../shared/settings.ts';
import {
  calcSkillKiCost,
  getNroSkillBySlot,
  getPlayerSkillLevel,
} from '../shared/nroSkills.ts';
import type {
  AmuletDurationKey,
  AmuletId,
  AppearanceConfig,
  ChatChannel,
  ChatMessage,
  CombatActionResponse,
  DamageEvent,
  DangerZoneEvent,
  ItemId,
  LootDrop,
  MobState,
  PlayerState,
  RaceId,
  RaidDifficultyId,
  RaidRunSummary,
  RemotePlayerSnapshot,
  SaveSlotId,
  SaveSlotSummary,
  SkillSlot,
  StatKey,
  Vec3,
  WishId,
  WorldDragonBall,
  WsServerMessage,
  ZoneId,
  ZonePortal,
} from '../shared/types.ts';
import { soundEngine } from './audio.ts';
import {
  applyAppearanceToRig,
  buildFighterRig,
  buildFutureRaidPortalRig,
  buildLootMesh,
  buildMobRig,
  buildNpcRig,
  buildPortalRig,
  type FighterRig,
  type FusionVisualState,
  type MobRig,
  type NpcRigResult,
} from './models.ts';
import {
  buildShenlongRig,
  disposeShenlongRig,
  updateShenlongRig,
  type ShenlongRig,
} from './shenlongRig.ts';
import { buildSenzuPlantRig, type SenzuPlantRig } from './senzuPlantRig.ts';
import { createNameplateSprite } from './textures.ts';
import { CombatVfxSystem } from './vfxSystem.ts';
import { buildZoneWorld, type BuiltWorld } from './worldBuilder.ts';

export interface FloatingText {
  id: number;
  text: string;
  sub?: string;
  x: number;
  y: number;
  color: string;
  isCrit: boolean;
  life: number;
}

export interface NearbyPrompt {
  kind:
    | 'npc'
    | 'portal'
    | 'spaceship'
    | 'altar'
    | 'senzu_plant'
    | 'dragonball'
    | 'adventure_npc'
    | 'uranai_baba'
    | 'trunks_raid'
    | 'karin_tower'
    | 'master_override'
    | 'time_chamber_enter'
    | 'time_chamber_exit';
  label: string;
  zoneId?: ZoneId;
  subZoneId?: string;
  ballId?: string;
  masterInfo?: { name: string; title: string; zoneName: string };
}

export interface HudCallbacks {
  onPlayerUpdate: (player: PlayerState) => void;
  onTargetUpdate: (mob: MobState | null) => void;
  onToast: (message: string, tone?: 'info' | 'success' | 'warn') => void;
  onAnnouncement: (message: string, tone: 'boss' | 'dragon' | 'info') => void;
  onDialogue: (npcName: string, message: string, completed?: boolean) => void;
  onFloatingTexts: (texts: FloatingText[]) => void;
  onNearbyPrompt: (prompt: NearbyPrompt | null) => void;
  onOnlineCount: (count: number) => void;
  onDefeated: (defeated: boolean) => void;
  onToggleInventory: () => void;
  onOpenMap: () => void;
  onOpenWish: () => void;
  onOpenSenzuPlant?: () => void;
  onOpenGranPatriarca?: () => void;
  onOpenClan?: () => void;
  onOpenMaster?: (override?: { name: string; title: string; zoneName: string } | null) => void;
  onOpenAdventures?: () => void;
  onOpenUranaiBaba?: () => void;
  onOpenTrunksRaid?: () => void;
  onRaidSummary?: (summary: RaidRunSummary) => void;
  onOpenKarinTower?: () => void;
  onTowerDeckChange?: (deck: 'ground' | 'karin' | 'kami') => void;
  onTimeChamberReward?: (ev: { pl: number; potential: number; zeni: number; rareDropText?: string }) => void;
  onSelectRemotePlayer?: (snap: RemotePlayerSnapshot, screenX: number, screenY: number) => void;
  onRadarBalls?: (dots: Array<{ dx: number; dz: number; star: number }>) => void;
  onObjectiveGuide?: (guide: ObjectiveGuide | null) => void;
  onZoneTransition: (zoneName: string | null) => void;
  onWorldEvent?: (event: import('../shared/types.ts').WorldEventState | null) => void;
  onCastLock?: (state: { name: string; color: string; pct: number; remainingSec: number } | null) => void;
  onChatMessage?: (msg: ChatMessage) => void;
  onChatHistory?: (msgs: ChatMessage[]) => void;
}

export interface ObjectiveGuide {
  /** Angle in degrees relative to camera forward: 0 = up, 90 = right, -90 = left, 180 = down */
  angleDeg: number;
  distanceM: number;
  label: string;
  progressText: string;
  kind: 'boss' | 'mob' | 'portal' | 'spaceship' | 'npc';
}

interface RemotePlayerEntry {
  rig: FighterRig;
  targetPos: THREE.Vector3;
  targetRot: number;
  snap: RemotePlayerSnapshot;
  visualKey: string;
  plate: THREE.Sprite | null;
  plateKey: string;
  shieldMesh: THREE.Mesh | null;
  shenlongOrbitGroup: THREE.Group | null;
  savedGiColor: number | null;
  savedAccentColor: number | null;
  isMoving: boolean;
  moveHoldTimer: number;
  actionTimer: number;
  actionMax: number;
  actionKind: 'melee' | 'ki_blast' | 'skill';
  actionCategory: string;
  actionVfx: string;
  actionColor: string;
  actionComboStep: number;
  speechSprite: THREE.Sprite | null;
  speechUntil: number;
}

interface ActiveProjectile {
  mesh: THREE.Mesh;
  start: THREE.Vector3;
  end: THREE.Vector3;
  progress: number;
  duration: number;
}

interface ActiveBeam {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
}

interface ActiveBurst {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _camDesired = new THREE.Vector3();

export class DragonBallEngine {
  private container: HTMLElement;
  private cb: HudCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private frameId = 0;
  private destroyed = false;
  private mode: 'title' | 'playing' = 'title';

  // Lights
  private keyLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;

  // World
  private currentWorld: BuiltWorld | null = null;
  private currentZoneId: ZoneId = 'pueblo_aru';
  private npcRig: NpcRigResult | null = null;
  private adventureNpcRig: NpcRigResult | null = null;
  private adventureNpcPos: Vec3 | null = null;
  private uranaiBabaRig: NpcRigResult | null = null;
  private trunksRig: NpcRigResult | null = null;
  private trunksPortalRig: ReturnType<typeof buildFutureRaidPortalRig> | null = null;
  private karinTowerNpcRig: NpcRigResult | null = null;
  private karinMasterRig: NpcRigResult | null = null;
  private kamiMasterRig: NpcRigResult | null = null;
  private kaioMasterRig: NpcRigResult | null = null;
  private elevatedDeck: 'ground' | 'karin' | 'kami' = 'ground';
  private portalRigs: Array<{ portal: ZonePortal; group: THREE.Group; disc: THREE.Mesh }> = [];
  private mobRigs = new Map<string, { rig: MobRig; state: MobState }>();
  private lootMeshes = new Map<string, { group: THREE.Group; data: LootDrop }>();
  private dragonBallMeshes = new Map<string, { group: THREE.Group; data: WorldDragonBall }>();
  private dangerZoneMeshes: Array<{ mesh: THREE.Mesh; ring: THREE.Mesh; data: DangerZoneEvent; createdAt: number }> = [];
  private shenlongRig: ShenlongRig | null = null;
  private senzuPlantRig: SenzuPlantRig | null = null;
  private remotePlayers = new Map<string, RemotePlayerEntry>();
  private localSpeechSprite: THREE.Sprite | null = null;
  private localSpeechUntil = 0;

  // Player & Discípulo (Fase 11 & 12)
  private playerState: PlayerState | null = null;
  private playerRig: FighterRig;
  private discipleRig: FighterRig | null = null;
  private discipleRaceBuilt: RaceId | null = null;
  private disciplePlateName = '';
  private disciplePlate: THREE.Sprite | null = null;
  private previewRace: RaceId = 'saiyan';
  private previewAppearance: AppearanceConfig = { skinIndex: 0, hairColorIndex: 0, outfitIndex: 0 };
  private activeSlotId: SaveSlotId = 'Slot1';
  private velY = 0;
  private jumpCount = 0;
  private isGrounded = true;
  private cameraYaw = 0;
  private cameraPitch = 0.28;
  private isDraggingCamera = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private pointerDownX = 0;
  private pointerDownY = 0;
  private raycaster = new THREE.Raycaster();
  private lockedMobId: string | null = null;

  // Juice & VFX
  private hitstopTimer = 0;
  private shakeIntensity = 0;
  private fovKick = 0;
  private attackAnimTimer = 0;
  private attackAnimMax = 0.24;
  private attackComboVis = 0;
  private meleeComboQueueStep = 0;
  private meleeComboStepTimer = 0;
  private kiBlastAnimTimer = 0;
  private kiBlastAnimMax = 0.38;
  private kiBlastHand = 0;
  private chargePulseTimer = 0;
  private localMeleeReadyAt = 0;
  private localKiBlastReadyAt = 0;
  private localChargeReadyAt = 0;
  private localFlightReadyAt = 0;
  private mobAnimStates = new Map<
    string,
    { timer: number; maxTimer: number; kind: 'melee' | 'ki_blast' | 'skill'; targetPos: THREE.Vector3 }
  >();
  private discipleAttackTimer = 0;
  private discipleAttackMax = 0.28;
  private discipleAnimKind: 'melee' | 'ki_blast' | 'beam' | 'heal' | 'skill' = 'melee';
  private discipleComboVis = 0;
  private discipleAuraTimer = 0;
  private discipleAfterimageTimer = 0;
  private discipleAttackTarget = new THREE.Vector3();
  private discipleHasAttackTarget = false;
  private skillLockTimer = 0;
  private skillLockMax = 0.5;
  private skillLockCategory = '';
  private skillLockVfx = '';
  private skillLockName = '';
  private skillLockColor = '#38bdf8';
  private pendingSkillCast: {
    slot: SkillSlot;
    targetMobId?: string;
    aimDir: Vec3;
    releaseAtProgress: number;
    released: boolean;
    category: string;
  } | null = null;
  private lastCastPush = 0;
  private elapsed = 0;
  private lastTime = 0;
  private vfx: CombatVfxSystem;
  private projectiles: ActiveProjectile[] = [];
  private beams: ActiveBeam[] = [];
  private bursts: ActiveBurst[] = [];
  private floatingRaw: Array<FloatingText & { worldPos: THREE.Vector3; vy: number }> = [];
  private floatingIdCounter = 1;
  private solarDome: THREE.Mesh | null = null;
  private solarDomeLife = 0;
  private shieldMesh: THREE.Mesh | null = null;
  private shenlongOrbitGroup: THREE.Group | null = null;
  private summonedPetMesh: THREE.Group | null = null;
  private lastRadarPush = 0;
  private lastGuidePush = 0;
  private savedGiColor: number | null = null;
  private savedAccentColor: number | null = null;

  // Input state (separated continuous held vs edge)
  private held = new Set<string>();
  private virtualMove = { x: 0, y: 0 };
  private virtualAscend = false;
  private virtualDescend = false;
  private settings: GameSettings = { ...DEFAULT_SETTINGS, keybinds: { ...DEFAULT_KEYBINDS } };
  private ws: WebSocket | null = null;
  private wsReconnectTimer: number | null = null;
  private lastMoveSend = 0;
  private lastChargeSend = 0;
  private lastPickupAttempt = new Map<string, number>();
  private lastHudPush = 0;
  private nearbyPromptKey = '';
  private defeatNotified = false;
  private isChargingLocal = false;

  constructor(container: HTMLElement, cb: HudCallbacks) {
    this.container = container;
    this.cb = cb;

    this.isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.96;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    // Moderate studio reflection so outdoor shadows remain crisp and character colors stay rich
    this.scene.environmentIntensity = 0.34;
    pmrem.dispose();

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(58, w / h, 0.2, 420);

    // Balanced 3-Point Outdoor Lighting Rig (natural contrast, clear character readability)
    this.hemiLight = new THREE.HemisphereLight('#9ec5f0', '#48593a', 0.56);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight('#fff1d6', 1.55);
    this.keyLight.position.set(26, 42, 24);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.left = -30;
    this.keyLight.shadow.camera.right = 30;
    this.keyLight.shadow.camera.top = 30;
    this.keyLight.shadow.camera.bottom = -30;
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 115;
    this.keyLight.shadow.bias = -0.00045;
    this.keyLight.shadow.normalBias = 0.035;
    this.keyLight.shadow.radius = 2.4;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    this.rimLight = new THREE.DirectionalLight('#b4d4f4', 0.48);
    this.rimLight.position.set(-22, 16, -28);
    this.scene.add(this.rimLight);

    // VFX System
    this.vfx = new CombatVfxSystem(this.scene);

    // Initial hero rig for live Title Screen showcase
    this.playerRig = buildFighterRig(this.previewRace);
    this.scene.add(this.playerRig.group);
    this.loadZoneVisuals('pueblo_aru');
    this.playerRig.group.position.set(0, getGroundHeight(0, 14, 'pueblo_aru'), 14);
    this.playerRig.group.rotation.y = Math.PI;

    this.bindEvents();
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.lastTime = performance.now();
    this.tick();
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    const el = this.renderer.domElement;
    el.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    el.addEventListener('contextmenu', this.onContextMenu);
  }

  private unbindEvents(): void {
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    const el = this.renderer.domElement;
    el.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    el.removeEventListener('contextmenu', this.onContextMenu);
  }

  private onResize = (): void => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private onBlur = (): void => {
    this.held.clear();
    this.virtualMove.x = 0;
    this.virtualMove.y = 0;
    this.virtualAscend = false;
    this.virtualDescend = false;
    if (this.isChargingLocal) {
      this.setCharging(false);
    }
  };

  private onContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private onPointerDown = (e: PointerEvent): void => {
    if (this.mode !== 'playing') return;
    if (e.button === 0) {
      // Orbit drag starts only if holding drag; quick click checks remote players
      this.isDraggingCamera = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.pointerDownX = e.clientX;
      this.pointerDownY = e.clientY;
    } else if (e.button === 2) {
      void this.triggerKiBlast();
    }
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (!this.isDraggingCamera || this.mode !== 'playing') return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    const sens = this.settings.cameraSensitivity;
    const invY = this.settings.invertCameraY ? -1 : 1;
    this.cameraYaw -= dx * 0.0065 * sens;
    this.cameraPitch = clamp(this.cameraPitch + dy * 0.005 * sens * invY, 0.08, 0.95);
  };

  private onPointerUp = (e: PointerEvent): void => {
    if (e.button === 0) {
      this.isDraggingCamera = false;
      if (this.mode === 'playing' && this.cb.onSelectRemotePlayer) {
        const moveDist = Math.hypot(e.clientX - this.pointerDownX, e.clientY - this.pointerDownY);
        if (moveDist < 7 && this.remotePlayers.size > 0) {
          const rect = this.renderer.domElement.getBoundingClientRect();
          const ndc = new THREE.Vector2(
            ((e.clientX - rect.left) / rect.width) * 2 - 1,
            -((e.clientY - rect.top) / rect.height) * 2 + 1,
          );
          this.raycaster.setFromCamera(ndc, this.camera);
          const entries = [...this.remotePlayers.values()];
          const targets = entries.map((r) => r.rig.group);
          const hits = this.raycaster.intersectObjects(targets, true);
          if (hits.length > 0) {
            let obj: THREE.Object3D | null = hits[0].object;
            while (obj) {
              const found = entries.find((r) => r.rig.group === obj);
              if (found) {
                this.cb.onSelectRemotePlayer(found.snap, e.clientX, e.clientY);
                break;
              }
              obj = obj.parent;
            }
          }
        }
      }
    }
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    const el = e.target as HTMLElement | null;
    const tag = el?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el?.isContentEditable) return;

    const code = e.code;
    const wasHeld = this.held.has(code);
    this.held.add(code);

    if (this.mode !== 'playing' || !this.playerState) return;

    if (!wasHeld) {
      const kb = this.settings.keybinds;
      if (code === kb.jump) {
        e.preventDefault();
        this.handleJumpOrFlyUp();
      } else if (code === kb.flight) {
        this.toggleFlight();
      } else if (code === kb.melee) {
        void this.triggerMelee();
      } else if (code === kb.kiBlast) {
        void this.triggerKiBlast();
      } else if (code === kb.interact) {
        this.handleInteractOrDash();
      } else if (code === kb.dash || code === 'ShiftRight') {
        this.triggerDash();
      } else if (code === kb.cycleTarget) {
        e.preventDefault();
        this.cycleTarget();
      } else if (code === 'Digit1') {
        void this.triggerSkill(1);
      } else if (code === 'Digit2') {
        void this.triggerSkill(2);
      } else if (code === 'Digit3') {
        void this.triggerSkill(3);
      } else if (code === 'Digit4') {
        void this.triggerSkill(4);
      } else if (code === 'Digit5') {
        void this.triggerSkill(5);
      } else if (code === 'Digit6') {
        void this.triggerSkill(6);
      } else if (code === 'Digit7') {
        void this.triggerSkill(7);
      } else if (code === 'Digit8') {
        void this.triggerSkill(8);
      } else if (code === 'Digit9') {
        void this.triggerSkill(9);
      } else if (code === kb.clan) {
        this.cb.onOpenClan?.();
      } else if (code === kb.senzu) {
        void this.useItem('use_senzu');
      } else if (code === kb.inventory) {
        this.cb.onToggleInventory();
      } else if (code === kb.charge) {
        this.setCharging(true);
      } else if (code === 'KeyT' && this.playerState?.uniqueTransformUnlocked) {
        void this.toggleUniqueTransform();
      }
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.held.delete(e.code);
    if (e.code === this.settings.keybinds.charge && this.isChargingLocal) {
      this.setCharging(false);
    }
  };

  applySettings(next: GameSettings): void {
    this.settings = { ...next, keybinds: { ...next.keybinds } };
    soundEngine.setVolumes({
      master: next.masterVolume,
      music: next.musicVolume,
      sfx: next.sfxVolume,
    });
    if (!next.showSpeechBubbles) {
      if (this.localSpeechSprite) {
        this.playerRig.group.remove(this.localSpeechSprite);
        this.disposeSprite(this.localSpeechSprite);
        this.localSpeechSprite = null;
      }
      for (const rem of this.remotePlayers.values()) {
        if (rem.speechSprite) {
          rem.rig.group.remove(rem.speechSprite);
          this.disposeSprite(rem.speechSprite);
          rem.speechSprite = null;
        }
      }
    }
    this.camera.fov = next.cameraFov;
    this.camera.updateProjectionMatrix();
  }

  setPreviewRace(race: RaceId, appearance?: AppearanceConfig): void {
    this.previewRace = race;
    if (appearance) this.previewAppearance = { ...appearance };
    if (this.mode === 'title') {
      const pos = this.playerRig.group.position.clone();
      const rot = this.playerRig.group.rotation.y;
      this.scene.remove(this.playerRig.group);
      this.playerRig = buildFighterRig(race, this.previewAppearance);
      this.playerRig.group.position.copy(pos);
      this.playerRig.group.rotation.y = rot;
      this.scene.add(this.playerRig.group);
    }
  }

  setPreviewAppearance(appearance: AppearanceConfig): void {
    this.previewAppearance = { ...appearance };
    if (this.mode === 'title') {
      applyAppearanceToRig(this.playerRig, this.previewRace, this.previewAppearance);
    }
  }

  static listSaveSlots(): SaveSlotSummary[] {
    const slotIds: SaveSlotId[] = ['Slot1', 'Slot2', 'Slot3'];
    // Migrate legacy single save into Slot1 exactly once, then remove it so deleting Slot1 never resurrects it
    try {
      const migrated = localStorage.getItem('dragon_ki_legacy_migrated') === '1';
      const legacy = localStorage.getItem('dragon_ki_save_v1');
      if (legacy) {
        if (!migrated && !localStorage.getItem('dragon_ki_slot_Slot1')) {
          localStorage.setItem('dragon_ki_slot_Slot1', legacy);
        }
        localStorage.removeItem('dragon_ki_save_v1');
        localStorage.setItem('dragon_ki_legacy_migrated', '1');
      }
    } catch {
      // ignore
    }
    return slotIds.map((slotId) => {
      try {
        const raw = localStorage.getItem(`dragon_ki_slot_${slotId}`);
        if (!raw) return { slotId, empty: true };
        const parsed = JSON.parse(raw) as Partial<PlayerState> & { updatedAt?: number };
        if (!parsed.race) return { slotId, empty: true };
        return {
          slotId,
          empty: false,
          name: parsed.name ?? 'Guerrero Z',
          race: parsed.race,
          powerLevel: parsed.powerLevel ?? 100,
          zeni: parsed.zeni ?? 100,
          zoneId: parsed.zoneId ?? 'pueblo_aru',
          updatedAt: parsed.updatedAt ?? Date.now(),
          savedState: parsed,
          appearance: parsed.appearance ?? { skinIndex: 0, hairColorIndex: 0, outfitIndex: 0 },
          discipleName: parsed.disciple?.name ?? 'Aprendiz Z',
          clanTag: parsed.clanTag ?? null,
        };
      } catch {
        return { slotId, empty: true };
      }
    });
  }

  static deleteSaveSlot(slotId: SaveSlotId): void {
    try {
      localStorage.removeItem(`dragon_ki_slot_${slotId}`);
      localStorage.removeItem('dragon_ki_save_v1');
      localStorage.setItem('dragon_ki_legacy_migrated', '1');
    } catch {
      // ignore
    }
  }

  private getLocalFusionVisual(player: PlayerState): FusionVisualState | undefined {
    if (!player.fusion?.active) return undefined;
    return {
      active: true,
      kind: player.fusion.kind,
      partnerRace: player.fusion.partnerRace ?? player.disciple?.race,
      partnerEquipped: player.fusion.partnerEquipped ?? player.disciple?.equipped,
    };
  }

  private getRemoteFusionVisual(snap: RemotePlayerSnapshot): FusionVisualState | undefined {
    if (!snap.fusionActive) return undefined;
    return {
      active: true,
      kind: snap.fusionKind ?? 'none',
      partnerRace: snap.fusionPartnerRace,
      partnerEquipped: snap.fusionPartnerEquipped,
    };
  }

  applyPlayerState(player: PlayerState): void {
    this.playerState = player;
    this.savedGiColor = null;
    this.savedAccentColor = null;
    applyAppearanceToRig(
      this.playerRig,
      player.race,
      player.appearance,
      player.equipped,
      player.equipmentMeta,
      this.getLocalFusionVisual(player),
    );
    this.persistLocal(player);
    this.syncDiscipleVisual(player);
    this.cb.onPlayerUpdate(player);
  }

  async startSession(
    name: string,
    race: RaceId,
    slotId: SaveSlotId = 'Slot1',
    appearance?: AppearanceConfig,
    options?: {
      playerId?: string;
      savedState?: Partial<PlayerState>;
    },
  ): Promise<boolean> {
    this.activeSlotId = slotId;
    let saved: Partial<PlayerState> | undefined;
    if (options?.savedState) {
      saved = options.savedState;
    } else {
      try {
        const raw = localStorage.getItem(`dragon_ki_slot_${slotId}`);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<PlayerState>;
          if (parsed.race === race) saved = parsed;
        }
      } catch {
        // ignore storage errors
      }
    }

    const mergedSaved: Partial<PlayerState> = {
      ...(saved ?? {}),
      appearance: appearance ?? saved?.appearance ?? this.previewAppearance,
    };

    try {
      const res = await fetch('/api/auth/character', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          playerId: options?.playerId,
          name,
          race,
          savedState: mergedSaved,
        }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        player: PlayerState;
        mobs: MobState[];
        loot: LootDrop[];
        dragonBalls?: WorldDragonBall[];
        players: RemotePlayerSnapshot[];
      };
      if (!data.ok || !data.player) {
        this.cb.onToast('No se pudo conectar al servidor de juego.', 'warn');
        return false;
      }

      this.playerState = data.player;
      this.mode = 'playing';
      this.defeatNotified = false;

      // Replace rig with authoritative race & appearance
      this.scene.remove(this.playerRig.group);
      this.shieldMesh = null;
      this.shenlongOrbitGroup = null;
      this.savedGiColor = null;
      this.savedAccentColor = null;
      this.playerRig = buildFighterRig(data.player.race, data.player.appearance);
      this.playerRig.group.position.set(
        data.player.position.x,
        data.player.position.y,
        data.player.position.z,
      );
      this.scene.add(this.playerRig.group);
      applyAppearanceToRig(
        this.playerRig,
        data.player.race,
        data.player.appearance,
        data.player.equipped,
        data.player.equipmentMeta,
        this.getLocalFusionVisual(data.player),
      );

      this.syncDiscipleVisual(data.player);
      this.loadZoneVisuals(data.player.zoneId);
      this.syncMobs(data.mobs);
      this.syncLoot(data.loot);
      if (data.dragonBalls) this.syncDragonBalls(data.dragonBalls);
      this.syncRemotePlayers(data.players);

      this.cameraYaw = 0;
      this.connectWebSocket();
      this.persistLocal(data.player);
      this.cb.onPlayerUpdate(data.player);
      this.cb.onOnlineCount(1 + this.remotePlayers.size);
      this.cb.onToast(`¡Bienvenido a ${ZONES[data.player.zoneId].name}!`, 'success');
      return true;
    } catch {
      this.cb.onToast('Error de red al iniciar partida.', 'warn');
      return false;
    }
  }

  private syncDiscipleVisual(p: PlayerState): void {
    const d = p.disciple;
    if (!d) return;
    if (!this.discipleRig || this.discipleRaceBuilt !== d.race) {
      if (this.discipleRig) this.scene.remove(this.discipleRig.group);
      this.discipleRig = buildFighterRig(d.race);
      this.discipleRig.group.scale.setScalar(0.84);
      this.discipleRaceBuilt = d.race;
      this.disciplePlate = null;
      this.disciplePlateName = '';
      this.scene.add(this.discipleRig.group);
    }
    if (this.disciplePlateName !== d.name) {
      if (this.disciplePlate && this.discipleRig) {
        this.discipleRig.group.remove(this.disciplePlate);
      }
      this.disciplePlate = createNameplateSprite(d.name, 'Discípulo Đệ Tử', '#38bdf8');
      this.disciplePlate.position.set(0, 2.75, 0);
      this.disciplePlate.scale.set(2.8, 0.72, 1);
      this.discipleRig.group.add(this.disciplePlate);
      this.disciplePlateName = d.name;
    }
    this.discipleRig.group.visible =
      Boolean(d.unlocked) && d.alive && d.mode !== 'home' && !p.fusion.active;
  }

  private persistLocal(p: PlayerState): void {
    try {
      const payload = JSON.stringify({
        name: p.name,
        race: p.race,
        powerLevel: p.powerLevel,
        powerLimitTier: p.powerLimitTier ?? 0,
        powerLimit: p.powerLimit,
        totalXp: p.totalXp ?? 0,
        unlockedSkills: p.unlockedSkills ?? [],
        potentialPoints: p.potentialPoints,
        zeni: p.zeni,
        gems: p.gems ?? 0,
        upgrades: p.upgrades,
        zoneId: p.zoneId,
        inventory: p.inventory,
        equipped: p.equipped,
        equipmentMeta: p.equipmentMeta,
        dailyActivities: p.dailyActivities,
        senzuLevel: p.senzuLevel,
        activeAmulets: p.activeAmulets,
        currentSubZoneId: p.currentSubZoneId,
        storyQuestIndex: p.storyQuestIndex,
        storyQuestProgress: p.storyQuestProgress,
        activeBounty: p.activeBounty ?? null,
        bountyCooldowns: p.bountyCooldowns ?? {},
        unlockedRegions: p.unlockedRegions,
        defeatedRegionalBosses: p.defeatedRegionalBosses,
        bestExcursionPhase: p.bestExcursionPhase ?? 0,
        dragonBalls: p.dragonBalls,
        hasShenlongPower: p.hasShenlongPower,
        questIndex: p.questIndex,
        questProgress: p.questProgress,
        questReadyToTurnIn: p.questReadyToTurnIn,
        kills: p.kills,
        dragonBallsCollected: p.dragonBallsCollected,
        claimedMilestones: p.claimedMilestones ?? [],
        appearance: p.appearance,
        disciple: p.disciple,
        clanId: p.clanId,
        clanTag: p.clanTag,
        tournamentPoints: p.tournamentPoints,
        tournamentWins: p.tournamentWins,
        skillLevels: p.skillLevels ?? {},
        skillBooks: p.skillBooks ?? [],
        learningSkills: p.learningSkills ?? [],
        scrollFragments: p.scrollFragments ?? 0,
        safeguardStones: p.safeguardStones ?? 0,
        starGems: p.starGems ?? {},
        shenlongAuraUnlocked: Boolean(p.shenlongAuraUnlocked),
        shenlongAuraEquipped: Boolean(p.shenlongAuraEquipped),
        disciplePermanentBoostPct: p.disciplePermanentBoostPct ?? 0,
        dragonSummonCooldownUntil: p.dragonSummonCooldownUntil ?? 0,
        knowsFusionDance: Boolean(p.knowsFusionDance),
        leaderTeleportCooldownUntil: p.leaderTeleportCooldownUntil ?? 0,
        supremeClanTitleUntil: p.supremeClanTitleUntil ?? 0,
        uniqueTransformUnlocked: Boolean(p.uniqueTransformUnlocked),
        updatedAt: Date.now(),
      });
      localStorage.setItem(`dragon_ki_slot_${this.activeSlotId}`, payload);
      localStorage.removeItem('dragon_ki_save_v1');
      localStorage.setItem('dragon_ki_legacy_migrated', '1');
    } catch {
      // ignore
    }
  }

  private connectWebSocket(): void {
    if (this.wsReconnectTimer !== null) {
      window.clearTimeout(this.wsReconnectTimer);
      this.wsReconnectTimer = null;
    }
    if (this.ws) {
      const old = this.ws;
      this.ws = null;
      old.onclose = null;
      old.close();
    }
    if (!this.playerState || this.destroyed) return;
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${protocol}//${window.location.host}/ws`);
    this.ws = ws;

    ws.onopen = () => {
      if (!this.playerState || this.ws !== ws) return;
      ws.send(
        JSON.stringify({
          type: 'join',
          playerId: this.playerState.id,
          zoneId: this.playerState.zoneId,
        }),
      );
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(String(event.data)) as WsServerMessage;
        this.handleWsMessage(msg);
      } catch {
        // ignore bad frames
      }
    };

    ws.onclose = () => {
      if (this.ws === ws) {
        this.ws = null;
      }
      if (!this.destroyed && this.mode === 'playing' && this.playerState) {
        this.wsReconnectTimer = window.setTimeout(() => {
          this.wsReconnectTimer = null;
          this.connectWebSocket();
        }, 1600);
      }
    };
  }

  private sendMoveNow(): void {
    if (!this.ws || this.ws.readyState !== 1 || !this.playerState) return;
    this.lastMoveSend = performance.now();
    this.ws.send(
      JSON.stringify({
        type: 'move',
        playerId: this.playerState.id,
        position: this.playerState.position,
        rotationY: this.playerState.rotationY,
        isFlying: this.playerState.isFlying,
        isCharging: this.isChargingLocal,
      }),
    );
  }

  sendChat(channel: ChatChannel, text: string): boolean {
    if (!this.playerState) return false;
    const clean = text.trim().slice(0, 160);
    if (!clean) return false;
    if (!this.ws || this.ws.readyState !== 1) {
      this.cb.onToast('Chat reconectando...', 'warn');
      return false;
    }
    this.ws.send(
      JSON.stringify({
        type: 'chat',
        playerId: this.playerState.id,
        channel,
        text: clean,
      }),
    );
    return true;
  }

  private createSpeechBubbleSprite(text: string): THREE.Sprite {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d')!;
    canvas.width = 512;
    canvas.height = 128;
    const clipped = text.length > 42 ? `${text.slice(0, 39)}...` : text;
    ctx.font = 'bold 28px "Exo 2", sans-serif';
    const measured = Math.min(460, Math.max(120, ctx.measureText(clipped).width + 44));
    const bx = (canvas.width - measured) / 2;
    const by = 18;
    const bh = 68;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(bx, by, measured, bh, 20);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(canvas.width / 2 - 11, by + bh - 1);
    ctx.lineTo(canvas.width / 2, by + bh + 16);
    ctx.lineTo(canvas.width / 2 + 11, by + bh - 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(clipped, canvas.width / 2, by + bh / 2 + 1, measured - 26);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
    const sp = new THREE.Sprite(mat);
    sp.scale.set(4.6, 1.15, 1);
    sp.position.set(0, 3.65, 0);
    sp.renderOrder = 15;
    return sp;
  }

  private disposeSprite(sp: THREE.Sprite | null): void {
    if (!sp) return;
    if (sp.material.map) sp.material.map.dispose();
    sp.material.dispose();
  }

  private handleWsMessage(msg: WsServerMessage): void {
    if (!this.playerState) return;
    if (msg.type === 'zone_state') {
      if (msg.zoneId !== this.currentZoneId && this.currentZoneId === 'raid_futuro') {
        const destName = ZONES[msg.zoneId]?.name ?? msg.zoneId;
        this.cb.onZoneTransition(destName);
        this.loadZoneVisuals(msg.zoneId);
        if (this.playerState) {
          this.playerRig.group.position.set(
            this.playerState.position.x,
            this.playerState.position.y,
            this.playerState.position.z,
          );
        }
        window.setTimeout(() => this.cb.onZoneTransition(null), 950);
      }
      if (msg.zoneId === this.currentZoneId) {
        this.syncMobs(msg.mobs);
        this.syncLoot(msg.loot);
        if (msg.dragonBalls) this.syncDragonBalls(msg.dragonBalls);
        this.syncRemotePlayers(msg.players);
      }
    } else if (msg.type === 'mob_updated' && msg.mob.zoneId === this.currentZoneId) {
      this.upsertMob(msg.mob);
    } else if (msg.type === 'loot_updated') {
      this.syncLoot(msg.loot);
    } else if (msg.type === 'dragon_balls_updated') {
      this.syncDragonBalls(msg.dragonBalls);
    } else if (msg.type === 'danger_zone_spawn' && msg.dangerZone.zoneId === this.currentZoneId) {
      this.spawnDangerZone(msg.dangerZone);
    } else if (msg.type === 'global_announcement') {
      this.cb.onAnnouncement(msg.message, msg.tone);
    } else if (msg.type === 'shenlong_summon') {
      const subId = this.playerState.currentSubZoneId ?? 'aldea_aru';
      if (msg.zoneId === this.currentZoneId && subId === 'aldea_aru') {
        this.spawnShenlongSkyVFX(msg.position, msg.durationMs);
      }
    } else if (msg.type === 'player_updated') {
      if (msg.player.id === this.playerState.id) return;
      this.upsertRemotePlayer(msg.player);
      this.cb.onOnlineCount(1 + this.remotePlayers.size);
    } else if (msg.type === 'player_left') {
      this.removeRemotePlayer(msg.playerId);
      this.cb.onOnlineCount(1 + this.remotePlayers.size);
    } else if (msg.type === 'player_damaged' && msg.playerId === this.playerState.id) {
      this.playerState.stats.hp = msg.hp;
      this.playerState.stats.maxHp = msg.maxHp;
      if (msg.hp <= 0) {
        this.playerState.isDead = true;
        if (msg.respawnAt) this.playerState.respawnAt = msg.respawnAt;
        this.clearSkillLock();
        this.setCharging(false);
      }
      this.spawnFloatingText(msg.damageEvent);
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.35);
      soundEngine.playPlayerHurt();
      this.cb.onPlayerUpdate({ ...this.playerState, stats: { ...this.playerState.stats } });
      if (msg.hp <= 0 && !this.defeatNotified) {
        this.defeatNotified = true;
        this.cb.onDefeated(true);
      }
    } else if (msg.type === 'disciple_damaged' && msg.playerId === this.playerState.id) {
      const d = this.playerState.disciple;
      d.stats.hp = msg.hp;
      d.stats.maxHp = msg.maxHp;
      d.alive = msg.alive;
      d.respawnAt = msg.respawnAt;
      this.spawnFloatingText(msg.damageEvent);
      this.cb.onPlayerUpdate({
        ...this.playerState,
        disciple: { ...d, stats: { ...d.stats } },
      });
    } else if (msg.type === 'self_state_sync' && msg.playerId === this.playerState.id) {
      const zoneChanged = msg.player.zoneId !== this.currentZoneId;
      const wasDead = Boolean(this.playerState.isDead) || this.defeatNotified;
      this.playerState = msg.player;
      if (zoneChanged) {
        this.playerRig.group.position.set(
          msg.player.position.x,
          msg.player.position.y,
          msg.player.position.z,
        );
        this.loadZoneVisuals(msg.player.zoneId);
      }
      if (msg.player.isDead) {
        this.clearSkillLock();
        this.defeatNotified = true;
        this.cb.onDefeated(true);
      } else if (wasDead && !msg.player.isDead) {
        this.defeatNotified = false;
        this.cb.onDefeated(false);
        this.playerRig.group.position.set(
          msg.player.position.x,
          msg.player.position.y,
          msg.player.position.z,
        );
      }
      this.persistLocal(msg.player);
      this.cb.onPlayerUpdate(msg.player);
      if (msg.toast) {
        soundEngine.playLoot();
        this.cb.onToast(msg.toast, msg.player.isDead ? 'warn' : 'success');
      }
    } else if (msg.type === 'excursion_updated' && msg.playerId === this.playerState.id) {
      this.playerState = { ...this.playerState, excursion: msg.excursion };
      this.persistLocal(this.playerState);
      this.cb.onPlayerUpdate(this.playerState);
      if (msg.toast) {
        this.cb.onToast(msg.toast, 'info');
      }
    } else if (msg.type === 'raid_summary' && msg.playerId === this.playerState.id) {
      soundEngine.playLoot();
      this.cb.onRaidSummary?.(msg.summary);
    } else if (msg.type === 'time_chamber_reward') {
      this.playerState = msg.player;
      this.persistLocal(msg.player);
      this.cb.onPlayerUpdate(msg.player);
      this.cb.onTimeChamberReward?.({
        pl: msg.pl,
        potential: msg.potential,
        zeni: msg.zeni,
        rareDropText: msg.rareDropText,
      });
      if (msg.rareDropText) {
        soundEngine.playLoot();
        this.cb.onToast(msg.rareDropText, 'success');
      }
    } else if (msg.type === 'combat_vfx') {
      if (this.playerState && msg.sourceId === `${this.playerState.id}_disciple`) {
        if (msg.vfx === 'disciple_melee') {
          this.discipleAnimKind = 'melee';
          this.discipleAttackMax = 0.34;
          this.discipleAttackTimer = 0.34;
          this.discipleAuraTimer = Math.max(this.discipleAuraTimer, 0.32);
        } else if (msg.vfx === 'heal') {
          this.discipleAnimKind = 'heal';
          this.discipleAttackMax = 0.72;
          this.discipleAttackTimer = 0.72;
          this.discipleAuraTimer = Math.max(this.discipleAuraTimer, 0.85);
        } else if (msg.vfx === 'beam' || msg.vfx === 'spiral_beam' || msg.vfx === 'super_beam') {
          this.discipleAnimKind = 'beam';
          this.discipleAttackMax = 0.62;
          this.discipleAttackTimer = 0.62;
          this.discipleAuraTimer = Math.max(this.discipleAuraTimer, 0.75);
        } else if (msg.vfx === 'solar_flare' || msg.vfx === 'genkidama') {
          this.discipleAnimKind = 'skill';
          this.discipleAttackMax = 0.78;
          this.discipleAttackTimer = 0.78;
          this.discipleAuraTimer = Math.max(this.discipleAuraTimer, 0.95);
        } else {
          this.discipleAnimKind = 'ki_blast';
          this.discipleAttackMax = 0.32;
          this.discipleAttackTimer = 0.32;
          this.discipleAuraTimer = Math.max(this.discipleAuraTimer, 0.4);
        }
        this.discipleComboVis = (this.discipleComboVis + 1) % 4;
        if (this.discipleRig) {
          const dPos = this.discipleRig.group.position;
          const dYaw = this.discipleRig.group.rotation.y;
          const dColor = msg.color || RACE_CONFIGS[this.discipleRig.race].auraColor;
          if (msg.vfx === 'disciple_melee') {
            if (this.discipleComboVis === 2 || this.discipleComboVis === 3) {
              this.vfx.spawnAfterimage(this.discipleRig.group, dColor, 0.24);
            }
            this.vfx.spawnSlashArc(dPos, dYaw, dColor, {
              heightOffset: this.discipleComboVis === 2 ? 1.55 : this.discipleComboVis === 3 ? 1.75 : 1.25,
              tiltX: this.discipleComboVis === 3 ? -0.9 : 0,
              tiltZ: this.discipleComboVis === 1 ? 0.55 : this.discipleComboVis === 0 ? -0.45 : 0.2,
              startScale: 0.7,
              endScale: this.discipleComboVis >= 2 ? 2.25 : 1.85,
              duration: 0.24,
            });
          } else if (msg.vfx === 'solar_flare' || msg.vfx === 'genkidama') {
            this.vfx.spawnAfterimage(this.discipleRig.group, '#facc15', 0.32);
            this.vfx.spawnShockwaveRing(dPos, dColor, { startScale: 0.5, endScale: 4.5, duration: 0.4 });
          }
        }
        if (msg.target) {
          this.discipleAttackTarget.set(msg.target.x, msg.target.y, msg.target.z);
          this.discipleHasAttackTarget = true;
          if (this.discipleRig) {
            const dx = msg.target.x - this.discipleRig.group.position.x;
            const dz = msg.target.z - this.discipleRig.group.position.z;
            if (Math.hypot(dx, dz) > 0.05) {
              this.discipleRig.group.rotation.y = Math.atan2(dx, dz);
            }
          }
        }
      } else if (this.remotePlayers.has(msg.sourceId)) {
        const rem = this.remotePlayers.get(msg.sourceId)!;
        const cat = msg.castCategory ?? '';
        const kind: 'melee' | 'ki_blast' | 'skill' =
          msg.vfx === 'melee' || cat === 'melee'
            ? 'melee'
            : msg.vfx === 'ki_blast' || cat === 'ki_blast'
              ? 'ki_blast'
              : 'skill';
        const durSec = clamp(
          (msg.castTimeMs ?? (kind === 'melee' ? 280 : kind === 'ki_blast' ? 360 : 580)) / 1000,
          0.26,
          1.4,
        );
        rem.actionKind = kind;
        rem.actionVfx = msg.vfx || '';
        rem.actionCategory =
          cat ||
          (msg.vfx === 'beam' ||
          msg.vfx === 'spiral_beam' ||
          msg.vfx === 'super_beam' ||
          msg.vfx === 'galick_beam' ||
          msg.vfx === 'masenko_beam'
            ? 'beam'
            : msg.vfx === 'genkidama' || msg.vfx === 'tri_beam' || msg.vfx === 'big_bang'
              ? 'ultimate_aoe'
              : msg.vfx === 'heal' || msg.vfx === 'regen' || msg.vfx === 'shield'
                ? 'heal'
                : msg.vfx === 'melee' || msg.vfx === 'stretch_punch'
                  ? 'melee'
                  : msg.vfx === 'ki_blast'
                    ? 'ki_blast'
                    : 'burst');
        rem.actionColor = msg.color || RACE_CONFIGS[rem.rig.race].auraColor;
        rem.actionMax = durSec;
        rem.actionTimer = durSec;
        const comboHits = COMBAT_CONSTANTS.MELEE_COMBO_HITS;
        if (typeof msg.comboStep === 'number') {
          rem.actionComboStep = msg.comboStep % comboHits;
        } else {
          rem.actionComboStep = (rem.actionComboStep + 1) % comboHits;
        }
        if (msg.target && rem.rig.group.visible) {
          const dx = msg.target.x - rem.rig.group.position.x;
          const dz = msg.target.z - rem.rig.group.position.z;
          if (Math.hypot(dx, dz) > 0.15) {
            rem.targetRot = Math.atan2(dx, dz);
            rem.rig.group.rotation.y = rem.targetRot;
          }
          if (kind === 'melee') {
            const isRemFinisher = rem.actionComboStep >= comboHits - 1;
            if (rem.actionComboStep >= 1) {
              this.vfx.spawnAfterimage(rem.rig.group, rem.actionColor, 0.22);
            }
            this.vfx.spawnSlashArc(rem.rig.group.position, rem.rig.group.rotation.y, rem.actionColor, {
              heightOffset: isRemFinisher ? 1.65 : rem.actionComboStep === 1 ? 1.4 : 1.25,
              tiltX: isRemFinisher ? -0.9 : 0,
              tiltZ: rem.actionComboStep === 1 ? 0.55 : rem.actionComboStep === 0 ? -0.45 : 0.2,
              startScale: 0.7,
              endScale: isRemFinisher ? 2.5 : 1.9,
              duration: 0.24,
            });
          } else if (kind === 'skill' && (msg.vfx === 'transform' || msg.vfx === 'kaioken' || msg.vfx === 'solar_flare' || msg.vfx === 'genkidama' || msg.vfx === 'self_destruct')) {
            this.vfx.spawnAfterimage(rem.rig.group, rem.actionColor, 0.28);
            this.vfx.spawnShockwaveRing(rem.rig.group.position, rem.actionColor, { startScale: 0.5, endScale: 4.2, duration: 0.38 });
          }
        }
      } else if (this.mobRigs.has(msg.sourceId)) {
        const kind: 'melee' | 'ki_blast' | 'skill' =
          msg.vfx === 'mob_skill'
            ? 'skill'
            : msg.vfx === 'mob_ki_blast'
              ? 'ki_blast'
              : 'melee';
        const duration = kind === 'skill' ? 0.85 : kind === 'ki_blast' ? 0.42 : 0.36;
        this.mobAnimStates.set(msg.sourceId, {
          timer: duration,
          maxTimer: duration,
          kind,
          targetPos: new THREE.Vector3(msg.target.x, msg.target.y, msg.target.z),
        });
      }
      this.playVfxEvent(msg.vfx, msg.origin, msg.target, msg.color, 0);
    } else if (msg.type === 'world_event_updated') {
      this.cb.onWorldEvent?.(msg.event);
    } else if (msg.type === 'chat_history') {
      this.cb.onChatHistory?.(msg.messages);
    } else if (msg.type === 'chat_message') {
      this.cb.onChatMessage?.(msg.message);
      if (this.settings.showSpeechBubbles && (msg.message.channel === 'zone' || msg.message.channel === 'global')) {
        const nowMs = Date.now();
        if (this.playerState && msg.message.senderId === this.playerState.id) {
          if (this.localSpeechSprite) {
            this.playerRig.group.remove(this.localSpeechSprite);
            this.disposeSprite(this.localSpeechSprite);
          }
          this.localSpeechSprite = this.createSpeechBubbleSprite(msg.message.text);
          this.localSpeechUntil = nowMs + 4500;
          this.playerRig.group.add(this.localSpeechSprite);
        } else {
          const rem = this.remotePlayers.get(msg.message.senderId);
          if (rem) {
            if (rem.speechSprite) {
              rem.rig.group.remove(rem.speechSprite);
              this.disposeSprite(rem.speechSprite);
            }
            rem.speechSprite = this.createSpeechBubbleSprite(msg.message.text);
            rem.speechUntil = nowMs + 4500;
            rem.rig.group.add(rem.speechSprite);
          }
        }
      }
    }
  }

  private loadZoneVisuals(zoneId: ZoneId): void {
    this.currentZoneId = zoneId;
    const zone = ZONES[zoneId];

    // Clear previous world
    if (this.currentWorld) {
      this.scene.remove(this.currentWorld.group);
      this.currentWorld.disposables.forEach((d) => d.dispose());
      this.currentWorld = null;
    }
    if (this.npcRig) {
      this.scene.remove(this.npcRig.group);
      this.npcRig = null;
    }
    if (this.senzuPlantRig) {
      this.scene.remove(this.senzuPlantRig.group);
      this.senzuPlantRig.dispose();
      this.senzuPlantRig = null;
    }
    if (this.adventureNpcRig) {
      this.scene.remove(this.adventureNpcRig.group);
      this.adventureNpcRig = null;
    }
    this.adventureNpcPos = null;
    if (this.uranaiBabaRig) {
      this.scene.remove(this.uranaiBabaRig.group);
      this.uranaiBabaRig = null;
    }
    if (this.trunksRig) {
      this.scene.remove(this.trunksRig.group);
      this.trunksRig = null;
    }
    if (this.trunksPortalRig) {
      this.scene.remove(this.trunksPortalRig.group);
      this.trunksPortalRig = null;
    }
    if (this.karinTowerNpcRig) {
      this.scene.remove(this.karinTowerNpcRig.group);
      this.karinTowerNpcRig = null;
    }
    if (this.karinMasterRig) {
      this.scene.remove(this.karinMasterRig.group);
      this.karinMasterRig = null;
    }
    if (this.kamiMasterRig) {
      this.scene.remove(this.kamiMasterRig.group);
      this.kamiMasterRig = null;
    }
    if (this.kaioMasterRig) {
      this.scene.remove(this.kaioMasterRig.group);
      this.kaioMasterRig = null;
    }
    if (this.elevatedDeck !== 'ground') {
      this.elevatedDeck = 'ground';
      this.cb.onTowerDeckChange?.('ground');
    }
    for (const p of this.portalRigs) this.scene.remove(p.group);
    this.portalRigs = [];
    for (const m of this.mobRigs.values()) this.scene.remove(m.rig.group);
    this.mobRigs.clear();
    this.mobAnimStates.clear();
    for (const l of this.lootMeshes.values()) this.scene.remove(l.group);
    this.lootMeshes.clear();
    for (const db of this.dragonBallMeshes.values()) this.scene.remove(db.group);
    this.dragonBallMeshes.clear();
    for (const dz of this.dangerZoneMeshes) {
      this.scene.remove(dz.mesh);
      this.scene.remove(dz.ring);
    }
    this.dangerZoneMeshes = [];
    if (this.shenlongRig) {
      disposeShenlongRig(this.shenlongRig, this.scene);
      this.shenlongRig = null;
    }
    for (const id of [...this.remotePlayers.keys()]) {
      this.removeRemotePlayer(id);
    }
    this.clearSkillLock();
    this.fovKick = 0;
    this.vfx.clear();
    this.lockedMobId = null;
    this.cb.onTargetUpdate(null);

    // Fog & Lights match zone atmosphere with natural eye-friendly exposure & clear silhouette contrast
    const isTimeChamber = zoneId === 'habitacion_tiempo';
    const bgCol = new THREE.Color(isTimeChamber ? '#d4dce6' : zone.skyHorizon).offsetHSL(0, -0.18, -0.08);
    const fogCol = new THREE.Color(isTimeChamber ? '#c8d2de' : zone.fogColor).offsetHSL(0, -0.2, -0.08);
    this.scene.background = bgCol;
    this.scene.fog = new THREE.FogExp2(fogCol.getHex(), isTimeChamber ? 0.0068 : zone.fogDensity * 0.9);
    this.keyLight.color.set(zone.sunColor).offsetHSL(0, -0.1, -0.03);
    this.keyLight.intensity = isTimeChamber ? 1.25 : clamp(zone.sunIntensity * 0.68, 1.05, 1.68);
    this.hemiLight.color.set(zone.hemiSky).offsetHSL(0, -0.18, -0.06);
    this.hemiLight.groundColor.set(zone.hemiGround).offsetHSL(0, -0.16, -0.06);
    this.hemiLight.intensity = isTimeChamber ? 0.52 : 0.56;
    this.rimLight.intensity = isTimeChamber ? 0.36 : 0.48;
    this.scene.environmentIntensity = isTimeChamber ? 0.24 : 0.34;

    // Build terrain, cliffs, trees, and area-specific iconic landmarks
    const activeSubZoneId = this.playerState?.currentSubZoneId ?? 'aldea_aru';
    this.currentWorld = buildZoneWorld(
      zone,
      this.renderer.capabilities.getMaxAnisotropy(),
      activeSubZoneId,
    );
    this.scene.add(this.currentWorld.group);

    // NPC Master (en Cumbre de Karin no se genera abajo; Upa está en la base y Maestro Karin arriba en la Torre)
    if (activeSubZoneId !== 'torre_karin') {
      this.npcRig = buildNpcRig(zone.npc);
      const ny = getGroundHeight(zone.npc.position.x, zone.npc.position.z, zoneId);
      this.npcRig.group.position.set(zone.npc.position.x, ny, zone.npc.position.z);
      this.scene.add(this.npcRig.group);
    }

    // Planta de Semillas del Ermitaño (Exclusiva de Aldea Aru)
    if (zoneId === 'pueblo_aru' && activeSubZoneId === 'aldea_aru') {
      this.senzuPlantRig = buildSenzuPlantRig();
      const spY = getGroundHeight(ARU_SENZU_PLANT_POS.x, ARU_SENZU_PLANT_POS.z, zoneId);
      this.senzuPlantRig.group.position.set(ARU_SENZU_PLANT_POS.x, spY, ARU_SENZU_PLANT_POS.z);
      this.scene.add(this.senzuPlantRig.group);
    }

    // Yajirobe (Exclusivo de Torre de Karin, junto al Maestro Karin) se genera en el bloque de torre_karin más abajo.

    // Uranai Baba (Exclusiva de Planeta Yardrat · Crafteo Especial y Mejoras)
    if (zoneId === 'planeta_yardrat') {
      const ubY = getGroundHeight(URANAI_BABA_POS.x, URANAI_BABA_POS.z, zoneId);
      this.uranaiBabaRig = buildNpcRig({
        id: 'uranai_baba',
        name: 'Uranai Baba',
        title: 'Oráculo · Crafteo y Mejora',
        position: { x: URANAI_BABA_POS.x, y: ubY, z: URANAI_BABA_POS.z },
        robeColor: '#6d28d9',
        accentColor: '#e879f9',
        greeting: '¡Trae materiales de jefes y monstruos para forjar equipo especial o mejorar tus piezas con piedras!',
      });
      this.uranaiBabaRig.group.position.set(URANAI_BABA_POS.x, ubY, URANAI_BABA_POS.z);
      this.scene.add(this.uranaiBabaRig.group);

      // Trunks del Futuro + Portal de Raids atrás de él en Templo Pybara (Planeta Yardrat)
      const trY = getGroundHeight(TRUNKS_FUTURE_POS.x, TRUNKS_FUTURE_POS.z, zoneId);
      this.trunksRig = buildNpcRig({
        id: 'trunks_futuro',
        name: 'Trunks del Futuro',
        title: 'Guardián del Tiempo · Raids',
        position: { x: TRUNKS_FUTURE_POS.x, y: trY, z: TRUNKS_FUTURE_POS.z },
        robeColor: '#1d4ed8',
        accentColor: '#facc15',
        greeting: '¡Trae una Llave Temporal del Futuro para elegir dificultad e iniciar la Raid de 10 zonas!',
      });
      this.trunksRig.group.position.set(TRUNKS_FUTURE_POS.x, trY, TRUNKS_FUTURE_POS.z);
      this.scene.add(this.trunksRig.group);

      const tpY = getGroundHeight(TRUNKS_PORTAL_POS.x, TRUNKS_PORTAL_POS.z, zoneId);
      this.trunksPortalRig = buildFutureRaidPortalRig();
      this.trunksPortalRig.group.position.set(TRUNKS_PORTAL_POS.x, tpY, TRUNKS_PORTAL_POS.z);
      this.scene.add(this.trunksPortalRig.group);
    }

    // Upa · Guardián de la Torre de Karin (Exclusivo de Cumbre de Karin)
    if (activeSubZoneId === 'torre_karin') {
      const ktY = getGroundHeight(KARIN_TOWER_NPC_POS.x, KARIN_TOWER_NPC_POS.z, zoneId);
      this.karinTowerNpcRig = buildNpcRig({
        id: 'upa_karin',
        name: 'Upa',
        title: 'Guardián de la Torre Karin',
        position: { x: KARIN_TOWER_NPC_POS.x, y: ktY, z: KARIN_TOWER_NPC_POS.z },
        robeColor: '#0284c7',
        accentColor: '#facc15',
        greeting: '¡Desde aquí puedes subir al Santuario de Karin, al Palacio de Kamisama o cruzar hacia Kaiosama!',
      });
      this.karinTowerNpcRig.group.position.set(KARIN_TOWER_NPC_POS.x, ktY, KARIN_TOWER_NPC_POS.z);
      this.scene.add(this.karinTowerNpcRig.group);

      // Maestros de Libros y Técnicas encima de la Torre de Karin y Palacio de Kamisama
      const tBaseY = getGroundHeight(KARIN_TOWER_POS.x, KARIN_TOWER_POS.z, zoneId);
      const karinDeckY = tBaseY + KARIN_DECK_HEIGHT;
      const kamiDeckY = tBaseY + KAMI_DECK_HEIGHT + 0.36;

      this.karinMasterRig = buildNpcRig({
        id: 'maestro_karin_tower',
        name: 'Maestro Karin',
        title: 'Sabio de la Torre · Libros',
        position: { x: KARIN_TOWER_POS.x, y: karinDeckY, z: KARIN_TOWER_POS.z - 5.2 },
        robeColor: '#f8fafc',
        accentColor: '#38bdf8',
        greeting: '¡Trae tus libros de habilidad o forja técnicas secretas en lo alto de la Torre de Karin!',
      });
      this.karinMasterRig.group.position.set(KARIN_TOWER_POS.x, karinDeckY, KARIN_TOWER_POS.z - 5.2);
      this.scene.add(this.karinMasterRig.group);

      // Yajirobe junto al Maestro Karin (Exclusivo de la Torre de Karin)
      const yajPos = { x: KARIN_TOWER_POS.x + 3.6, y: karinDeckY, z: KARIN_TOWER_POS.z - 4.2 };
      this.adventureNpcPos = yajPos;
      this.adventureNpcRig = buildNpcRig({
        id: 'yajirobe_aventuras',
        name: 'Yajirobe',
        title: 'Samurái · Patrulla Roja y Excursiones',
        position: yajPos,
        robeColor: '#ea580c',
        accentColor: '#facc15',
        greeting:
          '¡Aquí te envío a Excursiones y al Cuartel Patrulla Roja para conseguir las Esferas 6★ y 7★!',
      });
      this.adventureNpcRig.group.position.set(yajPos.x, yajPos.y, yajPos.z);
      this.scene.add(this.adventureNpcRig.group);

      this.kamiMasterRig = buildNpcRig({
        id: 'kamisama_tower',
        name: 'Kamisama',
        title: 'Guardián de la Tierra · Libros',
        position: { x: KARIN_TOWER_POS.x - 8.2, y: kamiDeckY, z: KARIN_TOWER_POS.z - 3.6 },
        robeColor: '#f8fafc',
        accentColor: '#facc15',
        greeting: 'Domina tus habilidades aquí o cruza la puerta de la Habitación del Tiempo detrás de mí.',
      });
      this.kamiMasterRig.group.position.set(KARIN_TOWER_POS.x - 8.2, kamiDeckY, KARIN_TOWER_POS.z - 3.6);
      this.scene.add(this.kamiMasterRig.group);

      this.kaioMasterRig = buildNpcRig({
        id: 'kaiosama_tower',
        name: 'Kaiosama del Norte',
        title: 'Maestro Celestial · Libros',
        position: { x: KARIN_TOWER_POS.x + 8.2, y: kamiDeckY, z: KARIN_TOWER_POS.z - 3.6 },
        robeColor: '#0284c7',
        accentColor: '#fde047',
        greeting: '¡Aprende nuevas técnicas y compra libros de combate en el Palacio de Kamisama!',
      });
      this.kaioMasterRig.group.position.set(KARIN_TOWER_POS.x + 8.2, kamiDeckY, KARIN_TOWER_POS.z - 3.6);
      this.scene.add(this.kaioMasterRig.group);
    }

    // Portals
    this.rebuildPortals();
    if (this.playerState?.currentSubZoneId) {
      this.applySubZoneAtmosphere(this.playerState.currentSubZoneId);
    }

    // Fase 10: Dynamic zone music crossfade
    if (this.mode === 'playing') {
      soundEngine.startZoneMusic(zoneId);
    }
  }

  private applySubZoneAtmosphere(subZoneId: string): void {
    const sz = SUB_ZONE_MAP[subZoneId];
    if (!sz || !(this.scene.fog instanceof THREE.FogExp2)) return;
    const baseHex = ZONES[this.currentZoneId]?.fogColor ?? sz.fogHex;
    const blended = new THREE.Color(baseHex).lerp(new THREE.Color(sz.fogHex), 0.34);
    blended.offsetHSL(0, -0.2, -0.08);
    this.scene.fog.color.copy(blended);
  }

  private rebuildPortals(): void {
    for (const p of this.portalRigs) this.scene.remove(p.group);
    this.portalRigs = [];
    const zone = ZONES[this.currentZoneId];
    if (
      this.currentZoneId === 'excursion_dimensional' ||
      this.currentZoneId === 'cuartel_patrulla_roja' ||
      this.currentZoneId === 'raid_futuro'
    ) {
      return;
    }
    if (this.currentZoneId === 'habitacion_tiempo') {
      const exitPortal: ZonePortal = {
        id: 'ht_exit',
        targetZoneId: 'montana_paozu',
        portalKind: 'zone',
        label: 'Salir al Palacio de Kamisama',
        position: { x: 0, y: 0, z: 14 },
        color: '#38bdf8',
        requiredPL: 0,
      };
      const built = buildPortalRig(exitPortal, true);
      built.group.position.set(exitPortal.position.x, 0, exitPortal.position.z);
      this.scene.add(built.group);
      this.portalRigs.push({ portal: exitPortal, ...built });
      return;
    }

    const currentSubId = this.playerState?.currentSubZoneId ?? 'aldea_aru';
    const currentSub = SUB_ZONE_MAP[currentSubId];
    if (!currentSub) return;

    const pl = this.playerState?.powerLevel ?? 100;
    const dynamicPortals: ZonePortal[] = [];
    const forwardNeighbors = currentSub.neighbors
      .map((id) => SUB_ZONE_MAP[id])
      .filter((nb) => nb && nb.regionId === currentSub.regionId && nb.tier > currentSub.tier);
    const backNeighbors = currentSub.neighbors
      .map((id) => SUB_ZONE_MAP[id])
      .filter((nb) => nb && nb.regionId === currentSub.regionId && nb.tier < currentSub.tier);

    forwardNeighbors.forEach((nb, idx) => {
      if (!nb) return;
      const xOffset = forwardNeighbors.length > 1 ? (idx - (forwardNeighbors.length - 1) / 2) * 14 : 0;
      dynamicPortals.push({
        id: `area_${currentSub.id}_to_${nb.id}`,
        targetZoneId: nb.zoneId,
        targetSubZoneId: nb.id,
        portalKind: 'area',
        label: nb.name,
        position: { x: xOffset, y: 0, z: -56 },
        color: nb.ambientHex || '#f59e0b',
        requiredPL: nb.minPL,
      });
    });

    backNeighbors.forEach((nb, idx) => {
      if (!nb) return;
      const xOffset = backNeighbors.length > 1 ? (idx - (backNeighbors.length - 1) / 2) * 14 : 0;
      dynamicPortals.push({
        id: `area_${currentSub.id}_to_${nb.id}`,
        targetZoneId: nb.zoneId,
        targetSubZoneId: nb.id,
        portalKind: 'area',
        label: nb.name,
        position: { x: xOffset, y: 0, z: 60 },
        color: '#22c55e',
        requiredPL: nb.minPL,
      });
    });

    for (const portal of dynamicPortals) {
      const unlocked = pl >= portal.requiredPL;
      const built = buildPortalRig(portal, unlocked);
      const py = getGroundHeight(portal.position.x, portal.position.z, zone.id);
      built.group.position.set(portal.position.x, py, portal.position.z);
      this.scene.add(built.group);
      this.portalRigs.push({ portal, ...built });
    }
  }

  private syncMobs(mobs: MobState[]): void {
    for (const m of mobs) this.upsertMob(m);
  }

  private isMobVisibleHere(mob: MobState): boolean {
    if (mob.isPopoTrialBoss) {
      const localSub = this.playerState?.currentSubZoneId ?? 'aldea_aru';
      return (
        localSub === 'torre_karin' &&
        this.elevatedDeck === 'kami' &&
        (!mob.popoOwnerId || mob.popoOwnerId === this.playerState?.id)
      );
    }
    if (!mob.isStoryBoss || !mob.regionalSubZoneId) return true;
    const localSub = this.playerState?.currentSubZoneId ?? 'aldea_aru';
    return localSub === mob.regionalSubZoneId;
  }

  private upsertMob(mob: MobState): void {
    let entry = this.mobRigs.get(mob.instanceId);
    const needsRebuild =
      entry &&
      (Boolean(entry.state.isSuperVariant) !== Boolean(mob.isSuperVariant) ||
        Math.abs(entry.state.scale - mob.scale) > 0.05);
    if (needsRebuild && entry) {
      if (entry.rig.alertBubbleSprite) {
        this.disposeSprite(entry.rig.alertBubbleSprite);
        entry.rig.alertBubbleSprite = null;
      }
      this.scene.remove(entry.rig.group);
      this.mobRigs.delete(mob.instanceId);
      entry = undefined;
    }
    if (!entry) {
      const rig = buildMobRig(mob);
      rig.group.position.set(mob.position.x, mob.position.y, mob.position.z);
      this.scene.add(rig.group);
      entry = { rig, state: mob };
      this.mobRigs.set(mob.instanceId, entry);
    } else {
      entry.state = mob;
    }
    const visibleHere = mob.alive && this.isMobVisibleHere(mob);
    entry.rig.group.visible = visibleHere;
    if (this.lockedMobId === mob.instanceId) {
      if (!visibleHere) {
        this.lockedMobId = null;
        this.cb.onTargetUpdate(null);
      } else {
        this.cb.onTargetUpdate({ ...mob });
      }
    }
  }

  private syncLoot(drops: LootDrop[]): void {
    const aliveIds = new Set(drops.map((d) => d.id));
    for (const [id, entry] of this.lootMeshes.entries()) {
      if (!aliveIds.has(id)) {
        this.scene.remove(entry.group);
        this.lootMeshes.delete(id);
      }
    }
    for (const drop of drops) {
      if (!this.lootMeshes.has(drop.id)) {
        const g = buildLootMesh(drop);
        g.position.set(drop.position.x, drop.position.y, drop.position.z);
        this.scene.add(g);
        this.lootMeshes.set(drop.id, { group: g, data: drop });
      }
    }
  }

  private syncDragonBalls(balls: WorldDragonBall[]): void {
    const aliveIds = new Set(balls.map((b) => b.id));
    for (const [id, entry] of this.dragonBallMeshes.entries()) {
      if (!aliveIds.has(id)) {
        this.scene.remove(entry.group);
        this.dragonBallMeshes.delete(id);
      }
    }
    for (const b of balls) {
      if (this.dragonBallMeshes.has(b.id)) continue;
      const g = new THREE.Group();
      const sphere = new THREE.Mesh(
        new THREE.SphereGeometry(0.68, 16, 12),
        new THREE.MeshStandardMaterial({
          color: '#f59e0b',
          emissive: '#fbbf24',
          emissiveIntensity: 0.9,
          roughness: 0.15,
          metalness: 0.2,
        }),
      );
      const glow = new THREE.Mesh(
        new THREE.SphereGeometry(1.08, 12, 10),
        new THREE.MeshBasicMaterial({
          color: '#fde047',
          transparent: true,
          opacity: 0.26,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      const plate = createNameplateSprite(`Esfera ${b.star}★`, '#fef08a');
      plate.position.set(0, 1.55, 0);
      plate.scale.set(2.8, 0.72, 1);
      g.add(sphere, glow, plate);
      g.position.set(b.position.x, b.position.y, b.position.z);
      this.scene.add(g);
      this.dragonBallMeshes.set(b.id, { group: g, data: b });
    }
  }

  private spawnDangerZone(dz: DangerZoneEvent): void {
    const fill = new THREE.Mesh(
      new THREE.CircleGeometry(dz.radius, 28),
      new THREE.MeshBasicMaterial({
        color: '#ef4444',
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    fill.rotation.x = -Math.PI / 2;
    fill.position.set(dz.position.x, dz.position.y, dz.position.z);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(dz.radius - 0.35, dz.radius, 28),
      new THREE.MeshBasicMaterial({
        color: '#fca5a5',
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(dz.position.x, dz.position.y + 0.04, dz.position.z);

    this.scene.add(fill, ring);
    this.dangerZoneMeshes.push({ mesh: fill, ring, data: dz, createdAt: Date.now() });
  }

  private spawnShenlongSkyVFX(origin: Vec3, durationMs: number): void {
    if (this.shenlongRig) {
      disposeShenlongRig(this.shenlongRig, this.scene);
      this.shenlongRig = null;
    }
    const zone = ZONES[this.currentZoneId];
    const baseKey = clamp(zone.sunIntensity * 0.68, 1.05, 1.68);
    const baseHemi = 0.56;
    const gy = getGroundHeight(origin.x, origin.z, this.currentZoneId);
    this.shenlongRig = buildShenlongRig(
      { x: origin.x, y: gy, z: origin.z },
      durationMs,
      baseKey,
      baseHemi,
    );
    this.scene.add(this.shenlongRig.group);
    soundEngine.playTransform(true);
    this.shakeIntensity = Math.max(this.shakeIntensity, 0.7);
  }

  private removeRemotePlayer(playerId: string): void {
    const rem = this.remotePlayers.get(playerId);
    if (!rem) return;
    this.disposeSprite(rem.plate);
    this.disposeSprite(rem.speechSprite);
    this.scene.remove(rem.rig.group);
    this.remotePlayers.delete(playerId);
  }

  private computeRemoteVisualKey(snap: RemotePlayerSnapshot): string {
    return JSON.stringify([
      snap.race,
      snap.appearance?.skinIndex ?? 0,
      snap.appearance?.hairColorIndex ?? 0,
      snap.appearance?.outfitIndex ?? 0,
      snap.equipped ?? {},
      snap.equipmentMeta ?? {},
      Boolean(snap.fusionActive),
      snap.fusionKind ?? 'none',
      snap.fusionPartnerRace ?? '',
      snap.fusionPartnerEquipped ?? {},
      Boolean(snap.uniqueTransformActive),
    ]);
  }

  private updateRemoteNameplate(entry: RemotePlayerEntry): void {
    const snap = entry.snap;
    const displayName = snap.fusionActive && snap.fusionName ? snap.fusionName : snap.name;
    const tag = snap.clanTag ? `[${snap.clanTag}] ` : '';
    const line = `${tag}${displayName}`;
    const sub = snap.supremeTitle
      ? 'Campeón Supremo'
      : snap.fusionActive
        ? snap.fusionKind === 'dance'
          ? 'Fusión Metamoru'
          : 'Fusión Pothala'
        : RACE_CONFIGS[snap.race].name;
    const color = snap.supremeTitle
      ? '#facc15'
      : snap.fusionActive
        ? '#38bdf8'
        : snap.clanTag
          ? '#a7f3d0'
          : '#e2e8f0';
    const key = `${line}|${sub}|${color}`;
    if (entry.plateKey === key && entry.plate) return;
    if (entry.plate) {
      entry.rig.group.remove(entry.plate);
      this.disposeSprite(entry.plate);
    }
    const sp = createNameplateSprite(line, sub, color);
    sp.position.set(0, 2.85, 0);
    sp.scale.set(3.2, 0.78, 1);
    entry.rig.group.add(sp);
    entry.plate = sp;
    entry.plateKey = key;
  }

  private syncRemotePlayers(players: RemotePlayerSnapshot[]): void {
    const incomingIds = new Set<string>();
    for (const p of players) {
      if (this.playerState && p.id === this.playerState.id) continue;
      if (p.zoneId !== this.currentZoneId) continue;
      incomingIds.add(p.id);
      this.upsertRemotePlayer(p);
    }
    for (const id of [...this.remotePlayers.keys()]) {
      if (!incomingIds.has(id)) {
        this.removeRemotePlayer(id);
      }
    }
    this.cb.onOnlineCount(1 + this.remotePlayers.size);
  }

  private upsertRemotePlayer(snap: RemotePlayerSnapshot): void {
    if (this.playerState && snap.id === this.playerState.id) return;
    if (snap.zoneId !== this.currentZoneId) {
      this.removeRemotePlayer(snap.id);
      return;
    }
    const visualKey = this.computeRemoteVisualKey(snap);
    let entry = this.remotePlayers.get(snap.id);
    if (!entry) {
      const rig = buildFighterRig(snap.race, snap.appearance);
      applyAppearanceToRig(
        rig,
        snap.race,
        snap.appearance,
        snap.equipped,
        snap.equipmentMeta,
        this.getRemoteFusionVisual(snap),
      );
      rig.group.position.set(snap.position.x, snap.position.y, snap.position.z);
      rig.group.rotation.y = snap.rotationY;
      this.scene.add(rig.group);
      entry = {
        rig,
        targetPos: new THREE.Vector3(snap.position.x, snap.position.y, snap.position.z),
        targetRot: snap.rotationY,
        snap,
        visualKey,
        plate: null,
        plateKey: '',
        shieldMesh: null,
        shenlongOrbitGroup: null,
        savedGiColor: null,
        savedAccentColor: null,
        isMoving: false,
        moveHoldTimer: 0,
        actionTimer: 0,
        actionMax: 0.3,
        actionKind: 'melee',
        actionCategory: '',
        actionVfx: '',
        actionColor: RACE_CONFIGS[snap.race].auraColor,
        actionComboStep: 0,
        speechSprite: null,
        speechUntil: 0,
      };
      this.updateRemoteNameplate(entry);
      this.remotePlayers.set(snap.id, entry);
      return;
    }

    const oldRace = entry.snap.race;
    entry.targetPos.set(snap.position.x, snap.position.y, snap.position.z);
    entry.targetRot = snap.rotationY;
    entry.snap = snap;

    if (oldRace !== snap.race) {
      const pos = entry.rig.group.position.clone();
      const rot = entry.rig.group.rotation.y;
      const oldSpeech = entry.speechSprite;
      if (oldSpeech) entry.rig.group.remove(oldSpeech);
      this.disposeSprite(entry.plate);
      this.scene.remove(entry.rig.group);

      const newRig = buildFighterRig(snap.race, snap.appearance);
      applyAppearanceToRig(
        newRig,
        snap.race,
        snap.appearance,
        snap.equipped,
        snap.equipmentMeta,
        this.getRemoteFusionVisual(snap),
      );
      newRig.group.position.copy(pos);
      newRig.group.rotation.y = rot;
      this.scene.add(newRig.group);
      entry.rig = newRig;
      entry.plate = null;
      entry.plateKey = '';
      entry.shieldMesh = null;
      entry.shenlongOrbitGroup = null;
      entry.savedGiColor = null;
      entry.savedAccentColor = null;
      if (oldSpeech && Date.now() < entry.speechUntil) {
        newRig.group.add(oldSpeech);
      }
      entry.visualKey = visualKey;
    } else if (entry.visualKey !== visualKey) {
      entry.savedGiColor = null;
      entry.savedAccentColor = null;
      applyAppearanceToRig(
        entry.rig,
        snap.race,
        snap.appearance,
        snap.equipped,
        snap.equipmentMeta,
        this.getRemoteFusionVisual(snap),
      );
      entry.visualKey = visualKey;
    }
    this.updateRemoteNameplate(entry);
  }

  setVirtualMove(x: number, y: number): void {
    this.virtualMove.x = clamp(x, -1, 1);
    this.virtualMove.y = clamp(y, -1, 1);
  }

  setVirtualVertical(ascend: boolean, descend: boolean): void {
    this.virtualAscend = ascend;
    this.virtualDescend = descend;
  }

  triggerJump(): void {
    this.handleJumpOrFlyUp();
  }

  triggerCycleTarget(): void {
    this.cycleTarget();
  }

  triggerInteract(): void {
    this.handleInteractOrDash();
  }

  private handleJumpOrFlyUp(): void {
    if (!this.playerState || this.playerState.isDead || this.skillLockTimer > 0) return;
    if (this.playerState.isFlying) {
      return;
    }
    if (this.isGrounded) {
      this.velY = 10.5;
      this.isGrounded = false;
      this.jumpCount = 1;
      soundEngine.playDash();
    } else if (this.jumpCount < 2) {
      this.velY = 10.0;
      this.jumpCount = 2;
      soundEngine.playDash();
      this.spawnBurst(this.playerRig.group.position, '#e2e8f0', 8);
    }
  }

  toggleFlight(): void {
    if (!this.playerState || this.playerState.isDead || this.skillLockTimer > 0) return;
    const now = Date.now();
    if (now < this.localFlightReadyAt) return;
    if (!this.playerState.isFlying && this.playerState.stats.ki < 8) {
      this.cb.onToast('Ki insuficiente para volar.', 'warn');
      return;
    }
    this.localFlightReadyAt = now + COMBAT_CONSTANTS.FLIGHT_COOLDOWN_MS;
    this.playerState.actionCooldowns = {
      ...this.playerState.actionCooldowns,
      flightUntil: this.localFlightReadyAt,
    };
    this.playerState.isFlying = !this.playerState.isFlying;
    if (this.playerState.isFlying) {
      this.setCharging(false);
      this.velY = 4.0;
      this.isGrounded = false;
      this.cb.onToast('Vuelo 3D activado (consume Ki).', 'info');
    } else {
      this.cb.onToast('Vuelo desactivado.', 'info');
    }
    this.cb.onPlayerUpdate({ ...this.playerState });
    this.sendMoveNow();
  }

  setCharging(active: boolean): void {
    if (!this.playerState) return;
    if (!active && !this.isChargingLocal) return;
    const now = Date.now();
    if (active) {
      if (this.playerState.isDead || this.skillLockTimer > 0) return;
      if (this.isChargingLocal) return;
      if (now < this.localChargeReadyAt) return;
      if (this.playerState.isFlying) {
        this.playerState.isFlying = false;
      }
      this.chargePulseTimer = 0.05;
    } else {
      this.localChargeReadyAt = now + COMBAT_CONSTANTS.CHARGE_COOLDOWN_MS;
      this.playerState.actionCooldowns = {
        ...this.playerState.actionCooldowns,
        chargeUntil: this.localChargeReadyAt,
      };
    }
    this.isChargingLocal = active;
    this.playerState.isCharging = active;
    soundEngine.setChargeHum(active);
    this.cb.onPlayerUpdate({ ...this.playerState });
    this.sendMoveNow();
    void fetch('/api/charge/tick', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ playerId: this.playerState.id, isCharging: active }),
    })
      .then((r) => r.json())
      .then((data: { ok?: boolean; player?: PlayerState }) => {
        if (!this.playerState) return;
        if (data.ok === false && active) {
          this.isChargingLocal = false;
          this.playerState.isCharging = false;
          soundEngine.setChargeHum(false);
          if (data.player?.actionCooldowns?.chargeUntil) {
            this.localChargeReadyAt = Math.max(this.localChargeReadyAt, data.player.actionCooldowns.chargeUntil);
          }
          this.cb.onPlayerUpdate({ ...this.playerState });
        }
      })
      .catch(() => {
        // ignore transient errors
      });
  }

  private cycleTarget(): void {
    const alive = [...this.mobRigs.values()]
      .filter((m) => m.state.alive && this.isMobVisibleHere(m.state))
      .sort(
        (a, b) =>
          distance3D(this.playerRig.group.position, a.state.position) -
          distance3D(this.playerRig.group.position, b.state.position),
      );
    if (alive.length === 0) {
      this.lockedMobId = null;
      this.cb.onTargetUpdate(null);
      return;
    }
    const curIdx = alive.findIndex((m) => m.state.instanceId === this.lockedMobId);
    const next = alive[(curIdx + 1) % alive.length];
    this.lockedMobId = next.state.instanceId;
    this.cb.onTargetUpdate({ ...next.state });
  }

  private getOrAutoTarget(maxRange: number): MobState | null {
    if (this.lockedMobId) {
      const entry = this.mobRigs.get(this.lockedMobId);
      if (entry && entry.state.alive && this.isMobVisibleHere(entry.state)) return entry.state;
    }
    const nearest = [...this.mobRigs.values()]
      .filter(
        (m) =>
          m.state.alive &&
          this.isMobVisibleHere(m.state) &&
          distance3D(this.playerRig.group.position, m.state.position) <= maxRange,
      )
      .sort(
        (a, b) =>
          distance3D(this.playerRig.group.position, a.state.position) -
          distance3D(this.playerRig.group.position, b.state.position),
      )[0];
    if (nearest) {
      this.lockedMobId = nearest.state.instanceId;
      this.cb.onTargetUpdate({ ...nearest.state });
      return nearest.state;
    }
    return null;
  }

  triggerDash(): void {
    if (!this.playerState || this.playerState.isDead || this.skillLockTimer > 0) return;
    const auraCol = RACE_CONFIGS[this.playerState.race].auraColor;
    const originPos = this.playerRig.group.position.clone();
    this.vfx.spawnAfterimage(this.playerRig.group, auraCol, 0.28);
    this.vfx.spawnShockwaveRing(originPos, auraCol, { startScale: 0.45, endScale: 3.1, duration: 0.28 });
    const target = this.getOrAutoTarget(28);
    if (target) {
      const dx = target.position.x - this.playerRig.group.position.x;
      const dz = target.position.z - this.playerRig.group.position.z;
      const dist = Math.hypot(dx, dz) || 1;
      const move = Math.min(Math.max(0, dist - 2.6), 14);
      // Spawn an intermediate dash speed-ghost halfway along the blink
      if (move > 4) {
        const mid = new THREE.Group();
        mid.position.set(originPos.x + (dx / dist) * (move * 0.5), originPos.y, originPos.z + (dz / dist) * (move * 0.5));
        mid.rotation.y = Math.atan2(dx, dz);
        this.vfx.spawnAfterimage(mid, '#ffffff', 0.22);
      }
      this.playerRig.group.position.x += (dx / dist) * move;
      this.playerRig.group.position.z += (dz / dist) * move;
      this.playerRig.group.rotation.y = Math.atan2(dx, dz);
      this.vfx.spawnShockwaveRing(this.playerRig.group.position, '#ffffff', {
        startScale: 0.4,
        endScale: 3.4,
        duration: 0.26,
      });
      this.vfx.spawnImpactSparks(this.playerRig.group.position, auraCol, 8, 9);
    } else {
      const fx = Math.sin(this.playerRig.group.rotation.y);
      const fz = Math.cos(this.playerRig.group.rotation.y);
      this.playerRig.group.position.x += fx * 9;
      this.playerRig.group.position.z += fz * 9;
      this.vfx.spawnShockwaveRing(this.playerRig.group.position, '#f8fafc', {
        startScale: 0.4,
        endScale: 3.0,
        duration: 0.25,
      });
    }
    soundEngine.playDash();
    this.shakeIntensity = Math.max(this.shakeIntensity, 0.16);
    this.fovKick = Math.max(this.fovKick, 4.5);
  }

  private handleInteractOrDash(): void {
    if (!this.playerState) return;
    const zone = ZONES[this.currentZoneId];
    const pPos = this.playerRig.group.position;

    // Dragon Ball pickup first
    for (const entry of this.dragonBallMeshes.values()) {
      const d = Math.hypot(pPos.x - entry.data.position.x, pPos.z - entry.data.position.z);
      if (d < 5.2) {
        void this.collectDragonBall(entry.data.id);
        return;
      }
    }

    // Altar de Shenlong (EXCLUSIVO de Aldea Aru)
    if (
      this.currentZoneId === 'pueblo_aru' &&
      (this.playerState?.currentSubZoneId ?? 'aldea_aru') === 'aldea_aru' &&
      zone.altarPos
    ) {
      const dAltar = Math.hypot(pPos.x - zone.altarPos.x, pPos.z - zone.altarPos.z);
      if (dAltar < 6.2) {
        this.cb.onOpenWish();
        return;
      }
    }

    // Planta de Semillas del Ermitaño (EXCLUSIVA de Aldea Aru)
    if (
      this.currentZoneId === 'pueblo_aru' &&
      (this.playerState?.currentSubZoneId ?? 'aldea_aru') === 'aldea_aru' &&
      this.senzuPlantRig
    ) {
      const dPlant = Math.hypot(
        pPos.x - ARU_SENZU_PLANT_POS.x,
        pPos.z - ARU_SENZU_PLANT_POS.z,
      );
      if (dPlant < 6.4) {
        this.cb.onOpenSenzuPlant?.();
        return;
      }
    }

    // Spaceship (Planetas / Zonas)
    const dShip = Math.hypot(pPos.x - zone.spaceshipPos.x, pPos.z - zone.spaceshipPos.z);
    if (dShip < 6.4) {
      this.cb.onOpenMap();
      return;
    }

    // Check NPC (omitido en Cumbre de Karin porque Maestro Karin está en lo alto de la torre)
    if (this.playerState.currentSubZoneId !== 'torre_karin') {
      const dNpc = Math.hypot(pPos.x - zone.npc.position.x, pPos.z - zone.npc.position.z);
      if (dNpc < 6.5) {
        void this.interactNpc();
        return;
      }
    }

    // Check Yajirobe (Exclusivo de Torre de Karin, junto al Maestro Karin)
    if (this.adventureNpcPos && this.adventureNpcRig) {
      const dAdv = Math.hypot(pPos.x - this.adventureNpcPos.x, pPos.z - this.adventureNpcPos.z);
      const dyAdv = Math.abs(pPos.y - this.adventureNpcPos.y);
      if (dAdv < 6.5 && dyAdv < 6.0) {
        this.cb.onOpenAdventures?.();
        return;
      }
    }

    // Check Uranai Baba & Trunks del Futuro (Planeta Yardrat)
    if (this.currentZoneId === 'planeta_yardrat') {
      const dUb = Math.hypot(pPos.x - URANAI_BABA_POS.x, pPos.z - URANAI_BABA_POS.z);
      if (dUb < 6.5) {
        this.cb.onOpenUranaiBaba?.();
        return;
      }
      const dTr = Math.hypot(pPos.x - TRUNKS_FUTURE_POS.x, pPos.z - TRUNKS_FUTURE_POS.z);
      const dPortal = Math.hypot(pPos.x - TRUNKS_PORTAL_POS.x, pPos.z - TRUNKS_PORTAL_POS.z);
      if (dTr < 6.5 || dPortal < 5.8) {
        this.cb.onOpenTrunksRaid?.();
        return;
      }
    }

    // Inside Habitación del Tiempo: exit portal back to Cumbre de Karin
    if (this.currentZoneId === 'habitacion_tiempo') {
      if (Math.hypot(pPos.x, pPos.z - 14) < 6.8) {
        void this.exitTimeChamber();
        return;
      }
      this.triggerDash();
      return;
    }

    // Check Upa / Maestro Karin / Kamisama / Kaiosama / Puerta Habitación del Tiempo
    if (this.playerState.currentSubZoneId === 'torre_karin') {
      if (this.elevatedDeck === 'karin') {
        if (Math.hypot(pPos.x - KARIN_TOWER_POS.x, pPos.z - (KARIN_TOWER_POS.z - 5.2)) < 5.8) {
          void this.interactKarinMaster();
          return;
        }
      } else if (this.elevatedDeck === 'kami') {
        if (Math.hypot(pPos.x - (KARIN_TOWER_POS.x - 8.2), pPos.z - (KARIN_TOWER_POS.z - 3.6)) < 5.5) {
          this.cb.onOpenMaster?.({
            name: 'Kamisama',
            title: 'Guardián de la Tierra',
            zoneName: 'Palacio de Kamisama',
          });
          return;
        }
        if (Math.hypot(pPos.x - (KARIN_TOWER_POS.x + 8.2), pPos.z - (KARIN_TOWER_POS.z - 3.6)) < 5.5) {
          this.cb.onOpenMaster?.({
            name: 'Kaiosama del Norte',
            title: 'Maestro Celestial',
            zoneName: 'Palacio de Kamisama',
          });
          return;
        }
        if (Math.hypot(pPos.x - KARIN_TOWER_POS.x, pPos.z - (KARIN_TOWER_POS.z - 12.8)) < 6.0) {
          void this.enterTimeChamber();
          return;
        }
      } else if (Math.hypot(pPos.x - KARIN_TOWER_NPC_POS.x, pPos.z - KARIN_TOWER_NPC_POS.z) < 6.8) {
        this.cb.onOpenKarinTower?.();
        return;
      }
    }

    // Check dynamic intra-planet area portals
    for (const p of this.portalRigs) {
      const portal = p.portal;
      const d = Math.hypot(pPos.x - portal.position.x, pPos.z - portal.position.z);
      if (d < 6.8) {
        if (portal.targetSubZoneId) {
          void this.travelSubZone(portal.targetSubZoneId);
        } else {
          void this.travelZone(portal.targetZoneId);
        }
        return;
      }
    }

    this.triggerDash();
  }

  async triggerMelee(): Promise<void> {
    if (!this.playerState || this.playerState.isDead || this.playerState.stats.hp <= 0 || this.skillLockTimer > 0) return;
    if (this.currentZoneId === 'habitacion_tiempo') {
      this.cb.onToast('Habitación del Tiempo: zona AFK pacífica sin combate.', 'info');
      return;
    }
    const now = Date.now();
    if (now < this.localMeleeReadyAt) return;
    if (this.meleeComboQueueStep > 0) return;
    this.setCharging(false);
    // Execute the full 3-hit M1 combo animation seamlessly (0 -> 1 -> 2),
    // with NO short cooldown between hits and a 1.0s cooldown after hit 3.
    this.meleeComboQueueStep = 1;
    this.meleeComboStepTimer = 0.19;
    await this.executeMeleeStep(0);
  }

  private async executeMeleeStep(step: number): Promise<void> {
    if (!this.playerState || this.playerState.isDead || this.playerState.stats.hp <= 0) return;
    const now = Date.now();
    const comboHits = COMBAT_CONSTANTS.MELEE_COMBO_HITS;
    const isFinisher = step === comboHits - 1;
    if (isFinisher) {
      this.localMeleeReadyAt = now + COMBAT_CONSTANTS.MELEE_COMBO_FINISHER_COOLDOWN_MS;
      this.playerState.actionCooldowns = {
        ...this.playerState.actionCooldowns,
        meleeUntil: this.localMeleeReadyAt,
      };
      this.cb.onPlayerUpdate({ ...this.playerState });
    } else if (this.localMeleeReadyAt > 0 && now >= this.localMeleeReadyAt) {
      this.localMeleeReadyAt = 0;
    }
    const target = this.getOrAutoTarget(COMBAT_CONSTANTS.MELEE_RANGE + 5);
    this.attackComboVis = step;
    this.attackAnimMax = isFinisher ? 0.34 : step === 1 ? 0.21 : 0.19;
    this.attackAnimTimer = this.attackAnimMax;
    if (target) {
      const dx = target.position.x - this.playerRig.group.position.x;
      const dz = target.position.z - this.playerRig.group.position.z;
      this.playerRig.group.rotation.y = Math.atan2(dx, dz);
    }
    // High-impact 3-hit M1 combo arcs, speed lines, dust puffs & explosive finisher juice
    const pPos = this.playerRig.group.position;
    const yaw = this.playerRig.group.rotation.y;
    const auraCol = this.playerState.transformed
      ? RACE_CONFIGS[this.playerState.race].transformation.auraColor
      : RACE_CONFIGS[this.playerState.race].auraColor;
    if (step === 0) {
      // Hit 1: Snappy Left Jab with speed streak & crisp arc
      this.vfx.spawnSlashArc(pPos, yaw, '#fef08a', { heightOffset: 1.32, tiltZ: -0.45, startScale: 0.7, endScale: 2.0, duration: 0.18, spinSpeed: 12 });
      this.vfx.spawnSpeedLines(pPos, yaw, '#fef08a', 4, 1.3);
      this.vfx.spawnKiMotes(pPos, '#fef08a', 4, { speed: 4.8, scale: 0.45, heightOffset: 1.25, duration: 0.24 });
    } else if (step === 1) {
      // Hit 2: Deep Twisting Right Cross with opposite arc & afterimage
      this.vfx.spawnAfterimage(this.playerRig.group, auraCol, 0.2);
      this.vfx.spawnSlashArc(pPos, yaw, auraCol, { heightOffset: 1.4, tiltZ: 0.6, startScale: 0.76, endScale: 2.25, duration: 0.2, spinSpeed: -13 });
      this.vfx.spawnSpeedLines(pPos, yaw, auraCol, 5, 1.35);
      this.vfx.spawnDustPuff(pPos, '#e2e8f0', 3, { spread: 0.9, speed: 3.4, scale: 0.95, duration: 0.3 });
    } else {
      // Hit 3 (Finisher): Explosive Hurricane Kick / Dragon Burst -> triggers 1s cooldown!
      this.vfx.spawnAfterimage(this.playerRig.group, '#fbbf24', 0.3);
      this.vfx.spawnSlashArc(pPos, yaw, '#facc15', { heightOffset: 1.62, tiltZ: 0.26, startScale: 0.88, endScale: 2.8, duration: 0.3, spinSpeed: 15 });
      this.vfx.spawnSlashArc(pPos, yaw + Math.PI, '#ffffff', { heightOffset: 1.45, tiltZ: -0.35, startScale: 0.78, endScale: 2.45, duration: 0.26, spinSpeed: -12, forwardOffset: 0.35 });
      this.vfx.spawnShockwaveRing(pPos, '#fde047', { startScale: 0.5, endScale: 4.2, duration: 0.34 });
      this.vfx.spawnSpeedLines(pPos, yaw, '#facc15', 8, 1.55);
      this.vfx.spawnDustPuff(pPos, '#f1f5f9', 6, { spread: 1.45, speed: 5.5, scale: 1.25, duration: 0.44 });
      this.vfx.spawnKiMotes(pPos, '#facc15', 11, { speed: 6.8, rise: 6.0, scale: 0.7, heightOffset: 0.95, duration: 0.46 });
      this.fovKick = Math.max(this.fovKick, 4.0);
    }
    await this.sendCombatAction({
      action: 'melee',
      targetMobId: target?.instanceId,
    });
  }

  async triggerKiBlast(): Promise<void> {
    if (!this.playerState || this.playerState.isDead || this.playerState.stats.hp <= 0 || this.skillLockTimer > 0) return;
    if (this.currentZoneId === 'habitacion_tiempo') {
      this.cb.onToast('Habitación del Tiempo: zona AFK pacífica sin combate.', 'info');
      return;
    }
    const now = Date.now();
    if (now < this.localKiBlastReadyAt) return;
    if (this.playerState.stats.ki < COMBAT_CONSTANTS.KI_BLAST_COST) {
      this.cb.onToast('Ki insuficiente. Mantén C para recargar.', 'warn');
      return;
    }
    this.setCharging(false);
    this.localKiBlastReadyAt = now + COMBAT_CONSTANTS.KI_BLAST_COOLDOWN_MS;
    this.playerState.actionCooldowns = {
      ...this.playerState.actionCooldowns,
      kiBlastUntil: this.localKiBlastReadyAt,
    };
    this.cb.onPlayerUpdate({ ...this.playerState });

    const target = this.getOrAutoTarget(COMBAT_CONSTANTS.KI_BLAST_RANGE);
    if (target) {
      const dx = target.position.x - this.playerRig.group.position.x;
      const dz = target.position.z - this.playerRig.group.position.z;
      this.playerRig.group.rotation.y = Math.atan2(dx, dz);
    }

    // Dragon Ball palm-thrust Ki blast animation + luminous muzzle flash & particles
    this.kiBlastHand = (this.kiBlastHand + 1) % 2;
    this.kiBlastAnimMax = 0.38;
    this.kiBlastAnimTimer = this.kiBlastAnimMax;
    const yaw = this.playerRig.group.rotation.y;
    const blastColor = RACE_CONFIGS[this.playerState.race].kiBlastColor;
    const handSide = this.kiBlastHand === 0 ? 0.34 : -0.34;
    const handPos = {
      x: this.playerRig.group.position.x + Math.sin(yaw) * 1.18 + Math.cos(yaw) * handSide,
      y: this.playerRig.group.position.y + 1.38,
      z: this.playerRig.group.position.z + Math.cos(yaw) * 1.18 - Math.sin(yaw) * handSide,
    };
    this.vfx.spawnHitFlash(handPos, blastColor, 2.8, 0.16, 0);
    this.vfx.spawnShockwaveRing(handPos, blastColor, {
      startScale: 0.18,
      endScale: 1.55,
      duration: 0.22,
      vertical: true,
      yaw,
      heightOffset: 0,
    });
    this.vfx.spawnKiMotes(handPos, blastColor, 6, { speed: 5.5, scale: 0.52, heightOffset: 0, duration: 0.28 });
    this.vfx.spawnSpeedLines(handPos, yaw, blastColor, 3, 0);
    this.vfx.spawnImpactSparks(handPos, blastColor, 8, 9.5, 0);
    this.shakeIntensity = Math.max(this.shakeIntensity, 0.14);

    await this.sendCombatAction({
      action: 'ki_blast',
      targetMobId: target?.instanceId,
    });
  }

  private clearSkillLock(): void {
    this.skillLockTimer = 0;
    this.skillLockMax = 0.5;
    this.skillLockCategory = '';
    this.skillLockVfx = '';
    this.skillLockName = '';
    this.skillLockColor = '#38bdf8';
    this.kiBlastAnimTimer = 0;
    this.pendingSkillCast = null;
    this.vfx.clearChargeEffect();
    this.cb.onCastLock?.(null);
  }

  async triggerSkill(slot: SkillSlot): Promise<void> {
    if (!this.playerState || this.playerState.isDead || this.playerState.stats.hp <= 0) return;
    if (this.skillLockTimer > 0 || this.pendingSkillCast) {
      return;
    }

    const skill = getNroSkillBySlot(this.playerState.race, slot);
    if (!skill) return;

    // Validate locally before applying any cast-lock, aura, or charge VFX
    const level = getPlayerSkillLevel(this.playerState.skillLevels, skill);
    if (level <= 0) {
      this.cb.onToast(`Aún no has aprendido ${skill.name}. Compra su Libro de Técnica con tu Maestro.`, 'warn');
      return;
    }

    const now = Date.now();
    const cdUntil = this.playerState.cooldowns?.[slot] ?? 0;
    if (now < cdUntil) {
      const rem = Math.max(1, Math.ceil((cdUntil - now) / 1000));
      this.cb.onToast(`${skill.name} en enfriamiento (${rem}s).`, 'warn');
      return;
    }

    // Powering down a transformation should happen immediately with no cast-lock/charge sphere
    if (skill.category === 'transform' && this.playerState.transformed) {
      this.setCharging(false);
      await this.sendCombatAction({
        action: 'skill',
        skillSlot: slot,
      });
      return;
    }

    const kiCost = calcSkillKiCost(skill, level, this.playerState.stats.maxKi);
    if (this.playerState.stats.ki < kiCost) {
      this.cb.onToast(`Ki insuficiente (${kiCost} KI requerido).`, 'warn');
      return;
    }

    this.setCharging(false);
    const target = this.getOrAutoTarget(Math.max(24, skill.range));
    if (target) {
      const dx = target.position.x - this.playerRig.group.position.x;
      const dz = target.position.z - this.playerRig.group.position.z;
      this.playerRig.group.rotation.y = Math.atan2(dx, dz);
    }
    const aimDir: Vec3 = {
      x: Math.sin(this.playerRig.group.rotation.y),
      y: 0,
      z: Math.cos(this.playerRig.group.rotation.y),
    };

    const rawCastMs = Math.round(skill.castTimeSec * 1000);
    const isChargedSkill =
      skill.category === 'beam' ||
      skill.category === 'pierce_beam' ||
      skill.category === 'secret_line' ||
      skill.category === 'ultimate_aoe' ||
      skill.category === 'aoe_orb' ||
      skill.category === 'vortex' ||
      skill.category === 'self_destruct';

    const lockMs =
      skill.category === 'melee'
        ? 320
        : skill.category === 'ultimate_aoe' || skill.category === 'self_destruct'
          ? Math.max(1500, rawCastMs + 360)
          : skill.category === 'pierce_beam' || skill.category === 'secret_line' || skill.category === 'vortex'
            ? Math.max(1050, rawCastMs + 320)
            : skill.category === 'beam' || skill.category === 'aoe_orb'
              ? Math.max(820, rawCastMs + 300)
              : skill.category === 'barrage' ||
                  skill.category === 'precision' ||
                  skill.category === 'bind' ||
                  skill.category === 'chocolate'
                ? Math.max(520, rawCastMs + 240)
                : Math.max(460, rawCastMs + 200);

    this.skillLockMax = lockMs / 1000;
    this.skillLockTimer = this.skillLockMax;
    this.skillLockCategory = skill.category;
    this.skillLockVfx = skill.vfxKind;
    this.skillLockName = skill.name;
    this.skillLockColor = skill.color;
    this.cb.onCastLock?.({
      name: skill.name,
      color: skill.color,
      pct: 100,
      remainingSec: this.skillLockTimer,
    });

    if (isChargedSkill) {
      // Hold off sending the server damage/VFX action until the charge animation reaches release!
      const releaseAtProgress =
        skill.category === 'ultimate_aoe' || skill.category === 'self_destruct' ? 0.72 : 0.72;
      this.pendingSkillCast = {
        slot,
        targetMobId: target?.instanceId,
        aimDir,
        releaseAtProgress,
        released: false,
        category: skill.category,
      };
      return;
    }

    await this.sendCombatAction({
      action: 'skill',
      skillSlot: slot,
      targetMobId: target?.instanceId,
      aimDirOverride: aimDir,
    });
  }

  async useItem(kind: 'use_senzu' | 'use_capsule'): Promise<void> {
    if (!this.playerState || this.playerState.isDead || this.playerState.stats.hp <= 0) return;
    await this.sendCombatAction({ action: kind });
  }

  async toggleUniqueTransform(): Promise<void> {
    if (!this.playerState || this.playerState.isDead) return;
    try {
      const res = await fetch('/api/transform/unique-toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId: this.playerState.id }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        reason?: string;
        message?: string;
        player?: PlayerState;
      };
      if (data.ok && data.player) {
        this.playerState = data.player;
        this.persistLocal(data.player);
        this.cb.onPlayerUpdate(data.player);
        soundEngine.playTransform(Boolean(data.player.uniqueTransformActive));
        if (data.player.uniqueTransformActive) {
          const uCfg = UNIQUE_TRANSFORM_CONFIGS[data.player.race];
          this.shakeIntensity = Math.max(this.shakeIntensity, 0.35);
          this.vfx.spawnImpactSparks(
            this.playerRig.group.position,
            uCfg.auraColor,
            18,
            12,
            0.55,
          );
        }
        if (data.message) this.cb.onToast(data.message, 'success');
      } else if (data.reason) {
        this.cb.onToast(data.reason, 'warn');
      }
    } catch {
      this.cb.onToast('Error al activar la transformación única.', 'warn');
    }
  }

  async upgradeStat(stat: StatKey): Promise<void> {
    if (!this.playerState) return;
    try {
      const res = await fetch('/api/stats/upgrade', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId: this.playerState.id, stat }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        reason?: string;
        player?: PlayerState;
      };
      if (data.ok && data.player) {
        this.playerState = data.player;
        this.persistLocal(data.player);
        this.cb.onPlayerUpdate(data.player);
        soundEngine.playLoot();
      } else if (data.reason) {
        this.cb.onToast(data.reason, 'warn');
      }
    } catch {
      this.cb.onToast('Error al mejorar estadística.', 'warn');
    }
  }

  private hasReadyKarinQuest(): boolean {
    const player = this.playerState;
    if (!player || player.currentSubZoneId !== 'torre_karin') return false;
    const starterQ = QUEST_CHAIN[player.questIndex];
    if (starterQ && starterQ.npcZoneId === 'montana_paozu' && player.questReadyToTurnIn) {
      return true;
    }
    const sIdx = clamp(Math.round(player.storyQuestIndex ?? 0), 0, MAIN_QUEST_CHAIN_26.length);
    const sq = MAIN_QUEST_CHAIN_26[sIdx];
    if (!sq || sq.subZoneId !== 'torre_karin') return false;
    const req = getStoryQuestRequirement(sq);
    const prog =
      player.storyQuestProgress && player.storyQuestProgress.questIndex === sIdx
        ? player.storyQuestProgress
        : { questIndex: sIdx, kills: 0, bossKills: 0 };
    const curVal =
      req.kind === 'explore' ? 1 : req.kind === 'boss' ? prog.bossKills : prog.kills;
    return curVal >= req.target;
  }

  async interactKarinMaster(): Promise<void> {
    if (!this.playerState) return;
    if (this.hasReadyKarinQuest()) {
      await this.interactNpc('Maestro Karin');
      return;
    }
    this.cb.onOpenMaster?.({
      name: 'Maestro Karin',
      title: 'Sabio de la Torre Sagrada',
      zoneName: 'Santuario de Karin',
    });
  }

  async interactNpc(speakerOverride?: string): Promise<boolean> {
    if (!this.playerState) return false;
    const speakerName = speakerOverride ?? ZONES[this.currentZoneId].npc.name;
    const isGranPatriarca =
      !speakerOverride && ZONES[this.currentZoneId].npc.id === 'gran_patriarca';
    try {
      const res = await fetch('/api/quest/interact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId: this.playerState.id }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        message: string;
        completed?: boolean;
        player?: PlayerState;
      };
      if (data.player) {
        this.playerState = data.player;
        this.persistLocal(data.player);
        this.cb.onPlayerUpdate(data.player);
        this.rebuildPortals();
      }
      if (data.completed) {
        soundEngine.playQuestComplete();
        this.cb.onDialogue(speakerName, data.message, true);
        return true;
      }
      if (isGranPatriarca) {
        this.cb.onOpenGranPatriarca?.();
        return false;
      }
      this.cb.onDialogue(speakerName, data.message, data.completed);
      return false;
    } catch {
      if (isGranPatriarca) {
        this.cb.onOpenGranPatriarca?.();
        return false;
      }
      this.cb.onToast('No se pudo hablar con el maestro.', 'warn');
      return false;
    }
  }

  async unlockPowerLimit(): Promise<{ ok: boolean; message?: string }> {
    if (!this.playerState) return { ok: false };
    try {
      const res = await fetch('/api/npc/gran-patriarca/unlock-limit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId: this.playerState.id }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        reason?: string;
        message?: string;
        player?: PlayerState;
      };
      if (data.ok && data.player) {
        this.playerState = data.player;
        this.persistLocal(data.player);
        this.cb.onPlayerUpdate(data.player);
        soundEngine.playTransform(true);
        this.cb.onToast(data.message ?? '¡Límite de poder desbloqueado!', 'success');
        return { ok: true, message: data.message };
      }
      this.cb.onToast(data.reason ?? 'No puedes desbloquear tu límite aún.', 'warn');
      return { ok: false, message: data.reason };
    } catch {
      this.cb.onToast('Error al hablar con El Gran Patriarca.', 'warn');
      return { ok: false };
    }
  }

  async buyGemShopItem(offerId: string): Promise<{ ok: boolean; message?: string }> {
    if (!this.playerState) return { ok: false };
    try {
      const res = await fetch('/api/shop/gems/buy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId: this.playerState.id, offerId }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        reason?: string;
        message?: string;
        player?: PlayerState;
      };
      if (data.ok && data.player) {
        this.playerState = data.player;
        this.persistLocal(data.player);
        this.cb.onPlayerUpdate(data.player);
        soundEngine.playLoot();
        this.cb.onToast(data.message ?? 'Compra realizada con Cristales.', 'success');
        return { ok: true, message: data.message };
      }
      this.cb.onToast(data.reason ?? 'No tienes suficientes Cristales Divinos.', 'warn');
      return { ok: false, message: data.reason };
    } catch {
      this.cb.onToast('Error en la Tienda de Cristales.', 'warn');
      return { ok: false };
    }
  }

  async buyShopItem(itemId: ItemId): Promise<void> {
    if (!this.playerState) return;
    try {
      const res = await fetch('/api/shop/buy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId: this.playerState.id, itemId }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        reason?: string;
        message?: string;
        player?: PlayerState;
      };
      if (data.ok && data.player) {
        this.playerState = data.player;
        this.persistLocal(data.player);
        this.cb.onPlayerUpdate(data.player);
        soundEngine.playLoot();
        this.cb.onToast(data.message ?? 'Compra realizada.', 'success');
      } else {
        this.cb.onToast(data.reason ?? 'No se pudo comprar.', 'warn');
      }
    } catch {
      this.cb.onToast('Error al conectar con la tienda.', 'warn');
    }
  }

  async toggleEquipItem(itemId: ItemId): Promise<void> {
    if (!this.playerState) return;
    try {
      const res = await fetch('/api/inventory/equip', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId: this.playerState.id, itemId }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        reason?: string;
        message?: string;
        player?: PlayerState;
      };
      if (data.ok && data.player) {
        this.playerState = data.player;
        this.savedGiColor = null;
        this.savedAccentColor = null;
        applyAppearanceToRig(
          this.playerRig,
          data.player.race,
          data.player.appearance,
          data.player.equipped,
          data.player.equipmentMeta,
          this.getLocalFusionVisual(data.player),
        );
        this.persistLocal(data.player);
        this.cb.onPlayerUpdate(data.player);
        soundEngine.playLoot();
        this.cb.onToast(data.message ?? 'Equipo actualizado.', 'success');
      } else {
        this.cb.onToast(data.reason ?? 'No se pudo equipar.', 'warn');
      }
    } catch {
      this.cb.onToast('Error al equipar.', 'warn');
    }
  }

  async upgradeEquipmentStar(itemId: ItemId): Promise<{ ok: boolean; upgraded?: boolean; message?: string }> {
    if (!this.playerState) return { ok: false };
    try {
      const res = await fetch('/api/equipment/upgrade', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId: this.playerState.id, itemId }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        upgraded?: boolean;
        reason?: string;
        message?: string;
        player?: PlayerState;
      };
      if (data.ok && data.player) {
        this.playerState = data.player;
        this.savedGiColor = null;
        this.savedAccentColor = null;
        applyAppearanceToRig(
          this.playerRig,
          data.player.race,
          data.player.appearance,
          data.player.equipped,
          data.player.equipmentMeta,
          this.getLocalFusionVisual(data.player),
        );
        this.persistLocal(data.player);
        this.cb.onPlayerUpdate(data.player);
        if (data.upgraded) {
          soundEngine.playFusion();
          this.cb.onToast(data.message ?? '¡Mejora exitosa!', 'success');
        } else {
          soundEngine.playPlayerHurt();
          this.cb.onToast(data.message ?? 'Falló la mejora.', 'warn');
        }
        return { ok: true, upgraded: data.upgraded, message: data.message };
      }
      this.cb.onToast(data.reason ?? 'No se pudo mejorar.', 'warn');
      return { ok: false, message: data.reason };
    } catch {
      this.cb.onToast('Error al conectar con Bà Hạt Mít.', 'warn');
      return { ok: false };
    }
  }

  async buyAmulet(
    amuletId: AmuletId,
    durationKey: AmuletDurationKey,
  ): Promise<{ ok: boolean; message?: string }> {
    if (!this.playerState) return { ok: false };
    try {
      const res = await fetch('/api/amulets/buy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId: this.playerState.id, amuletId, durationKey }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        reason?: string;
        message?: string;
        player?: PlayerState;
      };
      if (data.ok && data.player) {
        this.playerState = data.player;
        this.persistLocal(data.player);
        this.cb.onPlayerUpdate(data.player);
        soundEngine.playFusion();
        this.cb.onToast(data.message ?? 'Amuleto activado.', 'success');
        return { ok: true, message: data.message };
      }
      this.cb.onToast(data.reason ?? 'No se pudo activar el amuleto.', 'warn');
      return { ok: false, message: data.reason };
    } catch {
      this.cb.onToast('Error al conectar con la Tienda de Amuletos.', 'warn');
      return { ok: false };
    }
  }

  async harvestSenzuPlant(): Promise<{ ok: boolean; message?: string }> {
    if (!this.playerState) return { ok: false };
    try {
      const res = await fetch('/api/senzu/harvest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId: this.playerState.id }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        reason?: string;
        message?: string;
        collected?: number;
        player?: PlayerState;
      };
      if (data.player) {
        this.playerState = data.player;
        this.persistLocal(data.player);
        this.cb.onPlayerUpdate(data.player);
      }
      if (data.ok) {
        soundEngine.playHeal();
        if (this.senzuPlantRig) {
          this.vfx.spawnShockwaveRing(
            new THREE.Vector3(
              ARU_SENZU_PLANT_POS.x,
              this.senzuPlantRig.group.position.y + 1.2,
              ARU_SENZU_PLANT_POS.z,
            ),
            '#4ade80',
            { startScale: 0.8, endScale: 7.5, duration: 0.55 },
          );
        }
        this.cb.onToast(data.message ?? 'Semillas recogidas.', 'success');
        return { ok: true, message: data.message };
      }
      this.cb.onToast(data.reason ?? 'Aún no hay semillas listas.', 'warn');
      return { ok: false, message: data.reason };
    } catch {
      this.cb.onToast('Error al recoger Semillas del Ermitaño.', 'warn');
      return { ok: false };
    }
  }

  async upgradeSenzuLevel(): Promise<{ ok: boolean; message?: string }> {
    if (!this.playerState) return { ok: false };
    try {
      const res = await fetch('/api/senzu/upgrade', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId: this.playerState.id }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        reason?: string;
        message?: string;
        player?: PlayerState;
      };
      if (data.player) {
        this.playerState = data.player;
        this.persistLocal(data.player);
        this.cb.onPlayerUpdate(data.player);
      }
      if (data.ok) {
        soundEngine.playHeal();
        this.cb.onToast(data.message ?? 'Mejora de Planta Senzu iniciada.', 'success');
        return { ok: true, message: data.message };
      }
      this.cb.onToast(data.reason ?? 'No se pudo mejorar la Planta Senzu.', 'warn');
      return { ok: false, message: data.reason };
    } catch {
      this.cb.onToast('Error al mejorar Semillas del Ermitaño.', 'warn');
      return { ok: false };
    }
  }

  async collectDragonBall(ballId: string): Promise<void> {
    if (!this.playerState) return;
    try {
      const res = await fetch('/api/dragonball/collect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId: this.playerState.id, ballId }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        reason?: string;
        star?: number;
        player?: PlayerState;
        dragonBalls?: WorldDragonBall[];
      };
      if (data.ok && data.player) {
        this.playerState = data.player;
        this.persistLocal(data.player);
        this.cb.onPlayerUpdate(data.player);
        if (data.dragonBalls) this.syncDragonBalls(data.dragonBalls);
        soundEngine.playQuestComplete();
        this.cb.onAnnouncement(
          `¡Encontraste la Esfera de ${data.star}★! (${data.player.dragonBalls.length}/7)`,
          'dragon',
        );
      } else if (data.reason) {
        this.cb.onToast(data.reason, 'warn');
      }
    } catch {
      this.cb.onToast('Error al recoger la Esfera.', 'warn');
    }
  }

  async grantWish(wishId: WishId, wishIds?: WishId[]): Promise<boolean> {
    if (!this.playerState) return false;
    try {
      const res = await fetch('/api/shenlong/wish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId: this.playerState.id, wishId, wishIds }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        reason?: string;
        message?: string;
        player?: PlayerState;
      };
      if (data.ok && data.player) {
        this.playerState = data.player;
        this.persistLocal(data.player);
        this.cb.onPlayerUpdate(data.player);
        this.rebuildPortals();
        soundEngine.playShenlongRoar();
        this.spawnSolarDome(this.playerRig.group.position, '#facc15');
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.7);
        this.cb.onToast(data.message ?? '¡Tu deseo se ha cumplido!', 'success');
        return true;
      }
      this.cb.onToast(data.reason ?? 'No se pudo invocar a Shenlong.', 'warn');
      return false;
    } catch {
      this.cb.onToast('Error al invocar a Shenlong.', 'warn');
      return false;
    }
  }

  async travelZone(targetZoneId: ZoneId): Promise<void> {
    if (!this.playerState) return;
    try {
      const res = await fetch('/api/zone/travel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId: this.playerState.id, targetZoneId }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        reason?: string;
        player?: PlayerState;
        mobs?: MobState[];
        loot?: LootDrop[];
        dragonBalls?: WorldDragonBall[];
        players?: RemotePlayerSnapshot[];
      };
      if (!data.ok || !data.player) {
        this.cb.onToast(data.reason ?? 'No puedes entrar a esa zona todavía.', 'warn');
        return;
      }
      const destName = ZONES[data.player.zoneId].name;
      this.cb.onZoneTransition(destName);
      soundEngine.playDash();

      window.setTimeout(() => {
        if (!data.player || this.destroyed) return;
        this.playerState = data.player;
        this.playerRig.group.position.set(
          data.player.position.x,
          data.player.position.y,
          data.player.position.z,
        );
        this.loadZoneVisuals(data.player.zoneId);
        if (data.mobs) this.syncMobs(data.mobs);
        if (data.loot) this.syncLoot(data.loot);
        if (data.dragonBalls) this.syncDragonBalls(data.dragonBalls);
        if (data.players) this.syncRemotePlayers(data.players);
        this.persistLocal(data.player);
        this.cb.onPlayerUpdate(data.player);
        this.cb.onToast(`Has aterrizado en ${destName}.`, 'success');
      }, 360);
      window.setTimeout(() => {
        this.cb.onZoneTransition(null);
      }, 1050);
    } catch {
      this.cb.onToast('Error al cruzar el portal.', 'warn');
    }
  }

  async enterExcursion(): Promise<boolean> {
    if (!this.playerState) return false;
    try {
      const res = await fetch('/api/excursion/enter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId: this.playerState.id }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        reason?: string;
        message?: string;
        player?: PlayerState;
        mobs?: MobState[];
        loot?: LootDrop[];
        dragonBalls?: WorldDragonBall[];
        players?: RemotePlayerSnapshot[];
      };
      if (!data.ok || !data.player) {
        this.cb.onToast(data.reason ?? 'Necesitas 1 Llave de Excursión.', 'warn');
        return false;
      }
      this.cb.onZoneTransition('Excursión Dimensional');
      soundEngine.playDash();
      window.setTimeout(() => {
        if (!data.player || this.destroyed) return;
        this.playerState = data.player;
        this.playerRig.group.position.set(
          data.player.position.x,
          data.player.position.y,
          data.player.position.z,
        );
        this.loadZoneVisuals('excursion_dimensional');
        if (data.mobs) this.syncMobs(data.mobs);
        if (data.loot) this.syncLoot(data.loot);
        this.syncDragonBalls([]);
        this.syncRemotePlayers([]);
        this.persistLocal(data.player);
        this.cb.onPlayerUpdate(data.player);
        this.cb.onToast(data.message ?? '¡Excursión Dimensional iniciada!', 'success');
      }, 360);
      window.setTimeout(() => {
        this.cb.onZoneTransition(null);
      }, 1050);
      return true;
    } catch {
      this.cb.onToast('Error al teletransportarse a la Excursión.', 'warn');
      return false;
    }
  }

  async enterRedRibbonRaid(): Promise<boolean> {
    if (!this.playerState) return false;
    try {
      const res = await fetch('/api/red-ribbon/enter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId: this.playerState.id }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        reason?: string;
        message?: string;
        player?: PlayerState;
        mobs?: MobState[];
        loot?: LootDrop[];
        dragonBalls?: WorldDragonBall[];
        players?: RemotePlayerSnapshot[];
      };
      if (!data.ok || !data.player) {
        this.cb.onToast(data.reason ?? 'No tienes entradas disponibles hoy para el Cuartel RR.', 'warn');
        return false;
      }
      this.cb.onZoneTransition('Cuartel Patrulla Roja');
      soundEngine.playDash();
      window.setTimeout(() => {
        if (!data.player || this.destroyed) return;
        this.playerState = data.player;
        this.playerRig.group.position.set(
          data.player.position.x,
          data.player.position.y,
          data.player.position.z,
        );
        this.loadZoneVisuals('cuartel_patrulla_roja');
        if (data.mobs) this.syncMobs(data.mobs);
        if (data.loot) this.syncLoot(data.loot);
        this.syncDragonBalls([]);
        this.syncRemotePlayers([]);
        this.persistLocal(data.player);
        this.cb.onPlayerUpdate(data.player);
        this.cb.onToast(data.message ?? '¡Asalto al Cuartel Patrulla Roja iniciado!', 'success');
      }, 360);
      window.setTimeout(() => {
        this.cb.onZoneTransition(null);
      }, 1050);
      return true;
    } catch {
      this.cb.onToast('Error al entrar al Cuartel Patrulla Roja.', 'warn');
      return false;
    }
  }

  async enterFutureRaid(difficulty: RaidDifficultyId): Promise<boolean> {
    if (!this.playerState) return false;
    try {
      const res = await fetch('/api/raid-futuro/enter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId: this.playerState.id, difficulty }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        reason?: string;
        message?: string;
        player?: PlayerState;
        mobs?: MobState[];
        loot?: LootDrop[];
        dragonBalls?: WorldDragonBall[];
        players?: RemotePlayerSnapshot[];
      };
      if (!data.ok || !data.player) {
        this.cb.onToast(data.reason ?? 'No puedes entrar a la Raid del Futuro.', 'warn');
        return false;
      }
      this.cb.onZoneTransition('Campo de Batalla del Futuro');
      soundEngine.playDash();
      window.setTimeout(() => {
        if (!data.player || this.destroyed) return;
        this.playerState = data.player;
        this.playerRig.group.position.set(
          data.player.position.x,
          data.player.position.y,
          data.player.position.z,
        );
        this.loadZoneVisuals('raid_futuro');
        if (data.mobs) this.syncMobs(data.mobs);
        if (data.loot) this.syncLoot(data.loot);
        this.syncDragonBalls([]);
        this.syncRemotePlayers([]);
        this.persistLocal(data.player);
        this.cb.onPlayerUpdate(data.player);
        this.cb.onToast(data.message ?? '¡Raid del Futuro iniciada! Zona 1/10.', 'success');
      }, 360);
      window.setTimeout(() => {
        this.cb.onZoneTransition(null);
      }, 1050);
      return true;
    } catch {
      this.cb.onToast('Error al iniciar la Raid del Futuro.', 'warn');
      return false;
    }
  }

  async leaveExcursion(): Promise<void> {
    if (!this.playerState) return;
    try {
      const res = await fetch('/api/excursion/leave', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId: this.playerState.id }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        reason?: string;
        message?: string;
        player?: PlayerState;
        mobs?: MobState[];
        loot?: LootDrop[];
        dragonBalls?: WorldDragonBall[];
        players?: RemotePlayerSnapshot[];
      };
      if (!data.ok || !data.player) {
        this.cb.onToast(data.reason ?? 'No se pudo salir de la Excursión.', 'warn');
        return;
      }
      const destName = ZONES[data.player.zoneId].name;
      this.cb.onZoneTransition(destName);
      soundEngine.playDash();
      window.setTimeout(() => {
        if (!data.player || this.destroyed) return;
        this.playerState = data.player;
        this.playerRig.group.position.set(
          data.player.position.x,
          data.player.position.y,
          data.player.position.z,
        );
        this.loadZoneVisuals(data.player.zoneId);
        if (data.mobs) this.syncMobs(data.mobs);
        if (data.loot) this.syncLoot(data.loot);
        if (data.dragonBalls) this.syncDragonBalls(data.dragonBalls);
        if (data.players) this.syncRemotePlayers(data.players);
        this.persistLocal(data.player);
        this.cb.onPlayerUpdate(data.player);
        this.cb.onToast(data.message ?? `Has regresado a ${destName}.`, 'success');
      }, 360);
      window.setTimeout(() => {
        this.cb.onZoneTransition(null);
      }, 1050);
    } catch {
      this.cb.onToast('Error al salir de la Excursión.', 'warn');
    }
  }

  async challengeMrPopo(): Promise<boolean> {
    if (!this.playerState) return false;
    try {
      const res = await fetch('/api/time-chamber/challenge-popo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId: this.playerState.id }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        reason?: string;
        message?: string;
        mob?: MobState;
        alreadyActive?: boolean;
      };
      if (!data.ok || !data.mob) {
        this.cb.onToast(data.reason ?? 'No se pudo invocar a Mr. Popo.', 'warn');
        return false;
      }
      this.upsertMob(data.mob);
      this.lockedMobId = data.mob.instanceId;
      this.cb.onTargetUpdate({ ...data.mob });
      if (!data.alreadyActive) {
        const spawnVec = new THREE.Vector3(
          data.mob.position.x,
          data.mob.position.y,
          data.mob.position.z,
        );
        this.vfx.spawnEnergyPillar(spawnVec, '#dc2626', { height: 22, radius: 1.85, duration: 0.9 });
        this.vfx.spawnLightningStrike(spawnVec, '#facc15', 2.4, 5);
        this.vfx.spawnHitFlash(spawnVec, '#ffffff', 7.0, 0.34, 1.2);
        this.vfx.spawnShockwaveRing(spawnVec, '#facc15', {
          startScale: 0.6,
          endScale: 8.5,
          duration: 0.55,
        });
        this.vfx.spawnDustPuff(spawnVec, '#f8fafc', 7, {
          spread: 1.8,
          speed: 5.2,
          scale: 1.35,
          duration: 0.5,
        });
        soundEngine.playTransform(true);
      }
      if (data.message) {
        this.cb.onToast(data.message, data.alreadyActive ? 'info' : 'success');
      }
      return true;
    } catch {
      this.cb.onToast('Error al desafiar a Mr. Popo.', 'warn');
      return false;
    }
  }

  async enterTimeChamber(): Promise<boolean> {
    if (!this.playerState) return false;
    try {
      const res = await fetch('/api/time-chamber/enter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId: this.playerState.id }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        reason?: string;
        message?: string;
        player?: PlayerState;
        players?: RemotePlayerSnapshot[];
      };
      if (!data.ok || !data.player) {
        this.cb.onToast(data.reason ?? 'No se pudo entrar a la Habitación del Tiempo.', 'warn');
        return false;
      }
      soundEngine.playDash();
      this.cb.onZoneTransition('Habitación del Tiempo');
      window.setTimeout(() => {
        if (!data.player || this.destroyed) return;
        this.playerState = data.player;
        this.elevatedDeck = 'ground';
        this.cb.onTowerDeckChange?.('ground');
        this.playerRig.group.position.set(
          data.player.position.x,
          data.player.position.y,
          data.player.position.z,
        );
        this.loadZoneVisuals('habitacion_tiempo');
        this.syncMobs([]);
        this.syncLoot([]);
        this.syncDragonBalls([]);
        if (data.players) this.syncRemotePlayers(data.players);
        this.persistLocal(data.player);
        this.cb.onPlayerUpdate(data.player);
        if (data.message) this.cb.onToast(data.message, 'success');
      }, 280);
      window.setTimeout(() => this.cb.onZoneTransition(null), 900);
      return true;
    } catch {
      this.cb.onToast('Error al entrar a la Habitación del Tiempo.', 'warn');
      return false;
    }
  }

  async exitTimeChamber(): Promise<boolean> {
    if (!this.playerState) return false;
    try {
      const res = await fetch('/api/time-chamber/exit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId: this.playerState.id }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        reason?: string;
        message?: string;
        player?: PlayerState;
        mobs?: MobState[];
        loot?: LootDrop[];
        dragonBalls?: WorldDragonBall[];
        players?: RemotePlayerSnapshot[];
      };
      if (!data.ok || !data.player) {
        this.cb.onToast(data.reason ?? 'No se pudo salir.', 'warn');
        return false;
      }
      soundEngine.playDash();
      this.cb.onZoneTransition('Cumbre de Karin');
      window.setTimeout(() => {
        if (!data.player || this.destroyed) return;
        this.playerState = data.player;
        this.playerRig.group.position.set(
          data.player.position.x,
          data.player.position.y,
          data.player.position.z,
        );
        this.loadZoneVisuals(data.player.zoneId);
        if (data.mobs) this.syncMobs(data.mobs);
        if (data.loot) this.syncLoot(data.loot);
        if (data.dragonBalls) this.syncDragonBalls(data.dragonBalls);
        if (data.players) this.syncRemotePlayers(data.players);
        this.persistLocal(data.player);
        this.cb.onPlayerUpdate(data.player);
        if (data.message) this.cb.onToast(data.message, 'info');
      }, 280);
      window.setTimeout(() => this.cb.onZoneTransition(null), 900);
      return true;
    } catch {
      this.cb.onToast('Error al salir de la Habitación del Tiempo.', 'warn');
      return false;
    }
  }

  ascendTowerDeck(deck: 'ground' | 'karin' | 'kami'): void {
    if (!this.playerState || this.playerState.currentSubZoneId !== 'torre_karin') return;
    const baseY = getGroundHeight(KARIN_TOWER_POS.x, KARIN_TOWER_POS.z, this.currentZoneId);
    this.elevatedDeck = deck;
    this.cb.onTowerDeckChange?.(deck);
    this.velY = 0;
    this.playerState.isFlying = false;
    if (deck === 'karin') {
      const nextPos = { x: KARIN_TOWER_POS.x, y: baseY + KARIN_DECK_HEIGHT + 0.1, z: KARIN_TOWER_POS.z + 10.5 };
      this.playerRig.group.position.set(nextPos.x, nextPos.y, nextPos.z);
      this.playerState.position = { ...nextPos };
      soundEngine.playDash();
      this.cb.onToast('¡Ascendiste al Santuario de Karin!', 'success');
    } else if (deck === 'kami') {
      const nextPos = { x: KARIN_TOWER_POS.x, y: baseY + KAMI_DECK_HEIGHT + 0.1, z: KARIN_TOWER_POS.z + 13.5 };
      this.playerRig.group.position.set(nextPos.x, nextPos.y, nextPos.z);
      this.playerState.position = { ...nextPos };
      soundEngine.playDash();
      this.cb.onToast('¡Llegaste al Palacio de Kamisama!', 'success');
    } else {
      const gy = getGroundHeight(KARIN_TOWER_NPC_POS.x, KARIN_TOWER_NPC_POS.z + 4, this.currentZoneId);
      const nextPos = { x: KARIN_TOWER_NPC_POS.x, y: gy, z: KARIN_TOWER_NPC_POS.z + 4 };
      this.playerRig.group.position.set(nextPos.x, nextPos.y, nextPos.z);
      this.playerState.position = { ...nextPos };
      soundEngine.playDash();
      this.cb.onToast('Descendiste a Cumbre de Karin.', 'info');
    }
    const playerId = this.playerState.id;
    void fetch('/api/tower/deck', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ playerId, deck }),
    })
      .then((res) => res.json() as Promise<{ ok: boolean; player?: PlayerState; reason?: string }>)
      .then((data) => {
        if (!data.ok || !data.player || this.destroyed || !this.playerState) return;
        if (this.elevatedDeck !== deck) return;
        this.playerState = { ...this.playerState, position: data.player.position, isFlying: false };
      })
      .catch(() => {
        // Silently ignore transient network issues; next deck change resyncs.
      });
  }

  async travelSubZone(subZoneId: string, viaKarinTower = false): Promise<boolean> {
    if (!this.playerState) return false;
    try {
      const res = await fetch('/api/world/subzone/travel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId: this.playerState.id, subZoneId, viaKarinTower }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        reason?: string;
        subZoneName?: string;
        player?: PlayerState;
        mobs?: MobState[];
        loot?: LootDrop[];
        dragonBalls?: WorldDragonBall[];
        players?: RemotePlayerSnapshot[];
      };
      if (!data.ok || !data.player) {
        this.cb.onToast(data.reason ?? 'Sub-zona bloqueada.', 'warn');
        return false;
      }
      const destLabel = data.subZoneName ?? ZONES[data.player.zoneId].name;
      soundEngine.playDash();

      this.cb.onZoneTransition(destLabel);
      window.setTimeout(() => {
        if (!data.player || this.destroyed) return;
        this.playerState = data.player;
        this.playerRig.group.position.set(
          data.player.position.x,
          data.player.position.y,
          data.player.position.z,
        );
        this.loadZoneVisuals(data.player.zoneId);
        if (data.mobs) this.syncMobs(data.mobs);
        if (data.loot) this.syncLoot(data.loot);
        if (data.dragonBalls) this.syncDragonBalls(data.dragonBalls);
        if (data.players) this.syncRemotePlayers(data.players);
        this.persistLocal(data.player);
        this.cb.onPlayerUpdate(data.player);
        this.cb.onToast(`Entraste a ${destLabel}.`, 'success');
      }, 280);
      window.setTimeout(() => {
        this.cb.onZoneTransition(null);
      }, 880);
      return true;
    } catch {
      this.cb.onToast('Error al viajar a la sub-zona.', 'warn');
      return false;
    }
  }

  async completeStoryQuest(): Promise<{ ok: boolean; message?: string }> {
    if (!this.playerState) return { ok: false };
    try {
      const res = await fetch('/api/world/quest/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId: this.playerState.id }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        reason?: string;
        message?: string;
        player?: PlayerState;
      };
      if (data.ok && data.player) {
        this.playerState = data.player;
        this.persistLocal(data.player);
        this.cb.onPlayerUpdate(data.player);
        soundEngine.playQuestComplete();
        this.cb.onToast(data.message ?? '¡Misión completada!', 'success');
        return { ok: true, message: data.message };
      }
      this.cb.onToast(data.reason ?? 'Aún no cumples el requisito.', 'warn');
      return { ok: false, message: data.reason };
    } catch {
      this.cb.onToast('Error al completar la misión.', 'warn');
      return { ok: false };
    }
  }

  async acceptBounty(bountyId: string): Promise<{ ok: boolean; message?: string }> {
    if (!this.playerState) return { ok: false };
    try {
      const res = await fetch('/api/world/bounty/accept', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId: this.playerState.id, bountyId }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        reason?: string;
        message?: string;
        player?: PlayerState;
      };
      if (data.ok && data.player) {
        this.playerState = data.player;
        this.persistLocal(data.player);
        this.cb.onPlayerUpdate(data.player);
        soundEngine.playLoot();
        this.cb.onToast(data.message ?? 'Caza aceptada.', 'info');
        return { ok: true, message: data.message };
      }
      this.cb.onToast(data.reason ?? 'No puedes aceptar esta caza.', 'warn');
      return { ok: false, message: data.reason };
    } catch {
      this.cb.onToast('Error al aceptar la caza.', 'warn');
      return { ok: false };
    }
  }

  async completeBounty(bountyId: string): Promise<{ ok: boolean; message?: string }> {
    if (!this.playerState) return { ok: false };
    try {
      const res = await fetch('/api/world/bounty/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId: this.playerState.id, bountyId }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        reason?: string;
        message?: string;
        player?: PlayerState;
      };
      if (data.ok && data.player) {
        this.playerState = data.player;
        this.persistLocal(data.player);
        this.cb.onPlayerUpdate(data.player);
        soundEngine.playLoot();
        this.cb.onToast(data.message ?? 'Caza completada.', 'success');
        return { ok: true, message: data.message };
      }
      this.cb.onToast(data.reason ?? 'No puedes completar esta caza.', 'warn');
      return { ok: false, message: data.reason };
    } catch {
      this.cb.onToast('Error en la misión de caza.', 'warn');
      return { ok: false };
    }
  }

  async respawn(): Promise<void> {
    if (!this.playerState) return;
    try {
      const res = await fetch('/api/player/respawn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId: this.playerState.id }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        reason?: string;
        respawnAt?: number;
        player?: PlayerState;
      };
      if (data.ok && data.player) {
        const zoneChanged = data.player.zoneId !== this.currentZoneId;
        this.playerState = data.player;
        this.playerRig.group.position.set(
          data.player.position.x,
          data.player.position.y,
          data.player.position.z,
        );
        if (zoneChanged) {
          this.loadZoneVisuals(data.player.zoneId);
        }
        this.defeatNotified = false;
        this.cb.onDefeated(false);
        this.cb.onPlayerUpdate(data.player);
        this.cb.onToast('¡Has revivido en Aldea Aru!', 'info');
      } else if (data.reason) {
        if (data.respawnAt) {
          this.playerState.respawnAt = data.respawnAt;
          this.cb.onPlayerUpdate({ ...this.playerState });
        }
        this.cb.onToast(data.reason, 'warn');
      }
    } catch {
      // ignore
    }
  }

  private async sendCombatAction(partial: {
    action: 'melee' | 'ki_blast' | 'skill' | 'use_senzu' | 'use_capsule';
    targetMobId?: string;
    skillSlot?: SkillSlot;
    aimDirOverride?: Vec3;
  }): Promise<void> {
    if (!this.playerState) return;
    const p = this.playerRig.group.position;
    const { aimDirOverride, ...rest } = partial;
    const aimDir: Vec3 = aimDirOverride ?? {
      x: Math.sin(this.playerRig.group.rotation.y),
      y: 0,
      z: Math.cos(this.playerRig.group.rotation.y),
    };
    try {
      const res = await fetch('/api/combat/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          playerId: this.playerState.id,
          playerPos: { x: p.x, y: p.y, z: p.z },
          aimDir,
          ...rest,
        }),
      });
      const data = (await res.json()) as CombatActionResponse;
      if (data.player) {
        const oldPL = this.playerState.powerLevel;
        const srvCd = data.player.actionCooldowns ?? {};
        if (srvCd.meleeUntil) this.localMeleeReadyAt = Math.max(this.localMeleeReadyAt, srvCd.meleeUntil);
        if (srvCd.kiBlastUntil) this.localKiBlastReadyAt = Math.max(this.localKiBlastReadyAt, srvCd.kiBlastUntil);
        if (srvCd.chargeUntil) this.localChargeReadyAt = Math.max(this.localChargeReadyAt, srvCd.chargeUntil);
        data.player.actionCooldowns = {
          meleeUntil: this.localMeleeReadyAt || undefined,
          kiBlastUntil: this.localKiBlastReadyAt || undefined,
          chargeUntil: this.localChargeReadyAt || undefined,
          flightUntil: this.localFlightReadyAt || undefined,
        };
        this.playerState = data.player;
        this.persistLocal(data.player);
        this.cb.onPlayerUpdate(data.player);
        if (Math.floor(oldPL / 100) !== Math.floor(data.player.powerLevel / 100)) {
          this.rebuildPortals();
        }
      }

      if (!data.ok) {
        if (partial.action === 'skill') {
          this.clearSkillLock();
        }
        if (data.reason) this.cb.onToast(data.reason, 'warn');
        return;
      }

      if (partial.action === 'skill' && data.castTimeMs && data.castTimeMs > 0) {
        const srvSec = data.castTimeMs / 1000;
        if (this.skillLockTimer > 0) {
          this.skillLockMax = Math.max(this.skillLockMax, srvSec);
          this.skillLockTimer = Math.max(this.skillLockTimer, srvSec);
        }
      }

      if (data.affectedMobs) {
        for (const m of data.affectedMobs) this.upsertMob(m);
      }

      for (const evt of data.damageEvents) {
        this.spawnFloatingText(evt);
        this.vfx.spawnImpactSparks(evt.position, evt.isCrit ? '#facc15' : evt.color, evt.isCrit ? 18 : 10, evt.isCrit ? 15 : 11);
        if (evt.isCrit) {
          this.vfx.spawnShockwaveRing(evt.position, '#fde047', {
            startScale: 0.45,
            endScale: 3.4,
            duration: 0.3,
            vertical: true,
            yaw: this.cameraYaw,
            heightOffset: 1.0,
          });
          this.fovKick = Math.max(this.fovKick, 3.5);
        }
      }

      if (data.lootSpawned && data.lootSpawned.length > 0) {
        for (const l of data.lootSpawned) {
          if (!this.lootMeshes.has(l.id)) {
            const g = buildLootMesh(l);
            g.position.set(l.position.x, l.position.y, l.position.z);
            this.scene.add(g);
            this.lootMeshes.set(l.id, { group: g, data: l });
          }
        }
      }

      if (data.hitstopMs && data.hitstopMs > 0) {
        this.hitstopTimer = Math.max(this.hitstopTimer, data.hitstopMs / 1000);
        this.shakeIntensity = Math.max(this.shakeIntensity, data.hitstopMs > 45 ? 0.48 : 0.24);
      }

      // Trigger visual + audio feedback
      const vfx = data.vfx ?? '';
      if (vfx === 'melee') {
        if (data.damageEvents.length > 0) {
          const anyCrit = data.damageEvents.some((e) => e.isCrit);
          const comboStep = data.comboStep ?? 0;
          const isFinisherHit = comboStep >= COMBAT_CONSTANTS.MELEE_COMBO_HITS - 1;
          soundEngine.playMeleeHit(comboStep, anyCrit);
          const hitPos = data.damageEvents[0].position;
          const hitCol = anyCrit ? '#facc15' : isFinisherHit ? '#fbbf24' : '#ffffff';
          this.vfx.spawnHitFlash(hitPos, hitCol, anyCrit ? 4.8 : isFinisherHit ? 4.2 : 2.9, anyCrit ? 0.24 : 0.17, 1.05);
          this.vfx.spawnShockwaveRing(hitPos, hitCol, {
            startScale: 0.3,
            endScale: isFinisherHit || anyCrit ? 3.8 : 2.2,
            duration: 0.24,
            vertical: true,
            yaw: this.cameraYaw,
            heightOffset: 1.1,
          });
          this.vfx.spawnImpactSparks(hitPos, hitCol, anyCrit ? 18 : 10, anyCrit ? 16 : 12, 1.05);
          this.vfx.spawnKiMotes(hitPos, hitCol, anyCrit ? 10 : 5, { speed: anyCrit ? 7.5 : 5.2, scale: anyCrit ? 0.68 : 0.48, heightOffset: 1.05, duration: 0.36 });
          if (isFinisherHit || anyCrit) {
            this.vfx.spawnDustPuff(hitPos, '#e2e8f0', 4, { spread: 1.2, speed: 4.5, scale: 1.15, duration: 0.38 });
          }
        } else {
          soundEngine.playMeleeSwing();
        }
      } else if (vfx === 'rush' && data.vfxTarget) {
        const rushCol = data.vfxColor ?? '#fb923c';
        soundEngine.playMeleeHit(3, true);
        const startPos = {
          x: this.playerRig.group.position.x,
          y: this.playerRig.group.position.y,
          z: this.playerRig.group.position.z,
        };
        this.vfx.spawnAfterimage(this.playerRig.group, rushCol, 0.34);
        this.playerRig.group.position.set(
          data.player.position.x,
          data.player.position.y,
          data.player.position.z,
        );
        this.vfx.spawnAfterimage(this.playerRig.group, '#ffffff', 0.26);
        this.vfx.spawnMeleeFlurry(startPos, data.vfxTarget, rushCol, 4);
        this.fovKick = Math.max(this.fovKick, 6.8);
      } else if (vfx === 'transform') {
        soundEngine.playTransform(data.player.transformed);
        const tCol = data.vfxColor ?? '#facc15';
        this.vfx.spawnHitFlash(p, '#ffffff', 9.0, 0.36, 1.4);
        this.vfx.spawnExplosionDome(p, tCol, 14, 0.58);
        this.vfx.spawnEnergyPillar(p, tCol, { height: 24, radius: 1.95, duration: 0.86 });
        this.vfx.spawnLightningStrike(p, '#fef08a', 2.6, 5);
        this.vfx.spawnDebrisBurst(p, 14, 2.5);
        this.vfx.spawnKiMotes(p, tCol, 22, { speed: 9.5, rise: 8.5, scale: 0.82, duration: 0.72 });
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.7);
        this.fovKick = Math.max(this.fovKick, 8.2);
      } else if (vfx) {
        this.playVfxEvent(
          vfx,
          data.vfxOrigin ?? { x: p.x, y: p.y + 1.2, z: p.z },
          data.vfxTarget ?? { x: p.x + aimDir.x * 16, y: p.y + 1.2, z: p.z + aimDir.z * 16 },
          data.vfxColor ?? '#38bdf8',
          data.hitCount ?? 1,
        );
      }

      if (data.powerLevelGained >= 35) {
        this.cb.onToast(`+${formatPowerLevel(data.powerLevelGained)} Poder · +${data.potentialGained} Potencial`, 'success');
      }
    } catch {
      if (partial.action === 'skill') {
        this.clearSkillLock();
      }
      this.cb.onToast('Conexión interrumpida.', 'warn');
    }
  }

  private playVfxEvent(
    vfx: string,
    origin: Vec3,
    target: Vec3,
    color: string,
    hitCount = 1,
  ): void {
    switch (vfx) {
      case 'ki_blast':
      case 'dodonpa': {
        soundEngine.playKiBlast();
        const kCol = color || '#38bdf8';
        const yaw = Math.atan2(target.x - origin.x, target.z - origin.z);
        this.vfx.spawnEnergyOrb(origin, target, kCol, {
          radius: vfx === 'dodonpa' ? 0.34 : 0.48,
          duration: vfx === 'dodonpa' ? 0.14 : 0.22,
        });
        this.vfx.spawnHitFlash(origin, kCol, vfx === 'dodonpa' ? 3.2 : 2.6, 0.16, 0);
        this.vfx.spawnShockwaveRing(origin, kCol, {
          startScale: 0.25,
          endScale: 2.0,
          duration: 0.2,
          vertical: true,
          yaw,
          heightOffset: 0,
        });
        if (vfx === 'dodonpa') {
          this.vfx.spawnSpeedLines(origin, yaw, kCol, 5, 0);
        }
        break;
      }
      case 'beam':
      case 'spiral_beam':
      case 'super_beam': {
        soundEngine.playBeam();
        const isSuper = vfx === 'super_beam';
        const isSpiral = vfx === 'spiral_beam';
        const bCol = color || '#0ea5e9';
        const bYaw = Math.atan2(target.x - origin.x, target.z - origin.z);
        this.vfx.spawnAnimeBeam(origin, target, bCol, {
          thickness: isSuper ? 1.12 : isSpiral ? 0.9 : 0.78,
          duration: isSuper ? 0.76 : 0.62,
          spiralColor: isSpiral ? '#facc15' : '#fef08a',
          rings: isSuper ? 7 : 5,
        });
        this.vfx.spawnShockwaveRing(origin, '#ffffff', { startScale: 0.5, endScale: 5.2, duration: 0.38 });
        this.vfx.spawnSpeedLines(origin, bYaw, bCol, isSuper ? 10 : 6, 0.2);
        this.vfx.spawnKiMotes(origin, bCol, isSuper ? 16 : 10, { speed: 7.5, scale: 0.72, heightOffset: 0.2 });
        if (isSpiral || isSuper) {
          this.vfx.spawnLightningStrike(origin, bCol, 2.0, 3);
          this.vfx.spawnDebrisBurst(origin, 8, 2.1);
          this.fovKick = Math.max(this.fovKick, isSuper ? 7.8 : 5.4);
        } else {
          this.fovKick = Math.max(this.fovKick, 4.2);
        }
        this.shakeIntensity = Math.max(this.shakeIntensity, isSuper ? 0.68 : isSpiral ? 0.52 : 0.36);
        break;
      }
      case 'barrage':
      case 'vegeta_barrage': {
        const shots = Math.max(6, Math.min(12, hitCount || 8));
        const brCol = color || '#facc15';
        soundEngine.playKiBlast();
        for (let i = 0; i < shots; i++) {
          const jitterTarget = {
            x: target.x + (Math.random() - 0.5) * 4.8,
            y: target.y + (Math.random() - 0.5) * 1.8,
            z: target.z + (Math.random() - 0.5) * 4.8,
          };
          const jitterOrigin = {
            x: origin.x + (Math.random() - 0.5) * 1.1,
            y: origin.y + (Math.random() - 0.5) * 0.7,
            z: origin.z + (Math.random() - 0.5) * 1.1,
          };
          this.vfx.spawnEnergyOrb(jitterOrigin, jitterTarget, brCol, {
            radius: 0.4,
            duration: 0.15 + i * 0.04,
          });
          if (i % 2 === 0) {
            this.vfx.spawnHitFlash(jitterOrigin, brCol, 2.2, 0.14, 0);
          }
        }
        this.vfx.spawnDustPuff(origin, '#e2e8f0', 5, { spread: 1.5, speed: 5.5, scale: 1.15 });
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.46);
        this.fovKick = Math.max(this.fovKick, 4.6);
        break;
      }
      case 'kienzan':
        soundEngine.playKiBlast();
        this.vfx.spawnKienzanDisc(origin, target, color || '#facc15');
        this.vfx.spawnHitFlash(origin, '#fef08a', 3.8, 0.2, 0.3);
        this.vfx.spawnSpeedLines(origin, Math.atan2(target.x - origin.x, target.z - origin.z), color || '#facc15', 5, 0.4);
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.3);
        this.fovKick = Math.max(this.fovKick, 3.6);
        break;
      case 'light_grenade':
        soundEngine.playKiBlast();
        this.vfx.spawnLightGrenadeRing(target, color || '#10b981');
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.52);
        this.fovKick = Math.max(this.fovKick, 5.2);
        break;
      case 'tri_beam':
        soundEngine.playBeam();
        this.vfx.spawnTriBeamBlast(origin, target, color || '#f59e0b');
        this.vfx.spawnSpeedLines(origin, Math.atan2(target.x - origin.x, target.z - origin.z), '#fef08a', 9, 0.3);
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.92);
        this.fovKick = Math.max(this.fovKick, 9.6);
        break;
      case 'stretch_punch':
        soundEngine.playMeleeHit(2, true);
        this.vfx.spawnStretchPunchEffect(origin, target, color || '#22c55e');
        this.vfx.spawnSpeedLines(origin, Math.atan2(target.x - origin.x, target.z - origin.z), color || '#22c55e', 5, 1.2);
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.28);
        break;
      case 'explosive_wave':
        soundEngine.playExplosion();
        this.vfx.spawnExplosiveWave(origin, color || '#facc15');
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.7);
        this.fovKick = Math.max(this.fovKick, 7.4);
        break;
      case 'galick_beam':
        soundEngine.playBeam();
        this.vfx.spawnAnimeBeam(origin, target, color || '#a855f7', {
          thickness: 0.96,
          duration: 0.68,
          spiralColor: '#f472b6',
          rings: 6,
        });
        this.vfx.spawnShockwaveRing(origin, '#f472b6', { startScale: 0.5, endScale: 5.4, duration: 0.38 });
        this.vfx.spawnSpeedLines(origin, Math.atan2(target.x - origin.x, target.z - origin.z), '#f472b6', 8, 0.2);
        this.vfx.spawnLightningStrike(origin, '#e879f9', 2.2, 4);
        this.vfx.spawnDebrisBurst(origin, 9, 2.2);
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.6);
        this.fovKick = Math.max(this.fovKick, 6.5);
        break;
      case 'masenko_beam':
        soundEngine.playBeam();
        this.vfx.spawnAnimeBeam(origin, target, color || '#facc15', {
          thickness: 0.8,
          duration: 0.58,
          spiralColor: '#4ade80',
          rings: 5,
        });
        this.vfx.spawnShockwaveRing(origin, '#fef08a', { startScale: 0.45, endScale: 4.4, duration: 0.34 });
        this.vfx.spawnSpeedLines(origin, Math.atan2(target.x - origin.x, target.z - origin.z), '#fef08a', 6, 0.2);
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.42);
        this.fovKick = Math.max(this.fovKick, 4.8);
        break;
      case 'big_bang': {
        soundEngine.playChargeUp();
        const bbCol = color || '#38bdf8';
        this.vfx.spawnHitFlash(origin, bbCol, 4.5, 0.22, 1.5);
        this.vfx.spawnEnergyOrb({ x: origin.x, y: origin.y + 1.8, z: origin.z }, target, bbCol, {
          radius: 1.85,
          duration: 0.44,
          onImpact: (pos) => {
            const p = { x: pos.x, y: pos.y, z: pos.z };
            soundEngine.playExplosion();
            this.vfx.spawnHitFlash(p, '#ffffff', 10.5, 0.38, 0.8);
            this.vfx.spawnExplosionDome(p, bbCol, 19, 0.72);
            this.vfx.spawnEnergyPillar(p, '#fef08a', { height: 30, radius: 3.3, duration: 0.86 });
            this.vfx.spawnLightningStrike(p, '#fef08a', 4.0, 5);
            this.vfx.spawnDebrisBurst(p, 18, 3.5);
            this.vfx.spawnDustPuff(p, '#e2e8f0', 12, { spread: 3.2, speed: 9.2, scale: 2.3, duration: 0.68 });
            this.vfx.spawnImpactSparks(p, '#ffffff', 28, 24);
            this.vfx.spawnKiMotes(p, bbCol, 22, { speed: 11, scale: 0.9, duration: 0.68 });
            this.shakeIntensity = Math.max(this.shakeIntensity, 0.96);
            this.fovKick = Math.max(this.fovKick, 9.8);
          },
        });
        break;
      }
      case 'solar_flare':
        soundEngine.playStunFlash();
        this.vfx.spawnHitFlash(origin, '#ffffff', 11.5, 0.38, 1.6);
        this.vfx.spawnExplosionDome(origin, color || '#fef08a', 15, 0.56);
        this.vfx.spawnShockwaveRing(origin, '#ffffff', { startScale: 0.8, endScale: 17, duration: 0.5 });
        this.vfx.spawnImpactSparks(origin, '#fef08a', 20, 18);
        this.vfx.spawnKiMotes(origin, '#fef08a', 16, { speed: 9.2, scale: 0.78, duration: 0.52 });
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.42);
        this.fovKick = Math.max(this.fovKick, 5.8);
        break;
      case 'genkidama':
      case 'atomic_orb': {
        soundEngine.playChargeUp();
        const col = color || '#38bdf8';
        this.vfx.spawnHitFlash({ x: origin.x, y: origin.y + 4.4, z: origin.z }, '#ffffff', 6.5, 0.28, 0);
        this.vfx.spawnEnergyOrb({ x: origin.x, y: origin.y + 4.4, z: origin.z }, target, col, {
          radius: 1.7,
          duration: 0.46,
          onImpact: (pos) => {
            const p = { x: pos.x, y: pos.y, z: pos.z };
            soundEngine.playExplosion();
            this.vfx.spawnHitFlash(p, '#ffffff', 11.0, 0.4, 0.8);
            this.vfx.spawnExplosionDome(p, col, 17.5, 0.7);
            this.vfx.spawnEnergyPillar(p, col, { height: 28, radius: 3.0, duration: 0.84 });
            this.vfx.spawnLightningStrike(p, '#fef08a', 3.6, 5);
            this.vfx.spawnDebrisBurst(p, 16, 3.2);
            this.vfx.spawnDustPuff(p, '#e2e8f0', 12, { spread: 3.0, speed: 9.0, scale: 2.2, duration: 0.65 });
            this.vfx.spawnImpactSparks(p, '#ffffff', 26, 22);
            this.vfx.spawnKiMotes(p, col, 22, { speed: 10.5, scale: 0.9, duration: 0.66 });
            this.shakeIntensity = Math.max(this.shakeIntensity, 0.9);
            this.fovKick = Math.max(this.fovKick, 9.2);
          },
        });
        break;
      }
      case 'self_destruct':
        soundEngine.playExplosion();
        this.vfx.spawnHitFlash(origin, '#fef08a', 12.0, 0.42, 1.4);
        this.vfx.spawnExplosionDome(origin, color || '#fb923c', 19, 0.76);
        this.vfx.spawnEnergyPillar(origin, color || '#fb923c', { height: 30, radius: 3.4, duration: 0.9 });
        this.vfx.spawnLightningStrike(origin, '#fef08a', 4.0, 6);
        this.vfx.spawnDebrisBurst(origin, 18, 3.6);
        this.vfx.spawnDustPuff(origin, '#f1f5f9', 12, { spread: 3.4, speed: 9.5, scale: 2.4, duration: 0.7 });
        this.vfx.spawnImpactSparks(origin, '#fef08a', 28, 22);
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.98);
        this.fovKick = Math.max(this.fovKick, 10.0);
        break;
      case 'vortex':
        soundEngine.playVortex();
        this.vfx.spawnVortexSwirl(origin, color || '#a855f7', 4.2, 0.88);
        this.vfx.spawnExplosionDome(origin, color || '#a855f7', 12, 0.54);
        this.vfx.spawnImpactSparks(origin, '#e9d5ff', 24, 18);
        this.vfx.spawnKiMotes(origin, color || '#a855f7', 18, { speed: 6.5, rise: 7.5, scale: 0.75 });
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.56);
        this.fovKick = Math.max(this.fovKick, 6.0);
        break;
      case 'chocolate':
        soundEngine.playChocolate();
        this.vfx.spawnAnimeBeam(origin, target, color || '#ec4899', { thickness: 0.56, duration: 0.48, spiralColor: '#fbcfe8', rings: 4 });
        this.vfx.spawnVortexSwirl(target, '#f472b6', 2.4, 0.7);
        this.vfx.spawnImpactSparks(target, '#78350f', 16, 12);
        break;
      case 'bind':
        soundEngine.playChargeUp();
        this.vfx.spawnAnimeBeam(origin, target, color || '#22d3ee', { thickness: 0.4, duration: 0.52, spiralColor: '#a5f3fc', rings: 6 });
        this.vfx.spawnVortexSwirl(target, color || '#22d3ee', 2.2, 0.85);
        break;
      case 'shield':
        soundEngine.playChargeUp();
        this.vfx.spawnExplosionDome(origin, color || '#38bdf8', 5.8, 0.48);
        this.vfx.spawnVortexSwirl(origin, color || '#7dd3fc', 2.3, 0.65);
        this.vfx.spawnKiMotes(origin, '#7dd3fc', 14, { speed: 4.5, rise: 4.2, scale: 0.65 });
        break;
      case 'heal':
      case 'regen':
        soundEngine.playHeal();
        this.vfx.spawnEnergyPillar(origin, color || '#4ade80', { height: 16, radius: 1.65, duration: 0.72 });
        this.vfx.spawnVortexSwirl(origin, '#bbf7d0', 2.1, 0.7);
        this.vfx.spawnKiMotes(origin, color || '#4ade80', 18, { speed: 3.5, rise: 8.5, scale: 0.72, duration: 0.68 });
        break;
      case 'egg_summon':
        soundEngine.playTransform(true);
        this.vfx.spawnEnergyPillar(origin, '#4ade80', { height: 13, radius: 1.35, duration: 0.6 });
        this.vfx.spawnHitFlash(origin, '#bbf7d0', 5.2, 0.28, 0.8);
        this.vfx.spawnImpactSparks(origin, '#bbf7d0', 20, 14);
        break;
      case 'kaioken':
        soundEngine.playTransform(true);
        this.vfx.spawnHitFlash(origin, '#fca5a5', 7.5, 0.3, 1.3);
        this.vfx.spawnExplosionDome(origin, '#ef4444', 11.5, 0.52);
        this.vfx.spawnEnergyPillar(origin, '#ef4444', { height: 22, radius: 1.85, duration: 0.75 });
        this.vfx.spawnLightningStrike(origin, '#fca5a5', 2.3, 4);
        this.vfx.spawnDebrisBurst(origin, 10, 2.2);
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.55);
        this.fovKick = Math.max(this.fovKick, 6.8);
        break;
      case 'rage_whistle':
        soundEngine.playStunFlash();
        this.vfx.spawnHitFlash(origin, '#fdba74', 6.8, 0.26, 1.3);
        this.vfx.spawnExplosionDome(origin, '#f97316', 12, 0.48);
        this.vfx.spawnShockwaveRing(origin, '#fdba74', { startScale: 0.5, endScale: 13, duration: 0.44 });
        this.vfx.spawnDebrisBurst(origin, 10, 2.1);
        break;
      case 'dance_flash':
      case 'potara_flash': {
        soundEngine.playFusion();
        const fCol = vfx === 'potara_flash' ? '#facc15' : '#e0f2fe';
        this.vfx.spawnHitFlash(origin, '#ffffff', 11.0, 0.4, 1.5);
        this.vfx.spawnExplosionDome(origin, fCol, 17, 0.72);
        this.vfx.spawnEnergyPillar(origin, fCol, { height: 30, radius: 2.8, duration: 0.9 });
        this.vfx.spawnLightningStrike(origin, '#fef08a', 3.4, 6);
        this.vfx.spawnImpactSparks(origin, '#fef08a', 28, 22);
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.8);
        this.fovKick = Math.max(this.fovKick, 8.8);
        break;
      }
      case 'book_learn':
        soundEngine.playBookLearn();
        this.vfx.spawnEnergyPillar(origin, '#facc15', { height: 16, radius: 1.5, duration: 0.75 });
        this.vfx.spawnKiMotes(origin, '#fef08a', 22, { speed: 5.5, rise: 7.5, scale: 0.72, duration: 0.65 });
        break;
      case 'mob_strike':
        soundEngine.playMeleeSwing();
        this.vfx.spawnSlashArc(origin, Math.atan2(target.x - origin.x, target.z - origin.z), color || '#fb923c', {
          heightOffset: 0.3,
          startScale: 0.7,
          endScale: 2.1,
          duration: 0.24,
        });
        this.vfx.spawnHitFlash(target, color || '#fb923c', 3.2, 0.18, 0.3);
        this.vfx.spawnImpactSparks(target, color || '#fb923c', 12, 13);
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.2);
        break;
      case 'mob_ki_blast':
        soundEngine.playKiBlast();
        this.vfx.spawnEnergyOrb(origin, target, color || '#fb923c', { radius: 0.42, duration: 0.26 });
        break;
      case 'mob_skill':
        soundEngine.playChargeUp();
        soundEngine.playExplosion();
        this.vfx.spawnHitFlash(origin, color || '#ef4444', 6.8, 0.3, 1.0);
        this.vfx.spawnExplosionDome(origin, color || '#ef4444', 13, 0.6);
        this.vfx.spawnEnergyPillar(origin, color || '#ef4444', { height: 20, radius: 2.2, duration: 0.7 });
        this.vfx.spawnLightningStrike(origin, '#facc15', 2.8, 4);
        this.vfx.spawnDebrisBurst(origin, 12, 2.4);
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.56);
        break;
      case 'disciple_melee':
        soundEngine.playMeleeSwing();
        this.vfx.spawnHitFlash(target, color || '#fef08a', 3.2, 0.18, 0.3);
        this.vfx.spawnImpactSparks(target, color || '#fef08a', 12, 13, 0.2);
        this.vfx.spawnKiMotes(target, color || '#fef08a', 6, { speed: 5.5, scale: 0.5, heightOffset: 0.25 });
        this.vfx.spawnShockwaveRing(target, color || '#fef08a', {
          startScale: 0.28,
          endScale: 2.1,
          duration: 0.22,
          vertical: true,
          yaw: this.cameraYaw,
          heightOffset: 0.2,
        });
        break;
      default:
        if (origin && target) {
          this.vfx.spawnImpactSparks(target, color || '#facc15', 12, 12);
        }
        break;
    }
  }

  private spawnProjectile(origin: Vec3, target: Vec3, color: string, duration: number): void {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.36, 10, 8),
      new THREE.MeshBasicMaterial({ color }),
    );
    mesh.position.set(origin.x, origin.y, origin.z);
    this.scene.add(mesh);
    this.projectiles.push({
      mesh,
      start: new THREE.Vector3(origin.x, origin.y, origin.z),
      end: new THREE.Vector3(target.x, target.y, target.z),
      progress: 0,
      duration,
    });
  }

  private spawnBeam(origin: Vec3, target: Vec3, color: string): void {
    const s = new THREE.Vector3(origin.x, origin.y, origin.z);
    const e = new THREE.Vector3(target.x, target.y, target.z);
    const dist = Math.max(1, s.distanceTo(e));
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.92, dist, 10, 1, true),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.88,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    const mid = s.clone().add(e).multiplyScalar(0.5);
    mesh.position.copy(mid);
    mesh.lookAt(e);
    mesh.rotateX(Math.PI / 2);
    this.scene.add(mesh);
    this.beams.push({ mesh, life: 0.45, maxLife: 0.45 });
  }

  private spawnSolarDome(origin: Vec3, color: string): void {
    if (this.solarDome) {
      this.scene.remove(this.solarDome);
      this.solarDome = null;
    }
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(1, 18, 14),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    dome.position.set(origin.x, origin.y + 1.2, origin.z);
    this.scene.add(dome);
    this.solarDome = dome;
    this.solarDomeLife = 0.45;
  }

  private spawnBurst(pos: Vec3, color: string, count: number): void {
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const geo = new THREE.OctahedronGeometry(0.16, 0);
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(pos.x, pos.y + 0.8, pos.z);
      this.scene.add(m);
      this.bursts.push({
        mesh: m,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 9,
          2 + Math.random() * 6,
          (Math.random() - 0.5) * 9,
        ),
        life: 0.36 + Math.random() * 0.2,
        maxLife: 0.56,
      });
    }
  }

  private spawnFloatingText(evt: DamageEvent): void {
    this.floatingRaw.push({
      id: this.floatingIdCounter++,
      text: evt.mitigatedDamage > 0 ? String(evt.mitigatedDamage) : evt.label ?? '',
      sub: evt.mitigatedDamage > 0 ? evt.label : undefined,
      x: 0,
      y: 0,
      color: evt.color,
      isCrit: evt.isCrit,
      life: 1.0,
      worldPos: new THREE.Vector3(
        evt.position.x + (Math.random() - 0.5) * 0.7,
        evt.position.y,
        evt.position.z + (Math.random() - 0.5) * 0.7,
      ),
      vy: 2.3,
    });
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.destroyed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = (): void => {
    if (this.destroyed) return;
    const now = performance.now();
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      this.renderer.render(this.scene, this.camera);
      this.scheduleNext();
      return;
    }

    this.elapsed += dt;
    this.updateScene(dt, now);
    this.renderer.render(this.scene, this.camera);
    this.scheduleNext();
  };

  private scheduleNext(): void {
    if (this.destroyed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  private updateScene(dt: number, nowMs: number): void {
    // Title screen showcase orbit
    if (this.mode === 'title') {
      const ang = this.elapsed * 0.24;
      const center = this.playerRig.group.position;
      this.camera.position.set(
        center.x + Math.sin(ang) * 7.8,
        center.y + 3.2 + Math.sin(this.elapsed * 0.6) * 0.35,
        center.z + Math.cos(ang) * 7.8,
      );
      this.camera.lookAt(center.x - 1.4, center.y + 1.5, center.z);
      this.animateFighterRig(this.playerRig, true, false, false, true, false, dt);
      return;
    }

    const player = this.playerState;
    if (!player) return;

    const zone = ZONES[this.currentZoneId];
    const pPos = this.playerRig.group.position;

    // Advance the automatic 3-hit M1 combo sequence cleanly in-frame
    if (this.meleeComboQueueStep > 0) {
      if (
        player.isDead ||
        player.stats.hp <= 0 ||
        this.skillLockTimer > 0 ||
        this.currentZoneId === 'habitacion_tiempo'
      ) {
        this.meleeComboQueueStep = 0;
        this.meleeComboStepTimer = 0;
      } else {
        this.meleeComboStepTimer -= dt;
        if (this.meleeComboStepTimer <= 0) {
          const step = this.meleeComboQueueStep;
          if (step < COMBAT_CONSTANTS.MELEE_COMBO_HITS - 1) {
            this.meleeComboQueueStep = step + 1;
            this.meleeComboStepTimer = 0.21;
          } else {
            this.meleeComboQueueStep = 0;
            this.meleeComboStepTimer = 0;
          }
          void this.executeMeleeStep(step);
        }
      }
    }

    // Update active skill cast-lock ("stun mode") timer + live charge VFX + delayed release
    if (this.skillLockTimer > 0) {
      this.skillLockTimer = Math.max(0, this.skillLockTimer - dt);
      const castProgress = clamp(1 - this.skillLockTimer / Math.max(0.01, this.skillLockMax), 0, 1);

      // Fire charged skill server action right as the charge animation hits its release frame
      if (
        this.pendingSkillCast &&
        !this.pendingSkillCast.released &&
        castProgress >= this.pendingSkillCast.releaseAtProgress
      ) {
        const cast = this.pendingSkillCast;
        cast.released = true;
        this.vfx.clearChargeEffect();
        if (!player.isDead) {
          void this.sendCombatAction({
            action: 'skill',
            skillSlot: cast.slot,
            targetMobId: cast.targetMobId,
            aimDirOverride: cast.aimDir,
          });
        }
      }

      if (this.skillLockTimer <= 0) {
        this.clearSkillLock();
      } else {
        // Keep growing charge VFX only during the wind-up phase before release
        const showChargeOrb = !this.pendingSkillCast || !this.pendingSkillCast.released;
        if (showChargeOrb) {
          this.vfx.updateChargeEffect(
            pPos,
            this.playerRig.group.rotation.y,
            this.skillLockCategory,
            this.skillLockColor,
            castProgress,
            this.elapsed,
            dt,
          );
        }
        if (nowMs - this.lastCastPush > 45) {
          this.lastCastPush = nowMs;
          this.cb.onCastLock?.({
            name: this.skillLockName,
            color: this.skillLockColor,
            pct: clamp((this.skillLockTimer / Math.max(0.01, this.skillLockMax)) * 100, 0, 100),
            remainingSec: this.skillLockTimer,
          });
        }
      }
    }

    // 1. Movement & Camera Rotation (Arrow Left/Right also rotate camera)
    if (this.held.has('ArrowLeft')) this.cameraYaw += dt * 1.9;
    if (this.held.has('ArrowRight')) this.cameraYaw -= dt * 1.9;

    const forward = new THREE.Vector3(-Math.sin(this.cameraYaw), 0, -Math.cos(this.cameraYaw));
    const right = new THREE.Vector3(Math.cos(this.cameraYaw), 0, -Math.sin(this.cameraYaw));
    _v1.set(0, 0, 0);
    if (!this.isChargingLocal && !player.isDead && this.skillLockTimer <= 0) {
      const kb = this.settings.keybinds;
      if (this.held.has(kb.moveUp) || this.held.has('ArrowUp')) _v1.add(forward);
      if (this.held.has(kb.moveDown) || this.held.has('ArrowDown')) _v1.sub(forward);
      if (this.held.has(kb.moveRight)) _v1.add(right);
      if (this.held.has(kb.moveLeft)) _v1.sub(right);
      if (Math.abs(this.virtualMove.x) > 0.08 || Math.abs(this.virtualMove.y) > 0.08) {
        _v1.addScaledVector(right, this.virtualMove.x);
        _v1.addScaledVector(forward, this.virtualMove.y);
      }
    }

    const isMoving = _v1.lengthSq() > 0.01;
    const speedBase = player.isFlying ? 15.5 : 10.2;
    const speedMult = player.uniqueTransformActive && player.uniqueTransformUnlocked
      ? UNIQUE_TRANSFORM_CONFIGS[player.race].speedMultiplier
      : player.transformed
        ? player.transformation.speedMultiplier
        : 1.0;

    if (isMoving) {
      _v1.normalize();
      pPos.x += _v1.x * speedBase * speedMult * dt;
      pPos.z += _v1.z * speedBase * speedMult * dt;
      const targetRot = Math.atan2(_v1.x, _v1.z);
      this.playerRig.group.rotation.y = lerpAngle(
        this.playerRig.group.rotation.y,
        targetRot,
        1 - Math.exp(-12 * dt),
      );
    }

    // Clamp to elevated Karin/Kami sky deck OR natural outdoor cliff radius
    let groundY = getGroundHeight(pPos.x, pPos.z, zone.id);
    if (this.elevatedDeck !== 'ground' && this.playerState?.currentSubZoneId === 'torre_karin') {
      const deckRadius = this.elevatedDeck === 'kami' ? KAMI_DECK_WALK_RADIUS : KARIN_DECK_WALK_RADIUS;
      const dx = pPos.x - KARIN_TOWER_POS.x;
      const dz = pPos.z - KARIN_TOWER_POS.z;
      const dDeck = Math.hypot(dx, dz);
      if (dDeck > deckRadius) {
        const sc = deckRadius / dDeck;
        pPos.x = KARIN_TOWER_POS.x + dx * sc;
        pPos.z = KARIN_TOWER_POS.z + dz * sc;
      }
      const towerBaseY = getGroundHeight(KARIN_TOWER_POS.x, KARIN_TOWER_POS.z, zone.id);
      groundY = towerBaseY + (this.elevatedDeck === 'kami' ? KAMI_DECK_HEIGHT : KARIN_DECK_HEIGHT);
    } else {
      const distFromCenter = Math.hypot(pPos.x, pPos.z);
      if (distFromCenter > zone.radius - 3) {
        const s = (zone.radius - 3) / distFromCenter;
        pPos.x *= s;
        pPos.z *= s;
      }
    }

    // Vertical physics (Ground / Double Jump / Free 3D Flight)
    if (player.isFlying) {
      const ascend = this.skillLockTimer <= 0 && (this.held.has('Space') || this.virtualAscend) ? 1 : 0;
      const descend =
        this.skillLockTimer <= 0 &&
        (this.held.has('KeyQ') || this.held.has('ControlLeft') || this.virtualDescend)
          ? 1
          : 0;
      pPos.y = clamp(pPos.y + (ascend - descend) * 11 * dt, groundY + 1.2, groundY + 32);
      // Local flight Ki drain preview (authoritative tick enforces on server)
      player.stats.ki = Math.max(0, player.stats.ki - COMBAT_CONSTANTS.FLIGHT_KI_DRAIN_PER_SEC * dt);
      if (player.stats.ki <= 0.5) {
        player.isFlying = false;
        this.cb.onToast('Ki agotado: aterrizando.', 'warn');
      }
    } else {
      this.velY -= 25 * dt;
      pPos.y += this.velY * dt;
      if (pPos.y <= groundY) {
        pPos.y = groundY;
        this.velY = 0;
        this.isGrounded = true;
        this.jumpCount = 0;
      } else {
        this.isGrounded = false;
      }
    }

    // Smooth local Ki charge & transformation drain visual sync + Goku power-up shockwave rings
    if (this.isChargingLocal) {
      const cfg = RACE_CONFIGS[player.race];
      player.stats.ki = Math.min(
        player.stats.maxKi,
        player.stats.ki + player.stats.maxKi * COMBAT_CONSTANTS.CHARGE_KI_PERCENT_PER_SEC * cfg.kiChargeMultiplier * dt,
      );
      player.stats.hp = Math.min(
        player.stats.maxHp,
        player.stats.hp + player.stats.maxHp * COMBAT_CONSTANTS.CHARGE_HP_PERCENT_PER_SEC * dt,
      );
      this.chargePulseTimer -= dt;
      if (this.chargePulseTimer <= 0) {
        this.chargePulseTimer = 0.32;
        const pCol = player.transformed ? cfg.transformation.auraColor : cfg.auraColor;
        this.vfx.spawnShockwaveRing(pPos, pCol, {
          startScale: 0.55,
          endScale: 3.8,
          duration: 0.38,
          heightOffset: 0.14,
        });
        this.vfx.spawnKiMotes(pPos, pCol, 7, {
          speed: 2.8,
          rise: 7.5,
          scale: 0.62,
          spread: 1.35,
          duration: 0.52,
        });
        this.vfx.spawnInwardKiParticle({ x: pPos.x, y: pPos.y + 1.25, z: pPos.z }, pCol, 3, 3.0);
        this.vfx.spawnDustPuff(pPos, '#e2e8f0', 2, { spread: 1.25, speed: 3.4, scale: 0.95, duration: 0.38 });
        this.vfx.spawnImpactSparks(pPos, pCol, 5, 7, 0.3);
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.08);
      }
    } else if (!player.isFlying && !player.transformed && !player.uniqueTransformActive) {
      player.stats.ki = Math.min(player.stats.maxKi, player.stats.ki + player.stats.maxKi * 0.025 * dt);
    }

    if (player.transformed) {
      player.stats.ki = Math.max(0, player.stats.ki - player.transformation.kiDrainPerSec * dt);
      if (player.stats.ki <= 0.5) {
        player.transformed = false;
        player.transformation.active = false;
        soundEngine.playTransform(false);
        this.cb.onToast('Transformación desactivada (Ki agotado).', 'warn');
      }
    }
    if (player.uniqueTransformActive && player.uniqueTransformUnlocked) {
      player.stats.ki = Math.max(
        0,
        player.stats.ki - UNIQUE_TRANSFORM_CONFIGS[player.race].kiDrainPerSec * dt,
      );
      if (player.stats.ki <= 0.5) {
        player.uniqueTransformActive = false;
        soundEngine.playTransform(false);
        this.cb.onToast(`${UNIQUE_TRANSFORM_CONFIGS[player.race].name} desactivado (Ki agotado).`, 'warn');
      }
    }

    player.position = { x: pPos.x, y: pPos.y, z: pPos.z };
    player.rotationY = this.playerRig.group.rotation.y;

    this.animateFighterRig(
      this.playerRig,
      this.isChargingLocal,
      player.transformed,
      player.isFlying,
      false,
      isMoving,
      dt,
    );

    // Keep player's soft contact shadow grounded on the floor below and gently scaled by height
    const deckFloorY =
      this.elevatedDeck !== 'ground' && this.playerState?.currentSubZoneId === 'torre_karin'
        ? getGroundHeight(KARIN_TOWER_POS.x, KARIN_TOWER_POS.z, this.currentZoneId) +
          (this.elevatedDeck === 'kami' ? KAMI_DECK_HEIGHT + 0.36 : KARIN_DECK_HEIGHT)
        : getGroundHeight(pPos.x, pPos.z, this.currentZoneId);
    const heightAboveFloor = Math.max(0, pPos.y - deckFloorY);
    this.playerRig.shadow.position.y = -heightAboveFloor + 0.04;
    const shadowScale = clamp(1 - heightAboveFloor * 0.06, 0.42, 1.0);
    this.playerRig.shadow.scale.setScalar(shadowScale);
    (this.playerRig.shadow.material as THREE.MeshBasicMaterial).opacity =
      clamp(0.8 * (1 - heightAboveFloor * 0.08), 0.16, 0.8);

    // Snap directional shadow camera smoothly to follow the player (prevents swimming/shimmer, zero extra cost)
    if (!this.isSoftwareGl) {
      const snap = 60 / 1024;
      const sx = Math.round(pPos.x / snap) * snap;
      const sz = Math.round(pPos.z / snap) * snap;
      this.keyLight.target.position.set(sx, pPos.y, sz);
      this.keyLight.position.set(sx + 26, pPos.y + 42, sz + 24);
    }

    // 2. Smooth chase camera + decaying shake
    const camDist = (player.isFlying ? 11.2 : 9.4) * this.settings.cameraDistanceScale;
    _camDesired.set(
      pPos.x + Math.sin(this.cameraYaw) * camDist * Math.cos(this.cameraPitch),
      pPos.y + 2.4 + Math.sin(this.cameraPitch) * camDist,
      pPos.z + Math.cos(this.cameraYaw) * camDist * Math.cos(this.cameraPitch),
    );
    _camTarget.set(pPos.x, pPos.y + 1.85, pPos.z);

    this.camera.position.lerp(_camDesired, 1 - Math.exp(-10 * dt));
    if (this.shakeIntensity > 0.01) {
      if (this.settings.screenShake) {
        this.camera.position.x += (Math.random() - 0.5) * this.shakeIntensity;
        this.camera.position.y += (Math.random() - 0.5) * this.shakeIntensity;
      }
      this.shakeIntensity *= Math.exp(-11 * dt);
    }
    const baseFov = this.settings.cameraFov;
    if (this.fovKick > 0.05) {
      this.camera.fov = baseFov + this.fovKick;
      this.camera.updateProjectionMatrix();
      this.fovKick *= Math.exp(-7.5 * dt);
    } else if (Math.abs(this.camera.fov - baseFov) > 0.01) {
      this.camera.fov = baseFov;
      this.camera.updateProjectionMatrix();
      this.fovKick = 0;
    }
    this.camera.lookAt(_camTarget);

    // 3. Mobs smooth interpolation + animated windup/attack/skill/recoil + billboard HP bar + telegraph
    for (const entry of this.mobRigs.values()) {
      const m = entry.state;
      const g = entry.rig.group;
      const visibleHere = m.alive && this.isMobVisibleHere(m);
      g.visible = visibleHere;
      if (!visibleHere) {
        this.mobAnimStates.delete(m.instanceId);
        continue;
      }
      _v2.set(m.position.x, m.position.y, m.position.z);
      g.position.lerp(_v2, 1 - Math.exp(-9 * dt));
      g.rotation.y = lerpAngle(g.rotation.y, m.rotationY, 1 - Math.exp(-9 * dt));

      // Hit flash, stun, sealed, and Chocolate beam transformation
      const isFlashing = nowMs < m.hitFlashUntil;
      const isChocolate = Boolean(m.chocolateUntil && nowMs < m.chocolateUntil);
      const isSealed = Boolean(m.sealedUntil && nowMs < m.sealedUntil);
      const anim = this.mobAnimStates.get(m.instanceId);
      if (anim) {
        anim.timer -= dt;
        if (anim.timer <= 0) {
          this.mobAnimStates.delete(m.instanceId);
        }
      }

      if (isChocolate) {
        entry.rig.body.position.set(0, 0, 0);
        entry.rig.body.rotation.set(0, 0, 0);
        entry.rig.body.scale.set(1.15, 0.42, 0.65);
        entry.rig.primaryMat.emissive.set('#78350f');
        entry.rig.primaryMat.emissiveIntensity = 0.65;
      } else {
        let bx = 0;
        let by = 0;
        let bz = 0;
        let rx = 0;
        let ry = 0;
        let rz = 0;
        let sx = 1;
        let sy = 1;
        let sz = 1;
        let emissiveHex = '#000000';
        let emissiveInt = 0;

        if (m.aiState === 'windup') {
          // Coil back and glow brightly before striking
          const pulse = Math.sin(this.elapsed * 26);
          bx = Math.sin(this.elapsed * 55) * 0.05;
          by = -0.06 + Math.sin(this.elapsed * 32) * 0.04;
          bz = -0.38;
          rx = -0.34;
          const swell = 1.04 + pulse * 0.07;
          sx = swell;
          sy = 1.0 - pulse * 0.05;
          sz = swell;
          emissiveHex = m.isSuperBoss ? '#facc15' : m.archetype === 'boss' ? '#ef4444' : '#f97316';
          emissiveInt = 0.45 + Math.abs(pulse) * 0.35;
        } else if (anim && anim.timer > 0) {
          const progress = clamp(1 - anim.timer / Math.max(0.01, anim.maxTimer), 0, 1);
          const arc = Math.sin(progress * Math.PI);
          if (anim.kind === 'melee') {
            const side = m.instanceId.charCodeAt(m.instanceId.length - 1) % 2 === 0 ? 1 : -1;
            bz = arc * 1.35;
            by = arc * 0.38;
            rx = arc * 0.72;
            ry = arc * 0.35 * side;
            sx = 1.0 + arc * 0.14;
            sy = 1.0 - arc * 0.08;
            sz = 1.0 + arc * 0.22;
            emissiveHex = m.archetype === 'boss' ? '#fb7185' : '#fdba74';
            emissiveInt = arc * 0.45;
          } else if (anim.kind === 'ki_blast') {
            bz = progress < 0.3 ? progress * 0.65 : -arc * 0.55;
            rx = -arc * 0.32;
            const swell = 1 + arc * 0.16;
            sx = swell;
            sy = swell;
            sz = swell;
            emissiveHex = m.isSuperBoss ? '#facc15' : '#fb923c';
            emissiveInt = arc * 0.6;
          } else {
            // Dramatic boss AoE skill leap + spin + pulse
            by = arc * 1.75;
            ry = progress * Math.PI * 2;
            rx = -0.25 * arc;
            const swell = 1 + arc * 0.26;
            sx = swell;
            sy = swell;
            sz = swell;
            emissiveHex = m.isSuperBoss ? '#facc15' : '#ef4444';
            emissiveInt = 0.5 + arc * 0.55;
          }
        } else if (m.aiState === 'stunned') {
          rz = Math.sin(this.elapsed * 14) * 0.22;
          by = Math.sin(this.elapsed * 6) * 0.06;
        } else if (isSealed) {
          bx = Math.sin(this.elapsed * 30) * 0.03;
        } else if (m.aiState === 'chase') {
          const stride = Math.sin(this.elapsed * 11 + g.position.x);
          by = Math.abs(stride) * 0.22;
          rx = 0.20 + stride * 0.06;
          rz = stride * 0.08;
        } else {
          by = Math.sin(this.elapsed * 4 + g.position.x) * 0.1;
          rz = Math.sin(this.elapsed * 2 + g.position.z) * 0.03;
        }

        if (isFlashing) {
          rx -= 0.28;
          bz -= 0.26;
          sx *= 1.13;
          sy *= 0.87;
          sz *= 1.13;
          emissiveHex = '#ffffff';
          emissiveInt = 0.85;
        } else if (isSealed && emissiveInt === 0) {
          emissiveHex = '#22d3ee';
          emissiveInt = 0.5;
        } else if (m.aiState === 'stunned' && emissiveInt === 0) {
          emissiveHex = '#fef08a';
          emissiveInt = 0.35;
        }

        entry.rig.body.position.set(bx, by, bz);
        entry.rig.body.rotation.set(rx, ry, rz);
        entry.rig.body.scale.set(sx, sy, sz);
        entry.rig.primaryMat.emissive.set(emissiveHex);
        entry.rig.primaryMat.emissiveIntensity = emissiveInt;
      }

      // Red telegraph ring on windup or active boss skill cast
      const castingSkill = Boolean(anim && anim.timer > 0 && anim.kind === 'skill');
      entry.rig.telegraphRing.visible = m.aiState === 'windup' || castingSkill;
      if (entry.rig.telegraphRing.visible) {
        const s = (castingSkill ? 1.35 : 1) + Math.sin(this.elapsed * 20) * 0.16;
        entry.rig.telegraphRing.scale.set(s, s, 1);
      }

      // Lock-on ring
      entry.rig.lockRing.visible = this.lockedMobId === m.instanceId;
      if (entry.rig.lockRing.visible) {
        entry.rig.lockRing.rotation.z += dt * 1.8;
      }

      // Billboard HP bar
      entry.rig.hpGroup.lookAt(this.camera.position);
      const ratio = clamp(m.hp / Math.max(1, m.maxHp), 0, 1);
      entry.rig.hpFill.scale.x = Math.max(0.001, ratio);
      entry.rig.hpFill.position.x = -(1 - ratio) * 0.84;

      // Story boss charging alert emblem (!) & taunt dialogue bubble
      if (entry.rig.alertGroup && entry.rig.alertFill && entry.rig.alertIconSprite) {
        const alertProg = clamp(m.aggroAlertProgress ?? 0, 0, 1);
        const dialogText = m.aggroDialogText ?? '';
        const showAlert = alertProg > 0.01 || dialogText.length > 0;
        entry.rig.alertGroup.visible = showAlert;
        if (showAlert) {
          entry.rig.alertGroup.lookAt(this.camera.position);
          const fillRatio = Math.max(0.02, alertProg);
          entry.rig.alertFill.scale.x = fillRatio;
          entry.rig.alertFill.position.x = -(1 - fillRatio) * 0.66;
          const fillMat = entry.rig.alertFill.material as THREE.MeshBasicMaterial;
          if (alertProg >= 0.68) {
            fillMat.color.set('#ef4444');
          } else if (alertProg >= 0.34) {
            fillMat.color.set('#f97316');
          } else {
            fillMat.color.set('#facc15');
          }
          const pulseScale = 0.88 + alertProg * 0.36 + Math.sin(this.elapsed * 16) * (0.06 + alertProg * 0.09);
          entry.rig.alertIconSprite.scale.set(pulseScale, pulseScale, 1);

          if (dialogText !== (entry.rig.lastAlertText ?? '')) {
            entry.rig.lastAlertText = dialogText;
            if (entry.rig.alertBubbleSprite) {
              entry.rig.alertGroup.remove(entry.rig.alertBubbleSprite);
              this.disposeSprite(entry.rig.alertBubbleSprite);
              entry.rig.alertBubbleSprite = null;
            }
            if (dialogText.length > 0) {
              const bubble = this.createSpeechBubbleSprite(dialogText);
              bubble.position.set(0, 1.55, 0);
              bubble.scale.set(5.2, 1.3, 1);
              entry.rig.alertGroup.add(bubble);
              entry.rig.alertBubbleSprite = bubble;
            }
          }
        }
      }
    }

    // 4. Remote players interpolation, sub-zone isolation, real-time gear/buffs/actions & speech bubbles
    const localSubZone = player.currentSubZoneId ?? 'aldea_aru';
    for (const rem of this.remotePlayers.values()) {
      const sameSubZone = !rem.snap.currentSubZoneId || rem.snap.currentSubZoneId === localSubZone;
      const shouldShow = sameSubZone && !rem.snap.isDead;
      rem.rig.group.visible = shouldShow;
      if (rem.speechSprite && Date.now() >= rem.speechUntil) {
        rem.rig.group.remove(rem.speechSprite);
        this.disposeSprite(rem.speechSprite);
        rem.speechSprite = null;
      }
      if (!shouldShow) continue;

      const distToTarget = rem.rig.group.position.distanceTo(rem.targetPos);
      if (distToTarget > 18) {
        // Snap immediately on teleports / tower deck changes
        rem.rig.group.position.copy(rem.targetPos);
        rem.moveHoldTimer = 0;
        rem.isMoving = false;
      } else {
        const horizDist = Math.hypot(
          rem.targetPos.x - rem.rig.group.position.x,
          rem.targetPos.z - rem.rig.group.position.z,
        );
        if (horizDist > 0.06) {
          rem.moveHoldTimer = 0.14;
        } else {
          rem.moveHoldTimer = Math.max(0, rem.moveHoldTimer - dt);
        }
        rem.isMoving = rem.moveHoldTimer > 0;
        rem.rig.group.position.lerp(rem.targetPos, 1 - Math.exp(-12 * dt));
      }
      rem.rig.group.rotation.y = lerpAngle(rem.rig.group.rotation.y, rem.targetRot, 1 - Math.exp(-14 * dt));
      this.animateFighterRig(
        rem.rig,
        rem.snap.isCharging,
        rem.snap.transformed,
        rem.snap.isFlying,
        false,
        rem.isMoving,
        dt,
        rem,
      );
    }

    if (this.localSpeechSprite && Date.now() >= this.localSpeechUntil) {
      this.playerRig.group.remove(this.localSpeechSprite);
      this.disposeSprite(this.localSpeechSprite);
      this.localSpeechSprite = null;
    }

    // 4b. Fase 12: Local Discípulo (Đệ Tử) 3D avatar follow/chase smoothing & combat animations
    if (this.discipleAuraTimer > 0) {
      this.discipleAuraTimer = Math.max(0, this.discipleAuraTimer - dt);
    }
    if (this.discipleRig && player.disciple) {
      const d = player.disciple;
      const shouldShow =
        Boolean(d.unlocked) && d.alive && d.mode !== 'home' && !player.fusion.active;
      this.discipleRig.group.visible = shouldShow;
      if (shouldShow) {
        _v2.set(
          pPos.x + Math.cos(this.playerRig.group.rotation.y + 1.25) * 3.1,
          getGroundHeight(
            pPos.x + Math.cos(this.playerRig.group.rotation.y + 1.25) * 3.1,
            pPos.z - Math.sin(this.playerRig.group.rotation.y + 1.25) * 3.1,
            zone.id,
          ),
          pPos.z - Math.sin(this.playerRig.group.rotation.y + 1.25) * 3.1,
        );
        let facingTarget: THREE.Vector3 | null = null;
        if (d.mode === 'attack' || d.mode === 'protect') {
          const nearest = [...this.mobRigs.values()]
            .filter(
              (m) =>
                m.state.alive &&
                this.isMobVisibleHere(m.state) &&
                distance3D(pPos, m.state.position) < 22,
            )
            .sort((a, b) => distance3D(this.discipleRig!.group.position, a.state.position) - distance3D(this.discipleRig!.group.position, b.state.position))[0];
          if (nearest) {
            const mp = nearest.state.position;
            const dPos = this.discipleRig.group.position;
            const toDiscX = dPos.x - mp.x;
            const toDiscZ = dPos.z - mp.z;
            const toDiscLen = Math.hypot(toDiscX, toDiscZ) || 1;
            let standDist = 2.15;
            if (this.discipleAttackTimer > 0 && this.discipleAnimKind === 'melee') {
              const p = clamp(1 - this.discipleAttackTimer / Math.max(0.01, this.discipleAttackMax), 0, 1);
              standDist -= Math.sin(p * Math.PI) * 0.9;
            }
            const tx = mp.x + (toDiscX / toDiscLen) * standDist;
            const tz = mp.z + (toDiscZ / toDiscLen) * standDist;
            _v2.set(tx, getGroundHeight(tx, tz, zone.id), tz);
            facingTarget = _v1.set(mp.x, mp.y, mp.z);
          }
        }
        const prevDist = this.discipleRig.group.position.distanceTo(_v2);
        const lerpRate = this.discipleAttackTimer > 0 && this.discipleAnimKind === 'melee' ? 14 : 7.5;
        this.discipleRig.group.position.lerp(_v2, 1 - Math.exp(-lerpRate * dt));

        // Always face combat target when engaged, even when standing right beside it
        if (facingTarget) {
          const fdx = facingTarget.x - this.discipleRig.group.position.x;
          const fdz = facingTarget.z - this.discipleRig.group.position.z;
          if (Math.hypot(fdx, fdz) > 0.05) {
            this.discipleRig.group.rotation.y = lerpAngle(
              this.discipleRig.group.rotation.y,
              Math.atan2(fdx, fdz),
              1 - Math.exp(-14 * dt),
            );
          }
        } else if (this.discipleAttackTimer > 0 && this.discipleHasAttackTarget) {
          const fdx = this.discipleAttackTarget.x - this.discipleRig.group.position.x;
          const fdz = this.discipleAttackTarget.z - this.discipleRig.group.position.z;
          if (Math.hypot(fdx, fdz) > 0.05) {
            this.discipleRig.group.rotation.y = lerpAngle(
              this.discipleRig.group.rotation.y,
              Math.atan2(fdx, fdz),
              1 - Math.exp(-14 * dt),
            );
          }
        } else {
          const dx = _v2.x - this.discipleRig.group.position.x;
          const dz = _v2.z - this.discipleRig.group.position.z;
          if (Math.hypot(dx, dz) > 0.2) {
            this.discipleRig.group.rotation.y = lerpAngle(this.discipleRig.group.rotation.y, Math.atan2(dx, dz), 1 - Math.exp(-10 * dt));
          }
        }
        this.animateFighterRig(
          this.discipleRig,
          false,
          false,
          player.isFlying,
          false,
          prevDist > 0.55,
          dt,
        );
      }
    }

    // 5. NPC marker, floating/spinning ornaments & Portal spin
    const animateNpcRig = (rig: NpcRigResult | null, markerSpeed: number, phaseOffset: number) => {
      if (!rig) return;
      rig.marker.rotation.y += dt * markerSpeed;
      rig.marker.position.y = 3.25 + Math.sin(this.elapsed * 3.2 + phaseOffset) * 0.18;
      for (const s of rig.spinParts) {
        s.rotation.y += dt * 1.15;
      }
      for (const b of rig.bobParts) {
        b.obj.position.y = b.baseY + Math.sin(this.elapsed * b.speed + phaseOffset) * b.amp;
      }
    };
    animateNpcRig(this.npcRig, 2.1, 0);
    animateNpcRig(this.adventureNpcRig, -2.2, 1.4);
    animateNpcRig(this.uranaiBabaRig, 2.6, 2.7);
    animateNpcRig(this.trunksRig, -2.1, 1.8);
    if (this.trunksPortalRig) {
      this.trunksPortalRig.outerRing.rotation.z += dt * 0.45;
      this.trunksPortalRig.innerRing.rotation.z -= dt * 1.4;
      this.trunksPortalRig.vortex.rotation.z += dt * 2.1;
      this.trunksPortalRig.runeOrbit.rotation.z += dt * 0.72;
    }
    animateNpcRig(this.karinTowerNpcRig, 1.9, 0.9);
    animateNpcRig(this.karinMasterRig, 2.0, 1.6);
    animateNpcRig(this.kamiMasterRig, 1.6, 2.2);
    animateNpcRig(this.kaioMasterRig, 2.4, 3.1);
    if (this.senzuPlantRig) {
      const spNow = Date.now();
      const { plant: spState } = syncSenzuPlantState(
        this.playerState?.senzuPlant,
        this.playerState?.senzuLevel,
        spNow,
      );
      const isUpg = Boolean(spState.upgradingToLevel && spState.upgradeEndsAt && spState.upgradeEndsAt > spNow);
      this.senzuPlantRig.update(
        this.elapsed,
        dt,
        spState.readyBeans,
        spState.maxBeans,
        spState.level,
        isUpg,
      );
    }
    if (this.currentWorld?.animatedProps) {
      for (const ap of this.currentWorld.animatedProps) {
        if (ap.spinY) ap.obj.rotation.y += dt * ap.spinY;
        if (ap.spinZ) ap.obj.rotation.z += dt * ap.spinZ;
        if (ap.bobAmp && ap.bobSpeed) {
          ap.obj.position.y = ap.baseY + Math.sin(this.elapsed * ap.bobSpeed + ap.phase) * ap.bobAmp;
        }
      }
    }
    for (const p of this.portalRigs) {
      p.disc.rotation.z += dt * 1.2;
    }

    // 6. Loot spin & magnetic pickup
    for (const [id, entry] of this.lootMeshes.entries()) {
      entry.group.rotation.y += dt * 2.2;
      entry.group.position.y = entry.data.position.y + 0.35 + Math.sin(this.elapsed * 3.5 + entry.group.position.x) * 0.16;
      const dist = Math.hypot(pPos.x - entry.group.position.x, pPos.z - entry.group.position.z);
      if (dist < COMBAT_CONSTANTS.LOOT_PICKUP_RANGE) {
        const lastTry = this.lastPickupAttempt.get(id) ?? 0;
        if (nowMs - lastTry > 450) {
          this.lastPickupAttempt.set(id, nowMs);
          void this.attemptLootPickup(id);
        }
      }
    }

    // 6b. Floating Dragon Balls
    for (const entry of this.dragonBallMeshes.values()) {
      entry.group.rotation.y += dt * 1.6;
      entry.group.position.y = entry.data.position.y + Math.sin(this.elapsed * 2.8 + entry.data.star) * 0.22;
    }

    // 6c. Boss 1.5s Red Ground Danger Zones
    const nowEpoch = Date.now();
    for (let i = this.dangerZoneMeshes.length - 1; i >= 0; i--) {
      const dz = this.dangerZoneMeshes[i];
      const progress = clamp((nowEpoch - dz.createdAt) / dz.data.durationMs, 0, 1);
      if (nowEpoch >= dz.data.explodeAt) {
        this.spawnBurst(dz.data.position, '#ef4444', 18);
        soundEngine.playBeam();
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.45);
        this.scene.remove(dz.mesh);
        this.scene.remove(dz.ring);
        this.dangerZoneMeshes.splice(i, 1);
      } else {
        (dz.mesh.material as THREE.MeshBasicMaterial).opacity = 0.2 + progress * 0.48;
        const pulse = 0.96 + Math.sin(this.elapsed * 18) * 0.05;
        dz.ring.scale.set(pulse, pulse, 1);
      }
    }

    // 6d. Shenlong sky serpent multi-phase animation
    if (this.shenlongRig) {
      const done = updateShenlongRig(
        this.shenlongRig,
        nowEpoch,
        dt,
        this.keyLight,
        this.hemiLight,
      );
      if (done) {
        disposeShenlongRig(this.shenlongRig, this.scene);
        this.shenlongRig = null;
      }
    }

    // 7. Projectiles, Beams, Solar Dome & Bursts
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.progress += dt / pr.duration;
      if (pr.progress >= 1) {
        this.scene.remove(pr.mesh);
        this.spawnBurst(pr.end, '#fde047', 6);
        this.projectiles.splice(i, 1);
      } else {
        pr.mesh.position.lerpVectors(pr.start, pr.end, pr.progress);
      }
    }
    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i];
      b.life -= dt;
      if (b.life <= 0) {
        this.scene.remove(b.mesh);
        this.beams.splice(i, 1);
      } else {
        const f = b.life / b.maxLife;
        (b.mesh.material as THREE.MeshBasicMaterial).opacity = f * 0.88;
        b.mesh.scale.set(f + 0.3, 1, f + 0.3);
      }
    }
    if (this.solarDome) {
      this.solarDomeLife -= dt;
      if (this.solarDomeLife <= 0) {
        this.scene.remove(this.solarDome);
        this.solarDome = null;
      } else {
        const t = 1 - this.solarDomeLife / 0.45;
        const s = 1 + t * 14;
        this.solarDome.scale.setScalar(s);
        (this.solarDome.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.55;
      }
    }
    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const bu = this.bursts[i];
      bu.life -= dt;
      if (bu.life <= 0) {
        this.scene.remove(bu.mesh);
        this.bursts.splice(i, 1);
      } else {
        bu.mesh.position.addScaledVector(bu.vel, dt);
        bu.vel.y -= 10 * dt;
        const s = bu.life / bu.maxLife;
        bu.mesh.scale.setScalar(s);
      }
    }
    this.vfx.update(dt);

    // 8. Projected floating damage texts
    if (this.floatingRaw.length > 0) {
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      const out: FloatingText[] = [];
      for (let i = this.floatingRaw.length - 1; i >= 0; i--) {
        const ft = this.floatingRaw[i];
        ft.life -= dt * 0.92;
        ft.worldPos.y += ft.vy * dt;
        ft.vy *= Math.exp(-2.8 * dt);
        if (ft.life <= 0) {
          this.floatingRaw.splice(i, 1);
          continue;
        }
        _v2.copy(ft.worldPos).project(this.camera);
        if (_v2.z < 1) {
          out.push({
            id: ft.id,
            text: ft.text,
            sub: ft.sub,
            x: (_v2.x * 0.5 + 0.5) * w,
            y: (-_v2.y * 0.5 + 0.5) * h,
            color: ft.color,
            isCrit: ft.isCrit,
            life: ft.life,
          });
        }
      }
      this.cb.onFloatingTexts(out);
    }

    // 9. Nearby interactable prompt (DragonBall / Altar / Spaceship / NPC / Portal)
    let prompt: NearbyPrompt | null = null;
    for (const entry of this.dragonBallMeshes.values()) {
      if (Math.hypot(pPos.x - entry.data.position.x, pPos.z - entry.data.position.z) < 5.0) {
        prompt = {
          kind: 'dragonball',
          label: `Recoger Esfera de ${entry.data.star}★ (E)`,
          ballId: entry.data.id,
        };
        break;
      }
    }
    if (
      !prompt &&
      this.currentZoneId === 'pueblo_aru' &&
      (player.currentSubZoneId ?? 'aldea_aru') === 'aldea_aru' &&
      zone.altarPos &&
      Math.hypot(pPos.x - zone.altarPos.x, pPos.z - zone.altarPos.z) < 6.0
    ) {
      prompt = {
        kind: 'altar',
        label:
          player.dragonBalls.length >= 7
            ? 'Invocar a Shenlong (E)'
            : `Altar de Shenlong (${player.dragonBalls.length}/7 Esferas)`,
      };
    }
    if (
      !prompt &&
      this.currentZoneId === 'pueblo_aru' &&
      (player.currentSubZoneId ?? 'aldea_aru') === 'aldea_aru' &&
      this.senzuPlantRig &&
      Math.hypot(pPos.x - ARU_SENZU_PLANT_POS.x, pPos.z - ARU_SENZU_PLANT_POS.z) < 6.2
    ) {
      const { plant: spState } = syncSenzuPlantState(player.senzuPlant, player.senzuLevel, Date.now());
      prompt = {
        kind: 'senzu_plant',
        label:
          spState.readyBeans > 0
            ? `Planta Senzu · ${spState.readyBeans}/${spState.maxBeans} listas (E)`
            : `Planta Senzu · Nv.${spState.level} (E)`,
      };
    }
    if (!prompt && Math.hypot(pPos.x - zone.spaceshipPos.x, pPos.z - zone.spaceshipPos.z) < 6.2) {
      prompt = {
        kind: 'spaceship',
        label: 'Nave Espacial · Elegir Planeta (E)',
      };
    }
    if (
      !prompt &&
      player.currentSubZoneId !== 'torre_karin' &&
      Math.hypot(pPos.x - zone.npc.position.x, pPos.z - zone.npc.position.z) < 6.2
    ) {
      prompt = {
        kind: 'npc',
        label:
          zone.npc.id === 'maestro_roshi'
            ? 'Maestro Roshi · Misiones y Libros (E)'
            : `Hablar con ${zone.npc.name} (E)`,
      };
    }
    if (
      !prompt &&
      this.adventureNpcPos &&
      this.adventureNpcRig &&
      Math.hypot(pPos.x - this.adventureNpcPos.x, pPos.z - this.adventureNpcPos.z) < 6.2 &&
      Math.abs(pPos.y - this.adventureNpcPos.y) < 6.0
    ) {
      prompt = {
        kind: 'adventure_npc',
        label: 'Yajirobe · Excursiones y Patrulla Roja (E)',
      };
    }
    if (
      !prompt &&
      this.currentZoneId === 'planeta_yardrat' &&
      Math.hypot(pPos.x - URANAI_BABA_POS.x, pPos.z - URANAI_BABA_POS.z) < 6.2
    ) {
      prompt = {
        kind: 'uranai_baba',
        label: 'Uranai Baba · Crafteo y Mejora (E)',
      };
    }
    if (
      !prompt &&
      this.currentZoneId === 'planeta_yardrat' &&
      (Math.hypot(pPos.x - TRUNKS_FUTURE_POS.x, pPos.z - TRUNKS_FUTURE_POS.z) < 6.4 ||
        Math.hypot(pPos.x - TRUNKS_PORTAL_POS.x, pPos.z - TRUNKS_PORTAL_POS.z) < 5.6)
    ) {
      prompt = {
        kind: 'trunks_raid',
        label: 'Trunks del Futuro · Raid 10 Zonas (E)',
      };
    }
    if (!prompt && this.currentZoneId === 'habitacion_tiempo') {
      if (Math.hypot(pPos.x, pPos.z - 14) < 6.4) {
        prompt = {
          kind: 'time_chamber_exit',
          label: 'Salir al Palacio de Kamisama (E)',
        };
      }
    }
    if (!prompt && player.currentSubZoneId === 'torre_karin') {
      if (this.elevatedDeck === 'karin') {
        if (Math.hypot(pPos.x - KARIN_TOWER_POS.x, pPos.z - (KARIN_TOWER_POS.z - 5.2)) < 5.6) {
          prompt = {
            kind: 'master_override',
            label: this.hasReadyKarinQuest()
              ? 'Maestro Karin · Entregar Misión (E)'
              : 'Maestro Karin · Misiones y Libros (E)',
            masterInfo: {
              name: 'Maestro Karin',
              title: 'Sabio de la Torre Sagrada',
              zoneName: 'Santuario de Karin',
            },
          };
        }
      } else if (this.elevatedDeck === 'kami') {
        if (Math.hypot(pPos.x - (KARIN_TOWER_POS.x - 8.2), pPos.z - (KARIN_TOWER_POS.z - 3.6)) < 5.4) {
          prompt = {
            kind: 'master_override',
            label: 'Kamisama · Libros y Técnicas (E)',
            masterInfo: {
              name: 'Kamisama',
              title: 'Guardián de la Tierra',
              zoneName: 'Palacio de Kamisama',
            },
          };
        } else if (Math.hypot(pPos.x - (KARIN_TOWER_POS.x + 8.2), pPos.z - (KARIN_TOWER_POS.z - 3.6)) < 5.4) {
          prompt = {
            kind: 'master_override',
            label: this.playerState?.timeChamberUnlocked
              ? 'Kaiosama · Tienda Cristales, Popo y Libros (E)'
              : 'Kaiosama · Tienda Cristales y Mr. Popo (E)',
            masterInfo: {
              name: 'Kaiosama del Norte',
              title: 'Maestro Celestial',
              zoneName: 'Palacio de Kamisama',
            },
          };
        } else if (Math.hypot(pPos.x - KARIN_TOWER_POS.x, pPos.z - (KARIN_TOWER_POS.z - 12.8)) < 5.8) {
          prompt = {
            kind: 'time_chamber_enter',
            label: this.playerState?.timeChamberUnlocked
              ? 'Entrar a la Habitación del Tiempo (AFK) (E)'
              : 'Habitación del Tiempo (Bloqueada · Vence a Mr. Popo)',
          };
        }
      } else if (Math.hypot(pPos.x - KARIN_TOWER_NPC_POS.x, pPos.z - KARIN_TOWER_NPC_POS.z) < 6.4) {
        prompt = {
          kind: 'karin_tower',
          label: 'Upa · Subir Torre Karin / Palacio (E)',
        };
      }
    }
    if (!prompt && this.currentZoneId !== 'habitacion_tiempo') {
      for (const p of this.portalRigs) {
        const portal = p.portal;
        if (Math.hypot(pPos.x - portal.position.x, pPos.z - portal.position.z) < 6.4) {
          const zeniTxt = portal.travelCostZeni ? ` · ${portal.travelCostZeni} Zeni` : '';
          const verb = portal.portalKind === 'area' ? 'Entrar a' : 'Viajar a';
          prompt = {
            kind: 'portal',
            label:
              player.powerLevel >= portal.requiredPL
                ? `${verb} ${portal.label}${zeniTxt} (E)`
                : `${portal.label} · Requiere PL ${portal.requiredPL}`,
            zoneId: portal.targetZoneId,
            subZoneId: portal.targetSubZoneId,
          };
          break;
        }
      }
    }
    const pKey = prompt ? `${prompt.kind}:${prompt.label}` : '';
    if (pKey !== this.nearbyPromptKey) {
      this.nearbyPromptKey = pKey;
      this.cb.onNearbyPrompt(prompt);
    }

    // 9b. Allied Namekian Egg-summoned pet mesh
    if (player.summonedPet) {
      if (!this.summonedPetMesh) {
        const pg = new THREE.Group();
        const body = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.42, 0.85, 6, 10),
          new THREE.MeshStandardMaterial({ color: '#4ade80', emissive: '#14532d', emissiveIntensity: 0.35 }),
        );
        body.position.y = 0.9;
        const head = new THREE.Mesh(
          new THREE.SphereGeometry(0.32, 10, 8),
          new THREE.MeshStandardMaterial({ color: '#86efac' }),
        );
        head.position.y = 1.65;
        pg.add(body, head);
        this.scene.add(pg);
        this.summonedPetMesh = pg;
      }
      this.summonedPetMesh.visible = true;
      _v2.set(player.summonedPet.position.x, player.summonedPet.position.y, player.summonedPet.position.z);
      this.summonedPetMesh.position.lerp(_v2, 1 - Math.exp(-8 * dt));
    } else if (this.summonedPetMesh) {
      this.summonedPetMesh.visible = false;
    }

    // 10. Periodic HUD push, Dragon Radar dots & WebSocket move sync (10 Hz)
    if (nowMs - this.lastHudPush > 110) {
      this.lastHudPush = nowMs;
      this.cb.onPlayerUpdate({ ...player, stats: { ...player.stats } });
    }
    if (this.cb.onRadarBalls && nowMs - this.lastRadarPush > 320) {
      this.lastRadarPush = nowMs;
      const dots: Array<{ dx: number; dz: number; star: number }> = [];
      for (const db of this.dragonBallMeshes.values()) {
        dots.push({
          dx: db.group.position.x - pPos.x,
          dz: db.group.position.z - pPos.z,
          star: db.data.star,
        });
      }
      this.cb.onRadarBalls(dots);
    }
    if (this.cb.onObjectiveGuide && nowMs - this.lastGuidePush > 65) {
      this.lastGuidePush = nowMs;
      this.cb.onObjectiveGuide(this.computeObjectiveGuide(player, pPos));
    }
    if (this.ws && this.ws.readyState === 1 && nowMs - this.lastMoveSend > 75) {
      this.sendMoveNow();
    }
    if (this.isChargingLocal && nowMs - this.lastChargeSend > 600) {
      this.lastChargeSend = nowMs;
      void fetch('/api/charge/tick', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId: player.id, isCharging: true }),
      });
    }
  }

  private findNextSubZoneHop(fromId: string, toId: string): string | null {
    if (fromId === toId) return null;
    const fromSub = SUB_ZONE_MAP[fromId];
    const toSub = SUB_ZONE_MAP[toId];
    if (!fromSub || !toSub || fromSub.regionId !== toSub.regionId) return null;
    const visited = new Set<string>([fromId]);
    const queue: Array<{ id: string; firstHop: string | null }> = [{ id: fromId, firstHop: null }];
    while (queue.length > 0) {
      const cur = queue.shift()!;
      const node = SUB_ZONE_MAP[cur.id];
      if (!node) continue;
      for (const nbId of node.neighbors) {
        if (visited.has(nbId)) continue;
        const nb = SUB_ZONE_MAP[nbId];
        if (!nb || nb.regionId !== fromSub.regionId) continue;
        const nextHop = cur.firstHop ?? nbId;
        if (nbId === toId) return nextHop;
        visited.add(nbId);
        queue.push({ id: nbId, firstHop: nextHop });
      }
    }
    return null;
  }

  private computeObjectiveGuide(player: PlayerState, pPos: THREE.Vector3): ObjectiveGuide | null {
    if (
      player.zoneId === 'excursion_dimensional' ||
      player.zoneId === 'cuartel_patrulla_roja' ||
      player.zoneId === 'raid_futuro' ||
      player.zoneId === 'habitacion_tiempo'
    ) {
      return null;
    }
    const sIdx = Math.min(MAIN_QUEST_CHAIN_26.length, Math.max(0, Math.round(player.storyQuestIndex ?? 0)));
    const q = MAIN_QUEST_CHAIN_26[sIdx];
    if (!q) return null;
    const req = getStoryQuestRequirement(q);
    const prog =
      player.storyQuestProgress && player.storyQuestProgress.questIndex === sIdx
        ? player.storyQuestProgress
        : { questIndex: sIdx, kills: 0, bossKills: 0 };
    const currentSubId = player.currentSubZoneId ?? 'aldea_aru';
    const currentSub = SUB_ZONE_MAP[currentSubId];
    const targetSub = SUB_ZONE_MAP[q.subZoneId];
    const inTargetZone = Boolean(
      currentSubId === q.subZoneId || (targetSub && player.zoneId === targetSub.zoneId),
    );
    const curVal =
      req.kind === 'explore'
        ? inTargetZone
          ? 1
          : 0
        : req.kind === 'boss'
          ? Math.min(req.target, prog.bossKills)
          : Math.min(req.target, prog.kills);
    const progressText = `${curVal}/${req.target}`;
    const meetsPL = player.powerLevel >= q.requiredPL;

    let tx: number | null = null;
    let tz: number | null = null;
    let label = '';
    let kind: ObjectiveGuide['kind'] = 'mob';

    // Objective completed -> guide player to NPC to turn in (if in zone)
    if (curVal >= req.target) {
      if (!meetsPL) {
        return null;
      }
      const zone = ZONES[player.zoneId];
      if (inTargetZone && q.subZoneId === 'torre_karin') {
        if (this.elevatedDeck === 'karin') {
          tx = KARIN_TOWER_POS.x;
          tz = KARIN_TOWER_POS.z - 5.2;
          label = `Entrega a ${q.npcName}`;
        } else if (this.elevatedDeck === 'kami') {
          tx = KARIN_TOWER_POS.x;
          tz = KARIN_TOWER_POS.z;
          label = 'Baja al Santuario de Karin';
        } else {
          tx = KARIN_TOWER_NPC_POS.x;
          tz = KARIN_TOWER_NPC_POS.z;
          label = `Sube con Upa → Entrega a ${q.npcName}`;
        }
        kind = 'npc';
      } else if (inTargetZone && zone?.npc?.position) {
        tx = zone.npc.position.x;
        tz = zone.npc.position.z;
        label = `Entrega a ${q.npcName}`;
        kind = 'npc';
      } else {
        return null;
      }
    } else if (inTargetZone) {
      if (req.kind === 'explore') {
        const zone = ZONES[player.zoneId];
        if (q.subZoneId === 'torre_karin') {
          if (this.elevatedDeck === 'karin') {
            tx = KARIN_TOWER_POS.x;
            tz = KARIN_TOWER_POS.z - 5.2;
            label = `Habla con ${q.npcName}`;
          } else {
            tx = KARIN_TOWER_NPC_POS.x;
            tz = KARIN_TOWER_NPC_POS.z;
            label = `Sube con Upa → ${q.npcName}`;
          }
          kind = 'npc';
        } else if (zone?.npc?.position) {
          tx = zone.npc.position.x;
          tz = zone.npc.position.z;
          label = `Habla con ${q.npcName}`;
          kind = 'npc';
        }
      } else {
        let bestDist = Infinity;
        let respawningBoss: MobState | null = null;
        for (const entry of this.mobRigs.values()) {
          const m = entry.state;
          if (!this.isMobVisibleHere(m)) continue;
          if (req.kind === 'boss') {
            const isExactStoryBoss =
              Boolean(m.isStoryBoss) && m.regionalSubZoneId === q.subZoneId;
            if (!m.alive) {
              if (isExactStoryBoss) respawningBoss = m;
              continue;
            }
            const isBoss = isExactStoryBoss || m.archetype === 'boss' || Boolean(m.isSuperBoss);
            if (!isBoss) continue;
            const d = Math.hypot(entry.rig.group.position.x - pPos.x, entry.rig.group.position.z - pPos.z);
            const scoreDist = isExactStoryBoss ? d - 1000 : d;
            if (scoreDist < bestDist) {
              bestDist = scoreDist;
              tx = entry.rig.group.position.x;
              tz = entry.rig.group.position.z;
              label = `Derrota a ${isExactStoryBoss ? m.name : req.bossName ?? m.name}`;
              kind = 'boss';
            }
          } else {
            if (!m.alive) continue;
            const d = Math.hypot(entry.rig.group.position.x - pPos.x, entry.rig.group.position.z - pPos.z);
            if (d < bestDist) {
              bestDist = d;
              tx = entry.rig.group.position.x;
              tz = entry.rig.group.position.z;
              label = `Derrota enemigos (${req.subZoneName})`;
              kind = 'mob';
            }
          }
        }
        if (tx === null && respawningBoss) {
          const remSec = Math.max(1, Math.ceil((respawningBoss.respawnAt - Date.now()) / 1000));
          tx = respawningBoss.spawnPos.x;
          tz = respawningBoss.spawnPos.z;
          label = `${respawningBoss.name} reaparece en ${remSec}s`;
          kind = 'boss';
        }
        if (tx === null) {
          return null;
        }
      }
    } else if (currentSub && targetSub && currentSub.regionId === targetSub.regionId) {
      const nextHopId = this.findNextSubZoneHop(currentSub.id, targetSub.id);
      if (nextHopId) {
        const portalEntry = this.portalRigs.find((p) => p.portal.targetSubZoneId === nextHopId);
        if (portalEntry) {
          tx = portalEntry.group.position.x;
          tz = portalEntry.group.position.z;
          label = `Portal → ${SUB_ZONE_MAP[nextHopId]?.name ?? portalEntry.portal.label}`;
          kind = 'portal';
        }
      }
    } else {
      const zone = ZONES[player.zoneId];
      if (zone?.spaceshipPos) {
        tx = zone.spaceshipPos.x;
        tz = zone.spaceshipPos.z;
        label = `Nave → ${req.regionName}`;
        kind = 'spaceship';
      }
    }

    if (tx === null || tz === null) return null;
    const dx = tx - pPos.x;
    const dz = tz - pPos.z;
    const distanceM = Math.round(Math.hypot(dx, dz));
    const fwdX = -Math.sin(this.cameraYaw);
    const fwdZ = -Math.cos(this.cameraYaw);
    const rightX = Math.cos(this.cameraYaw);
    const rightZ = -Math.sin(this.cameraYaw);
    const fwdDot = dx * fwdX + dz * fwdZ;
    const rightDot = dx * rightX + dz * rightZ;
    const angleDeg = (Math.atan2(rightDot, fwdDot) * 180) / Math.PI;
    return { angleDeg, distanceM, label, progressText, kind };
  }

  private async attemptLootPickup(lootId: string): Promise<void> {
    if (!this.playerState) return;
    try {
      const res = await fetch('/api/loot/pickup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId: this.playerState.id, lootId }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        reason?: string;
        player?: PlayerState;
        picked?: LootDrop;
        loot?: LootDrop[];
      };
      if (data.ok && data.player) {
        this.playerState = data.player;
        this.persistLocal(data.player);
        this.cb.onPlayerUpdate(data.player);
        soundEngine.playLoot();
        if (data.picked) {
          this.cb.onToast(`Recogiste ${data.picked.label}`, 'success');
        }
        if (data.loot) this.syncLoot(data.loot);
      } else if (data.reason) {
        this.cb.onToast(data.reason, 'warn');
      }
    } catch {
      // ignore
    }
  }

  private animateFighterRig(
    rig: FighterRig,
    charging: boolean,
    transformed: boolean,
    flying: boolean,
    showcase: boolean,
    moving: boolean,
    dt: number,
    remoteEntry?: RemotePlayerEntry,
  ): void {
    const cfg = RACE_CONFIGS[rig.race];
    const nowEpoch = Date.now();
    const isLocal = rig === this.playerRig;
    const isDisciple = rig === this.discipleRig;
    const pState = isLocal ? this.playerState : null;
    const rSnap = remoteEntry?.snap ?? null;
    const hasDivine = isLocal ? Boolean(pState?.hasShenlongPower) : Boolean(rSnap?.hasShenlongPower);
    const hasFusion = isLocal ? Boolean(pState?.fusion?.active) : Boolean(rSnap?.fusionActive);
    const fusionKind = isLocal ? pState?.fusion?.kind : rSnap?.fusionKind;
    const isDanceFusion = hasFusion && fusionKind === 'dance';
    const isPotaraFusion = hasFusion && fusionKind === 'pothala';
    const hasKaioken = isLocal
      ? Boolean(pState?.activeBuffs?.kaiokenUntil && pState.activeBuffs.kaiokenUntil > nowEpoch)
      : Boolean(rSnap?.kaiokenActive);
    const hasShield = isLocal
      ? Boolean(pState?.activeBuffs?.shieldUntil && pState.activeBuffs.shieldUntil > nowEpoch)
      : Boolean(rSnap?.shieldActive);
    const hasShenlongAura = isLocal
      ? Boolean(pState?.shenlongAuraEquipped)
      : Boolean(rSnap?.shenlongAuraEquipped);
    const maxEnhance = isLocal && pState?.equipmentMeta
      ? Math.max(0, ...Object.values(pState.equipmentMeta).map((m) => m?.enhanceLevel ?? 0))
      : (rSnap?.maxEnhanceLevel ?? 0);

    const hasUniqueForm = isLocal
      ? Boolean(pState?.uniqueTransformUnlocked && pState?.uniqueTransformActive)
      : Boolean(rSnap?.uniqueTransformActive);
    const uniqueCfg = hasUniqueForm ? UNIQUE_TRANSFORM_CONFIGS[rig.race] : null;

    // Fusion blended outfit colors & Potara earrings are handled inside applyAppearanceToRig

    const targetAuraColor = isPotaraFusion
      ? '#facc15'
      : isDanceFusion
        ? '#38bdf8'
        : hasUniqueForm && uniqueCfg
          ? uniqueCfg.auraColor
          : hasKaioken
            ? '#ef4444'
            : transformed
              ? hasDivine
                ? '#34d399'
                : cfg.transformation.auraColor
              : maxEnhance >= 6
                ? '#c084fc'
                : cfg.auraColor;

    // Unique Form Visual Transformations (Musculature, Hair Color/Spikes, Glowing Red Eyes)
    if (hasUniqueForm && uniqueCfg) {
      if (uniqueCfg.muscleBodyScale) {
        rig.body.scale.set(
          uniqueCfg.muscleBodyScale[0],
          uniqueCfg.muscleBodyScale[1],
          uniqueCfg.muscleBodyScale[2],
        );
      } else {
        rig.body.scale.set(1.04, 1.03, 1.04);
      }
      if (uniqueCfg.muscleArmScale) {
        rig.leftArm.scale.set(
          uniqueCfg.muscleArmScale[0],
          uniqueCfg.muscleArmScale[1],
          uniqueCfg.muscleArmScale[2],
        );
        rig.rightArm.scale.set(
          uniqueCfg.muscleArmScale[0],
          uniqueCfg.muscleArmScale[1],
          uniqueCfg.muscleArmScale[2],
        );
      } else {
        rig.leftArm.scale.setScalar(1);
        rig.rightArm.scale.setScalar(1);
      }
      if (uniqueCfg.muscleLegScale) {
        rig.leftLeg.scale.set(
          uniqueCfg.muscleLegScale[0],
          uniqueCfg.muscleLegScale[1],
          uniqueCfg.muscleLegScale[2],
        );
        rig.rightLeg.scale.set(
          uniqueCfg.muscleLegScale[0],
          uniqueCfg.muscleLegScale[1],
          uniqueCfg.muscleLegScale[2],
        );
      } else {
        rig.leftLeg.scale.setScalar(1);
        rig.rightLeg.scale.setScalar(1);
      }
      // Subtle beast hue shift for Namekian Modo Bestia
      if (rig.race === 'namekiano') {
        rig.skinMat.color.set('#d97706');
        rig.skinMat.emissive.set('#ea580c');
        rig.skinMat.emissiveIntensity = 0.22;
      } else {
        rig.skinMat.color.set(rig.baseSkinColor);
        rig.skinMat.emissive.set('#000000');
        rig.skinMat.emissiveIntensity = 0;
      }
      // Gohan Bestia glowing bright red eyes!
      rig.eyeMat.color.set(uniqueCfg.eyeColor ?? '#0f172a');
    } else {
      rig.body.scale.setScalar(1);
      rig.leftArm.scale.setScalar(1);
      rig.rightArm.scale.setScalar(1);
      rig.leftLeg.scale.setScalar(1);
      rig.rightLeg.scale.setScalar(1);
      rig.skinMat.color.set(rig.baseSkinColor);
      rig.skinMat.emissive.set('#000000');
      rig.skinMat.emissiveIntensity = 0;
      rig.eyeMat.color.set('#0f172a');
    }

    // Hair color shift & upward spikes on transformation, Unique Form, or Fusion
    if (hasUniqueForm && uniqueCfg) {
      rig.hairMat.color.set(uniqueCfg.hairColor);
      rig.hairMat.emissive.set(
        rig.race === 'saiyan'
          ? '#0ea5e9'
          : rig.race === 'terricola'
            ? '#e2e8f0'
            : uniqueCfg.auraColor,
      );
      rig.hairMat.emissiveIntensity = rig.race === 'saiyan' ? 1.15 : rig.race === 'terricola' ? 1.05 : 0.7;
      if (rig.race === 'saiyan') {
        // SSJ Dios Blue: blue hair pulled sharply upward
        rig.hairGroup.scale.set(1.14, 1.42, 1.14);
        rig.hairGroup.rotation.x = -0.18;
      } else if (rig.race === 'terricola') {
        // Gohan Bestia: tall spiky white hair pointing skyward
        rig.hairGroup.scale.set(1.18, 1.5, 1.18);
        rig.hairGroup.rotation.x = -0.14;
      } else {
        // Namekian Modo Bestia: fierce thick glowing antennae
        rig.hairGroup.scale.set(1.32, 1.35, 1.32);
        rig.hairGroup.rotation.x = -0.1;
      }
    } else if (transformed || hasFusion) {
      rig.hairMat.color.set(hasFusion ? '#fef08a' : hasDivine ? '#a7f3d0' : cfg.transformation.hairColor);
      rig.hairMat.emissive.set(hasFusion ? '#fbbf24' : targetAuraColor);
      rig.hairMat.emissiveIntensity = hasFusion ? 0.9 : 0.55;
      rig.hairGroup.scale.set(hasFusion ? 1.14 : 1.06, hasFusion ? 1.22 : 1.15, hasFusion ? 1.14 : 1.06);
      rig.hairGroup.rotation.x = 0;
    } else {
      rig.hairMat.color.set(rig.baseHairColor);
      rig.hairMat.emissive.set('#000000');
      rig.hairMat.emissiveIntensity = 0;
      rig.hairGroup.scale.setScalar(1);
      rig.hairGroup.rotation.x = 0;
    }

    // Aura flare
    const discipleFlare = isDisciple && this.discipleAuraTimer > 0;
    const localCasting = isLocal && this.skillLockTimer > 0;
    const remoteCasting = Boolean(remoteEntry && remoteEntry.actionTimer > 0 && remoteEntry.actionKind === 'skill');
    const showAura =
      charging ||
      transformed ||
      hasUniqueForm ||
      showcase ||
      hasFusion ||
      hasKaioken ||
      hasShenlongAura ||
      maxEnhance >= 4 ||
      discipleFlare ||
      localCasting ||
      remoteCasting;
    rig.auraGroup.visible = showAura;
    if (showAura) {
      const auraCol = localCasting
        ? this.skillLockColor
        : remoteCasting
          ? remoteEntry!.actionColor
          : targetAuraColor;
      rig.auraMatInner.color.set(auraCol);
      rig.auraMatOuter.color.set(
        isPotaraFusion
          ? '#fef08a'
          : isDanceFusion
            ? '#fbbf24'
            : hasUniqueForm && uniqueCfg
              ? uniqueCfg.auraOuterColor
              : auraCol,
      );
      rig.auraRingMat.color.set(auraCol);
      // Translucent aura tuning so the character inside always stays clearly visible
      if (charging) {
        rig.auraMatInner.opacity = 0.21;
        rig.auraMatOuter.opacity = 0.10;
        rig.auraRingMat.opacity = 0.36;
      } else if (hasUniqueForm) {
        rig.auraMatInner.opacity = 0.24;
        rig.auraMatOuter.opacity = 0.12;
        rig.auraRingMat.opacity = 0.4;
      } else if (localCasting || remoteCasting) {
        rig.auraMatInner.opacity = 0.19;
        rig.auraMatOuter.opacity = 0.09;
        rig.auraRingMat.opacity = 0.32;
      } else {
        rig.auraMatInner.opacity = 0.13;
        rig.auraMatOuter.opacity = 0.06;
        rig.auraRingMat.opacity = 0.24;
      }
      const pulse = 1 + Math.sin(this.elapsed * 20) * 0.14;
      const powerScale = hasFusion
        ? 1.38
        : hasUniqueForm
          ? 1.36
          : hasKaioken
            ? 1.28
            : localCasting || remoteCasting
              ? 1.32
              : charging
                ? 1.24
                : discipleFlare
                  ? 1.16
                  : transformed
                    ? 1.1
                    : 0.88;
      rig.auraInner.scale.set(pulse * powerScale, pulse * powerScale, pulse * powerScale);
      rig.auraOuter.scale.set(pulse * powerScale * 1.05, pulse * powerScale, pulse * powerScale * 1.05);
      rig.auraInner.rotation.y += dt * 5.2;
      rig.auraOuter.rotation.y -= dt * 3.6;
      rig.auraRing.rotation.z += dt * 3.0;
      rig.lightningGroup.visible =
        (transformed && cfg.transformation.lightning) ||
        hasUniqueForm ||
        charging ||
        localCasting ||
        remoteCasting ||
        hasFusion ||
        hasKaioken ||
        maxEnhance >= 8 ||
        (discipleFlare && (this.discipleAnimKind === 'beam' || this.discipleAnimKind === 'skill'));
      rig.lightningGroup.rotation.y += dt * 10;
    }

    // Ki Shield dome & Shenlong orbiting golden spheres (local AND remote!)
    if (isLocal || remoteEntry) {
      let curShield = isLocal ? this.shieldMesh : remoteEntry!.shieldMesh;
      if (hasShield) {
        if (!curShield) {
          curShield = new THREE.Mesh(
            new THREE.SphereGeometry(1.75, 20, 14),
            new THREE.MeshBasicMaterial({
              color: '#38bdf8',
              transparent: true,
              opacity: 0.16,
              wireframe: false,
              depthWrite: false,
              side: THREE.DoubleSide,
            }),
          );
          curShield.position.y = 1.2;
          rig.group.add(curShield);
          if (isLocal) this.shieldMesh = curShield;
          else remoteEntry!.shieldMesh = curShield;
        }
        curShield.visible = true;
        curShield.rotation.y += dt * 1.4;
      } else if (curShield) {
        curShield.visible = false;
      }

      let curOrbit = isLocal ? this.shenlongOrbitGroup : remoteEntry!.shenlongOrbitGroup;
      if (hasShenlongAura) {
        if (!curOrbit) {
          const og = new THREE.Group();
          og.position.y = 1.3;
          const orbGeo = new THREE.SphereGeometry(0.18, 10, 8);
          const orbMat = new THREE.MeshBasicMaterial({ color: '#facc15' });
          for (let i = 0; i < 3; i++) {
            const orb = new THREE.Mesh(orbGeo, orbMat);
            const ang = (i * Math.PI * 2) / 3;
            orb.position.set(Math.cos(ang) * 1.65, Math.sin(ang) * 0.35, Math.sin(ang) * 1.65);
            og.add(orb);
          }
          rig.group.add(og);
          curOrbit = og;
          if (isLocal) this.shenlongOrbitGroup = og;
          else remoteEntry!.shenlongOrbitGroup = og;
        }
        curOrbit.visible = true;
        curOrbit.rotation.y += dt * 2.8;
        curOrbit.position.y = 1.3 + Math.sin(this.elapsed * 3.5) * 0.22;
      } else if (curOrbit) {
        curOrbit.visible = false;
      }
    }

    // Always reset arm scale & body lunge offset so stretched arms / punch lunges never remain stuck
    rig.leftArm.scale.setScalar(1);
    rig.rightArm.scale.setScalar(1);
    rig.body.position.z = 0;

    // Body pose — multi-stage Dragon Ball martial arts choreography (local AND remote!)
    if (remoteEntry && remoteEntry.actionTimer > 0) {
      remoteEntry.actionTimer = Math.max(0, remoteEntry.actionTimer - dt);
      const progress = clamp(1 - remoteEntry.actionTimer / Math.max(0.01, remoteEntry.actionMax), 0, 1);
      const vibe = Math.sin(this.elapsed * 34) * (0.025 + progress * 0.03);
      if (remoteEntry.actionVfx === 'stretch_punch') {
        const stretch = Math.sin(progress * Math.PI);
        rig.rightArm.rotation.set(-1.58, 0, 0.06);
        rig.rightArm.scale.set(1.06, 1 + stretch * 1.75, 1.06);
        rig.leftArm.rotation.set(0.5 * stretch, 0, -0.4);
        rig.leftLeg.rotation.set(-0.46 * stretch, 0, 0);
        rig.rightLeg.rotation.set(0.38 * stretch, 0, 0);
        rig.body.rotation.set(0.32 * stretch, 0.36 * stretch, 0);
        rig.body.position.set(0, 0.88 + stretch * 0.12, stretch * 0.38);
        rig.body.scale.set(1.06, 0.95, 1.1);
      } else if (remoteEntry.actionKind === 'melee') {
        this.applyMeleeComboPose(rig, remoteEntry.actionComboStep, progress);
      } else if (remoteEntry.actionKind === 'ki_blast') {
        const thrust = progress < 0.24 ? progress / 0.24 : progress < 0.72 ? 1 : 1 - (progress - 0.72) / 0.28;
        const isRight = remoteEntry.actionComboStep % 2 === 0;
        const recoil = progress > 0.24 && progress < 0.45 ? Math.sin(((progress - 0.24) / 0.21) * Math.PI) * 0.16 : 0;
        if (isRight) {
          rig.rightArm.rotation.set(-1.62 * thrust + recoil * 0.55, -0.1 * thrust, 0.08);
          rig.leftArm.rotation.set(0.52 * thrust, 0, -0.45 * thrust);
        } else {
          rig.leftArm.rotation.set(-1.62 * thrust + recoil * 0.55, 0.1 * thrust, -0.08);
          rig.rightArm.rotation.set(0.52 * thrust, 0, 0.45 * thrust);
        }
        rig.leftLeg.rotation.set(isRight ? -0.36 * thrust : 0.3 * thrust, 0, -0.08);
        rig.rightLeg.rotation.set(isRight ? 0.3 * thrust : -0.36 * thrust, 0, 0.08);
        rig.body.rotation.set(0.24 * thrust - recoil, (isRight ? 0.46 : -0.46) * thrust, 0);
        rig.body.position.set(0, 0.9 - recoil * 0.08, thrust * 0.12 - recoil * 0.85);
        rig.body.scale.set(1.05 + recoil * 0.28, 0.96, 1.08 + thrust * 0.05);
      } else {
        this.applySkillPose(rig, remoteEntry.actionCategory, remoteEntry.actionVfx, progress, vibe, false);
      }
    } else if (isLocal && this.skillLockTimer > 0) {
      const progress = clamp(1 - this.skillLockTimer / Math.max(0.01, this.skillLockMax), 0, 1);
      const vibe = Math.sin(this.elapsed * 34) * (0.025 + progress * 0.03);
      this.applySkillPose(rig, this.skillLockCategory, this.skillLockVfx, progress, vibe, true);
    } else if (this.attackAnimTimer > 0 && isLocal) {
      this.attackAnimTimer = Math.max(0, this.attackAnimTimer - dt);
      const progress = clamp(1 - this.attackAnimTimer / Math.max(0.01, this.attackAnimMax), 0, 1);
      this.applyMeleeComboPose(rig, this.attackComboVis, progress);
    } else if (isLocal && this.kiBlastAnimTimer > 0) {
      // Crisp Dragon Ball Ki Blast pose: snap coil -> explosive palm thrust + recoil kickback
      this.kiBlastAnimTimer = Math.max(0, this.kiBlastAnimTimer - dt);
      const progress = clamp(1 - this.kiBlastAnimTimer / Math.max(0.01, this.kiBlastAnimMax), 0, 1);
      const thrust = progress < 0.22 ? progress / 0.22 : progress < 0.72 ? 1 : 1 - (progress - 0.72) / 0.28;
      const isRight = this.kiBlastHand === 0;
      const recoil = progress > 0.22 && progress < 0.44 ? Math.sin(((progress - 0.22) / 0.22) * Math.PI) * 0.18 : 0;
      const fireArmRotX = -1.64 * thrust + recoil * 0.58;
      const backArmRotX = 0.54 * thrust;
      if (isRight) {
        rig.rightArm.rotation.set(fireArmRotX, -0.1 * thrust, 0.08);
        rig.leftArm.rotation.set(backArmRotX, 0, -0.45 * thrust);
      } else {
        rig.leftArm.rotation.set(fireArmRotX, 0.1 * thrust, -0.08);
        rig.rightArm.rotation.set(backArmRotX, 0, 0.45 * thrust);
      }
      rig.leftLeg.rotation.set(isRight ? -0.36 * thrust : 0.3 * thrust, 0, -0.08);
      rig.rightLeg.rotation.set(isRight ? 0.3 * thrust : -0.36 * thrust, 0, 0.08);
      rig.body.rotation.set(0.24 * thrust - recoil, (isRight ? 0.46 : -0.46) * thrust, 0);
      rig.body.position.set(0, 0.9 - recoil * 0.09, thrust * 0.14 - recoil * 0.9);
      rig.body.scale.set(1.05 + recoil * 0.3, 0.96, 1.08 + thrust * 0.05);
    } else if (isDisciple && this.discipleAttackTimer > 0) {
      this.discipleAttackTimer = Math.max(0, this.discipleAttackTimer - dt);
      const progress = clamp(1 - this.discipleAttackTimer / Math.max(0.01, this.discipleAttackMax), 0, 1);
      const swing = Math.sin(progress * Math.PI);
      const step = this.discipleComboVis;
      if (this.discipleAnimKind === 'melee') {
        this.applyMeleeComboPose(rig, step, progress);
        this.discipleAfterimageTimer -= dt;
        if (step >= 2 && this.discipleAfterimageTimer <= 0) {
          this.discipleAfterimageTimer = 0.1;
          this.vfx.spawnAfterimage(rig.group, RACE_CONFIGS[rig.race].auraColor, 0.22);
        }
      } else if (this.discipleAnimKind === 'beam') {
        // Two-stage Kamehameha charge -> thrust!
        const thrust = progress > 0.45 ? clamp((progress - 0.45) / 0.2, 0, 1) : 0;
        const coil = 1 - thrust;
        rig.leftArm.rotation.set(-1.55 * thrust - 0.75 * coil, 0.24 * thrust + 0.55 * coil, -0.08);
        rig.rightArm.rotation.set(-1.55 * thrust - 0.75 * coil, -0.24 * thrust + 0.4 * coil, 0.08);
        rig.leftLeg.rotation.x = -0.4;
        rig.rightLeg.rotation.x = 0.4;
        rig.body.rotation.set(0.26 * thrust - 0.1 * coil, -0.45 * coil, 0);
        rig.body.position.y = 0.88 + Math.sin(this.elapsed * 32) * 0.025;
        rig.body.scale.set(1.08, 0.95, 1.1);
      } else if (this.discipleAnimKind === 'heal') {
        // Arms raised channeling emerald healing light
        rig.leftArm.rotation.set(-2.55, 0, -0.48);
        rig.rightArm.rotation.set(-2.55, 0, 0.48);
        rig.leftLeg.rotation.x = 0.1;
        rig.rightLeg.rotation.x = -0.1;
        rig.body.rotation.set(-0.12, Math.sin(progress * Math.PI * 2) * 0.22, 0);
        rig.body.position.y = 1.0 + swing * 0.36;
        rig.body.scale.setScalar(1 + swing * 0.08);
      } else if (this.discipleAnimKind === 'skill') {
        // Dramatic floating ultimate/AoE flare
        rig.leftArm.rotation.set(-2.65, 0, -0.68);
        rig.rightArm.rotation.set(-2.65, 0, 0.68);
        rig.leftLeg.rotation.x = 0.28;
        rig.rightLeg.rotation.x = -0.18;
        rig.body.rotation.set(-0.22, swing * 0.55, 0);
        rig.body.position.y = 1.08 + swing * 0.58;
        rig.body.scale.setScalar(1 + swing * 0.12);
      } else {
        // Rapid Ki blast thrust
        const isRight = step % 2 === 1;
        rig.rightArm.rotation.set(isRight ? -1.6 : 0.25, 0, 0.12);
        rig.leftArm.rotation.set(!isRight ? -1.6 : 0.25, 0, -0.12);
        rig.leftLeg.rotation.x = -0.22;
        rig.rightLeg.rotation.x = 0.22;
        rig.body.rotation.set(-swing * 0.2, (isRight ? 1 : -1) * swing * 0.32, 0);
        rig.body.position.y = 0.92;
        rig.body.scale.set(1.05, 0.97, 1.05);
      }
    } else if (charging) {
      // Iconic Goku Ki-charging power-up stance: low braced wide legs, bent clenched arms trembling at hips, roaring torso pulse
      const flare = 0.5 + 0.5 * Math.sin(this.elapsed * 9.5);
      const tremble = Math.sin(this.elapsed * 46) * 0.045;
      const shakeZ = Math.sin(this.elapsed * 52) * 0.03;
      rig.body.position.y = 0.78 + flare * 0.07 + Math.abs(tremble) * 0.45;
      rig.leftArm.rotation.set(-0.78 + tremble, 0.30, -0.52 - flare * 0.24);
      rig.rightArm.rotation.set(-0.78 - tremble, -0.30, 0.52 + flare * 0.24);
      rig.leftLeg.rotation.set(-0.34, 0, -0.24);
      rig.rightLeg.rotation.set(0.32, 0, 0.24);
      rig.body.rotation.set(0.14 - flare * 0.32, tremble * 0.45, shakeZ);
      rig.body.scale.set(1.06 + flare * 0.05, 0.94 + flare * 0.04, 1.08 + flare * 0.04);
    } else if (flying) {
      rig.body.position.y = 0.96 + Math.sin(this.elapsed * 4.2) * 0.12;
      rig.body.rotation.set(moving ? 0.58 : 0.12, 0, 0);
      rig.leftArm.rotation.set(0.5, 0, -0.2);
      rig.rightArm.rotation.set(0.5, 0, 0.2);
      rig.leftLeg.rotation.set(0.45, 0, 0);
      rig.rightLeg.rotation.set(0.28, 0, 0);
      rig.body.scale.setScalar(1);
    } else if (moving) {
      const cycle = Math.sin(this.elapsed * 12);
      rig.body.position.y = 0.92 + Math.abs(cycle) * 0.08;
      rig.body.rotation.set(0.16, 0, 0);
      rig.leftArm.rotation.set(cycle * 0.8, 0, -0.08);
      rig.rightArm.rotation.set(-cycle * 0.8, 0, 0.08);
      rig.leftLeg.rotation.set(-cycle * 0.72, 0, 0);
      rig.rightLeg.rotation.set(cycle * 0.72, 0, 0);
      rig.body.scale.setScalar(1);
    } else {
      rig.body.position.y = 0.92 + Math.sin(this.elapsed * 3.1) * 0.04;
      rig.body.rotation.set(0, 0, 0);
      rig.leftArm.rotation.set(0, 0, -0.14);
      rig.rightArm.rotation.set(0, 0, 0.14);
      rig.leftLeg.rotation.set(0, 0, 0);
      rig.rightLeg.rotation.set(0, 0, 0);
      rig.body.scale.setScalar(1);
    }
  }

  /**
   * Reworked 4-hit Dragon Ball martial arts choreography with snappy anticipation ->
   * explosive strike -> follow-through easing, real forward lunge & torso torque.
   */
  private applyMeleeComboPose(rig: FighterRig, step: number, progress: number): void {
    // Non-linear anime impact curve: brief wind-up -> instant snap strike -> brief hold -> crisp recovery
    const snapCurve = (p: number): number => {
      if (p < 0.16) return -(p / 0.16) * 0.34; // coil back
      if (p < 0.34) return -0.34 + ((p - 0.16) / 0.18) * 1.34; // whip forward!
      if (p < 0.62) return 1.0 - ((p - 0.34) / 0.28) * 0.08; // hold impact frame
      return 0.92 * (1 - (p - 0.62) / 0.38); // recover
    };
    const hit = snapCurve(progress);
    const arc = Math.sin(progress * Math.PI);
    const lunge = Math.max(0, hit);

    if (step === 0) {
      // Hit 1: Snappy Left Jab with shoulder whip & forward lunge
      rig.leftArm.rotation.set(-lunge * 2.25 + Math.min(0, hit) * -0.8, 0.12 * lunge, -0.08);
      rig.rightArm.rotation.set(0.55 * lunge - 0.35 * Math.min(0, hit), 0, 0.36);
      rig.leftLeg.rotation.set(-0.42 * lunge, 0, -0.08);
      rig.rightLeg.rotation.set(0.32 * lunge, 0, 0.08);
      rig.body.rotation.set(0.24 * lunge, -0.58 * hit, 0.08 * lunge);
      rig.body.position.set(0, 0.9 - Math.max(0, -hit) * 0.16 + lunge * 0.09, lunge * 0.44);
      rig.body.scale.set(1.06 + lunge * 0.04, 0.95, 1.08 + lunge * 0.06);
    } else if (step === 1) {
      // Hit 2: Deep Twisting Right Cross with full hip torque & heavy lunge
      rig.rightArm.rotation.set(-lunge * 2.38, -0.15 * lunge, 0.12);
      rig.leftArm.rotation.set(0.65 * lunge, 0, -0.44);
      rig.leftLeg.rotation.set(0.34 * lunge, 0, -0.1);
      rig.rightLeg.rotation.set(-0.48 * lunge, 0, 0.1);
      rig.body.rotation.set(0.28 * lunge, 0.84 * hit, -0.1 * lunge);
      rig.body.position.set(0, 0.88 - Math.max(0, -hit) * 0.18 + lunge * 0.12, lunge * 0.56);
      rig.body.scale.set(1.08 + lunge * 0.05, 0.94, 1.12 + lunge * 0.06);
    } else if (step === 2) {
      // Hit 3: Airborne 360° Hurricane High Kick with tilted axis!
      const rise = Math.sin(progress * Math.PI);
      const kickExt = progress < 0.18 ? progress / 0.18 : progress < 0.76 ? 1 : 1 - (progress - 0.76) / 0.24;
      rig.rightLeg.rotation.set(-kickExt * 2.05, 0, 0.26 * kickExt);
      rig.leftLeg.rotation.set(0.45 * kickExt, 0, -0.18);
      rig.rightArm.rotation.set(0.35, 0, 0.78);
      rig.leftArm.rotation.set(-0.45, 0, -0.78);
      rig.body.rotation.set(-0.32 * rise, progress * Math.PI * 2.1, 0.34 * rise);
      rig.body.position.set(0, 0.98 + rise * 0.58, rise * 0.36);
      rig.body.scale.set(1.08, 0.96, 1.1);
    } else {
      // Hit 4: Explosive Sky-Piercing Dragon Uppercut Finisher!
      const crouch = progress < 0.2 ? Math.sin((progress / 0.2) * Math.PI * 0.5) : 0;
      const launch = progress < 0.18 ? 0 : Math.sin(clamp((progress - 0.18) / 0.82, 0, 1) * Math.PI);
      const punch = progress < 0.16 ? 0.3 : progress < 0.72 ? 1 : 1 - (progress - 0.72) / 0.28;
      rig.rightArm.rotation.set(-punch * 3.05, 0.12 * launch, 0.18);
      rig.leftArm.rotation.set(0.7 * launch - crouch * 0.5, 0, -0.45);
      rig.leftLeg.rotation.set(-0.62 * launch + crouch * 0.45, 0, -0.08);
      rig.rightLeg.rotation.set(0.55 * launch - crouch * 0.35, 0, 0.08);
      rig.body.rotation.set(0.28 * crouch - 0.28 * launch, -0.5 * crouch + 1.05 * launch, -0.12 * launch);
      rig.body.position.set(0, 0.92 - crouch * 0.26 + launch * 0.92, launch * 0.42);
      rig.body.scale.set(1.12 + arc * 0.04, 0.92 + launch * 0.1, 1.12);
    }
  }

  private applySkillPose(
    rig: FighterRig,
    cat: string,
    vfx: string,
    progress: number,
    vibe: number,
    isLocal: boolean,
  ): void {
    const beamCut = isLocal ? 0.72 : 0.5;
    if (vfx === 'stretch_punch') {
      // Namekiano: Estiramiento de Brazos (coil -> elastic rocket punch)
      const stretch = Math.sin(progress * Math.PI);
      rig.rightArm.rotation.set(-1.58, 0, 0.06);
      rig.rightArm.scale.set(1.06, 1 + stretch * 1.85, 1.06);
      rig.leftArm.rotation.set(0.5 * stretch, 0, -0.42);
      rig.leftLeg.rotation.set(-0.46 * stretch, 0, 0);
      rig.rightLeg.rotation.set(0.38 * stretch, 0, 0);
      rig.body.rotation.set(0.32 * stretch, 0.38 * stretch, 0);
      rig.body.position.set(0, 0.88 + stretch * 0.12, stretch * 0.38);
      rig.body.scale.set(1.06, 0.95, 1.1);
    } else if (vfx === 'kienzan') {
      // Terrícola: Kienzan — overhead spinning razor stance -> explosive whip throw
      const throwT = progress > 0.55 ? clamp((progress - 0.55) / 0.22, 0, 1) : 0;
      const hold = 1 - throwT;
      rig.rightArm.rotation.set(-2.9 * hold - 1.52 * throwT, -0.38 * throwT, 0.28 * hold);
      rig.leftArm.rotation.set(-0.48 * hold + 0.4 * throwT, 0, -0.5);
      rig.leftLeg.rotation.set(-0.32, 0, 0);
      rig.rightLeg.rotation.set(0.36, 0, 0);
      rig.body.rotation.set(-0.16 * hold + 0.32 * throwT, -0.44 * hold + 0.72 * throwT, 0);
      rig.body.position.set(0, 0.94 + vibe * 0.6, throwT * 0.34);
      rig.body.scale.set(1.04, 1.0, 1.06);
    } else if (vfx === 'tri_beam') {
      // Terrícola: Kikoho (Tri-Rayo) — airborne braced triangle blast with recoil
      const fire = progress > beamCut ? clamp((progress - beamCut) / 0.15, 0, 1) : 0;
      rig.leftArm.rotation.set(-1.74 - fire * 0.22, 0.64, -0.44);
      rig.rightArm.rotation.set(-1.74 - fire * 0.22, -0.64, 0.44);
      rig.leftLeg.rotation.set(-0.5, 0, -0.2);
      rig.rightLeg.rotation.set(0.45, 0, 0.2);
      rig.body.rotation.set(0.2 * fire - 0.12 * (1 - fire), 0, 0);
      rig.body.position.set(0, 1.04 + Math.sin(progress * Math.PI) * 0.5 + vibe, -fire * 0.32);
      rig.body.scale.set(1.1 + fire * 0.08, 0.95, 1.12);
    } else if (vfx === 'big_bang') {
      // Saiyajin: Bomba Big Bang — proud calm single-palm stance -> heavy kickback
      const fire = progress > beamCut ? clamp((progress - beamCut) / 0.16, 0, 1) : 0;
      rig.rightArm.rotation.set(-1.6 + fire * 0.28, -0.05, 0.08);
      rig.leftArm.rotation.set(0.38, 0, -0.46);
      rig.leftLeg.rotation.set(-0.26, 0, -0.12);
      rig.rightLeg.rotation.set(0.32, 0, 0.12);
      rig.body.rotation.set(-0.14 * fire + 0.12 * (1 - fire), 0.42, 0);
      rig.body.position.set(0, 0.92 + vibe * 0.7, -fire * 0.28);
      rig.body.scale.set(1.07 + fire * 0.06, 0.97, 1.08);
    } else if (vfx === 'masenko_beam') {
      // Namekiano: Masenko — raised forehead charge -> ferocious double-palm push + recoil
      const thrust = progress > beamCut ? clamp((progress - beamCut) / 0.16, 0, 1) : 0;
      const coil = 1 - thrust;
      rig.leftArm.rotation.set(-2.62 * coil - 1.54 * thrust, 0.28, -0.18);
      rig.rightArm.rotation.set(-2.62 * coil - 1.54 * thrust, -0.28, 0.18);
      rig.leftLeg.rotation.set(-0.4, 0, 0);
      rig.rightLeg.rotation.set(0.42, 0, 0);
      rig.body.rotation.set(-0.22 * coil + 0.36 * thrust, 0, 0);
      rig.body.position.set(0, 0.88 + vibe, thrust * 0.22 - Math.sin(thrust * Math.PI) * 0.28);
      rig.body.scale.set(1.08, 0.95, 1.1);
    } else if (vfx === 'spiral_beam') {
      // Namekiano: Makankosappo — temple charge -> piercing forward thrust
      const thrust = progress > beamCut ? clamp((progress - beamCut) / 0.14, 0, 1) : 0;
      const coil = 1 - thrust;
      rig.rightArm.rotation.set(-2.18 * coil - 1.62 * thrust, -0.26 * coil, 0.16);
      rig.leftArm.rotation.set(-0.55 * coil + 0.52 * thrust, 0, -0.46);
      rig.leftLeg.rotation.set(-0.36, 0, -0.12);
      rig.rightLeg.rotation.set(0.4, 0, 0.12);
      rig.body.rotation.set(0.06 * coil + 0.3 * thrust, -0.32 * coil + 0.48 * thrust, 0);
      rig.body.position.set(0, 0.9 + vibe, thrust * 0.3 - Math.sin(thrust * Math.PI) * 0.22);
      rig.body.scale.set(1.06, 0.97, 1.08);
    } else if (vfx === 'galick_beam') {
      // Saiyajin: Ráfaga Galick — dramatic twisted coil -> roaring purple beam recoil
      const thrust = progress > beamCut ? clamp((progress - beamCut) / 0.15, 0, 1) : 0;
      const coil = 1 - thrust;
      rig.leftArm.rotation.set(-1.18 * coil - 1.56 * thrust, 0.58 * coil + 0.18 * thrust, 0.36 * coil);
      rig.rightArm.rotation.set(-1.28 * coil - 1.56 * thrust, 0.48 * coil - 0.18 * thrust, 0.32 * coil);
      rig.leftLeg.rotation.set(-0.48, 0, -0.14);
      rig.rightLeg.rotation.set(0.48, 0, 0.14);
      rig.body.rotation.set(-0.22 * coil + 0.4 * thrust, -0.84 * coil, 0.14 * coil);
      rig.body.position.set(0, 0.82 + vibe, thrust * 0.16 - Math.sin(thrust * Math.PI) * 0.34);
      rig.body.scale.set(1.12 + thrust * 0.08, 0.92, 1.14);
    } else if (vfx === 'solar_flare') {
      // Terrícola: Taiyoken — hands snapped beside eyes/temples, radiant flare
      const flare = Math.sin(progress * Math.PI);
      rig.leftArm.rotation.set(-2.08, 0.54, -0.28);
      rig.rightArm.rotation.set(-2.08, -0.54, 0.28);
      rig.leftLeg.rotation.set(-0.24, 0, -0.12);
      rig.rightLeg.rotation.set(0.24, 0, 0.12);
      rig.body.rotation.set(-0.2 * flare, 0, 0);
      rig.body.position.set(0, 0.96 + flare * 0.22 + vibe, 0);
      rig.body.scale.set(1.08 + flare * 0.06, 1.0, 1.08);
    } else if (vfx === 'light_grenade') {
      // Namekiano: Granadas de Luz — arms crossed over chest -> wide sweeping toss
      const open = progress > 0.45 ? clamp((progress - 0.45) / 0.3, 0, 1) : 0;
      const cross = 1 - open;
      rig.leftArm.rotation.set(-1.38 * cross - 1.5 * open, 0.68 * cross - 0.26 * open, -0.35 - open * 0.58);
      rig.rightArm.rotation.set(-1.38 * cross - 1.5 * open, -0.68 * cross + 0.26 * open, 0.35 + open * 0.58);
      rig.leftLeg.rotation.set(-0.3, 0, 0);
      rig.rightLeg.rotation.set(0.34, 0, 0);
      rig.body.rotation.set(-0.16 * cross + 0.26 * open, 0, 0);
      rig.body.position.set(0, 0.94 + Math.sin(progress * Math.PI) * 0.26 + vibe, open * 0.2);
      rig.body.scale.set(1.07, 0.96, 1.09);
    } else if (vfx === 'explosive_wave') {
      // Saiyajin: Onda Explosiva — crouched roaring outward burst
      const burst = Math.sin(progress * Math.PI);
      rig.leftArm.rotation.set(-0.6 - burst * 0.55, 0, -1.28 - burst * 0.35);
      rig.rightArm.rotation.set(-0.6 - burst * 0.55, 0, 1.28 + burst * 0.35);
      rig.leftLeg.rotation.set(-0.48, 0, -0.28);
      rig.rightLeg.rotation.set(0.48, 0, 0.28);
      rig.body.rotation.set(-0.3 * burst, 0, 0);
      rig.body.position.set(0, 0.8 + burst * 0.32 + vibe * 1.4, 0);
      rig.body.scale.set(1.18, 0.89, 1.18);
    } else if (cat === 'ultimate_aoe') {
      // Genkidama: dramatic levitation gathering overhead, then downward release throw
      const release = progress > 0.72 ? clamp((progress - 0.72) / 0.14, 0, 1) : 0;
      const lift = Math.sin(Math.min(1, progress * 1.15) * Math.PI * 0.5) * (1 - release * 0.6);
      rig.leftArm.rotation.set(-2.98 + release * 1.56, 0, (-0.35 - (1 - lift) * 0.35) * (1 - release * 0.6));
      rig.rightArm.rotation.set(-2.98 + release * 1.56, 0, (0.35 + (1 - lift) * 0.35) * (1 - release * 0.6));
      rig.leftLeg.rotation.set(-0.24 - lift * 0.14, 0, 0);
      rig.rightLeg.rotation.set(0.24 + lift * 0.1, 0, 0);
      rig.body.rotation.set(-0.24 * lift + release * 0.38, Math.sin(progress * 3) * 0.08 * (1 - release), 0);
      rig.body.position.set(0, 0.96 + lift * 0.6 + vibe, release * 0.34);
      rig.body.scale.set(1.08 + lift * 0.06, 1.02, 1.08 + lift * 0.06);
    } else if (cat === 'beam' || cat === 'pierce_beam' || cat === 'secret_line' || cat === 'aoe_orb') {
      // Classic Kamehameha: deep hip coil -> explosive forward thrust + kickback recoil
      const thrust = progress > beamCut ? clamp((progress - beamCut) / 0.16, 0, 1) : 0;
      const coil = 1 - thrust;
      rig.leftArm.rotation.set(-1.56 * thrust - 0.72 * coil, 0.24 * thrust + 0.56 * coil, -0.06 * thrust + 0.26 * coil);
      rig.rightArm.rotation.set(-1.56 * thrust - 0.56 * coil, -0.24 * thrust - 0.26 * coil, 0.06 * thrust + 0.32 * coil);
      rig.leftLeg.rotation.set(-0.48 * thrust - 0.34 * coil, 0, 0);
      rig.rightLeg.rotation.set(0.48 * thrust + 0.34 * coil, 0, 0);
      rig.body.rotation.set(0.36 * thrust - 0.12 * coil, -0.68 * coil, 0);
      rig.body.position.set(0, 0.84 + vibe, thrust * 0.2 - Math.sin(thrust * Math.PI) * 0.3);
      rig.body.scale.set(1.1 + thrust * 0.06, 0.93, 1.14);
    } else if (cat === 'heal' || cat === 'regen_channel' || cat === 'shield' || cat === 'party_buff') {
      const lift = Math.sin(progress * Math.PI);
      rig.leftArm.rotation.set(-1.38 - lift * 0.44, 0, -0.7 - lift * 0.2);
      rig.rightArm.rotation.set(-1.38 - lift * 0.44, 0, 0.7 + lift * 0.2);
      rig.leftLeg.rotation.set(0.16, 0, 0);
      rig.rightLeg.rotation.set(-0.16, 0, 0);
      rig.body.rotation.set(-0.12, Math.sin(progress * Math.PI * 2) * 0.08, 0);
      rig.body.position.set(0, 1.02 + lift * 0.42 + vibe, 0);
      rig.body.scale.setScalar(1.04 + lift * 0.05);
    } else if (cat === 'melee') {
      this.applyMeleeComboPose(rig, Math.floor(progress * 3) % 3, (progress * 1.8) % 1);
    } else {
      const burst = Math.sin(progress * Math.PI);
      rig.leftArm.rotation.set(-0.88 - burst * 0.65, 0, -1.08 - burst * 0.28);
      rig.rightArm.rotation.set(-0.88 - burst * 0.65, 0, 1.08 + burst * 0.28);
      rig.leftLeg.rotation.set(-0.4, 0, 0);
      rig.rightLeg.rotation.set(0.4, 0, 0);
      rig.body.rotation.set(-0.2 - burst * 0.12, 0, 0);
      rig.body.position.set(0, 0.9 + burst * 0.34 + vibe, 0);
      rig.body.scale.set(1.14, 0.93, 1.14);
    }
  }

  dispose(): void {
    this.destroyed = true;
    this.clearSkillLock();
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.unbindEvents();
    soundEngine.setChargeHum(false);
    soundEngine.stopZoneMusic();
    if (this.wsReconnectTimer !== null) {
      window.clearTimeout(this.wsReconnectTimer);
      this.wsReconnectTimer = null;
    }
    this.disposeSprite(this.localSpeechSprite);
    for (const id of [...this.remotePlayers.keys()]) {
      this.removeRemotePlayer(id);
    }
    if (this.ws) {
      this.ws.onclose = null;
      this.ws.close();
      this.ws = null;
    }
    this.vfx.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}

function lerpAngle(a: number, b: number, t: number): number {
  let diff = b - a;
  while (diff < -Math.PI) diff += Math.PI * 2;
  while (diff > Math.PI) diff -= Math.PI * 2;
  return a + diff * t;
}
