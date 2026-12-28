import {
  BookOpen,
  Compass,
  Crown,
  Flame,
  Footprints,
  Gem,
  Hand,
  Hexagon,
  KeyRound,
  Leaf,
  Orbit,
  Pill,
  Radar,
  ScanEye,
  Shield,
  Sparkles,
  Star,
  Swords,
  Zap,
} from 'lucide-react';
import { RARITY_CONFIG } from '../shared/gameConfig.ts';
import type { EquipmentRarity, EquipmentSlot, ItemId } from '../shared/types.ts';

export type BadgeSize = 'sm' | 'md' | 'lg';

const SIZE_CLASSES: Record<BadgeSize, { box: string; icon: string; badge: string }> = {
  sm: { box: 'h-9 w-9 rounded-lg', icon: 'h-4 w-4', badge: 'text-[8px] px-1' },
  md: { box: 'h-11 w-11 rounded-xl', icon: 'h-5 w-5', badge: 'text-[9px] px-1' },
  lg: { box: 'h-12 w-12 rounded-xl', icon: 'h-6 w-6', badge: 'text-[9px] px-1' },
};

/** Default visual rarity for non-equipment items so every loot entry has a clear rarity color. */
export function getDisplayRarityForItem(
  itemId: ItemId,
  metaRarity?: EquipmentRarity,
): EquipmentRarity {
  if (metaRarity) return metaRarity;
  switch (itemId) {
    case 'pendientes_pothala':
    case 'nucleo_supremo':
    case 'armadura_divina_yardrat':
    case 'visera_estelar':
      return 'activado';
    case 'llave_excursion':
    case 'armadura_saiyan':
    case 'fragmento_estelar':
    case 'guantes_espirales':
    case 'botas_teletransporte':
      return 'legendario';
    case 'piedra_mejora':
    case 'radar_dragon':
    case 'scouter_tactico':
    case 'aleacion_galactica':
      return 'epico';
    case 'senzu':
    case 'esfera_fragmento':
    case 'esencia_ki':
    case 'guantes_ki':
    case 'botas_gravedad':
      return 'raro';
    default:
      return 'comun';
  }
}

export function getSlotLabel(slot: EquipmentSlot): string {
  switch (slot) {
    case 'accessory':
      return 'Accesorio';
    case 'armor':
      return 'Armadura';
    case 'gloves':
      return 'Guantes';
    case 'pants':
      return 'Pantalones';
    case 'boots':
      return 'Botas';
    case 'radar':
      return 'Radar';
  }
}

export function SlotSilhouetteIcon({
  slot,
  className = 'h-5 w-5',
}: {
  slot: EquipmentSlot;
  className?: string;
}) {
  switch (slot) {
    case 'accessory':
      return <ScanEye className={className} />;
    case 'armor':
      return <Shield className={className} />;
    case 'gloves':
      return <Hand className={className} />;
    case 'boots':
      return <Footprints className={className} />;
    case 'radar':
      return <Radar className={className} />;
    case 'pants':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
        >
          <path d="M6 3h12l1 18h-5l-2-9-2 9H5L6 3z" />
          <path d="M6 7h12" />
        </svg>
      );
  }
}

function ItemGlyph({ itemId, className }: { itemId: ItemId; className: string }) {
  switch (itemId) {
    case 'senzu':
      return <Leaf className={className} />;
    case 'capsula_ki':
      return <Pill className={className} />;
    case 'traje_entrenamiento':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
        >
          <path d="M8 3l4 5 4-5 4 3-2 5v10H6V11L4 6l4-3z" />
          <path d="M6 15h12" />
        </svg>
      );
    case 'armadura_saiyan':
      return <Shield className={className} />;
    case 'scouter_tactico':
      return <ScanEye className={className} />;
    case 'pantalones_entrenamiento':
      return <SlotSilhouetteIcon slot="pants" className={className} />;
    case 'botas_gravedad':
      return <Footprints className={className} />;
    case 'guantes_ki':
      return <Hand className={className} />;
    case 'radar_dragon':
      return <Radar className={className} />;
    case 'pendientes_pothala':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
        >
          <path d="M8 3v5" />
          <circle cx="8" cy="14" r="4.5" />
          <path d="M16 5v4" />
          <circle cx="16" cy="14.5" r="3.5" />
        </svg>
      );
    case 'piedra_mejora':
      return <Gem className={className} />;
    case 'esfera_fragmento':
      return <Sparkles className={className} />;
    case 'llave_excursion':
      return <KeyRound className={className} />;
    case 'esencia_ki':
      return <Flame className={className} />;
    case 'aleacion_galactica':
      return <Hexagon className={className} />;
    case 'fragmento_estelar':
      return <Star className={className} />;
    case 'nucleo_supremo':
      return <Orbit className={className} />;
    case 'armadura_divina_yardrat':
      return <Crown className={className} />;
    case 'guantes_espirales':
      return <Hand className={className} />;
    case 'botas_teletransporte':
      return <Footprints className={className} />;
    case 'visera_estelar':
      return <ScanEye className={className} />;
    default:
      return <Swords className={className} />;
  }
}

interface ItemIconBadgeProps {
  itemId: ItemId;
  rarity?: EquipmentRarity;
  stars?: number;
  enhanceLevel?: number;
  equipped?: boolean;
  count?: number;
  size?: BadgeSize;
}

export function ItemIconBadge({
  itemId,
  rarity,
  stars = 0,
  enhanceLevel = 0,
  equipped = false,
  count,
  size = 'md',
}: ItemIconBadgeProps) {
  const effectiveRarity = getDisplayRarityForItem(itemId, rarity);
  const rCfg = RARITY_CONFIG[effectiveRarity];
  const sz = SIZE_CLASSES[size];

  return (
    <div
      className={`relative flex shrink-0 items-center justify-center border-2 transition-transform ${sz.box} ${rCfg.borderClass} ${rCfg.bgClass}`}
      style={{
        boxShadow:
          effectiveRarity !== 'comun'
            ? `0 0 14px ${rCfg.colorHex}33, inset 0 0 12px ${rCfg.colorHex}26`
            : 'inset 0 0 8px rgba(148,163,184,0.12)',
        background: `radial-gradient(circle at 30% 25%, ${rCfg.colorHex}2e, rgba(2,6,23,0.92) 72%)`,
      }}
    >
      <ItemGlyph itemId={itemId} className={`${sz.icon} ${rCfg.textClass} drop-shadow`} />

      {enhanceLevel > 0 && (
        <span
          className={`font-mono-num absolute -left-1.5 -top-1.5 rounded bg-purple-600 font-bold leading-tight text-white shadow ${sz.badge}`}
        >
          +{enhanceLevel}
        </span>
      )}

      {equipped && (
        <span
          title="Equipado"
          className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full border border-emerald-300 bg-emerald-500 text-[9px] font-black text-slate-950 shadow"
        >
          E
        </span>
      )}

      {stars > 0 && (
        <span
          className={`font-mono-num absolute -bottom-1.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-slate-950/95 font-bold leading-tight text-amber-300 ring-1 ring-amber-400/50 ${sz.badge}`}
        >
          {stars}★
        </span>
      )}

      {count !== undefined && count > 1 && stars === 0 && (
        <span
          className={`font-mono-num absolute -bottom-1 -right-1 rounded bg-slate-950/95 font-bold leading-tight text-amber-200 ring-1 ring-white/15 ${sz.badge}`}
        >
          x{count}
        </span>
      )}
    </div>
  );
}

export function SpecialLootBadge({
  kind,
  colorHex,
  label,
  size = 'sm',
}: {
  kind: 'book' | 'gem' | 'safeguard' | 'scroll' | 'ki';
  colorHex: string;
  label?: string;
  size?: BadgeSize;
}) {
  const sz = SIZE_CLASSES[size];
  const Icon =
    kind === 'book'
      ? BookOpen
      : kind === 'gem'
        ? Gem
        : kind === 'safeguard'
          ? Shield
          : kind === 'ki'
            ? Zap
            : Compass;

  return (
    <div
      className={`relative flex shrink-0 items-center justify-center border-2 ${sz.box}`}
      style={{
        borderColor: `${colorHex}cc`,
        boxShadow: `0 0 12px ${colorHex}33, inset 0 0 10px ${colorHex}26`,
        background: `radial-gradient(circle at 30% 25%, ${colorHex}33, rgba(2,6,23,0.92) 72%)`,
      }}
    >
      <Icon className={sz.icon} style={{ color: colorHex }} />
      {label && (
        <span
          className={`font-mono-num absolute -bottom-1.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-slate-950/95 font-bold leading-tight text-white ring-1 ring-white/20 ${sz.badge}`}
        >
          {label}
        </span>
      )}
    </div>
  );
}
