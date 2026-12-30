// Which one are you? To most of his own people there's no difference between an ally and an informer. He can tell somebody, or nobody. If
// somebody works it out alone, there'll be a very ordinary table, and a list of dates.
import '../../../cards/family/card';
import { Bond, Esteem, Name, Slight, Standing } from '../../../cards/results';
import { addWords } from '../../../cards/say';
import type { Stage } from '../../../cards/stage';
import { Close, RING } from '../../../directors/close';
import { NotePart } from '../../../directors/parts';
import { He, he, nm } from '../../../text';
import { hatred, remember, skill, tieWord } from '../../../world';
import { acts, free, has as trait, isAlive, leads, me, mine, P, yearOf, type Ctx, type Person, type World } from '../../kit';
import { begin, Story } from '../../scenes/kit';
import { acquainted } from '../meet';
import { annexOf, longOf, written } from '../state';
import { bookOf, noted } from './book';
import { knows, knowsOf, learned, long, pitch, ranked, stands, terms, writes, type Idea } from './kit';

const boss = (w: World) => { const o = mine(w), p = o && P(w, o.boss); return p && p.id !== me(w).id && free(w, p) ? p : undefined; };
/** Whoever would notice: the one who's paid to think, and then the one that he works for, and then whoever is nearest. */
const RINGS = [(w: World) => [ranked(w, 'consigliere')], (w: World) => [ranked(w, 'underboss')], (w: World) => [boss(w)], RING.friends, RING.men, RING.mate, RING.mates];
/** The doors that have opened for him, as somebody else would have noticed them. */
const DOORS: Record<string, string> = { contract: 'Coal, for a building that has steam heat', gate: 'Somebody who walked out of a gate, and nobody knew why', drawer: 'A drawer at the precinct that got wet' };
addWords({ dates: (s) => { const l = longOf(s.w).doors.slice(-3).map((d) => `${DOORS[d.key] ?? 'Something that had been stuck, and wasn\'t'}, in ${yearOf(d.d)}.`); return l.length ? l.join(' ') : 'Somebody with a grey hat, on the same bench as you, by the ferry, four times.'; } });
const over = (s: Stage) => { const p = s.p('asker'); return !!p && p.id === mine(s.w)?.boss; };
export const WHICH = new Story('v2_al_which', {
  name: 'The Annex: which one are you?', about: 'Somebody of yours has been keeping a list of dates.',
  rests: 9, first: 'peas', cast: { asker: new Close(RINGS, { age: [21, 90], also: (p, { w }) => !knowsOf(w, p.id) || longOf(w).knows.some((k) => k.id === p.id && k.how === 'found'), never: [(p, { w }) => hatred(w, p.id, me(w).id) > 30] }) },
  later: { old: new NotePart(({ w }, x) => { const p = P(w, Number(x.asker)); return p && (trait(p, 'oldschool') || trait(p, 'proud') || trait(p, 'vindictive')) ? 'yes' : 'no'; }) },
  arranges: (c) => { acquainted(c); const l = longOf(c.w); annexOf(c.w)!.did = Math.max(3, annexOf(c.w)!.did); if (!l.doors.length) l.doors.push({ key: 'contract', d: c.w.day - 900 }, { key: 'drawer', d: c.w.day - 300 }); if (c.rng.chance(0.5)) l.book ??= { since: c.w.day - 500, lines: [], at: 'home' }; },
  chapters: {
    peas: {
      stamp: 'A TABLE', art: 'table', mood: 'tense', size: 0.8, with: ['asker'], meets: ['old'],
      title: 'Peas',
      words: [
        [over, `{asker} has sent for you, and {asker.he}'s in {asker.his} shirtsleeves, shelling peas. {asker.He} likes to do it {asker.self}. {asker.He} pushes half of the heap across the table to you. {asker.He} has got nearly to the bottom of the bag before {asker.he} says it.\n\n"{dates}" It's written on the back of a seed packet, in a column, with a question mark at the bottom. "There's a word for somebody with friends like that," {asker.he} says, "and then there's another word. From across the street they look the same." {asker.He} eats a pea. "Which one are you?"`],
        `{asker} is at your table, shelling peas, because {asker.his} own is being varnished and {asker.he} had the peas with {asker.him}. {asker.He} has got nearly to the bottom of the bag before {asker.he} says it.\n\n"{dates}" It's written on the back of a seed packet, in a column, with a question mark at the bottom. "There's a word for somebody with friends like that," {asker.he} says, "and then there's another word. From across the street they look the same." {asker.He} eats a pea. "Which one are you?"`,
      ],
      answers: {
        book: { say: `Put your notebook on the table.`, hint: `{asker.He}'d read all of it, and there's more in it than dates.`, if: (s) => !!bookOf(s.w), does: [learned('asker', 'told'), new Esteem('asker', 'v2_al_book_shown', 20), new Bond('asker', 'v2_al_book_shown', 12), (s) => { const b = bookOf(s.w), p = s.p('asker'); if (b && p) { b.at = 'with'; b.who = p.id; b.place = undefined; b.moved = undefined; } }, (s) => noted(s.w, `${nm(s.p('asker')!)} has read this as far as here, and says that the man at the coal yard is a cousin.`)], ends: `{asker.He} read it from the beginning, moving {asker.his} lips. It took until dark, and the peas were never cooked. Once {asker.he} laughed out loud, and {asker.he} wouldn't tell you where. Then {asker.he} asked for a pencil, and put in something that you'd forgotten. At the door {asker.he} buttoned the book inside {asker.his} coat. "It'll be safer with me," {asker.he} said. You haven't thought of a good way to ask for it.` },
        mine: {
          say: `"They work for me. They haven't noticed."`, hint: `It goes by your presence, and by how many doors they've opened for you.`,
          goes: [
            { odds: (s) => Math.min(0.9, 0.15 + skill(s.you, 'presence') * 0.03 + longOf(s.w).doors.length * 0.08 - annexOf(s.w)!.did * 0.03), does: [learned('asker', 'told'), new Esteem('asker', 'v2_al_said_which', 14), new Name('cunning', 3)], ends: `{asker} thought about that, for the length of eleven pods. "They'll be sitting somewhere," {asker.he} said, "saying that about you." But {asker.he} tore the packet in two, and {asker.he} gave you the half with the question mark on it.` },
            { does: [learned('asker', 'found'), new Slight('asker', 'v2_al_said_which', 12), new Standing(-4)], ends: `"That's what the other word says as well," {asker.he} said. {asker.He} finished the bag. {asker.He} folded the seed packet, small, and put it away in the pocket that {asker.he} keeps {asker.his} money in.` },
          ],
        },
        stop: {
          say: `"Say so, and I'll never see them again."`, hint: `You'd have to mean it. {asker.He} might say so.`,
          goes: [
            { when: 'old:yes', does: [learned('asker', 'told'), new Bond('asker', 'v2_al_gave_up', 26), stands('cool'), writes('Says {he}\'s finished with us. Somebody asked {him} to be.'), long((l) => { l.slow = undefined; })], ends: `"Then I'm saying it," {asker.he} said. You got up, and found the card with the number on it, and {asker.he} watched you put it in the stove. {asker.He} left you the peas. There was a great bowl of them, and you were eating them until Wednesday.` },
            { does: [learned('asker', 'told'), new Bond('asker', 'v2_al_said_which', 18)], ends: `{asker} looked at you for a while. "No," {asker.he} said. "Go on with it. But I hear it first. Before you do it, and before they've finished asking." {asker.He} put the last pea in the wrong bowl, and had to look for it.` },
          ],
        },
        deny: { say: `"I don't know what you're talking about."`, hint: `{asker.He} has it in writing. {asker.He} won't ask you a second time.`, does: [learned('asker', 'found'), new Slight('asker', 'v2_al_denied', 20), new Standing(-6), writes('Denied us to {his} own people. Did it quite well.')], ends: `{asker} shelled the last of them. {asker.He} put the seed packet in with the empty pods, and took them out to the bin {asker.self}, and rinsed the bowl. {asker.He}'s been very correct ever since. {asker.He} stands up when you come in.` },
      },
    },
  },
  memories: { v2_al_book_shown: '{who} put a notebook in front of {you} in {yr}, over a bowl of peas, and let {you} read all of it.', v2_al_said_which: '{who} was asked by {you} in {yr}, over a bowl of peas, and gave an answer.', v2_al_gave_up: '{who} put a card with a telephone number into a stove in {yr}, because {you} asked.', v2_al_denied: '{who} said in {yr}, to {your} face, that there was nobody in a grey hat. {you} had it in writing.', v2_al_told_me: '{who} told {you} about the ones in the grey hats, in {yr}, before {you} had to ask.' },
});

/** What somebody says when he tells them by himself. It goes by who they are to him. */
function telling(c: Ctx, p: Person): string {
  const { w } = c, you = me(w), l = longOf(w), a = annexOf(w)!, H = He(p); knows(w, p.id, 'told'); l.ask = undefined;
  if (p.id === you.spouse) { remember(w, p.id, you.id, { kind: 'bond', act: 'v2_al_told_me', w: 16 }); return `You told ${p.first} in bed, with the lamp off. "The one with the hat," ${he(p)} said. ${H}'d been putting that cup back on its own hook since ${yearOf(a.since)}. ${H} thought that it was you.`; }
  if (p.id === mine(w)?.boss) { const sour = trait(p, 'oldschool') || trait(p, 'paranoid'); remember(w, p.id, you.id, { kind: sour ? 'slight' : 'esteem', act: 'v2_al_told_me', w: 10 }); if (sour) { a.owed = Math.max(0, a.owed - 1); return `${nm(p)} went on cutting up his meat. "And they ask you," ${he(p)} said. "They don't ask me." ${H}'d like to hear about it first, from now on. ${H}'d like the next door as well, and ${he(p)} already knew which one.`.replace('his meat', p.sex === 'm' ? 'his meat' : 'her meat'); } you.standing = Math.min(100, you.standing + 6); return `${nm(p)} asked what they'd given you so far, and you told ${p.sex === 'm' ? 'him' : 'her'}, and ${he(p)} counted it on one hand. "My father had a cousin like that," ${he(p)} said. "We used to call him the Consul." ${H} poured you a glass ${p.sex === 'm' ? 'himself' : 'herself'}.`; }
  const sour = trait(p, 'oldschool') || trait(p, 'paranoid') || trait(p, 'vindictive'); remember(w, p.id, you.id, { kind: sour ? 'slight' : 'esteem', act: 'v2_al_told_me', w: sour ? 9 : 14 });
  return sour ? `${nm(p)} didn't say anything until you'd finished. "I had an uncle who had friends like that," ${he(p)} said. "We don't have a picture of him." ${H} hasn't told anybody. ${H}'s moved ${p.sex === 'm' ? 'his' : 'her'} chair, though, so as to see the door.` : `${nm(p)} asked you two things. The first was who else knew. The second was if they'd ever paid you, in money, and when you said no ${he(p)} let ${p.sex === 'm' ? 'his' : 'her'} breath go. "Then it's only bad manners," ${he(p)} said.`;
}
const near = (w: World): Person[] => [ranked(w, 'consigliere'), boss(w), ranked(w, 'underboss'), P(w, me(w).spouse), ...RING.friends(w, me(w)).slice(0, 1)].filter((p, i, all): p is Person => !!p && isAlive(p) && free(w, p) && !knowsOf(w, p.id) && all.indexOf(p) === i);
acts('an', {
  tell: {
    label: 'Tell somebody about them', hint: 'It\'s better from you than from a list of dates.', hours: 1, tip: 'To most of your own people there\'s no difference between somebody who helps the Annex and somebody who informs. If they hear it from you, that\'s one thing. Each year that you do things for them makes it likelier that somebody works it out alone.',
    can: (z) => (!annexOf(z.w) || annexOf(z.w)!.stands === 'new' ? '' : !near(z.w).length ? 'Everybody who\'d have to know has been told.' : undefined),
    subs: (z) => near(z.w).map((p) => ({ key: String(p.id), label: `${nm(p)}`, hint: p.id === mine(z.w)?.boss ? 'Your boss. It might cost you a door.' : `Your ${p.rank === 'consigliere' ? 'consigliere' : p.rank === 'underboss' && leads(z.w, mine(z.w)) ? 'underboss' : tieWord(z.w, z.me, p)}.` })),
    run: (z, _t, a) => { const p = P(z.w, Number(a)); return p ? telling(z.c, p) : ''; },
  },
});
export const whichIdea: Idea = {
  key: 'which', stories: [WHICH], shows: ['an.tell'],
  pitches: ({ w }, _a, l) => (l.ask && w.day >= l.ask.d ? [pitch(WHICH, 8)] : []),
  month: (c, _a, l) => { const { w } = c; if (l.ask && w.day >= l.ask.d) { const p = P(w, l.ask.who); if (p && free(w, p) && begin(c, WHICH, { asker: p.id })) { l.ask = undefined; l.last = w.day; } else if (w.day - l.ask.d > 200) l.ask = undefined; } },
  // each year that he does things for them somebody else has one more date
  year: ({ w, rng }, a, l) => { if (l.ask || !terms(w) || a.did < 2 || (w.v2?.scenes?.told.v2_al_which ?? -1e6) > w.day - 9 * 365) return; const p = [ranked(w, 'consigliere'), boss(w), ranked(w, 'underboss'), ...RING.friends(w, me(w))].find((q) => q && !knowsOf(w, q.id)); if (p && rng.chance(Math.min(0.4, 0.03 + a.did * 0.03 + l.doors.length * 0.02))) l.ask = { who: p.id, d: w.day + rng.int(20, 200) }; },
  keep: (l) => [l.ask?.who, ...l.knows.map((k) => k.id)],
};
void written;
