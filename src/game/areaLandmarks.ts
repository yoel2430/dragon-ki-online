import * as THREE from 'three';
import {
  KAMI_DECK_HEIGHT,
  KAMI_DECK_RADIUS,
  KARIN_DECK_HEIGHT,
  KARIN_DECK_RADIUS,
  KARIN_TOWER_POS,
  URANAI_BABA_POS,
  getGroundHeight,
} from '../shared/gameConfig.ts';
import type { ZoneConfig } from '../shared/types.ts';

export interface AnimatedWorldProp {
  obj: THREE.Object3D;
  spinY?: number;
  spinZ?: number;
  bobAmp?: number;
  bobSpeed?: number;
  baseY: number;
  phase: number;
}

export interface AreaThemeOverride {
  skyTop?: string;
  skyHorizon?: string;
  fogColor?: string;
  groundPrimary?: string;
  groundSecondary?: string;
  waterColor?: string;
  cliffColor?: string;
  trunkColor?: string;
  leafColor?: string;
  treeShape?: 'pine' | 'bamboo' | 'sphere' | 'palm' | 'none';
  hideDefaultHouse?: boolean;
  hideDefaultPond?: boolean;
  treeCount?: number;
  pondScale?: number;
  pondPos?: [number, number];
}

export const AREA_THEME_OVERRIDES: Record<string, AreaThemeOverride> = {
  // === TIERRA (5 áreas únicas) ===
  aldea_aru: {
    skyTop: '#2563eb',
    skyHorizon: '#bae6fd',
    fogColor: '#a8dcf8',
    groundPrimary: '#4d9b42',
    groundSecondary: '#c6a569',
    leafColor: '#16a34a',
    treeShape: 'sphere',
    treeCount: 24,
  },
  bosque_bambu: {
    skyTop: '#065f46',
    skyHorizon: '#a7f3d0',
    fogColor: '#86efac',
    groundPrimary: '#2f7a3e',
    groundSecondary: '#786245',
    trunkColor: '#4d7c0f',
    leafColor: '#15803d',
    treeShape: 'bamboo',
    treeCount: 44,
    hideDefaultHouse: true,
    pondScale: 0.72,
    pondPos: [26, 20],
  },
  montana_paoz: {
    skyTop: '#1d4ed8',
    skyHorizon: '#fed7aa',
    fogColor: '#e2d2ba',
    groundPrimary: '#658b45',
    groundSecondary: '#9c7853',
    trunkColor: '#713f12',
    leafColor: '#365314',
    treeShape: 'pine',
    treeCount: 30,
  },
  llanura_red_ribbon: {
    skyTop: '#7c2d12',
    skyHorizon: '#fcd34d',
    fogColor: '#d9b37c',
    groundPrimary: '#9a7b4f',
    groundSecondary: '#52525b',
    cliffColor: '#57534e',
    treeShape: 'none',
    hideDefaultHouse: true,
    hideDefaultPond: true,
  },
  torre_karin: {
    skyTop: '#0369a1',
    skyHorizon: '#e0f2fe',
    fogColor: '#bae6fd',
    groundPrimary: '#86a96b',
    groundSecondary: '#e2e8f0',
    cliffColor: '#64748b',
    trunkColor: '#6b4f2b',
    leafColor: '#166534',
    treeShape: 'pine',
    treeCount: 16,
    hideDefaultHouse: true,
    hideDefaultPond: true,
  },

  // === PLANETA NAMEK (5 áreas únicas) ===
  namek_llanura: {
    skyTop: '#0e7490',
    skyHorizon: '#6ee7b7',
    fogColor: '#5ec9b0',
    groundPrimary: '#16a34a',
    groundSecondary: '#0f766e',
    trunkColor: '#e2e8f0',
    leafColor: '#0d9488',
    treeShape: 'palm',
    treeCount: 28,
  },
  namek_aldea: {
    skyTop: '#0f766e',
    skyHorizon: '#99f6e4',
    fogColor: '#5eead4',
    groundPrimary: '#15803d',
    groundSecondary: '#d1fae5',
    trunkColor: '#cbd5e1',
    leafColor: '#14b8a6',
    treeShape: 'palm',
    treeCount: 20,
    hideDefaultHouse: true,
  },
  namek_isla: {
    skyTop: '#0284c7',
    skyHorizon: '#a7f3d0',
    fogColor: '#67e8f9',
    groundPrimary: '#10b981',
    groundSecondary: '#0d9488',
    waterColor: '#06b6d4',
    trunkColor: '#f1f5f9',
    leafColor: '#059669',
    treeShape: 'palm',
    treeCount: 18,
    hideDefaultHouse: true,
    pondScale: 1.8,
    pondPos: [26, 4],
  },
  namek_canon: {
    skyTop: '#064e3b',
    skyHorizon: '#6ee7b7',
    fogColor: '#34d399',
    groundPrimary: '#0f766e',
    groundSecondary: '#134e4a',
    cliffColor: '#0d9488',
    treeShape: 'none',
    hideDefaultHouse: true,
    hideDefaultPond: true,
  },
  namek_crater: {
    skyTop: '#3b0764',
    skyHorizon: '#c4b5fd',
    fogColor: '#6d28d9',
    groundPrimary: '#2e3338',
    groundSecondary: '#4c1d95',
    cliffColor: '#312e81',
    treeShape: 'none',
    hideDefaultHouse: true,
    hideDefaultPond: true,
  },

  // === YARDRAT Y ESPACIO (5 áreas únicas) ===
  yardrat_valle: {
    skyTop: '#4c1d95',
    skyHorizon: '#fde68a',
    fogColor: '#c4b5fd',
    groundPrimary: '#84cc16',
    groundSecondary: '#d97706',
    trunkColor: '#92400e',
    leafColor: '#f59e0b',
    treeShape: 'sphere',
    treeCount: 24,
  },
  yardrat_templo: {
    skyTop: '#3b0764',
    skyHorizon: '#e9d5ff',
    fogColor: '#a78bfa',
    groundPrimary: '#65a30d',
    groundSecondary: '#fbbf24',
    trunkColor: '#a16207',
    leafColor: '#eab308',
    treeShape: 'palm',
    treeCount: 16,
    hideDefaultHouse: true,
    hideDefaultPond: true,
  },
  yardrat_oraculo: {
    skyTop: '#581c87',
    skyHorizon: '#f5d0fe',
    fogColor: '#c084fc',
    groundPrimary: '#4d7c0f',
    groundSecondary: '#c084fc',
    trunkColor: '#7e22ce',
    leafColor: '#e879f9',
    treeShape: 'sphere',
    treeCount: 14,
    hideDefaultHouse: true,
    hideDefaultPond: true,
  },
  nave_espacial: {
    skyTop: '#0f172a',
    skyHorizon: '#38bdf8',
    fogColor: '#334155',
    groundPrimary: '#334155',
    groundSecondary: '#0ea5e9',
    cliffColor: '#1e293b',
    treeShape: 'none',
    hideDefaultHouse: true,
    hideDefaultPond: true,
  },
  cinturon_asteroides: {
    skyTop: '#431407',
    skyHorizon: '#fb923c',
    fogColor: '#9a3412',
    groundPrimary: '#78350f',
    groundSecondary: '#451a03',
    cliffColor: '#7c2d12',
    treeShape: 'none',
    hideDefaultHouse: true,
    hideDefaultPond: true,
  },

  // === REINO DIVINO (5 áreas únicas) ===
  planeta_kaiosama: {
    skyTop: '#0284c7',
    skyHorizon: '#bae6fd',
    fogColor: '#93c5fd',
    groundPrimary: '#22c55e',
    groundSecondary: '#d6d3d1',
    trunkColor: '#78350f',
    leafColor: '#16a34a',
    treeShape: 'sphere',
    treeCount: 18,
    hideDefaultHouse: true,
    hideDefaultPond: true,
  },
  santuario_supremo: {
    skyTop: '#1e293b',
    skyHorizon: '#f43f5e',
    fogColor: '#475569',
    groundPrimary: '#334155',
    groundSecondary: '#1e293b',
    cliffColor: '#1f2937',
    treeShape: 'none',
    hideDefaultHouse: true,
    hideDefaultPond: true,
  },
  torre_tiempo: {
    skyTop: '#4c0519',
    skyHorizon: '#fda4af',
    fogColor: '#881337',
    groundPrimary: '#2e1065',
    groundSecondary: '#facc15',
    cliffColor: '#4c1d95',
    treeShape: 'none',
    hideDefaultHouse: true,
    hideDefaultPond: true,
  },
  arena_dimensional: {
    skyTop: '#0f766e',
    skyHorizon: '#fef08a',
    fogColor: '#fde68a',
    groundPrimary: '#65a30d',
    groundSecondary: '#f8fafc',
    cliffColor: '#d97706',
    trunkColor: '#b45309',
    leafColor: '#84cc16',
    treeShape: 'sphere',
    treeCount: 14,
    hideDefaultHouse: true,
    hideDefaultPond: true,
  },
  trono_divino: {
    skyTop: '#1e1b4b',
    skyHorizon: '#e879f9',
    fogColor: '#4c1d95',
    groundPrimary: '#3b0764',
    groundSecondary: '#a855f7',
    cliffColor: '#2e1065',
    treeShape: 'none',
    hideDefaultHouse: true,
    hideDefaultPond: true,
  },
};

function addTracked<T extends THREE.Object3D>(
  parent: THREE.Group,
  obj: T,
  disposables: Array<{ dispose: () => void }>,
): T {
  parent.add(obj);
  if ((obj as unknown as THREE.Mesh).geometry) {
    disposables.push((obj as unknown as THREE.Mesh).geometry);
  }
  const mat = (obj as unknown as THREE.Mesh).material;
  if (mat && !Array.isArray(mat)) {
    disposables.push(mat);
  }
  return obj;
}

/**
 * Adds bespoke 3D architecture and environmental storytelling so every single
 * one of the 20 areas across the 4 planets looks unmistakably distinct.
 */
export function buildAreaLandmarks(
  zone: ZoneConfig,
  subZoneId: string,
  group: THREE.Group,
  disposables: Array<{ dispose: () => void }>,
  animatedProps: AnimatedWorldProp[],
): void {
  const gY = (x: number, z: number) => getGroundHeight(x, z, zone.id);

  // ==================== TIERRA ====================
  if (subZoneId === 'aldea_aru') {
    // Cozy Dragon Ball village wells, wooden fences & lanterns
    const well = new THREE.Group();
    well.position.set(16, gY(16, 4), 4);
    const wellBase = addTracked(
      well,
      new THREE.Mesh(
        new THREE.CylinderGeometry(1.6, 1.8, 1.1, 12),
        new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.85 }),
      ),
      disposables,
    );
    wellBase.position.y = 0.55;
    const wellRoof = addTracked(
      well,
      new THREE.Mesh(
        new THREE.ConeGeometry(2.3, 1.4, 6),
        new THREE.MeshStandardMaterial({ color: '#c2410c', roughness: 0.7 }),
      ),
      disposables,
    );
    wellRoof.position.y = 3.2;
    for (const sx of [-1.2, 1.2]) {
      const post = addTracked(
        well,
        new THREE.Mesh(
          new THREE.CylinderGeometry(0.14, 0.14, 2.7, 6),
          new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.9 }),
        ),
        disposables,
      );
      post.position.set(sx, 1.65, 0);
    }
    group.add(well);

    // Extra village dome house on the east side
    const h2 = new THREE.Group();
    h2.position.set(22, gY(22, -6), -6);
    const b2 = addTracked(
      h2,
      new THREE.Mesh(
        new THREE.CylinderGeometry(2.8, 2.9, 3.0, 14),
        new THREE.MeshStandardMaterial({ color: '#fef9c3', roughness: 0.75 }),
      ),
      disposables,
    );
    b2.position.y = 1.5;
    const r2 = addTracked(
      h2,
      new THREE.Mesh(
        new THREE.SphereGeometry(3.15, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
        new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.45 }),
      ),
      disposables,
    );
    r2.position.y = 2.9;
    group.add(h2);
    return;
  }

  if (subZoneId === 'bosque_bambu') {
    // Iconic vermilion Torii gate across the north path + stone lanterns
    const torii = new THREE.Group();
    torii.position.set(0, gY(0, -18), -18);
    const redMat = new THREE.MeshStandardMaterial({ color: '#b91c1c', roughness: 0.5 });
    const darkMat = new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.65 });
    disposables.push(redMat, darkMat);
    for (const sx of [-5.2, 5.2]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.58, 9.2, 10), redMat);
      col.position.set(sx, 4.6, 0);
      col.castShadow = true;
      torii.add(col);
      disposables.push(col.geometry);
    }
    const beam1 = new THREE.Mesh(new THREE.BoxGeometry(13.8, 0.75, 0.9), redMat);
    beam1.position.set(0, 8.9, 0);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(14.6, 0.45, 1.15), darkMat);
    cap.position.set(0, 9.45, 0);
    const beam2 = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.55, 0.65), redMat);
    beam2.position.set(0, 6.8, 0);
    torii.add(beam1, cap, beam2);
    disposables.push(beam1.geometry, cap.geometry, beam2.geometry);
    group.add(torii);

    // Mossy stepping stones along path
    const stoneGeo = new THREE.CylinderGeometry(1.1, 1.25, 0.25, 8);
    const stoneMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.92 });
    disposables.push(stoneGeo, stoneMat);
    for (let i = 0; i < 9; i++) {
      const s = new THREE.Mesh(stoneGeo, stoneMat);
      s.position.set((i % 2 === 0 ? -1 : 1) * 0.9, 0.12, -2 - i * 5.2);
      group.add(s);
    }
    return;
  }

  if (subZoneId === 'montana_paoz') {
    // Dramatic jagged crags around the mountain trail
    const rockGeo = new THREE.ConeGeometry(4.5, 14, 6);
    const rockMat = new THREE.MeshStandardMaterial({ color: '#78716c', roughness: 0.94 });
    disposables.push(rockGeo, rockMat);
    const spots: Array<[number, number, number]> = [
      [-28, -8, 1.1],
      [26, -14, 1.35],
      [-32, 22, 0.9],
      [30, 12, 1.2],
      [18, -36, 1.05],
    ];
    for (const [rx, rz, sc] of spots) {
      const r = new THREE.Mesh(rockGeo, rockMat);
      r.position.set(rx, gY(rx, rz) + 5.8 * sc, rz);
      r.scale.set(sc, sc * 1.15, sc * 0.9);
      r.rotation.y = rx * 0.2;
      r.castShadow = true;
      group.add(r);
    }
    return;
  }

  if (subZoneId === 'llanura_red_ribbon') {
    // Red Ribbon military outpost: steel towers, radar dish, red striped barricades
    const steelMat = new THREE.MeshStandardMaterial({ color: '#3f3f46', roughness: 0.48, metalness: 0.6 });
    const redMat = new THREE.MeshStandardMaterial({
      color: '#dc2626',
      emissive: '#7f1d1d',
      emissiveIntensity: 0.35,
      roughness: 0.4,
    });
    const crateMat = new THREE.MeshStandardMaterial({ color: '#71717a', roughness: 0.62, metalness: 0.35 });
    disposables.push(steelMat, redMat, crateMat);

    // Dual armored watchtowers framing north path
    for (const sx of [-18, 18]) {
      const tower = new THREE.Group();
      tower.position.set(sx, gY(sx, -22), -22);
      const leg = addTracked(tower, new THREE.Mesh(new THREE.BoxGeometry(3.4, 11, 3.4), steelMat), disposables);
      leg.position.y = 5.5;
      leg.castShadow = true;
      const stripe = addTracked(tower, new THREE.Mesh(new THREE.BoxGeometry(3.7, 1.0, 3.7), redMat), disposables);
      stripe.position.y = 9.0;
      const cabin = addTracked(tower, new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.8, 5.2), steelMat), disposables);
      cabin.position.y = 12.2;
      const rrEmblem = addTracked(tower, new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.3, 16), redMat), disposables);
      rrEmblem.rotation.x = Math.PI / 2;
      rrEmblem.position.set(0, 6.2, 1.8);
      group.add(tower);
    }

    // Spinning radar dish on west bunker
    const bunker = new THREE.Group();
    bunker.position.set(-28, gY(-28, 6), 6);
    const bBody = addTracked(bunker, new THREE.Mesh(new THREE.BoxGeometry(10, 4.5, 8), steelMat), disposables);
    bBody.position.y = 2.25;
    const dishPivot = new THREE.Group();
    dishPivot.position.set(0, 6.4, 0);
    const dish = addTracked(
      dishPivot,
      new THREE.Mesh(new THREE.ConeGeometry(3.2, 1.8, 14, 1, true), crateMat),
      disposables,
    );
    dish.rotation.x = Math.PI * 0.65;
    bunker.add(dishPivot);
    group.add(bunker);
    animatedProps.push({ obj: dishPivot, spinY: 0.55, baseY: 6.4, phase: 0 });
    return;
  }

  if (subZoneId === 'torre_karin') {
    // === COLOSSAL TORRE DE KARIN + SPACIOUS SANTUARIO DE KARIN + MAJESTIC PALACIO DE KAMISAMA ===
    const tx = KARIN_TOWER_POS.x;
    const tz = KARIN_TOWER_POS.z;
    const baseY = gY(tx, tz);
    const towerGroup = new THREE.Group();
    towerGroup.position.set(tx, baseY, tz);

    const marbleMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.42, metalness: 0.08 });
    const carveMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.58 });
    const redLacquerMat = new THREE.MeshStandardMaterial({ color: '#991b1b', roughness: 0.36, metalness: 0.14 });
    const jadeMat = new THREE.MeshStandardMaterial({ color: '#0ea5e9', roughness: 0.25, metalness: 0.3 });
    const emeraldRoofMat = new THREE.MeshStandardMaterial({ color: '#0f766e', roughness: 0.32, metalness: 0.25 });
    const goldMat = new THREE.MeshStandardMaterial({
      color: '#facc15',
      emissive: '#b45309',
      emissiveIntensity: 0.24,
      roughness: 0.26,
      metalness: 0.78,
    });
    const whitePalaceMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.34, metalness: 0.12 });
    const windowBlueMat = new THREE.MeshStandardMaterial({
      color: '#0369a1',
      emissive: '#0284c7',
      emissiveIntensity: 0.25,
      roughness: 0.18,
      metalness: 0.65,
    });
    const lanternGlowMat = new THREE.MeshStandardMaterial({
      color: '#fef08a',
      emissive: '#f59e0b',
      emissiveIntensity: 0.9,
      roughness: 0.2,
    });
    const cloudMat = new THREE.MeshBasicMaterial({
      color: '#f8fafc',
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    const grassMat = new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.86 });
    const palmTrunkMat = new THREE.MeshStandardMaterial({ color: '#a16207', roughness: 0.84 });
    const palmLeafMat = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.68, side: THREE.DoubleSide });
    disposables.push(
      marbleMat, carveMat, redLacquerMat, jadeMat, emeraldRoofMat, goldMat,
      whitePalaceMat, windowBlueMat, lanternGlowMat, cloudMat, grassMat, palmTrunkMat, palmLeafMat,
    );

    // Procedural Santuario de Karin stone floor texture (warm ivory tiles + concentric golden sanctuary rings)
    const karinCanvas = document.createElement('canvas');
    karinCanvas.width = 512;
    karinCanvas.height = 512;
    const kc = karinCanvas.getContext('2d');
    if (kc) {
      kc.fillStyle = '#f1f5f9';
      kc.fillRect(0, 0, 512, 512);
      kc.strokeStyle = '#cbd5e1';
      kc.lineWidth = 3;
      for (let i = 0; i <= 512; i += 32) {
        kc.beginPath(); kc.moveTo(i, 0); kc.lineTo(i, 512); kc.stroke();
        kc.beginPath(); kc.moveTo(0, i); kc.lineTo(512, i); kc.stroke();
      }
      // Radial golden rings
      const cx = 256; const cy = 256;
      kc.strokeStyle = '#d97706';
      kc.lineWidth = 8;
      kc.beginPath(); kc.arc(cx, cy, 232, 0, Math.PI * 2); kc.stroke();
      kc.strokeStyle = '#0ea5e9';
      kc.lineWidth = 6;
      kc.beginPath(); kc.arc(cx, cy, 175, 0, Math.PI * 2); kc.stroke();
      kc.strokeStyle = '#eab308';
      kc.lineWidth = 4;
      kc.beginPath(); kc.arc(cx, cy, 110, 0, Math.PI * 2); kc.stroke();
      // Compass rays
      for (let r = 0; r < 12; r++) {
        const a = (r / 12) * Math.PI * 2;
        kc.beginPath();
        kc.moveTo(cx + Math.cos(a) * 110, cy + Math.sin(a) * 110);
        kc.lineTo(cx + Math.cos(a) * 232, cy + Math.sin(a) * 232);
        kc.stroke();
      }
    }
    const karinFloorTex = new THREE.CanvasTexture(karinCanvas);
    karinFloorTex.colorSpace = THREE.SRGBColorSpace;
    const karinFloorMat = new THREE.MeshStandardMaterial({ map: karinFloorTex, roughness: 0.45, metalness: 0.08 });
    disposables.push(karinFloorTex, karinFloorMat);

    // Procedural Palacio de Kamisama grand marble mosaic floor texture
    const kamiCanvas = document.createElement('canvas');
    kamiCanvas.width = 1024;
    kamiCanvas.height = 1024;
    const kmc = kamiCanvas.getContext('2d');
    if (kmc) {
      const tile = 64;
      for (let y = 0; y < 1024; y += tile) {
        for (let x = 0; x < 1024; x += tile) {
          kmc.fillStyle = ((x / tile + y / tile) % 2 === 0) ? '#ffffff' : '#e2e8f0';
          kmc.fillRect(x, y, tile, tile);
        }
      }
      // Subtle grid lines
      kmc.strokeStyle = '#cbd5e1';
      kmc.lineWidth = 2;
      for (let i = 0; i <= 1024; i += tile) {
        kmc.beginPath(); kmc.moveTo(i, 0); kmc.lineTo(i, 1024); kmc.stroke();
        kmc.beginPath(); kmc.moveTo(0, i); kmc.lineTo(1024, i); kmc.stroke();
      }
      // Royal crimson & gold cardinal cross carpet
      kmc.fillStyle = '#991b1b';
      kmc.fillRect(468, 80, 88, 864);
      kmc.fillRect(140, 420, 744, 72);
      kmc.strokeStyle = '#facc15';
      kmc.lineWidth = 8;
      kmc.strokeRect(472, 84, 80, 856);
      kmc.strokeRect(144, 424, 736, 64);
      // Central grand medallion
      kmc.fillStyle = '#f8fafc';
      kmc.beginPath(); kmc.arc(512, 460, 122, 0, Math.PI * 2); kmc.fill();
      kmc.strokeStyle = '#eab308';
      kmc.lineWidth = 14;
      kmc.stroke();
      kmc.strokeStyle = '#0284c7';
      kmc.lineWidth = 8;
      kmc.beginPath(); kmc.arc(512, 460, 92, 0, Math.PI * 2); kmc.stroke();
      // 8-point celestial star inside medallion
      kmc.fillStyle = '#facc15';
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        kmc.save();
        kmc.translate(512, 460);
        kmc.rotate(a);
        kmc.beginPath();
        kmc.moveTo(0, -86); kmc.lineTo(16, -24); kmc.lineTo(0, -8); kmc.lineTo(-16, -24);
        kmc.closePath();
        kmc.fill();
        kmc.restore();
      }
      // Outer golden rim ring
      kmc.strokeStyle = '#d97706';
      kmc.lineWidth = 16;
      kmc.beginPath(); kmc.arc(512, 512, 488, 0, Math.PI * 2); kmc.stroke();
    }
    const kamiFloorTex = new THREE.CanvasTexture(kamiCanvas);
    kamiFloorTex.colorSpace = THREE.SRGBColorSpace;
    const kamiFloorMat = new THREE.MeshStandardMaterial({ map: kamiFloorTex, roughness: 0.36, metalness: 0.1 });
    disposables.push(kamiFloorTex, kamiFloorMat);

    // Ornate stone pedestal base
    const basePed = addTracked(towerGroup, new THREE.Mesh(new THREE.CylinderGeometry(5.6, 7.6, 4.2, 20), carveMat), disposables);
    basePed.position.y = 2.1;
    basePed.castShadow = true;

    // Towering ultra-tall Karin pillar rising straight into the clouds
    const shaft = addTracked(towerGroup, new THREE.Mesh(new THREE.CylinderGeometry(1.75, 2.55, 44, 18), marbleMat), disposables);
    shaft.position.y = 24;
    shaft.castShadow = true;

    // Carved ring bands along the shaft
    for (let y = 10; y <= 38; y += 7) {
      const band = addTracked(towerGroup, new THREE.Mesh(new THREE.TorusGeometry(2.22, 0.26, 8, 24), carveMat), disposables);
      band.rotation.x = Math.PI / 2;
      band.position.y = y;
    }

    // Glowing sky-stair energy beam signaling ascent
    const beaconGeo = new THREE.CylinderGeometry(0.18, 0.85, 42, 12, 1, true);
    const beaconMat = new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0.2,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const beacon = new THREE.Mesh(beaconGeo, beaconMat);
    beacon.position.set(0, 22, 0);
    towerGroup.add(beacon);
    disposables.push(beaconGeo, beaconMat);

    // =========================================================================
    // 1. SPACIOUS SANTUARIO DE KARIN (y = KARIN_DECK_HEIGHT = 42.2, radius = 19.5)
    // =========================================================================
    const kY = KARIN_DECK_HEIGHT;
    const kR = KARIN_DECK_RADIUS;
    // Sculpted multi-tiered inverted chalice underside
    const kUnderLower = addTracked(towerGroup, new THREE.Mesh(new THREE.CylinderGeometry(kR * 0.72, 3.6, 5.2, 28), carveMat), disposables);
    kUnderLower.position.y = kY - 4.2;
    const kUnderUpper = addTracked(towerGroup, new THREE.Mesh(new THREE.CylinderGeometry(kR + 0.3, kR * 0.72, 2.2, 32), marbleMat), disposables);
    kUnderUpper.position.y = kY - 1.1;
    // Walkable top floor with radial stone & gold compass texture
    const kFloor = addTracked(towerGroup, new THREE.Mesh(new THREE.CylinderGeometry(kR, kR, 0.32, 48), karinFloorMat), disposables);
    kFloor.position.y = kY - 0.14;
    kFloor.receiveShadow = true;

    // Golden outer sanctuary rim + carved balustrade + 12 open-air pillars & lanterns
    const karinRim = addTracked(towerGroup, new THREE.Mesh(new THREE.TorusGeometry(kR - 0.15, 0.36, 10, 48), goldMat), disposables);
    karinRim.rotation.x = Math.PI / 2;
    karinRim.position.y = kY + 0.08;
    const kRail = addTracked(towerGroup, new THREE.Mesh(new THREE.TorusGeometry(kR - 0.65, 0.14, 8, 48), carveMat), disposables);
    kRail.rotation.x = Math.PI / 2;
    kRail.position.y = kY + 1.15;

    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const px = Math.cos(a) * (kR - 0.65);
      const pz = Math.sin(a) * (kR - 0.65);
      const baluster = addTracked(towerGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 1.8, 10), marbleMat), disposables);
      baluster.position.set(px, kY + 0.9, pz);
      const cap = addTracked(towerGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.28, 0.26, 10), goldMat), disposables);
      cap.position.set(px, kY + 1.9, pz);
      if (i % 2 === 0) {
        const lamp = addTracked(towerGroup, new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), lanternGlowMat), disposables);
        lamp.position.set(px, kY + 2.26, pz);
      }
    }

    // Crimson ceremonial carpet leading north to Maestro Karin
    const kCarpet = addTracked(towerGroup, new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.06, 15.5), redLacquerMat), disposables);
    kCarpet.position.set(0, kY + 0.05, 2.2);
    const kCarpetTrim = addTracked(towerGroup, new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.04, 15.9), goldMat), disposables);
    kCarpetTrim.position.set(0, kY + 0.03, 2.2);

    // Ornate open-air Pagoda Pavilion behind Maestro Karin (z = -9.5)
    const pavZ = -9.2;
    const pavBase = addTracked(towerGroup, new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.6, 0.52, 16), carveMat), disposables);
    pavBase.position.set(0, kY + 0.26, pavZ);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      // Leave wide south opening facing visitor
      if (Math.sin(a) > 0.65) continue;
      const col = addTracked(towerGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 6.2, 12), redLacquerMat), disposables);
      col.position.set(Math.cos(a) * 6.0, kY + 3.4, pavZ + Math.sin(a) * 6.0);
      col.castShadow = true;
    }
    // Curved rear sanctuary screen wall behind Karin
    const backWall = addTracked(towerGroup, new THREE.Mesh(new THREE.CylinderGeometry(6.1, 6.1, 5.2, 16, 1, true, Math.PI * 0.65, Math.PI * 0.7), marbleMat), disposables);
    backWall.position.set(0, kY + 3.0, pavZ);
    // Double-tier iconic curved jade-teal pagoda roof
    const kRoof1 = addTracked(towerGroup, new THREE.Mesh(new THREE.ConeGeometry(8.8, 3.2, 12), emeraldRoofMat), disposables);
    kRoof1.position.set(0, kY + 7.6, pavZ);
    const kRoofTrim1 = addTracked(towerGroup, new THREE.Mesh(new THREE.TorusGeometry(8.5, 0.24, 8, 24), goldMat), disposables);
    kRoofTrim1.rotation.x = Math.PI / 2;
    kRoofTrim1.position.set(0, kY + 6.15, pavZ);
    const kRoof2 = addTracked(towerGroup, new THREE.Mesh(new THREE.ConeGeometry(5.6, 2.8, 12), jadeMat), disposables);
    kRoof2.position.set(0, kY + 10.2, pavZ);
    const kFinial = addTracked(towerGroup, new THREE.Mesh(new THREE.ConeGeometry(0.65, 2.8, 10), goldMat), disposables);
    kFinial.position.set(0, kY + 12.6, pavZ);

    // Sacred Ultra Divine Water amphoras & Senzu Bean jars flanking Karin
    for (const side of [-1, 1]) {
      const urn = addTracked(towerGroup, new THREE.Mesh(new THREE.SphereGeometry(0.85, 14, 12), side < 0 ? jadeMat : redLacquerMat), disposables);
      urn.scale.set(1, 1.35, 1);
      urn.position.set(side * 6.8, kY + 1.15, -2.5);
      const urnNeck = addTracked(towerGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.56, 0.55, 12), goldMat), disposables);
      urnNeck.position.set(side * 6.8, kY + 2.2, -2.5);
      // Bonsai planter on outer deck flanks
      const planter = addTracked(towerGroup, new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.25, 0.72, 12), carveMat), disposables);
      planter.position.set(side * 10.8, kY + 0.36, 4.2);
      const moss = addTracked(towerGroup, new THREE.Mesh(new THREE.CylinderGeometry(1.32, 1.32, 0.14, 12), grassMat), disposables);
      moss.position.set(side * 10.8, kY + 0.7, 4.2);
      const bTrunk = addTracked(towerGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 2.4, 8), palmTrunkMat), disposables);
      bTrunk.position.set(side * 10.8, kY + 1.8, 4.2);
      bTrunk.rotation.z = side * -0.18;
      const bCrown = addTracked(towerGroup, new THREE.Mesh(new THREE.SphereGeometry(1.45, 12, 10), grassMat), disposables);
      bCrown.scale.set(1.25, 0.68, 1.15);
      bCrown.position.set(side * 11.1, kY + 3.1, 4.2);
    }

    // Subtle south arrival pad ring for Karin deck
    const kArrivalPad = addTracked(towerGroup, new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.16, 8, 28), jadeMat), disposables);
    kArrivalPad.rotation.x = Math.PI / 2;
    kArrivalPad.position.set(0, kY + 0.06, 10.5);

    // Connecting slender golden needle soaring up from Karin Pavilion into Kami's Lookout
    const upperShaft = addTracked(towerGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.15, 32, 12), goldMat), disposables);
    upperShaft.position.set(0, 58, -9.2);

    // Fluffy multi-layered cloud ring hugging Karin's Sanctuary
    const cloudGeo = new THREE.SphereGeometry(5.2, 10, 8);
    disposables.push(cloudGeo);
    const karinClouds = new THREE.Group();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const puff = new THREE.Mesh(cloudGeo, cloudMat);
      puff.position.set(Math.cos(a) * (kR + 2.5), kY - 4.2 + (i % 3) * 1.1, Math.sin(a) * (kR + 2.5));
      puff.scale.set(1.75, 0.58, 1.35);
      karinClouds.add(puff);
    }
    towerGroup.add(karinClouds);
    animatedProps.push({ obj: karinClouds, spinY: 0.025, baseY: 0, phase: 0 });

    // =========================================================================
    // 2. MAJESTIC SPACIOUS PALACIO DE KAMISAMA (y = KAMI_DECK_HEIGHT = 74.5, radius = 28.5)
    // =========================================================================
    const mY = KAMI_DECK_HEIGHT;
    const mR = KAMI_DECK_RADIUS;

    // Massive floating pearlescent hemisphere underside
    const kamiUnder = addTracked(
      towerGroup,
      new THREE.Mesh(new THREE.SphereGeometry(mR, 36, 18, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5), whitePalaceMat),
      disposables,
    );
    kamiUnder.position.y = mY - 0.1;
    kamiUnder.scale.set(1, 0.52, 1);

    // Stepped underside golden trim ring
    const kamiUnderRing = addTracked(towerGroup, new THREE.Mesh(new THREE.TorusGeometry(mR * 0.72, 0.45, 10, 48), goldMat), disposables);
    kamiUnderRing.rotation.x = Math.PI / 2;
    kamiUnderRing.position.y = mY - 10.2;

    // Huge walkable marble mosaic plaza floor
    const kamiFloor = addTracked(towerGroup, new THREE.Mesh(new THREE.CylinderGeometry(mR, mR - 0.3, 0.45, 64), kamiFloorMat), disposables);
    kamiFloor.position.y = mY - 0.2;
    kamiFloor.receiveShadow = true;

    // Ornate outer golden rim, low white stone parapet balustrade & 16 glowing sky-lantern finials
    const kamiOuterRim = addTracked(towerGroup, new THREE.Mesh(new THREE.TorusGeometry(mR - 0.2, 0.46, 10, 64), goldMat), disposables);
    kamiOuterRim.rotation.x = Math.PI / 2;
    kamiOuterRim.position.y = mY + 0.14;
    const kamiParapet = addTracked(towerGroup, new THREE.Mesh(new THREE.TorusGeometry(mR - 0.9, 0.22, 8, 64), whitePalaceMat), disposables);
    kamiParapet.rotation.x = Math.PI / 2;
    kamiParapet.position.y = mY + 1.05;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const px = Math.cos(a) * (mR - 0.9);
      const pz = Math.sin(a) * (mR - 0.9);
      const post = addTracked(towerGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 1.85, 10), whitePalaceMat), disposables);
      post.position.set(px, mY + 0.92, pz);
      const finial = addTracked(towerGroup, new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), i % 2 === 0 ? lanternGlowMat : goldMat), disposables);
      finial.position.set(px, mY + 2.08, pz);
    }

    // Elevated sacred meditation daises framing Kamisama (west) & Kaiosama (east)
    for (const side of [-1, 1]) {
      const dx = side * 8.2;
      const dz = -3.6;
      const dais = addTracked(towerGroup, new THREE.Mesh(new THREE.CylinderGeometry(3.3, 3.8, 0.36, 24), whitePalaceMat), disposables);
      dais.position.set(dx, mY + 0.18, dz);
      const daisRim = addTracked(towerGroup, new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.14, 8, 32), side < 0 ? goldMat : jadeMat), disposables);
      daisRim.rotation.x = Math.PI / 2;
      daisRim.position.set(dx, mY + 0.36, dz);
      // Flanking tall golden braziers behind each master's dais
      for (const bo of [-1, 1]) {
        const bCol = addTracked(towerGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 2.8, 10), whitePalaceMat), disposables);
        bCol.position.set(dx + bo * 3.1, mY + 1.4, dz - 2.3);
        const bBowl = addTracked(towerGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.28, 0.38, 12), goldMat), disposables);
        bBowl.position.set(dx + bo * 3.1, mY + 2.9, dz - 2.3);
        const bFlame = addTracked(towerGroup, new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), lanternGlowMat), disposables);
        bFlame.position.set(dx + bo * 3.1, mY + 3.38, dz - 2.3);
        animatedProps.push({ obj: bFlame, spinY: 1.8, bobAmp: 0.1, bobSpeed: 3.5, baseY: mY + 3.38, phase: dx + bo });
      }
    }

    // 4 Iconic Lush Palm Tree Gardens around the spacious outer courtyard
    const gardenSpots: Array<[number, number]> = [
      [-16.2, 8.2],
      [16.2, 8.2],
      [-17.4, -10.5],
      [17.4, -10.5],
    ];
    for (const [gx, gz] of gardenSpots) {
      const curb = addTracked(towerGroup, new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.32, 8, 24), whitePalaceMat), disposables);
      curb.rotation.x = Math.PI / 2;
      curb.position.set(gx, mY + 0.28, gz);
      const bed = addTracked(towerGroup, new THREE.Mesh(new THREE.CylinderGeometry(3.3, 3.3, 0.26, 20), grassMat), disposables);
      bed.position.set(gx, mY + 0.15, gz);
      // Graceful curved palm trunk
      const leanX = gx > 0 ? -0.9 : 0.9;
      const pCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(gx, mY + 0.2, gz),
        new THREE.Vector3(gx + leanX * 0.4, mY + 3.2, gz),
        new THREE.Vector3(gx + leanX, mY + 6.4, gz - 0.3),
      ]);
      const trunk = addTracked(towerGroup, new THREE.Mesh(new THREE.TubeGeometry(pCurve, 12, 0.32, 8, false), palmTrunkMat), disposables);
      trunk.castShadow = true;
      const topX = gx + leanX;
      const topY = mY + 6.4;
      const topZ = gz - 0.3;
      for (let f = 0; f < 7; f++) {
        const fa = (f / 7) * Math.PI * 2;
        const frond = addTracked(towerGroup, new THREE.Mesh(new THREE.ConeGeometry(0.9, 4.2, 5), palmLeafMat), disposables);
        frond.scale.set(0.75, 1.0, 0.22);
        frond.position.set(topX + Math.cos(fa) * 1.65, topY + 0.1, topZ + Math.sin(fa) * 1.65);
        frond.rotation.z = -Math.cos(fa) * 1.25;
        frond.rotation.x = Math.sin(fa) * 1.25;
      }
      // Small secondary decorative shrub
      const bush = addTracked(towerGroup, new THREE.Mesh(new THREE.SphereGeometry(1.05, 10, 8), grassMat), disposables);
      bush.scale.set(1.2, 0.65, 1.0);
      bush.position.set(gx - leanX * 1.4, mY + 0.58, gz + 1.2);
    }

    // Grand White Palace Complex set cleanly behind the Habitación del Tiempo entrance (z = -19.5)
    const palZ = -19.5;
    const palBase = addTracked(towerGroup, new THREE.Mesh(new THREE.BoxGeometry(18.5, 5.2, 8.8), whitePalaceMat), disposables);
    palBase.position.set(0, mY + 2.6, palZ);
    palBase.castShadow = true;
    const palRoofBand = addTracked(towerGroup, new THREE.Mesh(new THREE.BoxGeometry(19.2, 0.55, 9.4), goldMat), disposables);
    palRoofBand.position.set(0, mY + 5.25, palZ);
    // Main iconic central dome + tall golden spire
    const kamiDome = addTracked(towerGroup, new THREE.Mesh(new THREE.SphereGeometry(5.6, 26, 16, 0, Math.PI * 2, 0, Math.PI * 0.55), whitePalaceMat), disposables);
    kamiDome.position.set(0, mY + 5.4, palZ);
    const kamiTrim = addTracked(towerGroup, new THREE.Mesh(new THREE.TorusGeometry(5.5, 0.36, 10, 32), goldMat), disposables);
    kamiTrim.rotation.x = Math.PI / 2;
    kamiTrim.position.set(0, mY + 5.55, palZ);
    const kamiSpire = addTracked(towerGroup, new THREE.Mesh(new THREE.ConeGeometry(1.15, 7.6, 12), goldMat), disposables);
    kamiSpire.position.set(0, mY + 13.6, palZ);
    // Flanking palace side domes / minarets
    for (const side of [-1, 1]) {
      const mTower = addTracked(towerGroup, new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.8, 7.8, 16), whitePalaceMat), disposables);
      mTower.position.set(side * 8.2, mY + 3.9, palZ + 1.0);
      const mDome = addTracked(towerGroup, new THREE.Mesh(new THREE.SphereGeometry(2.6, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), whitePalaceMat), disposables);
      mDome.position.set(side * 8.2, mY + 7.7, palZ + 1.0);
      const mSpire = addTracked(towerGroup, new THREE.Mesh(new THREE.ConeGeometry(0.48, 3.4, 8), goldMat), disposables);
      mSpire.position.set(side * 8.2, mY + 11.4, palZ + 1.0);
      const win = addTracked(towerGroup, new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.3, 16), windowBlueMat), disposables);
      win.rotation.x = Math.PI / 2;
      win.position.set(side * 8.2, mY + 4.4, palZ + 3.7);
    }

    // Dual slowly spinning majestic golden halo rings around Kami's Lookout
    const kamiHalo = new THREE.Mesh(new THREE.TorusGeometry(mR + 2.8, 0.32, 8, 64), goldMat);
    kamiHalo.rotation.x = Math.PI / 2;
    kamiHalo.position.y = mY - 0.8;
    towerGroup.add(kamiHalo);
    disposables.push(kamiHalo.geometry);
    animatedProps.push({ obj: kamiHalo, spinZ: 0.14, baseY: mY - 0.8, phase: 0 });

    const kamiHaloOuter = new THREE.Mesh(
      new THREE.TorusGeometry(mR + 5.2, 0.16, 8, 64),
      new THREE.MeshBasicMaterial({ color: '#bae6fd', transparent: true, opacity: 0.6 }),
    );
    kamiHaloOuter.rotation.x = Math.PI / 2;
    kamiHaloOuter.position.y = mY - 2.6;
    towerGroup.add(kamiHaloOuter);
    disposables.push(kamiHaloOuter.geometry, kamiHaloOuter.material as THREE.Material);
    animatedProps.push({ obj: kamiHaloOuter, spinZ: -0.09, baseY: mY - 2.6, phase: 1.4 });

    // South arrival pad medallion showing landing spot on Palacio de Kamisama
    const mArrival = addTracked(towerGroup, new THREE.Mesh(new THREE.TorusGeometry(2.8, 0.18, 8, 32), goldMat), disposables);
    mArrival.rotation.x = Math.PI / 2;
    mArrival.position.set(0, mY + 0.08, 13.5);

    // Grand glowing Habitación del Tiempo entrance archway prominently placed at (0, mY, -12.8)
    const tcGroup = new THREE.Group();
    tcGroup.position.set(0, mY, -12.8);
    const tcPillarL = addTracked(tcGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 4.4, 12), whitePalaceMat), disposables);
    tcPillarL.position.set(-3.2, 2.2, 0);
    const tcPillarR = addTracked(tcGroup, new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 4.4, 12), whitePalaceMat), disposables);
    tcPillarR.position.set(3.2, 2.2, 0);
    const tcArch = addTracked(tcGroup, new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.34, 10, 28, Math.PI), goldMat), disposables);
    tcArch.position.y = 3.2;
    const tcRuneRing = new THREE.Mesh(new THREE.TorusGeometry(2.65, 0.09, 8, 32), jadeMat);
    tcRuneRing.position.set(0, 3.0, 0.12);
    tcGroup.add(tcRuneRing);
    disposables.push(tcRuneRing.geometry);
    animatedProps.push({ obj: tcRuneRing, spinZ: 0.75, baseY: 3.0, phase: 0 });
    const tcDoorMat = new THREE.MeshBasicMaterial({
      color: '#e0f2fe',
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
    });
    const tcPortal = new THREE.Mesh(new THREE.CircleGeometry(2.9, 28, 0, Math.PI), tcDoorMat);
    tcPortal.position.set(0, 2.2, 0.04);
    const tcFill = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 2.25), tcDoorMat);
    tcFill.position.set(0, 1.12, 0.04);
    tcGroup.add(tcPortal, tcFill);
    disposables.push(tcDoorMat, tcPortal.geometry, tcFill.geometry);
    towerGroup.add(tcGroup);

    // Subtle drifting ambient cloud puffs beneath Kami's Lookout
    const kamiClouds = new THREE.Group();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const puff = new THREE.Mesh(cloudGeo, cloudMat);
      puff.position.set(Math.cos(a) * (mR + 4.0), mY - 12.5 + (i % 2) * 2.2, Math.sin(a) * (mR + 4.0));
      puff.scale.set(2.2, 0.65, 1.65);
      kamiClouds.add(puff);
    }
    towerGroup.add(kamiClouds);
    animatedProps.push({ obj: kamiClouds, spinY: -0.018, baseY: 0, phase: 0.5 });

    // Golden arch at ground level indicating the Tower entrance
    const gate = addTracked(towerGroup, new THREE.Mesh(new THREE.TorusGeometry(4.0, 0.35, 8, 24, Math.PI), goldMat), disposables);
    gate.position.set(5.4, 0.2, 3.6);
    gate.rotation.y = Math.PI * 0.22;

    group.add(towerGroup);
    return;
  }

  // ==================== PLANETA NAMEK ====================
  if (subZoneId === 'namek_aldea') {
    // Elevated Grand Elder white citadel with curved stone terrace
    const citadel = new THREE.Group();
    citadel.position.set(-22, gY(-22, -16), -16);
    const whiteMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.42 });
    const tealMat = new THREE.MeshStandardMaterial({ color: '#0d9488', roughness: 0.5 });
    disposables.push(whiteMat, tealMat);
    const plateau = addTracked(citadel, new THREE.Mesh(new THREE.CylinderGeometry(10, 12.5, 4.5, 16), tealMat), disposables);
    plateau.position.y = 2.25;
    const mainDome = addTracked(
      citadel,
      new THREE.Mesh(new THREE.SphereGeometry(5.8, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.58), whiteMat),
      disposables,
    );
    mainDome.position.y = 4.4;
    mainDome.scale.set(1, 1.35, 1);
    for (const [ox, oz] of [[-5.5, 2], [5.5, 2]]) {
      const mini = addTracked(
        citadel,
        new THREE.Mesh(new THREE.SphereGeometry(2.8, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), whiteMat),
        disposables,
      );
      mini.position.set(ox, 4.4, oz);
    }
    group.add(citadel);
    return;
  }

  if (subZoneId === 'namek_isla') {
    // Stepping emerald floating islets across the wide lagoon
    const isletGeo = new THREE.CylinderGeometry(3.2, 4.4, 1.2, 10);
    const isletMat = new THREE.MeshStandardMaterial({ color: '#10b981', roughness: 0.8 });
    const archMat = new THREE.MeshStandardMaterial({ color: '#0f766e', roughness: 0.78 });
    disposables.push(isletGeo, isletMat, archMat);
    for (const [ix, iz, sc] of [[24, 2, 1.15], [32, 10, 0.85], [20, 12, 0.75]]) {
      const isl = new THREE.Mesh(isletGeo, isletMat);
      isl.position.set(ix, 0.4, iz);
      isl.scale.setScalar(sc);
      group.add(isl);
    }
    const seaArch = addTracked(group, new THREE.Mesh(new THREE.TorusGeometry(9.5, 1.4, 8, 22, Math.PI), archMat), disposables);
    seaArch.position.set(-20, 0.5, -18);
    seaArch.rotation.y = 0.5;
    return;
  }

  if (subZoneId === 'namek_canon') {
    // Towering teal canyon spires + glowing Dragon Ball crystal monoliths
    const spireGeo = new THREE.ConeGeometry(4.2, 22, 6);
    const spireMat = new THREE.MeshStandardMaterial({ color: '#0f766e', roughness: 0.82 });
    const crystalGeo = new THREE.OctahedronGeometry(1.4, 0);
    const crystalMat = new THREE.MeshStandardMaterial({
      color: '#34d399',
      emissive: '#10b981',
      emissiveIntensity: 0.85,
      roughness: 0.18,
    });
    disposables.push(spireGeo, spireMat, crystalGeo, crystalMat);
    for (let i = 0; i < 6; i++) {
      const sx = (i % 2 === 0 ? -1 : 1) * (18 + (i % 3) * 4);
      const sz = -34 + i * 11;
      const sp = new THREE.Mesh(spireGeo, spireMat);
      sp.position.set(sx, gY(sx, sz) + 9, sz);
      sp.scale.set(1, 0.85 + (i % 3) * 0.25, 0.9);
      group.add(sp);
    }
    for (let i = 0; i < 4; i++) {
      const cx = (i % 2 === 0 ? -12 : 12);
      const cz = -28 + i * 16;
      const cry = new THREE.Mesh(crystalGeo, crystalMat);
      cry.position.set(cx, gY(cx, cz) + 3.4, cz);
      cry.scale.set(1, 2.1, 1);
      group.add(cry);
      animatedProps.push({ obj: cry, spinY: 0.7, bobAmp: 0.45, bobSpeed: 1.8, baseY: cry.position.y, phase: i });
    }
    return;
  }

  if (subZoneId === 'namek_crater') {
    // Scorched crater rim, crashed Frieza pod & glowing purple magma fissures
    const rimGeo = new THREE.TorusGeometry(24, 2.6, 10, 32);
    const rimMat = new THREE.MeshStandardMaterial({ color: '#1e1b4b', roughness: 0.94 });
    const fissureGeo = new THREE.RingGeometry(8, 22, 24);
    const fissureMat = new THREE.MeshBasicMaterial({
      color: '#a855f7',
      transparent: true,
      opacity: 0.26,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    disposables.push(rimGeo, rimMat, fissureGeo, fissureMat);
    const rim = new THREE.Mesh(rimGeo, rimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(0, 0.4, -18);
    const fiss = new THREE.Mesh(fissureGeo, fissureMat);
    fiss.rotation.x = -Math.PI / 2;
    fiss.position.set(0, 0.08, -18);
    group.add(rim, fiss);

    // Crashed imperial hover-ring wreck
    const wreck = new THREE.Group();
    wreck.position.set(-20, gY(-20, -24), -24);
    wreck.rotation.z = 0.28;
    const wHull = addTracked(
      wreck,
      new THREE.Mesh(
        new THREE.CylinderGeometry(3.2, 4.4, 2.5, 16),
        new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.35, metalness: 0.55 }),
      ),
      disposables,
    );
    wHull.position.y = 1.2;
    const wCore = addTracked(
      wreck,
      new THREE.Mesh(
        new THREE.SphereGeometry(2.1, 14, 10),
        new THREE.MeshStandardMaterial({ color: '#7e22ce', emissive: '#9333ea', emissiveIntensity: 0.75 }),
      ),
      disposables,
    );
    wCore.position.y = 2.6;
    group.add(wreck);
    return;
  }

  // ==================== YARDRAT Y ESPACIO ====================
  if (subZoneId === 'yardrat_templo') {
    // Multi-tiered golden lotus sanctuary temple
    const temple = new THREE.Group();
    temple.position.set(-20, gY(-20, -18), -18);
    const goldMat = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.35, metalness: 0.65 });
    const purpMat = new THREE.MeshStandardMaterial({ color: '#581c87', roughness: 0.52 });
    disposables.push(goldMat, purpMat);
    for (let t = 0; t < 3; t++) {
      const r = 8 - t * 2.1;
      const tier = addTracked(temple, new THREE.Mesh(new THREE.CylinderGeometry(r, r + 0.6, 2.2, 12), purpMat), disposables);
      tier.position.y = 1.1 + t * 2.8;
      const ring = addTracked(temple, new THREE.Mesh(new THREE.TorusGeometry(r, 0.25, 8, 24), goldMat), disposables);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 2.25 + t * 2.8;
    }
    const spire = addTracked(temple, new THREE.Mesh(new THREE.ConeGeometry(2.2, 6.5, 10), goldMat), disposables);
    spire.position.y = 12.2;
    group.add(temple);
    return;
  }

  if (subZoneId === 'yardrat_oraculo') {
    // Uranai Baba's mystical floating crystal orb pavilion right around her position
    const ubX = URANAI_BABA_POS.x;
    const ubZ = URANAI_BABA_POS.z;
    const pav = new THREE.Group();
    pav.position.set(ubX, gY(ubX, ubZ), ubZ);
    const velvetMat = new THREE.MeshStandardMaterial({ color: '#6d28d9', roughness: 0.45 });
    const goldMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.25, metalness: 0.78 });
    const orbMat = new THREE.MeshStandardMaterial({
      color: '#f0abfc',
      emissive: '#d946ef',
      emissiveIntensity: 1.1,
      transparent: true,
      opacity: 0.88,
      roughness: 0.08,
    });
    disposables.push(velvetMat, goldMat, orbMat);

    const rug = addTracked(pav, new THREE.Mesh(new THREE.CylinderGeometry(6.8, 7.2, 0.22, 24), velvetMat), disposables);
    rug.position.y = 0.11;
    const rim = addTracked(pav, new THREE.Mesh(new THREE.TorusGeometry(6.8, 0.2, 8, 32), goldMat), disposables);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.25;

    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const col = addTracked(pav, new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 6.2, 8), goldMat), disposables);
      col.position.set(Math.cos(a) * 5.6, 3.1, Math.sin(a) * 5.6);
    }
    const floatingOrb = new THREE.Mesh(new THREE.SphereGeometry(1.45, 20, 14), orbMat);
    floatingOrb.position.set(0, 7.4, 0);
    pav.add(floatingOrb);
    disposables.push(floatingOrb.geometry);
    const orbHalo = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.12, 8, 28), goldMat);
    orbHalo.position.set(0, 7.4, 0);
    pav.add(orbHalo);
    disposables.push(orbHalo.geometry);
    animatedProps.push(
      { obj: floatingOrb, bobAmp: 0.5, bobSpeed: 2.0, baseY: 7.4, phase: 0 },
      { obj: orbHalo, spinY: 0.9, spinZ: 0.5, baseY: 7.4, phase: 1.2 },
    );
    group.add(pav);
    return;
  }

  if (subZoneId === 'nave_espacial') {
    // Imperial metallic hangar ribs & plasma core conduits
    const hullMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.38, metalness: 0.72 });
    const glowMat = new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.72 });
    disposables.push(hullMat, glowMat);
    for (let z = -34; z <= 14; z += 16) {
      const arch = new THREE.Mesh(new THREE.TorusGeometry(19, 1.15, 8, 24, Math.PI), hullMat);
      arch.position.set(0, 0, z);
      group.add(arch);
      disposables.push(arch.geometry);
      const strip = new THREE.Mesh(new THREE.TorusGeometry(17.9, 0.18, 6, 24, Math.PI), glowMat);
      strip.position.set(0, 0, z);
      group.add(strip);
      disposables.push(strip.geometry);
    }
    return;
  }

  if (subZoneId === 'cinturon_asteroides') {
    // Floating asteroids orbiting overhead in the orange wasteland sky
    const astGeo = new THREE.DodecahedronGeometry(1, 0);
    const astMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.92 });
    disposables.push(astGeo, astMat);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const dist = 22 + (i % 3) * 14;
      const y = 14 + (i % 4) * 6.5;
      const sc = 2.2 + (i % 3) * 1.4;
      const rock = new THREE.Mesh(astGeo, astMat);
      rock.position.set(Math.cos(a) * dist, y, Math.sin(a) * dist);
      rock.scale.set(sc, sc * 0.72, sc * 0.9);
      group.add(rock);
      animatedProps.push({
        obj: rock,
        spinY: 0.25 + (i % 3) * 0.1,
        bobAmp: 0.9,
        bobSpeed: 0.9 + (i % 2) * 0.3,
        baseY: y,
        phase: i,
      });
    }
    return;
  }

  // ==================== REINO DIVINO ====================
  if (subZoneId === 'planeta_kaiosama') {
    // Iconic King Kai small blue domed house + glowing Snake Way arch north
    const house = new THREE.Group();
    house.position.set(-22, gY(-22, -14), -14);
    const wall = addTracked(
      house,
      new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.6, 2.8, 16), new THREE.MeshStandardMaterial({ color: '#e0f2fe', roughness: 0.5 })),
      disposables,
    );
    wall.position.y = 1.4;
    const roof = addTracked(
      house,
      new THREE.Mesh(new THREE.SphereGeometry(3.75, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.4 })),
      disposables,
    );
    roof.position.y = 2.75;
    group.add(house);

    // Golden Snake Way winding glow road leading south
    const snakeGeo = new THREE.PlaneGeometry(4.8, 36);
    const snakeMat = new THREE.MeshBasicMaterial({
      color: '#fde047',
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
    });
    const snake = new THREE.Mesh(snakeGeo, snakeMat);
    snake.rotation.x = -Math.PI / 2;
    snake.position.set(0, 0.14, 30);
    group.add(snake);
    disposables.push(snakeGeo, snakeMat);
    return;
  }

  if (subZoneId === 'santuario_supremo') {
    // Shattered leaning city skyscrapers (Future Trunks ruined avenue)
    const bldgMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.72, metalness: 0.35 });
    const winMat = new THREE.MeshBasicMaterial({ color: '#f43f5e', transparent: true, opacity: 0.42 });
    disposables.push(bldgMat, winMat);
    const specs: Array<[number, number, number, number]> = [
      [-24, -18, 22, 0.14],
      [25, -22, 26, -0.18],
      [-26, 10, 16, -0.1],
      [26, 14, 18, 0.12],
    ];
    for (const [bx, bz, bh, tilt] of specs) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(7.2, bh, 6.2), bldgMat);
      b.position.set(bx, gY(bx, bz) + bh * 0.45, bz);
      b.rotation.z = tilt;
      group.add(b);
      disposables.push(b.geometry);
      const glow = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.9, 6.4), winMat);
      glow.position.set(bx, gY(bx, bz) + bh * 0.65, bz);
      glow.rotation.z = tilt;
      group.add(glow);
      disposables.push(glow.geometry);
    }
    return;
  }

  if (subZoneId === 'torre_tiempo') {
    // Monumental hourglass Time Tower with spinning golden clock rings
    const tt = new THREE.Group();
    tt.position.set(-22, gY(-22, -22), -22);
    const darkMat = new THREE.MeshStandardMaterial({ color: '#312e81', roughness: 0.38, metalness: 0.58 });
    const goldMat = new THREE.MeshStandardMaterial({
      color: '#facc15',
      emissive: '#b45309',
      emissiveIntensity: 0.35,
      roughness: 0.2,
      metalness: 0.82,
    });
    const shardMat = new THREE.MeshStandardMaterial({
      color: '#fb7185',
      emissive: '#e11d48',
      emissiveIntensity: 0.9,
      roughness: 0.12,
    });
    disposables.push(darkMat, goldMat, shardMat);
    const bottom = addTracked(tt, new THREE.Mesh(new THREE.ConeGeometry(5.5, 11, 10), darkMat), disposables);
    bottom.position.y = 5.5;
    const top = addTracked(tt, new THREE.Mesh(new THREE.ConeGeometry(5.5, 11, 10), darkMat), disposables);
    top.position.y = 18.5;
    top.rotation.x = Math.PI;
    const clock1 = new THREE.Mesh(new THREE.TorusGeometry(8.2, 0.38, 10, 40), goldMat);
    clock1.position.y = 12;
    const clock2 = new THREE.Mesh(new THREE.TorusGeometry(10.6, 0.24, 8, 40), goldMat);
    clock2.position.y = 12;
    clock2.rotation.x = Math.PI / 3;
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(2.2, 0), shardMat);
    core.position.y = 12;
    tt.add(clock1, clock2, core);
    disposables.push(clock1.geometry, clock2.geometry, core.geometry);
    animatedProps.push(
      { obj: clock1, spinZ: 0.45, baseY: 12, phase: 0 },
      { obj: clock2, spinY: -0.35, spinZ: 0.25, baseY: 12, phase: 1 },
      { obj: core, spinY: 1.1, bobAmp: 0.65, bobSpeed: 2.2, baseY: 12, phase: 0.5 },
    );
    group.add(tt);
    return;
  }

  if (subZoneId === 'arena_dimensional') {
    // Sacred white-and-gold marble colonnade of the Supreme Kai realm
    const whiteMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.35, metalness: 0.12 });
    const goldMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.24, metalness: 0.78 });
    disposables.push(whiteMat, goldMat);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.3, 13, 12), whiteMat);
      col.position.set(Math.cos(a) * 28, gY(Math.cos(a) * 28, Math.sin(a) * 28) + 6.5, Math.sin(a) * 28);
      group.add(col);
      disposables.push(col.geometry);
      const cap = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.2, 8, 16), goldMat);
      cap.rotation.x = Math.PI / 2;
      cap.position.set(col.position.x, col.position.y + 6.5, col.position.z);
      group.add(cap);
      disposables.push(cap.geometry);
    }
    return;
  }

  if (subZoneId === 'trono_divino') {
    // Beerus floating inverted pyramid temple with huge rotating magenta Destruction rings
    const temple = new THREE.Group();
    temple.position.set(-20, gY(-20, -24), -24);
    const obsMat = new THREE.MeshStandardMaterial({ color: '#1e1b4b', roughness: 0.28, metalness: 0.68 });
    const magMat = new THREE.MeshStandardMaterial({
      color: '#e879f9',
      emissive: '#c026d3',
      emissiveIntensity: 0.95,
      roughness: 0.18,
    });
    const goldMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.22, metalness: 0.85 });
    disposables.push(obsMat, magMat, goldMat);

    const pyramid = new THREE.Mesh(new THREE.ConeGeometry(9.5, 16, 4), obsMat);
    pyramid.rotation.x = Math.PI;
    pyramid.position.y = 18;
    temple.add(pyramid);
    disposables.push(pyramid.geometry);

    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(13.5, 0.35, 10, 48), magMat);
    ring1.rotation.x = Math.PI / 2;
    ring1.position.y = 15;
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(10.2, 0.26, 8, 40), goldMat);
    ring2.position.y = 21;
    ring2.rotation.x = Math.PI * 0.35;
    temple.add(ring1, ring2);
    disposables.push(ring1.geometry, ring2.geometry);
    animatedProps.push(
      { obj: pyramid, spinY: 0.16, bobAmp: 0.8, bobSpeed: 0.9, baseY: 18, phase: 0 },
      { obj: ring1, spinZ: 0.38, baseY: 15, phase: 0.4 },
      { obj: ring2, spinY: -0.42, baseY: 21, phase: 1.1 },
    );
    group.add(temple);
  }
}
