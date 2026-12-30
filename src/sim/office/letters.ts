// The letters the offices send: a man who wants something, word of what is coming, and a man who has gone over to somebody else.
import type { DecisionOption, Outfit, Person, Seat } from '../types';
import { evOpt as opt, raise } from '../events';
import { director, type Cast } from '../director';
import { PersonPart } from '../directors/parts';
import { Live, type LiveDef } from '../cards/live';
import type { Stage } from '../cards/stage';
import type { Ctx } from '../world';
import { yearOf } from '../calendar';
import { anew } from '../again';
import { He, he } from '../text';
import { cap, mine, money, oweLine } from '../force/kit';
import { DOES } from './worth';
import { called, fill, holderOf, officeById, warm } from './kit';
import { seeTo, wantOf, waysFor } from './wants';
import { landed, seen, takeWay, told, waysOut, type BlowKind, type Threat } from './blows';

const off = (key: string, label: string, hint: string | undefined, why: string | undefined): DecisionOption => ({ key, label, hint, req: why, off: !!why });
type At = { s: Seat; h: Person };
const at = (c: Ctx, x: Cast): At | undefined => { const s = officeById(c.w, x.seat), h = s && holderOf(c.w, s); return s && h && (x.who === undefined || h.id === Number(x.who)) ? { s, h } : undefined; };
const by = (c: Ctx, x: Cast): Outfit | undefined => (Number(x.by) >= 0 ? c.w.outfits[Number(x.by)] : undefined);

interface Over<M> {
  find: (s: Stage) => M | undefined;
  /** The answer that is left when it is over, and what is said to it. */
  key: string;
  late: (s: Stage) => string;
  heading: (s: Stage) => string;
  /** The answers when it is over, if not the one. */
  left?: DecisionOption[];
}
/** A letter from downtown: it is about an office and whoever sits in it, and each says what it needs of them. */
class Downtown<M> extends Live<M> {
  constructor(id: string, def: LiveDef<M>, private readonly end: Over<M>) { super(id, { cast: { who: new PersonPart({ you: true, age: [0, 120], anywhere: true }) }, domain: 'seats', ...def }); }
  protected matter(s: Stage) { return this.end.find(s); }
  private past(c: Ctx, x: Cast) { return this.matter(this.stage(c, x)) === undefined; }
  title(c: Ctx, x: Cast) { return this.past(c, x) ? this.end.heading(this.stage(c, x)) : super.title(c, x); }
  options(c: Ctx, x: Cast) { return this.past(c, x) ? this.end.left ?? [opt(this.end.key, 'Good')] : super.options(c, x); }
  auto(c: Ctx, x: Cast) { return this.past(c, x) ? this.end.key : super.auto(c, x); }
  resolve(c: Ctx, x: Cast, key: string) { return this.past(c, x) ? this.end.late(this.stage(c, x)) : super.resolve(c, x, key); }
}

const wanted = ({ c, x }: Stage) => { const q = at(c, x), m = mine(c.w), v = q && m && wantOf(c.w, m, q.s, q.h); return q && v ? { ...q, v } : undefined; };
const WANT = new Downtown('of_want', {
  waits: 20, gone: { words: 'Whatever it was, it has been seen to.' },
  title: (_s, { v }) => v.title || 'Somebody wanted something',
  words: ({ c, w }, { h, v }) => { const him = h.sex === 'f' ? 'her' : 'him'; return `${v.text}\n\n${oweLine(w, h) ?? told(c, 'envelope',
    `You pay ${him} every month. ${He(h)} would like to know what that makes you.`,
    `${He(h)} has your envelope every month, and has never mentioned it. ${He(h)} didn't mention it now.`,
    `There was the envelope, of course, ${he(h)} said. This would be between friends.`,
    `You've been paying ${him} by the month. This is the first of the month, ${he(h)} said, and ${he(h)} wasn't talking about that.`,
  )}`; },
  choices: ({ w }, { s }) => { const ws = waysFor(w, s); return [...ws.map((y) => off(y.key, y.price ? `${y.label} (${money(y.price)})` : y.odds ? `(Nerve) ${y.label}` : y.label, [y.odds ? cap(y.odds) + '.' : '', y.hint].filter(Boolean).join(' '), y.block)), opt('later', ws.length ? '“I\'ll see what I can do”' : 'Good', ws.length ? 'It stays on the Seats of Power page until the day. Let it go by and it will be remembered.' : undefined)]; },
  auto: ({ w }, { s }) => waysFor(w, s).find((y) => !y.block)?.key || 'later',
  chosen: ({ c }, { s, h }, k) => (k === 'later' ? told(c, 'later',
    `${called(s, h)} said that there was no hurry, and wrote down the date.`,
    `“Of course,” said ${called(s, h)}. “When you can.” ${He(h)} stayed for longer than it takes to say it.`,
    `${called(s, h)} thanked you for listening, and told you again what it was, in case you'd been listening to something else.`,
    `${called(s, h)} shook your hand and kept hold of it. A lot of people say that, ${he(h)} said.`,
  ) : seeTo(c, s, k)),
}, {
  find: wanted, key: 'later', heading: () => 'Somebody wanted something',
  late: ({ c, x }) => (at(c, x) ? 'That has been seen to already.' : 'There is a different man in the office now, and he has wants of his own.'),
});

/** Word of what is coming, each with its own heading. {who} is the one who does it, {n} the places, {mics} what the papers have brought.
 *  The ones that say it has happened before are only for somebody it has happened to (blows.ts keeps the day). */
interface Coming { head: string; say: string; again?: true }
const COMING: Record<BlowKind, Coming[]> = {
  strike: [
    { head: 'Out on Monday', say: 'The boy who sweeps the hall came to the back door. {who} is calling the men out on Monday, he says, and it\'s only at your places. {N}. They have the signs painted already. One of them is spelled wrong.' },
    { head: 'The drinking water', say: 'There\'s going to be a strike about the drinking water. Nobody has ever said a word about the water before. It\'s at {n}, and it is nowhere else, and {who} hasn\'t been answering the telephone.' },
    { head: 'A dollar a day, and lunch', say: 'A man you\'d never met bought you a drink. He has a wife and three children, he said, and nothing against you. He\'ll be outside {n} on Monday with a sign. {who} is paying a dollar a day, and lunch.' },
    { head: 'Four feet over', say: '{who} has been round {n} with a tape measure. There\'s a rule now about how far a man may have to walk to the lavatory, and yours have to walk four feet more than that. They\'re coming out on Monday.' },
    { head: 'They all want Monday off', say: 'The men at {n} have asked for Monday off, every one of them, and they were embarrassed about it. {who} has told them what they\'re angry about. Two of them had to have it explained again.' },
    { head: 'The water again', again: true, say: 'It\'s the drinking water. The men at {n} had thought that it was settled. {who} has tasted it, and says that it has got worse.' },
    { head: 'The same signs', again: true, say: 'The signs from the last time were never thrown out. They\'re drying in the yard behind the hall now with a new coat of paint on, and {who} wants them outside {n} by Monday.' },
    { head: 'Same again', again: true, say: '“Same again,” said the boy from the hall, and he held up some fingers to show how many weeks. {who} is calling them out at {n}. It didn\'t kill you before, {he} says.' },
  ],
  inspect: [
    { head: 'Four men with clipboards', say: 'A clerk at the Department of Buildings has a cousin who has a cousin. {who} has asked for four inspectors, by name, for {n}. They are the four who find things.' },
    { head: 'A terrible drain', say: '“You have a drain,” said the man at the bar, who had never been in before. “At {n}. I\'m told it\'s a terrible drain.” He finished his beer. “{who} is very upset about it.”' },
    { head: 'Somebody has reported a smell', say: 'There has been a letter about a smell at {n}. It was typed on the machine in the ward office, which drops its e\'s, and it got to the Department a day before the smell did. {who} has asked them to be thorough.' },
    { head: 'A second staircase', say: '{N} will be wanting a second staircase. Nobody has said so yet. {who} was at lunch, and wondered out loud how people managed without one, and two of the men at the table were inspectors.' },
    { head: 'The new inspectors', say: 'The man who looks at the scales and the stairs on your street has been moved to another district. He came to say goodbye. He knows the new ones, and he wouldn\'t buy a dog from them. {who} picked them, and they start with {n}.' },
    { head: 'Four men and a wire', again: true, say: 'It\'s a wire this time. They know where it is already, and they haven\'t been in to find it. {who} has put down {n}, and the day, and the same four men.' },
    { head: 'He still has your pencil', again: true, say: 'The four with the clipboards have been told to keep Thursday free for {n}. One of them went off with your pencil the last time. He sent it back, with word that {who} had asked for him specially, and that he was sorry.' },
    { head: 'Not satisfied', again: true, say: '{who} isn\'t satisfied about {n}. {He} wasn\'t satisfied the last time either, and then it took a letter, and a second letter, and most of a month.' },
  ],
  sermon: [
    { head: 'Something loud on Sunday', say: '{who} has asked the organist for something loud on Sunday, and has told the altar boys that they may want to sit near the door. It is about you. It was being practised this morning, and you could hear it from the barber\'s.' },
    { head: 'Not this Sunday', say: 'Four different women have told your mother not to come to church this Sunday, and wouldn\'t say why. {who} has been seen looking up your street on a map.' },
    { head: 'A ribbon in the big Bible', say: '{who} had the big Bible brought up and put a ribbon in it, at Judas. Then {he} sent across to the parish office, to find out how you spell your name.' },
    { head: 'Extra chairs', say: 'They\'re putting out extra chairs at the church. {who} hasn\'t told anybody what the sermon is about this Sunday. {He} has told them who.' },
    { head: 'With the vestry door open', say: 'The boy who carries the candles stopped you to ask if it was true, and if you were going to do it again. {who} has been trying the sermon out in the vestry, with the door open.' },
    { head: 'The second part', again: true, say: '{who} has found that there is more about you in the Bible than {he} had thought. There\'ll be a second part on Sunday.' },
    { head: 'From other parishes', again: true, say: 'They\'re coming from other parishes this time. The last sermon about you was very well thought of, and {who} has been asked if {he} would do the part about the silver.' },
    { head: 'Come early', again: true, say: '{who} is going to preach on you again. People have been told to come early. The last time there were some who had to stand in the porch, and they missed the address.' },
  ],
  series: [
    { head: 'A man with a sandwich', say: 'There\'s a man with a camera across from your front door. He has a sandwich, so he means to stay. {who} has cleared five days for it, on the front, with a map.' },
    { head: '“Our Neighbours”', say: 'The boy who brings the paper says that his boss says that you should buy a lot of them next week. {who} has a series about you. They\'re calling it “Our Neighbours”.' },
    { head: 'Three cups of coffee', say: 'A young man with a notebook has been buying coffee for anybody who ever owed you money. One of them has had three cups and has started on the pie. {who} wants it for Monday\'s front page.' },
    { head: 'What you were like at school', say: 'Somebody from the paper went to your old school to ask what you were like. They said that you were quiet. {who} is going to call it “The Quiet One”, and it will run all week.' },
    { head: 'Your better side', say: 'They\'ve been asking in the shops which is your better side. {who} has a week of the front page put by for you, and all {he} has got for Wednesday is a photograph of your back.' },
    { head: 'Back, by request', again: true, say: 'They\'re running it again. {who} says that people wrote in and asked. There\'s a new photograph, and in this one you have your eyes open.' },
    { head: 'Five more days of you', again: true, say: 'There are going to be five more days of you in the paper. {who} kept the best ones back the last time, it turns out, and there are readers who want to know what happened next.' },
    { head: 'He has bought a bicycle', again: true, say: 'The boy who sells the paper on your corner bought a bicycle out of the last time you were in it. He thought you\'d want to know that it\'s next week. {who} has asked for a map again, and a bigger one.' },
  ],
  hearing: [
    { head: 'A jug of water', say: '{who} is going to hold a hearing. There will be a jug of water and {mics}, and your bookkeeper has been sent a letter asking him to bring the books. He\'s in your kitchen now, with his hat on.' },
    { head: 'Greetings', say: 'A man in a clean collar has left a paper with your bookkeeper. It starts with the word “Greetings”. {who} has booked the large room.' },
    { head: 'The tenth chair', say: 'Nine chairs have been carried into the large room downtown, and a tenth has been put facing them. {who} sat in the tenth to see how it felt, and had an inch taken off the legs. It\'s for your bookkeeper.' },
    { head: 'The only thing on the list', say: 'Two clerks have been through the wastepaper behind your bookkeeper\'s, and left it tidier than they found it. {who} is holding a hearing. It\'s down for three days, and you\'re the only thing on the list.' },
    { head: 'A rehearsal', say: '{who} would like to hear what the public thinks of you, and has hired some. There has been a rehearsal. One old lady wept so well that she\'s been moved to the first morning, before your bookkeeper.' },
    { head: 'Something he remembered', again: true, say: 'The hearing is to be opened again, because your bookkeeper has remembered something. That\'s what {who} says. The bookkeeper is in your kitchen, and he swears that he hasn\'t.' },
    { head: 'They kept the jug', again: true, say: 'They kept the jug. {who} has booked the large room for another go, and has asked for the books that your bookkeeper said were in a flood. There\'s a man coming who knows about floods.' },
    { head: 'A thicker paper', again: true, say: 'There\'s a second paper for your bookkeeper, and it\'s thicker than the first. {who} didn\'t get all the answers that {he} wanted the last time, and has made a list of the ones that are still owing.' },
  ],
};
/** Which telling it is. It is chosen as the letter is opened, and kept, so that the heading goes with the words. */
const tellOf = ({ c, x }: Stage): Coming => {
  const k = x.k as BlowKind, all = COMING[k], had = landed(c.w, x.seat, k);
  if (x.tell === undefined) x.tell = anew(c, `of:${k}`, all.flatMap((y, i) => (!y.again || had ? [`${i}`] : [])));
  return all[Number(x.tell)] ?? all[0];
};
const coming = (s: Stage, h: Person, who: string, n: string) => fill(h, tellOf(s).say.replace(/\{who\}/g, who).replace(/\{n\}/g, n).replace(/\{N\}/g, cap(n)).replace(/\{mics\}/g, yearOf(s.w.day) < 1935 ? 'nine men with notebooks' : 'nine microphones'));
/** Whose idea it was: the ones who pay him, or his own. */
function behind({ c, x }: Stage, s: Seat, h: Person, o: Outfit | undefined): string {
  const him = h.sex === 'f' ? 'her' : 'him', ill = seen(c.w, x.seat, 'ill') && `It cost you once for ${him} to be ill that week. ${He(h)} has been very well since.`;
  return o ? told(c, 'paid',
    `${cap(o.name)} pay ${him}, and this is what they are paying for.`,
    `It was ${o.name}'s idea. ${He(h)} only had to be told where you live.`,
    `${He(h)} takes an envelope from ${o.name}, and once in a while ${he(h)} has to earn it.`,
    `A hamper came for ${him} last week from ${o.name}, and it wasn't anybody's birthday.`,
    `${He(h)} has never cared about you one way or the other. ${cap(o.name)} care, and they pay by the month.`,
    ill && `${ill} ${cap(o.name)} have been paying the doctor.`,
  ) : told(c, 'unpaid',
    `Nobody is paying ${him} for it. ${He(h)} just doesn't care for you.`,
    `There's no money in it for ${him}. ${He(h)} has been looking forward to it.`,
    `You asked who was behind it, and nobody is. ${He(h)} thought of it ${him}self.`,
    `${He(h)} is doing this one for nothing. It must have been something you said.`,
    ill,
  );
}
const placesIn = (c: Ctx, x: Cast) => { const n = String(x.at || '').split(',').filter(Boolean).map((i) => c.w.venues.find((v) => v.id === Number(i))?.name).filter(Boolean) as string[]; return n.length < 2 ? n[0] ?? 'your places' : `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}`; };

const sat = ({ c, x }: Stage) => at(c, x);
const places = (x: Cast) => String(x.at || '').split(',').filter(Boolean).map(Number);
const trouble = (s: Stage) => tellOf(s).head;
const BLOW = new Downtown<At>('of_blow', {
  gone: { words: 'There was talk of trouble from downtown, and it came to nothing.' },
  waits: null,
  title: trouble,
  words: (at, { s, h }) => `${coming(at, h, called(s, h), placesIn(at.c, at.x))}\n\n${behind(at, s, h, by(at.c, at.x))}`,
  choices: ({ c, x }, { s }) => waysOut(c.w, s, by(c, x)).map((y) => off(y.key, y.label, y.hint, y.block)),
  auto: ({ c, x }, { s }) => waysOut(c.w, s, by(c, x)).find((y) => (y.key === 'friend' || y.key === 'pay') && !y.block)?.key ?? 'let',
  chosen: ({ c, x }, { s }, k) => takeWay(c, s, by(c, x), x.k as BlowKind, places(x), k),
}, { find: sat, key: 'let', heading: trouble, late: () => 'It came to nothing. There is a different man in the office now.' });

const offer = ({ c, x }: Stage) => (by(c, x) ? 'A better offer' : 'An envelope comes back');
const KEEP = [opt('go', '“So be it”', 'You save the envelope.'), opt('see', 'Go and see about it', 'An hour of listening. It isn\'t too late to be polite.')];
const struck = 'You crossed out the name, and the price.';
const LOST = new Downtown<At>('of_lost', {
  waits: 20, gone: { words: 'Somebody you used to pay has left his office.' },
  title: offer,
  words: ({ c, x }, { s, h }) => { const o = by(c, x); return `${o ? `${called(s, h)} has stopped taking your envelope. ${He(h)} takes one from ${o.name}. ${cap(he(h))} says that they listen.` : `Your envelope came back, with the money in it and nothing else. ${called(s, h)} asked you for things, and you were busy.`}\n\nYou have lost this: ${(DOES[s.kind] ?? 'a friend downtown').replace(/^./, (y) => y.toLowerCase())}.${o ? ` ${cap(o.name)} have it now.` : ''}`; },
  choices: () => KEEP,
  auto: 'go',
  chosen: ({ c }, { s, h }, k) => { if (k === 'go') return struck; warm(c.w, s, 18); return `You sat and heard all of it, and it took until dark. ${called(s, h)} isn't yours again, but ${he(h)} walked you to the door. You could make another offer.`; },
}, { find: sat, key: 'go', heading: offer, left: KEEP, late: () => struck });

export const tellWant = (c: Ctx, s: Seat) => raise(c, 'of_want', { seat: s.id, who: s.holder! });
export const blowCast = (t: Threat) => ({ seat: t.s.id, who: t.h.id, by: t.by?.id ?? -1, k: t.k, at: t.at.map((v) => v.id).join(',') });
export const tellLost = (c: Ctx, s: Seat, h: Person, to?: Outfit) => raise(c, 'of_lost', { seat: s.id, who: h.id, by: to?.id ?? -1 });
export function wireOfficeLetters() { director.add(WANT, BLOW, LOST); }
