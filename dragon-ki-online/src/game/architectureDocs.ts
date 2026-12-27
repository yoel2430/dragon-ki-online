export const ARCHITECTURE_OVERVIEW = `dragon-ki-online/
├── server.ts                  # Express + HTTP + WebSocket (/ws) autoritativo
├── server/
│   └── gameServer.ts          # Validación anti-trampas, IA de mobs, loot, misiones y salas por zona
├── src/
│   ├── shared/                # Lógica pura compartida entre cliente y servidor
│   │   ├── types.ts           # Contratos TypeScript (razas, stats, combate, zonas, WS)
│   │   ├── gameConfig.ts      # Balance de razas, habilidades 1-5, zonas, NPCs y misiones
│   │   └── combatMath.ts      # Fórmula de mitigación de defensa, críticos, Ki y Power Level
│   ├── game/                  # Motor 3D aislado del ciclo de render de React
│   │   ├── DragonBallEngine.ts# Bucle 60fps, vuelo 3D, lock-on, hitstop, VFX y red
│   │   ├── models.ts          # Rigs procedurales 3D (Saiyan, Namekiano, Terrícola, Mobs, NPCs)
│   │   ├── worldBuilder.ts    # Terreno, domo de cielo, acantilados, árboles instanciados y portales
│   │   ├── textures.ts        # Texturas PBR procedurales y sombras de contacto
│   │   └── audio.ts           # Sintetizador Web Audio (golpes, ondas de Ki, SSJ, curación)
│   └── components/            # Interfaz limpia y modular (85%+ del campo visual libre)
│       ├── TitleScreen.tsx    # Selección de raza y creación de personaje sobre escena 3D viva
│       ├── GameHud.tsx        # Barras de HP/KI, Poder, objetivo fijado, barra 1-5 y minimapa
│       ├── CharacterModal.tsx # Mejora manual de estadísticas con Puntos de Potencial
│       └── ArchitectureModal.tsx # Documentación interactiva del código del servidor`;

export const SERVER_COMBAT_SNIPPET = `// src/shared/combatMath.ts — Validado en el servidor en cada ataque
export function calculateMitigatedDamage(
  rawDamage: number,
  targetDefense: number,
  isNamekianTarget = false,
): number {
  const effectiveDef = isNamekianTarget ? targetDefense * 1.3 : targetDefense;
  const mitigationRatio = 100 / (100 + Math.max(0, effectiveDef));
  const flatReduction = Math.min(rawDamage * 0.12, effectiveDef * 0.18);
  return Math.max(1, Math.round(rawDamage * mitigationRatio - flatReduction));
}

export function rollPlayerDamage(player: PlayerState, skillMultiplier: number) {
  const transformMult = player.transformed ? player.transformation.damageMultiplier : 1.0;
  const isCrit = Math.random() * 100 < player.stats.critChance;
  const critMult = isCrit ? player.stats.critMultiplier : 1.0;
  const variance = 0.92 + Math.random() * 0.16;
  return {
    rawDamage: Math.max(1, Math.round(player.stats.attack * skillMultiplier * transformMult * critMult * variance)),
    isCrit,
  };
}

// server/gameServer.ts — Recarga de Ki y drenaje seguro (10 Hz)
export function calculateResourceTick(player: PlayerState, dtSeconds: number) {
  const cfg = RACE_CONFIGS[player.race];
  let hpDelta = cfg.regenPerSec * dtSeconds;
  let kiDelta = player.isCharging
    ? player.stats.maxKi * 0.24 * cfg.kiChargeMultiplier * dtSeconds
    : (!player.isFlying && !player.transformed ? player.stats.maxKi * 0.025 * dtSeconds : 0);

  if (player.isFlying) kiDelta -= 4.2 * dtSeconds;
  if (player.transformed) kiDelta -= player.transformation.kiDrainPerSec * dtSeconds;
  return { hpDelta, kiDelta };
}`;
