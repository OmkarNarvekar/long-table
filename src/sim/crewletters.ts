// The letters of the crew (what to ask of it this season, a man of ours who was wronged) and of the player's own men: one who
// wants to come over, one who has been locked up, one who is drifting. A man who said yes to the player (talk/hire.ts) and the
// one who had him until then. And the ways of getting a man out of whoever has him, which stand under "Run together" on his
// page. Registered at startup (see wire.ts).
import { counsel } from './somebody';
import { anew } from './again';
import { evOpt as opt, raise, registerSpecs } from './events';
import { allowWait } from './directors/old';
import { has, hatred, isAlive, isInside, loyalty, remember, type Ctx } from './world';
import { Cap, first, He, he, him, his, nm, numberWord } from './text';
import { infl } from './kit';
import { favoursOwedTo, grantFavour, owedBy } from './favours';
import { YEAR } from './calendar';
import type { Person } from './types';
import { members } from './outfits';
import { nameCrew, noNameFor } from './crewnames';
import { clamp, VERBS, type AX } from './approaches';
import { aimChoices, aimLine, bump, canHold, crewHooks, crewMen, evenWith, isOwn, joinYou, leadOf, leanOf, loseMan, makeOwn, MAX_OWN, ownerOf, ownMen, ruling, sawHim, sendTo, setAim, squarePrice, standUp, tookHim, whyNotOwn, withYou, wontDeal, wrongPrice, type Answer } from './crews';

type X = Record<string, number | string>;
const me = (c: Ctx) => c.w.people[c.w.player.charId];
const who = (c: Ctx, x: X) => c.w.people[Number(x.who)];
const era = (c: Ctx, n: number) => Math.round((n * infl(c.w)) / 5) * 5;
const pay = (c: Ctx, n: number, line: string) => { me(c).wealth -= n; (c.w.ledger ??= []).push({ day: c.w.day, line, amount: -n }); };

/** The one who has the man the letter is about, or had him. */
const hadHim = (c: Ctx, x: X) => c.w.people[Number(x.from)];
const cash$ = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;
const yearsOf = (c: Ctx, m: Person) => (m.joined === undefined ? 4 : Math.floor((c.w.day - m.joined) / YEAR));
/** How many he had, with this one still at the table. */
export const hadMen = (c: Ctx, h: Person) => (h.rank === 'capo' ? crewMen(c.w, h.id).filter((q) => q.id !== h.id).length : members(c.w, c.w.outfits[h.outfitId!]).filter((q) => q.sponsor === h.id).length) + 1;
/** What the one above them both is likely to say, in his own terms. */
export function likely(c: Ctx, m: Person, h: Person): string {
  const l = leanOf(c.w, m, h), j = l.judge!;
  return l.n >= 12 ? `${He(j)} thinks more of you than ${he(j)} does of ${first(h)}, and will say so.` : l.n >= -4 ? `${He(j)} will most likely let you have ${him(m)} and name a price, about ${cash$(l.price)}. ${first(h)} won't thank you for it.` : `${He(j)} thinks more of ${first(h)}. You could lose the man and the argument.`;
}
/** Can it be put to somebody above them both? Not when he is the one who has the man. */
export const above = (c: Ctx, m: Person, h: Person) => { const j = leanOf(c.w, m, h).judge; return j && isAlive(j) && j.id !== h.id && j.id !== me(c).id && !isInside(c.w, j) ? j : undefined; };
/** The man the player would miss least, to give in place of the one he took. */
export function least(c: Ctx, m: Person): Person | undefined {
  const p = me(c), mine = p.rank === 'capo' ? crewMen(c.w, p.id) : ownMen(c.w);
  return mine.filter((q) => q.id !== m.id && q.id !== p.id && q.rank === 'associate' && q.houseId !== p.houseId && !isInside(c.w, q)).sort((a, b) => loyalty(c.w, a.id, p.id) - loyalty(c.w, b.id, p.id) || a.id - b.id)[0];
}

/** The names a letter offers, in the order it offers them. */
const offered = (x: X): string[] => ['n0', 'n1', 'n2'].map((k) => x[k]).filter((s): s is string => typeof s === 'string');

export function wireCrews() {
  crewHooks.raise = (c, kind, ctx) => raise(c, kind, ctx);
  registerSpecs({
    crew_aim: {
      title: (c) => anew(c, 't:aim', ['One thing, this season', 'What do you want done?', 'The back room, with the door shut', 'They\'ve all turned up', 'Something to be getting on with', 'One thing at a time', 'Sunday, after the plates', 'The crew wants telling']),
      text: (c) => {
        const men = crewMen(c.w, me(c).id).filter((x) => x.id !== me(c).id);
        const a = men.length ? men[c.rng.int(0, men.length - 1)] : undefined, A = a ? first(a) : 'Somebody', h = a ? he(a) : 'he';
        return anew(c, 'aim', [
          `The crew's in the back room with the door shut and a tray of sandwiches going round. ${A} has taken the one with the ham in it. A capo can ask a lot of things of his men in a season and get none of them. Ask for one, and it might get done. What do you want?`,
          `${A} has brought a pencil. Nobody asked ${a ? him(a) : 'him'} to. The rest of them are leaning on things and looking at you. It's a new season, and they'll do one thing properly if you tell them which.`,
          `They finished the last thing you asked for, or they stopped. Nobody's sure which. ${A} says that what a crew wants is something to be getting on with.`,
          `Somebody has shut the hatch to the kitchen, so it's a meeting. You could ask for four things and be told yes four times. ${A} would like you to pick one.`,
          `You'd meant to say it in the car, and you've said it in the garage instead, with the engine running so that nobody next door could hear. They couldn't hear either. You turned it off. One thing, you said, between now and the end of the season.`,
          `The barber has gone home and left you the key. They've taken all the good chairs, and ${A} is going round and round in one. What's it to be, this season?`,
          `Two of them have been arguing about what it is that you want. ${A} says money. The other one says that it's always money. They've come to ask.`,
          `You bought them all breakfast. They're frightened. ${A} hasn't touched ${a ? his(a) : 'his'} eggs, because the last time that you bought breakfast there was something you wanted, and ${h} was the one who had to do it.`,
          `It's raining, and there's no work, and they've been playing cards for matches since noon. ${A} has all of the matches. Give them something to do.`,
        ]);
      },
      options: (c) => [...aimChoices(c.w, me(c).id).map((a) => opt(a.kind, `${aimLine(c.w, a)}`, a.kind === 'cash' ? 'What their places earn and what you all bring home from work both count.' : a.kind === 'work' ? 'Yours and theirs both count, if they come off. The men go out more while it is asked.' : a.kind === 'cool' ? 'Your places there run quietly, and fixes done there take heat off it.' : 'One of your men goes and has a word with the owner, and so can you.')), opt('none', 'Nothing. Carry on as you are', 'Nobody lets you down, and nobody gets any closer either.')],
      auto: (c) => c.rng.pick(aimChoices(c.w, me(c).id)).kind,
      resolve: (c, _x, k) => {
        const a = aimChoices(c.w, me(c).id).find((y) => y.kind === k);
        if (!a) return 'You told them to carry on. They finished the sandwiches.';
        setAim(c.w, me(c).id, a);
        return `${aimLine(c.w, a)}. You said it once. They've got till the end of the season.`;
      },
    },
    crew_name: {
      title: () => 'What they call themselves',
      text: (c, x) => {
        const p = me(c), men = p.rank === 'capo' ? crewMen(c.w, p.id) : ownMen(c.w), m = men.filter((q) => !isInside(c.w, q))[0];
        return `It started as a joke, and now the bartender's doing it. Your men want a name. ${m ? `${first(m)} has been trying ${offered(x)[0]} on people, to see how it sounds, and ${he(m)} would like a ruling.` : `${Cap(offered(x)[0])} is what people are saying so far.`} It's one more thing for a policeman to write down. It's also the first thing they've ever agreed on.`;
      },
      options: (_c, x) => [...offered(x).map((n, i) => opt(`n${i}`, Cap(n), i ? 'You can change it later, on the chart of the family.' : 'It is the one they want. You can change it later, on the chart of the family.')), opt('none', 'No names', 'They drop it. If you think better of it, the chart of the family is the place.')],
      auto: () => 'n0',
      resolve: (c, x, k) => {
        const p = me(c), n = x[k];
        if (k === 'none' || typeof n !== 'string') { noNameFor(c.w); return 'You said a crew with a name is a crew with a file. They saw the sense in it, and sulked till Thursday.'; }
        if (p.rank !== 'capo' && p.rank !== 'soldier') return;
        nameCrew(c.w, p, n);
        return `${Cap(n)}, then. Somebody bought a round on it, and somebody else asked if there'd be jackets. There will not be jackets.`;
      },
    },
    crew_wrong: {
      title: (c, x) => `Somebody laid hands on ${first(who(c, x))}`,
      text: (c, x) => {
        const v = who(c, x), t = c.w.people[Number(x.by)];
        const mine = isOwn(c.w, v);
        const o = t.outfitId !== null ? c.w.outfits[t.outfitId] : undefined;
        return `${anew(c, 'wrong', [`Everybody at the club had the story before ${first(v)} got there, and three of them had it wrong.`, `${first(v)} came in by the kitchen, so that nobody would see. The cook saw, and the cook has told everybody.`, `Nobody would tell you what had happened. They all looked at ${first(v)}, and ${first(v)} looked at the floor.`, `There's a tooth in an ashtray on the bar. Nobody has liked to move it. It's ${first(v)}'s.`, `${first(v)}'s hat got here before ${he(v)} did. A boy brought it. He'd found it in the road.`, `You heard it from ${first(v)}'s mother, on the stairs, at the top of her voice.`, `${first(v)} says that it was a door. You've seen the door, and there's nothing wrong with it.`])} What's certain is that ${nm(t)}${o ? ` of ${o.name}` : ''} did it, and that ${first(v)} ${mine ? 'is with you' : 'is one of your crew'}. ${He(v)}'s sitting under the clock with a wet towel and won't say what ${he(v)} wants done. The others are waiting to hear what you'll do about it.`;
      },
      options: (c, x) => {
        const t = c.w.people[Number(x.by)];
        return [
          opt('money', `“You owe him $${wrongPrice(c.w, t).toLocaleString()}”`.replace('him', him(who(c, x))), 'It goes to your man. If it works, that is the end of it.'),
          opt('table', '“Sit down with me, the two of you”', 'Leans on your name. The best chance of it stopping there.'),
          opt('men', 'Send somebody round', 'Nobody dies of it. He will remember it.'),
          opt('nothing', '“These things happen”', 'Costs nothing today. The whole crew will know what a man of yours is worth.'),
        ];
      },
      auto: () => 'table',
      resolve: (c, x, k) => standUp(c, { victim: Number(x.who), by: Number(x.by) }, me(c), k as Answer),
    },
    man_asks: {
      title: (c, x) => `${first(who(c, x))} wants to be with you`,
      text: (c, x) => {
        const m = who(c, x), s = ownerOf(c.w, m);
        return `${nm(m)} waited by your car for forty minutes, in the wrong shoes for it. ${s ? `${He(m)}'s with ${nm(s)}, on paper. ${first(s)} takes ${his(s)} piece every Friday and couldn't tell you the name of ${his(m)} wife.`.replace('takes his', `takes ${his(s)}`) : `${He(m)}'s with nobody in particular.`} “I do my work with you anyhow,” ${he(m)} says. “I'd as soon it was official.”`;
      },
      options: (c, x) => {
        const m = who(c, x), s = ownerOf(c.w, m), bar = whyNotOwn(c.w, m, true), price = era(c, 150);
        return [
          { ...opt('yes', '“Then you\'re with me”', s ? `He comes when you call, and you take a small piece of what he earns. ${first(s)} will hear about it from somebody else.` : 'He comes when you call, and you take a small piece of what he earns.', bar), off: !!bar },
          ...(s ? [{ ...opt('square', `See ${first(s)} about it first ($${price})`, 'Nobody can say you went behind his back.', bar ?? (me(c).wealth < price ? 'You do not have it.' : undefined)), off: !!bar || me(c).wealth < price }] : []),
          opt('no', '“Stay where you are”', 'He asked, and he was told no.'),
        ];
      },
      auto: (c, x) => (whyNotOwn(c.w, who(c, x), true) ? 'no' : 'yes'),
      resolve: (c, x, k) => {
        const m = who(c, x), p = me(c);
        if (!m || !isAlive(m)) return;
        if (k === 'no' || whyNotOwn(c.w, m, true)) { remember(c.w, m.id, p.id, { kind: 'slight', act: 'turned_down', w: 3 }); return `${first(m)} said sure, sure, and walked home. It's eleven blocks.`; }
        const s = ownerOf(c.w, m);
        if (s && k === 'square') { pay(c, era(c, 150), `squaring ${nm(s)} for a man`); s.wealth += era(c, 150); }
        else if (s && s.id !== p.id) remember(c.w, s.id, p.id, { kind: 'slight', act: 'took_his_man', w: 5 });
        makeOwn(c.w, m);
        remember(c.w, m.id, p.id, { kind: 'bond', act: 'took_him_on', w: 10 });
        return k === 'square' ? `${first(s)} put the money in ${s ? his(s) : 'his'} shirt pocket and said the kid was all right, he ate a lot. ${first(m)} is with you.`.replace('he ate', `${he(m)} ate`) : `${first(m)} is with you. ${He(m)} told four people before supper.`;
      },
    },
    // he has said yes: somebody has to tell the one who has him now
    crew_square: {
      title: (c, x) => `Somebody has to tell ${first(hadHim(c, x))}`,
      text: (c, x) => {
        const m = who(c, x), h = hadHim(c, x), n = yearsOf(c, m), l = loyalty(c.w, h.id, me(c).id), v = c.w.venues.find((q) => q.manager === m.id);
        return `${nm(m)} has said yes to you, and has gone very quiet about who is going to say so to ${nm(h)}. ${n >= 2 ? `${first(h)} has had ${him(m)} ${numberWord(n)} years` : `${first(h)} has hardly had ${him(m)} long enough to get ${his(m)} name right`}, and ${wontDeal(c.w, h) ? `${he(h)} has been waiting for you to give ${him(h)} a reason` : l >= 20 ? `${he(h)} likes you, which makes it a worse conversation` : `${he(h)} counts ${his(h)} men the way other people count spoons`}.${v ? ` ${Cap(v.name)} goes with ${him(m)}${v.earned ? `, and ${first(h)} is used to seeing ${cash$(v.earned)} a month out of it` : ''}.` : ''} There's a right way to do this, and it's usually in an envelope.`;
      },
      options: (c, x) => {
        const m = who(c, x), h = hadHim(c, x), p = me(c), n = squarePrice(c.w, m, h), j = above(c, m, h), sore = wontDeal(c.w, h), owes = owedBy(c.w, h.houseId, p.houseId).some((f) => f.creditor === h.id);
        const his1 = h.rank === 'boss' ? 'boss' : 'capo';
        const no = sore ? `${He(h)} would sooner burn it.` : p.wealth < n ? 'You do not have it.' : undefined;
        const mine = h.rank === 'boss' || h.id === p.capo;
        return [
          { ...opt('pay', `See ${first(h)} first, with ${cash$(n)} in an envelope`, `${He(h)} takes it, and that's the end of it.`, no), off: !!no },
          { ...opt('owe', `Tell ${first(h)} you owe ${him(h)} one`, `No money today. ${He(h)}'ll call it in when it suits ${him(h)}.`, sore ? `${He(h)} would not take your word for the time.` : owes ? `You owe ${him(h)} one already.` : undefined), off: sore || owes },
          ...(j ? [opt('boss', `Let ${nm(j)} say whose man ${he(m)} is`, likely(c, m, h))] : []),
          { ...opt('take', `Say nothing, and let ${first(h)} count ${his(h)} men`, `Free, today. ${He(h)}'ll call it stealing, and ${he(h)}'ll be round about it.`, mine ? `You don't take men off your own ${his1}.` : undefined), off: mine },
          opt('leave', `Tell ${first(m)} to stay where ${he(m)} is`, `${He(m)} said yes to you, and ${he(m)}'ll remember you didn't mean it.`),
        ];
      },
      auto: (c, x) => (me(c).wealth > squarePrice(c.w, who(c, x), hadHim(c, x)) * 3 && !wontDeal(c.w, hadHim(c, x)) ? 'pay' : 'leave'),
      resolve: (c, x, k) => {
        const { w } = c, m = who(c, x), h = hadHim(c, x), p = me(c);
        if (!m || !h || !isAlive(m) || !isAlive(h) || m.outfitId !== p.outfitId) return;
        if (withYou(w, m)) return `${first(m)} is with you already.`;
        const come = () => { joinYou(w, m); remember(w, m.id, p.id, { kind: 'bond', act: 'took_him_on', w: 9 }); };
        if (k === 'leave') { remember(w, m.id, p.id, { kind: 'slight', act: 'left_standing', w: 5 }); return `You told ${first(m)} it wasn't the time. ${He(m)} said sure, no, sure, and put ${his(m)} hat on the wrong way round going out.`; }
        if (k === 'pay') {
          const n = squarePrice(w, m, h);
          if (p.wealth < n) return `You looked in your own envelope first, and there wasn't ${cash$(n)} in it. ${first(m)} stays where ${he(m)} is.`;
          pay(c, n, `${nm(h)}, for the loss of ${nm(m)}`); h.wealth += n; come();
          return has(h, 'proud') ? `${first(h)} left the envelope lying there until you had your coat on. When you looked back from the door it was gone. ${first(m)} is with you.`
            : has(h, 'greedy') ? `${first(h)} counted it in front of you, wet ${his(h)} thumb, and counted it again. ${first(m)} was at your table by four o'clock.`
            : m.id % 2 ? `${first(h)} said ${first(m)} was like a son to ${him(h)}. Then ${he(h)} looked in the envelope and said boys grow up. ${first(m)} is with you.`
            : `You had coffee with ${first(h)} and heard about ${his(h)} knees. The envelope went across with the sugar. ${first(m)} is with you from Monday.`;
        }
        if (k === 'owe') {
          come(); grantFavour(c, h, p, m.rank === 'soldier' ? 'large' : 'small', `let ${nm(m)} go to him, and took nothing for it`);
          return `${first(h)} said ${he(h)} wouldn't hear of money between friends. ${He(h)} said it twice, and wrote something down after you'd gone. ${first(m)} is with you.`;
        }
        if (k === 'boss') {
          const r = ruling(c, m, h), j = r.judge ?? h;
          if (r.how === 'back') { remember(w, h.id, p.id, { kind: 'slight', act: 'after_his_man', w: 5 }); return `${nm(j)} heard the two of you out, and said ${first(h)} had been feeding ${him(m)} for years and you had bought ${him(m)} one coffee. ${first(m)} went home with ${first(h)}.`; }
          if (r.how === 'pay') { pay(c, r.price, `${nm(h)}, for a man`); h.wealth += r.price; come(); remember(w, h.id, p.id, { kind: 'slight', act: 'took_his_man', w: 3 }); return `${nm(j)} heard both sides over a bowl of tripe and said ${first(m)} was worth ${cash$(r.price)} to ${first(h)}. You paid it at the table. ${first(m)} is with you.`; }
          come(); remember(w, h.id, p.id, { kind: 'slight', act: 'took_his_man', w: 4 });
          return `${nm(j)} let you both talk until the soup was cold, and then asked ${first(m)} where ${he(m)} wanted to sit. ${He(m)} sat down next to you. ${first(h)} finished ${his(h)} soup.`;
        }
        come(); tookHim(w, m, h);
        remember(w, h.id, p.id, { kind: 'slight', act: 'took_his_man', w: m.rank === 'soldier' ? 10 : 7 });
        return `${first(m)} was at your table on Monday with ${his(m)} own deck of cards. ${first(h)} has said nothing about it. ${He(h)} is telling everybody ${he(h)} has said nothing about it.`;
      },
    },
    // the one he was taken from has counted
    crew_even: {
      title: (c, x) => `${first(hadHim(c, x))} has been counting`,
      text: (c, x) => {
        const m = who(c, x), h = hadHim(c, x), n = hadMen(c, h);
        return n <= 1 ? `${nm(h)} takes the chair across from you without being asked and puts ${his(h)} hat on your newspaper. “I had one man,” ${he(h)} says. “One. You couldn't find somebody who had two?” ${first(m)} has remembered something ${he(m)} has to do in the kitchen. ${first(h)} isn't leaving until ${he(h)} has been offered something.`
          : `${nm(h)} takes the chair across from you without being asked and puts ${his(h)} hat on your newspaper. “I had ${numberWord(n)},” ${he(h)} says. “I count them Sunday, I get ${numberWord(n - 1)}. I count them Monday, I get ${numberWord(n - 1)}.” ${first(m)} has remembered something ${he(m)} has to do in the kitchen. ${first(h)} would like some help with ${his(h)} arithmetic.`;
      },
      options: (c, x) => {
        const m = who(c, x), h = hadHim(c, x), p = me(c), n = Math.round(squarePrice(c.w, m, h) * 0.15) * 10, y = least(c, m), j = above(c, m, h);
        return [
          { ...opt('pay', `“What do I owe you?” (${cash$(n)})`, `Half as much again as it would have cost to ask ${him(h)}. It ends there.`, p.wealth < n ? 'You do not have it.' : undefined), off: p.wealth < n },
          ...(y ? [opt('swap', `Give ${him(h)} ${nm(y)} instead`, `${first(y)} is the one you'd miss least. ${He(y)}'ll hear how it was decided.`)] : []),
          opt('back', `Send ${first(m)} home with ${him(h)}`, `${He(m)} came because you asked ${him(m)}. ${He(m)} won't come twice.`),
          opt('no', '“A man goes where he likes”', j ? `${He(h)}'ll take it to ${nm(j)}. ${likely(c, m, h)}` : `There's nobody for ${him(h)} to take it to. ${He(h)}'ll just have to hate you.`),
        ];
      },
      auto: (c, x) => (me(c).wealth > squarePrice(c.w, who(c, x), hadHim(c, x)) * 4 ? 'pay' : 'no'),
      resolve: (c, x, k) => {
        const { w } = c, m = who(c, x), h = hadHim(c, x), p = me(c);
        if (!m || !h || !isAlive(m) || !isAlive(h) || !withYou(w, m)) return;
        if (k === 'pay') {
          const n = Math.round(squarePrice(w, m, h) * 0.15) * 10;
          pay(c, Math.min(n, Math.max(0, p.wealth)), `${nm(h)}, for a man you had already`); h.wealth += n; evenWith(w, h);
          return `${first(h)} put it in ${his(h)} inside pocket and patted the pocket. “Next time you ask,” ${he(h)} said. ${He(h)} had your pastry on the way out, too.`;
        }
        const y = k === 'swap' ? least(c, m) : undefined;
        if (y) {
          sendTo(w, y, h); evenWith(w, h); remember(w, y.id, p.id, { kind: 'slight', act: 'given_away', w: 9 }); bump(w, leadOf(p), -3);
          return `${first(h)} looked ${nm(y)} over like a melon and said ${he(y)}'d do. ${first(y)} asked you what ${he(y)} did wrong. You said nothing. ${He(y)} said that was what ${he(y)} thought.`;
        }
        if (k === 'back') {
          sendTo(w, m, h); evenWith(w, h); remember(w, m.id, p.id, { kind: 'slight', act: 'sent_home_again', w: 11 });
          return `${first(m)} got ${his(m)} coat. ${He(m)} didn't look at you, and ${he(m)} didn't look at ${first(h)}, and the two of them went out to the car with a yard of air between them.`;
        }
        remember(w, h.id, p.id, { kind: 'slight', act: 'took_his_man', w: 6 });
        if (!above(c, m, h)) return `${first(h)} took ${his(h)} hat off your newspaper and said ${he(h)} would remember this. ${He(h)} forgot ${his(h)} gloves, and had to come back for them.`;
        const r = ruling(c, m, h), j = r.judge ?? h;
        if (r.how === 'back') { sendTo(w, m, h); evenWith(w, h); remember(w, j.id, p.id, { kind: 'slight', act: 'took_his_man', w: 4 }); return `${nm(j)} had the three of you in, sent ${first(m)} back to ${first(h)}, and asked you if you wanted a coat to go with ${him(m)}.`; }
        if (r.how === 'pay') { pay(c, r.price, `${nm(h)}, for a man`); h.wealth += r.price; evenWith(w, h); return `${nm(j)} said it was worth ${cash$(r.price)} to ${first(h)}, and that ${he(j)} didn't want to hear about it again. You paid it there and then. ${first(m)} stays with you.`; }
        return `${nm(j)} told ${first(h)} to look after ${his(h)} men and they wouldn't wander off. ${first(m)} stays with you. ${first(h)} is telling it differently at the barber's.`;
      },
    },
    man_inside: {
      title: (c, x) => `They've got ${first(who(c, x))}`,
      text: (c, x) => { const m = who(c, x); return `${nm(m)} is in a cell, and ${he(m)} gave them your name, only as the person to telephone. A man who's with you has a right to expect something. A lawyer called ${counsel(c.w)} will take it on for $${era(c, 250)}, and he's awake at this hour, which is most of what you're paying for.`; },
      options: (c, x) => {
        const n = era(c, 250), short = me(c).wealth < n;
        return [{ ...opt('lawyer', `Send ${counsel(c.w)} ($${n})`, 'He is out sooner, or at least not alone in there. The others will see it.', short ? 'You do not have it.' : undefined), off: short }, opt('home', `Send something round to ${his(who(c, x))} people ($${era(c, 40)})`, 'He asked for a lawyer and got a ham.'), opt('leave', 'Let him sit', 'He knew what the work was. So do the rest of them, now.')];
      },
      auto: (c) => (me(c).wealth > era(c, 700) ? 'lawyer' : 'home'),
      resolve: (c, x, k) => {
        const m = who(c, x), p = me(c);
        if (!m || !isAlive(m)) return;
        sawHim(c.w, m);
        if (k === 'lawyer' && p.wealth >= era(c, 250)) {
          pay(c, era(c, 250), `a lawyer for ${nm(m)}`);
          if (!m.inside && m.prisonUntil && m.prisonUntil > c.w.day) m.prisonUntil = c.w.day + Math.ceil((m.prisonUntil - c.w.day) * 0.5);
          remember(c.w, m.id, p.id, { kind: 'debt', act: 'looked_after_inside', w: 14 }); bump(c.w, leadOf(m), 2);
          return `${counsel(c.w)} went in with a cigar behind his ear and came out with a date. ${first(m)} asked him who was paying, and he said who.`;
        }
        if (k === 'home') { pay(c, Math.min(Math.max(0, p.wealth), era(c, 40)), `something for ${nm(m)}'s people`); remember(c.w, m.id, p.id, { kind: 'debt', act: 'looked_after_inside', w: 5 }); return `A boy went up with a ham and an envelope. ${first(m)}'s people sent back the plate, washed.`; }
        remember(c.w, m.id, p.id, { kind: 'slight', act: 'left_holding', w: 10 }); bump(c.w, leadOf(m), -3);
        return `Nobody went. ${first(m)} used ${his(m)} telephone call on you and got the bakery downstairs.`;
      },
    },
    man_drifting: {
      title: (c, x) => `${first(who(c, x))} is looking around`,
      text: (c, x) => { const m = who(c, x); return `You haven't worked with ${nm(m)} since the last time the clocks changed. ${He(m)}'s been seen eating breakfast with other people, on their money, and laughing at things that aren't funny. ${He(m)}'s still with you. ${He(m)}'s thinking about it, though, and a man who thinks about it has usually got somewhere to go.`; },
      options: (c, x) => {
        const m = who(c, x), a = era(c, 25), b = era(c, 150);
        return [
          { ...opt('dinner', `Take him to dinner ($${a})`.replace('him', him(m)), 'He gets an evening, and he gets heard.', me(c).wealth < a ? 'You do not have it.' : undefined), off: me(c).wealth < a },
          { ...opt('money', `Put $${b} in his hand`.replace('his', his(m)), 'Quicker than dinner. It is worth less to him by spring.', me(c).wealth < b ? 'You do not have it.' : undefined), off: me(c).wealth < b },
          opt('go', 'Let him go, then', 'He finds another soldier to be with, and nobody is sore about it.'),
        ];
      },
      auto: (c) => (me(c).wealth > era(c, 200) ? 'dinner' : 'go'),
      resolve: (c, x, k) => {
        const m = who(c, x), p = me(c);
        if (!m || !isAlive(m) || !isOwn(c.w, m)) return;
        if (k === 'dinner' || k === 'money') {
          const n = Math.min(Math.max(0, p.wealth), era(c, k === 'dinner' ? 25 : 150));
          pay(c, n, k === 'dinner' ? `dinner with ${nm(m)}` : `something for ${nm(m)}`);
          if (k === 'money') m.wealth += n;
          remember(c.w, m.id, p.id, { kind: k === 'dinner' ? 'bond' : 'debt', act: 'kept_sweet', w: k === 'dinner' ? 12 : 8 });
          sawHim(c.w, m);
          return k === 'dinner' ? `${first(m)} had the veal and then ${he(m)} had your veal. By the coffee ${he(m)} was telling you what ${he(m)} wants to call ${his(m)} boat, if ${he(m)} ever gets a boat.` : `${first(m)} counted it in the doorway and said you shouldn't have. ${He(m)} was gone before you could agree.`;
        }
        const to = loseMan(c, m);
        return `${first(m)} shook your hand and thanked you for everything. ${to ? `By Thursday ${he(m)} was with ${nm(to)}, in a new hat.` : `${He(m)} answers to the capo now, like anybody else.`}`;
      },
    },
  }, { crew_aim: 'table', crew_name: 'table' });
  for (const k of ['man_asks', 'crew_aim', 'crew_name']) allowWait(k, 60);
  for (const k of ['man_drifting', 'crew_even']) allowWait(k, 30);
  waysToGetHim();
}

// ---------------------------------------------------------------- from his page

const cooling = (x: AX, key: string) => (x.w.player.cool?.[`own:${key}:${x.t.id}`] ?? 0) > x.w.day;
const cool = (c: Ctx, x: AX, key: string, days: number) => { (c.w.player.cool ??= {})[`own:${key}:${x.t.id}`] = c.w.day + days; };
const holder = (x: AX) => ownerOf(x.w, x.t);
/** He is somebody's, and could be yours: the only time any of these are worth showing. */
const gettable = (x: AX) => canHold(x.pl) && x.t.rank === 'associate' && x.t.outfitId === x.pl.outfitId && !isOwn(x.w, x.t) && (holder(x)?.id ?? -1) !== x.pl.id;
const price = (x: AX) => Math.round((90 + x.t.standing * 10) * infl(x.w) / 10) * 10;
/** Would he come, if it were up to him? */
const likesYou = (x: AX) => clamp(0.4 + (loyalty(x.w, x.t.id, x.pl.id) - (holder(x) ? loyalty(x.w, x.t.id, holder(x)!.id) : 0)) / 60 + Math.min(4, x.w.player.set?.[x.t.id] ?? 0) * 0.05, 0.04, 0.95);
const theirSay = (x: AX, extra: number) => { const s = holder(x); return !s ? likesYou(x) : clamp(0.3 + extra + loyalty(x.w, s.id, x.pl.id) / 110 - hatred(x.w, s.id, x.pl.id) / 60 + (x.pl.standing - s.standing) / 250 - x.t.standing / 200, 0.04, 0.95); };

function won(c: Ctx, x: AX, w = 8) { makeOwn(c.w, x.t); remember(c.w, x.t.id, x.pl.id, { kind: 'bond', act: 'took_him_on', w }); }

function waysToGetHim() {
  const v = VERBS.find((y) => y.key === 'runwith');
  if (!v || v.opts.some((y) => y.key === 'own_ask')) return;
  const asked = (x: AX) => whyNotOwn(x.w, x.t, true) ?? (cooling(x, 'ask') ? 'You asked not long ago, and you got your answer.' : undefined);
  const refused = (c: Ctx, x: AX) => { cool(c, x, 'ask', 150); const s = holder(x); return s ? `${first(s)} said ${first(x.t)} was like a son to ${him(s)}. ${He(s)} had to stop and think of ${first(x.t)}'s last name.` : `${first(x.t)} said ${he(x.t)} was all right as ${he(x.t)} was.`; };
  v.opts.push(
    {
      key: 'own_ask', label: (x) => (holder(x) ? `Ask ${first(holder(x))} for ${him(x.t)}` : `Take ${him(x.t)} on as yours`), stat: 'presence', show: gettable,
      cost: (x) => (holder(x) ? price(x) : 0),
      hint: (x) => `${ownMen(x.w).filter((m) => m.rank === 'associate').length} of ${MAX_OWN} are yours so far. A man who is with you comes before anybody else calls ${him(x.t)}, gives you a small piece of what ${he(x.t)} earns, and is your trouble when ${he(x.t)} is in it.${holder(x) ? ` The money is for ${first(holder(x))}, and only if ${he(holder(x)!)} says yes.` : ''}`,
      block: asked, odds: (x) => theirSay(x, 0.18),
      run: (c, x, good) => {
        const s = holder(x);
        if (!good) { if (s) pay(c, -price(x), `${nm(s)} gave it back`); return refused(c, x); }
        if (s) s.wealth += price(x);
        won(c, x);
        return s ? `${first(s)} looked at the envelope and then at the ceiling, and said ${first(x.t)} had been getting under ${his(s)} feet anyway. ${first(x.t)} is with you.` : `${first(x.t)} is with you. ${He(x.t)} asked what time to be there tomorrow, and you hadn't thought that far.`;
      },
    },
    {
      key: 'own_favour', label: (x) => `Have ${him(x.t)} for what ${first(holder(x))} owes you`, stat: 'presence',
      show: (x) => gettable(x) && !!holder(x) && favoursOwedTo(x.w, x.pl.houseId).some((f) => f.debtorHouse === holder(x)!.houseId && f.size !== 'life'),
      hint: 'A favour called in. It is hard to say no to, and then it is spent.', block: asked, odds: (x) => theirSay(x, 0.42),
      run: (c, x, good) => {
        if (!good) return refused(c, x);
        const s = holder(x)!;
        const f = favoursOwedTo(c.w, x.pl.houseId).find((y) => y.debtorHouse === s.houseId && y.size !== 'life');
        if (f) { f.status = 'paid'; f.closed = c.w.day; }
        won(c, x);
        return `${first(s)} said that made you even. You said it did. ${first(x.t)} carried ${his(x.t)} own chair over to your table.`;
      },
    },
    {
      key: 'own_place', label: (x) => { const p = spare(x); return `Trade ${p?.name ?? 'a place'} for ${him(x.t)}`; }, stat: 'presence',
      show: (x) => gettable(x) && !!holder(x) && !!spare(x),
      hint: (x) => `${first(holder(x))} runs it and takes the manager's cut from then on. You get the man.`, block: asked, odds: (x) => theirSay(x, 0.5),
      run: (c, x, good) => {
        const s = holder(x)!, p = spare(x);
        if (!good || !p) return refused(c, x);
        p.manager = s.id;
        remember(c.w, s.id, x.pl.id, { kind: 'debt', act: 'given_place', w: 9 });
        won(c, x);
        return `${first(s)} went straight over to look at the till. ${first(x.t)} is with you, and wants it known ${he(x.t)} is worth more than ${p.name}.`;
      },
    },
    {
      key: 'own_drop', label: (x) => `Tell ${him(x.t)} ${he(x.t)}'s not with you any more`, show: (x) => isOwn(x.w, x.t) && x.t.rank === 'associate',
      hint: (x) => `${He(x.t)} goes to another soldier. You lose your piece, and ${his(x.t)} trouble.`,
      run: (c, x) => { const to = loseMan(c, x.t); remember(c.w, x.t.id, x.pl.id, { kind: 'slight', act: 'cut_loose_quietly', w: 5 }); return `${first(x.t)} asked what ${he(x.t)} did. You said nothing, it wasn't that. ${to ? `${He(x.t)}'s with ${nm(to)} now.` : ''}`; },
    },
  );
}
/** A place of yours you could do without: you have to be left with one. */
function spare(x: AX) {
  const vs = x.w.venues.filter((v) => v.manager === x.pl.id && v.owner === x.pl.outfitId);
  return vs.length >= 2 ? vs.sort((a, b) => a.tier - b.tier || a.id - b.id)[0] : undefined;
}
