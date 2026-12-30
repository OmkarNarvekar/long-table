// An open place among the Button Men or the Bag Men. The small brother of the race for a capo's chair (ladder.ts): the word goes
// round, men put their names up, and a month later the underboss or the consigliere takes one of them. Each of the two
// crews has its own. Losing costs a man nothing, and there is another place along soon enough. The rest of the city fills
// its places the same way without a story about it (pickedMonthly in crews.ts).
import { director } from '../director';
import type { Outfit, Person, Thread, World } from '../types';
import { chron, isAlive, loyalty, remember, skill, type Ctx } from '../world';
import { Cap, first, he, him, his, nm, He } from '../text';
import { raise } from '../events';
import { crewMen, isPicked, PICK_STANDING, pickable, PICKED_NAME, pickedRoom, pickMan, placeField, placeRoom, placeScore, placeWhy } from '../crews';
import { isInside } from '../world';
import { members } from '../outfits';
import { esteem } from '../scenekit';
import { bump, close, go, live, me, num, openThread, per, registerArc, tellAgain, type Arc, type Beat, type TOpt } from './kit';
import { answers, ending, one, put } from './ladder';

/** The title, and what it says. */
type Told = [string, string];
const SEATS = ['underboss', 'consigliere'] as const;
const outfitOf = (w: World, t: Thread): Outfit | undefined => (t.outfit !== undefined ? w.outfits[t.outfit] : undefined);
const crewOf = (t: Thread) => PICKED_NAME[String(t.vars.seat)] ?? PICKED_NAME.underboss;
const button = (t: Thread) => t.vars.seat === 'underboss';
const list = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}` : xs[0] ?? '');

/** Can the player put his own name up for this one? */
const canStand = (w: World, p: Person, o: Outfit) => p.outfitId === o.id && pickable(w, p) && !isPicked(w, p) && !isInside(w, p);
const stands = (c: Ctx, t: Thread) => { const p = me(c), o = outfitOf(c.w, t); return !!p && !!o && num(t, 'in', -1) === p.id && canStand(c.w, p, o); };

/** The men who have put their names up and still could have it. */
function names(w: World, t: Thread): Person[] {
  return [0, 1, 2].map((i) => per(w, num(t, `c${i}`, -1))).filter((q): q is Person => isAlive(q) && q.id !== w.player.charId && q.outfitId === t.outfit && pickable(w, q) && !isPicked(w, q) && !isInside(w, q));
}
/** Everybody in it, best first in the eyes of the man who chooses. The luck was thrown when the place came open, so this reads the same every time. */
function field(c: Ctx, t: Thread): Person[] {
  const { w } = c, k = per(w, t.a);
  if (!k) return [];
  const all = names(w, t).map((q) => ({ q, s: placeScore(w, q, k) + num(t, `l${[0, 1, 2].find((i) => num(t, `c${i}`, -1) === q.id)}`) }));
  const p = me(c);
  if (p && stands(c, t)) all.push({ q: p, s: placeScore(w, p, k) + num(t, 'lp') + num(t, 'marks') });
  return all.sort((a, b) => b.s - a.s || a.q.id - b.q.id).map((x) => x.q);
}

function take(c: Ctx, t: Thread, x: Person) {
  const k = per(c.w, t.a)!;
  pickMan(c.w, x, k);
  x.standing = Math.min(100, x.standing + 2);
  remember(c.w, x.id, k.id, { kind: 'debt', act: 'picked_him', w: 8 });
  if (x.id !== c.w.player.charId) chron(c.w, { kind: 'promotion', text: `${nm(k)} took ${nm(x)} on as ${crewOf(t).one}.`, people: [k.id, x.id], houses: [x.houseId], weight: 1, public: false });
}

const nobody = (c: Ctx, t: Thread, k: Person) => { close(c, t, 'nobody', `${nm(k)} looked the names over and took none of them. The place is still open.`); };

const place: Arc = {
  kind: 'place', noun: 'An open place', cap: 2,
  name: (_c, t) => `A place with ${crewOf(t).all}`,
  line: (c, t) => {
    const { w } = c, k = per(w, t.a), p = me(c), o = outfitOf(w, t);
    if (!k || !p || !o) return '';
    const rs = names(w, t).map(nm);
    const up = rs.length ? `${list(rs)} ${rs.length > 1 ? 'have put their names' : 'has put a name'} up.` : 'Nobody else has put a name up.';
    const you = k.id === p.id ? 'You choose.' : stands(c, t) ? 'So have you.' : canStand(w, p, o) ? 'You have not.' : p.rank === 'soldier' && !isPicked(w, p) && p.standing < PICK_STANDING ? `You would need a standing of ${PICK_STANDING}. Yours is ${Math.round(p.standing)}.` : '';
    return `${k.id === p.id ? 'You have' : `${nm(k)} has`} room for one more. ${rs.length ? up : stands(c, t) ? 'Yours is the only name up.' : up}${rs.length || !stands(c, t) ? ` ${you}` : ''}`.trim();
  },
  mine: (c, t) => me(c)?.outfitId === t.outfit,
  over: (c, t) => {
    const { w } = c, k = per(w, t.a), o = outfitOf(w, t), p = me(c);
    if (!p || p.outfitId !== t.outfit || !o || o.dissolved) return 'gone';
    if (!isAlive(k) || k.outfitId !== o.id || k.rank !== t.vars.seat || isInside(w, k)) return 'withdrawn';
    // when it's yours to give and nobody is asking any more, there is nothing to write to you about. It comes round again when somebody asks
    if (k.id === p.id && t.vars.desk !== t.stage && !names(w, t).length) return 'nobody';
    return placeRoom(w, o, k) < 1 ? 'filled' : undefined;
  },
  // every month, a look at both crews. One place at a time in each
  seed: (c) => {
    const { w, rng } = c;
    const p = me(c), o = p && p.outfitId !== null ? w.outfits[p.outfitId] : undefined;
    if (!p || !isAlive(p) || !o || o.dissolved || w.player.auto) return;
    const cool = (w.player.cool ??= {});
    let asked = !director.room(w);
    for (const seat of SEATS) {
      const k = members(w, o).find((q) => q.rank === seat);
      if (!k || isInside(w, k) || placeRoom(w, o, k) < 1 || live(w, 'place').some((t) => t.vars.seat === seat)) continue;
      const own = k.id === p.id;
      if (own && (cool[`choose:${seat}`] ?? 0) > w.day) continue;
      const f = placeField(w, o, k).slice(0, 3), may = !own && canStand(w, p, o);
      if (!f.length && !may) continue;
      const ask = may && (cool[`place:${seat}`] ?? 0) <= w.day;
      const t = openThread(c, 'place', {
        a: k.id, b: f[0]?.id, c: f[1]?.id, outfit: o.id, stage: ask ? 'open' : 'settle', wait: ask ? [0, 0] : [18, 28], heat: 5,
        vars: { seat, c0: f[0]?.id ?? -1, c1: f[1]?.id ?? -1, c2: f[2]?.id ?? -1, l0: rng.int(-5, 5), l1: rng.int(-5, 5), l2: rng.int(-5, 5), lp: rng.int(-5, 5), in: -1, marks: 0 },
        line: `Word went round that ${own ? 'you have' : `${nm(k)} has`} room for one more among ${PICKED_NAME[seat].all}. ${f.length ? `${list(f.map(nm))} put ${f.length > 1 ? 'their names' : 'a name'} up.` : 'Nobody has said anything yet.'}`,
      });
      // the letter comes the same week. If there is already one on the desk, this one takes its turn next month
      if (ask && !asked) { asked = true; t.next = w.day + 40; tellAgain(w, t); raise(c, 'thread_beat', { th: t.id, st: 'open', a: k.id, b: t.b ?? -1, who: t.c ?? -1, art: 'table', stamp: 'AN OPEN PLACE' }); }
    }
  },
  beat: (c, t): Beat | undefined => {
    const { w } = c;
    const k = per(w, t.a), p = me(c), o = outfitOf(w, t);
    if (!k || !p || !o) return undefined;
    const crew = crewOf(t), rs = names(w, t);
    if (t.stage === 'open' && canStand(w, p, o)) {
      const sk = button(t) ? 'nerve' : 'cunning', n = skill(p, sk);
      const odds = Math.round(Math.max(0.15, Math.min(0.9, 0.55 + (n - 8) * 0.045)) * 100);
      const boss = per(w, p.capo);
      const into = (c2: Ctx) => { t.vars.in = p.id; go(c2, t, 'settle', [18, 28]); };
      const opts: TOpt[] = [
        { key: 'put', label: 'Put your name up', hint: `${Cap(he(k))} chooses in about a month. If it isn't you, nobody will hold it against you.${isAlive(boss) ? ` If it is, you leave ${nm(boss)}'s crew.` : ''}`, w: 2, run: (c2) => { into(c2); return put(w, k, ending(c2, 'place.put', [
          `You said it to {M} in the doorway, in about six words. {He} nodded and asked ${isAlive(per(w, p.mother)) ? 'how your mother was' : 'if it was still raining'}.`,
          'You put your name up. {M} said it over to {self} twice, to hear if there was anything wrong with it.',
          'You told {M} that you\'d like it. "Everybody would like it," {he} said, and wrote you down under somebody else.',
          'It took you all evening to get {M} alone and four seconds to say it. {He} said, "Good," and went back in to {his} cards.'])); } },
        { key: 'show', label: button(t) ? `Go and see a man for ${him(k)} first` : `Carry an envelope for ${him(k)} first`, hint: button(t) ? 'Somebody owes, and has stopped answering his door. Do it well and your name counts for more.' : 'A clerk at City Hall, and a sum that must not be seen being counted. Do it well and your name counts for more.', w: 1,
          facts: { odds, basis: `${Cap(sk)} ${n}`, good: 'your name goes up, and it counts for more', bad: 'your name goes up, and it counts for less' },
          run: (c2) => {
            into(c2);
            const ok = c2.rng.chance(odds / 100); bump(t, 'marks', ok ? 8 : -5);
            return put(w, k, ending(c2, `place.show.${button(t) ? 'n' : 'c'}.${ok ? 'won' : 'lost'}`, button(t) ? ok ? [
              'He opened the door on the chain and saw who it was, and took the chain off himself. {M} had the money by dinner.',
              'You knocked, and said that you had nowhere to be until Thursday. He looked at you, and then at his clock, and fetched it. {M} counted it once.',
              'He was having a tooth out when you found him. You waited, and helped him on with his coat, and he paid on the stairs, as well as he could. {M} asked what he\'d said. You hadn\'t been able to tell.',
            ] : [
              'He went out of the back window in his socks. You stood in his kitchen with the soup still on. {M} had heard about the socks by the time you got back.',
              'He asked you in, and gave you cake, and had a stroke of bad luck to tell you about for each slice. You came away with no money and the recipe. {M} read it, both sides.',
              'You had the right man, and he had a sister with a broom. {M} looked at the straw on your shoulder and brushed it off for you.',
            ] : ok ? [
              'You left your newspaper on the bench and he picked it up. He read the racing page first, which was a nice touch. {M} asked if there had been any trouble, and there hadn\'t.',
              'You both reached for the same hat in the cloakroom, and apologised, and yours was the heavier when he took it. {M} asked what size he was.',
              'You queued at his window with a form, and he stamped it, and the envelope went back under the glass with the form. {M} has the form. It allows {him} to keep a goat.',
            ] : [
              'He opened it on the steps, in front of a school party, and licked his thumb. {M} put {his} hand over {his} eyes when you told {him}.',
              'You gave it to the right desk in the wrong office. They were very pleased, and they\'re having it painted. {M} has asked you to say again which floor.',
              'He sent for you in the corridor, by name, to say that it was twenty short. It wasn\'t. {M} believes you, {he} says, and so does everybody who was in the corridor.',
            ]));
          } },
        ...(rs[0] ? [{ key: 'back', label: `Say a word for ${nm(rs[0])}`, hint: `You stay where you are, and ${first(rs[0])} will know who spoke for ${him(rs[0])}.`, w: 0.5, run: (c2: Ctx) => { t.vars.l0 = num(t, 'l0') + 10; esteem(c2.w, rs[0], p, 'stood_aside', 8); go(c2, t, 'settle', [18, 28]); return put(w, rs[0], ending(c2, 'place.back', [
          `You told ${nm(k)} that {m} was all right. That's most of what anybody ever says about anybody.`,
          `You said a word for {M}. ${nm(k)} asked if {he} had put you up to it. {He} hadn't, and by the evening {he} knew.`,
          '{m} heard about it before you had your coat on. {He} came all the way across the room to shake your hand and couldn\'t think what to say when {he} got there.'])); } }] : []),
        { key: 'out', label: 'Leave it', hint: 'You are happy where you are. You won\'t get a letter about this crew for a year, and you can still put your name up on the Threads page.', w: 1, run: (c2) => { (c2.w.player.cool ??= {})[`place:${t.vars.seat}`] = c2.w.day + 365; go(c2, t, 'settle', [18, 28]); return ending(c2, 'place.out', ['You let it go by. Nobody remarked on it.', 'You said nothing, and looked at the ceiling while the others looked at each other.', 'You like it where you are. You know which stair creaks.']); } },
      ];
      const fond = loyalty(w, k.id, p.id) >= 8 ? ' {He} looked at you when {he} said it.' : '';
      const [title, text] = one<Told>(c, t, button(t) ? 'n' : 'c', button(t) ? [
        [`Room for one more among ${crew.all}`, `{M} said it over cards, without looking up from them. {He} could use another man.${fond} ${Cap(crew.all)} don't collect and they don't stand around on corners. They get sent.`],
        ['The fourth chair', `There's a fourth chair at the back table that nobody has sat in for weeks, and today {M} hung {his} hat on it and said {he} was tired of looking at it.${fond} ${Cap(crew.all)} are the ones who get sent when somebody has stopped listening.`],
        ['{m} is a man short', `{M} sent two out last night to do what takes three, and one of them came back with his hand in a towel. {He}'s a man short, {he} said, to nobody much.${fond} ${Cap(crew.all)} go where a letter has already been.`],
        ['Who isn\'t afraid of dogs?', `"Who here isn't afraid of dogs?" {M} asked the room, and it took the room a minute to see what was being offered.${fond} There's a place among ${crew.all}. They knock once, and people come to the door already sorry.`],
        ['A coat on the hook', `There's a dark coat on the hook behind {M}'s table that used to belong to somebody. It would fit most people. {He} says that it's going spare, and so is the place.${fond} ${Cap(crew.all)} work evenings, and don't explain.`],
      ] : [
        [`Room for one more among ${crew.all}`, `{M} was shelling a walnut. {He} said {he} needed somebody who could carry a thing across town and forget what it weighed.${fond} ${Cap(crew.all)} know which judge has a boat, and who paid for it.`],
        ['{m}\'s knees', `{M} has been doing {his} own errands, and {his} knees are bad. {He} mentioned the knees twice.${fond} ${Cap(crew.all)} take the envelopes round. The people who get them are always very glad to see them.`],
        ['Can you tie a parcel?', `{M} asked whether anybody could tie a parcel so that it looked like nothing, and then sat back to see who looked interested.${fond} There's a place among ${crew.all}. They have lunch with clerks, and leave something under the plate.`],
        ['The other glove', `One of the people that {M} deals with at City Hall has sent back a single glove, which means that he's waiting. There isn't anybody to send.${fond} ${Cap(crew.all)} would know what to put in it. They could do with another pair of hands.`],
        ['A good plain face', `What {he} needs, {M} was saying, is a good plain face: somebody that a doorman would forget.${fond} There were some hurt looks. ${Cap(crew.all)} go in at the front with a briefcase, and there's a place going.`],
      ])!.map((x) => put(w, k, x));
      return {
        stamp: 'AN OPEN PLACE', art: 'table', me: true, title,
        text: `${text} ${rs.length ? `${list(rs.map(nm))} ${rs.length > 1 ? 'have put their names' : 'has put a name'} up already.` : 'Nobody has put a name up yet.'} A place would bring in a fifth more with your name on it, and you could still stand for a chair when one comes open.`,
        opts: answers(t, opts),
      };
    }
    // the player is the one who chooses
    if (k.id === p.id) {
      if (!rs.length) return { stamp: 'AN OPEN PLACE', art: 'table', title: `The place with ${crew.all}`, text: `By the time you got to this, ${k.id === p.id ? 'nobody was asking for it any more' : `${nm(k)} was settling it without you`}.`, opts: [{ key: 'none', label: 'Leave it', run: (c2) => { nobody(c2, t, k); } }] };
      return {
        stamp: 'AN OPEN PLACE', art: 'table', me: true, title: `Who will be ${crew.one}?`,
        text: `${one(c, t, 'choose', [
          `You have room for one more, and ${rs.length > 1 ? `${rs.length === 2 ? 'two' : 'three'} men have` : 'one man has'} asked.`,
          rs.length > 1 ? 'They\'ve been turning up early, all of them, with their shoes done, and you know why.' : 'Somebody has been turning up early with his shoes done, and you know why.',
          `There's a place in the crew, and you can't put it off for ever. ${rs.length > 1 ? 'The names have been left with you.' : 'One name has been left with you.'}`,
          `Your coffee was brought to you ${rs.length > 1 ? `${rs.length === 2 ? 'twice' : 'three times'} this morning, by different people` : 'this morning without your asking for it'}. It's about the place.`,
          `You're a man short. ${rs.length > 1 ? 'Here is what you could have.' : 'Here is who you could have.'}`,
        ])} ${rs.map((q) => `${nm(q)}: ${placeWhy(w, q, k)}.`).join(' ')}`,
        opts: answers(t, [
          ...field(c, t).map((q, i) => ({ key: `take_${q.id}`, label: `Take ${nm(q)}`, hint: `${button(t) ? `Nerve ${skill(q, 'nerve')}` : `Cunning ${skill(q, 'cunning')}`}, discretion ${skill(q, 'discretion')}, standing ${Math.round(q.standing)}.`, w: 3 - i, run: (c2: Ctx) => { take(c2, t, q); close(c2, t, 'filled', `You took ${nm(q)}.`); return put(w, q, ending(c2, 'place.take', [
            'You told {m} to be at the back table on Monday. {He} was there on Sunday, in case.',
            '"You," you said to {M}. {He} looked behind {him} to see who you meant.',
            '{M} has the place. {He} shook your hand, and then the hand of the man who had only come to see about the gas.',
            'You gave it to {M}, who said thank you, and what time, and nothing else. You liked that.'])); } })),
          { key: 'none', label: 'None of them', hint: 'The place stays open. Nobody asks you about it again for six months.', w: 0.5, run: (c2) => { (c2.w.player.cool ??= {})[`choose:${t.vars.seat}`] = c2.w.day + 182; close(c2, t, 'nobody', 'You took none of them.'); return ending(c2, 'place.none', ['You said you\'d think about it. They have all said that to people themselves, and they know what it means.', 'You left the place open. A gap is cheap to run, and it keeps everybody\'s shoes clean.', 'You turned the paper face down and asked what was for lunch.']); } },
        ]),
      };
    }
    // he chooses
    const f = field(c, t), win = f[0];
    if (stands(c, t)) {
      const won = win?.id === p.id;
      if (won) return {
        stamp: 'AN OPEN PLACE', art: 'table', me: true, ...(([title, x]) => ({ title: put(w, k, title), text: `${put(w, k, x)} ${f.length > 1 ? `${list(f.slice(1).map(nm))} had ${f.length > 2 ? 'their names' : 'a name'} up too. ${f.length > 2 ? 'They bought' : `${first(f[1])} bought`} you a drink.` : 'Nobody else had asked.'}` }))(one<Told>(c, t, button(t) ? 'wonn' : 'wonc', button(t) ? [
          ['{m} wants you', '{M} sent a car for you, and there was nobody in it but {him}. "You free Monday?" {he} said.'],
          ['The coat fits', '{M} held a coat up against your shoulders, turned you round by the elbow and said that it would do. "Monday," {he} said.'],
          ['You\'ll be sitting there', '"You\'ll be sitting there," {M} told you, and pointed at the chair with the bad view and the good wall. "From Monday."'],
          ['Four fingers', '{M} came in and counted who was at {his} table, on {his} fingers, and stopped at the last one, and looked at you. "Monday all right?" {he} said.'],
        ] : [
          ['{m} wants you', '{M} gave you an envelope and an address, and that was the whole of the interview.'],
          ['What was I wearing?', '{M} asked what {he} had been wearing the last time you met. You said that you couldn\'t remember. "Good," {he} said. "Monday."'],
          ['A new briefcase', 'There was a briefcase on your chair, not a new one, with a lock that works. {M} looked at you over {his} glasses to see if you\'d open it in front of people. You didn\'t.'],
          ['Lunch, twice a week', '{M} asked if your stomach was good. There are a great many lunches in it, {he} said. You start on Monday, with a man from Permits.'],
        ])!),
        opts: answers(t, [
          { key: 'yes', label: '"Monday is fine."', hint: `You answer to ${nm(k)} now, and to nobody else. A place brings in a fifth more with your name on it.`, w: 3, run: (c2) => { take(c2, t, p); close(c2, t, 'yours', `You are ${crew.one}.`); return ending(c2, `place.yes.${button(t) ? 'n' : 'c'}`, button(t) ? ['By Tuesday men you had known for years were calling you by your last name.', 'On the Monday they sent you to look at a man. You looked at him. He moved to Ohio.', 'You got the chair and the coat, and a list of streets where you don\'t have to pay for fruit.'] : ['You went to four offices that week. Everybody was out, except to you.', 'You had three lunches on the Monday, and by the third you knew what a zoning board was.', 'They gave you a list to learn and a match to burn it with.']); } },
          { key: 'no', label: '"I\'ve thought better of it."', hint: 'It goes to the next man. No harm done.', w: 0.3, run: (c2) => { t.vars.in = -1; const q = f[1]; if (q) { take(c2, t, q); close(c2, t, 'filled', `You thought better of it, and ${nm(q)} got the place.`); } else nobody(c2, t, k); return put(w, k, ending(c2, 'place.no', ['"Sure," {M} said. "It\'s a free country."', '{M} shrugged, and turned the page, and there was another name on it.'])); } },
        ]),
      };
      return {
        stamp: 'AN OPEN PLACE', art: 'table', me: true, ...(([title, x]) => ({ title, text: put(w, k, x) }))(one<Told>(c, t, 'lost', [
          [`It went to ${first(win)}`, `{M} took ${nm(win)}. {He} told you so {self}, which {he} didn't have to. "There'll be another," {he} said, and there generally is.`],
          [`${first(win)} has it`, `You could tell by who was buying. ${nm(win)} has the place, and {M} put a hand on your shoulder on {his} way past and left it there for about a second.`],
          ['It was close', `"It was close," {M} told you. You asked how close. {He} thought about it honestly. It hadn't been all that close. It went to ${nm(win)}.`],
          ['Second on the list', `{M} showed you the list, so that you could see for yourself where you came on it. ${nm(win)} has a ring round ${his(win)} name. Yours is spelled right, at least.`],
          ['A piece of pie', `{M} bought you a piece of pie, and you knew from the pie. It's ${nm(win)} who got the place. The pie was good.`],
        ])!),
        opts: answers(t, [
          { key: 'shake', label: `Buy ${first(win)} a drink`, hint: 'It costs you a drink.', w: 3, run: (c2) => { take(c2, t, win); esteem(c2.w, win, p, 'stood_aside', 4); close(c2, t, 'filled', `The place went to ${nm(win)}.`); return put(w, win, ending(c2, 'place.shake', ['{m} had a rye and then, since you were paying, another one.', 'You bought {M} a drink. {He} told you all about how surprised {he} was.', '{m} said that it should have been you, and you said no, no. You did that three times, and then you both drank up.', 'You raised a glass to {M} and {he} knocked it over, reaching for yours. {He}\'ll have to be steadier than that.'])); } },
          { key: 'ok', label: 'Go home', w: 1, run: (c2) => { take(c2, t, win); close(c2, t, 'filled', `The place went to ${nm(win)}.`); return ending(c2, 'place.home', ['There was soup. You\'d forgotten about it by the weekend.', 'You walked home the long way, and by the bridge you\'d thought of what you ought to have said.', 'You went home and mended the thing that had needed mending.', 'You slept nine hours. They\'d have had you up at four.']); } },
        ]),
      };
    }
    return { stamp: 'AN OPEN PLACE', art: 'table', title: `The place with ${crew.all}`, text: `By the time you got to this, ${k.id === p.id ? 'nobody was asking for it any more' : `${nm(k)} was settling it without you`}.`, opts: [{ key: 'pick', label: 'Leave it', run: (c2) => { if (!win) { nobody(c2, t, k); return; } take(c2, t, win); close(c2, t, 'filled', `${nm(k)} took ${nm(win)}.`); } }] };
  },
  acts: (c, t) => {
    const { w } = c, k = per(w, t.a), p = me(c), o = outfitOf(w, t);
    if (!k || !p || !o || k.id === p.id) return [];
    const inIt = stands(c, t), may = canStand(w, p, o);
    const rs = names(w, t);
    return [
      ...(inIt ? [{ key: 'drop', label: 'Take your name back', hint: 'Nobody will mind.', hours: 0, run: () => { t.vars.in = -1; return `You told ${nm(k)} you were all right where you were.`; } }]
        : !w.pending.some((d) => d.kind === 'thread_beat' && d.ctx.th === t.id) && p.rank === 'soldier' && !isPicked(w, p) ? [{ key: 'put', label: 'Put your name up', hint: `${nm(k)} chooses within the month. Losing costs you nothing.`, hours: 1, off: !may, req: may ? undefined : `You must be made, twenty-three, and have a standing of ${PICK_STANDING}`, run: (c2: Ctx) => { t.vars.in = p.id; if (t.stage === 'open') go(c2, t, 'settle', [18, 28]); return `You told ${nm(k)} you'd like to be thought of. ${Cap(he(k))} said ${he(k)} was thinking of you already, which ${he(k)} says to everybody.`; } }] : []),
      ...(rs.length ? [{ key: 'who', label: 'Ask who else wants it, and why', hint: 'The bartender knows.', hours: 1, run: () => `${rs.map((q) => `${nm(q)}: ${placeWhy(w, q, k)}.`).join(' ')}${inIt && field(c, t).length > 1 ? ` If ${he(k)} chose today it would be ${field(c, t)[0].id === p.id ? 'you' : nm(field(c, t)[0])}.` : ''}` }] : []),
    ];
  },
};
registerArc(place);

/** For the family's chart: how many places are open in this crew, and who has asked. */
export function openPlaces(w: World, o: Outfit, k: Person): { n: number; names: string[]; you: boolean } | undefined {
  const n = Math.max(0, pickedRoom(members(w, o).length) - crewMen(w, k.id).length);
  if (n < 1) return undefined;
  const t = live(w, 'place').find((x) => x.a === k.id);
  return { n, names: t ? names(w, t).map(nm) : [], you: !!t && num(t, 'in', -1) === w.player.charId };
}
