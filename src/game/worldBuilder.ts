import * as THREE from 'three';
import { getGroundHeight } from '../shared/gameConfig.ts';
import type { ZoneConfig } from '../shared/types.ts';
import { createTerrainTexture } from './textures.ts';

export interface BuiltWorld {
  group: THREE.Group;
  disposables: Array<{ dispose: () => void }>;
}

/**
 * Generates an atmospheric outdoor zone world with terrain, gradient sky dome,
 * natural perimeter cliff formations, instanced stylized trees, and landmarks.
 */
export function buildZoneWorld(zone: ZoneConfig, anisotropy: number): BuiltWorld {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  // 1. Gradient Sky Dome
  const skyGeo = new THREE.SphereGeometry(280, 24, 16);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(zone.skyTop) },
      horizonColor: { value: new THREE.Color(zone.skyHorizon) },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 horizonColor;
      varying vec3 vWorldPos;
      void main() {
        float h = clamp(normalize(vWorldPos).y * 1.35 + 0.08, 0.0, 1.0);
        vec3 col = mix(horizonColor, topColor, pow(h, 0.72));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  group.add(skyDome);
  disposables.push(skyGeo, skyMat);

  // 2. Sculpted Terrain Mesh extending past playable zone
  const size = 260;
  const segs = 64;
  const terrainGeo = new THREE.PlaneGeometry(size, size, segs, segs);
  terrainGeo.rotateX(-Math.PI / 2);
  const pos = terrainGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = getGroundHeight(x, z, zone.id);
    pos.setY(i, y);
  }
  terrainGeo.computeVertexNormals();

  const terrainTex = createTerrainTexture(zone.groundPrimary, zone.groundSecondary, anisotropy);
  const terrainMat = new THREE.MeshStandardMaterial({
    map: terrainTex,
    roughness: 0.92,
    metalness: 0.02,
  });
  const terrain = new THREE.Mesh(terrainGeo, terrainMat);
  terrain.receiveShadow = true;
  group.add(terrain);
  disposables.push(terrainGeo, terrainMat, terrainTex);

  // 3. Natural Perimeter Cliff Ring (prevents artificial box walls)
  const cliffCount = 34;
  const cliffGeo = new THREE.DodecahedronGeometry(1, 0);
  const cliffMat = new THREE.MeshStandardMaterial({
    color:
      zone.id === 'excursion_dimensional'
        ? '#3b0764'
        : zone.id === 'cuartel_patrulla_roja'
          ? '#3f1d24'
          : zone.id === 'planeta_namek'
            ? '#0f766e'
            : zone.id === 'planeta_yardrat'
              ? '#5b21b6'
              : zone.id === 'yermo_guerreros'
                ? '#7c2d12'
                : zone.id === 'planeta_kaio'
                  ? '#0284c7'
                  : zone.id === 'mundo_androide'
                    ? '#334155'
                    : zone.id === 'reino_supremo'
                      ? '#ca8a04'
                      : zone.id === 'planeta_bills'
                        ? '#4c1d95'
                        : '#64748b',
    roughness: 0.9,
    metalness: 0.05,
  });
  const cliffs = new THREE.InstancedMesh(cliffGeo, cliffMat, cliffCount);
  cliffs.castShadow = false;
  cliffs.receiveShadow = true;
  const dummy = new THREE.Object3D();
  const baseCliffColor = new THREE.Color(cliffMat.color.getHex());
  for (let i = 0; i < cliffCount; i++) {
    const angle = (i / cliffCount) * Math.PI * 2;
    const dist = zone.radius + 7 + (i % 3) * 5;
    const sx = 9 + Math.sin(i * 1.7) * 4;
    const sy = 10 + ((i * 7) % 12);
    const sz = 9 + Math.cos(i * 2.1) * 3;
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist;
    dummy.position.set(x, getGroundHeight(x, z, zone.id) + sy * 0.35, z);
    dummy.rotation.set(0.1 * (i % 3), angle + i, 0.08 * ((i % 2) - 0.5));
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    cliffs.setMatrixAt(i, dummy.matrix);
    cliffs.setColorAt(
      i,
      baseCliffColor.clone().multiplyScalar(0.86 + ((i * 13) % 10) * 0.025),
    );
  }
  cliffs.computeBoundingSphere();
  group.add(cliffs);
  disposables.push(cliffGeo, cliffMat);

  // 4. Instanced Stylized Trees (Ajissa for Namek, Pines/Palms for Earth/Mountain)
  if (zone.treeStyle !== 'wasteland') {
    const treeCount = 28;
    const trunkGeo = new THREE.CylinderGeometry(0.28, 0.44, 4.2, 7);
    const trunkMat = new THREE.MeshStandardMaterial({
      color: zone.treeStyle === 'namek' ? '#cbd5e1' : zone.treeStyle === 'yardrat' ? '#a16207' : '#713f12',
      roughness: 0.88,
    });
    const canopyGeo =
      zone.treeStyle === 'namek' || zone.treeStyle === 'yardrat'
        ? new THREE.SphereGeometry(1.9, 10, 8)
        : new THREE.ConeGeometry(2.1, 4.8, 7);
    const canopyMat = new THREE.MeshStandardMaterial({
      color:
        zone.treeStyle === 'namek'
          ? '#0d9488'
          : zone.treeStyle === 'yardrat'
            ? '#eab308'
            : zone.treeStyle === 'mountain'
              ? '#365314'
              : '#16a34a',
      roughness: 0.78,
    });
    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
    const canopies = new THREE.InstancedMesh(canopyGeo, canopyMat, treeCount);
    trunks.castShadow = true;
    canopies.castShadow = true;
    const baseLeaf = new THREE.Color(canopyMat.color.getHex());

    let placed = 0;
    for (let i = 0; i < 60 && placed < treeCount; i++) {
      const ang = i * 2.39996;
      const rad = 24 + ((i * 17) % (zone.radius - 28));
      const x = Math.cos(ang) * rad;
      const z = Math.sin(ang) * rad;
      // Keep north/south portal paths wide open
      if (Math.abs(x) < 10) continue;
      const gy = getGroundHeight(x, z, zone.id);
      const s = 0.82 + (i % 5) * 0.1;

      dummy.position.set(x, gy + 2.1 * s, z);
      dummy.rotation.set(0, ang, 0);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      trunks.setMatrixAt(placed, dummy.matrix);

      dummy.position.set(x, gy + (zone.treeStyle === 'namek' ? 4.8 : 5.4) * s, z);
      dummy.updateMatrix();
      canopies.setMatrixAt(placed, dummy.matrix);
      canopies.setColorAt(
        placed,
        baseLeaf.clone().multiplyScalar(0.88 + ((i * 7) % 10) * 0.03),
      );
      placed += 1;
    }
    trunks.count = placed;
    canopies.count = placed;
    trunks.computeBoundingSphere();
    canopies.computeBoundingSphere();
    group.add(trunks, canopies);
    disposables.push(trunkGeo, trunkMat, canopyGeo, canopyMat);
  } else if (zone.id === 'cuartel_patrulla_roja') {
    // Red Ribbon armored steel bunkers & blast columns with crimson bands
    const steelGeo = new THREE.BoxGeometry(2.6, 8.8, 2.6);
    const steelMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.42, metalness: 0.65 });
    const bandGeo = new THREE.BoxGeometry(2.85, 0.75, 2.85);
    const bandMat = new THREE.MeshStandardMaterial({
      color: '#dc2626',
      emissive: '#991b1b',
      emissiveIntensity: 0.55,
      roughness: 0.3,
      metalness: 0.35,
    });
    const cols = new THREE.InstancedMesh(steelGeo, steelMat, 12);
    const bands = new THREE.InstancedMesh(bandGeo, bandMat, 12);
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      const x = Math.cos(ang) * 35;
      const z = Math.sin(ang) * 35;
      dummy.position.set(x, 4.4, z);
      dummy.rotation.set(0, -ang, 0);
      dummy.scale.set(1, 0.8 + (i % 3) * 0.25, 1);
      dummy.updateMatrix();
      cols.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, 5.2 + (i % 3) * 0.8, z);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      bands.setMatrixAt(i, dummy.matrix);
    }
    cols.computeBoundingSphere();
    bands.computeBoundingSphere();
    group.add(cols, bands);
    disposables.push(steelGeo, steelMat, bandGeo, bandMat);
  } else {
    // Wasteland Tournament Pillars
    const pGeo = new THREE.CylinderGeometry(1.1, 1.4, 8.5, 8);
    const pMat = new THREE.MeshStandardMaterial({ color: '#9a3412', roughness: 0.86 });
    const pillars = new THREE.InstancedMesh(pGeo, pMat, 12);
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      const x = Math.cos(ang) * 34;
      const z = Math.sin(ang) * 34;
      dummy.position.set(x, getGroundHeight(x, z, zone.id) + 4.2, z);
      dummy.scale.set(1, 0.7 + (i % 3) * 0.35, 1);
      dummy.updateMatrix();
      pillars.setMatrixAt(i, dummy.matrix);
    }
    pillars.computeBoundingSphere();
    group.add(pillars);
    disposables.push(pGeo, pMat);
  }

  // 5. Iconic Village / Landmark House beside NPC
  const landmark = new THREE.Group();
  const lx = zone.npc.position.x - 5.5;
  const lz = zone.npc.position.z - 2.5;
  const ly = getGroundHeight(lx, lz, zone.id);
  landmark.position.set(lx, ly, lz);

  if (zone.id === 'pueblo_aru' || zone.id === 'montana_paozu') {
    const houseBase = new THREE.Mesh(
      new THREE.CylinderGeometry(3.1, 3.2, 3.4, 14),
      new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.75 }),
    );
    houseBase.position.y = 1.7;
    houseBase.castShadow = true;
    const roof = new THREE.Mesh(
      new THREE.SphereGeometry(3.45, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
      new THREE.MeshStandardMaterial({ color: '#ea580c', roughness: 0.52 }),
    );
    roof.position.y = 3.2;
    roof.castShadow = true;
    landmark.add(houseBase, roof);
  } else if (zone.id === 'planeta_namek') {
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(3.8, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
      new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.45 }),
    );
    dome.scale.set(1, 1.25, 1);
    dome.castShadow = true;
    landmark.add(dome);
  } else if (zone.id === 'cuartel_patrulla_roja') {
    // Red Ribbon armored HQ bunker facade directly north
    const hqBase = new THREE.Mesh(
      new THREE.BoxGeometry(24, 11, 8),
      new THREE.MeshStandardMaterial({ color: '#27272a', roughness: 0.45, metalness: 0.62 }),
    );
    hqBase.position.set(-lx, 5.5, -36 - lz);
    const hqTrim = new THREE.Mesh(
      new THREE.BoxGeometry(24.6, 1.4, 8.4),
      new THREE.MeshStandardMaterial({
        color: '#dc2626',
        emissive: '#991b1b',
        emissiveIntensity: 0.45,
        roughness: 0.32,
        metalness: 0.4,
      }),
    );
    hqTrim.position.set(-lx, 9.2, -36 - lz);
    const rrBadge = new THREE.Mesh(
      new THREE.CylinderGeometry(2.6, 2.6, 0.6, 20),
      new THREE.MeshStandardMaterial({
        color: '#ef4444',
        emissive: '#b91c1c',
        emissiveIntensity: 0.55,
        roughness: 0.28,
        metalness: 0.35,
      }),
    );
    rrBadge.rotation.x = Math.PI / 2;
    rrBadge.position.set(-lx, 6.2, -31.8 - lz);
    const rrRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.65, 0.22, 8, 24),
      new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.25, metalness: 0.78 }),
    );
    rrRing.position.set(-lx, 6.2, -31.5 - lz);
    const blastDoor = new THREE.Mesh(
      new THREE.BoxGeometry(7.2, 5.2, 0.7),
      new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.35, metalness: 0.8 }),
    );
    blastDoor.position.set(-lx, 2.6, -31.9 - lz);
    landmark.add(hqBase, hqTrim, rrBadge, rrRing, blastDoor);
  } else {
    // Martial Arts Tournament Ring platform centered on arena
    const ring = new THREE.Mesh(
      new THREE.CylinderGeometry(16, 17, 0.45, 32),
      new THREE.MeshStandardMaterial({ color: '#d6d3d1', roughness: 0.8 }),
    );
    ring.position.set(-lx, 0.12, -lz);
    ring.receiveShadow = true;
    landmark.add(ring);
  }
  group.add(landmark);

  // 6. Central Training Stone Path toward North Portal
  const pathGeo = new THREE.PlaneGeometry(5.8, 56);
  const pathMat = new THREE.MeshStandardMaterial({
    color: zone.groundSecondary,
    roughness: 0.96,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const pathMesh = new THREE.Mesh(pathGeo, pathMat);
  pathMesh.rotation.x = -Math.PI / 2;
  pathMesh.position.set(0, 0.06, -24);
  pathMesh.receiveShadow = true;
  group.add(pathMesh);
  disposables.push(pathGeo, pathMat);

  // 7. Scenic Water Pond (Earth & Namek) or Dimensional Arena Ring (Excursión)
  if (zone.id === 'excursion_dimensional') {
    const outerRingGeo = new THREE.RingGeometry(zone.radius - 4.2, zone.radius - 2.6, 48);
    const outerRingMat = new THREE.MeshBasicMaterial({
      color: '#a855f7',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.72,
    });
    const outerRing = new THREE.Mesh(outerRingGeo, outerRingMat);
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.y = 0.08;
    group.add(outerRing);
    disposables.push(outerRingGeo, outerRingMat);

    const innerRingGeo = new THREE.RingGeometry(11.6, 12.6, 40);
    const innerRingMat = new THREE.MeshBasicMaterial({
      color: '#facc15',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.55,
    });
    const innerRing = new THREE.Mesh(innerRingGeo, innerRingMat);
    innerRing.rotation.x = -Math.PI / 2;
    innerRing.position.y = 0.09;
    group.add(innerRing);
    disposables.push(innerRingGeo, innerRingMat);

    const pillarGeo = new THREE.OctahedronGeometry(1.6, 0);
    const pillarMat = new THREE.MeshStandardMaterial({
      color: '#7c3aed',
      emissive: '#c084fc',
      emissiveIntensity: 0.9,
      roughness: 0.2,
      metalness: 0.65,
    });
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const dist = zone.radius - 6;
      const spire = new THREE.Mesh(pillarGeo, pillarMat);
      spire.scale.set(1.1, 4.4, 1.1);
      spire.position.set(Math.cos(ang) * dist, 5.2, Math.sin(ang) * dist);
      group.add(spire);
    }
    disposables.push(pillarGeo, pillarMat);
  } else if (zone.id === 'cuartel_patrulla_roja') {
    const outerRingGeo = new THREE.RingGeometry(zone.radius - 4.4, zone.radius - 2.6, 48);
    const outerRingMat = new THREE.MeshBasicMaterial({
      color: '#ef4444',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.76,
    });
    const outerRing = new THREE.Mesh(outerRingGeo, outerRingMat);
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.y = 0.08;
    group.add(outerRing);
    disposables.push(outerRingGeo, outerRingMat);

    const innerRingGeo = new THREE.RingGeometry(11.4, 12.6, 40);
    const innerRingMat = new THREE.MeshBasicMaterial({
      color: '#facc15',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.62,
    });
    const innerRing = new THREE.Mesh(innerRingGeo, innerRingMat);
    innerRing.rotation.x = -Math.PI / 2;
    innerRing.position.y = 0.09;
    group.add(innerRing);
    disposables.push(innerRingGeo, innerRingMat);

    // Metallic concrete battle deck slabs
    const deckGeo = new THREE.CylinderGeometry(18, 18.8, 0.2, 24);
    const deckMat = new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.52, metalness: 0.58 });
    const deck = new THREE.Mesh(deckGeo, deckMat);
    deck.position.set(0, 0.02, -4);
    deck.receiveShadow = true;
    group.add(deck);
    disposables.push(deckGeo, deckMat);

    // Watchtower warning beacons
    const beaconGeo = new THREE.SphereGeometry(0.95, 12, 10);
    const beaconMat = new THREE.MeshStandardMaterial({
      color: '#ef4444',
      emissive: '#ef4444',
      emissiveIntensity: 1.4,
      roughness: 0.2,
    });
    const crateGeo = new THREE.BoxGeometry(3.2, 2.2, 2.4);
    const crateMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.55, metalness: 0.45 });
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + 0.25;
      const dist = zone.radius - 7;
      const bx = Math.cos(ang) * dist;
      const bz = Math.sin(ang) * dist;
      const beacon = new THREE.Mesh(beaconGeo, beaconMat);
      beacon.position.set(bx, 9.6, bz);
      group.add(beacon);

      const crate = new THREE.Mesh(crateGeo, crateMat);
      crate.position.set(Math.cos(ang) * (dist - 4.5), 1.1, Math.sin(ang) * (dist - 4.5));
      crate.rotation.y = ang;
      crate.castShadow = true;
      group.add(crate);
    }
    disposables.push(beaconGeo, beaconMat, crateGeo, crateMat);
  } else if (zone.id !== 'yermo_guerreros') {
    const pondGeo = new THREE.CircleGeometry(11, 24);
    const pondMat = new THREE.MeshPhysicalMaterial({
      color: zone.waterColor,
      roughness: 0.12,
      metalness: 0.1,
      clearcoat: 0.9,
      transparent: true,
      opacity: 0.84,
    });
    const pond = new THREE.Mesh(pondGeo, pondMat);
    pond.rotation.x = -Math.PI / 2;
    pond.position.set(28, 0.1, 18);
    group.add(pond);
    disposables.push(pondGeo, pondMat);
  }

  // 8. Capsule Spaceship (Fase 7: Viaje entre Planetas)
  const shipPos = zone.spaceshipPos;
  const shipY = getGroundHeight(shipPos.x, shipPos.z, zone.id);
  const ship = new THREE.Group();
  ship.position.set(shipPos.x, shipY, shipPos.z);

  const shipPadGeo = new THREE.CylinderGeometry(3.8, 4.2, 0.3, 24);
  const shipPadMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.55, metalness: 0.45 });
  const shipPad = new THREE.Mesh(shipPadGeo, shipPadMat);
  shipPad.position.y = 0.15;
  shipPad.receiveShadow = true;

  const hullGeo = new THREE.SphereGeometry(2.5, 20, 14);
  const hullMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.25, metalness: 0.6 });
  const hull = new THREE.Mesh(hullGeo, hullMat);
  hull.scale.set(1, 0.88, 1);
  hull.position.y = 2.25;
  hull.castShadow = true;

  const glassGeo = new THREE.SphereGeometry(1.2, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5);
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    emissive: '#0284c7',
    emissiveIntensity: 0.45,
    roughness: 0.1,
    metalness: 0.8,
  });
  const glass = new THREE.Mesh(glassGeo, glassMat);
  glass.position.set(0, 2.75, 1.55);
  glass.rotation.x = Math.PI * 0.42;

  const ringGeo = new THREE.TorusGeometry(3.6, 0.14, 10, 32);
  const ringMat = new THREE.MeshBasicMaterial({ color: '#38bdf8' });
  const shipRing = new THREE.Mesh(ringGeo, ringMat);
  shipRing.rotation.x = Math.PI / 2;
  shipRing.position.y = 0.36;

  ship.add(shipPad, hull, glass, shipRing);
  group.add(ship);
  disposables.push(shipPadGeo, shipPadMat, hullGeo, hullMat, glassGeo, glassMat, ringGeo, ringMat);

  // 9. Altar de Invocación de Shenlong (Fase 7)
  if (zone.altarPos) {
    const ap = zone.altarPos;
    const ay = getGroundHeight(ap.x, ap.z, zone.id);
    const altar = new THREE.Group();
    altar.position.set(ap.x, ay, ap.z);

    const baseGeo = new THREE.CylinderGeometry(3.2, 3.6, 0.65, 8);
    const baseMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.68, metalness: 0.2 });
    const base = new THREE.Mesh(baseGeo, baseMat);
    base.position.y = 0.32;
    base.receiveShadow = true;
    altar.add(base);

    const runeGeo = new THREE.TorusGeometry(2.6, 0.1, 8, 28);
    const runeMat = new THREE.MeshBasicMaterial({ color: '#10b981' });
    const rune = new THREE.Mesh(runeGeo, runeMat);
    rune.rotation.x = Math.PI / 2;
    rune.position.y = 0.68;
    altar.add(rune);

    // 7 golden orb sockets in a circle
    const socketGeo = new THREE.SphereGeometry(0.28, 10, 8);
    const socketMat = new THREE.MeshStandardMaterial({
      color: '#f59e0b',
      emissive: '#fbbf24',
      emissiveIntensity: 0.55,
      roughness: 0.2,
    });
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const orb = new THREE.Mesh(socketGeo, socketMat);
      orb.position.set(Math.cos(a) * 1.9, 0.9, Math.sin(a) * 1.9);
      altar.add(orb);
    }

    group.add(altar);
    disposables.push(baseGeo, baseMat, runeGeo, runeMat, socketGeo, socketMat);
  }

  return { group, disposables };
}
