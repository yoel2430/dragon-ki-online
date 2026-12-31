import * as THREE from 'three';

export interface ShenlongRig {
  group: THREE.Group;
  dragonRoot: THREE.Group;
  headGroup: THREE.Group;
  lowerJaw: THREE.Group;
  bodySegments: Array<{ group: THREE.Group; basePos: THREE.Vector3; phase: number }>;
  whiskers: THREE.Mesh[];
  orbsGroup: THREE.Group;
  pillarCore: THREE.Mesh;
  pillarOuter: THREE.Mesh;
  runeInner: THREE.Mesh;
  runeOuter: THREE.Mesh;
  cloudCanopy: THREE.Group;
  cloudFlashLight: THREE.PointLight;
  dragonGlowLight: THREE.PointLight;
  motes: THREE.Points;
  moteBasePos: Float32Array;
  moteSpeeds: Float32Array;
  createdAt: number;
  durationMs: number;
  baseKeyIntensity: number;
  baseHemiIntensity: number;
  disposables: Array<{ dispose: () => void }>;
}

function createCloudSwirlTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    const cx = size / 2;
    const cy = size / 2;
    const grad = ctx.createRadialGradient(cx, cy, 8, cx, cy, cx);
    grad.addColorStop(0, 'rgba(6, 20, 18, 0.92)');
    grad.addColorStop(0.45, 'rgba(8, 28, 22, 0.72)');
    grad.addColorStop(0.78, 'rgba(6, 16, 18, 0.35)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Subtle swirling bands
    ctx.strokeStyle = 'rgba(20, 83, 45, 0.25)';
    ctx.lineWidth = 10;
    for (let i = 0; i < 6; i++) {
      const r = 28 + i * 16;
      const start = i * 0.9;
      ctx.beginPath();
      ctx.arc(cx, cy, r, start, start + Math.PI * 1.15);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRuneRingTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    const cx = size / 2;
    const cy = size / 2;
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cy, 108, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 88, 0, Math.PI * 2);
    ctx.stroke();
    // 7 star notches
    ctx.fillStyle = '#fef08a';
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const x = cx + Math.cos(a) * 98;
      const y = cy + Math.sin(a) * 98;
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildAntler(
  mat: THREE.Material,
  side: 1 | -1,
  disposables: Array<{ dispose: () => void }>,
): THREE.Group {
  const g = new THREE.Group();
  const mainCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(side * 0.85, 1.3, -0.7),
    new THREE.Vector3(side * 1.45, 2.8, -1.6),
    new THREE.Vector3(side * 1.7, 4.1, -2.5),
  ]);
  const mainGeo = new THREE.TubeGeometry(mainCurve, 12, 0.24, 7, false);
  const mainMesh = new THREE.Mesh(mainGeo, mat);
  g.add(mainMesh);
  disposables.push(mainGeo);

  const tine1Curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(side * 0.85, 1.3, -0.7),
    new THREE.Vector3(side * 1.65, 2.2, -0.2),
    new THREE.Vector3(side * 2.1, 3.0, 0.1),
  ]);
  const tine1Geo = new THREE.TubeGeometry(tine1Curve, 8, 0.15, 6, false);
  g.add(new THREE.Mesh(tine1Geo, mat));
  disposables.push(tine1Geo);

  const tine2Curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(side * 1.3, 2.4, -1.35),
    new THREE.Vector3(side * 2.2, 3.1, -1.5),
    new THREE.Vector3(side * 2.6, 3.7, -1.75),
  ]);
  const tine2Geo = new THREE.TubeGeometry(tine2Curve, 8, 0.12, 6, false);
  g.add(new THREE.Mesh(tine2Geo, mat));
  disposables.push(tine2Geo);

  return g;
}

function buildClawedLimb(
  scaleMat: THREE.Material,
  bellyMat: THREE.Material,
  hornMat: THREE.Material,
  side: 1 | -1,
  disposables: Array<{ dispose: () => void }>,
): THREE.Group {
  const g = new THREE.Group();
  const upperGeo = new THREE.CylinderGeometry(0.46, 0.36, 2.6, 8);
  const upper = new THREE.Mesh(upperGeo, scaleMat);
  upper.position.set(side * 1.15, -0.5, 0.4);
  upper.rotation.set(0.55, 0, side * -0.75);
  g.add(upper);

  const foreGeo = new THREE.CylinderGeometry(0.36, 0.28, 2.2, 8);
  const fore = new THREE.Mesh(foreGeo, bellyMat);
  fore.position.set(side * 2.25, -1.25, 1.35);
  fore.rotation.set(1.1, 0, side * -0.3);
  g.add(fore);

  const palmGeo = new THREE.SphereGeometry(0.42, 8, 7);
  const palm = new THREE.Mesh(palmGeo, scaleMat);
  palm.position.set(side * 2.55, -1.65, 2.25);
  g.add(palm);

  const clawGeo = new THREE.ConeGeometry(0.11, 0.72, 6);
  for (let i = -1; i <= 1; i++) {
    const claw = new THREE.Mesh(clawGeo, hornMat);
    claw.position.set(side * 2.55 + i * 0.26, -1.78, 2.65);
    claw.rotation.x = Math.PI * 0.58;
    g.add(claw);
  }
  disposables.push(upperGeo, foreGeo, palmGeo, clawGeo);
  return g;
}

/**
 * Builds the detailed, multi-part 3D Shenlong dragon rig with summoning pillar,
 * orbiting 7 dragon balls, storm cloud canopy, golden motes, and articulated head.
 */
export function buildShenlongRig(
  origin: { x: number; y: number; z: number },
  durationMs: number,
  baseKeyIntensity: number,
  baseHemiIntensity: number,
): ShenlongRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const group = new THREE.Group();
  group.position.set(origin.x, origin.y, origin.z);

  // Shared PBR Materials
  const scaleMat = new THREE.MeshStandardMaterial({
    color: '#15803d',
    emissive: '#065f46',
    emissiveIntensity: 0.58,
    roughness: 0.34,
    metalness: 0.14,
  });
  const spineMat = new THREE.MeshStandardMaterial({
    color: '#052e16',
    emissive: '#064e3b',
    emissiveIntensity: 0.35,
    roughness: 0.58,
    metalness: 0.08,
  });
  const bellyMat = new THREE.MeshStandardMaterial({
    color: '#fde68a',
    emissive: '#b45309',
    emissiveIntensity: 0.32,
    roughness: 0.42,
    metalness: 0.12,
  });
  const antlerMat = new THREE.MeshStandardMaterial({
    color: '#d6c3a5',
    emissive: '#78350f',
    emissiveIntensity: 0.18,
    roughness: 0.62,
    metalness: 0.05,
  });
  const whiskerMat = new THREE.MeshStandardMaterial({
    color: '#fef08a',
    emissive: '#ca8a04',
    emissiveIntensity: 0.45,
    roughness: 0.28,
    metalness: 0.2,
  });
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#ef4444' });
  const fangMat = new THREE.MeshStandardMaterial({
    color: '#fef9c3',
    roughness: 0.25,
    metalness: 0.1,
  });
  const mouthInnerMat = new THREE.MeshBasicMaterial({ color: '#7f1d1d' });
  const finMat = new THREE.MeshStandardMaterial({
    color: '#14532d',
    emissive: '#047857',
    emissiveIntensity: 0.3,
    roughness: 0.52,
    metalness: 0.06,
  });
  disposables.push(scaleMat, spineMat, bellyMat, antlerMat, whiskerMat, eyeMat, fangMat, mouthInnerMat, finMat);

  // 1. Summoning Pillar (core + outer aura cone)
  const pillarCoreGeo = new THREE.CylinderGeometry(1.5, 2.35, 58, 20, 1, true);
  const pillarCoreMat = new THREE.MeshBasicMaterial({
    color: '#fef08a',
    transparent: true,
    opacity: 0.52,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const pillarCore = new THREE.Mesh(pillarCoreGeo, pillarCoreMat);
  pillarCore.position.y = 29;
  group.add(pillarCore);

  const pillarOuterGeo = new THREE.CylinderGeometry(4.8, 3.6, 58, 24, 1, true);
  const pillarOuterMat = new THREE.MeshBasicMaterial({
    color: '#f59e0b',
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const pillarOuter = new THREE.Mesh(pillarOuterGeo, pillarOuterMat);
  pillarOuter.position.y = 29;
  group.add(pillarOuter);
  disposables.push(pillarCoreGeo, pillarCoreMat, pillarOuterGeo, pillarOuterMat);

  // 2. Ground Arcane Rings
  const runeTex = createRuneRingTexture();
  const runeInnerGeo = new THREE.PlaneGeometry(8.5, 8.5);
  const runeInnerMat = new THREE.MeshBasicMaterial({
    map: runeTex,
    color: '#fde047',
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const runeInner = new THREE.Mesh(runeInnerGeo, runeInnerMat);
  runeInner.rotation.x = -Math.PI / 2;
  runeInner.position.y = 0.78;
  group.add(runeInner);

  const runeOuterGeo = new THREE.RingGeometry(4.6, 5.15, 36);
  const runeOuterMat = new THREE.MeshBasicMaterial({
    color: '#34d399',
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const runeOuter = new THREE.Mesh(runeOuterGeo, runeOuterMat);
  runeOuter.rotation.x = -Math.PI / 2;
  runeOuter.position.y = 0.82;
  group.add(runeOuter);
  disposables.push(runeTex, runeInnerGeo, runeInnerMat, runeOuterGeo, runeOuterMat);

  // 3. Overhead Storm Cloud Canopy
  const cloudCanopy = new THREE.Group();
  cloudCanopy.position.y = 48;
  const cloudTex = createCloudSwirlTexture();
  const cloudGeo = new THREE.PlaneGeometry(92, 92);
  const cloudMat = new THREE.MeshBasicMaterial({
    map: cloudTex,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const cloudLayer1 = new THREE.Mesh(cloudGeo, cloudMat);
  cloudLayer1.rotation.x = Math.PI / 2;
  const cloudLayer2 = new THREE.Mesh(cloudGeo, cloudMat);
  cloudLayer2.rotation.x = Math.PI / 2;
  cloudLayer2.position.y = 4.5;
  cloudLayer2.scale.set(1.28, 1.28, 1);
  cloudLayer2.rotation.z = 1.1;
  cloudCanopy.add(cloudLayer1, cloudLayer2);
  group.add(cloudCanopy);
  disposables.push(cloudTex, cloudGeo, cloudMat);

  // 4. Lights
  const dragonGlowLight = new THREE.PointLight('#fde047', 4.5, 42, 1.6);
  dragonGlowLight.position.set(0, 18, 4);
  group.add(dragonGlowLight);

  const cloudFlashLight = new THREE.PointLight('#86efac', 0.0, 75, 1.2);
  cloudFlashLight.position.set(0, 44, 0);
  group.add(cloudFlashLight);

  // 5. 7 Orbiting Dragon Balls
  const orbsGroup = new THREE.Group();
  orbsGroup.position.y = 1.3;
  const dbGeo = new THREE.SphereGeometry(0.46, 14, 12);
  const dbMat = new THREE.MeshStandardMaterial({
    color: '#f59e0b',
    emissive: '#fbbf24',
    emissiveIntensity: 1.4,
    roughness: 0.12,
    metalness: 0.25,
  });
  const dbHaloGeo = new THREE.SphereGeometry(0.84, 10, 8);
  const dbHaloMat = new THREE.MeshBasicMaterial({
    color: '#fef08a',
    transparent: true,
    opacity: 0.35,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const ball = new THREE.Group();
    ball.add(new THREE.Mesh(dbGeo, dbMat), new THREE.Mesh(dbHaloGeo, dbHaloMat));
    ball.position.set(Math.cos(a) * 2.1, 0, Math.sin(a) * 2.1);
    orbsGroup.add(ball);
  }
  group.add(orbsGroup);
  disposables.push(dbGeo, dbMat, dbHaloGeo, dbHaloMat);

  // 6. Dragon Body (Coiling S-curve Emerald Serpent)
  const dragonRoot = new THREE.Group();
  group.add(dragonRoot);

  const bodySegments: ShenlongRig['bodySegments'] = [];
  const segCount = 34;
  const segGeo = new THREE.SphereGeometry(1, 12, 10);
  const bellyGeo = new THREE.BoxGeometry(1.15, 0.42, 0.92);
  const ridgeGeo = new THREE.ConeGeometry(0.32, 1.35, 5);
  disposables.push(segGeo, bellyGeo, ridgeGeo);

  const curvePts: THREE.Vector3[] = [];
  for (let i = 0; i < segCount; i++) {
    const t = i / (segCount - 1); // 0 = neck behind head, 1 = tail inside pillar
    const angle = t * Math.PI * 3.25 - 0.35;
    const radius = 5.4 + Math.sin(t * Math.PI) * 3.4 - t * 3.2;
    const y = 30.5 - t * 26.5 + Math.sin(t * Math.PI * 3) * 1.45;
    curvePts.push(new THREE.Vector3(Math.sin(angle) * radius, y, Math.cos(angle) * radius));
  }
  const bodyCurve = new THREE.CatmullRomCurve3(curvePts);

  for (let i = 0; i < segCount; i++) {
    const t = i / (segCount - 1);
    const p = bodyCurve.getPoint(t);
    const tangent = bodyCurve.getTangent(t);
    const r = Math.max(0.55, 2.05 - Math.pow(t, 1.35) * 1.45);

    const segG = new THREE.Group();
    segG.position.copy(p);
    segG.lookAt(p.clone().add(tangent));

    const torso = new THREE.Mesh(segGeo, scaleMat);
    torso.scale.set(r * 0.96, r * 0.92, r * 1.25);
    segG.add(torso);

    // Cream-gold ridged belly scales
    const belly = new THREE.Mesh(bellyGeo, bellyMat);
    belly.scale.set(r * 0.95, r * 0.85, r * 1.05);
    belly.position.y = -r * 0.62;
    segG.add(belly);

    // Dark emerald dorsal crest spikes every segment
    const ridge = new THREE.Mesh(ridgeGeo, spineMat);
    ridge.scale.setScalar(r * 0.78);
    ridge.position.set(0, r * 0.98, 0);
    ridge.rotation.x = -0.35;
    segG.add(ridge);

    // Add 4 clawed dragon limbs (2 upper arms near neck, 2 lower legs)
    if (i === 5) {
      segG.add(
        buildClawedLimb(scaleMat, bellyMat, antlerMat, 1, disposables),
        buildClawedLimb(scaleMat, bellyMat, antlerMat, -1, disposables),
      );
    } else if (i === 18) {
      const hind = new THREE.Group();
      hind.scale.setScalar(0.84);
      hind.add(
        buildClawedLimb(scaleMat, bellyMat, antlerMat, 1, disposables),
        buildClawedLimb(scaleMat, bellyMat, antlerMat, -1, disposables),
      );
      segG.add(hind);
    }

    dragonRoot.add(segG);
    bodySegments.push({ group: segG, basePos: p.clone(), phase: i * 0.38 });
  }

  // Tail tuft
  const tailPt = bodyCurve.getPoint(1);
  const tailTuftGeo = new THREE.ConeGeometry(0.95, 3.2, 7);
  const tailTuft = new THREE.Mesh(tailTuftGeo, finMat);
  tailTuft.position.set(tailPt.x, tailPt.y - 1.2, tailPt.z);
  tailTuft.rotation.x = Math.PI;
  dragonRoot.add(tailTuft);
  disposables.push(tailTuftGeo);

  // 7. Iconic Sculpted Dragon Head (positioned at front of top coil facing forward)
  const headPos = bodyCurve.getPoint(0);
  const headGroup = new THREE.Group();
  headGroup.position.set(headPos.x, headPos.y + 0.85, headPos.z + 1.2);

  // Cranium / upper skull
  const skullGeo = new THREE.BoxGeometry(3.2, 2.1, 3.6);
  const skull = new THREE.Mesh(skullGeo, scaleMat);
  skull.position.set(0, 0.35, 0.2);
  headGroup.add(skull);

  // Sculpted tapered snout
  const snoutGeo = new THREE.BoxGeometry(2.45, 1.35, 3.4);
  const snout = new THREE.Mesh(snoutGeo, scaleMat);
  snout.position.set(0, 0.05, 3.15);
  headGroup.add(snout);

  // Flared nose bridge & nostrils
  const noseGeo = new THREE.BoxGeometry(2.65, 0.72, 1.05);
  const nose = new THREE.Mesh(noseGeo, finMat);
  nose.position.set(0, 0.35, 4.45);
  headGroup.add(nose);

  const nostrilGeo = new THREE.SphereGeometry(0.28, 7, 6);
  const lNostril = new THREE.Mesh(nostrilGeo, spineMat);
  lNostril.position.set(-0.78, 0.52, 4.78);
  const rNostril = new THREE.Mesh(nostrilGeo, spineMat);
  rNostril.position.set(0.78, 0.52, 4.78);
  headGroup.add(lNostril, rNostril);

  // Upper fangs
  const fangGeo = new THREE.ConeGeometry(0.18, 0.92, 6);
  const uFangPositions = [
    [-0.95, -0.82, 4.35],
    [0.95, -0.82, 4.35],
    [-0.45, -0.76, 4.65],
    [0.45, -0.76, 4.65],
    [-1.08, -0.72, 3.0],
    [1.08, -0.72, 3.0],
  ];
  for (const [fx, fy, fz] of uFangPositions) {
    const f = new THREE.Mesh(fangGeo, fangMat);
    f.position.set(fx, fy, fz);
    f.rotation.x = Math.PI;
    headGroup.add(f);
  }

  // Fierce glowing crimson eyes + heavy dark brow ridges
  const eyeGeo = new THREE.SphereGeometry(0.42, 10, 8);
  const browGeo = new THREE.BoxGeometry(1.18, 0.38, 1.35);
  const lEye = new THREE.Mesh(eyeGeo, eyeMat);
  lEye.position.set(-1.35, 0.78, 1.65);
  const rEye = new THREE.Mesh(eyeGeo, eyeMat);
  rEye.position.set(1.35, 0.78, 1.65);
  const lBrow = new THREE.Mesh(browGeo, spineMat);
  lBrow.position.set(-1.28, 1.25, 1.72);
  lBrow.rotation.set(0.15, 0, -0.26);
  const rBrow = new THREE.Mesh(browGeo, spineMat);
  rBrow.position.set(1.28, 1.25, 1.72);
  rBrow.rotation.set(0.15, 0, 0.26);
  headGroup.add(lEye, rEye, lBrow, rBrow);

  // Cheek fins / mane flares
  const cheekFinGeo = new THREE.ConeGeometry(0.95, 3.4, 5);
  for (const side of [-1, 1] as const) {
    for (let k = 0; k < 3; k++) {
      const cf = new THREE.Mesh(cheekFinGeo, k === 1 ? spineMat : finMat);
      cf.position.set(side * (1.85 + k * 0.2), 0.35 - k * 0.55, -0.5 - k * 0.4);
      cf.rotation.set(-0.9 - k * 0.15, 0, side * (-0.95 + k * 0.12));
      headGroup.add(cf);
    }
  }
  const crownCrestGeo = new THREE.ConeGeometry(0.7, 2.8, 5);
  for (let k = 0; k < 3; k++) {
    const cc = new THREE.Mesh(crownCrestGeo, spineMat);
    cc.position.set((k - 1) * 0.8, 1.75, -0.9);
    cc.rotation.x = -0.85;
    headGroup.add(cc);
  }

  // Branched ivory antlers
  const lAntler = buildAntler(antlerMat, -1, disposables);
  lAntler.position.set(-0.95, 1.35, -0.65);
  const rAntler = buildAntler(antlerMat, 1, disposables);
  rAntler.position.set(0.95, 1.35, -0.65);
  headGroup.add(lAntler, rAntler);

  // Long billowing golden whiskers
  const whiskers: THREE.Mesh[] = [];
  for (const side of [-1, 1] as const) {
    const wCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 1.15, 0.12, 4.45),
      new THREE.Vector3(side * 2.8, -0.3, 5.2),
      new THREE.Vector3(side * 4.7, -1.65, 3.85),
      new THREE.Vector3(side * 6.2, -0.9, 1.8),
      new THREE.Vector3(side * 7.6, -2.15, 0.4),
    ]);
    const wGeo = new THREE.TubeGeometry(wCurve, 18, 0.13, 6, false);
    const wMesh = new THREE.Mesh(wGeo, whiskerMat);
    headGroup.add(wMesh);
    whiskers.push(wMesh);
    disposables.push(wGeo);
  }

  // Articulated lower jaw (roaring animation!)
  const lowerJaw = new THREE.Group();
  lowerJaw.position.set(0, -0.58, 0.85);
  const jawGeo = new THREE.BoxGeometry(2.2, 0.72, 3.6);
  const jawMesh = new THREE.Mesh(jawGeo, bellyMat);
  jawMesh.position.set(0, -0.1, 1.75);
  const mouthGeo = new THREE.BoxGeometry(1.75, 0.3, 2.8);
  const mouthMesh = new THREE.Mesh(mouthGeo, mouthInnerMat);
  mouthMesh.position.set(0, 0.25, 1.65);
  lowerJaw.add(jawMesh, mouthMesh);
  for (const side of [-1, 1] as const) {
    const lf = new THREE.Mesh(fangGeo, fangMat);
    lf.scale.setScalar(0.8);
    lf.position.set(side * 0.78, 0.42, 3.15);
    lowerJaw.add(lf);
  }
  headGroup.add(lowerJaw);

  dragonRoot.add(headGroup);
  disposables.push(skullGeo, snoutGeo, noseGeo, nostrilGeo, fangGeo, eyeGeo, browGeo, cheekFinGeo, crownCrestGeo, jawGeo, mouthGeo);

  // 8. Rising Golden Energy Motes
  const moteCount = 90;
  const motePositions = new Float32Array(moteCount * 3);
  const moteBasePos = new Float32Array(moteCount * 3);
  const moteSpeeds = new Float32Array(moteCount);
  for (let i = 0; i < moteCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const rad = 1.6 + Math.random() * 11;
    const y = Math.random() * 38;
    motePositions[i * 3] = Math.cos(a) * rad;
    motePositions[i * 3 + 1] = y;
    motePositions[i * 3 + 2] = Math.sin(a) * rad;
    moteBasePos[i * 3] = motePositions[i * 3];
    moteBasePos[i * 3 + 1] = y;
    moteBasePos[i * 3 + 2] = motePositions[i * 3 + 2];
    moteSpeeds[i] = 2.6 + Math.random() * 5.0;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
  const moteMat = new THREE.PointsMaterial({
    color: '#fef08a',
    size: 0.62,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const motes = new THREE.Points(moteGeo, moteMat);
  group.add(motes);
  disposables.push(moteGeo, moteMat);

  // Initial hidden emergence state
  dragonRoot.scale.setScalar(0.05);
  dragonRoot.position.y = -8;

  return {
    group,
    dragonRoot,
    headGroup,
    lowerJaw,
    bodySegments,
    whiskers,
    orbsGroup,
    pillarCore,
    pillarOuter,
    runeInner,
    runeOuter,
    cloudCanopy,
    cloudFlashLight,
    dragonGlowLight,
    motes,
    moteBasePos,
    moteSpeeds,
    createdAt: Date.now(),
    durationMs,
    baseKeyIntensity,
    baseHemiIntensity,
    disposables,
  };
}

/**
 * Updates the multi-phase Shenlong summon animation.
 * Returns `true` when finished and ready to be disposed.
 */
export function updateShenlongRig(
  rig: ShenlongRig,
  nowMs: number,
  dt: number,
  keyLight: THREE.DirectionalLight,
  hemiLight: THREE.HemisphereLight,
): boolean {
  const elapsedSec = (nowMs - rig.createdAt) / 1000;
  const totalSec = rig.durationMs / 1000;
  const remainingSec = totalSec - elapsedSec;

  if (remainingSec <= 0) {
    keyLight.intensity = rig.baseKeyIntensity;
    hemiLight.intensity = rig.baseHemiIntensity;
    return true;
  }

  // Phase curves
  const cloudIn = Math.min(1, elapsedSec / 1.4);
  const fadeOut = remainingSec < 2.2 ? Math.max(0, remainingSec / 2.2) : 1;
  const easeOutCubic = (x: number) => 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 3);

  // Dragon emergence (0.9s -> 3.6s) & exit coil (last 2.2s)
  const emergeT = easeOutCubic((elapsedSec - 0.9) / 2.7);
  const exitLift = remainingSec < 2.2 ? (1 - fadeOut) * 14 : 0;
  const scaleAmt = Math.max(0.01, emergeT * fadeOut);

  rig.dragonRoot.scale.setScalar(scaleAmt);
  rig.dragonRoot.position.y = -10 * (1 - emergeT) + exitLift;
  rig.dragonRoot.rotation.y += dt * (emergeT < 0.98 ? 1.65 : 0.24);

  // Undulating coil wave along dragon body
  for (let i = 0; i < rig.bodySegments.length; i++) {
    const seg = rig.bodySegments[i];
    const wave = Math.sin(elapsedSec * 2.1 - seg.phase) * 0.42;
    const sway = Math.cos(elapsedSec * 1.45 - seg.phase * 0.7) * 0.34;
    seg.group.position.set(seg.basePos.x + sway, seg.basePos.y + wave, seg.basePos.z);
  }

  // Head breathing & roaring jaw
  rig.headGroup.rotation.x = Math.sin(elapsedSec * 1.3) * 0.08;
  rig.headGroup.rotation.y = Math.sin(elapsedSec * 0.9) * 0.14;
  const roarBurst = elapsedSec > 2.4 && elapsedSec < 5.0 ? Math.sin(((elapsedSec - 2.4) / 2.6) * Math.PI) : 0;
  rig.lowerJaw.rotation.x = 0.18 + roarBurst * 0.46 + Math.abs(Math.sin(elapsedSec * 1.7)) * 0.08;

  // Flowing golden whiskers
  for (let i = 0; i < rig.whiskers.length; i++) {
    const w = rig.whiskers[i];
    w.rotation.z = Math.sin(elapsedSec * 2.3 + i * Math.PI) * 0.09;
    w.rotation.y = Math.cos(elapsedSec * 1.6 + i) * 0.07;
  }

  // Orbiting 7 Dragon Balls rising into a floating crown
  const orbHeight = 1.3 + easeOutCubic(elapsedSec / 2.0) * 3.8;
  const orbRadius = 2.0 + Math.sin(elapsedSec * 1.2) * 0.25 + (1 - fadeOut) * 4.5;
  rig.orbsGroup.position.y = orbHeight;
  rig.orbsGroup.rotation.y += dt * (elapsedSec < 2.6 ? 3.8 : 1.05);
  rig.orbsGroup.children.forEach((child, idx) => {
    const a = (idx / 7) * Math.PI * 2;
    child.position.set(
      Math.cos(a) * orbRadius,
      Math.sin(elapsedSec * 2.8 + idx * 0.9) * 0.45,
      Math.sin(a) * orbRadius,
    );
  });

  // Pillar pulse
  const pillarPulse = 0.9 + Math.sin(elapsedSec * 6.5) * 0.15;
  const pillarFade = elapsedSec < 0.8 ? elapsedSec / 0.8 : fadeOut;
  (rig.pillarCore.material as THREE.MeshBasicMaterial).opacity = 0.48 * pillarFade * (0.65 + (1 - emergeT) * 0.35);
  (rig.pillarOuter.material as THREE.MeshBasicMaterial).opacity = 0.22 * pillarFade;
  rig.pillarCore.scale.set(pillarPulse, 1, pillarPulse);
  rig.pillarOuter.scale.set(1.0 + Math.sin(elapsedSec * 3.2) * 0.12, 1, 1.0 + Math.cos(elapsedSec * 3.2) * 0.12);

  // Rotating arcane ground rings
  rig.runeInner.rotation.z += dt * 0.9;
  rig.runeOuter.rotation.z -= dt * 0.55;
  (rig.runeInner.material as THREE.MeshBasicMaterial).opacity = 0.85 * pillarFade;
  (rig.runeOuter.material as THREE.MeshBasicMaterial).opacity = 0.65 * pillarFade;

  // Overhead storm clouds + soft lightning pulse
  rig.cloudCanopy.rotation.y += dt * 0.12;
  const cloudOpacity = 0.88 * cloudIn * fadeOut;
  rig.cloudCanopy.children.forEach((c) => {
    ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = cloudOpacity;
  });
  const flash = Math.sin(elapsedSec * 7.3) > 0.94 && Math.cos(elapsedSec * 13.7) > 0.55 ? 5.5 : 0;
  rig.cloudFlashLight.intensity = flash * fadeOut;
  rig.dragonGlowLight.intensity = (3.8 + Math.sin(elapsedSec * 3.1) * 0.9 + roarBurst * 2.5) * fadeOut;

  // Rising golden energy motes (zero GC)
  const posAttr = rig.motes.geometry.getAttribute('position') as THREE.BufferAttribute;
  const arr = posAttr.array as Float32Array;
  for (let i = 0; i < rig.moteSpeeds.length; i++) {
    let y = arr[i * 3 + 1] + rig.moteSpeeds[i] * dt;
    if (y > 40) y = 0.5;
    arr[i * 3 + 1] = y;
    const swirl = elapsedSec * 0.9 + i * 0.4;
    arr[i * 3] = rig.moteBasePos[i * 3] + Math.sin(swirl) * 0.8;
    arr[i * 3 + 2] = rig.moteBasePos[i * 3 + 2] + Math.cos(swirl) * 0.8;
  }
  posAttr.needsUpdate = true;
  (rig.motes.material as THREE.PointsMaterial).opacity = 0.82 * fadeOut;

  // Smooth sky darkening & daylight restore
  const targetDarkness = cloudIn * fadeOut;
  const targetKey = THREE.MathUtils.lerp(rig.baseKeyIntensity, 0.38, targetDarkness);
  const targetHemi = THREE.MathUtils.lerp(rig.baseHemiIntensity, 0.24, targetDarkness);
  keyLight.intensity = THREE.MathUtils.damp(keyLight.intensity, targetKey, 4.0, dt);
  hemiLight.intensity = THREE.MathUtils.damp(hemiLight.intensity, targetHemi, 4.0, dt);

  return false;
}

export function disposeShenlongRig(rig: ShenlongRig, scene: THREE.Scene): void {
  scene.remove(rig.group);
  for (const d of rig.disposables) {
    d.dispose();
  }
}
