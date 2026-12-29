// The umbrella, as the player sees it: who's in it, how each of them is, and what the sky looks like.
import { fmtDate, yearOf } from '../../calendar';
import { nm } from '../../text';
import { cap, mine, offers, type Z } from '../kit';
import type { Need } from '../room';
import { KEEPS, postOf } from './data/posts';
import { away, coverOf, friends, loadWord, ready, sayC, seatIn, titleOf, warmWord } from './state';
import { rivalRows } from './rivals';
import { sky, talkWord, wouldTalk } from './storm';

const NEEDS = Object.keys(KEEPS) as Need[];
export function coverView(z: Z) {
  const { w } = z, x = w.v2?.cover, fs = friends(w), acts = offers(z, 0, 'cv.meet', 'cu.page', 'cu.print', 'cu.lock', 'rv.look'); if (!x) return { state: 'none' as const, word: 'Nothing over your head', line: 'You don\'t know anybody who\'d pick up a telephone.', keeps: [], friends: [], theirs: [], signs: [], past: [], log: [], acts, storm: undefined, clouds: undefined };
  const on = NEEDS.map((k) => { const who = fs.filter((f) => postOf(f.post).keeps.includes(k)); return { key: k, label: KEEPS[k].label, tip: KEEPS[k].tip, n: who.length, up: who.some((f) => ready(w, f) && f.load < 80) }; }), torn = !!x.storm && x.storm.told > 0, bent = fs.some((f) => f.load > 80), sure = on.filter((k) => k.up).length;
  const state = !fs.length ? 'none' as const : torn ? 'torn' as const : sure < 2 || bent ? 'leaks' as const : 'dry' as const, s = x.storm, next = s && fs.find((f) => f.id === s.next), look = sky(w);
  return {
    state, word: { none: 'Nothing over your head', torn: 'Torn', leaks: 'It leaks', dry: 'Dry' }[state],
    line: { none: 'You don\'t know anybody who\'d pick up a telephone.', torn: 'Somebody has let go of it.', leaks: bent ? 'One of them is carrying too much.' : 'There are holes in it.', dry: 'There\'s somebody for most things.' }[state],
    keeps: on, friends: [...fs].sort((a, b) => b.load - a.load).map((f) => { const p = w.people[f.id], st = seatIn(w, f.seat); return {
      id: f.id, title: titleOf(w, f), tip: sayC(w, postOf(f.post).tip, p), where: st?.hoods.length ? st.hoods.map((h) => w.hoods[h].name).slice(0, 3).join(', ') : f.hood !== undefined && postOf(f.post).local ? w.hoods[f.hood].name : 'All over the city', keeps: postOf(f.post).keeps.map((k) => KEEPS[k].label),
      load: Math.round(f.load), loadWord: loadWord(f.load), warm: Math.round(f.warm), warmWord: warmWord(f.warm, p), clean: !!postOf(f.post).clean, seat: f.seat !== undefined, away: away(w, f) ? fmtDate(f.south!) : undefined, stood: f.stood,
      over: f.over !== undefined && fs.some((q) => q.id === f.over) ? { who: f.over } : undefined, did: f.did.slice(-5).reverse().map((d) => ({ y: yearOf(d.d), t: d.t })), more: Math.max(0, f.did.length - 5), acts: offers(z, f.id, 'cv.lunch', 'cv.look', 'cv.rest', 'cv.stop') }; }),
    storm: s ? { by: s.by, why: s.why, week: s.week, of: s.of + Math.floor(s.doubt / 40), told: s.told, need: 4, next: next ? { who: next.id, word: sayC(w, talkWord(wouldTalk(w, next, s)), w.people[next.id]) } : undefined, seen: s.seen, lines: [...s.lines].reverse().map((l) => ({ t: l.t, blood: l.tone === 'blood' })), acts: offers(z, 0, 'cs.dig') } : undefined,
    clouds: x.clouds ? { by: x.clouds.by, why: x.clouds.why, on: fmtDate(x.clouds.at) } : undefined, signs: fs.length ? look.signs : [], past: [...x.past].reverse().slice(0, 5).map((p) => ({ y: yearOf(p.d), stood: p.stood, fell: p.fell, broke: p.broke })),
    theirs: rivalRows(w).map(({ t, s: q, p, o }) => ({ id: p.id, title: q.title, name: nm(p), outfit: cap(o.name), load: Math.round(Math.min(100, t.load)), word: loadWord(t.load), acts: offers(z, q.id, 'rv.load') })), log: x.log.slice(-7).reverse().map((l) => ({ y: yearOf(l.d), t: l.t })), acts: offers(z, 0, 'cv.meet', 'cu.page', 'cu.print', 'cu.lock', 'rv.look'), lead: !!mine(w), had: coverOf(w).past.length,
  };
}
