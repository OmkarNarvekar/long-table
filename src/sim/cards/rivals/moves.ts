// Another outfit is coming for a place of his outfit's, and the watch has heard of it (warned.ts). What he can do about it goes by who holds
// the street, who is free and how far along it is, so the answers are the map's own (`favourView`), whatever they are on the day.
import { anew } from '../../again';
import { evMonth, evOpt as opt } from '../../events';
import { he, nm, numberWord } from '../../text';
import type { DecisionOption, OpIntel, Operation, Venue } from '../../types';
import { cmdInterfere, favourView, monthsLeft, watchOf, type FavourOption } from '../../watch';
import { isAlive, isInside, P } from '../../world';
import { Live, type LiveDef } from '../live';
import type { Stage } from '../stage';
import { cash } from './kit';

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** {Who} is the outfit, {say} what is said of whose it is, {time} how long there is. */
const TAKING = [
  '{Who} means to have {place}, on {street} in {hood}. Two people brought it to you who haven\'t spoken to each other since a christening, and they both had it the same. You\'ve got {time}.',
  'It came by way of a waiter, who heard it over the veal. {Who} has picked out {place}, on {street} in {hood}, and there was some argument about who would get the keys. It won\'t be longer than {time}.',
  '“They\'ve been counting the chairs.” That was the whole of the message, and it was about {place}, on {street} in {hood}. {Who} is behind it, and nobody doubts it. They\'ll be ready in {time}.',
  '{Who} has ordered two new locks and had a word with a sign painter. Both are for {place}, on {street} in {hood}, which still belongs to your outfit. They mean to be in there in {time}.',
  'Somebody\'s cousin drives for {who}, and talks at the barber\'s. This week it was all about {place}, on {street} in {hood}: who goes in at the front, and who stands in the yard. They want it done in {time}.',
];
const BOMBING = [
  '{Who} means to put a bomb in {place}, on {street} in {hood}. Whoever bought the fuse gave a name and an address for the receipt. You\'ve got {time}.',
  'There\'s a parcel being made up for {place}, on {street} in {hood}, and it isn\'t a cake. {Who} is paying for it. It\'ll be {time} before it\'s delivered.',
  'Six sticks of dynamite have gone from a quarry, and the watchman has a new overcoat. {Who} has them. They\'re for {place}, on {street} in {hood}, in {time}.',
  'A plasterer was asked by {who} which wall holds up {place}, on {street} in {hood}. He told them, and then he went home and couldn\'t eat. They mean to bring it down in {time}.',
];
const TALK = [
  'There\'s talk in {hood}. Somebody has an eye on {place}, on {street}. {say} If there\'s anything in it, it\'s {time} off.',
  'The butcher had it from a customer, and the barber had it from the butcher: somebody is going to make a move on {place}, on {street} in {hood}. {say} It could be {time}, or it could be nothing.',
  'Two people have asked this week if your outfit was giving up {place}, on {street} in {hood}. Nobody had told them that it was for sale. {say} Call it {time}, if it\'s true.',
  'Somebody heard half of a telephone call through a wall. The half was about {place}, on {street} in {hood}, and what time it shuts. {say} There may be {time} in it.',
];
const SAID = ['They say it\'s {who}, though nobody will swear to it.', 'The name that goes with it is {who}, and the man who said it took it back.', 'Most people think it\'s {who}. Most people thought that the last time.'];
const NO_NAME = ['Nobody will say whose men they are.', 'Ask who, and everybody has a bus to catch.', 'There\'s no name to go with it.'];
const LEFT = ['You left it for now. It\'s marked on the map, and can be seen to from there while there\'s time.', 'You said that you\'d think about it. The map has a mark on the place, and whatever can be done can be done from there.', 'You put it to one side, under the ashtray. When you want it, it\'s on the map.'];
const ODDS: Record<FavourOption['odds'], string> = { good: 'Good odds.', fair: 'Fair odds.', long: 'Long odds.' };

interface Move { op: Operation; it: OpIntel; v: Venue }
class Heard extends Live<Move> {
  constructor(id: string, def: LiveDef<Move>) { super(id, def); }
  protected matter({ w, x, you }: Stage): Move | undefined {
    const op = w.ops.find((o) => o.id === Number(x.op) && !o.done), it = op && watchOf(w).seen[op.id], v = op && w.venues.find((q) => q.id === op.venue);
    return op && it && v && v.owner === you.outfitId ? { op, it, v } : undefined;
  }
  protected get over() { return { title: 'It is over', words: 'It was over before you came to it, one way or the other.', ok: 'So be it' }; }
}

const who = ({ w }: Stage, it: OpIntel) => (it.culprit === undefined ? undefined : w.outfits[it.culprit]?.name);
const sure = (it: OpIntel) => it.certain && it.culprit !== undefined;

const HEARD = new Heard('move_heard', {
  stamp: 'TROUBLE COMING', art: 'street', mood: 'tense', waits: null, auto: 'leave',
  title: (s, { op, it, v }) => (!sure(it) ? `There is talk about ${v.name}` : op.kind === 'bombing' ? `${cap(who(s, it) ?? 'somebody')} means to bomb ${v.name}` : `${cap(who(s, it) ?? 'somebody')} wants ${v.name}`),
  words: (s, { op, it, v }) => {
    const { c, w } = s, n = monthsLeft(op), name = who(s, it) ?? '', runs = P(w, v.manager);
    const list = !sure(it) ? TALK : op.kind === 'bombing' ? BOMBING : TAKING, key = !sure(it) ? 'talk' : op.kind === 'bombing' ? 'bomb' : 'take';
    const fill: Record<string, string> = { place: v.name, street: v.street, hood: w.hoods[v.hood]?.name ?? 'the city', time: n === 1 ? 'about a month' : `about ${numberWord(n)} months`, who: name, Who: cap(name) };
    const put = (t: string) => t.replace(/\{(\w+)\}/g, (_, k: string) => fill[k] ?? '');
    fill.say = sure(it) ? '' : put(name ? anew(c, 'move.said', SAID) : anew(c, 'move.noname', NO_NAME));
    const keeper = !runs || !isAlive(runs) || isInside(w, runs) ? '' : runs.id === s.you.id ? ' You run it yourself.' : ` ${nm(runs)} runs it, and ${he(runs)} has been told.`;
    const f = favourView(w, op.id), shut = f && !f.options.length && f.reason ? ` ${f.reason}` : '';
    return `${evMonth(c)}. ${put(anew(c, `move.${key}`, list))}${keeper}${shut}`;
  },
  choices: ({ w }, { op }) => [
    // nobody is paid to look away from his own people, so there is no use in showing him that one shut
    ...(favourView(w, op.id)?.options ?? []).filter((o) => o.ok || o.key !== 'cut').map((o): DecisionOption => ({
      key: o.key, label: o.label, hint: [o.blurb, o.price ? `It costs ${cash(o.price)}.` : '', o.sure ? '' : ODDS[o.odds]].filter(Boolean).join(' '), ...(o.ok ? {} : { req: o.why, off: true }),
    })),
    opt('leave', 'Leave it for now', 'It stays on the map, and can be seen to from there while there is time.'),
  ],
  chosen: ({ c }, { op }, k) => (k === 'leave' ? anew(c, 'move.left', LEFT) : cmdInterfere(c, op.id, k).text),
});

export const MOVE_CARDS = [HEARD];
