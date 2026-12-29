// What happens in the room, second half: a thin envelope weighed, a child under a table with something to sell, a photograph,
// a dead man's shop shared out before he is buried, a hand held out, a sick man in a passage, an old story told again, an
// aunt with somebody in mind, and what your wife saw while you were talking. As in beats.ts, none of it is made up on the
// spot: the plot the child heard is a plot, and the shop is one the dead man ran.
import type { Person, Room, Scheme, World } from '../types';
import { yearOf } from '../calendar';
import { age, closeKin, feel, getRel, has, hatred, houseMembers, isAlive, P, recompute, remember, type Ctx } from '../world';
import { rankValue } from '../outfits';
import { addHeat } from '../law';
import { raise } from '../events';
import { candidatesFor, elderOf, matchable } from '../matches';
import { promised } from '../unions';
import { heavyGrievances, letStoryRest, performTelling } from '../memory';
import { first, He, he, him, his, memoryLine, nm, theirs } from '../text';
import { luck, WANTS } from '../talk/kit';
import { giversOf, knowsWant, learnWant, placeOf } from '../talk/wants';
import { knowsPlot, learnPlot, learnSecret, toldOf } from '../talk/tells';
import { ease, others } from './beats';
import { above, chance, fair, hostOf, isThere, lim, likes, mv, nerve, presence, put, registerBeats, ROOMS, shiva, sorePair, take, tell, there, turns, word, type BeatDef } from './kit';

const yr = (w: World) => yearOf(w.day);
const cash = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;
export const spent = (w: World, me: Person, n: number, line: string) => { me.wealth -= n; (w.ledger ??= []).push({ day: w.day, line, amount: -n }); };

const thin: BeatDef = {
  k: 'thin', kinds: ['wedding', 'wake', 'feast', 'table'],
  weight: (_w, _me, r) => (r.gave !== undefined && r.gave <= 1 && !r.mine ? 2.6 : 0),
  open: (c, _me, r) => {
    const h = hostOf(c.w, r);
    if (!h) return;
    if (r.gave === 0) {
      tell(r, r.kind === 'wedding' ? `A cousin with a pencil was writing the envelopes down in a school notebook. He looked at your hands. He wrote your name, and he left the line beside it for you to think about.`
        : shiva(c.w, r) ? `${first(h)}'s sister was finding room in the icebox, and she turned round with her arms out for whatever you'd brought. She put them down again.`
        : r.kind === 'wake' ? `There's a brass tray by the book for the envelopes, to help with the expenses. You signed the book. The brother-in-law who was minding the tray watched you put the pen back.`
          : r.kind === 'feast' ? `You were at the front of the line before you knew that it was a line. The man with the pins held one out to you, and you shook his hand.`
            : `Everybody had put something on the piano. ${first(h)} took your coat, and then ${he(h)} took your hat, and then ${he(h)} went on standing there.`);
      return { who: h.id };
    }
    const other = r.kind === 'wedding' ? `A cousin with a pencil was writing the envelopes down in a school notebook, the name and then the number. He wrote yours. Then he looked up and asked you how you spelled it.`
      : shiva(c.w, r) ? `${first(h)}'s sister was finding room in the icebox. She held yours up and asked the kitchen who had sent it. Nobody in the kitchen wanted to say.`
      : r.kind === 'wake' ? `The undertaker's wife was keeping the list. She opened yours with her thumb, and closed it, and wrote down something that didn't take long to write.`
        : r.kind === 'feast' ? `You pinned it on yourself. The man in front of you had pinned on a twenty, and yours went next to it, and the wind got under the pair of them so that everybody could compare.`
          : `${first(h)} opened yours then and there, with the string going round and round ${his(h)} hand. “Very nice,” ${he(h)} said. It was passed down the table. It got to the end quickly.`;
    tell(r, turns(c, `thin:${r.kind}`, [other, r.kind === 'wedding' ? `The envelopes go into a white satin bag, and the bag goes round the neck of an aunt who used to work in a bank. She weighed yours in her hand. She weighed it again, and looked round the room to see who went with it.`
      : shiva(c.w, r) ? `The kitchen table was covered in platters with cards on them. Yours was the sponge cake. It had been put with the other sponge cakes.`
      : r.kind === 'wake' ? `There's a brass tray by the book for the envelopes, to help with the expenses. The brother-in-law who is minding it held yours up to the lamp. It didn't take him long.`
        : r.kind === 'feast' ? `They read the names out as the money is pinned on. They read out yours, and they read out how much, and a man behind you said, “God help him, he must have had a terrible week.”`
          : `The presents are on the piano with the cards showing. Yours is the only one you can see over.`]));
    return { who: h.id };
  },
  answers: (w, me, r, q) => {
    const h = P(w, q.who)!, n = Math.max(1, fair(w, me));
    if (r.gave === 0) return [
      mv('work', r.kind === 'feast' ? 'Get under the poles, and carry the saint' : shiva(w, r) || r.kind === 'table' ? 'Go into the kitchen and do the dishes' : 'Take your coat off, and carry chairs', 'It costs nothing, and you will feel it tomorrow.'),
      mv('say', `Tell ${first(h)} that it has been a thin month`, 'It is a hard thing to say in a good suit.'),
      mv('face', 'Look straight back at them'),
    ];
    return [
      mv('more', shiva(w, r) ? `Send out for something better, and say it was held up (${cash(n)})` : `Find another ${cash(n)}, and say that there were two`, 'It costs more than a fair one would have.', me.wealth < n ? 'You haven\'t got it.' : undefined),
      mv('say', `Tell ${first(h)} that it has been a thin month`, 'It is a hard thing to say in a good suit.'),
      mv('face', 'Look straight back at them'),
    ];
  },
  run: (c, me, r, q, key) => {
    const { w } = c, h = P(w, q.who);
    if (!isAlive(h)) return;
    if (key === 'more') { spent(w, me, fair(w, me), `${r.title}, the second envelope`); r.gave = 2; tell(r, shiva(w, r) ? `It came up the stairs twenty minutes later under a white cloth, with a boy at each end. “It was held up,” you said. “It's always held up,” said ${first(h)}, and looked under the cloth.` : `“There were two,” you said. “They got separated.” ${r.kind === 'wedding' ? 'The aunt had been lied to by better men than you, across a counter. She winked.' : 'It was taken off you without a word, and put on top.'}`); return; }
    if (key === 'work') {
      r.gave = 2; remember(w, h.id, me.id, { kind: 'esteem', act: 'took_his_coat_off', w: 7 });
      tell(r, r.kind === 'feast' ? `You went under the poles with eleven others. The saint came up off the trestles and leaned, and then went round nine blocks on your shoulder. There'll be a mark there until Thursday.`
        : shiva(w, r) ? `You washed up for two hours beside a great-aunt, who dried. She told you who everybody was, and what they'd died of.`
        : r.kind === 'table' ? `You did the dishes beside an aunt who has never let a guest into that kitchen. By the end of it she was letting you do the glasses.`
          : r.kind === 'wake' ? `You carried chairs up from the cellar two at a time. When they were all out, the undertaker's man tried to tip you.`
            : `You carried chairs up from the cellar two at a time until the band came. “Who's that one?” somebody's aunt asked. She was told. “Does ${me.sex === 'm' ? 'he' : 'she'} do stairs?” she asked.`);
      take(r, `${nm(h)} saw you with your sleeves rolled up.`);
      return;
    }
    if (key === 'say') {
      me.rep.honour = lim(me.rep.honour + 1, -100, 100);
      if (has(h, 'generous') || has(h, 'merciful') || likes(w, h, me) >= 12) { r.gave = 2; remember(w, h.id, me.id, { kind: 'bond', act: 'said_it_was_thin', w: 6 }); tell(r, `“You think I count?” said ${first(h)}. ${He(h)} does count. But ${he(h)} had hold of the back of your neck when ${he(h)} said it, and ${he(h)} shook it.`); take(r, `${first(h)} liked it that you said it to ${his(h)} face.`); }
      else { me.standing = lim(me.standing - 1); tell(r, `“It's the thought,” said ${first(h)}, and looked over your shoulder for somebody who'd had a better month.`); }
      return;
    }
    if (r.gave === 0) { tell(r, `You looked straight back at them, and after a while it was somebody else's turn to be looked at.`); return; }
    tell(r, `Somebody has to put a thin one in, and it might as well be a man with a straight back.`.replace('a man with a straight back', me.sex === 'm' ? 'a man with a straight back' : 'a woman with a straight back'));
  },
};

type Heard = { y: Person; kind: 'plot'; s: Scheme } | { y: Person; kind: 'affair'; z: Person; id: number } | { y: Person; kind: 'want' };
/** Something true that a child under a table could have heard tonight. */
function overheard(w: World, me: Person, r: Room): Heard | undefined {
  const xs = there(w, r);
  for (const s of w.schemes) if (!s.done && s.kind !== 'seduce' && s.target === me.id && !knowsPlot(w, s) && xs.some((x) => x.id === s.owner)) return { y: P(w, s.owner)!, kind: 'plot', s };
  for (const y of xs) for (const s of y.secrets) { const z = P(w, s.about); if (s.kind === 'affair' && !s.knownBy.includes(me.id) && s.about !== me.id && isAlive(z)) return { y, kind: 'affair', z, id: s.id }; }
  const y = xs.filter((x) => x.want && x.houseId !== me.houseId && !knowsWant(w, x) && !WANTS[x.want.kind]?.hidden?.(w, x, x.want, me)).sort((a, b) => (b.want!.bad ?? 1) - (a.want!.bad ?? 1) || a.id - b.id)[0];
  return y ? { y, kind: 'want' } : undefined;
}
const child: BeatDef = {
  k: 'child', kinds: ['wedding', 'table', 'feast', 'wake'],
  weight: (w, me, r) => { const t = overheard(w, me, r); return !t ? 0 : t.kind === 'plot' ? 3 : 1.2; },
  open: (c, me, r) => {
    const { w, rng } = c;
    const kids = [...new Set(there(w, r).map((x) => x.houseId))].flatMap((h) => houseMembers(w, h)).filter((k) => age(w, k) >= 6 && age(w, k) <= 11);
    const k = kids.length ? rng.pick(kids) : undefined, girl = k ? k.sex === 'f' : rng.chance(0.5);
    const price = yr(w) < 1946 ? 'a quarter' : yr(w) < 1975 ? 'a dollar' : yr(w) < 2000 ? 'five dollars' : 'twenty dollars';
    const G = girl ? 'girl' : 'boy', she = girl ? 'she' : 'he', her = girl ? 'her' : 'his', old = ['six', 'seven', 'eight', 'nine', 'ten', 'eleven'][k ? age(w, k) - 6 : 1], whose = k ? ` One of the ${k.last}s, ${first(k)}.` : '';
    tell(r, turns(c, 'child', [
      `Something took hold of your ${me.sex === 'm' ? 'trouser leg' : 'hem'}. There was a ${G} of about ${old} under the table with ${r.kind === 'wake' ? 'cake crumbs' : 'icing'} in ${her} eyebrows.${whose} “I know something,” ${she} said. “It's ${price}.”`,
      `“Psst.” It came from in among the coats. There was a ${G} of about ${old} in there with ${her} shoes off, and a plate.${whose} “I've been here since the soup,” ${she} said. “They all come and talk by the coats. It's ${price}.”`,
      `A ${G} of about ${old} got up on the chair across from you, put both elbows on the table and looked at you like a bank.${whose} “People say you pay for things,” ${she} said. “I've got a thing. It's ${price}.”`,
    ]));
    return { ref: girl ? 1 : 0, n: yr(w) < 1975 ? 1 : yr(w) < 2000 ? 5 : 20 };
  },
  answers: (_w, me, _r, q) => { const g = q.ref === 1; return [
    mv('pay', 'Pay up', undefined, me.wealth < (q.n ?? 1) ? 'You haven\'t got it.' : undefined), mv('half', 'Offer half', `Even odds. ${g ? 'She' : 'He'} looks as if ${g ? 'she' : 'he'} has done this before.`), mv('no', `Tell ${g ? 'her' : 'him'} that it isn't nice to listen`),
  ]; },
  run: (c, me, r, q, key) => {
    const { w, rng } = c, g = q.ref === 1, s = g ? 'she' : 'he', S = g ? 'She' : 'He', o = g ? 'her' : 'him';
    if (key === 'no') { tell(r, turns(c, 'child-', [`“It wasn't nice what they said either,” ${s} said, and went off to find somebody who'd appreciate it.`, `“Suit yourself,” ${s} said. “My uncle pays.”`])); return; }
    if (key === 'half' && !rng.chance(0.5)) { const z = there(w, r).find((x) => rankValue(x.rank) >= 3); tell(r, `“No,” ${s} said. A minute later you saw ${o} pulling at ${z ? `${first(z)}'s sleeve` : 'the next sleeve along'}.`); return; }
    if (q.n) spent(w, me, key === 'half' ? Math.max(1, Math.round(q.n / 2)) : q.n, 'to a child under a table');
    const t = overheard(w, me, r);
    if (!t) { tell(r, `“There's no more ham,” ${s} said, and closed ${g ? 'her' : 'his'} hand on the money.`); return; }
    const f = first(t.y);
    if (t.kind === 'plot') {
      learnPlot(w, t.s); toldOf(w, t.y.id);
      tell(r, /murder|kill/.test(t.s.kind) ? `“${f} said your name,” ${s} said, “and then ${he(t.y)} did this.” ${S} drew a thumb across ${g ? 'her' : 'his'} own neck, and went back to see about the cake.` : `“${f} said your name,” ${s} said. “${He(t.y)} said it to a man with big ears. ${He(t.y)} said, ‘Not yet.’”`);
      take(r, `${nm(t.y)} is planning something, and it has your name on it.`);
    } else if (t.kind === 'affair') {
      const sc = t.y.secrets.find((x) => x.id === t.id);
      if (sc) learnSecret(w, sc);
      tell(r, `“${f} and ${nm(t.z)} are in the pantry,” ${s} said, “and they aren't getting anything out of it.”`);
      take(r, `${nm(t.y)} and ${nm(t.z)}. A child of seven told you.`.replace(' of seven', ''));
    } else {
      learnWant(w, t.y); toldOf(w, t.y.id);
      tell(r, `“${f} wants ${WANTS[t.y.want!.kind].what(w, t.y, t.y.want!)},” ${s} said. “${He(t.y)} told the coats.” You gave ${o} the money. ${S} bit it.`);
      take(r, `${nm(t.y)} wants ${WANTS[t.y.want!.kind].what(w, t.y, t.y.want!)}.`);
    }
  },
};

const FLASH = (w: World) => (yr(w) < 1938 ? `The photographer had a box on legs and a cloth over his head, and wanted everybody to keep still for longer than anybody there had ever kept still.`
  : yr(w) < 1978 ? `The photographer had three flashbulbs left and wanted one with all the men in it. He was pulling people about by the sleeve.`
    : `Somebody's nephew had a camera round his neck, and wanted all the big men in one. “Closer,” he kept saying. “You like each other.”`);
/** Who the player could be standing next to when it goes off: the host, the biggest man there, and one nobody has gone near. */
function beside(w: World, me: Person, r: Room): { x: Person; why: 'host' | 'big' | 'alone' }[] {
  const xs = there(w, r), h = hostOf(w, r), out: { x: Person; why: 'host' | 'big' | 'alone' }[] = [];
  if (h && h.id !== me.id) out.push({ x: h, why: 'host' });
  const big = xs.filter((x) => x.id !== h?.id && x.outfitId !== null && rankValue(x.rank) >= 3).sort((a, b) => rankValue(b.rank) - rankValue(a.rank) || b.standing - a.standing)[0];
  if (big) out.push({ x: big, why: 'big' });
  const cold = (x: Person) => xs.filter((y) => y.id !== x.id && hatred(w, y.id, x.id) >= 14).length;
  const alone = xs.filter((x) => x.id !== h?.id && x.id !== big?.id && x.houseId !== me.houseId && cold(x) >= 1).sort((a, b) => cold(b) - cold(a) || a.id - b.id)[0];
  if (alone) out.push({ x: alone, why: 'alone' });
  return out;
}
const photo: BeatDef = {
  k: 'photo', kinds: ['wedding', 'table', 'party'],
  weight: (w, me, r) => (r.turn >= 2 && beside(w, me, r).length >= 2 ? 1.2 : 0),
  open: (c, _me, r) => { const y = yr(c.w); tell(r, turns(c, 'photo', [FLASH(c.w),
    y < 1938 ? `They'd got everybody up against the wall in three rows with the children on the floor. The man under the cloth said that it would be a long one, and that anybody who breathed would come out with two heads.`
      : y < 1978 ? `“The men!” somebody was shouting. “One with just the men!” There was a flash, and that was only to see if it worked. Nobody had got into their places yet.`
        : `Somebody's daughter was standing on a chair with a camera. “Get in,” she said. “All of you, get in. It's only going in a drawer.”`])); return {}; },
  answers: (w, me, r) => [
    ...beside(w, me, r).map(({ x, why }) => mv(`by${x.id}`, `Stand next to ${nm(x)}`, why === 'host' ? `It is ${his(x)} day, and ${he(x)}'ll have it on the piano for thirty years.` : why === 'big' ? (yr(w) >= 1951 ? `Everybody will see whose shoulder it is. So will a man in an office downtown, with a pencil.` : `Everybody will see whose shoulder it is.`) : `Nobody else has moved towards ${him(x)}.`)),
    mv('out', 'Hold somebody\'s hat, and stay out of it'),
  ],
  run: (c, me, r, _q, key) => {
    const { w } = c;
    if (key === 'out') { tell(r, turns(c, 'photo out', [`You held four hats. In the picture there is a gap at the left, and an elbow.`, `You stood behind the photographer. It was the best view anybody had all evening: the whole lot of them in a row, holding their stomachs in.`])); return; }
    const x = P(w, Number(key.slice(2)));
    if (!isAlive(x)) return;
    const t = beside(w, me, r).find((q) => q.x.id === x.id)?.why;
    remember(w, x.id, me.id, { kind: 'bond', act: 'stood_in_the_photograph', w: t === 'alone' ? 13 : 7 });
    if (t !== 'host') for (const y of there(w, r).filter((q) => q.id !== x.id && hatred(w, q.id, x.id) >= 18).slice(0, 2)) { remember(w, y.id, me.id, { kind: 'slight', act: 'stood_in_the_photograph', w: 6, victim: x.id }); take(r, `${first(y)} saw you standing with ${nm(x)}.`); }
    if (yr(w) >= 1951 && t === 'big') { addHeat(me, 4); take(r, `There is a photograph now of you with ${nm(x)}.`); }
    else if (t === 'big') me.standing = lim(me.standing + 1);
    (w.player.photos ??= []).push({ day: w.day, title: r.title, by: x.id, with: there(w, r).filter((q) => q.id !== x.id && rankValue(q.rank) >= 2).slice(0, 5).map((q) => q.id) });
    if (w.player.photos.length > 6) w.player.photos.shift();
    tell(r, turns(c, `photo ${t}`, [t === 'alone' ? `${He(x)} moved up to make room for you, and there were four feet of room already. It came out well. You look like two people waiting for the same train.`
      : t === 'big' ? `${He(x)} took hold of your sleeve and put you where ${he(x)} wanted you. It was second from the middle. People count from the middle.`
        : `They did it twice, because somebody had blinked. In the one they kept, ${first(x)} has a hand on your arm, and neither of you is looking at the camera.`, t === 'alone' ? `${He(x)} looked to see if you had made a mistake. Then the light went off, and you'll both be blinking in it for as long as there's paper.`
      : t === 'big' ? `${He(x)} put a hand on your shoulder just before the flash, without looking round, and people saw ${him(x)} do it.`
        : `${He(x)} was in the middle of saying something, and in the picture ${he(x)} always will be.`]));
  },
};

/** The place the dead man ran, and the two at the back who are settling it. */
function spoils(w: World, r: Room) {
  const v = placeOf(w, r.place), m = P(w, v?.manager), xs = there(w, r).filter((x) => v?.owner !== undefined && x.outfitId === v.owner && !r.about.includes(x.id)).sort((a, b) => rankValue(b.rank) - rankValue(a.rank) || b.standing - a.standing);
  if (!v || isAlive(m) || xs.length < 2) return undefined;
  const a = xs[0], b = xs.slice(1).find((x) => x.want?.kind === 'place') ?? xs.slice(1).find((x) => rankValue(x.rank) < 3) ?? xs[1];
  return a.id === b.id ? undefined : { v, a, b };
}
const share: BeatDef = {
  k: 'share', kinds: ['wake'],
  weight: (w, _me, r) => (spoils(w, r) ? 3 : 0),
  open: (c, _me, r) => {
    const { w } = c, s = spoils(w, r), d = P(w, r.about[0]);
    if (!s || !d) return;
    put(r, s.a.id, 'back'); put(r, s.b.id, 'back');
    tell(r, turns(c, 'share', [`${nm(s.a)} had ${s.v.name} written down on the back of the undertaker's card, with some figures. ${nm(s.b)} was reading it upside down. “We're only talking,” ${first(s.a)} said, when ${he(s.a)} saw you looking.${shiva(w, r) ? '' : ' The biggest wreath in the room had come from the people who worked there.'}`, `At the back of the room ${nm(s.a)} and ${nm(s.b)} were settling who would have ${s.v.name}. They'd got as far as the Thursday deliveries. ${first(d)} ${shiva(w, r) ? 'had been in the ground since the morning after' : `was twenty feet away in ${d.sex === 'm' ? 'a good suit' : 'her good blue dress'}`} and couldn't be asked.`]));
    return { who: s.a.id, other: s.b.id, ref: s.v.id };
  },
  answers: (w, me, r, q) => {
    const a = P(w, q.who)!, b = P(w, q.other)!, h = hostOf(w, r), v = placeOf(w, q.ref), d = P(w, r.about[0]);
    const may = me.outfitId !== null && me.outfitId === v?.owner, p = chance(presence(me) - (above(me, a) ? 0.12 : -0.1) + likes(w, a, me) * 0.004);
    return [
      mv('wait', shiva(w, r) ? 'Say it can keep until the week is up' : `Say it can keep until ${d ? he(d) : 'he'} is in the ground`, `${word(chance(nerve(me) - (above(me, a) ? 0.08 : -0.12)))}.${h ? ` ${first(h)} can hear all of this.` : ''}`),
      ...(h ? [mv('family', `Say that ${first(h)} should have an envelope out of it`, `${word(p)}. Every month, for as long as it's open.`)] : []),
      ...(may ? [mv('me', 'Say you would take it on yourself', `${word(p - 0.1)}. ${first(b)} thinks that it's ${theirs(b)}, and the family will see you ask.`)] : []),
      mv('eat', 'Go down and get something to eat'),
    ];
  },
  run: (c, me, r, q, key) => {
    const { w, rng } = c, a = P(w, q.who), b = P(w, q.other), v = placeOf(w, q.ref), h = hostOf(w, r), d = P(w, r.about[0]);
    if (!isAlive(a) || !isAlive(b) || !v) return;
    const p = chance(presence(me) - (above(me, a) ? 0.12 : -0.1) + likes(w, a, me) * 0.004);
    const gets = (x: Person) => { v.manager = x.id; v.partner = undefined; };
    if (key === 'wait') {
      if (h) remember(w, h.id, me.id, { kind: 'debt', act: 'said_it_could_wait', w: 10 });
      if (rng.chance(chance(nerve(me) - (above(me, a) ? 0.08 : -0.12)))) { tell(r, `“${shiva(w, r) ? `That's ${d ? his(d) : 'his'} chair you're in` : 'He\'s still here'},” you said. That was all. ${first(a)} put ${his(a)} pencil away. ${first(b)} looked at the carpet as if it had been ${his(b)} idea to look at the carpet.`.replace('He\'s still', d?.sex === 'f' ? 'She\'s still' : 'He\'s still')); me.standing = lim(me.standing + 1); }
      else { tell(r, `“So go and keep ${d ? him(d) : 'him'} company,” said ${first(a)}, and turned over the page.`); remember(w, a.id, me.id, { kind: 'slight', act: 'told_me_my_manners', w: 5 }); gets(b); }
      if (h) take(r, `${first(h)} heard you tell them to wait.`);
    } else if (key === 'family' && h) {
      if (rng.chance(p)) { v.pension = h.id; remember(w, h.id, me.id, { kind: 'debt', act: 'spoke_for_the_family', w: 15 }); gets(b); tell(r, `They looked at each other, and then at their shoes. ${first(a)} said of course, of course there'd be something for the family, it had never been in question. ${first(b)} will bring it round on the first of the month. ${He(b)} didn't look at you when ${he(b)} said so.`); take(r, `${first(h)} will have an envelope from ${v.name} every month.`); remember(w, b.id, me.id, { kind: 'slight', act: 'spoke_for_the_family', w: 5 }); }
      else { gets(b); remember(w, h.id, me.id, { kind: 'bond', act: 'spoke_for_the_family', w: 8 }); tell(r, `“The family'll be looked after,” said ${first(a)}. You asked by whom. “By everybody,” said ${first(a)}, and you knew then how much it would be.`); }
    } else if (key === 'me') {
      if (h) remember(w, h.id, me.id, { kind: 'slight', act: 'asked_over_the_coffin', w: 6 });
      if (rng.chance(p - 0.1)) { gets(me); remember(w, b.id, me.id, { kind: 'slight', act: 'took_venue', w: 10 }); tell(r, `${first(a)} looked you over, and looked at ${first(b)}, and wrote something down. “Thursday,” ${he(a)} said. “The truck comes at six.” It's yours. You went and stood by the ${shiva(w, r) ? 'candle' : 'lid'} for a minute, and you didn't know what to tell ${d ? him(d) : 'him'}.`); take(r, `You run ${v.name} now.`); }
      else { gets(b); tell(r, `“It's been thought of,” said ${first(a)}. ${first(b)} was looking at you as you'd look at a hand in your pocket.`); }
    } else if (shiva(w, r)) { gets(b); tell(r, `There was whitefish, and somebody's sponge cake. When you came back it had been settled, and both of them were standing up with the others for the prayers.`); }
    else { gets(b); tell(r, `There were egg sandwiches, and somebody's lemon cake. When you came back up it had been settled, and the three of them were on their knees.`.replace('the three of them', 'both of them')); }
  },
};

const handOut = (w: World, me: Person, r: Room) => there(w, r).filter((x) => { const h = Math.max(hatred(w, x.id, me.id), hatred(w, me.id, x.id)); return h >= 12 && h < 48 && x.id !== r.host && x.houseId !== me.houseId && !has(x, 'vindictive') && !above(me, x); })
  .map((x) => ({ x, v: 1 + Number(has(x, 'forgiving')) + Number(has(x, 'devout')) + Number(has(x, 'humble')) + Number(has(x, 'oldschool')) + Number(r.kind === 'wake') + luck(w, x, 'hand', 200) })).sort((a, b) => b.v - a.v)[0];
const hand: BeatDef = {
  k: 'hand',
  weight: (w, me, r) => { const t = handOut(w, me, r); return t && t.v >= 2 ? 0.9 + t.v * 0.2 : 0; },
  open: (c, me, r) => {
    const { w } = c, x = handOut(w, me, r)?.x;
    if (!x) return;
    put(r, x.id, r.spot);
    const m = [...(getRel(w, x.id, me.id)?.mems ?? []), ...(getRel(w, me.id, x.id)?.mems ?? [])].filter((q) => q.kind === 'wound' || q.kind === 'betrayal' || q.kind === 'humiliation' || q.kind === 'slight').sort((a, b) => b.w - a.w)[0];
    const holder = m && getRel(w, x.id, me.id)?.mems.includes(m) ? x : me;
    const why = m ? memoryLine(w, holder, m, holder.id === me.id) : '';
    tell(r, turns(c, 'hand', [
      `${nm(x)} came across the floor with ${his(x)} hand already out. It's a long floor, and ${he(x)} kept it out the whole way. ${why} “It's ${r.kind === 'wake' ? 'a wake' : r.kind === 'wedding' ? 'a wedding' : 'a holiday'},” ${he(x)} said.`,
      `You turned round with a plate in each hand and ${nm(x)} was standing there. ${He(x)} waited while you found somewhere to put them down. ${why} “I'm not getting any younger,” ${he(x)} said, and put ${his(x)} hand out.`,
    ]));
    return { who: x.id };
  },
  answers: (w, me, _r, q) => { const x = P(w, q.who)!; return [
    mv('take', 'Take it', 'It will weigh less, on both sides.'),
    mv('hold', `Take it, and pull ${him(x)} in, so that everybody sees`, `${word(chance(presence(me)))}. That would be the end of it.`),
    mv('leave', 'Let it hang there', 'The whole room is looking at the hand.'),
  ]; },
  run: (c, me, r, q, key) => {
    const { w, rng } = c, x = P(w, q.who);
    if (!isAlive(x)) return;
    if (key === 'leave') {
      tell(r, turns(c, 'hand-', [`${He(x)} looked at the hand after a while, and turned it over, and put it in ${his(x)} pocket. Somebody near the wall said “Jesus,” quite quietly.`, `You looked at it. Everybody looked at it. ${He(x)} wiped it down the front of ${his(x)} jacket, and nodded, and went to look for ${his(x)} hat.`]));
      remember(w, x.id, me.id, { kind: 'slight', act: 'refused_hand', w: 12 }); others(c, me, r, 'left_him_standing', 3, 2, [x.id]);
      take(r, `${first(x)} held out ${his(x)} hand to you, and you left it there.`); return;
    }
    const full = key === 'hold' && rng.chance(chance(presence(me)));
    ease(w, x, me, full ? 0.4 : 0.65); ease(w, me, x, full ? 0.4 : 0.65);
    remember(w, x.id, me.id, { kind: 'bond', act: 'took_my_hand', w: full ? 10 : 6 }); remember(w, me.id, x.id, { kind: 'esteem', act: 'offered_his_hand', w: full ? 8 : 5 });
    const h = hostOf(w, r); if (h && !r.mine && full) remember(w, h.id, me.id, { kind: 'esteem', act: 'kept_the_peace', w: 5 });
    tell(r, full ? turns(c, 'hand!', [`You took it and pulled ${him(x)} in by it, and you could feel ${him(x)} deciding. Then ${his(x)} other arm came round and hit you on the back, hard, three times. Somebody started clapping, and was told to stop it.`, `You didn't let go of it. You said ${his(x)} name so that they could hear it by the door, and you walked ${him(x)} over to the bottles by the hand, like that, and asked what ${he(x)} was drinking.`])
      : key === 'hold' ? `You pulled. ${He(x)} didn't come. You stood there holding on to each other at arm's length, like two people carrying a bath. But ${he(x)} didn't let go first.`
        : turns(c, 'hand+', [`It was dry, and it shook. “All right,” said ${first(x)}. “All right, then.” Neither of you could think what came next. ${He(x)} said the fish was good.`, `You took it. It went on for longer than it needed to, because neither of you knew who was meant to stop. “How's the family?” said ${first(x)}. ${He(x)} wanted to know, too. You could tell.`]));
    take(r, full ? `It's finished, between you and ${first(x)}, or as near as it gets.` : `You took ${first(x)}'s hand.`);
  },
};

const sick = (w: World, me: Person, r: Room) => there(w, r).find((x) => x.health < 50 && age(w, x) >= 42 && rankValue(x.rank) >= 3 && x.houseId !== me.houseId && w.player.marks?.[`ill${x.id}`] === undefined);
const ill: BeatDef = {
  k: 'ill',
  weight: (w, me, r) => (sick(w, me, r) ? 1.8 : 0),
  open: (c, me, r) => {
    const { w } = c, x = sick(w, me, r);
    if (!x) return;
    (w.player.marks ??= {})[`ill${x.id}`] = w.day; toldOf(w, x.id);
    put(r, x.id, ROOMS[r.kind].door);
    tell(r, turns(c, 'ill', [`${nm(x)} had got as far as the second step and was sitting on it in ${his(x)} good coat. “I'm counting the stairs,” ${he(x)} said. There were eleven. You could hear every breath ${he(x)} took, and you could hear ${him(x)} deciding to take the next one.`, `You went out to the passage for some air, and ${nm(x)} was there already with one hand flat on the wall. ${His(x)} hat was on the floor. ${He(x)} had a handkerchief to ${his(x)} mouth, and when ${he(x)} saw you ${he(x)} folded it, but not before you'd seen the colour of it.`]));
    take(r, `${nm(x)} is ill, and is hiding it.`);
    return { who: x.id };
  },
  answers: (w, me, r, q) => {
    const x = P(w, q.who)!, ears = there(w, r).filter((y) => y.id !== x.id && y.houseId !== x.houseId && y.houseId !== me.houseId && ((y.outfitId !== null && y.outfitId === x.outfitId && rankValue(y.rank) >= 3) || hatred(w, y.id, x.id) >= 18)).slice(0, 3);
    return [
      mv('hat', 'Pick up the hat, and stand where nobody can see past you', 'It takes as long as it takes.'),
      mv('ask', 'Ask how long it has been'),
      ...(ears.length ? [mv('tell', 'Go back in and tell somebody', `There are people who'd like to know it. ${He(x)} may find out who told them.`, undefined, ears.map((y) => mv(String(y.id), nm(y), hatred(w, y.id, x.id) >= 18 ? `Can't stand ${him(x)}.` : `Would sit well in ${his(x)} chair, and thinks so.`)))] : []),
    ];
  },
  run: (c, me, r, q, key, sub) => {
    const { w, rng } = c, x = P(w, q.who);
    if (!isAlive(x)) return;
    if (key === 'hat') { r.left--; r.time[x.id] = (r.time[x.id] ?? 0) + 1; remember(w, x.id, me.id, { kind: 'debt', act: 'picked_up_my_hat', w: 14 }); tell(r, turns(c, 'ill+', [`You stood there with your back to ${him(x)} and talked to nobody about the Series, quite loudly. After four or five minutes a hand came over your shoulder and took the hat. “They'll never do it with that pitching,” said ${first(x)}, and went back in.`, `You told a waiter that there was nothing to see out there but a wall. When you turned round ${first(x)} had ${his(x)} collar straight and ${his(x)} hat on, and was as ${he(x)} always was. “You tell a good lie,” ${he(x)} said.`])); return; }
    if (key === 'ask') {
      if (likes(w, x, me) >= 10 || feel(w, x.id, me.id).trust >= 10) { remember(w, x.id, me.id, { kind: 'bond', act: 'asked_how_long', w: 8 }); tell(r, `“Since Easter,” ${he(x)} said. ${He(x)} looked at the door. “My ${x.sex === 'm' ? 'wife' : 'husband'} thinks it's the cigars. You think it's the cigars, too. All right?”`.replace(/My (wife|husband) thinks/, isAlive(P(w, x.spouse)) ? '$&' : 'My doctor thinks')); }
      else { remember(w, x.id, me.id, { kind: 'slight', act: 'asked_how_long', w: 4 }); tell(r, `“How long has what been?” said ${first(x)}. ${He(x)} picked up the hat ${x.sex === 'm' ? 'himself' : 'herself'}. It took two tries.`); }
      return;
    }
    const y = P(w, Number(sub));
    if (!isAlive(y)) return;
    x.standing = lim(x.standing - 4);
    remember(w, y.id, me.id, { kind: 'debt', act: 'told_me_first', w: 10, victim: x.id });
    tell(r, `${first(y)} didn't say anything. ${He(y)} looked across at ${first(x)}, who was laughing at something with ${his(x)} hand on a chair, and you watched ${him(y)} begin to count.`);
    if (rng.chance(0.35)) { remember(w, x.id, me.id, { kind: 'betrayal', act: 'told_on_me', w: 16 }); take(r, `${first(x)} saw you talking to ${first(y)}, and worked it out.`); } else take(r, `${first(y)} has it from you.`);
  },
};
const His = (p: Person) => (p.sex === 'm' ? 'His' : 'Her');

/** An old wrong an old one is telling the young: his own family's to his own, or a stranger's, and about the player's. */
function oldStory(w: World, me: Person, r: Room): { e: Person; own: boolean; m: ReturnType<typeof heavyGrievances>[number]; s: Person } | undefined {
  for (const e of there(w, r)) {
    if (age(w, e) < 55) continue;
    const own = e.houseId === me.houseId;
    for (const m of heavyGrievances(w, e)) {
      const s = P(w, m.subject);
      if (!s || m.w < 12) continue;
      if (own && s.houseId !== me.houseId && s.id !== me.id) return { e, own, m, s };
      if (!own && s.houseId === me.houseId && s.id !== me.id) return { e, own, m, s };
    }
  }
  return undefined;
}
const old: BeatDef = {
  k: 'old', kinds: ['wedding', 'wake', 'feast', 'table'],
  weight: (w, me, r) => { const t = oldStory(w, me, r); return t ? (t.own ? 1.5 : 1.9) : 0; },
  open: (c, me, r) => {
    const { w } = c, t = oldStory(w, me, r);
    if (!t) return;
    const line = memoryLine(w, t.e, t.m, false);
    tell(r, t.own
      ? turns(c, 'old', [`“And then what?” said the young ones. They knew. ${first(t.e)} made them wait while ${he(t.e)} ${t.e.sex === 'm' ? 'lit a cigar' : 'found her glasses'}, and then ${he(t.e)} told them. ${line} Nobody asked for anything else to eat for some time.`, `${first(t.e)} had the young ones round ${him(t.e)} in a ring, and was telling it again. You could've said it with ${him(t.e)}. ${line} A boy asked what happened to the man after. “Nothing,” said ${first(t.e)}, and looked round the ring at each of them.`.replace('the man after', t.s.sex === 'm' ? 'the man after' : 'the woman after')])
      : turns(c, 'old2', [`You heard your own name, and it was coming from a corner where nobody had seen you. ${nm(t.e)} had ${his(t.e)} back to you and a good audience. ${line} “I don't eat with them,” ${he(t.e)} said. “I'd sooner eat with the dog.”`, `${nm(t.e)} was telling a story to some people on a bench. You'd come in half way through, and it was a good one, and it took you a while to know who was in it. ${line} “And that's a ${t.s.last} for you,” ${he(t.e)} said. “All of them.” ${He(t.e)} hadn't seen you.`]));
    return { who: t.e.id, other: t.s.id, ref: t.m.id, n: t.own ? 1 : 0 };
  },
  answers: (w, me, _r, q) => {
    const e = P(w, q.who)!, s = P(w, q.other)!;
    return q.n ? [
      mv('on', `Let ${him(e)} tell it`, `The young ones will carry it. It will be about the ${s.last}s when you are dead.`),
      mv('stop', `“That's enough of that one, ${first(e)}”`, `The young ones will forget it faster. ${first(e)} won't forget that you said so.`),
      mv('half', 'Tell them the other half of it', 'There is always another half.'),
    ] : [
      mv('hear', 'Stand there until it is finished', 'It is owed that much.'),
      mv('say', 'Say who you are', `${word(chance(nerve(me)))}. It'll go very quiet.`),
      mv('go', 'Go and look at the food'),
    ];
  },
  run: (c, me, r, q, key) => {
    const { w, rng } = c, e = P(w, q.who), s = P(w, q.other);
    if (!isAlive(e) || !s) return;
    if (key === 'on') { performTelling(c, me.houseId, r.kind === 'wake' ? 'wake' : 'wedding'); remember(w, e.id, me.id, { kind: 'bond', act: 'let_me_tell_it', w: 6 }); tell(r, `${He(e)} did the voices. When it was over they had it, the way they have their prayers, with the names in the right order.`); take(r, `The young ones know about the ${s.last}s now.`); return; }
    if (key === 'stop') { letStoryRest(w, me.houseId); remember(w, e.id, me.id, { kind: 'slight', act: 'stopped_the_story', w: 7 }); tell(r, `“They ought to know it,” said ${first(e)}. You said that they were six years old. ${He(e)} said that ${he(e)} had been six.`); take(r, `You stopped ${first(e)} telling the one about the ${s.last}s.`); return; }
    if (key === 'half') {
      for (const y of houseMembers(w, me.houseId)) if (age(w, y) <= 35) { const rel = getRel(w, y.id, s.id); if (rel) { for (const m of rel.mems) if (m.inherited) m.w *= 0.55; recompute(rel); } }
      const m = getRel(w, e.id, s.id)?.mems.find((x) => x.id === q.ref); if (m) { m.w *= 0.9; const rel = getRel(w, e.id, s.id); if (rel) recompute(rel); }
      remember(w, e.id, me.id, { kind: 'slight', act: 'told_the_other_half', w: 4 }); me.rep.honour = lim(me.rep.honour + 1, -100, 100);
      tell(r, `You told them what our side had done first. It took less time to tell, and there were no voices in it. “You weren't there,” said ${first(e)}. You said that neither was ${he(e)}. ${He(e)} thought about that for the rest of the evening.`.replace('what our side', 'what your side')); return;
    }
    if (key === 'hear') { ease(w, e, s, 0.82); remember(w, e.id, me.id, { kind: 'esteem', act: 'heard_it_out', w: 9 }); tell(r, `You stood there with your hat in your hand and had all of it, including the part about the mother. At the end somebody bent down and spoke in ${first(e)}'s ear. ${He(e)} went red to the neck. Then ${he(e)} moved along the bench.`); take(r, `${nm(e)} knows that you heard it, and that you stayed.`); return; }
    if (key === 'say') {
      if (rng.chance(chance(nerve(me)))) { ease(w, e, s, 0.7); ease(w, e, me, 0.8); remember(w, e.id, me.id, { kind: 'esteem', act: 'said_who_i_was', w: 10 }); me.standing = lim(me.standing + 1); tell(r, `“I'm a ${me.last},” you said. The bench was very interested in the floor. ${first(e)} got hold of your chin, and turned your face to the lamp, and looked at it for a good while. “You've got the ears,” ${he(e)} said. “You haven't got the mouth.”`); take(r, `${nm(e)} had a good look at you, and thinks better of the name.`); }
      else { remember(w, e.id, me.id, { kind: 'slight', act: 'said_who_i_was', w: 6 }); tell(r, `“I'm a ${me.last},” you said. It came out louder than you'd meant. “I know what you are,” said ${first(e)}. “I'm telling them what you are.” One by one the bench remembered that it was needed somewhere.`); }
      return;
    }
    tell(r, `The food was very good. You could hear them laughing behind you, and you knew what part they'd got to.`);
  },
};

/** One of the player's who is free, and somebody in the room, or of its families, who would do. */
function pairUp(w: World, me: Person, r: Room): { k: Person; o: Person } | undefined {
  const mine = matchable(w).filter((p) => age(w, p) >= 18 && age(w, p) <= 38 && !promised(w, p.id) && !(p.want?.kind === 'match' && p.id === me.id));
  for (const k of mine) {
    const list = candidatesFor(w, k, 30).filter((o) => !promised(w, o.id) && !((w.player.cool?.[`match:${o.houseId}`] ?? 0) > w.day));
    const o = list.find((q) => isThere(r, q.id)) ?? list.find((q) => there(w, r).some((x) => x.houseId === q.houseId));
    if (o) return { k, o };
  }
  return undefined;
}
const aunt: BeatDef = {
  k: 'aunt', kinds: ['wedding', 'feast', 'table'],
  weight: (w, me, r) => (pairUp(w, me, r) ? 1.3 : 0),
  open: (c, me, r) => {
    const { w } = c, t = pairUp(w, me, r);
    if (!t) return;
    const { k, o } = t, e = elderOf(w, o), kin = closeKin(w, me).find((q) => q.sex === 'f' && age(w, q) >= 45 && isThere(r, q.id));
    put(r, o.id, r.kind === 'feast' ? 'band' : r.kind === 'wedding' ? 'floor' : 'front');
    tell(r, `${turns(c, 'aunt', [
      `${kin ? `${first(kin)} got you by the wrist.` : `A small old woman in black got you by the wrist. She had known your mother, or said so.`} “Don't look now,” she said. “By the lamp. I said don't look.”`,
      `${kin ? first(kin) : 'An old woman you had never seen before'} sat down next to you with a groan and patted your knee. She had a list. It was in her head, but you could see her reading it. “That one,” she said, and pointed with her chin.`,
      `“Are you blind?” said ${kin ? first(kin) : 'a very old woman in black, at your elbow'}. “Over there. Next to the wall, where nobody can see ${him(o)} but me.”`,
    ])} It was ${nm(o)}, ${e.id === o.id ? `${age(w, o)}` : `${first(e)}'s ${o.sex === 'f' ? 'girl' : 'boy'}, ${age(w, o)}`}, with a plate of something and nobody to eat it with. “${k.id === me.id ? 'You' : first(k)} could do worse. ${k.id === me.id ? 'You have done' : `${He(k)}'s done`} worse. ${c.rng.pick([`Good teeth, and ${he(o)} sings.`, `${He(o)} can cook, and ${he(o)} can keep ${his(o)} mouth shut, and you try finding both.`, `There's a cousin who isn't right, but that's the other side.`, `${He(o)} nursed the old man right to the end and never said a word about it. I'm saying it for ${him(o)}.`, `${He(o)}'s got a tongue. You want one with a tongue. The quiet ones are worse.`])}”`);
    return { who: o.id, other: k.id };
  },
  answers: (w, me, r, q) => {
    const o = P(w, q.who)!, k = P(w, q.other)!, own = k.id === me.id;
    const friend = there(w, r).find((x) => x.id !== o.id && x.id !== k.id && x.houseId !== o.houseId && x.houseId !== me.houseId && x.sex !== o.sex && !isAlive(P(w, x.spouse)) && Math.abs(age(w, x) - age(w, o)) <= 12 && age(w, x) >= 19 && likes(w, x, me) >= 0);
    return [
      mv('go', own ? `Go and ask ${him(o)} if ${he(o)} wants company` : `Send ${first(k)} over there`, 'The families will be talking terms by the end of the month.'),
      ...(friend ? [mv(`for${friend.id}`, `Take ${first(friend)} over instead`, `${first(friend)} is by ${friend.sex === 'm' ? 'himself' : 'herself'} too.`)] : []),
      mv('no', own ? 'Say that you are not looking' : `Say that ${first(k)} will find ${his(k)} own`),
    ];
  },
  run: (c, me, r, q, key) => {
    const { w } = c, o = P(w, q.who), k = P(w, q.other);
    if (!isAlive(o) || !isAlive(k)) return;
    if (key === 'go') {
      remember(w, k.id, o.id, { kind: 'bond', act: 'danced_with', w: 9 }); remember(w, o.id, k.id, { kind: 'bond', act: 'danced_with', w: 9 });
      (w.player.cool ??= {})[`match:${o.houseId}`] = w.day + 365;
      raise(c, 'match_offer', { kid: k.id, other: o.id, elder: elderOf(w, o).id, cash: 0 });
      tell(r, k.id === me.id ? `You asked what was on the plate. ${He(o)} said that ${he(o)} had no idea, and that ${he(o)} was afraid to put it down. An hour later you were both still guessing.`
        : `${first(k)} went over there like somebody going to the dentist. The next time you looked they'd put the plate on the floor, and ${he(o)} was laughing with ${his(o)} hand over ${his(o)} mouth.`);
      take(r, `${k.id === me.id ? 'You' : first(k)} and ${nm(o)} got on. There'll be talk about terms.`); return;
    }
    if (key.startsWith('for')) {
      const f = P(w, Number(key.slice(3)));
      if (!isAlive(f)) return;
      remember(w, f.id, o.id, { kind: 'bond', act: 'danced_with', w: 10 }); remember(w, o.id, f.id, { kind: 'bond', act: 'danced_with', w: 10 }); remember(w, f.id, me.id, { kind: 'bond', act: 'took_me_over', w: 9, victim: o.id });
      (w.player.cool ??= {})[`match:${o.houseId}`] = w.day + 300;
      tell(r, turns(c, 'aunt for', [`You said both their names, and left them there. When you looked back neither of them had moved, and they were both talking at once.`, `${first(f)} said afterwards that ${he(f)} had been meaning to go over there all evening. It was a quarter to eleven by then.`, `“This is ${first(f)},” you said. “${He(f)}'s better than ${he(f)} looks.” They both looked at you until you went away.`])); take(r, `${first(f)} won't forget who took ${him(f)} over to ${nm(o)}.`); return;
    }
    (w.player.cool ??= {})[`match:${o.houseId}`] = w.day + 300;
    tell(r, turns(c, 'aunt-', [`“That's what I said,” she told you. “I said I wasn't looking. I've buried three.”`, `“Nobody's looking,” she said. “They're never looking. Then it's a Tuesday, and they're on my stairs, crying.”`]));
  },
};

/** What a wife sees while a man is talking about horses. */
type Saw = { k: 'sore'; y: Person } | { k: 'affair'; y: Person; z: Person; id: number } | { k: 'want'; y: Person } | { k: 'pair'; y: Person; z: Person };
function saw(w: World, me: Person, r: Room): Saw | undefined {
  const xs = there(w, r).filter((x) => x.id !== me.spouse), mark = (k: string) => w.day - (w.player.marks?.[k] ?? -9e9) > 1100;
  const y = xs.filter((x) => hatred(w, x.id, me.id) >= 18 && mark(`eye${x.id}`)).sort((a, b) => hatred(w, b.id, me.id) - hatred(w, a.id, me.id))[0];
  if (y) return { k: 'sore', y };
  for (const x of xs) for (const s of x.secrets) { const z = P(w, s.about); if (s.kind === 'affair' && !s.knownBy.includes(me.id) && s.about !== me.id && isAlive(z)) return { k: 'affair', y: x, z, id: s.id }; }
  const u = xs.filter((x) => x.want && !knowsWant(w, x) && !WANTS[x.want.kind]?.hidden?.(w, x, x.want, me)).sort((a, b) => (b.want!.bad ?? 1) - (a.want!.bad ?? 1) || a.id - b.id)[0];
  if (u) return { k: 'want', y: u };
  const p = sorePair(w, r, 24);
  return p && mark(`eye${p.a.id}`) ? { k: 'pair', y: p.a, z: p.b } : undefined;
}
const noticed: BeatDef = {
  k: 'noticed',
  weight: (w, me, r) => (me.spouse !== undefined && isThere(r, me.spouse) && feel(w, me.spouse, me.id).affection > -10 && saw(w, me, r) ? 1.8 : 0),
  open: (c, me, r) => {
    const { w } = c, s = P(w, me.spouse);
    if (!isAlive(s)) return;
    tell(r, turns(c, 'noticed', [
      `${first(s)} had been standing next to you for some time with ${his(s)} glass held up in front of ${his(s)} mouth. “Drink something,” ${he(s)} said from behind it, “and look at the cake.”`,
      `${first(s)} put ${his(s)} arm through yours and smiled at somebody over your shoulder. “Don't turn round,” ${he(s)} said.`,
      `${first(s)} came and straightened your ${me.sex === 'm' ? 'tie' : 'collar'}, which was straight. “You haven't been watching,” ${he(s)} said. “I have.”`,
    ]));
    return { who: s.id };
  },
  answers: (w, me, r, q) => { const s = P(w, q.who)!; return [
    mv('ask', `Ask what ${he(s)} saw`), ...(r.kind === 'wake' || r.kind === 'table' ? [] : [mv('dance', `Take ${him(s)} round the floor, and ask ${him(s)} then`, `It has been a while. ${He(s)} knows how long.`)]), mv('not', `“Not now, ${first(s)}”`),
  ]; void me; },
  run: (c, me, r, q, key) => {
    const { w } = c, s = P(w, q.who);
    if (!isAlive(s)) return;
    if (key === 'not') { remember(w, s.id, me.id, { kind: 'slight', act: 'not_now', w: 6 }); tell(r, `${He(s)} took ${his(s)} arm out of yours again. “It'll keep,” said ${first(s)}. “I hope it keeps.”`); return; }
    if (key === 'dance') { r.left--; remember(w, s.id, me.id, { kind: 'bond', act: 'danced_with', w: 10 }); remember(w, me.id, s.id, { kind: 'bond', act: 'danced_with', w: 7 }); tell(r, `You went round twice without treading on ${him(s)}. ${He(s)} smelled of the good soap. Then ${he(s)} put ${his(s)} mouth by your ear and told you.`); }
    else remember(w, s.id, me.id, { kind: 'bond', act: 'asked_what_i_saw', w: 6 });
    const t = saw(w, me, r);
    if (!t) { tell(r, `“That lamp,” said ${first(s)}. “It's the same as ours, and they paid half.”`); return; }
    const f = first(t.y), mark = (id: number) => { (w.player.marks ??= {})[`eye${id}`] = w.day; };
    toldOf(w, t.y.id);
    if (t.k === 'sore') {
      const m = getRel(w, t.y.id, me.id)?.mems.filter((x) => x.kind === 'wound' || x.kind === 'betrayal' || x.kind === 'humiliation' || x.kind === 'slight').sort((a, b) => b.w - a.w)[0];
      mark(t.y.id); tell(r, `“${nm(t.y)} hasn't taken ${his(t.y)} eyes off your back for a quarter of an hour. What did you do to ${him(t.y)}?”${m ? ` You had to think. ${memoryLine(w, t.y, m, false)}` : ''}`); take(r, `${nm(t.y)} has it in for you, and ${first(s)} saw it across a room.`);
    } else if (t.k === 'affair') {
      const sc = t.y.secrets.find((x) => x.id === t.id); if (sc) learnSecret(w, sc);
      tell(r, `“${f} and ${nm(t.z)},” ${he(s)} said. You said that they hadn't said a word to each other. “No,” said ${first(s)}. “Not one. All night. Isn't that funny?”`); take(r, `${nm(t.y)} and ${nm(t.z)}. ${first(s)} is sure of it.`);
    } else if (t.k === 'want') {
      learnWant(w, t.y); const g = giversOf(w, t.y, t.y.want!)[0];
      tell(r, `“I had ten minutes with ${f} by the coats. ${He(t.y)} talked about the weather, and all of the weather was ${WANTS[t.y.want!.kind].what(w, t.y, t.y.want!)}.”${g && g.id !== me.id && isThere(r, g.id) ? ` ${He(s)} looked across the room. “And that's who'd have to give it to ${him(t.y)}. ${first(g)}. ${He(t.y)} can't even go near ${him(g)}.”` : ''}`); take(r, `${nm(t.y)} wants ${WANTS[t.y.want!.kind].what(w, t.y, t.y.want!)}.`);
    } else { mark(t.y.id); tell(r, `“Those two aren't speaking. ${f} and ${first(t.z)}. Look where they've put their chairs. You weren't thinking of sitting them together for anything?”`); take(r, `${f} and ${nm(t.z)} aren't speaking.`); }
  },
};

registerBeats([thin, child, photo, share, hand, ill, old, aunt, noticed]);
