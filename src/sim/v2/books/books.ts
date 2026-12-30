// The accountant: a start that belongs to nobody, the sub-director that brings what happens to somebody who keeps other people's books, and
// the month. An evening is in evening.ts, a month that's made up is in forge.ts, the firms are in firms.ts, and a family's money in names.ts.
import { FIRST } from '../../data/names';
import { Card } from '../../cards/card';
import { director, SubDirector, type Pitch, type Scene, type StandIn } from '../../director';
import { Caller, type Offer } from '../../directors/caller';
import { makePerson, pickFirst, type NewGameOpts } from '../../gen';
import { beginLife } from '../../paths';
import { He, he, him, his, nm } from '../../text';
import { addHeat } from '../../law';
import { age, bumpGen, remember } from '../../world';
import { CROOKED } from '../crooked';
import { addPay } from '../openly';
import { acts, era, free, isAlive, lim, me, mine, P, pay, raise, v2, yearOf, $, type Ctx, type Part, type World } from '../kit';
import { gameOf } from '../small';
import { DECK, SENT, wants, type BookCard } from './data/deck';
import { press, sit } from './evening';
import { asked, canLie, examiner, pressForge } from './forge';
import { clerkFor, firmsMonth, looking, month as takings, prospect, ripe, room, take, trouble, usual } from './firms';
import { counting, namesMonth } from './names';
import { aloneWithBooks, booksOf, clientOf, jot, keepsBooks, lies, rung, talk, trusts } from './state';
import type { BooksV2 } from './types';
import { booksView, eveningView, inBooks } from './view';

// ---------------------------------------------------------------- what happens

/** Something that waits for a quiet month, and is told only while he keeps to it. */
export class Visit extends Card {
  constructor(readonly key: string, readonly d: BookCard) { super(`v2_b_${key}`, { ...d, needs: ['keeps books', ...(d.needs ?? [])] }); }
  open_({ w }: Ctx): boolean { const y = yearOf(w.day), last = booksOf(w)!.had[`d:${this.key}`]; return (!this.d.years || (y >= this.d.years[0] && y <= this.d.years[1])) && (last === undefined || w.day - last > (this.d.every ?? 40) * 30.44) && this.needs.every((f) => f.holds(w)) && (this.d.when?.(w) ?? true); }
}
export const VISITS = Object.entries(DECK).map(([k, d]) => new Visit(k, d));
const LETTERS = Object.entries(SENT).map(([k, d]) => new Card(`v2_b_${k}`, d));
/** One of them, today, if the city has the people for it. */
export function visit(c: Ctx, key: string): boolean { const x = VISITS.find((q) => q.key === key), cast = x && director.office.fill(c, x); return !!x && !!cast && director.bring(c, x.id, cast, true); }

const NOT_HIS: StandIn = { takes: (c, s) => aloneWithBooks(c.w) && CROOKED.test(s.id) };
class Bookkeeper extends SubDirector {
  readonly name = 'the accountant';
  scenes(): Scene[] { return [...VISITS, ...LETTERS]; }
  standIns(): StandIn[] { return [NOT_HIS]; }
  ready({ w }: Ctx) { const b = booksOf(w); return keepsBooks(w) && free(w, me(w)) && !inBooks(w) && w.day - b!.since > 100 && w.day - (b!.had.visit ?? -99) > 60; }
  pitches(c: Ctx): Pitch[] { return VISITS.filter((x) => x.open_(c)).map((x) => ({ scene: x, weight: x.weight(c) * 2.4, matters: 0.6 })); }
  chosen({ w }: Ctx, p: Pitch) { const b = booksOf(w)!; b.had.visit = w.day; b.had[`d:${(p.scene as Visit).key}`] = w.day; }
}

// ---------------------------------------------------------------- the start, and the months

export const fresh = (w: World): BooksV2 => ({ since: w.day, who: w.player.charId, clients: [], name: 8, small: 4, clerks: [], signed: [], known: [], eye: { seen: {}, doubt: 6, reads: 0 }, run: 0, best: 0, nights: 0, had: {}, met: [], log: [] });
export function openDesk(c: Ctx, n = 3) { const { w } = c, b = v2(w).books = fresh(w), first = prospect(c, 'bakery') ?? prospect(c); if (first) take(c, first, usual(w)); if (n > 1) { const x = prospect(c, 'church'); if (x) take(c, x, Math.round(usual(w) * 0.4)); } while (b.clients.length < n) { const p = prospect(c); if (!p) break; take(c, p, usual(w)); } }
const womens = (t: string | undefined) => !!t && Object.values(FIRST).some((x) => x.f.some((q) => q.toLowerCase() === t.trim().toLowerCase()));
function start(c: Ctx, o: NewGameOpts, year?: number) {
  beginLife(c, { path: 'boat', heritage: o.heritage ?? 'italian', firstName: o.firstName, houseName: o.houseName }, year);
  const { w, rng } = c, p = me(w), f = o.firstName ? womens(o.firstName) : rng.chance(0.5); w.pending = []; p.born -= Math.round(7.4 * 365); p.role = 'accountant'; p.traits = p.traits.filter((t) => t !== 'offtheboat'); if (!p.traits.includes('collegeman')) p.traits.push('collegeman');
  if (f) { p.sex = 'f'; if (!o.firstName) p.first = pickFirst(c, p.heritage, 'f', [], p.houseId); }
  p.skills.acumen = Math.max(p.skills.acumen, 12); p.skills.discretion = Math.max(p.skills.discretion, 11); p.standing = 6; p.ambition = { kind: 'legit', since: w.day }; p.wealth = era(w, 210);
  // the ones who came over with him are his brothers and sisters, and their mother came too
  const kin = Object.values(w.people).filter((q) => isAlive(q) && q.houseId === p.houseId), mother = makePerson(c, { sex: 'f', age: Math.max(...kin.map((q) => age(w, q))) + rng.int(19, 26), heritage: p.heritage, houseId: p.houseId, last: p.last, hood: p.hood, tier: 'full', role: 'homemaker' });
  for (const q of kin) { q.mother = mother.id; mother.children.push(q.id); }
  bumpGen(w); v2(w).start = 'books'; gameOf(w).quiet = w.day + 1; /* nobody asks somebody like this to climb over a wall */ openDesk(c); raise(c, 'v2_b_begin', {}, true);
}
/** The first box with something wrong in it comes in the second week, so that nobody has to wait to find out what this is. */
function daily(c: Ctx) {
  const { w } = c, b = booksOf(w); if (!b || w.player.auto || !keepsBooks(w)) return;
  if (!b.had.first && w.day - b.since >= 9 && director.clear(w) && free(w, me(w))) { b.had.first = w.day; const k = b.clients[0]; if (k) { b.had.odd = w.day; k.odd = { scheme: 'hand', since: w.day, t: '"I\'ve never sold so much, and I couldn\'t buy a hat."' }; raise(c, 'v2_b_odd', { who: k.owner, k: k.id }, true); } }
}
/** Whoever has something to ask of an accountant this month: a box that doesn't add up, somebody with a new one, the tax man with an old page, his own
 *  family, a bigger one, or a client with too much money. */
function asking(c: Ctx): Offer[] {
  const { w, rng } = c, b = booksOf(w), p = me(w), out: Offer[] = []; if (!b || !keepsBooks(w) || !free(w, p) || inBooks(w)) return out;
  const odd = rng.chance(0.68) ? ripe(w) : [], all = odd.reduce((a, x) => a + x.n, 0); for (const { k, n } of odd) out.push({ kind: 'v2_b_odd', with: { who: k.owner, k: k.id }, weight: (4 * n) / all, matters: 0.8, taken: () => { b.had.odd = w.day; trouble(c, k); } });
  const box = rng.chance(looking(w) * 1.1) ? prospect(c) : undefined; if (box) out.push({ kind: 'v2_b_client', with: { ...box, who: box.owner, fee: usual(w) }, weight: 2, taken: () => { b.had.new = w.day; } });
  const roof = counting(w); if (roof && rng.chance(roof.often)) out.push({ kind: 'v2_b_short', with: { who: roof.who, n: roof.n }, weight: 2, matters: 0.9 });
  const pages = lies(w).filter((x) => x.read === undefined && w.day - x.d > 400), eye = examiner(w);
  if (eye && pages.length && w.day - (b.had.read ?? -999) > 500 && rng.chance(Math.min(0.055, pages.length * 0.0033 * (0.5 + b.eye.doubt / 30)))) { const x = rng.pick(pages); out.push({ kind: 'v2_b_read', with: { who: eye.id, n: x.n, name: x.client, year: yearOf(x.d) }, weight: 2, matters: 0.9, taken: () => { x.read = w.day; b.had.read = w.day; } }); }
  if (b.family) { const k = clientOf(w, b.family.client); if (k && b.family.boss !== p.id && w.day - (b.had.work ?? -999) > 200 && rng.chance(0.26)) out.push({ kind: 'v2_b_work', with: { who: b.family.boss, k: k.id, more: asked(c, k, true) }, taken: () => { b.had.work = w.day; } }); }
  else if (b.name >= 22 && w.day - b.since > 420 && w.day - (b.had.family ?? -9999) > 1800 && (b.had.asked ?? 0) < 3 && rng.chance(0.33)) { const top = P(w, (mine(w) ?? wants(w))?.boss); if (top && top.id !== p.id && isAlive(top)) out.push({ kind: 'v2_b_family', with: { who: top.id }, matters: 0.8, taken: () => { b.had.family = w.day; b.had.asked = (b.had.asked ?? 0) + 1; } }); }
  if (b.nights >= 3 && w.day - (b.had.false ?? b.since) > 230 && rng.chance(0.16)) { const k = rng.weighted(b.clients.filter((x) => canLie(x) && !x.odd && x.trust > 42 && x.id !== b.family?.client), (x) => x.trust); if (k) out.push({ kind: 'v2_b_false', with: { who: k.owner, k: k.id, more: asked(c, k) }, taken: () => { b.had.false = w.day; } }); }
  return out;
}
/** Not in with the visits above, which are always there to be had: these have thrown their own dice, and ask louder. */
const BOOK_CALLS = new Caller('whoever wants an accountant', { offers: asking });
function monthly(c: Ctx) {
  const { w } = c, p = me(w); let b = booksOf(w);
  // an accountant who came in by another door has a desk too, and his own family's money on it
  if (!b && p?.role === 'accountant' && !w.player.auto) { openDesk(c, 2); return; }
  if (!b) return;
  if (b.who !== p.id) { if (w.player.auto) { b.who = p.id; } else if (!b.had[`heir:${p.id}`]) { b.had[`heir:${p.id}`] = w.day; b.open = undefined; b.forge = undefined; raise(c, 'v2_b_heir', { dead: b.who }); } return; }
  if (!free(w, p)) return;
  firmsMonth(c); b = booksOf(w)!; b.eye.doubt = lim(b.eye.doubt - 0.7); if (b.had.board && !lies(w).some((x) => x.d > b!.had.board)) pay(w, era(w, 75), 'the chair with the brass plate'); else if (b.had.board) { delete b.had.board; jot(w, 'Somebody at the bank has read something. The chair has another name on it.'); }
  if (w.player.auto && !b.clerks.length && b.name > 20) hire(c);
  namesMonth(c);
}

// ---------------------------------------------------------------- what can be pressed

export function hire(c: Ctx) { const { w } = c, b = booksOf(w)!, p = clerkFor(c); p.role = 'clerk'; b.clerks.push({ id: p.id, craft: 8 + c.rng.int(0, 22) }); return p; }
const old = (w: World) => lies(w).filter((x) => x.read === undefined);
acts('bk', {
  sit: { label: 'Sit down with this box', hint: (z, t) => (clientOf(z.w, t)?.odd ? 'Something doesn\'t add up. It\'ll take the evening.' : 'Nobody has asked you to. You might find that it\'s only a bad month.'), hours: 3, tip: 'Every step of the business was written down by somebody: what was bought, what was made, what was sold, what got to the bank. Lay two figures from the same week side by side. If they don\'t agree, something happened between them.', can: (z, t) => { const k = clientOf(z.w, t); return !k ? '' : k.odd ? undefined : z.w.day - (k.last ?? k.since) < 150 ? '' : undefined; }, run: (z, t) => { sit(z.c, clientOf(z.w, t)!); return ''; } },
  drop: { label: 'Give them back their box', hint: 'You won\'t be keeping these any more.', hard: true, can: (z, t) => (booksOf(z.w)?.family?.client === t ? '' : (booksOf(z.w)?.clients.length ?? 0) < 2 ? '' : undefined), run: (z, t) => { const b = booksOf(z.w)!, k = clientOf(z.w, t)!; b.clients = b.clients.filter((x) => x !== k); remember(z.w, k.owner, z.me.id, { kind: 'slight', act: 'v2_books_refused', w: 6 }); jot(z.w, `Gave ${k.name} its books back.`); return 'You\'d kept the string.'; } },
  lunch: { label: 'Buy lunch for somebody with a shop', hint: 'You\'ll ask how business is. They\'ll tell you.', hours: 2, price: (z) => era(z.w, 6), tip: 'A new client, if you\'ve got room on the shelf and they like you.', can: (z) => (booksOf(z.w)!.clients.length >= room(z.w) ? 'There isn\'t any room on the shelf.' : z.w.day - (booksOf(z.w)!.had.lunch ?? -99) < 45 ? 'You\'ve only just had lunch.' : undefined), odds: (z) => 0.42 + booksOf(z.w)!.name / 220, run: (z) => { const { w, c } = z, b = booksOf(w)!, p = prospect(c), o = p && P(w, p.owner); b.had.lunch = w.day; if (!p || !o) return 'Everybody that you asked had eaten.'; if (!z.rng.chance(0.42 + b.name / 220)) return `${nm(o)} had the soup, and told you that there's already somebody who does the books. ${He(o)} told you how, too. You paid for the soup.`; take(c, p, usual(w)); return `${nm(o)} had the soup, and then the fish, and then told you about whoever does the books now. It took an hour and a half. ${He(o)}'s sending you the box on Monday.`; } },
  hire: { label: 'Take on a clerk', hint: 'Somebody young, who can sit still. More books, and room for two more clients on the shelf.', price: (z) => era(z.w, 30), hours: 2, tip: 'A clerk does the ordinary books, the ones that nobody has to think about, and is paid every month. They get better at it by themselves, and faster if you teach them.', can: (z) => (booksOf(z.w)!.clerks.length > rung(z.w) ? 'You haven\'t got the work for another one yet.' : undefined), run: (z) => { const p = hire(z.c); return `${nm(p)} has a very sharp pencil, and has asked where ${he(p)} should hang ${his(p)} coat. You'd never thought about it. You've been putting yours on the lamp.`; } },
  part: { label: 'Let a clerk go', hint: 'They\'ll find something.', can: (z) => (booksOf(z.w)!.clerks.length ? undefined : ''), subs: (z) => booksOf(z.w)!.clerks.map((x) => ({ key: String(x.id), label: nm(P(z.w, x.id)!) })), run: (z, _t, a) => { const b = booksOf(z.w)!, p = P(z.w, Number(a))!; b.clerks = b.clerks.filter((x) => x.id !== p.id); remember(z.w, p.id, z.me.id, { kind: 'slight', act: 'v2_books_wrong', w: 8 }); return `You gave ${him(p)} a letter to show to people. It was a good one. ${He(p)} found a mistake in it.`; } },
  lean: {
    label: 'Use what you know', hint: 'It only works once.', hard: true, tip: 'Somebody would sooner that you didn\'t say it. You can have something for it, or you can tear out the page. After either, it\'s gone.', can: (z, t) => (booksOf(z.w)?.known.some((x) => x.id === t && x.used === undefined) ? undefined : ''),
    subs: (z) => [{ key: 'money', label: `Money: ${$(era(z.w, 160))}`, hint: 'They\'ll find it somewhere.' }, { key: 'word', label: 'A good word, all over the street', hint: 'More people will hear your name.' }, ...((me(z.w).heat ?? 0) > 8 || booksOf(z.w)!.eye.doubt > 20 ? [{ key: 'quiet', label: 'Somebody to look the other way', hint: 'The tax man thinks about somebody else for a while.' }] : []), { key: 'burn', label: 'Tear it out, and tell them', hint: 'They\'d never forget it.' }],
    run: (z, t, a) => {
      const { w } = z, b = booksOf(w)!, x = b.known.find((q) => q.id === t)!, p = P(w, x.who)!; x.used = w.day; const mem = (kind: 'slight' | 'bond', act: string, n: number) => remember(w, p.id, z.me.id, { kind, act, w: n });
      if (a === 'burn') { mem('bond', 'v2_books_burned', 26); talk(w, 2); return `${nm(p)} watched it go. ${He(p)} said that ${he(p)}'d been going to do something about you, and told you what it was. You were both glad that ${he(p)} hadn't.`; }
      mem('slight', 'v2_books_held', 18); if (a === 'money') { const n = era(w, 160); pay(w, n, `${nm(p)}, for not saying something`); return `It was in small notes, and one of them had a shopping list on the back. ${nm(p)} asked if that was the end of it. You said that it was. It was the first time that you'd ever wished somebody would believe you.`; }
      if (a === 'word') { talk(w, 9); return `${nm(p)} says it to everybody now, without being asked. ${He(p)} says that there's nobody more honest in the city. ${He(p)} looks at the floor when ${he(p)} says it, and people think that it's respect.`; }
      b.eye.doubt = lim(b.eye.doubt - 34); addHeat(z.me, -18); return `A drawer was tidied, somewhere downtown. ${nm(p)} knew somebody whose sister had the key.`;
    },
  },
  right: { label: 'Put an old page right', hint: 'Go in with it yourself, and pay what it ought to have been. Nobody can ever read that one again.', hours: 2, tip: 'It takes the oldest page that isn\'t true and makes it true. It costs most of what was hidden. The tax man wonders about you less.', can: (z) => (old(z.w).length ? undefined : ''), price: (z) => Math.max(era(z.w, 10), Math.round((old(z.w)[0]?.n ?? 0) * 0.7)), run: (z) => { const b = booksOf(z.w)!, x = old(z.w)[0]; delete x.false; b.eye.doubt = lim(b.eye.doubt - 8); jot(z.w, `Put right a page from ${yearOf(x.d)}.`); return `The girl at the window had never seen anybody do it before. She had to go and ask which form. It was ${x.client}, from ${yearOf(x.d)}, and you'd forgotten how you used to write your sevens.`; } },
});

export const booksBrief = (w: World) => (keepsBooks(w) ? { on: aloneWithBooks(w), open: inBooks(w), odd: booksOf(w)!.clients.filter((k) => k.odd).length } : undefined);
export const books: Part = {
  key: 'books', wire: () => { director.hire(new Bookkeeper(), BOOK_CALLS); addPay((w) => (keepsBooks(w) ? [{ t: 'Keeping other people\'s books', n: Math.max(0, takings(w)) }] : [])); }, begin: (c, o, year) => { if ((o.path as string) !== 'books') return false; start(c, o, year); return true; }, day: daily, month: monthly, pages: { books: booksView, booksdesk: eveningView }, commands: { books: (c, arg) => (booksOf(c.w)?.open ? press(c, arg as string) : pressForge(c, arg as string)) },
  holding: inBooks,
  keep: (w) => { const b = booksOf(w); return b ? [b.who, ...b.clients.flatMap((k) => [k.owner, k.sender, ...k.staff.map((x) => x.id)]), ...b.clerks.map((x) => x.id), ...b.known.map((x) => x.who), ...(b.family ? [b.family.boss, ...b.family.pots.map((x) => x.who)] : []), ...Object.entries(b.had).flatMap(([k, v]) => (k.startsWith('mercy:') ? [Number(k.slice(6))] : k.startsWith('wrong:') ? [v] : []))] : []; },
};
export { trouble, trusts };
