import { Check, Copy, X } from 'lucide-react';
import { useState } from 'react';
import {
  ARCHITECTURE_OVERVIEW,
  SERVER_COMBAT_SNIPPET,
} from '../game/architectureDocs.ts';
import { ROBLOX_FOLDER_TREE, ROBLOX_SCRIPTS } from '../game/robloxScripts.ts';

type TabKey = 'f1' | 'f2' | 'f3' | 'f4' | 'f5' | 'f6' | 'f7' | 'f8' | 'f9' | 'f10' | 'f11' | 'f12' | 'f13' | 'f14' | 'f15' | 'f16' | 'f17' | 'web';

const TABS: Array<{ key: TabKey; label: string }> = [
  { key: 'f1', label: 'Fase 1 · Datos & HUD' },
  { key: 'f2', label: 'Fase 2 · Combate & Ki' },
  { key: 'f3', label: 'Fase 3 · Vuelo & SSJ' },
  { key: 'f4', label: 'Fase 4 · Mobs & Loot' },
  { key: 'f5', label: 'Fase 5 · Mochila & Quests' },
  { key: 'f6', label: 'Fase 6 · Skills & Bosses' },
  { key: 'f7', label: 'Fase 7 · Planetas & Esferas' },
  { key: 'f8', label: 'Fase 8 · Party, Clan & Fusión' },
  { key: 'f9', label: 'Fase 9 · Pets, Torneo & Trade' },
  { key: 'f10', label: 'Fase 10 · UI, Juice & Audio' },
  { key: 'f11', label: 'Fase 11 · Menú & Save Slots' },
  { key: 'f12', label: 'Fase 12 · Discípulo & Pothala' },
  { key: 'f13', label: 'Fase 13 · Super Bosses' },
  { key: 'f14', label: 'Fase 14 · Equipo & Estrellas ★' },
  { key: 'f15', label: 'Fase 15 · Mazmorra & Escolta' },
  { key: 'f16', label: 'Fase 16 · Semillas & Amuletos' },
  { key: 'f17', label: 'Fase 17 · Mundo 16 Zonas & Loot' },
  { key: 'web', label: 'Arquitectura Web' },
];

export function ArchitectureModal({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState<TabKey>('f1');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyText = (id: string, text: string) => {
    void navigator.clipboard.writeText(text).then(() => {
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((cur) => (cur === id ? null : cur));
      }, 1800);
    });
  };

  const activePhase = tab === 'web' ? null : (Number(tab.replace('f', '')) as 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17);
  const phaseScripts = activePhase
    ? ROBLOX_SCRIPTS.filter((s) => s.phase === activePhase)
    : [];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-4">
      <div className="flex max-h-[88vh] w-full max-w-[920px] flex-col rounded-2xl hud-surface-strong shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-white/10 px-6 py-4">
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              Scripts de Roblox Studio (Luau R15) · Fases 1 a 17
            </h2>
            <p className="mt-0.5 text-xs text-slate-300">
              Copia y pega cada script en su ruta exacta de Roblox Studio. Incluye DataStore, combate, vuelo, mochila, skills 1–5, jefes, planetas, Esferas, Party/Clanes/Fusión, Mascotas, Torneo, Trade, UI/SFX/Música, Menú con 3 Save Slots, Discípulo (Đệ Tử), Super Bosses (Zona 3+), Equipamiento ★ con Bà Hạt Mít, Actividades Diarias, Semillas (Nv. 1–10), Amuletos (Bùa) y Expansión de Mundo (16 sub-zonas, 26 misiones y LootTableConfig por rareza).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar panel de código"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Phase Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 border-b border-white/10 px-6 py-3">
          {TABS.map((t) => {
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`whitespace-nowrap rounded-lg px-3 py-1.5 font-display text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-slate-900/80 text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Content */}
        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {tab === 'f1' && (
            <section className="rounded-xl border border-white/10 bg-slate-950/80 p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-sm font-semibold text-amber-300">
                  Estructura Exacta de Carpetas y Scripts (Explorer)
                </h3>
                <button
                  type="button"
                  onClick={() => copyText('tree', ROBLOX_FOLDER_TREE)}
                  className="flex items-center gap-1.5 rounded-md border border-white/15 bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:border-amber-400"
                >
                  {copiedId === 'tree' ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      <span>Copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copiar árbol</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="font-mono-num mt-2.5 overflow-x-auto text-[11px] leading-relaxed text-slate-200">
                {ROBLOX_FOLDER_TREE}
              </pre>
            </section>
          )}

          {activePhase !== null &&
            phaseScripts.map((script) => (
              <section
                key={script.id}
                className="rounded-xl border border-white/10 bg-slate-950/85 p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-display text-sm font-bold text-white">
                        {script.title}
                      </span>
                      <span className="text-[11px] font-medium text-amber-300">
                        · {script.scriptType}
                      </span>
                    </div>
                    <div className="font-mono-num mt-0.5 text-[11px] text-sky-300">
                      {script.path}
                    </div>
                    <p className="mt-1 text-xs text-slate-400">
                      {script.description}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyText(script.id, script.code)}
                    className="flex shrink-0 items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 font-display text-xs font-bold text-slate-950 hover:bg-amber-400"
                  >
                    {copiedId === script.id ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        <span>Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copiar</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="font-mono-num mt-3 max-h-[340px] overflow-auto rounded-lg border border-white/10 bg-[#070b14] p-3.5 text-[11px] leading-relaxed text-slate-200">
                  {script.code}
                </pre>
              </section>
            ))}

          {tab === 'web' && (
            <>
              <section className="rounded-xl border border-white/10 bg-slate-950/85 p-4">
                <h3 className="font-display text-sm font-semibold text-amber-300">
                  Estructura Web 3D Actual (React + Three.js + Express + WebSocket)
                </h3>
                <pre className="font-mono-num mt-2.5 overflow-x-auto text-[11px] leading-relaxed text-slate-200">
                  {ARCHITECTURE_OVERVIEW}
                </pre>
              </section>
              <section className="rounded-xl border border-white/10 bg-slate-950/85 p-4">
                <h3 className="font-display text-sm font-semibold text-amber-300">
                  Fórmulas de Mitigación y Recarga de Ki (Servidor)
                </h3>
                <pre className="font-mono-num mt-2.5 overflow-x-auto text-[11px] leading-relaxed text-sky-200">
                  {SERVER_COMBAT_SNIPPET}
                </pre>
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
