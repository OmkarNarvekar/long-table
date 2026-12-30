// Your own man in blue. A neighbour's child wants to be a policeman and is half an inch too short. What the player does about the half
// inch comes back every couple of years for ten years: on the beat, when downtown asks about him, when there's a detective's shield
// going, and when there's a precinct. How much he thinks of the player is `l`, how much of a policeman he still is is `clean`, how near
// he's getting to a desk is `face`, and `seen` is how many people have noticed where he eats his Sunday dinner.
import type { Outfit, Person, Thread } from '../types';
import { YEAR, yearOf } from '../calendar';
import { age, isAlive, isInside, P, remember, skill, type Ctx } from '../world';
import { He, he, him, His, his, nm, numberWord } from '../text';
import { grantFavour } from '../favours';
import { addHeat, addOutfitHeat, addEvidence, casesAgainst, openCase } from '../law';
import { enlist, liveOutfits, newHouseFor } from '../family';
import { makePerson } from '../gen';
import { gainTrait } from '../world';
import { fillSeat, seatOfPerson, touchHolds, vacate } from '../seats';
import { members } from '../outfits';
import { mainStreet } from '../flavor';
import { startThreadCool, threadReady } from '../force/arcs';
import { addSore, cap, cost, deskAt, desks, forceOf, holderOf, house9, lim, mine, money, note, oddsOf, paper, pinch, placesOn, preOf, short, spend, type Mine } from '../force/kit';
import { aimAt, comeToTerms, moveSentiment } from '../force/precinct';
import { keepCost, volunteers, whisper } from '../force/collar';
import { hears } from '../force/services';
import { close, go, me, num, openThread, per, registerArc, vary, type Arc, type Beat, type TAct } from './kit';

const kid = (c: Ctx, t: Thread): Person | undefined => { const p = per(c.w, t.b); return p && isAlive(p) ? p : undefined; };
const L = (t: Thread) => num(t, 'l');
const add = (t: Thread, k: string, n: number) => { t.vars[k] = Math.max(-3, Math.min(12, num(t, k) + n)); };
const about = (c: Ctx): Mine | undefined => { const m = mine(c.w); return m && !isInside(c.w, m.p) && !m.p.hiding ? m : undefined; };
const years = (c: Ctx, t: Thread) => Math.max(1, Math.round((c.w.day - num(t, 'from')) / YEAR));
const desk = (c: Ctx, m: Mine) => deskAt(c.w, m.p.hood);
const rank = (p: Person) => (p.role === 'detective' ? 'Detective' : p.role === 'captain' ? 'Captain' : 'Patrolman');
const rival = (c: Ctx, m: Mine): Outfit | undefined => liveOutfits(c.w).filter((o) => o.id !== m.o.id && members(c.w, o).length > 3).sort((a, b) => (m.o.grudges?.[b.id] ?? 0) - (m.o.grudges?.[a.id] ?? 0) || a.id - b.id)[0];

const blue: Arc = {
  kind: 'blue', noun: 'A policeman in the neighbourhood', cap: 1,
  name: (c, t) => { const p = kid(c, t); return p ? `${t.stage === 'exam' ? '' : `${rank(p)} `}${t.stage === 'exam' ? nm(p) : p.last}` : 'The boy in blue'; },
  line: (c, t) => {
    const p = kid(c, t);
    if (!p) return 'He is buried in his uniform.';
    if (t.stage === 'exam') return `${nm(p)} wants to be a policeman, and is half an inch too short.`;
    return `${rank(p)} ${p.last} has been a policeman for ${years(c, t) === 1 ? 'a year' : `${numberWord(years(c, t))} years`}. ${L(t) >= 7 ? `${He(p)}'d walk in front of a streetcar for you.` : L(t) >= 4 ? `${He(p)} comes in by the back, and stays to eat.` : L(t) >= 2 ? `${He(p)} nods to you in the street.` : `${He(p)} would sooner not be seen talking to you.`}${num(t, 'seen') >= 4 ? ' People have started to remark on it.' : ''}`;
  },
  mine: () => true,
  over: (c, t) => {
    const p = kid(c, t), you = me(c);
    if (!p) return 'he is dead';
    if (isInside(c.w, p)) return 'he went to prison';
    if (!you || !isAlive(you) || you.id !== t.a) return 'it died with him';
    if (!mine(c.w) && !c.w.player.auto && !isInside(c.w, you)) return 'you are out of the life';
    return undefined;
  },
  seed: (c) => {
    const { w, rng } = c, m = about(c);
    if (!m || !threadReady(w, 'blue') || m.p.rank === 'associate') return;
    const respect = w.hoodState[m.p.hood]?.sent[m.o.id]?.respect ?? 0;
    if (!rng.chance(0.011 + Math.max(0, respect) / 7000 + (m.top ? 0.003 : 0))) return;
    const y = yearOf(w.day), her = w.houses[m.p.houseId]?.heritage ?? m.p.heritage, house = newHouseFor(c, her, m.p.hood);
    const mum = makePerson(c, { sex: 'f', age: rng.int(44, 54), heritage: her, houseId: house.id, last: house.name, hood: m.p.hood, tier: 'light', role: 'widow' });
    const p = makePerson(c, { sex: y >= 1975 && rng.chance(0.35) ? 'f' : 'm', age: rng.int(21, 23), heritage: her, houseId: house.id, last: house.name, hood: m.p.hood, tier: 'light', role: 'clerk', mother: mum.id });
    house.head = mum.id;
    p.traits = p.traits.filter((q) => q !== 'crooked' && q !== 'climber' && q !== 'honest'); p.skills.cunning = Math.max(p.skills.cunning, 10); p.skills.nerve = Math.max(p.skills.nerve, 9);
    startThreadCool(w, 'blue', 18);
    openThread(c, 'blue', { a: m.p.id, b: p.id, c: mum.id, outfit: m.o.id, stage: 'exam', wait: [0, 1], heat: 15, vars: { l: 1, clean: 3, face: 0, seen: 0, from: w.day } });
  },
  beat: (c, t) => {
    const p = kid(c, t), m = about(c);
    if (!p || !m) return undefined;
    if (num(t, 'seen') >= 6 && t.stage !== 'exam') return caught(c, t, m, p);
    return t.stage === 'exam' ? exam(c, t, m, p) : t.stage === 'beat' ? street(c, t, m, p) : t.stage === 'ask' ? asked(c, t, m, p) : t.stage === 'shield' ? shield(c, t, m, p) : precinct(c, t, m, p);
  },
  acts: (c, t) => {
    const { w } = c, p = kid(c, t), m = about(c), out: TAct[] = [];
    if (!p || !m || t.stage === 'exam') return out;
    const till = (k: string) => ((w.player.cool?.[k] ?? 0) > w.day ? 'Not so soon after the last time.' : undefined), set = (k: string, d: number) => { (w.player.cool ??= {})[k] = w.day + d; };
    const tab = mainStreet(w, m.p);
    out.push({ key: 'dinner', label: `Have ${him(p)} to Sunday dinner`, hint: `${He(p)} thinks more of you for it. So does whoever's counting the hats in your hall.`, req: till('fbdin'), off: !!till('fbdin'), hours: 2, run: (c2) => { set('fbdin', 130); add(t, 'l', 1); add(t, 'seen', 1); return c2.rng.pick([`${He(p)} came in ${his(p)} good suit and sat up straight, and had the lasagne twice. Your aunt asked ${him(p)} if ${he(p)}'d ever shot anybody. ${He(p)} said only a horse. It was quiet for a bit, and then everybody wanted to hear about the horse.`.replace('the lasagne', m.p.heritage === 'italian' ? 'the lasagne' : m.p.heritage === 'irish' ? 'the corned beef' : 'the brisket'), `${He(p)} brought a box of pastry, and it was from the good place on ${tab}, and your aunt said a policeman couldn't afford that. Then everybody remembered to pass the bread.`]); } });
    out.push({ key: 'ask', label: 'Ask what they\'re saying at the house', hint: `${He(p)}'ll tell you. ${He(p)} won't like it as much as the dinners.`, req: till('fbask'), off: !!till('fbask'), hours: 1, run: (c2) => { set('fbask', 100); add(t, 'l', L(t) >= 6 ? 0 : -0.5); add(t, 'seen', 0.6); return hears(c2, m, p, desk(c2, m)); } });
    if (num(t, 'seen') >= 1.5) out.push({ key: 'away', label: `Don't know ${him(p)} for a while`, hint: `You pass in the street and look at the sky. People stop remarking on it.`, req: till('fbaway'), off: !!till('fbaway'), hours: 1, run: () => { set('fbaway', 220); add(t, 'seen', -2.5); return `You passed ${him(p)} outside the bakery on ${tab} and neither of you saw the other. ${He(p)}'s a poor actor. ${He(p)} walked into the bread.`; } });
    return out;
  },
};
const next = (c: Ctx, t: Thread, stage: string, lo: number, hi: number) => { t.since = c.w.day; go(c, t, stage, [Math.round(lo * YEAR), Math.round(hi * YEAR)]); };

/** Half an inch. */
function exam(c: Ctx, t: Thread, m: Mine, p: Person): Beat {
  const { w } = c, mum = P(w, t.c), n = cost(w, 85), no = short(w, n), y = yearOf(w.day), girl = p.sex === 'f', M = `Mrs. ${p.last}`;
  const joins = (l: number, clean: number) => { add(t, 'l', l); add(t, 'clean', clean); p.role = 'patrolman'; t.vars.from = w.day; const s = desk(c, m); if (s) preOf(w, s).beat = p.id; next(c, t, 'beat', 0.8, 1.3); };
  const short1 = y < 1973 ? `${He(p)}'s half an inch too short. The man with the measuring tape does very well out of half inches. It's ${money(n)}.` : `${He(p)}'s got an uncle in Coldwater, and there's a line on the form for that. The man who reads the forms can miss a line, for ${money(n)}.`;
  return {
    stamp: 'THE NEIGHBOURHOOD', art: 'table', me: true, title: vary(t, 'ti', [`${M} brings a cake`, y < 1973 ? 'Half an inch' : 'A line on a form', `Third out of four hundred`]),
    text: vary(t, 'tx', [
      `${M} brought an almond cake, which she does when somebody's died. Nobody had. It was her ${p.first}. ${He(p)}'s taken the policeman's examination without telling her, and come third out of four hundred, and she's been to church about it. ${short1} She hadn't come to ask you for that, she said. She'd come to ask if you'd mind. Then she cut you a piece and stood there to see you eat it.`,
      `“I want you to hear it from me,” said ${M}, and she put a cake down on top of your newspaper. Her ${p.first} wants to be a policeman. ${girl ? 'They\'re taking girls now. ' : ''}${He(p)}'s come third in the examination, out of four hundred, and she'd no idea ${he(p)} could spell. ${short1} That's by the way. What she wants to know is whether it'd be an embarrassment, with her living across from you, and with you being so good about the drains.`,
    ]),
    opts: [
      { key: 'tape', label: `See to it, and say nothing (${money(n)})`, hint: `${cap(M.replace('Mrs', 'Mrs'))} will know who did it. ${He(p)} won't, for a while.`, req: no, off: !!no, w: 2, run: () => { spend(w, n, y < 1973 ? 'half an inch' : 'a line on a form'); joins(2, 1); moveSentiment(w, m.p.hood, m.o.id, 2, 0); if (mum) remember(w, mum.id, m.p.id, { kind: 'esteem', act: 'helped_my_boy', w: 14 }); return y < 1973 ? `The man measured ${him(p)} again, on Tuesday, and found the half inch. It had been there all along, he said, it was the way ${he(p)} was standing. ${M} has told nobody. She's told nobody one at a time, all the way down ${mainStreet(w, m.p)}.` : `The man who reads the forms had something in his eye that morning. ${M} has told nobody. She's told nobody one at a time, all the way down ${mainStreet(w, m.p)}.`; } },
      { key: 'both', label: `See to it, and have ${him(p)} in to say thank you (${money(n)})`, hint: `${He(p)}'ll owe you ${his(p)} job from the first day, and ${he(p)}'ll know it. So will anybody who asks ${him(p)}.`, req: no, off: !!no, w: 1, run: (c2) => { spend(w, n, y < 1973 ? 'half an inch' : 'a line on a form'); joins(3, -1); add(t, 'seen', 1); grantFavour(c2, m.p, p, 'small', y < 1973 ? 'got him the half inch' : 'had a line on a form missed for him'); return `${He(p)} came in on ${his(p)} way to the academy and shook hands, and ${his(p)} hand was wet. ${He(p)} said ${he(p)} wouldn't forget it. You said that was all right, and that you'd be right across the street if ${he(p)} did.`; } },
      { key: 'cake', label: '“It\'s very good cake. Why would I mind?”', hint: `${He(p)} goes in on ${his(p)} own, or doesn't. Either way ${he(p)} owes you nothing, and ${he(p)}'ll remember that it was up to you.`, w: 1, run: (c2) => { moveSentiment(w, m.p.hood, m.o.id, 2, 0); if (mum) remember(w, mum.id, m.p.id, { kind: 'esteem', act: 'helped_my_boy', w: 8 }); if (c2.rng.chance(0.68)) { joins(1, 3); return y < 1973 ? `${He(p)} hung from the door frame by ${his(p)} hands for eleven nights, with a flat iron tied to each foot, and got the half inch by himself. It went back afterwards. By then ${he(p)} had the hat.` : `${He(p)} told them about the uncle ${girl ? 'her' : 'him'}self. They said it was the first time anybody had. They'd like more like ${him(p)}, they said.`; } close(c2, t, 'he drives an ambulance'); p.role = 'driver'; return `They measured ${him(p)} twice and sent ${him(p)} home. ${He(p)} drives an ambulance now, for St. Vincent's. ${He(p)}'s always very quick when it's your street.`; } },
      { key: 'no', label: '“Haven\'t we got enough of them?”', hint: 'She\'ll take it as an answer. It\'ll be the last cake.', w: 1, run: (c2) => { close(c2, t, 'he went to work in the bakery'); p.role = 'baker'; moveSentiment(w, m.p.hood, m.o.id, -2, 1); return `She thought that over. Then she put the rest of the cake back in the box, and tied the string, and did it up with a bow. ${p.first} went to work at the bakery. ${He(p)} makes the almond cake. You've to ask for it now, and it's never in.`; } },
    ],
  };
}

/** Twenty to three in the morning. */
function street(c: Ctx, t: Thread, m: Mine, p: Person): Beat {
  const { w } = c, s = desk(c, m), crew = members(w, m.o).filter((q) => q.id !== m.p.id && (q.rank === 'soldier' || q.rank === 'associate') && !isInside(w, q) && q.houseId !== m.p.houseId).sort((a, b) => a.id - b.id), q = crew.length ? crew[t.id % crew.length] : undefined;
  const who = q ? nm(q) : 'one of yours', nTruck = cost(w, 420), nHat = cost(w, 60);
  const on = () => { if (s) { const x = preOf(w, s); x.beat = p.id; x.ring = Math.max(x.ring ?? 0, w.day + 700); } next(c, t, 'ask', 1.4, 2.4); };
  return {
    stamp: 'THE NEIGHBOURHOOD', art: 'truck', me: true, title: vary(t, 'ti', ['Has anybody seen a dog?', 'Twenty to three on Tuesday', `Patrolman ${p.last} can't sleep`]),
    text: `Patrolman ${p.last} came to see you by the back door, with ${his(p)} hat under ${his(p)} arm. ${He(p)}'s had the uniform a year, and ${his(p)} mother irons it. On Tuesday at twenty to three in the morning ${he(p)} came round the corner and found ${who} and three others with a truck that didn't belong to any of them. ${He(p)} had ${his(p)} flashlight on. ${He(p)} shone it on the truck, and then on ${q ? q.first : 'the driver'}, who taught ${him(p)} to ride a bicycle. Then ${he(p)} asked if anybody had seen a dog. Nobody had. ${He(p)} wished them good night. ${He(p)} hasn't slept since. ${He(p)} wanted to ask you if it's always going to be like that.`,
    opts: [
      { key: 'yes', label: '“You get used to dogs”', hint: `It's the truth. ${He(p)}'ll be yours, and a bit less of a policeman.`, w: 1, run: () => { add(t, 'l', 2); add(t, 'clean', -2); on(); return `${He(p)} laughed before ${he(p)} could stop. ${He(p)} looks for that dog about twice a month now. The sergeant's asked what breed it is.`; } },
      { key: 'round', label: `“Walk round by the avenue when there's a light in my window”`, hint: `${He(p)} never sees anything, so ${he(p)}'ll never have to lie about it. It'll keep ${him(p)} clean, and clean ones get on.`, w: 2, run: () => { add(t, 'l', 2); add(t, 'clean', 1); on(); return `So there's a lamp in your front window some nights. The neighbours think it's for the Virgin. ${His(p)} feet hurt less on the avenue, ${he(p)} says, and ${he(p)}'s caught a man there stealing a barber's pole.`; } },
      { key: 'truck', label: `“Take the truck. You found it”`, hint: `It costs you what was in it, about ${money(nTruck)}. A rookie who finds a truck by himself gets his name read out.`.replace('gets his', `gets ${his(p)}`), req: short(w, nTruck), off: !!short(w, nTruck), w: 1, run: () => { spend(w, nTruck, 'a truck, found by a policeman'); add(t, 'l', 2); add(t, 'face', 3); add(t, 'clean', 1); on(); return `${He(p)} drove it to the precinct ${girlself(p)} and hit the gatepost. They read ${his(p)} name out at parade. ${His(p)} mother had the certificate framed, and it hangs over the stove, and she tells people it was full of furs. It was full of tinned peas. ${q ? `${q.first} hasn't said anything, but ${he(q)}'s stopped waving at ${him(p)}.` : ''}`; } },
      { key: 'hat', label: `Put ${money(nHat)} in ${his(p)} hat`, hint: `Quick, and it works. ${He(p)}'ll never be able to say ${he(p)} didn't.`, req: short(w, nHat), off: !!short(w, nHat), w: 1, run: () => { spend(w, nHat, `something in ${nm(p)}'s hat`); add(t, 'l', 1); add(t, 'clean', -4); if (!p.traits.includes('crooked')) p.traits.push('crooked'); on(); return `${He(p)} stood there holding the hat out in front of ${him(p)} like somebody taking a collection. Then ${he(p)} put it on, with the money in it. ${He(p)}'s bought a ring for ${p.sex === 'f' ? 'a fellow' : 'a girl'} in Northmoor. ${He(p)} sleeps very well.`; } },
    ],
  };
}
const girlself = (p: Person) => (p.sex === 'f' ? 'herself' : 'himself');

/** Downtown has bought him some soup. */
function asked(c: Ctx, t: Thread, m: Mine, p: Person): Beat {
  const { w } = c, cun = skill(m.p, 'cunning'), pres = skill(m.p, 'presence'), o = rival(c, m), M = `Mrs. ${p.last}`;
  const on = () => next(c, t, 'shield', 1.3, 2.2);
  if (L(t) < 3) return {
    stamp: 'THE NEIGHBOURHOOD', art: 'church', me: true, title: vary(t, 'ti', [`${M} has stopped ironing`, 'He goes downtown on Thursdays'.replace('He', He(p))]),
    text: `${M} crossed the street to tell you, and looked both ways first, and not for cars. She's stopped ironing ${his(p)} shirts. ${p.first} goes downtown on Thursdays, on ${his(p)} day off, and comes home and doesn't eat. There was a book in ${his(p)} coat with a ribbon in it. She'd only looked for ${his(p)} handkerchief. It had your front door in it, with the times. “I gave ${him(p)} such a slap,” she said, and then she started to cry, and asked you not to do anything.`,
    opts: [
      { key: 'talk', label: `(Presence) Have ${him(p)} in, and pour ${him(p)} a drink`, hint: `${He(p)}'s ${age(w, p)}, and frightened of everybody. It might as well be you ${he(p)} listens to.`, w: 2, run: (c2) => { if (c2.rng.chance(lim(0.35 + pres * 0.03, 0.3, 0.92))) { add(t, 'l', 4); on(); return `${He(p)} put the book on the table between you before ${he(p)}'d sat down. They'd told ${him(p)} ${he(p)}'d be a sergeant. You said ${he(p)} would, too, one of these days, and it wouldn't be on account of any book. ${He(p)} still goes on Thursdays. They get a great deal about the ice man.`; } addHeat(m.p, 5); add(t, 'clean', 1); close(c2, t, 'he went over to the other side of the street'); return `${He(p)} drank the drink, and said it was good, and wrote it in the book. ${He(p)}'s asked to be moved to Northmoor. ${M} takes the long way round now, with her shopping.`; } },
      { key: 'feed', label: '(Cunning) Say nothing, and give the book something to read', hint: 'A priest at noon. A doctor at four. An old lady with soup, every Thursday, and she really is an old lady.', w: 1, run: (c2) => { if (c2.rng.chance(lim(0.4 + cun * 0.026, 0.3, 0.9))) { addHeat(m.p, -14); addOutfitHeat(m.o, -7); on(); return `You had eleven weeks of priests. Downtown has gone over the book very carefully, and thinks you might be dying. ${p.first} got a commendation for ${his(p)} handwriting.`; } addHeat(m.p, 6); on(); return `It went well until the doctor and the priest turned out to have the same shoes. ${p.first} noticed. ${He(p)}'s got sharp eyes, ${his(p)} mother always said so.`; } },
      { key: 'let', label: '“Then he\'s a policeman”'.replace('he\'s', `${he(p)}'s`), hint: `You leave ${him(p)} to it. What's in the book is in the book.`, w: 1, run: (c2) => { addHeat(m.p, 7); addOutfitHeat(m.o, 4); moveSentiment(w, m.p.hood, m.o.id, 2, 0); close(c2, t, 'he went over to the other side of the street'); return `You told ${M} there was no harm in it, and that somebody has to do it, and she kissed your hand, which you'd have given a good deal not to have had happen in the street. ${p.first} made sergeant in the spring.`; } },
    ],
  };
  return {
    stamp: 'THE NEIGHBOURHOOD', art: 'paper', me: true, title: vary(t, 'ti', ['A book with a ribbon in it', 'They bought him soup'.replace('him', him(p)), `Patrolman ${p.last} has been asked`]),
    text: `Two men from downtown took ${p.last} to a cafeteria and bought ${him(p)} the soup. They were from the Sunday School crowd, with clean collars. They said they'd had their eye on ${him(p)}. ${He(p)} thought for a second it was for something good. They'd like ${him(p)} to keep a book, of who goes in and out of your place, and when, and they didn't say what'd happen if ${he(p)} wouldn't. They let ${him(p)} finish the soup. Then ${he(p)} came straight here, and that's the book on the table. It has a ribbon. ${He(p)} hasn't written anything in it but ${his(p)} name.`,
    opts: [
      { key: 'write', label: '(Cunning) Help him write it'.replace('him', him(p)), hint: 'You\'d be the first man in the city to have dictated his own file. If somebody reads it who knows you, that\'s worse.', w: 2, run: (c2) => { add(t, 'l', 1); if (c2.rng.chance(lim(0.45 + cun * 0.025, 0.35, 0.92))) { addHeat(m.p, -16); addOutfitHeat(m.o, -9); add(t, 'face', 1); on(); return `You did it together on Sunday nights, with a bottle. You're very good to your aunt, in the book. You've trouble with your chest. Downtown rang ${him(p)} up specially to ask how the chest was.`; } add(t, 'seen', 3); addHeat(m.p, 5); on(); return `It was going beautifully until March, when the book had you at home in bed with your chest, and the Clarion had you ringside at the fights on page two, in a good tie. They haven't said anything to ${him(p)}. They've asked for the book back.`; } },
      ...(o ? [{ key: 'other', label: `“Put down ${o.name}. They go in and out of places too”`, hint: `Downtown gets a better book than it asked for, about somebody else. ${He(p)}'d be noticed for it. So would you, by your own people, if it got about.`, w: 1, run: () => { addOutfitHeat(o, 12); add(t, 'face', 2); add(t, 'l', 1); whisper(w, 8); on(); return `${He(p)} walked past their club every night for two months with a stone in ${his(p)} shoe, so ${he(p)}'d have a reason to stop. Downtown's delighted. They hadn't even known about the side door. ${He(p)}'s been told ${he(p)}'ll go far, and it isn't said the way they usually say it.`; } }] : []),
      { key: 'true', label: '“Write what you see. I\'ll try to be dull”', hint: `You'll be warmer for it. ${He(p)} won't have to lie to anybody, and ${he(p)}'ll know who let ${him(p)} off.`, w: 1, run: () => { addHeat(m.p, 6); add(t, 'l', 3); add(t, 'clean', 2); add(t, 'face', 1); on(); return `${He(p)} wrote down what ${he(p)} saw. It's mostly you bringing the milk in. ${He(p)} told ${his(p)} mother that nobody had ever said that to ${him(p)} before, not at the academy, not in church, and she told your aunt, and your aunt told you.`; } },
      { key: 'no', label: '“Tell them you\'ve a bad memory”', hint: `They'll put ${him(p)} on nights by the river. ${He(p)}'ll have done it for you.`, w: 1, run: () => { add(t, 'l', 2); add(t, 'face', -2); on(); return `They've given ${him(p)} the coal docks, midnight to eight. ${He(p)} says there's a lot to be said for it. ${He(p)}'s learning the names of the boats. ${His(p)} cough's no better.`; } },
    ],
  };
}

/** Nine places, and four hundred men. */
function shield(c: Ctx, t: Thread, m: Mine, p: Person): Beat {
  const { w } = c, o = rival(c, m), vs = volunteers(w, m, 1), q = vs[0], nOwn = q ? keepCost(w, q) * 2 : 0, nPay = cost(w, 460), alone = lim(0.2 + num(t, 'face') * 0.09 + num(t, 'clean') * 0.03 + p.skills.cunning * 0.01, 0.1, 0.9);
  const made = (how: number) => { p.role = 'detective'; p.standing = Math.max(p.standing, 30); add(t, 'face', how); next(c, t, 'desk', 3.5, 5); };
  return {
    stamp: 'THE NEIGHBOURHOOD', art: 'envelope', me: true, title: num(t, 'tried') ? 'Tenth out of nine' : vary(t, 'ti', ['Nine places and four hundred men', `${p.last} wants a gold one`, 'It has to be a face']),
    text: num(t, 'tried') ? `There's another list. It's nine places again, and the deputy inspector has bought a second boat since the last one. ${p.last} brought a cake this time, and forgot that ${he(p)} was carrying it. Tenth out of nine is a thing that people remember, ${he(p)} says. They call ${him(p)} Ten in the locker room. It still goes by faces. ${He(p)} has been through the wanted posters twice, and the good ones are all dead or in Congress. Then ${he(p)} looked at the wall behind you, the same piece of it.`
      : `They're making detectives on the first of the month. There are nine places, and four hundred men who want them, and a deputy inspector with a list. ${p.last} came in by the back and had the coffee, and talked about the weather, and then the deputy inspector, and then the weather. It goes by faces, ${he(p)} said. A man has to bring one in. It ought to be somebody they've heard of. ${He(p)} looked at the wall behind you while ${he(p)} said it. ${He(p)} wasn't asking, ${he(p)} said. ${He(p)} was only telling you how it went.`,
    opts: [
      ...(o ? [{ key: 'rival', label: `Tell ${him(p)} where to find one of ${o.name}'s`, hint: `The best face is somebody else's. If it's ever traced, it was you who told a policeman.`, w: 1, run: (c2: Ctx) => {
        const x = members(w, o).filter((k) => (k.rank === 'soldier' || k.rank === 'capo') && !isInside(w, k)).sort((a, b) => b.standing - a.standing)[1]; add(t, 'l', 1); whisper(w, 11);
        if (x) { pinch(c2, x, c2.rng.int(120, 300)); paper(w, `Patrolman ${nm(p)}, off duty and on ${his(p)} way to Mass, recognised ${nm(x)} in a barber's chair on ${mainStreet(w, x)} and arrested ${him(x)} with the towel still on.`, [x, p], 3, true, `${cap(o.name)} man taken in barber's chair`, 'law'); }
        made(2); const traced = c2.rng.chance(0.18); if (traced && x) { (o.grudges ??= {})[m.o.id] = (o.grudges[m.o.id] ?? 0) + 24; remember(w, x.id, m.p.id, { kind: 'betrayal', act: 'gave_to_the_police', w: 30 }); }
        return `You told ${him(p)} about a barber's shop, and a chair, and ten past nine on Sundays. ${x ? `${nm(x)} was arrested with the towel on. It made a very good photograph.` : 'There was somebody in it.'} ${p.last} has a gold shield now. ${He(p)} keeps touching it.${traced ? ` The barber has a brother-in-law with ${o.name}, and he's been thinking about who else uses that chair.` : ''}`;
      } }] : []),
      ...(q ? [{ key: 'own', label: `Give ${him(p)} ${nm(q)} (${money(nOwn)} for ${his(q)} people)`, hint: `${He(q)}'d do half a year, and you'd look after everybody. Nobody outside gets hurt, and nobody outside gets angry.`, req: short(w, nOwn), off: !!short(w, nOwn), w: 1, run: (c2: Ctx) => { spend(w, nOwn, `${nm(q)}'s people, while ${he(q)}'s away`); pinch(c2, q, c2.rng.int(140, 200)); remember(w, q.id, m.p.id, { kind: 'debt', act: 'looked_after_inside', w: 11 }); add(t, 'l', 2); made(2); return `${nm(q)} let ${him(p)} chase ${him(q)} for six blocks, because it'd look better, and had to stop twice and wait. ${p.last} has a gold shield now. ${He(p)} goes to see ${q.first} on the island on Sundays, and brings ${him(q)} cigarettes, and neither of them can think of anything to say.`; } }] : []),
      { key: 'pay', label: `Send something to the deputy inspector (${money(nPay)})`, hint: `He has a boat and a list. ${He(p)}'d know how ${he(p)} got it, and so would he.`, req: short(w, nPay), off: !!short(w, nPay), w: 1, run: () => { spend(w, nPay, 'a deputy inspector'); add(t, 'l', 1); add(t, 'clean', -2); add(t, 'seen', 1); made(1); return `The deputy inspector has a new outboard motor, and ${p.last} has a gold shield. ${He(p)} was eighth out of nine. The ninth was somebody's nephew, and there's been talk.`; } },
      { key: 'self', label: '“You\'ll get there without me”', hint: `As ${he(p)} stands, it's ${oddsOf(alone)}. If ${he(p)} does it by ${girlself(p)}, nobody can ever take it off ${him(p)}.`, w: 1, run: (c2) => { add(t, 'clean', 2); if (c2.rng.chance(alone)) { add(t, 'l', 1); made(3); return `${He(p)} got it for a warehouse on the river that ${he(p)}'d been watching on ${his(p)} own time, in the rain, because ${he(p)} couldn't sleep. Fourth out of nine. ${He(p)} came to tell you before ${he(p)} told ${his(p)} mother, and then ${he(p)} asked you not to tell ${his(p)} mother.`; } add(t, 'l', -1); const twice = num(t, 'tried') > 0; t.vars.tried = 1; next(c2, t, 'shield', 1.4, 2); return twice ? `Eleventh. The tenth was somebody's nephew too, and there's a joke about it going round the locker room. ${He(p)} told it to you ${girlself(p)}, and told it well. There'll be another list.` : `Tenth out of nine. ${He(p)} said it was an honour to be mentioned. The ninth was somebody's nephew. There'll be another list, ${he(p)} says, in a year or two.`; } },
    ],
  };
}

/** They are giving him a house of his own. */
function precinct(c: Ctx, t: Thread, m: Mine, p: Person): Beat {
  const { w } = c, s = desk(c, m), old = s && holderOf(w, s), n = years(c, t), since = `${numberWord(n)} years`, away = desks(w).filter((x) => x.id !== s?.id && !x.crusade && placesOn(w, m.o.id, x).length === 0).sort((a, b) => a.id - b.id)[0];
  const seat = (x: NonNullable<typeof s>) => { vacate(c, x, 'rotated'); p.standing = Math.max(p.standing, 50); fillSeat(c, x, 'appointed', true, p); const f = forceOf(w); if (f.gone) delete f.gone[x.id]; const z = preOf(w, x); z.met = true; z.need = 20; touchHolds(); return z; };
  const done = (how: string) => close(c, t, how);
  if (L(t) < 5) return {
    stamp: 'THE NEIGHBOURHOOD', art: 'door', me: true, title: vary(t, 'ti', [`${p.last} comes in by the front`, 'The last time by the back door']),
    text: `It's ${since} since the cake. They're giving ${p.last} a precinct. ${He(p)} came to tell you, and for once ${he(p)} came in by the front, with ${his(p)} hat on. ${He(p)}'s not ungrateful, ${he(p)} said. ${He(p)}'d practised it, you could tell. But ${he(p)}'s got a wife and a pension and two hundred men to look in the eye, and ${he(p)} won't be coming round any more, and ${he(p)}'d take it as a kindness if you never asked ${him(p)} to. Then ${he(p)} stood there and waited to see what you'd do.`.replace('a wife and', p.sex === 'f' ? 'a husband and' : 'a wife and'),
    opts: [
      { key: 'shake', label: 'Shake hands on it', hint: `You'll have a captain somewhere in the city who thinks well of you, and won't say so.`, w: 2, run: () => { const x = away ?? s; if (x) { const z = seat(x); z.shy = w.day + 700; } remember(w, p.id, m.p.id, { kind: 'esteem', act: 'did_business', w: 22 }); done('he has a precinct, and doesn\'t come round'); m.p.rep.honour = Math.min(100, m.p.rep.honour + 5); return `${He(p)} held on to your hand a bit long. ${x ? `It's ${house9(x)} they've given ${him(p)}.` : ''} At Christmas there's an almond cake on your step, and nobody's ever seen who leaves it.`; } },
      { key: 'half', label: '“Half an inch, Captain”', hint: `You remind ${him(p)} what ${he(p)}'s standing on. If it works you've a captain on your own street, who hates you. If it doesn't, ${he(p)}'ll tell it ${girlself(p)}, to the wrong people.`, off: !s || !old, w: 1, run: (c2) => {
        if (s && c2.rng.chance(lim(0.5 + skill(m.p, 'presence') * 0.02 - num(t, 'clean') * 0.06, 0.15, 0.85))) { seat(s); s.kin = undefined; comeToTerms(c2, s, m.o, 0, ['blood'], 26); remember(w, p.id, m.p.id, { kind: 'dread', act: 'squeezed', w: 26 }); done('he has your precinct, and hates you'); return `${He(p)} took ${his(p)} hat off then, and turned it round, and looked inside it. ${House(s)} is ${his(p)} from Monday. The doors of yours won't be touched. ${He(p)}'ll send the sergeant with the messages, ${he(p)} says, so that ${he(p)} won't have to look at you.`; }
        if (s) aimAt(w, s, m.o.id, undefined, 400); addHeat(m.p, 10); addOutfitHeat(m.o, 8); const inv = openCase(c2, 'police', m.o, `what ${nm(p)} told the commissioner`); if (inv) { if (!inv.targets.includes(m.p.id)) inv.targets.unshift(m.p.id); addEvidence(inv, 'witness', m.p.id, 14, w.day, `${nm(p)}, who paid for ${his(p)} own shoes`); if (!inv.knownBy.includes(m.o.id)) inv.knownBy.push(m.o.id); } done('he told it himself'); return `${He(p)} said you were right. ${He(p)} went straight from your door to headquarters and told them about it: the tape, the cake, the dog, all of it. They took ${his(p)} precinct back before ${he(p)}'d seen the office. ${He(p)}'s walking a beat again, in the rain, and they say ${he(p)} whistles. The Department has opened a file.`;
      } },
    ],
  };
  return {
    stamp: 'THE NEIGHBOURHOOD', art: 'ring', me: true, title: vary(t, 'ti', [`Captain ${p.last}`, 'A letter in his pocket for an hour'.replace('his', his(p)), `${cap(since)} since the cake`]),
    text: `${p.last} sat in your kitchen for an hour with a letter in ${his(p)} pocket before ${he(p)}'d show it to you. It's ${since} since the cake. It says Captain. ${He(p)}'d read it so often that it had come apart at the folds. They let a new captain say where ${he(p)}'d like, ${he(p)} said, it's only manners, they don't have to listen. ${He(p)} hadn't said anything yet. ${He(p)} thought ${he(p)}'d ask you. ${His(p)} mother's told the whole street already, and somebody's hung a flag out.`,
    opts: [
      ...(s && old && old.houseId !== m.p.houseId ? [{ key: 'here', label: `“Come home, ${p.first}”`, hint: `${cap(house9(s))}, and everything you've got on it. No price, no rules, and a captain who learned to ride a bicycle on your street. Every other family will know whose ${he(p)} is.`, w: 2, run: () => { seat(s); s.kin = m.o.id; touchHolds(); addSore(w, m.o.id, 6); done('he has your precinct'); note(w, `${cap(house9(s))} is ${p.last}'s, and ${p.last} is yours.`, s.id); return `${He(p)} took the desk on the first of the month. The first thing ${he(p)} did was to have the lamp outside the station house mended, the one you broke when you were nine. The second thing ${he(p)} did was to lose the list of doors.`; } }] : []),
      { key: 'down', label: '“Downtown. Where the files are kept”', hint: 'A captain in the Detective Bureau hears every name that\'s said there. If anybody opens anything on you, you\'ll know that week. For as long as he lasts.'.replace('he lasts', `${he(p)} lasts`), w: 1, run: (c2) => { p.role = 'detective'; p.standing = Math.max(p.standing, 55); (w.player.cool ??= {}).fsaint = w.day + 3400; t.vars.saint = 1; let lost = 0; for (const inv of casesAgainst(w, m.o.id).filter((x) => x.agency === 'police')) { if (!inv.knownBy.includes(m.o.id)) inv.knownBy.push(m.o.id); for (const e of inv.evidence.filter((q) => !e_lost(q)).slice(0, 2)) { e.lost = true; lost++; } } grantFavour(c2, m.p, p, 'large', 'saw him all the way up from half an inch'); done('he is a captain downtown'); return `${He(p)}'s got a desk by the window in the Detective Bureau, with the filing cabinets between ${him(p)} and the door. ${lost ? `The first week ${he(p)} tidied up. ${lost === 1 ? 'A thing' : `${cap(numberWord(lost))} things`} with your people's name on got tidied.` : `There's nothing under your name. ${He(p)} looked twice.`} ${He(p)} says that if there ever is, ${he(p)}'ll bring you a cake.`; } },
      { key: 'free', label: `“You don't owe me anything, ${p.first}”`, hint: `You'd be letting a precinct go. ${He(p)}'d owe you more than one.`, w: 1, run: (c2) => { const x = away ?? s; if (x) seat(x); grantFavour(c2, m.p, p, 'life', 'let him off everything, and meant it'); m.p.rep.honour = Math.min(100, m.p.rep.honour + 8); done('he owes you nothing, and knows what it is worth'); return `${He(p)} said that was the worst thing anybody'd ever said to ${him(p)}, and blew ${his(p)} nose. ${x ? `They've given ${him(p)} ${house9(x)}.` : ''} ${He(p)}'s a good captain. People say ${he(p)}'s straight, and ${he(p)} is. There's one telephone number in the city ${he(p)}'d get out of bed for.`; } },
    ],
  };
}
const e_lost = (e: { lost?: boolean }) => !!e.lost;
const House = (s: Parameters<typeof house9>[0]) => cap(house9(s));

/** Somebody has been counting the hats in the hall. */
function caught(c: Ctx, t: Thread, m: Mine, p: Person): Beat {
  const { w } = c, vs = volunteers(w, m, 1), q = vs[0], cun = skill(m.p, 'cunning');
  return {
    stamp: 'THE LAW', art: 'paper', me: true, title: vary(t, 'ti', ['A photograph taken at Easter', `${p.last} is asked about ${his(p)} dinners`]),
    text: `They've got a photograph of ${rank(p)} ${p.last} at your table at Easter, with a paper hat on, holding somebody's baby. It was taken from a roof. ${He(p)}'s to go before three captains on Friday and explain the hat. ${He(p)} came in by the back, out of habit, and then stood there and laughed, because there wasn't any point in the back any more. ${He(p)} hasn't told ${his(p)} mother. ${He(p)} wanted to know what you thought ${he(p)} ought to say.`,
    opts: [
      { key: 'job', label: `“Say you quit. I've got work for you”`, hint: `The Department loses a policeman, and you get a man who knows how they knock.`, w: 2, run: (c2) => { close(c2, t, 'he came to work for you'); p.traits = p.traits.filter((x) => x !== 'honest'); enlist(c2, m.o, p, m.p); p.role = 'enforcer'; gainTrait(w, p, 'veteran', 'wore the uniform'); const s = desk(c2, m); if (s) { const x = preOf(w, s); if (x.beat === p.id) x.beat = undefined; } return `${He(p)} put the badge on the table in front of the three captains, and the gun, and the whistle. ${He(p)} kept the shoes. ${He(p)}'s been with you since Monday. ${He(p)} knows which stair creaks at ${s ? house9(s) : 'the precinct'} and what the sergeant drinks, and ${he(p)} still can't walk past an open door without trying the handle.`; } },
      ...(q ? [{ key: 'under', label: '(Cunning) “Say you were working on me”', hint: `${He(p)}'d need something to show for it: ${nm(q)}, say, for half a year. If they swallow it, ${he(p)}'s a hero, and nobody will ever ask about the hats again.`, w: 1, run: (c2: Ctx) => { pinch(c2, q, c2.rng.int(150, 230)); remember(w, q.id, m.p.id, { kind: 'debt', act: 'looked_after_inside', w: 8 }); if (c2.rng.chance(lim(0.42 + cun * 0.025, 0.3, 0.9))) { t.vars.seen = 0; add(t, 'face', 4); add(t, 'l', 1); t.next = w.day + 200; t.since = w.day; return `${He(p)} told them ${he(p)}'d been two years getting a seat at that table, and put ${nm(q)} down in front of them, and they stood up and shook ${his(p)} hand. There's to be a medal. ${He(p)}'ll have to come to dinner every week now, ${he(p)} says. They've told ${him(p)} to.`; } close(c2, t, 'they sent him to Tottenville'.replace('him', him(p))); addHeat(m.p, 5); return `They asked ${him(p)} what ${he(p)}'d found out, in two years. ${He(p)} said the lasagne was very good. ${nm(q)}'s doing the half year anyway. ${p.last} is minding a lighthouse off Tottenville that hasn't had a lamp in it since ${yearOf(w.day) - 14}.`; } }] : []),
      { key: 'let', label: '“Tell them you were hungry”', hint: `They'll send ${him(p)} somewhere with gulls. It can't be traced to anything but a dinner.`, w: 1, run: (c2) => { close(c2, t, 'they sent him to Tottenville'.replace('him', him(p))); return `They sent ${him(p)} to Tottenville, where there's a ferry, and a post office, and a man who steals the other man's hens. ${He(p)} writes at Christmas. ${He(p)}'s got quite interested in the hens.`; } },
    ],
  };
}
registerArc(blue);
