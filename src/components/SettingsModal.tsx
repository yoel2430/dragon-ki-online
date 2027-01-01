import { useEffect, useState } from 'react';
import {
  Camera,
  Keyboard,
  LayoutTemplate,
  LogOut,
  RotateCcw,
  Settings,
  Smartphone,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { soundEngine } from '../game/audio.ts';
import {
  DEFAULT_KEYBINDS,
  DEFAULT_SETTINGS,
  KEYBIND_LABELS,
  formatKeyCode,
  type GameSettings,
  type KeybindAction,
} from '../shared/settings.ts';

interface SettingsModalProps {
  settings: GameSettings;
  muted: boolean;
  mobileMode: boolean;
  onChange: (next: GameSettings) => void;
  onToggleMute: () => void;
  onToggleMobileMode: () => void;
  accountUsername?: string;
  onSignOut?: () => void;
  onClose: () => void;
}

type SettingsTab = 'controls' | 'audio' | 'gui' | 'camera';

const KEYBIND_ORDER: KeybindAction[] = [
  'moveUp',
  'moveDown',
  'moveLeft',
  'moveRight',
  'jump',
  'dash',
  'flight',
  'melee',
  'kiBlast',
  'charge',
  'cycleTarget',
  'senzu',
  'interact',
  'inventory',
  'clan',
  'chat',
];

function SliderRow({
  label,
  valueLabel,
  value,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  valueLabel: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
}) {
  return (
    <label className="flex flex-col gap-1.5 rounded-xl border border-white/10 bg-slate-900/60 px-3.5 py-2.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-slate-200">{label}</span>
        <span className="font-mono-num font-bold text-amber-300">{valueLabel}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-700 accent-amber-400"
      />
    </label>
  );
}

function ToggleRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-3 rounded-xl border border-white/10 bg-slate-900/60 px-3.5 py-2.5 text-left transition hover:border-amber-400/40"
    >
      <div>
        <div className="text-xs font-semibold text-slate-100">{label}</div>
        {description && <div className="text-[10px] text-slate-400">{description}</div>}
      </div>
      <span
        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
          checked ? 'bg-amber-500' : 'bg-slate-700'
        }`}
      >
        <span
          className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-4.5' : 'translate-x-1'
          }`}
        />
      </span>
    </button>
  );
}

export function SettingsModal({
  settings,
  muted,
  mobileMode,
  onChange,
  onToggleMute,
  onToggleMobileMode,
  accountUsername,
  onSignOut,
  onClose,
}: SettingsModalProps) {
  const [tab, setTab] = useState<SettingsTab>('controls');
  const [rebinding, setRebinding] = useState<KeybindAction | null>(null);

  useEffect(() => {
    if (!rebinding) return;
    const onKey = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.code === 'Escape') {
        setRebinding(null);
        return;
      }
      const nextBinds = { ...settings.keybinds };
      // If another action already had this key, swap gracefully so controls stay conflict-free
      for (const action of KEYBIND_ORDER) {
        if (action !== rebinding && nextBinds[action] === e.code) {
          nextBinds[action] = nextBinds[rebinding];
        }
      }
      nextBinds[rebinding] = e.code;
      onChange({ ...settings, keybinds: nextBinds });
      setRebinding(null);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [rebinding, settings, onChange]);

  const groups: Array<'Movimiento' | 'Combate' | 'Interfaz'> = ['Movimiento', 'Combate', 'Interfaz'];

  return (
    <div
      role="dialog"
      aria-label="Ajustes del juego"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-3 backdrop-blur-sm"
    >
      <div className="flex max-h-[88vh] w-full max-w-[660px] flex-col overflow-hidden rounded-2xl border border-amber-400/25 hud-surface-strong shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500/20 text-amber-300">
              <Settings className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-white">Ajustes</h2>
              <p className="text-[11px] text-slate-400">
                Se guardan automáticamente en este dispositivo
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ajustes"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 border-b border-white/10 bg-slate-950/45 px-4 py-2">
          {(
            [
              { id: 'controls', label: 'Controles', Icon: Keyboard },
              { id: 'audio', label: 'Audio', Icon: Volume2 },
              { id: 'gui', label: 'Interfaz (GUI)', Icon: LayoutTemplate },
              { id: 'camera', label: 'Cámara', Icon: Camera },
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setRebinding(null);
                  setTab(id);
                }}
                className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-amber-500 text-slate-950 shadow'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4">
          {tab === 'controls' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-400/20 bg-amber-500/10 px-3.5 py-2 text-[11px] text-amber-200">
                <span>
                  {rebinding
                    ? `Presiona una nueva tecla para "${KEYBIND_LABELS[rebinding].label}" (Esc para cancelar)`
                    : 'Haz clic en cualquier botón de tecla para reasignarla.'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setRebinding(null);
                    onChange({ ...settings, keybinds: { ...DEFAULT_KEYBINDS } });
                  }}
                  className="flex items-center gap-1 rounded-lg bg-slate-900/80 px-2.5 py-1 text-[10px] font-bold text-slate-200 hover:bg-slate-800"
                >
                  <RotateCcw className="h-3 w-3" />
                  Restaurar teclas
                </button>
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                <ToggleRow
                  label="Modo Móvil (controles táctiles)"
                  description="Joystick y botones en pantalla"
                  checked={mobileMode}
                  onChange={() => onToggleMobileMode()}
                />
                <ToggleRow
                  label="Mostrar teclas en la barra"
                  description="Etiquetas como J, K, C, F en botones"
                  checked={settings.showKeyHints}
                  onChange={(v) => onChange({ ...settings, showKeyHints: v })}
                />
              </div>

              {groups.map((grp) => (
                <div key={grp} className="space-y-1.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    {grp}
                  </div>
                  <div className="grid gap-1.5 sm:grid-cols-2">
                    {KEYBIND_ORDER.filter((a) => KEYBIND_LABELS[a].group === grp).map((action) => {
                      const listening = rebinding === action;
                      return (
                        <div
                          key={action}
                          className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-slate-900/60 px-3 py-2"
                        >
                          <span className="text-xs text-slate-200">
                            {KEYBIND_LABELS[action].label}
                          </span>
                          <button
                            type="button"
                            onClick={() => setRebinding(listening ? null : action)}
                            className={`min-w-[74px] rounded-lg border px-2.5 py-1 font-mono-num text-[11px] font-bold transition ${
                              listening
                                ? 'animate-pulse border-amber-400 bg-amber-500/30 text-amber-200'
                                : 'border-white/20 bg-slate-950/90 text-amber-300 hover:border-amber-400'
                            }`}
                          >
                            {listening ? 'Pulsa...' : formatKeyCode(settings.keybinds[action])}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'audio' && (
            <div className="space-y-3">
              <button
                type="button"
                onClick={onToggleMute}
                className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                  muted
                    ? 'border-rose-400/50 bg-rose-500/15 text-rose-200'
                    : 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                }`}
              >
                <span className="flex items-center gap-2">
                  {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                  {muted ? 'Audio silenciado' : 'Audio activado'}
                </span>
                <span className="text-xs opacity-80">
                  {muted ? 'Pulsa para activar' : 'Pulsa para silenciar'}
                </span>
              </button>

              <SliderRow
                label="Volumen Maestro"
                valueLabel={`${Math.round(settings.masterVolume * 100)}%`}
                value={settings.masterVolume}
                min={0}
                max={1}
                step={0.05}
                onChange={(v) => onChange({ ...settings, masterVolume: v })}
              />
              <SliderRow
                label="Música Ambiental"
                valueLabel={`${Math.round(settings.musicVolume * 100)}%`}
                value={settings.musicVolume}
                min={0}
                max={1}
                step={0.05}
                onChange={(v) => onChange({ ...settings, musicVolume: v })}
              />
              <SliderRow
                label="Efectos de Sonido (SFX)"
                valueLabel={`${Math.round(settings.sfxVolume * 100)}%`}
                value={settings.sfxVolume}
                min={0}
                max={1}
                step={0.05}
                onChange={(v) => onChange({ ...settings, sfxVolume: v })}
              />

              <button
                type="button"
                onClick={() => soundEngine.playKiBlast()}
                className="w-full rounded-xl border border-sky-400/40 bg-sky-500/15 px-3.5 py-2 text-xs font-bold text-sky-200 transition hover:bg-sky-500/25"
              >
                Probar efecto de sonido (Ráfaga Ki)
              </button>
            </div>
          )}

          {tab === 'gui' && (
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <SliderRow
                  label="Escala general del HUD"
                  valueLabel={`${Math.round(settings.hudScale * 100)}%`}
                  value={settings.hudScale}
                  min={0.7}
                  max={1.25}
                  step={0.05}
                  onChange={(v) => onChange({ ...settings, hudScale: v })}
                />
                <SliderRow
                  label="Tamaño barra de combate"
                  valueLabel={`${Math.round(settings.actionBarScale * 100)}%`}
                  value={settings.actionBarScale}
                  min={0.75}
                  max={1.3}
                  step={0.05}
                  onChange={(v) => onChange({ ...settings, actionBarScale: v })}
                />
                <SliderRow
                  label="Tamaño del chat"
                  valueLabel={`${Math.round(settings.chatScale * 100)}%`}
                  value={settings.chatScale}
                  min={0.75}
                  max={1.3}
                  step={0.05}
                  onChange={(v) => onChange({ ...settings, chatScale: v })}
                />
                <SliderRow
                  label="Opacidad de paneles"
                  valueLabel={`${Math.round(settings.panelOpacity * 100)}%`}
                  value={settings.panelOpacity}
                  min={0.5}
                  max={1.0}
                  step={0.05}
                  onChange={(v) => onChange({ ...settings, panelOpacity: v })}
                />
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                <ToggleRow
                  label="Reloj del juego"
                  description="Hora en vivo y recompensa diaria"
                  checked={settings.showClock}
                  onChange={(v) => onChange({ ...settings, showClock: v })}
                />
                <ToggleRow
                  label="Radar del Dragón"
                  description="Esferas cercanas en el mapa"
                  checked={settings.showRadar}
                  onChange={(v) => onChange({ ...settings, showRadar: v })}
                />
                <ToggleRow
                  label="Números de daño"
                  description="Daño crítico y golpes flotantes"
                  checked={settings.showDamageNumbers}
                  onChange={(v) => onChange({ ...settings, showDamageNumbers: v })}
                />
                <ToggleRow
                  label="Globos de chat 3D"
                  description="Mensajes sobre los personajes"
                  checked={settings.showSpeechBubbles}
                  onChange={(v) => onChange({ ...settings, showSpeechBubbles: v })}
                />
                <ToggleRow
                  label="Seguimiento de misión"
                  description="Tarjeta inferior izquierda"
                  checked={settings.showQuestTracker}
                  onChange={(v) => onChange({ ...settings, showQuestTracker: v })}
                />
                <ToggleRow
                  label="Modo Móvil"
                  description="Activar botones táctiles"
                  checked={mobileMode}
                  onChange={() => onToggleMobileMode()}
                />
              </div>
              {mobileMode && (
                <div className="flex items-center gap-2 rounded-xl border border-amber-400/25 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200">
                  <Smartphone className="h-3.5 w-3.5 shrink-0" />
                  <span>En modo móvil el tamaño de la barra se ajusta en el HUD de escritorio.</span>
                </div>
              )}
            </div>
          )}

          {tab === 'camera' && (
            <div className="space-y-3">
              <SliderRow
                label="Sensibilidad de cámara"
                valueLabel={`${settings.cameraSensitivity.toFixed(1)}×`}
                value={settings.cameraSensitivity}
                min={0.4}
                max={2.2}
                step={0.1}
                onChange={(v) => onChange({ ...settings, cameraSensitivity: v })}
              />
              <SliderRow
                label="Campo de visión (FOV)"
                valueLabel={`${Math.round(settings.cameraFov)}°`}
                value={settings.cameraFov}
                min={50}
                max={80}
                step={1}
                onChange={(v) => onChange({ ...settings, cameraFov: v })}
              />
              <SliderRow
                label="Distancia de cámara"
                valueLabel={`${Math.round(settings.cameraDistanceScale * 100)}%`}
                value={settings.cameraDistanceScale}
                min={0.7}
                max={1.4}
                step={0.05}
                onChange={(v) => onChange({ ...settings, cameraDistanceScale: v })}
              />
              <div className="grid gap-2 sm:grid-cols-2">
                <ToggleRow
                  label="Invertir eje vertical (Y)"
                  description="Al girar la cámara arriba/abajo"
                  checked={settings.invertCameraY}
                  onChange={(v) => onChange({ ...settings, invertCameraY: v })}
                />
                <ToggleRow
                  label="Temblor de cámara"
                  description="Vibración en impactos y técnicas"
                  checked={settings.screenShake}
                  onChange={(v) => onChange({ ...settings, screenShake: v })}
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-white/10 bg-slate-950/60 px-5 py-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setRebinding(null);
                onChange({
                  ...DEFAULT_SETTINGS,
                  keybinds: { ...DEFAULT_KEYBINDS },
                });
              }}
              className="flex items-center gap-1.5 rounded-xl border border-white/15 px-3 py-1.5 text-xs font-semibold text-slate-300 transition hover:border-rose-400/50 hover:text-rose-200"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restaurar todo
            </button>
            {onSignOut && (
              <button
                type="button"
                onClick={onSignOut}
                className="flex items-center gap-1.5 rounded-xl border border-amber-400/35 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/20"
                title={accountUsername ? `Cuenta: @${accountUsername}` : 'Cerrar sesión'}
              >
                <LogOut className="h-3.5 w-3.5" />
                Cerrar sesión
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-amber-500 px-5 py-1.5 font-display text-xs font-bold text-slate-950 transition hover:bg-amber-400"
          >
            Listo
          </button>
        </div>
      </div>
    </div>
  );
}
