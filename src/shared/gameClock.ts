export type GameDayPeriod = 'madrugada' | 'manana' | 'tarde' | 'noche';

export interface GameClockState {
  epochMs: number;
  dateKey: string; // YYYY-MM-DD (daily reset boundary at 00:00 game time)
  hour: number;
  minute: number;
  second: number;
  dayOfWeek: number; // 0 = Sun ... 6 = Sat
  formattedTime: string; // HH:MM:SS
  formattedShort: string; // HH:MM
  period: GameDayPeriod;
  periodLabel: string;
  msUntilReset: number;
  resetCountdown: string;
}

export interface ScheduledEventWindow {
  id: string;
  name: string;
  description: string;
  startHour: number; // inclusive 0..23
  endHour: number; // exclusive 1..24
  daysOfWeek?: number[]; // optional filter (0=Dom..6=Sáb)
  accentColor: string;
}

// Recompensa diaria al derrotar el primer enemigo de cada día del horario del juego.
export const DAILY_MOB_CRYSTAL_REWARD = 2;

// Offset fijo del horario oficial del servidor (UTC = 0; ajustable si deseas otra zona horaria).
export const GAME_UTC_OFFSET_HOURS = 0;

// Registro central para futuros eventos por hora específica del horario del juego.
export const SCHEDULED_EVENT_WINDOWS: ScheduledEventWindow[] = [];

export function getGameClockState(nowMs = Date.now()): GameClockState {
  const offsetMs = GAME_UTC_OFFSET_HOURS * 3_600_000;
  const shifted = new Date(nowMs + offsetMs);

  const year = shifted.getUTCFullYear();
  const month = shifted.getUTCMonth() + 1;
  const day = shifted.getUTCDate();
  const hour = shifted.getUTCHours();
  const minute = shifted.getUTCMinutes();
  const second = shifted.getUTCSeconds();
  const dayOfWeek = shifted.getUTCDay();

  const dateKey = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  const formattedShort = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
  const formattedTime = `${formattedShort}:${String(second).padStart(2, '0')}`;

  let period: GameDayPeriod = 'noche';
  let periodLabel = 'Noche';
  if (hour >= 6 && hour < 12) {
    period = 'manana';
    periodLabel = 'Mañana';
  } else if (hour >= 12 && hour < 19) {
    period = 'tarde';
    periodLabel = 'Tarde';
  } else if (hour >= 0 && hour < 6) {
    period = 'madrugada';
    periodLabel = 'Madrugada';
  }

  const nextMidnightUtcMs = Date.UTC(year, month - 1, day + 1, 0, 0, 0, 0) - offsetMs;
  const msUntilReset = Math.max(0, nextMidnightUtcMs - nowMs);
  const totalSec = Math.floor(msUntilReset / 1000);
  const rh = Math.floor(totalSec / 3600);
  const rm = Math.floor((totalSec % 3600) / 60);
  const rs = totalSec % 60;
  const resetCountdown =
    rh > 0
      ? `${rh}h ${String(rm).padStart(2, '0')}m`
      : `${String(rm).padStart(2, '0')}m ${String(rs).padStart(2, '0')}s`;

  return {
    epochMs: nowMs,
    dateKey,
    hour,
    minute,
    second,
    dayOfWeek,
    formattedTime,
    formattedShort,
    period,
    periodLabel,
    msUntilReset,
    resetCountdown,
  };
}

export function getActiveScheduledEvents(
  clock: GameClockState = getGameClockState(),
): ScheduledEventWindow[] {
  return SCHEDULED_EVENT_WINDOWS.filter((ev) => {
    if (ev.daysOfWeek && !ev.daysOfWeek.includes(clock.dayOfWeek)) return false;
    if (ev.startHour <= ev.endHour) {
      return clock.hour >= ev.startHour && clock.hour < ev.endHour;
    }
    return clock.hour >= ev.startHour || clock.hour < ev.endHour;
  });
}
