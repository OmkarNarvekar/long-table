// What somebody inside can do for the player. It has to be something that a person on that rung could reach, and he has to be the player's still,
// and each thing that he does wears that down, or gets him noticed, or is something that could be read out one day.
import type { Person, Placed, Venue, World } from '../types';

import { has, houseMembers, isInside, isJailed, remember, type Ctx } from '../world';
import { addHeat, addOutfitHeat, addOutrage, AGENCY_LABEL, casesAgainst } from '../law';
import { deskAt, house9, mine, preOf, telling, type Mine } from '../force/kit';
import { hears } from '../force/services';
import { aimAt, cool as coolStreets } from '../force/precinct';
import { releaseFromPrison } from '../prison';
import { members } from '../outfits';
import { venuesOf } from '../street';
import { He, he, him, his, nm } from '../text';
import { numberWord } from '../text';
import type { Deed, Sub } from './help';
import { earn, ladderOf, lim, man, money, move, note, others, outfit, price, rest, resting, seatOfPerson, you, yours } from './kit';

interface Ask {
  key: string; label: string; hint: string;
  /** The rung it takes, and how much of him has to be the player's before he would think of it. */
  at: number; needs: number;
  /** How long before he can be asked again, in days. */
  rests: number;
  /** What it costs: how much less he feels he owes, how much more he is noticed, and what could be read out. */
  tie: number; talk: number; bent: number;
  /** Nobody is asking him to break a law: an honest one will do it. */
  clean?: boolean;
  subs?: (w: World) => Sub[];
  block?: (w: World, m: Placed) => string | undefined;
  run: (c: Ctx, m: Placed, p: Person, arg?: string) => string;
}

// ---- who and what there is to ask about
const filesOn = (w: World) => { const o = outfit(w); return o ? casesAgainst(w, o.id) : []; };
const pages = (w: World) => filesOn(w).filter((v) => v.evidence.some((e) => !e.lost) && v.agency !== 'federal' && v.agency !== 'tax' && v.agency !== 'narcotics');
/** Whoever of the player's is inside. */
export const inside = (w: World): Person[] => { const o = outfit(w), have = new Map<number, Person>(); for (const p of [...houseMembers(w, w.player.houseId), ...(o ? members(w, o) : [])]) if (p.id !== w.player.charId && isJailed(w, p)) have.set(p.id, p); return [...have.values()].sort((a, b) => b.standing - a.standing || a.id - b.id); };
const pinched = (w: World) => inside(w).filter((p) => !p.inside && p.prisonUntil !== undefined);
const serving = (w: World) => inside(w).filter((p) => p.inside && !p.inside.pretrial);
const shut = (w: World): Venue[] => { const o = outfit(w); return o ? venuesOf(w, o).filter((v) => (v.closedUntil ?? 0) > w.day) : []; };
const needsOutfit = (w: World) => (mine(w) ? undefined : 'You’d have to be in something that they’d bother with.');
const rivals = (w: World): Sub[] => others(w, 4).map((o) => ({ key: String(o.id), label: o.name }));
const who = (ps: Person[]): Sub[] => ps.slice(0, 6).map((p) => ({ key: String(p.id), label: nm(p) }));
const pick = (w: World, ps: Person[], arg?: string) => ps.find((p) => p.id === Number(arg)) ?? ps[0];
/** He loses a page. The heaviest one that isn't a murder, or the murder if there is nothing else. */
function losePage(w: World): string {
  const v = pages(w).sort((a, b) => weight(b) - weight(a))[0], e = v?.evidence.filter((x) => !x.lost).sort((a, b) => Number(!!a.murder) - Number(!!b.murder) || b.w - a.w)[0];
  if (!v || !e) return ''; e.lost = true; v.knownBy.includes(outfit(w)!.id) || v.knownBy.push(outfit(w)!.id);
  return `It was ${e.what.replace(/\.$/, '')}.`;
}
const weight = (v: { evidence: { lost?: boolean; w: number }[] }) => v.evidence.reduce((n, e) => n + (e.lost ? 0 : e.w), 0);

const job = (at: number): Ask => ({
  key: 'job', label: 'Put one of yours on the payroll', hint: 'A desk with a name on it and nobody at it. The pay comes round to you every month for a year.', at, needs: 30, rests: 420, tie: -5, talk: 5, bent: 4,
  run: (c, m, p) => { const n = price(c.w, 26 + m.rung * 9); m.pays = { n, until: c.w.day + 365 }; return telling(c, 'pa:job', [
    () => `There’s an Inspector of Weights now who has never seen a weight. ${money(n)} a month. ${p.first} says he’s the best inspector they’ve had, because there haven’t been any complaints.`,
    () => `They’ve hired a night watchman for a building that fell down in the spring. It’s ${money(n)} a month, and you’re to send somebody in to sign for it who can spell the name.`,
  ]); },
});

const ASKS: Record<Placed['path'], Ask[]> = {
  police: [
    { key: 'hear', label: 'Ask what’s being said', hint: 'What the men at the house are saying, and who they say it about.', at: 1, needs: 15, rests: 75, tie: -2, talk: 2, bent: 1, clean: true, block: needsOutfit, run: (c, _m, p) => hears(c, mine(c.w) as Mine, p, deskAt(c.w, you(c.w).hood)) },
    { key: 'ring', label: 'Have {him} ring before the wagons', hint: 'For half a year, when they’re coming through your door, the telephone goes first.', at: 1, needs: 35, rests: 240, tie: -4, talk: 4, bent: 4, block: (w) => needsOutfit(w) ?? (deskAt(w, you(w).hood) ? undefined : 'There’s no house on your streets to ring from.'), run: (c, _m, p) => { const s = deskAt(c.w, you(c.w).hood)!, x = preOf(c.w, s); x.ring = Math.max(x.ring ?? 0, c.w.day + 185); return telling(c, 'pa:ring', [
      () => `It’ll ring twice and stop. If you pick it up, ${he(p)} says, you’ve spoiled it. ${He(p)} asked what you’ve got for a telephone, and told you to get a louder one.`,
      () => `${He(p)}’ll ask for Mrs. Flood. There’s no Mrs. Flood. If ${he(p)} ever asks how Mrs. Flood’s leg is, you’re to leave by the roof.`,
    ]); } },
    { key: 'loose', label: 'Have {him} let somebody out', hint: 'One of yours who’s sitting in a cell without having seen a judge.', at: 2, needs: 42, rests: 200, tie: -6, talk: 6, bent: 7, subs: (w) => who(pinched(w)), block: (w) => (pinched(w).length ? undefined : 'You have nobody sitting in a cell.'), run: (c, _m, p, arg) => { const q = pick(c.w, pinched(c.w), arg); q.prisonUntil = c.w.day; remember(c.w, q.id, you(c.w).id, { kind: 'debt', act: 'got_out', w: 14 }); return `There was a mistake about the date on the sheet. There had to be, because ${he(p)} made it. ${nm(q)} walked out past the desk with ${his(q)} laces in ${his(q)} hand, and wished everybody a good night.`; } },
    { key: 'page', label: 'Have a page go missing', hint: 'One thing, out of a file about you. The thing that weighs the most, if {he} can reach it.', at: 3, needs: 52, rests: 330, tie: -8, talk: 9, bent: 12, block: (w) => (pages(w).length ? undefined : 'You don’t know of a file in this building.'), run: (c, _m, p) => `${He(p)} took the file home to read, and brought it back a little thinner. ${losePage(c.w)} ${He(p)} says ${he(p)} didn’t enjoy it, and that the stove smoked.` },
    { key: 'cool', label: 'Have {him} look another way', hint: 'Fewer policemen on your streets for a season.', at: 4, needs: 40, rests: 260, tie: -5, talk: 6, bent: 5, block: needsOutfit, run: (c, _m, p) => { const s = seatOfPerson(c.w, p.id)?.kind === 'captain' ? seatOfPerson(c.w, p.id)! : deskAt(c.w, you(c.w).hood); if (s) { coolStreets(c, s, 0.45); preOf(c.w, s).shy = c.w.day + 120; } addOutfitHeat(outfit(c.w), -6); return `The men who walk your streets have been sent to count bicycles in the park. ${s ? `There’s a notice up about it at ${house9(s)}.` : ''} There were forty-one bicycles the first day. They’re going back to make sure.`; } },
    { key: 'lean', label: 'Turn {him} on somebody', hint: 'For a season the wagons go to them. They’ll work out who has a friend at the house.', at: 4, needs: 46, rests: 300, tie: -6, talk: 8, bent: 5, subs: rivals, block: (w) => needsOutfit(w) ?? (rivals(w).length ? undefined : 'There’s nobody to turn {him} on.'), run: (c, _m, p, arg) => { const r = others(c.w, 4).find((o) => o.id === Number(arg)) ?? others(c.w, 1)[0], o = outfit(c.w)!; const s = seatOfPerson(c.w, p.id)?.kind === 'captain' ? seatOfPerson(c.w, p.id)! : deskAt(c.w, c.w.people[r.boss ?? -1]?.hood ?? you(c.w).hood); if (s) aimAt(c.w, s, r.id, o.id, 130); addOutfitHeat(r, 9); if (c.rng.chance(0.3)) (r.grudges ??= {})[o.id] = (r.grudges[o.id] ?? 0) + 10; return `${He(p)} wrote the name of ${r.name} on a piece of paper and looked at it, as if somebody had just left it on the desk. Then ${he(p)} rang downstairs and asked who was on tonight.`; } },
  ],
  law: [
    { key: 'hear', label: 'Ask whether there’s a file', hint: 'Lawyers eat lunch together. If anybody is building something about you, somebody has complained about the work.', at: 1, needs: 20, rests: 100, tie: -2, talk: 2, bent: 1, clean: true, block: needsOutfit, run: (c, _m, p) => { const o = outfit(c.w)!, v = filesOn(c.w).find((x) => !x.knownBy.includes(o.id)) ?? filesOn(c.w)[0]; if (!v) return telling(c, 'pa:nofile', [() => `There’s nothing. ${p.first} asked three people, three different ways, and the third one tried to sell ${him(p)} a boat.`, () => `Nobody has a word down about you. ${He(p)} thought you’d be pleased. For a minute, you were a little hurt.`]); const fresh = !v.knownBy.includes(o.id); if (fresh) v.knownBy.push(o.id); const n = v.evidence.filter((e) => !e.lost).length, l = c.w.people[v.lead]; return `${AGENCY_LABEL[v.agency][0].toUpperCase()}${AGENCY_LABEL[v.agency].slice(1)} ${v.agency === 'tax' ? 'have' : 'has'} a file${fresh ? ', and it was news to you' : ''}. There ${n === 1 ? 'is one thing' : `are ${numberWord(n)} things`} in it.${l ? ` ${nm(l)} keeps it in a drawer that locks.` : ''}`; } },
    { key: 'page', label: 'Have a page go missing', hint: 'Out of a file about you. It’s the sort of thing people go to prison for.', at: 2, needs: 50, rests: 330, tie: -8, talk: 8, bent: 13, block: (w) => (pages(w).length ? undefined : 'You don’t know of a file that {he} could reach.'), run: (c, _m, p) => `It was there on Friday, and on Monday there was a library card in its place. ${losePage(c.w)} ${p.first} has asked everybody about it more loudly than anyone else has.` },
    { key: 'cut', label: 'Have a sentence looked at again', hint: 'One of yours who’s inside. A third comes off it, for a reason that somebody will find.', at: 3, needs: 48, rests: 420, tie: -8, talk: 9, bent: 9, subs: (w) => who(serving(w)), block: (w) => (serving(w).length ? undefined : 'You have nobody doing time.'), run: (c, _m, p, arg) => { const q = pick(c.w, serving(c.w), arg); less(c.w, q, 0.34, 3 * 365); remember(c.w, q.id, you(c.w).id, { kind: 'debt', act: 'got_out', w: 14 }); return `Somebody had written the wrong month on a form, and ${p.first} was shocked by it. A man’s liberty, ${he(p)} said. ${nm(q)} will be out sooner than ${he(q)} was. ${He(q)} thinks it was the chaplain.`; } },
  ],
  politics: [
    job(1),
    { key: 'open', label: 'Have your doors opened again', hint: 'Every place of yours that’s been shut. There was something wrong with the order.', at: 2, needs: 35, rests: 240, tie: -5, talk: 5, bent: 4, block: (w) => (shut(w).length ? undefined : 'None of your places is shut.'), run: (c, _m, p) => { const vs = shut(c.w); for (const v of vs) v.closedUntil = undefined; return `The order that closed ${vs.length === 1 ? vs[0].name : `${numberWord(vs.length)} of your places`} was signed in the wrong colour of ink. ${p.first} found it in a book of rules from before the fire. ${He(p)} thinks that there may have been only the one copy.`; } },
    { key: 'deal', label: 'Have a contract come your way', hint: 'Paving, or coal, or the paint for every school in the ward. Nobody else is told about it until after it’s let.', at: 2, needs: 45, rests: 400, tie: -7, talk: 9, bent: 9, run: (c, m) => { const n = price(c.w, 260 + m.rung * 190); earn(c.w, n, `a city contract, through ${nm(man(c.w, m))}`); return telling(c, 'pa:deal', [
      () => `You’re painting four schools. That is, somebody is. The bids were opened on a Sunday, and yours was the lowest, and it was the highest as well. ${money(n)} of it is for you.`,
      () => `The city needed a wall, and didn’t know it until Tuesday. It’s a good wall. There’s a field on one side of it, and a field on the other. You made ${money(n)}.`,
    ]); } },
    { key: 'calm', label: 'Have the meeting talk about something else', hint: 'The public is angry, and it doesn’t have to be at you.', at: 3, needs: 40, rests: 300, tie: -5, talk: 5, bent: 3, clean: true, run: (c, _m, p) => { addOutrage(c.w, -14); addOutfitHeat(outfit(c.w), -7); return `They’d come to talk about crime. ${p.first} got up first and talked about dogs. By ten o’clock two aldermen had to be held apart, and there’s to be a commission, on dogs.`; } },
  ],
  union: [
    job(1),
    { key: 'load', label: 'Ask what’s coming in', hint: 'A load that’s going to be put down for an hour and not looked at. You sell it on.', at: 1, needs: 32, rests: 200, tie: -4, talk: 4, bent: 6, run: (c, m) => { const n = price(c.w, 120 + m.rung * 90); earn(c.w, n, 'a load that nobody counted'); addHeat(you(c.w), 2); return telling(c, 'pa:load', [
      () => `It was eleven hundred umbrellas, and it hasn’t rained since. You let them go for ${money(n)}. There isn’t a stoop on your street now without one.`,
      () => `The box said machine parts. It was tinned peaches, all of it, to the ceiling. You made ${money(n)}, and nobody in your house will ever look at a peach again.`,
      () => `They put it down at six and had a long breakfast. When they came back it had got smaller. ${money(n)}, and the man who signed for it has very poor eyes.`,
    ]); } },
    { key: 'stop', label: 'Have them walk off somebody’s job', hint: 'A month with no deliveries. They’ll know that it wasn’t about the soup.', at: 2, needs: 44, rests: 330, tie: -6, talk: 7, bent: 4, subs: rivals, block: (w) => (rivals(w).length ? undefined : 'There’s nobody to do it to.'), run: (c, _m, p, arg) => { const r = others(c.w, 4).find((o) => o.id === Number(arg)) ?? others(c.w, 1)[0], o = outfit(c.w), lost = price(c.w, 420); r.cash = Math.max(0, r.cash - lost); if (o) { (r.grudges ??= {})[o.id] = (r.grudges[o.id] ?? 0) + (c.rng.chance(0.35) ? 9 : 2); } return `Nothing has been carried into or out of any place of ${r.name}’s since the first of the month. ${p.first} says the men are very upset about the soup. It’s cost ${r.name} ${money(lost)} so far, and they’ve offered to change the soup.`; } },
  ],
  press: [
    { key: 'kind', label: 'Have {him} write something kind', hint: 'A church roof, or a turkey for everybody. People who’ve read it are slower to telephone the police.', at: 1, needs: 20, rests: 200, tie: -3, talk: 5, bent: 1, clean: true, run: (c, _m, p) => { addHeat(you(c.w), -6); addOutfitHeat(outfit(c.w), -4); you(c.w).rep.generosity = lim(you(c.w).rep.generosity + 3); return telling(c, 'pa:kind', [
      () => `It was on page nine, under the tides. “A local businessman” gave coal to forty families. ${p.first} put in a small boy who cried. There wasn’t a small boy, but your mother’s friends have all met him.`,
      () => `${He(p)} has you down as a lover of pigeons. Two people have stopped you in the street to talk about pigeons, and one policeman. You’ve had to buy a book.`,
    ]); } },
    { key: 'hurt', label: 'Have {him} write about somebody else', hint: 'With addresses in it.', at: 1, needs: 32, rests: 260, tie: -4, talk: 5, bent: 2, clean: true, subs: rivals, block: (w) => (rivals(w).length ? undefined : 'There’s nobody to write about.'), run: (c, _m, p, arg) => { const r = others(c.w, 4).find((o) => o.id === Number(arg)) ?? others(c.w, 1)[0], o = outfit(c.w); addOutfitHeat(r, 9); if (o && c.rng.chance(0.25)) (r.grudges ??= {})[o.id] = (r.grudges[o.id] ?? 0) + 9; return `“Who Owns Our Streets?” it’s called, and it turns out to be ${r.name}. There’s a map. ${p.first} has put a little skull by each address, and the editor made ${him(p)} take out all but two.`; } },
    { key: 'spike', label: 'Have a story left out', hint: 'Whatever they were going to say this month, they don’t. The city is less angry, and so are the people it telephones.', at: 2, needs: 42, rests: 260, tie: -6, talk: 7, bent: 4, run: (c, _m, p) => { addOutrage(c.w, -12); addOutfitHeat(outfit(c.w), -8); addHeat(you(c.w), -4); return `It was set, and it had a picture. Then there was a shortage of space, and where you’d have been there’s eleven inches about a lost tortoise. ${p.first} wrote that as well. They found the tortoise.`; } },
  ],
  prison: [
    { key: 'ease', label: 'Have {him} look after somebody', hint: 'A decent cell, and meat on Sundays. People inside go by who the guards are polite to.', at: 0, needs: 18, rests: 150, tie: -3, talk: 2, bent: 2, subs: (w) => who(serving(w)), block: (w) => (serving(w).length ? undefined : 'You have nobody doing time.'), run: (c, _m, p, arg) => { const q = pick(c.w, serving(c.w), arg); q.inside!.juice = lim(q.inside!.juice + 18); remember(c.w, q.id, you(c.w).id, { kind: 'debt', act: 'looked_after_inside', w: 12 }); return `${nm(q)} has been moved to the side that gets the sun. There’s a second blanket, and ${he(q)}’s been given the job of minding the library, where there are nine books. ${p.first} calls ${him(q)} “Mister”. Everybody has heard it.`; } },
    { key: 'early', label: 'Have some time come off', hint: 'Good conduct. Somebody has to write down that there was some.', at: 2, needs: 45, rests: 360, tie: -7, talk: 7, bent: 8, subs: (w) => who(serving(w)), block: (w) => (serving(w).length ? undefined : 'You have nobody doing time.'), run: (c, _m, p, arg) => { const q = pick(c.w, serving(c.w), arg); less(c.w, q, 0.25, 540); remember(c.w, q.id, you(c.w).id, { kind: 'debt', act: 'got_out', w: 12 }); return `According to the book, ${nm(q)} pulled a guard out of a fire in the boot shop. There is no boot shop. ${p.first} says that’ll be because of the fire.`; } },
    { key: 'gate', label: 'Have somebody walk out', hint: 'The whole of it, forgiven. There’ll be letters to the paper.', at: 5, needs: 55, rests: 700, tie: -10, talk: 16, bent: 12, subs: (w) => who(serving(w)), block: (w) => (serving(w).length ? undefined : 'You have nobody doing time.'), run: (c, _m, p, arg) => { const q = pick(c.w, serving(c.w), arg); releaseFromPrison(c, q, 'parole'); remember(c.w, q.id, you(c.w).id, { kind: 'debt', act: 'got_out', w: 26 }); addOutrage(c.w, 5); return `The Board sat for six minutes. ${p.first} asked ${nm(q)} if ${he(q)} was sorry, and ${he(q)} said what for, and the man beside ${him(q)} coughed. ${He(q)} was sorry. ${He(q)} came home on the two o’clock bus.`; } },
  ],
};
/** So much of what he has left comes off, and no more than this many days of it. */
function less(w: World, q: Person, share: number, most: number) { const i = q.inside; if (!i) return; const left = i.until - w.day, off = Math.round(Math.min(most, left * share)); i.until = Math.max(w.day + 5, i.until - off); if (q.prisonUntil !== undefined) q.prisonUntil = Math.min(q.prisonUntil, i.until); if (i.parole !== undefined) i.parole = Math.max(w.day + 5, i.parole - off); }

/** The chance that he does it. */
export function askOdds(w: World, m: Placed, a: Ask): number {
  const p = man(w, m); if (yours(w, m) < a.needs * 0.7) return 0;
  return lim(0.72 + (yours(w, m) - a.needs) * 0.012 - (has(p, 'honest') && !a.clean ? 0.3 : 0) - (has(p, 'craven') && a.bent >= 7 ? 0.15 : 0) - Math.max(0, m.talk - 40) * 0.004, 0.05, 0.97);
}
/** Everything that somebody where he is could do. What is a rung or two above him is shown too, so that the player can see what he is climbing to. */
export function asks(w: World, m: Placed): (Deed & { soon?: boolean })[] {
  const p = man(w, m), fill = (s: string) => s.replace(/\{him\}/g, him(p)).replace(/\{he\}/g, he(p));
  return ASKS[m.path].map((a) => {
    const soon = a.at > m.rung, odds = askOdds(w, m, a), r = ladderOf(m).rungs[a.at];
    return {
      key: a.key, label: fill(a.label), hint: fill(a.hint), hours: 1, soon, odds, subs: soon ? undefined : a.subs?.(w),
      block: soon ? `For when ${he(p)}’s ${r.is}.` : isInside(w, p) ? `${He(p)}’s in no position.` : resting(w, m, `a:${a.key}`) ? `You’ve had that off ${him(p)} lately.` : a.block?.(w, m) ? fill(a.block(w, m)!) : odds === 0 ? `${He(p)} wouldn’t do that for you. Not as things are.` : undefined,
      run: (c: Ctx, arg?: string) => answer(c, m, a, arg),
    };
  });
}
function answer(c: Ctx, m: Placed, a: Ask, arg?: string): string {
  const { w } = c, p = man(w, m), ok = c.rng.chance(askOdds(w, m, a));
  m.work = w.day;
  if (!ok) { rest(w, m, `a:${a.key}`, 110); move(m, { tie: -4 }); note(w, m, 'Said no to something.'); return telling(c, 'pa:no', [
    () => `${He(p)} listened to all of it, and then ${he(p)} asked how your mother was. That was the answer.`,
    () => `“Not that,” ${he(p)} said. “Ask me for something else.” You could see ${him(p)} hoping that there wouldn’t be anything else.`,
    () => `${He(p)} said ${he(p)}’d see what ${he(p)} could do. It’s been two weeks. ${He(p)} has seen.`,
    () => `${He(p)} told you about ${his(p)} pension. ${He(p)} knows the figure, to the penny, and the date.`,
  ]); }
  const said = a.run(c, m, p, arg); rest(w, m, `a:${a.key}`, a.rests); move(m, { tie: a.tie, talk: a.talk, bent: a.bent });
  note(w, m, `${a.label.replace(/^(Have|Ask|Put|Turn) /, (x) => ({ Have: 'Was asked to have', Ask: 'Was asked', Put: 'Was asked to put', Turn: 'Was turned' } as Record<string, string>)[x.trim()] + ' ').replace(/\{him\}/g, him(p)).replace(/\{he\}/g, he(p))}.`);
  return said;
}

