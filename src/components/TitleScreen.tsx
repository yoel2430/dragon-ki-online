import { useEffect, useMemo, useState } from 'react';
import { Eye, EyeOff, Loader2, LogOut, Trash2, Upload, UserCheck, UserPlus } from 'lucide-react';
import {
  buildSaveDataFromPlayer,
  createCharacterDocumentsForCurrentUser,
  deleteAccountCharacter,
  mapAuthErrorToSpanish,
  registerUniqueCharacterAccount,
  saveCharacterToCloud,
  signInCharacterAccount,
  signOutAccount,
  validateCredentials,
  validateUsername,
  type CharacterSaveDoc,
  type LoadedAccountResult,
  type UserProfileDoc,
} from '../lib/characterDb.ts';
import { formatPowerLevel } from '../shared/combatMath.ts';
import {
  APPEARANCE_PALETTES,
  COMBAT_CONSTANTS,
  RACE_CONFIGS,
  RACE_LIST,
  ZONES,
  getPowerLimitForTier,
} from '../shared/gameConfig.ts';
import { MAIN_QUEST_CHAIN_26, SUB_ZONE_MAP } from '../shared/worldExpansion.ts';
import type { AppearanceConfig, PlayerState, RaceId, ZoneId } from '../shared/types.ts';

interface TitleScreenProps {
  selectedRace: RaceId;
  appearance: AppearanceConfig;
  authReady: boolean;
  accountLoading: boolean;
  account: LoadedAccountResult | null;
  onAccountChange: (account: LoadedAccountResult | null) => void;
  onSelectRace: (race: RaceId) => void;
  onChangeAppearance: (appearance: AppearanceConfig) => void;
  onEnterWorld: (
    profile: UserProfileDoc,
    character: CharacterSaveDoc | null,
    overrideSavedState?: Partial<PlayerState>,
  ) => void;
  starting: boolean;
}

type AuthTab = 'login' | 'register';

export function TitleScreen({
  selectedRace,
  appearance,
  authReady,
  accountLoading,
  account,
  onAccountChange,
  onSelectRace,
  onChangeAppearance,
  onEnterWorld,
  starting,
}: TitleScreenProps) {
  const [tab, setTab] = useState<AuthTab>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');

  const [liveServerPlayer, setLiveServerPlayer] = useState<PlayerState | null>(null);
  const [importingLocal, setImportingLocal] = useState(false);

  const activeCfg = RACE_CONFIGS[selectedRace];
  const palette = APPEARANCE_PALETTES[selectedRace];

  // Fetch active server session (if any) so account summary always reflects real adventure progress
  useEffect(() => {
    const uid = account?.profile?.uid;
    if (!uid) {
      setLiveServerPlayer(null);
      return;
    }
    let alive = true;
    fetch(`/api/player/${encodeURIComponent(uid)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { ok?: boolean; player?: PlayerState } | null) => {
        if (alive && data?.ok && data.player) {
          setLiveServerPlayer(data.player);
        }
      })
      .catch(() => {
        // Ignore if not currently loaded in server memory
      });
    return () => {
      alive = false;
    };
  }, [account?.profile?.uid]);

  const resolvedAdventure = useMemo(() => {
    const p = account?.profile;
    const c = account?.character;
    if (!p) return null;
    const save = (c?.saveData ?? {}) as Partial<PlayerState> & { updatedAt?: number };
    const saveUpdated = typeof save.updatedAt === 'number' ? save.updatedAt : 0;
    const serverPl = liveServerPlayer?.powerLevel ?? 0;
    const cloudPl = Math.max(
      typeof save.powerLevel === 'number' ? save.powerLevel : 0,
      typeof c?.powerLevel === 'number' ? c.powerLevel : 0,
      typeof p.powerLevel === 'number' ? p.powerLevel : 0,
    );
    const serverKills = liveServerPlayer?.kills ?? 0;
    const cloudKills = typeof save.kills === 'number' ? save.kills : 0;
    const serverStory = liveServerPlayer?.storyQuestIndex ?? 0;
    const cloudStory = typeof save.storyQuestIndex === 'number' ? save.storyQuestIndex : 0;

    const useServer = Boolean(
      liveServerPlayer &&
        (serverPl > cloudPl ||
          serverKills > cloudKills ||
          serverStory > cloudStory ||
          saveUpdated === 0),
    );

    const src = useServer && liveServerPlayer ? liveServerPlayer : save;
    const race = (src.race ?? c?.race ?? p.race ?? 'saiyan') as RaceId;
    const appearance = (src.appearance ?? p.appearance) as AppearanceConfig;
    const zoneId = (src.zoneId ?? c?.zoneId ?? p.zoneId ?? 'pueblo_aru') as ZoneId;
    const subZoneId = typeof src.currentSubZoneId === 'string' ? src.currentSubZoneId : undefined;
    const zoneName =
      (subZoneId && SUB_ZONE_MAP[subZoneId]?.name) ||
      ZONES[zoneId]?.name ||
      'Pueblo Aru';
    const powerLevel = useServer && liveServerPlayer ? liveServerPlayer.powerLevel : cloudPl || COMBAT_CONSTANTS.STARTER_POWER_LEVEL;
    const powerLimitTier = Math.max(0, Math.round(src.powerLimitTier ?? 0));
    const powerLimit = getPowerLimitForTier(powerLimitTier);
    const zeni = Math.max(
      0,
      Math.round(
        useServer && liveServerPlayer
          ? (liveServerPlayer.zeni ?? 100)
          : typeof save.zeni === 'number'
            ? save.zeni
            : (c?.zeni ?? 100),
      ),
    );
    const gems = Math.max(
      0,
      Math.round(
        useServer && liveServerPlayer
          ? (liveServerPlayer.gems ?? 0)
          : typeof save.gems === 'number'
            ? save.gems
            : (c?.gems ?? 0),
      ),
    );
    const kills = Math.max(0, Math.round(useServer && liveServerPlayer ? (liveServerPlayer.kills ?? 0) : cloudKills));
    const storyIdx = Math.max(0, Math.round(useServer && liveServerPlayer ? (liveServerPlayer.storyQuestIndex ?? 0) : cloudStory));
    const dragonBallsCount = Array.isArray(src.dragonBalls) ? src.dragonBalls.length : 0;
    const activeStory = MAIN_QUEST_CHAIN_26[Math.min(storyIdx, MAIN_QUEST_CHAIN_26.length - 1)];
    const storyCompleted = storyIdx >= MAIN_QUEST_CHAIN_26.length;
    const disciple = src.disciple;
    const uniqueUnlocked = Boolean(src.uniqueTransformUnlocked);
    const mergedOverride: Partial<PlayerState> | undefined = useServer && liveServerPlayer
      ? (buildSaveDataFromPlayer(liveServerPlayer) as Partial<PlayerState>)
      : Object.keys(save).length > 0
        ? save
        : undefined;

    return {
      race,
      appearance,
      zoneId,
      zoneName,
      powerLevel,
      powerLimitTier,
      powerLimit,
      zeni,
      gems,
      kills,
      storyIdx,
      storyTitle: storyCompleted ? 'Historia completada' : (activeStory?.title ?? `Misión ${storyIdx + 1}`),
      dragonBallsCount,
      discipleUnlocked: Boolean(disciple?.unlocked),
      discipleName: disciple?.name ?? 'Aprendiz',
      disciplePl: disciple?.powerLevel ?? 0,
      uniqueUnlocked,
      overrideSavedState: mergedOverride,
    };
  }, [account?.profile, account?.character, liveServerPlayer]);

  // Detect optional pre-Firebase local progress in localStorage if newer than cloud save
  const localBetterSave = useMemo(() => {
    if (!resolvedAdventure || !account?.profile) return null;
    try {
      const raw = localStorage.getItem('dragon_ki_slot_Slot1');
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Partial<PlayerState>;
      if (!parsed || typeof parsed.powerLevel !== 'number') return null;
      const localPl = Math.round(parsed.powerLevel);
      const localKills = Math.round(parsed.kills ?? 0);
      const localStory = Math.round(parsed.storyQuestIndex ?? 0);
      const localZeni = Math.round(parsed.zeni ?? 0);
      const localGems = Math.round(parsed.gems ?? 0);
      const isBetter =
        localPl > resolvedAdventure.powerLevel + 10 ||
        localKills > resolvedAdventure.kills + 1 ||
        localStory > resolvedAdventure.storyIdx ||
        localGems > resolvedAdventure.gems + 5 ||
        localZeni > resolvedAdventure.zeni + 500;
      return isBetter ? parsed : null;
    } catch {
      return null;
    }
  }, [account?.profile, resolvedAdventure]);

  // Sync live 3D warrior preview with resolved race and appearance
  useEffect(() => {
    if (resolvedAdventure) {
      onSelectRace(resolvedAdventure.race);
      onChangeAppearance(resolvedAdventure.appearance);
    } else if (account?.needsCharacterSetup && account.inferredUsername) {
      setUsername(account.inferredUsername);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    account?.uid,
    account?.profile?.uid,
    account?.needsCharacterSetup,
    resolvedAdventure?.race,
    resolvedAdventure?.appearance?.skinIndex,
    resolvedAdventure?.appearance?.hairColorIndex,
    resolvedAdventure?.appearance?.outfitIndex,
  ]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const credErr = validateCredentials(username, password);
    if (credErr) {
      setErrorMsg(credErr);
      return;
    }
    setBusy(true);
    try {
      const loaded = await signInCharacterAccount({ username, password });
      setPassword('');
      onAccountChange(loaded);
    } catch (err) {
      setErrorMsg(mapAuthErrorToSpanish(err));
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const credErr = validateCredentials(username, password);
    if (credErr) {
      setErrorMsg(credErr);
      return;
    }
    setBusy(true);
    try {
      const { profile, character } = await registerUniqueCharacterAccount({
        username,
        password,
        race: selectedRace,
        appearance,
      });
      setPassword('');
      onAccountChange({
        uid: profile.uid,
        profile,
        character,
        needsCharacterSetup: false,
      });
      onEnterWorld(profile, character);
    } catch (err) {
      setErrorMsg(mapAuthErrorToSpanish(err));
    } finally {
      setBusy(false);
    }
  };

  const handleCompleteSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const uErr = validateUsername(username);
    if (uErr) {
      setErrorMsg(uErr);
      return;
    }
    setBusy(true);
    try {
      const { profile, character } = await createCharacterDocumentsForCurrentUser({
        username,
        race: selectedRace,
        appearance,
      });
      onAccountChange({
        uid: profile.uid,
        profile,
        character,
        needsCharacterSetup: false,
      });
      onEnterWorld(profile, character);
    } catch (err) {
      setErrorMsg(mapAuthErrorToSpanish(err));
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = async () => {
    setErrorMsg(null);
    setBusy(true);
    try {
      await signOutAccount();
      onAccountChange(null);
      setPassword('');
    } catch (err) {
      setErrorMsg(mapAuthErrorToSpanish(err));
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!account?.profile || deleteConfirmText.trim().toUpperCase() !== 'BORRAR') return;
    setErrorMsg(null);
    setBusy(true);
    try {
      await deleteAccountCharacter(account.profile.uid, account.profile.usernameLower);
      setDeleteOpen(false);
      setDeleteConfirmText('');
      setUsername('');
      setPassword('');
      onAccountChange(null);
    } catch (err) {
      setErrorMsg(mapAuthErrorToSpanish(err));
    } finally {
      setBusy(false);
    }
  };

  const handleImportLocalProgress = async () => {
    if (!account?.profile || !localBetterSave || importingLocal) return;
    setErrorMsg(null);
    setImportingLocal(true);
    try {
      const mergedPlayer: PlayerState = {
        ...(localBetterSave as PlayerState),
        id: account.profile.uid,
        name: account.profile.username,
      };
      await saveCharacterToCloud(account.profile, mergedPlayer);
      const saveData = buildSaveDataFromPlayer(mergedPlayer);
      const updatedProfile: UserProfileDoc = {
        ...account.profile,
        race: mergedPlayer.race ?? account.profile.race,
        powerLevel: Math.round(mergedPlayer.powerLevel ?? account.profile.powerLevel),
        zoneId: mergedPlayer.zoneId ?? account.profile.zoneId,
        appearance: mergedPlayer.appearance ?? account.profile.appearance,
      };
      const updatedChar: CharacterSaveDoc = {
        uid: account.profile.uid,
        username: account.profile.username,
        usernameLower: account.profile.usernameLower,
        name: account.profile.username,
        race: updatedProfile.race,
        powerLevel: updatedProfile.powerLevel,
        zeni: Math.round(mergedPlayer.zeni ?? 100),
        gems: Math.round(mergedPlayer.gems ?? 0),
        zoneId: updatedProfile.zoneId,
        saveData,
      };
      onAccountChange({
        uid: account.profile.uid,
        profile: updatedProfile,
        character: updatedChar,
        needsCharacterSetup: false,
      });
    } catch (err) {
      setErrorMsg(mapAuthErrorToSpanish(err));
    } finally {
      setImportingLocal(false);
    }
  };

  const isLoading = !authReady || accountLoading;
  const profile = account?.profile ?? null;
  const charSave = account?.character ?? null;

  const renderCustomization = () => (
    <>
      <div className="mt-3">
        <span className="block text-xs font-medium text-slate-300">Raza</span>
        <div className="mt-1.5 grid grid-cols-3 gap-1.5">
          {RACE_LIST.map((raceId) => {
            const cfg = RACE_CONFIGS[raceId];
            const active = selectedRace === raceId;
            return (
              <button
                key={raceId}
                type="button"
                onClick={() => {
                  onSelectRace(raceId);
                  onChangeAppearance({ skinIndex: 0, hairColorIndex: 0, outfitIndex: 0 });
                }}
                className={`rounded-lg border px-2 py-1.5 text-left transition-colors ${
                  active
                    ? 'border-amber-400 bg-amber-500/20 text-white'
                    : 'border-white/12 bg-slate-950/60 text-slate-300 hover:border-white/30'
                }`}
              >
                <div className="font-display text-xs font-semibold">{cfg.name}</div>
                <div className="truncate text-[9px] text-slate-400">{cfg.specialty}</div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-3 rounded-xl border border-white/10 bg-slate-950/75 p-2.5 text-[11px]">
        <div className="mb-1.5 flex items-center justify-between">
          <span className="font-semibold text-amber-300">Personalización en Vivo</span>
          <span className="text-[10px] text-slate-400">{activeCfg.title}</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <span className="text-[10px] text-slate-400">Piel ({activeCfg.name})</span>
            <div className="mt-1 flex gap-1.5">
              {palette.skins.map((hex, i) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => onChangeAppearance({ ...appearance, skinIndex: i })}
                  className={`h-5 w-5 rounded-full border-2 ${
                    appearance.skinIndex === i ? 'border-amber-300 scale-110' : 'border-white/25'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>
          <div>
            <span className="text-[10px] text-slate-400">Cabello / Antenas</span>
            <div className="mt-1 flex gap-1.5">
              {palette.hairs.map((hex, i) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => onChangeAppearance({ ...appearance, hairColorIndex: i })}
                  className={`h-5 w-5 rounded-full border-2 ${
                    appearance.hairColorIndex === i ? 'border-amber-300 scale-110' : 'border-white/25'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>
        </div>
        <div className="mt-2">
          <span className="text-[10px] text-slate-400">Atuendo Inicial</span>
          <div className="mt-1 grid grid-cols-2 gap-1">
            {palette.outfits.map((o, i) => (
              <button
                key={o.label}
                type="button"
                onClick={() => onChangeAppearance({ ...appearance, outfitIndex: i })}
                className={`flex items-center gap-1.5 rounded border px-2 py-1 text-[10px] ${
                  appearance.outfitIndex === i
                    ? 'border-amber-400 bg-amber-500/20 text-white'
                    : 'border-white/10 bg-slate-900/70 text-slate-300'
                }`}
              >
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: o.gi }} />
                <span className="truncate">{o.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </>
  );

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 md:p-8">
      <div className="flex flex-1 items-center overflow-y-auto">
        <div className="pointer-events-auto my-auto w-full max-w-[465px] rounded-2xl hud-surface-strong p-5 shadow-2xl">
          {/* Brand Lockup */}
          <div className="mb-4 flex items-center gap-3">
            <svg width="48" height="48" viewBox="0 0 64 64" aria-hidden="true" className="shrink-0">
              <defs>
                <radialGradient id="dbOrb" cx="35%" cy="32%" r="68%">
                  <stop offset="0%" stopColor="#fde047" />
                  <stop offset="48%" stopColor="#f59e0b" />
                  <stop offset="100%" stopColor="#c2410c" />
                </radialGradient>
              </defs>
              <circle cx="32" cy="32" r="28" fill="url(#dbOrb)" stroke="#fff7ed" strokeWidth="2.5" />
              <ellipse cx="23" cy="21" rx="8" ry="4.5" fill="rgba(255,255,255,0.45)" transform="rotate(-24 23 21)" />
              <path d="M23 20l2.2 4.6 5 .6-3.7 3.5.9 5-4.4-2.4-4.4 2.4.9-5-3.7-3.5 5-.6z" fill="#dc2626" />
              <path d="M40 20l1.9 4 4.4.5-3.2 3 .8 4.4-3.9-2.1-3.9 2.1.8-4.4-3.2-3 4.4-.5z" fill="#dc2626" />
              <path d="M25 38l1.9 4 4.4.5-3.2 3 .8 4.4-3.9-2.1-3.9 2.1.8-4.4-3.2-3 4.4-.5z" fill="#dc2626" />
              <path d="M40 37l1.8 3.6 4 .5-2.9 2.8.7 4-3.6-1.9-3.6 1.9.7-4-2.9-2.8 4-.5z" fill="#dc2626" />
            </svg>
            <div>
              <h1 className="font-display text-2xl font-bold leading-none tracking-wide text-[#fef3c7]">
                DRAGON KI ONLINE
              </h1>
              <p className="mt-1 text-[11px] font-medium tracking-wider text-amber-400">
                Personaje único en la nube · Cuenta Firebase
              </p>
            </div>
          </div>

          {errorMsg && (
            <div className="mb-3 rounded-lg border border-red-400/45 bg-red-950/75 px-3 py-2 text-xs text-red-200">
              {errorMsg}
            </div>
          )}

          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-10 text-slate-300">
              <Loader2 className="h-7 w-7 animate-spin text-amber-400" />
              <p className="mt-3 text-xs">Conectando con la base de datos...</p>
            </div>
          ) : profile && resolvedAdventure ? (
            /* Authenticated Account Card */
            <div className="space-y-3">
              <div className="relative rounded-xl border border-amber-400/40 bg-slate-950/80 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                      Guerrero Único Conectado
                    </div>
                    <div className="mt-0.5 font-display text-xl font-bold text-white">
                      {profile.username}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-300">
                      {RACE_CONFIGS[resolvedAdventure.race].name} · {resolvedAdventure.zoneName}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={busy || starting || importingLocal}
                    onClick={() => {
                      setDeleteOpen(true);
                      setDeleteConfirmText('');
                    }}
                    className="rounded-lg border border-white/10 p-1.5 text-slate-400 transition hover:border-red-400/40 hover:bg-red-950/60 hover:text-red-300"
                    title="Eliminar personaje y cuenta"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2 border-t border-white/10 pt-3 text-center">
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-slate-400">Poder</div>
                    <div className="font-mono-num text-sm font-bold text-emerald-300">
                      {formatPowerLevel(resolvedAdventure.powerLevel)}
                    </div>
                    <div className="font-mono-num text-[9px] text-slate-400">
                      Lím. {formatPowerLevel(resolvedAdventure.powerLimit)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-slate-400">Zeni</div>
                    <div className="font-mono-num text-sm font-bold text-amber-300">
                      {resolvedAdventure.zeni.toLocaleString('es-ES')}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-slate-400">Cristales</div>
                    <div className="font-mono-num text-sm font-bold text-cyan-300">
                      {resolvedAdventure.gems.toLocaleString('es-ES')}
                    </div>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2 border-t border-white/10 pt-2.5 text-center text-[11px]">
                  <div>
                    <div className="text-[9px] uppercase tracking-wider text-slate-400">Historia</div>
                    <div className="font-mono-num font-bold text-slate-100">
                      {Math.min(resolvedAdventure.storyIdx + 1, MAIN_QUEST_CHAIN_26.length)}/{MAIN_QUEST_CHAIN_26.length}
                    </div>
                  </div>
                  <div>
                    <div className="text-[9px] uppercase tracking-wider text-slate-400">Esferas</div>
                    <div className="font-mono-num font-bold text-amber-300">
                      {resolvedAdventure.dragonBallsCount}/7
                    </div>
                  </div>
                  <div>
                    <div className="text-[9px] uppercase tracking-wider text-slate-400">Bajas</div>
                    <div className="font-mono-num font-bold text-rose-300">
                      {resolvedAdventure.kills.toLocaleString('es-ES')}
                    </div>
                  </div>
                </div>

                <div className="mt-2 truncate rounded-lg bg-slate-900/80 px-2.5 py-1.5 text-[10px] text-slate-300">
                  Misión actual:{' '}
                  <span className="font-semibold text-amber-200">{resolvedAdventure.storyTitle}</span>
                  {resolvedAdventure.discipleUnlocked && (
                    <>
                      {' '}· Discípulo:{' '}
                      <span className="font-semibold text-sky-300">
                        {resolvedAdventure.discipleName} ({formatPowerLevel(resolvedAdventure.disciplePl)})
                      </span>
                    </>
                  )}
                </div>
              </div>

              {localBetterSave && (
                <button
                  type="button"
                  disabled={importingLocal || busy || starting}
                  onClick={() => void handleImportLocalProgress()}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-400/50 bg-emerald-950/70 px-3 py-2 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-900/70 disabled:opacity-50"
                >
                  {importingLocal ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                  Importar progreso local (PL {formatPowerLevel(localBetterSave.powerLevel ?? 0)} ·{' '}
                  {(localBetterSave.gems ?? 0).toLocaleString('es-ES')} Cristales)
                </button>
              )}

              <button
                type="button"
                disabled={starting || busy || importingLocal}
                onClick={() => onEnterWorld(profile, charSave, resolvedAdventure.overrideSavedState)}
                className="w-full rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 py-2.5 font-display text-base font-bold tracking-wide text-slate-950 shadow-lg transition-transform hover:brightness-110 active:scale-[0.98] disabled:opacity-60"
              >
                {starting ? 'Entrando al mundo...' : 'Entrar al Mundo'}
              </button>

              <button
                type="button"
                disabled={starting || busy}
                onClick={() => void handleLogout()}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-slate-950/60 py-2 text-xs font-semibold text-slate-300 transition hover:border-white/30 hover:text-white disabled:opacity-50"
              >
                <LogOut className="h-3.5 w-3.5" />
                Cambiar de cuenta
              </button>
            </div>
          ) : account?.needsCharacterSetup ? (
            /* Recovery step when Auth exists but Firestore docs were not finished */
            <form onSubmit={(e) => void handleCompleteSetup(e)}>
              <div className="mb-3 rounded-lg border border-amber-400/35 bg-amber-500/10 px-3 py-2 text-xs text-amber-100">
                Tu cuenta está activa. Termina de personalizar tu guerrero único para guardarlo.
              </div>
              <label className="block text-xs font-medium text-slate-300">
                Nombre de Usuario Único
                <input
                  type="text"
                  maxLength={18}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Ej. Kaito_Z"
                  className="mt-1 w-full rounded-lg border border-white/15 bg-slate-950/90 px-3 py-1.5 text-sm text-white outline-none focus:border-amber-400"
                />
              </label>
              {renderCustomization()}
              <button
                type="submit"
                disabled={busy || starting}
                className="mt-4 w-full rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 py-2.5 font-display text-base font-bold tracking-wide text-slate-950 shadow-lg hover:brightness-110 disabled:opacity-60"
              >
                {busy || starting ? 'Creando personaje...' : 'Guardar y Jugar'}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleLogout()}
                className="mt-2 w-full rounded-lg py-1.5 text-xs text-slate-400 hover:text-white"
              >
                Cerrar sesión
              </button>
            </form>
          ) : (
            /* Unauthenticated Login / Register Tabs */
            <form onSubmit={(e) => void (tab === 'login' ? handleLogin(e) : handleRegister(e))}>
              <div className="mb-3 grid grid-cols-2 gap-1.5 rounded-xl border border-white/10 bg-slate-950/70 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setTab('login');
                    setErrorMsg(null);
                  }}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-bold transition ${
                    tab === 'login'
                      ? 'bg-amber-500 text-slate-950 shadow'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <UserCheck className="h-3.5 w-3.5" />
                  Iniciar Sesión
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTab('register');
                    setErrorMsg(null);
                  }}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-bold transition ${
                    tab === 'register'
                      ? 'bg-amber-500 text-slate-950 shadow'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  Crear Personaje
                </button>
              </div>

              <div className="space-y-2.5">
                <label className="block text-xs font-medium text-slate-300">
                  Nombre de usuario único
                  <input
                    type="text"
                    maxLength={18}
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Ej. Kaito_Z (3–18 caracteres)"
                    className="mt-1 w-full rounded-lg border border-white/15 bg-slate-950/90 px-3 py-2 text-sm text-white outline-none focus:border-amber-400"
                  />
                </label>

                <label className="block text-xs font-medium text-slate-300">
                  Contraseña
                  <div className="relative mt-1">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      maxLength={128}
                      autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Mínimo 6 caracteres"
                      className="w-full rounded-lg border border-white/15 bg-slate-950/90 py-2 pr-10 pl-3 text-sm text-white outline-none focus:border-amber-400"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute top-1/2 right-2.5 -translate-y-1/2 text-slate-400 hover:text-white"
                      aria-label={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </label>
              </div>

              {tab === 'register' && renderCustomization()}

              <button
                type="submit"
                disabled={busy || starting}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 py-2.5 font-display text-base font-bold tracking-wide text-slate-950 shadow-lg transition-transform hover:brightness-110 active:scale-[0.98] disabled:opacity-60"
              >
                {(busy || starting) && <Loader2 className="h-4 w-4 animate-spin" />}
                {busy || starting
                  ? tab === 'login'
                    ? 'Verificando...'
                    : 'Creando personaje...'
                  : tab === 'login'
                    ? 'Entrar con mi Cuenta'
                    : 'Crear Personaje Único'}
              </button>

              <p className="mt-2.5 text-center text-[10px] text-slate-400">
                Cada usuario tiene un único personaje guardado en Firebase Firestore.
              </p>
            </form>
          )}
        </div>
      </div>

      {/* Delete Confirmation Modal (BORRAR) */}
      {deleteOpen && profile && (
        <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-[360px] rounded-2xl hud-surface-strong p-5 shadow-2xl">
            <h3 className="font-display text-lg font-bold text-red-400">
              Eliminar {profile.username}
            </h3>
            <p className="mt-1.5 text-xs text-slate-300">
              Esta acción borrará permanentemente tu cuenta y todo el progreso de{' '}
              <strong className="text-white">{profile.username}</strong> en Firebase. Escribe{' '}
              <strong className="text-amber-300">BORRAR</strong> para confirmar:
            </p>
            <input
              type="text"
              autoFocus
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && deleteConfirmText.trim().toUpperCase() === 'BORRAR') {
                  e.preventDefault();
                  void handleDeleteAccount();
                } else if (e.key === 'Escape') {
                  setDeleteOpen(false);
                  setDeleteConfirmText('');
                }
              }}
              placeholder="BORRAR"
              className="mt-3 w-full rounded-lg border border-red-400/40 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-red-400"
            />
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setDeleteOpen(false);
                  setDeleteConfirmText('');
                }}
                className="flex-1 rounded-lg border border-white/15 py-2 text-xs font-semibold text-slate-300"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={busy || deleteConfirmText.trim().toUpperCase() !== 'BORRAR'}
                onClick={() => void handleDeleteAccount()}
                className="flex-1 rounded-lg bg-red-600 py-2 text-xs font-bold text-white disabled:opacity-40"
              >
                Confirmar Borrado
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Flat single control hint line */}
      <div className="text-center text-xs font-medium tracking-wide text-white/90 drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
        WASD Mover · Space Saltar x2 · F Vuelo · J Golpe · K Ki · C Cargar · E Hablar/Dash · B Mochila · 1-5 Habilidades
      </div>
    </div>
  );
}
