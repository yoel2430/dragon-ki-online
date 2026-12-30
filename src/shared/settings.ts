export type KeybindAction =
  | 'moveUp'
  | 'moveDown'
  | 'moveLeft'
  | 'moveRight'
  | 'jump'
  | 'dash'
  | 'melee'
  | 'kiBlast'
  | 'charge'
  | 'flight'
  | 'interact'
  | 'cycleTarget'
  | 'senzu'
  | 'inventory'
  | 'clan'
  | 'chat';

export type KeybindMap = Record<KeybindAction, string>;

export interface GameSettings {
  keybinds: KeybindMap;
  cameraSensitivity: number; // 0.4 .. 2.2
  invertCameraY: boolean;
  cameraFov: number; // 50 .. 80
  cameraDistanceScale: number; // 0.7 .. 1.4
  screenShake: boolean;

  masterVolume: number; // 0 .. 1
  musicVolume: number; // 0 .. 1
  sfxVolume: number; // 0 .. 1

  hudScale: number; // 0.7 .. 1.25
  actionBarScale: number; // 0.75 .. 1.3
  chatScale: number; // 0.75 .. 1.3
  panelOpacity: number; // 0.5 .. 1.0

  showClock: boolean;
  showRadar: boolean;
  showDamageNumbers: boolean;
  showSpeechBubbles: boolean;
  showQuestTracker: boolean;
  showKeyHints: boolean;
}

export const SETTINGS_STORAGE_KEY = 'dragon_ki_settings_v1';

export const DEFAULT_KEYBINDS: KeybindMap = {
  moveUp: 'KeyW',
  moveDown: 'KeyS',
  moveLeft: 'KeyA',
  moveRight: 'KeyD',
  jump: 'Space',
  dash: 'ShiftLeft',
  melee: 'KeyJ',
  kiBlast: 'KeyK',
  charge: 'KeyC',
  flight: 'KeyF',
  interact: 'KeyE',
  cycleTarget: 'Tab',
  senzu: 'KeyH',
  inventory: 'KeyB',
  clan: 'KeyG',
  chat: 'Enter',
};

export const KEYBIND_LABELS: Record<KeybindAction, { label: string; group: 'Movimiento' | 'Combate' | 'Interfaz' }> = {
  moveUp: { label: 'Mover adelante', group: 'Movimiento' },
  moveDown: { label: 'Mover atrás', group: 'Movimiento' },
  moveLeft: { label: 'Mover izquierda', group: 'Movimiento' },
  moveRight: { label: 'Mover derecha', group: 'Movimiento' },
  jump: { label: 'Saltar', group: 'Movimiento' },
  dash: { label: 'Impulso (Dash)', group: 'Movimiento' },
  flight: { label: 'Alternar Vuelo 3D', group: 'Movimiento' },
  melee: { label: 'Golpe cuerpo a cuerpo', group: 'Combate' },
  kiBlast: { label: 'Ráfaga de Ki', group: 'Combate' },
  charge: { label: 'Cargar Ki (mantener)', group: 'Combate' },
  cycleTarget: { label: 'Cambiar objetivo', group: 'Combate' },
  senzu: { label: 'Semilla Senzu', group: 'Combate' },
  interact: { label: 'Interactuar / Portal / NPC', group: 'Interfaz' },
  inventory: { label: 'Abrir Mochila', group: 'Interfaz' },
  clan: { label: 'Abrir Clan', group: 'Interfaz' },
  chat: { label: 'Abrir Chat', group: 'Interfaz' },
};

export const DEFAULT_SETTINGS: GameSettings = {
  keybinds: { ...DEFAULT_KEYBINDS },
  cameraSensitivity: 1.0,
  invertCameraY: false,
  cameraFov: 58,
  cameraDistanceScale: 1.0,
  screenShake: true,
  masterVolume: 0.85,
  musicVolume: 0.65,
  sfxVolume: 0.85,
  hudScale: 1.0,
  actionBarScale: 1.0,
  chatScale: 1.0,
  panelOpacity: 0.88,
  showClock: true,
  showRadar: true,
  showDamageNumbers: true,
  showSpeechBubbles: true,
  showQuestTracker: true,
  showKeyHints: true,
};

function clampNum(v: unknown, min: number, max: number, fallback: number): number {
  const n = typeof v === 'number' && Number.isFinite(v) ? v : fallback;
  return Math.max(min, Math.min(max, n));
}

export function loadGameSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS, keybinds: { ...DEFAULT_KEYBINDS } };
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    const kb: KeybindMap = { ...DEFAULT_KEYBINDS };
    if (parsed.keybinds && typeof parsed.keybinds === 'object') {
      for (const action of Object.keys(DEFAULT_KEYBINDS) as KeybindAction[]) {
        const val = parsed.keybinds[action];
        if (typeof val === 'string' && val.length > 0 && val.length <= 24) {
          kb[action] = val;
        }
      }
    }
    return {
      keybinds: kb,
      cameraSensitivity: clampNum(parsed.cameraSensitivity, 0.4, 2.2, DEFAULT_SETTINGS.cameraSensitivity),
      invertCameraY: typeof parsed.invertCameraY === 'boolean' ? parsed.invertCameraY : DEFAULT_SETTINGS.invertCameraY,
      cameraFov: clampNum(parsed.cameraFov, 50, 80, DEFAULT_SETTINGS.cameraFov),
      cameraDistanceScale: clampNum(parsed.cameraDistanceScale, 0.7, 1.4, DEFAULT_SETTINGS.cameraDistanceScale),
      screenShake: typeof parsed.screenShake === 'boolean' ? parsed.screenShake : DEFAULT_SETTINGS.screenShake,
      masterVolume: clampNum(parsed.masterVolume, 0, 1, DEFAULT_SETTINGS.masterVolume),
      musicVolume: clampNum(parsed.musicVolume, 0, 1, DEFAULT_SETTINGS.musicVolume),
      sfxVolume: clampNum(parsed.sfxVolume, 0, 1, DEFAULT_SETTINGS.sfxVolume),
      hudScale: clampNum(parsed.hudScale, 0.7, 1.25, DEFAULT_SETTINGS.hudScale),
      actionBarScale: clampNum(parsed.actionBarScale, 0.75, 1.3, DEFAULT_SETTINGS.actionBarScale),
      chatScale: clampNum(parsed.chatScale, 0.75, 1.3, DEFAULT_SETTINGS.chatScale),
      panelOpacity: clampNum(parsed.panelOpacity, 0.5, 1.0, DEFAULT_SETTINGS.panelOpacity),
      showClock: typeof parsed.showClock === 'boolean' ? parsed.showClock : DEFAULT_SETTINGS.showClock,
      showRadar: typeof parsed.showRadar === 'boolean' ? parsed.showRadar : DEFAULT_SETTINGS.showRadar,
      showDamageNumbers: typeof parsed.showDamageNumbers === 'boolean' ? parsed.showDamageNumbers : DEFAULT_SETTINGS.showDamageNumbers,
      showSpeechBubbles: typeof parsed.showSpeechBubbles === 'boolean' ? parsed.showSpeechBubbles : DEFAULT_SETTINGS.showSpeechBubbles,
      showQuestTracker: typeof parsed.showQuestTracker === 'boolean' ? parsed.showQuestTracker : DEFAULT_SETTINGS.showQuestTracker,
      showKeyHints: typeof parsed.showKeyHints === 'boolean' ? parsed.showKeyHints : DEFAULT_SETTINGS.showKeyHints,
    };
  } catch {
    return { ...DEFAULT_SETTINGS, keybinds: { ...DEFAULT_KEYBINDS } };
  }
}

export function saveGameSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage quota errors
  }
}

export function formatKeyCode(code: string): string {
  if (!code) return '?';
  if (code.startsWith('Key')) return code.slice(3).toUpperCase();
  if (code.startsWith('Digit')) return code.slice(5);
  if (code.startsWith('Numpad')) return `Num${code.slice(6)}`;
  switch (code) {
    case 'Space':
      return 'Espacio';
    case 'ShiftLeft':
    case 'ShiftRight':
      return 'Shift';
    case 'ControlLeft':
    case 'ControlRight':
      return 'Ctrl';
    case 'AltLeft':
    case 'AltRight':
      return 'Alt';
    case 'ArrowUp':
      return '↑';
    case 'ArrowDown':
      return '↓';
    case 'ArrowLeft':
      return '←';
    case 'ArrowRight':
      return '→';
    case 'Enter':
      return 'Enter';
    case 'Tab':
      return 'Tab';
    case 'Escape':
      return 'Esc';
    case 'Backspace':
      return 'Retroceso';
    default:
      return code;
  }
}

export function formatKeyShort(code: string): string {
  const full = formatKeyCode(code);
  if (full === 'Espacio') return 'SPC';
  if (full === 'Shift') return 'SHF';
  if (full === 'Enter') return 'ENT';
  return full.length > 4 ? full.slice(0, 3).toUpperCase() : full;
}
