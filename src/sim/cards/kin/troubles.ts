// The letters a favour goes through: somebody at the door, a trouble at home, an offer nobody asked for, a debt called in. Each is a
// window on the troubles (sim/troubles): what can be done about one today is worked out there, and the words that turn on what is wrong
// come out of its tables.
import { holderOf, settleFavour, whatDone } from '../../favours';
import { yearOf } from '../../calendar';
import { moveSentiment } from '../../street';
import { first, He, he, him, his, nm } from '../../text';
import { bestWay, helpWith, sendBroker, troubleAsk, troubleHome, troubleLine, troubleTitle, troubleTopic, waysToHelp, zOf } from '../../troubles';
import { brief, civilian, money, titled, yours } from '../../troubles/kit';
import { across, arrival, before, doIt, doorstep, fits, hushAtHome, kin, late, mine, oddsWord, owes, PAID, patrons, sent, TURNED_AWAY, TURNED_DOWN, wants, worth, YES } from '../../troubles/letters';
import type { DecisionOption, Person, Trouble } from '../../types';
import { isAlive, P, remember } from '../../world';
import { evOpt as opt, raise } from '../../events';
import { addWords } from '../say';
import type { Stage } from '../stage';
import { given, Named, Window, type Live } from './kit';

const person = (s: Stage, id: number | string | undefined): Person | undefined => (id === undefined ? undefined : s.w.people[Number(id)]);
const trouble = (s: Stage): Trouble | undefined => (s.w.troubles ?? []).find((t) => t.id === Number(s.x.trouble));
const caller = (s: Stage) => person(s, s.x.who ?? s.x.from)!;
const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
const greyed = (o: DecisionOption, why: string): DecisionOption => ({ ...o, off: true, req: why });
const some = <T,>(s: Stage, list: T[], salt = 0): T => list[(s.w.day + salt) % list.length];
const woman = (s: Stage) => s.you.sex === 'f';

/** It comes back because whoever was asked said no. It isn't told from the beginning again: how it stands today, and then what is wrong, in a line. */
const again = (x: Stage['x']) => ({ ...x, again: Number(x.again ?? 0) + 1 });
const still = (s: Stage, ways: string[]): string | undefined => { const t = trouble(s), k = Number(s.x.again ?? 0); return t && k ? `${ways[(t.id + k) % ways.length]}\n\n${troubleLine(s.w, t)}` : undefined; };
const stillHome = (s: Stage) => still(s, [
  'You came back with nothing, and nobody asked. There was a plate kept warm for you.',
  'It is the day after, and it is no better. Somebody has written the names of everybody you know on the back of an envelope, and has crossed one out.',
  'They heard you on the stairs, and could tell by the stairs.',
  'That was one door. There is a list of doors on the kitchen table, and it is getting short.',
  'Nobody in the house slept. Somebody has cleaned the stove at four in the morning, and it was clean.',
]);
const stillDoor = (s: Stage) => { const p = caller(s); return still(s, [
  `${nm(p)} was sitting on your stairs when you got back, and stood up too fast.`,
  `You went to tell ${nm(p)}, and ${he(p)} had put a clean shirt on to hear it.`,
  `${nm(p)} said it was all right, and that you had tried, and did not go home.`,
  `${nm(p)} had it from your face before you had shut the door. ${He(p)} asked if there was anybody else.`,
]); };

// ---------------------------------------------------------------- somebody at the door

/** Nobody shaves who is a woman. */
const hers = (s: Stage, line: string) => (woman(s) ? line.replace('while you were shaving', 'while you were doing your hair') : line);
const n = (s: Stage) => Number(s.x.n ?? caller(s).id);
addWords({
  knDoorstep: (s) => stillDoor(s) ?? hers(s, doorstep(s.c, caller(s), n(s))),
  knAcross: (s) => stillDoor(s) ?? across(caller(s), n(s)),
  knBefore: (s) => (s.x.again ? '' : before(s.c, caller(s))),
  knAsk: (s) => { const t = trouble(s); return t && !s.x.again ? `\n\n${troubleAsk(s.w, t)}` : ''; },
  knTitled: (s) => titled({ p: caller(s) }),
});

const request: Live = {
  list: (s) => {
    const c = s.c, who = caller(s), t = trouble(s);
    return [
      ...(t && !t.end ? [...mine(c, t, (w) => owes(who, w.size)), ...sent(c, t)] : []),
      opt('no', some(s, ['"I am sorry. I can\'t help you with that."', '"Not this one. I am sorry."', '"You have come to the wrong door."'], who.id), `${He(who)} will go and ask somebody else.`),
    ];
  },
  pick: (s) => { const t = trouble(s), w = t && bestWay(waysToHelp(s.w, s.you, t), s.you); return w && (w.cost ?? 0) < s.you.wealth * 0.15 ? w.key : 'no'; },
  answer: (s, k) => {
    const { c, w, rng, you: p, x } = s, who = person(s, x.who ?? x.from), t = trouble(s);
    if (!isAlive(who)) return;
    const street = civilian(w, who);
    if (k === 'no' || k === 'refuse') {
      remember(w, who.id, p.id, { kind: 'slight', act: 'turned_away', w: 5 });
      if (street && p.outfitId !== null) moveSentiment(w, who.hood, p.outfitId, -1, 0);
      if (t && !t.end) t.next = w.day + rng.int(2, 6);
      return some(s, street ? TURNED_AWAY(c, who) : TURNED_DOWN(who), who.id);
    }
    if (!t || t.end) return late(c, t);
    if (k.startsWith('by:')) {
      const r = sendBroker(c, p, t, Number(k.slice(3)), false);
      if (r) { if (!r.over && !t.end) t.next = w.day + rng.int(2, 6); return r.text; }
      raise(c, x.who === undefined ? 'favour_asked' : street ? 'neighbour' : 'favour_asked', again(x), true);   // still standing there
      const by = P(w, w.favours.find((f) => f.id === Number(k.slice(3)))?.debtor);
      return `${by ? brief(by) : 'He'} would not do it. You had to go back to ${first(who)} and say so.`;
    }
    const r = helpWith(c, p, t, k);
    if (!r.over && !t.end) t.next = w.day + rng.int(2, 6);
    return r.text;
  },
};
const asker = () => ({ who: new Named(), trouble: given(), n: given(), again: given(true) });

const neighbour = new Window('neighbour', {
  stamp: 'A REQUEST', art: 'door', waits: 9, cast: asker(),
  title: `{who.name} at the door`, words: '{knDoorstep}{knBefore}{knAsk}',
}, request);
const favourAsked = new Window('favour_asked', {
  stamp: 'A REQUEST', art: 'envelope', waits: 9, cast: asker(),
  title: `{knTitled} asks for something`, words: '{knAcross}{knBefore}{knAsk}',
}, request);

// ---------------------------------------------------------------- trouble at home

const hTitle = (s: Stage) => {
  const t = trouble(s), z = t && zOf(s.w, t);
  return !z ? 'Trouble at home' : z.self ? cap(troubleTitle(s.w, t!)) : z.about.id === s.you.id ? cap(troubleTopic(s.w, t!)) : cap(yours(z));
};
addWords({
  knHomeTitle: hTitle,
  knHome: (s) => { const t = trouble(s); return stillHome(s) ?? (t ? `${troubleHome(s.w, t)}\n\n${hushAtHome(s.c, t, Number(s.x.n ?? t.id))}` : ''); },
});

const home = new Window('home_trouble', {
  stamp: 'TROUBLE AT HOME', art: 'door', waits: 5,
  cast: { who: new Named(), trouble: given(), n: given(), again: given(true) },
  title: '{knHomeTitle}', words: '{knHome}',
}, {
  list: (s) => {
    const { c, w, you: p } = s, t = trouble(s), z = t && zOf(w, t);
    if (!t || !z || t.end) return [opt('leave', '"All right."')];
    const k = kin(w, p, z.who), own = z.who.id === p.id, send = sent(c, t);
    return [
      ...mine(c, t, () => '', 2), ...send,
      ...patrons(c, t).slice(0, send.length ? 1 : 2).map((q) => opt(`ask:${q.p.id}`, `"I will go and ask ${titled({ p: q.p })}."`, `${He(q.p)} ${q.way.able}. ${q.yes >= 0.75 ? `${He(q.p)} will say yes, and` : q.yes >= 0.5 ? `${He(q.p)} will probably say yes, and` : `${He(q.p)} may say no. If not,`} you will owe ${him(q.p)}.`)),
      own ? opt('leave', '"There is nothing to be done about it."', 'It goes the way it goes.')
        : opt('leave', k === 'father' ? (p.heritage === 'italian' ? '"Let Papa see to it."' : '"Let my father see to it."') : `"Let ${first(z.who)} see to it."`, `${He(z.who)} will find somebody, or ${he(z.who)} won't. What ${he(z.who)} owes for it, ${he(z.who)} owes, not you.`),
    ];
  },
  pick: (s) => { const t = trouble(s), w = t && bestWay(waysToHelp(s.w, s.you, t), s.you); return w && (w.cost ?? 0) < s.you.wealth * 0.3 ? w.key : 'leave'; },
  answer: (s, k) => {
    const { c, w, rng, you: p, x } = s, t = trouble(s), z = t && zOf(w, t);
    if (!t || !z || t.end) return late(c, t);
    if (k === 'leave') { t.next = w.day + rng.int(1, 4); return z.who.id === p.id ? 'You said nothing about it, and went on saying nothing, and everybody was very kind to you at supper.' : some(s, [`${first(z.who)} said good, because ${he(z.who)} had it in hand, and asked you to pass the bread.`, `${first(z.who)} put ${his(z.who)} coat on and went out. ${He(z.who)} did not say who ${he(z.who)} was going to see.`], t.id); }
    const thanks = () => { if (z.about.id !== p.id) remember(w, z.about.id, p.id, { kind: 'bond', act: 'was_there', w: 9 }); };
    if (k.startsWith('ask:')) {
      const q = patrons(c, t).find((y) => `ask:${y.p.id}` === k);
      if (!q) return 'You went round there, and it was too late in the day for it.';
      (t.asked ??= []).push(q.p.id);
      if (!rng.chance(q.yes)) {
        remember(w, p.id, q.p.id, { kind: 'slight', act: 'refused_favour', w: 5 });
        if (t.due > w.day + 2) raise(c, 'home_trouble', again(x), true);
        return some(s, [`${brief(q.p)} said ${he(q.p)} would have to think about it, and showed you to the door while ${he(q.p)} was thinking.`, `${brief(q.p)} listened to all of it. ${He(q.p)} said it was a terrible thing. ${He(q.p)} said it again on the stairs, and that was all ${he(q.p)} was going to do about it.`], q.p.id);
      }
      const r = helpWith(c, q.p, t, q.way.key, { debtor: p });
      if (r.good) thanks();
      if (!r.over && !t.end) t.next = w.day + rng.int(1, 4);
      return r.text;
    }
    const r = k.startsWith('by:') ? sendBroker(c, p, t, Number(k.slice(3)), true) : helpWith(c, p, t, k);
    if (!r) {
      const by = P(w, w.favours.find((f) => f.id === Number(k.slice(3)))?.debtor);
      if (t.due > w.day + 2) raise(c, 'home_trouble', again(x), true);
      return `${by ? brief(by) : 'He'} would not do it, after everything. You came home and hung your coat up, and they looked at you, and you shook your head.`;
    }
    if (r.good) thanks();
    if (!r.over && !t.end) t.next = w.day + rng.int(1, 4);
    return r.text;
  },
});

// ---------------------------------------------------------------- help nobody asked for

addWords({
  knOffer: (s) => {
    const { w, you: p } = s, h = person(s, s.x.from)!, t = trouble(s), z = t && zOf(w, t);
    const way = t && waysToHelp(w, h, t).find((q) => q.key === s.x.way);
    const open = some(s, [
      `${titled({ p: h })} was passing your door${h.hood !== p.hood ? `, which is not on the way to anywhere ${he(h)} goes` : ', and had been passing it for some time'}.`,
      `${titled({ p: h })} took you by the elbow outside church and walked you round the block.`,
      `${titled({ p: h })} sent over a bottle, and then came over after it.`,
    ], h.id);
    return `${open} ${He(h)} had heard about ${z ? (z.about.id === p.id ? 'your trouble' : yours(z)) : 'your trouble'}. ${way ? `${He(h)} ${way.able}, if you want it done.` : ''} ${some(s, [`${He(h)} said not to mention it, in the voice of ${h.sex === 'm' ? 'a man' : 'a woman'} who would be mentioning it.`, `You asked what ${he(h)} wanted for it. ${He(h)} looked hurt, and then ${he(h)} looked at your shoes.`], h.id + 1)}`;
  },
  knFrom: (s) => titled({ p: person(s, s.x.from)! }),
});

const offered = new Window('help_offered', {
  stamp: 'AN OFFER OF HELP', art: 'envelope', waits: 6,
  cast: { from: new Named(), trouble: given(), way: given(), pay: given() },
  title: '{knFrom} offers', words: '{knOffer}',
}, {
  list: (s) => {
    const h = person(s, s.x.from)!, sum = Number(s.x.pay ?? 0);
    const pay = opt('pay', `"Then let me pay for it, and we are square." (${money(sum)})`, `It gets done and nobody owes anybody. ${He(h)} may be a little hurt.`);
    return [
      opt('yes', '"I would be obliged to you."', `It gets done. You will owe ${him(h)}, and ${he(h)} will come for it one day.`),
      s.you.wealth < sum ? greyed(pay, `It takes ${money(sum)}`) : pay,
      opt('no', '"It is kind of you. We will manage."', 'You are free to manage.'),
    ];
  },
  pick: () => 'yes',
  answer: (s, k) => {
    const { c, w, rng, you: p, x } = s, h = person(s, x.from), t = trouble(s), sum = Number(x.pay ?? 0);
    if (!isAlive(h)) return;
    if (k === 'no') { remember(w, h.id, p.id, { kind: 'slight', act: 'turned_down', w: 2 }); return some(s, [`${brief(h)} said of course, of course, and that the offer stood, and that ${he(h)} hoped it would not be needed.`, `${brief(h)} put ${his(h)} hat back on. "Well," ${he(h)} said. "You know where I am." You had not asked.`], h.id); }
    if (!t || t.end) return late(c, t);
    const r = helpWith(c, h, t, String(x.way), k === 'pay' ? { debtor: p, noDebt: true } : { debtor: p });
    if (k === 'pay') { p.wealth -= sum; h.wealth += sum; (w.ledger ??= []).push({ day: w.day, line: `${titled({ p: h })}, for ${his(h)} trouble`, amount: -sum }); }
    if (!r.over && !t.end) t.next = w.day + rng.int(1, 5);
    return k === 'pay' ? `${r.text} You had ${money(sum)} at ${his(h)} door before supper. ${He(h)} kept it.` : r.text;
  },
});

// ---------------------------------------------------------------- a debt called in

const debt = (s: Stage) => s.w.favours.find((q) => q.id === Number(s.x.favour));
const creditor = (s: Stage) => person(s, s.x.creditor)!;
/** What the old words take for granted about him, put right for her. */
const forHer = (s: Stage, text: string) => (woman(s) ? text.replace('to stand godfather, and the godfather buys', 'to stand godmother, and the godmother buys').replace('the good suit', 'the good dress') : text);
addWords({
  knCreditor: (s) => titled({ p: creditor(s) }),
  knDebt: (s) => {
    const { c, w, you: p, x } = s, f = debt(s), cr = creditor(s);
    if (!f) return arrival(c, cr, cr.id);
    const orig = P(w, f.creditor), of = P(w, f.debtor);
    const was = `In ${yearOf(f.day)}, ${orig ? titled({ p: orig }) : 'the family'} ${whatDone(f.what, of, p.id)}.`;
    const mineNow = of && of.id !== p.id ? ` ${cap(kin(w, p, of) ? `your ${kin(w, p, of)}` : nm(of))} never paid it back, and it has come down to you with the clock and the good spoons.` : '';
    const passed = orig && orig.id !== cr.id ? (isAlive(orig) ? ` ${orig.first} has sent ${cr.first} in ${his(orig)} place.` : ` ${titled({ p: orig })} is dead. ${cr.first} has the book now.`) : '';
    return `${was}${mineNow}${passed} ${arrival(c, cr, Number(x.n ?? w.day + cr.id))}${x.ask ? `\n\n${forHer(s, wants(c, x, cr))}` : ''}`;
  },
});

const called = new Window('favour_called', {
  stamp: 'A DEBT CALLED IN', art: 'envelope', waits: null,
  cast: {
    favour: given(), creditor: new Named(), v: given(), n: given(), ask: given(true), amt: given(true), hood: given(true), trouble: given(true), way: given(true),
    other: new Named(true), kid: new Named(true),
  },
  title: '{knCreditor} calls in a debt', words: '{knDebt}',
}, {
  list: (s) => {
    const { c, w, you: p, x } = s, f = debt(s), cr = creditor(s), t = trouble(s);
    const out: DecisionOption[] = [];
    if (x.ask === 'mend' && t && !t.end) {
      const ways = waysToHelp(w, p, t).filter((q) => !q.block && (!f || fits(f, q)));
      const best = ways.find((q) => q.key === x.way) ?? ways[0];
      for (const q of [best, ways.find((y) => y !== best)]) if (q) out.push(opt(`way:${q.key}`, q.label, `${q.hint}${oddsWord(q.odds)} Then the two of you are square.`));
    } else {
      const amt = Number(x.amt ?? (f ? worth(w, f) : 120));
      const ask = String(x.ask ?? 'money');
      const raw = (YES[ask] ?? YES.money)(c, { ...x, amt } as Record<string, number | string>, cr);
      const yes = { ...raw, label: forHer(s, raw.label) };
      out.push(PAID.has(ask) || !YES[ask] ? (p.wealth < amt ? greyed(yes, `It takes ${money(amt)}`) : yes) : yes);
      if (ask === 'money' && f && f.size !== 'small') { const half = Math.round(amt / 10) * 5; const h = opt('half', `"Half now. Half when I have it." (${money(half)})`, `${He(cr)} will take it. The rest stays in the book.`); out.push(p.wealth < half ? greyed(h, `It takes ${money(half)}`) : h); }
    }
    if (!f?.waited) out.push(opt('time', '"Give me a little time."', `${He(cr)} will come back. ${He(cr)} won't be put off twice.`));
    out.push(opt('refuse', '"Not this."', 'It goes in the book as refused, and people do ask to see the book.'));
    return out;
  },
  pick: (s) => { const t = trouble(s), x = s.x; return x.ask === 'mend' && t && !t.end ? `way:${x.way}` : PAID.has(String(x.ask ?? 'money')) && s.you.wealth < Number(x.amt ?? 0) ? 'refuse' : 'yes'; },
  answer: (s, k) => {
    const { c, w, you: p, x } = s, f = debt(s), cr = creditor(s);
    if (!f || f.status !== 'open') return;
    if (k === 'refuse') { settleFavour(c, f, false, p, cr); return some(s, [`${brief(cr)} put on ${his(cr)} ${cr.sex === 'm' ? 'hat' : 'gloves'} and left the coffee half finished. ${He(cr)} said good evening to everybody in the house by name.`, `${brief(cr)} asked if you were sure. ${He(cr)} asked it kindly. Then ${he(cr)} took out a small book and a pencil and wrote for longer than one word takes.`], cr.id); }
    if (k === 'time') { f.waited = (f.waited ?? 0) + 1; (w.player.cool ??= {})[`called:${f.id}`] = w.day + 150; remember(w, cr.id, p.id, { kind: 'slight', act: 'put_off', w: 3 }); return `${brief(cr)} said take all the time you need, and then said which month ${he(cr)} meant.`; }
    if (k === 'half') { const half = Math.round(Number(x.amt ?? worth(w, f)) / 10) * 5; p.wealth -= half; cr.wealth += half; (w.ledger ??= []).push({ day: w.day, line: `${titled({ p: cr })}, on account`, amount: -half }); f.size = f.size === 'life' ? 'large' : 'small'; (w.player.cool ??= {})[`called:${f.id}`] = w.day + 240; return `${brief(cr)} took the half, folded it once, and wrote something down that was longer than a number.`; }
    if (k.startsWith('way:')) {
      const t = trouble(s);
      if (!t || t.end) { (w.player.cool ??= {})[`called:${f.id}`] = w.day + 120; return `It had been settled by then. ${brief(cr)} says you still owe ${him(cr)} one, and ${he(cr)} will think of something.`; }
      const r = helpWith(c, p, t, k.slice(4), { noDebt: true });
      settleFavour(c, f, true, p, cr, r.what ?? 'did what he could');
      return r.good ? `${r.text} ${brief(cr)} has crossed you off.` : `${r.text} ${brief(cr)} says a try is a try, and has crossed you off all the same.`;
    }
    // a letter from before debts were called in for anything in particular is paid in money
    const r = doIt(c, (x.ask ? x : { ...x, ask: 'money', amt: worth(w, f) }) as Record<string, number | string>, cr);
    settleFavour(c, f, true, p, cr, r.used);
    return r.text;
  },
});

export const TROUBLE_LETTERS = [neighbour, favourAsked, home, offered, called];
