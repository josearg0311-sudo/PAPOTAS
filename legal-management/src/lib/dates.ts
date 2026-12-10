// Fechas, feriados del Perú y cómputo de plazos.

export const pad = (n: number) => String(n).padStart(2, '0');

export function toISODate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function parseISODate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function today(): string {
  return toISODate(new Date());
}

/** Suma meses conservando el día; si el mes es más corto, usa su último día. */
export function addMonths(iso: string, n: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const total = y * 12 + (m - 1) + n;
  const ny = Math.floor(total / 12);
  const nm = total % 12;
  const last = new Date(ny, nm + 1, 0).getDate();
  return `${ny}-${pad(nm + 1)}-${pad(Math.min(d, last))}`;
}

export function addDays(iso: string, n: number): string {
  const d = parseISODate(iso);
  d.setDate(d.getDate() + n);
  return toISODate(d);
}

export function diffDays(fromIso: string, toIso: string): number {
  return Math.round((parseISODate(toIso).getTime() - parseISODate(fromIso).getTime()) / 86400000);
}

/** Domingo de Pascua (algoritmo anónimo gregoriano). */
function easter(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

const holidayCache = new Map<number, Map<string, string>>();

/** Feriados nacionales del Perú (Ley 31788 y modificatorias). */
export function peruHolidays(year: number): Map<string, string> {
  const cached = holidayCache.get(year);
  if (cached) return cached;
  const map = new Map<string, string>();
  const fixed: [number, number, string, number?][] = [
    [1, 1, 'Año Nuevo'],
    [5, 1, 'Día del Trabajo'],
    [6, 7, 'Batalla de Arica y Día de la Bandera', 2022],
    [6, 29, 'San Pedro y San Pablo'],
    [7, 23, 'Día de la Fuerza Aérea del Perú', 2024],
    [7, 28, 'Fiestas Patrias'],
    [7, 29, 'Fiestas Patrias'],
    [8, 6, 'Batalla de Junín', 2022],
    [8, 30, 'Santa Rosa de Lima'],
    [10, 8, 'Combate de Angamos'],
    [11, 1, 'Día de Todos los Santos'],
    [12, 8, 'Inmaculada Concepción'],
    [12, 9, 'Batalla de Ayacucho', 2022],
    [12, 25, 'Navidad'],
  ];
  for (const [m, d, name, since] of fixed) {
    if (!since || year >= since) map.set(`${year}-${pad(m)}-${pad(d)}`, name);
  }
  const e = easter(year);
  const thu = new Date(e);
  thu.setDate(e.getDate() - 3);
  const fri = new Date(e);
  fri.setDate(e.getDate() - 2);
  map.set(toISODate(thu), 'Jueves Santo');
  map.set(toISODate(fri), 'Viernes Santo');
  holidayCache.set(year, map);
  return map;
}

export function holidayName(iso: string, extra: string[] = []): string | null {
  if (extra.includes(iso)) return 'Día inhábil (configurado)';
  return peruHolidays(Number(iso.slice(0, 4))).get(iso) ?? null;
}

export function isBusinessDay(iso: string, extra: string[] = []): boolean {
  const dow = parseISODate(iso).getDay();
  if (dow === 0 || dow === 6) return false;
  return !holidayName(iso, extra);
}

export function nextBusinessDay(iso: string, extra: string[] = []): string {
  let d = iso;
  let guard = 0;
  while (!isBusinessDay(d, extra) && guard++ < 60) d = addDays(d, 1);
  return d;
}

export type ComputeMode = 'habiles' | 'calendario';

/**
 * Vencimiento de un plazo: se cuenta desde el día siguiente a la notificación.
 * - Hábiles: solo cuentan días hábiles (sin fines de semana, feriados ni días inhábiles configurados).
 * - Calendario: días naturales; si vence en día inhábil se traslada al siguiente hábil.
 */
export function computeDueDate(startIso: string, days: number, mode: ComputeMode, extra: string[] = []): string {
  if (!startIso || !Number.isFinite(days) || days <= 0) return startIso;
  if (mode === 'calendario') return nextBusinessDay(addDays(startIso, days), extra);
  let d = startIso;
  let count = 0;
  let guard = 0;
  while (count < days && guard++ < 5000) {
    d = addDays(d, 1);
    if (isBusinessDay(d, extra)) count++;
  }
  return d;
}

/** Días hábiles restantes (negativo si venció). */
export function businessDaysUntil(dueIso: string, extra: string[] = [], from = today()): number {
  if (dueIso === from) return 0;
  const sign = dueIso > from ? 1 : -1;
  let d = from;
  let n = 0;
  let guard = 0;
  while (d !== dueIso && guard++ < 5000) {
    d = addDays(d, sign);
    if (isBusinessDay(d, extra) || d === dueIso) n += sign;
  }
  return n;
}

const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MONTHS_SHORT = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

export const monthName = (m: number) => MONTHS[m];

export function fmtDate(iso?: string | null, opts: { long?: boolean; weekday?: boolean } = {}): string {
  if (!iso) return '—';
  const d = parseISODate(iso.slice(0, 10));
  if (Number.isNaN(d.getTime())) return '—';
  if (opts.long) {
    return `${opts.weekday ? DAYS[d.getDay()] + ' ' : ''}${d.getDate()} de ${MONTHS[d.getMonth()]} de ${d.getFullYear()}`;
  }
  return `${pad(d.getDate())} ${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}`;
}

export function fmtDateTime(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return `${pad(d.getDate())} ${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}, ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function relativeTime(iso?: string | null): string {
  if (!iso) return 'nunca';
  const s = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 10) return 'ahora mismo';
  if (s < 60) return `hace ${s} s`;
  if (s < 3600) return `hace ${Math.floor(s / 60)} min`;
  if (s < 86400) return `hace ${Math.floor(s / 3600)} h`;
  return fmtDateTime(iso);
}
