import { BookOpen, CheckCircle2, Clock, Gem, Lock, Scroll, Sparkles, Swords, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { formatPowerLevel } from '../shared/combatMath.ts';
import {
  MASTER_NPCS_BY_RACE,
  NRO_SKILL_MAP,
  SCROLL_FRAGMENTS_FOR_SKILL9,
  SKILL_LEVEL_SM_GATES,
  SKILL_MAX_LEVEL,
  calcInstantLearnCrystalCost,
  formatStudyCountdown,
  getBookRarityForLevel,
  getNroSkillBySlot,
  getPlayerSkillLevel,
  getSkillLearnDurationMs,
} from '../shared/nroSkills.ts';
import type { PlayerState } from '../shared/types.ts';

interface MasterBookEntry {
  bookId: string;
  skillId: string;
  targetLevel: number;
  skillName: string;
  skillSlot: number;
  description: string;
  requiredPowerLevel: number;
  priceZeni: number;
  priceGems?: number;
  currentLevel: number;
  rarity: {
    label: string;
    colorHex: string;
    borderClass: string;
    textClass: string;
  };
}

interface MasterBooksModalProps {
  player: PlayerState;
  overrideMaster?: { name: string; title: string; zoneName: string } | null;
  onChallengePopo?: () => Promise<boolean | void>;
  onOpenGemShop?: () => void;
  onPlayerSync: (player: PlayerState) => void;
  onToast: (text: string, tone?: 'info' | 'success' | 'warn') => void;
  onClose: () => void;
}

export function MasterBooksModal({
  player,
  overrideMaster,
  onChallengePopo,
  onOpenGemShop,
  onPlayerSync,
  onToast,
  onClose,
}: MasterBooksModalProps) {
  const [books, setBooks] = useState<MasterBookEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [filterSlot, setFilterSlot] = useState<'all' | 'owned' | 'shop'>('shop');
  const [nowEpoch, setNowEpoch] = useState(() => Date.now());

  const master = overrideMaster ?? MASTER_NPCS_BY_RACE[player.race];
  const secretSkill = getNroSkillBySlot(player.race, 9);
  const secretLv = secretSkill ? getPlayerSkillLevel(player.skillLevels, secretSkill) : 0;
  const scrollFragments = player.scrollFragments ?? 0;
  const ownedBooks = player.skillBooks ?? [];
  const learningSkills = player.learningSkills ?? [];

  useEffect(() => {
    if (learningSkills.length === 0) return;
    setNowEpoch(Date.now());
    const t = window.setInterval(() => setNowEpoch(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [learningSkills.length]);

  const loadBooks = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/master/books/${player.id}`);
      const data = (await res.json()) as { ok: boolean; books?: MasterBookEntry[] };
      if (data.ok && data.books) setBooks(data.books);
    } catch {
      onToast('Error al cargar libros del Maestro.', 'warn');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadBooks();
  }, [player.id, player.race]);

  const postAction = async (url: string, body: Record<string, unknown>, key: string) => {
    if (busyId) return;
    setBusyId(key);
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId: player.id, ...body }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        reason?: string;
        message?: string;
        player?: PlayerState;
      };
      if (data.player) onPlayerSync(data.player);
      if (!data.ok && data.reason) onToast(data.reason, 'warn');
      else if (data.message) onToast(data.message, 'success');
      await loadBooks();
    } catch {
      onToast('Error de red con el Maestro.', 'warn');
    } finally {
      setBusyId(null);
    }
  };

  const canCraftSecret =
    Boolean(secretSkill) &&
    secretLv < SKILL_MAX_LEVEL &&
    scrollFragments >= SCROLL_FRAGMENTS_FOR_SKILL9;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4">
      <div className="flex max-h-[88vh] w-full max-w-[740px] flex-col rounded-2xl hud-surface-strong p-5 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-white/10 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-amber-400" />
              <h2 className="font-display text-xl font-bold text-amber-300">
                {master.name}
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-slate-300">
              {master.title} · {master.zoneName} · Zeni:{' '}
              <span className="font-mono-num font-bold text-amber-300">
                {player.zeni.toLocaleString('es-ES')}
              </span>{' '}
              · Cristales:{' '}
              <span className="font-mono-num font-bold text-cyan-300">
                {(player.gems ?? 0).toLocaleString('es-ES')}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Prueba de Mr. Popo (Kaiosama en el Palacio de Kamisama) */}
        {master.name === 'Kaiosama del Norte' &&
          master.zoneName === 'Palacio de Kamisama' &&
          onChallengePopo && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-400/50 bg-gradient-to-r from-red-950/65 via-slate-950/85 to-amber-950/45 p-3.5">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Swords className="h-4 w-4 text-red-400" />
                  <span className="font-display text-sm font-bold text-amber-200">
                    Prueba de la Habitación del Tiempo · Mr. Popo
                  </span>
                  {player.timeChamberUnlocked ? (
                    <span className="inline-flex items-center gap-1 rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                      <CheckCircle2 className="h-3 w-3" />
                      Desbloqueada
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded bg-red-500/20 px-1.5 py-0.5 text-[10px] font-bold text-red-300">
                      <Lock className="h-3 w-3" />
                      Requisito
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-[11px] text-slate-300">
                  {player.timeChamberUnlocked
                    ? 'Ya venciste a Mr. Popo y puedes entrar libremente a la Habitación del Tiempo. Puedes invocar una revancha cuando quieras.'
                    : 'Invoca a Mr. Popo al instante en el Palacio de Kamisama. Si logras derrotarlo, desbloquearás permanentemente la Habitación del Tiempo.'}
                </p>
              </div>
              <button
                type="button"
                disabled={busyId !== null}
                onClick={async () => {
                  setBusyId('popo');
                  try {
                    const ok = await onChallengePopo();
                    if (ok !== false) onClose();
                  } finally {
                    setBusyId(null);
                  }
                }}
                className="shrink-0 rounded-xl bg-gradient-to-r from-red-500 to-amber-400 px-4 py-2 font-display text-xs font-bold text-slate-950 shadow transition hover:brightness-110 disabled:bg-slate-800 disabled:bg-none disabled:text-slate-500"
              >
                {player.timeChamberUnlocked ? 'Revancha vs Mr. Popo' : 'Pelear con Mr. Popo'}
              </button>
            </div>
          )}

        {/* Tienda de Cristales exclusiva de Kaiosama (Torre de Karin · Palacio de Kamisama) */}
        {master.name === 'Kaiosama del Norte' &&
          master.zoneName === 'Palacio de Kamisama' &&
          onOpenGemShop && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-cyan-400/55 bg-gradient-to-r from-cyan-950/65 via-slate-950/85 to-purple-950/45 p-3.5">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Gem className="h-4 w-4 text-cyan-300" />
                  <span className="font-display text-sm font-bold text-cyan-200">
                    Tienda de Cristales Divinos
                  </span>
                  <span className="rounded bg-cyan-500/20 px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-cyan-300">
                    {(player.gems ?? 0).toLocaleString('es-ES')} Cristales
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-slate-300">
                  Exclusivo al hablar con Kaiosama en la Torre de Karin: Amuletos (Bùa), Pendientes Pothala, llaves de Raid/Excursión, Radar del Dragón, piedras ★ y materiales de forja.
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenGemShop}
                className="shrink-0 rounded-xl bg-gradient-to-r from-cyan-400 to-sky-300 px-4 py-2 font-display text-xs font-bold text-slate-950 shadow transition hover:brightness-110"
              >
                Abrir Tienda
              </button>
            </div>
          )}

        {/* Secret Technique Craft Panel (Skill 9) */}
        {secretSkill && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-yellow-400/50 bg-gradient-to-r from-amber-950/60 via-slate-950/80 to-purple-950/50 p-3.5">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <Scroll className="h-4 w-4 text-yellow-300" />
                <span className="font-display text-sm font-bold text-yellow-300">
                  Técnica Secreta (Skill 9): {secretSkill.name}
                </span>
                <span className="rounded bg-yellow-400/20 px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-yellow-200">
                  Nv.{secretLv}/{SKILL_MAX_LEVEL}
                </span>
              </div>
              <p className="mt-0.5 text-[11px] text-slate-300">{secretSkill.shortDesc}</p>
              <div className="mt-1.5 flex items-center gap-2 text-[11px]">
                <span className="text-amber-200">
                  Fragmentos de Pergamino:{' '}
                  <strong className="font-mono-num">
                    {scrollFragments} / {SCROLL_FRAGMENTS_FOR_SKILL9}
                  </strong>
                </span>
                <div className="h-2 w-32 overflow-hidden rounded bg-slate-800">
                  <div
                    className="h-full bg-gradient-to-r from-amber-400 to-yellow-200"
                    style={{
                      width: `${Math.min(100, (scrollFragments / SCROLL_FRAGMENTS_FOR_SKILL9) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            </div>
            <button
              type="button"
              disabled={!canCraftSecret || busyId !== null}
              onClick={() => void postAction('/api/skills/craft-secret', {}, 'craft_secret')}
              className="shrink-0 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 px-4 py-2 font-display text-xs font-bold text-slate-950 hover:brightness-110 disabled:bg-slate-800 disabled:bg-none disabled:text-slate-500"
            >
              {secretLv >= SKILL_MAX_LEVEL ? 'NIVEL MÁXIMO' : 'Forjar Pergamino'}
            </button>
          </div>
        )}

        {/* Active Skill Studies */}
        {learningSkills.length > 0 && (
          <div className="mt-3 space-y-1.5">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
              <Clock className="h-3 w-3" />
              Técnicas en Aprendizaje
            </div>
            {learningSkills.map((ls) => {
              const sk = NRO_SKILL_MAP[ls.skillId];
              const totalMs = Math.max(1000, getSkillLearnDurationMs(ls.targetLevel));
              const remainingMs = Math.max(0, ls.endsAt - nowEpoch);
              const pct = Math.min(100, Math.max(0, ((totalMs - remainingMs) / totalMs) * 100));
              const gemCost = calcInstantLearnCrystalCost(ls.targetLevel, remainingMs);
              const canAfford = (player.gems ?? 0) >= gemCost && busyId === null;
              return (
                <div
                  key={ls.skillId}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-cyan-400/50 bg-cyan-950/35 p-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-display text-xs font-bold text-cyan-200">
                        {sk?.name ?? ls.skillId} · Nv.{ls.targetLevel}
                      </span>
                      <span className="font-mono-num text-xs font-bold text-amber-300">
                        {formatStudyCountdown(remainingMs)}
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded bg-slate-900">
                      <div
                        className="h-full bg-gradient-to-r from-cyan-400 to-sky-300 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() =>
                      void postAction(
                        '/api/skills/finish-book-instant',
                        { skillId: ls.skillId },
                        `instant_${ls.skillId}`,
                      )
                    }
                    className="flex shrink-0 items-center gap-1 rounded-lg bg-cyan-400 px-3 py-1.5 font-display text-xs font-bold text-slate-950 hover:bg-cyan-300 disabled:bg-slate-800 disabled:text-slate-500"
                  >
                    <Gem className="h-3.5 w-3.5" />
                    {gemCost > 0 ? `Instantáneo (${gemCost})` : 'Completar'}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Filter Tabs */}
        <div className="mt-3 flex gap-2">
          {([
            { id: 'shop', label: 'Tienda de Libros (Nv.1–4)' },
            { id: 'owned', label: `Mis Libros (${ownedBooks.reduce((a, b) => a + b.count, 0)})` },
          ] as const).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setFilterSlot(t.id)}
              className={`rounded-lg px-3.5 py-1.5 font-display text-xs font-bold transition-colors ${
                filterSlot === t.id
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-900/80 text-slate-300 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="mt-3 flex-1 space-y-2 overflow-y-auto pr-1">
          {filterSlot === 'owned' ? (
            ownedBooks.length === 0 ? (
              <div className="rounded-xl border border-white/10 bg-slate-950/60 p-6 text-center text-xs text-slate-400">
                No tienes libros de habilidad en tu mochila. Compra libros Nv.1–4 aquí o consigue libros Nv.5–7 derrotando Jefes.
              </div>
            ) : (
              ownedBooks.map((ob) => {
                const sk = NRO_SKILL_MAP[ob.skillId];
                const rarity = getBookRarityForLevel(ob.targetLevel, sk?.isSecret);
                const curLv = sk ? getPlayerSkillLevel(player.skillLevels, sk) : 0;
                const reqSM = SKILL_LEVEL_SM_GATES[ob.targetLevel] ?? 0;
                const isStudying = learningSkills.some((l) => l.skillId === ob.skillId);
                const durationMs = getSkillLearnDurationMs(ob.targetLevel);
                const canLearn =
                  Boolean(sk) &&
                  sk.race === player.race &&
                  !isStudying &&
                  ob.targetLevel === curLv + 1 &&
                  player.powerLevel >= reqSM;
                return (
                  <div
                    key={ob.bookId}
                    className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-slate-950/75 p-3 ${rarity.borderClass}`}
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Sparkles className="h-3.5 w-3.5" style={{ color: rarity.colorHex }} />
                        <span className={`font-display text-sm font-bold ${rarity.textClass}`}>
                          {sk?.name ?? ob.skillId} · Nv.{ob.targetLevel}
                        </span>
                        <span className="font-mono-num text-xs text-amber-300">x{ob.count}</span>
                        <span className="text-[10px] uppercase tracking-wider text-slate-400">
                          [{rarity.label}]
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-300">
                        Nivel actual: Nv.{curLv} · Requiere: {formatPowerLevel(reqSM)} PL ·{' '}
                        <span className={durationMs > 0 ? 'text-cyan-300' : 'text-emerald-300'}>
                          {durationMs > 0 ? `Estudio: ${formatStudyCountdown(durationMs)}` : 'Instantáneo'}
                        </span>
                        {ob.targetLevel !== curLv + 1 && ` · Aprendizaje secuencial (necesitas Nv.${curLv + 1})`}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={!canLearn || busyId !== null}
                      onClick={() =>
                        void postAction('/api/skills/learn-book', { bookId: ob.bookId }, ob.bookId)
                      }
                      className="shrink-0 rounded-lg bg-emerald-500 px-3.5 py-1.5 font-display text-xs font-bold text-slate-950 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500"
                    >
                      {isStudying ? 'En estudio' : durationMs > 0 ? 'Estudiar' : 'Aprender'}
                    </button>
                  </div>
                );
              })
            )
          ) : loading ? (
            <div className="py-8 text-center text-xs text-slate-400">Cargando catálogo...</div>
          ) : (
            books.map((bk) => {
              const smOk = player.powerLevel >= bk.requiredPowerLevel;
              const isNext = bk.targetLevel === bk.currentLevel + 1;
              const canZeni = player.zeni >= bk.priceZeni && busyId === null;
              const canGems = Boolean(bk.priceGems && (player.gems ?? 0) >= bk.priceGems) && busyId === null;
              return (
                <div
                  key={bk.bookId}
                  className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-slate-950/75 p-3 ${bk.rarity.borderClass}`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-amber-300">
                        Tecla {bk.skillSlot}
                      </span>
                      <span className={`font-display text-sm font-bold ${bk.rarity.textClass}`}>
                        {bk.skillName} · Nv.{bk.targetLevel}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        (Actual: Nv.{bk.currentLevel})
                      </span>
                      {!smOk && <Lock className="h-3 w-3 text-rose-400" />}
                      {isNext && (
                        <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-bold uppercase text-emerald-300">
                          Siguiente
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-300">
                      Req. Poder:{' '}
                      <span className={smOk ? 'text-emerald-300' : 'text-rose-300'}>
                        {formatPowerLevel(bk.requiredPowerLevel)} PL
                      </span>
                      {' · '}
                      <span className={bk.targetLevel >= 2 ? 'text-cyan-300' : 'text-emerald-300'}>
                        {bk.targetLevel >= 2
                          ? `Estudio: ${formatStudyCountdown(getSkillLearnDurationMs(bk.targetLevel))}`
                          : 'Aprendizaje instantáneo'}
                      </span>
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      disabled={!canZeni}
                      onClick={() =>
                        void postAction(
                          '/api/master/buy-book',
                          { bookId: bk.bookId, payWith: 'zeni' },
                          `${bk.bookId}_z`,
                        )
                      }
                      className="rounded-lg bg-amber-500 px-3 py-1.5 font-display text-[11px] font-bold text-slate-950 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500"
                    >
                      {bk.priceZeni.toLocaleString('es-ES')} Z
                    </button>
                    {bk.priceGems && (
                      <button
                        type="button"
                        disabled={!canGems}
                        onClick={() =>
                          void postAction(
                            '/api/master/buy-book',
                            { bookId: bk.bookId, payWith: 'gems' },
                            `${bk.bookId}_g`,
                          )
                        }
                        className="flex items-center gap-1 rounded-lg bg-cyan-400 px-2.5 py-1.5 font-display text-[11px] font-bold text-slate-950 hover:bg-cyan-300 disabled:bg-slate-800 disabled:text-slate-500"
                      >
                        <Gem className="h-3 w-3" />
                        {bk.priceGems}
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
