// The man who came back. The telegram had the wrong name on it. By the time that he walks up the street with a stick, he has had a funeral,
// his wife has married again (or she's about to), and his money has been shared out. If the player did right by his house, he comes to the
// player first, and so do the other two. They'll all abide by whatever he says, and there's no answer that lets three of them sleep.
import { Bond, Esteem, Learns, Marker, Name, Owes, Slight, Standing, Wound, Written } from '../../../cards/results';
import '../../../cards/family/card';
import type { Stage, When } from '../../../cards/stage';
import { PersonPart } from '../../../directors/parts';
import { die, wedding } from '../../../life';
import { bumpGen, feel, kinWord } from '../../../world';
import { marry } from '../../../gen';
import { age, isAlive, P } from '../../../world';
import { me, mine, type World } from '../../kit';
import { by, comesBack, notIn, part, single, stranger, sum } from '../cast';
import { Deed, Marks, said, Story, Then } from '../kit';
import { Talk } from '../results';

const near = (w: World, id: number) => { const p = w.people[id], you = me(w); return kinWord(w, you, p) ? 12 : p.outfitId !== null && p.outfitId === mine(w)?.id ? 8 : p.hood === you.hood ? 4 : 1; };
const wed = (s: Stage) => { const a = s.p('lost'), b = s.p('mate'); return !!a && !!b && b.spouse === s.p('suitor')?.id && b.spouse !== undefined; };
/** Home again, with a stick, and nobody's husband on paper. */
const back = (s: Stage) => { const p = s.p('lost'); if (!p) return; comesBack(s.w, p); p.health = Math.min(p.health || 50, 55); if (!p.traits.includes('veteran')) p.traits.push('veteran'); if (!wed(s)) { const q = s.p('mate'); if (isAlive(q)) marry(s.c, p, q); } bumpGen(s.w); };
const undo = (s: Stage) => { const a = s.p('lost'), b = s.p('mate'), x = s.p('suitor'); if (!isAlive(a) || !isAlive(b)) return; part(s.w, b, x); marry(s.c, a, b); bumpGen(s.w); };
const free_ = (s: Stage) => { const a = s.p('lost'), b = s.p('mate'), x = s.p('suitor'); part(s.w, a, b); if (isAlive(b) && isAlive(x) && b.spouse !== x.id) wedding(s.c, x.sex === 'm' ? x : b, x.sex === 'm' ? b : x); };
/** Who she'd choose. She has known one of them for longer, and the other one was there. */
const wants = (s: Stage) => { const a = s.p('lost'), b = s.p('mate'), x = s.p('suitor'); return a && b && x ? feel(s.w, b.id, a.id).affection + 12 >= feel(s.w, b.id, x.id).affection + (s.holds(said('telegram:house')) ? 0 : 10) : true; };

/** How it's told, years later. The first of them that's so. */
const TOLD: readonly (readonly [When, string])[] = [
  [said('first:his'), '{lost.name} came home from the war after the telegram had said that {lost.he} was dead, and {you} sent {mate.name} home with {lost.him}.'],
  [said('first:theirs'), '{lost.name} came home from the war after the telegram had said that {lost.he} was dead, and {you} gave {lost.him} back everything that {lost.he}\'d had, except {mate.first}, who\'d found somebody else.'],
  [[said('first:ask'), 'to:lost'], '{lost.name} came home from the war after the telegram had said that {lost.he} was dead, and it was {you} who thought of asking {mate.name} what {mate.he} wanted, and {mate.he} gave {lost.him} {mate.his} arm.'],
  [said('first:ask'), '{lost.name} came home from the war after the telegram had said that {lost.he} was dead, and it was {you} who thought of asking {mate.first}, who\'d found somebody else, what {mate.he} wanted, and {mate.he} said that {mate.he}\'d buried {lost.him} once already.'],
  [said('first:no'), '{lost.name} came home from the war after the telegram had said that {lost.he} was dead, and {mate.first} had found somebody else, and all three of them asked {you} what to do, and were told to ask {clergy.mate}.'],
  [said('last:sorry'), '{lost.name} came back from the war to ask {you} why {mate.name} had been sent home with a telegram and nothing else, and was told that it should have been more.'],
  [said('last:war'), '{lost.name} came back from the war to ask {you} why {mate.name} had been sent home with a telegram and nothing else, and was told that there\'d been nine that morning.'],
  [[said('last:proud'), 'sat:yes'], '{lost.name} came back from the war to ask {you} why {mate.name} had been sent home with a telegram and nothing else, and had to be helped into a chair, laughing.'],
  [said('last:proud'), '{lost.name} came back from the war to ask {you} why {mate.name} had been sent home with a telegram and nothing else, and left a mark on the table with a stick.'],
  [said('alone:tell'), '{lost.name} came home from the war after the telegram had said that {lost.he} was dead, and wanted to know about the funeral, and {you} said that the ham was excellent.'],
  [said('alone:work'), '{lost.name} came home from the war and found other people living in {lost.his} house, and {you} gave {lost.him} something to do.'],
];

export const RETURNED = new Story('v2_returned', {
  name: 'The man who came back', about: 'A telegram comes to the wrong house. It begins while somebody is away at the war.',
  years: [1942, 1946], rests: 60, first: 'telegram',
  cast: {
    lost: new PersonPart({ anywhere: true, age: [19, 50], also: (p, { w }) => p.away?.why === 'the war' && isAlive(P(w, p.spouse)) && P(w, p.spouse)!.id !== me(w).id, better: (p, { w }) => near(w, p.id) }),
    mate: new PersonPart({ age: [17, 60], also: (p, _c, so) => p.spouse === Number(so.lost ?? -1) }),
  },
  later: {
    suitor: new PersonPart({ age: [20, 60], also: (p, c, so) => { const m = P(c.w, Number(so.mate)); return !!m && p.sex !== m.sex && single(c.w, p) && Math.abs(age(c.w, p) - age(c.w, m)) < 16 && p.id !== me(c.w).id && !kinWord(c.w, m, p) && stranger(c.w, p) && notIn('lost', 'mate')(p, c, so); }, better: (p, { w }, so) => (p.hood === P(w, Number(so.mate))?.hood ? 6 : 1) * (p.heritage === P(w, Number(so.mate))?.heritage ? 8 : 1) }),
    small: sum(90), price: sum(480),
  },
  doors: {
    stick: (s) => (!isAlive(s.p('mate')) ? 'alone' : s.holds(said('telegram:leave')) ? 'last' : 'first'),
  },
  deeds: {
    wedding: (s) => { const b = s.p('mate'), x = s.p('suitor'); if (single(s.w, b) && single(s.w, x)) wedding(s.c, x.sex === 'm' ? x : b, x.sex === 'm' ? b : x); },
  },
  fades: 'The Army wrote again, to say that there had been a mistake with a name, and that it was sorry for any inconvenience. There was nobody left at that address to read it.',
  chapters: {
    telegram: {
      stamp: 'A TELEGRAM', art: 'paper', with: ['mate'], mood: 'dark', size: 0.6,
      opens: [(s) => { const p = s.p('lost'); if (isAlive(p)) die(s.c, p, 'war'); }],
      title: 'It had four lines on it',
      words: `{mate.name} came to your door with it in {mate.his} apron, because {mate.he} couldn't think of anybody else who'd know what a person does. {lost.name} has been killed. The Army is sorry. It's one of nine that came to the city this morning, and the boy who brought it had run out of ways to look.\n\nThere'll be no coffin. There's a month's rent owing, and {lost.his} place at work, and a tin box with some money in it that three people have already asked about. {mate.He} said all this in the hall. {mate.He} wouldn't sit down, in case {mate.he} couldn't get up.`,
      answers: {
        house: { say: `Pay what's owing, and let everybody know that the tin box is {mate.theirs}.`, hint: `You'd be the one that they all come to about it.`, cost: 'price', does: [new Owes('mate', 'v2_back_house', 28), new Name('generosity', 5), new Talk(1, 4), new Then('asks', [170, 260])], ends: `You sent somebody round for the three people. By the evening they'd all remembered that they'd never lent {lost} a cent. {mate} goes to {church.mate} at seven, and there's a light on until two.` },
        mass: { say: `Pay for a good service, and stand at the front of it.`, hint: `It's what a decent person would do. Most of them would stop there.`, cost: 'small', does: [new Bond('mate', 'v2_back_mass', 12), new Name('generosity', 2), new Then('asks', [170, 260])], ends: `There were two hundred people and no box. {Clergy.lost} kept looking at the place where it would have been. Somebody has {lost.his} job now, and somebody has the tin.` },
        leave: { say: `"I'm sorry for your trouble."`, hint: `Everybody has said that.`, does: [new Slight('mate', 'v2_back_leave', 8), new Then('asks', [170, 260])], ends: `{mate.He} thanked you. {mate.He} folded the telegram up along the creases that it came with, and went to try next door.` },
      },
    },
    asks: {
      stamp: 'ON THE STEPS', art: 'church', with: ['mate', 'suitor'], broken: 'waiting', meets: ['suitor'], mood: 'plain', size: 0.4,
      title: '{suitor} has bought a hat',
      words: `{suitor.name} stopped you on the steps, after {service.you}, and couldn't get it out. {suitor.He} has been mending things at {mate}'s since the summer. First it was a tap. {suitor.He} has mended everything that {mate.he} owns, and now {suitor.he}'d like to marry {mate.him}.\n\n{suitor.He} thinks that somebody ought to be asked. {lost} thought a lot of you, everybody says, so it's you. {suitor.He} has got a new hat on, for the purpose, and holds it as if it belonged to somebody else.`,
      answers: {
        bless: { say: `"Be good to {mate.him}."`, does: [new Bond('suitor', 'v2_back_blessed', 14), new Bond('mate', 'v2_back_blessed', 10), new Deed('wedding', 21), new Then('stick', [260, 420])], ends: `They were married on a Saturday, in ordinary clothes, with nobody much there. {mate} had taken the photograph down off the piano that morning, and dusted it, and put it back.` },
        wait: { say: `"Wait until there's been a year."`, hint: `Nobody could say anything against it, then.`, does: [new Slight('suitor', 'v2_back_wait', 4), new Name('honour', 2), new Marks('waited', 'yes'), new Then('stick', [180, 260])], ends: `{suitor.He} nodded, and put the hat on, and said that a year was right. {suitor.He} was round there on Tuesday about the gutter.` },
        ask: { say: `"Has anybody asked {mate}?"`, hint: `It isn't yours to give.`, does: [new Esteem('mate', 'v2_back_asked', 14), new Deed('wedding', 40), new Then('stick', [260, 420])], ends: `It turned out that nobody had. {mate.He} took three weeks over it. {mate.He} said yes in the end while {mate.he} was peeling something, and didn't turn round.` },
      },
    },
    waiting: { stamp: 'ON THE STEPS', art: 'church', mood: 'plain', size: 0.2, title: 'There\'s a photograph on the piano', words: `They read out {lost}'s name after {service.lost}, with eight others. There's a photograph of {lost.him} on a piano in {lost.hood}, in uniform, with {lost.his} ears sticking out.`, answers: { ok: { say: `Light one for {lost.him}.`, does: [new Then('stick', [180, 300])], ends: `You put a coin in the box and it made a terrible noise.` } } },

    // -------------------------------------------------------------- he walks up the street
    first: {
      stamp: 'UP THE STREET, WITH A STICK', art: 'door', with: ['mate', 'suitor'], broken: 'alone', opens: [new Marks('wed', (s) => (wed(s) ? 'yes' : 'no')), back], mood: 'dark', size: 0.8,
      title: 'The telegram had the wrong name on it',
      words: `There was another one with the same name, from Ohio. {lost.name} has been in three hospitals and a camp, and nobody had written to say so, because as far as they knew {lost.he} was dead and it had been dealt with. {lost.He} got off at the terminal this morning and walked. {lost.He} has a stick. A woman who saw {lost.him} coming dropped a whole bag of onions.\n\n{lost.He} hasn't been home. {lost.He} was told outside the barber's. [wed:yes? {mate} has been married since the spring, to {suitor.name}.|{mate} is getting married in a fortnight, to {suitor.name}. The cake's been ordered.] {lost.He} came to you instead, because {lost.he}'s heard what you did.\n\n"I'm not angry," {lost.he} says. "I'd only like to know what's mine. You tell me, and I'll abide by it." {suitor} has said the same, on your back stairs. {mate} is in your kitchen with {mate.his} coat on, and will do whatever you say.`,
      answers: {
        his: { say: `"You're married. Go home, both of you."`, hint: `It's the law, and it's what {clergy.mate} will say. {suitor} would have a hat, and nothing to wear it for.`, does: [undo, new Owes('lost', 'v2_back_home', 34), new Wound('suitor', 'v2_back_took', 14), new Marks('to', 'lost'), new Name('honour', 4), new Then('quoted', [40, 70])], ends: `{suitor} shook hands with {lost}. {suitor.He} told {lost.him} that the tap wants watching. {mate} walked home two steps behind the stick, and at every corner {mate.he} looked to see if it was still in front of {mate.him}.` },
        theirs: { say: `"You were dead, and people have to live. The rest of it's yours."`, hint: `{lost.His} money, {lost.his} place, and whatever {lost.he} needs. Not {mate}.`, cost: 'price', does: [free_, new Owes('suitor', 'v2_back_blessed', 26), new Bond('mate', 'v2_back_blessed', 14), new Slight('lost', 'v2_back_lost', 12), new Esteem('lost', 'v2_back_straight', 12), new Marks('to', 'suitor'), new Then('quoted', [40, 70])], ends: `{lost.He} nodded for a while. {lost.He} asked if {lost.he} could have the photograph. You had the tin box fetched, and what had gone out of it put back, and a room found with no stairs. {lost.He} said that you'd been very fair.` },
        ask: { say: `Go into the kitchen, and ask {mate}.`, hint: `{mate.He} said that {mate.he}'d do as {mate.he}'s told. {mate.He}'d have to look at them both, and pick.`, does: [new Esteem('mate', 'v2_back_asked', 20), new Learns('you', 'presence', 1)], goes: [
          { when: wants, does: [undo, new Bond('lost', 'v2_back_home', 18), new Slight('suitor', 'v2_back_took', 6), new Marks('to', 'lost'), new Then('quoted', [40, 70])], ends: `"Nobody's asked me anything since the boy with the telegram," {mate.he} said. {mate.He} took {mate.his} coat off, to do it properly. {mate.He} thanked {suitor} for the tap, and the gutter, and for all of it, and kissed {suitor.him}. Then {mate.he} put the coat back on and gave {lost} {mate.his} arm.` },
          { does: [free_, new Slight('lost', 'v2_back_lost', 8), new Bond('suitor', 'v2_back_blessed', 14), new Marks('to', 'suitor'), new Then('quoted', [40, 70])], ends: `"I buried you," {mate.he} said to {lost}. "I did it properly. I don't think that I can dig it up again." {lost.He} told {mate.him} that it was all right. {lost.He}'d been dead in front of better people. Everybody laughed, and it was awful.` },
        ] },
        no: { say: `"I'm not a judge, and I'm not a saint. Ask {clergy.mate}."`, hint: `They all trusted you. They'd have to do it by themselves.`, does: [new Standing(-3), new Slight('lost', 'v2_back_wouldnt', 6), new Slight('mate', 'v2_back_wouldnt', 6), new Slight('suitor', 'v2_back_wouldnt', 6), (s) => { if (s.rng.chance(0.5)) undo(s); else free_(s); }], ends: `{Clergy.mate} said that it would have to go to somebody higher up. They stood about on your steps for a while, all three of them, holding the door for each other.` },
      },
    },
    last: {
      stamp: 'UP THE STREET, WITH A STICK', art: 'door', with: ['mate', 'suitor'], broken: 'alone', opens: [new Marks('wed', (s) => (wed(s) ? 'yes' : 'no')), back], mood: 'dark', size: 0.7,
      title: 'You\'re the last one that {lost.he}\'s come to',
      words: `The telegram had the wrong name on it. {lost.name} walked up the street with a stick on Monday. {lost.He} went to the barber, and to {suitor.name}'s, and to {clergy.lost}, and to the man who has {lost.his} job. It's Thursday. {lost.He} has come to see you.\n\n[wed:yes? {mate} has been married since the spring.|{mate} was going to be married in a fortnight.] {lost.He} doesn't want to know about that. {lost.He} wants to know why {mate.he} stood in your hall with a telegram and went home again with nothing. {lost.He}'s leaning on the stick with both hands, and {lost.he} has had four days to think about how to put it, and has put it very well.`,
      answers: {
        sorry: { say: `"I should've done more. What do you need?"`, hint: `It's late. It isn't nothing.`, cost: 'price', does: [undo, new Esteem('lost', 'v2_back_straight', 12), new Bond('mate', 'v2_back_house', 10), new Name('generosity', 2), new Learns('you', 'discretion', 1)], ends: `"A room with no stairs," {lost.he} said, "and an onion, for the woman at the corner." {mate.He}'d gone back to {lost.him} by the Sunday. {suitor} left the city with a bag of tools.` },
        war: { say: `"There were nine that morning."`, hint: `It's true, and {lost.he} won't forget it.`, does: [undo, new Wound('lost', 'v2_back_nine', 12), new Name('menace', 2)], ends: `"I know," {lost.he} said. "The other eight got a ham." {lost.He} put {lost.his} hat on, one hand at a time.` },
        proud: { say: `"You're standing in my hall as well. Have you noticed?"`, hint: `It goes by your presence.`, goes: [{ odds: by('presence', 0.15), does: [undo, new Marks('sat', 'yes'), new Esteem('lost', 'v2_back_straight', 10), new Marker('lost', 'small', 'He was asked to sit down')], ends: `{lost.He} looked round it. Then {lost.he} began to laugh, and had to be helped into a chair. You talked until three. {lost.He}'d like to do something for you one day, to see what your face does.` }, { does: [undo, new Wound('lost', 'v2_back_nine', 16)], ends: `{lost.He} hit your table with the stick, once. There's a mark on it. Everybody who comes in asks about it, and you've told them that it was a delivery.` }] },
      },
    },
    alone: {
      stamp: 'UP THE STREET, WITH A STICK', art: 'street', opens: [back], mood: 'dark', size: 0.6,
      title: 'The telegram had the wrong name on it',
      words: `{lost.name} walked up the street this morning with a stick. {lost.He} has been in three hospitals and a camp, and nobody had written, because they had {lost.him} down as dead. {lost.He} went home first. The people who live there now gave {lost.him} a glass of water and let {lost.him} look round.\n\n{lost.He}'s in your kitchen. {lost.He} has asked what {lost.his} funeral was like.`,
      answers: {
        tell: { say: `Tell {lost.him}, and put on whatever there was.`, does: [new Bond('lost', 'v2_back_straight', 18), new Name('generosity', 3), new Learns('you', 'presence', 1)], ends: `You told {lost.him} who cried and who only came to be seen. You may have added a few. {lost.He} wanted to know if there'd been a ham. You said that it was an excellent ham.` },
        work: { say: `"Do you want something to do?"`, hint: `It's better than sitting.`, does: [new Owes('lost', 'v2_back_work', 20)], ends: `"God, yes," {lost.he} said.` },
      },
    },
    quoted: {
      stamp: 'ON YOUR BACK STAIRS', art: 'door', with: ['mate'], mood: 'warm', size: 0.4,
      title: 'There are eleven people on the stairs',
      words: `It's about a wall. The one behind them is about a dog, and there's a pair of brothers who haven't spoken since Easter over their mother's bed. They all start in the same way. They've heard what you said to {lost} and {mate} and {suitor}, and they'll abide by it.\n\n{mate} came by as well, with a cake. [to:lost? {lost} sleeps in the chair, because {lost.he} shouts, and {mate} sits up with {lost.him}, and that's what being married is, {mate.he} says.|{lost} sends them a card on their anniversary, and it's always a very good card, and {suitor} has to go and stand in the yard.] {mate.He} isn't complaining. {mate.He} only thought that somebody ought to know what it was like.`,
      answers: {
        hear: { say: `Hear about the wall.`, hint: `You'd be doing this for the rest of your life.`, does: [new Talk(4, 10), new Name('honour', 6), new Standing(3), new Written('People have started to bring {you} their quarrels.')], ends: `You gave the wall to one of them and the shade of it to the other. They went away delighted. The brothers took until midnight. Nobody ever did find out about the dog.` },
        home: { say: `"Go home. All of you. I was guessing."`, does: [new Esteem('mate', 'v2_back_asked', 8), new Name('honour', 2), new Learns('you', 'acumen', 1)], ends: `They were quiet for a second. "It was a guess," the first one said to the next, going down, and it went down the whole stairs like that. By Sunday it was the wisest thing that anybody had ever said.` },
      },
    },
  },
  after: (s) => TOLD.find(([when]) => s.holds(when))?.[1],
});
