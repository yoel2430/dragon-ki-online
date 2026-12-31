import * as THREE from 'three';
import type { Vec3 } from '../shared/types.ts';

interface SlashArcEffect {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  coreMat: THREE.MeshBasicMaterial;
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

interface HitFlashEffect {
  sprite: THREE.Sprite;
  mat: THREE.SpriteMaterial;
  coreSprite: THREE.Sprite;
  coreMat: THREE.SpriteMaterial;
  life: number;
  maxLife: number;
  maxScale: number;
  spinSpeed: number;
}

interface KiMoteEffect {
  sprite: THREE.Sprite;
  mat: THREE.SpriteMaterial;
  vel: THREE.Vector3;
  drag: number;
  rise: number;
  life: number;
  maxLife: number;
  baseScale: number;
  targetPos?: THREE.Vector3;
}

interface DustPuffEffect {
  sprite: THREE.Sprite;
  mat: THREE.SpriteMaterial;
  vel: THREE.Vector3;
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
  outerMat: THREE.ShaderMaterial;
  coreMat: THREE.MeshBasicMaterial;
  bands: THREE.Mesh[];
  ring: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
  life: number;
  maxLife: number;
  radius: number;
  moteTimer: number;
  color: string;
  origin: Vec3;
}

interface AnimeBeamEffect {
  group: THREE.Group;
  outerMat: THREE.ShaderMaterial;
  coreMat: THREE.MeshBasicMaterial;
  helixGroup: THREE.Group;
  helixMats: THREE.MeshBasicMaterial[];
  rings: THREE.Mesh[];
  muzzle: THREE.Mesh;
  muzzleMat: THREE.MeshBasicMaterial;
  muzzleStar: THREE.Sprite;
  muzzleGlow: THREE.Sprite;
  tipGlow: THREE.Sprite;
  length: number;
  life: number;
  maxLife: number;
  thickness: number;
}

interface EnergyOrbEffect {
  group: THREE.Group;
  shellMat: THREE.ShaderMaterial;
  ring: THREE.Mesh;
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
  shellMat: THREE.ShaderMaterial;
  coreMat: THREE.MeshBasicMaterial;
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
  funnelMat?: THREE.ShaderMaterial;
  life: number;
  maxLife: number;
}

interface LightningEffect {
  group: THREE.Group;
  mats: THREE.MeshBasicMaterial[];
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
  rings: THREE.Mesh[];
  life: number;
  maxLife: number;
  length: number;
}

interface SpeedLineEffect {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

const _tmpVec = new THREE.Vector3();
const _tmpVec2 = new THREE.Vector3();
const _colorTmp = new THREE.Color();

/**
 * Reworked anime-grade Three.js VFX manager featuring:
 * - Procedural SRGB CanvasTextures (tapered slashes, feathered shockwaves,
 *   serrated Kienzan razor disc, anime starburst hit-flashes, smoke/dust puffs,
 *   radial bloom glow, and tileable energy streaks)
 * - Custom GLSL ShaderMaterials for flowing plasma beams, Fresnel energy spheres,
 *   turbulent explosion domes, and roaring vertical energy pillars
 * - Pose-accurate FighterRig afterimages (matching exact mid-air spin/uppercut limbs)
 * - Inward-accelerating Ki charge particles, helical double-spiral beam coils,
 *   soft glowing Ki motes, ground dust clouds, and directional anime speed lines
 * - Shared geometries, automatic disposal, and strict concurrent caps
 */
export class CombatVfxSystem {
  private scene: THREE.Scene;
  private globalTime = 0;

  // Shared reusable geometries (never disposed per-effect)
  private ringFlatGeo = new THREE.RingGeometry(0.48, 1.0, 32);
  private slashGeo = new THREE.RingGeometry(0.62, 1.68, 28, 1, -Math.PI * 0.48, Math.PI * 0.96);
  private torusThinGeo = new THREE.TorusGeometry(1.0, 0.08, 8, 28);
  private sphereGeo = new THREE.SphereGeometry(1.0, 20, 16);
  private sparkGeo = new THREE.ConeGeometry(0.08, 0.72, 5);
  private speedLineGeo = new THREE.CylinderGeometry(0.02, 0.055, 2.2, 5, 1, true);
  private debrisGeo = new THREE.DodecahedronGeometry(0.16, 0);
  private cylinderOpenGeo = new THREE.CylinderGeometry(1.0, 1.0, 1.0, 18, 1, true);
  private coneOpenGeo = new THREE.CylinderGeometry(1.45, 0.25, 1.0, 18, 1, true);
  private discGeo = new THREE.PlaneGeometry(3.2, 3.2);
  private triangleBeamGeo = new THREE.CylinderGeometry(0.72, 2.0, 1.0, 3, 1, true);
  private triangleRingGeo = new THREE.RingGeometry(0.68, 1.0, 3);

  // Shared procedural textures
  private glowTex: THREE.CanvasTexture;
  private slashTex: THREE.CanvasTexture;
  private shockwaveTex: THREE.CanvasTexture;
  private kienzanTex: THREE.CanvasTexture;
  private starFlashTex: THREE.CanvasTexture;
  private smokeTex: THREE.CanvasTexture;
  private beamStreakTex: THREE.CanvasTexture;

  private slashes: SlashArcEffect[] = [];
  private shockwaves: ShockwaveEffect[] = [];
  private hitFlashes: HitFlashEffect[] = [];
  private kiMotes: KiMoteEffect[] = [];
  private dustPuffs: DustPuffEffect[] = [];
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
  private speedLines: SpeedLineEffect[] = [];

  // Shared debris material
  private debrisMat = new THREE.MeshStandardMaterial({
    color: '#526071',
    roughness: 0.88,
    metalness: 0.12,
  });

  // Live casting charge visual attached near the local player
  private chargeGroup: THREE.Group | null = null;
  private chargeCoreMat: THREE.MeshBasicMaterial | null = null;
  private chargeShellMat: THREE.ShaderMaterial | null = null;
  private chargeStar: THREE.Sprite | null = null;
  private chargeGlow: THREE.Sprite | null = null;
  private chargeRings: THREE.Mesh[] = [];
  private chargeCategory = '';
  private chargeParticleTimer = 0;
  private chargeInwardTimer = 0;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.sparkGeo.rotateX(Math.PI / 2);
    this.speedLineGeo.rotateX(Math.PI / 2);
    this.discGeo.rotateX(-Math.PI / 2);
    this.glowTex = this.createGlowTexture();
    this.slashTex = this.createSlashTexture();
    this.shockwaveTex = this.createShockwaveTexture();
    this.kienzanTex = this.createKienzanTexture();
    this.starFlashTex = this.createStarFlashTexture();
    this.smokeTex = this.createSmokeTexture();
    this.beamStreakTex = this.createBeamStreakTexture();
  }

  private createGlowTexture(): THREE.CanvasTexture {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const grad = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2);
    grad.addColorStop(0.0, 'rgba(255,255,255,1.0)');
    grad.addColorStop(0.16, 'rgba(255,255,255,0.92)');
    grad.addColorStop(0.38, 'rgba(255,255,255,0.42)');
    grad.addColorStop(0.7, 'rgba(255,255,255,0.10)');
    grad.addColorStop(1.0, 'rgba(255,255,255,0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private createSlashTexture(): THREE.CanvasTexture {
    const w = 256;
    const h = 128;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, w, h);

    // Tapered crescent glow along RingGeometry UVs (u=angle, v=radius)
    const img = ctx.createImageData(w, h);
    for (let y = 0; y < h; y++) {
      const v = y / (h - 1); // 0 inner edge, 1 outer blade edge
      // Sharp bright outer blade edge, feathery inner smear
      const radial = Math.pow(Math.max(0, 1 - Math.abs(v - 0.72) / 0.58), 1.8) * (0.4 + 0.6 * v);
      const hotEdge = Math.exp(-Math.pow((v - 0.84) * 7.5, 2));
      for (let x = 0; x < w; x++) {
        const u = x / (w - 1); // 0 tail -> 1 leading tip
        // Taper sharply at tail and tip, brightest near u = 0.78
        const arc = Math.sin(Math.PI * Math.pow(u, 0.62));
        const streak = 0.65 + 0.35 * Math.sin(v * 38 + u * 8);
        const alpha = Math.min(1, (radial * streak + hotEdge * 0.65) * arc);
        const idx = (y * w + x) * 4;
        const bright = Math.min(255, Math.round(215 + hotEdge * 40));
        img.data[idx] = bright;
        img.data[idx + 1] = bright;
        img.data[idx + 2] = 255;
        img.data[idx + 3] = Math.round(alpha * 255);
      }
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private createShockwaveTexture(): THREE.CanvasTexture {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const cx = size / 2;
    const grad = ctx.createRadialGradient(cx, cx, size * 0.16, cx, cx, size * 0.5);
    grad.addColorStop(0.0, 'rgba(255,255,255,0.0)');
    grad.addColorStop(0.35, 'rgba(255,255,255,0.08)');
    grad.addColorStop(0.68, 'rgba(255,255,255,0.45)');
    grad.addColorStop(0.84, 'rgba(255,255,255,1.0)');
    grad.addColorStop(0.92, 'rgba(255,255,255,0.65)');
    grad.addColorStop(1.0, 'rgba(255,255,255,0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private createKienzanTexture(): THREE.CanvasTexture {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const cx = size / 2;
    const cy = size / 2;
    ctx.clearRect(0, 0, size, size);

    // Sawtooth energy blades radiating around circumference
    const teeth = 24;
    ctx.beginPath();
    for (let i = 0; i <= teeth * 2; i++) {
      const a = (i / (teeth * 2)) * Math.PI * 2;
      const r = i % 2 === 0 ? size * 0.49 : size * 0.39;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    const grad = ctx.createRadialGradient(cx, cy, size * 0.04, cx, cy, size * 0.49);
    grad.addColorStop(0.0, 'rgba(255,255,255,1.0)');
    grad.addColorStop(0.45, 'rgba(255,250,180,0.95)');
    grad.addColorStop(0.75, 'rgba(250,204,21,0.9)');
    grad.addColorStop(0.95, 'rgba(255,255,255,1.0)');
    grad.addColorStop(1.0, 'rgba(250,204,21,0.0)');
    ctx.fillStyle = grad;
    ctx.fill();

    // Swirling inner razor lines
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 3.5;
    for (let i = 0; i < 6; i++) {
      const startA = (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.25, startA, startA + 0.85);
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private createStarFlashTexture(): THREE.CanvasTexture {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const cx = size / 2;
    const cy = size / 2;

    // Soft bright core glow
    const core = ctx.createRadialGradient(cx, cy, 1, cx, cy, size * 0.34);
    core.addColorStop(0.0, 'rgba(255,255,255,1.0)');
    core.addColorStop(0.3, 'rgba(255,255,255,0.85)');
    core.addColorStop(0.7, 'rgba(255,255,255,0.18)');
    core.addColorStop(1.0, 'rgba(255,255,255,0.0)');
    ctx.fillStyle = core;
    ctx.fillRect(0, 0, size, size);

    // Crisp 4-point primary anime flare rays + 4 secondary diagonal needles
    const drawRay = (angle: number, len: number, width: number, alpha: number) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      const rg = ctx.createLinearGradient(-len, 0, len, 0);
      rg.addColorStop(0.0, 'rgba(255,255,255,0.0)');
      rg.addColorStop(0.42, `rgba(255,255,255,${alpha * 0.65})`);
      rg.addColorStop(0.5, `rgba(255,255,255,${alpha})`);
      rg.addColorStop(0.58, `rgba(255,255,255,${alpha * 0.65})`);
      rg.addColorStop(1.0, 'rgba(255,255,255,0.0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.moveTo(-len, 0);
      ctx.lineTo(0, -width);
      ctx.lineTo(len, 0);
      ctx.lineTo(0, width);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };
    drawRay(0, size * 0.49, size * 0.048, 1.0);
    drawRay(Math.PI / 2, size * 0.49, size * 0.048, 1.0);
    drawRay(Math.PI / 4, size * 0.34, size * 0.028, 0.8);
    drawRay(-Math.PI / 4, size * 0.34, size * 0.028, 0.8);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private createSmokeTexture(): THREE.CanvasTexture {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const cx = size / 2;
    const cy = size / 2;
    ctx.clearRect(0, 0, size, size);
    const puffs = [
      [0, 0, 0.44, 0.55],
      [-0.14, -0.08, 0.3, 0.45],
      [0.15, -0.05, 0.28, 0.42],
      [0.04, 0.14, 0.32, 0.44],
      [-0.12, 0.12, 0.24, 0.36],
    ];
    for (const [ox, oy, r, a] of puffs) {
      const px = cx + ox * size;
      const py = cy + oy * size;
      const rad = r * size;
      const g = ctx.createRadialGradient(px, py, 2, px, py, rad);
      g.addColorStop(0.0, `rgba(255,255,255,${a})`);
      g.addColorStop(0.55, `rgba(240,244,248,${a * 0.45})`);
      g.addColorStop(1.0, 'rgba(220,226,235,0.0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private createBeamStreakTexture(): THREE.CanvasTexture {
    const w = 128;
    const h = 256;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 24; i++) {
      const x = Math.random() * w;
      const bw = 4 + Math.random() * 14;
      const grad = ctx.createLinearGradient(x, 0, x + bw, 0);
      grad.addColorStop(0, 'rgba(255,255,255,0)');
      grad.addColorStop(0.5, `rgba(255,255,255,${0.4 + Math.random() * 0.55})`);
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(x, 0, bw, h);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // ---- Custom GLSL Shader Materials ----

  private createBeamShaderMat(color: string, opacity = 0.85, speed = 7.5): THREE.ShaderMaterial {
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: this.globalTime },
        uColor: { value: new THREE.Color(color) },
        uOpacity: { value: opacity },
        uSpeed: { value: speed },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          vUv = uv;
          vNormal = normalize(normalMatrix * normal);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mv.xyz;
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uColor;
        uniform float uOpacity;
        uniform float uSpeed;
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewPos;

        void main() {
          vec3 viewDir = normalize(vViewPos);
          float core = abs(dot(viewDir, vNormal));
          float fresnel = pow(1.0 - core, 1.8);

          // Flowing multi-frequency plasma streaks down the beam axis (vUv.y)
          float flow1 = sin(vUv.y * 22.0 - uTime * uSpeed + sin(vUv.x * 12.566) * 1.4);
          float flow2 = sin(vUv.y * 46.0 - uTime * uSpeed * 1.65 - vUv.x * 18.849);
          float streaks = 0.5 + 0.3 * flow1 + 0.2 * flow2;

          // Bright white-hot spine + saturated plasma rim
          vec3 col = mix(uColor * 1.25, vec3(1.0, 1.0, 1.0), smoothstep(0.35, 0.92, core) * 0.72 + streaks * 0.18);
          float endFade = smoothstep(0.0, 0.04, vUv.y) * smoothstep(1.0, 0.95, vUv.y);
          float alpha = uOpacity * endFade * (0.42 + core * 0.45 + fresnel * 0.25) * (0.72 + streaks * 0.45);
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
  }

  private createEnergySphereShaderMat(color: string, opacity = 0.88, hotCore = 0.6): THREE.ShaderMaterial {
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: this.globalTime },
        uColor: { value: new THREE.Color(color) },
        uOpacity: { value: opacity },
        uHotCore: { value: hotCore },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        varying vec3 vObjPos;
        void main() {
          vUv = uv;
          vObjPos = position;
          vNormal = normalize(normalMatrix * normal);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mv.xyz;
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uColor;
        uniform float uOpacity;
        uniform float uHotCore;
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        varying vec3 vObjPos;

        void main() {
          vec3 viewDir = normalize(vViewPos);
          float ndotv = abs(dot(viewDir, vNormal));
          float fresnel = pow(1.0 - ndotv, 2.2);

          // Turbulent swirling Ki plasma bands
          float w1 = sin(vObjPos.x * 7.5 + uTime * 9.0) * cos(vObjPos.y * 7.0 - uTime * 7.0);
          float w2 = sin(vObjPos.z * 9.5 - uTime * 11.0 + w1 * 2.2);
          float plasma = 0.5 + 0.5 * (w1 * 0.55 + w2 * 0.45);

          float coreGlow = smoothstep(0.32, 0.95, ndotv) * uHotCore;
          vec3 col = mix(uColor * 1.15, vec3(1.0, 1.0, 1.0), clamp(coreGlow + plasma * 0.25 + fresnel * 0.35, 0.0, 1.0));
          float alpha = uOpacity * (0.45 + fresnel * 0.72 + coreGlow * 0.45) * (0.76 + plasma * 0.36);
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
  }

  private createPillarShaderMat(color: string, opacity = 0.72): THREE.ShaderMaterial {
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: this.globalTime },
        uColor: { value: new THREE.Color(color) },
        uOpacity: { value: opacity },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          vUv = uv;
          vNormal = normalize(normalMatrix * normal);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mv.xyz;
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uColor;
        uniform float uOpacity;
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewPos;

        void main() {
          vec3 viewDir = normalize(vViewPos);
          float ndotv = abs(dot(viewDir, vNormal));
          float edge = pow(1.0 - ndotv, 1.6);

          float flames = sin(vUv.x * 37.699 + sin(vUv.y * 8.0 - uTime * 9.0) * 1.5);
          float rise = sin(vUv.y * 14.0 - uTime * 11.5);
          float streak = 0.55 + 0.25 * flames + 0.2 * rise;

          float vFade = smoothstep(0.0, 0.08, vUv.y) * smoothstep(1.0, 0.28, vUv.y);
          vec3 col = mix(uColor * 1.2, vec3(1.0, 1.0, 1.0), smoothstep(0.55, 1.0, ndotv) * 0.55 + streak * 0.22);
          float alpha = uOpacity * vFade * (0.45 + edge * 0.45 + ndotv * 0.2) * streak;
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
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

  private makeStarSprite(color: string, scale: number, opacity = 0.95): THREE.Sprite {
    const mat = new THREE.SpriteMaterial({
      map: this.starFlashTex,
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

  /** Crisp anime 4-point starburst hit-flash at exact impact point. */
  spawnHitFlash(pos: Vec3, color = '#fef08a', scale = 3.2, duration = 0.2, heightOffset = 1.1): void {
    if (this.hitFlashes.length >= 22) {
      const old = this.hitFlashes.shift();
      if (old) {
        this.scene.remove(old.sprite);
        this.scene.remove(old.coreSprite);
        old.mat.dispose();
        old.coreMat.dispose();
      }
    }
    const mat = new THREE.SpriteMaterial({
      map: this.starFlashTex,
      color,
      transparent: true,
      opacity: 0.98,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      rotation: Math.random() * Math.PI,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.position.set(pos.x, pos.y + heightOffset, pos.z);
    sprite.scale.setScalar(scale * 0.35);
    this.scene.add(sprite);

    const coreMat = new THREE.SpriteMaterial({
      map: this.starFlashTex,
      color: '#ffffff',
      transparent: true,
      opacity: 1.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      rotation: mat.rotation + Math.PI * 0.25,
    });
    const coreSprite = new THREE.Sprite(coreMat);
    coreSprite.position.copy(sprite.position);
    coreSprite.scale.setScalar(scale * 0.25);
    this.scene.add(coreSprite);

    this.hitFlashes.push({
      sprite,
      mat,
      coreSprite,
      coreMat,
      life: duration,
      maxLife: duration,
      maxScale: scale,
      spinSpeed: (Math.random() > 0.5 ? 1 : -1) * (3.5 + Math.random() * 2.5),
    });
  }

  /** Soft glowing radial Ki motes floating/bursting outward with silky additive bloom. */
  spawnKiMotes(
    pos: Vec3,
    color: string,
    count = 10,
    opts?: {
      speed?: number;
      scale?: number;
      duration?: number;
      heightOffset?: number;
      rise?: number;
      spread?: number;
      drag?: number;
    },
  ): void {
    const budget = Math.max(0, 140 - this.kiMotes.length);
    const actual = Math.min(count, budget);
    const speed = opts?.speed ?? 6.5;
    const baseScale = opts?.scale ?? 0.65;
    const heightOffset = opts?.heightOffset ?? 1.0;
    const spread = opts?.spread ?? 0.4;
    const rise = opts?.rise ?? 2.2;
    const drag = opts?.drag ?? 2.2;
    const dur = opts?.duration ?? 0.52;

    for (let i = 0; i < actual; i++) {
      const isWhite = i % 4 === 0;
      const mat = new THREE.SpriteMaterial({
        map: this.glowTex,
        color: isWhite ? '#ffffff' : color,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      const a = Math.random() * Math.PI * 2;
      const sr = Math.random() * spread;
      sprite.position.set(
        pos.x + Math.cos(a) * sr,
        pos.y + heightOffset + (Math.random() - 0.35) * spread * 0.6,
        pos.z + Math.sin(a) * sr,
      );
      const sc = baseScale * (0.65 + Math.random() * 0.85);
      sprite.scale.setScalar(sc);
      this.scene.add(sprite);

      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() - 0.25) * Math.PI * 0.7;
      const spd = speed * (0.4 + Math.random() * 0.8);
      const maxLife = dur * (0.7 + Math.random() * 0.6);
      this.kiMotes.push({
        sprite,
        mat,
        vel: new THREE.Vector3(
          Math.cos(theta) * Math.cos(phi) * spd,
          Math.abs(Math.sin(phi)) * spd * 0.8 + rise * 0.5,
          Math.sin(theta) * Math.cos(phi) * spd,
        ),
        drag,
        rise,
        life: maxLife,
        maxLife,
        baseScale: sc,
      });
    }
  }

  /** Actual glowing Ki energy orbs spawned in a shell around the caster that accelerate INTO the charge point. */
  spawnInwardKiParticle(targetPos: Vec3, color: string, count = 3, radius = 3.2): void {
    const budget = Math.max(0, 140 - this.kiMotes.length);
    const actual = Math.min(count, budget);
    for (let i = 0; i < actual; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.glowTex,
        color: i % 3 === 0 ? '#ffffff' : color,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() - 0.45) * Math.PI * 0.8;
      const r = radius * (0.65 + Math.random() * 0.55);
      sprite.position.set(
        targetPos.x + Math.cos(theta) * Math.cos(phi) * r,
        targetPos.y + Math.sin(phi) * r * 0.75 + (Math.random() - 0.3) * 0.8,
        targetPos.z + Math.sin(theta) * Math.cos(phi) * r,
      );
      const sc = 0.42 + Math.random() * 0.42;
      sprite.scale.setScalar(sc);
      this.scene.add(sprite);
      this.kiMotes.push({
        sprite,
        mat,
        vel: new THREE.Vector3(),
        drag: 0,
        rise: 0,
        life: 0.28 + Math.random() * 0.14,
        maxLife: 0.42,
        baseScale: sc,
        targetPos: new THREE.Vector3(targetPos.x, targetPos.y, targetPos.z),
      });
    }
  }

  /** Soft ground dust & impact smoke clouds for melee finishes, rushes, charging, and blasts. */
  spawnDustPuff(
    pos: Vec3,
    color = '#e2e8f0',
    count = 6,
    opts?: { spread?: number; speed?: number; scale?: number; duration?: number; heightOffset?: number },
  ): void {
    const budget = Math.max(0, 64 - this.dustPuffs.length);
    const actual = Math.min(count, budget);
    const spread = opts?.spread ?? 1.4;
    const speed = opts?.speed ?? 4.2;
    const baseScale = opts?.scale ?? 1.35;
    const dur = opts?.duration ?? 0.48;
    const heightOffset = opts?.heightOffset ?? 0.32;

    for (let i = 0; i < actual; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.smokeTex,
        color,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      const a = (i / Math.max(1, actual)) * Math.PI * 2 + Math.random() * 0.5;
      const r = Math.random() * spread * 0.5;
      sprite.position.set(
        pos.x + Math.cos(a) * r,
        pos.y + heightOffset,
        pos.z + Math.sin(a) * r,
      );
      sprite.scale.setScalar(baseScale * 0.55);
      this.scene.add(sprite);
      const spd = speed * (0.55 + Math.random() * 0.65);
      const maxLife = dur * (0.75 + Math.random() * 0.45);
      this.dustPuffs.push({
        sprite,
        mat,
        vel: new THREE.Vector3(Math.cos(a) * spd, 0.9 + Math.random() * 1.4, Math.sin(a) * spd),
        life: maxLife,
        maxLife,
        startScale: baseScale * 0.6,
        endScale: baseScale * (1.8 + Math.random() * 0.7),
      });
    }
  }

  /** Directional razor-thin anime speed lines framing lunges, uppercuts, rushes, and beam releases. */
  spawnSpeedLines(
    origin: Vec3,
    yaw: number,
    color = '#ffffff',
    count = 6,
    heightOffset = 1.25,
  ): void {
    const budget = Math.max(0, 48 - this.speedLines.length);
    const actual = Math.min(count, budget);
    const sinY = Math.sin(yaw);
    const cosY = Math.cos(yaw);
    for (let i = 0; i < actual; i++) {
      const mat = this.addMat(i % 2 === 0 ? '#ffffff' : color, 0.85, true);
      const mesh = new THREE.Mesh(this.speedLineGeo, mat);
      const side = (Math.random() - 0.5) * 2.2;
      const up = (Math.random() - 0.5) * 1.4;
      const back = -0.6 + Math.random() * 0.9;
      mesh.position.set(
        origin.x + sinY * back + cosY * side,
        origin.y + heightOffset + up,
        origin.z + cosY * back - sinY * side,
      );
      mesh.rotation.set(0, yaw, 0);
      mesh.scale.set(0.75 + Math.random() * 0.6, 0.75 + Math.random() * 0.6, 0.6 + Math.random() * 0.85);
      this.scene.add(mesh);
      const speed = 15 + Math.random() * 11;
      const maxLife = 0.14 + Math.random() * 0.08;
      this.speedLines.push({
        mesh,
        mat,
        vel: new THREE.Vector3(sinY * speed, 0, cosY * speed),
        life: maxLife,
        maxLife,
      });
    }
  }

  /** Rapid multi-angle Dragon Ball rush flurry (alternating slashes, hit flashes, speed lines & dust). */
  spawnMeleeFlurry(origin: Vec3, target: Vec3, color = '#fb923c', hits = 4): void {
    const yaw = Math.atan2(target.x - origin.x, target.z - origin.z);
    this.spawnSpeedLines(origin, yaw, color, 8, 1.3);
    this.spawnDustPuff(origin, '#e2e8f0', 6, { spread: 1.4, speed: 5.5, scale: 1.15, duration: 0.4 });
    for (let i = 0; i < hits; i++) {
      const jitterPos = {
        x: target.x + (Math.random() - 0.5) * 1.4,
        y: target.y + (Math.random() - 0.5) * 0.7,
        z: target.z + (Math.random() - 0.5) * 1.4,
      };
      this.spawnSlashArc(jitterPos, yaw + (Math.random() - 0.5) * 1.4, i % 2 === 0 ? color : '#fef08a', {
        heightOffset: 1.0 + Math.random() * 0.9,
        tiltZ: (i % 2 === 0 ? 1 : -1) * (0.45 + Math.random() * 0.55),
        tiltX: (Math.random() - 0.5) * 0.9,
        startScale: 0.65,
        endScale: 2.25 + (i === hits - 1 ? 0.65 : 0),
        duration: 0.18 + i * 0.045,
        forwardOffset: 0.25,
        spinSpeed: i % 2 === 0 ? 10 : -10,
      });
      this.spawnHitFlash(jitterPos, i === hits - 1 ? '#facc15' : color, i === hits - 1 ? 4.4 : 2.6, 0.18 + i * 0.03, 1.1);
    }
    this.spawnShockwaveRing(target, '#ffffff', {
      startScale: 0.4,
      endScale: 4.8,
      duration: 0.28,
      vertical: true,
      yaw,
      heightOffset: 1.15,
    });
    this.spawnExplosionDome(target, color, 5.4, 0.36);
    this.spawnImpactSparks(target, '#fef08a', 22, 18);
    this.spawnKiMotes(target, color, 14, { speed: 8.5, scale: 0.72, duration: 0.48 });
    this.spawnDustPuff(target, '#cbd5e1', 7, { spread: 1.6, speed: 5.5, scale: 1.4, duration: 0.48 });
  }

  /** Tapered glowing crescent ribbon arc with textured motion blur and bright leading core. */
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
    if (this.slashes.length >= 28) {
      const old = this.slashes.shift();
      if (old) {
        old.mesh.traverse((o) => {
          if (o instanceof THREE.Mesh && o.material instanceof THREE.Material) o.material.dispose();
        });
        this.scene.remove(old.mesh);
      }
    }
    const mat = new THREE.MeshBasicMaterial({
      map: this.slashTex,
      color,
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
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

    // Hot pure-white inner leading edge ribbon
    const coreMat = new THREE.MeshBasicMaterial({
      map: this.slashTex,
      color: '#ffffff',
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const core = new THREE.Mesh(this.slashGeo, coreMat);
    core.scale.set(0.92, 0.92, 1);
    core.position.z = 0.02;
    mesh.add(core);

    const maxLife = opts?.duration ?? 0.22;
    this.slashes.push({
      mesh,
      mat,
      coreMat,
      life: maxLife,
      maxLife,
      startScale: s0,
      endScale: opts?.endScale ?? 2.1,
      spinSpeed: opts?.spinSpeed ?? 8.5,
    });
  }

  /** Feathered luminous expanding shockwave ripple (ground or vertical impact-facing). */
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
    if (this.shockwaves.length >= 28) {
      const old = this.shockwaves.shift();
      if (old) {
        this.scene.remove(old.mesh);
        old.mat.dispose();
      }
    }
    const mat = new THREE.MeshBasicMaterial({
      map: this.shockwaveTex,
      color,
      transparent: true,
      opacity: opts?.opacity ?? 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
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

  /**
   * Pose-accurate Dragon Ball speed-ghost silhouette capturing the fighter's exact
   * arm/leg/torso/head pose (spinning kicks, uppercuts, rushes, dashes).
   */
  spawnAfterimage(sourceGroup: THREE.Object3D, color: string, life = 0.26): void {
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
      opacity: 0.44,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    materials.push(ghostMat);

    sourceGroup.updateMatrixWorld(true);
    let meshCount = 0;
    const invRoot = new THREE.Matrix4().copy(sourceGroup.matrixWorld).invert();
    const localMat = new THREE.Matrix4();

    sourceGroup.traverse((child) => {
      if (meshCount >= 18) return;
      if (!(child instanceof THREE.Mesh)) return;
      if (!child.visible) return;
      // Skip aura shells, shadow planes, sprites, huge outer rings
      const name = child.name.toLowerCase();
      if (name.includes('aura') || name.includes('shadow') || name.includes('ring') || name.includes('shield')) {
        return;
      }
      if (child.material instanceof THREE.MeshBasicMaterial && child.material.opacity < 0.5) return;
      const g = child.geometry;
      if (!g) return;
      const ghost = new THREE.Mesh(g, ghostMat);
      localMat.multiplyMatrices(invRoot, child.matrixWorld);
      localMat.decompose(ghost.position, ghost.quaternion, ghost.scale);
      group.add(ghost);
      meshCount++;
    });

    if (meshCount === 0) {
      // Fallback sleek silhouette
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.8, 0.38), ghostMat);
      torso.position.y = 1.28;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), ghostMat);
      head.position.y = 1.94;
      group.add(torso, head);
    }

    group.position.copy(sourceGroup.position);
    group.rotation.copy(sourceGroup.rotation);
    this.scene.add(group);
    this.afterimages.push({ group, materials, life, maxLife: life });
  }

  /** Towering roaring vertical energy column with custom flame shader, spiral wind bands & rising motes. */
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
    const maxLife = opts?.duration ?? 0.72;

    const group = new THREE.Group();
    group.position.set(pos.x, pos.y, pos.z);

    const outerMat = this.createPillarShaderMat(color, 0.72);
    const outer = new THREE.Mesh(this.cylinderOpenGeo, outerMat);
    outer.scale.set(r, h, r);
    outer.position.y = h * 0.5;
    group.add(outer);

    const coreMat = this.addMat('#ffffff', 0.82, true);
    const core = new THREE.Mesh(this.cylinderOpenGeo, coreMat);
    core.scale.set(r * 0.42, h, r * 0.42);
    core.position.y = h * 0.5;
    group.add(core);

    const bands: THREE.Mesh[] = [];
    for (let i = 0; i < 3; i++) {
      const bMat = this.addMat(i === 0 ? '#ffffff' : color, 0.85, true);
      const band = new THREE.Mesh(this.torusThinGeo, bMat);
      band.rotation.x = Math.PI / 2;
      band.scale.setScalar(r * (1.2 + i * 0.25));
      band.position.y = 0.5 + i * 2.2;
      group.add(band);
      bands.push(band);
    }

    const ringMat = new THREE.MeshBasicMaterial({
      map: this.shockwaveTex,
      color,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(this.ringFlatGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.16;
    ring.scale.setScalar(r * 1.4);
    group.add(ring);

    this.scene.add(group);
    this.pillars.push({
      group,
      outerMat,
      coreMat,
      bands,
      ring,
      ringMat,
      life: maxLife,
      maxLife,
      radius: r,
      moteTimer: 0,
      color,
      origin: { x: pos.x, y: pos.y, z: pos.z },
    });

    this.spawnKiMotes(pos, color, 14, { speed: 4.5, rise: 11, scale: 0.72, spread: r * 1.2, duration: 0.65 });
    this.spawnDustPuff(pos, '#e2e8f0', 8, { spread: r * 1.6, speed: 6.2, scale: 1.5, duration: 0.55 });
  }

  /**
   * Reworked dual-core Kamehameha / Galick / Masenko / Makankosappo beam:
   * - Animated scrolling plasma GLSL shader outer aura
   * - Hot pure-white central filament core
   * - Double helical spiraling energy ribbons twisting down the entire beam shaft
   * - Racing shock rings + lightning arcs + star-flash muzzle & impact explosion!
   */
  spawnAnimeBeam(
    origin: Vec3,
    target: Vec3,
    color: string,
    opts?: { thickness?: number; duration?: number; spiralColor?: string; rings?: number },
  ): void {
    const s = new THREE.Vector3(origin.x, origin.y, origin.z);
    const e = new THREE.Vector3(target.x, target.y, target.z);
    const dist = Math.max(1.8, s.distanceTo(e));
    const thickness = opts?.thickness ?? 0.75;
    const maxLife = opts?.duration ?? 0.64;
    const ringColor = opts?.spiralColor ?? '#fef08a';

    const group = new THREE.Group();
    group.position.copy(s);
    group.lookAt(e);

    // Outer flowing plasma aura shader beam
    const outerMat = this.createBeamShaderMat(color, 0.9, 9.0);
    const outer = new THREE.Mesh(this.cylinderOpenGeo, outerMat);
    outer.rotation.x = Math.PI / 2;
    outer.scale.set(thickness * 1.15, dist, thickness * 1.15);
    outer.position.z = dist * 0.5;
    group.add(outer);

    // Hot pure-white inner filament core
    const coreMat = this.addMat('#ffffff', 0.98, true);
    const core = new THREE.Mesh(this.cylinderOpenGeo, coreMat);
    core.rotation.x = Math.PI / 2;
    core.scale.set(thickness * 0.42, dist, thickness * 0.42);
    core.position.z = dist * 0.5;
    group.add(core);

    // Double helical spiraling energy coils wrapping down the beam shaft
    const helixGroup = new THREE.Group();
    const helixMats: THREE.MeshBasicMaterial[] = [];
    const turns = Math.max(2.5, Math.min(6, dist * 0.24));
    const segs = Math.min(54, Math.max(24, Math.floor(dist * 2.2)));
    for (let strand = 0; strand < 2; strand++) {
      const pts: THREE.Vector3[] = [];
      const phase = strand * Math.PI;
      for (let k = 0; k <= segs; k++) {
        const f = k / segs;
        const a = f * turns * Math.PI * 2 + phase;
        const rad = thickness * (1.28 + Math.sin(f * Math.PI) * 0.35);
        pts.push(new THREE.Vector3(Math.cos(a) * rad, Math.sin(a) * rad, f * dist));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const hGeo = new THREE.TubeGeometry(curve, segs, Math.max(0.055, thickness * 0.13), 5, false);
      const hMat = this.addMat(strand === 0 ? ringColor : '#ffffff', 0.88);
      helixMats.push(hMat);
      const hMesh = new THREE.Mesh(hGeo, hMat);
      helixGroup.add(hMesh);
    }
    group.add(helixGroup);

    // Muzzle charge sphere + crisp star flare + volumetric radial bloom
    const muzzleMat = this.addMat('#ffffff', 0.98);
    const muzzle = new THREE.Mesh(this.sphereGeo, muzzleMat);
    muzzle.scale.setScalar(thickness * 1.55);
    group.add(muzzle);

    const muzzleStar = this.makeStarSprite(ringColor, thickness * 6.8, 0.96);
    muzzleStar.position.z = 0.2;
    group.add(muzzleStar);

    const muzzleGlow = this.makeGlowSprite(color, thickness * 6.0, 0.88);
    group.add(muzzleGlow);

    const tipGlow = this.makeGlowSprite(color, thickness * 6.2, 0.86);
    tipGlow.position.z = dist;
    group.add(tipGlow);

    // Animated energy shock rings racing down the beam shaft
    const ringCount = opts?.rings ?? 5;
    const rings: THREE.Mesh[] = [];
    for (let i = 0; i < ringCount; i++) {
      const rMat = this.addMat(i % 2 === 0 ? ringColor : color, 0.92);
      const rMesh = new THREE.Mesh(this.torusThinGeo, rMat);
      rMesh.scale.setScalar(thickness * (1.35 + (i % 2) * 0.28));
      rMesh.position.z = (i / ringCount) * dist;
      group.add(rMesh);
      rings.push(rMesh);
    }

    this.scene.add(group);
    this.beams.push({
      group,
      outerMat,
      coreMat,
      helixGroup,
      helixMats,
      rings,
      muzzle,
      muzzleMat,
      muzzleStar,
      muzzleGlow,
      tipGlow,
      length: dist,
      life: maxLife,
      maxLife,
      thickness,
    });

    // Ionized Ki motes & sparks drifting along the beam path
    const steps = Math.min(7, Math.max(3, Math.floor(dist / 4.2)));
    for (let i = 1; i <= steps; i++) {
      const frac = i / (steps + 1);
      const bp = {
        x: s.x + (e.x - s.x) * frac,
        y: s.y + (e.y - s.y) * frac,
        z: s.z + (e.z - s.z) * frac,
      };
      this.spawnKiMotes(bp, i % 2 === 0 ? ringColor : color, 3, {
        speed: 4.5,
        scale: 0.58,
        heightOffset: 0,
        rise: 1.5,
        duration: 0.42,
      });
      if (i % 2 === 1) {
        this.spawnLightningStrike(bp, ringColor, thickness * 1.4, 1);
      }
    }

    // Ground dust kickback behind muzzle & dramatic target impact detonation
    this.spawnDustPuff(origin, '#e2e8f0', 5, { spread: 1.4, speed: 5.0, scale: 1.15, duration: 0.42 });
    this.spawnHitFlash(target, ringColor, thickness * 6.5, 0.3, 0.2);
    this.spawnExplosionDome(target, color, thickness * 5.8, 0.48);
    this.spawnShockwaveRing(target, ringColor, { startScale: 0.5, endScale: thickness * 8.2, duration: 0.48 });
    this.spawnImpactSparks(target, color, 20, 18);
    this.spawnKiMotes(target, ringColor, 14, { speed: 8.5, scale: 0.72, heightOffset: 0.3, duration: 0.55 });
  }

  /** Multi-layered Fresnel plasma Ki projectile orb with orbiting mini-ring & lush comet wake. */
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
    core.scale.setScalar(r * 0.52);

    const shellMat = this.createEnergySphereShaderMat(color, 0.92, 0.65);
    const shell = new THREE.Mesh(this.sphereGeo, shellMat);
    shell.scale.setScalar(r * 1.08);

    const ring = new THREE.Mesh(this.torusThinGeo, this.addMat('#ffffff', 0.78));
    ring.scale.setScalar(r * 1.38);
    ring.rotation.x = Math.PI * 0.35;

    const glow = this.makeGlowSprite(color, r * 5.0, 0.88);
    group.add(core, shell, ring, glow);

    this.scene.add(group);
    this.orbs.push({
      group,
      shellMat,
      ring,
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

  /** Spinning serrated Kienzan razor disc with procedural sawtooth aura & glowing golden wake. */
  spawnKienzanDisc(origin: Vec3, target: Vec3, color = '#facc15'): void {
    const group = new THREE.Group();
    group.position.set(origin.x, origin.y, origin.z);

    const discMat = new THREE.MeshBasicMaterial({
      map: this.kienzanTex,
      color,
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const blade = new THREE.Mesh(this.discGeo, discMat);
    group.add(blade);

    const coreBladeMat = new THREE.MeshBasicMaterial({
      map: this.kienzanTex,
      color: '#ffffff',
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const coreBlade = new THREE.Mesh(this.discGeo, coreBladeMat);
    coreBlade.scale.setScalar(0.68);
    coreBlade.position.y = 0.03;
    group.add(coreBlade);

    const rim = new THREE.Mesh(this.torusThinGeo, this.addMat('#fef08a', 0.95));
    rim.rotation.x = Math.PI / 2;
    rim.scale.setScalar(1.52);
    group.add(rim);

    const glow = this.makeGlowSprite(color, 4.8, 0.78);
    group.add(glow);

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

  /** Namekian Light Grenade ring: 6 glowing plasma orbs materialize around the target and implode! */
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
      this.spawnKiMotes(orbStart, color, 4, { speed: 2.2, scale: 0.6, heightOffset: 0 });
      this.spawnEnergyOrb(orbStart, { x: target.x, y: target.y + 1.0, z: target.z }, color, {
        radius: 0.48,
        duration: 0.36,
        onImpact: i === 0
          ? (pos) => {
              const p = { x: pos.x, y: pos.y, z: pos.z };
              this.spawnHitFlash(p, '#bbf7d0', 7.5, 0.32, 0.3);
              this.spawnExplosionDome(p, color, 11.5, 0.54);
              this.spawnShockwaveRing(p, '#fef08a', { startScale: 0.6, endScale: 12.5, duration: 0.46 });
              this.spawnImpactSparks(p, '#bbf7d0', 26, 18);
              this.spawnKiMotes(p, color, 18, { speed: 9.0, scale: 0.85, duration: 0.6 });
              this.spawnDustPuff(p, '#d1fae5', 8, { spread: 2.2, speed: 6.5, scale: 1.6 });
            }
          : undefined,
      });
    }
  }

  /** Iconic triangular Kikoho / Tri-Beam cannon blast with flowing plasma shader & crater rings. */
  spawnTriBeamBlast(origin: Vec3, target: Vec3, color = '#f59e0b'): void {
    const s = new THREE.Vector3(origin.x, origin.y + 0.6, origin.z);
    const e = new THREE.Vector3(target.x, target.y, target.z);
    const dist = Math.max(2, s.distanceTo(e));

    const group = new THREE.Group();
    group.position.copy(s);
    group.lookAt(e);

    const outerMat = this.createBeamShaderMat(color, 0.88, 11.0);
    const outer = new THREE.Mesh(this.triangleBeamGeo, outerMat);
    outer.rotation.x = Math.PI / 2;
    outer.scale.set(1.5, dist, 1.5);
    outer.position.z = dist * 0.5;
    group.add(outer);

    const coreMat = this.addMat('#ffffff', 0.96, true);
    const core = new THREE.Mesh(this.triangleBeamGeo, coreMat);
    core.rotation.x = Math.PI / 2;
    core.scale.set(0.72, dist, 0.72);
    core.position.z = dist * 0.5;
    group.add(core);

    const muzzleMat = this.addMat('#fef08a', 0.96, true);
    const muzzle = new THREE.Mesh(this.triangleRingGeo, muzzleMat);
    muzzle.scale.setScalar(2.6);
    group.add(muzzle);

    const muzzleStar = this.makeStarSprite('#fef08a', 8.5, 0.98);
    const muzzleGlow = this.makeGlowSprite(color, 8.0, 0.88);
    const tipGlow = this.makeGlowSprite(color, 8.5, 0.88);
    tipGlow.position.z = dist;
    group.add(muzzleStar, muzzleGlow, tipGlow);

    this.scene.add(group);
    const helixGroup = new THREE.Group();
    group.add(helixGroup);
    this.beams.push({
      group,
      outerMat,
      coreMat,
      helixGroup,
      helixMats: [],
      rings: [],
      muzzle,
      muzzleMat,
      muzzleStar,
      muzzleGlow,
      tipGlow,
      length: dist,
      life: 0.72,
      maxLife: 0.72,
      thickness: 1.5,
    });

    // Triple stacked expanding triangular crater shockwaves
    for (let k = 0; k < 2; k++) {
      const craterMat = this.addMat(k === 0 ? '#fef08a' : color, 0.92, true);
      const crater = new THREE.Mesh(this.triangleRingGeo, craterMat);
      crater.rotation.x = -Math.PI / 2;
      crater.position.set(target.x, target.y + 0.14 + k * 0.15, target.z);
      crater.scale.setScalar(2.0 + k * 0.8);
      this.scene.add(crater);
      this.shockwaves.push({
        mesh: crater,
        mat: craterMat,
        life: 0.65 + k * 0.12,
        maxLife: 0.65 + k * 0.12,
        startScale: 1.2,
        endScale: 13.5 + k * 2.5,
      });
    }

    this.spawnHitFlash(target, '#fef08a', 9.0, 0.35, 0.5);
    this.spawnExplosionDome(target, color, 15.5, 0.65);
    this.spawnDebrisBurst(target, 16, 3.6);
    this.spawnDustPuff(target, '#e5e7eb', 10, { spread: 3.0, speed: 8.5, scale: 2.1, duration: 0.65 });
    this.spawnLightningStrike(target, '#fef08a', 3.4, 4);
    this.spawnImpactSparks(target, '#fef08a', 26, 20);
    this.spawnKiMotes(target, color, 18, { speed: 10, scale: 0.85, duration: 0.6 });
  }

  /** Namekian elastic stretch-arm punch streak with energy-wrapped arm & sonic rings. */
  spawnStretchPunchEffect(origin: Vec3, target: Vec3, color = '#22c55e'): void {
    const s = new THREE.Vector3(origin.x, origin.y + 1.25, origin.z);
    const e = new THREE.Vector3(target.x, target.y + 1.2, target.z);
    const dist = Math.max(1.2, s.distanceTo(e));

    const group = new THREE.Group();
    group.position.copy(s);
    group.lookAt(e);

    const mat = new THREE.MeshBasicMaterial({
      map: this.beamStreakTex,
      color,
      transparent: true,
      opacity: 0.94,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const arm = new THREE.Mesh(this.cylinderOpenGeo, mat);
    arm.rotation.x = Math.PI / 2;
    arm.scale.set(0.28, dist, 0.28);
    arm.position.z = dist * 0.5;
    group.add(arm);

    const rings: THREE.Mesh[] = [];
    for (let i = 0; i < 3; i++) {
      const rMesh = new THREE.Mesh(this.torusThinGeo, this.addMat('#bbf7d0', 0.88));
      rMesh.scale.setScalar(0.55 + i * 0.14);
      rMesh.position.z = (0.3 + i * 0.28) * dist;
      group.add(rMesh);
      rings.push(rMesh);
    }

    const fistMat = this.addMat('#bbf7d0', 0.96);
    const fist = new THREE.Mesh(this.sphereGeo, fistMat);
    fist.scale.setScalar(0.62);
    fist.position.z = dist;
    group.add(fist);

    this.scene.add(group);
    this.stretches.push({ group, mat, fistMat, rings, life: 0.3, maxLife: 0.3, length: dist });
    this.spawnHitFlash(target, '#bbf7d0', 4.2, 0.24, 1.2);
    this.spawnShockwaveRing(target, color, {
      startScale: 0.4,
      endScale: 3.8,
      duration: 0.32,
      vertical: true,
      yaw: Math.atan2(e.x - s.x, e.z - s.z),
      heightOffset: 1.2,
    });
    this.spawnImpactSparks(target, '#c084fc', 14, 14, 1.2);
    this.spawnKiMotes(target, color, 10, { speed: 6.5, scale: 0.6, heightOffset: 1.2 });
  }

  /** Saiyan Explosive Wave: violent double-shell Fresnel Ki repulsion bursting outward. */
  spawnExplosiveWave(origin: Vec3, color = '#facc15'): void {
    this.spawnHitFlash(origin, '#ffffff', 8.2, 0.32, 1.2);
    this.spawnExplosionDome(origin, color, 15.5, 0.56);
    this.spawnShockwaveRing(origin, '#ffffff', { startScale: 0.8, endScale: 17, duration: 0.44 });
    this.spawnShockwaveRing(origin, '#f97316', { startScale: 0.6, endScale: 13.5, duration: 0.52, heightOffset: 0.85 });
    this.spawnLightningStrike(origin, color, 3.0, 4);
    this.spawnDebrisBurst(origin, 14, 3.2);
    this.spawnDustPuff(origin, '#f1f5f9', 10, { spread: 2.6, speed: 8.5, scale: 1.9, duration: 0.55 });
    this.spawnImpactSparks(origin, color, 26, 20);
    this.spawnKiMotes(origin, color, 20, { speed: 10.5, scale: 0.85, duration: 0.58 });
  }

  /** Multi-concurrent explosive blast dome with Fresnel plasma shader & crisp shockwave ring. */
  spawnExplosionDome(pos: Vec3, color: string, maxRadius = 11, duration = 0.5): void {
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

    const shellMat = this.createEnergySphereShaderMat(color, 0.86, 0.55);
    const shell = new THREE.Mesh(this.sphereGeo, shellMat);
    group.add(shell);

    const coreMat = this.addMat('#ffffff', 0.92, true);
    const core = new THREE.Mesh(this.sphereGeo, coreMat);
    core.scale.setScalar(0.5);
    group.add(core);

    this.scene.add(group);
    this.domes.push({ group, coreMat, shellMat, life: duration, maxLife: duration, maxRadius });
    this.spawnShockwaveRing(pos, color, { startScale: 0.7, endScale: maxRadius * 1.3, duration: duration * 1.05 });
    this.spawnKiMotes(pos, color, Math.min(12, Math.max(5, Math.round(maxRadius * 0.7))), {
      speed: maxRadius * 0.72,
      scale: Math.min(1.0, 0.45 + maxRadius * 0.03),
      duration: duration * 1.05,
    });
  }

  /** Elongated starburst anime impact needles shooting outward along velocity vector. */
  spawnImpactSparks(pos: Vec3, color: string, count = 12, speed = 13, heightOffset = 1.0): void {
    const budget = Math.max(0, 140 - this.sparks.length);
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
      const stretch = 0.85 + Math.random() * 1.25;
      mesh.scale.set(0.9, 0.9, stretch);
      this.scene.add(mesh);
      const maxLife = 0.24 + Math.random() * 0.22;
      this.sparks.push({ mesh, mat, vel, gravity: 11, life: maxLife, maxLife, stretch });
    }
  }

  /** Stacked counter-rotating vortex rings + glowing swirling funnel cone. */
  spawnVortexSwirl(pos: Vec3, color: string, radius = 3.2, duration = 0.72): void {
    const group = new THREE.Group();
    group.position.set(pos.x, pos.y + 1.2, pos.z);

    const funnelMat = this.createPillarShaderMat(color, 0.56);
    const funnel = new THREE.Mesh(this.coneOpenGeo, funnelMat);
    funnel.scale.set(radius * 0.75, radius * 1.6, radius * 0.75);
    funnel.position.y = radius * 0.35;
    group.add(funnel);

    const rings: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; speed: number }> = [];
    for (let i = 0; i < 4; i++) {
      const mat = this.addMat(i % 2 === 0 ? color : '#fef08a', 0.88);
      const mesh = new THREE.Mesh(this.torusThinGeo, mat);
      mesh.scale.setScalar(radius * (0.45 + i * 0.24));
      mesh.rotation.set(i * 0.55, i * 0.75, 0);
      group.add(mesh);
      rings.push({ mesh, mat, speed: (i % 2 === 0 ? 1 : -1) * (5.5 + i * 1.6) });
    }
    this.scene.add(group);
    this.swirls.push({ group, rings, funnelMat, life: duration, maxLife: duration });
    this.spawnKiMotes(pos, color, 12, { speed: 5.2, rise: 6.5, scale: 0.65, spread: radius * 0.7 });
  }

  /** Dual-layer electric lightning arcs (colored outer glow bolt + crisp pure-white core bolt). */
  spawnLightningStrike(pos: Vec3, color = '#fef08a', spread = 1.6, count = 2): void {
    for (let i = 0; i < count; i++) {
      if (this.lightnings.length >= 22) break;
      const angle = Math.random() * Math.PI * 2;
      const r = spread * (0.4 + Math.random() * 0.65);
      const bx = pos.x + Math.cos(angle) * r;
      const bz = pos.z + Math.sin(angle) * r;
      const pts: THREE.Vector3[] = [];
      const h = 4.2 + Math.random() * 2.8;
      for (let s = 0; s <= 6; s++) {
        pts.push(
          new THREE.Vector3(
            bx + (s === 0 || s === 6 ? 0 : (Math.random() - 0.5) * 1.05),
            pos.y + (s / 6) * h,
            bz + (s === 0 || s === 6 ? 0 : (Math.random() - 0.5) * 1.05),
          ),
        );
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const group = new THREE.Group();
      const outerGeo = new THREE.TubeGeometry(curve, 10, 0.085, 5, false);
      const outerMat = this.addMat(color, 0.85);
      group.add(new THREE.Mesh(outerGeo, outerMat));

      const coreGeo = new THREE.TubeGeometry(curve, 10, 0.032, 4, false);
      const coreMat = this.addMat('#ffffff', 0.98);
      group.add(new THREE.Mesh(coreGeo, coreMat));

      this.scene.add(group);
      this.lightnings.push({ group, mats: [outerMat, coreMat], life: 0.16 + Math.random() * 0.1, maxLife: 0.25 });
    }
  }

  /** Ground rocks leaping briefly when powering up, transforming, or firing ultimates. */
  spawnDebrisBurst(pos: Vec3, count = 8, spread = 1.8): void {
    const budget = Math.max(0, 52 - this.debris.length);
    const actual = Math.min(count, budget);
    for (let i = 0; i < actual; i++) {
      const mesh = new THREE.Mesh(this.debrisGeo, this.debrisMat);
      const a = Math.random() * Math.PI * 2;
      const dist = 0.6 + Math.random() * spread;
      mesh.position.set(pos.x + Math.cos(a) * dist, pos.y + 0.15, pos.z + Math.sin(a) * dist);
      const s = 0.6 + Math.random() * 0.9;
      mesh.scale.setScalar(s);
      this.scene.add(mesh);
      this.debris.push({
        mesh,
        vel: new THREE.Vector3(Math.cos(a) * (1.8 + Math.random() * 3.8), 4.4 + Math.random() * 5.2, Math.sin(a) * (1.8 + Math.random() * 3.8)),
        rotVel: new THREE.Vector3((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9),
        life: 0.6 + Math.random() * 0.35,
        maxLife: 0.95,
      });
    }
  }

  /**
   * Live growing charge orb / overhead Genkidama / ascending heal rings while cast-locked,
   * now with Fresnel plasma shader, star flash core, and inward-sucking Ki energy streams!
   */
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
      const coreMat = this.addMat('#ffffff', 0.96, true);
      const shellMat = this.createEnergySphereShaderMat(color, 0.9, 0.7);
      this.chargeCoreMat = coreMat;
      this.chargeShellMat = shellMat;
      this.chargeRings = [];
      this.chargeStar = null;
      this.chargeGlow = null;

      if (category === 'ultimate_aoe' || category === 'beam' || category === 'pierce_beam' || category === 'secret_line' || category === 'aoe_orb') {
        const core = new THREE.Mesh(this.sphereGeo, coreMat);
        core.scale.setScalar(0.5);
        const shell = new THREE.Mesh(this.sphereGeo, shellMat);
        const ring1 = new THREE.Mesh(this.torusThinGeo, this.addMat(color, 0.92));
        const ring2 = new THREE.Mesh(this.torusThinGeo, this.addMat('#ffffff', 0.88));
        ring2.rotation.x = Math.PI / 2;
        const glow = this.makeGlowSprite(color, 3.8, 0.85);
        const star = this.makeStarSprite('#ffffff', 2.8, 0.92);
        this.chargeGlow = glow;
        this.chargeStar = star;
        g.add(core, shell, ring1, ring2, glow, star);
        this.chargeRings.push(ring1, ring2);
      } else if (category === 'heal' || category === 'regen_channel' || category === 'shield' || category === 'party_buff') {
        for (let i = 0; i < 3; i++) {
          const r = new THREE.Mesh(this.torusThinGeo, this.addMat(i === 0 ? '#ffffff' : color, 0.92));
          r.rotation.x = Math.PI / 2;
          r.scale.setScalar(1.18 + i * 0.22);
          g.add(r);
          this.chargeRings.push(r);
        }
      } else {
        const r1 = new THREE.Mesh(this.torusThinGeo, this.addMat(color, 0.92));
        r1.rotation.x = Math.PI / 2;
        r1.scale.setScalar(1.65);
        const r2 = new THREE.Mesh(this.torusThinGeo, this.addMat('#ffffff', 0.88));
        r2.rotation.x = Math.PI / 2;
        r2.scale.setScalar(1.15);
        const star = this.makeStarSprite(color, 3.2, 0.72);
        star.position.y = 0.9;
        this.chargeStar = star;
        g.add(r1, r2, star);
        this.chargeRings.push(r1, r2);
      }
      this.scene.add(g);
      this.chargeGroup = g;
    }

    const g = this.chargeGroup;
    if (this.chargeShellMat) {
      _colorTmp.set(color);
      this.chargeShellMat.uniforms.uColor.value.copy(_colorTmp);
      this.chargeShellMat.uniforms.uTime.value = this.globalTime;
    }
    if (this.chargeGlow) {
      this.chargeGlow.material.color.set(color);
    }

    const pulse = 1 + Math.sin(elapsed * 34) * 0.12;
    let attractPos: Vec3 = { x: origin.x, y: origin.y + 1.25, z: origin.z };
    if (category === 'ultimate_aoe') {
      attractPos = { x: origin.x, y: origin.y + 3.6 + progress * 1.5, z: origin.z };
      g.position.set(attractPos.x, attractPos.y, attractPos.z);
      const scale = (0.45 + progress * 2.25) * pulse;
      g.scale.setScalar(scale);
      g.rotation.y += dt * 4.8;
      if (this.chargeStar) this.chargeStar.material.rotation += dt * 6;
    } else if (category === 'beam' || category === 'pierce_beam' || category === 'secret_line' || category === 'aoe_orb') {
      const thrust = progress > 0.72 ? Math.min(1, (progress - 0.72) / 0.16) : 0;
      const forwardDist = -0.18 + thrust * 1.42;
      const sideDist = 0.62 * (1 - thrust);
      const heightOff = 0.98 + thrust * 0.34;
      const sinY = Math.sin(yaw);
      const cosY = Math.cos(yaw);
      attractPos = {
        x: origin.x + sinY * forwardDist - cosY * sideDist,
        y: origin.y + heightOff,
        z: origin.z + cosY * forwardDist + sinY * sideDist,
      };
      g.position.set(attractPos.x, attractPos.y, attractPos.z);
      const scale = (0.28 + Math.min(1, progress * 1.35) * 0.8) * pulse;
      g.scale.setScalar(scale);
      g.rotation.z += dt * 9;
      g.rotation.y += dt * 6.5;
      if (this.chargeStar) this.chargeStar.material.rotation -= dt * 8;
    } else if (category === 'heal' || category === 'regen_channel' || category === 'shield' || category === 'party_buff') {
      g.position.set(origin.x, origin.y + 0.35, origin.z);
      g.scale.setScalar(1 + progress * 0.15);
      this.chargeRings.forEach((ring, idx) => {
        const phase = (elapsed * 1.9 + idx * 0.33) % 1;
        ring.position.y = phase * 2.5;
        const s = 1.15 + Math.sin(phase * Math.PI) * 0.45;
        ring.scale.setScalar(s);
      });
    } else {
      g.position.set(origin.x, origin.y + 0.25, origin.z);
      g.scale.setScalar(1 + progress * 0.48 + Math.sin(elapsed * 26) * 0.08);
      g.rotation.y += dt * 7;
    }

    // Continuous inward-accelerating Ki streams pulled right into the charging sphere!
    this.chargeInwardTimer -= dt;
    if (this.chargeInwardTimer <= 0) {
      this.chargeInwardTimer = category === 'ultimate_aoe' ? 0.06 : 0.08;
      this.spawnInwardKiParticle(
        attractPos,
        color,
        category === 'ultimate_aoe' ? 4 : 2,
        category === 'ultimate_aoe' ? 5.2 : 2.8,
      );
    }

    // Periodic lightning crackle, dust ripples & leaping rocks
    this.chargeParticleTimer -= dt;
    if (this.chargeParticleTimer <= 0) {
      this.chargeParticleTimer = category === 'ultimate_aoe' ? 0.14 : 0.19;
      if (category === 'ultimate_aoe' || category === 'self_destruct' || category === 'vortex' || category === 'pierce_beam' || category === 'secret_line') {
        this.spawnLightningStrike(origin, color, category === 'ultimate_aoe' ? 2.6 : 1.7, 1);
        this.spawnDebrisBurst(origin, 2, 2.0);
        this.spawnDustPuff(origin, '#e2e8f0', 2, { spread: 1.5, speed: 3.8, scale: 1.0, duration: 0.36 });
      } else {
        this.spawnShockwaveRing(origin, color, { startScale: 0.4, endScale: 2.6, duration: 0.26, opacity: 0.6 });
      }
    }
  }

  clearChargeEffect(): void {
    if (this.chargeGroup) {
      this.chargeGroup.traverse((obj) => {
        if ((obj instanceof THREE.Mesh || obj instanceof THREE.Sprite) && obj.material instanceof THREE.Material) {
          obj.material.dispose();
        }
      });
      this.scene.remove(this.chargeGroup);
      this.chargeGroup = null;
    }
    this.chargeCoreMat = null;
    this.chargeShellMat = null;
    this.chargeStar = null;
    this.chargeGlow = null;
    this.chargeRings = [];
    this.chargeCategory = '';
  }

  private disposePillar(p: PillarEffect): void {
    p.group.traverse((o) => {
      if (o instanceof THREE.Mesh && o.material instanceof THREE.Material) o.material.dispose();
    });
    this.scene.remove(p.group);
  }

  /** Step every active VFX animation, advance shader uniforms & dispose expired meshes. */
  update(dt: number): void {
    this.globalTime += dt;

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
        const sc = s.startScale + (s.endScale - s.startScale) * (1 - Math.pow(1 - t, 3));
        s.mesh.scale.setScalar(sc);
        s.mesh.rotateZ(dt * s.spinSpeed);
        s.mat.opacity = (1 - t) * 0.96;
        s.coreMat.opacity = Math.max(0, (1 - t * 1.15) * 0.95);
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
        sw.mat.opacity = (1 - t) * 0.9;
      }
    }

    // 3. Hit flash starbursts
    for (let i = this.hitFlashes.length - 1; i >= 0; i--) {
      const hf = this.hitFlashes[i];
      hf.life -= dt;
      if (hf.life <= 0) {
        this.scene.remove(hf.sprite);
        this.scene.remove(hf.coreSprite);
        hf.mat.dispose();
        hf.coreMat.dispose();
        this.hitFlashes.splice(i, 1);
      } else {
        const t = 1 - hf.life / hf.maxLife;
        const snap = t < 0.25 ? 0.35 + (t / 0.25) * 0.65 : 1 + (t - 0.25) * 0.28;
        hf.sprite.scale.setScalar(hf.maxScale * snap);
        hf.coreSprite.scale.setScalar(hf.maxScale * 0.72 * snap);
        hf.mat.rotation += dt * hf.spinSpeed;
        hf.coreMat.rotation -= dt * hf.spinSpeed * 1.2;
        hf.mat.opacity = (1 - Math.pow(t, 1.4)) * 0.98;
        hf.coreMat.opacity = Math.max(0, (1 - t * 1.25));
      }
    }

    // 4. Soft glowing Ki motes (both outward embers & inward-sucking charge streams)
    for (let i = this.kiMotes.length - 1; i >= 0; i--) {
      const m = this.kiMotes[i];
      m.life -= dt;
      if (m.life <= 0) {
        this.scene.remove(m.sprite);
        m.mat.dispose();
        this.kiMotes.splice(i, 1);
      } else {
        const f = m.life / m.maxLife;
        if (m.targetPos) {
          // Accelerate cleanly into the charging orb
          m.sprite.position.lerp(m.targetPos, Math.min(1, dt * (7.5 + (1 - f) * 14)));
          m.sprite.scale.setScalar(m.baseScale * (0.45 + f * 0.85));
          m.mat.opacity = Math.sin(f * Math.PI) * 0.95;
        } else {
          const damp = Math.exp(-m.drag * dt);
          m.vel.multiplyScalar(damp);
          m.vel.y += m.rise * dt;
          m.sprite.position.addScaledVector(m.vel, dt);
          m.sprite.scale.setScalar(m.baseScale * (0.35 + f * 0.8));
          m.mat.opacity = Math.pow(f, 0.85) * 0.92;
        }
      }
    }

    // 5. Ground dust & smoke clouds
    for (let i = this.dustPuffs.length - 1; i >= 0; i--) {
      const dp = this.dustPuffs[i];
      dp.life -= dt;
      if (dp.life <= 0) {
        this.scene.remove(dp.sprite);
        dp.mat.dispose();
        this.dustPuffs.splice(i, 1);
      } else {
        const t = 1 - dp.life / dp.maxLife;
        const ease = 1 - Math.pow(1 - t, 2);
        dp.vel.multiplyScalar(Math.exp(-3.0 * dt));
        dp.sprite.position.addScaledVector(dp.vel, dt);
        dp.sprite.scale.setScalar(dp.startScale + (dp.endScale - dp.startScale) * ease);
        dp.mat.opacity = (1 - t) * 0.42;
      }
    }

    // 6. Pose-accurate afterimages
    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      const ai = this.afterimages[i];
      ai.life -= dt;
      if (ai.life <= 0) {
        this.scene.remove(ai.group);
        for (const m of ai.materials) m.dispose();
        this.afterimages.splice(i, 1);
      } else {
        const f = ai.life / ai.maxLife;
        for (const m of ai.materials) m.opacity = f * 0.44;
      }
    }

    // 7. Rising energy pillars
    for (let i = this.pillars.length - 1; i >= 0; i--) {
      const p = this.pillars[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.disposePillar(p);
        this.pillars.splice(i, 1);
      } else {
        const t = 1 - p.life / p.maxLife;
        const expand = 1 + t * 0.72;
        p.group.scale.set(expand, 1, expand);
        p.outerMat.uniforms.uTime.value = this.globalTime;
        p.outerMat.uniforms.uOpacity.value = (1 - t) * 0.76;
        p.coreMat.opacity = (1 - t) * 0.84;
        p.ring.scale.setScalar(p.radius * (1.2 + t * 4.5));
        p.ringMat.opacity = (1 - t) * 0.9;
        for (let bi = 0; bi < p.bands.length; bi++) {
          const band = p.bands[bi];
          band.position.y += dt * (8 + bi * 2.5);
          band.rotation.z += dt * 5;
          if (band.material instanceof THREE.MeshBasicMaterial) {
            band.material.opacity = (1 - t) * 0.82;
          }
        }
        p.moteTimer -= dt;
        if (p.moteTimer <= 0 && t < 0.7) {
          p.moteTimer = 0.1;
          this.spawnKiMotes(p.origin, p.color, 3, { speed: 2.5, rise: 10, scale: 0.62, spread: p.radius });
        }
      }
    }

    // 8. Flowing plasma anime beams + double helical coils
    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i];
      b.life -= dt;
      if (b.life <= 0) {
        b.group.traverse((o) => {
          if (o instanceof THREE.Mesh) {
            if (o.material instanceof THREE.Material) o.material.dispose();
            // Dispose procedural TubeGeometry inside helixGroup
            if (o.parent === b.helixGroup) o.geometry.dispose();
          } else if (o instanceof THREE.Sprite && o.material instanceof THREE.Material) {
            o.material.dispose();
          }
        });
        this.scene.remove(b.group);
        this.beams.splice(i, 1);
      } else {
        const f = b.life / b.maxLife;
        const pulse = 1 + Math.sin(f * 42) * 0.14;
        b.outerMat.uniforms.uTime.value = this.globalTime;
        b.outerMat.uniforms.uOpacity.value = f * 0.94;
        b.coreMat.opacity = Math.min(1, f * 1.25);
        b.muzzleMat.opacity = f * 0.98;
        b.muzzle.scale.setScalar(b.thickness * (1.15 + f * 0.8) * pulse);
        b.muzzleStar.material.opacity = f * 0.96;
        b.muzzleStar.material.rotation += dt * 7;
        b.muzzleGlow.material.opacity = f * 0.88;
        b.tipGlow.material.opacity = f * 0.86;
        b.helixGroup.rotation.z += dt * 11.5;
        for (const hm of b.helixMats) hm.opacity = f * 0.88;
        for (const r of b.rings) {
          r.position.z += dt * b.length * 2.1;
          if (r.position.z > b.length) r.position.z -= b.length;
          r.rotation.z += dt * 12;
        }
        const girth = Math.max(0.2, Math.min(1.22, f * 1.28)) * pulse;
        b.group.scale.set(girth, girth, 1);
      }
    }

    // 9. Fresnel plasma Ki orbs with comet wake motes
    for (let i = this.orbs.length - 1; i >= 0; i--) {
      const o = this.orbs[i];
      o.progress += dt / o.duration;
      if (o.progress >= 1) {
        const endPos = { x: o.end.x, y: o.end.y, z: o.end.z };
        o.group.traverse((obj) => {
          if ((obj instanceof THREE.Mesh || obj instanceof THREE.Sprite) && obj.material instanceof THREE.Material) {
            obj.material.dispose();
          }
        });
        this.scene.remove(o.group);
        this.orbs.splice(i, 1);
        this.spawnHitFlash(endPos, o.color, o.radius * 6.5, 0.24, 0.1);
        this.spawnShockwaveRing(endPos, o.color, {
          startScale: o.radius * 0.8,
          endScale: o.radius * 7.8,
          duration: 0.34,
          heightOffset: 0.1,
        });
        this.spawnImpactSparks(endPos, o.color, 11, 12, 0.2);
        this.spawnKiMotes(endPos, o.color, 8, { speed: 6.2, scale: o.radius * 1.35, heightOffset: 0.1, duration: 0.42 });
        o.onImpact?.(o.end);
      } else {
        o.group.position.lerpVectors(o.start, o.end, o.progress);
        o.group.rotation.y += dt * 10;
        o.ring.rotation.z += dt * 16;
        o.shellMat.uniforms.uTime.value = this.globalTime;
        o.trailTimer -= dt;
        if (o.trailTimer <= 0) {
          o.trailTimer = 0.028;
          this.spawnKiMotes(
            { x: o.group.position.x, y: o.group.position.y, z: o.group.position.z },
            o.color,
            2,
            { speed: 1.8, rise: 0.4, scale: o.radius * 1.25, heightOffset: 0, duration: 0.22 },
          );
        }
      }
    }

    // 10. Fresnel turbulent explosion domes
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
        const ease = 1 - Math.pow(1 - t, 2.8);
        d.group.scale.setScalar(0.5 + ease * d.maxRadius);
        d.shellMat.uniforms.uTime.value = this.globalTime;
        d.shellMat.uniforms.uOpacity.value = (1 - t) * 0.86;
        d.coreMat.opacity = Math.max(0, (1 - t * 1.55) * 0.94);
      }
    }

    // 11. Starburst impact spark needles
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
        sp.mesh.scale.set(f * 0.95, f * 0.95, sp.stretch * f);
        sp.mat.opacity = f * 0.96;
      }
    }

    // 12. Vortex swirl rings + funnel
    for (let i = this.swirls.length - 1; i >= 0; i--) {
      const sw = this.swirls[i];
      sw.life -= dt;
      if (sw.life <= 0) {
        this.scene.remove(sw.group);
        for (const r of sw.rings) r.mat.dispose();
        sw.funnelMat?.dispose();
        this.swirls.splice(i, 1);
      } else {
        const f = sw.life / sw.maxLife;
        sw.group.rotation.y += dt * 4.8;
        if (sw.funnelMat) {
          sw.funnelMat.uniforms.uTime.value = this.globalTime;
          sw.funnelMat.uniforms.uOpacity.value = f * 0.56;
        }
        for (const r of sw.rings) {
          r.mesh.rotation.z += dt * r.speed;
          r.mesh.rotation.x += dt * r.speed * 0.45;
          r.mat.opacity = f * 0.9;
        }
        sw.group.scale.setScalar(0.85 + (1 - f) * 0.55);
      }
    }

    // 13. Dual-layer electric lightning bolts
    for (let i = this.lightnings.length - 1; i >= 0; i--) {
      const l = this.lightnings[i];
      l.life -= dt;
      if (l.life <= 0) {
        l.group.traverse((o) => {
          if (o instanceof THREE.Mesh) o.geometry.dispose();
        });
        for (const m of l.mats) m.dispose();
        this.scene.remove(l.group);
        this.lightnings.splice(i, 1);
      } else {
        const f = l.life / l.maxLife;
        l.mats[0].opacity = f * 0.85;
        if (l.mats[1]) l.mats[1].opacity = Math.min(1, f * 1.15);
      }
    }

    // 14. Leaping ground debris rocks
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

    // 15. Spinning serrated Kienzan razor discs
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
        this.spawnHitFlash(endPos, '#fef08a', 6.5, 0.28, 0.2);
        this.spawnSlashArc(endPos, Math.random() * Math.PI * 2, dc.color, {
          heightOffset: 0.2,
          startScale: 1.0,
          endScale: 4.2,
          duration: 0.32,
          spinSpeed: 18,
          forwardOffset: 0,
        });
        this.spawnShockwaveRing(endPos, '#ffffff', { startScale: 0.6, endScale: 4.8, duration: 0.3, heightOffset: 0.1 });
        this.spawnImpactSparks(endPos, dc.color, 20, 17, 0.2);
        this.spawnKiMotes(endPos, dc.color, 12, { speed: 7.5, scale: 0.68, heightOffset: 0.2 });
      } else {
        dc.group.position.lerpVectors(dc.start, dc.end, dc.progress);
        dc.group.rotation.y += dt * 32;
        dc.trailTimer -= dt;
        if (dc.trailTimer <= 0) {
          dc.trailTimer = 0.025;
          _tmpVec2.copy(dc.group.position);
          this.spawnKiMotes({ x: _tmpVec2.x, y: _tmpVec2.y, z: _tmpVec2.z }, dc.color, 2, {
            speed: 2.5,
            scale: 0.52,
            heightOffset: 0,
            duration: 0.22,
          });
        }
      }
    }

    // 16. Namekian elastic stretch-arm punches
    for (let i = this.stretches.length - 1; i >= 0; i--) {
      const st = this.stretches[i];
      st.life -= dt;
      if (st.life <= 0) {
        st.group.traverse((o) => {
          if (o instanceof THREE.Mesh && o.material instanceof THREE.Material) o.material.dispose();
        });
        this.scene.remove(st.group);
        this.stretches.splice(i, 1);
      } else {
        const f = st.life / st.maxLife;
        const reach = f > 0.5 ? 1 - (f - 0.5) * 0.6 : f * 2;
        st.group.scale.set(1, 1, Math.max(0.15, reach));
        st.mat.opacity = f * 0.94;
        st.fistMat.opacity = f * 0.96;
        for (const r of st.rings) r.rotation.z += dt * 10;
      }
    }

    // 17. Directional anime speed lines
    for (let i = this.speedLines.length - 1; i >= 0; i--) {
      const sl = this.speedLines[i];
      sl.life -= dt;
      if (sl.life <= 0) {
        this.scene.remove(sl.mesh);
        sl.mat.dispose();
        this.speedLines.splice(i, 1);
      } else {
        sl.mesh.position.addScaledVector(sl.vel, dt);
        const f = sl.life / sl.maxLife;
        sl.mat.opacity = f * 0.85;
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
    for (const hf of this.hitFlashes) {
      this.scene.remove(hf.sprite);
      this.scene.remove(hf.coreSprite);
      hf.mat.dispose();
      hf.coreMat.dispose();
    }
    this.hitFlashes = [];
    for (const m of this.kiMotes) {
      this.scene.remove(m.sprite);
      m.mat.dispose();
    }
    this.kiMotes = [];
    for (const dp of this.dustPuffs) {
      this.scene.remove(dp.sprite);
      dp.mat.dispose();
    }
    this.dustPuffs = [];
    for (const ai of this.afterimages) {
      this.scene.remove(ai.group);
      for (const m of ai.materials) m.dispose();
    }
    this.afterimages = [];
    for (const p of this.pillars) this.disposePillar(p);
    this.pillars = [];
    for (const b of this.beams) {
      b.group.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          if (o.material instanceof THREE.Material) o.material.dispose();
          if (o.parent === b.helixGroup) o.geometry.dispose();
        } else if (o instanceof THREE.Sprite && o.material instanceof THREE.Material) {
          o.material.dispose();
        }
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
      sw.funnelMat?.dispose();
    }
    this.swirls = [];
    for (const l of this.lightnings) {
      l.group.traverse((o) => {
        if (o instanceof THREE.Mesh) o.geometry.dispose();
      });
      for (const m of l.mats) m.dispose();
      this.scene.remove(l.group);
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
      st.group.traverse((o) => {
        if (o instanceof THREE.Mesh && o.material instanceof THREE.Material) o.material.dispose();
      });
      this.scene.remove(st.group);
    }
    this.stretches = [];
    for (const sl of this.speedLines) {
      this.scene.remove(sl.mesh);
      sl.mat.dispose();
    }
    this.speedLines = [];
  }

  dispose(): void {
    this.clear();
    this.ringFlatGeo.dispose();
    this.slashGeo.dispose();
    this.torusThinGeo.dispose();
    this.sphereGeo.dispose();
    this.sparkGeo.dispose();
    this.speedLineGeo.dispose();
    this.debrisGeo.dispose();
    this.cylinderOpenGeo.dispose();
    this.coneOpenGeo.dispose();
    this.discGeo.dispose();
    this.triangleBeamGeo.dispose();
    this.triangleRingGeo.dispose();
    this.glowTex.dispose();
    this.slashTex.dispose();
    this.shockwaveTex.dispose();
    this.kienzanTex.dispose();
    this.starFlashTex.dispose();
    this.smokeTex.dispose();
    this.beamStreakTex.dispose();
    this.debrisMat.dispose();
  }
}
