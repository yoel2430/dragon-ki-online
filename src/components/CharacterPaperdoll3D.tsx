import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RARITY_CONFIG, RARITY_ORDER } from '../shared/gameConfig.ts';
import type {
  AppearanceConfig,
  EquipmentRarity,
  EquipmentRollData,
  EquippedState,
  ItemId,
  RaceId,
} from '../shared/types.ts';
import {
  applyAppearanceToRig,
  buildFighterRig,
  type FighterRig,
  type FusionVisualState,
} from '../game/models.ts';

interface CharacterPaperdoll3DProps {
  race: RaceId;
  appearance?: AppearanceConfig;
  equipped: EquippedState;
  equipmentMeta?: Partial<Record<ItemId, EquipmentRollData>>;
  fusionVisual?: FusionVisualState;
  name: string;
}

function getHighestEquippedRarity(
  equipped: EquippedState,
  equipmentMeta?: Partial<Record<ItemId, EquipmentRollData>>,
): EquipmentRarity {
  let best: EquipmentRarity = 'comun';
  for (const itemId of Object.values(equipped) as Array<ItemId | undefined>) {
    if (!itemId) continue;
    const r = equipmentMeta?.[itemId]?.rarity ?? 'comun';
    if (RARITY_ORDER[r] > RARITY_ORDER[best]) best = r;
  }
  return best;
}

export function CharacterPaperdoll3D({
  race,
  appearance,
  equipped,
  equipmentMeta,
  fusionVisual,
  name,
}: CharacterPaperdoll3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const rigRef = useRef<FighterRig | null>(null);
  const pedestalMatRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const rimLightRef = useRef<THREE.DirectionalLight | null>(null);
  const yawRef = useRef(0.28);
  const draggingRef = useRef(false);
  const lastXRef = useRef(0);
  const autoPauseRef = useRef(0);

  const highestRarity = getHighestEquippedRarity(equipped, equipmentMeta);
  const highestColor = RARITY_CONFIG[highestRarity].colorHex;

  // Initialize Three.js mini scene once per race change
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = Math.max(180, container.clientWidth || 220);
    const height = Math.max(240, container.clientHeight || 290);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 40);
    camera.position.set(0, 1.48, 4.95);
    camera.lookAt(0, 1.05, 0);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    } catch {
      return;
    }
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Studio Dragon Ball lighting
    const hemi = new THREE.HemisphereLight('#e0f2fe', '#1e293b', 1.15);
    scene.add(hemi);

    const key = new THREE.DirectionalLight('#fff7ed', 1.85);
    key.position.set(3.2, 5.2, 4.0);
    scene.add(key);

    const rim = new THREE.DirectionalLight(highestColor, 1.2);
    rim.position.set(-3.2, 3.0, -2.5);
    scene.add(rim);
    rimLightRef.current = rim;

    // Pedestal base & glowing energy ring
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 1.12, 0.16, 32),
      new THREE.MeshStandardMaterial({
        color: '#0f172a',
        roughness: 0.35,
        metalness: 0.65,
      }),
    );
    base.position.y = -0.09;
    scene.add(base);

    const ringMat = new THREE.MeshBasicMaterial({
      color: highestColor,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    pedestalMatRef.current = ringMat;

    const ring = new THREE.Mesh(new THREE.RingGeometry(0.84, 1.02, 40), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.015;
    scene.add(ring);

    const innerGlow = new THREE.Mesh(
      new THREE.CircleGeometry(0.84, 32),
      new THREE.MeshBasicMaterial({
        color: '#38bdf8',
        transparent: true,
        opacity: 0.12,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    innerGlow.rotation.x = -Math.PI / 2;
    innerGlow.position.y = 0.01;
    scene.add(innerGlow);

    // Live character rig
    const rig = buildFighterRig(race, appearance);
    rigRef.current = rig;
    applyAppearanceToRig(rig, race, appearance, equipped, equipmentMeta, fusionVisual);
    rig.shadow.visible = false;
    rig.auraGroup.visible = highestRarity !== 'comun';
    const rOrder = RARITY_ORDER[highestRarity];
    rig.auraMatInner.opacity = rOrder >= 7 ? 0.36 : rOrder >= 6 ? 0.32 : rOrder >= 5 ? 0.26 : 0.16;
    rig.auraMatOuter.opacity = rOrder >= 7 ? 0.2 : rOrder >= 6 ? 0.17 : rOrder >= 5 ? 0.13 : 0.08;
    rig.auraMatInner.color.set(highestColor);
    rig.auraMatOuter.color.set(highestColor);
    rig.auraRingMat.color.set(highestColor);
    rig.lightningGroup.visible = rOrder >= 4;
    scene.add(rig.group);

    // Resize observer
    const ro = new ResizeObserver(() => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w > 20 && h > 20) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    ro.observe(container);

    let rafId = 0;
    const clock = new THREE.Clock();
    const tick = () => {
      rafId = requestAnimationFrame(tick);
      const t = clock.getElapsedTime();

      if (!draggingRef.current && t > autoPauseRef.current) {
        yawRef.current += 0.0065;
      }

      rig.group.rotation.y = yawRef.current;
      // Confident Dragon Ball idle stance + subtle breathing
      rig.body.position.y = 0.92 + Math.sin(t * 2.4) * 0.025;
      rig.body.rotation.x = Math.sin(t * 1.6) * 0.018;
      rig.leftArm.rotation.set(-0.22 + Math.sin(t * 2.4) * 0.04, 0, 0.22);
      rig.rightArm.rotation.set(-0.28 - Math.sin(t * 2.4) * 0.04, 0, -0.22);
      rig.leftLeg.rotation.set(0.06, 0, 0.06);
      rig.rightLeg.rotation.set(-0.08, 0, -0.06);

      if (rig.auraGroup.visible) {
        rig.auraInner.rotation.y = t * 1.6;
        rig.auraOuter.rotation.y = -t * 1.1;
        const pulse = 0.96 + Math.sin(t * 5.2) * 0.06;
        rig.auraInner.scale.set(pulse, 1, pulse);
        rig.lightningGroup.rotation.y = t * 2.9;
      }

      if (pedestalMatRef.current) {
        pedestalMatRef.current.opacity = 0.58 + Math.sin(t * 3.1) * 0.22;
      }

      renderer.render(scene, camera);
    };
    tick();

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      rigRef.current = null;
      pedestalMatRef.current = null;
      rimLightRef.current = null;
      renderer.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [race]);

  // Update appearance, equipped gear meshes, and rarity aura live without rebuilding scene
  useEffect(() => {
    const rig = rigRef.current;
    if (!rig) return;
    applyAppearanceToRig(rig, race, appearance, equipped, equipmentMeta, fusionVisual);

    const hasRarityAura = highestRarity !== 'comun';
    rig.auraGroup.visible = hasRarityAura;
    if (hasRarityAura) {
      rig.auraMatInner.color.set(highestColor);
      rig.auraMatOuter.color.set(highestColor);
      rig.auraRingMat.color.set(highestColor);
      const rOrder = RARITY_ORDER[highestRarity];
      rig.auraMatInner.opacity = rOrder >= 7 ? 0.36 : rOrder >= 6 ? 0.32 : rOrder >= 5 ? 0.26 : 0.16;
      rig.auraMatOuter.opacity = rOrder >= 7 ? 0.2 : rOrder >= 6 ? 0.17 : rOrder >= 5 ? 0.13 : 0.08;
      rig.lightningGroup.visible = rOrder >= 4;
    }
    if (pedestalMatRef.current) {
      pedestalMatRef.current.color.set(highestColor);
    }
    if (rimLightRef.current) {
      rimLightRef.current.color.set(highestColor);
    }
  }, [race, appearance, equipped, equipmentMeta, highestRarity, highestColor]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = true;
    lastXRef.current = e.clientX;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    const dx = e.clientX - lastXRef.current;
    lastXRef.current = e.clientX;
    yawRef.current += dx * 0.015;
    autoPauseRef.current = performance.now() / 1000 + 2.5;
  };

  const handlePointerUp = () => {
    draggingRef.current = false;
  };

  return (
    <div
      className="relative flex h-[286px] w-full flex-col items-center justify-between overflow-hidden rounded-2xl border border-white/15"
      style={{
        background: `radial-gradient(circle at 50% 42%, ${highestColor}26, rgba(15,23,42,0.92) 60%, rgba(2,6,23,0.98) 100%)`,
      }}
    >
      {/* Top nameplate */}
      <div className="pointer-events-none z-10 mt-2 text-center">
        <div className="font-display text-xs font-extrabold tracking-wide text-white drop-shadow">
          {name}
        </div>
        <div
          className="text-[10px] font-semibold uppercase tracking-wider"
          style={{ color: highestColor }}
        >
          Vista 3D en Vivo
        </div>
      </div>

      {/* Live draggable 3D viewport */}
      <div
        ref={mountRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="absolute inset-0 cursor-grab touch-none active:cursor-grabbing"
        title="Arrastra para rotar tu personaje 360°"
      />

      {/* Bottom hint */}
      <div className="pointer-events-none z-10 mb-2 rounded-full bg-slate-950/75 px-2.5 py-0.5 text-[9px] font-medium text-slate-300 ring-1 ring-white/10">
        Arrastra para girar
      </div>
    </div>
  );
}
