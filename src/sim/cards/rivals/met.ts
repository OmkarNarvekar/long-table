// The outfit that holds the streets has got wind of a piece of his own outfit's work, and is waiting for it (rivalsGetAt in watch.ts).
// He hears of it in time if he is sharp enough, or the one who leads the work is and answers to him (warned.ts), and can still do something:
// send more men, pay for a better plan, or leave it. What decides it is what the people are worth, and never how big either outfit is.
import { anew } from '../../again';
import { era, lim } from '../../corner/kit';
import { evMonth, evOpt as opt } from '../../events';
import { members } from '../../outfits';
import { outNow } from '../../out';
import { addHeat } from '../../street';
import { his, nm, numberWord } from '../../text';
import type { Operation, Outfit, Person, Rank } from '../../types';
import { hoursLeft, isAlive, isInside, noHours, P, skill, spendHours } from '../../world';
import { opHood } from '../../watch';
import { Live, type LiveDef } from '../live';
import type { Stage } from '../stage';
import { cash } from './kit';

/** The cunning it takes to see that they know, before it is too late to do anything about it. */
export const SEES = 12;
const HOURS = 2, PRICE = 200, FURTHER = 12;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const ORDER: Rank[] = ['none', 'associate', 'soldier', 'capo', 'consigliere', 'underboss', 'boss'];

/** Whoever holds those streets for them: the one who runs the most of their places there, or else whoever is in the chair. */
function holder(s: Stage, o: Outfit, hood: number): Person | undefined {
  const { w } = s, free = members(w, o).filter((p) => p.id !== s.you.id && !isInside(w, p)), runs = new Map<number, number>();
  for (const v of w.venues) if (v.owner === o.id && v.hood === hood && v.manager !== undefined) runs.set(v.manager, (runs.get(v.manager) ?? 0) + v.tier);
  return free.filter((p) => runs.has(p.id)).sort((a, b) => runs.get(b.id)! - runs.get(a.id)! || a.id - b.id)[0] ?? free.find((p) => p.id === o.boss) ?? free.sort((a, b) => skill(b, 'nerve') - skill(a, 'nerve') || a.id - b.id)[0];
}
/** The two hardest men he can send: nobody above him, and nobody who is busy. */
function spare({ w, you }: Stage, op: Operation): Person[] {
  const o = w.outfits[op.outfit], out = outNow(w);
  return members(w, o).filter((p) => p.id !== you.id && p.id !== op.leader && !op.team.includes(p.id) && p.tier === 'full' && p.health >= 40 && (you.rank === 'boss' || ORDER.indexOf(p.rank) <= ORDER.indexOf(you.rank)) && !isInside(w, p) && !out.has(p.id) && !((p.tiedUntil ?? 0) > w.day))
    .sort((a, b) => skill(b, 'nerve') - skill(a, 'nerve') || a.id - b.id).slice(0, 2);
}

interface Met { op: Operation; them: Outfit; hood: number; lead: Person; hold: Person; men: Person[]; price: number }
class Known extends Live<Met> {
  constructor(id: string, def: LiveDef<Met>) { super(id, def); }
  protected matter(s: Stage): Met | undefined {
    const { w, x, you } = s, op = w.ops.find((o) => o.id === Number(x.op) && !o.done && o.spoiled), them = w.outfits[Number(x.them)];
    if (!op || !them || them.dissolved || op.outfit !== you.outfitId) return undefined;
    const lead = P(w, op.leader), hood = opHood(w, op), hold = hood === undefined ? undefined : holder(s, them, hood);
    return isAlive(lead) && hold && hood !== undefined ? { op, them, hood, lead, hold, men: spare(s, op), price: era(w, PRICE) } : undefined;
  }
  protected get over() { return { title: 'It is over', words: 'The work was over, one way or the other, before you came to this.', ok: 'So be it' }; }
}

// ---------------------------------------------------------------- the odds
const sendOdds = ({ men, hold }: Met) => lim(0.5 + (men.reduce((n, p) => n + skill(p, 'nerve'), 0) / Math.max(1, men.length) - skill(hold, 'nerve')) / 22 - (men.length < 2 ? 0.12 : 0), 0.1, 0.9);
const planOdds = ({ lead, hold }: Met) => lim(0.5 + (skill(lead, 'cunning') - skill(hold, 'cunning')) / 22, 0.1, 0.9);
const word = (p: number) => (p >= 0.62 ? 'Good odds.' : p >= 0.4 ? 'Fair odds.' : 'Long odds.');

// ---------------------------------------------------------------- the words
/** {work} is the work and where, {who} the outfit that knows, {hold} whoever holds the streets for it. */
const KNOWN = [
  '{Who} knows about {work}. Two strangers have sat in the window across the road since Monday, on one pot of coffee, and {hold} is paying for the coffee.',
  'A florist in {hood} has made up a wreath with no name on the card. {Who} ordered it early, to be ready. They\'ve heard about {work}, and they mean to be there first.',
  '“Tell your people that there\'ll be somebody home.” A boy said it at your door and wouldn\'t take anything for it. It was about {work}. {Who} has got wind of it, and {hold} is the one who\'ll be home.',
  '{Hold} had a haircut on Saturday, and talked all the way through it. By Sunday you had it from the barber: {who} knows about {work}, and has the night right and the door right.',
  'There\'s a dog in the yard that nobody has seen before, and a light on at four in the morning. {Who} holds those streets and has heard about {work}. {Hold} bought the dog.',
];
const SENT = [
  '{men} stood under the lamp in {hood} until {hold}\'s people remembered somewhere else to be. The way is clear again, and {them} will stay until it\'s done.',
  'Nobody hit anybody. {one} ate a pear in front of {hold}\'s men, core and all, and they went home. The job is on again.',
  'There was some shouting, a broken lamp, and a hat in the gutter that didn\'t belong to you. {Who} has gone indoors. {men} will see it through with the others.',
];
const BEATEN = [
  '{men} went down there and found {hold} with more friends than anybody had counted. {hurt} came home in the back of a car with a towel round {his} head. They\'re still waiting for the rest of you.',
  '{Who} saw {men} coming before the car doors were shut. {hurt} has two broken fingers, and nobody over there has moved an inch.',
  'It was over in four minutes. {hurt} took a bottle across the ear, and {hold} sent you the bill for the bottle. They still know, and they\'re still there.',
];
const FOOLED = [
  'The night was changed, and the door, and the driver. For {price} a story went round {hood} about somewhere else, and {hold} has every man on the wrong street. The job is on again, and further along than it was.',
  '{price} bought three new stories and the people to tell them. {Hold} believed the second one. The job is on again, and some of the work is done already.',
  'The old plan went in the stove and {price} went on a better one. {Who} is still guarding the old one. The job is on again, and nearer than it was.',
];
const WASTED = [
  '{price} went on a new plan, and {hold} had heard all of it by the weekend. Nobody has offered you the money back.',
  'You paid {price} to a quiet man with a van. He was so quiet that he never turned up. {Who} is still waiting, and knows as much as before.',
  'You spent {price} putting a story about, and it came back to you from {hold}, with corrections. They still know.',
];
const OFF = [
  'You sent word, and everybody went home to bed. {Hold} sat up two more nights for nothing.',
  'It\'s off. The men were told before supper, and two of them had a second helping. {Who} has nothing to be sore about.',
  'You called it off. The tools went back in the cellar, and {hold} went back to complaining about the rent.',
];
const RUN = [
  'You let it run. They know, and the men are making sandwiches for the night.',
  'You said nothing to anybody and had your dinner. It\'ll go the way it goes.',
  'You left it alone. Somebody asked you about it on the stairs, and you talked about the weather.',
];

const workOf = ({ w, you }: Stage, { op, lead, hood }: Met) => {
  const v = op.venue === undefined ? undefined : w.venues.find((q) => q.id === op.venue), at = v ? `${v.name}, on ${v.street} in ${w.hoods[hood].name}` : w.hoods[hood].name, whose = lead.id === you.id ? 'your' : `${nm(lead)}'s`, t = P(w, op.target);
  return `${whose} ${op.kind === 'hijack' ? `truck job in ${w.hoods[hood].name}` : op.kind === 'hit' && t ? `business with ${nm(t)} in ${w.hoods[hood].name}` : op.kind === 'bombing' ? `parcel for ${at}` : op.kind === 'shakedown' ? `call on ${at}` : `move on ${at}`}`;
};
function tell(s: Stage, m: Met, key: string, list: readonly string[], more: Record<string, string> = {}) {
  const names = m.men.map(nm), fill: Record<string, string> = {
    who: m.them.name, Who: cap(m.them.name), hold: nm(m.hold), Hold: nm(m.hold), hood: s.w.hoods[m.hood].name, work: workOf(s, m), price: cash(m.price),
    men: names.join(' and '), them: names.length > 1 ? 'the two of them' : names[0] ?? '', one: names[0] ?? '', ...more,
  };
  return anew(s.c, `met.${key}`, list).replace(/\{(\w+)\}/g, (_, k: string) => fill[k] ?? '');
}

const MET = new Known('move_met', {
  stamp: 'THEY KNOW', art: 'street', mood: 'tense', waits: null, auto: 'run',
  title: (_s, { them }) => `${cap(them.name)} knows you are coming`,
  words: (s, m) => {
    const by = skill(s.you, 'cunning') >= SEES || m.lead.id === s.you.id ? 'You saw it in time.' : `${nm(m.lead)} saw it in time.`;
    return `${evMonth(s.c)}. ${tell(s, m, 'known', KNOWN)} ${by} ${m.op.kind === 'hijack' ? 'Left as it is, it\'ll bring in about a third of what it should.' : 'Left as it is, it\'ll come to nothing.'}`;
  },
  choices: (s, m) => {
    const { w, you } = s, { lead, hold, men, price } = m, led = lead.id === you.id ? 'Your own cunning' : `${nm(lead)}'s cunning`;
    const poor = isInside(w, you) ? 'You can\'t do it from where you are.' : you.wealth < price ? `It would take ${cash(price)}, and you haven't got it.` : hoursLeft(w) < HOURS ? noHours(HOURS) : undefined;
    return [
      men.length ? opt('send', men.length > 1 ? 'Send more men' : 'Send another man', `${men.map(nm).join(' and ')} will go, and ${men.length > 1 ? 'are' : 'is'} busy for a month. ${men.length > 1 ? 'Their' : cap(his(men[0]))} nerve decides it, against ${nm(hold)}'s.${men.length < 2 ? ' Two would do better than one.' : ''} If it goes badly, somebody is hurt. ${word(sendOdds(m))}`)
        : { ...opt('send', 'Send more men', 'Two more, to clear the way for the others.'), req: 'You have nobody free to send.', off: true },
      { ...opt('double', 'Double the effort', `A new plan, and money to make it stick. It costs ${cash(price)} and ${numberWord(HOURS)} hours, and the money is gone either way. ${led} decides it, against ${nm(hold)}'s. If it works, the job comes sooner. ${word(planOdds(m))}`), ...(poor ? { req: poor, off: true } : {}) },
      opt('off', 'Call it off', `Nothing is rolled. Nobody is hurt, and ${m.them.name} won't hold it against you.`),
      opt('run', 'Let it run', `${m.op.kind === 'hijack' ? 'It will bring in about a third.' : 'It will fail.'} You only hear of these things in time with a cunning of ${SEES} or more, your own or that of whoever leads the work.`),
    ];
  },
  chosen: (s, m, k) => {
    const { c, w, rng, you } = s, { op, men, price } = m;
    if (k === 'send' && men.length) {
      const ok = rng.chance(sendOdds(m));
      for (const p of men) { op.team.push(p.id); p.tiedUntil = w.day + 30; }
      addHeat(w, m.hood, 3);
      if (ok) { clear(op); return tell(s, m, 'sent', SENT); }
      const hurt = rng.pick(men);
      hurt.health = Math.max(5, hurt.health - rng.int(12, 26));
      return tell(s, m, 'beaten', BEATEN, { hurt: nm(hurt), his: his(hurt) });
    }
    if (k === 'double') {
      if (you.wealth < price || hoursLeft(w) < HOURS) return 'You hadn\'t the money or the hours for it by then, and it stayed as it was.';
      const ok = rng.chance(planOdds(m));
      spendHours(w, HOURS); you.wealth -= price;
      (w.ledger ??= []).push({ day: w.day, line: 'a new plan, when the old one got about', amount: -price });
      if (!ok) return tell(s, m, 'wasted', WASTED);
      clear(op); op.progress = Math.min(99, op.progress + FURTHER);
      return tell(s, m, 'fooled', FOOLED);
    }
    if (k === 'off') {
      op.done = true; op.result = 'called off'; w.metrics.opsFailed++;
      // what they had against him for the try goes with it (rivalsGetAt put it there)
      const g = m.them.grudges; if (g?.[op.outfit]) g[op.outfit] = Math.max(0, g[op.outfit] - SORE);
      return tell(s, m, 'off', OFF);
    }
    return tell(s, m, 'run', RUN);
  },
});
/** What an outfit holds against another for work on its ground that it has got wind of: the same 6 as in `rivalsGetAt`. */
const SORE = 6;
/** They've had their one look at it: `rivalsGetAt` leaves it alone after this. */
function clear(op: Operation) { op.spoiled = false; (op.tried ??= []).push('met'); }

export const MET_CARDS = [MET];
