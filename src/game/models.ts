import * as THREE from 'three';
import { APPEARANCE_PALETTES, RACE_CONFIGS, RARITY_CONFIG } from '../shared/gameConfig.ts';
import type {
  AppearanceConfig,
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
  hairMat: THREE.MeshStandardMaterial;
  baseHairColor: string;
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
    return pivot;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  body.add(leftLeg, rightLeg);

  // 7. Contact Shadow grounded at y=0.04
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.9, 1.9),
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

  // 8. Layered Energy Aura (hidden when calm, roars to life when charging/transformed!)
  const auraGroup = new THREE.Group();
  auraGroup.visible = false;
  group.add(auraGroup);

  const auraMatInner = new THREE.MeshBasicMaterial({
    color: cfg.auraColor,
    transparent: true,
    opacity: 0.36,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const auraMatOuter = new THREE.MeshBasicMaterial({
    color: cfg.auraColor,
    transparent: true,
    opacity: 0.18,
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
    opacity: 0.6,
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
    opacity: 0.9,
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
    hairMat,
    baseHairColor: hairColor,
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
  };
}

export function applyAppearanceToRig(
  rig: FighterRig,
  race: RaceId,
  appearance?: AppearanceConfig,
  equipped?: EquippedState,
  equipmentMeta?: Partial<Record<ItemId, EquipmentRollData>>,
): void {
  const pal = APPEARANCE_PALETTES[race];
  const cfg = RACE_CONFIGS[race];
  const skin = pal.skins[appearance?.skinIndex ?? 0] ?? cfg.skinColor;
  const hair = pal.hairs[appearance?.hairColorIndex ?? 0] ?? cfg.hairColor;
  const outfit = pal.outfits[appearance?.outfitIndex ?? 0] ?? { gi: cfg.giColor, accent: cfg.accentColor };
  rig.skinMat.color.set(skin);
  rig.hairMat.color.set(hair);
  rig.baseHairColor = hair;

  // Fase 14: 3D equipment visual override for equipped armor/pants/boots/gloves
  let giColor = outfit.gi;
  let accentColor = outfit.accent;
  if (equipped?.armor === 'armadura_saiyan') {
    giColor = '#f8fafc';
    accentColor = '#eab308';
  } else if (equipped?.armor === 'traje_entrenamiento') {
    giColor = '#ea580c';
    accentColor = '#1d4ed8';
  }
  if (equipped?.pants === 'pantalones_entrenamiento' && !equipped?.armor) {
    accentColor = '#2563eb';
  }
  if (equipped?.gloves === 'guantes_ki' || equipped?.boots === 'botas_gravedad') {
    accentColor = equipped?.armor === 'armadura_saiyan' ? '#38bdf8' : '#facc15';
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
  } else {
    rig.giMat.emissive.set('#000000');
    rig.giMat.emissiveIntensity = 0;
    rig.accentMat.emissive.set('#000000');
    rig.accentMat.emissiveIntensity = 0;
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
}

export function buildMobRig(mob: MobState): MobRig {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  const primaryMat = new THREE.MeshStandardMaterial({
    color: mob.primaryColor,
    roughness: mob.archetype === 'soldier' || mob.archetype === 'boss' ? 0.35 : 0.72,
    metalness: mob.archetype === 'soldier' || mob.archetype === 'boss' ? 0.42 : 0.08,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: mob.accentColor,
    roughness: 0.4,
    metalness: 0.22,
  });

  if (mob.archetype === 'wolf') {
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.65, 1.35), primaryMat);
    torso.position.y = 0.72;
    torso.castShadow = true;
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.62, 6), primaryMat);
    head.rotation.x = Math.PI / 2;
    head.position.set(0, 0.92, 0.85);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.65, 5), accentMat);
    tail.rotation.x = -Math.PI / 3;
    tail.position.set(0, 0.95, -0.78);
    body.add(torso, head, tail);
  } else {
    const torsoH = mob.archetype === 'ogre' ? 1.15 : 0.9;
    const torsoW = mob.archetype === 'ogre' ? 1.0 : 0.76;
    const torso = new THREE.Mesh(
      new THREE.BoxGeometry(torsoW, torsoH, 0.52),
      primaryMat,
    );
    torso.position.y = 1.05;
    torso.castShadow = true;
    body.add(torso);

    const headSize = mob.archetype === 'saibaman' ? 0.38 : 0.31;
    const head = new THREE.Mesh(new THREE.SphereGeometry(headSize, 12, 10), primaryMat);
    head.position.y = 1.05 + torsoH * 0.5 + headSize * 0.85;
    head.castShadow = true;
    body.add(head);

    // Glowing eyes or scouter visor
    const eyeMat = new THREE.MeshBasicMaterial({
      color: mob.archetype === 'saibaman' ? '#ef4444' : '#38bdf8',
    });
    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(mob.archetype === 'soldier' ? 0.44 : 0.32, 0.1, 0.12),
      eyeMat,
    );
    visor.position.set(0, head.position.y + 0.02, headSize * 0.88);
    body.add(visor);

    // Shoulders / arms
    const armGeo = new THREE.CylinderGeometry(0.13, 0.11, 0.78, 8);
    const lArm = new THREE.Mesh(armGeo, accentMat);
    lArm.position.set(-(torsoW * 0.5 + 0.18), 1.18, 0.12);
    lArm.rotation.x = 0.25;
    const rArm = new THREE.Mesh(armGeo, accentMat);
    rArm.position.set(torsoW * 0.5 + 0.18, 1.18, 0.12);
    rArm.rotation.x = 0.25;
    body.add(lArm, rArm);

    // Boss crown/cape & spikes
    if (mob.archetype === 'boss') {
      const cape = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.4, 0.08), accentMat);
      cape.position.set(0, 1.0, -0.34);
      cape.rotation.x = 0.15;
      body.add(cape);
      for (let i = -1; i <= 1; i++) {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.48, 5), accentMat);
        horn.position.set(i * 0.18, head.position.y + 0.35, -0.05);
        horn.rotation.z = -i * 0.32;
        body.add(horn);
      }
    }
  }

  body.scale.setScalar(mob.scale);

  // Contact shadow
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.0 * mob.scale, 2.0 * mob.scale),
    new THREE.MeshBasicMaterial({
      map: getContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.65,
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
  hpGroup.position.y = 2.55 * mob.scale;
  const hpBg = new THREE.Mesh(
    new THREE.PlaneGeometry(1.75, 0.19),
    new THREE.MeshBasicMaterial({ color: '#090d16', side: THREE.DoubleSide }),
  );
  const hpFill = new THREE.Mesh(
    new THREE.PlaneGeometry(1.68, 0.13),
    new THREE.MeshBasicMaterial({ color: '#ef4444', side: THREE.DoubleSide }),
  );
  hpFill.position.z = 0.01;
  hpGroup.add(hpBg, hpFill);
  group.add(hpGroup);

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
  };
}

export function buildNpcRig(npc: ZoneNpc): { group: THREE.Group; marker: THREE.Mesh } {
  const group = new THREE.Group();
  const robeMat = new THREE.MeshStandardMaterial({ color: npc.robeColor, roughness: 0.78 });
  const accentMat = new THREE.MeshStandardMaterial({ color: npc.accentColor, roughness: 0.55 });
  const skinMat = new THREE.MeshStandardMaterial({ color: '#f1c29b', roughness: 0.62 });

  const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.52, 1.45, 10), robeMat);
  robe.position.y = 0.72;
  robe.castShadow = true;
  group.add(robe);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), skinMat);
  head.position.y = 1.68;
  head.castShadow = true;
  group.add(head);

  const beard = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.42, 6), accentMat);
  beard.rotation.x = Math.PI;
  beard.position.set(0, 1.44, 0.18);
  group.add(beard);

  const staff = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 1.9, 6),
    new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.85 }),
  );
  staff.position.set(0.5, 0.95, 0.15);
  group.add(staff);

  const plate = createNameplateSprite(npc.name, npc.title, '#fbbf24');
  plate.position.y = 2.6;
  group.add(plate);

  // Floating quest diamond marker
  const marker = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.26, 0),
    new THREE.MeshStandardMaterial({
      color: '#fbbf24',
      emissive: '#f59e0b',
      emissiveIntensity: 0.8,
      roughness: 0.2,
      metalness: 0.4,
    }),
  );
  marker.position.y = 3.28;
  group.add(marker);

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.9, 1.9),
    new THREE.MeshBasicMaterial({
      map: getContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.65,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.04;
  group.add(shadow);

  return { group, marker };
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

export function buildLootMesh(drop: LootDrop): THREE.Group {
  const g = new THREE.Group();
  let color = '#fbbf24';
  let mesh: THREE.Mesh;

  if (drop.kind === 'zeni') {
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
    color = '#38bdf8';
    mesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.28, 0),
      new THREE.MeshStandardMaterial({
        color,
        roughness: 0.2,
        metalness: 0.6,
        emissive: '#0284c7',
        emissiveIntensity: 0.5,
      }),
    );
  }

  g.add(mesh);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.35, 0.52, 16),
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.5,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = -0.35;
  g.add(ring);

  return g;
}
