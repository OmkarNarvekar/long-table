// What the player can do for somebody he has inside. Each thing helps one of the three figures and costs something in another: money gets a name on
// to a list and gets it talked about, and a Sunday dinner is remembered by him and by the man across the street.
import type { Outfit, Person, Placed, World } from '../types';
import { has, isInside, loyalty, P, remember, skill, type Ctx } from '../world';
import { addHeat, addOutfitHeat } from '../law';
import { mine, pinch, telling } from '../force/kit';
import { keepCost, volunteers, whisper } from '../force/collar';
import { members } from '../outfits';
import { moveSentiment, sentiment } from '../street';
import { chron } from '../world';
import { He, he, him, His, his, nm } from '../text';
import { NAMEMAKER } from './data';
import { friendsIn, ladderOf, lim, man, money, move, nextOf, note, others, outfit, over, placed, price, rest, resting, rungOf, short, spend, you } from './kit';
import { officeName } from '../seats';

export interface Sub { key: string; label: string; hint?: string }
export interface Deed { key: string; label: string; hint: string; hours: number; price?: number; odds?: number; block?: string; subs?: Sub[]; hard?: boolean; run: (c: Ctx, arg?: string) => string }

const fill = (p: Person, s: string) => s.replace(/\{(he|him|his|He|His)\}/g, (_, k: string) => ({ he: he(p), him: him(p), his: his(p), He: He(p), His: His(p) })[k]!);
const soon = (w: World, m: Placed, k: string, p: Person, why = `You did that for ${him(p)} not long ago.`) => (resting(w, m, k) ? why : undefined);

/** Who could put in a word about the list: somebody of his who stands higher, somebody at City Hall, or an office that is his. */
export function voices(w: World, m: Placed): { id: number; p: Person; m?: Placed; as: string }[] {
  const mine_ = [...over(w, m), ...(m.path === 'politics' ? [] : placed(w, 'politics').filter((x) => x.rung >= 2))].filter((x) => !resting(w, x, 'word')).sort((a, b) => b.rung - a.rung).map((x) => ({ id: x.who, p: man(w, x), m: x, as: rungOf(x).is }));
  return [...mine_, ...friendsIn(w, m.path).filter(({ p }) => (w.player.cool?.[`plw:${p.id}`] ?? 0) <= w.day).map(({ s, p }) => ({ id: p.id, p, as: `the ${officeName(s.title)}` }))].slice(0, 6);
}
/** What the man who keeps the list would want. */
export const listPrice = (w: World, m: Placed) => price(w, 300 * (m.rung + 0.5) ** 1.35);

/** What makes his name, ladder by ladder. */
function namemaker(w: World, m: Placed): Deed {
  const p = man(w, m), t = NAMEMAKER[m.path], base = { key: 'name', label: fill(p, t.label), hint: fill(p, t.hint), block: soon(w, m, 'name', p, `${He(p)} has had one of those this year.`) };
  const o = outfit(w), mi = mine(w);
  const done = (c: Ctx, n: number, talk = 3) => { rest(w, m, 'name', 300); move(m, { record: n, tie: 3, talk }); void c; };
  switch (m.path) {
    case 'police': {
      const vs = mi ? volunteers(w, mi, 2) : [], rs = mi ? others(w, 3).filter((x) => face(w, x)) : [];
      return { ...base, hours: 3, subs: [
        ...rs.map((r) => ({ key: `o${r.id}`, label: `One of ${r.name}’s`, hint: 'The best there is. If it’s traced, it was you who told a policeman.' })),
        ...vs.map((q) => ({ key: `v${q.id}`, label: nm(q), hint: `Yours. Half a year inside, and ${money(keepCost(w, q) * 2)} for ${his(q)} people.` })),
        { key: 'boy', label: 'The boy who robs the shops', hint: 'A small one. Nobody will miss him but his mother.' },
      ], run: (c, arg = 'boy') => {
        const r = arg[0] === 'o' ? w.outfits[Number(arg.slice(1))] : undefined, x = r && face(w, r), q = arg[0] === 'v' ? P(w, Number(arg.slice(1))) : undefined;
        if (x && r && mi) {
          pinch(c, x, c.rng.int(120, 280)); whisper(w, 9); done(c, 24, 2); const traced = c.rng.chance(0.16);
          if (traced) { (r.grudges ??= {})[mi.o.id] = (r.grudges[mi.o.id] ?? 0) + 20; remember(w, x.id, you(w).id, { kind: 'betrayal', act: 'gave_to_the_police', w: 26 }); }
          chron(w, { kind: 'law', text: `${nm(p)}, ${rungOf(m).is}, recognised ${nm(x)} of ${r.name} in a picture house and arrested ${him(x)} before the second feature.`, people: [x.id, p.id], houses: [x.houseId], weight: 2, public: true });
          return `You told ${him(p)} about a picture house, and the third row, and ${nm(x)}, who likes a cowboy. ${He(p)} waited until the horse was all right. It was in the Clarion, with ${his(p)} name spelled properly.${traced ? ` The girl in the ticket booth is somebody’s cousin, and she saw who telephoned.` : ''}`;
        }
        if (q && !isInside(w, q)) { const n = keepCost(w, q) * 2; if (short(w, n)) return short(w, n)!; spend(w, n, `${nm(q)}’s people, while ${he(q)}’s away`); pinch(c, q, c.rng.int(130, 200)); remember(w, q.id, you(w).id, { kind: 'debt', act: 'looked_after_inside', w: 9 }); done(c, 19); return `${nm(q)} ran four blocks, to make it look right, and then sat down on a step and waited for ${him(p)} to catch up. They had a cigarette before the wagon came. ${He(p)} has a commendation. ${q.first} has a cell with a window.`; }
        done(c, 9, 1); return telling(c, 'pl:boy', [
          () => `${He(p)} found him in a cellar with eleven toasters. He’s fourteen. The judge sent him to an aunt in the country, and the shopkeepers sent ${him(p)} a ham.`,
          () => `He was halfway through the window of a hat shop, and stuck. ${He(p)} arrested the half that ${he(p)} could reach. It counts as one.`,
          () => `He’d kept a list of what he took, and from whom, in case he was ever sorry. ${He(p)} read it out in court, and the whole street came to hear if they were in it.`,
        ]);
      } };
    }
    case 'press': {
      const rs = others(w, 3);
      return { ...base, hours: 2, block: base.block ?? (rs.length ? undefined : 'You don’t know anything about anybody.'), subs: rs.map((r) => ({ key: `o${r.id}`, label: `Something about ${r.name}`, hint: 'They’ll be hotter for it, and they’ll wonder who talks.' })), run: (c, arg) => {
        const r = (arg && w.outfits[Number(arg.slice(1))]) || rs[0]; addOutfitHeat(r, 8); if (mi) whisper(w, 5); done(c, 20);
        const traced = o && c.rng.chance(0.14); if (traced) (r.grudges ??= {})[o!.id] = (r.grudges[o!.id] ?? 0) + 14;
        chron(w, { kind: 'law', text: `A story by ${nm(p)} asked where ${r.name} get their money, and printed four addresses.`, people: [p.id], houses: [], weight: 2, public: true });
        return `You gave ${him(p)} four addresses and a laundry ticket. ${He(p)} wrote it in a night, and it ran with ${his(p)} name over it, and under that a photograph of a very surprised laundry. ${r.name} have bought every copy on their own street.${traced ? ' They’ve worked out who knew about the laundry.' : ''}`;
      } };
    }
    case 'politics': {
      const s = o && sentiment(w, you(w).hood, o.id), liked = Math.max(0, s?.respect ?? 8);
      return { ...base, hours: 4, hint: `${base.hint} ${liked >= 40 ? 'They’d vote for your dog.' : liked >= 15 ? 'Some of them will come out.' : 'It won’t be many.'}`, run: (c) => {
        done(c, 8 + Math.min(18, liked * 0.35), 4); if (o) moveSentiment(w, you(w).hood, o.id, 1, 0);
        return liked >= 15 ? telling(c, 'pl:vote', [
          () => `You had the whole of the avenue out by ten, in its good coat. An old man who’d been dead since March voted twice, and nobody could say he hadn’t. The committee has asked who ${p.first} is.`,
          () => `You sent cars for the ones who couldn’t walk, and then for the ones who could and wanted a ride in a car. The count was up by three hundred. ${p.first}’s name was read out, and ${he(p)} stood up too soon.`,
        ]) : `You knocked on two hundred doors. Nineteen people came, and four of them were from the wrong ward. ${p.first} says nineteen is nineteen.`;
      } };
    }
    case 'union': { const n = price(w, 110); return { ...base, hours: 3, price: n, block: base.block ?? short(w, n), run: (c) => { spend(w, n, 'a trouble that somebody could settle'); done(c, 18, 4); return telling(c, 'pl:settle', [
      () => `On Tuesday sixty men sat down on their own hooks and wouldn’t say why. Three foremen shouted at them. Then ${p.first} walked over and said four words, and they got up. Nobody has worked out the words. They were “Joe says that’ll do”.`,
      () => `The cook had put something in the soup, or that’s what was said, and nobody would go down the hold until it was looked into. ${p.first} ate a bowl of it in front of everybody and asked for another. There was nothing in it. ${He(p)} knew there wasn’t.`,
    ]); } }; }
    case 'law': { const n = price(w, 130); return { ...base, hours: 2, price: n, block: base.block ?? short(w, n), run: (c) => { spend(w, n, 'four witnesses, and their carfare'); done(c, 18); return telling(c, 'pl:case', [
      () => `Four people saw him, and one of them was a nun. He had the candlesticks under his bed. ${p.first} spoke for eleven minutes and the jury was out for nine. The judge said it was a pleasure, and wrote ${his(p)} name on his blotter.`,
      () => `The accused came to court in the coat that he was accused of stealing. ${p.first} asked him to turn round, and there was the ticket. They tell it at the Bar Association now, and it’s got a hat in it as well.`,
    ]); } }; }
    default: { const n = price(w, 80); return { ...base, hours: 2, price: n, block: base.block ?? short(w, n), run: (c) => { spend(w, n, 'a quiet season on one block'); done(c, 17); return telling(c, 'pl:quiet', [
      () => `There wasn’t a cut lip on ${his(p)} block from the first of the month to the end of the season. Somebody started a chess club. The warden came down to look at it, and thought that it was a trick, and went away and wrote a letter.`,
      () => `On every other block they threw their plates. On ${his(p)} they passed them up, scraped. The warden asked ${him(p)} how it was done, and ${p.first} said that ${he(p)} listened to them. ${He(p)} does, too. They tell ${him(p)} when.`,
    ]); } }; }
  }
}
const face = (w: World, o: Outfit): Person | undefined => members(w, o).filter((k) => (k.rank === 'soldier' || k.rank === 'associate') && !isInside(w, k)).sort((a, b) => b.standing - a.standing || a.id - b.id)[1];

/** Everything that could be done for him today. */
export function helps(w: World, m: Placed): Deed[] {
  const p = man(w, m), n = nextOf(m), t = ladderOf(m), me = you(w), out: Deed[] = [], clean = has(p, 'honest');
  if (m.list !== undefined && n) {
    const cash = listPrice(w, m), vs = voices(w, m);
    out.push({ key: 'word', label: 'Have somebody speak for {him}', hint: vs.length ? 'It costs no money. Whoever speaks is noticed speaking.' : '', hours: 1, block: resting(w, m, 'spoken') ? `Somebody has spoken for ${him(p)} already.` : vs.length ? undefined : 'You have nobody high enough to ask.', subs: vs.map((v) => ({ key: String(v.id), label: nm(v.p), hint: `${v.as[0].toUpperCase()}${v.as.slice(1)}` })), run: (c, arg) => speak(c, m, Number(arg ?? vs[0].id)) });
    out.push({ key: 'buy', label: `Pay ${t.keeper}`, hint: `The surest way up. ${He(p)}’ll always have been somebody who was paid for.`, hours: 1, price: cash, block: resting(w, m, 'bought') ? 'You’ve paid already. He’d only take it again.' : clean && m.record >= 40 ? `${He(p)}’s asked you not to.` : short(w, cash), run: (c) => payList(c, m) });
  }
  if (n && m.rung >= 0) out.push(namemaker(w, m));
  if (n) { const cost = price(w, 45 + m.rung * 25); out.push({ key: 'coach', label: m.rung === 0 ? 'Pay for somebody to sit with {him}' : 'Send {him} to night school', hint: 'Slow and honest. Nobody ever lost a place by knowing the book.', hours: 1, price: cost, block: soon(w, m, 'coach', p, 'The course runs until next year.') ?? short(w, cost), run: (c) => { spend(w, cost, `night school for ${nm(p)}`); rest(w, m, 'coach', 360); move(m, { record: 10, tie: 3 }); return telling(c, 'pl:coach', [
    () => `There’s a room over a bank where a retired inspector teaches people how to pass things. ${p.first} goes on Mondays and Thursdays. ${He(p)} falls asleep on the streetcar home with the book open on ${his(p)} face, and the conductor knows the stop.`,
    () => `It’s two nights a week, with a man who smokes a pipe and asks trick questions. ${p.first} has started asking them at dinner. Nobody at home can answer a thing now without looking for the trick.`,
    () => `${He(p)} came out of the first lesson with a list of forty Latin words, and not one of them is any use in the street. They’ll be in the examination, though. They always are.`,
  ]); } }); }
  out.push({ key: 'dinner', label: 'Have {him} to Sunday dinner', hint: m.rung >= 3 ? `${He(p)}’ll think more of you. So will whoever’s writing down the cars.` : `${He(p)}’ll think more of you, and it’ll be seen.`, hours: 2, block: soon(w, m, 'dinner', p, `${He(p)} was at your table only the other week.`), run: (c) => { rest(w, m, 'dinner', 120); move(m, { tie: 9, talk: 3 + m.rung }); remember(w, p.id, me.id, { kind: 'bond', act: 'sunday_dinner', w: 6 }); return telling(c, 'pl:dinner', [
    () => `${p.first} brought a cake from the good place and wouldn’t sit with ${his(p)} back to the window. Somebody’s aunt asked what ${he(p)} did these days. Everybody looked at their plates, and then ${he(p)} told her, and she said that was nice, and was there a pension.`,
    () => `${He(p)} took ${his(p)} jacket off by the second course and ${his(p)} tie off by the third. ${He(p)} does everybody up there, with the voices. You laughed until somebody had to hit you on the back.`,
    () => `There were fourteen at the table. ${p.first} washed up, and nobody could stop ${him(p)}. ${He(p)} said it was the only thing ${he(p)}’d done all week where you could see afterwards that it had been done.`,
    () => `${He(p)} came late and left early, by the back. In between ${he(p)} ate for two, and told you, over the dishes, that there’s nobody up there ${he(p)} can talk to. Then ${he(p)} talked until ten.`,
  ]); } });
  { const cost = price(w, 70 + m.rung * 40); out.push({ key: 'gift', label: 'See that {he} doesn’t want for anything', hint: clean ? `A doctor’s bill, or the rent. ${He(p)} won’t take an envelope.` : 'An envelope, and no questions. It can be counted, if anybody ever counts.', hours: 1, price: cost, block: soon(w, m, 'gift', p) ?? short(w, cost), run: (c) => { spend(w, cost, `something for ${nm(p)}`); rest(w, m, 'gift', 150); move(m, { tie: 8, bent: clean ? 0 : 4, talk: 2 }); p.wealth += clean ? 0 : cost; return clean ? `The dentist told ${him(p)} that it had been seen to. ${He(p)} came round to say that ${he(p)} couldn’t accept it, with a whole new tooth in the front, and then ${he(p)} accepted it.` : telling(c, 'pl:gift', [
    () => `${He(p)} put it in ${his(p)} hat, and put the hat on. It’s what they pay ${him(p)} in two months, and they make ${him(p)} sign for that.`,
    () => `${He(p)} said ${he(p)} couldn’t, and you said of course not, and you both looked at the envelope for a while. When you’d been to see about the coffee it wasn’t there.`,
    () => `There’s a new stove in ${his(p)} kitchen. ${His(p)} neighbours have been in to look at it. ${He(p)}’s told them that it was on sale, and where.`,
  ]); } }); }
  if (m.talk >= 12) out.push({ key: 'away', label: 'Don’t know {him} for a while', hint: 'You pass in the street and look at the sky. People stop remarking on it. So does {he}.', hours: 1, block: soon(w, m, 'away', p, 'You aren’t speaking as it is.'), run: (c) => { rest(w, m, 'away', 200); rest(w, m, 'dinner', 90); move(m, { talk: -20, tie: -5 }); return telling(c, 'pl:away', [
    () => `You passed ${him(p)} outside the bank and neither of you saw the other. ${He(p)} did it very well. ${He(p)} did it so well that you went home and thought about it.`,
    () => `At a wedding in the spring they’d put you at the same table. ${p.first} told the usher in a loud voice that there must be some mistake. People heard. That was what it was for.`,
  ]); } });
  out.push({ key: 'free', label: 'Tell {him} {he} owes you nothing', hint: 'You let go of {him}. {He} keeps whatever {he} has, and goes on up or doesn’t, and there’ll be somebody up there who thinks well of you.', hours: 1, hard: true, run: () => letGo(w, m) });
  return out.map((d) => ({ ...d, label: fill(p, d.label), hint: fill(p, d.hint) }));
}
/** Nobody is asked for anything again. He is a friend with a good job. */
export function letGo(w: World, m: Placed): string {
  const p = man(w, m); m.left = { day: w.day, how: 'you let him go his own way'.replace('him', him(p)).replace('his', his(p)) }; m.list = undefined;
  if (p.career) { p.career = { ...p.career, mine: undefined, by: undefined, step: Math.min(3, p.career.step) }; }
  remember(w, p.id, you(w).id, { kind: 'esteem', act: 'let_me_go', w: 24 }); you(w).rep.honour = Math.min(100, you(w).rep.honour + 3);
  return `${He(p)} didn’t say anything. Then ${he(p)} said that nobody had ever told ${him(p)} that before, and that ${he(p)} didn’t know what to do with ${his(p)} hands. ${He(p)}’ll come to dinner, ${he(p)} says, if that’s still all right. It’d only be dinner.`;
}
/** Somebody higher up says the name out loud. */
export function speak(c: Ctx, m: Placed, by: number): string {
  const { w } = c, p = man(w, m), v = voices(w, m).find((x) => x.id === by); if (!v) return 'There’s nobody to ask just now.';
  m.help = (m.help ?? 0) + 0.24; rest(w, m, 'spoken', 200); move(m, { talk: 3, tie: 3 });
  if (v.m) { rest(w, v.m, 'word', 500); move(v.m, { talk: 6, tie: -2 }); note(w, v.m, `Spoke for ${nm(p)}.`); } else (w.player.cool ??= {})[`plw:${v.id}`] = w.day + 500;
  return telling(c, 'pl:speak', [
    () => `${nm(v.p)} had lunch with ${ladderOf(m).keeper}, and over the cheese ${he(v.p)} said that there was a ${p.sex === 'f' ? 'young woman' : 'fellow'} called ${p.last}. That was all. ${He(v.p)} didn’t say it until the cheese.`,
    () => `${nm(v.p)} wrote a letter, on the good paper. It says that ${he(v.p)} has no particular interest in ${nm(p)}. Nobody in the building has ever had a letter like that about somebody that nobody was interested in.`,
  ]);
}
/** Money, to whoever keeps the list. */
export function payList(c: Ctx, m: Placed): string {
  const { w } = c, p = man(w, m), n = listPrice(w, m), no = short(w, n); if (no) return no;
  spend(w, n, `${ladderOf(m).keeper}, about a list`); m.help = (m.help ?? 0) + 0.3; rest(w, m, 'bought', 200); move(m, { talk: 9, bent: 8, tie: 4 });
  return telling(c, 'pl:buy', [
    () => `He never touched it. He opened a drawer with his foot and went on talking about his tomatoes, and when you’d gone past the desk he closed it again. ${p.last}, he said. Was that with one L or two?`,
    () => `It was handed over in a church, at the back, in a hymn book, and he sang the whole of the hymn first. He has a good voice. He says there’s no such thing as a sure place, but that he’s never been wrong yet.`,
    () => `He counted it, and then he told you about the others on the list, and what they’d each been good for. It was all meant kindly. ${nm(p)} isn’t at the top, but ${he(p)} can see it from there.`,
  ]);
}
