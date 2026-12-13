// Days are counted from 1 January 1920.
const EPOCH = Date.UTC(1920, 0, 1);
const DAY = 86400000;
export const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const WEEKDAYS = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

// the same few days are asked about thousands of times a month (mostly today): remember the last answer
let cDay = NaN, cY = 0, cM = 0, cD = 0, cWd = 0;
function fill(day: number) {
  const d = new Date(EPOCH + day * DAY);
  cDay = day; cY = d.getUTCFullYear(); cM = d.getUTCMonth(); cD = d.getUTCDate(); cWd = d.getUTCDay();
}
export function dateOf(day: number) {
  if (day !== cDay) fill(day);
  return { y: cY, m: cM, d: cD, wd: cWd };
}
export function dayOf(y: number, m = 0, d = 1): number { return Math.round((Date.UTC(y, m, d) - EPOCH) / DAY); }
let yDay = NaN, yYear = 0;
export function yearOf(day: number) {
  if (day !== yDay) { yDay = day; yYear = day === cDay ? cY : new Date(EPOCH + day * DAY).getUTCFullYear(); }
  return yYear;
}
export function fmtMonth(day: number) { const t = dateOf(day); return `${MONTHS[t.m]} ${t.y}`; }
export function fmtDate(day: number) { const t = dateOf(day); return `${MONTHS[t.m]} ${t.d}, ${t.y}`; }
export function fmtLong(day: number) { const t = dateOf(day); return `${WEEKDAYS[t.wd]}, ${MONTHS[t.m]} ${t.d}, ${t.y}`; }
export function ageAt(born: number, day: number) { return Math.floor((day - born) / 365.25); }
export const YEAR = 365.25;
/** The tables are written to 2019. One that runs "to 2019" runs to the end of the game, and on past it for a player who lets the years run on. */
export const LAST_YEAR = 2019;
export const liveIn = (to: number, year: number) => to >= LAST_YEAR || year <= to;
