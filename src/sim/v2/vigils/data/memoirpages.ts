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
/** Something that happened: the day, a true sentence with nothing left out, whose it is, and who else was in it. And how it's put: what it
 *  comes under in his index, what anybody would call it, and where he says that he was at the time. */
type Put = readonly [under: string, about: string, stood: string];
interface Fact { day: number; line: string; hero: number; cast: number[]; may: readonly SlantKey[]; put: Put }
export const PAGES = 7;
/** By the story that it comes from, so that no two pages are the same page. */
const PUT: Record<string, Put> = {
  v2_s_tram: ['on the last tram', 'the last tram', 'I was two seats behind, with a newspaper.'], v2_cameras: ['before the Senate', 'the Senate', 'I was sitting just behind. If they ever show the film again, that\'s my ear.'],
  v2_dark: ['in the dark', 'the night that the lights went out', 'I was the one who had the matches.'], v2_lift: ['in a lift', 'the lift', 'I was in the other lift.'], v2_falls: ['at Alder Falls', 'Alder Falls', 'I\'d brought the apples.'],
  v2_rubbish: ['and the rubbish', 'the rubbish', 'I was standing next to it. I\'ve still got the shirt.'], v2_ship: ['at the Narrows', 'the Narrows', 'I was in the boat, holding the lamp.'], v2_supper: ['at supper', 'the supper', 'There were eight of us, if you count me.'],
  v2_ledgers: ['and the bookkeeper', 'the bookkeeper', 'I was in the front row, with a sandwich.'], v2_soup: ['and the soup', 'the soup', 'I was in that line. I went round twice.'], v2_barrels: ['and the barrels', 'the barrels', 'I was in one of them.'],
  v2_candidate: ['on the piers', 'the piers', 'I was at the back, holding somebody\'s hat.'], v2_eight: ['on trial', 'the trial', 'There ought to have been nine, and I was the other one.'], v2_goodsuit: ['and the boss', 'the boss', 'I was the one who\'d pressed the suit.'],
  v2_empty: ['in Northmoor', 'Northmoor', 'I was on the third floor, with a flask.'], v2_flour: ['and the flour', 'the flour', 'I had the other end of the sack.'], v2_chain: ['and the petrol', 'the petrol', 'I was working the pump.'],
  v2_stamps: ['and the ration stamps', 'the ration stamps', 'Somebody had to lick them.'], v2_votes: ['on the night of the count', 'the night of the count', 'I was doing the adding up.'], v2_beside: ['and a friend', 'the friend', 'I was sitting on the other side.'],
  v2_cleanman: ['and the prosecutor', 'the prosecutor', 'I was on the next stool, having an egg.'], v2_road: ['and the road', 'the road', 'I was standing where it goes now.'], v2_oneroom: ['over a shop', 'the night over the shop', 'I was under the billiard table.'],
  v2_lasttable: ['in a diner', 'the diner', 'I was at the counter, with my back to them.'], v2_pour: ['in Ashgrove', 'Ashgrove', 'If you know where to look, that\'s my thumb in the cement.'], v2_recording: ['on tape', 'the tape', 'If you play it slowly you can hear me cough.'],
  v2_sailing: ['in the war', 'the war', 'I was the one with the bow tie.'], v2_voice: ['and a singer', 'the singer', 'I turned the pages.'],
  v2_s_piano: ['and a piano', 'the piano', 'I had the heavy end.'], v2_s_cake: ['and a cake', 'the cake', 'I had two slices.'], v2_s_dog: ['and a dog', 'the dog', 'It knew me.'], v2_s_hat: ['and a hat', 'the hat', 'I\'ve worn it.'],
  v2_s_coat: ['and a coat', 'the coat', 'I was minding the cloakroom.'], v2_s_window: ['in a shop window', 'the picture in the window', 'That\'s me at the back, behind the hat.'], v2_s_tailor: ['and a tailor', 'the tailor', 'I was behind the curtain, in my socks.'],
  v2_s_sauce: ['at dinner', 'the recipe', 'I had a second helping.'], v2_s_parrot: ['and a parrot', 'the parrot', 'It used to do me as well.'], v2_s_santa: ['at Christmas', 'that Christmas', 'I was holding the reindeer.'],
  v2_a_freight: ['and the boats', 'the boats', 'I was on the quay, counting.'], v2_a_village: ['in the old country', 'the old country', 'I was up the bell tower, with the sandwiches.'], v2_a_ear: ['on Isla Dorada', 'Isla Dorada', 'I was in the next room, with a glass against the wall.'],
  v2_a_faraway: ['abroad', 'that business abroad', 'I was carrying the bags.'], v2_a_wontbetold: ['and an honest man', 'the honest man', 'I used to walk him home.'], v2_a_airfield: ['and a field', 'the field', 'I was the one with the torch.'], v2_a_port: ['and the port', 'the port', 'I was on the night shift.'],
  v2_mountains: ['in the mountains', 'the hotel in the mountains', 'I was standing behind the elk.'], v2_innocent: ['and an innocent man', 'the innocent man', 'I was behind a pillar.'], v2_seating: ['at the peace dinner', 'the peace dinner', 'I was the boy on the door. I had the guns on a shelf.'],
  v2_returned: ['and a telegram', 'the telegram', 'I was on the stairs, behind the one with the dog.'], v2_versions: ['and five chairs', 'the five chairs', 'I was in the sixth.'], v2_water: ['on Pier Nine', 'Pier Nine', 'I\'d only gone off the pier for a cigarette.'],
  v2_isle: ['and half of a hotel', 'the hotel', 'I was behind the other palm tree.'], v2_coldcase: ['and some flowers', 'the flowers', 'I was on the next bench.'], v2_s_choir: ['in church', 'that night in church', 'I was in the second row. I was a bit flat.'],
  v2_s_tip: ['and a waitress', 'the waitress', 'I was at the next table, having the veal.'], v2_s_snow: ['in the snow', 'the snow', 'There were seven of them in there, and me.'],
  v2_s_lent: ['and a car', 'the car', 'I was driving.'], v2_s_wrongnumber: ['on the telephone', 'the telephone', 'It was a party line, and I was on it.'],
};
const ELSE = ['I was there.', 'I was as near to it as I am to this typewriter.', 'I was holding the coats.', 'I\'d only stopped in to say hello.'];
const put = (story: string, day: number): Put => PUT[story] ?? [`in ${yearOf(day)}`, String(yearOf(day)), ELSE[day % ELSE.length]];

const ALL: readonly SlantKey[] = ['credit', 'there', 'money', 'cried', 'hadit', 'named', 'saint', 'line'];
const grown = (w: World, p: Person | undefined, day: number) => !!p && day - p.born > 19 * 365;
const killed = (w: World, p: Person | undefined) => !!p && p.died !== undefined && (p.killer !== undefined || p.cause === 'murder');

/** What the city knows of somebody, whether anybody has ever told a story about them or not. */
function known(w: World, p: Person): Fact[] {
  const out: Fact[] = [], n = nm(p), him = p.sex === 'm' ? 'him' : 'her', add = (day: number, line: string, put_: Put, may: readonly SlantKey[], cast: (Person | undefined)[] = []) => { out.push({ day, line, put: put_, hero: p.id, may, cast: cast.flatMap((q) => (q ? [q.id] : [])) }); };
  const mems = Object.values(w.rels).filter((r) => r.a === p.id).flatMap((r) => (r.mems ?? []).map((m) => ({ m, who: P(w, r.b) }))).filter((q) => q.who && !q.m.inherited);
  for (const k of (w.killings ?? []).filter((q) => q.killer === p.id && w.people[q.victim]).slice(-3)) add(k.day, `It was ${n} who killed ${nm(w.people[k.victim])}${k.place ? `, ${k.place}` : ''}.`, [`in ${yearOf(k.day)}`, w.people[k.victim].last, 'I was keeping an eye on the street.'], ['there', 'credit', 'hadit', 'cried', 'line'], [w.people[k.victim]]);
  for (const { m, who } of mems.filter((q) => q.m.act === 'killed_kin' && q.m.victim !== undefined && w.people[q.m.victim]).slice(-2)) { const v = w.people[m.victim!]; add(m.day, `${nm(who)} killed ${nm(v)}, who was ${n}'s ${kinWord(w, p, v) ?? 'own blood'}, and ${n} was told about it at home.`, ['at home', 'the news', 'I was the one who\'d rung.'], ['hadit', 'there', 'cried'], [v]); }
  const up = (p.path ?? []).filter((s) => s.k === 'made' || s.k === 'up').slice(-1)[0]; if (up) add(up.d, `${n} was made ${up.what}.`, ['goes up', 'the promotion', 'I\'d put in a word.'], ['there', 'money', 'cried', 'line', 'credit']);
  const by = mems.find((q) => ['mentored', 'vouched', 'put_name_up'].includes(q.m.act)); if (by) add(by.m.day, `It was ${nm(by.who)} who took ${n} on, and spoke for ${him} when nobody else would have.`, ['starts out', 'the beginning', 'I held the door for the two of them.'], ['named', 'there', 'line'], [by.who]);
  const pal = mems.filter((q) => q.m.act === 'friends' && q.who!.id !== by?.who?.id)[0]; if (pal) add(pal.m.day, `${n} and ${nm(pal.who)} were friends, and nobody could see why.`, ['has a friend', 'the friend', 'I used to sit between them.'], ['named', 'saint', 'there'], [pal.who]);
  const wed = P(w, p.spouse); if (wed && p.wedOn !== undefined) add(p.wedOn, `${n} married ${wed.first}, and there was a band.`, ['gets married', 'the wedding', 'I was with the band. I played the spoons.'], ['there', 'cried', 'line', 'money']);
  const kid = p.children.map((k) => P(w, k)).find((q) => q && q.born < w.day - 400); if (kid) add(kid.born, `${n} had a ${kid.sex === 'm' ? 'son' : 'daughter'}, and called ${kid.sex === 'm' ? 'him' : 'her'} ${kid.first}.`, ['and the baby', 'the baby', 'I was in the corridor, with the cigars.'], ['cried', 'line', 'money']);
  const gone = parents(w, p).find((q) => q?.died !== undefined && q.died - p.born > 12 * 365); if (gone) add(gone.died!, `${n} buried ${nm(gone)}, and stood nearest the hole.`, ['at a funeral', 'the funeral', 'I was holding the umbrella.'], ['cried', 'there', 'line']);
  const o = p.outfitId === null ? undefined : w.outfits[p.outfitId], began = Math.min(w.day - 200, Math.max(p.born + 18 * 365, (p.path ?? []).find((s) => s.k === 'in')?.d ?? 0));
  if (o) add(began, `${n} went to work for ${o.name}.`, ['goes to work', 'the first job', 'I showed {hero.him} where the hats went.'], ['money', 'line', 'credit', 'there']); else add(p.born + 19 * 365, `${n} went to work, and had a clean collar and a lunch in a bag.`, ['goes to work', 'the first job', 'I was at the next desk.'], ['money', 'line', 'there', 'saint']);
  add(Math.min(w.day - 90, p.born + 20 * 365), `${n} lived in ${w.hoods[p.hood]?.name ?? 'New Harrow'}, like a good many other people.`, ['at home', 'the old street', 'I was upstairs. We used to knock.'], ['saint', 'money']);
  add(p.born, `${n} was born in ${yearOf(p.born)}, and the doctor was late.`, ['is born', 'the doctor who was late', 'I was boiling the water.'], ['saint']);
  return out;
}
/** Whoever had the house before him, if he's the kind of player who has buried a few. */
const before = (w: World) => (w.v2?.scenes?.past ?? []).filter((x) => x.line && x.you !== w.player.charId && w.people[x.you]?.houseId === me(w).houseId);

function facts(c: Ctx): Fact[] {
  const { w } = c, ids = (cast: Record<string, unknown>) => Object.values(cast).map(Number).filter((n) => w.people[n] !== undefined && n !== w.player.charId);
  const own: Fact[] = tellings(w, 'v2_memoir').slice(-9).map((t) => ({ day: t.day, line: t.line, put: put(t.story, t.day), hero: t.you, cast: ids(t.cast), may: ALL }));
  const theirs: Fact[] = before(w).slice(-4).map((t) => ({ day: t.day, line: t.line!, put: put(t.story, t.day), hero: t.you, cast: ids(t.cast), may: ['credit', 'there', 'money', 'cried', 'hadit', 'line'] }));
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
    Object.assign(x, { [`k${i}`]: k, [`l${i}`]: `${yearOf(f.day)}. ${line}`, [`u${i}`]: f.put[0], [`b${i}`]: f.put[1], [`s${i}`]: f.put[2], [`h${i}`]: h.id, [`n${i}`]: page, [`v${i}`]: rng.int(0, 1), [`o${i}`]: h.id === w.player.charId ? 'yes' : 'no', ...(who === undefined ? {} : { [`w${i}`]: who }) }); page += rng.int(11, 27);
  });
  x.pages = best.length; x.of = page + rng.int(9, 20);
}

/** What he can do to a page, and what that does: to a jury, and to the old man. */
interface Did { say: string; hint: string; ends: string; jury: number; his: number }
export interface Slant {
  /** How it's put in the index, under his name, and what might make him turn to it. `first` is for what doesn't say which deed it was. */
  index: string; first?: boolean; tempts: string;
  typed: readonly [string, string]; truth: string;
  /** Why he mightn't want to ring up about it. What the old man says about it the first time that he's rung up, what that does (to a jury),
   *  and what he says if he's asked when he's tired. */
  ring: string; asked: string; hears: string; adds?: number; tired: string;
  /** What anybody would do with it, and what a person might do who has heard about it on the telephone. */
  left: Did; knowing: Did; struck: Did; mine: Did & { margin: string };
  /** What's said of it on the last page if he never got as far. */
  unread: string;
}
const T = '{mm_telling} {mm_stood}';
export const SLANTS: Record<SlantKey, Slant> = {
  credit: {
    index: 'wasn\'t there', tempts: `[own:yes? You could have sworn that you were.|Somebody at home has always sworn otherwise.]`,
    typed: [`"${T} {who.He} never liked to talk about it."`, `"${T} {who.He}'d never tell you this {who.self}, so I'm telling you."`],
    truth: `[own:yes? That was you. {captain.He}'s got it right, down to the last word, and put somebody else in it.|That was {hero.first}. You've heard it at home so often that you could have typed it, and it was never about {who.name}.]`,
    ring: `You'd have to say whose it was.`, asked: `{who.first}'s got nothing. Sixty years, and if you ask anybody for a story about {who.him} they look at their shoes. You've got dozens. I gave {who.him} one of yours.`,
    hears: `{captain.He} thinks that it's a very good page. {captain.He} has made {who.him} taller.`,
    tired: `It was {who.first}. Don't tell me who it was. I can see {who.him} doing it.`,
    left: { say: `Leave it as {who.name}'s.`, hint: `[own:yes? You'd have been somewhere else that night. A lawyer would like it.|It'd be somebody else's family who had it.]`, ends: `You read it once more, with {who.first} in it. {who.He}'s better at it than you'd have thought.`, jury: -4, his: 0 },
    knowing: { say: `Let {who.him} have it.`, hint: `You'd have to hear it told, with {who.him} in it.`, ends: `"You won't miss it?" {captain.he} says. You say that you've got others.`, jury: -4, his: 4 },
    struck: { say: `Cross it out.`, hint: `Then it never happened to anybody.`, ends: `The pencil goes through the paper at the word "never". If you hold it up to the lamp you can still see {who.first}, doing it.`, jury: -8, his: -22 },
    mine: { say: `Cross {who.his} name out, and put the right one in.`, hint: `[own:yes? You'd have it back. It'd be in your own writing that it was you.|It'd be {hero.first}'s again, in your writing.]`, ends: `It fits over the top, if you write small. Now there are two people standing on the one line.`, jury: 14, his: -6, margin: `[own:yes? It was me.|It was {hero.first}.]` },
    unread: `It says that it was {who.name}.`,
  },
  there: {
    index: 'with the author', tempts: `You can't think when that would have been.`,
    typed: [`"${T} I said, {hero.first}, for God's sake."`, `"${T} People have asked me how I know. That's how I know."`],
    truth: `[own:yes? All of that's so, up to where {captain.he} comes in. You can still see everybody who was there, and {captain.he} isn't one of them.|All of that's so, up to where {captain.he} comes in. {hero.first} used to say who was there, and counted them on one hand, and it was never {captain.him}.]`,
    ring: `You'd be asking {captain.him} where {captain.he} was.`, asked: `Wasn't I? I've told it that way for years. I can see {hero.his} face. I'd have gone, you know, if anybody had rung me up.`,
    hears: `{captain.He}'d like you to be sure. {captain.He} asks you what the weather was doing, and {captain.he} gets it wrong.`,
    tired: `I was by the window. Was there a window? You tell me where there was a space, and I'll stand in it.`,
    left: { say: `Leave {captain.him} where {captain.he} is.`, hint: `{captain.He}'d be a witness. By the time that anybody asked, {captain.he}'d be a dead one.`, ends: `You leave {captain.him} there. When you read it again, it's hard to see how anybody would have managed without {captain.him}.`, jury: 8, his: 0 },
    knowing: { say: `"You were by the door."`, hint: `{captain.He}'d be in it for good, and you'd be the one who said so.`, ends: `"That's it," {captain.he} says. "By the door." You can hear {captain.him} looking for a pencil.`, jury: 8, his: 8 },
    struck: { say: `Cross {captain.him} out of it.`, hint: `{captain.He}'s in it for two lines. You'd be taking {captain.him} out of the room.`, ends: `It reads better without {captain.him}. It'd be a shorter book, if you went on like that, and it wouldn't be by anybody.`, jury: -4, his: -26 },
    mine: { say: `Put "you weren't there" in the margin.`, hint: `It's true, and it's {captain.his} book.`, ends: `You put a question mark after it, and then you rub the question mark out.`, jury: -2, his: -13, margin: `You weren't there.` },
    unread: `{captain.He}'s in it, and {captain.he} wasn't there.`,
  },
  money: {
    index: 'and money', tempts: `There are people who are paid to read that sort of entry.`,
    typed: [`"${T} There was {big} in it for {hero.him}. I counted it, twice, and {hero.he} stood there and watched my lips."`, `"${T} {hero.He} came out of it with {big}, in a suitcase, and I carried the suitcase."`],
    truth: `[own:yes? If you'd ever seen {big} in one place, you'd remember the furniture.|There's a kitchen table at home that wobbles, and has since {hero.first}'s time. Nobody in that house ever saw {big}.]`,
    ring: `{captain.He}'d only add to it.`, asked: `Well, how much was it? No, don't tell me. Nobody's going to pay for a book where it was a hundred and ten dollars and a ham.`,
    hears: `{captain.He} wants to know if a suitcase would even hold that. You say that it'd depend on the twenties, and you hear {captain.him} type "in twenties".`, adds: 7,
    tired: `It was two suitcases. There was one that I never told anybody about. Did I tell you about it? Don't tell anybody.`,
    left: { say: `Leave the money in.`, hint: `[own:yes? You'd be somebody who'd once had {big}.|There'd be {big} in the family, and nobody could say where.] The tax people read books.`, ends: `You look at the figure for some time. It's nice to have had it, even for a page.`, jury: 14, his: 0 },
    knowing: { say: `"Make it a bigger suitcase."`, hint: `The tax people read books. They might write to {captain.him} first.`, ends: `{captain.He} laughs until {captain.he} has to put the telephone down on something. You wait. It sounds like a blanket.`, jury: 15, his: 6 },
    struck: { say: `Cross out the figure.`, hint: `There'd be a black box where the money was. People like a box.`, ends: `It's a neat black box. You could put any number in it that you liked, and people will.`, jury: -5, his: -14 },
    mine: { say: `Write "Less" over it.`, hint: `It's the truth, and it's only four letters. A jury might ask how much less.`, ends: `"Less." You think about putting how much, and don't.`, jury: 4, his: -4, margin: `Less.` },
    unread: `It says that there was {big} in it, and that {captain.he} counted it.`,
  },
  cried: {
    index: 'cries', tempts: `[own:yes? It must be somebody else of that name.|Nobody has ever told you about that.]`,
    typed: [`"${T} And I'll say this, because nobody else will. Afterwards {hero.he} cried. I gave {hero.him} my own handkerchief, and I've never had it back."`, `"${T} Afterwards I went out to the yard, and {hero.he} was standing there, crying. I said it was the onions. There weren't any onions."`],
    truth: `[own:yes? You didn't. There was something the matter with your eyes that whole year.|{hero.first} never did, that anybody at home knows of. Nobody at home was asked.]`,
    ring: `You'd have to say the word.`, asked: `Well, somebody did. I've got it here in my notes. There were only the two of us. It might have been me.`,
    hears: `You can hear {captain.him} turning over the notes. There's nothing in them about whose handkerchief it was.`,
    tired: `That was somebody's funeral. I've got two nights on the one page. I couldn't tell you which of them this is.`,
    left: { say: `Leave it.`, hint: `[own:yes? People would look at you.|People would look at you, to see if you did.] A jury likes somebody who can cry.`, ends: `You go on to the next page. Then you come back to that one, and read it again, and leave it.`, jury: -4, his: 0 },
    knowing: { say: `[own:yes? "Put down that it was both of us."|"Put down that it was both of you."]`, hint: `Then nobody could say who'd started it.`, ends: `"Both of us," {captain.he} says, writing. "That's better. That's two handkerchiefs."`, jury: -4, his: 7 },
    struck: { say: `Cross it out, hard.`, hint: `Nobody crosses a thing out that hard unless it's so.`, ends: `You've gone over it eleven times. It's the blackest thing on the page. Anybody who opens the book will open it there.`, jury: -1, his: -19 },
    mine: { say: `Put "smoke" in the margin.`, hint: `It's an explanation. Nobody has asked for one.`, ends: `"Smoke," you put. It looks lonely by itself, so you underline it.`, jury: 0, his: -5, margin: `Smoke.` },
    unread: `It says that [own:yes? you|{hero.first}] cried.`,
  },
  hadit: {
    index: 'and {who.name}', tempts: `{who.He}'s dead, and it's a short one.`,
    typed: [`"${T} I'm sorry for the family, but {who.name} had it coming. I'd told {who.him} so myself, that same week, to {who.his} face."`, `"${T} Nobody likes to say it, so I will. {who.name} had it coming. {who.He} asked for it, and I was there when {who.he} asked."`],
    truth: `{who.first} was {mm_whoage}. You've thought about it more than once, and there wasn't anything that {who.he} had coming, except lunch.`,
    ring: `{captain.He}'d have to say why {captain.he} put it.`, asked: `What do you want me to put? That it was for nothing? [kin? {kin.first}'s going to read this. That's {who.his} own {kin.kin}. You ring {kin.him} up, and tell {kin.him} that it was for nothing.|Somebody of {who.his}'ll read this. You ring them up, and tell them that it was for nothing.]`,
    hears: `{captain.He}'s right that it's worse. {captain.He}'s breathing hard, and it isn't all {captain.his} chest.`,
    tired: `Did I put that? I liked {who.first}. I'd never have put that. Read it to me again.`,
    left: { say: `Leave it. It's what people say.`, hint: `[kin? {kin.first} can read. {kin.He}'s {who.first}'s {kin.kin}.|It'd be the only thing that anybody ever printed about {who.him}.]`, ends: `It's what people say about everybody, afterwards. You turn it face down with the others.`, jury: 3, his: 0 },
    knowing: { say: `"Leave it as it is, then."`, hint: `There'd be a reason, and it'd be {who.first}'s own fault.`, ends: `"I don't like it either," {captain.he} says. "I tried it eight ways. It's the only one with a reason in it."`, jury: 3, his: 2 },
    struck: { say: `Cross {who.first} out altogether.`, hint: `{who.He} wouldn't have had it coming. {who.He} wouldn't have been there at all.`, ends: `It takes four strokes. That's one more than it took the first time.`, jury: -7, his: -18 },
    mine: { say: `Put "{who.he} did not" in the margin.`, hint: `It'd be in your own hand, and somebody would want to know how you knew.`, ends: `"{who.He} did not." You press so hard that it comes through on the page about somebody else.`, jury: 11, his: -7, margin: `{who.He} did not.` },
    unread: `It says that {who.name} had it coming.`,
  },
  named: {
    index: 'and {who.name}', tempts: `{who.He}'s alive. There aren't so many people in that index who could still answer a door.`,
    typed: [`"{mm_telling} {who.name} was in it up to the neck, and so was I. Go and ask {who.him}. {who.He} lives in {who.hood}, and {who.his} name's on the bell."`, `"{mm_telling} There were three of us who knew the whole of it, and one was me, and one was {who.name}. {who.He}'s got a nice place in {who.hood} now."`],
    truth: `You look for what's wrong with it. There's always one thing. It takes you two readings to see that this time {captain.he} has got it right.`,
    ring: `You haven't got anything to ask. It's all so.`, asked: `{who.first} asked me to. {who.He}'s been telling people for years, in the {mm_chair}, on the bus, and nobody has ever believed {who.him}. I said that I'd put it in print.`,
    hears: `{captain.He} says that {who.first} wants to know if there'll be a photograph.`,
    tired: `{who.first}? Is {who.he} still with us? Somebody ought to tell {who.him} that {who.he}'s in it.`,
    left: { say: `Leave it. It's true.`, hint: `So a policeman would think, and {who.first} would be easy to find.`, ends: `It's the only one of them without a lie in it. It looks very bare.`, jury: 18, his: 0 },
    knowing: { say: `"Does {who.he} know what it says?"`, hint: `{who.He} asked for it. {who.He} might get more than {who.he} asked for.`, ends: `"I read it to {who.him}," {captain.he} says. "{who.He} wanted it slower."`, jury: 17, his: 5 },
    struck: { say: `Cross out the name.`, hint: `{who.first} would sleep better, if {who.he} knew. {who.He} might not thank you.`, ends: `You do the name, and then you do {who.hood}, and then you go back and do the name again.`, jury: -10, his: -17 },
    mine: { say: `Write "Not {who.him}" beside it.`, hint: `It'd be the only lie in the whole book that was in your handwriting.`, ends: `"Not {who.him}." It looks all right. Your writing goes a bit smaller when you're lying, and you'd never known that before.`, jury: -4, his: -5, margin: `Not {who.him}.` },
    unread: `It says that {who.name} was in it up to the neck, and where {who.he} lives.`,
  },
  saint: {
    index: 'good works of', first: true, tempts: `It's only the one page.`,
    typed: [`"${T} In all the years that I've known the name, I never heard that {hero.he} took a penny that wasn't {hero.his}, or raised a hand to anybody. I'd have been there, if {hero.he} had."`, `"${T} Years after, one Christmas, I saw {hero.him} give away {hero.his} coat. I said, you'll freeze. {hero.He} never took a wrong penny in {hero.his} life."`],
    truth: `[own:yes? You'd like to meet that person. You'd have to be careful what you said.|You've heard a good deal about {hero.first}, and you've never heard that.]`,
    ring: `You'd have to read it to {captain.him}, out loud.`, asked: `I've put a hundred and ninety people in this book, and there isn't one that you'd lend a ladder to. I wanted one. I went through the whole list, and [own:yes? you were|{hero.first} was] the nearest.`,
    hears: `{captain.He} says that it was close, between [own:yes? you|{hero.him}] and a dog.`,
    tired: `I said that about [own:yes? you|{hero.first}]? I must have had a temperature. No, leave it. It's only the one page.`,
    left: { say: `Leave it.`, hint: `[own:yes? It does you nothing but good, and nobody would ever have to know.|It does the family nothing but good, and there's nobody left to ask.]`, ends: `You read it again, slowly. Then you look at the door, in case somebody has come down.`, jury: -9, his: 0 },
    knowing: { say: `"I'll try and catch up with it."`, hint: `You'd have to live with that on the shelf.`, ends: `"There's time," {captain.he} says. "You've got time. I'll leave it in."`, jury: -8, his: 6 },
    struck: { say: `Cross it out.`, hint: `You'd be the first person who ever did that to a page that was kind.`, ends: `It goes on for longer than you'd thought. {captain.He} had taken trouble over it.`, jury: 2, his: -18 },
    mine: { say: `Write "Ask around" at the bottom.`, hint: `Somebody might.`, ends: `"Ask around." You feel better for it. It's the most dangerous thing that you've written all night.`, jury: 11, his: -4, margin: `Ask around.` },
    unread: `It says that [own:yes? you|{hero.first}] never took a wrong penny.`,
  },
  line: {
    index: 'sayings of', first: true, tempts: `There's only one. You can't think what it'd be.`,
    typed: [`"${T} {hero.He} put {hero.his} head round the door, with all of them looking, and {hero.he} said, 'I only came for my hat.'"`, `"${T} They'd all stopped talking. {hero.He} said, 'Don't get up. I counted you from the street.'"`],
    truth: `[own:yes? You never said it. You wish that you had. What you said was "Is there somewhere that I can sit down?"|{hero.first} never said it. {hero.He} never said anything short in {hero.his} life.]`,
    ring: `You only want to know where {captain.he} got it.`, asked: `I said it. I thought of it in the car, that same night, on my way home. There was nobody in the car. It's a good line, it wants somebody to have said it.`,
    hears: `You tell {captain.him} that it's the best thing in the book. {captain.He}'s quiet for a bit, and then {captain.he} says it again, slower.`,
    tired: `I said it. No, hold on. It was the {mm_barber} who said that.`,
    left: { say: `Leave it in.`, hint: `[own:yes? People would say it to you in the street. You'd have to look as if you remembered.|People would say it to you in the street, as if it ran in the family.]`, ends: `You try it out, under your breath, on the refrigerator. It's a very good line.`, jury: 0, his: 0 },
    knowing: { say: `"It was you who said it. Put that."`, hint: `{captain.He}'d have been funny once, in front of everybody, in print.`, ends: `"Nobody'd believe it," {captain.he} says. You can hear {captain.him} typing.`, jury: 0, his: 9 },
    struck: { say: `Cross it out.`, hint: `[own:yes? You'd lose the best thing that you ever said.|{hero.first} would lose the best thing that {hero.he} ever said.]`, ends: `The page is very quiet without it. You can see why {captain.he} put it in.`, jury: 0, his: -20 },
    mine: { say: `Put what was really said.`, hint: `It isn't as good.`, ends: `You write it in the margin, small. It isn't as good.`, jury: 1, his: -7, margin: `[own:yes? I asked for a chair.|{hero.He} asked for a chair.]` },
    unread: `There's something very good in it, that [own:yes? you|{hero.first}] never said.`,
  },
};
/** How a page stands in the index, under whoever's name it is. */
export function entry(s: Play, i: number): string {
  const l = SLANTS[kindOf(s, i)], w = s.x[`w${i}`] === undefined ? undefined : s.person(Number(s.x[`w${i}`])), what = l.index.replace('{who.name}', w ? nm(w) : 'somebody'), under = String(s.x[`u${i}`]), h = s.person(Number(s.x[`h${i}`]));
  return `${s.x[`o${i}`] === 'yes' ? '' : `${h?.first ?? ''}, `}${l.first ? what : `${under}, ${what}`}, ${s.x[`n${i}`]}`;
}
export const is = (k: SlantKey): When => (s) => s.x.slant === k;
export const kindOf = (s: Play, i: number) => String(s.x[`k${i}`]) as SlantKey;
export const list = (s: Play) => Array.from({ length: Number(s.x.pages ?? 0) }, (_, i) => i);
export const undone = (s: Play) => list(s).filter((i) => s.x[`d${i}`] === undefined);
/** Puts one of the pages in front of him: whose it is, who's in it, and what it says. */
export function turnTo(s: Play, i: number) {
  Object.assign(s.x, { cur: i, slant: s.x[`k${i}`], hero: s.x[`h${i}`], own: s.x[`o${i}`], telling: s.x[`l${i}`], about: s.x[`b${i}`] }); s.x.stood = s.say(String(s.x[`s${i}`])); delete s.x.kin;
  if (s.x[`w${i}`] === undefined) delete s.x.who; else s.x.who = s.x[`w${i}`];
  const who = s.p('who'); if (s.x.slant === 'hadit' && who) { const kin = closeKin(s.w, who).find((q) => isAlive(q) && age(s.w, q) > 17 && q.first !== who.first && q.houseId !== s.you.houseId && !Object.values(s.x).includes(q.id)); if (kin) s.x.kin = kin.id; }
}
