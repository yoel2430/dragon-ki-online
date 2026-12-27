import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  clamp,
  distance3D,
  formatPowerLevel,
} from '../shared/combatMath.ts';
import {
  COMBAT_CONSTANTS,
  RACE_CONFIGS,
  ZONES,
  getGroundHeight,
} from '../shared/gameConfig.ts';
import type {
  AmuletDurationKey,
  AmuletId,
  AppearanceConfig,
  CombatActionResponse,
  DamageEvent,
  DangerZoneEvent,
  ItemId,
  LootDrop,
  MobState,
  PlayerState,
  RaceId,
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
  buildLootMesh,
  buildMobRig,
  buildNpcRig,
  buildPortalRig,
  type FighterRig,
  type MobRig,
} from './models.ts';
import { createNameplateSprite } from './textures.ts';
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
  kind: 'npc' | 'portal' | 'spaceship' | 'altar' | 'dragonball';
  label: string;
  zoneId?: ZoneId;
  ballId?: string;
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
  onOpenGranPatriarca?: () => void;
  onZoneTransition: (zoneName: string | null) => void;
  onWorldEvent?: (event: import('../shared/types.ts').WorldEventState | null) => void;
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
  private npcRig: { group: THREE.Group; marker: THREE.Mesh } | null = null;
  private portalRigs: Array<{ portal: ZonePortal; group: THREE.Group; disc: THREE.Mesh }> = [];
  private mobRigs = new Map<string, { rig: MobRig; state: MobState }>();
  private lootMeshes = new Map<string, { group: THREE.Group; data: LootDrop }>();
  private dragonBallMeshes = new Map<string, { group: THREE.Group; data: WorldDragonBall }>();
  private dangerZoneMeshes: Array<{ mesh: THREE.Mesh; ring: THREE.Mesh; data: DangerZoneEvent; createdAt: number }> = [];
  private shenlongGroup: THREE.Group | null = null;
  private shenlongUntil = 0;
  private remotePlayers = new Map<string, { rig: FighterRig; targetPos: THREE.Vector3; targetRot: number; snap: RemotePlayerSnapshot }>();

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
  private lockedMobId: string | null = null;

  // Juice & VFX
  private hitstopTimer = 0;
  private shakeIntensity = 0;
  private attackAnimTimer = 0;
  private attackComboVis = 0;
  private elapsed = 0;
  private lastTime = 0;
  private projectiles: ActiveProjectile[] = [];
  private beams: ActiveBeam[] = [];
  private bursts: ActiveBurst[] = [];
  private floatingRaw: Array<FloatingText & { worldPos: THREE.Vector3; vy: number }> = [];
  private floatingIdCounter = 1;
  private solarDome: THREE.Mesh | null = null;
  private solarDomeLife = 0;

  // Input state (separated continuous held vs edge)
  private held = new Set<string>();
  private ws: WebSocket | null = null;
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
    this.renderer.toneMappingExposure = 1.14;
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
    pmrem.dispose();

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(58, w / h, 0.2, 420);

    // 3-Point Outdoor Lighting Rig
    this.hemiLight = new THREE.HemisphereLight('#93c5fd', '#547338', 0.9);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight('#fff6d8', 2.3);
    this.keyLight.position.set(28, 46, 26);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.left = -46;
    this.keyLight.shadow.camera.right = 46;
    this.keyLight.shadow.camera.top = 46;
    this.keyLight.shadow.camera.bottom = -46;
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 140;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight('#bae6fd', 0.95);
    this.rimLight.position.set(-22, 18, -32);
    this.scene.add(this.rimLight);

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
      // Orbit drag starts only if holding drag; quick click triggers melee
      this.isDraggingCamera = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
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
    this.cameraYaw -= dx * 0.0065;
    this.cameraPitch = clamp(this.cameraPitch + dy * 0.005, 0.08, 0.95);
  };

  private onPointerUp = (e: PointerEvent): void => {
    if (e.button === 0) {
      this.isDraggingCamera = false;
    }
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    const code = e.code;
    const wasHeld = this.held.has(code);
    this.held.add(code);

    if (this.mode !== 'playing' || !this.playerState) return;

    if (!wasHeld) {
      if (code === 'Space') {
        e.preventDefault();
        this.handleJumpOrFlyUp();
      } else if (code === 'KeyF') {
        this.toggleFlight();
      } else if (code === 'KeyJ') {
        void this.triggerMelee();
      } else if (code === 'KeyK') {
        void this.triggerKiBlast();
      } else if (code === 'KeyE') {
        this.handleInteractOrDash();
      } else if (code === 'ShiftLeft' || code === 'ShiftRight') {
        this.triggerDash();
      } else if (code === 'Tab') {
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
      } else if (code === 'KeyH') {
        void this.useItem('use_senzu');
      } else if (code === 'KeyB') {
        this.cb.onToggleInventory();
      } else if (code === 'KeyC') {
        this.setCharging(true);
      }
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.held.delete(e.code);
    if (e.code === 'KeyC' && this.isChargingLocal) {
      this.setCharging(false);
    }
  };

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
    // Migrate legacy single save into Slot1 if Slot1 is empty
    try {
      const legacy = localStorage.getItem('dragon_ki_save_v1');
      if (legacy && !localStorage.getItem('dragon_ki_slot_Slot1')) {
        localStorage.setItem('dragon_ki_slot_Slot1', legacy);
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
    } catch {
      // ignore
    }
  }

  applyPlayerState(player: PlayerState): void {
    this.playerState = player;
    applyAppearanceToRig(
      this.playerRig,
      player.race,
      player.appearance,
      player.equipped,
      player.equipmentMeta,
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
  ): Promise<boolean> {
    this.activeSlotId = slotId;
    let saved: Partial<PlayerState> | undefined;
    try {
      const raw = localStorage.getItem(`dragon_ki_slot_${slotId}`);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PlayerState>;
        if (parsed.race === race) saved = parsed;
      }
    } catch {
      // ignore storage errors
    }

    const mergedSaved: Partial<PlayerState> = {
      ...(saved ?? {}),
      appearance: appearance ?? saved?.appearance ?? this.previewAppearance,
    };

    try {
      const res = await fetch('/api/auth/character', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, race, savedState: mergedSaved }),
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
        appearance: p.appearance,
        disciple: p.disciple,
        clanId: p.clanId,
        clanTag: p.clanTag,
        tournamentPoints: p.tournamentPoints,
        tournamentWins: p.tournamentWins,
        updatedAt: Date.now(),
      });
      localStorage.setItem(`dragon_ki_slot_${this.activeSlotId}`, payload);
      localStorage.setItem('dragon_ki_save_v1', payload);
    } catch {
      // ignore
    }
  }

  private connectWebSocket(): void {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    if (!this.playerState) return;
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${protocol}//${window.location.host}/ws`);
    this.ws = ws;

    ws.onopen = () => {
      if (!this.playerState) return;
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
      this.ws = null;
    };
  }

  private handleWsMessage(msg: WsServerMessage): void {
    if (!this.playerState) return;
    if (msg.type === 'zone_state' && msg.zoneId === this.currentZoneId) {
      this.syncMobs(msg.mobs);
      this.syncLoot(msg.loot);
      if (msg.dragonBalls) this.syncDragonBalls(msg.dragonBalls);
      if (msg.players.length > 0) this.syncRemotePlayers(msg.players);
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
      this.spawnShenlongSkyVFX(msg.position, msg.durationMs);
    } else if (msg.type === 'player_updated') {
      if (msg.player.id === this.playerState.id) return;
      this.upsertRemotePlayer(msg.player);
      this.cb.onOnlineCount(1 + this.remotePlayers.size);
    } else if (msg.type === 'player_left') {
      const rem = this.remotePlayers.get(msg.playerId);
      if (rem) {
        this.scene.remove(rem.rig.group);
        this.remotePlayers.delete(msg.playerId);
        this.cb.onOnlineCount(1 + this.remotePlayers.size);
      }
    } else if (msg.type === 'player_damaged' && msg.playerId === this.playerState.id) {
      this.playerState.stats.hp = msg.hp;
      this.playerState.stats.maxHp = msg.maxHp;
      if (msg.hp <= 0) {
        this.playerState.isDead = true;
        if (msg.respawnAt) this.playerState.respawnAt = msg.respawnAt;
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
    } else if (msg.type === 'combat_vfx') {
      if (msg.vfx === 'ki_blast') {
        this.spawnProjectile(msg.origin, msg.target, msg.color, 0.24);
      } else if (msg.vfx === 'beam') {
        this.spawnBeam(msg.origin, msg.target, msg.color);
      }
    } else if (msg.type === 'world_event_updated') {
      this.cb.onWorldEvent?.(msg.event);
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
    for (const p of this.portalRigs) this.scene.remove(p.group);
    this.portalRigs = [];
    for (const m of this.mobRigs.values()) this.scene.remove(m.rig.group);
    this.mobRigs.clear();
    for (const l of this.lootMeshes.values()) this.scene.remove(l.group);
    this.lootMeshes.clear();
    for (const db of this.dragonBallMeshes.values()) this.scene.remove(db.group);
    this.dragonBallMeshes.clear();
    for (const dz of this.dangerZoneMeshes) {
      this.scene.remove(dz.mesh);
      this.scene.remove(dz.ring);
    }
    this.dangerZoneMeshes = [];
    for (const r of this.remotePlayers.values()) this.scene.remove(r.rig.group);
    this.remotePlayers.clear();
    this.lockedMobId = null;
    this.cb.onTargetUpdate(null);

    // Fog & Lights match zone atmosphere
    this.scene.background = new THREE.Color(zone.skyHorizon);
    this.scene.fog = new THREE.FogExp2(zone.fogColor, zone.fogDensity);
    this.keyLight.color.set(zone.sunColor);
    this.keyLight.intensity = zone.sunIntensity;
    this.hemiLight.color.set(zone.hemiSky);
    this.hemiLight.groundColor.set(zone.hemiGround);

    // Build terrain, cliffs, trees, landmarks
    this.currentWorld = buildZoneWorld(zone, this.renderer.capabilities.getMaxAnisotropy());
    this.scene.add(this.currentWorld.group);

    // NPC Master
    this.npcRig = buildNpcRig(zone.npc);
    const ny = getGroundHeight(zone.npc.position.x, zone.npc.position.z, zoneId);
    this.npcRig.group.position.set(zone.npc.position.x, ny, zone.npc.position.z);
    this.scene.add(this.npcRig.group);

    // Portals
    this.rebuildPortals();

    // Fase 10: Dynamic zone music crossfade
    if (this.mode === 'playing') {
      soundEngine.startZoneMusic(zoneId);
    }
  }

  private rebuildPortals(): void {
    for (const p of this.portalRigs) this.scene.remove(p.group);
    this.portalRigs = [];
    const zone = ZONES[this.currentZoneId];
    const pl = this.playerState?.powerLevel ?? 100;
    for (const portal of zone.portals) {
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

  private upsertMob(mob: MobState): void {
    let entry = this.mobRigs.get(mob.instanceId);
    if (!entry) {
      const rig = buildMobRig(mob);
      rig.group.position.set(mob.position.x, mob.position.y, mob.position.z);
      this.scene.add(rig.group);
      entry = { rig, state: mob };
      this.mobRigs.set(mob.instanceId, entry);
    } else {
      entry.state = mob;
    }
    entry.rig.group.visible = mob.alive;
    if (this.lockedMobId === mob.instanceId) {
      if (!mob.alive) {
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
    if (this.shenlongGroup) {
      this.scene.remove(this.shenlongGroup);
      this.shenlongGroup = null;
    }
    const g = new THREE.Group();
    g.position.set(origin.x, origin.y, origin.z);

    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(2.6, 4.2, 46, 16, 1, true),
      new THREE.MeshBasicMaterial({
        color: '#fde047',
        transparent: true,
        opacity: 0.38,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    pillar.position.y = 22;
    g.add(pillar);

    // Emerald serpent body segments coiling high in the sky
    for (let i = 0; i < 16; i++) {
      const r = i === 0 ? 3.2 : Math.max(1.2, 2.7 - i * 0.09);
      const seg = new THREE.Mesh(
        new THREE.SphereGeometry(r, 12, 10),
        new THREE.MeshStandardMaterial({
          color: i === 0 ? '#16a34a' : '#10b981',
          emissive: '#059669',
          emissiveIntensity: 0.75,
          roughness: 0.25,
        }),
      );
      const angle = i * 0.48;
      seg.position.set(Math.cos(angle) * 6.5, 34 - i * 1.4, Math.sin(angle) * 6.5);
      g.add(seg);
      if (i === 0) {
        const eyeGeo = new THREE.SphereGeometry(0.55, 8, 8);
        const eyeMat = new THREE.MeshBasicMaterial({ color: '#ef4444' });
        const lEye = new THREE.Mesh(eyeGeo, eyeMat);
        const rEye = new THREE.Mesh(eyeGeo, eyeMat);
        lEye.position.set(seg.position.x - 1.1, seg.position.y + 0.7, seg.position.z + 2.4);
        rEye.position.set(seg.position.x + 1.1, seg.position.y + 0.7, seg.position.z + 2.4);
        g.add(lEye, rEye);
      }
    }

    this.scene.add(g);
    this.shenlongGroup = g;
    this.shenlongUntil = Date.now() + durationMs;
    this.keyLight.intensity = 0.55;
    this.hemiLight.intensity = 0.35;
    soundEngine.playTransform(true);
    this.shakeIntensity = Math.max(this.shakeIntensity, 0.55);
  }

  private syncRemotePlayers(players: RemotePlayerSnapshot[]): void {
    for (const p of players) this.upsertRemotePlayer(p);
  }

  private upsertRemotePlayer(snap: RemotePlayerSnapshot): void {
    if (snap.zoneId !== this.currentZoneId) return;
    if (this.playerState && snap.id === this.playerState.id) return;
    let entry = this.remotePlayers.get(snap.id);
    if (!entry) {
      const rig = buildFighterRig(snap.race, snap.appearance);
      rig.group.position.set(snap.position.x, snap.position.y, snap.position.z);
      this.scene.add(rig.group);
      entry = {
        rig,
        targetPos: new THREE.Vector3(snap.position.x, snap.position.y, snap.position.z),
        targetRot: snap.rotationY,
        snap,
      };
      this.remotePlayers.set(snap.id, entry);
    } else {
      entry.targetPos.set(snap.position.x, snap.position.y, snap.position.z);
      entry.targetRot = snap.rotationY;
      entry.snap = snap;
    }
  }

  private handleJumpOrFlyUp(): void {
    if (!this.playerState) return;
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
    if (!this.playerState) return;
    if (!this.playerState.isFlying && this.playerState.stats.ki < 8) {
      this.cb.onToast('Ki insuficiente para volar.', 'warn');
      return;
    }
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
  }

  setCharging(active: boolean): void {
    if (!this.playerState) return;
    if (active && this.playerState.isFlying) {
      this.playerState.isFlying = false;
    }
    this.isChargingLocal = active;
    this.playerState.isCharging = active;
    soundEngine.setChargeHum(active);
    void fetch('/api/charge/tick', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ playerId: this.playerState.id, isCharging: active }),
    });
  }

  private cycleTarget(): void {
    const alive = [...this.mobRigs.values()]
      .filter((m) => m.state.alive)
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
      if (entry && entry.state.alive) return entry.state;
    }
    const nearest = [...this.mobRigs.values()]
      .filter(
        (m) =>
          m.state.alive &&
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
    if (!this.playerState) return;
    const target = this.getOrAutoTarget(28);
    if (target) {
      const dx = target.position.x - this.playerRig.group.position.x;
      const dz = target.position.z - this.playerRig.group.position.z;
      const dist = Math.hypot(dx, dz) || 1;
      const move = Math.min(Math.max(0, dist - 2.6), 14);
      this.spawnBurst(this.playerRig.group.position, RACE_CONFIGS[this.playerState.race].auraColor, 10);
      this.playerRig.group.position.x += (dx / dist) * move;
      this.playerRig.group.position.z += (dz / dist) * move;
      this.playerRig.group.rotation.y = Math.atan2(dx, dz);
      this.spawnBurst(this.playerRig.group.position, RACE_CONFIGS[this.playerState.race].auraColor, 10);
    } else {
      const fx = Math.sin(this.playerRig.group.rotation.y);
      const fz = Math.cos(this.playerRig.group.rotation.y);
      this.playerRig.group.position.x += fx * 9;
      this.playerRig.group.position.z += fz * 9;
      this.spawnBurst(this.playerRig.group.position, '#f8fafc', 8);
    }
    soundEngine.playDash();
    this.shakeIntensity = Math.max(this.shakeIntensity, 0.14);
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

    // Altar de Shenlong
    if (zone.altarPos) {
      const dAltar = Math.hypot(pPos.x - zone.altarPos.x, pPos.z - zone.altarPos.z);
      if (dAltar < 6.0) {
        this.cb.onOpenWish();
        return;
      }
    }

    // Spaceship (Planetas / Zonas)
    const dShip = Math.hypot(pPos.x - zone.spaceshipPos.x, pPos.z - zone.spaceshipPos.z);
    if (dShip < 6.4) {
      this.cb.onOpenMap();
      return;
    }

    // Check NPC
    const dNpc = Math.hypot(pPos.x - zone.npc.position.x, pPos.z - zone.npc.position.z);
    if (dNpc < 6.5) {
      void this.interactNpc();
      return;
    }

    // Check Portals
    for (const portal of zone.portals) {
      const d = Math.hypot(pPos.x - portal.position.x, pPos.z - portal.position.z);
      if (d < 6.8) {
        void this.travelZone(portal.targetZoneId);
        return;
      }
    }

    this.triggerDash();
  }

  async triggerMelee(): Promise<void> {
    if (!this.playerState || this.playerState.stats.hp <= 0) return;
    this.setCharging(false);
    const target = this.getOrAutoTarget(COMBAT_CONSTANTS.MELEE_RANGE + 5);
    this.attackAnimTimer = 0.24;
    this.attackComboVis = (this.attackComboVis + 1) % 4;
    if (target) {
      const dx = target.position.x - this.playerRig.group.position.x;
      const dz = target.position.z - this.playerRig.group.position.z;
      this.playerRig.group.rotation.y = Math.atan2(dx, dz);
    }
    await this.sendCombatAction({
      action: 'melee',
      targetMobId: target?.instanceId,
    });
  }

  async triggerKiBlast(): Promise<void> {
    if (!this.playerState || this.playerState.stats.hp <= 0) return;
    this.setCharging(false);
    const target = this.getOrAutoTarget(COMBAT_CONSTANTS.KI_BLAST_RANGE);
    if (target) {
      const dx = target.position.x - this.playerRig.group.position.x;
      const dz = target.position.z - this.playerRig.group.position.z;
      this.playerRig.group.rotation.y = Math.atan2(dx, dz);
    }
    await this.sendCombatAction({
      action: 'ki_blast',
      targetMobId: target?.instanceId,
    });
  }

  async triggerSkill(slot: SkillSlot): Promise<void> {
    if (!this.playerState || this.playerState.stats.hp <= 0) return;
    this.setCharging(false);
    const target = this.getOrAutoTarget(34);
    await this.sendCombatAction({
      action: 'skill',
      skillSlot: slot,
      targetMobId: target?.instanceId,
    });
  }

  async useItem(kind: 'use_senzu' | 'use_capsule'): Promise<void> {
    if (!this.playerState) return;
    await this.sendCombatAction({ action: kind });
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

  async interactNpc(): Promise<void> {
    if (!this.playerState) return;
    if (ZONES[this.currentZoneId].npc.id === 'gran_patriarca') {
      this.cb.onOpenGranPatriarca?.();
      return;
    }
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
      if (data.completed) soundEngine.playQuestComplete();
      this.cb.onDialogue(ZONES[this.currentZoneId].npc.name, data.message, data.completed);
    } catch {
      this.cb.onToast('No se pudo hablar con el maestro.', 'warn');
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
        applyAppearanceToRig(
          this.playerRig,
          data.player.race,
          data.player.appearance,
          data.player.equipped,
          data.player.equipmentMeta,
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
        applyAppearanceToRig(
          this.playerRig,
          data.player.race,
          data.player.appearance,
          data.player.equipped,
          data.player.equipmentMeta,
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
      if (data.ok && data.player) {
        this.playerState = data.player;
        this.persistLocal(data.player);
        this.cb.onPlayerUpdate(data.player);
        soundEngine.playHeal();
        this.cb.onToast(data.message ?? 'Semillas mejoradas.', 'success');
        return { ok: true, message: data.message };
      }
      this.cb.onToast(data.reason ?? 'No se pudo mejorar las Semillas.', 'warn');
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

  async grantWish(wishId: WishId): Promise<boolean> {
    if (!this.playerState) return false;
    try {
      const res = await fetch('/api/shenlong/wish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId: this.playerState.id, wishId }),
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

  async travelSubZone(subZoneId: string): Promise<boolean> {
    if (!this.playerState) return false;
    try {
      const res = await fetch('/api/world/subzone/travel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId: this.playerState.id, subZoneId }),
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
      const changed3DZone = data.player.zoneId !== this.playerState.zoneId;
      const destLabel = data.subZoneName ?? ZONES[data.player.zoneId].name;
      soundEngine.playDash();

      if (!changed3DZone) {
        this.playerState = data.player;
        this.persistLocal(data.player);
        this.cb.onPlayerUpdate(data.player);
        this.cb.onToast(`Entraste a ${destLabel}.`, 'success');
        return true;
      }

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
      }, 320);
      window.setTimeout(() => {
        this.cb.onZoneTransition(null);
      }, 980);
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
  }): Promise<void> {
    if (!this.playerState) return;
    const p = this.playerRig.group.position;
    const aimDir: Vec3 = {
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
          ...partial,
        }),
      });
      const data = (await res.json()) as CombatActionResponse;
      if (data.player) {
        const oldPL = this.playerState.powerLevel;
        this.playerState = data.player;
        this.persistLocal(data.player);
        this.cb.onPlayerUpdate(data.player);
        if (Math.floor(oldPL / 100) !== Math.floor(data.player.powerLevel / 100)) {
          this.rebuildPortals();
        }
      }

      if (!data.ok) {
        if (data.reason) this.cb.onToast(data.reason, 'warn');
        return;
      }

      if (data.affectedMobs) {
        for (const m of data.affectedMobs) this.upsertMob(m);
      }

      for (const evt of data.damageEvents) {
        this.spawnFloatingText(evt);
        this.spawnBurst(evt.position, evt.isCrit ? '#fbbf24' : evt.color, evt.isCrit ? 14 : 8);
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
        this.shakeIntensity = Math.max(this.shakeIntensity, data.hitstopMs > 45 ? 0.42 : 0.2);
      }

      // Trigger visual + audio feedback
      if (data.vfx === 'melee') {
        if (data.damageEvents.length > 0) {
          soundEngine.playMeleeHit(data.comboStep ?? 0, data.damageEvents.some((e) => e.isCrit));
        } else {
          soundEngine.playMeleeSwing();
        }
      } else if (data.vfx === 'ki_blast' && data.vfxOrigin && data.vfxTarget) {
        soundEngine.playKiBlast();
        this.spawnProjectile(data.vfxOrigin, data.vfxTarget, data.vfxColor ?? '#38bdf8', 0.22);
      } else if (data.vfx === 'beam' && data.vfxOrigin && data.vfxTarget) {
        soundEngine.playBeam();
        this.spawnBeam(data.vfxOrigin, data.vfxTarget, data.vfxColor ?? '#0ea5e9');
      } else if (data.vfx === 'rush' && data.vfxTarget) {
        soundEngine.playMeleeHit(3, true);
        this.playerRig.group.position.set(
          data.player.position.x,
          data.player.position.y,
          data.player.position.z,
        );
        this.spawnBurst(data.vfxTarget, data.vfxColor ?? '#fb923c', 18);
      } else if (data.vfx === 'solar_flare') {
        soundEngine.playTransform(true);
        this.spawnSolarDome(data.vfxOrigin ?? p, data.vfxColor ?? '#fef08a');
      } else if (data.vfx === 'heal') {
        soundEngine.playHeal();
        this.spawnBurst(p, data.vfxColor ?? '#4ade80', 16);
      } else if (data.vfx === 'transform') {
        soundEngine.playTransform(data.player.transformed);
        this.spawnSolarDome(p, data.vfxColor ?? '#facc15');
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.55);
      }

      if (data.powerLevelGained >= 35) {
        this.cb.onToast(`+${formatPowerLevel(data.powerLevelGained)} Poder · +${data.potentialGained} Potencial`, 'success');
      }
    } catch {
      this.cb.onToast('Conexión interrumpida.', 'warn');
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

    // 1. Movement & Camera Rotation (Arrow Left/Right also rotate camera)
    if (this.held.has('ArrowLeft')) this.cameraYaw += dt * 1.9;
    if (this.held.has('ArrowRight')) this.cameraYaw -= dt * 1.9;

    const forward = new THREE.Vector3(-Math.sin(this.cameraYaw), 0, -Math.cos(this.cameraYaw));
    const right = new THREE.Vector3(Math.cos(this.cameraYaw), 0, -Math.sin(this.cameraYaw));
    _v1.set(0, 0, 0);
    if (!this.isChargingLocal && !player.isDead) {
      if (this.held.has('KeyW') || this.held.has('ArrowUp')) _v1.add(forward);
      if (this.held.has('KeyS') || this.held.has('ArrowDown')) _v1.sub(forward);
      if (this.held.has('KeyD')) _v1.add(right);
      if (this.held.has('KeyA')) _v1.sub(right);
    }

    const isMoving = _v1.lengthSq() > 0.01;
    const speedBase = player.isFlying ? 15.5 : 10.2;
    const speedMult = player.transformed ? player.transformation.speedMultiplier : 1.0;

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

    // Clamp to natural outdoor cliff radius
    const distFromCenter = Math.hypot(pPos.x, pPos.z);
    if (distFromCenter > zone.radius - 3) {
      const s = (zone.radius - 3) / distFromCenter;
      pPos.x *= s;
      pPos.z *= s;
    }

    // Vertical physics (Ground / Double Jump / Free 3D Flight)
    const groundY = getGroundHeight(pPos.x, pPos.z, zone.id);
    if (player.isFlying) {
      const ascend = this.held.has('Space') ? 1 : 0;
      const descend = this.held.has('KeyQ') || this.held.has('ControlLeft') ? 1 : 0;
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

    // Smooth local Ki charge & transformation drain visual sync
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
    } else if (!player.isFlying && !player.transformed) {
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

    // 2. Smooth chase camera + decaying shake
    const camDist = player.isFlying ? 11.2 : 9.4;
    _camDesired.set(
      pPos.x + Math.sin(this.cameraYaw) * camDist * Math.cos(this.cameraPitch),
      pPos.y + 2.4 + Math.sin(this.cameraPitch) * camDist,
      pPos.z + Math.cos(this.cameraYaw) * camDist * Math.cos(this.cameraPitch),
    );
    _camTarget.set(pPos.x, pPos.y + 1.85, pPos.z);

    this.camera.position.lerp(_camDesired, 1 - Math.exp(-10 * dt));
    if (this.shakeIntensity > 0.01) {
      this.camera.position.x += (Math.random() - 0.5) * this.shakeIntensity;
      this.camera.position.y += (Math.random() - 0.5) * this.shakeIntensity;
      this.shakeIntensity *= Math.exp(-11 * dt);
    }
    this.camera.lookAt(_camTarget);

    // 3. Mobs smooth interpolation + billboard HP bar + telegraph
    for (const entry of this.mobRigs.values()) {
      const m = entry.state;
      const g = entry.rig.group;
      g.visible = m.alive;
      if (!m.alive) continue;
      _v2.set(m.position.x, m.position.y, m.position.z);
      g.position.lerp(_v2, 1 - Math.exp(-9 * dt));
      g.rotation.y = lerpAngle(g.rotation.y, m.rotationY, 1 - Math.exp(-9 * dt));
      entry.rig.body.position.y = Math.sin(this.elapsed * 4 + g.position.x) * 0.08;

      // Hit flash
      const isFlashing = Date.now() < m.hitFlashUntil;
      entry.rig.primaryMat.emissive.set(isFlashing ? '#ffffff' : m.aiState === 'stunned' ? '#fef08a' : '#000000');
      entry.rig.primaryMat.emissiveIntensity = isFlashing ? 0.85 : m.aiState === 'stunned' ? 0.35 : 0;

      // Red telegraph ring on windup
      entry.rig.telegraphRing.visible = m.aiState === 'windup';
      if (m.aiState === 'windup') {
        const s = 1 + Math.sin(this.elapsed * 20) * 0.14;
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
    }

    // 4. Remote players interpolation
    for (const rem of this.remotePlayers.values()) {
      rem.rig.group.position.lerp(rem.targetPos, 1 - Math.exp(-10 * dt));
      rem.rig.group.rotation.y = lerpAngle(rem.rig.group.rotation.y, rem.targetRot, 1 - Math.exp(-10 * dt));
      this.animateFighterRig(rem.rig, rem.snap.isCharging, rem.snap.transformed, rem.snap.isFlying, false, true, dt);
    }

    // 4b. Fase 12: Local Discípulo (Đệ Tử) 3D avatar follow/chase smoothing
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
        if (d.mode === 'attack' || d.mode === 'protect') {
          const nearest = [...this.mobRigs.values()]
            .filter((m) => m.state.alive && distance3D(pPos, m.state.position) < 18)
            .sort((a, b) => distance3D(pPos, a.state.position) - distance3D(pPos, b.state.position))[0];
          if (nearest) {
            _v2.set(nearest.state.position.x + 2.4, nearest.state.position.y, nearest.state.position.z + 1.2);
          }
        }
        const prevDist = this.discipleRig.group.position.distanceTo(_v2);
        this.discipleRig.group.position.lerp(_v2, 1 - Math.exp(-6.5 * dt));
        const dx = _v2.x - this.discipleRig.group.position.x;
        const dz = _v2.z - this.discipleRig.group.position.z;
        if (Math.hypot(dx, dz) > 0.2) {
          this.discipleRig.group.rotation.y = lerpAngle(this.discipleRig.group.rotation.y, Math.atan2(dx, dz), 1 - Math.exp(-10 * dt));
        }
        this.animateFighterRig(this.discipleRig, false, false, player.isFlying, false, prevDist > 0.6, dt);
      }
    }

    // 5. NPC marker & Portal spin
    if (this.npcRig) {
      this.npcRig.marker.rotation.y += dt * 2.1;
      this.npcRig.marker.position.y = 3.25 + Math.sin(this.elapsed * 3.2) * 0.18;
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

    // 6d. Shenlong sky serpent animation (20s)
    if (this.shenlongGroup) {
      this.shenlongGroup.rotation.y += dt * 0.22;
      if (nowEpoch >= this.shenlongUntil) {
        this.scene.remove(this.shenlongGroup);
        this.shenlongGroup = null;
        const z = ZONES[this.currentZoneId];
        this.keyLight.intensity = z.sunIntensity;
        this.hemiLight.intensity = 0.9;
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
    if (!prompt && zone.altarPos && Math.hypot(pPos.x - zone.altarPos.x, pPos.z - zone.altarPos.z) < 5.8) {
      prompt = {
        kind: 'altar',
        label:
          player.dragonBalls.length >= 7
            ? 'Invocar a Shenlong (E)'
            : `Altar de Shenlong (${player.dragonBalls.length}/7 Esferas)`,
      };
    }
    if (!prompt && Math.hypot(pPos.x - zone.spaceshipPos.x, pPos.z - zone.spaceshipPos.z) < 6.2) {
      prompt = {
        kind: 'spaceship',
        label: 'Nave Espacial · Elegir Planeta (E)',
      };
    }
    if (!prompt && Math.hypot(pPos.x - zone.npc.position.x, pPos.z - zone.npc.position.z) < 6.2) {
      prompt = { kind: 'npc', label: `Hablar con ${zone.npc.name} (E)` };
    }
    if (!prompt) {
      for (const portal of zone.portals) {
        if (Math.hypot(pPos.x - portal.position.x, pPos.z - portal.position.z) < 6.4) {
          const zeniTxt = portal.travelCostZeni ? ` · ${portal.travelCostZeni} Zeni` : '';
          prompt = {
            kind: 'portal',
            label:
              player.powerLevel >= portal.requiredPL
                ? `Viajar a ${portal.label}${zeniTxt} (E)`
                : `${portal.label} · Requiere PL ${portal.requiredPL}`,
            zoneId: portal.targetZoneId,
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

    // 10. Periodic HUD push & WebSocket move sync (10 Hz)
    if (nowMs - this.lastHudPush > 110) {
      this.lastHudPush = nowMs;
      this.cb.onPlayerUpdate({ ...player, stats: { ...player.stats } });
    }
    if (this.ws && this.ws.readyState === 1 && nowMs - this.lastMoveSend > 95) {
      this.lastMoveSend = nowMs;
      this.ws.send(
        JSON.stringify({
          type: 'move',
          playerId: player.id,
          position: player.position,
          rotationY: player.rotationY,
          isFlying: player.isFlying,
          isCharging: this.isChargingLocal,
        }),
      );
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
  ): void {
    const cfg = RACE_CONFIGS[rig.race];
    const hasDivine =
      rig === this.playerRig && Boolean(this.playerState?.hasShenlongPower);
    const hasFusion =
      rig === this.playerRig && Boolean(this.playerState?.fusion?.active);
    const targetAuraColor = hasFusion
      ? '#38bdf8'
      : transformed
        ? hasDivine
          ? '#34d399'
          : cfg.transformation.auraColor
        : cfg.auraColor;

    // Hair color shift on transformation or Pothala Fusion
    if (transformed || hasFusion) {
      rig.hairMat.color.set(hasFusion ? '#fef08a' : hasDivine ? '#a7f3d0' : cfg.transformation.hairColor);
      rig.hairMat.emissive.set(hasFusion ? '#fbbf24' : targetAuraColor);
      rig.hairMat.emissiveIntensity = hasFusion ? 0.85 : 0.55;
      rig.hairGroup.scale.set(hasFusion ? 1.12 : 1.06, hasFusion ? 1.2 : 1.15, hasFusion ? 1.12 : 1.06);
    } else {
      rig.hairMat.color.set(rig.baseHairColor);
      rig.hairMat.emissive.set('#000000');
      rig.hairMat.emissiveIntensity = 0;
      rig.hairGroup.scale.setScalar(1);
    }

    // Aura flare
    const showAura = charging || transformed || showcase || hasFusion;
    rig.auraGroup.visible = showAura;
    if (showAura) {
      rig.auraMatInner.color.set(targetAuraColor);
      rig.auraMatOuter.color.set(hasFusion ? '#facc15' : targetAuraColor);
      rig.auraRingMat.color.set(targetAuraColor);
      const pulse = 1 + Math.sin(this.elapsed * 18) * 0.12;
      const powerScale = hasFusion ? 1.38 : charging ? 1.25 : transformed ? 1.12 : 0.86;
      rig.auraInner.scale.set(pulse * powerScale, pulse * powerScale, pulse * powerScale);
      rig.auraOuter.scale.set(pulse * powerScale * 1.05, pulse * powerScale, pulse * powerScale * 1.05);
      rig.auraInner.rotation.y += dt * 4.5;
      rig.auraOuter.rotation.y -= dt * 3.1;
      rig.auraRing.rotation.z += dt * 2.5;
      rig.lightningGroup.visible = (transformed && cfg.transformation.lightning) || charging || hasFusion;
      rig.lightningGroup.rotation.y += dt * 9;
    }

    // Body pose
    if (this.attackAnimTimer > 0 && rig === this.playerRig) {
      this.attackAnimTimer -= dt;
      const swing = Math.sin((this.attackAnimTimer / 0.24) * Math.PI);
      const dir = this.attackComboVis % 2 === 0 ? -1 : 1;
      rig.rightArm.rotation.x = dir > 0 ? -swing * 1.9 : 0.2;
      rig.leftArm.rotation.x = dir < 0 ? -swing * 1.9 : 0.2;
      rig.body.rotation.y = dir * swing * 0.4;
      rig.body.scale.set(1.06, 0.96, 1.06);
    } else if (charging) {
      rig.body.position.y = 0.88 + Math.sin(this.elapsed * 22) * 0.03;
      rig.leftArm.rotation.set(-0.5, 0, -0.42);
      rig.rightArm.rotation.set(-0.5, 0, 0.42);
      rig.leftLeg.rotation.x = 0.18;
      rig.rightLeg.rotation.x = -0.18;
      rig.body.rotation.set(0.1, 0, 0);
      rig.body.scale.setScalar(1);
    } else if (flying) {
      rig.body.position.y = 0.96 + Math.sin(this.elapsed * 4.2) * 0.12;
      rig.body.rotation.x = moving ? 0.58 : 0.12;
      rig.leftArm.rotation.set(0.5, 0, -0.2);
      rig.rightArm.rotation.set(0.5, 0, 0.2);
      rig.leftLeg.rotation.x = 0.45;
      rig.rightLeg.rotation.x = 0.28;
      rig.body.scale.setScalar(1);
    } else if (moving) {
      const cycle = Math.sin(this.elapsed * 12);
      rig.body.position.y = 0.92 + Math.abs(cycle) * 0.08;
      rig.body.rotation.x = 0.16;
      rig.body.rotation.y = 0;
      rig.leftArm.rotation.set(cycle * 0.8, 0, -0.08);
      rig.rightArm.rotation.set(-cycle * 0.8, 0, 0.08);
      rig.leftLeg.rotation.x = -cycle * 0.72;
      rig.rightLeg.rotation.x = cycle * 0.72;
      rig.body.scale.setScalar(1);
    } else {
      rig.body.position.y = 0.92 + Math.sin(this.elapsed * 3.1) * 0.04;
      rig.body.rotation.set(0, 0, 0);
      rig.leftArm.rotation.set(0, 0, -0.14);
      rig.rightArm.rotation.set(0, 0, 0.14);
      rig.leftLeg.rotation.x = 0;
      rig.rightLeg.rotation.x = 0;
      rig.body.scale.setScalar(1);
    }
  }

  dispose(): void {
    this.destroyed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.unbindEvents();
    soundEngine.setChargeHum(false);
    soundEngine.stopZoneMusic();
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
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
