// The letters about how the house is run (see gripes.ts): a capo has come to the player, who is the boss, with a complaint, and a
// player who is a capo himself has one of his own. Also what the Family page shows and does about them.
import { anew } from './again';
import { raise } from './events';
import { bossWould, bloodPrice, carePrice, crewsOf, doFix, drugSide, fixesFor, gripeHooks, gripeLine, gripesOf, gripeWord, HEARD, rateOf, warBill, type FixKey } from './gripes';
import { members } from './outfits';
import { first, He, he, him, his, nm, numberWord } from './text';
import type { GripeKey, Outfit, Person, World } from './types';
import { ref } from './view';
import type { GripesView } from './viewtypes';
import { chron, has, isAlive, isInside, loyalty, noHours, P, skill, spendHours, type Ctx } from './world';

type X = Record<string, number | string>;
const me = (w: World) => w.people[w.player.charId];
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
const pct = (n: number) => `${Math.round(n * 100)}%`;
const cash$ = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;
const gone = 'It had settled itself before the letter was opened.';

export const GRIPE_TITLE: Record<GripeKey, string> = { cut: 'The cut', outgrown: 'A crew grown too big', war: 'The price of the war', drugs: 'Drugs', inside: 'The men inside' };

/** The player's own house, if he is the boss of it, or his house and his boss if he is a capo in it. */
const house = (w: World): Outfit | undefined => { const p = me(w); return p && isAlive(p) && p.outfitId !== null ? w.outfits[p.outfitId] : undefined; };
/** The capo a letter to the boss is about, while he still has the complaint. */
export function asker(c: Ctx, x: X): { o: Outfit; k: Person; key: GripeKey } | undefined {
  const o = house(c.w), k = P(c.w, Number(x.who)), key = x.key as GripeKey;
  return o && o.boss === me(c.w).id && isAlive(k) && k.outfitId === o.id && k.rank === 'capo' && (k.gripes?.[key] ?? 0) >= HEARD ? { o, k, key } : undefined;
}
export function mine(c: Ctx, x: X): { o: Outfit; k: Person; b: Person; key: GripeKey } | undefined {
  const o = house(c.w), k = me(c.w), b = o && P(c.w, o.boss), key = x.key as GripeKey;
  return o && k.rank === 'capo' && isAlive(b) && b.id !== k.id && (k.gripes?.[key] ?? 0) >= HEARD ? { o, k, b, key } : undefined;
}


/** The player's own complaint, in his own head. */
export function mineText(w: World, o: Outfit, k: Person, b: Person, key: GripeKey): string {
  const g = crewsOf(w, o).get(k.id);
  switch (key) {
    case 'cut': return `Your places brought in ${cash$(g?.earned ?? 0)} last month and ${pct(rateOf(o, k.id))} of it went up the stairs to ${nm(b)}. You've seen the stairs. Nobody has painted them.`;
    case 'outgrown': return `You have ${numberWord(g?.men.length ?? 0)} ${g?.men.length === 1 ? 'man' : 'men'} and ${numberWord(g?.places.length ?? 0)} ${g?.places.length === 1 ? 'place' : 'places'}, and you still wait in the front room with everybody else when ${nm(b)} is on the telephone.`;
    case 'war': { const x = warBill(w, o, k), lost = [x.men ? (x.men === 1 ? 'one man' : `${numberWord(x.men)} men`) : '', x.places ? (x.places === 1 ? 'one place' : `${numberWord(x.places)} places`) : ''].filter(Boolean).join(' and '); return `${lost ? `The war has cost your crew ${lost}.` : 'The war is being fought on your streets.'} You weren't in the room when it was decided. ${nm(b)} was, and so was a plate of clams.`; }
    case 'drugs': return drugSide(w, k).hates ? `The house is selling powder. You found out what your nephew was carrying by picking up his coat. ${nm(b)} says it's a business like any other.` : `There's money in powder, and ${nm(b)} won't have it in the house. You have counted what it would come to. You have counted it more than once.`;
    case 'inside': { const n = g?.men.filter((x) => isInside(w, x)).length ?? 0; if (!n) return `You have had men inside, and nobody sent their wives anything. You did, out of your own pocket. ${nm(b)} asked how they were keeping.`; return `${n === 1 ? 'One of your men is' : `${numberWord(n).replace(/^./, (m) => m.toUpperCase())} of your men are`} inside, and nobody has sent ${n === 1 ? 'his wife' : 'their wives'} anything. You have, out of your own pocket. ${nm(b)} asked how they were keeping.`; }
  }
}
/** What came of it, told to the capo who asked. */
function granted(c: Ctx, o: Outfit, k: Person, b: Person, key: GripeKey, fix: FixKey, paid: number): string {
  const { w } = c, B = first(b), told = (...all: string[]) => all[anew(c, `mine:${fix}`, all.map((_, i) => i))];
  switch (fix) {
    case 'rate': return told(`${B} moved the salt out of the way and wrote ${pct(rateOf(o, k.id))} on the tablecloth. "That's you," ${he(b)} said. "Don't tell the others." The others knew by Friday.`, `${B} let you talk, and then held up some fingers. It took you a moment to count them. ${pct(rateOf(o, k.id))}, and you said thank you to a hand.`);
    case 'lower': return `${B} thought about it for a week and then took the whole house down to ${pct(o.kickup)}. The other capos bought you a drink. ${B} watched them do it.`;
    case 'place': return `${B} gave you a place to run and threw you the keys across the table. You caught them, luckily.`;
    case 'up': return `${B} said there was a chair, and that you should think about it before you sat in it.`;
    case 'trim': return `${B} said it sounded like a lot of work for one person.`;
    case 'say': return told(`${B} moved you two chairs up the table and asked what you thought. You had thought about it so long you couldn't remember how it started.`, `"Sit here," said ${B}, and somebody had to get up. You have the first word on your own streets now, and a view of the kitchen.`);
    case 'blood': return `${B} opened the safe with ${his(b)} back to you and counted out ${cash$(paid)}. You took it round to the houses yourself. One of them gave it back, and you had to leave it on the hall table.`;
    case 'care': return `${B} paid a year of it in advance, the lawyer and the wives both. You took the envelopes round on Sunday and were given cake at every stop.`;
    case 'away': return `${B} said the rule was the rule. Then ${he(b)} said ${he(b)} never goes down to your end of ${w.hoods[k.hood]?.name ?? 'the city'}, and asked for the bread.`;
    case 'allow': return `${B} said all right. The whole house can deal. It took ${him(b)} four minutes to decide, and you'd brought a list.`;
    case 'stop': case 'forbid': return `${B} put a stop to it, at the table, in front of everybody. Two of the young ones have not looked at you since.`;
    case 'no': return told(
      key === 'outgrown' ? `${B} said you were doing very well where you were. ${B} said it was a compliment.` : `${B} heard you out. Then ${he(b)} said times were hard for everybody, and ${he(b)} was wearing a new watch.`,
      `${B} said that ${he(b)} was glad you'd come to ${him(b)} with it. That was the whole answer, and you were on the stairs before you knew that.`,
      `"Who else feels like this?" said ${B}. You said nobody. ${He(b)} waited, with a pencil, and you said nobody again.`,
      `${B} told you a story about the old days, with a cart in it, and it went on for a quarter of an hour. When it was over you thanked ${him(b)}. You have been trying to work out since what the cart was.`);
  }
}

/** The chance a boss gives a capo what he asks for. */
export const askOdds = (w: World, b: Person, k: Person) => clamp(0.34 + loyalty(w, b.id, k.id) / 170 + skill(k, 'presence') * 0.018 + k.standing / 500 - (has(b, 'greedy') ? 0.12 : 0) - (has(b, 'ruthless') ? 0.05 : 0), 0.12, 0.85);

export function askBoss(c: Ctx, m: { o: Outfit; k: Person; b: Person; key: GripeKey }): string {
  const { w } = c, { o, k, b, key } = m;
  k.askedBoss = w.day;
  let fix: FixKey = 'no';
  if (c.rng.chance(askOdds(w, b, k))) fix = bossWould(c, o, b, k, key);
  const paid = key === 'war' ? bloodPrice(w, o, k) : carePrice(w, o, k);
  doFix(c, o, k, key, fix);
  return granted(c, o, k, b, key, fix, paid);
}

export function wireGripes() {
  gripeHooks.raise = (c, kind, ctx) => raise(c, kind, ctx);
}

// ---------------------------------------------------------------- the Family page

/** What the capos have against the house: every one that can be heard about for a boss, his own for a capo. */
export function gripesView(w: World): GripesView | undefined {
  const p = me(w), o = house(w);
  if (!p || !o || o.dissolved) return undefined;
  const b = P(w, o.boss), ap = w.player.ap ?? 0, shut = isInside(w, p) ? 'Not from where you are.' : ap < 1 ? noHours(1) : undefined;
  if (o.boss === p.id) {
    const rows = members(w, o).filter((k) => k.rank === 'capo').flatMap((k) => gripesOf(k).slice(0, 2).map((g) => ({
      who: ref(w, k), key: g.key, title: GRIPE_TITLE[g.key], word: gripeWord(g.n), n: Math.round(g.n), line: gripeLine(w, o, k, g.key),
      fixes: fixesFor(w, o, k, g.key).filter((f) => f.key !== 'no').map((f) => ({ key: f.key, label: f.label, hint: f.hint, bar: f.bar ?? shut })),
    }))).sort((x, y) => y.n - x.n || x.who.id - y.who.id);
    return { boss: true, rows };
  }
  if (p.rank !== 'capo' || !isAlive(b)) return undefined;
  const wait = (p.askedBoss ?? -1e9) + 180 > w.day ? `You've had your say. ${first(b)} won't hear it again this season.` : undefined;
  return {
    boss: false,
    rows: gripesOf(p).map((g) => ({
      who: ref(w, p), key: g.key, title: GRIPE_TITLE[g.key], word: gripeWord(g.n), n: Math.round(g.n), line: mineText(w, o, p, b, g.key),
      fixes: [{ key: 'ask', label: `Take it to ${first(b)}`, hint: `About ${pct(askOdds(w, b, p))} that ${he(b)} listens.`, bar: wait ?? shut }],
    })),
  };
}

export function gripeAct(c: Ctx, x: { who: number; key: GripeKey; fix: string }): string {
  const { w } = c, row = gripesView(w)?.rows.find((r) => r.who.id === x.who && r.key === x.key), f = row?.fixes.find((y) => y.key === x.fix);
  if (!row || !f) return 'The moment for that has gone.';
  if (f.bar) return f.bar;
  spendHours(w, 1);
  let text: string;
  if (x.fix === 'ask') { const m = mine(c, { key: x.key }); text = m ? askBoss(c, m) : gone; }
  else { const a = asker(c, { who: x.who, key: x.key }); text = a ? doFix(c, a.o, a.k, a.key, x.fix as FixKey) : gone; }
  w.pending = w.pending.filter((d) => !(d.kind === 'gripe_ask' && Number(d.ctx?.who) === x.who && d.ctx?.key === x.key));
  chron(w, { kind: 'action', text, people: [me(w).id, ...(x.who !== me(w).id ? [x.who] : [])], houses: [me(w).houseId], weight: 1, public: false });
  return text;
}
