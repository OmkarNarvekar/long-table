// A big day as the player sees it: the jobs and how far each has got, who's standing where, and about how much each of them would do.
import { cap, me, P, type Ctx } from '../kit';
import { yearOf } from '../../calendar';
import { shopAt } from '../honest/state';
import { can, CHECK, dayOn, DOOR, finished, here, jobsOf, REST, snagView, spoils, upTo } from './day';

const WEARY = ['Fresh', 'Fresh', 'Fresh', 'Warm', 'Tired', 'Tired', 'Very tired', 'Very tired', 'Asleep on his feet'];
/** The sums are done in dozens or so. People count in ones. */
const TEN = 10;
export function bigDayView(c: Ctx) {
  const { w } = c, d = dayOn(w); if (!d) return null; const s = shopAt(w, d.shop); if (!s) return null; const jobs = jobsOf(w, d), left = d.hours - d.hour;
  const stations = jobs.map((j, i) => ({ key: j.key, label: j.label, line: j.line, by: j.by, fine: !!j.fine, need: d.need[i] * TEN, done: Math.min(d.need[i], d.done[i]) * TEN, top: Math.max(d.done[i], upTo(d, i)) * TEN }));
  const team = d.team.filter((m) => P(w, m.id)).map((m) => { const p = P(w, m.id)!, t = Math.min(8, Math.round(m.tired)); return { id: m.id, you: m.id === me(w).id, first: p.first, at: m.at, here: here(d, m), back: m.away !== undefined && m.away > d.hour ? (m.away >= d.hours ? 'Gone for the day' : m.away - d.hour === 1 ? 'Back in an hour' : `Back in ${m.away - d.hour} hours`) : '', helper: !!m.helper, run: m.run, tired: Math.round(m.tired * 10) / 10, word: t === 8 && p.sex === 'f' ? 'Asleep on her feet' : WEARY[t], can: Object.fromEntries(jobs.map((j) => [j.key, Math.round(can(w, d, m, j) * TEN)])), spoils: Math.round(spoils(w, d, m) * 100) / 100 }; });
  const goes = jobs.map((j, i) => Math.min(d.need[i], upTo(d, i), d.done[i] + team.filter((m) => m.here && m.at === j.key).reduce((a, m) => a + m.can[j.key] / TEN, 0)) * TEN);
  return {
    shop: cap(s.name), what: d.what, line: d.line, year: yearOf(w.day), who: d.who, pay: d.pay, hour: d.hour, hours: d.hours, left, hurry: !!d.hurry, flaws: d.flaws, mood: Math.round(d.mood),
    came: d.hour === 0 ? d.team.filter((m) => m.helper).map((m) => P(w, m.id)!.first) : [], moodWord: d.mood > 72 ? 'They\'re enjoying it' : d.mood > 45 ? 'They\'re waiting' : d.mood > 24 ? 'They\'re looking at the clock' : 'They\'re leaving', places: { door: DOOR, check: CHECK, rest: REST }, stations: stations.map((x, i) => ({ ...x, next: goes[i] })), team,
    snag: snagView(c, d), more: d.more === 'asked' ? { pay: Math.round(d.pay * 0.45 / 5) * 5 } : undefined, log: d.log.slice(-4), end: d.end, all: finished(d),
  };
}
