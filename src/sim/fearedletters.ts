// The player and the men who hold a place: the letters when he has crossed one of them (feared.ts runs the clock), what he can
// do when the place is his, and the two men a boss chooses to sit beside him. Registered at startup (see wire.ts).
import { allowWait } from './director';
import { evMonth, evOpt as opt, raise, registerSpecs } from './events';
import { believed, closeReckoning, crossing, handling, holdsPlace, moveWord, reckonHooks, secondOf, strikeBack } from './feared';
import { suspect } from './informants';
import { addHeat } from './law';
import { infl } from './kit';
import { fillSeat, members, rankValue } from './outfits';
import { crewMen, isPicked, pickable, PICK_STANDING, MAX_PICKED, pickedRoom, PICKED_NAME, pickMan } from './crews';
import { activeScheme, startScheme } from './schemes';
import { addHeat as hoodHeat, moveSentiment } from './street';
import { askedOf } from './stories/kit';
import { Cap, first, He, he, him, his, nm } from './text';
import type { Outfit, Person, Reckoning, World } from './types';
import { age, chron, getRel, has, hatred, isAlive, isInside, isLawman, loyalty, P, recompute, remember, skill, type Ctx } from './world';
import { clamp, denHooks, unknownSecret, VERBS, type Ap, type AX } from './approaches';

type X = Record<string, number | string>;
const me = (c: Ctx) => c.w.people[c.w.player.charId];
const cap1 = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const cash$ = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;
const rec = (c: Ctx, x: X): Reckoning | undefined => (c.w.reckonings ?? []).find((r) => r.id === Number(x.r) && !r.end);
const byOf = (c: Ctx, x: X): Person => c.w.people[Number(x.by)];
const ledger = (c: Ctx, n: number, line: string) => { me(c).wealth += n; (c.w.ledger ??= []).push({ day: c.w.day, line, amount: n }); };

// ---------------------------------------------------------------- when the player has crossed one

reckonHooks.step = (c, r) => {
  const { w } = c, by = w.people[r.by];
  // a name with nothing behind it: the warning was all there was
  if (r.stage !== 'warning' && by.seat!.temper === 'easy') {
    closeReckoning(w, r, 'nothing'); moveWord(by, -18);
    raise(c, 'notice', { title: `Nothing came of it`, text: `You waited a month for whatever ${nm(by)} was going to do. ${He(by)} was seen on Sunday feeding pigeons, with soup on ${his(by)} tie. The street waited too, and it has drawn its own conclusions.` });
    return;
  }
  const kind = `feared_${r.stage}`;
  if (w.pending.some((d) => d.kind === kind)) return;
  const x: X = { r: r.id, by: r.by, v: c.rng.int(0, 1) };
  if (r.stage === 'price') x.amount = askedOf(w, me(c), by.seat!.temper === 'terror' ? 520 : 320);
  if (r.stage === 'last') x.amount = askedOf(w, me(c), r.dead ? 2600 : 900);
  // what is done is done before anybody writes to say so
  if (r.stage === 'due') x.line = strikeBack(c, by, me(c));
  r.due = w.day + 45;                       // if it is never answered, it comes round again
  raise(c, kind, x);
};

const step = (c: Ctx, r: Reckoning, stage: Reckoning['stage'], days: number) => { r.stage = stage; r.due = c.w.day + days; };
/** Somebody at home who can tell him to leave it: the player's own boss, unless that is who he is or who he crossed. */
function above(c: Ctx, by: Person): Person | undefined {
  const p = me(c), o = p.outfitId !== null ? c.w.outfits[p.outfitId] : undefined, b = o && P(c.w, o.boss);
  return isAlive(b) && b.id !== p.id && b.id !== by.id && !isInside(c.w, b) ? b : undefined;
}
const aboveOdds = (c: Ctx, by: Person, b: Person) => clamp(0.4 + (loyalty(c.w, b.id, me(c).id) - (by.outfitId === b.outfitId ? loyalty(c.w, b.id, by.id) : 10)) / 110 + skill(me(c), 'presence') * 0.012 - (by.rank === 'capo' ? 0 : 0.12), 0.1, 0.9);
const sorryOdds = (c: Ctx, by: Person) => clamp((by.seat?.temper === 'terror' ? 0.36 : by.seat?.temper === 'steady' ? 0.58 : 0.9) + (skill(me(c), 'presence') - 8) * 0.03 - (has(by, 'vindictive') ? 0.12 : 0) + (has(by, 'forgiving') ? 0.15 : 0), 0.1, 0.95);
const word = (n: number) => (n >= 0.7 ? 'Likely to work.' : n >= 0.45 ? 'Could go either way.' : 'A long shot.');

const aboveOpt = (c: Ctx, by: Person) => { const b = above(c, by); return b ? [opt('above', `"I'm taking this to ${first(b)}."`, `${nm(b)} can tell ${him(by)} to leave it. ${word(aboveOdds(c, by, b))} If ${he(b)} won't, you've made it worse.`)] : []; };
const strikeOpt = (c: Ctx, by: Person) => (activeScheme(c.w, me(c).id) ? [] : [opt('strike', `"Then ${he(by)} goes before I do."`, `You start planning to have ${nm(by)} killed. It takes months, people talk, and ${he(by)} is still coming.`)]);
function goAbove(c: Ctx, r: Reckoning, by: Person): string | undefined {
  const b = above(c, by);
  if (!b) return undefined;
  if (c.rng.chance(aboveOdds(c, by, b))) {
    closeReckoning(c.w, r, 'above'); moveWord(by, -4);
    remember(c.w, me(c).id, b.id, { kind: 'debt', act: 'vouched', w: 10 });
    return `${nm(b)} heard you out, picked something off ${his(b)} sleeve, and said ${he(b)}'d mention it. Whatever ${he(b)} said took two minutes. ${first(by)} nodded to you on Friday from across the room, and that's the end of it.`;
  }
  remember(c.w, by.id, me(c).id, { kind: 'slight', act: 'refused_favour', w: 5 });
  return undefined;
}
function plan(c: Ctx, by: Person): string {
  startScheme(c, 'murder', me(c), by, 'before he gets to you');
  return `You told two people, and that's two more than you'd like. ${first(by)} walks the same dog down the same block every night at nine. You've started to notice things like that.`;
}
const gone = 'It settled itself before anybody could get to it.';

const OPEN: Record<string, ((c: Ctx, by: Person) => string)[]> = {
  capo: [
    (_c, by) => `The kid who shines shoes outside the club won't take your nickel. There's a car across the street with two men in it eating peaches out of a bag, and they've been there since ten. One of them gets out, wipes his hands, and tells you ${nm(by)} is disappointed. He says the word like he practised it on the way over.`,
    (_c, by) => `"You know who that was, what you did that to?" your barber says, and he stops shaving. He's talking about ${nm(by)}. By four o'clock a man you've never seen is sitting at your usual table with his hat on, drinking your usual drink. He says ${first(by)} would like to hear from you. Then he asks what time your street goes to bed.`,
  ],
  underboss: [
    (_c, by) => `The telephone rings at supper. A voice says ${nm(by)} wants to see you, there's a car downstairs, and no, he doesn't know what it's about. The driver doesn't talk. They put you in a kitchen in a house you don't know and leave you there an hour and forty minutes with a clock and a plate of cookies. Then ${he(by)} comes in, sits down, and asks if there's anything you'd like to tell ${him(by)}.`,
    (_c, by) => `${nm(by)} has sent for you. Everybody at the club heard it, and the seat next to yours emptied before you'd put your coat on. The room is over a garage. ${He(by)} is signing something and doesn't look up. "Close the door," ${he(by)} says. The man by the door closes it, and he's on your side of it.`,
  ],
  consigliere: [
    (_c, by) => `${nm(by)} buys you a coffee. ${He(by)} asks after your mother by name, and what the doctor said, and you hadn't told anybody there was a doctor. ${He(by)} knows what you owe and who to. ${He(by)} knows where you were on a Tuesday in March. "I hear things about you," ${he(by)} says, stirring. "I'd like to stop hearing them."`,
    (_c, by) => `It comes on a card with a saint on it, in very neat handwriting. ${nm(by)} would be grateful for a few minutes after the ten o'clock Mass. ${He(by)} walks you round the churchyard once, slowly, and stops at a headstone with a name you both know. "He had a mouth on him too," ${he(by)} says, and puts ${his(by)} gloves back on.`,
  ],
};
const ASK: Record<string, (by: Person, n: string) => string> = {
  capo: (by, n) => `Two of ${nm(by)}'s men come in, order nothing, and stand. The third one sits down across from you and slides a matchbook over with a figure on it. ${n}. He says it's for the inconvenience. He says it like a doctor's receptionist, and then he moves your glass to the edge of the table with one finger and leaves it there.`,
  underboss: (by, n) => `The same car, the same kitchen. No cookies this time. ${nm(by)} says there is a way to put this right and the way is ${n}. "I got eleven men downstairs who ask me every day what I want them to do," ${he(by)} says. "Every day I tell them play cards."`,
  consigliere: (by, n) => `${nm(by)} has drawn up what ${he(by)} calls an accounting. It's one sheet, typed. At the bottom it says ${n}. Above that are four dates, and beside each date there's a name, and you'd have sworn nobody alive knew the third one. ${He(by)} lets you keep the copy.`,
};

export function wireFeared() {
  registerSpecs({
    feared_warning: {
      title: (c, x) => `${nm(byOf(c, x))} wants a word`,
      text: (c, x) => `${evMonth(c)}. ${OPEN[byOf(c, x).rank]?.[Number(x.v)]?.(c, byOf(c, x)) ?? `${nm(byOf(c, x))} has heard what you did.`}`,
      options: (c, x) => {
        const by = byOf(c, x);
        if (!rec(c, x)) return [opt('ok', 'Leave it')];
        return [
          opt('sorry', '"I was wrong. I came to say it to your face."', `Costs you a little standing. ${word(sorryOdds(c, by))}`),
          ...aboveOpt(c, by),
          opt('ignore', '"Tell him I\'m busy."'.replace('him', him(by)), `Costs nothing today. ${believed(by.seat?.word ?? 0) === 'terror' ? 'People who say that to this one usually regret it.' : `You find out what ${he(by)}'s made of.`}`),
        ];
      },
      auto: () => 'sorry',
      resolve: (c, x, k) => {
        const r = rec(c, x), by = byOf(c, x), p = me(c);
        if (!r || !isAlive(by)) return gone;
        if (k === 'sorry') {
          p.standing = Math.max(0, p.standing - 2);
          if (c.rng.chance(sorryOdds(c, by))) { closeReckoning(c.w, r, 'talked'); moveWord(by, 2); return `You said it, and it was quiet, and ${first(by)} let it stay quiet until your collar was wet. Then ${he(by)} asked if you'd eaten. You're all right with ${him(by)}. You had two helpings.`; }
          step(c, r, 'price', 20);
          return `${first(by)} listened to the whole thing. "That's nice," ${he(by)} said. "That's a nice speech." ${He(by)} hasn't said it's finished.`;
        }
        if (k === 'above') { const done = goAbove(c, r, by); if (done) return done; step(c, r, 'price', 15); return `You were told to work it out between you like grown men. ${first(by)} knew you'd asked before you got back to your own street.`; }
        step(c, r, 'price', 30);
        return `The man repeated it back to you, word for word, to be sure he had it right. He thanked you.`;
      },
    },
    feared_price: {
      title: (c, x) => `What ${first(byOf(c, x))} wants`,
      text: (c, x) => `${evMonth(c)}. ${ASK[byOf(c, x).rank]?.(byOf(c, x), cash$(Number(x.amount))) ?? `${nm(byOf(c, x))} wants ${cash$(Number(x.amount))}.`}`,
      options: (c, x) => {
        const by = byOf(c, x), n = Number(x.amount), p = me(c);
        if (!rec(c, x)) return [opt('ok', 'Leave it')];
        return [
          { key: 'pay', label: `"Here. Count it."`, hint: `${cash$(n)}, and it's over.`, off: p.wealth < n, req: p.wealth < n ? cash$(n) : undefined },
          opt('work', '"I\'ll work it off."', `You run ${his(by)} errands for a month. Your hands are tied up, and people see you carrying ${his(by)} coat.`),
          ...aboveOpt(c, by),
          opt('refuse', '"Not a dime."', `The next thing you hear from ${him(by)} won't be a letter.`),
          ...strikeOpt(c, by),
        ];
      },
      auto: (c, x) => (me(c).wealth >= Number(x.amount) ? 'pay' : 'work'),
      resolve: (c, x, k) => {
        const r = rec(c, x), by = byOf(c, x), p = me(c), n = Number(x.amount);
        if (!r || !isAlive(by)) return gone;
        if (k === 'pay') { ledger(c, -n, `to ${nm(by)}, to let it go`); by.wealth += n; moveWord(by, 3); closeReckoning(c.w, r, 'paid'); return `It went into a coat pocket without being counted. ${first(by)} says hello to you now. ${He(by)} says it warmly, which takes some getting used to.`; }
        if (k === 'work') { p.tiedUntil = c.w.day + 30; p.standing = Math.max(0, p.standing - 3); moveWord(by, 3); closeReckoning(c.w, r, 'paid'); return `You drove ${his(by)} sister to the dentist, twice. You stood outside a door in the rain and never learned what was behind it. At the end of the month ${first(by)} said "good," and that was your wages.`; }
        if (k === 'above') { const done = goAbove(c, r, by); if (done) return done; step(c, r, 'due', 20); return `You were told to pay the man. ${first(by)} has withdrawn the figure.`; }
        const said = k === 'strike' ? plan(c, by) : `The matches went back in the pocket. Nobody raised his voice. On the way out one of them straightened a picture on your wall.`;
        step(c, r, 'due', c.rng.int(15, 40));
        return said;
      },
    },
    feared_due: {
      title: (c, x) => `${first(byOf(c, x))} did what ${he(byOf(c, x))} said`,
      text: (c, x) => `${evMonth(c)}. ${String(x.line)}`,
      options: (c, x) => {
        const by = byOf(c, x);
        if (!rec(c, x)) return [opt('ok', 'Leave it')];
        return [
          opt('swallow', '"All right. We\'re even."', 'You take it, and it stops here.'),
          opt('defy', `"Tell ${him(by)} I've had worse."`, `People will like you for saying it.${by.seat?.temper === 'terror' ? ` ${first(by)} won't.` : ''}`),
          ...strikeOpt(c, by),
        ];
      },
      auto: () => 'swallow',
      resolve: (c, x, k) => {
        const r = rec(c, x), by = byOf(c, x), p = me(c);
        if (!r || !isAlive(by)) return gone;
        if (k === 'swallow') { closeReckoning(c.w, r, 'struck'); return `You swept up. ${first(by)} sent a fruit basket, with a card, and the card said "Best wishes."`; }
        const said = k === 'strike' ? plan(c, by) : `It was all over the neighbourhood by supper, and it got better each time. In the last version you'd spat on somebody's shoe.`;
        if (k === 'defy') p.standing = Math.min(100, p.standing + 4);
        if (by.seat?.temper === 'terror') step(c, r, 'last', c.rng.int(25, 50)); else closeReckoning(c.w, r, 'struck');
        return said;
      },
    },
    feared_last: {
      title: (c, x) => (rec(c, x)?.dead ? 'They buried him on Tuesday' : 'Everybody is being nice to you'),
      text: (c, x) => { const by = byOf(c, x), d = P(c.w, rec(c, x)?.dead); if (d) return `${evMonth(c)}. It took nine cars to carry the flowers for ${nm(d)}. ${nm(by)} stood by the grave with ${his(by)} hat off and shook two hundred hands, and to the last forty of them ${he(by)} said your name. ${Cap(c.w.outfits[by.outfitId ?? -1]?.name ?? 'His people')} have put the pictures of their children away in drawers. Your own people cross the room to stand somewhere else. You don't touch ${d.rank === 'capo' ? 'a capo' : `a man like that`} and go home to supper.`; return `${evMonth(c)}. The butcher gave you the good cut and wouldn't take money for it. A man who owes you forty dollars came to your door and paid. At the club they made room, and nobody would look at you, and somebody's uncle patted your face. ${nm(by)} hasn't said your name in three weeks. An old man on the stoop told you to go and stay with your cousins. You told him you don't have cousins. "Find some," he said.`; },
      options: (c, x) => {
        const by = byOf(c, x), n = Number(x.amount), p = me(c);
        if (!rec(c, x)) return [opt('ok', 'Leave it')];
        return [
          { key: 'pay', label: `Go to ${first(by)} tonight, with ${cash$(n)}`, hint: `On your knees, more or less. It ends there, and you live.`, off: p.wealth < n, req: p.wealth < n ? cash$(n) : undefined },
          opt('beg', 'Go tonight with nothing', rec(c, x)?.dead ? `It costs you a lot of standing, and it might not be enough.` : `Give up your pride instead. It costs you a lot of standing, and ${he(by)} lets you live.`),
          ...aboveOpt(c, by),
          ...strikeOpt(c, by),
          opt('stand', '"I\'m not going anywhere."', `${first(by)} will try to have you killed. It will take some weeks to arrange, and somebody may warn you.`),
        ];
      },
      auto: (c, x) => (me(c).wealth >= Number(x.amount) ? 'pay' : 'beg'),
      resolve: (c, x, k) => {
        const r = rec(c, x), by = byOf(c, x), p = me(c), n = Number(x.amount);
        if (!r || !isAlive(by)) return gone;
        if (r.dead && k === 'beg' && c.rng.chance(0.5)) { closeReckoning(c.w, r, 'blood'); if (!activeScheme(c.w, by.id)) startScheme(c, 'murder', by, p, 'an answer for the dead'); p.standing = Math.max(0, p.standing - 12); return `You said it on your knees. ${first(by)} helped you up and straightened your tie. "He had a daughter," ${he(by)} said, and shut the door.`; }
        if (k === 'pay' || k === 'beg') {
          if (k === 'pay') { ledger(c, -n, `to ${nm(by)}, for your life`); by.wealth += n; }
          p.standing = Math.max(0, p.standing - (k === 'pay' ? 4 : 12));
          moveWord(by, 6); closeReckoning(c.w, r, 'paid');
          return `${first(by)} came to the door in ${his(by)} slippers and let you talk on the step. It started to rain and ${he(by)} let you talk in that too. Then ${he(by)} said, "Go home." The butcher charged you full price on Monday, and you could have kissed him.`;
        }
        if (k === 'above') { const done = goAbove(c, r, by); if (done) return done; }
        closeReckoning(c.w, r, 'blood');
        if (!activeScheme(c.w, by.id)) startScheme(c, 'murder', by, p, 'he was warned');
        if (k === 'strike') return plan(c, by);
        return k === 'above' ? `You were told it was too late to be asking. ${first(by)} has two men who aren't playing cards any more.` : 'You sat by your own window that night with the lamp off. A car went round the block twice. It might have been looking for a number.';
      },
    },
    seat_offer: {
      title: (_c, x) => (x.seat === 'capo' ? 'A chair, if you want it' : `They want you for ${x.seat}`),
      text: (c, x) => { const b = P(c.w, Number(x.boss)); return `${evMonth(c)}. ${isAlive(b) ? `${nm(b)} had you sit in the good chair and gave you the end of the bread, so you knew.` : 'They had you sit in the good chair, so you knew.'} ${x.seat === 'capo' ? "There's a crew with nobody at the head of it, and your name is the one that keeps coming up. A dozen men's troubles, a dozen men's wives on the telephone, and a piece of everything they bring in." : x.seat === 'underboss' ? "You'd say who goes and who stays home. You'd have a few men of your own, the Button Men, and a target on your back you could see from across the river." : "You'd sit at the right hand and say what nobody else will. You'd have a few men of your own, the Bag Men, and you'd never again hear a thing you could un-hear."} Nobody is going to make you.`; },
      options: (_c, x) => [opt('yes', '"I\'m honoured."', x.seat === 'capo' ? 'The crew is yours.' : 'You keep the best of your men. The rest of your crew goes to somebody else.'), opt('no', '"I\'m better where I am."', 'No hard feelings. It goes to the next man, and you won\'t be asked again for two years.')],
      auto: () => 'yes',
      resolve: (c, x, k) => {
        const p = me(c), o = c.w.outfits[p.outfitId ?? -1], seat = x.seat as 'capo' | Seat;
        if (!o) return gone;
        if (k === 'no') { (c.w.player.cool ??= {})[`no:${seat}`] = c.w.day + 730; fillSeat(c, o, seat); return 'There was a silence, and then somebody passed the olives. A man who doesn\'t want things makes them nervous. They got over it by the coffee.'; }
        fillSeat(c, o, seat, p, true);
        return seat === 'capo' ? 'You stood up a soldier and sat down a capo, and it was the same chair. By the time you got home, four people had telephoned.' : `They drank to it. Three of them were already wondering who gets your crew.`;
      },
    },
    picked_offer: {
      title: (c, x) => `${nm(c.w.people[Number(x.by)])} has a place for you`,
      text: (c, x) => { const k = c.w.people[Number(x.by)]; return `${evMonth(c)}. ${k.rank === 'underboss' ? `A box comes to the club with your name on it. Inside is a pair of grey kid gloves, and they fit. ${nm(k)} is at the bar with ${his(k)} back to you. "It isn't for the cold," ${he(k)} says.` : `${nm(k)} stands next to you at the back of the church and doesn't look at you. "I need somebody who knows how to say good morning," ${he(k)} says, all through the collection. "The last boy raised his voice."`} ${Cap(PICKED_NAME[k.rank]?.all ?? 'his men')} are never more than four. You'd answer to ${him(k)} and to nobody else, and you could run as many places as a capo does. If a chair comes up you can still put your name in for it.`; },
      options: (c, x) => { const k = c.w.people[Number(x.by)]; return [opt('yes', '"When do I start?"', `You leave your crew. ${isAlive(P(c.w, me(c).capo)) ? `${nm(P(c.w, me(c).capo)!)} won't love it.` : ''} Any associates with you stay behind.`), opt('no', '"I\'ve got a crew."', `${first(k)} will find somebody else.`)]; },
      auto: () => 'no',
      resolve: (c, x, k2) => {
        const k = c.w.people[Number(x.by)], p = me(c), old = P(c.w, p.capo);
        if (!isAlive(k) || k.outfitId !== p.outfitId || !PICKED_NAME[k.rank] || !pickable(c.w, p)) return gone;
        if (k2 === 'no') return `"That's all right," ${first(k)} said. "Keep the change." There wasn't any change.`;
        if (isAlive(old)) remember(c.w, old.id, p.id, { kind: 'slight', act: 'went_upstairs', w: 5 });
        pickMan(c.w, p, k); p.standing = Math.min(100, p.standing + 3);
        remember(c.w, p.id, k.id, { kind: 'debt', act: 'picked_him', w: 10 });
        return k.rank === 'underboss' ? 'You went home with the gloves in your top pocket. Two boys on your stoop stood up when they saw them, and they\'ve known you since you were nine.' : 'You start Monday. You\'ve been told to get your shoes resoled so they don\'t squeak.';
      },
    },
    feared_yours: {
      title: (c, x) => `${first(c.w.people[Number(x.who)])} has crossed you`,
      text: (c, x) => { const t = c.w.people[Number(x.who)], o = t.outfitId !== null && t.outfitId !== me(c).outfitId ? c.w.outfits[t.outfitId] : undefined; return `${evMonth(c)}. Your people have heard what ${nm(t)}${o ? ` of ${o.name}` : ''} did, and they've come to the club early and hung their coats up slowly. Nobody asks. One of them moves a chair so you can see the door. They want to know what it costs, these days, to do that to ${me(c).rank === 'capo' ? 'a capo' : me(c).rank === 'underboss' ? 'the underboss' : 'the consigliere'}.`; },
      options: (c, x) => { const t = c.w.people[Number(x.who)]; return [
        opt('answer', `"Go and see ${him(t)}."`, `Your people do it, and everybody hears. Your name goes up.${t.outfitId !== null && t.outfitId !== me(c).outfitId ? ' Expect the other side to take it badly.' : ''}`),
        opt('price', `"${He(t)} can pay for it."`, `Whether ${he(t)} does depends on how frightened of you ${he(t)} is.`),
        opt('leave', '"Leave it alone."', 'No blood, no heat. People will try you again.'),
      ]; },
      auto: () => 'price',
      resolve: (c, x, k) => {
        const t = c.w.people[Number(x.who)], p = me(c);
        if (!isAlive(t) || !p.seat || !holdsPlace(p)) return gone;
        if (k === 'leave') { moveWord(p, -8); return `They put their coats back on. One of them laughed at something in the doorway, and it might have been anything.`; }
        const r = getRel(c.w, p.id, t.id);
        const ease = () => { if (r) { for (const m of r.mems) if (m.kind !== 'bond' && m.kind !== 'debt' && c.w.day - m.day < 60) m.w *= 0.5; recompute(r); } };
        if (k === 'price') {
          const n = Math.round(Math.min(Math.max(0, t.wealth) * 0.25, 600 * infl(c.w)) / 5) * 5;
          if (n >= 20 && c.rng.chance(clamp(0.3 + p.seat.word / 150 - skill(t, 'nerve') * 0.015, 0.1, 0.9))) { t.wealth -= n; ledger(c, n, `from ${nm(t)}, by way of apology`); moveWord(p, 4); ease(); return `${first(t)} came himself, at noon, through the front, with ${cash$(n)} in a cake box. There was also a cake.`.replace('himself', t.sex === 'm' ? 'himself' : 'herself'); }
          moveWord(p, -5);
          return `The answer that came back was one word, and the kid who carried it asked if he could go now.`;
        }
        addHeat(p, 3); ease();
        if (t.outfitId !== null && t.outfitId !== p.outfitId) { const o = c.w.outfits[t.outfitId]; (o.grudges ??= {})[p.outfitId!] = (o.grudges[p.outfitId!] ?? 0) + 8; }
        strikeBack(c, p, t);
        return `You were at a christening when it was done, and you had seconds. ${p.seat.did[p.seat.did.length - 1]?.what ?? ''} Your people came in on Friday and sat down as usual, and there was a bottle on your table that nobody would admit to sending.`;
      },
    },
    name_second: {
      title: (_c, x) => (x.seat === 'underboss' ? 'Who stands behind you' : 'Who sits beside you'),
      text: (c, x) => `${evMonth(c)}. ${x.seat === 'underboss'
        ? 'You have no underboss. The men have noticed, and three of them have started wearing better ties. Whoever you name runs the street when you hand it to him, and stands nearest your chair. A man the street is afraid of gets results. He also gets ideas.'
        : 'The chair on your right is empty. You want somebody in it who tells you what you don\'t want to hear, sits down with your enemies for you, and hears about a rat or a plot before it reaches your door. Everybody you ask suggests himself.'}`,
      options: (c, x) => [...shortList(c.w, c.w.outfits[me(c).outfitId ?? -1], x.seat as Seat).map((p) => opt(`p${p.id}`, nm(p), aboutHim(c.w, p, x.seat as Seat))), opt('wait', '"Not yet."', 'You run it alone. They will ask again in the spring.')],
      auto: (c, x) => { const l = shortList(c.w, c.w.outfits[me(c).outfitId ?? -1], x.seat as Seat); return l.length ? `p${l[0].id}` : 'wait'; },
      resolve: (c, x, k) => {
        const o = c.w.outfits[me(c).outfitId ?? -1], q = c.w.people[Number(k.slice(1))];
        if (k === 'wait' || !o || !isAlive(q) || o.boss !== me(c).id) return 'You let them wonder.';
        return nameSecond(c, o, x.seat as Seat, q);
      },
    },
  });
  allowWait('name_second', 30);
}

// ---------------------------------------------------------------- the boss names his two men

type Seat = 'underboss' | 'consigliere';
const canSit = (w: World, o: Outfit, p: Person, seat: Seat) => p.id !== o.boss && p.outfitId === o.id && p.rank !== seat && rankValue(p.rank) >= rankValue('soldier') && (o.kind !== 'family' || p.traits.includes('made')) && age(w, p) >= 21 && !isInside(w, p);
const fit = (p: Person, seat: Seat) => (skill(p, seat === 'underboss' ? 'nerve' : 'cunning') + skill(p, 'presence')) / 2;
export function shortList(w: World, o: Outfit | undefined, seat: Seat): Person[] {
  if (!o) return [];
  const boss = o.boss ?? -1;
  return members(w, o).filter((p) => canSit(w, o, p, seat) && (p.rank === 'capo' || p.rank === 'soldier')).sort((a, b) => fit(b, seat) * 3 + b.standing / 2 + loyalty(w, b.id, boss) * 0.3 - (fit(a, seat) * 3 + a.standing / 2 + loyalty(w, a.id, boss) * 0.3) || a.id - b.id).slice(0, 4);
}
function aboutHim(w: World, p: Person, seat: Seat): string {
  const f = fit(p, seat), l = loyalty(w, p.id, w.player.charId);
  const good = f >= 13 ? 'Very good at it' : f >= 9 ? 'Good enough at it' : 'Out of his depth in it'.replace('his', his(p));
  const true_ = l >= 45 ? `and ${he(p)}'s yours to the bone` : l >= 20 ? `and loyal, as far as you can tell` : `and you wouldn't turn your back on ${him(p)}`;
  const feared = p.seat ? believed(p.seat.word) === 'terror' ? ' The street is frightened of him.' : believed(p.seat.word) === 'easy' ? ' Nobody is frightened of him.' : '' : '';
  return `${Cap(p.rank === 'capo' ? 'a capo' : 'a soldier')}, ${Math.floor(age(w, p))}. ${good}, ${true_}.${feared.replace('him', him(p))}`;
}
export function nameSecond(c: Ctx, o: Outfit, seat: Seat, p: Person): string {
  const { w } = c;
  const old = members(w, o).find((q) => q.rank === seat && q.id !== p.id);
  if (old) { old.rank = 'capo'; remember(w, old.id, w.player.charId, { kind: 'slight', act: 'lost_the_seat', w: 18 }); }
  fillSeat(c, o, seat, p, true);
  remember(w, p.id, w.player.charId, { kind: 'debt', act: 'made_second', w: 16 });
  chron(w, { kind: 'promotion', text: `${nm(me(c))} named ${nm(p)} ${seat}${old ? ` in place of ${nm(old)}` : ''}.`, people: [p.id, ...(old ? [old.id] : [])], houses: [p.houseId], weight: 2, public: true });
  return `You said the name at the table, once. ${nm(p)} stood up so fast ${he(p)} took the cloth with ${him(p)}.${old ? ` ${nm(old)} is a capo again, and shook hands with everybody but you.` : ''}`;
}

// ---------------------------------------------------------------- monthly, for the player

export function fearedPlayerMonthly(c: Ctx) {
  const { w, rng } = c;
  const p = me(c);
  if (w.player.auto || !isAlive(p) || p.outfitId === null) return;
  const o = w.outfits[p.outfitId];
  // a threat he made and did nothing about
  const vow = w.player.vow;
  if (vow && (vow.until <= w.day || !isAlive(P(w, vow.who)))) {
    w.player.vow = undefined;
    const t = P(w, vow.who);
    if (isAlive(t) && p.seat && !isInside(w, p)) {
      moveWord(p, -10);
      raise(c, 'notice', { title: 'You said you would do something', text: `Three months ago you let ${nm(t)} know ${he(t)}'d be hearing from you. ${He(t)} hasn't. ${He(t)} told the story at a christening, doing your voice, and people laughed before they looked round to see who was there.` });
    }
  }
  // somebody has done something to him, and his people are waiting to be told
  if (holdsPlace(p) && p.seat && !isInside(w, p) && ((w.player.cool ??= {})['crossed'] ?? 0) <= w.day) {
    const x = crossing(w, p);
    if (x) { w.player.cool['crossed'] = w.day + 120; raise(c, 'feared_yours', { who: x.t.id }); }
  }
  // a good soldier is noticed: one of the seconds has room for him
  if (pickable(w, p) && !isPicked(w, p) && !isInside(w, p) && ((w.player.cool ??= {})['picked'] ?? 0) <= w.day && rng.chance(0.06)) {
    const k = members(w, o).filter((q) => (q.rank === 'underboss' || q.rank === 'consigliere') && !isInside(w, q) && q.houseId !== p.houseId && loyalty(w, q.id, p.id) >= 5).sort((a, b) => loyalty(w, b.id, p.id) - loyalty(w, a.id, p.id) || a.id - b.id)[0];
    if (k && pickedRoom(members(w, o).length) > 0) {
      w.player.cool['picked'] = w.day + 730;
      raise(c, 'picked_offer', { by: k.id });
    }
  }
  if (o.boss !== p.id || isInside(w, p)) return;
  // two empty chairs, and he is the one who fills them
  const cool = (w.player.cool ??= {});
  for (const seat of ['underboss', 'consigliere'] as Seat[]) {
    if (members(w, o).some((q) => q.rank === seat) || (cool[`second:${seat}`] ?? 0) > w.day || (seat === 'consigliere' && o.kind !== 'family') || !shortList(w, o, seat).length) continue;
    cool[`second:${seat}`] = w.day + 180;
    raise(c, 'name_second', { seat });
    break;
  }
  // the underboss with the street in his hands: what he adds or loses goes in the stash
  const u = secondOf(w, o, 'underboss');
  if (u?.seat) {
    u.seat.run = undefined;
    if (w.player.delegate?.street) {
      const gross = o.income?.[o.income.length - 1] ?? 0, t = u.seat.temper;
      const skims = loyalty(w, u.id, p.id) < 5;
      const n = Math.round(gross * (clamp((handling(u) - 9) * 0.014 + (t === 'terror' ? 0.04 : t === 'easy' ? -0.03 : 0), -0.1, 0.14) - (skims ? 0.04 : 0)));
      o.cash = Math.max(0, o.cash + n); u.seat.run = n;
      if (skims) u.wealth += Math.round(gross * 0.04);
      if (o.turf.length) {
        const h = rng.pick(o.turf);
        if (t === 'terror') { moveSentiment(w, h, o.id, -1, 2); hoodHeat(w, h, 1); } else if (t === 'easy') moveSentiment(w, h, o.id, 0, -2);
      }
    }
  }
  // the consigliere hears things, if he is good and if he is yours
  const k = secondOf(w, o, 'consigliere');
  if (k && loyalty(w, k.id, p.id) >= 5) {
    const plot = w.schemes.find((s) => !s.done && s.target === p.id && s.owner !== k.id && (s.kind === 'murder' || s.kind === 'beating') && rng.chance(skill(k, 'cunning') * 0.012));
    if (plot) { plot.done = true; plot.exposed = true; w.metrics.schemesExposed++; raise(c, 'warned_of_plot', { plotter: plot.owner, informer: k.id }); return; }
    const rat = (w.informants ?? []).find((i) => i.outfit === o.id && !i.burned && i.person !== k.id && isAlive(P(w, i.person)) && rng.chance(skill(k, 'cunning') * 0.008));
    if (rat) {
      const q = w.people[rat.person];
      suspect(c, o.id, q.id, 35, 'the consigliere');
      raise(c, 'notice', { title: `${first(k)} doesn't like something`, text: `${nm(k)} waited until the dishes were cleared. It's ${nm(q)}. ${He(k)} can't prove a thing. ${first(q)} paid a lawyer in new bills, and knew about a raid before the raid, and ${he(q)} has stopped asking questions. "I've been wrong before," ${first(k)} said, and tried to think when.` });
    }
  }
}

// ---------------------------------------------------------------- what the player can do with a place of his own

const MONTHLY: Record<string, number> = { capo: 1, underboss: 2, consigliere: 2 };
const monthNo = (w: World) => Math.floor(w.day / 30);
const left = (w: World) => { const p = w.people[w.player.charId], u = w.player.seatUsed; return (MONTHLY[p.rank] ?? 0) - (u && u.month === monthNo(w) ? u.n : 0); };
export const powersLeft = (w: World): string => {
  const n = left(w), t = P(w, w.player.vow?.who);
  return `${n > 0 ? `You can use your place ${n === 1 ? 'once' : 'twice'} more this month, from the page of whoever it is for.` : 'You have used your place enough for one month.'}${t ? ` You told ${nm(t)} ${he(t)}'d be hearing from you. People are waiting to see.` : ''}`;
};
/** Used once more this month, and any threat hanging over this one has been kept. */
function use(c: Ctx, x: AX, good: boolean, n: number) {
  const w = c.w, u = w.player.seatUsed;
  w.player.seatUsed = { month: monthNo(w), n: (u && u.month === monthNo(w) ? u.n : 0) + 1 };
  if (!x.pl.seat) return;
  const kept = good && n > 0 && w.player.vow?.who === x.t.id;
  if (kept) w.player.vow = undefined;
  moveWord(x.pl, good ? n + (kept ? 5 : 0) : -6);
}
const own = (x: AX) => x.t.outfitId !== null && x.t.outfitId === x.pl.outfitId;
const below = (x: AX) => own(x) && rankValue(x.t.rank) < rankValue(x.pl.rank);
const is = (...ranks: string[]) => (x: AX) => ranks.includes(x.pl.rank);
const both = (...f: ((x: AX) => boolean)[]) => (x: AX) => f.every((g) => g(x));
const name = (x: AX) => ((x.pl.seat?.word ?? 35) - 45) / 250;
const odds = (base: number, mine: 'nerve' | 'cunning' | 'presence', theirs: 'nerve' | 'cunning' | 'presence') => (x: AX) => clamp(base + (skill(x.pl, mine) - skill(x.t, theirs)) * 0.03 + name(x), 0.1, 0.93);
const did = (x: AX, what: string) => { const d = x.pl.seat?.did; if (d) { d.push({ who: x.t.id, day: x.w.day, what }); if (d.length > 3) d.shift(); } };
const sore = (x: AX, n: number) => { const o = x.t.outfitId !== null ? x.w.outfits[x.t.outfitId] : undefined; if (o && !own(x) && x.pl.outfitId !== null) (o.grudges ??= {})[x.pl.outfitId] = (o.grudges[x.pl.outfitId] ?? 0) + n; };
const myBoss = (x: AX) => { const b = P(x.w, x.w.outfits[x.pl.outfitId ?? -1]?.boss); return isAlive(b) && b.id !== x.pl.id ? b : undefined; };
/** Somebody in the outfit he has a quarrel with. */
const quarrel = (x: AX): Person | undefined => (own(x) ? members(x.w, x.w.outfits[x.t.outfitId!]).filter((q) => q.id !== x.t.id && q.id !== x.pl.id && Math.max(hatred(x.w, x.t.id, q.id), hatred(x.w, q.id, x.t.id)) >= 18).sort((a, b) => hatred(x.w, x.t.id, b.id) - hatred(x.w, x.t.id, a.id) || a.id - b.id)[0] : undefined);
/** A capo of the outfit, not the player, with men to send at this one. */
const sendable = (x: AX): Person | undefined => members(x.w, x.w.outfits[x.pl.outfitId!]).filter((q) => q.rank === 'capo' && q.id !== x.pl.id && q.id !== x.t.id && !isInside(x.w, q) && crewMen(x.w, q.id).length >= 2 && x.t.capo !== q.id).sort((a, b) => skill(b, 'nerve') - skill(a, 'nerve') || a.id - b.id)[0];
const mild = (c: Ctx, x: AX, act: string, n: number) => { remember(c.w, x.t.id, x.pl.id, { kind: 'dread', act, w: n }); };

const powers: Ap[] = [
  {
    key: 'vow', label: 'Let {him} know {he}\'ll be hearing from you', hours: 1, hint: 'Frightens {him} now. You have three months to do something about it, or people will say you never do.',
    show: (x) => !own(x) || below(x), block: (x) => (x.w.player.vow ? 'You have one threat out already. See to that first.' : undefined),
    run: (c, x) => { use(c, x, true, 2); mild(c, x, 'vowed', 10); c.w.player.vow = { who: x.t.id, until: c.w.day + 90 }; return `You had it passed along by somebody who stammers, so it would take a while. ${first(x.t)} has started sitting with ${his(x.t)} back to the wall.`; },
  },
  // the fist
  {
    key: 'example', label: 'Make an example of {him}', stat: 'nerve', hours: 3, show: both(is('capo', 'underboss'), (x) => !own(x) || below(x)),
    hint: (x) => `Your men do it where people can see. Your name goes up, and so does the heat.${x.t.outfitId !== null && !own(x) ? ' {His} outfit will take it personally.' : ''} If it goes wrong it goes wrong in public.`,
    odds: odds(0.62, 'nerve', 'nerve'),
    run: (c, x, good) => {
      use(c, x, good, 10); addHeat(x.pl, good ? 4 : 7); hoodHeat(c.w, x.t.hood, 3); sore(x, 10);
      if (!good) { remember(c.w, x.t.id, x.pl.id, { kind: 'slight', act: 'leaned_on', w: 9 }); return `${first(x.t)} saw them coming through the window of the barber's and met them with the hot towel and the chair. Your men came back with one hat between them. The barber is telling it for nothing.`; }
      strikeAt(c, x);
      return `They did it on the corner at noon, with the fruit man watching. It was over in the time it takes to buy a peach. ${first(x.t)} sat on the kerb afterwards looking at ${his(x.t)} own shoe in the gutter, and nobody went over until your car had turned the corner.`;
    },
  },
  {
    key: 'collect', label: 'Send your crew to collect from {him}', stat: 'nerve', hours: 2, show: both(is('capo'), (x) => !own(x) || below(x)),
    hint: (x) => `They stand in {his} kitchen until there's money on the table. About ${cash$(take(x))}, and a third of it is theirs.`,
    block: (x) => (crewMen(x.w, x.pl.id).length < 2 ? 'You have nobody to send.' : take(x) < 20 ? 'There is nothing there to collect.' : undefined),
    odds: odds(0.66, 'nerve', 'nerve'),
    run: (c, x, good) => {
      use(c, x, good, 5); sore(x, 5);
      if (!good) return `They came back with a story about a sick wife and a jar of pickled peppers. You ate the peppers. Everybody heard about the rest.`;
      const n = take(x); x.t.wealth -= n; ledger(c, Math.round(n * 0.65), `collected from ${nm(x.t)}`);
      mild(c, x, 'sent_collecting', 9); did(x, `${nm(x.t)} paid at ${his(x.t)} own kitchen table.`);
      return `Your boys sat down without being asked and one of them complimented the curtains. ${first(x.t)} found ${cash$(n)} in the end, some of it in a coffee tin. ${cash$(n * 0.65)} is yours.`;
    },
  },
  {
    key: 'street', label: 'Put {his} street under your protection', stat: 'presence', hours: 2, show: both(is('capo'), (x) => x.t.outfitId === null || below(x)),
    hint: (x) => `You let it be known that ${x.w.hoods[x.t.hood]?.name ?? 'the street'} is not to be bothered. The street warms to you, and your outfit's places there are watched for a season.`,
    run: (c, x) => {
      use(c, x, true, 4); moveSentiment(c.w, x.t.hood, x.pl.outfitId, 7, 4);
      for (const v of c.w.venues) if (v.hood === x.t.hood && v.owner === x.pl.outfitId) v.guardUntil = Math.max(v.guardUntil ?? 0, c.w.day + 90);
      remember(c.w, x.t.id, x.pl.id, { kind: 'debt', act: 'took_street', w: 11 });
      return `Two of your men took chairs out onto the pavement and played cards there till midnight, every night for a week. A bicycle that was stolen in the spring came back with new tyres. ${first(x.t)} sent over a tray of something with raisins in it.`;
    },
  },
  // the summons
  {
    key: 'summon', label: 'Send for {him}', stat: 'presence', hours: 2, show: both(is('underboss'), below),
    hint: 'No reason given. {He} sits in a kitchen for two hours, and then you ask {him} what {he} has to tell you. People in that chair tell you things.', odds: odds(0.6, 'presence', 'nerve'),
    run: (c, x, good) => {
      use(c, x, good, 5);
      if (!good) return `${first(x.t)} came in whistling, ate the cookies, and said ${he(x.t)} had nothing to tell you and was there anything else. ${He(x.t)} whistled on the way down the stairs too.`;
      mild(c, x, 'summoned', 12);
      const s = unknownSecret(x);
      if (s) { s.knownBy.push(x.pl.id); return `${first(x.t)} lasted four minutes. Then it came out all at once, with ${his(x.t)} hat going round and round in ${his(x.t)} hands: ${denHooks.secret?.(c.w, x.t, s.kind, s.about) ?? 'something he had meant to keep'}. You said thank you. You said it was good that ${he(x.t)} told you.`; }
      return `${first(x.t)} swore on three saints and a sister that there was nothing. You believe ${him(x.t)}. You let ${him(x.t)} sit there another ten minutes anyway. ${He(x.t)} has been early for everything since.`;
    },
  },
  {
    key: 'send', label: (x) => `Have ${sendable(x) ? nm(sendable(x)!) : 'somebody'} see to {him}`, stat: 'presence', hours: 1, show: both(is('underboss'), (x) => !own(x) || below(x), (x) => !!sendable(x)),
    hint: (x) => `Another man's crew does it, and you were at the pictures. If it goes wrong it's ${sendable(x) ? first(sendable(x)!) : 'he'} who looks bad, and ${sendable(x) ? he(sendable(x)!) : 'he'} will know whose idea it was.`,
    odds: (x) => clamp(0.58 + (skill(sendable(x) ?? x.pl, 'nerve') - skill(x.t, 'nerve')) * 0.03 + name(x), 0.1, 0.93),
    run: (c, x, good) => {
      const k = sendable(x) ?? x.pl;
      use(c, x, good, 6); addHeat(k, 4); sore(x, 8);
      if (!good) { remember(c.w, k.id, x.pl.id, { kind: 'slight', act: 'squeezed_by_place', w: 7 }); return `${first(k)}'s men went to the wrong floor and frightened a piano teacher. ${first(k)} had to hear about it from you, and didn't enjoy it.`; }
      strikeAt(c, x);
      return `You mentioned it to ${first(k)} on the way to the car. It was done by Thursday. You sent ${first(x.t)} a card, hoping ${he(x.t)} was on the mend, and signed it with your full name.`;
    },
  },
  {
    key: 'squeeze', label: 'Tell {him} the envelope is light', stat: 'presence', hours: 1, show: both(is('underboss'), own, (x) => x.t.rank === 'capo'),
    hint: 'You tell a capo what {he} should be sending up. Most of it goes to the family, and a piece of it sticks to you.', odds: odds(0.6, 'presence', 'cunning'),
    block: (x) => (take(x) < 20 ? '{He} has nothing to send.' : undefined),
    run: (c, x, good) => {
      use(c, x, good, 4); remember(c.w, x.t.id, x.pl.id, { kind: 'slight', act: 'squeezed_by_place', w: good ? 7 : 4 });
      if (!good) return `${first(x.t)} opened the book in front of you and went through it line by line, with a pencil, until you were the one who wanted to leave.`;
      const n = take(x), cut = Math.round(n * 0.25), o = c.w.outfits[x.pl.outfitId!];
      x.t.wealth -= n; o.cash += n - cut; ledger(c, cut, `your piece of what ${nm(x.t)} was short`); mild(c, x, 'squeezed_by_place', 6);
      return `"I must have added it wrong," ${first(x.t)} said. ${He(x.t)} hadn't. ${cash$(n)} came up the stairs on Friday, and ${cash$(cut)} of it didn't get all the way to the top.`;
    },
  },
  // the quiet word
  {
    key: 'file', label: 'Find out what {he} is hiding', stat: 'cunning', hours: 2, show: is('consigliere'),
    hint: 'You have lunch with a doctor, a bank clerk and somebody\'s sister-in-law. If there is anything, you will probably have it.', odds: odds(0.66, 'cunning', 'cunning'),
    run: (c, x, good) => {
      use(c, x, true, 0);
      const s = unknownSecret(x);
      if (!good) return `Three lunches and a bottle of anisette, and all you learned is that ${first(x.t)} is behind with the dentist. If there's more, it's well buried.`;
      if (!s) return `You went all the way through ${nm(x.t)}, back to the baptism. There's nothing there. It's a strange thing to know about a person.`;
      s.knownBy.push(x.pl.id);
      return `The sister-in-law had it, and she'd been waiting years for somebody to ask: ${denHooks.secret?.(c.w, x.t, s.kind, s.about) ?? 'something worth knowing'}. You wrote nothing down. You paid for her cab.`;
    },
  },
  {
    key: 'freeze', label: 'Say a quiet word against {him}', stat: 'cunning', hours: 2, show: is('consigliere'),
    hint: 'No accusation. The work stops coming, {his} friends get busy, and {his} standing drops. {He} may never know it was you.', odds: odds(0.62, 'cunning', 'presence'),
    block: (x) => ((x.t.frozen ?? 0) > x.w.day ? 'It has been said already. Let it work.' : undefined),
    run: (c, x, good) => {
      use(c, x, good, 5);
      if (!good) { remember(c.w, x.t.id, x.pl.id, { kind: 'slight', act: 'spoke_against_quietly', w: 14 }); return `Somebody you said it to went and said it to ${first(x.t)}. ${He(x.t)} thanked you for your concern in front of eleven people.`; }
      x.t.frozen = c.w.day + 150; x.t.standing = Math.max(0, x.t.standing - 10);
      const b = P(c.w, x.w.outfits[x.t.outfitId ?? -1]?.boss);
      if (own(x) && isAlive(b) && b.id !== x.t.id) remember(c.w, b.id, x.t.id, { kind: 'slight', act: 'quiet_word', w: 8 });
      did(x, `${nm(x.t)} was frozen out for five months.`);
      return `You said you were worried about ${him(x.t)}. That was all you said, to four people. ${first(x.t)}'s telephone stopped on Wednesday. By the weekend ${he(x.t)} was asking the operator if there was a fault on the line.`;
    },
  },
  {
    key: 'settle', label: (x) => `Settle it between {him} and ${quarrel(x) ? nm(quarrel(x)!) : 'the other man'}`, stat: 'presence', hours: 3, show: both(is('consigliere'), (x) => !!quarrel(x)),
    hint: 'You sit them both down and nobody leaves until it is finished. They will both owe you for it.', odds: (x) => clamp(0.5 + (skill(x.pl, 'presence') - 8) * 0.03 + name(x), 0.15, 0.92),
    run: (c, x, good) => {
      const q = quarrel(x)!;
      use(c, x, good, 3);
      if (!good) return `They were fine until the coffee. Then ${first(q)} mentioned a hat, and it was the wrong hat. You'll need a new sugar bowl.`;
      for (const [a, b] of [[x.t, q], [q, x.t]]) {
        const r = getRel(c.w, a.id, b.id);
        if (r) { for (const m of r.mems) if (m.kind === 'wound' || m.kind === 'humiliation' || m.kind === 'slight' || m.kind === 'betrayal') m.w *= 0.35; recompute(r); }
        remember(c.w, a.id, x.pl.id, { kind: 'debt', act: 'ended_quarrel', w: 10 });
      }
      return `It took until two in the morning and most of a ham. ${first(x.t)} and ${first(q)} shook hands like men passing a hot dish. It'll hold. They're both a little afraid of having to do it again.`;
    },
  },
  {
    key: 'spare', label: 'Say {he} is not to be touched', stat: 'presence', hours: 1, show: is('consigliere'),
    hint: 'For half a year nobody in your outfit lifts a hand to {him}, and anything already planned against {him} there is dropped.',
    block: (x) => (x.t.spared && x.t.spared.until > x.w.day ? 'You have said it. It still holds.' : undefined),
    run: (c, x) => {
      use(c, x, true, 3);
      x.t.spared = { outfit: x.pl.outfitId!, until: c.w.day + 180 };
      let stopped = 0;
      for (const s of c.w.schemes) if (!s.done && s.kind === 'murder' && s.target === x.t.id && s.owner !== x.pl.id && c.w.people[s.owner]?.outfitId === x.pl.outfitId) { s.done = true; stopped++; }
      remember(c.w, x.t.id, x.pl.id, { kind: 'debt', act: 'spoke_for_life', w: stopped ? 26 : 9 });
      return stopped ? `You said it at the end of the evening, putting your coat on. One man at the table put down his fork. Something had been arranged for ${first(x.t)}, and now it hasn't.` : `You said it once, putting your coat on. Nobody asked why. There was nothing planned that you could see in their faces, and now there won't be.`;
    },
  },
  {
    key: 'condemn', label: 'Tell the boss {he} has to go', stat: 'cunning', hours: 4, show: both(is('consigliere'), (x) => !!myBoss(x) && x.t.id !== myBoss(x)!.id && x.a >= 18 && !(own(x) && x.t.rank === 'underboss')),
    hint: (x) => `If ${nm(myBoss(x)!)} agrees, somebody else is sent to kill {him}, and it takes a while. If ${he(myBoss(x)!)} doesn't, ${he(myBoss(x)!)} will wonder about you.`,
    odds: (x) => { const b = myBoss(x)!; return clamp(0.34 + (loyalty(x.w, b.id, x.pl.id) - (own(x) ? loyalty(x.w, b.id, x.t.id) : 5)) / 130 + (skill(x.pl, 'cunning') - 8) * 0.02 + hatred(x.w, b.id, x.t.id) / 120, 0.05, 0.88); },
    run: (c, x, good) => {
      const b = myBoss(x)!;
      const hand = members(c.w, c.w.outfits[x.pl.outfitId!]).filter((q) => (q.rank === 'soldier' || q.rank === 'capo') && q.id !== x.pl.id && q.id !== x.t.id && q.houseId !== x.t.houseId && !isInside(c.w, q) && !activeScheme(c.w, q.id)).sort((p, q) => skill(q, 'nerve') - skill(p, 'nerve') || p.id - q.id)[0];
      use(c, x, good && !!hand, 6);
      if (!good || !hand) { remember(c.w, b.id, x.pl.id, { kind: 'slight', act: 'spoke_against_quietly', w: 8 }); return `${nm(b)} cut ${his(b)} meat for a while. "What did ${he(x.t)} ever do to you?" ${he(b)} said. It was a real question, and ${he(b)} watched you answer it.`; }
      startScheme(c, 'murder', hand, x.t, 'the boss was told he had to go');
      return `You told ${nm(b)} that it was a shame. ${He(b)} looked at the tablecloth and agreed that it was. ${nm(hand)} was asked to stay behind when the rest of you went home.`;
    },
  },
];
/** What there is to take from him, in money that means something to him. */
function take(x: AX): number { return Math.round(Math.min(Math.max(0, x.t.wealth) * 0.22, 450 * infl(x.w)) / 5) * 5; }
/** The same thing that would be done to the player, done by him. */
function strikeAt(c: Ctx, x: AX) {
  const word0 = x.pl.seat?.word;
  if (x.pl.seat) { strikeBack(c, x.pl, x.t); x.pl.seat.word = word0!; }
}

VERBS.push({
  key: 'place', group: 'hard', hours: 2, flat: true,
  label: (x) => (x.pl.rank === 'capo' ? 'Use your crew' : x.pl.rank === 'underboss' ? 'Give the word' : 'Have a quiet word'),
  hint: (x) => `What a ${x.pl.rank} can do that other men can't. ${left(x.w) > 0 ? `${left(x.w) === 1 ? 'Once' : 'Twice'} more this month.` : ''}`,
  show: (x) => holdsPlace(x.pl) && !!x.pl.seat && !isInside(x.w, x.pl) && !x.kin && x.a >= 18 && !isInside(x.w, x.t) && !isLawman(x.w, x.t),
  block: (x) => (left(x.w) <= 0 ? 'You have used your place enough for one month. It wears out.' : undefined),
  opts: powers,
});
/** The underboss and the consigliere choose the few men who answer to them and to nobody else. */
const myPicked = (w: World) => crewMen(w, w.player.charId);
const pickMine = (x: AX) => (x.pl.rank === 'underboss' || x.pl.rank === 'consigliere') && own(x) && x.t.rank === 'soldier' && !isInside(x.w, x.pl);
VERBS.push({
  key: 'picked', group: 'crew', hours: 1, label: (x) => cap1(PICKED_NAME[x.pl.rank]?.all ?? 'your own men'),
  hint: (x) => `Your few. They answer to you and nobody else, they can each mind as many places as a capo, and you take a capo's share of what they run. You have ${myPicked(x.w).length} of ${pickedRoom(members(x.w, x.w.outfits[x.pl.outfitId!]).length)}.`,
  show: pickMine,
  opts: [
    {
      key: 'take', label: (x) => `Make {him} ${PICKED_NAME[x.pl.rank]?.one ?? 'one of yours'}`, stat: 'presence', show: (x) => x.t.capo !== x.pl.id,
      hint: (x) => { const k = P(x.w, x.t.capo); return `${isAlive(k) ? `${nm(k)} loses a good man and won't like it. ` : ''}{He} has to want to come.`; },
      block: (x) => { const room = pickedRoom(members(x.w, x.w.outfits[x.pl.outfitId!]).length); return myPicked(x.w).length >= room ? (room ? `You have ${room} already${room === MAX_PICKED ? ', and it stops being a picked crew after that' : ', and an outfit this size cannot spare more'}.` : 'The outfit is too small to spare anybody.') : !pickable(x.w, x.t) ? `Only a made man good enough to be a capo is picked. {He} needs a standing of ${PICK_STANDING}, and to be twenty-three.` : isPicked(x.w, x.t) ? '{He} has been picked already, and not by you.' : (x.w.player.cool?.[`pick:${x.t.id}`] ?? 0) > x.w.day ? '{He} has given you an answer. Leave it a while.' : undefined; },
      odds: (x) => { const k = P(x.w, x.t.capo); return clamp(0.68 + (loyalty(x.w, x.t.id, x.pl.id) - (isAlive(k) ? loyalty(x.w, x.t.id, k.id) : 0)) / 110 + name(x), 0.2, 0.96); },
      run: (c, x, good) => {
        if (!good) { (c.w.player.cool ??= {})[`pick:${x.t.id}`] = c.w.day + 120; return `${first(x.t)} was honoured, ${he(x.t)} said, and ${his(x.t)} knee was bad, and ${his(x.t)} mother was alone on Sundays. ${He(x.t)} thanked you four times.`; }
        const k = P(c.w, x.t.capo);
        pickMan(c.w, x.t, x.pl);
        remember(c.w, x.t.id, x.pl.id, { kind: 'debt', act: 'picked_him', w: 14 });
        if (isAlive(k)) remember(c.w, k.id, x.pl.id, { kind: 'slight', act: 'took_his_man', w: 7 });
        return x.pl.rank === 'underboss' ? `You gave ${him(x.t)} the grey gloves across the table, and ${he(x.t)} put them on to see. The waiter took the long way round. ${first(x.t)} wore them home in June.` : `You bought ${him(x.t)} a plain dark suit and a missal and told ${him(x.t)} to say good morning to people. ${first(x.t)} has started holding doors. It frightens everybody who used to know ${him(x.t)}.`;
      },
    },
    {
      key: 'leave', label: 'Send {him} back to a crew', show: (x) => x.t.capo === x.pl.id, hint: '{He} goes to whichever capo is short of men. It is a step down, and {he} will feel it.',
      run: (c, x) => {
        const to = members(c.w, c.w.outfits[x.pl.outfitId!]).filter((q) => q.rank === 'capo' && !isInside(c.w, q)).sort((a, b) => crewMen(c.w, a.id).length - crewMen(c.w, b.id).length || a.id - b.id)[0];
        x.t.capo = to?.id; x.t.pledge = undefined;
        remember(c.w, x.t.id, x.pl.id, { kind: 'slight', act: 'cut_loose_quietly', w: 9 });
        return `${first(x.t)} asked if ${he(x.t)} could keep the coat. ${to ? `${He(x.t)}'s with ${nm(to)} now.` : ''}`;
      },
    },
  ],
});
VERBS.push({
  key: 'second', group: 'crew', hours: 1, label: 'A chair at your table', hint: 'You choose who stands behind you and who sits beside you.',
  show: (x) => { const o = x.w.outfits[x.pl.outfitId ?? -1]; return !!o && o.boss === x.pl.id && own(x) && !isInside(x.w, x.pl) && (['underboss', 'consigliere'] as Seat[]).some((s) => canSit(x.w, o, x.t, s)); },
  opts: (['underboss', 'consigliere'] as Seat[]).map((seat): Ap => ({
    key: seat, label: `Name {him} ${seat}`, show: (x) => { const o = x.w.outfits[x.pl.outfitId!]; return canSit(x.w, o, x.t, seat); },
    hint: (x) => { const old = members(x.w, x.w.outfits[x.pl.outfitId!]).find((q) => q.rank === seat); return `${aboutHim(x.w, x.t, seat)}${old ? ` ${nm(old)} goes back to being a capo and will not forget it.` : ''}`; },
    run: (c, x) => nameSecond(c, c.w.outfits[x.pl.outfitId!], seat, x.t),
  })),
});
