import * as THREE from 'three';

export interface SenzuPlantRig {
  group: THREE.Group;
  update: (
    elapsed: number,
    dt: number,
    readyBeans: number,
    maxBeans: number,
    level: number,
    isUpgrading: boolean,
  ) => void;
  dispose: () => void;
}

interface BeanSlot {
  pod: THREE.Group;
  ripeMesh: THREE.Mesh;
  budMesh: THREE.Mesh;
  glowMesh: THREE.Mesh;
  baseY: number;
  phase: number;
}

interface PollenMote {
  mesh: THREE.Mesh;
  angle: number;
  radius: number;
  height: number;
  speed: number;
  phase: number;
}

function makeLabelTexture(title: string, subtitle: string, accent: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Soft dark rounded badge
  ctx.fillStyle = 'rgba(6, 28, 18, 0.84)';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(16, 14, 480, 100, 22);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 34px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#ecfdf5';
  ctx.fillText(title, 256, 48);

  ctx.font = 'bold 26px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = accent;
  ctx.fillText(subtitle, 256, 86);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function buildSenzuPlantRig(): SenzuPlantRig {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(obj: T): T => {
    disposables.push(obj);
    return obj;
  };

  // --- 1. Carved Stone Terraced Planter & Mossy Earth Bed ---
  const stoneLightMat = track(
    new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.78, metalness: 0.08 }),
  );
  const stoneDarkMat = track(
    new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.84, metalness: 0.08 }),
  );
  const mossMat = track(
    new THREE.MeshStandardMaterial({ color: '#166534', roughness: 0.88, metalness: 0.02 }),
  );
  const soilMat = track(
    new THREE.MeshStandardMaterial({ color: '#451a03', roughness: 0.95, metalness: 0.02 }),
  );
  const bambooMat = track(
    new THREE.MeshStandardMaterial({ color: '#a3a635', roughness: 0.56, metalness: 0.06 }),
  );
  const ropeMat = track(
    new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.82, metalness: 0.05 }),
  );
  const jadeGlowMat = track(
    new THREE.MeshStandardMaterial({
      color: '#34d399',
      emissive: '#10b981',
      emissiveIntensity: 0.95,
      roughness: 0.25,
      metalness: 0.2,
    }),
  );
  const goldMat = track(
    new THREE.MeshStandardMaterial({
      color: '#facc15',
      emissive: '#ca8a04',
      emissiveIntensity: 0.65,
      roughness: 0.22,
      metalness: 0.78,
    }),
  );

  // Base stone platform
  const outerBaseGeo = track(new THREE.CylinderGeometry(3.15, 3.55, 0.34, 12));
  const outerBase = new THREE.Mesh(outerBaseGeo, stoneLightMat);
  outerBase.position.y = 0.17;
  outerBase.receiveShadow = true;
  outerBase.castShadow = true;
  group.add(outerBase);

  const rimGeo = track(new THREE.TorusGeometry(2.35, 0.28, 10, 20));
  const rim = new THREE.Mesh(rimGeo, stoneDarkMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.48;
  rim.castShadow = true;
  rim.receiveShadow = true;
  group.add(rim);

  const soilGeo = track(new THREE.CylinderGeometry(2.22, 2.28, 0.36, 16));
  const soil = new THREE.Mesh(soilGeo, soilMat);
  soil.position.y = 0.42;
  soil.receiveShadow = true;
  group.add(soil);

  // Soft mossy cushion around the trunk
  const mossCapGeo = track(new THREE.SphereGeometry(1.18, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55));
  const mossCap = new THREE.Mesh(mossCapGeo, mossMat);
  mossCap.scale.set(1.45, 0.36, 1.45);
  mossCap.position.y = 0.56;
  mossCap.receiveShadow = true;
  group.add(mossCap);

  // 8 Bamboo garden border posts + horizontal bamboo rails
  const postGeo = track(new THREE.CylinderGeometry(0.085, 0.1, 0.88, 7));
  const railGeo = track(new THREE.TorusGeometry(2.68, 0.045, 6, 24));
  const rail = new THREE.Mesh(railGeo, bambooMat);
  rail.rotation.x = Math.PI / 2;
  rail.position.y = 0.86;
  group.add(rail);
  const railLow = new THREE.Mesh(railGeo, bambooMat);
  railLow.rotation.x = Math.PI / 2;
  railLow.position.y = 0.56;
  group.add(railLow);

  const knotGeo = track(new THREE.TorusGeometry(0.1, 0.028, 6, 10));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const px = Math.cos(a) * 2.68;
    const pz = Math.sin(a) * 2.68;
    const post = new THREE.Mesh(postGeo, bambooMat);
    post.position.set(px, 0.68, pz);
    post.castShadow = true;
    group.add(post);

    const knot = new THREE.Mesh(knotGeo, ropeMat);
    knot.rotation.x = Math.PI / 2;
    knot.position.set(px, 0.86, pz);
    group.add(knot);
  }

  // 4 carved jade lantern stones on diagonals
  const lantBaseGeo = track(new THREE.CylinderGeometry(0.18, 0.24, 0.55, 6));
  const lantOrbGeo = track(new THREE.OctahedronGeometry(0.22, 0));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const lx = Math.cos(a) * 3.05;
    const lz = Math.sin(a) * 3.05;
    const lBase = new THREE.Mesh(lantBaseGeo, stoneDarkMat);
    lBase.position.set(lx, 0.45, lz);
    lBase.castShadow = true;
    group.add(lBase);
    const lOrb = new THREE.Mesh(lantOrbGeo, jadeGlowMat);
    lOrb.position.set(lx, 0.88, lz);
    group.add(lOrb);
  }

  // Glowing ground aura ring + upgrade rotating golden ring
  const auraGeo = track(new THREE.RingGeometry(3.25, 3.68, 36));
  const auraMat = track(
    new THREE.MeshBasicMaterial({
      color: '#34d399',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    }),
  );
  const auraRing = new THREE.Mesh(auraGeo, auraMat);
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.08;
  group.add(auraRing);

  const upgradeRingGroup = new THREE.Group();
  upgradeRingGroup.visible = false;
  const upgRingGeo = track(new THREE.TorusGeometry(3.05, 0.09, 8, 36));
  const upgRingMat = track(
    new THREE.MeshBasicMaterial({
      color: '#facc15',
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    }),
  );
  const upgRing1 = new THREE.Mesh(upgRingGeo, upgRingMat);
  upgRing1.rotation.x = Math.PI / 2;
  upgRing1.position.y = 1.4;
  const upgRing2 = new THREE.Mesh(
    track(new THREE.TorusGeometry(2.35, 0.06, 8, 32)),
    upgRingMat,
  );
  upgRing2.rotation.x = Math.PI / 2;
  upgRing2.position.y = 2.9;
  upgradeRingGroup.add(upgRing1, upgRing2);
  group.add(upgradeRingGroup);

  // --- 2. Gnarled Sacred Bonsai Trunk & Curved Branches ---
  const treeSwayGroup = new THREE.Group();
  treeSwayGroup.position.y = 0.56;
  group.add(treeSwayGroup);

  const barkMat = track(
    new THREE.MeshStandardMaterial({ color: '#5c3a21', roughness: 0.88, metalness: 0.04 }),
  );
  const vineMat = track(
    new THREE.MeshStandardMaterial({
      color: '#22c55e',
      emissive: '#15803d',
      emissiveIntensity: 0.25,
      roughness: 0.62,
    }),
  );

  // Exposed curved roots gripping the mossy earth
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.2;
    const rootCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 0.2, 0.55, Math.sin(a) * 0.2),
      new THREE.Vector3(Math.cos(a) * 0.85, 0.22, Math.sin(a) * 0.85),
      new THREE.Vector3(Math.cos(a) * 1.42, 0.02, Math.sin(a) * 1.42),
    ]);
    const rootGeo = track(new THREE.TubeGeometry(rootCurve, 10, 0.14, 7, false));
    const rootMesh = new THREE.Mesh(rootGeo, barkMat);
    rootMesh.castShadow = true;
    treeSwayGroup.add(rootMesh);
  }

  // Graceful S-curve main trunk
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.24, 0.85, 0.12),
    new THREE.Vector3(-0.18, 1.85, -0.08),
    new THREE.Vector3(0.08, 2.75, 0.04),
    new THREE.Vector3(0, 3.45, 0),
  ]);
  const trunkGeo = track(new THREE.TubeGeometry(trunkCurve, 18, 0.34, 9, false));
  const trunk = new THREE.Mesh(trunkGeo, barkMat);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  treeSwayGroup.add(trunk);

  // Spiral climbing vine wrapping the trunk
  const vinePts: THREE.Vector3[] = [];
  for (let i = 0; i <= 20; i++) {
    const t = i / 20;
    const p = trunkCurve.getPoint(t);
    const ang = t * Math.PI * 4.5;
    vinePts.push(new THREE.Vector3(p.x + Math.cos(ang) * 0.36, p.y, p.z + Math.sin(ang) * 0.36));
  }
  const vineCurve = new THREE.CatmullRomCurve3(vinePts);
  const vineGeo = track(new THREE.TubeGeometry(vineCurve, 26, 0.045, 6, false));
  treeSwayGroup.add(new THREE.Mesh(vineGeo, vineMat));

  // 5 graceful spreading branches reaching out for bean pods
  const branchEnds: THREE.Vector3[] = [];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const hStart = 1.9 + (i % 2) * 0.45;
    const reach = 1.95 + (i % 2) * 0.25;
    const endPos = new THREE.Vector3(
      Math.cos(a) * reach,
      hStart + 1.05 + (i === 0 ? 0.2 : 0),
      Math.sin(a) * reach,
    );
    branchEnds.push(endPos);
    const bCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, hStart, 0),
      new THREE.Vector3(Math.cos(a) * 0.95, hStart + 0.58, Math.sin(a) * 0.95),
      endPos,
    ]);
    const bGeo = track(new THREE.TubeGeometry(bCurve, 12, 0.13, 7, false));
    const bMesh = new THREE.Mesh(bGeo, barkMat);
    bMesh.castShadow = true;
    treeSwayGroup.add(bMesh);
  }

  // --- 3. Lush Layered Jade & Emerald Foliage Canopy ---
  const leafMats = [
    track(new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.65, metalness: 0.04 })),
    track(new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: 0.58, metalness: 0.05 })),
    track(new THREE.MeshStandardMaterial({ color: '#4ade80', roughness: 0.52, metalness: 0.06 })),
    track(new THREE.MeshStandardMaterial({ color: '#86efac', roughness: 0.48, metalness: 0.06 })),
  ];

  const crownSpecs: Array<[number, number, number, number, number, number]> = [
    // Main upper crown
    [0, 3.85, 0, 1.55, 0.95, 1],
    [0, 4.45, 0, 1.02, 0.72, 2],
    [0.55, 4.15, 0.35, 0.85, 0.62, 3],
    [-0.58, 4.08, -0.32, 0.92, 0.64, 2],
    // Side branch clusters
    ...branchEnds.map((ep, idx): [number, number, number, number, number, number] => [
      ep.x * 0.96,
      ep.y + 0.38,
      ep.z * 0.96,
      1.06 + (idx % 2) * 0.14,
      0.66,
      idx % 3,
    ]),
    // Small bright lower accent tufts
    ...branchEnds.map((ep, idx): [number, number, number, number, number, number] => [
      ep.x * 1.16,
      ep.y + 0.18,
      ep.z * 1.16,
      0.62,
      0.44,
      idx % 2 === 0 ? 3 : 2,
    ]),
  ];

  const leafBaseGeo = track(new THREE.DodecahedronGeometry(1.0, 1));
  for (const [cx, cy, cz, sx, sy, matIdx] of crownSpecs) {
    const tuft = new THREE.Mesh(leafBaseGeo, leafMats[matIdx % leafMats.length]);
    tuft.position.set(cx, cy, cz);
    tuft.scale.set(sx, sy, sx * 0.95);
    tuft.castShadow = true;
    tuft.receiveShadow = true;
    treeSwayGroup.add(tuft);
  }

  // Soft white-gold sacred blossom accents dotted on the canopy
  const blossomGeo = track(new THREE.SphereGeometry(0.11, 8, 6));
  const blossomMat = track(
    new THREE.MeshBasicMaterial({ color: '#fef9c3' }),
  );
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.35;
    const rad = i % 2 === 0 ? 1.55 : 2.3;
    const b = new THREE.Mesh(blossomGeo, blossomMat);
    b.position.set(Math.cos(a) * rad, 3.85 + (i % 3) * 0.35, Math.sin(a) * rad);
    treeSwayGroup.add(b);
  }

  // --- 4. Hanging Senzu Bean Pods (10 slots — visible count matches real readyBeans/maxBeans!) ---
  const stemGeo = track(new THREE.CylinderGeometry(0.025, 0.03, 0.38, 6));
  const ripeGeo = track(new THREE.SphereGeometry(0.24, 12, 10));
  const budGeo = track(new THREE.SphereGeometry(0.1, 8, 6));
  const glowGeo = track(new THREE.SphereGeometry(0.36, 10, 8));

  const ripeMat = track(
    new THREE.MeshStandardMaterial({
      color: '#4ade80',
      emissive: '#10b981',
      emissiveIntensity: 0.9,
      roughness: 0.2,
      metalness: 0.18,
    }),
  );
  const budMat = track(
    new THREE.MeshStandardMaterial({ color: '#14532d', roughness: 0.78, metalness: 0.05 }),
  );
  const glowMat = track(
    new THREE.MeshBasicMaterial({
      color: '#bbf7d0',
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );

  const beanSlots: BeanSlot[] = [];
  for (let i = 0; i < 10; i++) {
    const branchIdx = i % 5;
    const isOuter = i < 5;
    const a = (branchIdx / 5) * Math.PI * 2 + (isOuter ? 0.18 : -0.26);
    const rad = isOuter ? 2.15 : 1.48;
    const baseY = isOuter ? 2.68 : 2.38;

    const pod = new THREE.Group();
    pod.position.set(Math.cos(a) * rad, baseY, Math.sin(a) * rad);

    const stem = new THREE.Mesh(stemGeo, vineMat);
    stem.position.y = 0.22;
    pod.add(stem);

    const ripeMesh = new THREE.Mesh(ripeGeo, ripeMat);
    ripeMesh.scale.set(0.86, 1.32, 0.76);
    pod.add(ripeMesh);

    const glowMesh = new THREE.Mesh(glowGeo, glowMat);
    glowMesh.scale.set(0.9, 1.25, 0.85);
    pod.add(glowMesh);

    const budMesh = new THREE.Mesh(budGeo, budMat);
    budMesh.scale.set(0.85, 1.15, 0.85);
    budMesh.visible = false;
    pod.add(budMesh);

    treeSwayGroup.add(pod);
    beanSlots.push({ pod, ripeMesh, budMesh, glowMesh, baseY, phase: i * 0.9 });
  }

  // --- 5. Floating Shimmering Emerald Pollen Motes ---
  const moteGeo = track(new THREE.OctahedronGeometry(0.08, 0));
  const moteMat = track(
    new THREE.MeshBasicMaterial({
      color: '#a7f3d0',
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const motes: PollenMote[] = [];
  for (let i = 0; i < 14; i++) {
    const mesh = new THREE.Mesh(moteGeo, moteMat);
    group.add(mesh);
    motes.push({
      mesh,
      angle: (i / 14) * Math.PI * 2,
      radius: 1.8 + (i % 4) * 0.55,
      height: 1.2 + (i % 5) * 0.85,
      speed: 0.35 + (i % 3) * 0.14,
      phase: i * 1.1,
    });
  }

  // --- 6. Overhead Floating Nameplate Sprite ---
  let labelKey = '';
  let labelTex = makeLabelTexture('Planta Senzu · Nv.1', '5 / 5 semillas listas', '#34d399');
  const labelMat = track(
    new THREE.SpriteMaterial({ map: labelTex, transparent: true, depthTest: false }),
  );
  const labelSprite = new THREE.Sprite(labelMat);
  labelSprite.position.set(0, 6.25, 0);
  labelSprite.scale.set(5.4, 1.35, 1);
  labelSprite.renderOrder = 10;
  group.add(labelSprite);

  return {
    group,
    update(elapsed, _dt, readyBeans, maxBeans, level, isUpgrading) {
      // Gentle living breeze sway on the tree
      treeSwayGroup.rotation.z = Math.sin(elapsed * 0.9) * 0.022;
      treeSwayGroup.rotation.x = Math.cos(elapsed * 0.7) * 0.015;

      // Ground aura breath
      const auraScale = 1 + Math.sin(elapsed * 1.8) * 0.045;
      auraRing.scale.set(auraScale, auraScale, 1);
      auraMat.color.set(isUpgrading ? '#facc15' : readyBeans > 0 ? '#34d399' : '#64748b');
      auraMat.opacity = isUpgrading ? 0.58 + Math.sin(elapsed * 4) * 0.18 : readyBeans > 0 ? 0.42 : 0.22;

      // Upgrade rings
      upgradeRingGroup.visible = isUpgrading;
      if (isUpgrading) {
        upgRing1.rotation.z = elapsed * 1.6;
        upgRing2.rotation.z = -elapsed * 2.2;
        upgRing1.position.y = 1.35 + Math.sin(elapsed * 2.4) * 0.25;
        upgRing2.position.y = 2.85 - Math.sin(elapsed * 2.4) * 0.25;
      }

      // Sync exact visible hanging Senzu beans
      const clampedMax = Math.max(1, Math.min(10, Math.round(maxBeans)));
      const clampedReady = Math.max(0, Math.min(clampedMax, Math.round(readyBeans)));
      for (let i = 0; i < beanSlots.length; i++) {
        const slot = beanSlots[i];
        slot.pod.visible = i < clampedMax;
        if (i >= clampedMax) continue;
        const isRipe = i < clampedReady;
        slot.ripeMesh.visible = isRipe;
        slot.glowMesh.visible = isRipe;
        slot.budMesh.visible = !isRipe;
        slot.pod.rotation.z = Math.sin(elapsed * 1.9 + slot.phase) * 0.12;
        slot.pod.position.y = slot.baseY + Math.sin(elapsed * 2.1 + slot.phase) * 0.045;
        if (isRipe) {
          const pulse = 1 + Math.sin(elapsed * 3.4 + slot.phase) * 0.12;
          slot.glowMesh.scale.set(0.9 * pulse, 1.25 * pulse, 0.85 * pulse);
        }
      }

      // Rising emerald motes
      for (const m of motes) {
        const ang = m.angle + elapsed * m.speed;
        const yLoop = ((m.height + elapsed * 0.52) % 4.6) + 0.7;
        m.mesh.position.set(
          Math.cos(ang) * m.radius,
          yLoop + Math.sin(elapsed * 2 + m.phase) * 0.12,
          Math.sin(ang) * m.radius,
        );
        m.mesh.rotation.y = elapsed * 2 + m.phase;
        m.mesh.material = moteMat;
      }

      // Refresh label only when values change
      const nextKey = `${level}_${clampedReady}_${clampedMax}_${isUpgrading ? 1 : 0}`;
      if (nextKey !== labelKey) {
        labelKey = nextKey;
        const title = `Planta Senzu · Nv.${level}`;
        const subtitle = isUpgrading
          ? `Mejorando... (${clampedReady}/${clampedMax})`
          : clampedReady > 0
            ? `${clampedReady} / ${clampedMax} semillas listas [E]`
            : `Creciendo... (0/${clampedMax})`;
        const accent = isUpgrading ? '#facc15' : clampedReady > 0 ? '#34d399' : '#94a3b8';
        labelTex.dispose();
        labelTex = makeLabelTexture(title, subtitle, accent);
        labelMat.map = labelTex;
        labelMat.needsUpdate = true;
      }
    },
    dispose() {
      labelTex.dispose();
      for (const d of disposables) d.dispose();
    },
  };
}
