// Days are counted from 1 January 1920.
const EPOCH = Date.UTC(1920, 0, 1);
const DAY = 86400000;
export const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const WEEKDAYS = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

export function dateOf(day: number) {
  const d = new Date(EPOCH + day * DAY);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate(), wd: d.getUTCDay() };
}
export function dayOf(y: number, m = 0, d = 1): number { return Math.round((Date.UTC(y, m, d) - EPOCH) / DAY); }
export function yearOf(day: number) { return dateOf(day).y; }
export function fmtMonth(day: number) { const t = dateOf(day); return `${MONTHS[t.m]} ${t.y}`; }
export function fmtDate(day: number) { const t = dateOf(day); return `${MONTHS[t.m]} ${t.d}, ${t.y}`; }
export function fmtLong(day: number) { const t = dateOf(day); return `${WEEKDAYS[t.wd]}, ${MONTHS[t.m]} ${t.d}, ${t.y}`; }
export function ageAt(born: number, day: number) { return Math.floor((day - born) / 365.25); }
export const YEAR = 365.25;
