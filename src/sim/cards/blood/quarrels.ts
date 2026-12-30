// What is done to him to his face, or nearly: a beating, an insult, an offer of peace; and one of his own who is waiting to be made.
import * as acts from '../../acts';
import * as family from '../../family';
import * as favours from '../../favours';
import * as hostility from '../../hostility';
import * as schemes from '../../schemes';
import * as table from '../../table';
import * as variety from '../../variety';
import { NotePart } from '../../directors/parts';
import { him, memoryLine, nm } from '../../text';
import { has, houseMembers, isAlive, recompute, rel, remember, skill } from '../../world';
import { EVENT } from '../formula';
import type { Stage } from '../stage';
import { asking, blow, BossOf, Given, Named } from './kit';

/** The proud of the house think less of him. */
const proud = (w: number) => (s: Stage) => { for (const m of houseMembers(s.w, s.you.houseId)) if (m.id !== s.you.id && has(m, 'proud')) remember(s.w, m.id, s.you.id, { kind: 'slight', act: 'insulted', w }); };

// ---------------------------------------------------------------- a beating

const swallow = {
  does: [(s: Stage) => { s.you.standing = Math.max(0, s.you.standing - 4); }],
  ends: `You went back to work Monday with the bruises still yellow. Everybody was very interested in their own shoes.`,
};
/** The boss there is when it is answered, who may not be the one there was when it came. */
const theBoss = (s: Stage) => s.w.people[s.w.outfits[s.you.outfitId ?? -1]?.boss ?? -1];
const sameOutfit = (s: Stage) => s.p('by')!.outfitId === s.you.outfitId;

const beaten = blow('A BEATING', 'alley')('beaten', {
  formula: EVENT,
  cast: {
    by: new Named(), boss: new BossOf(),
    blows: new NotePart((c, x) => variety.beatenText(c.w, c.w.people[c.w.player.charId], c.w.people[Number(x.by)])),
  },
  title: `{by.name}'s men`,
  words: `{blows}`,
  answers: {
    answer: {
      say: `"We answer it. Same coin, same place."`, hint: `{by}'s ribs, for yours. It will not end there.`,
      goes: [
        { when: (s) => isAlive(s.p('by')), does: [(s) => { schemes.startScheme(s.c, 'beating', s.you, s.p('by')!, 'answer'); }], ends: `[people of his own? Your boys|A couple of friends] are already looking for {by.him}. One of them brought a tyre iron, for conversation.` },
        swallow,
      ],
    },
    boss: {
      if: ['boss', (s) => s.x.boss !== Number(s.x.by)], say: `"This goes to {boss.name}. That is what {boss.he} is for."`, hint: `The boss settles disputes. {boss.He} also remembers who needed {boss.him} to.`,
      does: [(s) => { s.x.boss = theBoss(s)?.id ?? ''; }],
      goes: [
        { when: (s) => !theBoss(s), ...swallow },
        {
          when: sameOutfit,
          does: [(s) => { const by = s.p('by')!, boss = theBoss(s); remember(s.w, by.id, boss.id, { kind: 'humiliation', act: 'slapped_public', w: 15, witnesses: 5 }); favours.grantFavour(s.c, boss, s.you, 'small', `made ${nm(by)} apologise to ${him(s.you)} at the table`); }],
          ends: `{boss} made {by} apologise at the table, in front of the soup. {by} said the words like {by.he} was paying for each one. {by} will remember who made {by.him}.`,
        },
        {
          does: [(s) => favours.grantFavour(s.c, theBoss(s), s.you, 'small', `got ${him(s.you)} an apology out of ${s.w.outfits[s.p('by')!.outfitId ?? -1]?.name ?? 'another outfit'}`)],
          ends: `{boss} made one short phone call, and the other side sent an apology and a ham. You owe {boss.him} now, too.`,
        },
      ],
    },
    swallow: { say: `"Nothing. I go to work Monday."`, hint: `Nothing happens. People see that nothing happens.`, ...swallow },
  },
  auto: 'answer',
});

// ---------------------------------------------------------------- an insult

const married = (s: Stage) => s.p('by')!.spouse !== undefined && isAlive(s.w.people[s.p('by')!.spouse!]);

const insulted = asking({ stamp: 'IN PUBLIC', art: 'table', waits: null }, { ruin: 'Cunning 10' })('insulted', {
  formula: EVENT,
  cast: {
    by: new Given(),
    what: new NotePart((c, x) => variety.insultText(c, c.w.people[Number(x.by)], String(x.place), Number(x.n))),
  },
  title: [`{by.name}, in public`, `In front of everybody`, `{by} had something to say`],
  words: `{what}`,
  answers: {
    pass: {
      say: `"Let it go. {by.He} is drunk."`, hint: `Nothing will happen tonight. Everyone in the room will remember that nothing happened.`,
      does: [(s) => { s.you.standing = Math.max(0, s.you.standing - 3); }, proud(5)],
      ends: [
        `You let it pass. Two men at the bar said you were a [a man? gentleman|lady]. Three said something else.`,
        `"That's all right," you said, and people were very kind about it. Somebody brought you a glass of water. {by} had gone back to what {by.he} was doing.`,
        `You walked home, and nobody got in your way. They were acting it out before you'd turned the corner, and the smallest boy there was being you.`,
      ],
    },
    answer: {
      say: `"Say that again. Go on. Say it again."`, hint: `Nerve {blnerve}. You may win the room, or end up on the floor.`,
      goes: [
        {
          odds: (s) => 0.35 + (skill(s.you, 'nerve') - skill(s.p('by')!, 'nerve')) * 0.04,
          does: [(s) => { acts.slap(s.c, s.you, s.p('by')!); s.you.standing += 3; }],
          ends: [
            `You hit {by.him} once, and {by.he} went down and took a chair with {by.him}. Everybody started talking again, all at once, every man with his own version of who swung first.`,
            `{by} said it again, and got about half of it out. It took two people to pull you off and one to help {by.him} look for the tooth. It's been found, and somebody has asked if you want it.`,
            `{by.He} got as far as your name. After that there was nothing for people to look at but {by.his} feet. An old man you'd never met took off his glasses and wiped them, and shook your hand.`,
          ],
        },
        { does: [(s) => acts.beating(s.c, s.p('by')!, s.you)], ends: [
          `It went badly. You counted your fingers from the ground while somebody helped you with your coat.`,
          `You got the first one in, and that was the only one you got in. When you woke up there was a folded jacket under your head, which was decent of somebody, and your pockets had been gone through.`,
        ] },
      ],
    },
    remember: {
      say: `"Smile. Remember the date."`, hint: `Say nothing. Carry it. It will weigh more for being carried.`,
      does: [(s) => { const r = rel(s.w, s.you.id, s.p('by')!.id); for (const m of r.mems) if (m.act === 'slapped_public' && m.day === s.w.day) { m.w *= 1.6; m.w0 = m.w; } recompute(r); }],
      ends: [
        `You smiled, and bought the next round yourself. {by.He} did not understand the smile. {by.He} will.`,
        `You laughed, and some of the others laughed too, because they were so glad that you had. You went home and put a ring round the day on the butcher's calendar.`,
        `You straightened {by}'s collar for {by.him}, and asked after the family. {by.He} laughed, and looked round to see who else was laughing, and nobody was.`,
      ],
    },
    ruin: {
      if: (s) => skill(s.you, 'cunning') >= 10,
      say: [[married, `"(Cunning) Funny {by.man}. I wonder what {by.his} {by.spouse} knows."`], [(s) => !married(s), `"(Cunning) Funny {by.man}. I wonder what {by.his} neighbours know."`]],
      hint: `Start digging. A slow answer, and a worse one.`,
      does: [(s) => { schemes.startScheme(s.c, 'ruin', s.you, s.p('by')!, 'the slap', { noRecruit: true }); }],
      ends: [
        `You have started asking questions, quietly, of people who owe you a favour or a dollar.`,
        `There's a man who shines shoes across from {by}'s door. He has five children and very good eyes. You've started having your shoes done there.`,
      ],
    },
  },
  auto: (s) => (has(s.you, 'hotblooded') ? 'answer' : 'remember'),
});

// ---------------------------------------------------------------- an offer of peace

const refusal = {
  does: [(s: Stage) => remember(s.w, s.p('from')!.id, s.you.id, { kind: 'slight', act: 'refused_favour', w: 10 })],
  ends: `The priest took the message back, crossed himself, and went to find a drink.`,
};

const peace = blow('AN OFFER OF PEACE', 'table')('peace_offered', {
  formula: EVENT, waits: 14,
  cast: {
    from: new Named(),
    offer: new NotePart((c, x) => variety.peaceText(c.w, c.w.people[Number(x.from)])),
    old: new NotePart(({ w }, x) => { const me = w.people[w.player.charId], m = hostility.definingMemory(w, me.id, Number(x.from)); return m ? memoryLine(w, me, m, true) : ''; }, true),
  },
  title: `{from.name} wants to talk`,
  words: [['old', `{offer}\n\nYou have not forgotten. {old}`], ['!old', `{offer}`]],
  answers: {
    accept: {
      say: `"Tell {from.him} I will come. Tell {from.him} I will bring the wine."`, hint: `Grievances lighten. Not all of them.`,
      goes: [{ when: (s) => isAlive(s.p('from')), does: [(s) => acts.reconcile(s.c, s.you, s.p('from')!, 'in a priest\'s study')], ends: `` }, refusal],
    },
    refuse: { say: `"Tell {from.him} I remember."`, hint: `{from.He} will remember being refused.`, ...refusal },
  },
  auto: 'accept',
});

// ---------------------------------------------------------------- one who is waiting to be made

const boss = (s: Stage) => s.you.rank === 'boss';

const proposeMade = blow('THE BOOKS', 'table')('propose_made', {
  needs: ['people of his own'],
  formula: EVENT, domain: 'table',
  choice: (s) => { const o = s.you.outfitId === null ? undefined : s.w.outfits[s.you.outfitId]; return !o || family.booksOpen(s.w, o) ? 'propose' : 'wait'; },
  cast: { man: new Given() },
  title: [['men who answer to him', 'One of your men'], `About {man}`, `By the door, with {man.his} hat`, `{man.He} hasn't asked`, `Your name behind {man.theirs}`],
  words: [
    `{man.full} has earned for your crew for years and never once come up short. {man.He} has not asked. {man.He} has stood by the door at every meeting with {man.his} hat ready, waiting for you to.`,
    [(s) => isAlive(s.w.people[s.p('man')!.mother ?? -1]), `{man.full}'s mother stopped you outside the church. She didn't say what it was about. She said that {man} was a good {man.boy}, and that {man.he} wasn't getting any younger, and neither was she.`],
    `Somebody left {man.full} off the list for the dinner, because {man.he} isn't made, and {man.he} drove the rest of you there. You could see {man.him} through the window, in the car, eating out of a paper bag.`,
    `A man in another crew has been made, and he's four years younger than {man.full}. {man} sent him a bottle. {man.He} asked the price of it twice.`,
    `You looked for somebody to send, and it was {man.full} again. It has been {man} every time since the spring. A man can be useful for so long that nobody thinks to thank him.`,
    `{man.full} was asked who {man.he} was with, by a man with a right to ask, and {man.he} said your name. The man said, “With, or of?” {man} told you about it as a funny story.`,
  ],
  answers: {
    propose: {
      say: `"Put {man.his} name up."`, hint: [[boss, `{man.He} will owe you {man.his} button.`], [(s) => !boss(s), `If the boss says yes, {man.he} will owe you {man.his} button.`]],
      does: [(s) => { s.x.out = (s.w.outfits[s.n('outfit')] && table.performPersonBusiness(s.c, 'propose_made', s.p('man')!)) || ''; }],
      ends: `{blout}`,
    },
    wait: { say: `"Not yet."`, hint: `{man.He} will keep waiting. For a while.`, ends: `` },
  },
  auto: 'propose',
});

export const QUARREL_CARDS = [beaten, insulted, peace, proposeMade];
