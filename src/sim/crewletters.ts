// The letters of the crew (what to ask of it this season, a man of ours who was wronged) and of the player's own men: one who
// wants to come over, one who has been locked up, one who is drifting. And the ways of getting a man, which stand under
// "Run together" on his page. Registered at startup (see wire.ts).
import { evOpt as opt, raise, registerSpecs } from './events';
import { allowWait } from './director';
import { hatred, isAlive, loyalty, remember, type Ctx } from './world';
import { first, He, he, him, his, nm } from './text';
import { infl } from './kit';
import { favoursOwedTo } from './favours';
import { clamp, VERBS, type AX } from './approaches';
import { aimChoices, aimLine, bump, canHold, crewHooks, crewMen, isOwn, leadOf, loseMan, makeOwn, MAX_OWN, ownerOf, ownMen, ruling, sawHim, setAim, standUp, whyNotOwn, wrongPrice, type Answer } from './crews';

type X = Record<string, number | string>;
const me = (c: Ctx) => c.w.people[c.w.player.charId];
const who = (c: Ctx, x: X) => c.w.people[Number(x.who)];
const era = (c: Ctx, n: number) => Math.round((n * infl(c.w)) / 5) * 5;
const pay = (c: Ctx, n: number, line: string) => { me(c).wealth -= n; (c.w.ledger ??= []).push({ day: c.w.day, line, amount: -n }); };

export function wireCrews() {
  crewHooks.raise = (c, kind, ctx) => raise(c, kind, ctx);
  registerSpecs({
    crew_aim: {
      title: () => 'One thing, this season',
      text: (c) => {
        const men = crewMen(c.w, me(c).id).filter((x) => x.id !== me(c).id);
        return `The crew's in the back room with the door shut and a tray of sandwiches going round. ${men.length ? `${first(men[0])} has taken the one with the ham in it. ` : ''}A capo can ask a lot of things of his men in a season and get none of them. Ask for one, and it might get done. What do you want?`;
      },
      options: (c) => [...aimChoices(c.w, me(c).id).map((a) => opt(a.kind, `${aimLine(c.w, a)}`, a.kind === 'cash' ? 'What their places earn and what you all bring home from work both count.' : a.kind === 'work' ? 'Yours and theirs both count, if they come off.' : a.kind === 'cool' ? 'Fix-it work there, and places run quietly.' : 'By a shakedown or a takeover, whoever leads it.')), opt('none', 'Nothing. Carry on as you are', 'Nobody lets you down, and nobody gets any closer either.')],
      auto: (c) => c.rng.pick(aimChoices(c.w, me(c).id)).kind,
      resolve: (c, _x, k) => {
        const a = aimChoices(c.w, me(c).id).find((y) => y.kind === k);
        if (!a) return 'You told them to carry on. They finished the sandwiches.';
        setAim(c.w, me(c).id, a);
        return `${aimLine(c.w, a)}. You said it once. They've got till the end of the season.`;
      },
    },
    crew_wrong: {
      title: (c, x) => `Somebody laid hands on ${first(who(c, x))}`,
      text: (c, x) => {
        const v = who(c, x), t = c.w.people[Number(x.by)];
        const mine = isOwn(c.w, v);
        const o = t.outfitId !== null ? c.w.outfits[t.outfitId] : undefined;
        return `Everybody at the club had the story before ${first(v)} got there, and three of them had it wrong. What's certain is that ${nm(t)}${o ? ` of ${o.name}` : ''} did it, and that ${first(v)} ${mine ? 'is with you' : 'is one of your crew'}. ${He(v)}'s sitting under the clock with a wet towel and won't say what ${he(v)} wants done. The others are waiting to hear what you'll do about it.`;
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
        return `${nm(m)} waited by your car for forty minutes, in the wrong shoes for it. ${s ? `${He(m)}'s with ${nm(s)}, on paper. ${first(s)} takes his piece every Friday and couldn't tell you the name of ${his(m)} wife.`.replace('takes his', `takes ${his(s)}`) : `${He(m)}'s with nobody in particular.`} “I do my work with you anyhow,” ${he(m)} says. “I'd as soon it was official.”`;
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
    man_inside: {
      title: (c, x) => `They've got ${first(who(c, x))}`,
      text: (c, x) => { const m = who(c, x); return `${nm(m)} is in a cell, and ${he(m)} gave them your name, only as the person to telephone. A man who's with you has a right to expect something. A lawyer named Pinsker will take it on for $${era(c, 250)}, and he's awake at this hour, which is most of what you're paying for.`; },
      options: (c, x) => {
        const n = era(c, 250), short = me(c).wealth < n;
        return [{ ...opt('lawyer', `Send Pinsker ($${n})`, 'He is out sooner, or at least not alone in there. The others will see it.', short ? 'You do not have it.' : undefined), off: short }, opt('home', `Send something round to ${his(who(c, x))} people ($${era(c, 40)})`, 'It is not a lawyer. It is not nothing.'), opt('leave', 'Let him sit', 'He knew what the work was. So do the rest of them, now.')];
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
          return `Pinsker went in with a cigar behind his ear and came out with a date. ${first(m)} asked him who was paying, and he said who.`;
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
  }, { crew_aim: 'table' });
  for (const k of ['man_asks', 'crew_aim']) allowWait(k, 60);
  allowWait('man_drifting', 30);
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
      key: 'own_take', label: (x) => `Tell ${him(x.t)} ${he(x.t)}'s with you now`, stat: 'presence', show: (x) => gettable(x) && !!holder(x),
      hint: (x) => `Without asking ${first(holder(x))}. ${He(holder(x)!)} will be sore, and somebody above you both will decide: you keep ${him(x.t)}, you pay for ${him(x.t)}, or ${he(x.t)} goes back.`,
      block: (x) => whyNotOwn(x.w, x.t) ?? asked(x), odds: likesYou,
      run: (c, x, good) => {
        const { w } = c;
        const s = holder(x)!, t = x.t, pl = x.pl;
        cool(c, x, 'ask', 150);
        if (!good) return `${first(t)} said ${he(t)} already had somebody, thanks. ${He(t)} said it loud enough for two tables to look round.`;
        remember(w, s.id, pl.id, { kind: 'slight', act: 'took_his_man', w: 7 });
        const r = ruling(c, t, s);
        const j = r.judge;
        if (r.how === 'back') { if (j) remember(w, j.id, pl.id, { kind: 'slight', act: 'took_his_man', w: 4 }); return `${first(t)} came, and it lasted till Sunday. ${j ? nm(j) : 'The capo'} had the three of you in and sent ${him(t)} back to ${first(s)}, and asked you if you wanted a coat to go with ${him(t)}.`; }
        won(c, x);
        if (r.how === 'pay') { pay(c, r.price, `${nm(s)}, for a man`); s.wealth += r.price; return `${first(t)} is with you. ${j ? nm(j) : 'The capo'} heard both sides over a bowl of tripe and said it was worth $${r.price.toLocaleString()} to ${first(s)}. You paid it at the table.`; }
        return `${first(t)} is with you. ${j && j.id !== pl.id ? `${first(s)} went to ${nm(j)} about it, and ${he(j)} told ${him(s)} to look after ${his(s)} men and they wouldn't wander off.` : `${first(s)} said nothing to your face, and plenty to the barber.`}`;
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
