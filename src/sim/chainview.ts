// The chain as the player sees it (chain.ts, hands.ts): the man his orders go through, who could put his name to something, whom he
// could name himself, and the orders the law is asking about, as far as he has heard. Never who is talking, unless it has come out.
import type { Person, World } from './types';
import type { PersonRef } from './viewtypes';
import { fmtMonth } from './calendar';
import { believed, live } from './chain';
import { couldCarry, gives, handOf, muddle, needOfHand } from './hands';
import { namesUp, pathOf, TONGUE, tongueOf, whatHeKnows, workList, worthNow } from './knows';
import { him, nm } from './text';
import { ctxOf, has, isAlive, isAway, isInside, loyalty, masked, P } from './world';

export interface ChainRow { ref: PersonRef; n: number; list: string; word: string; bad: boolean; note?: string }
export interface ChainView {
  rank: boolean;                       // he gives orders, so he can keep a right hand
  hand?: { ref: PersonRef; since: string; muddle: number };
  want?: string;
  could: { ref: PersonRef; note: string }[];
  carrying?: PersonRef;                // the player is this man's right hand
  names: ChainRow[];                   // who could name the player
  you: { ref: PersonRef; list: string }[];   // whom the player could name
  trails: { what: string; path: { ref: PersonRef; you: boolean; spoke: boolean }[]; line: string; over: boolean }[];
  carries: { ref: PersonRef; what: string; until: string; pay: number; missed: number }[];
}

/** What a man choosing a right hand can see for himself. */
function noteOn(w: World, pl: Person, p: Person): string {
  const lo = loyalty(w, p.id, pl.id), shows = (t: string) => has(p, t) && !masked(p, t);
  const out = [lo > 45 ? 'would go a long way for you' : lo > 20 ? 'likes you well enough' : lo > 0 ? 'hard to read' : 'no great friend of yours'];
  if (shows('standup') || shows('oldschool')) out.push('keeps his mouth shut'.replace('his', p.sex === 'm' ? 'his' : 'her'));
  else if (shows('drinker')) out.push('talks when there is drink');
  else if (shows('greedy')) out.push('has a price');
  if (muddle(p) >= 0.09) out.push('mixes up addresses');
  else if (muddle(p) <= 0.03) out.push('gets a message right');
  if (believed(p) < 0.68) out.push('nobody would miss ' + him(p));
  return out.join(', ');
}

export function chainView(w: World, ref: (p: Person) => PersonRef): ChainView {
  const c = ctxOf(w), pl = w.people[w.player.charId], v: ChainView = { rank: false, could: [], names: [], you: [], trails: [], carries: [] };
  if (!pl || pl.outfitId === null) return v;
  v.rank = gives(pl);
  const h = handOf(w, pl);
  if (h) v.hand = { ref: ref(h), since: fmtMonth(pl.hand!.since), muddle: Math.max(1, Math.round(muddle(h) * 100)) };
  const men = Object.values(w.people).filter((p) => p.outfitId === pl.outfitId && isAlive(p));
  if (v.rank) {
    v.could = men.filter((p) => couldCarry(w, pl, p) && p.id !== h?.id).sort((a, b) => loyalty(w, b.id, pl.id) - loyalty(w, a.id, pl.id)).slice(0, 8).map((p) => ({ ref: ref(p), note: noteOn(w, pl, p) }));
    if (!h) v.want = needOfHand(w, pl) >= 9 ? 'There is enough heat about that a careful man would want one.' : 'Things are quiet enough to do without one.';
  }
  const over = men.find((p) => p.hand?.who === pl.id && handOf(w, p)?.id === pl.id);
  if (over) v.carrying = ref(over);
  const below = new Map<number, number>(), up = new Map<number, string[]>();
  for (const x of w.work ?? []) {
    if (!x.via?.length || worthNow(w, x) <= 0) continue;
    const path = pathOf(x), i = path.indexOf(pl.id);
    if (i < 0) continue;
    if (i > 0 && isAlive(P(w, path[i - 1]))) below.set(path[i - 1], (below.get(path[i - 1]) ?? 0) + 1);
    const n = namesUp(x, pl.id);
    if (n !== undefined && isAlive(P(w, n))) up.set(n, [...(up.get(n) ?? []), x.what]);
  }
  for (const [id, n] of below) {
    const p = w.people[id], t = tongueOf(c, p), xs = whatHeKnows(w, p, pl.id).filter((x) => namesUp(x, id) === pl.id);
    v.names.push({ ref: ref(p), n, list: xs.length ? workList(xs, 3) : 'something he has already told'.replace('he', p.sex === 'm' ? 'he' : 'she'), word: TONGUE[t].replace('himself', p.sex === 'm' ? 'himself' : 'herself'), bad: t === 'talks', note: isAway(w, p) ? `in ${p.away!.where ?? 'the country'}` : isInside(w, p) ? 'locked up' : undefined });
  }
  v.names.sort((a, b) => Number(b.bad) - Number(a.bad) || b.n - a.n);
  for (const [id, xs] of up) v.you.push({ ref: ref(w.people[id]), list: workList(xs.map((what) => ({ what }) as never), 3) });
  for (const inv of w.cases ?? []) {
    const t = inv.trail;
    if (!t || inv.phase === 'closed' || !t.path.includes(pl.id) || !(t.heard?.includes(pl.id) || t.pushed || !w.player.fog)) continue;
    const i = t.path.indexOf(pl.id), spoke = (id: number) => (w.informants ?? []).some((x) => x.person === id && (x.burned !== undefined || !w.player.fog) && t.path.indexOf(id) <= t.at);
    // he knows the men he spoke to and the man who spoke to him, and the one who did it
    const seen = t.path.filter((id, k) => Math.abs(k - i) <= 1 || k < i);
    v.trails.push({
      what: t.what, over: !live(t), path: seen.map((id) => ({ ref: ref(w.people[id]), you: id === pl.id, spoke: spoke(id) })),
      line: t.how === 'cut' ? 'It stops short of you. They have run out of people to ask.' : t.how === 'cold' ? 'They have stopped asking.' : t.how === 'top' ? 'They have been told whose word it was.' : `They are asking whose word it was. Somebody on the way up has started to answer${i > 0 ? `, and only ${nm(w.people[t.path[i - 1]])} could give them you` : ''}.`,
    });
  }
  for (const k of w.carries ?? []) if (k.by === pl.id && isAlive(P(w, k.who))) v.carries.push({ ref: ref(w.people[k.who]), what: k.what, until: fmtMonth(k.until), pay: k.pay, missed: k.missed });
  return v;
}
