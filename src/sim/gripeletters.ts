// The letters about how the house is run (see gripes.ts): a capo has come to the player, who is the boss, with a complaint, and a
// player who is a capo himself has one of his own. Also what the Family page shows and does about them.
import { evMonth, evOpt as opt, raise, registerSpecs } from './events';
import { bossWould, bloodPrice, carePrice, crewsOf, doFix, drugSide, fixesFor, gripeHooks, gripeLine, gripesOf, gripeWord, HEARD, rateOf, warBill, type FixKey } from './gripes';
import { members } from './outfits';
import { first, he, him, his, nm, numberWord } from './text';
import type { GripeKey, Outfit, Person, World } from './types';
import { ref } from './view';
import type { GripesView } from './viewtypes';
import { chron, has, isAlive, isInside, loyalty, noHours, P, remember, skill, spendHours, type Ctx } from './world';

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

/** What he says when he sits down. */
function says(w: World, o: Outfit, k: Person, key: GripeKey): string {
  switch (key) {
    case 'cut': return `“I send ${pct(rateOf(o, k.id))} up those stairs every month,” ${he(k)} says. “I been trying to think what comes back down.”`;
    case 'outgrown': return `“My guys ask me things,” ${he(k)} says. “They used to ask you. I'm just telling you, so you hear it from me.”`;
    case 'war': return `“I go to the funerals,” ${he(k)} says. “I stand there. The mother looks at me. What do I tell her it was for? You tell me and I'll tell her.”`;
    case 'drugs': return drugSide(w, k).hates ? `“My father shook your hand,” ${he(k)} says, which isn't true, but you know what ${he(k)} means. “We had one rule in this house. One.”`
      : `“There's a kid on my corner, nineteen, he's got a car I can't afford,” ${he(k)} says. “I looked in the window of it. It's got a little bar in it.”`;
    case 'inside': return `“She came to my house,” ${he(k)} says. “With the kids. I gave her what I had on me. I had eleven dollars on me.”`;
  }
}

/** The player's own complaint, in his own head. */
export function mineText(w: World, o: Outfit, k: Person, b: Person, key: GripeKey): string {
  const g = crewsOf(w, o).get(k.id);
  switch (key) {
    case 'cut': return `Your places brought in ${cash$(g?.earned ?? 0)} last month and ${pct(rateOf(o, k.id))} of it went up the stairs to ${nm(b)}. You've seen the stairs. Nobody has painted them.`;
    case 'outgrown': return `You have ${numberWord(g?.men.length ?? 0)} ${g?.men.length === 1 ? 'man' : 'men'} and ${numberWord(g?.places.length ?? 0)} ${g?.places.length === 1 ? 'place' : 'places'}, and you still wait in the front room with everybody else when ${nm(b)} is on the telephone.`;
    case 'war': { const x = warBill(w, o, k), lost = [x.men ? (x.men === 1 ? 'one man' : `${numberWord(x.men)} men`) : '', x.places ? (x.places === 1 ? 'one place' : `${numberWord(x.places)} places`) : ''].filter(Boolean).join(' and '); return `${lost ? `The war has cost your crew ${lost}.` : 'The war is being fought on your streets.'} You weren't in the room when it was decided. ${nm(b)} was, and so was a plate of clams.`; }
    case 'drugs': return drugSide(w, k).hates ? `The house is selling powder. You found out what your nephew was carrying by picking up his coat. ${nm(b)} says it's a business like any other.` : `There's money in powder, and ${nm(b)} won't have it in the house. You have counted what it would come to. You have counted it more than once.`;
    case 'inside': { const n = g?.men.filter((x) => isInside(w, x)).length ?? 0; return `${n === 1 ? 'One of your men is' : `${numberWord(n).replace(/^./, (m) => m.toUpperCase())} of your men are`} inside, and nobody has sent ${n === 1 ? 'his wife' : 'their wives'} anything. You have, out of your own pocket. ${nm(b)} asked how they were keeping.`; }
  }
}
/** What came of it, told to the capo who asked. */
function granted(w: World, o: Outfit, k: Person, b: Person, key: GripeKey, fix: FixKey, paid: number): string {
  const B = first(b);
  switch (fix) {
    case 'rate': return `${B} moved the salt out of the way and wrote ${pct(rateOf(o, k.id))} on the tablecloth. "That's you," ${he(b)} said. "Don't tell the others." The others knew by Friday.`;
    case 'lower': return `${B} thought about it for a week and then took the whole house down to ${pct(o.kickup)}. The other capos bought you a drink. ${B} watched them do it.`;
    case 'place': return `${B} gave you a place to run and threw you the keys across the table. You caught them, luckily.`;
    case 'up': return `${B} said there was a chair, and that you should think about it before you sat in it.`;
    case 'trim': return `${B} said it sounded like a lot of work for one person.`;
    case 'say': return `${B} moved you two chairs up the table and asked what you thought. You had thought about it so long you couldn't remember how it started.`;
    case 'blood': return `${B} opened the safe with ${his(b)} back to you and counted out ${cash$(paid)}. You took it round to the houses yourself. One of them gave it back, and you had to leave it on the hall table.`;
    case 'care': return `${B} paid a year of it in advance, the lawyer and the wives both. You took the envelopes round on Sunday and were given cake at every stop.`;
    case 'away': return `${B} said the rule was the rule. Then ${he(b)} said ${he(b)} never goes down to your end of ${w.hoods[k.hood]?.name ?? 'the city'}, and asked for the bread.`;
    case 'allow': return `${B} said all right. The whole house can deal. It took ${him(b)} four minutes to decide, and you'd brought a list.`;
    case 'stop': case 'forbid': return `${B} put a stop to it, at the table, in front of everybody. Two of the young ones have not looked at you since.`;
    case 'no': return key === 'outgrown' ? `${B} said you were doing very well where you were. ${B} said it was a compliment.` : `${B} heard you out. Then ${he(b)} said times were hard for everybody, and ${he(b)} was wearing a new watch.`;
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
  return granted(w, o, k, b, key, fix, paid);
}

export function wireGripes() {
  gripeHooks.raise = (c, kind, ctx) => raise(c, kind, ctx);
  registerSpecs({
    gripe_ask: {
      title: (c, x) => `${first(c.w.people[Number(x.who)])} has something to say`,
      text: (c, x) => {
        const a = asker(c, x);
        if (!a) return gone;
        const { o, k, key } = a, n = k.gripes?.[key] ?? 0;
        return `${evMonth(c)}. ${nm(k)} waits until the others have gone and then doesn't go. ${says(c.w, o, k, key)} ${gripeLine(c.w, o, k, key)} ${n >= 32 ? `It has been like this a long time, and ${he(k)} is past being polite about it.` : `${loyalty(c.w, k.id, me(c.w).id) >= 45 ? `${first(k)} is fond of you, and it took ${him(k)} a month to bring it up.` : `${first(k)} has said it to other people first.`}`}`;
      },
      options: (c, x) => {
        const a = asker(c, x);
        if (!a) return [opt('no', 'Leave it')];
        const f = fixesFor(c.w, a.o, a.k, a.key), can = f.filter((y) => !y.bar);
        return can.map((y) => opt(y.key, y.label, y.hint));
      },
      // whoever is minding the table for him does what a sensible boss would
      auto: (c, x) => { const a = asker(c, x); return a ? bossWould(c, a.o, me(c.w), a.k, a.key) : 'no'; },
      resolve: (c, x, k) => { const a = asker(c, x); return a ? doFix(c, a.o, a.k, a.key, k as FixKey) : gone; },
    },
    gripe_mine: {
      title: (_c, x) => ({ cut: 'What goes up the stairs', outgrown: 'The front room', war: 'Somebody else\'s war', drugs: 'The one rule', inside: 'The envelopes' })[x.key as GripeKey],
      text: (c, x) => {
        const m = mine(c, x);
        if (!m) return gone;
        return `${evMonth(c)}. ${mineText(c.w, m.o, m.k, m.b, m.key)} Your men have started bringing it up. They bring it up when they think you're not listening, a little louder than they need to.`;
      },
      options: (c, x) => {
        const m = mine(c, x);
        if (!m) return [opt('quiet', 'Leave it')];
        return [
          opt('ask', `Take it to ${first(m.b)}`, `About ${pct(askOdds(c.w, m.b, m.k))} that ${he(m.b)} listens. What ${he(m.b)} does about it is up to ${him(m.b)}.`),
          opt('talk', 'Say it to the other capos', `The ones who feel the same will feel it more. It may get back to ${first(m.b)}.`),
          opt('quiet', 'Say nothing', 'It costs nothing, and it doesn\'t go away.'),
        ];
      },
      auto: () => 'ask',
      resolve: (c, x, k) => {
        const m = mine(c, x);
        if (!m) return gone;
        if (k === 'ask') return askBoss(c, m);
        if (k === 'talk') {
          const same = members(c.w, m.o).filter((y) => y.rank === 'capo' && y.id !== m.k.id && (y.gripes?.[m.key] ?? 0) >= 4);
          for (const y of same) { y.gripes![m.key] = Math.min(60, y.gripes![m.key]! + 9); remember(c.w, y.id, m.k.id, { kind: 'esteem', act: 'listened', w: 6 }); }
          const back = c.rng.chance(0.3);
          if (back) remember(c.w, m.b.id, m.k.id, { kind: 'slight', act: 'made_demands', w: 9 });
          return `${same.length ? `You said it over cards, as a joke. ${same.length === 1 ? `${nm(same[0])} didn't laugh, and stayed behind to help you put the chairs up.` : `${numberWord(same.length).replace(/^./, (q) => q.toUpperCase())} of the others didn't laugh.`}` : 'You said it over cards, as a joke. They laughed. It turned out they thought it was a joke.'}${back ? ` ${first(m.b)} has heard about it. ${first(m.b)} told you the joke back.` : ''}`;
        }
        return 'You said nothing. You paid for the coffee, and left too big a tip.';
      },
    },
  }, { gripe_ask: 'table' });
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
