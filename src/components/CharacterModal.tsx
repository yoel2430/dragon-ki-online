import { Lock, Sparkles, X } from 'lucide-react';
import {
  formatPowerLevel,
  getMitigationPercent,
  getStatUpgradeCost,
} from '../shared/combatMath.ts';
import {
  POWER_LIMIT_TIERS,
  RACE_CONFIGS,
  getPowerLimitForTier,
  getSkillsForRace,
  isPlayerSkillUnlocked,
} from '../shared/gameConfig.ts';
import type { PlayerState, SkillSlot, StatKey } from '../shared/types.ts';

interface CharacterModalProps {
  player: PlayerState;
  onUpgrade: (stat: StatKey) => void;
  onClose: () => void;
}

const STAT_META: Array<{ key: StatKey; label: string; desc: string }> = [
  { key: 'maxHp', label: 'Vida Máxima (HP)', desc: 'Aumenta tu resistencia total en combate.' },
  { key: 'maxKi', label: 'Energía Máxima (KI)', desc: 'Permite volar más tiempo y lanzar más técnicas.' },
  { key: 'attack', label: 'Daño Base (ATK)', desc: 'Potencia golpes cuerpo a cuerpo y ondas de Ki.' },
  { key: 'defense', label: 'Defensa (DEF)', desc: 'Mitiga porcentualmente y de forma plana el daño recibido.' },
  { key: 'critChance', label: 'Prob. Crítico (%)', desc: 'Aumenta la probabilidad de golpes críticos.' },
];

export function CharacterModal({ player, onUpgrade, onClose }: CharacterModalProps) {
  const cfg = RACE_CONFIGS[player.race];
  const mitigationPct = getMitigationPercent(player.stats.defense, player.race);
  const powerLimitTier = Math.max(
    0,
    Math.min(POWER_LIMIT_TIERS.length - 1, Math.round(player.powerLimitTier ?? 0)),
  );
  const powerLimit = player.powerLimit ?? getPowerLimitForTier(powerLimitTier);
  const isAtPowerLimit =
    powerLimitTier < POWER_LIMIT_TIERS.length - 1 && player.powerLevel >= powerLimit;

  const getCurrentValue = (k: StatKey): string => {
    if (k === 'maxHp') return String(player.stats.maxHp);
    if (k === 'maxKi') return String(player.stats.maxKi);
    if (k === 'attack') return String(player.stats.attack);
    if (k === 'defense') return `${player.stats.defense} (-${mitigationPct}%)`;
    return `${player.stats.critChance}%`;
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/55 p-4">
      <div className="max-h-[90vh] w-full max-w-[600px] overflow-y-auto rounded-2xl hud-surface-strong p-6 shadow-2xl">
        <div className="flex items-start justify-between border-b border-white/10 pb-4">
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              {player.name} · {cfg.name}
            </h2>
            <p className="mt-0.5 text-xs text-slate-300">
              Nivel de Poder{' '}
              <span className="font-mono-num font-semibold text-amber-400">
                {formatPowerLevel(player.powerLevel)} /{' '}
                {formatPowerLevel(player.powerLimit ?? getPowerLimitForTier(player.powerLimitTier))}
              </span>{' '}
              ·{' '}
              <span className="font-mono-num font-semibold text-cyan-300">
                {player.gems ?? 0} Cristales
              </span>{' '}
              ·{' '}
              <span className="font-semibold text-sky-300">
                {(player.totalXp ?? 0).toLocaleString('es-ES')} XP Total
              </span>{' '}
              · Derrotas: {player.kills}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar panel"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 flex items-center justify-between rounded-xl border border-amber-400/30 bg-amber-500/10 px-4 py-2.5">
          <span className="text-sm font-medium text-amber-200">
            Puntos de Potencial disponibles
          </span>
          <span className="font-mono-num text-xl font-bold text-amber-400">
            {player.potentialPoints}
          </span>
        </div>

        {isAtPowerLimit && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-400/45 bg-rose-500/15 px-4 py-3 text-xs text-rose-100">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
            <div>
              <div className="font-display font-bold text-rose-200">
                Límite de Poder alcanzado ({formatPowerLevel(powerLimit)} PL)
              </div>
              <p className="mt-0.5 text-rose-100/90">
                No puedes subir más estadísticas hasta que rompas tu límite de poder con{' '}
                <span className="font-semibold text-amber-300">El Gran Patriarca</span> en el
                Planeta Namek.
              </p>
            </div>
          </div>
        )}

        <div className="mt-4 space-y-2.5">
          {STAT_META.map((s) => {
            const gain = cfg.perPointGain[s.key];
            const cost = getStatUpgradeCost(player.race, s.key, player.upgrades[s.key]);
            const canAfford = player.potentialPoints >= cost;
            const disabled = isAtPowerLimit || !canAfford;
            return (
              <div
                key={s.key}
                className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-slate-950/75 px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-white">{s.label}</span>
                    <span className="font-mono-num text-xs text-emerald-300">
                      +{gain}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">{s.desc}</div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-mono-num text-sm font-semibold text-amber-200">
                    {getCurrentValue(s.key)}
                  </span>
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => onUpgrade(s.key)}
                    className="rounded-lg bg-amber-500 px-3 py-1.5 font-display text-xs font-bold text-slate-950 transition-colors hover:bg-amber-400 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500"
                  >
                    {isAtPowerLimit ? 'Bloqueado' : `Mejorar (${cost})`}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Habilidades de Raza desbloqueables por Poder o XP */}
        {(() => {
          const skills = getSkillsForRace(player.race);
          const totalXp = player.totalXp ?? 0;
          const typeLabel: Record<string, string> = {
            beam: 'Rayo Ki',
            aoe_stun: 'Área + Stun',
            heal: 'Curación',
            rush: 'Embestida',
            transform: 'Transformación',
          };
          return (
            <div className="mt-4 rounded-xl border border-purple-400/35 bg-slate-950/70 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-purple-300">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Habilidades de {cfg.name}</span>
                </div>
                <span className="text-[11px] text-slate-400">
                  Se desbloquean entrenando tu Poder o XP
                </span>
              </div>
              <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                {([1, 2, 3, 4, 5] as Array<1 | 2 | 3 | 4 | 5>).map((slot) => {
                  const sk = skills[slot];
                  const isUnlocked = isPlayerSkillUnlocked(player, sk);
                  const plRatio = Math.min(1, player.powerLevel / Math.max(1, sk.unlockPL));
                  const xpRatio = sk.unlockTotalXp
                    ? Math.min(1, totalXp / Math.max(1, sk.unlockTotalXp))
                    : 0;
                  const bestPct = Math.round(Math.max(plRatio, xpRatio) * 100);
                  return (
                    <div
                      key={slot}
                      className={`rounded-lg border p-2.5 transition-colors ${
                        isUnlocked
                          ? 'bg-slate-900/90'
                          : 'border-white/10 bg-slate-950/60 opacity-85'
                      } ${slot === 5 ? 'sm:col-span-2' : ''}`}
                      style={isUnlocked ? { borderColor: `${sk.color}aa` } : undefined}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div
                            className="font-display text-xs font-bold"
                            style={{ color: isUnlocked ? sk.color : '#94a3b8' }}
                          >
                            {slot}. {sk.name}
                          </div>
                          <div className="mt-0.5 text-[10px] text-slate-300">
                            {sk.shortDesc}
                          </div>
                        </div>
                        <span
                          className={`shrink-0 rounded px-1.5 py-0.5 text-[9px] font-bold ${
                            isUnlocked
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {isUnlocked ? 'ACTIVA' : 'BLOQUEADA'}
                        </span>
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400">
                        <span>
                          {typeLabel[sk.type]} · {sk.kiCost} KI · CD {(sk.cooldownMs / 1000).toFixed(1)}s
                        </span>
                        {sk.type !== 'heal' && (
                          <span className="font-mono-num text-amber-300">
                            ×{sk.damageMultiplier.toFixed(2)} daño
                          </span>
                        )}
                      </div>
                      {!isUnlocked && (
                        <div className="mt-2">
                          <div className="flex justify-between text-[9px] text-slate-400">
                            <span>
                              Meta: {formatPowerLevel(sk.unlockPL)} PL
                              {sk.unlockTotalXp
                                ? ` ó ${sk.unlockTotalXp.toLocaleString('es-ES')} XP`
                                : ''}
                            </span>
                            <span className="font-mono-num text-purple-300">{bestPct}%</span>
                          </div>
                          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-900">
                            <div
                              className="h-full transition-all"
                              style={{ width: `${bestPct}%`, backgroundColor: sk.color }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}

        <div className="mt-4 text-[11px] text-slate-400">
          Pasiva racial: {cfg.passiveLabel}. Cada mejora y golpe se valida en el servidor.
        </div>
      </div>
    </div>
  );
}
