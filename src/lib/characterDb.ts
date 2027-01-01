import {
  createUserWithEmailAndPassword,
  deleteUser,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  getDocFromServer,
  serverTimestamp,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import { COMBAT_CONSTANTS } from '../shared/gameConfig.ts';
import type { AppearanceConfig, PlayerState, RaceId, ZoneId } from '../shared/types.ts';
import { auth, db, handleFirestoreError, OperationType } from './firebase.ts';

// Synchronized verbatim with firebase-blueprint.json & firestore.rules
export const USERNAME_REGEX = /^[a-zA-Z0-9_]{3,18}$/;
export const USERNAME_LOWER_REGEX = /^[a-z0-9_]{3,18}$/;
export const VALID_RACES: readonly RaceId[] = ['terricola', 'namekiano', 'saiyan'];
export const VALID_ZONES: readonly ZoneId[] = [
  'pueblo_aru',
  'montana_paozu',
  'planeta_namek',
  'planeta_yardrat',
  'yermo_guerreros',
  'planeta_kaio',
  'mundo_androide',
  'reino_supremo',
  'planeta_bills',
  'excursion_dimensional',
  'cuartel_patrulla_roja',
  'habitacion_tiempo',
  'raid_futuro',
];
export const PASSWORD_MIN_LENGTH = 6;
export const PASSWORD_MAX_LENGTH = 128;
const SYNTHETIC_EMAIL_DOMAIN = 'dragonkionline.app';

export interface UserProfileDoc {
  uid: string;
  username: string;
  usernameLower: string;
  race: RaceId;
  powerLevel: number;
  zoneId: ZoneId;
  appearance: AppearanceConfig;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface CharacterSaveDoc {
  uid: string;
  username: string;
  usernameLower: string;
  name: string;
  race: RaceId;
  powerLevel: number;
  zeni: number;
  gems: number;
  zoneId: ZoneId;
  saveData: Record<string, unknown>;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface LoadedAccountResult {
  uid: string;
  profile: UserProfileDoc | null;
  character: CharacterSaveDoc | null;
  needsCharacterSetup: boolean;
  inferredUsername?: string;
  inferredUsernameLower?: string;
}

export function normalizeUsername(raw: string): { username: string; usernameLower: string } {
  const username = raw.trim();
  return { username, usernameLower: username.toLowerCase() };
}

export function usernameToEmail(usernameLower: string): string {
  return `${usernameLower}@${SYNTHETIC_EMAIL_DOMAIN}`;
}

export function emailToUsernameLower(email: string | null | undefined): string {
  if (!email) return '';
  const at = email.indexOf('@');
  if (at <= 0) return '';
  return email.slice(0, at).toLowerCase();
}

export function validateUsername(rawUsername: string): string | null {
  const { username, usernameLower } = normalizeUsername(rawUsername);
  if (!USERNAME_REGEX.test(username) || !USERNAME_LOWER_REGEX.test(usernameLower)) {
    return 'El usuario debe tener entre 3 y 18 caracteres (solo letras, números o guion bajo).';
  }
  return null;
}

export function validateCredentials(rawUsername: string, password: string): string | null {
  const uErr = validateUsername(rawUsername);
  if (uErr) return uErr;
  if (password.length < PASSWORD_MIN_LENGTH) {
    return `La contraseña debe tener al menos ${PASSWORD_MIN_LENGTH} caracteres.`;
  }
  if (password.length > PASSWORD_MAX_LENGTH) {
    return 'La contraseña es demasiado larga.';
  }
  return null;
}

export function mapAuthErrorToSpanish(err: unknown): string {
  const code =
    err && typeof err === 'object' && 'code' in err ? String((err as { code: unknown }).code) : '';
  switch (code) {
    case 'auth/email-already-in-use':
      return 'Ese nombre de usuario ya está registrado. Elige otro o inicia sesión.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Usuario o contraseña incorrectos.';
    case 'auth/weak-password':
      return 'La contraseña debe tener al menos 6 caracteres.';
    case 'auth/invalid-email':
      return 'Nombre de usuario inválido. Usa letras, números o guion bajo (3–18).';
    case 'auth/operation-not-allowed':
      return 'El inicio de sesión con usuario/contraseña aún no está habilitado en la consola de Firebase (Authentication → Sign-in method → Email/Password).';
    case 'auth/too-many-requests':
      return 'Demasiados intentos fallidos. Espera un momento e inténtalo de nuevo.';
    case 'auth/network-request-failed':
      return 'Error de conexión con Firebase. Verifica tu internet e intenta nuevamente.';
    case 'auth/requires-recent-login':
      return 'Por seguridad, vuelve a iniciar sesión antes de eliminar tu personaje.';
    default:
      if (err instanceof Error && err.message.includes('Missing or insufficient permissions')) {
        return 'Permiso denegado en la base de datos. Verifica tu sesión.';
      }
      return 'No se pudo completar la operación con Firebase. Intenta de nuevo.';
  }
}

function clampInt(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function clampNumber(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
}

function sanitizeZoneId(zoneId: ZoneId | undefined): ZoneId {
  return zoneId && VALID_ZONES.includes(zoneId) ? zoneId : 'pueblo_aru';
}

function sanitizeRace(race: RaceId | undefined): RaceId {
  return race && VALID_RACES.includes(race) ? race : 'saiyan';
}

function sanitizeAppearance(a: AppearanceConfig | undefined): AppearanceConfig {
  return {
    skinIndex: clampInt(a?.skinIndex ?? 0, 0, 10),
    hairColorIndex: clampInt(a?.hairColorIndex ?? 0, 0, 10),
    outfitIndex: clampInt(a?.outfitIndex ?? 0, 0, 10),
  };
}

/** Recursively strips undefined values and non-finite numbers so Firestore writes succeed with native Maps/Lists. */
export function sanitizeForFirestore<T>(value: T): T {
  if (value === null || value === undefined) {
    return null as T;
  }
  if (typeof value === 'number') {
    return (Number.isFinite(value) ? value : 0) as T;
  }
  if (typeof value === 'string' || typeof value === 'boolean') {
    return value;
  }
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => sanitizeForFirestore(item)) as T;
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v === undefined) continue;
      out[k] = sanitizeForFirestore(v);
    }
    return out as T;
  }
  return null as T;
}

export function buildSaveDataFromPlayer(p: PlayerState): Record<string, unknown> {
  const raw: Record<string, unknown> = {
    name: (p.name || 'Guerrero Z').trim().slice(0, 18),
    race: sanitizeRace(p.race),
    powerLevel: clampNumber(Math.round(p.powerLevel ?? COMBAT_CONSTANTS.STARTER_POWER_LEVEL), 0, 1_000_000_000_000),
    powerLimitTier: clampInt(p.powerLimitTier ?? 0, 0, 50),
    powerLimit: clampNumber(Math.round(p.powerLimit ?? 10000), 0, 1_000_000_000_000),
    totalXp: clampNumber(Math.round(p.totalXp ?? 0), 0, 1_000_000_000_000),
    unlockedSkills: Array.isArray(p.unlockedSkills) ? p.unlockedSkills.slice(0, 64) : [],
    potentialPoints: clampInt(p.potentialPoints ?? 0, 0, 500),
    zeni: clampNumber(Math.round(p.zeni ?? 100), 0, 1_000_000_000_000),
    gems: clampNumber(Math.round(p.gems ?? 0), 0, 1_000_000_000),
    upgrades: p.upgrades,
    zoneId: sanitizeZoneId(p.zoneId),
    inventory: Array.isArray(p.inventory) ? p.inventory.slice(0, 200) : [],
    equipped: p.equipped,
    equipmentMeta: p.equipmentMeta,
    dailyActivities: p.dailyActivities,
    senzuLevel: clampInt(p.senzuLevel ?? 1, 1, 10),
    senzuPlant: p.senzuPlant,
    activeAmulets: p.activeAmulets,
    currentSubZoneId: p.currentSubZoneId ?? 'aldea_aru',
    storyQuestIndex: p.storyQuestIndex ?? 0,
    storyQuestProgress: p.storyQuestProgress,
    activeBounty: p.activeBounty ?? null,
    bountyCooldowns: p.bountyCooldowns ?? {},
    unlockedRegions: Array.isArray(p.unlockedRegions) ? p.unlockedRegions.slice(0, 20) : ['tierra'],
    defeatedRegionalBosses: Array.isArray(p.defeatedRegionalBosses)
      ? p.defeatedRegionalBosses.slice(0, 50)
      : [],
    bestExcursionPhase: p.bestExcursionPhase ?? 0,
    dragonBalls: Array.isArray(p.dragonBalls) ? p.dragonBalls.slice(0, 7) : [],
    hasShenlongPower: Boolean(p.hasShenlongPower),
    questIndex: p.questIndex ?? 0,
    questProgress: p.questProgress ?? 0,
    questReadyToTurnIn: Boolean(p.questReadyToTurnIn),
    kills: p.kills ?? 0,
    dragonBallsCollected: p.dragonBallsCollected ?? 0,
    claimedMilestones: Array.isArray(p.claimedMilestones) ? p.claimedMilestones.slice(0, 100) : [],
    appearance: sanitizeAppearance(p.appearance),
    disciple: p.disciple,
    clanId: p.clanId ?? null,
    clanTag: p.clanTag ?? null,
    tournamentPoints: p.tournamentPoints ?? 0,
    tournamentWins: p.tournamentWins ?? 0,
    skillLevels: p.skillLevels ?? {},
    skillBooks: Array.isArray(p.skillBooks) ? p.skillBooks.slice(0, 80) : [],
    learningSkills: Array.isArray(p.learningSkills) ? p.learningSkills.slice(0, 20) : [],
    scrollFragments: p.scrollFragments ?? 0,
    safeguardStones: p.safeguardStones ?? 0,
    starGems: p.starGems ?? {},
    shenlongAuraUnlocked: Boolean(p.shenlongAuraUnlocked),
    shenlongAuraEquipped: Boolean(p.shenlongAuraEquipped),
    disciplePermanentBoostPct: p.disciplePermanentBoostPct ?? 0,
    dragonSummonCooldownUntil: p.dragonSummonCooldownUntil ?? 0,
    knowsFusionDance: Boolean(p.knowsFusionDance),
    leaderTeleportCooldownUntil: p.leaderTeleportCooldownUntil ?? 0,
    supremeClanTitleUntil: p.supremeClanTitleUntil ?? 0,
    uniqueTransformUnlocked: Boolean(p.uniqueTransformUnlocked),
    updatedAt: Date.now(),
  };
  return sanitizeForFirestore(raw);
}

async function getFreshDoc(ref: ReturnType<typeof doc>) {
  try {
    return await getDocFromServer(ref);
  } catch (err) {
    if (
      err instanceof Error &&
      (err.message.includes('offline') || err.message.includes('unavailable'))
    ) {
      return await getDoc(ref);
    }
    throw err;
  }
}

export async function loadAccountCharacter(uid: string): Promise<LoadedAccountResult> {
  const userPath = `users/${uid}`;
  const charPath = `users/${uid}/character/main`;

  let profileSnap;
  try {
    profileSnap = await getFreshDoc(doc(db, 'users', uid));
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, userPath);
  }

  if (!profileSnap.exists()) {
    const inferredUsernameLower = emailToUsernameLower(auth.currentUser?.email);
    const inferredUsername =
      (auth.currentUser?.displayName && USERNAME_REGEX.test(auth.currentUser.displayName)
        ? auth.currentUser.displayName
        : inferredUsernameLower) || '';
    return {
      uid,
      profile: null,
      character: null,
      needsCharacterSetup: true,
      inferredUsername,
      inferredUsernameLower,
    };
  }

  const profile = profileSnap.data() as UserProfileDoc;

  let charSnap;
  try {
    charSnap = await getFreshDoc(doc(db, 'users', uid, 'character', 'main'));
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, charPath);
  }

  return {
    uid,
    profile,
    character: charSnap.exists() ? (charSnap.data() as CharacterSaveDoc) : null,
    needsCharacterSetup: !charSnap.exists(),
  };
}

export async function createCharacterDocumentsForCurrentUser(params: {
  username: string;
  race: RaceId;
  appearance: AppearanceConfig;
}): Promise<{ profile: UserProfileDoc; character: CharacterSaveDoc }> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('No hay una sesión autenticada.');
  }
  const { username, usernameLower } = normalizeUsername(params.username);
  const uErr = validateUsername(username);
  if (uErr) {
    throw new Error(uErr);
  }

  const safeRace = sanitizeRace(params.race);
  const safeAppearance = sanitizeAppearance(params.appearance);
  const starterPl = COMBAT_CONSTANTS.STARTER_POWER_LEVEL;
  const starterZone: ZoneId = 'pueblo_aru';

  const batch = writeBatch(db);
  const usernameRef = doc(db, 'usernames', usernameLower);
  const userRef = doc(db, 'users', user.uid);
  const charRef = doc(db, 'users', user.uid, 'character', 'main');

  const initialSaveData: Record<string, unknown> = sanitizeForFirestore({
    name: username,
    race: safeRace,
    powerLevel: starterPl,
    powerLimitTier: 0,
    zeni: 100,
    gems: 0,
    zoneId: starterZone,
    currentSubZoneId: 'aldea_aru',
    appearance: safeAppearance,
    updatedAt: Date.now(),
  });

  batch.set(usernameRef, {
    uid: user.uid,
    username,
    usernameLower,
    createdAt: serverTimestamp(),
  });

  batch.set(userRef, {
    uid: user.uid,
    username,
    usernameLower,
    race: safeRace,
    powerLevel: starterPl,
    zoneId: starterZone,
    appearance: safeAppearance,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(charRef, {
    uid: user.uid,
    username,
    usernameLower,
    name: username,
    race: safeRace,
    powerLevel: starterPl,
    zeni: 100,
    gems: 0,
    zoneId: starterZone,
    saveData: initialSaveData,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/character/main`);
  }

  const profile: UserProfileDoc = {
    uid: user.uid,
    username,
    usernameLower,
    race: safeRace,
    powerLevel: starterPl,
    zoneId: starterZone,
    appearance: safeAppearance,
  };
  const character: CharacterSaveDoc = {
    uid: user.uid,
    username,
    usernameLower,
    name: username,
    race: safeRace,
    powerLevel: starterPl,
    zeni: 100,
    gems: 0,
    zoneId: starterZone,
    saveData: initialSaveData,
  };
  return { profile, character };
}

export async function registerUniqueCharacterAccount(params: {
  username: string;
  password: string;
  race: RaceId;
  appearance: AppearanceConfig;
}): Promise<{ profile: UserProfileDoc; character: CharacterSaveDoc }> {
  const credErr = validateCredentials(params.username, params.password);
  if (credErr) {
    throw new Error(credErr);
  }
  const { username, usernameLower } = normalizeUsername(params.username);
  const email = usernameToEmail(usernameLower);

  const cred = await createUserWithEmailAndPassword(auth, email, params.password);
  try {
    await updateProfile(cred.user, { displayName: username });
  } catch {
    // Non-fatal display name sync failure
  }

  return createCharacterDocumentsForCurrentUser({
    username,
    race: params.race,
    appearance: params.appearance,
  });
}

export async function signInCharacterAccount(params: {
  username: string;
  password: string;
}): Promise<LoadedAccountResult> {
  const credErr = validateCredentials(params.username, params.password);
  if (credErr) {
    throw new Error(credErr);
  }
  const { usernameLower } = normalizeUsername(params.username);
  const email = usernameToEmail(usernameLower);

  const cred = await signInWithEmailAndPassword(auth, email, params.password);
  return loadAccountCharacter(cred.user.uid);
}

export async function saveCharacterToCloud(
  profile: UserProfileDoc,
  player: PlayerState,
): Promise<void> {
  const user = auth.currentUser;
  if (!user || user.uid !== profile.uid) return;

  const safeRace = sanitizeRace(player.race);
  const safeZone = sanitizeZoneId(player.zoneId);
  const safeAppearance = sanitizeAppearance(player.appearance);
  const safeName = (player.name || profile.username).trim().slice(0, 18) || profile.username;
  const safePower = clampNumber(Math.round(player.powerLevel ?? 0), 0, 1_000_000_000_000);
  const safeZeni = clampNumber(Math.round(player.zeni ?? 0), 0, 1_000_000_000_000);
  const safeGems = clampNumber(Math.round(player.gems ?? 0), 0, 1_000_000_000);
  const saveData = buildSaveDataFromPlayer(player);

  if (Object.keys(saveData).length > 65) {
    throw new Error('Save data exceeds allowed schema key limit.');
  }

  const batch = writeBatch(db);
  batch.update(doc(db, 'users', profile.uid), {
    race: safeRace,
    powerLevel: safePower,
    zoneId: safeZone,
    appearance: safeAppearance,
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'users', profile.uid, 'character', 'main'), {
    name: safeName,
    race: safeRace,
    powerLevel: safePower,
    zeni: safeZeni,
    gems: safeGems,
    zoneId: safeZone,
    saveData,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${profile.uid}/character/main`);
  }
}

export async function deleteAccountCharacter(
  uid: string,
  usernameLower: string,
): Promise<void> {
  const user = auth.currentUser;
  if (!user || user.uid !== uid) {
    throw new Error('Sesión inválida.');
  }

  const batch = writeBatch(db);
  batch.delete(doc(db, 'users', uid, 'character', 'main'));
  batch.delete(doc(db, 'users', uid));
  batch.delete(doc(db, 'usernames', usernameLower));

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `users/${uid}`);
  }

  try {
    await deleteUser(user);
  } catch {
    await signOut(auth);
  }
}

export async function signOutAccount(): Promise<void> {
  await signOut(auth);
}
