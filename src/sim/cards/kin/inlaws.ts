// What comes of a marriage across two houses: they ask for something, there is a war, one of the two is buried, somebody is killed.
import { raise } from '../../events';
import { ReasonPart, sayPerson, SumPart, dollars } from '../../directors/parts';
import { canGive } from './kit';
import type { Person, Union } from '../../types';
import { age, chron, isAlive, loyalty, P, remember, skill } from '../../world';
import { cap, comeHome, endUnion, era, liveUnions, mySide, ours, outfitOfHouse, pocket, putOut, speaker, theirHouse, unionsOf, wear } from '../../unions';
import { first, He, nm } from '../../text';
import { Bond, Owes, Slight } from '../results';
import { Plea } from '../formula';
import { addWords } from '../say';
import type { Stage, When } from '../stage';
import { given, Gone, Named, Short } from './kit';

const FAMILY = 'THE FAMILY';
const GONE = 'By the time you answered there was nothing left to answer.';
/** The marriage, while it is still one. */
const union = (s: Stage): Union | undefined => liveUnions(s.w).find((u) => u.id === s.n('union') && mySide(s.w, u));
/** The same, for the words: it may have just ended. */
const once = (s: Stage): Union => unionsOf(s.w).find((u) => u.id === s.n('union'))!;
const theirName = (s: Stage) => s.w.houses[theirHouse(s.w, once(s))].name;
const myOutfit = (s: Stage) => (s.you.outfitId !== null ? s.w.outfits[s.you.outfitId] : undefined);
const theirOutfit = (s: Stage, u: Union) => outfitOfHouse(s.w, theirHouse(s.w, u));
const theirSpeaker = (s: Stage) => speaker(s.w, theirHouse(s.w, once(s)));
const self = (s: Stage) => { const u = union(s); return !u || ours(s.w, u).id === s.you.id; };
const notSelf: When = (s) => !self(s);
const isSelf: When = (s) => self(s);
const live: When = (s) => !!union(s);
const dead: When = (s) => !union(s);
const ended = { when: (s: Stage) => !union(s), ends: GONE };
const nothing = { when: (s: Stage) => !union(s), ends: '' };

// ---------------------------------------------------------------- they ask

const foeOf = (s: Stage) => {
  const u = once(s), war = s.w.wars.find((y) => y.id === s.n('war')), o = theirOutfit(s, u);
  return war && o ? s.w.outfits[war.a === o.id ? war.b : war.a] : undefined;
};
const sent = (s: Stage) => {
  // the marriage may have ended while the letter lay on the table
  const u = union(s); if (!u) return undefined;
  const war = s.w.wars.find((y) => y.id === s.n('war') && !y.ended), o = theirOutfit(s, u), own = myOutfit(s);
  return !war || !o || !own || (war.a !== o.id && war.b !== o.id) ? undefined : { u, war, o, own };
};
const men: When = 'what:men';
const coin: When = '!what:men';
addWords({
  knFoe: (s) => foeOf(s)!.name,
  knEnemy: (s) => cap(foeOf(s)?.name ?? 'somebody'),
});
/** Money across the table, to him who is family. */
const lend = (k: 'yes' | 'half') => (s: Stage) => {
  const { w, you: p } = s, u = union(s)!, t = s.p('from')!, n = s.n('cost'), full = k === 'yes';
  const paid = Math.min(Math.max(0, p.wealth), k === 'half' && s.x.what !== 'men' ? Math.round(n / 2) : n);
  pocket(w, paid, `for ${nm(t)}, who is family`); t.wealth += paid;
  wear(w, u, full ? 14 : 4, full ? 'You helped when they were short.' : 'You helped, some.');
};
const gaveUp = { when: (s: Stage) => !union(s) || !isAlive(s.p('from') as Person), ends: GONE };
const BOX = `{from.full} came to the house, not the club, and brought something for [a child? the children|the house] in a box with holes in it.`;

const asks = new Short('kin_asks', {
  stamp: FAMILY, art: 'door', waits: 30, formula: new Plea('from'),
  cast: { union: given(), from: new Named(), what: new ReasonPart(['money', 'men']), war: given(), cost: new SumPart(() => 0) },
  title: `{from.full}, who is family`,
  words: [
    [[men, (s) => !!foeOf(s)], `${BOX} It took {from.him} an hour to say it. They're losing men to {knFoe}. {from.He} wants a few of yours to stand where they can be seen. "I wouldn't ask," {from.he} says, "but who do I ask?"`],
    [(s) => !(s.x.what === 'men' && foeOf(s)), `${BOX} {from.He}'s short. {from.He} told you why, and then {from.he} told you a different why. It's {cost}, and {from.he} hasn't looked at you since {from.he} said it. The box is moving.`],
  ],
  answers: {
    yes: {
      is: 'help',
      say: [[men, `“They'll be there tonight”`], [coin, `“Don't insult me with a paper” ({cost})`]],
      hint: [[[men, 'an outfit'], 'It helps them in their war. The other side will hold it against your outfit.'], [coin, 'You will not see it again. They will remember it.']],
      goes: [
        gaveUp,
        { when: [men, (s) => !sent(s)], ends: `[men who answer to him? By the time your men got there it was over. {from.full} fed them anyway.|By the time anybody got there it was over. {from.full} fed whoever came anyway.]` },
        {
          when: men,
          does: [
            (s) => {
              const { u, war, o, own } = sent(s)!, side = war.a === o.id ? 1 : -1, foe = s.w.outfits[side === 1 ? war.b : war.a];
              for (const f of war.fronts ?? []) if (f.ended === undefined) f.push = (f.push ?? 0) + side * 20;
              (foe.grudges ??= {})[own.id] = (foe.grudges[own.id] ?? 0) + 18;
              wear(s.w, u, 18, 'You sent them men when they needed men.');
            },
            new Owes('from', 'kin_came', 18),
          ],
          ends: `They stood on the corner outside {from.full}'s for three weeks with their hands in their coats. {knEnemy} drove past twice, slowly, and wrote down whose they were.`,
        },
        { does: [lend('yes'), new Owes('from', 'kin_came', 14)], ends: `{from.full} put it away without counting it, and then you heard {from.him} counting it in the car.` },
      ],
    },
    half: {
      is: 'half',
      say: [[men, `“Not men. But take this” ({cost})`], [coin, `“I can do half” ({cost/2})`]],
      hint: [[men, 'It is something, and nobody shoots at you for it.'], [coin, 'It gets you both out of the room.']],
      goes: [gaveUp, { does: [lend('half'), new Owes('from', 'kin_came', 6)], ends: `{from.full} thanked you twice, once for each half, you suppose.` }],
    },
    no: {
      is: 'refuse', say: `“I can't”`, hint: 'They asked family, and family said no.',
      goes: [gaveUp, { does: [(s) => wear(s.w, union(s)!, -14, 'They asked for help, and you said no.'), new Slight('from', 'kin_refused', 9)], ends: `{from.full} said of course, of course, and finished the coffee. {from.He} left the box. It's a rabbit. It's already eaten part of a chair.` }],
    },
  },
  auto: (s) => (s.you.wealth > s.n('cost') * 5 ? 'yes' : 'no'),
}, { yes: (s) => (s.x.what === 'men' ? 0 : s.n('cost')), half: (s) => (s.x.what === 'men' ? s.n('cost') : s.n('cost') / 2) });

// ---------------------------------------------------------------- a war across it

addWords({
  /** Ours in the marriage, whoever that one is married to, and the name of the other house. */
  knUs: (s, form) => sayPerson(s.c, ours(s.w, once(s)), form),
  knMate: (s) => { const us = ours(s.w, once(s)); return first(P(s.w, us.spouse) ?? us); },
  knThem: theirName,
});
const warOn = (s: Stage) => { const w = s.w.wars.find((y) => y.id === s.n('war')); return w && !w.ended ? w : undefined; };
const backdoor = (s: Stage) => wear(s.w, union(s)!, 3);
const SUNDAY = [
  { when: isSelf, does: [backdoor], ends: `Sunday came. Nobody mentioned it. The bread went round, and everybody listened to everybody else chew.` },
  { does: [backdoor], ends: `Sunday came. {knUs} came too, and nobody mentioned it. The bread went round, and everybody listened to everybody else chew.` },
];

const atWar = new Short('kin_war', {
  stamp: FAMILY, art: 'telephone', waits: null, auto: 'stay',
  cast: { union: given(), war: given() },
  title: [[[live, isSelf], 'Your in-laws'], [[live, notSelf], `{knUs}'s in-laws`], [dead, 'The in-laws']],
  words: [
    [dead, 'The marriage was over before the war was.'],
    [[live, isSelf], `There's a war on with the {knThem}s' people, and you're married to one of them. {knMate} heard it from the milkman.`],
    [[live, notSelf], `There's a war on with the {knThem}s' people, and {knUs} is married to one of them. {knUs.He} telephoned. There was a long time when all you could hear was a tap running, and then {knUs.he} asked whether {knUs.he} was supposed to come to dinner on Sunday.`],
  ],
  answers: {
    word: {
      say: 'Send word through the family', hint: 'A back door to the other side. Better the more the marriage is worth.',
      goes: [
        ended,
        { when: (s) => !!warOn(s), odds: (s) => 1 - (0.1 + (union(s)!.hold / 100) * 0.6), does: [(s) => wear(s.w, union(s)!, -4, 'Word was sent across, and nothing came back.')], ends: 'The message went in with a dish of peppers. The dish came back clean, and there was nothing in it.' },
        {
          when: (s) => !!warOn(s) && s.you.rank === 'boss',
          does: [(s) => cool(s), (s) => raise(s.c, 'sitdown', { war: warOn(s)!.id })],
          ends: 'The message went in with a dish of peppers. The dish came back with a cake on it, and under the cake was the name of a restaurant.',
        },
        { when: (s) => !!warOn(s), does: [(s) => cool(s)], ends: 'The message went in with a dish of peppers. The dish came back with a cake on it, and the word is that both sides have cooled a little.' },
        ...SUNDAY,
      ],
    },
    home: {
      if: (s) => !!union(s) && !self(s) && isAlive(ours(s.w, union(s)!)),
      say: 'Bring {knUs} home', hint: 'Safe, and the marriage is as good as over.',
      goes: [ended, {
        does: [(s) => {
          const u = union(s)!, us = ours(s.w, u);
          comeHome(s.c, u); wear(s.w, u, -30, `${first(us)} was taken home.`);
          remember(s.w, us.id, s.you.id, { kind: loyalty(s.w, us.id, s.you.id) > 0 ? 'bond' : 'wound', act: 'brought_home', w: 10 });
        }],
        ends: 'You sent a car. {knUs} came out with two cases and a birdcage, and nobody on the step said goodbye to anybody but the bird.',
      }],
    },
    stay: { say: '“It has nothing to do with this”', hint: 'You leave it alone, and hope they do.', goes: [ended, ...SUNDAY] },
  },
});
/** Both sides think a little less of it. */
function cool(s: Stage) {
  const war = warOn(s)!;
  for (const o of [s.w.outfits[war.a], s.w.outfits[war.b]]) { const z = s.w.outfits[o.id === war.a ? war.b : war.a]; if (o.grudges?.[z.id]) o.grudges[z.id] *= 0.7; }
}

// ---------------------------------------------------------------- after the funeral

const meLeft: When = (s) => !!union(s) && s.n('left') === s.you.id;
const isOurs = (s: Stage) => { const u = union(s); return !!u && s.n('left') === ours(s.w, u).id; };
const oursLeft: When = (s) => s.n('left') !== s.you.id && isOurs(s);
const theirLeft: When = (s) => !!union(s) && s.n('left') !== s.you.id && !isOurs(s);
const mass = (s: Stage) => era(s.w, 300);
const killerOf = (s: Stage) => { const d = s.p('dead')!; return d.cause === 'murder' ? P(s.w, d.killer) : undefined; };
addWords({ knMass: (s) => dollars(mass(s)) });
const spend = (s: Stage) => {
  const { w, you: p } = s, u = union(s)!, l = s.p('left')!, paid = Math.min(mass(s), Math.max(0, p.wealth));
  pocket(w, paid, `for ${nm(l)}, after the funeral`);
  if (l.id !== p.id) { l.wealth += paid; remember(w, l.id, p.id, { kind: 'debt', act: 'kin_came', w: 12 }); }
  wear(w, u, 10, `You looked after ${l.id === p.id ? 'the Masses' : first(l)}.`);
};
const cut = (s: Stage) => {
  const { w, you: p } = s, u = union(s)!, l = s.p('left')!, sp = speaker(w, theirHouse(w, u));
  if (sp) remember(w, sp.id, p.id, { kind: 'slight', act: 'kin_refused', w: 10 });
  if (l.id === p.id) endUnion(w, u, 'You let it end at the cemetery.'); else wear(w, u, -25, `Nothing was done for ${first(l)}.`);
};

const widow = new Short('kin_widow', {
  stamp: FAMILY, art: 'church', waits: null, auto: 'stay',
  cast: {
    union: given(), left: new Named(), dead: new Gone(),
    little: new ReasonPart({ yes: (c, x) => !!c.w.people[Number(x.left)]?.children.some((id) => isAlive(c.w.people[id]) && age(c.w, c.w.people[id]) < 14) }, true),
  },
  title: `{left}, after the funeral`,
  words: [
    [dead, '{dead.full} is buried.'],
    [meLeft, `{dead}'s people came back to the house after the cemetery and sat in {dead.his} chair in turns. The {knThem}s want to know whether they still have a son-in-law, or a daughter-in-law, or whatever it is you are to them now.`],
    [oursLeft, `{dead.full} is in the ground, and {left} is in {dead.his} family's kitchen being told by six women how to grieve. The {knThem}s say {left.he} can stay. They haven't said as what. It was your house {left.he} wrote to.`],
    [theirLeft, `{dead.full} is in the ground. {left} is a {knThem} by birth, and {left.his} people have come to ask, with their hats on, what your house means to do for {left.him}.`],
  ],
  answers: {
    ok: { if: dead, say: '“God rest {dead.him}”', ends: '' },
    home: {
      if: oursLeft, say: [['little', 'Bring {left.him} home, and the little ones'], ['!little', 'Bring {left.him} home']], hint: 'It is your house again. Less holds the two of you together.',
      goes: [nothing, {
        does: [(s) => { const u = union(s)!, l = s.p('left')!; comeHome(s.c, u); wear(s.w, u, -12, `${first(l)} came home.`); }, new Bond('left', 'brought_home', 14)],
        ends: '{left} has {left.his} old room back, with the same wallpaper. {left.He} looked at it and laughed for the first time in a month, and then had to sit down on the stairs.',
      }],
    },
    pay: {
      if: live,
      say: [[meLeft, 'Pay for the Masses ({knMass})'], [theirLeft, 'See that {left.he} wants for nothing ({knMass})'], [oursLeft, 'Send {knMass}, and let {left.him} stay']],
      hint: [[meLeft, 'You are still family.'], [theirLeft, 'The marriage is still worth something to them.'], [oursLeft, 'Both families have a reason to go on being civil.']],
      goes: [nothing, { does: [spend], ends: 'The money went over in a missal. The {knThem}s returned the missal.' }],
    },
    answer: {
      if: (s) => { const k = killerOf(s); return s.holds(oursLeft) && isAlive(k) && k.outfitId !== null && k.outfitId !== s.you.outfitId && !!myOutfit(s); },
      say: '“Whoever did this did it to my house”', hint: 'Your outfit takes up their quarrel. They will not forget it.',
      goes: [
        nothing,
        {
          when: (s) => { const by = P(s.w, s.p('dead')!.killer); return !!by && !!myOutfit(s) && by.outfitId !== null; },
          does: [(s) => { const by = P(s.w, s.p('dead')!.killer)!, o = myOutfit(s)!; (o.grudges ??= {})[by.outfitId!] = (o.grudges[by.outfitId!] ?? 0) + 20; wear(s.w, union(s)!, 20, `You took up ${first(s.p('dead'))}'s quarrel as your own.`); }],
          ends: 'You said it at the graveside, where the {knThem}s could hear, and where somebody was bound to repeat it. Somebody has.',
        },
        { ends: GONE },
      ],
    },
    stay: {
      if: (s) => s.holds(meLeft) || s.holds(oursLeft),
      say: [[meLeft, '“Come on Sundays, the same as always”'], [oursLeft, 'Leave it where it is']],
      hint: [[meLeft, 'It holds, a little.'], [oursLeft, 'They said {left.he} could stay.']],
      goes: [nothing, { does: [(s) => wear(s.w, union(s)!, 3)], ends: `Nothing was moved, and nobody was sent for. {dead}'s coat is still on the hook.` }],
    },
    cut: {
      if: (s) => s.holds(meLeft) || s.holds(theirLeft),
      say: [[meLeft, '“We were family. We were.”'], [theirLeft, `“We buried {dead.him}. That's what we mean to do”`]],
      hint: [[meLeft, 'It ends here.'], [theirLeft, 'They will not forget who said it.']],
      goes: [nothing, { does: [cut], ends: 'They put their hats straight and went down the steps one at a time.' }],
    },
  },
}, { pay: mass });

// ---------------------------------------------------------------- blood across it

const did: When = 'side:did';
const lostOne: When = '!side:did';
const blood = (s: Stage) => era(s.w, 700);
const byMe: When = (s) => s.n('by') === s.you.id;
const notByMe: When = (s) => s.n('by') !== s.you.id;
/** Somebody of the dead man's house, besides the player. */
const kinOfDead = (s: Stage) => Object.values(s.w.people).filter((q) => q.houseId === s.p('dead')!.houseId && q.id !== s.you.id && isAlive(q) && age(s.w, q) >= 14).slice(0, 8);
addWords({
  knBlood: (s) => dollars(blood(s)),
  knSpeaker: (s, form) => sayPerson(s.c, theirSpeaker(s)!, form),
  knPaid: (s) => String(s.x.paid ?? ''),
  knFirstKin: (s) => String(s.x.kin ?? first(kinOfDead(s)[0])),
});
const theyAre = (s: Stage) => ({ u: union(s)!, sp: speaker(s.w, theirHouse(s.w, union(s)!)), o: myOutfit(s), them: theirOutfit(s, union(s)!) });
const canPutOut = (s: Stage) => canGive(s.c, s.p('by')!);
const payThem = (s: Stage) => {
  const { u, sp, o, them } = theyAre(s), d = s.p('dead')!, paid = Math.min(blood(s), Math.max(0, s.you.wealth));
  pocket(s.w, paid, `to the ${s.w.houses[theirHouse(s.w, u)].name}s, for ${nm(d)}`); if (sp) sp.wealth += paid; wear(s.w, u, 24, `You came with money for ${first(d)}.`);
  if (o && them && o !== them && them.grudges?.[o.id]) them.grudges[o.id] *= 0.7;
};
const putByOut = (s: Stage) => {
  const { w, c, you: p } = s, { u, o, them } = theyAre(s), by = s.p('by')!, d = s.p('dead')!;
  putOut(c, by);
  remember(w, by.id, p.id, { kind: 'betrayal', act: 'given_up', w: 40 });
  if (o) for (const id in w.people) { const q = w.people[id]; if (q.outfitId === o.id && isAlive(q) && q.id !== p.id && loyalty(w, q.id, by.id) > 25) remember(w, q.id, p.id, { kind: 'slight', act: 'gave_up_friend', w: 9 }); }
  if (o && them && o !== them && them.grudges?.[o.id]) them.grudges[o.id] *= 0.45;
  wear(w, u, 38, `You put ${first(by)} out for it.`);
  chron(w, { kind: 'kin_blood', text: `${nm(by)} was told not to come to the club any more. It was for ${nm(d)}, and for the sake of a marriage. ${He(by)} had left a hat there, and a boy was sent out with it.`, people: [by.id, p.id], houses: [p.houseId], weight: 2, public: true });
};
const standBy = (s: Stage) => {
  const by = s.p('by')!, u = union(s)!;
  wear(s.w, u, -30, `You stood by ${by.id === s.you.id ? 'what you did' : first(by)}.`);
  if (by.id !== s.you.id) remember(s.w, by.id, s.you.id, { kind: 'debt', act: 'stood_by', w: 16 });
};
const STOOD = `You said it once, and the {knThem}s heard it by supper. The christening they'd asked you to is going to be a small one now, they say.`;
const askBlood = (s: Stage) => {
  const { u, sp } = theyAre(s);
  wear(s.w, u, -8, 'You asked for blood money and were not given it.');
  if (sp) remember(s.w, s.you.id, sp.id, { kind: 'slight', act: 'kin_refused', w: 10 });
};
const REFUSED = `They said how sorry they were. They said it several ways. Nobody mentioned the money until you did, and after that nobody mentioned anything.`;
const takeBlood = (s: Stage) => {
  const { u, o, them } = theyAre(s), sp = theyAre(s).sp!, d = s.p('dead')!;
  const paid = Math.round(Math.min(blood(s), Math.max(era(s.w, 50), sp.wealth * 0.4)) / 10) * 10;
  sp.wealth -= paid; pocket(s.w, -paid, `from the ${s.w.houses[theirHouse(s.w, u)].name}s, for ${nm(d)}`); wear(s.w, u, 14, `They paid for ${first(d)}.`);
  if (o && them && o !== them && o.grudges?.[them.id]) o.grudges[them.id] *= 0.6;
  s.x.paid = dollars(paid);
};
const letLie = (s: Stage) => {
  const d = s.p('dead')!, kin = kinOfDead(s);
  s.x.kin = first(kin[0]);
  wear(s.w, union(s)!, 18, `${first(d)} was let lie.`);
  for (const q of kin) remember(s.w, q.id, s.you.id, { kind: 'slight', act: 'let_it_go', w: 10 });
};
const AT = [[isSelf, `{knMate} hasn't come out of the bedroom.`], [notSelf, '{knUs} is in the middle of it, with a ring on.']] as const;
const DID = `{dead.full} is dead, and it's being put down to`;

/** Whether there is anybody to speak for them, and whether it is somebody other than the one who did it. */
const hasSpeaker = (other: boolean) => new ReasonPart({ yes: (c, x) => { const u = unionsOf(c.w).find((q) => q.id === Number(x.union)), t = u && speaker(c.w, theirHouse(c.w, u)); return !!t && (!other || t.id !== Number(x.by)); } }, true);

const inBlood = new Short('kin_blood', {
  stamp: FAMILY, art: 'church', waits: null,
  cast: { union: given(), dead: new Gone(), by: new Gone(), side: new ReasonPart(['did', 'lost']), said: hasSpeaker(false), other: hasSpeaker(true) },
  title: [[did, 'Blood in the family'], [lostOne, 'They killed one of ours']],
  words: [
    [dead, '{dead.full} is dead, and whatever was between the two houses is dead with {dead.him}.'],
    ...AT.flatMap(([when, at]) => ([byMe, notByMe] as const).map((me) => [[live, did, when, me], `${DID} ${me === byMe ? 'you' : '{by.full}'}. The {knThem}s are your family by marriage. ${at} [said? {knSpeaker.full} hasn't said anything to anybody. {knSpeaker.He} has taken your picture off the piano.|They have taken your picture off the piano.]`] as const)),
    ...AT.map(([when, at]) => [[live, lostOne, when], `{dead.full} is dead, and it's being put down to {by.full}, on the {knThem}s' side. They danced at your table. ${at} [other? {knSpeaker.full} has sent to say {knSpeaker.he} knew nothing about it. The wreath came first, though. It came very early.|Nobody has sent so much as a card.]`] as const),
  ],
  answers: {
    ok: { if: dead, say: 'Let the dead be buried', ends: '' },
    pay: {
      if: live,
      say: [[did, 'Go yourself, with {knBlood}'], [lostOne, 'Make them pay for it']],
      hint: [[did, 'Blood money. It buys time, and sometimes it buys more.'], [lostOne, 'It leans on what the marriage is worth to them, and on you.']],
      goes: [
        nothing,
        { when: did, does: [payThem], ends: `You went alone. They let you stand in the hall for an hour first. Somebody's grandmother took the envelope, and weighed it in her hand, and asked if you'd eaten.` },
        { when: (s) => !theyAre(s).sp, does: [askBlood], ends: REFUSED },
        { odds: (s) => 1 - (0.2 + (union(s)!.hold / 100) * 0.4 + skill(s.you, 'presence') * 0.02), does: [askBlood], ends: REFUSED },
        { does: [takeBlood], ends: `{knSpeaker.full} brought {knPaid} and put it in front of {dead}'s people, not in front of you, which was right. Nobody touched it till {knSpeaker.he} had gone.` },
      ],
    },
    give: {
      if: [live, did, (s) => canPutOut(s) && s.n('by') !== s.you.id],
      say: 'Put {by.full} out', hint: '{by.He} is finished with you, and they will see {by.him} walking about with nobody behind {by.him}. Your own men will see it too.',
      goes: [
        nothing,
        { when: canPutOut, does: [putByOut], ends: `You told {by.him} in the car, so {by.he}'d have a ride home. The {knThem}s put your picture back on the piano, at the end, by the metronome.` },
        { does: [standBy], ends: STOOD },
      ],
    },
    stand: {
      if: [live, did],
      say: [[byMe, '“{dead.He} had it coming”'], [notByMe, '“{by} is mine”']], hint: 'The marriage will not bear much more of this.',
      goes: [nothing, { does: [standBy], ends: STOOD }],
    },
    cut: {
      if: [live, lostOne],
      say: [[isSelf, '“There is no family there any more”'], [notSelf, `Bring {knUs} home. It's finished`]],
      hint: [['an outfit', 'The marriage is over, and your outfit has a new account to settle.'], ['!an outfit', 'The marriage is over.']],
      goes: [nothing, {
        does: [(s) => {
          const { u, o, them } = theyAre(s);
          if (ours(s.w, u).id !== s.you.id && isAlive(ours(s.w, u))) comeHome(s.c, u);
          endUnion(s.w, u, `It ended over ${first(s.p('dead'))}.`);
          if (o && them && o !== them) (o.grudges ??= {})[them.id] = (o.grudges[them.id] ?? 0) + 25;
        }],
        ends: 'The wedding presents went back in a truck. Somebody had kept a list.',
      }],
    },
    bury: {
      if: [live, lostOne],
      say: '“For the sake of the children”', hint: [['people of his own', 'It holds the houses together. Your own people will remember that you let it go.'], ['!people of his own', 'It holds the houses together.']],
      goes: [
        nothing,
        { when: (s) => kinOfDead(s).length > 0, does: [letLie], ends: `You said it was finished, and it's finished. {knFirstKin} got up from the table and went and stood in the yard.` },
        { does: [letLie], ends: `You said it was finished, and it's finished. Nobody argued.` },
      ],
    },
  },
  auto: (s) => (s.x.side === 'did' ? 'stand' : 'pay'),
}, { pay: (s) => (s.x.side === 'did' ? blood(s) : 0) });
export const INLAW_LETTERS = [asks, atWar, widow, inBlood];
