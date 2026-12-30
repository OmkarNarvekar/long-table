// The Annex: a small office of the state that has no name on the door. It hears that somebody has been noticed (the word
// `noticed`), whoever called it out and whatever it was about, and some weeks later there's a person in his kitchen. After that they may come
// back for something, a few times in a century (asks.ts).
import { director, SubDirector, type Cast, type Pitch, type Scene, type Word } from '../../director';
import { isAlive, skill } from '../../world';
import { acts, free, me, offers, P, yearOf, type Ctx, type Part, type Z } from '../kit';
import { begin } from '../scenes/kit';
import { ASKS, asksNow, mightAsk } from './asks';
import { VISIT } from './data/visit';
import { DOORS, doorsNow } from './doors';
import type { World } from '../../types';
import { LONG, LONG_STORIES } from './long';
import { quiet } from './long/kit';
import { drawerFor, WHY } from './meet';
import { annexOf, longOf, written } from './state';

/** Most people who are noticed are never told. Somebody only comes for a person who's worth the tram fare: one who has something of theirs, or was
 *  too good to be caught, or has grown big enough to matter. The rest never hear that there was a drawer. */
function worth(c: Ctx, x: Cast): boolean {
  const p = me(c.w), theirs = x.memo !== undefined ? 0.3 : x.printed || x.warned ? 0.12 : 0;
  const size = p.rank === 'boss' ? 0.3 : p.rank === 'underboss' || p.rank === 'consigliere' || p.rank === 'capo' ? 0.2 : 0, wits = (skill(p, 'cunning') + skill(p, 'presence')) * 0.012;
  return c.rng.chance({ knew: 0.4, asked: 0.3, caught: 0.05 }[x.how as 'knew'] + theirs + size + wits);
}
class Annex extends SubDirector {
  readonly name = 'the Annex';
  readonly claim = 5;   // it has thrown its own dice, and asks once in some years
  scenes(): Scene[] { return [VISIT, ...ASKS, ...LONG_STORIES].flatMap((s) => s.scenes()); }
  /** What it has this month: something that they'd ask him for, or the next move of the long game (long/). Never both. */
  private now: Pitch[] = [];
  ready(c: Ctx) {
    const { w } = c, a = annexOf(w); this.now = mightAsk(c) ? asksNow(c).map((scene) => ({ scene, weight: 1, size: 0.6, matters: 0.7 })) : [];
    if (a && !this.now.length && !w.player.auto && free(w, me(w)) && quiet(w) && c.rng.chance(0.3)) this.now = LONG.flatMap((x) => x.pitches?.(c, a, longOf(w)) ?? []);
    return this.now.length > 0;
  }
  pitches(): Pitch[] { return this.now; }
  chosen(c: Ctx, p: Pitch) { const a = annexOf(c.w); if (!a) return; if (ASKS.some((s) => s === p.scene)) a.asked = c.w.day; else longOf(c.w).last = c.w.day; }
  hears(c: Ctx, word: Word): Cast | undefined {
    const { w } = c, x = word.about; if (word.what !== 'noticed' || !w.v2 || !x) return undefined;
    const how = (['caught', 'asked', 'knew'].includes(String(x.how)) ? x.how : 'asked') as 'caught' | 'asked' | 'knew', had = annexOf(w);
    if (had) { written(w, WHY[how]); return undefined; }
    if (!x.sure && !worth(c, x)) return undefined;
    const { contact } = drawerFor(c, how);
    if (!begin(c, VISIT, { ...x, how, contact }, c.rng.int(16, 34))) { w.v2.annex = undefined; return undefined; }
    return { contact };
  }
}

acts('an', {
  door: {
    label: 'Ask for a door', hint: 'They owe you one. Say which.', hours: 1, tip: 'The Annex pays in doors: a drawer that\'s mislaid, a gate that opens, a contract that nobody looked at. Each thing that you do for them is worth one, and you can save it.',
    can: (z) => { const a = annexOf(z.w); return !a || !a.owed ? '' : !isAlive(P(z.w, a.contact)) ? 'There\'s nobody at that number.' : undefined; },
    subs: (z) => doorsNow(z.w).map((d) => ({ key: d.key, label: d.label(z.c).replace(/"/g, ''), hint: d.hint })),
    run: (z, _t, a) => { const d = DOORS.find((q) => q.key === a), x = annexOf(z.w)!; if (!d) return ''; x.owed--; longOf(z.w).doors.push({ key: a, d: z.w.day }); written(z.w, 'Asked for a door, and got it.'); return d.run(z.c); },
  },
});

const STANDS = { new: 'They\'ve been to see you once', working: 'You do small things for each other', even: 'You could each ruin the other\'s week', cool: 'You showed them the door' } as const;
/** What the page about the law shows. Nothing, until somebody has sat in his kitchen. */
export function annexView(z: Z) {
  const { w } = z, a = annexOf(w), p = a && P(w, a.contact), l = a?.long; if (!a || !p || !w.v2?.scenes) return undefined;
  if (a.stands === 'new' && w.v2.scenes.open.some((r) => (r.story === VISIT.id && !r.at) || r.story === 'v2_al_back')) return undefined;
  const lines = (xs: { d: number; t: string }[], n: number) => [...xs].reverse().slice(0, n).map((x) => ({ y: yearOf(x.d), t: x.t })), b = l?.book, x = l?.inside, name = (id: number) => P(w, id)?.first ?? '';
  return {
    who: p.id, alive: isAlive(p), since: yearOf(a.since), stands: STANDS[a.stands], owed: a.owed, did: a.did, file: lines(a.file, 9), on: lines(a.on, 9), mine: b ? lines(b.lines, 9) : undefined, more: Math.max(0, a.file.length - 9),
    acts: offers(z, 0, 'an.door', ...LONG.flatMap((i) => i.shows ?? [])), whose: whose(w), knows: (l?.knows ?? []).filter((k) => isAlive(P(w, k.id))).map((k) => k.id),
    // the two rooms, as the picture has to know them. Whatever's odd in it is there before anybody says so
    rooms: { names: (l?.of ?? [w.player.charId]).slice(-3).map(name), thick: Math.min(4, 1 + Math.floor(a.file.length / 6)), hats: 1 + Math.min(3, l?.old.length ?? 0), coal: !!l?.doors.some((d) => d.key === 'contract'), lamp: a.stands !== 'cool' && w.v2.scenes.open.some((r) => r.story.startsWith('v2_al_') || r.story.startsWith('v2_a_')), cup: l?.cup ?? 'wrong', keys: Math.min(5, a.owed), book: !b ? undefined : b.moved !== undefined ? 'moved' : b.at === 'home' ? 'here' : 'out', phone: a.stands === 'cool' && !!l?.slow && !l.slow.over ? 'dead' : 'on', photo: !x ? undefined : x.so.form === 'none' ? 'turned' : x.step >= 5 ? 'gone' : x.step >= 2 ? 'grown' : 'away', cars: l?.two && l.two.until > w.day ? 2 : 0, clock: !!l?.clock, umbrella: !!l?.umbrellas || (x?.step ?? 0) >= 3, senator: l?.seat !== undefined },
  };
}
/** Which of them works for the other? It goes by who's counting. */
function whose(w: World): string {
  const a = annexOf(w)!, l = a.long, did = a.did, got = l?.doors.length ?? 0, n = (k: number, one: string) => (k === 1 ? `one ${one}` : `${k} ${one}s`);
  if (a.stands === 'cool') return 'They don\'t come any more. The drawer is where it always was.';
  if (l?.inside?.who === a.contact) return `${P(w, a.contact)?.first} has the drawer. You haven't worked out whose that makes it.`;
  if (!did && !got) return 'Nobody has asked anybody for anything yet.';
  return `You've done ${did ? n(did, 'thing') : 'nothing'} for them, and they've opened ${got ? n(got, 'door') : 'nothing'} for you. ${did > got + 1 ? 'By their file, you work for them.' : got > did ? 'By your own count, they work for you.' : 'Neither of you has ever said so out loud.'}`;
}
/** Each idea has its month, and its year. If somebody else is the head of the house now, it's their name on the drawer. */
const each = (c: Ctx, on: 'month' | 'year') => { const { w } = c, a = annexOf(w); if (!a) return; const l = longOf(w); for (const x of LONG) if (annexOf(w)) x[on]?.(c, a, l); };
function heirs(c: Ctx) {
  const { w } = c, a = annexOf(w); if (!a) return; const l = longOf(w), was = P(w, l.of[l.of.length - 1]), p = me(w); if (!was || !isAlive(p) || was.id === p.id) return;
  l.of.push(p.id); l.ask = undefined; for (const x of LONG) x.heir?.(c, a, l, was);
}
export const annex: Part = { key: 'annex', wire: () => director.hire(new Annex()), week: heirs, month: (c) => each(c, 'month'), year: (c) => each(c, 'year'), keep: (w) => { const a = w.v2?.annex; return a ? [a.contact, ...LONG.flatMap((x) => (a.long ? x.keep?.(a.long) ?? [] : []))].filter((id): id is number => id !== undefined && !!w.people[id]) : []; } };
