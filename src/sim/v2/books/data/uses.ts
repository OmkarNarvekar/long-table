// What can be done with something that he has found out. Whoever did it decides what is offered: somebody who works there, the owner,
// whoever sends the goods, or nobody at all. Every one of them leaves somebody who remembers it.
import { remember } from '../../../world';
import { era, isAlive, me, nid, note, orgs, pay, type Ctx, type Person } from '../../kit';
import { Table, say, told, type Chain, type Scheme, type Told } from '../kit';
import { booksOf, jot, talk, trusts } from '../state';
import type { ClientV2, EveningV2 } from '../types';
import { MOTIVES } from './motives';

export interface Found { c: Ctx; e: EveningV2; k: ClientV2; ch: Chain; scheme: Scheme; s: Told; who?: Person }
export interface UseDef {
  key: string; whose: readonly Scheme['whose'][];
  label: string; hint: string; hard?: boolean;
  can?: (f: Found) => boolean;
  /** What comes of it: what he reads, and what he has gained or lost by it, in a few words each. */
  run(f: Found): { ends: string; gains: string[] };
}
const feels = (f: Found, who: Person | undefined, kind: Parameters<typeof remember>[3]['kind'], act: string, w: number) => { if (who && isAlive(who) && who.id !== me(f.c.w).id) remember(f.c.w, who.id, me(f.c.w).id, { kind, act, w }); };
const go = (f: Found) => { f.k.staff = f.k.staff.filter((x) => x.id !== f.who?.id); f.k.caught.push(f.scheme.key === 'ghost' ? 'ghost' : f.scheme.whose === 'staff' ? `${f.e.at}` : f.scheme.whose); };
const soft = (f: Found) => !!f.e.motive && MOTIVES.get(f.e.motive.key).soft;
const keep = (f: Found, who: Person, t: string) => { booksOf(f.c.w)!.known.push({ id: nid(f.c.w), who: who.id, t, client: f.k.name, d: f.c.w.day }); };
const fee = (f: Found, n: number, line: string) => { const v = era(f.c.w, n); pay(f.c.w, v, line); return `$${v.toLocaleString('en-US')}`; };
const buyer = (f: Found) => orgs(f.c.w, 1, 2, 3).filter((o) => o.id !== me(f.c.w).outfitId).map((o) => f.c.w.people[o.boss ?? -1]).find((b) => isAlive(b) && b.id !== f.e.outside && b.houseId !== me(f.c.w).houseId);

const DEFS: UseDef[] = [
  // ---- somebody who works there
  { key: 'tell', whose: ['staff', 'sender'], label: 'Tell the owner', hint: 'It\'s what you were paid for.', run: (f) => {
    go(f); trusts(f.k, 16); talk(f.c.w, 4); feels(f, f.who, 'slight', 'v2_books_told', soft(f) ? 16 : 10); feels(f, f.s.owner, 'esteem', 'v2_books_found', 12);
    const v = fee(f, 35, `what ${f.k.name} gave you for finding it`);
    return f.scheme.whose === 'sender' ? { ends: say('{own} read it standing up, and then put {own.his} coat on and went out without a word. {sender} doesn\'t send to anybody on that street now. A week later there was a parcel at your door, and nobody had signed for it.', f.s), gains: [`${v}, and a better word for you on the street`, 'Somebody who used to have a round, and hasn\'t'] }
      : { ends: say(soft(f) ? '{own} listened to all of it, and to the reason. {own.He} was quiet for some time. Then {own.he} sent {n} home, and asked you not to tell anybody the second part.' : '{own} didn\'t shout. {own.He} took {n}\'s coat down off the hook and held it out, open, as if it were cold outside.', f.s), gains: [`${v} from the owner, who trusts you more`, say('{n} knows who counted', f.s)] };
  } },
  { key: 'first', whose: ['staff'], label: 'Go to them first', hint: 'It stops, and it\'s paid back. The owner is told that it was a mistake in the adding.', run: (f) => {
    f.k.caught.push(f.scheme.key === 'ghost' ? 'ghost' : `${f.e.at}`); talk(f.c.w, 1); trusts(f.k, 3); feels(f, f.who, 'debt', 'v2_books_first', soft(f) ? 24 : 14); (booksOf(f.c.w)!.had[`mercy:${f.who!.id}`] = f.c.w.day);
    return { ends: say(soft(f) ? 'You told {him} what you\'d seen, and that you hadn\'t written it down yet. {He} paid back eleven dollars on the first Friday, in coins, and four on the next. You told {own} that somebody had carried a seven. {own.He} was so glad that {own.he} bought you lunch.' : '{He} asked what you wanted. You said that you wanted it to stop. {He} waited for the rest of it, and there wasn\'t any. You could see {him} trying to work out what it would cost.', f.s), gains: [say('{n} owes you more than money', f.s), 'You\'ve told a client something that wasn\'t so'] };
  } },
  { key: 'keep', whose: ['staff', 'sender', 'owner'], label: 'Say nothing, and let them know that you know', hint: 'It goes into the other book, the one that\'s only yours.', run: (f) => {
    const w = f.who!; keep(f, w, say(f.scheme.whose === 'owner' ? 'Took money out of {shop}, or put it in, and signed for it.' : f.scheme.whose === 'sender' ? 'Charged {shop} for more than was ever on the truck.' : 'Took money from {shop}, and signed for it.', f.s)); feels(f, w, 'dread', 'v2_books_kept', 14); if (f.scheme.whose !== 'owner') trusts(f.k, -6); else f.k.caught.push('owner');
    return { ends: say(f.scheme.whose === 'owner' ? 'You gave {own.him} back the box and said that you\'d never seen such a neat hand. {own.He} looked at you for a long time. "How much is it a month, what you do?" {own.he} asked. You told {own.him}. "It ought to be more," {own.he} said.' : 'You drew a small circle around the figure, in pencil, and left the page where {he}\'d find it. In the morning the circle had been rubbed out. {He} held the door for you, and has held it every time since.', f.s), gains: [say('Something about {n} that nobody else has', f.s), ...(f.scheme.whose === 'owner' ? [(f.k.fee = Math.round(f.k.fee * 1.5), 'A better fee from now on')] : ['The owner still thinks that somebody is robbing the shop'])] };
  } },
  { key: 'sell', whose: ['staff', 'sender', 'owner'], label: 'Sell it to somebody who\'d like to have it', hint: 'There\'s always one. It never stays with them.', hard: true, can: (f) => !!buyer(f), run: (f) => {
    const b = buyer(f)!, v = fee(f, f.scheme.whose === 'owner' ? 190 : 110, `a name, and what was in ${f.k.name}'s books`); f.k.trust *= 0.5; talk(f.c.w, -7); feels(f, b, 'esteem', 'v2_books_sold', 10); feels(f, f.who, 'slight', 'v2_books_sold_him', 22); if (f.scheme.whose !== 'owner') f.k.caught.push(`${f.e.at}`); (booksOf(f.c.w)!.had.sold = (booksOf(f.c.w)!.had.sold ?? 0) + 1);
    return { ends: say(`${b.first} ${b.last} took it over a plate of veal, and didn't write it down. "You must see all sorts of things," ${b.sex === 'm' ? 'he' : 'she'} said. By the end of the month {n} was doing somebody else's errands, and wouldn't look at you.`, f.s), gains: [`${v}, in an envelope`, 'Three people know that you can be bought', say('{n} knows who sold {him}', f.s)] };
  } },
  // ---- the owner
  { key: 'plain', whose: ['owner'], label: 'Tell the owner what you saw', hint: 'All of it, across the table, with the door shut.', run: (f) => {
    f.k.caught.push('owner'); talk(f.c.w, 3); trusts(f.k, 14); feels(f, f.s.owner, 'bond', 'v2_books_plain', 14);
    return { ends: say(f.scheme.key === 'collected' ? '{own} cried, a little, with {own.his} hat on. Nobody had said it aloud before. You put it in the book as window cleaning, and said so, and {own.he} laughed so much that {own.he} had to sit down.' : f.scheme.key === 'washing' ? '"Then you\'d better forget it," {own} said, and got up to see who was in the shop. Nobody was. "You\'d do that for me?" {own.he} asked. You hadn\'t said that you would.' : '{own} said that it was {own.his} own money. You said that it was, and that the tax man thought some of it was his. {own.He} thought about that. "Could you tell?" {own.he} asked. "Straight away?"', f.s), gains: ['An owner who tells you the truth now', 'A better word for you on the street'] };
  } },
  { key: 'refuse', whose: ['owner'], label: 'Give the box back', hint: 'You won\'t put your name on it. There are other clients.', run: (f) => {
    booksOf(f.c.w)!.clients = booksOf(f.c.w)!.clients.filter((x) => x !== f.k); talk(f.c.w, 7); feels(f, f.s.owner, 'slight', 'v2_books_refused', 8); jot(f.c.w, `Gave ${f.k.name} its books back.`);
    return { ends: say('You carried it back yourself, with the string still on it. {own} didn\'t ask why. By Friday the whole street knew that you\'d given up a client, and that you wouldn\'t say what for. Two of them came to see you about their books.', f.s), gains: ['One client fewer', 'A much better word for you, from people who guessed'] };
  } },
  { key: 'sign', whose: ['owner'], label: 'Sign it', hint: 'It\'s only a signature. It\'s yours, though, and it\'ll be there for a long time.', hard: true, run: (f) => {
    const v = fee(f, 90, `${f.k.name}, for a signature`); booksOf(f.c.w)!.signed.push({ d: f.c.w.day, client: f.k.name, owner: f.k.owner, n: f.e.took, false: true, how: ['signed'] }); f.k.caught.push('owner'); trusts(f.k, 10);
    return { ends: say('You wrote your name at the bottom, and the date. {own} blew on it. Then {own.he} gave you an envelope, and you didn\'t open it until you were at home, as if that were better.', f.s), gains: [`${v}`, 'Your name on something that isn\'t true'] };
  } },
  // ---- nobody
  { key: 'nobody', whose: ['nobody'], label: 'Tell the owner that nobody has touched it', hint: 'There\'s a note for every bit of it.', run: (f) => {
    trusts(f.k, 14); talk(f.c.w, 3); feels(f, f.s.owner, 'esteem', 'v2_books_found', 8);
    return { ends: say('{own} had already picked somebody. {own.He} told you who. You went through it again, week by week, until {own.he} stopped looking at the door to the back. "I\'d have done it tonight," {own.he} said. "In front of everybody."', f.s), gains: ['An owner who nearly did something, and didn\'t', 'Somebody still has a job, and doesn\'t know why'] };
  } },
];
export const USES = new Table(DEFS);
export const usesFor = (f: Found) => USES.all.filter((u) => u.whose.includes(f.scheme.whose) && (u.can?.(f) ?? true));
export { told, note };
