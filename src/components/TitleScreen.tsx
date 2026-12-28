import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { DragonBallEngine } from '../game/DragonBallEngine.ts';
import { formatPowerLevel } from '../shared/combatMath.ts';
import { APPEARANCE_PALETTES, RACE_CONFIGS, RACE_LIST, ZONES } from '../shared/gameConfig.ts';
import type { AppearanceConfig, RaceId, SaveSlotId, SaveSlotSummary } from '../shared/types.ts';

interface TitleScreenProps {
  selectedRace: RaceId;
  appearance: AppearanceConfig;
  onSelectRace: (race: RaceId) => void;
  onChangeAppearance: (appearance: AppearanceConfig) => void;
  onStart: (name: string, race: RaceId, slotId: SaveSlotId, appearance: AppearanceConfig) => void;
  starting: boolean;
}

export function TitleScreen({
  selectedRace,
  appearance,
  onSelectRace,
  onChangeAppearance,
  onStart,
  starting,
}: TitleScreenProps) {
  const [slots, setSlots] = useState<SaveSlotSummary[]>(() => DragonBallEngine.listSaveSlots());
  const [activeSlot, setActiveSlot] = useState<SaveSlotId>('Slot1');
  const [name, setName] = useState(() => slots[0]?.name ?? 'Kaito');
  const [deleteTarget, setDeleteTarget] = useState<SaveSlotId | null>(null);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');

  const activeCfg = RACE_CONFIGS[selectedRace];
  const palette = APPEARANCE_PALETTES[selectedRace];
  const currentSlot = slots.find((s) => s.slotId === activeSlot);

  const handleSelectSlot = (slot: SaveSlotSummary) => {
    setActiveSlot(slot.slotId);
    if (!slot.empty && slot.race) {
      setName(slot.name ?? 'Kaito');
      onSelectRace(slot.race);
      if (slot.appearance) onChangeAppearance(slot.appearance);
    }
  };

  const handleDeleteSlot = () => {
    if (!deleteTarget || deleteConfirmText.trim().toUpperCase() !== 'BORRAR') return;
    const removedSlot = deleteTarget;
    DragonBallEngine.deleteSaveSlot(removedSlot);
    const updated = DragonBallEngine.listSaveSlots();
    setSlots(updated);
    if (activeSlot === removedSlot) {
      setName('Kaito');
    }
    setDeleteTarget(null);
    setDeleteConfirmText('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!starting) {
      onStart(name.trim() || 'Guerrero Z', selectedRace, activeSlot, appearance);
    }
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 md:p-8">
      {/* Calm left-aligned hero creation panel leaving the right 55%+ live 3D warrior clear */}
      <div className="flex flex-1 items-center overflow-y-auto">
        <form
          onSubmit={handleSubmit}
          className="pointer-events-auto my-auto w-full max-w-[465px] rounded-2xl hud-surface-strong p-5 shadow-2xl"
        >
          {/* Bespoke inline SVG Title Lockup */}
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
                MMORPG 3D · Fases 1–17 Aplicadas (16 Sub-zonas, 26 Misiones, Jefes)
              </p>
            </div>
          </div>

          {/* 3 Save Slots (Fase 11) */}
          <div className="mb-3">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Ranuras de Guardado (3 Slots)
            </span>
            <div className="mt-1.5 grid grid-cols-3 gap-1.5">
              {slots.map((slot) => {
                const isSelected = activeSlot === slot.slotId;
                return (
                  <div
                    key={slot.slotId}
                    className={`relative rounded-lg border p-2 text-left transition-colors ${
                      isSelected
                        ? 'border-amber-400 bg-amber-500/20'
                        : 'border-white/12 bg-slate-950/65 hover:border-white/30'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectSlot(slot)}
                      className="w-full text-left"
                    >
                      <div className="flex items-center justify-between text-[10px] font-bold text-amber-300">
                        <span>{slot.slotId}</span>
                        {!slot.empty && slot.race && (
                          <span className="text-[9px] text-slate-300">
                            PL {formatPowerLevel(slot.powerLevel ?? 100)}
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 truncate text-xs font-semibold text-white">
                        {slot.empty ? 'Ranura Vacía' : slot.name}
                      </div>
                      <div className="truncate text-[9px] text-slate-400">
                        {slot.empty
                          ? 'Crear héroe'
                          : `${RACE_CONFIGS[slot.race!].name} · ${ZONES[slot.zoneId ?? 'pueblo_aru'].planet}`}
                      </div>
                    </button>
                    {!slot.empty && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeleteTarget(slot.slotId);
                          setDeleteConfirmText('');
                        }}
                        className="absolute right-1 bottom-1 rounded p-0.5 text-slate-400 hover:bg-red-950 hover:text-red-300"
                        title="Eliminar personaje"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Character Name */}
          <label className="block text-xs font-medium text-slate-300">
            Nombre del Guerrero
            <input
              type="text"
              maxLength={18}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. Kaito"
              className="mt-1 w-full rounded-lg border border-white/15 bg-slate-950/90 px-3 py-1.5 text-sm text-white outline-none focus:border-amber-400"
            />
          </label>

          {/* Race Selector */}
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

          {/* Live Appearance Customization (Fase 11) */}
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

          {/* Start CTA */}
          <button
            type="submit"
            disabled={starting}
            className="mt-4 w-full rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 py-2.5 font-display text-base font-bold tracking-wide text-slate-950 shadow-lg transition-transform hover:brightness-110 active:scale-[0.98] disabled:opacity-60"
          >
            {starting
              ? 'Entrando al mundo...'
              : currentSlot && !currentSlot.empty
                ? `Continuar (${activeSlot})`
                : `Jugar (${activeSlot})`}
          </button>
        </form>
      </div>

      {/* Delete Confirmation Modal (BORRAR) */}
      {deleteTarget && (
        <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-[360px] rounded-2xl hud-surface-strong p-5 shadow-2xl">
            <h3 className="font-display text-lg font-bold text-red-400">
              Eliminar {deleteTarget}
            </h3>
            <p className="mt-1.5 text-xs text-slate-300">
              Esta acción borrará permanentemente el personaje guardado en {deleteTarget}. Escribe{' '}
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
                  handleDeleteSlot();
                } else if (e.key === 'Escape') {
                  setDeleteTarget(null);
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
                  setDeleteTarget(null);
                  setDeleteConfirmText('');
                }}
                className="flex-1 rounded-lg border border-white/15 py-2 text-xs font-semibold text-slate-300"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={deleteConfirmText.trim().toUpperCase() !== 'BORRAR'}
                onClick={handleDeleteSlot}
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
