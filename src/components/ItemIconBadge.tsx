import {
  BookOpen,
  Compass,
  Gem,
  Shield,
  Zap,
} from 'lucide-react';
import { RARITY_CONFIG } from '../shared/gameConfig.ts';
import type { EquipmentRarity, EquipmentSlot, ItemId } from '../shared/types.ts';

export type BadgeSize = 'sm' | 'md' | 'lg';

const SIZE_CLASSES: Record<BadgeSize, { box: string; icon: string; art: string; badge: string }> = {
  sm: { box: 'h-10 w-10 rounded-lg', icon: 'h-5 w-5', art: 'h-8 w-8', badge: 'text-[8px] px-1' },
  md: { box: 'h-12 w-12 rounded-xl', icon: 'h-6 w-6', art: 'h-10 w-10', badge: 'text-[9px] px-1' },
  lg: { box: 'h-14 w-14 rounded-xl', icon: 'h-7 w-7', art: 'h-12 w-12', badge: 'text-[9px] px-1' },
};

/** Default visual rarity for non-equipment items & collectibles across all 8 tiers. */
export function getDisplayRarityForItem(
  itemId: ItemId,
  metaRarity?: EquipmentRarity,
): EquipmentRarity {
  if (metaRarity) return metaRarity;
  switch (itemId) {
    case 'pendientes_pothala':
    case 'pluma_celestial':
    case 'halo_angelical_celestial':
    case 'grebas_angelicales':
    case 'pergamino_namek_bestia':
    case 'pergamino_ssj_blue':
    case 'pergamino_gohan_bestia':
      return 'angel';
    case 'nucleo_supremo':
    case 'armadura_divina_yardrat':
    case 'visera_estelar':
    case 'esencia_hakai':
    case 'armadura_dios_destruccion':
      return 'god';
    case 'coraza_cell':
    case 'armadura_cooler':
    case 'pantalones_majin_buu':
    case 'ropa_broly_legendario':
    case 'guantes_espirales':
    case 'botas_teletransporte':
    case 'fragmento_estelar':
      return 'mitico';
    case 'armadura_freezer':
    case 'chaqueta_androide':
    case 'traje_ginyu':
    case 'pantalones_broly':
    case 'llave_excursion':
    case 'llave_raid_futuro':
    case 'armadura_saiyan':
    case 'aleacion_galactica':
      return 'legendario';
    case 'corona_control_broly':
    case 'armadura_raditz':
    case 'piedra_mejora':
    case 'radar_dragon':
    case 'scouter_tactico':
      return 'epico';
    case 'traje_tao_pai_pai':
    case 'casco_rey_ox':
    case 'esfera_fragmento':
    case 'esencia_ki':
    case 'botas_gravedad':
      return 'raro';
    case 'senzu':
    case 'guantes_ki':
      return 'poco_comun';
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
      return (
        <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
          <path d="M5 17c0-5 4-9 9-9" />
          <rect x="6" y="12" width="11" height="8" rx="3" />
          <rect x="17" y="13.5" width="9" height="6" rx="2" />
          <path d="M17 16h1" />
        </svg>
      );
    case 'armor':
      return (
        <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
          <path d="M10 5l6 4 6-4 5 4-3 6v12H8V15L5 9l5-4z" />
          <path d="M8 19h16" />
        </svg>
      );
    case 'gloves':
      return (
        <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
          <path d="M10 15V9a2 2 0 1 1 4 0v5M14 14V7a2 2 0 1 1 4 0v7M18 14V9a2 2 0 1 1 4 0v9c0 5-3 9-8 9h-2c-4 0-6-3-6-7v-3a2 2 0 1 1 4 0" />
          <path d="M8 22h14" />
        </svg>
      );
    case 'boots':
      return (
        <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
          <path d="M10 6h9v12l5 3a2 2 0 0 1 1 1.7V26H7v-4l3-2V6z" />
          <path d="M10 11h9" />
          <path d="M7 23h18" />
        </svg>
      );
    case 'radar':
      return (
        <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
          <rect x="13" y="3" width="6" height="4" rx="1" />
          <circle cx="16" cy="18" r="10" />
          <circle cx="16" cy="18" r="7" />
          <path d="M16 11v14M9 18h14" />
        </svg>
      );
    case 'pants':
      return (
        <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
          <path d="M8 5h16l2 22h-7l-3-12-3 12H6L8 5z" />
          <path d="M8 9h16" />
        </svg>
      );
  }
}

/**
 * Full-color stylized equipment & item artwork matching the exact 3D colors,
 * plates, lenses, belts, and rarity glow rendered on the character in-game.
 */
function ItemArtwork({
  itemId,
  rarity,
  className,
}: {
  itemId: ItemId;
  rarity: EquipmentRarity;
  className: string;
}) {
  const isSpecial = rarity !== 'comun';
  const rHex = RARITY_CONFIG[rarity].colorHex;

  switch (itemId) {
    // --- ARMOR: Matches models.ts exact gi/plate/trim colors ---
    case 'traje_entrenamiento':
      return (
        <svg viewBox="0 0 48 48" className={`${className} drop-shadow`}>
          {/* Undershirt sleeves & neck (cobalt blue #1d4ed8) */}
          <path d="M15 9l9 5 9-5 8 6-4 8-5-3v17H16V20l-5 3-4-8 8-6z" fill="#ea580c" stroke="#9a3412" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M17 9.5L24 18l7-8.5-3.5-1.5L24 13l-3.5-5L17 9.5z" fill="#1d4ed8" stroke="#1e3a8a" strokeWidth="1.1" />
          {/* Left & right arm trim cuffs */}
          <path d="M7.8 14.5l4.2-3 3 7.5-4 2.4z" fill="#1d4ed8" opacity="0.92" />
          <path d="M40.2 14.5l-4.2-3-3 7.5 4 2.4z" fill="#1d4ed8" opacity="0.92" />
          {/* Crossed gi fold */}
          <path d="M19 13l8 12M29 13l-4 6" stroke="#c2410c" strokeWidth="1.6" strokeLinecap="round" />
          {/* Subtle fabric highlight */}
          <path d="M18 16v9" stroke="#fb923c" strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
          {/* Obi sash belt (#1d4ed8) */}
          <rect x="15" y="29.5" width="18" height="4.8" rx="1.6" fill="#1d4ed8" stroke="#1e3a8a" strokeWidth="1.2" />
          <path d="M22 34l-2 7M26 34l2.5 6.5" stroke="#2563eb" strokeWidth="2.8" strokeLinecap="round" />
          {/* Chest turtle emblem circle */}
          <circle cx="28.5" cy="21" r="2.6" fill="#fef3c7" stroke="#9a3412" strokeWidth="0.9" />
          <path d="M27.3 21h2.4M28.5 19.8v2.4" stroke="#111827" strokeWidth="0.8" />
        </svg>
      );

    case 'armadura_saiyan':
      return (
        <svg viewBox="0 0 48 48" className={`${className} drop-shadow`}>
          {/* Navy Saiyan undersuit (#1e293b) */}
          <path d="M14 10h20l6 8-6 6v16H14V24l-6-6 6-8z" fill="#1e293b" stroke="#0f172a" strokeWidth="1.5" strokeLinejoin="round" />
          {/* Ribbed yellow shoulder pauldrons (#eab308 / #facc15) */}
          <path d="M6.5 14c1.5-5 6-7 11-5.5l1.5 6.5-10 4.5z" fill="#eab308" stroke="#713f12" strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M41.5 14c-1.5-5-6-7-11-5.5l-1.5 6.5 10 4.5z" fill="#eab308" stroke="#713f12" strokeWidth="1.3" strokeLinejoin="round" />
          {/* Shoulder straps */}
          <path d="M17.5 9.5v8M30.5 9.5v8" stroke="#facc15" strokeWidth="2.6" strokeLinecap="round" />
          {/* Iconic white-gold Saiyan chestplate */}
          <path d="M15 16h18v12c0 3-3 6-9 6s-9-3-9-6V16z" fill="#e2e8f0" stroke="#475569" strokeWidth="1.4" />
          <path d="M16 17h16v6H16z" fill="#f8fafc" />
          {/* Golden rib accents */}
          <path d="M16.5 24h15M17.5 27.5h13" stroke="#eab308" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M24 16v17.5" stroke="#94a3b8" strokeWidth="1" opacity="0.7" />
          {/* Hip armor flaps */}
          <path d="M13 33h22l1.5 7H27l-3-3-3 3h-9.5L13 33z" fill="#e2e8f0" stroke="#475569" strokeWidth="1.3" />
          <path d="M13 33h22" stroke={isSpecial ? rHex : '#38bdf8'} strokeWidth="2" />
          {/* Center Saiyan crest glow */}
          <circle cx="24" cy="20" r="2" fill={isSpecial ? rHex : '#38bdf8'} />
        </svg>
      );

    case 'armadura_divina_yardrat':
      return (
        <svg viewBox="0 0 48 48" className={`${className} drop-shadow`}>
          {/* Royal purple tunic (#4c1d95) */}
          <path d="M14 9l10 5 10-5 7 6-4 8-5-2v18H16V21l-5 2-4-8 7-6z" fill="#4c1d95" stroke="#2e1065" strokeWidth="1.6" strokeLinejoin="round" />
          {/* Ornate golden curved Yardrat pauldrons (#facc15) */}
          <path d="M6 15c2-6 7-8 12-5l1 7-11 4z" fill="#facc15" stroke="#854d0e" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M42 15c-2-6-7-8-12-5l-1 7 11 4z" fill="#facc15" stroke="#854d0e" strokeWidth="1.4" strokeLinejoin="round" />
          {/* Pink/magenta Yardrat shoulder trim (#f472b6) */}
          <path d="M9 17.5l8-2.5M39 17.5l-8-2.5" stroke="#f472b6" strokeWidth="2" strokeLinecap="round" />
          {/* Golden breast diamond plate */}
          <path d="M24 14l9 7-9 7-9-7 9-7z" fill="#facc15" stroke="#854d0e" strokeWidth="1.3" />
          <path d="M24 17.2l4.6 3.8-4.6 3.8-4.6-3.8 4.6-3.8z" fill="#f472b6" />
          <circle cx="24" cy="21" r="1.8" fill="#fef08a" />
          {/* Ornate gold + magenta obi belt */}
          <rect x="14.5" y="30" width="19" height="4.8" rx="1.5" fill="#facc15" stroke="#854d0e" strokeWidth="1.2" />
          <rect x="19" y="30" width="10" height="4.8" fill="#ec4899" opacity="0.9" />
          {/* Skirt center crest */}
          <path d="M20 35l4 6 4-6" fill="#7e22ce" stroke="#facc15" strokeWidth="1.1" />
        </svg>
      );

    // --- PANTS: Matches models.ts pColor (#2563eb or rarity color) ---
    case 'pantalones_entrenamiento': {
      const pColor = isSpecial ? rHex : '#2563eb';
      return (
        <svg viewBox="0 0 48 48" className={`${className} drop-shadow`}>
          {/* Baggy martial arts trousers */}
          <path
            d="M12 8h24l4 31-11 2-5-18-5 18-11-2L12 8z"
            fill="#1e293b"
            stroke="#0f172a"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          {/* Shaded leg folds */}
          <path d="M16 14l-3 18M32 14l3 18" stroke="#475569" strokeWidth="1.4" strokeLinecap="round" opacity="0.8" />
          {/* Colored waistband */}
          <rect x="11.5" y="7.5" width="25" height="5" rx="1.8" fill={pColor} stroke="#0f172a" strokeWidth="1.2" />
          <circle cx="24" cy="10" r="1.6" fill="#f8fafc" />
          {/* Reinforced knee guards (matches models.ts pantsGuardsGroup!) */}
          <rect x="10.2" y="23" width="9.5" height="5.5" rx="2" fill={pColor} stroke="#0f172a" strokeWidth="1.1" />
          <rect x="28.3" y="23" width="9.5" height="5.5" rx="2" fill={pColor} stroke="#0f172a" strokeWidth="1.1" />
          {/* Ankle wraps */}
          <rect x="8.8" y="36" width="9.6" height="3.2" rx="1.2" fill={pColor} />
          <rect x="29.6" y="36" width="9.6" height="3.2" rx="1.2" fill={pColor} />
        </svg>
      );
    }

    // --- GLOVES: Matches models.ts gColor (#facc15 or rarity color) ---
    case 'guantes_ki': {
      const gColor = isSpecial ? rHex : '#facc15';
      return (
        <svg viewBox="0 0 48 48" className={`${className} drop-shadow`}>
          {/* Forearm band / cuff */}
          <rect x="13" y="30" width="22" height="10" rx="3" fill="#1e293b" stroke="#0f172a" strokeWidth="1.6" />
          <rect x="13" y="31.5" width="22" height="4" fill={gColor} />
          {/* Armored fist/gauntlet */}
          <path
            d="M12 20a4 4 0 0 1 4-4h16a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4H16a4 4 0 0 1-4-4v-8z"
            fill={gColor}
            stroke="#713f12"
            strokeWidth="1.5"
          />
          {/* Knuckle plates */}
          <rect x="14" y="13" width="5" height="8" rx="2.2" fill="#fef08a" stroke="#713f12" strokeWidth="1.2" />
          <rect x="19.5" y="11" width="5" height="10" rx="2.2" fill="#fef08a" stroke="#713f12" strokeWidth="1.2" />
          <rect x="25" y="11.5" width="5" height="9.5" rx="2.2" fill="#fef08a" stroke="#713f12" strokeWidth="1.2" />
          <rect x="30.5" y="14" width="4.5" height="7.5" rx="2" fill="#fef08a" stroke="#713f12" strokeWidth="1.2" />
          {/* Thumb wrap */}
          <rect x="9" y="21" width="6.5" height="7.5" rx="2.8" fill={gColor} stroke="#713f12" strokeWidth="1.3" />
          {/* Glowing Ki knuckle core */}
          <rect x="17" y="23" width="14" height="3.2" rx="1.6" fill="#ffffff" opacity="0.85" />
        </svg>
      );
    }

    case 'guantes_espirales': {
      const gColor = isSpecial ? rHex : '#f472b6';
      return (
        <svg viewBox="0 0 48 48" className={`${className} drop-shadow`}>
          {/* Swirling Ki halo rings */}
          <ellipse cx="24" cy="24" rx="19" ry="7" transform="rotate(-18 24 24)" fill="none" stroke="#38bdf8" strokeWidth="1.8" opacity="0.85" />
          <ellipse cx="24" cy="24" rx="18" ry="6" transform="rotate(18 24 24)" fill="none" stroke="#facc15" strokeWidth="1.6" opacity="0.75" />
          {/* Deep violet cuff */}
          <rect x="14" y="30" width="20" height="9.5" rx="3" fill="#4c1d95" stroke="#2e1065" strokeWidth="1.5" />
          <rect x="14" y="32" width="20" height="3.2" fill="#facc15" />
          {/* Gauntlet hand */}
          <path d="M13 19a4 4 0 0 1 4-4h14a4 4 0 0 1 4 4v9a3 3 0 0 1-3 3H16a3 3 0 0 1-3-3v-9z" fill={gColor} stroke="#500724" strokeWidth="1.5" />
          <rect x="15" y="11" width="4.5" height="8.5" rx="2" fill="#fdf2f8" stroke="#831843" strokeWidth="1.1" />
          <rect x="20" y="9.5" width="4.5" height="10" rx="2" fill="#fdf2f8" stroke="#831843" strokeWidth="1.1" />
          <rect x="25" y="10.5" width="4.5" height="9" rx="2" fill="#fdf2f8" stroke="#831843" strokeWidth="1.1" />
          <rect x="30" y="13" width="4" height="7.5" rx="1.8" fill="#fdf2f8" stroke="#831843" strokeWidth="1.1" />
          {/* Spiral core emblem */}
          <circle cx="24" cy="23.5" r="3.4" fill="#38bdf8" stroke="#ffffff" strokeWidth="1.2" />
        </svg>
      );
    }

    // --- BOOTS: Matches models.ts bColor (#38bdf8 or rarity color) ---
    case 'botas_gravedad': {
      const bColor = isSpecial ? rHex : '#38bdf8';
      return (
        <svg viewBox="0 0 48 48" className={`${className} drop-shadow`}>
          {/* Armored shin shaft */}
          <path d="M13 8h15v18l11 4.5a3 3 0 0 1 2 2.8V38H9v-6.5l4-3.5V8z" fill="#1e293b" stroke="#0f172a" strokeWidth="1.6" strokeLinejoin="round" />
          {/* Glowing top gravity cuff */}
          <rect x="12" y="8" width="17" height="5" rx="1.6" fill={bColor} stroke="#0c4a6e" strokeWidth="1.2" />
          {/* Ankle gravity ring bands */}
          <rect x="12.5" y="19" width="16" height="3.2" rx="1" fill="#facc15" />
          <rect x="12" y="25" width="17" height="3.2" rx="1" fill={bColor} />
          {/* White toe armor plate */}
          <path d="M27 27.5l11 4.2a2.5 2.5 0 0 1 1.5 2.3H27v-6.5z" fill="#e2e8f0" stroke="#475569" strokeWidth="1" />
          {/* Heavy sole */}
          <rect x="8.5" y="36" width="33" height="4.2" rx="1.4" fill="#475569" stroke="#0f172a" strokeWidth="1.2" />
          <path d="M12 38h26" stroke={bColor} strokeWidth="1.8" strokeLinecap="round" opacity="0.9" />
        </svg>
      );
    }

    case 'botas_teletransporte': {
      const bColor = isSpecial ? rHex : '#38bdf8';
      return (
        <svg viewBox="0 0 48 48" className={`${className} drop-shadow`}>
          {/* Warp wing streaks */}
          <path d="M5 14l9 4-8 2 7 3" stroke="#38bdf8" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" opacity="0.9" />
          {/* Sleek boot body */}
          <path d="M15 8h14v18l10.5 4.5a3 3 0 0 1 2 2.8V38H11v-6.5l4-3.5V8z" fill="#312e81" stroke="#1e1b4b" strokeWidth="1.6" strokeLinejoin="round" />
          {/* Gold Yardrat collar */}
          <rect x="14" y="8" width="16" height="4.8" rx="1.6" fill="#facc15" stroke="#854d0e" strokeWidth="1.2" />
          {/* Diagonal energy bands */}
          <path d="M14.5 20l14.5-3M14 27l15-3" stroke={bColor} strokeWidth="2.6" strokeLinecap="round" />
          {/* Warp crystal toe */}
          <path d="M29 28l10 4a2.2 2.2 0 0 1 1.4 2H29v-6z" fill="#e0f2fe" />
          {/* Glowing sole */}
          <rect x="10.5" y="36" width="31" height="4" rx="1.4" fill="#0f172a" />
          <path d="M13 38h26" stroke="#facc15" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    }

    // --- ACCESSORY: Scouter & Visor (matches models.ts scouterLensMat!) ---
    case 'scouter_tactico': {
      const lensColor = isSpecial ? rHex : '#22c55e';
      return (
        <svg viewBox="0 0 48 48" className={`${className} drop-shadow`}>
          {/* Ear housing */}
          <rect x="29" y="13" width="11" height="19" rx="4" fill="#f1f5f9" stroke="#334155" strokeWidth="1.6" />
          <circle cx="34.5" cy="22.5" r="3.4" fill="#cbd5e1" stroke="#475569" strokeWidth="1.2" />
          <circle cx="34.5" cy="22.5" r="1.4" fill={lensColor} />
          {/* Curved metallic arm */}
          <path d="M30 22h-6" stroke="#64748b" strokeWidth="3.4" strokeLinecap="round" />
          {/* Translucent glowing eyepiece lens */}
          <rect x="6" y="15" width="21" height="14" rx="4" fill={lensColor} fillOpacity="0.48" stroke={lensColor} strokeWidth="2.2" />
          {/* Tactical grid ticks */}
          <circle cx="16.5" cy="22" r="4.2" fill="none" stroke="#ffffff" strokeWidth="1" opacity="0.85" />
          <path d="M16.5 16.5v11M10.5 22h12" stroke="#ffffff" strokeWidth="0.85" opacity="0.7" />
          {/* Lens shine */}
          <path d="M9 18.5l4-2" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" opacity="0.85" />
        </svg>
      );
    }

    case 'visera_estelar': {
      const lensColor = isSpecial ? rHex : '#f472b6';
      return (
        <svg viewBox="0 0 48 48" className={`${className} drop-shadow`}>
          {/* Curved temple straps */}
          <path d="M6 21l7-8h22l7 8" fill="none" stroke="#475569" strokeWidth="3" strokeLinecap="round" />
          {/* Full wrap-around visor frame */}
          <path d="M5 20c0-3 4-5 19-5s19 2 19 5l-3 10c-4 3-10 2-16 0-6 2-12 3-16 0L5 20z" fill="#0f172a" stroke="#facc15" strokeWidth="1.8" strokeLinejoin="round" />
          {/* Radiant lens gradient */}
          <path d="M8 21c4-2.5 28-2.5 32 0l-2 7c-4 2-9 1-14-1-5 2-10 3-14 1l-2-7z" fill={lensColor} fillOpacity="0.65" />
          {/* Star shine */}
          <path d="M18 22.5l1.2-2.2 1.2 2.2 2.2 1.2-2.2 1.2-1.2 2.2-1.2-2.2-2.2-1.2z" fill="#ffffff" />
          <path d="M27 20l8 1" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" opacity="0.75" />
        </svg>
      );
    }

    // --- RADAR: Iconic white Dragon Radar (matches models.ts radarScreenMat!) ---
    case 'radar_dragon': {
      const scrColor = isSpecial ? rHex : '#22c55e';
      return (
        <svg viewBox="0 0 48 48" className={`${className} drop-shadow`}>
          {/* Top plunger clicker button */}
          <rect x="20.5" y="4" width="7" height="5" rx="1.5" fill="#cbd5e1" stroke="#334155" strokeWidth="1.4" />
          <rect x="18" y="8" width="12" height="3.2" rx="1" fill="#e2e8f0" stroke="#334155" strokeWidth="1.2" />
          {/* White outer casing */}
          <circle cx="24" cy="26" r="16.5" fill="#f1f5f9" stroke="#334155" strokeWidth="1.8" />
          <circle cx="24" cy="26" r="13.2" fill="#052e16" stroke="#475569" strokeWidth="1.2" />
          {/* Glowing radar screen */}
          <circle cx="24" cy="26" r="12.2" fill={scrColor} fillOpacity="0.45" />
          {/* Grid lines */}
          <path d="M24 14v24M12 26h24M16 18l16 16M32 18L16 34" stroke={scrColor} strokeWidth="0.9" opacity="0.65" />
          {/* Player center arrow */}
          <path d="M24 23l2.6 4.6h-5.2L24 23z" fill="#ef4444" stroke="#ffffff" strokeWidth="0.7" />
          {/* Dragon Ball blinking blips */}
          <circle cx="18" cy="21" r="1.9" fill="#fde047" />
          <circle cx="30" cy="29" r="1.9" fill="#fde047" />
          <circle cx="28" cy="19" r="1.5" fill="#fef08a" />
          {/* Glass reflection */}
          <path d="M15 20a11 11 0 0 1 9-5" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" opacity="0.5" fill="none" />
        </svg>
      );
    }

    // --- POTARA EARRINGS ---
    case 'pendientes_pothala':
      return (
        <svg viewBox="0 0 48 48" className={`${className} drop-shadow`}>
          {/* Left Potara */}
          <circle cx="16" cy="11" r="3" fill="#facc15" stroke="#854d0e" strokeWidth="1.2" />
          <path d="M16 14v7" stroke="#facc15" strokeWidth="2.2" />
          <circle cx="16" cy="27.5" r="7" fill="#10b981" stroke="#065f46" strokeWidth="1.4" />
          <circle cx="13.8" cy="25" r="2.2" fill="#a7f3d0" opacity="0.85" />
          {/* Right Potara */}
          <circle cx="32" cy="13" r="3" fill="#facc15" stroke="#854d0e" strokeWidth="1.2" />
          <path d="M32 16v7" stroke="#facc15" strokeWidth="2.2" />
          <circle cx="32" cy="29.5" r="7" fill="#f59e0b" stroke="#78350f" strokeWidth="1.4" />
          <circle cx="29.8" cy="27" r="2.2" fill="#fef08a" opacity="0.85" />
        </svg>
      );

    // --- CONSUMABLES ---
    case 'senzu':
      return (
        <svg viewBox="0 0 48 48" className={`${className} drop-shadow`}>
          <ellipse cx="19" cy="27" rx="9" ry="7" transform="rotate(-22 19 27)" fill="#16a34a" stroke="#14532d" strokeWidth="1.6" />
          <ellipse cx="30" cy="23" rx="9" ry="7" transform="rotate(18 30 23)" fill="#22c55e" stroke="#14532d" strokeWidth="1.6" />
          <ellipse cx="16.5" cy="24.5" rx="3.2" ry="1.8" transform="rotate(-22 16.5 24.5)" fill="#bbf7d0" opacity="0.85" />
          <ellipse cx="28" cy="20.5" rx="3.2" ry="1.8" transform="rotate(18 28 20.5)" fill="#dcfce7" opacity="0.85" />
          <path d="M24 18c1-5 5-8 9-7-2 4-5 7-9 7z" fill="#4ade80" stroke="#166534" strokeWidth="1.2" />
        </svg>
      );

    case 'capsula_ki':
      return (
        <svg viewBox="0 0 48 48" className={`${className} drop-shadow`}>
          <g transform="rotate(-32 24 24)">
            <rect x="16" y="7" width="16" height="34" rx="8" fill="#f8fafc" stroke="#334155" strokeWidth="1.8" />
            <path d="M16 15a8 8 0 0 1 16 0v9H16v-9z" fill="#0ea5e9" stroke="#0369a1" strokeWidth="1.3" />
            <rect x="15.5" y="22.5" width="17" height="3.2" rx="1" fill="#475569" />
            <circle cx="24" cy="31" r="3" fill="#e2e8f0" stroke="#64748b" strokeWidth="1" />
            <path d="M19.5 13v6" stroke="#bae6fd" strokeWidth="2" strokeLinecap="round" opacity="0.8" />
          </g>
        </svg>
      );

    // --- MATERIALS & KEY ITEMS ---
    case 'piedra_mejora':
      return (
        <svg viewBox="0 0 48 48" className={`${className} drop-shadow`}>
          <path d="M24 6l13 13-13 23L11 19 24 6z" fill="#06b6d4" stroke="#164e63" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M24 6l6 13-6 23-6-23 6-13z" fill="#67e8f9" opacity="0.8" />
          <path d="M11 19h26" stroke="#cffafe" strokeWidth="1.4" />
        </svg>
      );

    case 'esfera_fragmento':
      return (
        <svg viewBox="0 0 48 48" className={`${className} drop-shadow`}>
          <circle cx="24" cy="24" r="15" fill="#f59e0b" stroke="#92400e" strokeWidth="1.6" />
          <circle cx="19" cy="18" r="4.5" fill="#fef08a" opacity="0.7" />
          <path d="M24 17l2.1 5.2 5.6.4-4.3 3.6 1.4 5.5L24 28.6l-4.8 3.1 1.4-5.5-4.3-3.6 5.6-.4z" fill="#dc2626" />
        </svg>
      );

    case 'llave_excursion':
      return (
        <svg viewBox="0 0 48 48" className={`${className} drop-shadow`}>
          <g transform="rotate(-35 24 24)">
            <circle cx="16" cy="24" r="8" fill="#facc15" stroke="#854d0e" strokeWidth="1.6" />
            <circle cx="16" cy="24" r="3.6" fill="#38bdf8" stroke="#0c4a6e" strokeWidth="1" />
            <rect x="23" y="21.5" width="18" height="5" rx="2" fill="#facc15" stroke="#854d0e" strokeWidth="1.4" />
            <rect x="33" y="26" width="3.5" height="6" rx="1" fill="#eab308" stroke="#854d0e" strokeWidth="1.1" />
            <rect x="37.5" y="26" width="3.5" height="4.5" rx="1" fill="#eab308" stroke="#854d0e" strokeWidth="1.1" />
          </g>
        </svg>
      );

    case 'llave_raid_futuro':
      return (
        <svg viewBox="0 0 48 48" className={`${className} drop-shadow`}>
          <g transform="rotate(-38 24 24)">
            <polygon points="15,13 22,19 22,29 15,35 8,29 8,19" fill="#f59e0b" stroke="#78350f" strokeWidth="1.6" />
            <circle cx="15" cy="24" r="4.5" fill="#0ea5e9" stroke="#e0f2fe" strokeWidth="1.3" />
            <rect x="21" y="21" width="21" height="6" rx="2" fill="#fbbf24" stroke="#78350f" strokeWidth="1.4" />
            <path d="M29 27v7h3.5v-4h3v5h3.5v-8z" fill="#38bdf8" stroke="#0c4a6e" strokeWidth="1.1" strokeLinejoin="round" />
            <path d="M24 24h14" stroke="#fef08a" strokeWidth="1.4" strokeLinecap="round" />
          </g>
        </svg>
      );

    case 'esencia_hakai':
      return (
        <svg viewBox="0 0 48 48" className={`${className} drop-shadow`}>
          <circle cx="24" cy="24" r="16" fill="#701a75" opacity="0.45" />
          <path d="M24 5c5 8 13 13 13 23a13 13 0 1 1-26 0c0-6 4-11 7-15 0 4 3 5 6-8z" fill="#d946ef" stroke="#4a044e" strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="24" cy="28" r="6.5" fill="#1e1b4b" stroke="#f0abfc" strokeWidth="1.8" />
          <circle cx="24" cy="28" r="2.8" fill="#fdf4ff" />
        </svg>
      );

    case 'pluma_celestial':
      return (
        <svg viewBox="0 0 48 48" className={`${className} drop-shadow`}>
          <g transform="rotate(28 24 24)">
            <path d="M24 6c9 7 10 19 2 30l-2 6-2-6C14 25 15 13 24 6z" fill="#fef9c3" stroke="#ca8a04" strokeWidth="1.5" strokeLinejoin="round" />
            <path d="M24 9v31" stroke="#38bdf8" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M24 16l6-3M24 22l7-2M24 28l5-1M24 16l-6-3M24 22l-7-2M24 28l-5-1" stroke="#fde047" strokeWidth="1.2" strokeLinecap="round" />
          </g>
        </svg>
      );

    case 'armadura_dios_destruccion':
      return (
        <svg viewBox="0 0 48 48" className={`${className} drop-shadow`}>
          <path d="M10 14l7-5h14l7 5 4 7-7 3-2-5v19H15V19l-2 5-7-3 4-7z" fill="#4c1d95" stroke="#2e1065" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M15 20h18v16H15z" fill="#e879f9" opacity="0.28" />
          <path d="M15 16l9 5 9-5" fill="none" stroke="#facc15" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="24" cy="27" r="4.5" fill="#facc15" stroke="#78350f" strokeWidth="1.3" />
          <path d="M19 36h10v4H19z" fill="#0ea5e9" stroke="#0c4a6e" strokeWidth="1.2" />
        </svg>
      );

    case 'halo_angelical_celestial':
      return (
        <svg viewBox="0 0 48 48" className={`${className} drop-shadow`}>
          <ellipse cx="24" cy="18" rx="15" ry="6.5" fill="none" stroke="#fef08a" strokeWidth="4.2" />
          <ellipse cx="24" cy="18" rx="15" ry="6.5" fill="none" stroke="#38bdf8" strokeWidth="1.6" />
          <path d="M24 26l4 7-4 9-4-9 4-7z" fill="#e0f2fe" stroke="#0284c7" strokeWidth="1.4" strokeLinejoin="round" />
          <circle cx="24" cy="18" r="2.5" fill="#ffffff" />
          <path d="M9 32c5-2 9 1 11 5M39 32c-5-2-9 1-11 5" fill="none" stroke="#fef9c3" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );

    case 'grebas_angelicales':
      return (
        <svg viewBox="0 0 48 48" className={`${className} drop-shadow`}>
          <path d="M11 11h10l1 21 5 4v5H9v-6l2-2V11z" fill="#fef9c3" stroke="#ca8a04" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M27 11h10l1 21 5 4v5H25v-6l2-2V11z" fill="#fef08a" stroke="#ca8a04" strokeWidth="1.5" strokeLinejoin="round" />
          <rect x="11" y="13" width="10" height="4" fill="#38bdf8" />
          <rect x="27" y="13" width="10" height="4" fill="#38bdf8" />
          <path d="M9 36h18M25 36h18" stroke="#0284c7" strokeWidth="1.6" />
        </svg>
      );

    case 'esencia_ki':
      return (
        <svg viewBox="0 0 48 48" className={`${className} drop-shadow`}>
          <path d="M24 7c6 7 12 13 12 22a12 12 0 1 1-24 0c0-6 4-10 7-15 0 4 2 5 5-7z" fill="#0ea5e9" stroke="#0c4a6e" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M24 19c4 4 7 8 7 12a7 7 0 1 1-14 0c0-4 3-7 7-12z" fill="#bae6fd" />
        </svg>
      );

    case 'aleacion_galactica':
      return (
        <svg viewBox="0 0 48 48" className={`${className} drop-shadow`}>
          <path d="M24 6l15 9v18l-15 9-15-9V15l15-9z" fill="#475569" stroke="#0f172a" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M24 11l10 6v14l-10 6-10-6V17l10-6z" fill="#38bdf8" stroke="#facc15" strokeWidth="1.5" />
          <path d="M24 17l5 7-5 7-5-7 5-7z" fill="#e0f2fe" />
        </svg>
      );

    case 'fragmento_estelar':
      return (
        <svg viewBox="0 0 48 48" className={`${className} drop-shadow`}>
          <path d="M24 5l4.5 14.5L43 24l-14.5 4.5L24 43l-4.5-14.5L5 24l14.5-4.5L24 5z" fill="#facc15" stroke="#854d0e" strokeWidth="1.5" strokeLinejoin="round" />
          <circle cx="24" cy="24" r="4.5" fill="#ffffff" />
        </svg>
      );

    case 'nucleo_supremo':
      return (
        <svg viewBox="0 0 48 48" className={`${className} drop-shadow`}>
          <ellipse cx="24" cy="24" rx="18" ry="6.5" transform="rotate(-28 24 24)" fill="none" stroke="#facc15" strokeWidth="2.2" />
          <ellipse cx="24" cy="24" rx="18" ry="6.5" transform="rotate(28 24 24)" fill="none" stroke="#38bdf8" strokeWidth="2.2" />
          <circle cx="24" cy="24" r="8.5" fill="#7c3aed" stroke="#facc15" strokeWidth="1.8" />
          <circle cx="21.5" cy="21.5" r="2.6" fill="#fef08a" />
        </svg>
      );

    default:
      return (
        <svg viewBox="0 0 48 48" className={`${className} drop-shadow`}>
          <circle cx="24" cy="24" r="12" fill={rHex} stroke="#0f172a" strokeWidth="1.6" />
        </svg>
      );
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

  const boxShadow =
    effectiveRarity === 'angel'
      ? '0 0 18px rgba(254,240,138,0.68), 0 0 30px rgba(186,230,253,0.4), inset 0 0 16px rgba(254,249,195,0.45)'
      : effectiveRarity === 'god'
        ? '0 0 18px rgba(232,121,249,0.62), 0 0 26px rgba(56,189,248,0.32), inset 0 0 14px rgba(232,121,249,0.35)'
        : effectiveRarity === 'mitico'
          ? '0 0 16px rgba(244,63,94,0.52), inset 0 0 14px rgba(244,63,94,0.32)'
          : effectiveRarity === 'legendario'
            ? '0 0 14px rgba(245,158,11,0.45), inset 0 0 12px rgba(245,158,11,0.28)'
            : effectiveRarity !== 'comun'
              ? `0 0 12px ${rCfg.colorHex}38, inset 0 0 12px ${rCfg.colorHex}2a`
              : 'inset 0 0 10px rgba(148,163,184,0.14)';

  const background =
    effectiveRarity === 'angel'
      ? 'radial-gradient(circle at 50% 25%, rgba(254,249,195,0.55), rgba(56,189,248,0.28) 50%, rgba(15,23,42,0.92) 86%)'
      : effectiveRarity === 'god'
        ? 'radial-gradient(circle at 30% 22%, rgba(232,121,249,0.48), rgba(76,29,149,0.42) 52%, rgba(2,6,23,0.95) 86%)'
        : effectiveRarity === 'mitico'
          ? 'radial-gradient(circle at 30% 22%, rgba(244,63,94,0.42), rgba(127,29,29,0.35) 55%, rgba(2,6,23,0.95) 86%)'
          : `radial-gradient(circle at 30% 22%, ${rCfg.colorHex}36, rgba(2,6,23,0.94) 76%)`;

  return (
    <div
      className={`relative flex shrink-0 items-center justify-center border-2 transition-transform ${sz.box} ${rCfg.borderClass} ${rCfg.bgClass} ${
        effectiveRarity === 'angel' ? 'ring-1 ring-yellow-100/80' : effectiveRarity === 'god' ? 'ring-1 ring-cyan-300/60' : effectiveRarity === 'mitico' ? 'ring-1 ring-rose-500/50' : ''
      }`}
      style={{
        boxShadow,
        background,
      }}
    >
      {(effectiveRarity === 'god' || effectiveRarity === 'angel') && (
        <span
          className={`pointer-events-none absolute inset-0 rounded-[inherit] animate-pulse ${
            effectiveRarity === 'angel'
              ? 'bg-gradient-to-tr from-transparent via-yellow-100/25 to-sky-200/20'
              : 'bg-gradient-to-tr from-transparent via-fuchsia-400/20 to-cyan-300/15'
          }`}
        />
      )}
      <ItemArtwork itemId={itemId} rarity={effectiveRarity} className={`relative ${sz.art}`} />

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
