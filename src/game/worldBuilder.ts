import * as THREE from 'three';
import { getGroundHeight } from '../shared/gameConfig.ts';
import type { ZoneConfig } from '../shared/types.ts';
import { createTerrainTexture, getContactShadowTexture } from './textures.ts';
import {
  AREA_THEME_OVERRIDES,
  buildAreaLandmarks,
  type AnimatedWorldProp,
} from './areaLandmarks.ts';

export interface BuiltWorld {
  group: THREE.Group;
  disposables: Array<{ dispose: () => void }>;
  animatedProps: AnimatedWorldProp[];
}

/**
 * Generates an atmospheric outdoor zone world with terrain, gradient sky dome,
 * natural perimeter cliff formations, instanced stylized trees, and area-specific landmarks.
 */
export function buildZoneWorld(
  zone: ZoneConfig,
  anisotropy: number,
  subZoneId?: string,
): BuiltWorld {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const animatedProps: AnimatedWorldProp[] = [];
  const theme = subZoneId ? AREA_THEME_OVERRIDES[subZoneId] : undefined;
  const calmSky = (hex: string, satDelta: number, lightDelta: number) =>
    `#${new THREE.Color(hex).offsetHSL(0, satDelta, lightDelta).getHexString()}`;
  const effSkyTop = calmSky(theme?.skyTop ?? zone.skyTop, -0.14, -0.05);
  const effSkyHorizon = calmSky(theme?.skyHorizon ?? zone.skyHorizon, -0.18, -0.08);
  const effGroundPrimary = calmSky(theme?.groundPrimary ?? zone.groundPrimary, -0.16, -0.07);
  const effGroundSecondary = calmSky(theme?.groundSecondary ?? zone.groundSecondary, -0.14, -0.06);
  const effWaterColor = theme?.waterColor ?? zone.waterColor;

  // 1. Stylized Dragon Ball Anime Sky Dome (3-stop gradient + sun halo / twin suns / starfield)
  const isNamek = zone.id === 'planeta_namek';
  const isCosmic =
    zone.id === 'planeta_yardrat' ||
    zone.id === 'planeta_bills' ||
    zone.id === 'excursion_dimensional' ||
    zone.id === 'reino_supremo';
  const skyGeo = new THREE.SphereGeometry(280, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(effSkyTop) },
      horizonColor: { value: new THREE.Color(effSkyHorizon) },
      sunDir: { value: new THREE.Vector3(0.45, 0.42, -0.78).normalize() },
      sunColor: { value: new THREE.Color(isNamek ? '#d9f99d' : isCosmic ? '#e9d5ff' : '#fef3c7') },
      isTwinSun: { value: isNamek ? 1.0 : 0.0 },
      isCosmic: { value: isCosmic ? 1.0 : 0.0 },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 horizonColor;
      uniform vec3 sunDir;
      uniform vec3 sunColor;
      uniform float isTwinSun;
      uniform float isCosmic;
      varying vec3 vDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }

      void main() {
        vec3 d = normalize(vDir);
        float h = clamp(d.y * 1.45 + 0.06, 0.0, 1.0);
        vec3 midColor = mix(horizonColor, topColor, 0.42);
        vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.45, h));
        col = mix(col, topColor, smoothstep(0.35, 1.0, h));

        // Soft atmospheric horizon mist band (reduced glare)
        float band = exp(-abs(d.y - 0.02) * 14.0);
        col = mix(col, horizonColor * 1.04, band * 0.28);

        // Main stylized sun + subtle atmospheric halo
        float sunDot = max(dot(d, sunDir), 0.0);
        col += sunColor * pow(sunDot, 12.0) * 0.16;
        col += sunColor * smoothstep(0.992, 0.997, sunDot) * 0.72;

        // Twin suns on Namek
        if (isTwinSun > 0.5) {
          vec3 sun2 = normalize(vec3(-0.35, 0.52, -0.78));
          float s2 = max(dot(d, sun2), 0.0);
          col += vec3(0.75, 0.95, 0.85) * pow(s2, 16.0) * 0.14;
          col += vec3(0.9, 0.96, 0.92) * smoothstep(0.994, 0.998, s2) * 0.62;
        }

        // Cosmic starfield & subtle nebula shimmer on Space / Divine zones
        if (isCosmic > 0.5 && d.y > 0.02) {
          vec2 grid = floor(d.xz / (d.y + 0.25) * 42.0);
          float st = hash(grid);
          if (st > 0.992) {
            col += vec3(0.95, 0.95, 1.0) * (st - 0.992) * 115.0 * smoothstep(0.02, 0.35, d.y);
          }
          float neb = sin(d.x * 5.0 + d.z * 3.0) * cos(d.y * 4.0);
          col += vec3(0.28, 0.14, 0.42) * max(0.0, neb) * 0.22 * smoothstep(0.05, 0.5, d.y);
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  group.add(skyDome);
  disposables.push(skyGeo, skyMat);

  // 1b. Panoramic stylized anime clouds overhead
  const cloudGroup = new THREE.Group();
  const cloudGeo = new THREE.SphereGeometry(1, 10, 8);
  const cloudMat = new THREE.MeshBasicMaterial({
    color: isCosmic ? '#b8a9e0' : isNamek ? '#c7dfd5' : '#edeae2',
    transparent: true,
    opacity: isCosmic ? 0.2 : 0.56,
    depthWrite: false,
  });
  const cloudCount = 16;
  for (let i = 0; i < cloudCount; i++) {
    const ang = (i / cloudCount) * Math.PI * 2 + (i % 2) * 0.15;
    const dist = 120 + (i % 3) * 28;
    const y = 34 + (i % 4) * 9;
    const cluster = new THREE.Group();
    cluster.position.set(Math.cos(ang) * dist, y, Math.sin(ang) * dist);
    cluster.rotation.y = -ang + Math.PI / 2;
    for (let p = 0; p < 3; p++) {
      const puff = new THREE.Mesh(cloudGeo, cloudMat);
      puff.position.set((p - 1) * 7.5, p === 1 ? 1.8 : 0, (p % 2) * 1.4);
      const r = p === 1 ? 8.2 : 5.6;
      puff.scale.set(r * 1.55, r * 0.58, r * 0.95);
      cluster.add(puff);
    }
    cloudGroup.add(cluster);
  }
  group.add(cloudGroup);
  disposables.push(cloudGeo, cloudMat);

  // 1c. Distant atmospheric silhouette mountain ring (hand-painted horizon depth)
  const ridgeGeo = new THREE.ConeGeometry(1, 1, 5);
  const ridgeColor = new THREE.Color(effSkyHorizon).lerp(
    new THREE.Color(isNamek ? '#0f766e' : isCosmic ? '#3b0764' : '#475569'),
    0.48,
  );
  const ridgeMat = new THREE.MeshBasicMaterial({
    color: ridgeColor,
    transparent: true,
    opacity: 0.55,
  });
  const ridgeCount = 26;
  const ridges = new THREE.InstancedMesh(ridgeGeo, ridgeMat, ridgeCount);
  const rDummy = new THREE.Object3D();
  for (let i = 0; i < ridgeCount; i++) {
    const a = (i / ridgeCount) * Math.PI * 2;
    const dist = zone.radius + 72 + (i % 3) * 16;
    const h = 30 + ((i * 11) % 34);
    const w = 28 + ((i * 7) % 18);
    rDummy.position.set(Math.cos(a) * dist, h * 0.32 - 4, Math.sin(a) * dist);
    rDummy.rotation.set(0, a + i * 0.6, 0);
    rDummy.scale.set(w, h, w * 0.72);
    rDummy.updateMatrix();
    ridges.setMatrixAt(i, rDummy.matrix);
  }
  ridges.computeBoundingSphere();
  group.add(ridges);
  disposables.push(ridgeGeo, ridgeMat);

  // 2. Special endless white room for Habitación del Tiempo (no combat, AFK zone)
  if (zone.id === 'habitacion_tiempo') {
    const floorGeo = new THREE.PlaneGeometry(340, 340);
    const floorMat = new THREE.MeshStandardMaterial({
      color: '#dce3ec',
      roughness: 0.48,
      metalness: 0.05,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    group.add(floor);
    disposables.push(floorGeo, floorMat);

    // Subtle concentric golden meditation rings around spawn
    const rMat = new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
    });
    const gMat = new THREE.MeshBasicMaterial({
      color: '#facc15',
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
    });
    const r1 = new THREE.Mesh(new THREE.RingGeometry(5.5, 5.9, 48), rMat);
    const r2 = new THREE.Mesh(new THREE.RingGeometry(11.6, 12.0, 56), gMat);
    r1.rotation.x = -Math.PI / 2;
    r2.rotation.x = -Math.PI / 2;
    r1.position.y = 0.04;
    r2.position.y = 0.05;
    group.add(r1, r2);
    disposables.push(rMat, gMat, r1.geometry, r2.geometry);

    // Iconic Clockhouse dome directly south (exit landmark)
    const domeHouse = new THREE.Group();
    domeHouse.position.set(0, 0, 22);
    const whiteMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.4 });
    const redMat = new THREE.MeshStandardMaterial({ color: '#991b1b', roughness: 0.48 });
    const goldMat = new THREE.MeshStandardMaterial({
      color: '#facc15',
      emissive: '#b45309',
      emissiveIntensity: 0.28,
      roughness: 0.25,
      metalness: 0.78,
    });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 9.2, 7.5, 24), whiteMat);
    body.position.y = 3.75;
    const roof = new THREE.Mesh(
      new THREE.SphereGeometry(9.0, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.52),
      redMat,
    );
    roof.position.y = 7.4;
    const spire = new THREE.Mesh(new THREE.ConeGeometry(1.1, 4.2, 10), goldMat);
    spire.position.y = 17.6;
    const doorArch = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.35, 10, 28, Math.PI), goldMat);
    doorArch.position.set(0, 0.2, -8.8);
    domeHouse.add(body, roof, spire, doorArch);
    disposables.push(
      whiteMat,
      redMat,
      goldMat,
      body.geometry,
      roof.geometry,
      spire.geometry,
      doorArch.geometry,
    );
    group.add(domeHouse);

    // Giant serene floating hourglass north of spawn
    const hg = new THREE.Group();
    hg.position.set(0, 0, -24);
    const glassMat = new THREE.MeshStandardMaterial({
      color: '#bae6fd',
      emissive: '#38bdf8',
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.72,
      roughness: 0.08,
      metalness: 0.3,
    });
    const coneTop = new THREE.Mesh(new THREE.ConeGeometry(4.2, 7.8, 16), glassMat);
    coneTop.rotation.x = Math.PI;
    coneTop.position.y = 14.2;
    const coneBot = new THREE.Mesh(new THREE.ConeGeometry(4.2, 7.8, 16), glassMat);
    coneBot.position.y = 6.2;
    const halo1 = new THREE.Mesh(new THREE.TorusGeometry(7.2, 0.26, 8, 48), goldMat);
    halo1.position.y = 10.2;
    const halo2 = new THREE.Mesh(new THREE.TorusGeometry(9.4, 0.18, 8, 48), rMat);
    halo2.position.y = 10.2;
    halo2.rotation.x = Math.PI * 0.36;
    hg.add(coneTop, coneBot, halo1, halo2);
    disposables.push(
      glassMat,
      coneTop.geometry,
      coneBot.geometry,
      halo1.geometry,
      halo2.geometry,
    );
    animatedProps.push(
      { obj: halo1, spinZ: 0.35, baseY: 10.2, phase: 0 },
      { obj: halo2, spinY: -0.28, baseY: 10.2, phase: 1.2 },
    );
    group.add(hg);

    return { group, disposables, animatedProps };
  }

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

  const terrainTex = createTerrainTexture(effGroundPrimary, effGroundSecondary, anisotropy);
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
      theme?.cliffColor ??
      (zone.id === 'excursion_dimensional'
        ? '#3b0764'
        : zone.id === 'cuartel_patrulla_roja'
          ? '#3f1d24'
          : zone.id === 'raid_futuro'
            ? '#1e293b'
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
                        : '#64748b'),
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
  const effectiveTreeShape =
    theme?.treeShape ??
    (zone.treeStyle === 'wasteland'
      ? 'none'
      : zone.treeStyle === 'namek'
        ? 'palm'
        : zone.treeStyle === 'yardrat'
          ? 'sphere'
          : 'pine');
  if (effectiveTreeShape !== 'none') {
    const treeCount = theme?.treeCount ?? 28;
    const trunkGeo =
      effectiveTreeShape === 'bamboo'
        ? new THREE.CylinderGeometry(0.18, 0.24, 9.2, 6)
        : effectiveTreeShape === 'palm'
          ? new THREE.CylinderGeometry(0.22, 0.42, 6.2, 7)
          : new THREE.CylinderGeometry(0.28, 0.44, 4.2, 7);
    const trunkMat = new THREE.MeshStandardMaterial({
      color:
        theme?.trunkColor ??
        (zone.treeStyle === 'namek' ? '#cbd5e1' : zone.treeStyle === 'yardrat' ? '#a16207' : '#713f12'),
      roughness: 0.88,
    });
    const canopyGeo =
      effectiveTreeShape === 'bamboo'
        ? new THREE.ConeGeometry(0.95, 3.2, 6)
        : effectiveTreeShape === 'palm'
          ? new THREE.DodecahedronGeometry(1.85, 0)
          : effectiveTreeShape === 'sphere'
            ? new THREE.SphereGeometry(1.9, 10, 8)
            : new THREE.ConeGeometry(2.1, 4.8, 7);
    const canopyMat = new THREE.MeshStandardMaterial({
      color:
        theme?.leafColor ??
        (zone.treeStyle === 'namek'
          ? '#0d9488'
          : zone.treeStyle === 'yardrat'
            ? '#eab308'
            : zone.treeStyle === 'mountain'
              ? '#365314'
              : '#16a34a'),
      roughness: 0.78,
    });
    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
    const canopies = new THREE.InstancedMesh(canopyGeo, canopyMat, treeCount);
    trunks.castShadow = true;
    canopies.castShadow = true;
    const baseLeaf = new THREE.Color(canopyMat.color.getHex()).offsetHSL(0, -0.16, -0.06);
    canopyMat.color.copy(baseLeaf);

    // Lightweight single-draw-call contact shadow discs beneath every tree
    const treeShadowGeo = new THREE.PlaneGeometry(5.6, 5.6);
    treeShadowGeo.rotateX(-Math.PI / 2);
    const treeShadowMat = new THREE.MeshBasicMaterial({
      map: getContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.46,
    });
    const treeShadows = new THREE.InstancedMesh(treeShadowGeo, treeShadowMat, treeCount);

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

      const trunkH = effectiveTreeShape === 'bamboo' ? 4.6 : effectiveTreeShape === 'palm' ? 3.1 : 2.1;
      const canopyH = effectiveTreeShape === 'bamboo' ? 9.4 : effectiveTreeShape === 'palm' ? 6.4 : zone.treeStyle === 'namek' ? 4.8 : 5.4;
      dummy.position.set(x, gy + trunkH * s, z);
      dummy.rotation.set(0, ang, 0);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      trunks.setMatrixAt(placed, dummy.matrix);

      dummy.position.set(x, gy + canopyH * s, z);
      dummy.updateMatrix();
      canopies.setMatrixAt(placed, dummy.matrix);
      canopies.setColorAt(
        placed,
        baseLeaf.clone().multiplyScalar(0.84 + ((i * 7) % 10) * 0.03),
      );

      dummy.position.set(x + 0.45, gy + 0.05, z + 0.35);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(s * (effectiveTreeShape === 'bamboo' ? 0.65 : 1.0));
      dummy.updateMatrix();
      treeShadows.setMatrixAt(placed, dummy.matrix);
      placed += 1;
    }
    trunks.count = placed;
    canopies.count = placed;
    treeShadows.count = placed;
    trunks.computeBoundingSphere();
    canopies.computeBoundingSphere();
    treeShadows.computeBoundingSphere();
    group.add(trunks, canopies, treeShadows);
    disposables.push(trunkGeo, trunkMat, canopyGeo, canopyMat, treeShadowGeo, treeShadowMat);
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
  } else if (zone.id === 'raid_futuro') {
    // Future Time-Rift battle arena: dark titanium monoliths & glowing cyan/gold energy bands
    const towerGeo = new THREE.BoxGeometry(2.8, 12.5, 2.8);
    const towerMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.38, metalness: 0.72 });
    const trimGeo = new THREE.BoxGeometry(3.05, 0.55, 3.05);
    const trimMat = new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: '#0284c7',
      emissiveIntensity: 0.85,
      roughness: 0.2,
      metalness: 0.4,
    });
    const towers = new THREE.InstancedMesh(towerGeo, towerMat, 12);
    const trims = new THREE.InstancedMesh(trimGeo, trimMat, 12);
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      const x = Math.cos(ang) * 38;
      const z = Math.sin(ang) * 38;
      const hScale = 0.75 + (i % 3) * 0.3;
      dummy.position.set(x, 6.25 * hScale, z);
      dummy.rotation.set(0, -ang, 0);
      dummy.scale.set(1, hScale, 1);
      dummy.updateMatrix();
      towers.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, 7.6 * hScale, z);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      trims.setMatrixAt(i, dummy.matrix);
    }
    towers.computeBoundingSphere();
    trims.computeBoundingSphere();
    group.add(towers, trims);
    disposables.push(towerGeo, towerMat, trimGeo, trimMat);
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
  if (!theme?.hideDefaultHouse) {
    group.add(landmark);
  }
  if (subZoneId) {
    buildAreaLandmarks(zone, subZoneId, group, disposables, animatedProps);
  }

  // 6. Central Training Stone Path toward North Portal
  const pathGeo = new THREE.PlaneGeometry(5.8, 56);
  const pathMat = new THREE.MeshStandardMaterial({
    color: effGroundSecondary,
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
  } else if (zone.id === 'raid_futuro') {
    const outerRingGeo = new THREE.RingGeometry(zone.radius - 4.4, zone.radius - 2.6, 56);
    const outerRingMat = new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.78,
    });
    const outerRing = new THREE.Mesh(outerRingGeo, outerRingMat);
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.y = 0.08;
    group.add(outerRing);
    disposables.push(outerRingGeo, outerRingMat);

    const midRingGeo = new THREE.RingGeometry(18.2, 19.2, 48);
    const midRingMat = new THREE.MeshBasicMaterial({
      color: '#facc15',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.56,
    });
    const midRing = new THREE.Mesh(midRingGeo, midRingMat);
    midRing.rotation.x = -Math.PI / 2;
    midRing.position.y = 0.09;
    group.add(midRing);
    disposables.push(midRingGeo, midRingMat);

    const deckGeo = new THREE.CylinderGeometry(20, 21.2, 0.22, 32);
    const deckMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.42, metalness: 0.72 });
    const deck = new THREE.Mesh(deckGeo, deckMat);
    deck.position.set(0, 0.02, -4);
    deck.receiveShadow = true;
    group.add(deck);
    disposables.push(deckGeo, deckMat);

    const crackGeo = new THREE.OctahedronGeometry(2.1, 0);
    const crackMat = new THREE.MeshBasicMaterial({
      color: '#67e8f9',
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
    });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const shard = new THREE.Mesh(crackGeo, crackMat);
      shard.scale.set(0.6, 3.6, 0.6);
      shard.position.set(Math.cos(a) * 28, 7.5 + (i % 2) * 3, Math.sin(a) * 28);
      group.add(shard);
    }
    disposables.push(crackGeo, crackMat);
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
  } else if (zone.id !== 'yermo_guerreros' && !theme?.hideDefaultPond) {
    const pondGeo = new THREE.CircleGeometry(11 * (theme?.pondScale ?? 1), 24);
    const pondMat = new THREE.MeshPhysicalMaterial({
      color: effWaterColor,
      roughness: 0.12,
      metalness: 0.1,
      clearcoat: 0.9,
      transparent: true,
      opacity: 0.84,
    });
    const pond = new THREE.Mesh(pondGeo, pondMat);
    pond.rotation.x = -Math.PI / 2;
    const [px, pz] = theme?.pondPos ?? [28, 18];
    pond.position.set(px, 0.1, pz);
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

  // 9. Altar de Invocación de Shenlong (EXCLUSIVO de Aldea Aru)
  if (zone.id === 'pueblo_aru' && subZoneId === 'aldea_aru' && zone.altarPos) {
    const ap = zone.altarPos;
    const ay = getGroundHeight(ap.x, ap.z, zone.id);
    const altar = new THREE.Group();
    altar.position.set(ap.x, ay, ap.z);

    // Outer stepped octagonal dais
    const step1Geo = new THREE.CylinderGeometry(4.0, 4.45, 0.36, 8);
    const step1Mat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.78, metalness: 0.1 });
    const step1 = new THREE.Mesh(step1Geo, step1Mat);
    step1.position.y = 0.18;
    step1.receiveShadow = true;
    step1.castShadow = true;
    altar.add(step1);

    const baseGeo = new THREE.CylinderGeometry(3.05, 3.45, 0.42, 8);
    const baseMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.58, metalness: 0.22 });
    const base = new THREE.Mesh(baseGeo, baseMat);
    base.position.y = 0.56;
    base.receiveShadow = true;
    base.castShadow = true;
    altar.add(base);

    // Glowing emerald seal & golden outer rim
    const runeGeo = new THREE.TorusGeometry(2.68, 0.09, 10, 32);
    const runeMat = new THREE.MeshBasicMaterial({ color: '#10b981' });
    const rune = new THREE.Mesh(runeGeo, runeMat);
    rune.rotation.x = Math.PI / 2;
    rune.position.y = 0.78;
    altar.add(rune);

    const goldRimGeo = new THREE.TorusGeometry(1.18, 0.06, 8, 28);
    const goldRimMat = new THREE.MeshStandardMaterial({
      color: '#f59e0b',
      emissive: '#d97706',
      emissiveIntensity: 0.45,
      roughness: 0.25,
      metalness: 0.75,
    });
    const goldRim = new THREE.Mesh(goldRimGeo, goldRimMat);
    goldRim.rotation.x = Math.PI / 2;
    goldRim.position.y = 0.79;
    altar.add(goldRim);

    // 7 carved stone pedestals with glowing amber dragon orb sockets
    const pedGeo = new THREE.CylinderGeometry(0.24, 0.34, 0.48, 6);
    const pedMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.72, metalness: 0.18 });
    const socketGeo = new THREE.SphereGeometry(0.26, 12, 10);
    const socketMat = new THREE.MeshStandardMaterial({
      color: '#f59e0b',
      emissive: '#fbbf24',
      emissiveIntensity: 0.65,
      roughness: 0.18,
      metalness: 0.25,
    });
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const px = Math.cos(a) * 1.98;
      const pz = Math.sin(a) * 1.98;
      const ped = new THREE.Mesh(pedGeo, pedMat);
      ped.position.set(px, 0.98, pz);
      ped.castShadow = true;
      altar.add(ped);

      const orb = new THREE.Mesh(socketGeo, socketMat);
      orb.position.set(px, 1.38, pz);
      altar.add(orb);
    }

    // Subtle vertical altar lantern pillars (4 corner dragon-stone markers)
    const colGeo = new THREE.CylinderGeometry(0.18, 0.24, 1.6, 6);
    const capGeo = new THREE.OctahedronGeometry(0.24, 0);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const cx = Math.cos(a) * 3.7;
      const cz = Math.sin(a) * 3.7;
      const col = new THREE.Mesh(colGeo, pedMat);
      col.position.set(cx, 1.05, cz);
      col.castShadow = true;
      altar.add(col);
      const cap = new THREE.Mesh(capGeo, runeMat);
      cap.position.set(cx, 2.02, cz);
      altar.add(cap);
    }

    group.add(altar);
    disposables.push(step1Geo, step1Mat, baseGeo, baseMat, runeGeo, runeMat, goldRimGeo, goldRimMat, pedGeo, pedMat, socketGeo, socketMat, colGeo, capGeo);
  }

  return { group, disposables, animatedProps };
}
