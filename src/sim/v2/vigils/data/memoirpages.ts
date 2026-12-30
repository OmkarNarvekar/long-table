// What's in the old captain's book. Every page is something that really happened to the player, or to whoever had his house before him: a story
// that he has lived through (`tellings`, each with its own sentence), or if there aren't enough of those, what the city knows of him anyway.
// The sentence is true. What the captain has done to it is the `Slant`: one thing has been altered, and he's always standing next to it.
import type { When } from '../../../cards/stage';
import { nm } from '../../../text';
import type { Person, World } from '../../../types';
import { age, closeKin, isAlive, kinWord, P, parents } from '../../../world';
import { tellings } from '../../scenes/kit';
import { free, me, yearOf, type Ctx } from '../../kit';
import type { Play } from '../kit';

export type SlantKey = 'credit' | 'there' | 'money' | 'cried' | 'hadit' | 'named' | 'saint' | 'line';
/** Something that happened: the day, a true sentence with nothing left out, whose it is, and who else was in it. */
interface Fact { day: number; line: string; hero: number; cast: number[]; may: readonly SlantKey[] }
export const PAGES = 7;

const ALL: readonly SlantKey[] = ['credit', 'there', 'money', 'cried', 'hadit', 'named', 'saint', 'line'];
const grown = (w: World, p: Person | undefined, day: number) => !!p && day - p.born > 19 * 365;
const killed = (w: World, p: Person | undefined) => !!p && p.died !== undefined && (p.killer !== undefined || p.cause === 'murder');

/** What the city knows of somebody, whether anybody has ever told a story about them or not. */
function known(w: World, p: Person): Fact[] {
  const out: Fact[] = [], n = nm(p), him = p.sex === 'm' ? 'him' : 'her', add = (day: number, line: string, may: readonly SlantKey[], cast: (Person | undefined)[] = []) => { out.push({ day, line, hero: p.id, may, cast: cast.flatMap((q) => (q ? [q.id] : [])) }); };
  const mems = Object.values(w.rels).filter((r) => r.a === p.id).flatMap((r) => (r.mems ?? []).map((m) => ({ m, who: P(w, r.b) }))).filter((q) => q.who && !q.m.inherited);
  for (const k of (w.killings ?? []).filter((q) => q.killer === p.id && w.people[q.victim]).slice(-3)) add(k.day, `It was ${n} who killed ${nm(w.people[k.victim])}${k.place ? `, ${k.place}` : ''}.`, ['there', 'credit', 'hadit', 'cried', 'line'], [w.people[k.victim]]);
  for (const { m, who } of mems.filter((q) => q.m.act === 'killed_kin' && q.m.victim !== undefined && w.people[q.m.victim]).slice(-2)) { const v = w.people[m.victim!]; add(m.day, `${nm(who)} killed ${nm(v)}, who was ${n}'s ${kinWord(w, p, v) ?? 'own blood'}, and ${n} was told about it at home.`, ['hadit', 'there', 'cried'], [v]); }
  const up = (p.path ?? []).filter((s) => s.k === 'made' || s.k === 'up').slice(-1)[0]; if (up) add(up.d, `${n} was made ${up.what}.`, ['there', 'money', 'cried', 'line', 'credit']);
  const by = mems.find((q) => ['mentored', 'vouched', 'put_name_up'].includes(q.m.act)); if (by) add(by.m.day, `It was ${nm(by.who)} who took ${n} on, and spoke for ${him} when nobody else would have.`, ['named', 'there', 'line'], [by.who]);
  const pal = mems.filter((q) => q.m.act === 'friends' && q.who!.id !== by?.who?.id)[0]; if (pal) add(pal.m.day, `${n} and ${nm(pal.who)} were friends, and nobody could see why.`, ['named', 'saint', 'there'], [pal.who]);
  const wed = P(w, p.spouse); if (wed && p.wedOn !== undefined) add(p.wedOn, `${n} married ${nm(wed)}, and there was a band.`, ['there', 'cried', 'line', 'money']);
  const kid = p.children.map((k) => P(w, k)).find((q) => q && q.born < w.day - 400); if (kid) add(kid.born, `${n} had a ${kid.sex === 'm' ? 'son' : 'daughter'}, and called ${kid.sex === 'm' ? 'him' : 'her'} ${kid.first}.`, ['cried', 'line', 'money']);
  const gone = parents(w, p).find((q) => q?.died !== undefined && q.died - p.born > 12 * 365); if (gone) add(gone.died!, `${n} buried ${nm(gone)}, and stood nearest the hole.`, ['cried', 'there', 'line']);
  const o = p.outfitId === null ? undefined : w.outfits[p.outfitId], began = Math.min(w.day - 200, Math.max(p.born + 18 * 365, (p.path ?? []).find((s) => s.k === 'in')?.d ?? 0));
  if (o) add(began, `${n} went to work for ${o.name}.`, ['money', 'line', 'credit', 'there']); else add(p.born + 19 * 365, `${n} went to work, and had a clean collar and a lunch in a bag.`, ['money', 'line', 'there', 'saint']);
  add(Math.min(w.day - 90, p.born + 20 * 365), `${n} lived in ${w.hoods[p.hood]?.name ?? 'New Harrow'}, like a good many other people.`, ['saint', 'money']);
  add(p.born, `${n} was born in ${yearOf(p.born)}, and the doctor was late.`, ['saint']);
  return out;
}
/** Whoever had the house before him, if he's the kind of player who has buried a few. */
const before = (w: World) => (w.v2?.scenes?.past ?? []).filter((x) => x.line && x.you !== w.player.charId && w.people[x.you]?.houseId === me(w).houseId);

function facts(c: Ctx): Fact[] {
  const { w } = c, ids = (cast: Record<string, unknown>) => Object.values(cast).map(Number).filter((n) => w.people[n] !== undefined && n !== w.player.charId);
  const own: Fact[] = tellings(w, 'v2_memoir').slice(-9).map((t) => ({ day: t.day, line: t.line, hero: t.you, cast: ids(t.cast), may: ALL }));
  const theirs: Fact[] = before(w).slice(-4).map((t) => ({ day: t.day, line: t.line!, hero: t.you, cast: ids(t.cast), may: ['credit', 'there', 'money', 'cried', 'hadit', 'line'] }));
  return [...c.rng.shuffle(own), ...c.rng.shuffle(theirs).slice(0, Math.max(2, PAGES - own.length)), ...c.rng.shuffle(known(w, me(w)))];
}

/** Whoever could be given somebody else's story: they were there to be, they never had one, and there's somebody who'd be glad to read it. */
function given(c: Ctx, f: Fact, not: number[]): Person | undefined {
  const { w } = c, h = w.people[f.hero], cap = w.people[not[0]], yours = me(w).houseId, name = nm(h); if (!f.line.includes(name)) return undefined;
  const kids = (p: Person) => p.children.some((k) => { const q = P(w, k); return free(w, q) && age(w, q) > 17; });
  const all = Object.values(w.people).filter((p) => p.sex === h.sex && p.houseId !== yours && !not.includes(p.id) && !f.cast.includes(p.id) && grown(w, p, f.day) && (p.died === undefined ? free(w, p) && age(w, p) < 95 : p.died > f.day && kids(p)));
  return all.length ? c.rng.weighted(all, (p) => (p.hood === cap?.hood ? 6 : 1) * (p.outfitId !== null || p.path?.length ? 5 : 1) * (p.died === undefined ? (age(w, p) > 55 ? 3 : 0.3) : 2)) : undefined;
}
function whose(c: Ctx, f: Fact, k: SlantKey, not: number[]): number | false | undefined {
  const { w } = c, cast = f.cast.map((n) => w.people[n]).filter((p) => !!p && !not.includes(p.id));
  if (k === 'credit') return given(c, f, not)?.id ?? false;
  if (k === 'hadit') return cast.find((p) => killed(w, p) && p.houseId !== w.people[f.hero].houseId)?.id ?? cast.find((p) => killed(w, p))?.id ?? false;
  if (k === 'named') return cast.find((p) => free(w, p) && age(w, p) > 20 && p.houseId !== me(w).houseId)?.id ?? false;
  return undefined;
}

/** Chooses the pages, and what he has done to each. Every slant comes once at the most. */
export function writes(c: Ctx, x: Record<string, string | number>, not: number[]) {
  const { w, rng } = c, from = facts(c); let best: { f: Fact; k: SlantKey; who?: number }[] = [];
  for (let go = 0; go < 24 && best.length < PAGES; go++) {
    const left = new Set<SlantKey>(ALL), so: typeof best = [];
    for (const f of go % 2 ? rng.shuffle([...from]) : from) {
      if (so.length >= PAGES) break;
      // the ones that need somebody are asked for first, because few stories have them
      const may = rng.shuffle([...f.may]).filter((k) => left.has(k)).sort((a, b) => Number(['hadit', 'named'].includes(b)) - Number(['hadit', 'named'].includes(a)));
      for (const k of may) { const who = whose(c, f, k, not); if (who === false) continue; left.delete(k); so.push({ f, k, ...(who === undefined ? {} : { who }) }); break; }
    }
    if (so.length > best.length) best = so;
  }
  let page = rng.int(6, 14); best.sort((a, b) => a.f.day - b.f.day).forEach(({ f, k, who }, i) => {
    const h = w.people[f.hero], line = k === 'credit' ? f.line.split(nm(h)).join(nm(w.people[who!])) : f.line;
    Object.assign(x, { [`k${i}`]: k, [`l${i}`]: `${yearOf(f.day)}. ${line}`, [`h${i}`]: h.id, [`n${i}`]: page, [`v${i}`]: rng.int(0, 1), [`o${i}`]: h.id === w.player.charId ? 'yes' : 'no', ...(who === undefined ? {} : { [`w${i}`]: who }) }); page += rng.int(11, 27);
  });
  x.pages = best.length; x.of = page + rng.int(9, 20);
}

/** What he can do to a page, and what that does: to a jury, and to the old man. */
interface Did { say: string; hint: string; ends: string; jury: number; his: number }
export interface Slant {
  /** How it's put in the index, under his name, and what might make him turn to it. */
  index: string; tempts: string;
  typed: readonly [string, string]; truth: string;
  /** What the old man says about it on the telephone, and what a person might do who has heard that. */
  asked: string; hears: string;
  left: Did; knowing: Did; struck: Did; mine: Did & { margin: string };
  /** What's said of it on the last page if he never got as far. */
  unread: string;
}
const T = '{mm_telling}';
export const SLANTS: Record<SlantKey, Slant> = {
  credit: {
    index: 'wasn\'t there', tempts: `You could have sworn that you were.`,
    typed: [`"${T} I was standing right behind {who.him}. {who.He} never liked to talk about it."`, `"${T} I had my hand on {who.his} shoulder. {who.He}'d never tell you this {who.self}, so I'm telling you."`],
    truth: `[own:yes? That's you. He's got it right, down to the last word, and put somebody else in it.|That's {hero.first}. You've heard it at home so often that you could have typed it, and it was never about {who.name}.]`,
    asked: `[who? {who.first}'s got nothing. Sixty years, and if you ask anybody for a story about {who.him} they look at their shoes. You've got dozens. I gave {who.him} one of yours.|{who.first} never did a thing in {who.his} life. There's a family, and they'll look {who.him} up. You've got dozens. I gave {who.him} one of yours.]`,
    hears: `He tells you that it's a very good page.`,
    left: { say: `Leave it as {who.name}'s.`, hint: `[own:yes? You'd have been somewhere else that night. A lawyer would like it.|It'd be somebody else's family who had it.]`, ends: `You read it once more, with {who.first} in it. {who.He}'s better at it than you'd have thought.`, jury: -6, his: 0 },
    knowing: { say: `Let {who.him} have it.`, hint: `You'd have to hear it told, with {who.him} in it.`, ends: `"You won't miss it?" he says. You say that you've got others.`, jury: -6, his: 4 },
    struck: { say: `Cross it out.`, hint: `Then it never happened to anybody.`, ends: `The pencil goes through the paper at the word "never". If you hold it up to the lamp you can still see {who.first}, doing it.`, jury: -8, his: -15 },
    mine: { say: `Cross {who.his} name out, and put the right one in.`, hint: `[own:yes? You'd have it back. It'd be in your own writing that it was you.|It'd be {hero.first}'s again, in your writing.]`, ends: `It fits over the top, if you write small. Now there are two people standing on the one line.`, jury: 14, his: -6, margin: `[own:yes? It was me.|It was {hero.first}.]` },
    unread: `{who.name} did something that you did.`,
  },
  there: {
    index: 'with the author', tempts: `You can't think when that would have been.`,
    typed: [`"${T} I know, because I was there. I was as near to {hero.him} as I am to this typewriter, and I said, {hero.first}, for God's sake."`, `"${T} People have asked me how I know. I was holding the coats."`],
    truth: `[own:yes? All of that's so, up to where he comes in. You can still see everybody who was there, and he isn't one of them.|All of that's so, up to where he comes in. {hero.first} used to say who was there, and counted them on one hand, and it was never him.]`,
    asked: `Wasn't I? I've told it that way for years. I can see {hero.his} face. I'd have gone, you know, if anybody had rung me up.`,
    hears: `He'd like you to be sure. He asks you what the weather was doing, and he gets it wrong.`,
    left: { say: `Leave him where he is.`, hint: `He'd be a witness. By the time that anybody asked, he'd be a dead one.`, ends: `You leave him there with his arms full. Somebody has to hold them.`, jury: 8, his: 0 },
    knowing: { say: `"You were by the door."`, hint: `He'd be in it for good, and you'd be the one who said so.`, ends: `"That's it," he says. "By the door." You can hear him looking for a pencil.`, jury: 8, his: 8 },
    struck: { say: `Cross him out of it.`, hint: `He's in it for two lines. You'd be taking him out of the room.`, ends: `It reads better without him. It'd be a shorter book, if you went on like that, and it wouldn't be by anybody.`, jury: -4, his: -20 },
    mine: { say: `Put "you weren't there" in the margin.`, hint: `It's true, and it's his book.`, ends: `You put a question mark after it, and then you rub the question mark out.`, jury: -2, his: -13, margin: `You weren't there.` },
    unread: `He was holding the coats.`,
  },
  money: {
    index: 'and money', tempts: `There are people who are paid to read that sort of entry.`,
    typed: [`"${T} There was {big} in it for {hero.him}. I know, because I counted it, twice, and {hero.he} stood there and watched my lips."`, `"${T} {hero.He} came out of it with {big}, in a suitcase, and I carried the suitcase."`],
    truth: `[own:yes? If you'd ever seen {big} in one place, you'd remember the furniture.|There's a kitchen table at home that wobbles, and has since {hero.first}'s time. Nobody in that house ever saw {big}.]`,
    asked: `Well, how much was it? No, don't tell me. Nobody's going to pay for a book where it was a hundred and ten dollars and a ham.`,
    hears: `He wants to know if a suitcase would even hold that. You say that it'd depend on the twenties.`,
    left: { say: `Leave the money in.`, hint: `You'd be somebody who'd once had {big}. The tax people read books.`, ends: `You look at the figure for some time. It's nice to have had it, even for a page.`, jury: 12, his: 0 },
    knowing: { say: `"Make it a bigger suitcase."`, hint: `The tax people read books. They might write to him first.`, ends: `He laughs until somebody takes the telephone away from him, and then he takes it back.`, jury: 13, his: 6 },
    struck: { say: `Cross out the figure.`, hint: `There'd be a black box where the money was. People like a box.`, ends: `It's a neat black box. You could put any number in it that you liked, and people will.`, jury: -5, his: -9 },
    mine: { say: `Write "Less" over it.`, hint: `It's the truth, and it's only four letters. A jury might ask how much less.`, ends: `"Less." You think about putting how much, and don't.`, jury: 4, his: -4, margin: `Less.` },
    unread: `You had {big} once, in a suitcase.`,
  },
  cried: {
    index: 'cries', tempts: `[own:yes? It must be somebody else of that name.|Nobody has ever told you about that.]`,
    typed: [`"${T} And I'll say this, because nobody else will. Afterwards {hero.he} cried. I gave {hero.him} my own handkerchief, and I've never had it back."`, `"${T} {hero.He} went and stood in the yard, and I went out, and {hero.he} was crying. I said it was the onions. There weren't any onions."`],
    truth: `[own:yes? You didn't. There was something the matter with your eyes that whole year.|{hero.first} never did, that anybody at home knows of. Nobody at home was asked.]`,
    asked: `Well, somebody did. I've got it here in my notes. There were only the two of us. It might have been me.`,
    hears: `You can hear him turning over the notes. There's nothing in them about whose handkerchief it was.`,
    left: { say: `Leave it.`, hint: `People would look at you. A jury likes somebody who can cry.`, ends: `You go on to the next page. Then you come back to that one, and read it again, and leave it.`, jury: -6, his: 0 },
    knowing: { say: `"Put down that it was both of you."`, hint: `Then nobody could say who'd started it.`, ends: `"Both of us," he says, writing. "That's better. That's two handkerchiefs."`, jury: -5, his: 7 },
    struck: { say: `Cross it out, hard.`, hint: `Nobody crosses a thing out that hard unless it's so.`, ends: `You've gone over it eleven times. It's the blackest thing on the page. Anybody who opens the book will open it there.`, jury: -1, his: -13 },
    mine: { say: `Put "smoke" in the margin.`, hint: `It's an explanation. Nobody has asked for one.`, ends: `"Smoke," you put. It looks lonely by itself, so you underline it.`, jury: 0, his: -5, margin: `Smoke.` },
    unread: `It says that you cried, and lent him nothing.`,
  },
  hadit: {
    index: 'and {who.name}', tempts: `{who.He}'s dead. It'd be a short one.`,
    typed: [`"${T} I'm sorry for the family, but {who.name} had it coming. I'd told {who.him} so myself, that same week, to {who.his} face."`, `"${T} Nobody likes to say it, so I will. {who.name} had it coming, and I was there when {who.he} asked for it."`],
    truth: `{who.first} was {mm_whoage}. You've thought about it more than once, and there wasn't anything that {who.he} had coming, except lunch.`,
    asked: `What do you want me to put? That it was for nothing? [kin? {kin.first}'s going to read this. That's {who.his} own {kin.kin}. You ring {kin.him} up, and tell {kin.him} that it was for nothing.|Somebody of {who.his}'ll read this. You ring them up, and tell them that it was for nothing.]`,
    hears: `He's right that it's worse. He's breathing hard, and it isn't all his chest.`,
    left: { say: `Leave it. It's what people say.`, hint: `[kin? {kin.first} can read. {kin.He}'s {who.first}'s {kin.kin}.|It'd be the only thing that anybody ever printed about {who.him}.]`, ends: `It's what people say about everybody, afterwards. You turn it face down with the others.`, jury: 3, his: 0 },
    knowing: { say: `"Leave it as it is, then."`, hint: `There'd be a reason, and it'd be {who.first}'s own fault.`, ends: `"I don't like it either," he says. "I tried it eight ways. They all come out as lunch."`, jury: 3, his: 2 },
    struck: { say: `Cross {who.first} out altogether.`, hint: `{who.He} wouldn't have had it coming. {who.He} wouldn't have been there at all.`, ends: `It takes four strokes. That's one more than it took the first time.`, jury: -7, his: -10 },
    mine: { say: `Put "{who.he} did not" in the margin.`, hint: `It'd be in your own hand, and somebody would want to know how you knew.`, ends: `"{who.He} did not." You press so hard that it comes through on the page about somebody else.`, jury: 11, his: -7, margin: `{who.He} did not.` },
    unread: `It says that {who.name} had it coming.`,
  },
  named: {
    index: 'and {who.name}', tempts: `{who.He}'s alive, and has a doorbell.`,
    typed: [`"${T} {who.name} was in it up to the neck, and so was I. Go and ask {who.him}. {who.He} lives in {who.hood}, and {who.his} name's on the bell."`, `"${T} There were three of us who knew the whole of it, and one was me, and one was {who.name}. {who.He}'s got a nice place in {who.hood} now."`],
    truth: `You look for what's wrong with it. There's always one thing. It takes you two readings to see that this time he has got it right.`,
    asked: `{who.first} asked me to. {who.He}'s been telling people for years, in the barber's, on the bus, and nobody has ever believed {who.him}. I said that I'd put it in print.`,
    hears: `He says that {who.first} wants to know if there'll be a photograph.`,
    left: { say: `Leave it. It's true.`, hint: `So would a policeman think. He'd start with the doorbell.`, ends: `It's the only one of them without a lie in it. It looks very bare.`, jury: 16, his: 0 },
    knowing: { say: `"Does {who.he} know what it says?"`, hint: `{who.He} asked for it. {who.He} might get more than {who.he} asked for.`, ends: `"I read it to {who.him}," he says. "{who.He} wanted it slower."`, jury: 15, his: 5 },
    struck: { say: `Cross out the name.`, hint: `{who.first} would sleep better, if {who.he} knew. {who.He} might not thank you.`, ends: `You do the name, and then you do {who.hood}, and then you do the bell.`, jury: -10, his: -11 },
    mine: { say: `Write "Not {who.him}" beside it.`, hint: `It'd be the only lie in the whole book that was in your handwriting.`, ends: `"Not {who.him}." It looks all right. Your writing goes a bit smaller when you're lying, and you'd never known that before.`, jury: -4, his: -5, margin: `Not {who.him}.` },
    unread: `It says that {who.name} was in it, and which bell to ring.`,
  },
  saint: {
    index: 'good works of', tempts: `It's only the one page.`,
    typed: [`"${T} And in all the years that I've known the name, I never heard that {hero.he} took a penny that wasn't {hero.his}, or raised a hand to anybody. I'd have been there, if {hero.he} had."`, `"${T} I was with {hero.him} at Christmas, and {hero.he} gave away {hero.his} coat. I said, you'll freeze. {hero.He} never took a wrong penny in {hero.his} life."`],
    truth: `[own:yes? You'd like to meet that person. You'd have to be careful what you said.|You knew {hero.first}, and it wasn't at Christmas.]`,
    asked: `I've put a hundred and ninety people in this book, and there isn't one that you'd lend a ladder to. I wanted one. I went through the whole list, and you were the nearest.`,
    hears: `He says that it was close between you and a dog.`,
    left: { say: `Leave it.`, hint: `It does you nothing but good, and nobody would ever have to know.`, ends: `You read it again, slowly. Then you look at the door, in case somebody has come down.`, jury: -13, his: 0 },
    knowing: { say: `"I'll try and catch up with it."`, hint: `You'd have to live with that on the shelf.`, ends: `"There's time," he says. "You've got time. I'll leave it in."`, jury: -12, his: 6 },
    struck: { say: `Cross it out.`, hint: `You'd be the first person who ever did that to a page that was kind.`, ends: `It goes on for longer than you'd thought. He'd put in what colour the coat was.`, jury: 2, his: -10 },
    mine: { say: `Write "Ask around" at the bottom.`, hint: `Somebody might.`, ends: `"Ask around." You feel better for it. It's the most dangerous thing that you've written all night.`, jury: 11, his: -4, margin: `Ask around.` },
    unread: `It says that you never took a wrong penny in your life.`,
  },
  line: {
    index: 'sayings of', tempts: `There's only one. You can't think what it'd be.`,
    typed: [`"${T} I was as close to {hero.him} as I am to my own feet, and I heard it. {hero.He} put {hero.his} head round the door, with all of them looking, and {hero.he} said, 'I only came for my hat.'"`, `"${T} They were all waiting to hear what {hero.he}'d say, and I was next to {hero.him}. {hero.He} said, 'If I'd known that it was you, I'd have brought a cake.'"`],
    truth: `[own:yes? You never said it. You wish that you had. What you said was "Is there somewhere that I can sit down?"|{hero.first} never said it. {hero.He} never said anything short in {hero.his} life.]`,
    asked: `I said it. I thought of it in the car, that same night, on my way home. There was nobody in the car. It's a good line, it wants somebody to have said it.`,
    hears: `You tell him that it's the best thing in the book. He's quiet for a bit, and then he says it again, with a different hat.`,
    left: { say: `Leave it in.`, hint: `People would say it to you in the street. You'd have to look as if you remembered.`, ends: `You try it out, under your breath, on the refrigerator. It's a very good line.`, jury: 0, his: 0 },
    knowing: { say: `"It was you who said it. Put that."`, hint: `He'd have been funny once, in front of everybody, in print.`, ends: `"Nobody'd believe it," he says. You can hear him typing.`, jury: 0, his: 9 },
    struck: { say: `Cross it out.`, hint: `You'd lose the best thing that you ever said.`, ends: `The page is very quiet without it. You can see why he put it in.`, jury: 0, his: -14 },
    mine: { say: `Put what was really said.`, hint: `It isn't as good.`, ends: `You write it in the margin, small. It isn't as good.`, jury: 1, his: -7, margin: `[own:yes? I asked for a chair.|{hero.He} asked for a chair.]` },
    unread: `You said something very good, that you never said.`,
  },
};
export const is = (k: SlantKey): When => (s) => s.x.slant === k;
export const kindOf = (s: Play, i: number) => String(s.x[`k${i}`]) as SlantKey;
export const list = (s: Play) => Array.from({ length: Number(s.x.pages ?? 0) }, (_, i) => i);
export const undone = (s: Play) => list(s).filter((i) => s.x[`d${i}`] === undefined);
/** Puts one of the pages in front of him: whose it is, who's in it, and what it says. */
export function turnTo(s: Play, i: number) {
  Object.assign(s.x, { cur: i, slant: s.x[`k${i}`], hero: s.x[`h${i}`], own: s.x[`o${i}`], telling: s.x[`l${i}`] }); delete s.x.kin;
  if (s.x[`w${i}`] === undefined) delete s.x.who; else s.x.who = s.x[`w${i}`];
  const who = s.p('who'); if (s.x.slant === 'hadit' && who) { const kin = closeKin(s.w, who).find((q) => isAlive(q) && age(s.w, q) > 17 && q.houseId !== s.you.houseId && !Object.values(s.x).includes(q.id)); if (kin) s.x.kin = kin.id; }
}
