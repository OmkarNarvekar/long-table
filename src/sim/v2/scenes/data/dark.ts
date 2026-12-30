// Twenty-five hours. What happened, in order; every letter and every line of the night has to agree with it.
//   1. Somebody sells ice cream off a van ({witness}), saw {accused} get out of somebody else's truck, and said that he or she'd say so.
//   2. The captain sends his own man ({prisoner}) to kill the witness. He stands in the line behind six children with his hand in his coat,
//      is asked what it'll be, says "strawberry", pays, and goes. No season is named for it: the story can start in winter or spring.
//   3. The witness goes to the police that afternoon and asks for somewhere to sleep, so the van stops. {prisoner} tells the captain that it's
//      done. The captain takes the empty corner as proof, and is delighted. That Monday or just after is the car.
//   4. Late May: the witness walks into court, {accused} gets nine years, and the captain says what he'll do to the man who lied to him.
//      That night the man is at the player's door, and then in a cellar with the bolt on the outside, and nobody knows.
//   5. The week after the trial the van's back and the captain goes to do the job himself. He has a vanilla instead, keeps the spoon, and
//      says that the van wasn't there. He lets the witness be because it has all been said in court and killing wouldn't take back a day of
//      the nine years. He doesn't let his own man off: that one told him to his face that it was done, and the captain has said what he'll do.
//   6. The 13th of July: the lights go out, and the night is a vigil (vigils/data/blackout.ts).
import { Bond, Dread, Esteem, Heat, Learns, Name, OutfitHeat, Slight, Works, Written, Wound } from '../../../cards/results';
import '../../../cards/family/card';
import { addWords } from '../../../cards/say';
import type { Stage } from '../../../cards/stage';
import { dayOf } from '../../../calendar';
import { Close, RING } from '../../../directors/close';
import { PersonPart } from '../../../directors/parts';
import { rankValue } from '../../../outfits';
import { me, yearOf, type Ctx } from '../../kit';
import { Opens } from '../../vigils/kit';
import { BLACKOUT } from '../../vigils/data/blackout';
import { Only, sum } from '../cast';
import { Marks, runOf, Story, Then } from '../kit';
import { Dies, Jailed, Noise } from '../results';

/** The base game has a letter of its own for that night. Whoever has had it isn't told this, and whoever is told this doesn't get it. */
const LETTER = 'st:dark_city_77', OPEN = 'v2_dark';
const inTime = ({ w }: Ctx) => w.player.marks?.[OPEN] === w.day || (w.day < dayOf(1977, 5, 9) && !(yearOf(w.day) === 1977 && w.player.marks?.[LETTER] !== undefined && w.day - w.player.marks[LETTER] < 200));
const quiet = (s: Stage) => { (s.w.player.marks ??= {})[LETTER] = s.w.day; };
/** He won't be having that night after all, so the other letter about it may come. */
const loud = (s: Stage) => { delete s.w.player.marks?.[LETTER]; };
/** On that date, or so many days from now if it's too near, or gone by. */
const about = (chapter: string, least: number, month: number, date: number) => (s: Stage) => { const r = runOf(s.w, s.x.run); if (r) { r.next = chapter; r.day = Math.max(s.w.day + least, dayOf(1977, month, date)); } };
const night = (start: string) => [new Opens(BLACKOUT, () => ({ start })), new Then('after', [1, 1])];
/** After Thursday: whatever it was that he didn't go to. */
const on = new Then('left', [9, 18]), later = new Then('nine', [24, 45]), years = new Then('card', [330, 460]);
const got = (s: Stage) => ['van', 'vanilla', 'bridge', 'dark', 'stood', 'counted', 'mother'].includes(String(s.x.blackout));

/** What came of the friend's asking, by what he was told. */
addWords({ dk_friend: (s) => ({ bus: 'He\'d thought about the bus, he says. He couldn\'t find out which one.', do: 'He\'d gone back to do it, as you\'d said that a friend should. He\'d tried it with his eyes shut, and trodden on a child.', say: 'He\'d been going to say so, as you\'d told him. He\'d got as far as the street, twice, and there\'d been a light on, and he hadn\'t liked to disturb anybody.', none: 'You know who the friend was, he says. He thinks that you did all along.' } as Record<string, string>)[String(s.x.advice)] ?? 'There hadn\'t been any friend, he says.' });

export const DARK = new Story('v2_dark', {
  name: 'Twenty-five hours', about: 'The lights go out in July. You\'ve three places to be, and time for two of them.',
  years: [1976, 1977], rests: 60, weight: 4, first: 'friend', needs: ['in the life'],
  cast: { ripe: new Only(inTime), ...BLACKOUT.def.cast!, accused: new Close([RING.children, RING.siblings, RING.nephews, RING.cousins, RING.men, RING.mates], { to: 'captain', life: true, age: [19, 70], never: [], also: (p, c, so) => p.outfitId === me(c.w).outfitId && p.houseId !== me(c.w).houseId && p.first !== me(c.w).first && !['captain', 'prisoner'].some((k) => c.w.people[Number(so[k])]?.first === p.first) && rankValue(p.rank) < rankValue('capo') }) },
  later: { ...BLACKOUT.def.later!, dish: sum(30), fee: sum(400), boxes: sum(220), law: new PersonPart({ optional: true, roles: ['detective', 'sergeant'], age: [28, 68] }) },
  doors: {
    after: (s) => (s.x.blackout === 'smoke' ? 'lock' : 'thursday'),
    left: (s) => (s.x.loot === 'neighbour' || s.x.loot === 'gone' ? 'sofa' : ['staff', 'step', 'home', 'with', 'cab'].includes(String(s.x.kid)) ? 'box' : s.p('accused') ? 'nine' : ''),
    nine: (s) => { const p = s.p('accused'); return p && p.died === undefined && (s.x.met === 'yes' || s.x.told === 'yes') ? 'nine' : got(s) && s.p('prisoner')?.died === undefined ? 'card' : ''; },
    card: (s) => (got(s) && s.p('prisoner')?.died === undefined ? 'card' : ''),
  },
  chapters: {
    friend: {
      stamp: 'THE CAR', art: 'car', mood: 'plain', size: 0.4, with: ['prisoner', 'captain', 'accused'], opens: [quiet],
      title: 'It\'s for a friend',
      words: `There was somebody who sold ice cream off a van, {witness.name}, who'd seen {accused}, {captain}'s {accused.kin}, get out of somebody else's truck, and was going to stand up in court and say so. So {captain} sent somebody to kill {witness.him}. Since Monday there hasn't been a van on that corner, and {captain} has been whistling. The children have been asking.\n\n{prisoner} is driving you home. He's {captain}'s {prisoner.kin}, and he's the only man in the outfit who lets people in at junctions. He has gone past your street twice. He'd like to ask you something, and it's for a friend. Say that this friend had been told to kill somebody, and he'd gone there to do it, and he couldn't. And then he'd said that he had.`,
      answers: {
        bus: { say: `"He puts the man on a bus, and it's as good as done."`, hint: `It'd only have to be true for as long as nobody looked.`, does: [new Marks('advice', 'bus'), about('door', 12, 4, 27)], ends: `"A bus," says {prisoner}. He thinks about that for the length of the avenue. "Which bus?" Then he goes past your street again.` },
        do: { say: `"He goes back and does it. With his eyes shut, if he has to."`, hint: `It's what he'd been asked. Somebody must have thought that he could.`, does: [new Marks('advice', 'do'), about('door', 12, 4, 27)], ends: `"With his eyes shut," says {prisoner}. He tries it, for a second or two, and you take the wheel.` },
        say: { say: `"He goes and tells them that he couldn't."`, hint: `They've been told worse. You can't think what.`, does: [new Marks('advice', 'say'), about('door', 12, 4, 27)], ends: `"And he'd be all right, would he?" says {prisoner}. "This friend?" You say that it depends on who his friends are. He stops to let a bus out, and then he lets out everything behind the bus.` },
        none: { say: `"Tell your friend that I never heard this."`, hint: `You'd be home by now.`, does: [new Marks('advice', 'none'), about('door', 12, 4, 27)], ends: `"That's what I told him," says {prisoner}. He parks so carefully that it takes him four goes. Then he gets out, and comes round, and opens your door for you.` },
      },
    },
    door: {
      stamp: 'YOUR DOOR', art: 'door', mood: 'tense', size: 0.7, with: ['prisoner', 'captain'], broken: 'nobody',
      opens: [quiet, (s) => { const p = s.p('accused'); if (p && p.died === undefined) new Jailed('accused', 9, 'somebody else\'s truck').run(s); }],
      title: 'It wasn\'t for a friend',
      words: `You were there this morning, with {captain}'s people, when {witness.name} walked into court in a clean shirt. {captain} hadn't been expecting {witness.him}. {accused} got nine years. At six {captain} sat in your kitchen and said, very quietly, what's going to happen to {prisoner}, who was sent to see to it, and told {captain.him} to {captain.his} face that it was done. {captain.He}'s right, too. Anybody would.\n\nNow it's two in the morning, and {prisoner} is on your step with his shoes in his hand. {dk_friend} He'd stood in the line behind six children, he says, with his hand in his coat, because you can't push in. He got to the window, and {witness} said what'll it be. And he'd said strawberry.\n\n"It was very good," says {prisoner}.`,
      answers: {
        hide: { say: `"I've got a cellar. It'd only be for a few weeks."`, hint: `Under {cellar.name}, in {cellar.hood}. The bolt's on the outside, and nobody would know but you.`, does: [new Bond('prisoner', 'v2_dark_cellar', 18), new Then('cellar', [7, 9])], ends: `You drive him there yourself, with a blanket over him, and he says "sorry" at every bump. There's a cot in it, and a window as big as a loaf. When you shut the bolt you can hear him on the other side of it, thanking you.` },
        fare: { say: `Give him {fare}, and put him on a train.`, cost: 'fare', booked: 'somebody\'s train', hint: `{captain} has had people at both of the stations since six o'clock. He'd have to go from somewhere smaller.`, does: [new Marks('tried', 'yes'), new Bond('prisoner', 'v2_dark_cellar', 22), new Then('cellar', [7, 9])], ends: `He's back at four. He'd got as far as the platform, and the train was in, and he held the door for a woman with a birdcage, and then for the people behind her, and it went. He gives you back your money, all but a dollar ten, which was the birdcage. So you take him to {cellar.hood}, to the cellar of {cellar.name}, where there's a cot, and a bolt on the outside of the door.` },
        ring: { say: `Ring {captain}.`, hint: `{captain.He}'s awake. {captain.He}'d be here in ten minutes, and {captain.he}'d never forget it.`, does: [loud, new Dies('prisoner', 'shot', 'captain', { place: 'in a car' }), new Esteem('captain', 'v2_dark_rang', 22), new Name('honour', -6), new Wound('mourner', 'v2_dark_rang', 24)], ends: `You give him coffee while you wait. He washes the cup up. At six {captain} comes back by {captain.self}, and sits down in the same chair as before. "He asked if we could stop for an ice cream," says {captain}. "It was four in the morning. There wasn't anywhere open."` },
        no: { say: `"I haven't seen you, {prisoner}."`, hint: `He'd have to go to somebody. There aren't many people left who'd have him.`, does: [loud, new OutfitHeat(14), new Noise('jobs', 10), (s) => { const p = s.p('prisoner'); if (p) p.away = { since: s.w.day, until: s.w.day + 3650, why: 'hiding', where: 'an hotel with a policeman outside' }; }], ends: `"No," he says. "No, of course." He puts his shoes on, and ties them. By Friday he's in an hotel uptown with a policeman outside the door, and he has what he likes sent up, and talks to anybody who asks him nicely. He was always going to be good at that.` },
      },
    },
    nobody: {
      stamp: 'THE VERDICT', art: 'court', mood: 'plain', size: 0.4, title: 'Nine years',
      words: `{witness.name} walked into court in a clean shirt, and said what {witness.he}'d seen. Somebody was sent to see that {witness.he} didn't, and said that it was done. Whoever it was isn't there to be asked about it. The ice-cream van's back on its corner.`,
      answers: { leave: { say: `Leave it there.`, hint: `There's nobody left to be angry with.`, ends: `You pass it on the Sunday. There's a line, and nobody's pushing.` }, buy: { say: `Go and buy one.`, hint: `{witness.He}'d look at your hands first.`, does: [new Esteem('witness', 'v2_dark_bought', 6)], ends: `"What'll it be?" says {witness}. You find that you haven't thought.` } },
    },
    cellar: {
      stamp: 'UNDER THE STREET', art: 'vault', mood: 'warm', size: 0.4, with: ['prisoner'], broken: 'nobody',
      title: 'What day is it?',
      words: `You bring him his dinner in a dish with a plate on top. He has swept. He knows everybody on {cellar.street} by their shoes, and he's worried about a brown pair that hasn't been by since Sunday. He has been drawing a line on the wall in chalk for every day that he thinks it's been, and there are nineteen of them, and it's been eight.\n\nHe'd like to know what day it is. He'd like a radio, if there is one. And he'd like it if you could leave the bolt off. He wouldn't go anywhere, he says. It's only that it's on the outside.`,
      answers: {
        radio: { say: `Bring him a radio.`, cost: 'dish', booked: 'a radio that runs on batteries', hint: `He'd keep it low. He'd say that he would. There's a grating on to the street.`, does: [new Marks('wants', 'radio'), about('dinners', 8, 5, 14)], ends: `He keeps it so low that he has to lean his head on it, and he goes to sleep like that. By the weekend he's telling you what the weather's going to do.` },
        word: { say: `Leave the bolt off, on his word.`, hint: `He'd told {captain} that it was done, and that was his word as well.`, does: [new Marks('wants', 'word'), new Bond('prisoner', 'v2_dark_word_off', 14), about('dinners', 8, 5, 14)], ends: `He shuts the door himself, to show you. From the top of the steps you hear him try it. It opens. Then it shuts again, and there's a chair put against it, on the inside, so that nobody should worry.` },
        day: { say: `"It's Thursday. And keep away from the window."`, hint: `It's the safest. He'd have nothing to do but count.`, does: [new Marks('wants', 'nothing'), about('dinners', 8, 5, 14)], ends: `He rubs out eleven of the lines with his sleeve. "Well, that's a weight off," says {prisoner}. You shut the bolt as quietly as you can, and he says good night to it.` },
      },
    },
    dinners: {
      stamp: 'THE TABLE', art: 'table', mood: 'tense', size: 0.5, with: ['captain', 'prisoner'], broken: 'nobody',
      title: 'Two dinners',
      words: `{captain} stirs {captain.his} coffee with a flat little wooden spoon that {captain.he} keeps in {captain.his} top pocket these days, and licks it, and puts it back.\n\n"You're buying two dinners," {captain.he} says. {captain.He} has had it from the restaurant: veal, and veal, every night but Sunday, and one of them goes off to {cellar.hood} in a dish with a plate on top. {captain.He} isn't angry. {captain.He}'s been looking for {prisoner} since the trial, in every place that there is, and {captain.he}'s got into the way of asking about things.`,
      answers: {
        love: { say: `"There's somebody. I'd sooner that you didn't ask."`, hint: `{captain.He}'d be so pleased for you. {captain.He}'d want to do something about it.`, does: [new Marks('knew', 'love'), about('night', 9, 6, 13)], ends: `{captain} gets up, and comes round the table, and kisses you on both cheeks. "And a good eater," {captain.he} says. "That's a good sign." {captain.He} asks if there's anything that your friend doesn't like.` },
        hungry: { say: `"I'm hungry."`, hint: `It's a bad lie, and {captain.he}'d know it. {captain.He} might leave it there.`, does: [new Marks('knew', 'hungry'), about('night', 9, 6, 13)], ends: `"Good," says {captain}. {captain.He} calls the waiter over, and orders you the second one there and then, and sits and watches until you've finished it.` },
        done: { say: `"You can stop looking for {prisoner}. It's done."`, hint: `It's what he'd said himself. From you, {captain.he}'d believe it. [mourner? Somebody would have to tell {mourner}.|]`, does: [new Marks('knew', 'done'), new Name('honour', -4), new Then('words', [0, 0])], ends: `{captain} puts {captain.his} cup down. {captain.He} doesn't ask you where, or who with.` },
        truth: { say: `"It's {prisoner}."`, hint: `{captain.He}'d have to do something about it, or {captain.he}'d have to not.`, does: [new Marks('knew', 'truth'), new Bond('captain', 'v2_dark_told', 12), about('night', 9, 6, 13)], ends: `{captain} finishes {captain.his} coffee. It takes {captain.him} a long time, for what there is. "It's noisy in here," {captain.he} says. "I didn't hear what you said." {captain.He} leaves twice what it cost, and forgets {captain.his} hat.` },
      },
    },
    words: {
      stamp: 'THE TABLE', art: 'table', mood: 'dark', size: 0.5, with: ['captain'], broken: 'nobody',
      title: 'Did he say anything?',
      words: `{captain} had known {prisoner} since short trousers, and had been the one to say that {captain.his} {prisoner.kin} was ready for it. {captain.He} turns the cup round in its saucer until the handle has been everywhere. "Did he say anything?" says {captain}.`,
      answers: {
        sorry: { say: `"He said that he was sorry about {accused}."`, hint: `{captain.He}'d like to have that. {captain.He}'d pass it on.`, does: [new Marks('last', 'sorry'), about('night', 9, 6, 13)], ends: `"He ought to have been," says {captain}. {captain.He} has it put on a card with a black edge, and {accused} has got it up on the wall. [mourner? On the Wednesday {captain.he} takes an envelope round to {prisoner}'s {mourner.kin}, {mourner}, and stops for some cake, and the next Wednesday {captain.he} does it again.|]` },
        who: { say: `"He asked who'd look after his {mourner.kin}."`, if: 'mourner', hint: `Somebody would have to, then.`, does: [new Marks('last', 'who'), about('night', 9, 6, 13)], ends: `{captain} nods. "{mourner}," {captain.he} says. That Wednesday there's an envelope on {mourner}'s table, and there's one every Wednesday after that. {captain} takes it round {captain.self}, because {captain.he} doesn't trust anybody else with it, and {mourner} gives {captain.him} cake.` },
        nothing: { say: `"No. Not a word."`, hint: `It's the easiest thing to remember afterwards.`, does: [new Marks('last', 'nothing'), about('night', 9, 6, 13)], ends: `"That isn't like him," says {captain}. [mourner? {captain.He} goes round to {prisoner}'s {mourner.kin}, {mourner}, on the Wednesday with an envelope, to say so, and {captain.he} goes again on the Wednesday after.|]` },
        straw: { say: `"He asked for an ice cream."`, hint: `It isn't even a lie. It's only in the wrong place.`, does: [new Marks('last', 'straw'), about('night', 9, 6, 13)], ends: `"What sort?" says {captain}. You tell {captain.him}. {captain.He} puts {captain.his} hand up to {captain.his} top pocket, and takes it down again, and asks for the bill. [mourner? It's a Wednesday, and {captain.he} takes {prisoner}'s {mourner.kin}, {mourner}, an envelope, and {captain.he} goes every Wednesday from then on.|]` },
      },
    },
    night: {
      stamp: 'THE THIRTEENTH OF JULY', art: 'street', mood: 'dark', size: 0.9, with: ['captain', 'prisoner'], broken: 'nobody', opens: [quiet],
      title: 'Ninety-four degrees',
      words: `It's Wednesday, and it hasn't rained for nineteen days, and there isn't a fan left to buy in the whole of the city. {young} has gone to the pictures in {spot.hood}, because it's the only place with cold air in it, and you've said that you'll be outside {spot.name} at ten. {keeper}, who runs {shop.name}, has got both doors open. {prisoner} had cold chicken, because you couldn't face carrying anything hot, and he said that it was just what he'd fancied.\n\nIt's nine o'clock at night, and the pavement's still warm through your shoes.`,
      answers: {
        roof: { say: `Go home, and up on the roof, for the air.`, hint: `There isn't any. It's where everybody goes to look for it.`, does: night('home') },
        shop: { say: `Go and sit outside {shop.name}.`, hint: `{keeper} would find you a chair, and something with ice in it.`, does: night('shop') },
        cellar: { say: `Go back to {cellar.hood}, and sit with him for a bit.`, hint: `Nobody has said a word to him since six. {young} might have to wait for you.`, does: night('cellar') },
      },
    },
    thursday: {
      stamp: 'THURSDAY', art: 'table', mood: 'plain', size: 0.6, with: ['captain'], broken: 'nobody',
      title: 'Twenty-five hours',
      words: [
        [['blackout:vanilla', 'knew:truth'], `It's Thursday night, and it still isn't back on. {captain} has come round with a candle, and sat down in your kitchen with {captain.his} hat on. {captain.He} has got the little wooden spoon out, and {captain.he}'s turning it round in the light. {captain.He} has had it since the spring.\n\n"You told me in June," says {captain}. "I didn't hear you."\n\nYou ask what {captain.he}'d have done if {captain.he} had.\n\n"Killed him, of course," says {captain}. "It's as well that it was noisy."`],
        ['blackout:vanilla', `It's Thursday night, and it still isn't back on. {captain} has come round with a candle, and sat down in your kitchen with {captain.his} hat on. {captain.He} has got the little wooden spoon out, and {captain.he}'s turning it round in the light. {captain.He} has had it since the spring.\n\n"You thought that I'd kill him," {captain.he} says.\n\nYou ask if {captain.he} wouldn't have.\n\n"Of course I would," says {captain}. "You might have told me."`],
        ['blackout:given', `It's Thursday night, and it still isn't back on. {captain} has come round with a candle, and sat down in your kitchen with {captain.his} hat on. {captain.He} talks about ice for half an hour, and what they're asking for it.\n\n"He held the light for me," says {captain}. "He held it very steady." {captain.He} looks at the candle that {captain.he} has brought, and moves it over to your side of the table.`],
        [['met:yes', 'knew:truth'], `It's Thursday night, and it still isn't back on. {captain} has come round with a candle, and sat down in your kitchen with {captain.his} hat on. {captain.He} talks about ice for half an hour, and what they're asking for it. You can't see much of {captain.him} but {captain.his} hands. It's easier to say things to somebody's hands.\n\n"I heard you, you know," says {captain}. "At the restaurant. I've been hard of hearing ever since."`],
        ['met:yes', `It's Thursday night, and it still isn't back on. {captain} has come round with a candle, and sat down in your kitchen with {captain.his} hat on. {captain.He} talks about ice for half an hour, and what they're asking for it. You can't see much of {captain.him} but {captain.his} hands. It's easier to say things to somebody's hands.\n\n"You thought that I'd kill him," says {captain}.\n\nYou ask if {captain.he} wouldn't have.\n\n"Of course I would," says {captain}. "You might have told me."`],
        [(s) => s.x.cot === 'yes' && s.x.rubbed !== 'yes', `It's Thursday night, and it still isn't back on. {captain} has come round with a candle, and sat down in your kitchen with {captain.his} hat on. {captain.He} went to {cellar.hood} last night[knew:done?, looking for you|, to see that your friend was all right]. There was a cot there, with the blanket folded. There were some lines on the wall in chalk, one for each day, and beside them there was a picture of an ice-cream cone.\n\n"It's good," says {captain}. "Whoever it was can draw." And then for some time {captain.he} doesn't say anything.`],
        `It's Thursday night, and it still isn't back on. {captain} has come round with a candle, and sat down in your kitchen with {captain.his} hat on. {captain.He}'d been thinking about {prisoner}, last night, {captain.he} says, with all of that going on. "He'd have liked it," says {captain}. "Everybody out in the street. He'd have been holding doors open."`,
      ],
      answers: {
        had: { say: [['knew:truth', `"If you'd heard it, you'd have had to."`], `"If I'd told you, you'd have had to."`], if: ['met:yes', '!blackout:given'], hint: `It's the reason. {captain.He} might not think that it was a good one.`, does: [new Bond('captain', 'v2_dark_kitchen', 16), new Marks('told', 'yes'), on], ends: `{captain} thinks about it. "Well," {captain.he} says, "I'd have had a think, first." At twenty to eleven everything comes on by itself that was on at 9.34 on Wednesday: the bulb, and the radio, and a fan that you'd forgotten about. You can see each other. {captain} puts {captain.his} hand up against it, and gets up, and says that it's late.` },
        mine: { say: `"He came to me. He didn't go to you."`, if: ['met:yes', '!blackout:given'], hint: `It'd hurt {captain.him}. It's also what happened.`, does: [new Slight('captain', 'v2_dark_mine', 8), new Name('honour', 3), new Marks('told', 'yes'), on], ends: `"No," says {captain}. "He didn't, did he?" {captain.He} is still looking at that when the lights come back, at twenty to eleven, every one of them at once. {captain.His} eyes are wet, but there's a good deal of smoke about.` },
        who: { say: [['knew:truth', `"He's gone. You can hear it now."`], `"It was {prisoner}. He's gone."`], if: ['!met:yes', '!blackout:given'], hint: `Nobody need ever know. You'd be the only one who did.`, does: [new Marks('told', 'yes'), new Esteem('captain', 'v2_dark_kitchen', 10), new Wound('captain', 'v2_dark_lied', 5), on], ends: `{captain} doesn't move for a long time. Then {captain.he} wants to know if he'd been eating. Veal, you say. "Every night?" says {captain}. At twenty to eleven the lights come back on, all of them together, and {captain.he} gets up, and doesn't look at you, and rinses out {captain.his} cup.` },
        keep: { say: `Say that it's a hot night.`, if: '!blackout:given', hint: `It'll be light again soon enough. Then neither of you would say it.`, does: [new Learns('you', 'discretion', 0.8), on], ends: `"It is," says {captain}. You sit there until there's half an inch left of the candle. At twenty to eleven everything comes on at once, and the radio's in the middle of a word. {captain} looks smaller, with the light on {captain.him}. {captain.He} pinches the candle out and puts what's left of it in {captain.his} pocket.` },
        sit: { say: `Move it back into the middle.`, if: 'blackout:given', hint: `Neither of you is going to say it.`, does: [new Dread('captain', 'v2_dark_steady', 4), new Bond('captain', 'v2_dark_kitchen', 6), later], ends: `At twenty to eleven every light in the house comes on. Neither of you had thought to turn anything off. {captain} looks at {captain.his} hands, on both sides, and asks if {captain.he} could use your sink.` },
        never: { say: `"I should have let him go."`, if: 'blackout:given', hint: `{captain.He}'d have to decide if you meant him, or yourself.`, does: [new Slight('captain', 'v2_dark_mine', 6), new Name('honour', 3), later], ends: `"Yes," says {captain}. {captain.He} says it at once, before you've got to the end. Then the lights come on, and {captain.he}'s got {captain.his} hat on straight, and {captain.he} asks you what you've got to do tomorrow.` },
      },
    },
    lock: {
      stamp: 'YOUR DOOR', art: 'door', mood: 'dark', size: 0.7, meets: ['law'],
      title: 'It was on the outside',
      words: `[law? {law.name} has come about a cellar in {cellar.hood}.|A policeman has come about a cellar in {cellar.hood}.] They've got somebody out of it whom nobody but you can put a name to. He had good teeth, and a chalk line for every day, and there'd been veal. There's a bolt, in an envelope. It's an ordinary bolt, and you bought it on your own street, and you can remember what you paid for it. The door was on its hinges, and the bolt was across.\n\n"On the outside," says the policeman.`,
      answers: {
        name: { say: `Give him his name.`, hint: `He'd be buried under it. They'd want to know how you knew.`, does: [new Heat(16), new Name('honour', 10), (s) => { const m = s.p('mourner'); if (m) new Bond('mourner', 'v2_dark_named', 8).run(s); }], ends: `You spell it. It takes some time to write down, because he had a middle one that he didn't like. [mourner? You go and tell his {mourner.kin}, {mourner}, yourself, before they do. {mourner.He} asks you who'd shut the door.|There are four people at the church, and one of them's {captain}.]` },
        never: { say: `"I've never seen it before."`, hint: `It'd stay in the envelope, in a drawer, for as long as there are drawers.`, does: [new Heat(5), new Name('honour', -10)], ends: `The envelope goes back into a pocket. He's in the city's ground now, up on the island, with a number. You know the number. You had to ring four people to find it out, and say that you were from the gas company.` },
        captain: { say: `Tell {captain}, before anybody.`, if: 'captain', hint: `It's what {captain.he} wanted, in the spring.`, does: [new Wound('captain', 'v2_dark_bolted', 10), new Dread('captain', 'v2_dark_bolted', 10), new Heat(5)], ends: `{captain} hears it standing up. "In the dark?" {captain.he} says. {captain.He}'d said that {captain.he} would do it, and {captain.he} would have. {captain.He} asks how long it takes, in smoke, and then {captain.he} asks you not to tell {captain.him}.` },
      },
    },
    sofa: {
      stamp: 'OVER THE ROAD', art: 'door', mood: 'light', size: 0.4, with: ['neighbour'],
      title: 'Sit anywhere',
      words: `{neighbour} has asked you in. {neighbour.He} hasn't ever asked you in before, and {neighbour.he} has lived over the road all your life. There's something in the front room with a cloth on it, about the size and shape of {bo_loot}, and there's a plant standing on top of the cloth, and {neighbour.he} has put a photograph next to the plant. Neither of you looks at it.`,
      answers: {
        coffee: { say: `Drink your coffee, and admire the plant.`, hint: `{neighbour.He} has got to live over the road from you.`, does: [new Marks('loot', 'home'), new Bond('neighbour', 'v2_dark_plant', 12), new Name('honour', 3), (s) => { const v = s.w.venues.find((q) => q.id === s.n('shop')); if (v?.closedUntil) v.closedUntil -= 40; }, later], ends: `"It's a good plant," you say. {neighbour} says that it was {neighbour.his} mother's. On Monday morning it's all back outside {shop.name}, on the pavement, with the cloth folded up on top. {neighbour.He} has left you the plant.` },
        much: { say: `Ask {neighbour.him} what {neighbour.he} paid for it.`, hint: `You'd like to hear what {neighbour.he} says.`, does: [new Slight('neighbour', 'v2_dark_caught', 8), later], ends: `{neighbour} looks at the cloth. "It was dark," {neighbour.he} says.` },
        buy: { say: `Offer {neighbour.him} {dish} for it.`, cost: 'dish', booked: 'something of your own', hint: `{neighbour.He} might take it.`, does: [new Marks('loot', 'home'), new Name('cunning', 3), new Slight('neighbour', 'v2_dark_bought_back', 4), later], ends: `{neighbour.He} takes it. {neighbour.He} counts it, too. {neighbour.He} gives you a hand with it down the stairs, and at the bottom {neighbour.he} says that if you ever think of selling you should let {neighbour.him} know first.` },
      },
    },
    box: {
      stamp: 'AT HOME', art: 'table', mood: 'light', size: 0.4, with: ['young'],
      title: 'There\'s one every twelve years',
      words: `[kid:step? "You said ten," says {young}. {young.He} has said it every day since.|{young} has been thinking.] {young.He} saw what people will give for a candle in the dark, and {young.he} has looked it up: the lights went out twelve years ago, and they went out this year, and both times everybody was surprised. So {young.he} has been to a warehouse, and put down everything that {young.he} had, and signed for the rest. They've come. There are nine thousand candles. They're on the stairs, and in the bath.\n\nThe rest is {boxes}. {young.He} put your name.`,
      answers: {
        pay: { say: `Pay it, and take half.`, cost: 'boxes', booked: 'nine thousand candles, a half share', hint: `You'd be partners. {young.He}'d want to see your books.`, does: [new Bond('young', 'v2_dark_partners', 16), new Learns('young', 'acumen', 2), new Learns('young', 'cunning', 1), later], ends: `{young} shakes your hand, and then looks at it, to see what's in it. You have a bath at a neighbour's until {young.he} has sold the first gross, to a restaurant, as atmosphere.` },
        church: { say: `"Who buys candles every week of the year?"`, hint: `{young.He}'d get there. It'd be better than telling {young.him}.`, does: [new Learns('young', 'cunning', 2), new Esteem('young', 'v2_dark_church', 12), new Name('cunning', 3), later], ends: `{young} looks at you, and you can see it arrive. By Sunday {young.he} has been to eleven churches, and has told each of them what the other ten are paying. {young.He} comes back with one box under {young.his} arm. {young.He}'s keeping that one, {young.he} says, for the next time.` },
        back: { say: `"Take them back. All of them. And carry them down yourself."`, hint: `{young.He}'d learn something. It might not be what you had in mind.`, does: [new Slight('young', 'v2_dark_back', 6), new Learns('young', 'acumen', 1), (s) => { const p = s.p('young'); if (p && ['idle', 'child'].includes(p.role) && s.w.day - p.born > 17 * 365) new Works('young', 'shopkeeper').run(s); }, later], ends: `It takes {young.him} from nine in the morning until dark. {young.He} doesn't get the money back. {young.He} gets a credit note, and by the autumn {young.he}'s sold that.` },
      },
    },
    nine: {
      stamp: 'VISITING HOURS', art: 'bars', mood: 'plain', size: 0.6, meets: [],
      title: 'What flavour?',
      words: [
        ['blackout:given', `Somebody had to tell {accused} that it was done, and you're the one who knows. There's glass, and a telephone on either side of it. {accused} listens with {accused.his} eyes shut. When you get to the line, and the six children, {accused.he} opens them. {accused.He} asks you to say that part again.\n\n"Nobody told me that," says {accused}. "Nobody told me that he'd asked for one." {accused.He} has got nine years, and the man whom {accused.he} got them for has been dead since July. After a while {accused.he} says "What flavour?"`],
        `[how:promised? You said that you'd be the one to tell {accused}, and you've come.|Somebody had to tell {accused}, and it's you.] There's glass, and a telephone on either side of it, and a guard with a newspaper. You tell {accused.him} all of it: the truck, and the line, and the six children, and the window, and that he's gone, and that you were the one who had him. {accused} listens with {accused.his} eyes shut. {accused.He} has got nine years, and it's still the first summer.\n\nWhen you've finished {accused.he} doesn't say anything for so long that the guard puts his paper down.\n\n"What flavour?" says {accused}.`,
      ],
      answers: {
        say: { say: `"Strawberry."`, hint: `It's a short word, for what it cost {accused.him}.`, does: [new Esteem('accused', 'v2_dark_glass', 10), years], ends: `{accused} nods. {accused.He} is counting something. "That's what I'd have had," {accused.he} says, in the end, and {accused.he}'s furious about it.` },
        bring: { say: `Come back next week, and bring {accused.him} one.`, hint: `It's a hundred miles, and they have to open everything at the gate.`, does: [new Bond('accused', 'v2_dark_melted', 24), new Name('honour', 4), years], ends: `By the time that it has been through the gate, and along the corridor, and looked into by two sergeants, it's a drink. {accused} drinks it. {accused.He} goes right to the bottom, with the guard watching, and wipes {accused.his} mouth. "Nine years," says {accused}, and {accused.he} looks into the tub. "Well, it isn't bad."` },
        fee: { say: `"What do you need, while you're in here?"`, cost: 'fee', booked: 'nine years, for somebody\'s family, the first of it', hint: `It'd be every month, until {accused.he}'s out.`, does: [new Bond('accused', 'v2_dark_envelope', 16), new Name('generosity', 5), years], ends: `{accused} tells you: a lawyer who'll ring back, and shoes. And an envelope at home on the first of the month, and it isn't to say who it's from. "They'll think that it's from him," {accused.he} says. "Let them."` },
        ask: { say: `"Ask {captain} what {captain.he} had."`, if: ['second:yes', 'captain'], hint: `You'd said that nobody would ever hear it. Or if you hadn't said it, you'd thought it.`, does: [new Slight('captain', 'v2_dark_passed_on', 16), new Esteem('accused', 'v2_dark_glass', 14), new Name('honour', -4), years], ends: `{captain} comes on the first of the month, as a rule. You hear about it from the guard. {accused} had asked one question, and there hadn't been any answer, and the two of them had sat there on either side of the glass for the whole of the half hour, holding the telephones.` },
      },
    },
    card: {
      stamp: 'THE POST', art: 'paper', mood: 'warm', size: 0.5,
      title: 'He goes round the edges',
      words: [
        ['blackout:mother', `There's a card from {prisoner}, and it's from the seaside. He was in the back bedroom until the winter, under a name that he couldn't always remember, and then one night he walked over the bridge by himself, with a sandwich. He writes the way that he talks, and he's gone right round the edges and on to the stamp.\n\nHe has got work. It's on a van. He'd seen one that he knew, parked by a beach, and he got in the line. He was behind nine children. He says that strawberry's the one that goes first.`],
        ['blackout:van', `There's a card from {prisoner}, with a lighthouse on it. He writes the way that he talks, and he's gone right round the edges and on to the stamp. They've got a second van. {witness} has the old one, and does the schools, and he has the new one, and does the beach. {witness.He} says that he's too slow, because he asks everybody how they are.\n\nStrawberry's the one that goes first, he says. He always keeps a bit back, at the bottom, in case.`],
        `There's a card from {prisoner}, with a lighthouse on it. He writes the way that he talks, and he's gone right round the edges and on to the stamp. He walked until it was light, and then he walked until it was hot, and he came to a beach. There was a van there that he knew. He got in the line. He was behind nine children. "What'll it be?" says {witness}, and then {witness.he} doesn't say anything, and then {witness.he} wants to know if he can drive.\n\nThey've got two of them now. Strawberry's the one that goes first.`,
      ],
      answers: {
        mother: { say: `Send his {mourner.kin}, {mourner}, down there for a fortnight.`, if: 'mourner', cost: 'fare', booked: 'a fortnight by the sea, for somebody else', hint: `{captain} might wonder where {mourner.he} had gone. Or {captain.he} might not.`, does: [new Bond('mourner', 'v2_dark_seaside', 22), new Bond('prisoner', 'v2_dark_seaside', 14), new Name('generosity', 4)], ends: `{mourner} comes back brown, and nine pounds heavier, and can't stop talking about somebody whom {mourner.he} has met who drives a van. {mourner.He} says it very loudly, to everybody on the street. {mourner.He} says that he puts {mourner.him} in mind of someone.` },
        captain: { say: `Leave it on the table, when {captain} comes.`, if: 'captain', hint: `{captain.He}'d see it, or {captain.he}'d take care not to.`, does: [new Bond('captain', 'v2_dark_card', 12)], ends: `{captain} reads all of it, turning it round and round to follow him along the edges. Then {captain.he} puts it down exactly where it was. You ask if it's bad news. "It's not addressed to me," says {captain}. A week later there's an order for the whole of the feast of {captain.his} parish, four hundred tubs, from a firm that nobody has heard of, by the sea.` },
        burn: { say: `Cut off the stamp and the postmark.`, hint: `It has got his name on it, and where he is. He's written on both.`, does: [new Learns('you', 'discretion', 1), new Written(`{you.name} had a card from the seaside, and took the scissors to it.`, () => [], { weight: 0.5 })], ends: `You use the kitchen scissors. He'd written round the stamp and on to it, so what goes down the sink is everything that he'd thought of last. You're left with most of a lighthouse, and the middle, where it says "Dear".` },
      },
    },
  },
  memories: {
    v2_dark_cellar: '{who} put {you} in a cellar in {yr}, and shut the bolt, for {your} own good.',
    v2_dark_rang: '{who} rang somebody up in {yr}, while somebody else washed a cup.',
    v2_dark_bought: '{who} bought an ice cream from {you}, the week after the trial, in {yr}, and didn\'t know which.',
    v2_dark_word_off: '{who} left the bolt off for {you} in {yr}, on {your} word.',
    v2_dark_told: '{who} told {you} something over coffee in {yr}, and {you} didn\'t hear it.',
    v2_dark_kitchen: '{you} and {who} sat in a kitchen in the dark, in {yr}, until the lights came back on.',
    v2_dark_mine: '{who} told {you} in {yr} who he had gone to, and who he hadn\'t.',
    v2_dark_lied: '{who} let {you} go on about him for half an hour, in {yr}, and he was alive.',
    v2_dark_steady: '{who} and {you} know who held the light, in {yr}.',
    v2_dark_named: '{who} gave him his own name back, in {yr}.',
    v2_dark_bolted: '{who} told {you} about a bolt, in {yr}, and that it was on the outside.',
    v2_dark_plant: '{who} came for coffee in {yr}, and said that it was a good plant.',
    v2_dark_bought_back: '{who} bought something of {who}\'s own from {you}, in {yr}, and carried it down the stairs.',
    v2_dark_partners: '{who} has a half share with {you} in nine thousand candles, since {yr}.',
    v2_dark_church: '{who} asked {you} in {yr} who buys candles every week of the year.',
    v2_dark_back: '{who} had {you} carry nine thousand candles down the stairs, in {yr}.',
    v2_dark_glass: '{who} told {you} all of it through the glass, in {yr}, and what flavour it was.',
    v2_dark_melted: '{who} brought {you} a strawberry ice cream in prison, in {yr}. It was a drink by then.',
    v2_dark_envelope: '{who} has sent an envelope to {your} house on the first of every month since {yr}.',
    v2_dark_passed_on: '{who} told somebody in {yr} to ask {you} what flavour {you} had.',
    v2_dark_seaside: '{who} sent somebody to the sea for a fortnight, in {yr}, and never said why.',
    v2_dark_card: '{who} left a card on the table for {you} in {yr}, by accident.',
  },
  after: (s) => ({
    van: 'On the night that the lights went out {you} went looking for an ice-cream van, and wouldn\'t say who it was for.', vanilla: 'On the night that the lights went out {you} asked somebody one question, and it was about ice cream.',
    stood: 'On the night that the lights went out forty people sat in front of a shop until it got light, for {you}, and there was one among them whom nobody would put a name to.', dark: 'It took somebody four matches to light a candle, on the night that the lights went out, and {you} was there.',
    bridge: 'On the night that the lights went out {you} walked somebody to the Palisade Bridge.', counted: 'There was somebody whom {you} didn\'t get to, on the night that the lights went out.', smoke: 'There was somebody whom {you} didn\'t get to, on the night that the lights went out.',
  } as Record<string, string>)[String(s.x.blackout)],
  arranges: ({ w }) => { delete w.player.marks?.[LETTER]; (w.player.marks ??= {})[OPEN] = w.day; },
});
