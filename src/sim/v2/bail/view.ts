// The courthouse as the player sees it. Which line is the mistake, and how long a man would last, never leave the sim: only his face and
// what he says do.
import type { Mood } from '../../face';
import { fmtDate } from '../../calendar';
import { holder } from '../desks';
import { mine, offers, yearOf, type Ctx, type Z } from '../kit';
import { whoCould } from '../room';
import { LENDERS } from './data/lenders';
import { NATURES_B, WORDS_B } from './data/natures';
import { bailOf, nightOn } from './kit';
import { lendersNow, mayRun, runWord, watched } from './bonds';
import { ways } from './night';

const FACE = (nature: string, hold: number): Mood => (hold > 66 ? 'calm' : nature === 'proud' ? 'hard' : nature === 'dealing' ? 'wary' : hold < 34 ? 'uneasy' : 'wary');
export function nightView(c: Ctx) {
  const { w } = c, n = nightOn(w); if (!n) return null; const o = mine(w), ear = !!o && !!holder(w, o, 'ear'), help = n.stage === 'night' ? whoCould(c, 'bench', n.hood).filter((x) => !n.log.includes(`f:${x.key}`)) : [];
  const order = { home: 0, held: 1, talked: 2 }, ms = n.stage === 'dawn' ? [...n.men].sort((a, z) => order[a.end!.k] - order[z.end!.k]) : n.men;
  return {
    id: n.id, stage: n.stage, why: n.why, title: n.title, year: yearOf(w.day), hood: w.hoods[n.hood].name, left: n.left, of: n.of, first: n.first, cross: n.cross, warrant: n.warrant, dirty: n.why === 'charge' && !!n.dirty,
    inRoom: [...n.men.map((m) => m.id), ...bailOf(w).lenders.map((l) => l.id), n.judge, ...help.map((x) => x.who)], judge: n.judge !== undefined ? { id: n.judge } : undefined, lawyer: !!o && !!holder(w, o, 'fix') ? { id: holder(w, o!, 'fix')!.id } : undefined,
    men: ms.map((m) => ({ id: m.id, sum: m.sum, knows: m.knows, says: m.says, nature: ear ? NATURES_B.get(m.nature).name : undefined, mood: (m.end ? (m.end.k === 'home' ? 'warm' : m.end.k === 'talked' ? 'grief' : 'hard') : FACE(m.nature, m.hold)) as Mood, sheet: m.sheet, tried: m.tried, word: m.word ? { t: m.word.t, right: m.word.right } : undefined,
      out: m.out ? { how: m.out.how, by: m.out.by, on: m.out.on } : undefined, end: m.end,
      ways: m.out || n.stage !== 'night' ? [] : ways(c, m).map((x) => ({ id: x.l.id, kind: x.k.name, tip: x.k.tip, fee: x.fee, wont: x.wont, on: x.on })) })),
    words: WORDS_B.all.map((x) => ({ key: x.key, label: x.label, hint: x.hint })), help,
  };
}
const HOW = { raid: 'After a raid', charge: 'Until the trial' } as const;
/** The bonds, on the page about the law. */
export function bailView(z: Z) {
  const { w } = z, b = w.v2?.bail; if (!b || (!b.nights && !b.bonds.length)) { const acts = offers(z, 0, 'bd.buy'); return acts.length ? { bonds: [], paper: [], lenders: [], past: [], nights: 0, acts, log: [] } : null; }
  return {
    bonds: b.bonds.filter((x) => x.theirs === undefined).map((x) => ({ id: x.id, who: x.who, by: x.by, sum: x.sum, on: x.on.t, key: x.on.key, due: fmtDate(x.due), days: Math.max(0, x.due - w.day), why: HOW[x.why], sold: x.held !== undefined ? w.outfits[x.held]?.name : undefined, ran: x.ran !== undefined, word: watched(w, x) ? 'Somebody\'s on his sofa' : runWord(mayRun(w, x)), risk: Math.round(mayRun(w, x) * 250), acts: offers(z, x.id, 'bd.watch') })),
    paper: b.bonds.filter((x) => x.theirs !== undefined).map((x) => ({ id: x.id, who: x.who, of: undefined, outfit: w.outfits[x.theirs!].name, due: fmtDate(x.due), acts: offers(z, x.id, 'bd.call', 'bd.tear') })),
    lenders: (b.lenders.length ? lendersNow(z.c) : []).map((l) => { const k = LENDERS.get(l.kind); return { id: l.id, kind: k.name, tip: k.tip, like: Math.round(l.like), kept: l.kept, ran: l.ran, fee: Math.round(k.fee * 100) }; }),
    past: [...b.past].reverse().slice(0, 5).map((p) => ({ ...p, y: yearOf(p.d) })), nights: b.nights, acts: offers(z, 0, 'bd.buy'), log: b.log.slice(-6).reverse().map((l) => ({ t: l.t })),
  };
}
