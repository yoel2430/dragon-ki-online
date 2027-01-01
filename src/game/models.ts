import * as THREE from 'three';
import { APPEARANCE_PALETTES, RACE_CONFIGS, RARITY_CONFIG } from '../shared/gameConfig.ts';
import type {
  AppearanceConfig,
  DiscipleEquippedState,
  EquipmentRollData,
  EquippedState,
  ItemId,
  LootDrop,
  MobState,
  RaceId,
  ZoneNpc,
  ZonePortal,
} from '../shared/types.ts';
import { getContactShadowTexture, createNameplateSprite } from './textures.ts';

export interface FighterRig {
  group: THREE.Group;
  body: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  hairGroup: THREE.Group;
  giMat: THREE.MeshStandardMaterial;
  accentMat: THREE.MeshStandardMaterial;
  skinMat: THREE.MeshStandardMaterial;
  baseSkinColor: string;
  hairMat: THREE.MeshStandardMaterial;
  baseHairColor: string;
  eyeMat: THREE.MeshBasicMaterial;
  auraGroup: THREE.Group;
  auraInner: THREE.Mesh;
  auraOuter: THREE.Mesh;
  auraRing: THREE.Mesh;
  auraMatInner: THREE.MeshBasicMaterial;
  auraMatOuter: THREE.MeshBasicMaterial;
  auraRingMat: THREE.MeshBasicMaterial;
  lightningGroup: THREE.Group;
  shadow: THREE.Mesh;
  race: RaceId;
  transformed: boolean;
  gearMeshes: {
    scouterGroup: THREE.Group;
    scouterLensMat: THREE.MeshBasicMaterial;
    saiyanPlateGroup: THREE.Group;
    saiyanPlateMat: THREE.MeshStandardMaterial;
    trainingVestGroup: THREE.Group;
    trainingTrimMat: THREE.MeshStandardMaterial;
    pantsGuardsGroup: THREE.Group[];
    pantsGuardMat: THREE.MeshStandardMaterial;
    kiGlovesGroup: THREE.Group[];
    kiGloveMat: THREE.MeshStandardMaterial;
    gravityBootsGroup: THREE.Group[];
    gravityBootMat: THREE.MeshStandardMaterial;
    radarGroup: THREE.Group;
    radarScreenMat: THREE.MeshBasicMaterial;
    potaraEarringsGroup: THREE.Group;
  };
}

export interface FusionVisualState {
  active: boolean;
  kind: 'none' | 'pothala' | 'dance';
  partnerRace?: RaceId;
  partnerEquipped?: DiscipleEquippedState;
}

/**
 * Composite 10+ part procedural Dragon Ball warrior model pivot-grounded at y=0.
 */
export function buildFighterRig(race: RaceId, appearance?: AppearanceConfig): FighterRig {
  const cfg = RACE_CONFIGS[race];
  const pal = APPEARANCE_PALETTES[race];
  const skinColor = pal.skins[appearance?.skinIndex ?? 0] ?? cfg.skinColor;
  const hairColor = pal.hairs[appearance?.hairColorIndex ?? 0] ?? cfg.hairColor;
  const outfit = pal.outfits[appearance?.outfitIndex ?? 0] ?? { gi: cfg.giColor, accent: cfg.accentColor };

  const group = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 0.92;
  group.add(body);

  const giMat = new THREE.MeshStandardMaterial({
    color: outfit.gi,
    roughness: 0.72,
    metalness: race === 'saiyan' ? 0.25 : 0.05,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: outfit.accent,
    roughness: race === 'saiyan' ? 0.35 : 0.65,
    metalness: race === 'saiyan' ? 0.45 : 0.1,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: skinColor,
    roughness: 0.58,
    metalness: 0.02,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: hairColor,
    roughness: 0.38,
    metalness: 0.15,
    emissive: new THREE.Color('#000000'),
    emissiveIntensity: 0,
  });
  const bootMat = new THREE.MeshStandardMaterial({
    color: race === 'namekiano' ? '#7c2d12' : '#1e293b',
    roughness: 0.55,
    metalness: 0.18,
  });

  // 1. Torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.78, 0.38), giMat);
  torso.position.y = 0.36;
  torso.castShadow = true;
  torso.receiveShadow = true;
  body.add(torso);

  // 2. Chest armor / belt sash
  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.15, 0.42), accentMat);
  belt.position.y = 0.03;
  belt.castShadow = true;
  body.add(belt);

  if (race === 'saiyan') {
    // Saiyan battle armor breastplate + shoulder pads
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.52, 0.43), accentMat);
    plate.position.y = 0.46;
    plate.castShadow = true;
    body.add(plate);

    const padGeo = new THREE.BoxGeometry(0.32, 0.12, 0.44);
    const lPad = new THREE.Mesh(padGeo, accentMat);
    lPad.position.set(-0.44, 0.72, 0);
    lPad.rotation.z = 0.28;
    const rPad = new THREE.Mesh(padGeo, accentMat);
    rPad.position.set(0.44, 0.72, 0);
    rPad.rotation.z = -0.28;
    body.add(lPad, rPad);

    // Saiyan monkey tail wrapped behind
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.05, -0.18),
      new THREE.Vector3(0.28, 0.08, -0.45),
      new THREE.Vector3(0.48, 0.22, -0.32),
    ]);
    const tailMat = new THREE.MeshStandardMaterial({ color: '#713f12', roughness: 0.9 });
    const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 10, 0.045, 6, false), tailMat);
    body.add(tail);
  } else if (race === 'namekiano') {
    // White flowing shoulder mantle / cape collar
    const mantle = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.58, 0.26, 8), accentMat);
    mantle.position.y = 0.68;
    mantle.castShadow = true;
    body.add(mantle);

    const cape = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 1.05, 0.07),
      accentMat,
    );
    cape.position.set(0, 0.18, -0.25);
    cape.rotation.x = 0.14;
    cape.castShadow = true;
    body.add(cape);
  } else {
    // Terrícola martial arts emblem + sash knot
    const emblem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.05, 12),
      new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.5 }),
    );
    emblem.rotation.x = Math.PI / 2;
    emblem.position.set(0.16, 0.5, 0.2);
    body.add(emblem);
  }

  // 3. Head + eyes + brow
  const headGroup = new THREE.Group();
  headGroup.position.y = 1.02;
  body.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.29, 14, 12), skinMat);
  head.scale.set(0.95, 1.04, 0.94);
  head.castShadow = true;
  headGroup.add(head);

  const eyeMat = new THREE.MeshBasicMaterial({ color: '#0f172a' });
  const eyeGeo = new THREE.BoxGeometry(0.08, 0.05, 0.04);
  const lEye = new THREE.Mesh(eyeGeo, eyeMat);
  lEye.position.set(-0.09, 0.01, 0.26);
  const rEye = new THREE.Mesh(eyeGeo, eyeMat);
  rEye.position.set(0.09, 0.01, 0.26);
  headGroup.add(lEye, rEye);

  // Scouter Táctico (equipped accessory mesh on left ear + eye visor)
  const scouterGroup = new THREE.Group();
  scouterGroup.visible = false;
  const scouterBodyMat = new THREE.MeshStandardMaterial({
    color: '#e2e8f0',
    roughness: 0.25,
    metalness: 0.55,
  });
  const scouterEar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.18), scouterBodyMat);
  scouterEar.position.set(-0.29, 0.02, 0.03);
  const scouterBand = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.045, 0.06), scouterBodyMat);
  scouterBand.position.set(-0.18, 0.02, 0.24);
  const scouterLensMat = new THREE.MeshBasicMaterial({
    color: '#22c55e',
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
  });
  const scouterLens = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.025), scouterLensMat);
  scouterLens.position.set(-0.09, 0.01, 0.305);
  const scouterDot = new THREE.Mesh(
    new THREE.SphereGeometry(0.026, 6, 6),
    new THREE.MeshBasicMaterial({ color: '#ef4444' }),
  );
  scouterDot.position.set(-0.33, 0.06, 0.09);
  scouterGroup.add(scouterEar, scouterBand, scouterLens, scouterDot);
  headGroup.add(scouterGroup);

  // Twin luminous gold Potara earrings (visible during Potara fusion)
  const potaraEarringsGroup = new THREE.Group();
  potaraEarringsGroup.visible = false;
  const potaraEarMat = new THREE.MeshStandardMaterial({
    color: '#facc15',
    emissive: '#eab308',
    emissiveIntensity: 0.9,
    roughness: 0.15,
    metalness: 0.85,
  });
  for (const side of [-1, 1]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.01, 6, 12), potaraEarMat);
    ring.position.set(side * 0.28, -0.02, 0.03);
    ring.rotation.y = Math.PI / 2;
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 10), potaraEarMat);
    orb.position.set(side * 0.29, -0.08, 0.03);
    potaraEarringsGroup.add(ring, orb);
  }
  headGroup.add(potaraEarringsGroup);

  // 4. Race Hair / Antennae crown
  const hairGroup = new THREE.Group();
  headGroup.add(hairGroup);

  if (race === 'namekiano') {
    const antGeo = new THREE.ConeGeometry(0.032, 0.34, 6);
    const antL = new THREE.Mesh(antGeo, hairMat);
    antL.position.set(-0.11, 0.24, 0.18);
    antL.rotation.set(0.9, 0, 0.28);
    const antR = new THREE.Mesh(antGeo, hairMat);
    antR.position.set(0.11, 0.24, 0.18);
    antR.rotation.set(0.9, 0, -0.28);
    hairGroup.add(antL, antR);
  } else {
    // Stylized spiky anime hair cones
    const spikeConfigs =
      race === 'saiyan'
        ? [
            { pos: [0, 0.28, -0.05], rot: [-0.25, 0, 0], s: [0.18, 0.44, 0.18] },
            { pos: [-0.19, 0.22, -0.04], rot: [-0.2, 0, 0.65], s: [0.15, 0.38, 0.15] },
            { pos: [0.19, 0.22, -0.04], rot: [-0.2, 0, -0.65], s: [0.15, 0.38, 0.15] },
            { pos: [-0.26, 0.09, -0.08], rot: [-0.1, 0, 1.15], s: [0.13, 0.32, 0.13] },
            { pos: [0.26, 0.09, -0.08], rot: [-0.1, 0, -1.15], s: [0.13, 0.32, 0.13] },
            { pos: [0, 0.16, -0.24], rot: [-1.05, 0, 0], s: [0.19, 0.38, 0.19] },
            { pos: [0.06, 0.19, 0.14], rot: [0.85, 0, -0.25], s: [0.1, 0.24, 0.1] },
          ]
        : [
            { pos: [0, 0.25, -0.04], rot: [-0.2, 0, 0], s: [0.22, 0.3, 0.22] },
            { pos: [-0.16, 0.18, -0.05], rot: [-0.2, 0, 0.55], s: [0.16, 0.26, 0.16] },
            { pos: [0.16, 0.18, -0.05], rot: [-0.2, 0, -0.55], s: [0.16, 0.26, 0.16] },
            { pos: [0, 0.13, -0.2], rot: [-0.85, 0, 0], s: [0.18, 0.26, 0.18] },
          ];

    const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), hairMat);
    hairCap.position.set(0, 0.05, -0.04);
    hairGroup.add(hairCap);

    for (const sc of spikeConfigs) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 6), hairMat);
      spike.position.set(sc.pos[0], sc.pos[1], sc.pos[2]);
      spike.rotation.set(sc.rot[0], sc.rot[1], sc.rot[2]);
      spike.scale.set(sc.s[0], sc.s[1], sc.s[2]);
      spike.castShadow = true;
      hairGroup.add(spike);
    }
  }

  // 5. Articulated Arms + Wristbands + Fists
  const makeArm = (side: -1 | 1): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.46, 0.66, 0);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.48, 8), skinMat);
    upper.position.y = -0.22;
    upper.castShadow = true;
    pivot.add(upper);

    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.14, 8), accentMat);
    band.position.y = -0.44;
    pivot.add(band);

    const fist = new THREE.Mesh(new THREE.SphereGeometry(0.115, 8, 8), skinMat);
    fist.position.y = -0.56;
    fist.castShadow = true;
    pivot.add(fist);

    // Toggleable Ki Gloves gauntlet overlay
    const gloveMount = new THREE.Group();
    gloveMount.visible = false;
    const gloveMat = new THREE.MeshStandardMaterial({
      color: '#facc15',
      roughness: 0.28,
      metalness: 0.52,
      emissive: '#facc15',
      emissiveIntensity: 0.22,
    });
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.142, 0.136, 0.22, 10), gloveMat);
    cuff.position.y = -0.44;
    const knuckle = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.22), gloveMat);
    knuckle.position.y = -0.57;
    gloveMount.add(cuff, knuckle);
    pivot.add(gloveMount);
    pivot.userData.gloveMount = gloveMount;
    pivot.userData.gloveMat = gloveMat;
    return pivot;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  body.add(leftArm, rightArm);

  // 6. Articulated Legs + Boots
  const makeLeg = (side: -1 | 1): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.19, 0.0, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.56, 8), giMat);
    thigh.position.y = -0.28;
    thigh.castShadow = true;
    pivot.add(thigh);

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.32), bootMat);
    boot.position.set(0, -0.72, 0.04);
    boot.castShadow = true;
    pivot.add(boot);

    // Toggleable Heavy Pants armor knee/thigh guard
    const pantsMount = new THREE.Group();
    pantsMount.visible = false;
    const pantsMat = new THREE.MeshStandardMaterial({
      color: '#3b82f6',
      roughness: 0.45,
      metalness: 0.25,
    });
    const thighBand = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.148, 0.24, 10), pantsMat);
    thighBand.position.y = -0.24;
    const kneePad = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.14, 0.12), pantsMat);
    kneePad.position.set(0, -0.42, 0.11);
    pantsMount.add(thighBand, kneePad);
    pivot.add(pantsMount);
    pivot.userData.pantsMount = pantsMount;
    pivot.userData.pantsMat = pantsMat;

    // Toggleable Gravity Boots heavy cuffs
    const bootMount = new THREE.Group();
    bootMount.visible = false;
    const gBootMat = new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      roughness: 0.3,
      metalness: 0.6,
      emissive: '#0ea5e9',
      emissiveIntensity: 0.18,
    });
    const shinGuard = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.165, 0.19, 10), gBootMat);
    shinGuard.position.set(0, -0.56, 0.02);
    const heavyToe = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 0.38), gBootMat);
    heavyToe.position.set(0, -0.8, 0.06);
    bootMount.add(shinGuard, heavyToe);
    pivot.add(bootMount);
    pivot.userData.bootMount = bootMount;
    pivot.userData.gBootMat = gBootMat;
    return pivot;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  body.add(leftLeg, rightLeg);

  // Toggleable Armor Overlays (Saiyan Battle Armor vs Training Gi Vest)
  const saiyanPlateGroup = new THREE.Group();
  saiyanPlateGroup.visible = false;
  const saiyanPlateMat = new THREE.MeshStandardMaterial({
    color: '#f8fafc',
    roughness: 0.28,
    metalness: 0.45,
  });
  const sChest = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.56, 0.45), saiyanPlateMat);
  sChest.position.y = 0.47;
  const sTrimMat = new THREE.MeshStandardMaterial({
    color: '#eab308',
    roughness: 0.3,
    metalness: 0.6,
  });
  const sPauldronL = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.13, 0.46), sTrimMat);
  sPauldronL.position.set(-0.46, 0.74, 0);
  sPauldronL.rotation.z = 0.3;
  const sPauldronR = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.13, 0.46), sTrimMat);
  sPauldronR.position.set(0.46, 0.74, 0);
  sPauldronR.rotation.z = -0.3;
  const sCore = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 0.06), sTrimMat);
  sCore.position.set(0, 0.48, 0.23);
  saiyanPlateGroup.add(sChest, sPauldronL, sPauldronR, sCore);
  body.add(saiyanPlateGroup);

  const trainingVestGroup = new THREE.Group();
  trainingVestGroup.visible = false;
  const trainingTrimMat = new THREE.MeshStandardMaterial({
    color: '#1d4ed8',
    roughness: 0.5,
    metalness: 0.15,
  });
  const tSash = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.18, 0.46), trainingTrimMat);
  tSash.position.y = 0.03;
  const tCollar = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.14, 0.44), trainingTrimMat);
  tCollar.position.y = 0.72;
  const tKnot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.28, 0.08), trainingTrimMat);
  tKnot.position.set(0.18, -0.1, 0.24);
  tKnot.rotation.z = -0.25;
  trainingVestGroup.add(tSash, tCollar, tKnot);
  body.add(trainingVestGroup);

  // Toggleable Dragon Radar clipped on right hip
  const radarGroup = new THREE.Group();
  radarGroup.visible = false;
  radarGroup.position.set(0.41, 0.02, 0.14);
  const radarCase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 0.065, 16),
    new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.25, metalness: 0.5 }),
  );
  radarCase.rotation.x = Math.PI / 2;
  const radarTop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.035, 0.07, 8),
    new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.3, metalness: 0.7 }),
  );
  radarTop.position.set(0, 0.15, 0);
  const radarScreenMat = new THREE.MeshBasicMaterial({ color: '#22c55e' });
  const radarScreen = new THREE.Mesh(new THREE.CircleGeometry(0.11, 16), radarScreenMat);
  radarScreen.position.z = 0.036;
  const radarDot = new THREE.Mesh(
    new THREE.CircleGeometry(0.025, 8),
    new THREE.MeshBasicMaterial({ color: '#facc15' }),
  );
  radarDot.position.set(0.03, 0.025, 0.04);
  radarGroup.add(radarCase, radarTop, radarScreen, radarDot);
  body.add(radarGroup);

  // 7. Contact Shadow grounded at y=0.04
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.15, 2.15),
    new THREE.MeshBasicMaterial({
      map: getContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.8,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.04;
  group.add(shadow);

  // 8. Layered Energy Aura (hidden when calm, roars to life when charging/transformed!)
  const auraGroup = new THREE.Group();
  auraGroup.visible = false;
  group.add(auraGroup);

  const auraMatInner = new THREE.MeshBasicMaterial({
    color: cfg.auraColor,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const auraMatOuter = new THREE.MeshBasicMaterial({
    color: cfg.auraColor,
    transparent: true,
    opacity: 0.08,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const auraInner = new THREE.Mesh(new THREE.ConeGeometry(0.95, 3.1, 10, 1, true), auraMatInner);
  auraInner.position.y = 1.45;
  const auraOuter = new THREE.Mesh(new THREE.ConeGeometry(1.45, 3.9, 10, 1, true), auraMatOuter);
  auraOuter.position.y = 1.7;

  const auraRingMat = new THREE.MeshBasicMaterial({
    color: cfg.auraColor,
    transparent: true,
    opacity: 0.30,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const auraRing = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.55, 24), auraRingMat);
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.08;

  auraGroup.add(auraInner, auraOuter, auraRing);

  // Lightning arcs for SSJ / Mystic
  const lightningGroup = new THREE.Group();
  lightningGroup.visible = false;
  const boltMat = new THREE.MeshBasicMaterial({
    color: '#fef08a',
    blending: THREE.AdditiveBlending,
    transparent: true,
    opacity: 0.65,
  });
  for (let i = 0; i < 4; i++) {
    const pts = [
      new THREE.Vector3(0, 0.2, 0),
      new THREE.Vector3((Math.random() - 0.5) * 0.4, 0.9, (Math.random() - 0.5) * 0.4),
      new THREE.Vector3((Math.random() - 0.5) * 0.5, 1.6, (Math.random() - 0.5) * 0.5),
      new THREE.Vector3(0, 2.3, 0),
    ];
    const bolt = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 6, 0.032, 4, false),
      boltMat,
    );
    const angle = (i / 4) * Math.PI * 2;
    bolt.position.set(Math.cos(angle) * 0.78, 0.2, Math.sin(angle) * 0.78);
    lightningGroup.add(bolt);
  }
  auraGroup.add(lightningGroup);

  return {
    group,
    body,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    hairGroup,
    giMat,
    accentMat,
    skinMat,
    baseSkinColor: skinColor,
    hairMat,
    baseHairColor: hairColor,
    eyeMat,
    auraGroup,
    auraInner,
    auraOuter,
    auraRing,
    auraMatInner,
    auraMatOuter,
    auraRingMat,
    lightningGroup,
    shadow,
    race,
    transformed: false,
    gearMeshes: {
      scouterGroup,
      scouterLensMat,
      saiyanPlateGroup,
      saiyanPlateMat,
      trainingVestGroup,
      trainingTrimMat,
      pantsGuardsGroup: [leftLeg.userData.pantsMount as THREE.Group, rightLeg.userData.pantsMount as THREE.Group],
      pantsGuardMat: leftLeg.userData.pantsMat as THREE.MeshStandardMaterial,
      kiGlovesGroup: [leftArm.userData.gloveMount as THREE.Group, rightArm.userData.gloveMount as THREE.Group],
      kiGloveMat: leftArm.userData.gloveMat as THREE.MeshStandardMaterial,
      gravityBootsGroup: [leftLeg.userData.bootMount as THREE.Group, rightLeg.userData.bootMount as THREE.Group],
      gravityBootMat: leftLeg.userData.gBootMat as THREE.MeshStandardMaterial,
      radarGroup,
      radarScreenMat,
      potaraEarringsGroup,
    },
  };
}

function resolveOutfitPalette(
  equipped: EquippedState | DiscipleEquippedState | undefined,
  baseGi: string,
  baseAccent: string,
): { gi: string; accent: string } {
  let giColor = baseGi;
  let accentColor = baseAccent;
  if (equipped?.armor === 'armadura_divina_yardrat') {
    giColor = '#4c1d95';
    accentColor = '#facc15';
  } else if (equipped?.armor === 'armadura_dios_destruccion') {
    giColor = '#3b0764';
    accentColor = '#e879f9';
  } else if (equipped?.armor === 'ropa_broly_legendario') {
    giColor = '#dc2626';
    accentColor = '#a3e635';
  } else if (equipped?.armor === 'coraza_cell') {
    giColor = '#15803d';
    accentColor = '#a855f7';
  } else if (equipped?.armor === 'armadura_cooler') {
    giColor = '#581c87';
    accentColor = '#f8fafc';
  } else if (equipped?.armor === 'armadura_freezer') {
    giColor = '#f8fafc';
    accentColor = '#7e22ce';
  } else if (equipped?.armor === 'traje_ginyu') {
    giColor = '#1e1b4b';
    accentColor = '#facc15';
  } else if (equipped?.armor === 'chaqueta_androide') {
    giColor = '#1d4ed8';
    accentColor = '#0f172a';
  } else if (equipped?.armor === 'armadura_raditz') {
    giColor = '#1e293b';
    accentColor = '#dc2626';
  } else if (equipped?.armor === 'traje_tao_pai_pai') {
    giColor = '#db2777';
    accentColor = '#0f172a';
  } else if (equipped?.armor === 'armadura_saiyan') {
    giColor = '#1e293b';
    accentColor = '#eab308';
  } else if (equipped?.armor === 'traje_entrenamiento') {
    giColor = '#ea580c';
    accentColor = '#1d4ed8';
  }
  if (!equipped?.armor) {
    if (equipped?.pants === 'pantalones_broly') accentColor = '#dc2626';
    else if (equipped?.pants === 'pantalones_majin_buu') accentColor = '#ec4899';
    else if (equipped?.pants === 'pantalones_entrenamiento') accentColor = '#2563eb';
  }
  if (
    equipped?.gloves === 'guantes_ki' ||
    equipped?.gloves === 'guantes_espirales' ||
    equipped?.boots === 'botas_gravedad' ||
    equipped?.boots === 'botas_teletransporte'
  ) {
    accentColor =
      equipped?.armor === 'armadura_divina_yardrat'
        ? '#f472b6'
        : equipped?.armor === 'armadura_saiyan'
          ? '#38bdf8'
          : '#facc15';
  }
  return { gi: giColor, accent: accentColor };
}

function blendHex(hexA: string, hexB: string, ratio: number): string {
  const cA = new THREE.Color(hexA);
  const cB = new THREE.Color(hexB);
  cA.lerp(cB, ratio);
  return `#${cA.getHexString()}`;
}

export function applyAppearanceToRig(
  rig: FighterRig,
  race: RaceId,
  appearance?: AppearanceConfig,
  equipped?: EquippedState,
  equipmentMeta?: Partial<Record<ItemId, EquipmentRollData>>,
  fusionVisual?: FusionVisualState,
): void {
  const pal = APPEARANCE_PALETTES[race];
  const cfg = RACE_CONFIGS[race];
  const skin = pal.skins[appearance?.skinIndex ?? 0] ?? cfg.skinColor;
  const hair = pal.hairs[appearance?.hairColorIndex ?? 0] ?? cfg.hairColor;
  const outfit = pal.outfits[appearance?.outfitIndex ?? 0] ?? { gi: cfg.giColor, accent: cfg.accentColor };
  rig.skinMat.color.set(skin);
  rig.hairMat.color.set(hair);
  rig.baseHairColor = hair;

  const isFused = Boolean(fusionVisual?.active);
  const pEq = isFused ? fusionVisual?.partnerEquipped : undefined;
  const partnerRaceCfg = fusionVisual?.partnerRace ? RACE_CONFIGS[fusionVisual.partnerRace] : cfg;

  // Player base palette
  const basePalette = resolveOutfitPalette(equipped, outfit.gi, outfit.accent);
  let giColor = basePalette.gi;
  let accentColor = basePalette.accent;

  // Merge visible 3D equipment slots from disciple when fused so both outfits visibly mix
  const effectiveEquipped: EquippedState = isFused
    ? {
        ...equipped,
        armor: equipped?.armor ?? pEq?.armor,
        pants: equipped?.pants ?? pEq?.pants,
        gloves: equipped?.gloves ?? pEq?.gloves,
        boots: equipped?.boots ?? pEq?.boots,
        radar: equipped?.radar ?? pEq?.radar,
      }
    : equipped ?? {};

  if (isFused) {
    const partnerPalette = resolveOutfitPalette(pEq, partnerRaceCfg.giColor, partnerRaceCfg.accentColor);
    if (fusionVisual?.kind === 'dance') {
      // Metamoru Dance vest: iconic dark vest blended with partner accent & gold trim
      giColor = blendHex('#18181b', partnerPalette.gi, 0.3);
      accentColor = blendHex('#facc15', partnerPalette.accent, 0.42);
    } else if (fusionVisual?.kind === 'pothala') {
      // Potara: true 50/50 mix of both fighters' armor & accent colors with royal gold tint
      giColor = blendHex(basePalette.gi, partnerPalette.gi, 0.5);
      accentColor = blendHex(blendHex(basePalette.accent, partnerPalette.accent, 0.55), '#facc15', 0.25);
    }
  }

  rig.giMat.color.set(giColor);
  rig.accentMat.color.set(accentColor);

  const armorMeta = equipped?.armor ? equipmentMeta?.[equipped.armor] : undefined;
  if (armorMeta && armorMeta.rarity !== 'comun') {
    const rHex = RARITY_CONFIG[armorMeta.rarity].colorHex;
    rig.giMat.emissive.set(rHex);
    rig.giMat.emissiveIntensity = Math.min(0.45, 0.08 + armorMeta.stars * 0.045);
    rig.accentMat.emissive.set(rHex);
    rig.accentMat.emissiveIntensity = Math.min(0.5, 0.1 + armorMeta.stars * 0.05);
  } else if (isFused) {
    const fHex = fusionVisual?.kind === 'pothala' ? '#facc15' : '#38bdf8';
    rig.giMat.emissive.set(fHex);
    rig.giMat.emissiveIntensity = 0.12;
    rig.accentMat.emissive.set(fHex);
    rig.accentMat.emissiveIntensity = 0.22;
  } else {
    rig.giMat.emissive.set('#000000');
    rig.giMat.emissiveIntensity = 0;
    rig.accentMat.emissive.set('#000000');
    rig.accentMat.emissiveIntensity = 0;
  }

  // Toggle visible 3D gear meshes for all 6 equipment slots (blended when fused)
  const gm = rig.gearMeshes;
  if (!gm) return;

  // Potara earrings visible on both ears during Potara Fusion
  gm.potaraEarringsGroup.visible = Boolean(isFused && fusionVisual?.kind === 'pothala');

  // 1. Armor overlay (mix both shoulder/chest plates & training vest when fused!)
  const hasSaiyanArmorSelf =
    equipped?.armor === 'armadura_saiyan' || equipped?.armor === 'armadura_divina_yardrat';
  const hasSaiyanArmorPartner =
    pEq?.armor === 'armadura_saiyan' || pEq?.armor === 'armadura_divina_yardrat';
  const hasTrainingGiSelf = equipped?.armor === 'traje_entrenamiento';
  const hasTrainingGiPartner = pEq?.armor === 'traje_entrenamiento';
  gm.saiyanPlateGroup.visible = Boolean(hasSaiyanArmorSelf || (isFused && hasSaiyanArmorPartner));
  gm.trainingVestGroup.visible = Boolean(
    hasTrainingGiSelf || (isFused && (hasTrainingGiPartner || fusionVisual?.kind === 'dance')),
  );
  if (isFused) {
    const pPal = resolveOutfitPalette(pEq, partnerRaceCfg.giColor, partnerRaceCfg.accentColor);
    gm.saiyanPlateMat.color.set(blendHex('#f8fafc', pPal.gi, 0.35));
    gm.trainingTrimMat.color.set(blendHex('#facc15', pPal.accent, 0.4));
  } else {
    gm.saiyanPlateMat.color.set('#f8fafc');
    gm.trainingTrimMat.color.set('#facc15');
  }
  if (armorMeta && armorMeta.rarity !== 'comun') {
    const aHex = RARITY_CONFIG[armorMeta.rarity].colorHex;
    gm.saiyanPlateMat.emissive.set(aHex);
    gm.saiyanPlateMat.emissiveIntensity = Math.min(0.45, 0.12 + armorMeta.stars * 0.04);
    gm.trainingTrimMat.emissive.set(aHex);
    gm.trainingTrimMat.emissiveIntensity = Math.min(0.42, 0.1 + armorMeta.stars * 0.04);
  } else if (isFused) {
    const fHex = fusionVisual?.kind === 'pothala' ? '#facc15' : '#38bdf8';
    gm.saiyanPlateMat.emissive.set(fHex);
    gm.saiyanPlateMat.emissiveIntensity = 0.2;
    gm.trainingTrimMat.emissive.set(fHex);
    gm.trainingTrimMat.emissiveIntensity = 0.24;
  } else {
    gm.saiyanPlateMat.emissive.set('#000000');
    gm.saiyanPlateMat.emissiveIntensity = 0;
    gm.trainingTrimMat.emissive.set('#000000');
    gm.trainingTrimMat.emissiveIntensity = 0;
  }

  // 2. Scouter Táctico (accessory slot)
  const hasScouter = Boolean(effectiveEquipped.accessory);
  gm.scouterGroup.visible = hasScouter;
  if (hasScouter) {
    const sMeta = effectiveEquipped.accessory ? equipmentMeta?.[effectiveEquipped.accessory] : undefined;
    gm.scouterLensMat.color.set(
      sMeta && sMeta.rarity !== 'comun' ? RARITY_CONFIG[sMeta.rarity].colorHex : '#22c55e',
    );
  }

  // 3. Heavy Pants (pants slot)
  const hasPants = Boolean(effectiveEquipped.pants);
  const pMeta = effectiveEquipped.pants ? equipmentMeta?.[effectiveEquipped.pants] : undefined;
  let pColor = pMeta && pMeta.rarity !== 'comun' ? RARITY_CONFIG[pMeta.rarity].colorHex : '#2563eb';
  if (isFused && pEq?.pants) {
    const pPartnerCol =
      pEq.pants === 'pantalones_broly'
        ? '#dc2626'
        : pEq.pants === 'pantalones_majin_buu'
          ? '#ec4899'
          : '#38bdf8';
    pColor = equipped?.pants ? blendHex(pColor, pPartnerCol, 0.5) : pPartnerCol;
  }
  for (const pm of gm.pantsGuardsGroup) {
    pm.visible = hasPants;
    pm.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshStandardMaterial) {
        obj.material.color.set(pColor);
        obj.material.emissive.set(
          pMeta && pMeta.rarity !== 'comun' ? pColor : isFused ? pColor : '#000000',
        );
        obj.material.emissiveIntensity = pMeta && pMeta.rarity !== 'comun' ? 0.25 : isFused ? 0.16 : 0;
      }
    });
  }

  // 4. Ki Gloves (gloves slot)
  const hasGloves = Boolean(effectiveEquipped.gloves);
  const gMeta = effectiveEquipped.gloves ? equipmentMeta?.[effectiveEquipped.gloves] : undefined;
  let gColor = gMeta && gMeta.rarity !== 'comun' ? RARITY_CONFIG[gMeta.rarity].colorHex : '#facc15';
  if (isFused && pEq?.gloves) {
    const gPartnerCol = pEq.gloves === 'guantes_espirales' ? '#c084fc' : '#38bdf8';
    gColor = equipped?.gloves ? blendHex(gColor, gPartnerCol, 0.5) : gPartnerCol;
  }
  for (const gg of gm.kiGlovesGroup) {
    gg.visible = hasGloves;
    gg.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshStandardMaterial) {
        obj.material.color.set(gColor);
        obj.material.emissive.set(gColor);
        obj.material.emissiveIntensity = gMeta && gMeta.rarity !== 'comun' ? 0.42 : 0.22;
      }
    });
  }

  // 5. Gravity Boots (boots slot)
  const hasBoots = Boolean(effectiveEquipped.boots);
  const bMeta = effectiveEquipped.boots ? equipmentMeta?.[effectiveEquipped.boots] : undefined;
  let bColor = bMeta && bMeta.rarity !== 'comun' ? RARITY_CONFIG[bMeta.rarity].colorHex : '#38bdf8';
  if (isFused && pEq?.boots) {
    const bPartnerCol = pEq.boots === 'botas_teletransporte' ? '#f472b6' : '#facc15';
    bColor = equipped?.boots ? blendHex(bColor, bPartnerCol, 0.5) : bPartnerCol;
  }
  for (const bg of gm.gravityBootsGroup) {
    bg.visible = hasBoots;
    bg.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshStandardMaterial) {
        obj.material.color.set(bColor);
        obj.material.emissive.set(bColor);
        obj.material.emissiveIntensity = bMeta && bMeta.rarity !== 'comun' ? 0.36 : 0.2;
      }
    });
  }

  // 6. Dragon Radar (radar slot)
  const hasRadar = Boolean(effectiveEquipped.radar);
  gm.radarGroup.visible = hasRadar;
  if (hasRadar) {
    const rMeta = effectiveEquipped.radar ? equipmentMeta?.[effectiveEquipped.radar] : undefined;
    gm.radarScreenMat.color.set(
      rMeta && rMeta.rarity !== 'comun' ? RARITY_CONFIG[rMeta.rarity].colorHex : '#22c55e',
    );
  }
}

export interface MobRig {
  group: THREE.Group;
  body: THREE.Group;
  primaryMat: THREE.MeshStandardMaterial;
  telegraphRing: THREE.Mesh;
  hpBg: THREE.Mesh;
  hpFill: THREE.Mesh;
  hpGroup: THREE.Group;
  shadow: THREE.Mesh;
  lockRing: THREE.Mesh;
  alertGroup?: THREE.Group;
  alertFill?: THREE.Mesh;
  alertIconSprite?: THREE.Sprite;
  alertBubbleSprite?: THREE.Sprite | null;
  lastAlertText?: string;
}

function addHairSpikes(
  parent: THREE.Group,
  yBase: number,
  mat: THREE.Material,
  configs: Array<{ pos: [number, number, number]; rot: [number, number, number]; s: [number, number, number] }>,
  addCap = true,
  capRadius = 0.31,
): void {
  if (addCap) {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(capRadius, 12, 10), mat);
    cap.position.set(0, yBase + 0.05, -0.04);
    parent.add(cap);
  }
  for (const sc of configs) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 6), mat);
    spike.position.set(sc.pos[0], yBase + sc.pos[1], sc.pos[2]);
    spike.rotation.set(sc.rot[0], sc.rot[1], sc.rot[2]);
    spike.scale.set(sc.s[0], sc.s[1], sc.s[2]);
    spike.castShadow = true;
    parent.add(spike);
  }
}

function addCurvedTail(
  parent: THREE.Group,
  mat: THREE.Material,
  points: Array<[number, number, number]>,
  radius = 0.05,
  stingerMat?: THREE.Material,
): void {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
  const tail = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, radius, 6, false), mat);
  tail.castShadow = true;
  parent.add(tail);
  if (stingerMat) {
    const last = points[points.length - 1];
    const stinger = new THREE.Mesh(new THREE.ConeGeometry(radius * 1.45, radius * 4.5, 6), stingerMat);
    stinger.position.set(last[0], last[1] + radius * 1.4, last[2] - radius * 0.4);
    stinger.rotation.x = -0.35;
    parent.add(stinger);
  }
}

function addSaiyanArmor(
  parent: THREE.Group,
  torsoW: number,
  torsoH: number,
  torsoY: number,
  plateMat: THREE.Material,
  strapMat: THREE.Material,
  withTassets = true,
  widePads = true,
): void {
  const chest = new THREE.Mesh(new THREE.BoxGeometry(torsoW + 0.08, torsoH * 0.64, 0.56), plateMat);
  chest.position.y = torsoY + torsoH * 0.14;
  chest.castShadow = true;
  parent.add(chest);

  // Chest straps
  for (const s of [-1, 1]) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.11, torsoH * 0.66, 0.58), strapMat);
    strap.position.set(s * (torsoW * 0.28), torsoY + torsoH * 0.14, 0);
    parent.add(strap);
  }

  // Upturned Saiyan/Freezer shoulder pauldrons
  const padW = widePads ? 0.42 : 0.28;
  const padGeo = new THREE.BoxGeometry(padW, 0.13, 0.54);
  for (const s of [-1, 1]) {
    const pad = new THREE.Mesh(padGeo, plateMat);
    pad.position.set(s * (torsoW * 0.54 + padW * 0.22), torsoY + torsoH * 0.46, 0);
    pad.rotation.z = -s * 0.28;
    pad.castShadow = true;
    parent.add(pad);
  }

  if (withTassets) {
    for (const s of [-1, 1]) {
      const hip = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.28, 0.5), plateMat);
      hip.position.set(s * (torsoW * 0.36), torsoY - torsoH * 0.44, 0);
      hip.rotation.z = s * 0.22;
      parent.add(hip);
    }
  }
}

function addAnimeEyes(
  parent: THREE.Group,
  headY: number,
  zOffset: number,
  eyeColor: string,
  browColor: string,
  fierce = true,
  spread = 0.1,
): void {
  const scleraMat = new THREE.MeshBasicMaterial({ color: '#f8fafc' });
  const irisMat = new THREE.MeshBasicMaterial({ color: eyeColor });
  const browMat = new THREE.MeshBasicMaterial({ color: browColor });
  for (const s of [-1, 1]) {
    const white = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.065, 0.03), scleraMat);
    white.position.set(s * spread, headY + 0.01, zOffset);
    const iris = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, 0.035), irisMat);
    iris.position.set(s * (spread - 0.01), headY + 0.01, zOffset + 0.008);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.032, 0.04), browMat);
    brow.position.set(s * spread, headY + 0.062, zOffset + 0.012);
    brow.rotation.z = fierce ? s * -0.26 : s * 0.06;
    parent.add(white, iris, brow);
  }
}

function addScouter(parent: THREE.Group, headY: number, headR: number, lensColor: string, side: -1 | 1 = 1): void {
  const frameMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.3, metalness: 0.65 });
  const lensMat = new THREE.MeshStandardMaterial({
    color: lensColor,
    emissive: lensColor,
    emissiveIntensity: 1.0,
    roughness: 0.08,
    metalness: 0.25,
    transparent: true,
    opacity: 0.78,
  });
  const ear = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.14, 0.14), frameMat);
  ear.position.set(side * (headR + 0.02), headY + 0.02, 0.04);
  const lens = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.11, 0.04), lensMat);
  lens.position.set(side * (headR * 0.42), headY + 0.02, headR + 0.03);
  parent.add(ear, lens);
}

function addCellWings(parent: THREE.Group, y: number, shellMat: THREE.Material, innerMat: THREE.Material): void {
  for (const s of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.08, 0.07), shellMat);
    wing.position.set(s * 0.34, y, -0.34);
    wing.rotation.set(0.18, -s * 0.26, -s * 0.22);
    wing.castShadow = true;
    const inset = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.76, 0.08), innerMat);
    inset.position.set(s * 0.34, y - 0.02, -0.36);
    inset.rotation.copy(wing.rotation);
    parent.add(wing, inset);
  }
}

export function buildMobRig(mob: MobState): MobRig {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  const tpl = mob.templateId;
  const primaryMat = new THREE.MeshStandardMaterial({
    color: mob.primaryColor,
    roughness: mob.archetype === 'soldier' || mob.archetype === 'boss' ? 0.34 : 0.68,
    metalness: mob.archetype === 'soldier' || mob.archetype === 'boss' ? 0.38 : 0.08,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: mob.accentColor,
    roughness: 0.38,
    metalness: 0.26,
  });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.72, metalness: 0.1 });
  const whiteArmorMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.24, metalness: 0.45 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.22, metalness: 0.8 });
  const peachSkinMat = new THREE.MeshStandardMaterial({ color: '#f1c29b', roughness: 0.64, metalness: 0.02 });
  const redMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.42, metalness: 0.18 });

  const makeHumanoidLimbs = (
    torsoW: number,
    torsoY: number,
    torsoH: number,
    armMat: THREE.Material,
    glovesMat: THREE.Material,
    pantsMat: THREE.Material,
    bootsMat: THREE.Material,
    armRadius = 0.12,
    legRadius = 0.135,
  ) => {
    for (const s of [-1, 1]) {
      // Arm
      const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(armRadius, armRadius * 0.88, 0.56, 8), armMat);
      upperArm.position.set(s * (torsoW * 0.5 + armRadius + 0.06), torsoY + torsoH * 0.16, 0.08);
      upperArm.rotation.set(0.28, 0, s * -0.14);
      upperArm.castShadow = true;
      const glove = new THREE.Mesh(new THREE.CylinderGeometry(armRadius * 0.96, armRadius * 0.9, 0.24, 8), glovesMat);
      glove.position.set(s * (torsoW * 0.5 + armRadius + 0.1), torsoY - 0.12, 0.19);
      glove.rotation.x = 0.35;
      const fist = new THREE.Mesh(new THREE.SphereGeometry(armRadius * 0.98, 8, 8), glovesMat);
      fist.position.set(s * (torsoW * 0.5 + armRadius + 0.11), torsoY - 0.24, 0.24);
      body.add(upperArm, glove, fist);

      // Leg + Boot
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(legRadius, legRadius * 0.85, 0.58, 8), pantsMat);
      leg.position.set(s * (torsoW * 0.26), 0.44, 0);
      leg.castShadow = true;
      const boot = new THREE.Mesh(new THREE.BoxGeometry(legRadius * 1.9, 0.3, legRadius * 2.4), bootsMat);
      boot.position.set(s * (torsoW * 0.26), 0.15, 0.06);
      boot.castShadow = true;
      body.add(leg, boot);
    }
  };

  if (tpl === 'wolf') {
    // Cyber-Ki Wolf with legs, snout, ears, mane & bushy tail
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.58, 1.38), primaryMat);
    torso.position.y = 0.78;
    torso.castShadow = true;
    const chestMane = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 0), accentMat);
    chestMane.scale.set(1, 0.95, 0.8);
    chestMane.position.set(0, 0.88, 0.56);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.44, 0.58), primaryMat);
    head.position.set(0, 1.0, 0.86);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.4), primaryMat);
    snout.position.set(0, 0.92, 1.24);
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.08), darkMat);
    nose.position.set(0, 0.98, 1.44);
    body.add(torso, chestMane, head, snout, nose);

    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.3, 5), primaryMat);
      ear.position.set(s * 0.18, 1.3, 0.8);
      ear.rotation.z = s * -0.18;
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 0.05), new THREE.MeshBasicMaterial({ color: '#38bdf8' }));
      eye.position.set(s * 0.16, 1.08, 1.15);
      body.add(ear, eye);
      for (const lz of [-0.46, 0.42]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.62, 7), primaryMat);
        leg.position.set(s * 0.26, 0.31, lz);
        leg.castShadow = true;
        body.add(leg);
      }
    }
    addCurvedTail(body, accentMat, [[0, 0.82, -0.68], [0, 1.08, -1.08], [0, 1.28, -1.24]], 0.11);
  } else if (tpl === 'saibaman') {
    // Classic Dragon Ball Saibaman: bulbous ridged green head, hunched body, sharp claws, red eyes
    primaryMat.color.set('#65a30d');
    primaryMat.roughness = 0.48;
    primaryMat.metalness = 0.1;
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), primaryMat);
    torso.scale.set(1.05, 1.0, 0.78);
    torso.position.y = 0.92;
    torso.castShadow = true;
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), new THREE.MeshStandardMaterial({ color: '#bef264', roughness: 0.58 }));
    belly.position.set(0, 0.88, 0.18);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.44, 14, 12), primaryMat);
    head.scale.set(1.06, 1.08, 1.02);
    head.position.set(0, 1.56, 0.08);
    head.castShadow = true;
    // Cranial ridges/bulbs
    for (const s of [-1, 0, 1]) {
      const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.22, 0.62), new THREE.MeshStandardMaterial({ color: '#4d7c0f', roughness: 0.55 }));
      ridge.position.set(s * 0.2, 1.88, 0.04);
      ridge.rotation.z = s * -0.35;
      body.add(ridge);
    }
    // Red fierce eyes & jagged mouth
    const eyeMat = new THREE.MeshBasicMaterial({ color: '#dc2626' });
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), eyeMat);
      eye.scale.set(1.2, 0.72, 0.6);
      eye.position.set(s * 0.17, 1.58, 0.44);
      eye.rotation.z = s * -0.32;
      body.add(eye);
    }
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.1, 0.08), darkMat);
    mouth.position.set(0, 1.38, 0.46);
    const teeth = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.035, 0.09), whiteArmorMat);
    teeth.position.set(0, 1.39, 0.47);
    body.add(torso, belly, head, mouth, teeth);
    makeHumanoidLimbs(0.74, 0.92, 0.78, primaryMat, new THREE.MeshStandardMaterial({ color: '#365314', roughness: 0.45 }), primaryMat, new THREE.MeshStandardMaterial({ color: '#3f6212', roughness: 0.5 }), 0.11, 0.12);
  } else if (tpl === 'bandit') {
    // Red Ribbon Army Soldier: tactical armor, RR helmet/cap, emblem, belt & blaster rifle
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.88, 0.44), primaryMat);
    torso.position.y = 1.1;
    torso.castShadow = true;
    const vest = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.62, 0.48), darkMat);
    vest.position.y = 1.16;
    const belt = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.14, 0.5), goldMat);
    belt.position.y = 0.72;
    const rrBadge = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 12), redMat);
    rrBadge.rotation.x = Math.PI / 2;
    rrBadge.position.set(0.18, 1.24, 0.25);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), peachSkinMat);
    head.position.y = 1.82;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.31, 0.18, 12), redMat);
    cap.position.y = 1.98;
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.05, 0.22), darkMat);
    brim.position.set(0, 1.91, 0.22);
    // Visor goggles
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.1, 0.12), new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#991b1b', emissiveIntensity: 0.7, roughness: 0.12, metalness: 0.7 }));
    visor.position.set(0, 1.82, 0.25);
    // Rifle blaster held on right side
    const rifle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.92), new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.3, metalness: 0.78 }));
    rifle.position.set(0.54, 1.0, 0.48);
    const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.22, 8), goldMat);
    muzzle.rotation.x = Math.PI / 2;
    muzzle.position.set(0.54, 1.0, 0.98);
    body.add(torso, vest, belt, rrBadge, head, cap, brim, visor, rifle, muzzle);
    makeHumanoidLimbs(0.76, 1.1, 0.88, primaryMat, darkMat, darkMat, darkMat);
  } else if (tpl === 'ogre') {
    // Bulky Nappa/Mecha-Ogre Bruiser with giant pauldrons & horned helmet
    const torso = new THREE.Mesh(new THREE.BoxGeometry(1.06, 1.08, 0.62), primaryMat);
    torso.position.y = 1.18;
    torso.castShadow = true;
    body.add(torso);
    addSaiyanArmor(body, 1.06, 1.08, 1.18, new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.32, metalness: 0.6 }), goldMat, true, true);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), primaryMat);
    head.position.y = 2.02;
    addAnimeEyes(body, 2.04, 0.31, '#facc15', '#0f172a', true, 0.11);
    for (const s of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.44, 6), whiteArmorMat);
      horn.position.set(s * 0.24, 2.34, 0.06);
      horn.rotation.set(0.25, 0, -s * 0.48);
      body.add(horn);
    }
    const belt = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.16, 0.66), goldMat);
    belt.position.y = 0.7;
    body.add(head, belt);
    makeHumanoidLimbs(1.06, 1.18, 1.08, primaryMat, new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.38, metalness: 0.55 }), darkMat, new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.42, metalness: 0.4 }), 0.16, 0.17);
  } else if (tpl === 'soldier') {
    // Classic Frieza Force Soldier: white/purple battle armor, curved scouter & tail
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.9, 0.48), primaryMat);
    torso.position.y = 1.12;
    torso.castShadow = true;
    body.add(torso);
    addSaiyanArmor(body, 0.8, 0.9, 1.12, whiteArmorMat, new THREE.MeshStandardMaterial({ color: '#7c3aed', roughness: 0.35, metalness: 0.3 }), true, true);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), primaryMat);
    head.position.y = 1.86;
    const helmetRidge = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.56), whiteArmorMat);
    helmetRidge.position.set(0, 2.1, -0.02);
    addAnimeEyes(body, 1.88, 0.27, '#ef4444', '#0f172a', true, 0.095);
    addScouter(body, 1.86, 0.3, '#22c55e', 1);
    addCurvedTail(body, primaryMat, [[0, 0.82, -0.22], [0.35, 0.78, -0.62], [0.58, 0.96, -0.5]], 0.055);
    body.add(head, helmetRidge);
    makeHumanoidLimbs(0.8, 1.12, 0.9, primaryMat, whiteArmorMat, darkMat, whiteArmorMat);
  } else if (tpl === 'elite') {
    // Namekian / Zarbon Elite Warrior: shoulder mantle, cape, pointed ears/antennae & ki gauntlets
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.96, 0.46), primaryMat);
    torso.position.y = 1.14;
    torso.castShadow = true;
    const mantle = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.64, 0.28, 8), whiteArmorMat);
    mantle.position.y = 1.54;
    const cape = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.38, 0.08), whiteArmorMat);
    cape.position.set(0, 0.94, -0.32);
    cape.rotation.x = 0.16;
    const sash = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.16, 0.5), goldMat);
    sash.position.y = 0.7;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), primaryMat);
    head.position.y = 1.9;
    addAnimeEyes(body, 1.92, 0.27, '#fde047', '#0f172a', true, 0.1);
    for (const s of [-1, 1]) {
      const crest = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.4, 6), accentMat);
      crest.position.set(s * 0.16, 2.22, 0.14);
      crest.rotation.set(0.65, 0, -s * 0.35);
      body.add(crest);
    }
    body.add(torso, mantle, cape, sash, head);
    makeHumanoidLimbs(0.84, 1.14, 0.96, primaryMat, goldMat, darkMat, whiteArmorMat);
  } else if (tpl === 'broly_base') {
    // Broly (Base Form): muscular restrained Saiyan with wild black hair, golden crown diadem with crimson gem, neck collar & red sash
    const torsoMat = peachSkinMat;
    const blackHairMat = new THREE.MeshStandardMaterial({
      color: '#09090b',
      roughness: 0.36,
      metalness: 0.2,
    });
    const gemMat = new THREE.MeshStandardMaterial({
      color: '#ef4444',
      emissive: '#dc2626',
      emissiveIntensity: 0.9,
      roughness: 0.16,
      metalness: 0.35,
    });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.94, 1.04, 0.56), torsoMat);
    torso.position.y = 1.2;
    torso.castShadow = true;
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.065, 8, 16), goldMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 1.72;
    const collarGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), gemMat);
    collarGem.position.set(0, 1.72, 0.29);
    const sash = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.24, 0.6), redMat);
    sash.position.y = 0.72;
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.46, 0.1), redMat);
    flap.position.set(0, 0.48, 0.3);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), torsoMat);
    head.position.y = 2.02;
    addAnimeEyes(body, 2.04, 0.27, '#0f172a', '#22c55e', true, 0.1);
    // Golden power-suppressing crown/diadem with central red gem
    const diadem = new THREE.Mesh(
      new THREE.TorusGeometry(0.29, 0.036, 8, 18, Math.PI * 1.15),
      goldMat,
    );
    diadem.rotation.set(Math.PI / 2, 0, Math.PI * -0.075);
    diadem.position.set(0, 2.18, 0.02);
    const crownGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), gemMat);
    crownGem.position.set(0, 2.19, 0.31);
    addHairSpikes(
      body,
      2.06,
      blackHairMat,
      [
        { pos: [0, 0.34, -0.06], rot: [-0.36, 0, 0], s: [0.22, 0.56, 0.2] },
        { pos: [-0.22, 0.28, -0.05], rot: [-0.28, 0, 0.58], s: [0.18, 0.48, 0.18] },
        { pos: [0.22, 0.28, -0.05], rot: [-0.28, 0, -0.58], s: [0.18, 0.48, 0.18] },
        { pos: [-0.3, 0.12, -0.1], rot: [-0.22, 0, 1.02], s: [0.15, 0.42, 0.15] },
        { pos: [0.3, 0.12, -0.1], rot: [-0.22, 0, -1.02], s: [0.15, 0.42, 0.15] },
        { pos: [0, 0.16, -0.26], rot: [-1.18, 0, 0], s: [0.22, 0.54, 0.2] },
      ],
      true,
      0.32,
    );
    body.add(torso, collar, collarGem, sash, flap, head, diadem, crownGem);
    makeHumanoidLimbs(0.94, 1.2, 1.02, torsoMat, goldMat, whiteArmorMat, goldMat, 0.15, 0.16);
  } else if (tpl === 'super_broly' || tpl === 'super_broly_ssj') {
    // Legendary Super Saiyan Broly: giant ripped torso, gold collar, red sash, massive neon lime-gold spiky hair
    const torsoMat = peachSkinMat;
    const limeHairMat = new THREE.MeshStandardMaterial({
      color: '#a3e635',
      emissive: '#84cc16',
      emissiveIntensity: 0.65,
      roughness: 0.25,
      metalness: 0.2,
    });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.1, 0.64), torsoMat);
    torso.position.y = 1.24;
    torso.castShadow = true;
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.08, 8, 16), goldMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 1.78;
    const sash = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.28, 0.68), redMat);
    sash.position.y = 0.7;
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.52, 0.12), redMat);
    flap.position.set(0, 0.44, 0.34);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), torsoMat);
    head.position.y = 2.08;
    addAnimeEyes(body, 2.1, 0.29, '#f8fafc', '#a3e635', true, 0.11);
    addHairSpikes(
      body,
      2.12,
      limeHairMat,
      [
        { pos: [0, 0.4, -0.05], rot: [-0.28, 0, 0], s: [0.24, 0.62, 0.22] },
        { pos: [-0.24, 0.32, -0.04], rot: [-0.22, 0, 0.65], s: [0.2, 0.54, 0.2] },
        { pos: [0.24, 0.32, -0.04], rot: [-0.22, 0, -0.65], s: [0.2, 0.54, 0.2] },
        { pos: [-0.34, 0.16, -0.08], rot: [-0.15, 0, 1.15], s: [0.16, 0.46, 0.16] },
        { pos: [0.34, 0.16, -0.08], rot: [-0.15, 0, -1.15], s: [0.16, 0.46, 0.16] },
        { pos: [0, 0.22, -0.28], rot: [-1.1, 0, 0], s: [0.25, 0.56, 0.22] },
      ],
      true,
      0.34,
    );
    body.add(torso, collar, sash, flap, head);
    makeHumanoidLimbs(1.12, 1.24, 1.1, torsoMat, goldMat, whiteArmorMat, goldMat, 0.18, 0.18);
  } else if (tpl === 'super_cooler') {
    // Cooler Final Form: sleek metallic purple/white bio-armor, faceplate, crown horns & spiked tail
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.06, 0.54), primaryMat);
    torso.position.y = 1.22;
    torso.castShadow = true;
    addSaiyanArmor(body, 0.92, 1.06, 1.22, whiteArmorMat, new THREE.MeshStandardMaterial({ color: '#c026d3', roughness: 0.22, metalness: 0.4 }), true, true);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), primaryMat);
    head.position.y = 2.02;
    const faceplate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.26, 0.3), whiteArmorMat);
    faceplate.position.set(0, 1.94, 0.18);
    addAnimeEyes(body, 2.08, 0.29, '#ef4444', '#ffffff', true, 0.11);
    for (const s of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.52, 6), whiteArmorMat);
      horn.position.set(s * 0.28, 2.32, -0.04);
      horn.rotation.set(-0.2, 0, -s * 0.55);
      body.add(horn);
    }
    addCurvedTail(body, whiteArmorMat, [[0, 0.85, -0.26], [0.42, 0.72, -0.78], [0.76, 1.1, -0.68]], 0.085);
    body.add(torso, head, faceplate);
    makeHumanoidLimbs(0.92, 1.22, 1.06, primaryMat, whiteArmorMat, primaryMat, whiteArmorMat, 0.14, 0.15);
  } else if (tpl === 'cell_perfecto' || tpl === 'cell_jr' || tpl === 'boss_cell') {
    // Cell Perfecto / Cell Jr.: spotted emerald/blue carapace, twin tall crown crests, insectoid wings & stinger tail
    const isJr = tpl === 'cell_jr';
    const carapaceColor = isJr ? '#0284c7' : '#10b981';
    const shellMat = new THREE.MeshStandardMaterial({ color: carapaceColor, roughness: 0.26, metalness: 0.38 });
    const darkCarapace = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.28, metalness: 0.48 });
    const faceMat = new THREE.MeshStandardMaterial({ color: isJr ? '#e0f2fe' : '#f1f5f9', roughness: 0.48, metalness: 0.06 });

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.96, 0.48), shellMat);
    torso.position.y = 1.16;
    torso.castShadow = true;
    const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.54, 0.52), darkCarapace);
    chestPlate.position.y = 1.28;
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), new THREE.MeshStandardMaterial({ color: isJr ? '#38bdf8' : '#a3e635', emissive: isJr ? '#0ea5e9' : '#65a30d', emissiveIntensity: 0.8 }));
    core.position.set(0, 1.32, 0.24);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), faceMat);
    head.position.y = 1.92;
    // Tall signature flared crown horns
    for (const s of [-1, 1]) {
      const crest = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.72, 0.34), darkCarapace);
      crest.position.set(s * 0.26, 2.26, -0.02);
      crest.rotation.set(-0.08, 0, -s * 0.34);
      crest.castShadow = true;
      body.add(crest);
    }
    const crownMid = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.2, 0.36), shellMat);
    crownMid.position.set(0, 2.22, -0.04);
    addAnimeEyes(body, 1.94, 0.28, isJr ? '#ef4444' : '#a855f7', '#0f172a', true, 0.1);
    addCellWings(body, 1.22, darkCarapace, shellMat);
    addCurvedTail(body, shellMat, [[0, 0.85, -0.24], [0, 0.92, -0.82], [0, 1.56, -0.96]], 0.065, goldMat);
    body.add(torso, chestPlate, core, head, crownMid);
    makeHumanoidLimbs(0.82, 1.16, 0.96, shellMat, darkCarapace, shellMat, darkCarapace, 0.12, 0.13);
  } else if (tpl === 'androide_18_mob') {
    // Sleek Bio-Android Fighter (Android 17/18 style)
    const jacketMat = new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.6, metalness: 0.08 });
    const hairMat = new THREE.MeshStandardMaterial({ color: '#fde047', roughness: 0.32, metalness: 0.2 });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.86, 0.42), darkMat);
    torso.position.y = 1.1;
    const jacket = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.5, 0.45), jacketMat);
    jacket.position.y = 1.28;
    const belt = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.12, 0.46), goldMat);
    belt.position.y = 0.72;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 12, 10), peachSkinMat);
    head.position.y = 1.82;
    addAnimeEyes(body, 1.84, 0.25, '#38bdf8', '#b45309', true, 0.09);
    addHairSpikes(
      body,
      1.86,
      hairMat,
      [
        { pos: [-0.22, 0.06, 0.04], rot: [0.1, 0, 0.42], s: [0.14, 0.42, 0.18] },
        { pos: [0.22, 0.06, 0.04], rot: [0.1, 0, -0.42], s: [0.14, 0.42, 0.18] },
        { pos: [0, 0.22, -0.14], rot: [-0.55, 0, 0], s: [0.22, 0.32, 0.18] },
      ],
      true,
      0.29,
    );
    const scanner = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.06), new THREE.MeshBasicMaterial({ color: '#f43f5e' }));
    scanner.position.set(0.11, 1.84, 0.27);
    body.add(torso, jacket, belt, head, scanner);
    makeHumanoidLimbs(0.74, 1.1, 0.86, peachSkinMat, redMat, jacketMat, darkMat);
  } else if (tpl === 'majin_buu' || tpl === 'majin_guard') {
    // Majin Buu / Majin Guard: pink rubbery body, iconic curved head tentacle, cape, golden M-belt & baggy pants
    const pinkMat = new THREE.MeshStandardMaterial({ color: '#f472b6', roughness: 0.45, metalness: 0.05 });
    const capeMat = new THREE.MeshStandardMaterial({ color: '#7e22ce', roughness: 0.72, metalness: 0.05 });
    const isBuu = tpl === 'majin_buu';
    const torso = new THREE.Mesh(new THREE.SphereGeometry(isBuu ? 0.56 : 0.46, 14, 12), pinkMat);
    torso.scale.set(1.06, 1.1, 0.85);
    torso.position.y = 1.16;
    torso.castShadow = true;
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(isBuu ? 0.54 : 0.45, isBuu ? 0.56 : 0.47, 0.18, 16), darkMat);
    belt.position.y = 0.74;
    const mBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.1), goldMat);
    mBuckle.position.set(0, 0.74, isBuu ? 0.52 : 0.43);
    const cape = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.38, 0.08), capeMat);
    cape.position.set(0, 1.0, -0.36);
    cape.rotation.x = 0.2;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), pinkMat);
    head.position.y = 1.94;
    // Signature curved Majin head tentacle!
    addCurvedTail(body, pinkMat, [[0, 2.22, -0.02], [0, 2.66, -0.18], [0, 2.52, -0.62]], 0.075);
    addAnimeEyes(body, 1.96, 0.29, '#0f172a', '#831843', true, 0.1);
    body.add(torso, belt, mBuckle, cape, head);
    makeHumanoidLimbs(0.92, 1.18, 0.92, pinkMat, goldMat, whiteArmorMat, goldMat, 0.14, 0.18);
  } else if (tpl === 'dabura_minion') {
    // Demon King Dabura style: crimson skin, horns, goatee, dark cape & golden clasp
    const skin = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.55, metalness: 0.05 });
    const capeMat = new THREE.MeshStandardMaterial({ color: '#1e1b4b', roughness: 0.72 });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.88, 1.0, 0.5), new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.45, metalness: 0.22 }));
    torso.position.y = 1.16;
    const cape = new THREE.Mesh(new THREE.BoxGeometry(1.06, 1.48, 0.09), capeMat);
    cape.position.set(0, 0.96, -0.32);
    cape.rotation.x = 0.15;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.31, 12, 10), skin);
    head.position.y = 1.96;
    const beard = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.34, 6), darkMat);
    beard.rotation.x = Math.PI;
    beard.position.set(0, 1.72, 0.22);
    for (const s of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.42, 6), whiteArmorMat);
      horn.position.set(s * 0.24, 2.28, 0.02);
      horn.rotation.set(0.2, 0, -s * 0.42);
      body.add(horn);
    }
    addAnimeEyes(body, 1.98, 0.28, '#facc15', '#0f172a', true, 0.1);
    const sword = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.25, 0.16), new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.18, metalness: 0.9 }));
    sword.position.set(0.62, 1.12, 0.18);
    sword.rotation.x = 0.55;
    body.add(torso, cape, head, beard, sword);
    makeHumanoidLimbs(0.88, 1.16, 1.0, skin, goldMat, new THREE.MeshStandardMaterial({ color: '#0369a1', roughness: 0.5 }), goldMat);
  } else if (tpl === 'dios_aprendiz') {
    // Angel/Kai Apprentice with glowing divine halo ring behind neck
    const robeMat = new THREE.MeshStandardMaterial({ color: '#4c1d95', roughness: 0.55, metalness: 0.18 });
    const hairMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', emissive: '#94a3b8', emissiveIntensity: 0.25, roughness: 0.28, metalness: 0.35 });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.98, 0.48), robeMat);
    torso.position.y = 1.16;
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.08, 8, 20), new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0284c7', emissiveIntensity: 0.55, roughness: 0.18 }));
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 1.62;
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.055, 8, 24), goldMat);
    halo.position.set(0, 2.02, -0.34);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.5 }));
    head.position.y = 1.94;
    addHairSpikes(
      body,
      1.98,
      hairMat,
      [
        { pos: [0, 0.32, -0.02], rot: [-0.2, 0, 0], s: [0.18, 0.46, 0.18] },
        { pos: [-0.2, 0.24, -0.04], rot: [-0.15, 0, 0.55], s: [0.14, 0.38, 0.14] },
        { pos: [0.2, 0.24, -0.04], rot: [-0.15, 0, -0.55], s: [0.14, 0.38, 0.14] },
      ],
    );
    addAnimeEyes(body, 1.96, 0.27, '#e879f9', '#0f172a', true, 0.1);
    body.add(torso, collar, halo, head);
    makeHumanoidLimbs(0.82, 1.16, 0.98, robeMat, goldMat, darkMat, whiteArmorMat);
  } else if (tpl === 'titan_destruccion') {
    // Beerus-inspired God of Destruction: tall pointed jackal ears, Egyptian gold/cyan collar, Hakai halo & sleek tail
    const skinMat = new THREE.MeshStandardMaterial({ color: '#7e22ce', roughness: 0.5, metalness: 0.12 });
    const cyanMat = new THREE.MeshStandardMaterial({ color: '#06b6d4', roughness: 0.28, metalness: 0.45 });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.04, 0.48), skinMat);
    torso.position.y = 1.2;
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.68, 0.2, 10), goldMat);
    collar.position.y = 1.66;
    const collarTrim = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.055, 8, 20), cyanMat);
    collarTrim.rotation.x = Math.PI / 2;
    collarTrim.position.y = 1.68;
    const sash = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.22, 0.54), cyanMat);
    sash.position.y = 0.72;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), skinMat);
    head.scale.set(0.9, 1.05, 1.12);
    head.position.y = 2.04;
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.62, 6), skinMat);
      ear.position.set(s * 0.2, 2.52, -0.02);
      ear.rotation.z = -s * 0.22;
      body.add(ear);
    }
    addAnimeEyes(body, 2.06, 0.34, '#facc15', '#0f172a', true, 0.11);
    addCurvedTail(body, skinMat, [[0, 0.8, -0.22], [0.36, 0.72, -0.7], [0.62, 1.04, -0.62]], 0.055);
    body.add(torso, collar, collarTrim, sash, head);
    makeHumanoidLimbs(0.86, 1.2, 1.04, skinMat, goldMat, darkMat, goldMat);
  } else if (tpl === 'rr_comandante_rojo') {
    // Red Ribbon Commander Red: crimson officer trenchcoat, peaked cap, eye patch & plasma cannon arm
    const coatMat = new THREE.MeshStandardMaterial({ color: '#b91c1c', roughness: 0.45, metalness: 0.18 });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.88, 1.06, 0.52), coatMat);
    torso.position.y = 1.12;
    const belt = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.16, 0.56), goldMat);
    belt.position.y = 0.72;
    const epauletsL = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.48), goldMat);
    epauletsL.position.set(-0.52, 1.62, 0);
    const epauletsR = epauletsL.clone();
    epauletsR.position.x = 0.52;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), peachSkinMat);
    head.position.y = 1.92;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.3, 0.22, 12), coatMat);
    cap.position.y = 2.18;
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.26), darkMat);
    brim.position.set(0, 2.08, 0.26);
    const patch = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.11, 0.06), darkMat);
    patch.position.set(-0.1, 1.94, 0.29);
    const eyeGlow = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 0.06), new THREE.MeshBasicMaterial({ color: '#facc15' }));
    eyeGlow.position.set(0.1, 1.94, 0.29);
    const cannon = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 1.05, 10), new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.26, metalness: 0.8 }));
    cannon.rotation.x = Math.PI / 2;
    cannon.position.set(0.62, 1.1, 0.54);
    body.add(torso, belt, epauletsL, epauletsR, head, cap, brim, patch, eyeGlow, cannon);
    makeHumanoidLimbs(0.88, 1.12, 1.06, coatMat, darkMat, darkMat, darkMat);
  } else if (tpl === 'rr_general_blue') {
    // General Blue: blue RR officer uniform, golden cuffs, parted blonde anime hair & scarf
    const uniMat = new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.44, metalness: 0.2 });
    const hairMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.3, metalness: 0.25 });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.96, 0.46), uniMat);
    torso.position.y = 1.14;
    const belt = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.14, 0.5), goldMat);
    belt.position.y = 0.72;
    const scarf = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.92, 0.1), redMat);
    scarf.position.set(0, 1.18, -0.32);
    scarf.rotation.x = 0.25;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.29, 12, 10), peachSkinMat);
    head.position.y = 1.88;
    addAnimeEyes(body, 1.9, 0.27, '#0ea5e9', '#a16207', true, 0.1);
    addHairSpikes(body, 1.94, hairMat, [
      { pos: [-0.14, 0.24, 0.04], rot: [0.1, 0, 0.45], s: [0.16, 0.34, 0.2] },
      { pos: [0.14, 0.24, 0.04], rot: [0.1, 0, -0.45], s: [0.16, 0.34, 0.2] },
      { pos: [0, 0.2, -0.18], rot: [-0.65, 0, 0], s: [0.22, 0.32, 0.18] },
    ]);
    body.add(torso, belt, scarf, head);
    makeHumanoidLimbs(0.82, 1.14, 0.96, uniMat, whiteArmorMat, uniMat, darkMat);
  } else if (tpl === 'rr_tao_pai_pai' || tpl === 'boss_tao_pai_pai') {
    // Tao Pai Pai: magenta kung-fu robe, long black braided ponytail, mustache & flying log glow
    const robeMat = new THREE.MeshStandardMaterial({ color: '#db2777', roughness: 0.62, metalness: 0.06 });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.82, 1.0, 0.46), robeMat);
    torso.position.y = 1.14;
    const sash = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.16, 0.5), darkMat);
    sash.position.y = 0.72;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.29, 12, 10), peachSkinMat);
    head.position.y = 1.88;
    const stache = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.08), darkMat);
    stache.position.set(0, 1.76, 0.28);
    addAnimeEyes(body, 1.9, 0.27, '#0f172a', '#0f172a', true, 0.1);
    // Long iconic braided ponytail down back
    addCurvedTail(body, darkMat, [[0, 2.02, -0.24], [0, 1.56, -0.34], [0, 0.98, -0.28]], 0.065);
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 2.4, 10), new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.75 }));
    pillar.rotation.x = Math.PI / 2;
    pillar.position.y = 0.18;
    body.add(torso, sash, head, stache, pillar);
    makeHumanoidLimbs(0.82, 1.14, 1.0, robeMat, darkMat, darkMat, whiteArmorMat);
  } else if (tpl === 'rr_androide_16') {
    // Android 16: towering green armor chestplate, dark undersuit, bright orange flattop hair & red arm cannons
    const greenArmor = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.3, metalness: 0.48 });
    const orangeHair = new THREE.MeshStandardMaterial({ color: '#ea580c', roughness: 0.36, metalness: 0.15 });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(1.02, 1.1, 0.58), darkMat);
    torso.position.y = 1.22;
    addSaiyanArmor(body, 1.02, 1.1, 1.22, greenArmor, goldMat, false, true);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), peachSkinMat);
    head.position.y = 2.08;
    const flatTop = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.34, 0.42), orangeHair);
    flatTop.position.set(0, 2.38, -0.02);
    addAnimeEyes(body, 2.1, 0.29, '#38bdf8', '#ea580c', true, 0.11);
    for (const s of [-1, 1]) {
      const gauntlet = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.62, 10), redMat);
      gauntlet.position.set(s * 0.72, 1.08, 0.18);
      gauntlet.rotation.x = 0.35;
      body.add(gauntlet);
    }
    body.add(torso, head, flatTop);
    makeHumanoidLimbs(1.02, 1.22, 1.1, darkMat, redMat, darkMat, greenArmor, 0.16, 0.17);
  } else if (tpl === 'boss_rey_ox') {
    // Rey Ox (Ox-King): towering broad giant, viking horned helmet, round dark shades, bushy beard, armor vest & giant battle axe
    const tunicMat = new THREE.MeshStandardMaterial({ color: '#991b1b', roughness: 0.72, metalness: 0.06 });
    const helmMat = new THREE.MeshStandardMaterial({ color: '#4d7c0f', roughness: 0.42, metalness: 0.32 });
    const beardMat = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.88, metalness: 0.04 });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.16, 0.74), tunicMat);
    torso.position.y = 1.22;
    torso.castShadow = true;
    const vest = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.78, 0.78), darkMat);
    vest.position.y = 1.38;
    const belt = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.2, 0.8), goldMat);
    belt.position.y = 0.72;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 14, 12), peachSkinMat);
    head.position.y = 2.08;
    // Huge bushy black beard
    const beard = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.46, 0.38), beardMat);
    beard.position.set(0, 1.82, 0.24);
    // Dark round sunglasses
    const shadeMat = new THREE.MeshStandardMaterial({ color: '#09090b', roughness: 0.15, metalness: 0.85 });
    for (const s of [-1, 1]) {
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.06, 10), shadeMat);
      lens.rotation.x = Math.PI / 2;
      lens.position.set(s * 0.15, 2.12, 0.36);
      body.add(lens);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.05), goldMat);
    bridge.position.set(0, 2.12, 0.36);
    // Horned Viking helmet
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), helmMat);
    helm.position.y = 2.14;
    const helmRim = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.06, 8, 18), goldMat);
    helmRim.rotation.x = Math.PI / 2;
    helmRim.position.y = 2.16;
    for (const s of [-1, 1]) {
      addCurvedTail(
        body,
        whiteArmorMat,
        [[s * 0.38, 2.28, 0.02], [s * 0.68, 2.48, 0.04], [s * 0.78, 2.86, -0.04]],
        0.075,
        goldMat,
      );
    }
    // Giant battle axe
    const handle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 2.35, 8),
      new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.75 }),
    );
    handle.position.set(0.84, 1.38, 0.38);
    handle.rotation.set(0.32, 0, -0.18);
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.62, 0.1),
      new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.2, metalness: 0.88 }),
    );
    blade.position.set(1.06, 2.24, 0.68);
    blade.rotation.set(0.32, 0, -0.18);
    body.add(torso, vest, belt, head, beard, bridge, helm, helmRim, handle, blade);
    makeHumanoidLimbs(1.18, 1.22, 1.16, peachSkinMat, darkMat, tunicMat, darkMat, 0.18, 0.2);
  } else if (tpl === 'boss_mr_popo') {
    // Mr. Popo: stout iconic genie attendant of Kami's Lookout
    const popoSkinMat = new THREE.MeshStandardMaterial({ color: '#0a0d14', roughness: 0.42, metalness: 0.14 });
    const vestMat = new THREE.MeshStandardMaterial({ color: '#b91c1c', roughness: 0.58, metalness: 0.08 });
    const sashMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.45, metalness: 0.28 });
    const rubyMat = new THREE.MeshStandardMaterial({
      color: '#ef4444',
      emissive: '#991b1b',
      emissiveIntensity: 0.85,
      roughness: 0.15,
      metalness: 0.35,
    });
    const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.28 });
    const lipMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.38 });

    // Round barrel torso (dark chest visible through open red vest)
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.62, 14, 12), popoSkinMat);
    belly.scale.set(1.06, 0.96, 0.92);
    belly.position.y = 1.16;
    belly.castShadow = true;

    // Sleeveless red genie vest with gold trim edges
    const vestLeft = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.82, 0.72), vestMat);
    vestLeft.position.set(-0.36, 1.32, -0.04);
    vestLeft.castShadow = true;
    const vestRight = vestLeft.clone();
    vestRight.position.x = 0.36;
    const vestBack = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.82, 0.28), vestMat);
    vestBack.position.set(0, 1.32, -0.34);
    const trimL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.84, 0.76), sashMat);
    trimL.position.set(-0.18, 1.32, -0.02);
    const trimR = trimL.clone();
    trimR.position.x = 0.18;

    // Thick yellow waist sash + hanging front cloth
    const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.68, 0.22, 16), sashMat);
    sash.position.y = 0.78;
    const sashKnot = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, 0.12), sashMat);
    sashKnot.position.set(0, 0.64, 0.6);

    // Billowing white genie trousers
    const pantL = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10), whiteArmorMat);
    pantL.scale.set(0.95, 1.18, 0.95);
    pantL.position.set(-0.32, 0.44, 0);
    pantL.castShadow = true;
    const pantR = pantL.clone();
    pantR.position.x = 0.32;

    // Curled golden genie slippers
    for (const s of [-1, 1]) {
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.44), goldMat);
      shoe.position.set(s * 0.32, 0.08, 0.12);
      const curl = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.26, 8), goldMat);
      curl.position.set(s * 0.32, 0.19, 0.36);
      curl.rotation.x = 0.55;
      body.add(shoe, curl);
    }

    // Round obsidian head with iconic wide red lips & white eyes
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 14), popoSkinMat);
    head.position.y = 1.98;
    head.castShadow = true;

    for (const s of [-1, 1]) {
      const eyeW = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), eyeWhiteMat);
      eyeW.scale.set(1.0, 1.1, 0.5);
      eyeW.position.set(s * 0.15, 2.04, 0.36);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), popoSkinMat);
      pupil.position.set(s * 0.15, 2.04, 0.42);
      // Gold hoop earring
      const earring = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.024, 8, 14), goldMat);
      earring.position.set(s * 0.42, 1.88, 0.02);
      earring.rotation.y = Math.PI / 2;
      body.add(eyeW, pupil, earring);
    }

    const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.062, 8, 14), lipMat);
    mouth.scale.set(1.18, 0.62, 0.65);
    mouth.position.set(0, 1.84, 0.36);

    // Classic puffy white turban with crimson center dome, gold brooch & ruby jewel
    const turbanBand = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.16, 10, 18), whiteArmorMat);
    turbanBand.rotation.x = Math.PI / 2;
    turbanBand.position.y = 2.26;
    const turbanTop = new THREE.Mesh(new THREE.SphereGeometry(0.43, 14, 10), whiteArmorMat);
    turbanTop.scale.set(1.08, 0.72, 1.08);
    turbanTop.position.y = 2.42;
    const turbanWrap = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), vestMat);
    turbanWrap.position.set(0, 2.52, 0.16);
    const brooch = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 12), goldMat);
    brooch.rotation.x = Math.PI / 2;
    brooch.position.set(0, 2.34, 0.49);
    const ruby = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), rubyMat);
    ruby.position.set(0, 2.34, 0.54);

    // Gold wrist bracelets & dark muscular genie arms
    for (const s of [-1, 1]) {
      const armG = new THREE.Group();
      armG.position.set(s * 0.72, 1.54, 0);
      const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.48, 6, 8), popoSkinMat);
      upperArm.position.y = -0.28;
      upperArm.castShadow = true;
      const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.045, 8, 12), goldMat);
      cuff.rotation.x = Math.PI / 2;
      cuff.position.y = -0.52;
      const fist = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), popoSkinMat);
      fist.position.y = -0.66;
      armG.add(upperArm, cuff, fist);
      body.add(armG);
    }

    body.add(
      belly,
      vestLeft,
      vestRight,
      vestBack,
      trimL,
      trimR,
      sash,
      sashKnot,
      pantL,
      pantR,
      head,
      mouth,
      turbanBand,
      turbanTop,
      turbanWrap,
      brooch,
      ruby,
    );
  } else if (tpl === 'boss_raditz') {
    // Raditz: towering Saiyan warrior with huge spiky wild black mane down back, white/black armor & green scouter
    const armorMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.34, metalness: 0.42 });
    const hairMat = new THREE.MeshStandardMaterial({ color: '#09090b', roughness: 0.35, metalness: 0.18 });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.04, 0.54), darkMat);
    torso.position.y = 1.2;
    torso.castShadow = true;
    addSaiyanArmor(body, 0.92, 1.04, 1.2, armorMat, goldMat, true, true);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.31, 12, 10), peachSkinMat);
    head.position.y = 2.02;
    addAnimeEyes(body, 2.04, 0.28, '#0f172a', '#0f172a', true, 0.1);
    // Glowing green scouter over left eye
    const scouter = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.16, 0.08),
      new THREE.MeshBasicMaterial({ color: '#4ade80', transparent: true, opacity: 0.82 }),
    );
    scouter.position.set(-0.14, 2.05, 0.29);
    // Massive signature Raditz cascading spiky hair down back!
    const mane = new THREE.Mesh(new THREE.ConeGeometry(0.46, 1.65, 7), hairMat);
    mane.position.set(0, 1.56, -0.34);
    mane.rotation.x = Math.PI + 0.18;
    addHairSpikes(body, 2.1, hairMat, [
      { pos: [0, 0.34, -0.06], rot: [-0.35, 0, 0], s: [0.22, 0.58, 0.22] },
      { pos: [-0.22, 0.24, -0.14], rot: [-0.45, 0, 0.45], s: [0.18, 0.52, 0.2] },
      { pos: [0.22, 0.24, -0.14], rot: [-0.45, 0, -0.45], s: [0.18, 0.52, 0.2] },
      { pos: [-0.3, -0.12, -0.36], rot: [-1.15, 0, 0.25], s: [0.22, 0.92, 0.2] },
      { pos: [0.3, -0.12, -0.36], rot: [-1.15, 0, -0.25], s: [0.22, 0.92, 0.2] },
    ]);
    // Wrapped brown Saiyan tail belt
    const tailBelt = new THREE.Mesh(
      new THREE.TorusGeometry(0.48, 0.07, 8, 18),
      new THREE.MeshStandardMaterial({ color: '#713f12', roughness: 0.85 }),
    );
    tailBelt.rotation.x = Math.PI / 2;
    tailBelt.position.y = 0.72;
    body.add(torso, head, scouter, mane, tailBelt);
    makeHumanoidLimbs(0.92, 1.2, 1.04, peachSkinMat, whiteArmorMat, darkMat, whiteArmorMat, 0.14, 0.15);
  } else if (tpl === 'boss_dodoria') {
    // Dodoria: heavy pink brute with spiked head nodules, white/purple Frieza Force armor & red scouter
    const pinkSkin = new THREE.MeshStandardMaterial({ color: '#f472b6', roughness: 0.55, metalness: 0.06 });
    const purpleArmor = new THREE.MeshStandardMaterial({ color: '#7e22ce', roughness: 0.34, metalness: 0.4 });
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.62, 14, 12), pinkSkin);
    torso.scale.set(1.12, 1.05, 0.95);
    torso.position.y = 1.2;
    torso.castShadow = true;
    addSaiyanArmor(body, 1.1, 1.02, 1.22, whiteArmorMat, purpleArmor, true, true);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 14, 12), pinkSkin);
    head.position.y = 2.02;
    // Signature pink head spikes
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.28, 6), pinkSkin);
      sp.position.set(Math.cos(a) * 0.28, 2.34, Math.sin(a) * 0.22 - 0.04);
      sp.rotation.z = -Math.cos(a) * 0.45;
      sp.rotation.x = Math.sin(a) * 0.35;
      body.add(sp);
    }
    addAnimeEyes(body, 2.04, 0.34, '#facc15', '#0f172a', true, 0.11);
    const scouter = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.14, 0.08),
      new THREE.MeshBasicMaterial({ color: '#f43f5e', transparent: true, opacity: 0.85 }),
    );
    scouter.position.set(-0.15, 2.04, 0.36);
    body.add(torso, head, scouter);
    makeHumanoidLimbs(1.12, 1.2, 1.04, pinkSkin, purpleArmor, pinkSkin, whiteArmorMat, 0.17, 0.19);
  } else if (tpl === 'boss_zarbon') {
    // Zarbon: sleek teal aristocratic warrior, flowing emerald hair, golden circlet & white cape
    const skinMat = new THREE.MeshStandardMaterial({ color: '#2dd4bf', roughness: 0.44, metalness: 0.1 });
    const hairMat = new THREE.MeshStandardMaterial({ color: '#047857', roughness: 0.36, metalness: 0.18 });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.0, 0.46), darkMat);
    torso.position.y = 1.18;
    torso.castShadow = true;
    addSaiyanArmor(body, 0.84, 0.96, 1.18, whiteArmorMat, goldMat, true, false);
    const cape = new THREE.Mesh(new THREE.BoxGeometry(1.02, 1.56, 0.07), whiteArmorMat);
    cape.position.set(0, 1.02, -0.34);
    cape.rotation.x = 0.18;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), skinMat);
    head.position.y = 1.98;
    const circlet = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.04, 8, 18), goldMat);
    circlet.rotation.x = Math.PI / 2;
    circlet.position.y = 2.08;
    const longHair = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.96, 0.22), hairMat);
    longHair.position.set(0, 1.66, -0.26);
    longHair.rotation.x = 0.14;
    addAnimeEyes(body, 2.0, 0.27, '#fde047', '#0f172a', true, 0.1);
    body.add(torso, cape, head, circlet, longHair);
    makeHumanoidLimbs(0.84, 1.18, 1.0, skinMat, goldMat, darkMat, whiteArmorMat, 0.125, 0.135);
  } else if (tpl === 'boss_freezer') {
    // Freezer (Final Form): iconic sleek white & royal purple bio-armor domes, crimson eyes, long whipping tail & golden halo
    const fWhite = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.2, metalness: 0.48 });
    const fPurple = new THREE.MeshStandardMaterial({ color: '#7e22ce', emissive: '#581c87', emissiveIntensity: 0.35, roughness: 0.16, metalness: 0.65 });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.96, 0.44), fWhite);
    torso.position.y = 1.18;
    torso.castShadow = true;
    const chestGem = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), fPurple);
    chestGem.scale.set(1.2, 0.9, 0.55);
    chestGem.position.set(0, 1.38, 0.22);
    for (const s of [-1, 1]) {
      const shDome = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), fPurple);
      shDome.scale.set(1.1, 0.65, 1.0);
      shDome.position.set(s * 0.42, 1.66, 0);
      body.add(shDome);
    }
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 12), fWhite);
    head.position.y = 1.98;
    const crownDome = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), fPurple);
    crownDome.scale.set(0.95, 0.58, 1.02);
    crownDome.position.y = 2.14;
    addAnimeEyes(body, 1.98, 0.28, '#dc2626', '#4c1d95', true, 0.1);
    addCurvedTail(body, fWhite, [[0, 0.78, -0.22], [0.42, 0.7, -0.82], [0.68, 1.24, -1.04], [0.45, 1.72, -0.82]], 0.08, fPurple);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.04, 8, 22), goldMat);
    halo.position.set(0, 2.38, -0.34);
    body.add(torso, chestGem, head, crownDome, halo);
    makeHumanoidLimbs(0.76, 1.18, 0.96, fWhite, fPurple, fWhite, fPurple, 0.115, 0.125);
  } else if (tpl === 'boss_ginyu') {
    // Capitán Ginyu: muscular purple warrior with dark brain veins, green scouter & Ginyu Force battle armor
    const gSkin = new THREE.MeshStandardMaterial({ color: '#9333ea', roughness: 0.48, metalness: 0.12 });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.08, 0.56), darkMat);
    torso.position.y = 1.2;
    torso.castShadow = true;
    addSaiyanArmor(body, 0.96, 1.04, 1.22, whiteArmorMat, goldMat, true, true);
    const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), goldMat);
    crest.position.set(0.24, 1.38, 0.34);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), gSkin);
    head.position.y = 2.02;
    // Iconic dark cranial ridges/veins + twin tiny horns
    for (const s of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.24, 5), darkMat);
      horn.position.set(s * 0.22, 2.26, -0.02);
      horn.rotation.z = -s * 0.4;
      body.add(horn);
    }
    const scouter = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.14, 0.08),
      new THREE.MeshBasicMaterial({ color: '#22c55e', transparent: true, opacity: 0.85 }),
    );
    scouter.position.set(-0.14, 2.02, 0.31);
    addAnimeEyes(body, 2.04, 0.29, '#facc15', '#0f172a', true, 0.1);
    body.add(torso, crest, head, scouter);
    makeHumanoidLimbs(0.96, 1.2, 1.08, gSkin, whiteArmorMat, darkMat, whiteArmorMat, 0.15, 0.16);
  } else if (tpl === 'boss_androides') {
    // Androide 17 y 18: sleek cyber fighter with blue denim vest, crimson scarf, golden belt & twin hovering cyber orbs
    const jacketMat = new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.56, metalness: 0.12 });
    const hairMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.3, metalness: 0.2 });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.92, 0.44), darkMat);
    torso.position.y = 1.14;
    torso.castShadow = true;
    const jacket = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.52, 0.48), jacketMat);
    jacket.position.y = 1.32;
    const scarf = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.92, 0.1), redMat);
    scarf.position.set(0, 1.16, -0.3);
    scarf.rotation.x = 0.24;
    const belt = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.14, 0.48), goldMat);
    belt.position.y = 0.72;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.29, 12, 10), peachSkinMat);
    head.position.y = 1.88;
    addAnimeEyes(body, 1.9, 0.26, '#38bdf8', '#a16207', true, 0.1);
    addHairSpikes(body, 1.92, hairMat, [
      { pos: [-0.22, 0.08, 0.04], rot: [0.1, 0, 0.45], s: [0.14, 0.42, 0.18] },
      { pos: [0.22, 0.08, 0.04], rot: [0.1, 0, -0.45], s: [0.14, 0.42, 0.18] },
      { pos: [0, 0.24, -0.14], rot: [-0.55, 0, 0], s: [0.22, 0.34, 0.18] },
    ]);
    // Twin glowing cyber spheres representing 17 & 18
    const orbGeo = new THREE.SphereGeometry(0.18, 10, 8);
    const orb17 = new THREE.Mesh(orbGeo, new THREE.MeshBasicMaterial({ color: '#38bdf8' }));
    orb17.position.set(-0.92, 1.56, 0.1);
    const orb18 = new THREE.Mesh(orbGeo, new THREE.MeshBasicMaterial({ color: '#f43f5e' }));
    orb18.position.set(0.92, 1.56, 0.1);
    body.add(torso, jacket, scarf, belt, head, orb17, orb18);
    makeHumanoidLimbs(0.78, 1.14, 0.92, peachSkinMat, redMat, jacketMat, darkMat);
  } else {
    // Príncipe Guerrero (Vegeta-inspired Saiyan Boss): iconic tall flame spiky hair, white/blue armor & tail
    const suitMat = new THREE.MeshStandardMaterial({ color: mob.primaryColor, roughness: 0.48, metalness: 0.18 });
    const hairMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.32, metalness: 0.2 });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.96, 0.48), suitMat);
    torso.position.y = 1.14;
    torso.castShadow = true;
    addSaiyanArmor(body, 0.84, 0.96, 1.14, whiteArmorMat, goldMat, true, true);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), peachSkinMat);
    head.position.y = 1.9;
    addAnimeEyes(body, 1.92, 0.27, '#0f172a', '#0f172a', true, 0.1);
    addHairSpikes(
      body,
      1.96,
      hairMat,
      [
        { pos: [0, 0.38, -0.04], rot: [-0.18, 0, 0], s: [0.22, 0.56, 0.2] },
        { pos: [-0.2, 0.28, -0.04], rot: [-0.16, 0, 0.52], s: [0.16, 0.46, 0.16] },
        { pos: [0.2, 0.28, -0.04], rot: [-0.16, 0, -0.52], s: [0.16, 0.46, 0.16] },
        { pos: [-0.28, 0.14, -0.06], rot: [-0.12, 0, 0.95], s: [0.14, 0.38, 0.14] },
        { pos: [0.28, 0.14, -0.06], rot: [-0.12, 0, -0.95], s: [0.14, 0.38, 0.14] },
        { pos: [0, 0.18, -0.26], rot: [-1.0, 0, 0], s: [0.2, 0.42, 0.18] },
      ],
    );
    addCurvedTail(body, new THREE.MeshStandardMaterial({ color: '#713f12', roughness: 0.85 }), [[0, 0.78, -0.22], [0.34, 0.82, -0.52], [0.5, 0.98, -0.34]], 0.05);
    body.add(torso, head);
    makeHumanoidLimbs(0.84, 1.14, 0.96, suitMat, whiteArmorMat, suitMat, whiteArmorMat);
  }

  // Boss & Super-Boss dramatic Dragon Ball Ki aura cone
  if (mob.archetype === 'boss') {
    const auraColor =
      tpl === 'broly_base'
        ? '#22c55e'
        : tpl === 'super_broly' || tpl === 'super_broly_ssj'
          ? '#a3e635'
        : tpl === 'rr_comandante_rojo'
          ? '#ef4444'
          : tpl === 'cell_perfecto'
            ? '#10b981'
            : tpl === 'majin_buu'
              ? '#ec4899'
              : tpl === 'titan_destruccion' || tpl === 'super_cooler'
                ? '#c084fc'
                : mob.accentColor;
    const auraCone = new THREE.Mesh(
      new THREE.ConeGeometry(1.15, 3.3, 12, 1, true),
      new THREE.MeshBasicMaterial({
        color: auraColor,
        transparent: true,
        opacity: 0.13,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    auraCone.position.y = 1.55;
    const auraRing = new THREE.Mesh(
      new THREE.RingGeometry(0.9, 1.48, 24),
      new THREE.MeshBasicMaterial({
        color: auraColor,
        transparent: true,
        opacity: 0.26,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    auraRing.rotation.x = -Math.PI / 2;
    auraRing.position.y = 0.06;
    body.add(auraCone, auraRing);
  }

  // Deeper-zone imposing rim ring (preserves exact existing 3D enemy design)
  if (!mob.isSuperVariant && mob.archetype !== 'boss' && mob.scale >= 1.22) {
    const tierRing = new THREE.Mesh(
      new THREE.RingGeometry(0.86, 1.24, 24),
      new THREE.MeshBasicMaterial({
        color: mob.accentColor,
        transparent: true,
        opacity: 0.24,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    tierRing.rotation.x = -Math.PI / 2;
    tierRing.position.y = 0.05;
    body.add(tierRing);
  }

  // Rare "Súper Mob" respawn aura (x2 stats, golden-crimson presence)
  if (mob.isSuperVariant) {
    const superCone = new THREE.Mesh(
      new THREE.ConeGeometry(1.18, 3.35, 14, 1, true),
      new THREE.MeshBasicMaterial({
        color: '#f59e0b',
        transparent: true,
        opacity: 0.21,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    superCone.position.y = 1.55;
    const superOuterRing = new THREE.Mesh(
      new THREE.RingGeometry(1.02, 1.56, 28),
      new THREE.MeshBasicMaterial({
        color: '#ef4444',
        transparent: true,
        opacity: 0.44,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    superOuterRing.rotation.x = -Math.PI / 2;
    superOuterRing.position.y = 0.06;
    const superInnerRing = new THREE.Mesh(
      new THREE.RingGeometry(0.76, 1.02, 24),
      new THREE.MeshBasicMaterial({
        color: '#fde047',
        transparent: true,
        opacity: 0.52,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    superInnerRing.rotation.x = -Math.PI / 2;
    superInnerRing.position.y = 0.07;
    body.add(superCone, superOuterRing, superInnerRing);
  }

  body.scale.setScalar(mob.scale);

  // Contact shadow
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.25 * mob.scale, 2.25 * mob.scale),
    new THREE.MeshBasicMaterial({
      map: getContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.76,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.04;
  group.add(shadow);

  // Red windup attack telegraph ring
  const telegraphRing = new THREE.Mesh(
    new THREE.RingGeometry(1.1 * mob.scale, 1.45 * mob.scale, 24),
    new THREE.MeshBasicMaterial({
      color: '#ef4444',
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  telegraphRing.rotation.x = -Math.PI / 2;
  telegraphRing.position.y = 0.09;
  telegraphRing.visible = false;
  group.add(telegraphRing);

  // Golden lock-on target ring
  const lockRing = new THREE.Mesh(
    new THREE.RingGeometry(1.2 * mob.scale, 1.4 * mob.scale, 28),
    new THREE.MeshBasicMaterial({
      color: '#fbbf24',
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  lockRing.rotation.x = -Math.PI / 2;
  lockRing.position.y = 0.12;
  lockRing.visible = false;
  group.add(lockRing);

  // Minimal world-space HP bar above mob
  const hpGroup = new THREE.Group();
  hpGroup.position.y = 2.75 * mob.scale;
  const hpBg = new THREE.Mesh(
    new THREE.PlaneGeometry(1.75, 0.19),
    new THREE.MeshBasicMaterial({ color: '#090d16', side: THREE.DoubleSide }),
  );
  const hpFill = new THREE.Mesh(
    new THREE.PlaneGeometry(1.68, 0.13),
    new THREE.MeshBasicMaterial({
      color: mob.isSuperVariant ? '#facc15' : '#ef4444',
      side: THREE.DoubleSide,
    }),
  );
  hpFill.position.z = 0.01;
  hpGroup.add(hpBg, hpFill);
  if (mob.isSuperVariant) {
    const badge = createNameplateSprite('★ SÚPER x2', 'Poder Doble', '#fde047');
    badge.position.set(0, 0.62, 0);
    badge.scale.set(2.8, 0.72, 1);
    hpGroup.add(badge);
  } else if (mob.isStoryBoss) {
    const badge = createNameplateSprite(`👑 ${mob.name}`, 'Jefe de Misión', '#fbbf24');
    badge.position.set(0, 0.66, 0);
    badge.scale.set(3.4, 0.85, 1);
    hpGroup.add(badge);
  }
  group.add(hpGroup);

  // Story boss charging alert emblem (!) & speech bubble
  let alertGroup: THREE.Group | undefined;
  let alertFill: THREE.Mesh | undefined;
  let alertIconSprite: THREE.Sprite | undefined;
  if (mob.isStoryBoss) {
    alertGroup = new THREE.Group();
    alertGroup.position.set(0, 2.75 * mob.scale + 1.48, 0);
    alertGroup.visible = false;

    // Alert bar background + charging fill
    const barBg = new THREE.Mesh(
      new THREE.PlaneGeometry(1.4, 0.2),
      new THREE.MeshBasicMaterial({ color: '#090d16', side: THREE.DoubleSide }),
    );
    alertFill = new THREE.Mesh(
      new THREE.PlaneGeometry(1.32, 0.13),
      new THREE.MeshBasicMaterial({ color: '#facc15', side: THREE.DoubleSide }),
    );
    alertFill.position.z = 0.01;
    alertGroup.add(barBg, alertFill);

    // Bold "!" warning icon sprite
    const ac = document.createElement('canvas');
    ac.width = 128;
    ac.height = 128;
    const actx = ac.getContext('2d');
    if (actx) {
      actx.fillStyle = '#dc2626';
      actx.strokeStyle = '#fde047';
      actx.lineWidth = 8;
      actx.beginPath();
      actx.moveTo(64, 12);
      actx.lineTo(116, 108);
      actx.lineTo(12, 108);
      actx.closePath();
      actx.fill();
      actx.stroke();
      actx.fillStyle = '#fef9c3';
      actx.font = 'bold 64px "Exo 2", sans-serif';
      actx.textAlign = 'center';
      actx.textBaseline = 'middle';
      actx.fillText('!', 64, 72);
    }
    const atex = new THREE.CanvasTexture(ac);
    atex.colorSpace = THREE.SRGBColorSpace;
    alertIconSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: atex, transparent: true, depthTest: false }),
    );
    alertIconSprite.scale.set(0.95, 0.95, 1);
    alertIconSprite.position.set(0, 0.65, 0);
    alertIconSprite.renderOrder = 16;
    alertGroup.add(alertIconSprite);

    group.add(alertGroup);
  }

  return {
    group,
    body,
    primaryMat,
    telegraphRing,
    hpBg,
    hpFill,
    hpGroup,
    shadow,
    lockRing,
    alertGroup,
    alertFill,
    alertIconSprite,
    alertBubbleSprite: null,
    lastAlertText: '',
  };
}

export interface NpcRigResult {
  group: THREE.Group;
  marker: THREE.Mesh;
  spinParts: THREE.Object3D[];
  bobParts: Array<{ obj: THREE.Object3D; baseY: number; amp: number; speed: number }>;
}

export function buildNpcRig(npc: ZoneNpc): NpcRigResult {
  const group = new THREE.Group();
  const spinParts: THREE.Object3D[] = [];
  const bobParts: Array<{ obj: THREE.Object3D; baseY: number; amp: number; speed: number }> = [];

  const body = new THREE.Group();
  group.add(body);

  const id = npc.id;
  const robeMat = new THREE.MeshStandardMaterial({ color: npc.robeColor, roughness: 0.62, metalness: 0.08 });
  const accentMat = new THREE.MeshStandardMaterial({ color: npc.accentColor, roughness: 0.42, metalness: 0.28 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.55 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.5, metalness: 0.2 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.24, metalness: 0.8 });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.82 });
  const glassDarkMat = new THREE.MeshStandardMaterial({ color: '#09090b', roughness: 0.12, metalness: 0.85 });

  const skinColor =
    id === 'gran_patriarca'
      ? '#4ade80'
      : id === 'kamisama_tower' || id === 'kamisama'
        ? '#58a65c'
        : id === 'maestro_pybara'
          ? '#f9a8d4'
          : id === 'kaiosama_norte' || id === 'kaiosama_tower'
            ? '#38bdf8'
            : id === 'shin_kaioshin'
              ? '#ddd6fe'
              : id === 'whis_angel'
                ? '#bae6fd'
                : '#f1c29b';
  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.56, metalness: 0.02 });

  const addHumanoidBase = (
    torsoColor: string,
    pantsColor: string,
    bootsColor: string,
    torsoH = 0.86,
    torsoW = 0.72,
    yShift = 0,
  ) => {
    const tMat = new THREE.MeshStandardMaterial({ color: torsoColor, roughness: 0.58, metalness: 0.08 });
    const pMat = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.65 });
    const bMat = new THREE.MeshStandardMaterial({ color: bootsColor, roughness: 0.4, metalness: 0.25 });

    const torso = new THREE.Mesh(new THREE.BoxGeometry(torsoW, torsoH, 0.44), tMat);
    torso.position.y = 1.12 + yShift;
    torso.castShadow = true;
    body.add(torso);

    const belt = new THREE.Mesh(new THREE.BoxGeometry(torsoW + 0.06, 0.13, 0.48), accentMat);
    belt.position.y = 0.74 + yShift;
    body.add(belt);

    for (const s of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.66, 8), tMat);
      arm.position.set(s * (torsoW * 0.5 + 0.13), 1.14 + yShift, 0.04);
      arm.rotation.z = s * -0.14;
      arm.castShadow = true;
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.105, 8, 8), skinMat);
      hand.position.set(s * (torsoW * 0.5 + 0.18), 0.78 + yShift, 0.08);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.56, 8), pMat);
      leg.position.set(s * (torsoW * 0.25), 0.44 + yShift, 0);
      leg.castShadow = true;
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.34), bMat);
      boot.position.set(s * (torsoW * 0.25), 0.12 + yShift, 0.05);
      boot.castShadow = true;
      body.add(arm, hand, leg, boot);
    }
    return torso;
  };

  const addGlasses = (headY: number, z = 0.27, frameCol = '#09090b', tintCol = '#1e293b') => {
    const fMat = new THREE.MeshStandardMaterial({ color: frameCol, roughness: 0.2, metalness: 0.7 });
    const lMat = new THREE.MeshStandardMaterial({
      color: tintCol,
      roughness: 0.08,
      metalness: 0.65,
      emissive: tintCol === '#09090b' ? '#000000' : tintCol,
      emissiveIntensity: tintCol === '#09090b' ? 0 : 0.35,
    });
    for (const s of [-1, 1]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.018, 6, 12), fMat);
      ring.position.set(s * 0.105, headY + 0.02, z);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.08, 12), lMat);
      lens.position.set(s * 0.105, headY + 0.02, z + 0.004);
      body.add(ring, lens);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.02, 0.02), fMat);
    bridge.position.set(0, headY + 0.03, z);
    body.add(bridge);
  };

  const addPedestalRing = (hex: string, radius = 1.05, y = 0.08) => {
    const r = new THREE.Mesh(
      new THREE.TorusGeometry(radius, 0.045, 8, 32),
      new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.75 }),
    );
    r.rotation.x = Math.PI / 2;
    r.position.y = y;
    group.add(r);
    spinParts.push(r);
  };

  let markerBaseY = 3.35;
  let markerColor = '#fbbf24';
  let plateY = 2.7;

  if (id === 'uranai_baba') {
    // Iconic Fortune Teller Baba floating on her glowing crystal ball!
    markerColor = '#c084fc';
    plateY = 3.25;
    markerBaseY = 3.9;

    const crystalGroup = new THREE.Group();
    crystalGroup.position.y = 0.78;
    const outerOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.68, 22, 18),
      new THREE.MeshPhysicalMaterial({
        color: '#a855f7',
        emissive: '#6d28d9',
        emissiveIntensity: 0.55,
        roughness: 0.08,
        metalness: 0.1,
        transparent: true,
        opacity: 0.62,
        clearcoat: 1.0,
      }),
    );
    const innerCore = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.32, 1),
      new THREE.MeshBasicMaterial({ color: '#e879f9', transparent: true, opacity: 0.85 }),
    );
    const goldCradle = new THREE.Mesh(
      new THREE.TorusGeometry(0.72, 0.055, 8, 24),
      goldMat,
    );
    goldCradle.rotation.x = Math.PI / 2;
    goldCradle.position.y = -0.18;

    const runeRing = new THREE.Group();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const rune = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.08, 0),
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? '#fde047' : '#38bdf8' }),
      );
      rune.position.set(Math.cos(a) * 1.12, Math.sin(a * 2) * 0.18, Math.sin(a) * 1.12);
      runeRing.add(rune);
    }
    crystalGroup.add(outerOrb, innerCore, goldCradle, runeRing);
    group.add(crystalGroup);
    spinParts.push(innerCore, runeRing);
    bobParts.push({ obj: crystalGroup, baseY: 0.78, amp: 0.14, speed: 2.6 });

    // Baba sitting atop the crystal ball
    const babaGroup = new THREE.Group();
    babaGroup.position.y = 1.15;
    const cloak = new THREE.Mesh(
      new THREE.ConeGeometry(0.48, 0.92, 12),
      new THREE.MeshStandardMaterial({ color: '#3b0764', roughness: 0.65 }),
    );
    cloak.position.y = 0.56;
    cloak.castShadow = true;
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.07, 8, 16), goldMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.98;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.29, 14, 12), skinMat);
    head.position.y = 1.24;
    head.castShadow = true;
    // Pink wispy witch hair + white tuft
    const hairMat = new THREE.MeshStandardMaterial({ color: '#f472b6', roughness: 0.6 });
    for (const s of [-1, 1]) {
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 6), hairMat);
      tuft.position.set(s * 0.24, 1.16, 0.12);
      tuft.rotation.z = s * 0.55;
      babaGroup.add(tuft);
    }
    // Iconic tall pointed witch hat with amber band & buckle
    const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.6, 0.07, 16), new THREE.MeshStandardMaterial({ color: '#1e1b4b', roughness: 0.55 }));
    hatBrim.position.y = 1.48;
    const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.31, 0.12, 14), goldMat);
    hatBand.position.y = 1.56;
    const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.88, 12), new THREE.MeshStandardMaterial({ color: '#312e81', roughness: 0.55 }));
    hatCone.position.set(0, 1.96, -0.05);
    hatCone.rotation.x = -0.18;
    const hatTip = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), goldMat);
    hatTip.position.set(0, 2.38, -0.14);
    babaGroup.add(cloak, collar, head, hatBrim, hatBand, hatCone, hatTip);
    group.add(babaGroup);
    // Add glowing glasses directly on Baba group
    const gf = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.2, metalness: 0.8 });
    const gl = new THREE.MeshBasicMaterial({ color: '#e879f9' });
    for (const s of [-1, 1]) {
      const r = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.016, 6, 12), gf);
      r.position.set(s * 0.1, 1.26, 0.27);
      const l = new THREE.Mesh(new THREE.CircleGeometry(0.068, 10), gl);
      l.position.set(s * 0.1, 1.26, 0.275);
      babaGroup.add(r, l);
    }
    bobParts.push({ obj: babaGroup, baseY: 1.15, amp: 0.14, speed: 2.6 });
    addPedestalRing('#c084fc', 1.22, 0.08);
  } else if (id === 'maestro_roshi') {
    // Master Roshi: orange Hawaiian shirt, blue shorts, purple turtle shell, round sunglasses, white beard & turtle staff!
    addHumanoidBase('#f97316', '#2563eb', '#451a03', 0.84, 0.74);
    // Iconic purple turtle shell on his back
    const shell = new THREE.Mesh(
      new THREE.SphereGeometry(0.46, 14, 12),
      new THREE.MeshStandardMaterial({ color: '#7e22ce', roughness: 0.35, metalness: 0.18 }),
    );
    shell.scale.set(0.95, 1.12, 0.56);
    shell.position.set(0, 1.16, -0.34);
    shell.castShadow = true;
    const shellRim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.065, 8, 18), new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.65 }));
    shellRim.position.set(0, 1.16, -0.26);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.31, 14, 12), skinMat);
    head.position.y = 1.84;
    head.castShadow = true;
    // White bushy mustache & goatee
    const beardMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.8 });
    const mustache = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.12, 0.14), beardMat);
    mustache.position.set(0, 1.72, 0.25);
    const goatee = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.38, 7), beardMat);
    goatee.rotation.x = Math.PI;
    goatee.position.set(0, 1.5, 0.2);
    // Curved turtle wooden staff
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.048, 2.05, 8), woodMat);
    staff.position.set(0.56, 1.02, 0.16);
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.038, 6, 12, Math.PI), woodMat);
    hook.position.set(0.56, 2.04, 0.26);
    hook.rotation.y = Math.PI / 2;
    body.add(shell, shellRim, head, mustache, goatee, staff, hook);
    addGlasses(1.86, 0.29, '#09090b', '#09090b');
    addPedestalRing('#fb923c', 1.08, 0.08);
  } else if (id === 'abuelo_gohan') {
    // Grandpa Gohan: cream gi, crimson sash, wide straw hat & ribboned cane
    addHumanoidBase('#fef3c7', '#fde68a', '#7c2d12', 0.84, 0.72);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.29, 12, 10), skinMat);
    head.position.y = 1.82;
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.34, 14), new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.75 }));
    hat.position.y = 2.1;
    hat.castShadow = true;
    const mustache = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.09, 0.1), whiteMat);
    mustache.position.set(0, 1.72, 0.24);
    const beard = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.28, 6), whiteMat);
    beard.rotation.x = Math.PI;
    beard.position.set(0, 1.56, 0.22);
    const cane = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.9, 7), woodMat);
    cane.position.set(0.54, 0.95, 0.12);
    const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.28, 0.04), new THREE.MeshStandardMaterial({ color: '#dc2626' }));
    ribbon.position.set(0.54, 1.72, 0.17);
    body.add(head, hat, mustache, beard, cane, ribbon);
    addPedestalRing('#eab308', 1.0, 0.08);
  } else if (id === 'gran_patriarca') {
    // Grand Elder Guru: regal massive Namekian on floating carved ivory/gold throne
    markerColor = '#34d399';
    plateY = 3.2;
    markerBaseY = 3.85;
    const throne = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.25, 0.45, 10), whiteMat);
    base.position.y = 0.32;
    const seatBack = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.2, 0.28), whiteMat);
    seatBack.position.set(0, 1.38, -0.58);
    seatBack.castShadow = true;
    const goldArch = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.08, 8, 20, Math.PI), goldMat);
    goldArch.position.set(0, 2.1, -0.56);
    throne.add(base, seatBack, goldArch);
    const guruTorso = new THREE.Mesh(new THREE.SphereGeometry(0.72, 16, 12), new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.6 }));
    guruTorso.scale.set(1.08, 1.06, 0.92);
    guruTorso.position.set(0, 1.22, -0.05);
    const sash = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.1, 8, 20), goldMat);
    sash.rotation.x = Math.PI / 2;
    sash.position.set(0, 1.15, -0.05);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 12), skinMat);
    head.position.set(0, 2.08, 0.06);
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.38, 6), skinMat);
      ear.position.set(s * 0.44, 2.08, 0.02);
      ear.rotation.z = s * -1.2;
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.035, 0.36, 6), skinMat);
      ant.position.set(s * 0.18, 2.46, 0.18);
      ant.rotation.x = 0.5;
      throne.add(ear, ant);
    }
    const crownHalo = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.04, 6, 20), new THREE.MeshBasicMaterial({ color: '#fde047' }));
    crownHalo.rotation.x = Math.PI / 2;
    crownHalo.position.set(0, 2.65, -0.1);
    throne.add(guruTorso, sash, head, crownHalo);
    group.add(throne);
    spinParts.push(crownHalo);
    bobParts.push({ obj: throne, baseY: 0, amp: 0.1, speed: 1.8 });
    addPedestalRing('#34d399', 1.48, 0.08);
  } else if (id === 'maestro_pybara') {
    // Yardrat Elder Pybara: pink alien head with curved antennae, Yardrat armor & spirit halo
    markerColor = '#f472b6';
    addHumanoidBase('#0f172a', '#be185d', '#facc15', 0.88, 0.72);
    for (const s of [-1, 1]) {
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.5), goldMat);
      pad.position.set(s * 0.46, 1.54, 0);
      pad.rotation.z = s * -0.25;
      body.add(pad);
    }
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.31, 14, 12), skinMat);
    head.scale.set(0.96, 1.18, 1.0);
    head.position.y = 1.88;
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.34, 6), skinMat);
      ear.position.set(s * 0.3, 1.9, -0.02);
      ear.rotation.z = s * -1.0;
      const ant = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.32, 6), accentMat);
      ant.position.set(s * 0.14, 2.26, 0.1);
      ant.rotation.x = 0.45;
      body.add(ear, ant);
    }
    const spiritRing = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.035, 6, 24), new THREE.MeshBasicMaterial({ color: '#f472b6' }));
    spiritRing.position.set(0, 1.72, -0.28);
    group.add(spiritRing);
    spinParts.push(spiritRing);
    addPedestalRing('#f472b6', 1.08, 0.08);
  } else if (id === 'trunks_futuro') {
    // Future Trunks: Capsule Corp indigo jacket, black tank top, lavender parted hair, diagonal sword & sheath on back!
    markerColor = '#38bdf8';
    plateY = 3.0;
    markerBaseY = 3.6;
    addHumanoidBase('#1d4ed8', '#1f2937', '#ca8a04', 0.88, 0.72);

    // Black undershirt visible at chest V-neck
    const shirt = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.56, 0.46),
      new THREE.MeshStandardMaterial({ color: '#09090b', roughness: 0.72 }),
    );
    shirt.position.set(0, 1.18, 0.01);
    body.add(shirt);

    // Capsule Corp sleeve collar trim
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.16, 0.48), whiteMat);
    collar.position.set(0, 1.54, 0);
    body.add(collar);

    // Gold belt buckle & brown leather strap across chest
    const strap = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 1.02, 0.5),
      new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.65 }),
    );
    strap.position.set(0, 1.15, 0.01);
    strap.rotation.z = -0.68;
    body.add(strap);

    // Head & iconic lavender parted hair
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 12), skinMat);
    head.position.y = 1.88;
    head.castShadow = true;
    body.add(head);

    const lavHairMat = new THREE.MeshStandardMaterial({ color: '#a78bfa', roughness: 0.42, metalness: 0.12 });
    const hairTop = new THREE.Mesh(new THREE.SphereGeometry(0.315, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), lavHairMat);
    hairTop.position.set(0, 1.92, -0.02);
    body.add(hairTop);
    for (const s of [-1, 1]) {
      const bang = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.34, 6), lavHairMat);
      bang.position.set(s * 0.17, 1.93, 0.25);
      bang.rotation.set(0.45, 0, s * -0.48);
      const sideLock = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.44, 6), lavHairMat);
      sideLock.position.set(s * 0.28, 1.78, 0.04);
      sideLock.rotation.z = s * -0.2;
      body.add(bang, sideLock);
    }

    // Sword sheath & golden-hilted Z-blade on back
    const swordGroup = new THREE.Group();
    swordGroup.position.set(0.05, 1.25, -0.28);
    swordGroup.rotation.z = -0.72;
    const sheath = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 1.32, 0.08),
      new THREE.MeshStandardMaterial({ color: '#1e3a8a', roughness: 0.36, metalness: 0.55 }),
    );
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.07, 0.12), goldMat);
    guard.position.y = 0.66;
    const hilt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.045, 0.36, 8),
      new THREE.MeshStandardMaterial({ color: '#1e1b4b', roughness: 0.5 }),
    );
    hilt.position.y = 0.86;
    const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), goldMat);
    pommel.position.y = 1.05;
    swordGroup.add(sheath, guard, hilt, pommel);
    body.add(swordGroup);

    // Subtle heroic chrono ring
    const chronoRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.76, 0.028, 6, 28),
      new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.72 }),
    );
    chronoRing.rotation.x = Math.PI / 2;
    chronoRing.position.y = 0.12;
    group.add(chronoRing);
    spinParts.push(chronoRing);
    addPedestalRing('#38bdf8', 1.15, 0.08);
  } else if (id === 'yajirobe_aventuras' || id === 'yajirobe') {
    // Iconic Yajirobe: stocky samurai, warm tan skin, orange robe, red-and-white striped obi, wild black hair & katana
    markerColor = '#f97316';
    plateY = 3.05;
    markerBaseY = 3.6;

    const ySkin = new THREE.MeshStandardMaterial({ color: '#e0a97e', roughness: 0.72, metalness: 0.04 });
    const yRobe = new THREE.MeshStandardMaterial({ color: '#ea580c', roughness: 0.78, metalness: 0.05 });
    const yRobeDark = new THREE.MeshStandardMaterial({ color: '#9a3412', roughness: 0.85, metalness: 0.04 });
    const yBlack = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.88, metalness: 0.04 });
    const yRed = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.72 });
    const yWhite = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.76 });
    const yWrap = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.88 });
    const ySteel = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.25, metalness: 0.85 });

    // Stocky sandals & legs with samurai shin wraps
    for (const s of [-1, 1]) {
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.44), yWrap);
      foot.position.set(s * 0.28, 0.08, 0.06);
      foot.castShadow = true;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.62, 10), ySkin);
      leg.position.set(s * 0.28, 0.42, 0);
      leg.castShadow = true;
      const wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.16, 0.26, 10), yBlack);
      wrap.position.set(s * 0.28, 0.3, 0);
      body.add(foot, leg, wrap);
    }

    // Round wide samurai robe torso & lower skirt
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.64, 0.62, 16), yRobe);
    skirt.scale.set(1.06, 1, 0.94);
    skirt.position.y = 0.88;
    skirt.castShadow = true;
    skirt.receiveShadow = true;
    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.56, 16, 14), yRobe);
    chest.scale.set(1.12, 1.06, 0.98);
    chest.position.y = 1.42;
    chest.castShadow = true;
    // Open collar revealing warm chest
    const collarV = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.46, 6), ySkin);
    collarV.rotation.x = Math.PI;
    collarV.position.set(0, 1.66, 0.44);
    // Dark lapel edges
    for (const s of [-1, 1]) {
      const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.56, 0.14), yRobeDark);
      lapel.position.set(s * 0.19, 1.62, 0.44);
      lapel.rotation.z = s * 0.32;
      body.add(lapel);
    }
    body.add(skirt, chest, collarV);

    // Signature thick red-and-white striped obi waist sash
    const obiBands = 5;
    for (let i = 0; i < obiBands; i++) {
      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(0.58 - i * 0.008, 0.59 - i * 0.008, 0.075, 16),
        i % 2 === 0 ? yRed : yWhite,
      );
      band.scale.set(1.07, 1, 0.97);
      band.position.y = 1.06 + i * 0.072;
      body.add(band);
    }

    // Thick bare arms + samurai wrist guards
    for (const s of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.44, 6, 10), ySkin);
      arm.position.set(s * 0.64, 1.4, 0.04);
      arm.rotation.set(0.12, 0, s * 0.34);
      arm.castShadow = true;
      const bracer = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.14, 0.18, 10), yWrap);
      bracer.position.set(s * 0.72, 1.18, 0.08);
      bracer.rotation.z = s * 0.34;
      body.add(arm, bracer);
    }

    // Iconic round head with determined eyebrows & grin
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 14), ySkin);
    head.scale.set(1.06, 0.98, 1.0);
    head.position.y = 2.18;
    head.castShadow = true;
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.14, 6), ySkin);
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, 2.16, 0.42);
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), yBlack);
      eye.position.set(s * 0.15, 2.22, 0.36);
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.036, 0.04), yBlack);
      brow.position.set(s * 0.15, 2.31, 0.38);
      brow.rotation.z = -s * 0.22;
      body.add(eye, brow);
    }
    const grin = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.042, 0.03), yWhite);
    grin.position.set(0, 2.04, 0.39);
    body.add(head, nose, grin);

    // Messy wild black samurai hair (mane + spiky tufts)
    const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.45, 14, 12), yBlack);
    hairCap.scale.set(1.08, 0.92, 1.06);
    hairCap.position.set(0, 2.32, -0.04);
    body.add(hairCap);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.56, 6), yBlack);
      spike.position.set(Math.cos(a) * 0.36, 2.28 + Math.sin(i * 1.9) * 0.1, Math.sin(a) * 0.34 - 0.1);
      spike.rotation.set(Math.sin(a) * 0.75 - 0.35, 0, -Math.cos(a) * 0.75);
      spike.castShadow = true;
      body.add(spike);
    }
    const backMane = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.95, 7), yBlack);
    backMane.position.set(0, 1.88, -0.34);
    backMane.rotation.x = Math.PI + 0.32;
    body.add(backMane);

    // Signature Katana slung diagonally at hip/back
    const katanaGroup = new THREE.Group();
    katanaGroup.position.set(-0.36, 1.24, -0.34);
    katanaGroup.rotation.set(0.28, 0.2, 0.78);
    const scabbard = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.036, 1.85, 8), yBlack);
    const tsuba = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.04, 10), goldMat);
    tsuba.position.y = 0.92;
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.42, 8), yWrap);
    hilt.position.y = 1.15;
    const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), ySteel);
    pommel.position.y = 1.36;
    katanaGroup.add(scabbard, tsuba, hilt, pommel);
    body.add(katanaGroup);

    addPedestalRing('#f97316', 1.15, 0.08);
  } else if (id === 'maestro_karin_tower' || id === 'maestro_karin') {
    // Iconic Korin (Maestro Karin): wise fluffy white cat sage atop an embroidered crimson cushion with curved staff & whiskers
    markerColor = '#38bdf8';
    plateY = 3.05;
    markerBaseY = 3.65;

    // Grounded crimson & gold meditation cushion
    const cushionMat = new THREE.MeshStandardMaterial({ color: '#991b1b', roughness: 0.85, metalness: 0.04 });
    const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 1.04, 0.28, 22), cushionMat);
    cushion.position.y = 0.14;
    cushion.castShadow = true;
    cushion.receiveShadow = true;
    const cushionTrim = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.055, 8, 24), goldMat);
    cushionTrim.rotation.x = Math.PI / 2;
    cushionTrim.position.y = 0.26;
    const cushionTop = new THREE.Mesh(
      new THREE.CylinderGeometry(0.84, 0.84, 0.08, 20),
      new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.78 }),
    );
    cushionTop.position.y = 0.29;
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.2, 6), goldMat);
      tassel.position.set(Math.cos(a) * 1.02, 0.12, Math.sin(a) * 1.02);
      tassel.rotation.x = Math.PI;
      group.add(tassel);
    }
    group.add(cushion, cushionTrim, cushionTop);

    // Korin's white cat sage body (sits on cushion)
    body.position.y = 0.31;
    const furMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.82, metalness: 0.02 });
    const furShadeMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.88, metalness: 0.01 });
    const pinkMat = new THREE.MeshStandardMaterial({ color: '#f9a8d4', roughness: 0.6 });
    const whiskerMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.35 });

    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.46, 16, 14), furMat);
    torso.scale.set(1.06, 1.18, 0.96);
    torso.position.y = 0.56;
    torso.castShadow = true;
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 12), furShadeMat);
    belly.scale.set(0.95, 1.05, 0.52);
    belly.position.set(0, 0.5, 0.28);

    // Crossed paws / sitting feet & tucked arms
    for (const s of [-1, 1]) {
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), furMat);
      foot.scale.set(1.05, 0.62, 1.45);
      foot.position.set(s * 0.28, 0.12, 0.24);
      foot.castShadow = true;
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.36, 6, 10), furMat);
      arm.position.set(s * 0.44, 0.64, 0.14);
      arm.rotation.set(0.35, 0, s * 0.28);
      arm.castShadow = true;
      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.115, 8, 8), furMat);
      paw.position.set(s * 0.46, 0.48, 0.3);
      body.add(foot, arm, paw);
    }

    // Fluffy curving cat tail
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.26, -0.36),
      new THREE.Vector3(0.28, 0.42, -0.62),
      new THREE.Vector3(0.48, 0.85, -0.58),
      new THREE.Vector3(0.36, 1.16, -0.44),
    ]);
    const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 14, 0.085, 8, false), furMat);
    tail.castShadow = true;
    const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.105, 8, 8), furMat);
    tailTip.position.set(0.36, 1.16, -0.44);

    // Round feline head + pointed ears with pink inner triangles
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.4, 18, 16), furMat);
    head.scale.set(1.08, 0.96, 1.0);
    head.position.y = 1.24;
    head.castShadow = true;
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.32, 6), furMat);
      ear.position.set(s * 0.28, 1.62, 0.02);
      ear.rotation.z = s * -0.28;
      ear.castShadow = true;
      const innerEar = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.2, 5), pinkMat);
      innerEar.position.set(s * 0.28, 1.6, 0.075);
      innerEar.rotation.z = s * -0.28;
      // Bushy wise white sage eyebrows
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.055, 0.07), furShadeMat);
      brow.position.set(s * 0.14, 1.38, 0.34);
      brow.rotation.z = s * -0.22;
      // Happy squinted wise eyes
      const eye = new THREE.Mesh(
        new THREE.TorusGeometry(0.068, 0.017, 6, 12, Math.PI),
        darkMat,
      );
      eye.position.set(s * 0.14, 1.26, 0.37);
      // Long expressive whiskers (3 per side)
      for (const w of [-1, 0, 1]) {
        const whisk = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.005, 0.42, 4), whiskerMat);
        whisk.position.set(s * 0.38, 1.15 + w * 0.05, 0.27);
        whisk.rotation.z = Math.PI / 2 + s * w * 0.18;
        whisk.rotation.y = s * -0.25;
        body.add(whisk);
      }
      body.add(ear, innerEar, brow, eye);
    }

    // Little pink triangular nose & flowing white beard
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), pinkMat);
    nose.scale.set(1.2, 0.85, 0.9);
    nose.position.set(0, 1.18, 0.39);
    const beard = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.48, 8), furMat);
    beard.rotation.x = Math.PI;
    beard.position.set(0, 0.92, 0.34);
    beard.scale.set(1.05, 1.0, 0.48);

    // Small sacred Senzu pouch tied on red cord
    const cord = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.028, 6, 18), cushionMat);
    cord.rotation.x = Math.PI / 2;
    cord.position.set(0, 0.34, 0);
    const pouch = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 10, 8),
      new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.72 }),
    );
    pouch.position.set(-0.34, 0.32, 0.22);

    // Iconic gnarled curved wooden sage walking staff (báculo de Karin)
    const staffCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.68, -0.05, 0.18),
      new THREE.Vector3(0.66, 0.92, 0.18),
      new THREE.Vector3(0.64, 1.56, 0.16),
      new THREE.Vector3(0.56, 1.84, 0.2),
      new THREE.Vector3(0.42, 1.82, 0.22),
    ]);
    const staff = new THREE.Mesh(new THREE.TubeGeometry(staffCurve, 16, 0.045, 8, false), woodMat);
    staff.castShadow = true;
    const staffGem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.085, 0),
      new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0284c7', emissiveIntensity: 0.85, roughness: 0.15 }),
    );
    staffGem.position.set(0.42, 1.66, 0.22);
    spinParts.push(staffGem);

    body.add(torso, belly, tail, tailTip, head, nose, beard, cord, pouch, staff, staffGem);
    addPedestalRing('#38bdf8', 1.24, 0.06);
  } else if (id === 'kamisama_tower' || id === 'kamisama') {
    // Iconic Kamisama (Guardian of Earth): elder Namekian in flowing white divine robes, red cape/sash, golden emblem & dragon staff
    markerColor = '#facc15';
    plateY = 3.2;
    markerBaseY = 3.85;

    const robeWhiteMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.62, metalness: 0.04 });
    const innerRobeMat = new THREE.MeshStandardMaterial({ color: '#1e3a8a', roughness: 0.68 });
    const sashRedMat = new THREE.MeshStandardMaterial({ color: '#b91c1c', roughness: 0.52 });

    // Flowing flared floor-length robe skirt
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.68, 1.18, 14), robeWhiteMat);
    skirt.position.y = 0.62;
    skirt.castShadow = true;
    const innerStrip = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.12, 0.44), innerRobeMat);
    innerStrip.position.set(0, 0.64, 0.18);
    // Upper torso tunic & broad shoulder mantle
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.36, 0.72, 12), robeWhiteMat);
    torso.position.y = 1.38;
    torso.castShadow = true;
    const capeMantle = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.72, 0.38, 14), sashRedMat);
    capeMantle.position.y = 1.62;
    const goldCollar = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.055, 8, 20), goldMat);
    goldCollar.rotation.x = Math.PI / 2;
    goldCollar.position.y = 1.72;
    // Crimson waist sash
    const sash = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.07, 8, 18), sashRedMat);
    sash.rotation.x = Math.PI / 2;
    sash.position.y = 1.08;
    // Back flowing white cape panel
    const backCape = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.38, 0.08), robeWhiteMat);
    backCape.position.set(0, 1.04, -0.36);
    backCape.rotation.x = 0.12;
    backCape.castShadow = true;
    // Iconic circular chest kanji badge
    const badgeCanvas = document.createElement('canvas');
    badgeCanvas.width = 128;
    badgeCanvas.height = 128;
    const bctx = badgeCanvas.getContext('2d');
    if (bctx) {
      bctx.fillStyle = '#ffffff';
      bctx.beginPath();
      bctx.arc(64, 64, 58, 0, Math.PI * 2);
      bctx.fill();
      bctx.lineWidth = 8;
      bctx.strokeStyle = '#ca8a04';
      bctx.stroke();
      bctx.fillStyle = '#0f172a';
      bctx.font = 'bold 74px serif';
      bctx.textAlign = 'center';
      bctx.textBaseline = 'middle';
      bctx.fillText('神', 64, 68);
    }
    const kamiTex = new THREE.CanvasTexture(badgeCanvas);
    kamiTex.colorSpace = THREE.SRGBColorSpace;
    const chestBadge = new THREE.Mesh(
      new THREE.CircleGeometry(0.19, 16),
      new THREE.MeshBasicMaterial({ map: kamiTex }),
    );
    chestBadge.position.set(0, 1.44, 0.43);

    // Wide draped sleeves & sage-green Namekian hands
    for (const s of [-1, 1]) {
      const sleeve = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.68, 10), robeWhiteMat);
      sleeve.position.set(s * 0.56, 1.32, 0.08);
      sleeve.rotation.z = s * 0.24;
      sleeve.rotation.x = 0.2;
      sleeve.castShadow = true;
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.105, 8, 8), skinMat);
      hand.position.set(s * 0.62, 1.0, 0.22);
      body.add(sleeve, hand);
    }

    // Elder Namekian Head, Pointed Ears, Antennae & Noble White Mustache
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 14), skinMat);
    head.scale.set(0.96, 1.08, 0.96);
    head.position.y = 2.02;
    head.castShadow = true;
    const crest = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.032, 6, 16), goldMat);
    crest.rotation.x = Math.PI / 2;
    crest.position.y = 2.2;
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.34, 6), skinMat);
      ear.position.set(s * 0.36, 2.04, -0.02);
      ear.rotation.z = s * -1.28;
      // Graceful curved forehead antennae
      const antCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 0.12, 2.24, 0.22),
        new THREE.Vector3(s * 0.22, 2.4, 0.42),
        new THREE.Vector3(s * 0.28, 2.32, 0.58),
      ]);
      const ant = new THREE.Mesh(new THREE.TubeGeometry(antCurve, 10, 0.024, 6, false), skinMat);
      // Elder white eyebrows & drooping mustache
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.045, 0.06), whiteMat);
      brow.position.set(s * 0.12, 2.13, 0.28);
      brow.rotation.z = s * -0.18;
      const mustache = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.32, 6), whiteMat);
      mustache.position.set(s * 0.14, 1.84, 0.29);
      mustache.rotation.z = s * 0.5;
      body.add(ear, ant, brow, mustache);
    }

    // Tall Golden Guardian Staff with floating emerald dragon orb
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.045, 2.45, 10), woodMat);
    staff.position.set(0.7, 1.24, 0.24);
    staff.castShadow = true;
    const staffRing = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.032, 8, 16), goldMat);
    staffRing.position.set(0.7, 2.58, 0.24);
    const emeraldOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 12, 10),
      new THREE.MeshStandardMaterial({ color: '#4ade80', emissive: '#16a34a', emissiveIntensity: 0.9, roughness: 0.1 }),
    );
    emeraldOrb.position.set(0.7, 2.58, 0.24);
    spinParts.push(staffRing);

    // Subtle floating golden halo behind shoulders
    const backHalo = new THREE.Mesh(
      new THREE.TorusGeometry(0.78, 0.03, 8, 32),
      new THREE.MeshBasicMaterial({ color: '#fde047', transparent: true, opacity: 0.72 }),
    );
    backHalo.position.set(0, 1.92, -0.34);
    spinParts.push(backHalo);

    body.add(skirt, innerStrip, torso, capeMantle, goldCollar, sash, backCape, chestBadge, head, crest, staff, staffRing, emeraldOrb, backHalo);
    addAnimeEyes(body, 2.02, 0.29, '#0f172a', '#fde047', false, 0.092);
    addPedestalRing('#facc15', 1.28, 0.06);
  } else if (id === 'kaiosama_norte' || id === 'kaiosama_tower') {
    // Upgraded King Kai (Kaiosama del Norte): plump jovial blue master, royal martial tunic with "界" emblem, white cape, curving antennae, round glossy shades & bright golden halo
    markerColor = '#38bdf8';
    plateY = 3.2;
    markerBaseY = 3.85;

    const tunicMat = new THREE.MeshStandardMaterial({ color: '#1e3a8a', roughness: 0.56, metalness: 0.08 });
    const collarRedMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.55 });
    const bootMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.35, metalness: 0.28 });

    // Grounded stout boots & legs
    for (const s of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.13, 0.42, 10), tunicMat);
      leg.position.set(s * 0.24, 0.3, 0);
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 0.38), bootMat);
      boot.position.set(s * 0.24, 0.11, 0.06);
      boot.castShadow = true;
      body.add(leg, boot);
    }

    // Iconic round plump royal-blue torso
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.62, 18, 16), tunicMat);
    belly.scale.set(1.08, 1.12, 0.96);
    belly.position.y = 0.96;
    belly.castShadow = true;
    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.072, 8, 22), goldMat);
    belt.rotation.x = Math.PI / 2;
    belt.position.y = 0.72;
    const neckTrim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.06, 8, 18), collarRedMat);
    neckTrim.rotation.x = Math.PI / 2;
    neckTrim.position.y = 1.5;

    // Flowing white martial cape down the back
    const cape = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.08, 0.09), whiteMat);
    cape.position.set(0, 0.98, -0.5);
    cape.rotation.x = 0.22;
    cape.castShadow = true;

    // Procedural white circular "界" (Kai) chest emblem
    const kaiCanvas = document.createElement('canvas');
    kaiCanvas.width = 128;
    kaiCanvas.height = 128;
    const kctx = kaiCanvas.getContext('2d');
    if (kctx) {
      kctx.fillStyle = '#ffffff';
      kctx.beginPath();
      kctx.arc(64, 64, 58, 0, Math.PI * 2);
      kctx.fill();
      kctx.lineWidth = 8;
      kctx.strokeStyle = '#1e40af';
      kctx.stroke();
      kctx.fillStyle = '#0f172a';
      kctx.font = 'bold 74px serif';
      kctx.textAlign = 'center';
      kctx.textBaseline = 'middle';
      kctx.fillText('界', 64, 68);
    }
    const kaiTex = new THREE.CanvasTexture(kaiCanvas);
    kaiTex.colorSpace = THREE.SRGBColorSpace;
    const emblem = new THREE.Mesh(
      new THREE.CircleGeometry(0.22, 18),
      new THREE.MeshBasicMaterial({ map: kaiTex }),
    );
    emblem.position.set(0, 1.12, 0.59);

    // Wide martial sleeves & cerulean fists
    for (const s of [-1, 1]) {
      const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), tunicMat);
      shoulder.position.set(s * 0.62, 1.32, 0.04);
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.52, 10), tunicMat);
      sleeve.position.set(s * 0.72, 1.06, 0.1);
      sleeve.rotation.z = s * -0.26;
      sleeve.castShadow = true;
      const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.035, 6, 14), goldMat);
      cuff.rotation.x = Math.PI / 2;
      cuff.position.set(s * 0.78, 0.84, 0.12);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.135, 10, 8), skinMat);
      hand.position.set(s * 0.8, 0.76, 0.14);
      body.add(shoulder, sleeve, cuff, hand);
    }

    // Broad cheerful blue face, mustache/grin, curving antennae & sunglasses
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 18, 16), skinMat);
    head.scale.set(1.06, 0.96, 1.02);
    head.position.y = 1.78;
    head.castShadow = true;
    // Playful white/dark bushy mustache curving into a big jovial grin
    const stacheMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.7 });
    for (const s of [-1, 1]) {
      const stache = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.22, 6, 8), stacheMat);
      stache.position.set(s * 0.14, 1.66, 0.34);
      stache.rotation.z = Math.PI / 2 + s * -0.35;
      // Graceful curved antennae with glowing round tips
      const antCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 0.12, 2.08, 0.08),
        new THREE.Vector3(s * 0.32, 2.34, 0.16),
        new THREE.Vector3(s * 0.44, 2.48, 0.28),
      ]);
      const ant = new THREE.Mesh(new THREE.TubeGeometry(antCurve, 10, 0.025, 6, false), skinMat);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), skinMat);
      tip.position.set(s * 0.44, 2.48, 0.28);
      // Small side cheek ears/fins
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 8), skinMat);
      ear.position.set(s * 0.39, 1.76, 0);
      body.add(stache, ant, tip, ear);
    }

    // Iconic bright floating golden Otherworld halo
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.042, 8, 28),
      new THREE.MeshBasicMaterial({ color: '#fde047' }),
    );
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 2.66;
    bobParts.push({ obj: halo, baseY: 2.66, amp: 0.06, speed: 2.6 });

    body.add(belly, belt, neckTrim, cape, emblem, head, halo);
    addGlasses(1.81, 0.36, '#facc15', '#09090b');
    addPedestalRing('#38bdf8', 1.28, 0.06);
  } else if (id === 'trunks_futuro') {
    // Future Trunks: lavender spiky hair, purple jacket, golden sword across back!
    markerColor = '#a78bfa';
    addHumanoidBase('#6d28d9', '#1e293b', '#facc15', 0.86, 0.72);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), skinMat);
    head.position.y = 1.84;
    const hairMat = new THREE.MeshStandardMaterial({ color: '#a78bfa', roughness: 0.45 });
    for (const s of [-1, 1]) {
      const bang = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.38, 6), hairMat);
      bang.position.set(s * 0.15, 2.02, 0.14);
      bang.rotation.set(0.45, 0, s * -0.42);
      body.add(bang);
    }
    const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.29, 12, 10), hairMat);
    hairCap.position.set(0, 1.94, -0.02);
    // Iconic diagonal sword on back
    const sheath = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.45, 0.08), new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.35, metalness: 0.4 }));
    sheath.position.set(0, 1.24, -0.3);
    sheath.rotation.z = -0.58;
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.38, 8), goldMat);
    hilt.position.set(0.46, 1.84, -0.3);
    hilt.rotation.z = -0.58;
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.05, 0.1), goldMat);
    guard.position.set(0.32, 1.67, -0.3);
    guard.rotation.z = -0.58;
    body.add(head, hairCap, sheath, hilt, guard);
    addAnimeEyes(body, 1.84, 0.26, '#38bdf8', '#7c3aed', false, 0.095);
    addPedestalRing('#a78bfa', 1.04, 0.08);
  } else if (id === 'shin_kaioshin') {
    // Supreme Kai Shin: white mohawk, crimson/teal layered robes, golden Potara earrings!
    markerColor = '#f43f5e';
    addHumanoidBase('#0d9488', '#1e1b4b', '#facc15', 0.9, 0.72);
    const vest = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.56, 0.5), new THREE.MeshStandardMaterial({ color: '#991b1b', roughness: 0.45 }));
    vest.position.y = 1.24;
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.44, 0.22, 10), goldMat);
    collar.position.y = 1.6;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), skinMat);
    head.position.y = 1.88;
    const mohawk = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.32, 0.44), whiteMat);
    mohawk.position.set(0, 2.18, 0.02);
    for (const s of [-1, 1]) {
      const potara = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), new THREE.MeshStandardMaterial({ color: '#facc15', emissive: '#ca8a04', emissiveIntensity: 0.8 }));
      potara.position.set(s * 0.29, 1.76, 0.05);
      body.add(potara);
    }
    body.add(vest, collar, head, mohawk);
    addAnimeEyes(body, 1.88, 0.26, '#0f172a', '#ffffff', true, 0.095);
    addPedestalRing('#f43f5e', 1.08, 0.08);
  } else if (id === 'whis_angel') {
    // Angel Whis: tall ethereal pale-blue skin, huge floating cyan halo ring, crimson robes & glowing orb scepter
    markerColor = '#38bdf8';
    plateY = 3.2;
    markerBaseY = 3.85;
    addHumanoidBase('#7f1d1d', '#0f172a', '#e2e8f0', 1.12, 0.68, 0.14);
    const chestBand = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.18, 0.48), goldMat);
    chestBand.position.y = 1.56;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.29, 14, 12), skinMat);
    head.position.y = 2.12;
    const pompadour = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.28, 0.52, 10), whiteMat);
    pompadour.position.set(0, 2.48, -0.02);
    const haloRing = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.045, 8, 28), new THREE.MeshBasicMaterial({ color: '#67e8f9' }));
    haloRing.rotation.x = Math.PI / 2 - 0.16;
    haloRing.position.set(0, 1.84, -0.04);
    // Iconic golden scepter with floating glowing blue orb
    const scepter = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 2.45, 8), goldMat);
    scepter.position.set(0.58, 1.32, 0.14);
    const orbRing = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.03, 6, 16), goldMat);
    orbRing.position.set(0.58, 2.62, 0.14);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), new THREE.MeshBasicMaterial({ color: '#38bdf8' }));
    orb.position.set(0.58, 2.62, 0.14);
    body.add(chestBand, head, pompadour, haloRing, scepter, orbRing, orb);
    spinParts.push(haloRing, orbRing);
    addPedestalRing('#67e8f9', 1.15, 0.08);
  } else if (id === 'npc_aventuras') {
    // Adventure Guide: bold red/gold explorer tunic, wide explorer hat with brass goggles, backpack & golden compass staff
    markerColor = '#f59e0b';
    addHumanoidBase('#dc2626', '#1e293b', '#78350f', 0.86, 0.74);
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.62, 0.3), new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.72 }));
    pack.position.set(0, 1.18, -0.32);
    const mapRoll = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.64, 10), new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.7 }));
    mapRoll.rotation.z = Math.PI / 2;
    mapRoll.position.set(0, 1.54, -0.3);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.29, 12, 10), skinMat);
    head.position.y = 1.84;
    const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.52, 0.06, 14), new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.6 }));
    hatBrim.position.y = 2.04;
    const hatTop = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.24, 12), new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.65 }));
    hatTop.position.y = 2.18;
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.04, 2.0, 8), goldMat);
    staff.position.set(0.54, 1.0, 0.14);
    const compassOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), new THREE.MeshBasicMaterial({ color: '#fde047' }));
    compassOrb.position.set(0.54, 2.12, 0.14);
    body.add(pack, mapRoll, head, hatBrim, hatTop, staff, compassOrb);
    spinParts.push(compassOrb);
    addGlasses(2.09, 0.28, '#facc15', '#38bdf8');
    addPedestalRing('#ef4444', 1.06, 0.08);
  } else {
    // Stylized default (Announcer, Rift Guardian, Red Ribbon Agent)
    addHumanoidBase(npc.robeColor, '#0f172a', '#1e293b', 0.88, 0.74);
    const shoulder = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.16, 0.5), accentMat);
    shoulder.position.y = 1.5;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.29, 12, 10), skinMat);
    head.position.y = 1.84;
    const emblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), new THREE.MeshBasicMaterial({ color: npc.accentColor }));
    emblem.position.set(0.52, 1.88, 0.14);
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.038, 1.85, 8), darkMat);
    staff.position.set(0.52, 0.92, 0.14);
    body.add(shoulder, head, emblem, staff);
    spinParts.push(emblem);
    addGlasses(1.86, 0.27, '#09090b', npc.accentColor);
    addPedestalRing(npc.accentColor, 1.02, 0.08);
  }

  // Nameplate & Floating Quest Diamond Marker
  const plate = createNameplateSprite(npc.name, npc.title, markerColor);
  plate.position.y = plateY;
  group.add(plate);

  const marker = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.26, 0),
    new THREE.MeshStandardMaterial({
      color: markerColor,
      emissive: markerColor,
      emissiveIntensity: 0.9,
      roughness: 0.18,
      metalness: 0.45,
    }),
  );
  marker.position.y = markerBaseY;
  group.add(marker);
  bobParts.push({ obj: marker, baseY: markerBaseY, amp: 0.18, speed: 3.2 });
  spinParts.push(marker);

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.25, 2.25),
    new THREE.MeshBasicMaterial({
      map: getContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.04;
  group.add(shadow);

  // Subtle idle breathing bob on humanoid body when not Uranai/Guru
  if (id === 'maestro_karin_tower' || id === 'maestro_karin') {
    bobParts.push({ obj: body, baseY: 0.31, amp: 0.025, speed: 2.1 });
  } else if (id !== 'uranai_baba' && id !== 'gran_patriarca') {
    bobParts.push({ obj: body, baseY: 0, amp: 0.035, speed: 2.2 });
  }

  // Keep glassDarkMat referenced cleanly
  void glassDarkMat;

  return { group, marker, spinParts, bobParts };
}

export function buildPortalRig(portal: ZonePortal, unlocked: boolean): {
  group: THREE.Group;
  disc: THREE.Mesh;
} {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    color: '#334155',
    roughness: 0.85,
    metalness: 0.18,
  });

  const arch = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.42, 10, 24, Math.PI), stoneMat);
  arch.position.y = 2.6;
  arch.castShadow = true;
  group.add(arch);

  const colGeo = new THREE.CylinderGeometry(0.46, 0.56, 2.8, 8);
  const colL = new THREE.Mesh(colGeo, stoneMat);
  colL.position.set(-3.2, 1.4, 0);
  const colR = new THREE.Mesh(colGeo, stoneMat);
  colR.position.set(3.2, 1.4, 0);
  colL.castShadow = true;
  colR.castShadow = true;
  group.add(colL, colR);

  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(2.85, 24),
    new THREE.MeshBasicMaterial({
      color: unlocked ? portal.color : '#64748b',
      transparent: true,
      opacity: unlocked ? 0.55 : 0.28,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  disc.position.y = 2.6;
  group.add(disc);

  const label = createNameplateSprite(
    portal.label,
    unlocked ? 'Portal Abierto' : `Requiere PL ${portal.requiredPL}`,
    unlocked ? portal.color : '#94a3b8',
  );
  label.position.y = 6.7;
  label.scale.set(4.2, 1.2, 1);
  group.add(label);

  return { group, disc };
}

/** Ornate Chrono-Temporal Portal placed behind Trunks del Futuro in Templo Pybara. */
export function buildFutureRaidPortalRig(): {
  group: THREE.Group;
  outerRing: THREE.Object3D;
  innerRing: THREE.Object3D;
  vortex: THREE.Mesh;
  runeOrbit: THREE.Group;
} {
  const group = new THREE.Group();

  const metalMat = new THREE.MeshStandardMaterial({
    color: '#1e293b',
    roughness: 0.28,
    metalness: 0.85,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#facc15',
    emissive: '#b45309',
    emissiveIntensity: 0.35,
    roughness: 0.24,
    metalness: 0.88,
  });
  const cyanMat = new THREE.MeshBasicMaterial({
    color: '#38bdf8',
    transparent: true,
    opacity: 0.9,
  });

  // Stepped circular dais base
  const dais1 = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 5.1, 0.32, 28), metalMat);
  dais1.position.y = 0.16;
  dais1.receiveShadow = true;
  const daisTrim = new THREE.Mesh(new THREE.TorusGeometry(4.65, 0.1, 8, 32), goldMat);
  daisTrim.rotation.x = Math.PI / 2;
  daisTrim.position.y = 0.3;
  group.add(dais1, daisTrim);

  // Twin Chrono pillars flanking the portal
  for (const s of [-1, 1]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.9, 6.2, 1.05), metalMat);
    pillar.position.set(s * 4.15, 3.1, 0);
    pillar.castShadow = true;
    const band1 = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.28, 1.15), goldMat);
    band1.position.set(s * 4.15, 1.4, 0);
    const band2 = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.28, 1.15), goldMat);
    band2.position.set(s * 4.15, 4.9, 0);
    const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), cyanMat);
    tip.position.set(s * 4.15, 6.85, 0);
    group.add(pillar, band1, band2, tip);
  }

  // Outer carved gold ring
  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(3.85, 0.28, 12, 42), goldMat);
  outerRing.position.y = 4.1;
  outerRing.castShadow = true;
  group.add(outerRing);

  // Inner counter-rotating cyan energy ring
  const innerRing = new THREE.Mesh(
    new THREE.TorusGeometry(3.32, 0.12, 10, 36),
    new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
    }),
  );
  innerRing.position.y = 4.1;
  group.add(innerRing);

  // Swirling temporal vortex core
  const vortex = new THREE.Mesh(
    new THREE.CircleGeometry(3.22, 36),
    new THREE.MeshBasicMaterial({
      color: '#4338ca',
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  vortex.position.y = 4.1;
  group.add(vortex);

  const coreGlow = new THREE.Mesh(
    new THREE.RingGeometry(0.75, 2.55, 28),
    new THREE.MeshBasicMaterial({
      color: '#67e8f9',
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  coreGlow.position.set(0, 4.1, 0.04);
  group.add(coreGlow);

  // Orbiting rune crystals
  const runeOrbit = new THREE.Group();
  runeOrbit.position.y = 4.1;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rune = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.24, 0),
      new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? '#fef08a' : '#38bdf8',
      }),
    );
    rune.position.set(Math.cos(a) * 4.45, Math.sin(a) * 4.45, 0.25);
    runeOrbit.add(rune);
  }
  group.add(runeOrbit);

  const label = createNameplateSprite(
    'Portal de Raids · Futuro',
    '10 Zonas · Equipo God y Angel',
    '#38bdf8',
  );
  label.position.y = 9.0;
  label.scale.set(5.4, 1.45, 1);
  group.add(label);

  return { group, outerRing, innerRing, vortex, runeOrbit };
}

export function buildLootMesh(drop: LootDrop): THREE.Group {
  const g = new THREE.Group();
  let color = '#fbbf24';
  let mesh: THREE.Mesh;

  const rarityColorMap: Record<NonNullable<LootDrop['rarityTier']>, string> = {
    common: '#94a3b8',
    uncommon: '#22c55e',
    rare: '#38bdf8',
    epic: '#a855f7',
    legendary: '#f59e0b',
    mythic: '#f43f5e',
    god: '#e879f9',
    angel: '#fef08a',
  };
  const beamColor = drop.rarityTier ? rarityColorMap[drop.rarityTier] : undefined;

  if (drop.bookId) {
    color = beamColor ?? '#a855f7';
    mesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.56, 0.14),
      new THREE.MeshStandardMaterial({
        color,
        roughness: 0.25,
        metalness: 0.4,
        emissive: color,
        emissiveIntensity: 0.65,
      }),
    );
  } else if (drop.gemColor) {
    const gemHex: Record<string, string> = {
      red: '#ef4444',
      yellow: '#facc15',
      green: '#22c55e',
      blue: '#38bdf8',
      purple: '#a855f7',
      white: '#f8fafc',
    };
    color = gemHex[drop.gemColor] ?? '#38bdf8';
    mesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.34, 0),
      new THREE.MeshPhysicalMaterial({
        color,
        roughness: 0.08,
        metalness: 0.2,
        clearcoat: 1.0,
        emissive: color,
        emissiveIntensity: 0.85,
      }),
    );
  } else if (drop.isSafeguard) {
    color = '#c084fc';
    mesh = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.34, 0),
      new THREE.MeshStandardMaterial({
        color,
        roughness: 0.2,
        metalness: 0.75,
        emissive: '#9333ea',
        emissiveIntensity: 0.75,
      }),
    );
  } else if (drop.isScrollFragment) {
    color = '#f59e0b';
    mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 0.55, 10),
      new THREE.MeshStandardMaterial({
        color: '#fef3c7',
        roughness: 0.4,
        metalness: 0.2,
        emissive: '#f59e0b',
        emissiveIntensity: 0.55,
      }),
    );
    mesh.rotation.z = Math.PI / 5;
  } else if (drop.kind === 'zeni') {
    color = '#fbbf24';
    mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 0.1, 14),
      new THREE.MeshStandardMaterial({
        color,
        metalness: 0.9,
        roughness: 0.18,
        emissive: '#f59e0b',
        emissiveIntensity: 0.35,
      }),
    );
    mesh.rotation.x = Math.PI / 2;
  } else if (drop.kind === 'esencia_ki' || drop.kind === 'aleacion_galactica' || drop.kind === 'fragmento_estelar' || drop.kind === 'nucleo_supremo') {
    const matColorMap: Record<string, string> = {
      esencia_ki: '#38bdf8',
      aleacion_galactica: '#c084fc',
      fragmento_estelar: '#fbbf24',
      nucleo_supremo: '#f43f5e',
    };
    color = matColorMap[drop.kind] ?? '#38bdf8';
    mesh = new THREE.Mesh(
      drop.kind === 'nucleo_supremo'
        ? new THREE.IcosahedronGeometry(0.36, 0)
        : drop.kind === 'fragmento_estelar'
          ? new THREE.OctahedronGeometry(0.35, 0)
          : new THREE.DodecahedronGeometry(0.3, 0),
      new THREE.MeshPhysicalMaterial({
        color,
        roughness: 0.14,
        metalness: 0.55,
        clearcoat: 1.0,
        emissive: color,
        emissiveIntensity: 0.78,
      }),
    );
  } else if (drop.kind === 'senzu') {
    color = '#4ade80';
    mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 12, 10),
      new THREE.MeshStandardMaterial({
        color,
        roughness: 0.25,
        metalness: 0.1,
        emissive: '#16a34a',
        emissiveIntensity: 0.55,
      }),
    );
    mesh.scale.set(0.85, 1.15, 0.85);
  } else if (drop.kind === 'esfera_fragmento') {
    color = '#f97316';
    mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.36, 16, 14),
      new THREE.MeshPhysicalMaterial({
        color: '#f59e0b',
        roughness: 0.08,
        metalness: 0.05,
        clearcoat: 1.0,
        emissive: '#ea580c',
        emissiveIntensity: 0.65,
      }),
    );
  } else {
    color = beamColor ?? '#38bdf8';
    mesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.28, 0),
      new THREE.MeshStandardMaterial({
        color,
        roughness: 0.2,
        metalness: 0.6,
        emissive: color,
        emissiveIntensity: 0.5,
      }),
    );
  }

  g.add(mesh);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.35, 0.56, 16),
    new THREE.MeshBasicMaterial({
      color: beamColor ?? color,
      transparent: true,
      opacity:
        drop.rarityTier === 'angel'
          ? 1.0
          : drop.rarityTier === 'god'
            ? 0.95
            : drop.rarityTier === 'mythic'
              ? 0.88
              : 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = -0.35;
  g.add(ring);

  // Vertical rarity light beam column (common faint -> angel towering celestial gold)
  if (drop.rarityTier) {
    const heightMap: Record<NonNullable<LootDrop['rarityTier']>, number> = {
      common: 2.0,
      uncommon: 3.1,
      rare: 4.4,
      epic: 6.0,
      legendary: 7.8,
      mythic: 10.2,
      god: 13.0,
      angel: 16.5,
    };
    const radiusMap: Record<NonNullable<LootDrop['rarityTier']>, number> = {
      common: 0.08,
      uncommon: 0.11,
      rare: 0.14,
      epic: 0.18,
      legendary: 0.23,
      mythic: 0.28,
      god: 0.34,
      angel: 0.42,
    };
    const opacityMap: Record<NonNullable<LootDrop['rarityTier']>, number> = {
      common: 0.16,
      uncommon: 0.24,
      rare: 0.32,
      epic: 0.4,
      legendary: 0.49,
      mythic: 0.58,
      god: 0.68,
      angel: 0.8,
    };
    const bh = heightMap[drop.rarityTier];
    const br = radiusMap[drop.rarityTier];
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(br * 0.6, br, bh, 10, 1, true),
      new THREE.MeshBasicMaterial({
        color: beamColor ?? color,
        transparent: true,
        opacity: opacityMap[drop.rarityTier],
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    beam.position.y = bh / 2 - 0.3;
    g.add(beam);
  }

  return g;
}
