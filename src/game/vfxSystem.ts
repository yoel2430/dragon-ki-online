import * as THREE from 'three';
import type { Vec3 } from '../shared/types.ts';

interface SlashArcEffect {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  life: number;
  maxLife: number;
  startScale: number;
  endScale: number;
  spinSpeed: number;
}

interface ShockwaveEffect {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  life: number;
  maxLife: number;
  startScale: number;
  endScale: number;
}

interface AfterimageEffect {
  group: THREE.Group;
  materials: THREE.MeshBasicMaterial[];
  life: number;
  maxLife: number;
}

interface PillarEffect {
  group: THREE.Group;
  outerMat: THREE.MeshBasicMaterial;
  coreMat: THREE.MeshBasicMaterial;
  ring: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
  life: number;
  maxLife: number;
  radius: number;
}

interface AnimeBeamEffect {
  group: THREE.Group;
  coreMat: THREE.MeshBasicMaterial;
  outerMat: THREE.MeshBasicMaterial;
  rings: THREE.Mesh[];
  muzzle: THREE.Mesh;
  muzzleMat: THREE.MeshBasicMaterial;
  length: number;
  life: number;
  maxLife: number;
  thickness: number;
}

interface EnergyOrbEffect {
  group: THREE.Group;
  start: THREE.Vector3;
  end: THREE.Vector3;
  progress: number;
  duration: number;
  color: string;
  radius: number;
  trailTimer: number;
  onImpact?: (pos: THREE.Vector3) => void;
}

interface DomeEffect {
  group: THREE.Group;
  coreMat: THREE.MeshBasicMaterial;
  shellMat: THREE.MeshBasicMaterial;
  life: number;
  maxLife: number;
  maxRadius: number;
}

interface SparkEffect {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  vel: THREE.Vector3;
  gravity: number;
  life: number;
  maxLife: number;
  stretch: number;
}

interface SwirlEffect {
  group: THREE.Group;
  rings: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; speed: number }>;
  life: number;
  maxLife: number;
}

interface LightningEffect {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  life: number;
  maxLife: number;
}

interface DebrisEffect {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  life: number;
  maxLife: number;
}

const _tmpVec = new THREE.Vector3();
const _upVec = new THREE.Vector3(0, 1, 0);

interface DiscEffect {
  group: THREE.Group;
  start: THREE.Vector3;
  end: THREE.Vector3;
  progress: number;
  duration: number;
  color: string;
  trailTimer: number;
}

interface StretchBeamEffect {
  group: THREE.Group;
  mat: THREE.MeshBasicMaterial;
  fistMat: THREE.MeshBasicMaterial;
  life: number;
  maxLife: number;
  length: number;
}

/**
 * Modular anime-style Three.js VFX manager with pooled base geometries,
 * soft radial glow sprites for realistic Ki energy, automatic disposal,
 * and strict concurrent caps for smooth performance.
 */
export class CombatVfxSystem {
  private scene: THREE.Scene;

  // Shared reusable geometries (never disposed per-effect)
  private ringFlatGeo = new THREE.RingGeometry(0.68, 1.0, 28);
  private slashGeo = new THREE.RingGeometry(0.85, 1.55, 22, 1, -Math.PI * 0.42, Math.PI * 0.84);
  private torusThinGeo = new THREE.TorusGeometry(1.0, 0.085, 6, 22);
  private sphereGeo = new THREE.SphereGeometry(1.0, 14, 12);
  private sparkGeo = new THREE.ConeGeometry(0.085, 0.65, 5);
  private debrisGeo = new THREE.DodecahedronGeometry(0.16, 0);
  private cylinderOpenGeo = new THREE.CylinderGeometry(1.0, 1.0, 1.0, 14, 1, true);
  private discGeo = new THREE.CylinderGeometry(1.0, 1.0, 0.08, 28);
  private triangleBeamGeo = new THREE.CylinderGeometry(0.7, 1.85, 1.0, 3, 1, true);
  private triangleRingGeo = new THREE.RingGeometry(0.75, 1.0, 3);
  private glowTex: THREE.CanvasTexture;

  private slashes: SlashArcEffect[] = [];
  private shockwaves: ShockwaveEffect[] = [];
  private afterimages: AfterimageEffect[] = [];
  private pillars: PillarEffect[] = [];
  private beams: AnimeBeamEffect[] = [];
  private orbs: EnergyOrbEffect[] = [];
  private domes: DomeEffect[] = [];
  private sparks: SparkEffect[] = [];
  private swirls: SwirlEffect[] = [];
  private lightnings: LightningEffect[] = [];
  private debris: DebrisEffect[] = [];
  private discs: DiscEffect[] = [];
  private stretches: StretchBeamEffect[] = [];

  // Shared debris material
  private debrisMat = new THREE.MeshStandardMaterial({
    color: '#475569',
    roughness: 0.9,
    metalness: 0.1,
  });

  // Live casting charge visual attached near the local player
  private chargeGroup: THREE.Group | null = null;
  private chargeCoreMat: THREE.MeshBasicMaterial | null = null;
  private chargeShellMat: THREE.MeshBasicMaterial | null = null;
  private chargeRings: THREE.Mesh[] = [];
  private chargeCategory = '';
  private chargeParticleTimer = 0;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.sparkGeo.rotateX(Math.PI / 2);
    this.glowTex = this.createGlowTexture();
  }

  private createGlowTexture(): THREE.CanvasTexture {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
    grad.addColorStop(0.0, 'rgba(255,255,255,1.0)');
    grad.addColorStop(0.24, 'rgba(255,255,255,0.72)');
    grad.addColorStop(0.55, 'rgba(255,255,255,0.22)');
    grad.addColorStop(1.0, 'rgba(255,255,255,0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private makeGlowSprite(color: string, scale: number, opacity = 0.85): THREE.Sprite {
    const mat = new THREE.SpriteMaterial({
      map: this.glowTex,
      color,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sp = new THREE.Sprite(mat);
    sp.scale.set(scale, scale, 1);
    return sp;
  }

  private addMat(color: string, opacity = 0.9, doubleSide = false): THREE.MeshBasicMaterial {
    return new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: doubleSide ? THREE.DoubleSide : THREE.FrontSide,
    });
  }

  /** Glowing crescent ribbon arc for punches, hooks, uppercuts, and spinning high kicks. */
  spawnSlashArc(
    origin: Vec3,
    yaw: number,
    color: string,
    opts?: {
      heightOffset?: number;
      tiltZ?: number;
      tiltX?: number;
      startScale?: number;
      endScale?: number;
      duration?: number;
      spinSpeed?: number;
      forwardOffset?: number;
    },
  ): void {
    if (this.slashes.length >= 24) {
      const old = this.slashes.shift();
      if (old) {
        this.scene.remove(old.mesh);
        old.mat.dispose();
      }
    }
    const mat = this.addMat(color, 0.92, true);
    const mesh = new THREE.Mesh(this.slashGeo, mat);
    const fwd = opts?.forwardOffset ?? 0.95;
    mesh.position.set(
      origin.x + Math.sin(yaw) * fwd,
      origin.y + (opts?.heightOffset ?? 1.35),
      origin.z + Math.cos(yaw) * fwd,
    );
    mesh.rotation.set(
      Math.PI / 2 + (opts?.tiltX ?? 0),
      0,
      opts?.tiltZ ?? 0,
    );
    mesh.rotateY(yaw);
    const s0 = opts?.startScale ?? 0.72;
    mesh.scale.setScalar(s0);
    this.scene.add(mesh);

    // Inner bright white flash arc for anime contrast
    const coreMat = this.addMat('#ffffff', 0.85, true);
    const core = new THREE.Mesh(this.slashGeo, coreMat);
    core.scale.set(0.88, 0.88, 1);
    mesh.add(core);

    const maxLife = opts?.duration ?? 0.22;
    this.slashes.push({
      mesh,
      mat,
      life: maxLife,
      maxLife,
      startScale: s0,
      endScale: opts?.endScale ?? 1.95,
      spinSpeed: opts?.spinSpeed ?? 6.5,
    });
  }

  /** Crisp expanding ring ripple either flat on the ground or tilted toward an impact. */
  spawnShockwaveRing(
    pos: Vec3,
    color: string,
    opts?: {
      startScale?: number;
      endScale?: number;
      duration?: number;
      vertical?: boolean;
      yaw?: number;
      heightOffset?: number;
      opacity?: number;
    },
  ): void {
    if (this.shockwaves.length >= 26) {
      const old = this.shockwaves.shift();
      if (old) {
        this.scene.remove(old.mesh);
        old.mat.dispose();
      }
    }
    const mat = this.addMat(color, opts?.opacity ?? 0.88, true);
    const mesh = new THREE.Mesh(this.ringFlatGeo, mat);
    mesh.position.set(pos.x, pos.y + (opts?.heightOffset ?? 0.14), pos.z);
    if (opts?.vertical) {
      mesh.rotation.set(0, opts?.yaw ?? 0, 0);
    } else {
      mesh.rotation.x = -Math.PI / 2;
    }
    const s0 = opts?.startScale ?? 0.45;
    mesh.scale.setScalar(s0);
    this.scene.add(mesh);
    const maxLife = opts?.duration ?? 0.36;
    this.shockwaves.push({
      mesh,
      mat,
      life: maxLife,
      maxLife,
      startScale: s0,
      endScale: opts?.endScale ?? 4.8,
    });
  }

  /** Translucent Dragon Ball speed-ghost silhouette left behind on dashes, rushes, and spin kicks. */
  spawnAfterimage(sourceGroup: THREE.Object3D, color: string, life = 0.24): void {
    if (this.afterimages.length >= 16) {
      const old = this.afterimages.shift();
      if (old) {
        this.scene.remove(old.group);
        for (const m of old.materials) m.dispose();
      }
    }
    const group = new THREE.Group();
    const materials: THREE.MeshBasicMaterial[] = [];
    const ghostMat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    materials.push(ghostMat);

    // Simplified silhouette built from 4 parts matching pose position & rotation
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.8, 0.38), ghostMat);
    torso.position.y = 1.28;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), ghostMat);
    head.position.y = 1.94;
    const legs = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.82, 0.3), ghostMat);
    legs.position.y = 0.45;
    group.add(torso, head, legs);

    group.position.copy(sourceGroup.position);
    group.rotation.copy(sourceGroup.rotation);
    this.scene.add(group);
    this.afterimages.push({ group, materials, life, maxLife: life });
  }

  /** Towering vertical anime energy column for transformations, heals, Kaioken, and ultimates. */
  spawnEnergyPillar(
    pos: Vec3,
    color: string,
    opts?: { height?: number; radius?: number; duration?: number },
  ): void {
    if (this.pillars.length >= 10) {
      const old = this.pillars.shift();
      if (old) this.disposePillar(old);
    }
    const h = opts?.height ?? 18;
    const r = opts?.radius ?? 1.45;
    const maxLife = opts?.duration ?? 0.65;

    const group = new THREE.Group();
    group.position.set(pos.x, pos.y, pos.z);

    const outerMat = this.addMat(color, 0.46, true);
    const outer = new THREE.Mesh(this.cylinderOpenGeo, outerMat);
    outer.scale.set(r, h, r);
    outer.position.y = h * 0.5;
    group.add(outer);

    const coreMat = this.addMat('#ffffff', 0.72, true);
    const core = new THREE.Mesh(this.cylinderOpenGeo, coreMat);
    core.scale.set(r * 0.46, h, r * 0.46);
    core.position.y = h * 0.5;
    group.add(core);

    const ringMat = this.addMat(color, 0.85, true);
    const ring = new THREE.Mesh(this.ringFlatGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.16;
    ring.scale.setScalar(r * 1.4);
    group.add(ring);

    this.scene.add(group);
    this.pillars.push({ group, outerMat, coreMat, ring, ringMat, life: maxLife, maxLife, radius: r });
  }

  /** Dual-core Kamehameha / Masenko / Makankosappo energy beam with spiraling coils & muzzle flare. */
  spawnAnimeBeam(
    origin: Vec3,
    target: Vec3,
    color: string,
    opts?: { thickness?: number; duration?: number; spiralColor?: string; rings?: number },
  ): void {
    const s = new THREE.Vector3(origin.x, origin.y, origin.z);
    const e = new THREE.Vector3(target.x, target.y, target.z);
    const dist = Math.max(1.5, s.distanceTo(e));
    const thickness = opts?.thickness ?? 0.75;
    const maxLife = opts?.duration ?? 0.58;

    const group = new THREE.Group();
    group.position.copy(s);
    group.lookAt(e);

    // Outer saturated aura beam along +Z
    const outerMat = this.addMat(color, 0.76, true);
    const outer = new THREE.Mesh(this.cylinderOpenGeo, outerMat);
    outer.rotation.x = Math.PI / 2;
    outer.scale.set(thickness, dist, thickness);
    outer.position.z = dist * 0.5;
    group.add(outer);

    // Hot pure-white core
    const coreMat = this.addMat('#ffffff', 0.96, true);
    const core = new THREE.Mesh(this.cylinderOpenGeo, coreMat);
    core.rotation.x = Math.PI / 2;
    core.scale.set(thickness * 0.44, dist, thickness * 0.44);
    core.position.z = dist * 0.5;
    group.add(core);

    // Muzzle charge sphere + volumetric radial flare sprite right at caster's hands
    const muzzleMat = this.addMat('#ffffff', 0.95);
    const muzzle = new THREE.Mesh(this.sphereGeo, muzzleMat);
    muzzle.scale.setScalar(thickness * 1.48);
    group.add(muzzle);
    const muzzleGlow = this.makeGlowSprite(color, thickness * 5.2, 0.85);
    group.add(muzzleGlow);
    const tipGlow = this.makeGlowSprite(color, thickness * 4.8, 0.78);
    tipGlow.position.z = dist;
    group.add(tipGlow);

    // Animated spiraling energy rings running down the beam
    const ringCount = opts?.rings ?? 4;
    const ringColor = opts?.spiralColor ?? '#fef08a';
    const rings: THREE.Mesh[] = [];
    for (let i = 0; i < ringCount; i++) {
      const rMat = this.addMat(i % 2 === 0 ? ringColor : color, 0.9);
      const rMesh = new THREE.Mesh(this.torusThinGeo, rMat);
      rMesh.scale.setScalar(thickness * 1.25);
      rMesh.position.z = (i / ringCount) * dist;
      group.add(rMesh);
      rings.push(rMesh);
    }

    this.scene.add(group);
    this.beams.push({ group, coreMat, outerMat, rings, muzzle, muzzleMat, length: dist, life: maxLife, maxLife, thickness });

    // Subtle ionized dust sparks along the beam path
    const steps = Math.min(6, Math.max(2, Math.floor(dist / 5)));
    for (let i = 1; i <= steps; i++) {
      const frac = i / (steps + 1);
      this.spawnImpactSparks(
        {
          x: s.x + (e.x - s.x) * frac,
          y: s.y + (e.y - s.y) * frac,
          z: s.z + (e.z - s.z) * frac,
        },
        i % 2 === 0 ? ringColor : color,
        3,
        6.5,
        0,
      );
    }

    // Target flare dome & ground shockwave ring at impact point
    this.spawnExplosionDome(target, color, thickness * 5.2, 0.42);
    this.spawnShockwaveRing(target, ringColor, { startScale: 0.5, endScale: thickness * 7.2, duration: 0.44 });
    this.spawnImpactSparks(target, color, 16, 15);
  }

  /** Glowing multi-layered Ki projectile orb with volumetric sprite glow & comet wake sparks. */
  spawnEnergyOrb(
    origin: Vec3,
    target: Vec3,
    color: string,
    opts?: {
      radius?: number;
      duration?: number;
      onImpact?: (pos: THREE.Vector3) => void;
    },
  ): void {
    const r = opts?.radius ?? 0.42;
    const group = new THREE.Group();
    group.position.set(origin.x, origin.y, origin.z);

    const core = new THREE.Mesh(this.sphereGeo, this.addMat('#ffffff', 0.98));
    core.scale.setScalar(r * 0.58);
    const shell = new THREE.Mesh(this.sphereGeo, this.addMat(color, 0.72));
    shell.scale.setScalar(r);
    const halo = new THREE.Mesh(this.sphereGeo, this.addMat(color, 0.25));
    halo.scale.setScalar(r * 1.65);
    const glow = this.makeGlowSprite(color, r * 4.4, 0.8);
    group.add(core, shell, halo, glow);

    this.scene.add(group);
    this.orbs.push({
      group,
      start: new THREE.Vector3(origin.x, origin.y, origin.z),
      end: new THREE.Vector3(target.x, target.y, target.z),
      progress: 0,
      duration: Math.max(0.08, opts?.duration ?? 0.24),
      color,
      radius: r,
      trailTimer: 0,
      onImpact: opts?.onImpact,
    });
  }

  /** Spinning golden Kienzan razor disc that homes cleanly into the target with spark trail. */
  spawnKienzanDisc(origin: Vec3, target: Vec3, color = '#facc15'): void {
    const group = new THREE.Group();
    group.position.set(origin.x, origin.y, origin.z);
    const blade = new THREE.Mesh(this.discGeo, this.addMat(color, 0.88, true));
    blade.scale.set(1.55, 1, 1.55);
    const inner = new THREE.Mesh(this.discGeo, this.addMat('#ffffff', 0.96, true));
    inner.scale.set(0.95, 1.15, 0.95);
    const rim = new THREE.Mesh(this.torusThinGeo, this.addMat('#fef08a', 0.95));
    rim.rotation.x = Math.PI / 2;
    rim.scale.setScalar(1.52);
    const glow = this.makeGlowSprite(color, 4.2, 0.72);
    group.add(blade, inner, rim, glow);

    this.scene.add(group);
    this.discs.push({
      group,
      start: new THREE.Vector3(origin.x, origin.y, origin.z),
      end: new THREE.Vector3(target.x, target.y, target.z),
      progress: 0,
      duration: 0.34,
      color,
      trailTimer: 0,
    });
  }

  /** Namekian Light Grenade ring: 6 emerald orbs materialize around the target and implode together! */
  spawnLightGrenadeRing(target: Vec3, color = '#10b981'): void {
    const count = 6;
    const ringR = 5.4;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2;
      const orbStart = {
        x: target.x + Math.cos(ang) * ringR,
        y: target.y + 2.2 + (i % 2) * 0.6,
        z: target.z + Math.sin(ang) * ringR,
      };
      this.spawnEnergyOrb(orbStart, { x: target.x, y: target.y + 1.0, z: target.z }, color, {
        radius: 0.44,
        duration: 0.36,
        onImpact: i === 0
          ? (pos) => {
              const p = { x: pos.x, y: pos.y, z: pos.z };
              this.spawnExplosionDome(p, color, 10.5, 0.5);
              this.spawnShockwaveRing(p, '#fef08a', { startScale: 0.6, endScale: 11.5, duration: 0.42 });
              this.spawnImpactSparks(p, '#bbf7d0', 22, 16);
            }
          : undefined,
      });
    }
  }

  /** Iconic triangular Kikoho / Tri-Beam cannon blast with triangular crater shockwave. */
  spawnTriBeamBlast(origin: Vec3, target: Vec3, color = '#f59e0b'): void {
    const s = new THREE.Vector3(origin.x, origin.y + 0.6, origin.z);
    const e = new THREE.Vector3(target.x, target.y, target.z);
    const dist = Math.max(2, s.distanceTo(e));

    const group = new THREE.Group();
    group.position.copy(s);
    group.lookAt(e);

    const outerMat = this.addMat(color, 0.72, true);
    const outer = new THREE.Mesh(this.triangleBeamGeo, outerMat);
    outer.rotation.x = Math.PI / 2;
    outer.scale.set(1.4, dist, 1.4);
    outer.position.z = dist * 0.5;
    group.add(outer);

    const coreMat = this.addMat('#ffffff', 0.94, true);
    const core = new THREE.Mesh(this.triangleBeamGeo, coreMat);
    core.rotation.x = Math.PI / 2;
    core.scale.set(0.68, dist, 0.68);
    core.position.z = dist * 0.5;
    group.add(core);

    const muzzleMat = this.addMat('#fef08a', 0.92);
    const muzzle = new THREE.Mesh(this.triangleRingGeo, muzzleMat);
    muzzle.scale.setScalar(2.4);
    group.add(muzzle);
    group.add(this.makeGlowSprite(color, 7.2, 0.85));

    this.scene.add(group);
    this.beams.push({ group, coreMat, outerMat, rings: [], muzzle, muzzleMat, length: dist, life: 0.68, maxLife: 0.68, thickness: 1.4 });

    // Massive triangular ground crater impact
    const craterMat = this.addMat(color, 0.9, true);
    const crater = new THREE.Mesh(this.triangleRingGeo, craterMat);
    crater.rotation.x = -Math.PI / 2;
    crater.position.set(target.x, target.y + 0.14, target.z);
    crater.scale.setScalar(2.2);
    this.scene.add(crater);
    this.shockwaves.push({ mesh: crater, mat: craterMat, life: 0.65, maxLife: 0.65, startScale: 1.2, endScale: 12.5 });

    this.spawnExplosionDome(target, color, 14, 0.62);
    this.spawnDebrisBurst(target, 14, 3.2);
    this.spawnLightningStrike(target, '#fef08a', 3.0, 3);
    this.spawnImpactSparks(target, '#fef08a', 22, 18);
  }

  /** Namekian elastic stretch-arm punch streak reaching medium distance with stun impact. */
  spawnStretchPunchEffect(origin: Vec3, target: Vec3, color = '#22c55e'): void {
    const s = new THREE.Vector3(origin.x, origin.y + 1.25, origin.z);
    const e = new THREE.Vector3(target.x, target.y + 1.2, target.z);
    const dist = Math.max(1.2, s.distanceTo(e));

    const group = new THREE.Group();
    group.position.copy(s);
    group.lookAt(e);

    const mat = this.addMat(color, 0.9, false);
    const arm = new THREE.Mesh(this.cylinderOpenGeo, mat);
    arm.rotation.x = Math.PI / 2;
    arm.scale.set(0.24, dist, 0.24);
    arm.position.z = dist * 0.5;
    group.add(arm);

    const fistMat = this.addMat('#bbf7d0', 0.95);
    const fist = new THREE.Mesh(this.sphereGeo, fistMat);
    fist.scale.setScalar(0.55);
    fist.position.z = dist;
    group.add(fist);

    this.scene.add(group);
    this.stretches.push({ group, mat, fistMat, life: 0.28, maxLife: 0.28, length: dist });
    this.spawnShockwaveRing(target, color, { startScale: 0.4, endScale: 3.4, duration: 0.3, vertical: true, yaw: Math.atan2(e.x - s.x, e.z - s.z), heightOffset: 1.2 });
    this.spawnImpactSparks(target, '#c084fc', 10, 12, 1.2);
  }

  /** Saiyan Explosive Wave: violent double-shell Ki repulsion bursting outward around the fighter. */
  spawnExplosiveWave(origin: Vec3, color = '#facc15'): void {
    this.spawnExplosionDome(origin, color, 14.5, 0.52);
    this.spawnShockwaveRing(origin, '#ffffff', { startScale: 0.8, endScale: 16, duration: 0.42 });
    this.spawnShockwaveRing(origin, '#f97316', { startScale: 0.6, endScale: 12.5, duration: 0.5, heightOffset: 0.8 });
    this.spawnLightningStrike(origin, color, 2.8, 3);
    this.spawnDebrisBurst(origin, 12, 2.8);
    this.spawnImpactSparks(origin, color, 22, 18);
  }

  /** Multi-concurrent explosive blast dome with pure-white inner flash and shockwave rings. */
  spawnExplosionDome(pos: Vec3, color: string, maxRadius = 11, duration = 0.48): void {
    if (this.domes.length >= 12) {
      const old = this.domes.shift();
      if (old) {
        this.scene.remove(old.group);
        old.coreMat.dispose();
        old.shellMat.dispose();
      }
    }
    const group = new THREE.Group();
    group.position.set(pos.x, pos.y + 1.1, pos.z);

    const shellMat = this.addMat(color, 0.58, true);
    const shell = new THREE.Mesh(this.sphereGeo, shellMat);
    group.add(shell);

    const coreMat = this.addMat('#ffffff', 0.85, true);
    const core = new THREE.Mesh(this.sphereGeo, coreMat);
    core.scale.setScalar(0.55);
    group.add(core);

    this.scene.add(group);
    this.domes.push({ group, coreMat, shellMat, life: duration, maxLife: duration, maxRadius });
    this.spawnShockwaveRing(pos, color, { startScale: 0.7, endScale: maxRadius * 1.25, duration: duration * 1.05 });
  }

  /** Elongated starburst anime impact needles shooting outward along velocity vector. */
  spawnImpactSparks(pos: Vec3, color: string, count = 12, speed = 13, heightOffset = 1.0): void {
    const budget = Math.max(0, 120 - this.sparks.length);
    const actual = Math.min(count, budget);
    for (let i = 0; i < actual; i++) {
      const isWhite = i % 3 === 0;
      const mat = this.addMat(isWhite ? '#ffffff' : color, 0.96);
      const mesh = new THREE.Mesh(this.sparkGeo, mat);
      mesh.position.set(pos.x, pos.y + heightOffset, pos.z);
      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() - 0.35) * Math.PI * 0.75;
      const spd = speed * (0.55 + Math.random() * 0.7);
      const vel = new THREE.Vector3(
        Math.cos(theta) * Math.cos(phi) * spd,
        Math.abs(Math.sin(phi)) * spd * 0.9 + 1.6,
        Math.sin(theta) * Math.cos(phi) * spd,
      );
      _tmpVec.copy(mesh.position).add(vel);
      mesh.lookAt(_tmpVec);
      const stretch = 0.85 + Math.random() * 1.15;
      mesh.scale.set(0.9, 0.9, stretch);
      this.scene.add(mesh);
      const maxLife = 0.24 + Math.random() * 0.22;
      this.sparks.push({ mesh, mat, vel, gravity: 11, life: maxLife, maxLife, stretch });
    }
  }

  /** Stacked counter-rotating tilted vortex rings (Vortex / Bind / Chocolate / Shield). */
  spawnVortexSwirl(pos: Vec3, color: string, radius = 3.2, duration = 0.72): void {
    const group = new THREE.Group();
    group.position.set(pos.x, pos.y + 1.2, pos.z);
    const rings: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; speed: number }> = [];
    for (let i = 0; i < 4; i++) {
      const mat = this.addMat(i % 2 === 0 ? color : '#fef08a', 0.85);
      const mesh = new THREE.Mesh(this.torusThinGeo, mat);
      mesh.scale.setScalar(radius * (0.45 + i * 0.22));
      mesh.rotation.set(i * 0.55, i * 0.75, 0);
      group.add(mesh);
      rings.push({ mesh, mat, speed: (i % 2 === 0 ? 1 : -1) * (5 + i * 1.5) });
    }
    this.scene.add(group);
    this.swirls.push({ group, rings, life: duration, maxLife: duration });
  }

  /** Jagged vertical lightning bolts crackling around a fighter or blast site. */
  spawnLightningStrike(pos: Vec3, color = '#fef08a', spread = 1.6, count = 2): void {
    for (let i = 0; i < count; i++) {
      if (this.lightnings.length >= 18) break;
      const angle = Math.random() * Math.PI * 2;
      const r = spread * (0.45 + Math.random() * 0.65);
      const bx = pos.x + Math.cos(angle) * r;
      const bz = pos.z + Math.sin(angle) * r;
      const pts: THREE.Vector3[] = [];
      const h = 4.2 + Math.random() * 2.5;
      for (let s = 0; s <= 5; s++) {
        pts.push(
          new THREE.Vector3(
            bx + (s === 0 || s === 5 ? 0 : (Math.random() - 0.5) * 0.9),
            pos.y + (s / 5) * h,
            bz + (s === 0 || s === 5 ? 0 : (Math.random() - 0.5) * 0.9),
          ),
        );
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const geo = new THREE.TubeGeometry(curve, 8, 0.055, 5, false);
      const mat = this.addMat(i % 2 === 0 ? '#ffffff' : color, 0.95);
      const mesh = new THREE.Mesh(geo, mat);
      this.scene.add(mesh);
      this.lightnings.push({ mesh, mat, life: 0.16 + Math.random() * 0.1, maxLife: 0.24 });
    }
  }

  /** Ground rocks leaping briefly when powering up, transforming, or firing ultimates. */
  spawnDebrisBurst(pos: Vec3, count = 8, spread = 1.8): void {
    const budget = Math.max(0, 48 - this.debris.length);
    const actual = Math.min(count, budget);
    for (let i = 0; i < actual; i++) {
      const mesh = new THREE.Mesh(this.debrisGeo, this.debrisMat);
      const a = Math.random() * Math.PI * 2;
      const dist = 0.6 + Math.random() * spread;
      mesh.position.set(pos.x + Math.cos(a) * dist, pos.y + 0.15, pos.z + Math.sin(a) * dist);
      const s = 0.6 + Math.random() * 0.85;
      mesh.scale.setScalar(s);
      this.scene.add(mesh);
      this.debris.push({
        mesh,
        vel: new THREE.Vector3(Math.cos(a) * (1.8 + Math.random() * 3.5), 4.2 + Math.random() * 4.8, Math.sin(a) * (1.8 + Math.random() * 3.5)),
        rotVel: new THREE.Vector3((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8),
        life: 0.6 + Math.random() * 0.35,
        maxLife: 0.95,
      });
    }
  }

  /** Live growing charge orb / overhead Genkidama / ascending heal rings while cast-locked. */
  updateChargeEffect(
    origin: Vec3,
    yaw: number,
    category: string,
    color: string,
    progress: number,
    elapsed: number,
    dt: number,
  ): void {
    if (!this.chargeGroup || this.chargeCategory !== category) {
      this.clearChargeEffect();
      this.chargeCategory = category;
      const g = new THREE.Group();
      const coreMat = this.addMat('#ffffff', 0.95, true);
      const shellMat = this.addMat(color, 0.72, true);
      this.chargeCoreMat = coreMat;
      this.chargeShellMat = shellMat;
      this.chargeRings = [];

      if (category === 'ultimate_aoe' || category === 'beam' || category === 'pierce_beam' || category === 'secret_line' || category === 'aoe_orb') {
        const core = new THREE.Mesh(this.sphereGeo, coreMat);
        core.scale.setScalar(0.56);
        const shell = new THREE.Mesh(this.sphereGeo, shellMat);
        const ring1 = new THREE.Mesh(this.torusThinGeo, this.addMat(color, 0.9));
        const ring2 = new THREE.Mesh(this.torusThinGeo, this.addMat('#ffffff', 0.85));
        ring2.rotation.x = Math.PI / 2;
        g.add(core, shell, ring1, ring2);
        this.chargeRings.push(ring1, ring2);
      } else if (category === 'heal' || category === 'regen_channel' || category === 'shield' || category === 'party_buff') {
        for (let i = 0; i < 3; i++) {
          const r = new THREE.Mesh(this.torusThinGeo, this.addMat(i === 0 ? '#ffffff' : color, 0.9));
          r.rotation.x = Math.PI / 2;
          r.scale.setScalar(1.18 + i * 0.2);
          g.add(r);
          this.chargeRings.push(r);
        }
      } else {
        const r1 = new THREE.Mesh(this.torusThinGeo, this.addMat(color, 0.9));
        r1.rotation.x = Math.PI / 2;
        r1.scale.setScalar(1.65);
        const r2 = new THREE.Mesh(this.torusThinGeo, this.addMat('#ffffff', 0.85));
        r2.rotation.x = Math.PI / 2;
        r2.scale.setScalar(1.15);
        g.add(r1, r2);
        this.chargeRings.push(r1, r2);
      }
      this.scene.add(g);
      this.chargeGroup = g;
    }

    const g = this.chargeGroup;
    if (this.chargeShellMat) this.chargeShellMat.color.set(color);

    const pulse = 1 + Math.sin(elapsed * 32) * 0.1;
    if (category === 'ultimate_aoe') {
      // Giant Spirit Bomb rising overhead while caster raises arms!
      g.position.set(origin.x, origin.y + 3.6 + progress * 1.45, origin.z);
      const scale = (0.45 + progress * 2.1) * pulse;
      g.scale.setScalar(scale);
      g.rotation.y += dt * 4.5;
    } else if (category === 'beam' || category === 'pierce_beam' || category === 'secret_line' || category === 'aoe_orb') {
      // Kamehameha energy sphere: gathers tightly at right hip while coiling, then snaps forward on thrust!
      const thrust = progress > 0.72 ? Math.min(1, (progress - 0.72) / 0.16) : 0;
      const forwardDist = -0.18 + thrust * 1.38;
      const sideDist = 0.62 * (1 - thrust);
      const heightOff = 0.96 + thrust * 0.36;
      const sinY = Math.sin(yaw);
      const cosY = Math.cos(yaw);
      // Local right vector when facing (sinY, cosY) is (-cosY, sinY)
      g.position.set(
        origin.x + sinY * forwardDist - cosY * sideDist,
        origin.y + heightOff,
        origin.z + cosY * forwardDist + sinY * sideDist,
      );
      const scale = (0.28 + Math.min(1, progress * 1.35) * 0.72) * pulse;
      g.scale.setScalar(scale);
      g.rotation.z += dt * 8;
      g.rotation.y += dt * 6;
    } else if (category === 'heal' || category === 'regen_channel' || category === 'shield' || category === 'party_buff') {
      g.position.set(origin.x, origin.y + 0.35, origin.z);
      g.scale.setScalar(1 + progress * 0.15);
      this.chargeRings.forEach((ring, idx) => {
        const phase = (elapsed * 1.9 + idx * 0.33) % 1;
        ring.position.y = phase * 2.4;
        const s = 1.15 + Math.sin(phase * Math.PI) * 0.45;
        ring.scale.setScalar(s);
      });
    } else {
      g.position.set(origin.x, origin.y + 0.25, origin.z);
      g.scale.setScalar(1 + progress * 0.45 + Math.sin(elapsed * 26) * 0.08);
      g.rotation.y += dt * 7;
    }

    // Periodic lightning crackle + sparks pulled inward / leaping rocks
    this.chargeParticleTimer -= dt;
    if (this.chargeParticleTimer <= 0) {
      this.chargeParticleTimer = category === 'ultimate_aoe' ? 0.14 : 0.2;
      if (category === 'ultimate_aoe' || category === 'self_destruct' || category === 'vortex' || category === 'pierce_beam' || category === 'secret_line') {
        this.spawnLightningStrike(origin, color, category === 'ultimate_aoe' ? 2.4 : 1.5, 1);
        this.spawnDebrisBurst(origin, 2, 1.9);
      } else {
        this.spawnShockwaveRing(origin, color, { startScale: 0.4, endScale: 2.3, duration: 0.24, opacity: 0.55 });
      }
    }
  }

  clearChargeEffect(): void {
    if (this.chargeGroup) {
      this.chargeGroup.traverse((obj) => {
        if (obj instanceof THREE.Mesh && obj.material instanceof THREE.Material) {
          obj.material.dispose();
        }
      });
      this.scene.remove(this.chargeGroup);
      this.chargeGroup = null;
    }
    this.chargeCoreMat = null;
    this.chargeShellMat = null;
    this.chargeRings = [];
    this.chargeCategory = '';
  }

  private disposePillar(p: PillarEffect): void {
    this.scene.remove(p.group);
    p.outerMat.dispose();
    p.coreMat.dispose();
    p.ringMat.dispose();
  }

  /** Step every active VFX animation & automatically dispose expired meshes. */
  update(dt: number): void {
    // 1. Slash arcs
    for (let i = this.slashes.length - 1; i >= 0; i--) {
      const s = this.slashes[i];
      s.life -= dt;
      if (s.life <= 0) {
        s.mesh.traverse((o) => {
          if (o instanceof THREE.Mesh && o.material instanceof THREE.Material) o.material.dispose();
        });
        this.scene.remove(s.mesh);
        this.slashes.splice(i, 1);
      } else {
        const t = 1 - s.life / s.maxLife;
        const sc = s.startScale + (s.endScale - s.startScale) * (1 - Math.pow(1 - t, 2));
        s.mesh.scale.setScalar(sc);
        s.mesh.rotateZ(dt * s.spinSpeed);
        s.mat.opacity = (1 - t) * 0.94;
      }
    }

    // 2. Shockwaves
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life -= dt;
      if (sw.life <= 0) {
        this.scene.remove(sw.mesh);
        sw.mat.dispose();
        this.shockwaves.splice(i, 1);
      } else {
        const t = 1 - sw.life / sw.maxLife;
        const ease = 1 - Math.pow(1 - t, 3);
        sw.mesh.scale.setScalar(sw.startScale + (sw.endScale - sw.startScale) * ease);
        sw.mat.opacity = (1 - t) * 0.86;
      }
    }

    // 3. Dash afterimage ghosts
    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      const ai = this.afterimages[i];
      ai.life -= dt;
      if (ai.life <= 0) {
        this.scene.remove(ai.group);
        ai.group.traverse((o) => {
          if (o instanceof THREE.Mesh) o.geometry.dispose();
        });
        for (const m of ai.materials) m.dispose();
        this.afterimages.splice(i, 1);
      } else {
        const f = ai.life / ai.maxLife;
        for (const m of ai.materials) m.opacity = f * 0.42;
      }
    }

    // 4. Rising energy pillars
    for (let i = this.pillars.length - 1; i >= 0; i--) {
      const p = this.pillars[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.disposePillar(p);
        this.pillars.splice(i, 1);
      } else {
        const t = 1 - p.life / p.maxLife;
        const expand = 1 + t * 0.7;
        p.group.scale.set(expand, 1, expand);
        p.outerMat.opacity = (1 - t) * 0.48;
        p.coreMat.opacity = (1 - t) * 0.75;
        p.ring.scale.setScalar(p.radius * (1.2 + t * 4.2));
        p.ringMat.opacity = (1 - t) * 0.85;
      }
    }

    // 5. Dual-core spiraling anime beams
    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i];
      b.life -= dt;
      if (b.life <= 0) {
        b.group.traverse((o) => {
          if (o instanceof THREE.Mesh && o.material instanceof THREE.Material) o.material.dispose();
        });
        this.scene.remove(b.group);
        this.beams.splice(i, 1);
      } else {
        const f = b.life / b.maxLife;
        const pulse = 1 + Math.sin(f * 36) * 0.12;
        b.outerMat.opacity = f * 0.82;
        b.coreMat.opacity = Math.min(1, f * 1.15);
        b.muzzleMat.opacity = f * 0.95;
        b.muzzle.scale.setScalar(b.thickness * (1.1 + f * 0.8) * pulse);
        for (const r of b.rings) {
          r.position.z += dt * b.length * 1.8;
          if (r.position.z > b.length) r.position.z -= b.length;
          r.rotation.z += dt * 10;
        }
        b.group.scale.set(Math.max(0.18, f * 1.15), Math.max(0.18, f * 1.15), 1);
      }
    }

    // 6. Multi-layered Ki orbs with wake sparks
    for (let i = this.orbs.length - 1; i >= 0; i--) {
      const o = this.orbs[i];
      o.progress += dt / o.duration;
      if (o.progress >= 1) {
        const endPos = { x: o.end.x, y: o.end.y, z: o.end.z };
        o.group.traverse((obj) => {
          if ((obj instanceof THREE.Mesh || obj instanceof THREE.Sprite) && obj.material instanceof THREE.Material) obj.material.dispose();
        });
        this.scene.remove(o.group);
        this.orbs.splice(i, 1);
        this.spawnShockwaveRing(endPos, o.color, {
          startScale: o.radius * 0.8,
          endScale: o.radius * 7.2,
          duration: 0.34,
          heightOffset: 0.1,
        });
        this.spawnImpactSparks(endPos, o.color, 9, 10, 0.2);
        o.onImpact?.(o.end);
      } else {
        o.group.position.lerpVectors(o.start, o.end, o.progress);
        o.group.rotation.y += dt * 12;
        o.trailTimer -= dt;
        if (o.trailTimer <= 0) {
          o.trailTimer = 0.04;
          this.spawnImpactSparks(
            { x: o.group.position.x, y: o.group.position.y, z: o.group.position.z },
            o.color,
            1,
            2.4,
            0,
          );
        }
      }
    }

    // 7. Concurrent explosion domes
    for (let i = this.domes.length - 1; i >= 0; i--) {
      const d = this.domes[i];
      d.life -= dt;
      if (d.life <= 0) {
        this.scene.remove(d.group);
        d.coreMat.dispose();
        d.shellMat.dispose();
        this.domes.splice(i, 1);
      } else {
        const t = 1 - d.life / d.maxLife;
        const ease = 1 - Math.pow(1 - t, 2.6);
        d.group.scale.setScalar(0.5 + ease * d.maxRadius);
        d.shellMat.opacity = (1 - t) * 0.56;
        d.coreMat.opacity = Math.max(0, (1 - t * 1.45) * 0.88);
      }
    }

    // 8. Starburst impact spark needles
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const sp = this.sparks[i];
      sp.life -= dt;
      if (sp.life <= 0) {
        this.scene.remove(sp.mesh);
        sp.mat.dispose();
        this.sparks.splice(i, 1);
      } else {
        sp.mesh.position.addScaledVector(sp.vel, dt);
        sp.vel.y -= sp.gravity * dt;
        _tmpVec.copy(sp.mesh.position).add(sp.vel);
        if (sp.vel.lengthSq() > 0.01) sp.mesh.lookAt(_tmpVec);
        const f = sp.life / sp.maxLife;
        sp.mesh.scale.set(f * 0.9, f * 0.9, sp.stretch * f);
        sp.mat.opacity = f * 0.95;
      }
    }

    // 9. Vortex swirl rings
    for (let i = this.swirls.length - 1; i >= 0; i--) {
      const sw = this.swirls[i];
      sw.life -= dt;
      if (sw.life <= 0) {
        this.scene.remove(sw.group);
        for (const r of sw.rings) r.mat.dispose();
        this.swirls.splice(i, 1);
      } else {
        const f = sw.life / sw.maxLife;
        sw.group.rotation.y += dt * 4.2;
        for (const r of sw.rings) {
          r.mesh.rotation.z += dt * r.speed;
          r.mesh.rotation.x += dt * r.speed * 0.45;
          r.mat.opacity = f * 0.88;
        }
        sw.group.scale.setScalar(0.85 + (1 - f) * 0.55);
      }
    }

    // 10. Jagged lightning bolts
    for (let i = this.lightnings.length - 1; i >= 0; i--) {
      const l = this.lightnings[i];
      l.life -= dt;
      if (l.life <= 0) {
        this.scene.remove(l.mesh);
        l.mesh.geometry.dispose();
        l.mat.dispose();
        this.lightnings.splice(i, 1);
      } else {
        l.mat.opacity = (l.life / l.maxLife) * 0.95;
      }
    }

    // 11. Leaping ground debris rocks
    for (let i = this.debris.length - 1; i >= 0; i--) {
      const db = this.debris[i];
      db.life -= dt;
      if (db.life <= 0) {
        this.scene.remove(db.mesh);
        this.debris.splice(i, 1);
      } else {
        db.mesh.position.addScaledVector(db.vel, dt);
        db.vel.y -= 15 * dt;
        db.mesh.rotation.x += db.rotVel.x * dt;
        db.mesh.rotation.y += db.rotVel.y * dt;
        db.mesh.rotation.z += db.rotVel.z * dt;
        const f = Math.min(1, (db.life / db.maxLife) * 1.4);
        db.mesh.scale.setScalar(f * 0.9);
      }
    }

    // 12. Spinning Kienzan razor discs
    for (let i = this.discs.length - 1; i >= 0; i--) {
      const dc = this.discs[i];
      dc.progress += dt / dc.duration;
      if (dc.progress >= 1) {
        const endPos = { x: dc.end.x, y: dc.end.y, z: dc.end.z };
        dc.group.traverse((o) => {
          if ((o instanceof THREE.Mesh || o instanceof THREE.Sprite) && o.material instanceof THREE.Material) {
            o.material.dispose();
          }
        });
        this.scene.remove(dc.group);
        this.discs.splice(i, 1);
        this.spawnSlashArc(endPos, Math.random() * Math.PI * 2, dc.color, {
          heightOffset: 0.2,
          startScale: 1.0,
          endScale: 3.8,
          duration: 0.3,
          spinSpeed: 16,
          forwardOffset: 0,
        });
        this.spawnShockwaveRing(endPos, '#ffffff', { startScale: 0.6, endScale: 4.5, duration: 0.28, heightOffset: 0.1 });
        this.spawnImpactSparks(endPos, dc.color, 18, 16, 0.2);
      } else {
        dc.group.position.lerpVectors(dc.start, dc.end, dc.progress);
        dc.group.rotation.y += dt * 26;
        dc.trailTimer -= dt;
        if (dc.trailTimer <= 0) {
          dc.trailTimer = 0.032;
          this.spawnImpactSparks(
            { x: dc.group.position.x, y: dc.group.position.y, z: dc.group.position.z },
            dc.color,
            2,
            3.2,
            0,
          );
        }
      }
    }

    // 13. Namekian elastic stretch-arm punches
    for (let i = this.stretches.length - 1; i >= 0; i--) {
      const st = this.stretches[i];
      st.life -= dt;
      if (st.life <= 0) {
        this.scene.remove(st.group);
        st.mat.dispose();
        st.fistMat.dispose();
        this.stretches.splice(i, 1);
      } else {
        const f = st.life / st.maxLife;
        const reach = f > 0.5 ? 1 - (f - 0.5) * 0.6 : f * 2;
        st.group.scale.set(1, 1, Math.max(0.15, reach));
        st.mat.opacity = f * 0.9;
        st.fistMat.opacity = f * 0.95;
      }
    }
  }

  /** Remove and dispose all active VFX (called on zone switch / destroy). */
  clear(): void {
    this.clearChargeEffect();
    for (const s of this.slashes) {
      s.mesh.traverse((o) => {
        if (o instanceof THREE.Mesh && o.material instanceof THREE.Material) o.material.dispose();
      });
      this.scene.remove(s.mesh);
    }
    this.slashes = [];
    for (const sw of this.shockwaves) {
      this.scene.remove(sw.mesh);
      sw.mat.dispose();
    }
    this.shockwaves = [];
    for (const ai of this.afterimages) {
      this.scene.remove(ai.group);
      ai.group.traverse((o) => {
        if (o instanceof THREE.Mesh) o.geometry.dispose();
      });
      for (const m of ai.materials) m.dispose();
    }
    this.afterimages = [];
    for (const p of this.pillars) this.disposePillar(p);
    this.pillars = [];
    for (const b of this.beams) {
      b.group.traverse((o) => {
        if (o instanceof THREE.Mesh && o.material instanceof THREE.Material) o.material.dispose();
      });
      this.scene.remove(b.group);
    }
    this.beams = [];
    for (const o of this.orbs) {
      o.group.traverse((obj) => {
        if ((obj instanceof THREE.Mesh || obj instanceof THREE.Sprite) && obj.material instanceof THREE.Material) obj.material.dispose();
      });
      this.scene.remove(o.group);
    }
    this.orbs = [];
    for (const d of this.domes) {
      this.scene.remove(d.group);
      d.coreMat.dispose();
      d.shellMat.dispose();
    }
    this.domes = [];
    for (const sp of this.sparks) {
      this.scene.remove(sp.mesh);
      sp.mat.dispose();
    }
    this.sparks = [];
    for (const sw of this.swirls) {
      this.scene.remove(sw.group);
      for (const r of sw.rings) r.mat.dispose();
    }
    this.swirls = [];
    for (const l of this.lightnings) {
      this.scene.remove(l.mesh);
      l.mesh.geometry.dispose();
      l.mat.dispose();
    }
    this.lightnings = [];
    for (const db of this.debris) this.scene.remove(db.mesh);
    this.debris = [];
    for (const dc of this.discs) {
      dc.group.traverse((o) => {
        if ((o instanceof THREE.Mesh || o instanceof THREE.Sprite) && o.material instanceof THREE.Material) {
          o.material.dispose();
        }
      });
      this.scene.remove(dc.group);
    }
    this.discs = [];
    for (const st of this.stretches) {
      this.scene.remove(st.group);
      st.mat.dispose();
      st.fistMat.dispose();
    }
    this.stretches = [];
  }

  dispose(): void {
    this.clear();
    this.ringFlatGeo.dispose();
    this.slashGeo.dispose();
    this.torusThinGeo.dispose();
    this.sphereGeo.dispose();
    this.sparkGeo.dispose();
    this.debrisGeo.dispose();
    this.cylinderOpenGeo.dispose();
    this.discGeo.dispose();
    this.triangleBeamGeo.dispose();
    this.triangleRingGeo.dispose();
    this.glowTex.dispose();
    this.debrisMat.dispose();
  }
}

// Keep unused reference tree-shaken cleanly
void _upVec;
