import {
  ArrowDown,
  ArrowUp,
  Crosshair,
  Feather,
  Flame,
  Hand,
  Heart,
  Lock,
  Sparkles,
  Swords,
  Wind,
  Zap,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  calcSkillKiCost,
  getNroSkillsForRace,
  getPlayerSkillLevel,
} from '../shared/nroSkills.ts';
import type { PlayerState, SkillSlot } from '../shared/types.ts';

interface MobileControlsProps {
  player: PlayerState;
  now: number;
  hasNearbyPrompt: boolean;
  onMove: (x: number, y: number) => void;
  onVertical: (ascend: boolean, descend: boolean) => void;
  onJump: () => void;
  onToggleFlight: () => void;
  onMelee: () => void;
  onKiBlast: () => void;
  onChargeStart: () => void;
  onChargeEnd: () => void;
  onDash: () => void;
  onCycleTarget: () => void;
  onInteract: () => void;
  onUseSenzu: () => void;
  onSkill: (slot: SkillSlot) => void;
}

const JOYSTICK_MAX_RADIUS = 40;

export function MobileControls({
  player,
  now,
  hasNearbyPrompt,
  onMove,
  onVertical,
  onJump,
  onToggleFlight,
  onMelee,
  onKiBlast,
  onChargeStart,
  onChargeEnd,
  onDash,
  onCycleTarget,
  onInteract,
  onUseSenzu,
  onSkill,
}: MobileControlsProps) {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const ascendHeldRef = useRef(false);
  const descendHeldRef = useRef(false);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [joyActive, setJoyActive] = useState(false);

  const nroSkills = getNroSkillsForRace(player.race);
  const senzuCount = player.inventory.find((i) => i.id === 'senzu')?.count ?? 0;
  const senzuLevel = player.senzuLevel ?? 1;

  const onMoveRef = useRef(onMove);
  const onVerticalRef = useRef(onVertical);
  const onChargeEndRef = useRef(onChargeEnd);
  useEffect(() => {
    onMoveRef.current = onMove;
    onVerticalRef.current = onVertical;
    onChargeEndRef.current = onChargeEnd;
  });

  // Ensure stuck inputs always clear on true unmount or when leaving flight
  useEffect(() => {
    return () => {
      onMoveRef.current(0, 0);
      onVerticalRef.current(false, false);
      onChargeEndRef.current();
    };
  }, []);

  useEffect(() => {
    if (!player.isFlying && (ascendHeldRef.current || descendHeldRef.current)) {
      ascendHeldRef.current = false;
      descendHeldRef.current = false;
      onVerticalRef.current(false, false);
    }
  }, [player.isFlying]);

  const updateJoystick = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > JOYSTICK_MAX_RADIUS) {
      dx = (dx / dist) * JOYSTICK_MAX_RADIUS;
      dy = (dy / dist) * JOYSTICK_MAX_RADIUS;
    }
    setKnob({ x: dx, y: dy });
    // Screen Y grows down, engine forward is +Y
    onMove(dx / JOYSTICK_MAX_RADIUS, -dy / JOYSTICK_MAX_RADIUS);
  };

  const resetJoystick = () => {
    pointerIdRef.current = null;
    setJoyActive(false);
    setKnob({ x: 0, y: 0 });
    onMove(0, 0);
  };

  const handleJoyDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== null) return;
    e.stopPropagation();
    pointerIdRef.current = e.pointerId;
    setJoyActive(true);
    e.currentTarget.setPointerCapture(e.pointerId);
    updateJoystick(e.clientX, e.clientY);
  };

  const handleJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    updateJoystick(e.clientX, e.clientY);
  };

  const handleJoyUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    resetJoystick();
  };

  const setAscend = (val: boolean) => {
    ascendHeldRef.current = val;
    onVertical(ascendHeldRef.current, descendHeldRef.current);
  };

  const setDescend = (val: boolean) => {
    descendHeldRef.current = val;
    onVertical(ascendHeldRef.current, descendHeldRef.current);
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 select-none">
      {/* LEFT THUMB: Virtual Analog Joystick + Dash & Target */}
      <div className="pointer-events-auto absolute bottom-20 left-4 flex flex-col items-center gap-2.5 sm:bottom-5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onDash();
            }}
            className="flex h-10 w-10 touch-none items-center justify-center rounded-full border border-sky-400/50 bg-slate-950/75 text-sky-300 shadow-lg backdrop-blur-sm active:scale-90 active:bg-sky-500/30"
            aria-label="Dash"
            title="Dash"
          >
            <Wind className="h-4 w-4" />
          </button>
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onCycleTarget();
            }}
            className="flex h-10 w-10 touch-none items-center justify-center rounded-full border border-amber-400/50 bg-slate-950/75 text-amber-300 shadow-lg backdrop-blur-sm active:scale-90 active:bg-amber-500/30"
            aria-label="Cambiar objetivo"
            title="Cambiar objetivo"
          >
            <Crosshair className="h-4 w-4" />
          </button>
        </div>

        {/* Joystick Base */}
        <div
          ref={baseRef}
          onPointerDown={handleJoyDown}
          onPointerMove={handleJoyMove}
          onPointerUp={handleJoyUp}
          onPointerCancel={handleJoyUp}
          className={`relative flex h-28 w-28 touch-none items-center justify-center rounded-full border-2 bg-slate-950/55 shadow-2xl backdrop-blur-sm transition-colors ${
            joyActive ? 'border-amber-400/80' : 'border-white/25'
          }`}
          aria-label="Control de movimiento"
        >
          <div className="pointer-events-none absolute inset-3 rounded-full border border-white/10" />
          <span className="pointer-events-none absolute top-1.5 text-[9px] text-white/40">▲</span>
          <span className="pointer-events-none absolute bottom-1.5 text-[9px] text-white/40">▼</span>
          <span className="pointer-events-none absolute left-2 text-[9px] text-white/40">◀</span>
          <span className="pointer-events-none absolute right-2 text-[9px] text-white/40">▶</span>

          {/* Analog Knob */}
          <div
            className={`pointer-events-none h-11 w-11 rounded-full border-2 shadow-lg ${
              joyActive
                ? 'border-amber-200 bg-gradient-to-br from-amber-400 to-orange-600'
                : 'border-white/50 bg-slate-800/90'
            }`}
            style={{
              transform: `translate3d(${knob.x}px, ${knob.y}px, 0)`,
            }}
          />
        </div>
      </div>

      {/* RIGHT THUMB: Combat & Flight Action Cluster */}
      <div className="pointer-events-auto absolute right-4 bottom-20 flex flex-col items-end gap-2 sm:bottom-5">
        {/* Secondary utility row: Interact, Senzu, Flight, (Descend when flying) */}
        <div className="flex items-center gap-2">
          {player.isFlying && (
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                setDescend(true);
              }}
              onPointerUp={(e) => {
                e.stopPropagation();
                setDescend(false);
              }}
              onPointerCancel={() => setDescend(false)}
              onPointerLeave={() => setDescend(false)}
              className="flex h-11 w-11 touch-none flex-col items-center justify-center rounded-full border border-sky-400/60 bg-slate-950/80 text-sky-200 shadow-lg backdrop-blur-sm active:scale-90 active:bg-sky-500/30"
              aria-label="Bajar"
            >
              <ArrowDown className="h-4 w-4" />
              <span className="text-[7px] font-bold">BAJ</span>
            </button>
          )}
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onInteract();
            }}
            className={`flex h-11 w-11 touch-none flex-col items-center justify-center rounded-full border shadow-lg backdrop-blur-sm active:scale-90 ${
              hasNearbyPrompt
                ? 'border-amber-300 bg-amber-500/35 text-amber-100'
                : 'border-white/25 bg-slate-950/80 text-slate-200'
            }`}
            aria-label="Interactuar"
            title="Interactuar / Dash"
          >
            <Hand className="h-4 w-4" />
            <span className="text-[7px] font-bold">USAR</span>
          </button>
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              if (senzuCount > 0) onUseSenzu();
            }}
            disabled={senzuCount <= 0}
            className="relative flex h-11 w-11 touch-none flex-col items-center justify-center rounded-full border border-emerald-400/60 bg-emerald-950/85 text-emerald-200 shadow-lg backdrop-blur-sm active:scale-90 disabled:opacity-40"
            aria-label="Semilla del Ermitaño"
          >
            <span className="absolute -top-1 -right-1 rounded bg-emerald-500 px-1 font-mono-num text-[7px] font-bold text-slate-950">
              {senzuCount}
            </span>
            <Heart className="h-4 w-4 text-emerald-400" />
            <span className="text-[7px] font-bold">Nv.{senzuLevel}</span>
          </button>
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onToggleFlight();
            }}
            className={`relative flex h-11 w-11 touch-none flex-col items-center justify-center overflow-hidden rounded-full border shadow-lg backdrop-blur-sm active:scale-90 ${
              player.isFlying
                ? 'border-sky-300 bg-sky-500/35 text-sky-100'
                : 'border-white/25 bg-slate-950/80 text-sky-300'
            }`}
            aria-label="Volar"
          >
            {(() => {
              const rem = Math.max(0, ((player.actionCooldowns?.flightUntil ?? 0) - now) / 1000);
              return (
                <>
                  {rem > 0 && (
                    <div className="pointer-events-none absolute inset-0 rounded-full bg-black/60" />
                  )}
                  <Feather className="relative h-4 w-4" />
                  <span className="relative font-mono-num text-[7px] font-bold">
                    {rem > 0 ? rem.toFixed(1) : 'VOL'}
                  </span>
                </>
              );
            })()}
          </button>
        </div>

        {/* Main combat row: Ki, Charge, Jump/Ascend + large Melee */}
        <div className="flex items-end gap-2">
          <div className="flex flex-col items-center gap-2">
            {(() => {
              const chargeRem = Math.max(0, ((player.actionCooldowns?.chargeUntil ?? 0) - now) / 1000);
              const kiRem = Math.max(0, ((player.actionCooldowns?.kiBlastUntil ?? 0) - now) / 1000);
              return (
                <>
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      onChargeStart();
                    }}
                    onPointerUp={(e) => {
                      e.stopPropagation();
                      onChargeEnd();
                    }}
                    onPointerCancel={onChargeEnd}
                    onPointerLeave={onChargeEnd}
                    className={`relative flex h-12 w-12 touch-none flex-col items-center justify-center overflow-hidden rounded-full border shadow-lg backdrop-blur-sm active:scale-90 ${
                      player.isCharging
                        ? 'border-amber-300 bg-amber-500/40 text-amber-100'
                        : chargeRem > 0
                          ? 'border-white/15 bg-slate-950/75 text-slate-400'
                          : 'border-amber-400/50 bg-slate-950/80 text-amber-300'
                    }`}
                    aria-label="Cargar Ki"
                  >
                    {chargeRem > 0 && !player.isCharging && (
                      <div className="pointer-events-none absolute inset-0 rounded-full bg-black/60" />
                    )}
                    <Flame className="relative h-4 w-4" />
                    <span className="relative font-mono-num text-[8px] font-bold">
                      {chargeRem > 0 && !player.isCharging ? chargeRem.toFixed(1) : 'KI+'}
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={kiRem > 0}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      onKiBlast();
                    }}
                    className="relative flex h-12 w-12 touch-none flex-col items-center justify-center overflow-hidden rounded-full border border-sky-400/70 bg-sky-950/85 text-sky-200 shadow-lg backdrop-blur-sm active:scale-90 active:bg-sky-500/40 disabled:opacity-75"
                    aria-label="Ráfaga Ki"
                  >
                    {kiRem > 0 && (
                      <div className="pointer-events-none absolute inset-0 rounded-full bg-black/65" />
                    )}
                    <Zap className="relative h-4 w-4 text-sky-300" />
                    <span className="relative font-mono-num text-[8px] font-bold">
                      {kiRem > 0 ? kiRem.toFixed(1) : 'KI'}
                    </span>
                  </button>
                </>
              );
            })()}
          </div>

          <div className="flex flex-col items-center gap-2">
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                if (player.isFlying) {
                  setAscend(true);
                } else {
                  onJump();
                }
              }}
              onPointerUp={(e) => {
                e.stopPropagation();
                if (player.isFlying) setAscend(false);
              }}
              onPointerCancel={() => setAscend(false)}
              onPointerLeave={() => setAscend(false)}
              className="flex h-11 w-11 touch-none flex-col items-center justify-center rounded-full border border-white/30 bg-slate-950/80 text-white shadow-lg backdrop-blur-sm active:scale-90 active:bg-white/20"
              aria-label={player.isFlying ? 'Subir' : 'Saltar'}
            >
              <ArrowUp className="h-4 w-4" />
              <span className="text-[7px] font-bold">{player.isFlying ? 'SUB' : 'SAL'}</span>
            </button>

            {(() => {
              const meleeRem = Math.max(0, ((player.actionCooldowns?.meleeUntil ?? 0) - now) / 1000);
              return (
                <button
                  type="button"
                  disabled={meleeRem > 0}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    onMelee();
                  }}
                  className="relative flex h-[68px] w-[68px] touch-none flex-col items-center justify-center overflow-hidden rounded-full border-2 border-amber-300 bg-gradient-to-br from-orange-500 to-amber-600 text-slate-950 shadow-[0_0_20px_rgba(245,158,11,0.45)] active:scale-90 disabled:opacity-80"
                  aria-label="Golpe"
                >
                  {meleeRem > 0 && (
                    <div className="pointer-events-none absolute inset-0 rounded-full bg-black/50" />
                  )}
                  <Swords className="relative h-6 w-6" />
                  <span className="relative font-mono-num text-[9px] font-extrabold">
                    {meleeRem > 0 ? meleeRem.toFixed(1) : 'GOLPE'}
                  </span>
                </button>
              );
            })()}
          </div>
        </div>
      </div>

      {/* BOTTOM-CENTER: Scrollable compact skill bar (Slots 1-9) */}
      <div className="pointer-events-auto absolute bottom-2 left-1/2 flex max-w-[96vw] -translate-x-1/2 items-center gap-1 overflow-x-auto rounded-2xl hud-surface p-1.5 shadow-2xl sm:max-w-[54vw]">
        {([1, 2, 3, 4, 5, 6, 7, 8, 9] as SkillSlot[]).map((slot) => {
          const sk = nroSkills.find((s) => s.slot === slot);
          if (!sk) return null;
          const lv = getPlayerSkillLevel(player.skillLevels, sk);
          const locked = lv < 1;
          const readyAt = player.cooldowns[slot] ?? 0;
          const remSec = Math.max(0, (readyAt - now) / 1000);
          const kiCost = calcSkillKiCost(sk, Math.max(1, lv), player.stats.maxKi);
          const isTransformActive = sk.category === 'transform' && player.transformed;
          return (
            <button
              key={slot}
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                if (!locked) onSkill(slot);
              }}
              disabled={locked}
              className={`relative flex h-12 w-12 shrink-0 touch-none flex-col items-center justify-center overflow-hidden rounded-lg border px-0.5 text-center active:scale-95 ${
                locked
                  ? 'border-white/10 bg-slate-950/80 text-slate-500'
                  : isTransformActive
                    ? 'border-amber-300 bg-amber-500/30 text-white'
                    : sk.isSecret
                      ? 'border-yellow-400/75 bg-amber-950/60 text-yellow-100'
                      : 'border-white/20 bg-slate-900/90 text-white'
              }`}
            >
              <span className="absolute top-0.5 left-1 font-mono-num text-[7px] text-slate-400">
                {slot}
              </span>
              {locked ? (
                <Lock className="h-3.5 w-3.5 text-slate-500" />
              ) : (
                <>
                  <span className="absolute top-0.5 right-0.5 font-mono-num text-[7px] font-bold text-amber-300">
                    {lv}
                  </span>
                  {sk.isSecret && <Sparkles className="h-2.5 w-2.5" style={{ color: sk.color }} />}
                  <span className="mt-1 w-full truncate text-[7px] font-semibold">{sk.name}</span>
                  <span className="font-mono-num text-[7px] text-sky-300">{kiCost}</span>
                </>
              )}
              {remSec > 0.1 && (
                <div className="font-mono-num absolute inset-0 flex items-center justify-center bg-slate-950/80 text-[11px] font-bold text-amber-300">
                  {remSec.toFixed(1)}
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
