// Favours, from the player's side of the dossier: what is wrong in this person's life and how he could put it right, what this
// person owes him and what it can be spent on, and what he could ask this person to do for him. What goes wrong and who can mend
// it live in troubles.ts, and what a debt buys in troubles/services.ts; here they are only laid out. Fills in three verbs of
// approaches.ts; nothing there imports this.
import type { Favour, Person, Trouble, TroubleKind, World } from './types';
import { age, closeKin, getRel, has, hatred, he, him, his, isAlive, P, remember, skill, type Ctx } from './world';
import { bookWords, FAVOUR_WEIGHT, grantFavour, openBetween, whatDone } from './favours';
import { yearOf } from './calendar';
import { rankValue } from './outfits';
import { warsOf } from './ops';
import { isHiding } from './war';
import { addHeat } from './law';
import { first, He, nm } from './text';
import { bestWay, brokersFor, hasHeard, helpWith, KINDS, openTroubleOf, openTroubles, sendBroker, troubleLine, troubleTitle, troubleTopic, waysToHelp, yesOdds, zOf, type Way } from './troubles';
import { civilian, CLERGY, money, price, yours } from './troubles/kit';
import { callable, callFor, serviceFor, serviceHooks, SERVICES } from './troubles/services';
import { clamp, VERBS, type Ap, type AX } from './approaches';

const verb = (key: string) => VERBS.find((v) => v.key === key)!;

// ---------------------------------------------------------------- help them

/** What is wrong with them just now, if the player knows of it. */
const heard = (x: AX): Trouble | undefined => { const t = openTroubleOf(x.w, x.t); return t && hasHeard(x.w, t, x.pl) ? t : undefined; };
const wayIn = (x: AX, kind: TroubleKind, key: string): Way | undefined => { const t = heard(x); return t && t.kind === kind ? waysToHelp(x.w, x.pl, t).find((y) => y.key === key) : undefined; };
const sizeWord = (x: AX, way: Way) => (way.size === 'small' ? `${He(x.t)} will owe you.` : way.size === 'large' ? `${He(x.t)} will owe you a good deal.` : `${He(x.t)} will owe you ${his(x.t)} life.`);

const help = verb('favour');
help.show = (x) => x.a >= 14 && (x.t.houseId !== x.pl.houseId || !!heard(x));
help.label = (x) => { const t = heard(x), z = t && zOf(x.w, t); return !t || !z ? 'Ask how things are at home' : z.who.id === x.t.id ? `Help with ${troubleTopic(x.w, t)}` : `Help ${first(x.t)}`; };
help.hint = (x) => { const t = heard(x); return t ? troubleLine(x.w, t, x.t) : 'People do not put it in the window. If something is wrong and you put it right, you will be owed for it.'; };

const waysOf = (Object.entries(KINDS) as [TroubleKind, (typeof KINDS)[TroubleKind]][]).flatMap(([kind, k]) => k.ways.map((d): Ap => ({
  key: `${kind}:${d.key}`, stat: d.stat,
  label: (x) => wayIn(x, kind, d.key)?.label ?? '',
  hint: (x) => { const y = wayIn(x, kind, d.key); return y ? `${y.hint} ${sizeWord(x, y)}` : ''; },
  cost: (x) => wayIn(x, kind, d.key)?.cost ?? 0,
  show: (x) => !!wayIn(x, kind, d.key),
  block: (x) => { const b = wayIn(x, kind, d.key)?.block; return b ? `${b.charAt(0).toUpperCase()}${b.slice(1)}.` : undefined; },
  odds: d.odds ? (x) => wayIn(x, kind, d.key)?.odds ?? 0.5 : undefined,
  run: (c, x, good) => { const t = heard(x); if (!t) return 'It has been settled already, one way or another.'; t.heard = true; return helpWith(c, x.pl, t, d.key, { paid: true, good }).text; },
})));

/** The two people who owe the player and are best placed to see to it. */
const senders = [0, 1].map((i): Ap => {
  const at = (x: AX) => { const t = heard(x); return t ? brokersFor(x.w, x.pl, t)[i] : undefined; };
  return {
    key: `send:${i}`,
    label: (x) => { const b = at(x); return b ? `Send ${nm(b.by)}, who owes you` : ''; },
    hint: (x) => { const b = at(x); return b ? `${He(b.by)} ${b.way.able}. That uses up what ${he(b.by)} owes you.` : ''; },
    show: (x) => !!at(x),
    odds: (x) => at(x)?.way.odds ?? 0.85,
    run: (c, x) => {
      const t = heard(x), b = at(x);
      if (!t || !b) return 'It has been settled already, one way or another.';
      const r = sendBroker(c, x.pl, t, b.favour.id, false);
      return r ? r.text : `${nm(b.by)} would not do it. It is in the book as refused, and you had to go back to ${first(x.t)} and say so.`;
    },
  };
});

const soundKey = (p: Person) => `sound:${p.id}`;
const sound: Ap = {
  key: 'sound', label: 'Ask how things are', hint: (x) => (x.f.trust + x.f.affection >= 30 ? `${He(x.t)} would tell you.` : `${He(x.t)} may not tell you. ${He(x.t)} may tell you about somebody else.`), hours: 1, stat: 'presence',
  show: (x) => !heard(x) && x.t.houseId !== x.pl.houseId,
  block: (x) => ((x.w.player.cool?.[soundKey(x.t)] ?? 0) > x.w.day ? 'You asked not long ago. Asked twice in a month, it stops being a kindness.' : undefined),
  odds: (x) => clamp(0.4 + (x.f.trust + x.f.affection) / 130 + (skill(x.pl, 'presence') - 8) * 0.03 - (has(x.t, 'proud') ? 0.12 : 0)),
  run: (c, x, good) => {
    const { w } = c, t = openTroubleOf(w, x.t);
    (w.player.cool ??= {})[soundKey(x.t)] = w.day + 35;
    if (t && good) { t.heard = true; return `${first(x.t)} said everything was fine, and then talked about the weather for a while, and then told you. ${troubleLine(w, t, x.t)}`; }
    if (t) return c.rng.pick([
      `"Fine," ${first(x.t)} said. "Fine. Everybody is fine." ${He(x.t)} said it before you had finished asking.`,
      `${first(x.t)} said they could not complain. ${He(x.t)} had the door half shut while ${he(x.t)} was saying it.`,
    ]);
    // nothing wrong here, but he knows whose lights are on at three in the morning
    const other = good ? openTroubles(w).find((q) => { const p = P(w, q.who); return !q.heard && !!p && p.id !== x.pl.id && p.houseId !== x.pl.houseId && p.houseId !== x.t.houseId && hasHeard(w, q, x.t) && !hasHeard(w, q, x.pl); }) : undefined;
    if (other) { other.heard = true; return `${first(x.t)} is well, and the family is well. ${He(x.t)} says it is ${nm(P(w, other.who)!)} you should be asking. ${troubleLine(w, other)}`; }
    return c.rng.pick([
      `Nothing is wrong. ${first(x.t)} told you so for forty minutes, room by room.`,
      `${first(x.t)} says the only thing wrong with ${his(x.t)} house is the stairs. You climbed them, and ${he(x.t)} has a point.`,
      `They are well. ${first(x.t)} seemed surprised to hear ${his(x.t)} own answer, and gave you a bag of plums to carry home.`,
    ]);
  },
};
help.opts = [...waysOf, ...senders, sound];

// ---------------------------------------------------------------- call in a debt

/** One page of the book, as the player would say it of the person in front of him. */
export function owesLine(w: World, f: Favour, reader: number): string {
  const cr = P(w, f.creditor), db = P(w, f.debtor);
  const by = f.creditor === reader ? 'you' : cr ? nm(cr) : 'somebody';
  return `In ${yearOf(f.day)} ${by} ${db && db.id === reader ? bookWords(f.what, db, reader) : whatDone(f.what, db, reader)}.`;
}
const biggest = (fs: Favour[]) => fs.slice().sort((a, b) => FAVOUR_WEIGHT[b.size] - FAVOUR_WEIGHT[a.size])[0];

const callin = verb('callin');
callin.show = (x) => callable(x.w, x.pl, x.t).length > 0;
callin.label = 'Call in what they owe';
callin.hint = (x) => { const f = biggest(callable(x.w, x.pl, x.t)); return f ? `${owesLine(x.w, f, x.pl.id)} ${f.size === 'life' ? `${He(x.t)} owes you ${his(x.t)} life.` : f.size === 'large' ? `${He(x.t)} owes you a good deal.` : `${He(x.t)} owes you one.`} It buys one thing, and then you are square.` : ''; };
const serve = (s: (typeof SERVICES)[number]): Ap => {
  const at = (x: AX) => serviceFor(x.w, x.pl, x.t, s);
  return {
    key: s.key, label: (x) => at(x)?.label ?? '', hint: (x) => at(x)?.hint ?? '', show: (x) => !!at(x),
    block: (x) => { const b = at(x)?.block; return b ? `${b.charAt(0).toUpperCase()}${b.slice(1)}.` : undefined; },
    odds: s.key === 'forgive' ? undefined : (x) => at(x)?.odds ?? 0.5,
    run: (c, x, good) => callFor(c, x.pl, x.t, s.key, good).text,
  };
};
const ordinary = SERVICES.map(serve);
/** What a policeman can do comes from the police, once they have bound it: see serviceHooks in troubles/services.ts. */
const badge = (key: string): Ap => {
  const at = (x: AX) => (callable(x.w, x.pl, x.t).length ? serviceHooks.police?.list(x.w, x.t).find((q) => q.key === key) : undefined);
  return {
    key: `police:${key}`, label: (x) => at(x)?.label ?? '', hint: (x) => at(x)?.hint ?? '', show: (x) => !!at(x), block: (x) => at(x)?.block, odds: () => 0.8,
    run: (c, x, good) => callFor(c, x.pl, x.t, key, good).text,
  };
};
let badges: { for?: unknown; list: Ap[] } = { list: [] };
Object.defineProperty(callin, 'opts', {
  get: () => {
    if (badges.for !== serviceHooks.police) badges = { for: serviceHooks.police, list: (serviceHooks.police?.keys ?? []).map(badge) };
    return badges.list.length ? [...badges.list, ...ordinary] : ordinary;
  },
});

// ---------------------------------------------------------------- ask for help

const ask = verb('askfavour');
ask.block = (x) => { const f = openBetween(x.w, x.t.id, x.pl.id); return f ? `You owe ${him(x.t)} already. ${owesLine(x.w, f, x.pl.id)}` : undefined; };
/** How likely he is to do the player a turn of this size, by what he thinks of him and what he is. */
const willing = (x: AX, plus: number) => clamp(0.32 + x.f.affection / 90 + x.f.respect / 260 + x.f.trust / 260 - hatred(x.w, x.t.id, x.pl.id) / 50 + (has(x.t, 'generous') ? 0.15 : 0) - (has(x.t, 'greedy') ? 0.12 : 0) + (closeKin(x.w, x.pl).some((k) => k.id === x.t.id) ? 0.25 : 0) + (skill(x.pl, 'presence') - 8) * 0.015 + plus);
const said = (c: Ctx, x: AX, no: string[], act = 'refused_favour', w = 5) => { remember(c.w, x.pl.id, x.t.id, { kind: 'slight', act, w }); return c.rng.pick(no); };

/** Something wrong in the player's own house that this person could see to. */
const ours = (x: AX): { t: Trouble; way: Way } | undefined => {
  for (const t of openTroubles(x.w)) {
    if (P(x.w, t.who)?.houseId !== x.pl.houseId || t.asked?.includes(x.t.id)) continue;
    const way = bestWay(waysToHelp(x.w, x.t, t), x.t);
    if (way) return { t, way };
  }
  return undefined;
};
const upstairs = (p: Person) => ['boss', 'underboss', 'consigliere', 'capo'].includes(p.rank);
const lends = (x: AX) => price(x.w, 300);
const inTheDock = (x: AX) => (x.w.cases ?? []).some((v) => v.phase === 'indicted' && v.defendants?.some((d) => d.id === x.pl.id && !d.verdict && !d.alibi));
const plain = (x: AX) => civilian(x.w, x.t) || CLERGY.has(x.t.role);
const hot = (x: AX) => (x.pl.heat ?? 0) >= 25 || (x.o ? warsOf(x.w, x.o.id).length > 0 : false);

ask.opts = [
  {
    key: 'mend', stat: 'presence',
    label: (x) => { const m = ours(x), z = m && zOf(x.w, m.t); return z ? `Ask for help with ${z.about.id === x.pl.id ? troubleTopic(x.w, m!.t).replace(/^(his|her) /, 'your ') : yours(z)}` : ''; },
    hint: (x) => { const m = ours(x); return m ? `${troubleTitle(x.w, m.t)}. ${He(x.t)} ${m.way.able}.` : ''; },
    show: (x) => !!ours(x),
    odds: (x) => { const m = ours(x), z = m && zOf(x.w, m.t); return m && z ? clamp(yesOdds(x.w, x.t, { ...z, who: x.pl }, m.way)) : 0.5; },
    run: (c, x, good) => {
      const m = ours(x);
      if (!m) return 'It has been settled already, one way or another.';
      if (!good) { (m.t.asked ??= []).push(x.t.id); return said(c, x, [`${first(x.t)} listened to all of it with ${his(x.t)} head on one side. ${He(x.t)} said ${he(x.t)} would ask around. That was the end of it.`, `${first(x.t)} said it was a bad time. You asked when would be a good one, and ${he(x.t)} looked at the calendar on the wall, which was from the year before.`]); }
      return helpWith(c, x.t, m.t, m.way.key, { debtor: x.pl }).text;
    },
  },
  {
    key: 'word', stat: 'presence', label: 'Ask them to say your name upstairs', hint: (x) => `${He(x.t)} sits nearer the top of the table than you do.`,
    show: (x) => !!x.o && x.t.outfitId === x.o.id && upstairs(x.t) && x.t.rank !== 'boss' && rankValue(x.t.rank) > rankValue(x.pl.rank),
    odds: (x) => willing(x, 0),
    run: (c, x, good) => {
      if (!good) return said(c, x, [`${first(x.t)} said ${he(x.t)} would see what ${he(x.t)} could do. That is what they say when the answer is no and the lunch is paid.`, `"When you have done something," ${first(x.t)} said, "I will have something to say."`]);
      grantFavour(c, x.t, x.pl, 'small', 'said his name upstairs when nobody had asked');
      x.pl.standing = Math.min(100, x.pl.standing + 4);
      const b = P(c.w, x.o?.boss); if (isAlive(b) && b.id !== x.t.id) remember(c.w, b.id, x.pl.id, { kind: 'esteem', act: 'vouched', w: 7 });
      return `${first(x.t)} said your name between the soup and the fish. ${b ? `${first(b)} asked which one you were.` : 'Somebody asked which one you were.'} ${first(x.t)} says that is how it starts.`;
    },
  },
  {
    key: 'loan', stat: 'presence', label: (x) => `Ask for a loan (${money(lends(x))})`, hint: 'No interest and no paper. It will be asked for, one day, as money or as something else.',
    show: (x) => x.t.wealth >= lends(x) * 3 && x.pl.wealth < x.t.wealth && (getRel(x.w, x.t.id, x.pl.id) !== undefined || x.t.outfitId === x.pl.outfitId),
    odds: (x) => willing(x, -0.05),
    run: (c, x, good) => {
      const n = lends(x);
      if (!good) return said(c, x, [`${first(x.t)} said money was tight just now. ${He(x.t)} was wearing a new overcoat.`, `${first(x.t)} asked what it was for, and you told ${him(x.t)}, and ${he(x.t)} said that in that case ${he(x.t)} would be doing you no kindness.`], 'refused_loan');
      x.t.wealth -= n; x.pl.wealth += n;
      (c.w.ledger ??= []).push({ day: c.w.day, line: `borrowed from ${nm(x.t)}`, amount: n });
      grantFavour(c, x.t, x.pl, 'small', `lent him ${money(n)} and asked for no interest`);
      return `${first(x.t)} counted it out in front of you, twice, and then put ${his(x.t)} hand flat on it for a second before ${he(x.t)} let you pick it up.`;
    },
  },
  {
    key: 'bed', label: (x) => `Ask to sleep in ${his(x.t)} back room for two months`, hint: (x) => `In ${x.w.hoods[x.t.hood]?.name ?? 'another neighbourhood'}. Hard to hit, and harder to arrest. ${He(x.t)} would be taking a real chance, and you would owe ${him(x.t)} a good deal.`,
    show: (x) => plain(x) && hot(x) && !isHiding(x.w, x.pl) && x.t.hood !== x.pl.hood && x.f.affection >= 10,
    odds: (x) => willing(x, -0.15),
    run: (c, x, good) => {
      if (!good) return said(c, x, [`${first(x.t)} said there were the children to think of. ${closeKin(c.w, x.t).some((k) => isAlive(k) && age(c.w, k) < 14) ? 'You could hear them.' : `There are no children in that house. Neither of you said so.`}`], 'refused_favour', 4);
      x.pl.hiding = Math.max(x.pl.hiding ?? 0, c.w.day + 60); addHeat(x.pl, -12);
      grantFavour(c, x.t, x.pl, 'large', 'hid him in the back room for two months');
      return `${first(x.t)} did not ask what you had done. ${He(x.t)} asked if you could sleep with a clock in the room.`;
    },
  },
  {
    key: 'swear', label: (x) => `Ask ${him(x.t)} to swear you were at ${his(x.t)} table`, hint: (x) => `On the stand, with a hand on the Book. You would owe ${him(x.t)} a good deal.`,
    show: (x) => plain(x) && inTheDock(x) && x.f.affection >= 10,
    odds: (x) => willing(x, -0.2 - (has(x.t, 'honest') ? 0.25 : 0)),
    run: (c, x, good) => {
      if (!good) return said(c, x, [`${first(x.t)} said ${he(x.t)} would do anything for you, and named four things, and that was not one of them.`], 'refused_favour', 4);
      for (const v of c.w.cases ?? []) { const d = v.phase === 'indicted' ? v.defendants?.find((q) => q.id === x.pl.id && !q.verdict) : undefined; if (d) d.alibi = x.t.id; }
      grantFavour(c, x.t, x.pl, 'large', 'gave him an alibi in front of a jury');
      return `${first(x.t)} wants to know what you ate. You settled on the veal. ${He(x.t)} went home saying it to ${him(x.t)}self so that ${he(x.t)} would have it right.`;
    },
  },
];
