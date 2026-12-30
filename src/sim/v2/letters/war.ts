// The letters of a war: who turns out, who is on the other side, who stands on your door, and what it leaves behind. What a war is stopped for
// is live, and is beside the board (warboard.ts).
import { murder } from '../../acts';
import { recordLoss } from '../../ops';
import { loyalty, remember } from '../../world';
import { TIERS } from '../data/tiers';
import { strike } from '../affiliates';
import { boss, era, known, leads, lim, me, members, mine, orgOf, raise, v2 } from '../kit';
import { atTable, crewLeads, push } from '../warboard';
import { SumPart } from '../../directors/parts';
import { asWritten, EVENT, Found, him, letters, Maybe, Money, note, Offer, Order, type Stage, sum, them } from './kit';

const usual = { stamp: 'THE WAR', art: 'car' };
const letter = letters(usual);
const warAt = (s: Stage) => s.w.wars.find((q) => q.id === s.n('war'));
const boardAt = (s: Stage) => v2(s.w).boards.find((q) => q.war === s.n('war'));
/** What he told a captain about his door. The captain knows it the next time. */
const said = (s: Stage, how: 'yes' | 'mix' | 'no') => { (v2(s.w).doors ??= {})[s.n('from')] = { d: s.w.day, war: s.n('war'), how }; };
/** Your own boss. */
const don = () => new Found(({ w }) => boss(w, mine(w)), { stays: true });

// ---- called to another outfit's war
const deal = (s: Stage) => v2(s.w).deals.find((q) => q.gang === mine(s.w)!.id && q.to === s.n('to'));
const turnOut = (s: Stage) => {
  const { w, c } = s, o = mine(w)!, war = warAt(s)!, to = w.outfits[s.n('to')], ag = w.outfits[s.n('against')], d = deal(s);
  if (d) { d.leash = lim(d.leash + 15); d.war = true; }
  known(w, o, 6, 8); push(war, to, orgOf(w, o).hood, 6 * TIERS[orgOf(w, o).tier].weight); (ag.grudges ??= {})[o.id] = (ag.grudges[o.id] ?? 0) + 12;
  for (const p of members(w, o)) if (p.id !== w.player.charId && c.rng.chance(0.15)) p.health = Math.max(20, p.health - 25);
};
const change = (s: Stage) => {
  const { w, c } = s, o = mine(w)!, to = w.outfits[s.n('to')], ag = w.outfits[s.n('against')], d = deal(s);
  v2(w).deals = v2(w).deals.filter((q) => q !== d); strike(c, o, ag, { depth: 'record', leash: 55, war: true }); (to.grudges ??= {})[o.id] = (to.grudges[o.id] ?? 0) + 30;
  new Money('thanks', 1, '{against} said thank you').run(s); known(w, o, 5, -8);
};
const cold = (s: Stage) => { const d = deal(s); if (d) d.leash = lim(d.leash - 12); known(s.w, mine(s.w), 0, -6); };

// ---- somebody on the other side
const LEAD = '{who.full} is [how:an old friend?an old friend|your {how}], and is with the people you are fighting. ';
const top = (s: Stage) => leads(s.w, mine(s.w));
const family = (s: Stage) => !!s.n('blood') && String(s.x.code) !== 'any';
/** What his own people make of it: he is the one who decides, his outfit doesn't touch families, or it does, or it's only a friend. */
const untouched = [(s: Stage) => !top(s), family], theirs = [(s: Stage) => !top(s), (s: Stage) => !family(s) && !!s.n('blood')], pal = [(s: Stage) => !top(s), (s: Stage) => !s.n('blood')];

export const WAR_LETTERS = [
  letter('v2_morning', {
    formula: EVENT, domain: 'war',
    cast: { text: note() },
    title: ['The morning after', 'What came back', 'Coffee, and the news', 'Who is late for breakfast'],
    words: '{text}',
    answers: {
      ok: { say: 'Go and look at the board', ends: [] },
      less: { say: 'Only tell me the big things', does: [(s) => { for (const b of v2(s.w).boards) b.pace = 'big'; }], ends: [] },
    },
  }),
  letter('v2_called', {
    settled: (s) => (!mine(s.w) || !warAt(s) ? {} : undefined),
    formula: asWritten(new Order('to')),
    cast: { to: them(), against: them(), thanks: sum(250) },
    title: ['They are calling in what you owe', '{to} are at war, and so are you', 'You\'re wanted'],
    words: [
      `{to} are at war with {against}, and a man has come to tell you what time to be ready. He has a list with your name on it, and there's a tick already beside it.`,
      `The man from {to} didn't sit down. They're at war with {against}, and he wants you at the garage on Thursday with whoever you've got. He asked how many that was, and wrote down one more than you'd said.`,
      `You pay {to} for their friendship, and this is what it looks like. They're at war with {against}, and there's a car at your kerb, and a boy in it who has been told to wait until you've got your coat.`,
    ],
    auto: 'stall',
    answers: {
      go: { is: 'do', say: 'Turn out with everybody you have', hint: `They'll remember that you came. So will the other side.`, does: [turnOut], ends: ['You went in two cars and a bread van. It was mostly standing about in the dark next to people with guns. They fed you afterwards.', `They put you on a corner beside a man who'd been in the last one, and he told you about it for nine hours. Two shots were fired, a long way off.`, 'You were given a street to hold. Nothing came down it but a dog, and somebody very nearly got the dog.'] },
      stall: { is: 'dodge', say: 'Have a cold', hint: `You'll be a week late, and then another week.`, does: [cold], ends: [`You had a cold. So did everybody else you'd have brought, and so did the man with the van. "There's a lot of it about," their man said, and wrote something down.`, `You sent word that you'd be along. You sent it again on the Monday, in different handwriting.`, `Your best man was getting married, you said. They asked who to. You should have thought of that.`] },
      switch: { is: 'refuse', say: 'Send the same list to the other side', hint: 'They would pay for that. You would have a new friend and an old one.', does: [change], ends: ['They gave you {thanks} and a very firm handshake, and somebody drove you home by a different road.', '{against} were delighted. They gave you {thanks}, and asked you to wait outside while they talked about you.', `It came to {thanks}. They've put you at the front, where they can see you.`] },
    },
  }),
  letter('v2_tie', {
    settled: (s) => (!mine(s.w) ? {} : undefined),
    formula: EVENT,
    cast: { who: him(), boss: don(), how: note() },
    title: '{who} is on the other side',
    words: [
      [top, `${LEAD}Everybody at the table knows it. They have stopped talking about {who.him} when you come in, which you had not asked them to do.`],
      [top, `The list of their men went round your table this morning, and somebody had put a small cross beside {who.full}. {who.He} is [how:an old friend?an old friend of yours|your {how}]. They all waited to see if you'd turn the page.`],
      [top, `{who.full} crossed the road to talk to you on Sunday, and four of your men put their hands in their coats. {who.He} is [how:an old friend?an old friend|your {how}], and {who.he} works for the people that you're fighting. It was about the weather, mostly.`],
      [untouched, `${LEAD}Nobody has asked you to do anything about it, and nobody will. That isn't done here. They go quiet when you walk in instead, and somebody shuts a drawer.`],
      [untouched, `{who.full} is on their list of men, as you're on your own side's. {who.He} is your {how}. {boss.full} took that one name off the board without a word, and has put you on another street.`],
      [theirs, `${LEAD}{boss.full} asked after {who.him} this morning. "You'll see {who.him} before we do," {boss.he} said. It wasn't quite a question.`],
      [theirs, `"I've got family with them myself," said {boss.full}, and {boss.he} hasn't. {who.full} is your {how}, and is on the other side of this. {boss.He} wanted to know if you still eat at {who.his} place.`],
      [pal, `${LEAD}{boss.full} says that you could get close to {who.him}. {boss.He} says that it is a pity, and {boss.he} says it very kindly.`],
      [pal, `There was a photograph of {who.full} on the desk, face up, when {boss.full} sent for you. {who.He} is an old friend, and works for the people you're fighting, and you're in the photograph as well. "You could just have a drink with {who.him}," {boss.he} said.`],
      [pal, `{who.full} still sends you a card every year. {who.He} is with the people that you're fighting now, and {boss.full} has asked, kindly, if you know where the cards are posted.`],
    ],
    auto: 'aside',
    answers: {
      do: {
        if: (s) => !family(s), say: `"I'll see to it."`, hint: `You could reach where nobody else can. You'd have to live with it.`,
        goes: [
          { odds: 0.6, does: [(s) => { const p = s.p('who')!; murder(s.c, s.you, p, { reason: 'the war', war: s.n('war'), place: `in ${p.sex === 'f' ? 'her' : 'his'} own kitchen` }); recordLoss(s.w, s.n('war'), p); s.you.standing = Math.min(100, s.you.standing + 8); }], ends: ['{who.He} put the coffee on when {who.he} saw who it was. You have not been able to drink coffee since.', `{who.He} asked if you'd eaten, and you said that you had. It was in the papers, without your name. They'd got {who.his} age wrong.`] },
          { does: [(s) => remember(s.w, s.p('who')!.id, s.you.id, { kind: 'betrayal', act: 'tried_to_kill', w: 60 })], ends: [`{who.He} looked at your hand in your coat, and then at you. "Go home," {who.he} said. "Go home, and I didn't see you."`, `{who.He} had been expecting somebody, and hadn't expected you. You sat on the stairs together until {who.he} said that you'd better go, because the others would be back at nine.`] },
        ],
      },
      warn: {
        say: 'Send word to stay indoors', hint: 'If it comes out, you warned the other side.',
        does: [(s) => remember(s.w, s.p('who')!.id, s.you.id, { kind: 'debt', act: 'v2_warned_me', w: 35 })],
        goes: [
          { when: [(s) => !!boss(s.w, mine(s.w)) && !top(s)], odds: 0.3, does: [(s) => remember(s.w, boss(s.w, mine(s.w))!.id, s.you.id, { kind: 'betrayal', act: 'v2_warned_them', w: 18 })], ends: [`The message got there. So did somebody else's nephew, who had been behind your boy in the queue.`, `It got there. It also got to {boss.full}, who read it out at the table, and then asked if anybody knew the handwriting.`] },
          { ends: [`{who.He} has stopped sitting by the window. That's all that you will ever hear about it.`, `{who.He} has gone to see some people about a boat. Nobody has asked you anything.`] },
        ],
      },
      bring: {
        say: 'Ask your friend to come over to you', hint: 'It might be yes. It might be a very bad evening.',
        does: [(s) => { s.x.came = loyalty(s.w, s.n('who'), s.you.id) + s.rng.int(-25, 25) > 32 ? 1 : 0; }],
        goes: [
          { when: (s) => !!s.x.came, does: [(s) => { const p = s.p('who')!, o = mine(s.w)!, bd = boardAt(s); p.outfitId = o.id; p.capo = s.you.rank === 'capo' ? s.you.id : o.boss; p.rank = p.rank === 'associate' ? 'associate' : 'soldier'; if (bd) bd.watched = lim(bd.watched + 4); }], ends: ['{who.He} came over on the Sunday, with one suitcase. {who.He} knows where a good many people sleep.', `{who.He} was at your door on Friday night, with a toothbrush and a list of addresses. {who.He} slept for fourteen hours, and then they asked {who.him} about the list.`] },
          { does: [(s) => remember(s.w, s.n('who'), s.you.id, { kind: 'slight', act: 'tried_to_turn', w: 10 })], ends: [`"You come over here," {who.he} said. You both laughed. Then you both stood there.`, `{who.He} let you get to the end of it. Then {who.he} asked what you were being paid, and whistled, and {who.he} meant that it was low.`] },
        ],
      },
      aside: { say: 'Say that you want no part of it', hint: [['people of his own', 'Your people will understand. Some of them will understand too well.'], ['!people of his own', 'Some of them will understand too well.']], does: [(s) => { const b = boss(s.w, mine(s.w)); if (b && !top(s)) remember(s.w, b.id, s.you.id, { kind: 'slight', act: 'v2_stood_out', w: 4 }); }], ends: [
        [top, `You told the table that {who.he} was to be left alone. Somebody wrote it down, and somebody else watched him do it.`],
        [top, `"Nobody touches {who.him}," you said, "and nobody talks to me about {who.him}." It was the quietest that the table has been since this began.`],
        [(s) => !top(s), `They've given you the books to look after until it is over. It's a warm room, and you hate it.`],
        [(s) => !top(s), `You've been put to counting blankets. There are a great many blankets, and people stop talking when they come in for one.`],
        [(s) => !top(s), `They were decent about it. Your coat has been moved to the end of the rack, by itself.`],
      ] },
    },
  }),
  letter('v2_guards', {
    settled: (s) => (!boardAt(s) ? {} : undefined),
    formula: asWritten(new Offer('from')), domain: 'war',
    cast: { from: him(), doing: note(({ w }, so) => ((v2(w).boards.find((q) => q.war === Number(so.war))?.stake[Number(so.from)] ?? 0) > 20 ? 'well' : 'ill')), last: note(({ w }, so) => v2(w).doors?.[Number(so.from)]?.how ?? 'never') },
    title: ['{from.full} is worried about you', 'Four men for your door', 'Somebody ought to be on the stairs', '{from.full} has been counting your doors'],
    words: [
      ['last:never', `{from.full} wants to put four of {from.his} own men on your door, day and night. "If anything happened to you," {from.he} says, and doesn't finish it. [doing:well?{from.He} is doing well out of this war, and people have noticed that the ones who would end it are the ones without guards.|{from.He} looks as if {from.he} means it.] They would know when you sleep, and who comes.`],
      ['last:never', `Before {from.he} rang your bell, {from.full} had walked round the house and found two ways in that you didn't know about. {from.He} would like four of {from.his} men to stand in them. [doing:well?The war has been good to {from.him}, and {from.he} isn't in a hurry to see it stop.|{from.He} has told them to bring their own sandwiches.]`],
      ['last:never', `"Who's on your door?" asks {from.full}, who knows that there's nobody on it. {from.He} has four men in a car downstairs, with blankets. [doing:well?They'd tell {from.him} who comes to see you, and {from.he} is doing very well out of all this.|They've been there since six, and nobody has complained.]`],
      ['last:never', `{from.full} brought you a photograph of your own front door, taken from across the road. Anybody could have taken it, {from.he} says. Four of {from.his} men could see to it that nobody did. [doing:well?It's a good coat that {from.he} is wearing. The war paid for it.|{from.He} had borrowed the camera.]`],
      ['last:never', `Somebody tried your back gate on Sunday night. It was {from.full}, to see if it was locked, and it wasn't. {from.He} wants four men of {from.his} own there from tonight. [doing:well?They'd see everybody who came to talk to you about stopping.|{from.He} has already mended the gate.]`],
      ['last:never', `The others went home after the meeting, and {from.full} stayed in {from.his} chair. {from.He} has picked out four men who don't drink, to be at your door in two shifts. [doing:well?All four of them answer to {from.him}, and so far {from.he} has only gained by this war.|It had taken {from.him} a week to find four.]`],
      ['last:yes', `It's another war, and {from.full} would like to send you the same four men. One of them has asked if he can have the chair by the radiator again.`],
      ['last:yes', `{from.full} had your door the last time, and nobody came through it who shouldn't have. {from.He} thinks that it ought to be {from.his} again. [doing:well?{from.He} did very well out of that war too.|{from.He} has kept your spare key, in case.]`],
      ['last:mix', `The last time you took two of {from.his} men, and two of somebody else's, and the four of them didn't speak for a month. {from.full} is offering you four again, all {from.his} own, and {from.he} says "all" quite slowly.`],
      ['last:no', `You told {from.full} once to look after {from.his} own door. {from.He} has looked after it. There's another war now, and {from.he} is asking again about yours.`],
      ['last:no', `{from.full} says that {from.he} won't ask a third time. When you said no, {from.he} went home and moved {from.his} bed away from the window. There are four men for your door, if you want them.`],
    ],
    auto: 'mix',
    answers: {
      yes: {
        is: 'take', say: 'Have them in', hint: 'Much harder to reach. As long as that is what they want.',
        does: [(s) => { said(s, 'yes'); boardAt(s)!.guards.push({ of: s.you.id, from: s.n('from'), since: s.w.day }); remember(s.w, s.n('from'), s.you.id, { kind: 'esteem', act: 'trusted_me', w: 10 }); }],
        ends: ['There is one on the stairs who hums. By the end of the week you know all of the tunes.', `They've moved in with a card table. By Friday one of them had put up a shelf.`, 'There are four of them on the landing. They stand up whenever you go past, so you have begun to stay in.', 'Nobody gets to you now without being asked his business twice. The boy from the grocer\'s leaves the box at the corner, and runs.', 'The big one sits in the hall all night with a newspaper. In the morning he tells you what was in it.'],
      },
      mix: {
        is: 'take', say: `Two of his, and two of somebody else's`, hint: `Safer, in one way. {from.He}'ll see what you mean by it.`,
        does: [(s) => { said(s, 'mix'); const { w } = s, b = boardAt(s)!, q = s.n('from'); b.guards.push({ of: s.you.id, from: q, since: w.day }); const y = crewLeads(w, mine(w)!).find((z) => z.id !== q && z.rank === 'capo'); if (y) b.guards.push({ of: s.you.id, from: y.id, since: w.day }); remember(w, q, s.you.id, { kind: 'slight', act: 'v2_doubted', w: 3 }); }],
        ends: ['The four of them sit in the hall and watch the door, and each other.', `There are two chairs on each side of the hall. {from.full}'s two won't sit with their backs to the others.`, `{from.full} looked the other two over, and asked where you'd found them. You told {from.him}, and {from.he} did up {from.his} gloves.`, 'It\'s two and two. They take turns to make the coffee, and nobody touches it until the one who made it has.'],
      },
      no: { is: 'refuse', say: '"Look after your own door."', hint: 'It is an insult, if {from.he} meant it.', does: [(s) => { said(s, 'no'); remember(s.w, s.n('from'), s.you.id, { kind: 'slight', act: 'v2_no_guards', w: 9 }); }], ends: [`{from.He} buttoned {from.his} coat all the way up. It's a short walk to the car.`, `"I only asked," {from.he} said, and put {from.his} hat on in the house.`, `{from.He} sent the four of them home. You saw them go past the window one after another, each of them having a look at the lock.`, `{from.He} said that it was a very nice door. {from.He} said it from the other side.`, `{from.He} nodded. On the way out {from.he} tried the handle twice, so that you'd hear it.`] },
    },
  }),
  letter('v2_won', {
    formula: EVENT,
    title: ['You have what you came for', 'That was what it was for', 'It could stop tonight'],
    words: [
      `It's done. The thing this was about is yours, or gone, or in the ground. The men are still out tonight, because nobody has told them to stop. Stopping is harder than you'd think. Somebody always has one more name.`,
      `What was written at the top of the board has a line through it. You'd said yourself that this was about that and nothing else. The men have gone out again all the same, because it's Thursday, and they go out on Thursdays.`,
      `You've got it, and somebody has opened a bottle in the next room. There are eleven of yours out there tonight who haven't heard. It would only take a boy to go round and tell them.`,
    ],
    auto: 'talk',
    answers: {
      talk: { say: 'Ask for a table, tonight', hint: `You are ahead. It's the best time, and it feels like the worst.`, does: [(s) => atTable(s.c, s.n('war'))], ends: ['You sent the old man. He took his good umbrella.', `A boy went across with a note. He came back with a slice of something, and a yes.`, `You sent word by a priest, to be on the safe side. They'd been sitting there with their coats on, hoping that somebody would.`] },
      on: { say: 'A little longer', hint: 'You might get more. You might get a different war.', ends: ['You told them a little longer. Two of them looked at the floor.', `"Another week," you said. Somebody asked what for, and somebody else told him to be quiet.`, 'You let it run. They went out at nine, the same as always. One of them had asked to stay at home.'] },
    },
  }),
  letter('v2_after', {
    settled: (s) => (!mine(s.w) ? {} : undefined),
    formula: EVENT,
    cast: {
      hero: new Maybe(), widows: note(), dead: note(),
      toll: note((_c, so) => (Number(so.widows) > 1 ? 'many' : Number(so.widows) ? 'one' : Number(so.dead) ? 'alone' : 'none')),
      fund: new SumPart(({ w }, so) => era(w, 200) * Math.max(1, Number(so.widows))),
    },
    title: ['What it left behind', 'The first quiet week', 'What it cost'],
    words: [
      `It's over, and you can hear the street again. [toll:one?There is one widow, and she has started counting who comes to the door.] [toll:many?There are {widows} widows, and they have started counting who comes to the door.] [toll:alone?The dead ones had nobody, and that is somebody's fault too.] [toll:none?You lost nobody. People find that suspicious.] [hero?{hero.full} has been sitting in the front of the club with {hero.his} coat open since Tuesday, waiting to be thanked.] And there are eleven boys on the corner who've learnt one trade.`,
      `The shutters are open again, all the way down the street. [toll:one?One house has its blinds down, and there's a woman in it who was married to one of yours.] [toll:many?There are {widows} houses with the blinds down, and your people know which ones without looking.] [toll:alone?The ones who died weren't married, and the landlady wants the rooms cleared.] [toll:none?Not one of yours was killed, and somebody's mother is telling people that it was her candle.] [hero?{hero.full} has had a suit made, with a good deal of room under the left arm.] Eleven boys are still on the corner, counting cars that nobody has asked them to count.`,
      `Somebody has swept up the glass, and there's a queue at the barber's. [toll:one?There was one funeral, and she looked at you across it.] [toll:many?There were {widows} women at the front of the church in one month, and none of them has asked you for anything yet.] [toll:alone?Nobody came forward for the ones who died, so your people carried them.] [toll:none?Everybody came home. They keep counting, to be sure.] [hero?{hero.full} has stopped paying for {hero.his} own drinks, and hasn't said who should.] There are eleven boys who ran messages all through it, and they'd like to know what happens now.`,
      `Nobody slept, the first quiet night. [toll:one?One man's coat is still on the hook at the club, and his wife has asked who has it.] [toll:many?There are {widows} widows, and the baker won't take money from any of them.] [toll:alone?The men who died lived in rented rooms. It all went into a few boxes.] [toll:none?You didn't lose a man, and the priest has asked if you'd like to say something about that.] [hero?{hero.full} has told it in three different bars, and is waiting for you to ask.] Eleven of the young ones still walk in the middle of the road.`,
    ],
    auto: (s) => (s.n('widows') > 0 ? 'widows' : 'boys'),
    answers: {
      widows: { if: (s) => s.n('widows') > 0, say: 'See to the widows: {fund}', hint: 'It is what a family that lasts does. The men will hear.', does: [(s) => { const { w, c } = s, o = mine(w)!; o.cash -= s.n('fund'); known(w, o, 1, 8); for (const p of members(w, o)) if (p.id !== s.you.id && c.rng.chance(0.5)) remember(w, p.id, s.you.id, { kind: 'esteem', act: 'v2_widows', w: 6 }); }], ends: [`You went yourself, with your hat in your hand. One of them wouldn't let you in, so you left it with the neighbour.`, `It was done through the priest, who said from the pulpit that he had no idea where it came from. He looked at everybody but you.`, `You took it round after dark. At one door a child opened it, and you couldn't think what to say, so you asked how school was.`, `There was a tin on the bar without a name on it, and you put the first of it in, where everybody could see. It has all been sent round.`] },
      hero: { if: (s) => s.n('hero') >= 0, say: 'Give the hero what {hero.he} is waiting for', hint: `He'll want more next time. So will everybody watching.`, does: [(s) => { const { w } = s, h = w.people[s.n('hero')]; h.standing = Math.min(100, h.standing + 14); h.wealth += era(w, 400); mine(w)!.cash -= era(w, 400); remember(w, h.id, me(w).id, { kind: 'debt', act: 'v2_hero', w: 22 }); }], ends: ['{hero.full} got an envelope and a table by the window. {hero.He} has told the story twice already, and there was one more man in it the second time.', `You shook {hero.full} by the hand in front of everybody, and left something in it. {hero.He} had a look on the stairs, and came back up to do it again.`, `{hero.full} has the envelope, and a nickname. Nobody will tell you what the nickname is.`, `You gave it to {hero.him} at the bar, with the whole room looking on. By ten o'clock two other men had remembered something brave that they'd done.`] },
      boys: { say: 'Find work for the boys', hint: 'Dull work. It keeps the next one from starting.', does: [(s) => { for (const h of mine(s.w)!.turf) v2(s.w).temp[h] = lim((v2(s.w).temp[h] ?? 0) - 18); }], ends: [`They are loading fruit at five in the morning, all eleven, and they hate you. It's the best thing that you have done all year.`, `Nine of them are sweeping a warehouse. The other two were sacked from it, and are sweeping another.`, `They've been put to painting the fence round the lumber yard. It's a long fence, and the foreman has been told that there's another one after it.`] },
      no: { say: 'Go back to business', hint: 'Everybody notices that, too.', does: [(s) => known(s.w, mine(s.w), 0, -6)], ends: ['You were at your desk by nine. Somebody had left a pair of small shoes on it, and nobody would say who.', `By Monday it was all envelopes again. One of them had come back, with a black ribbon round it and the money still inside.`, `You asked for the week's figures. They'd ruled a line through the column where somebody's name used to be, and added it up without him.`] },
    },
  }),
];
