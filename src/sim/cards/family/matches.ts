// The matches: a young man at the door, and an offer from another house.
import { activeFeud } from '../../hostility';
import { addHeat } from '../../law';
import { wedding } from '../../life';
import { NotePart, PersonPart, ReasonPart, type AsksPerson } from '../../directors/parts';
import type { Cast } from '../../director';
import { has } from '../../scenekit';
import type { Person, World } from '../../types';
import { isAlive, P, type Ctx } from '../../world';
import { raise } from '../../events';
import { Bond, Slight, Wound, Written } from '../results';
import { addWords } from '../say';
import { an } from '../../text';
import type { Outcome } from '../card';
import type { Stage, When } from '../stage';
import { FamilyCard } from './card';
import { Child, Spouse } from './kin';

const MATCH = 'A MATCH';
/** What the young man does all day. */
addWords({ trade: (s) => { const { role } = s.p('man')!; return role === 'clerk' ? 'in an office' : role === 'dockworker' ? 'on the piers' : `as ${an(role)} ${role}`; } });
/** The two in it have to be free to marry for as long as it is open. */
class Match extends FamilyCard {
  constructor(id: string, private readonly pair: readonly [string, string], def: ConstructorParameters<typeof FamilyCard>[1]) { super(id, def); }
  resolve(c: Ctx, x: Cast, key: string) {
    return this.pair.some((k) => { const p = P(c.w, Number(x[k])); return !isAlive(p) || isAlive(P(c.w, p.spouse)); }) ? this.def.gone : super.resolve(c, x, key);
  }
}

// ---------------------------------------------------------------- the young man at the door

/** What sort of young man he can be, and what has to be so of him. */
const KINDS: Record<string, (q: Person, you: Person, w: World) => boolean> = {
  cop: (q) => ['patrolman', 'detective'].includes(q.role),
  rival: (q, you) => q.outfitId !== null && q.outfitId !== you.outfitId && q.rank !== 'none' && q.heritage === you.heritage,
  outsider: (q, you, w) => civil(q, w) && q.heritage !== you.heritage,
  poor: (q, you, w) => civil(q, w) && q.heritage === you.heritage && q.hood === you.hood && q.wealth < 400,
};
const civil = (q: Person, w: World) => q.outfitId === null && !!w.houses[q.houseId]?.civilian && !['patrolman', 'detective', 'none', ''].includes(q.role);
const free: AsksPerson = { sex: 'm', age: [19, 32] };
const of = (kind: string) => new PersonPart({ ...free, also: (q, { w }) => { const you = w.people[w.player.charId]; return q.spouse === undefined && q.houseId !== you.houseId && KINDS[kind](q, you, w); } });
const POOLS = Object.fromEntries(Object.keys(KINDS).map((k) => [k, of(k)]));
/** One of whichever kind has been settled on. */
class YoungMan extends PersonPart {
  constructor() { super({ ...free, also: (q, c, so) => { const { w } = c, you = w.people[w.player.charId]; return q.spouse === undefined && q.houseId !== you.houseId && !!KINDS[String(so.kind)]?.(q, you, w); } }); }
}
/** His mother, unless she is known to be dead. */
const mum = new NotePart(({ w }, x) => { const m = P(w, P(w, Number(x.man))?.mother); return m && !isAlive(m) ? 'aunt' : 'mother'; });

const FOUND: readonly (readonly [When, string])[] = [
  [['kind:cop', 'good:1'], `The word on {man} is that he is straight, and stubborn about it, and that he does not take envelopes. His captain thinks he will make sergeant.`],
  [['kind:cop', 'good:0'], `The word on {man} is that he takes envelopes like everybody else, and that he has asked around about your family, and not only about your daughter.`],
  [['kind:rival', 'good:1'], `{man} is well liked in his own outfit and nobody has a bad word to say about him, which in his line of work is close to a miracle.`],
  [['kind:rival', 'good:0'], `{man} owes money to three different people and has a temper when he drinks. The men he works for are said to be tired of him.`],
  [['kind:outsider', 'good:1'], `{man}'s people are respectable and a little frightened of yours. He has a job with a future and [mum:mother? a mother|an aunt] who goes to church every day.`],
  [['kind:outsider', 'good:0'], `{man}'s people have been asking about your family too, and do not like what they have heard. His {mum} has already told him to stop.`],
  [['kind:poor', 'good:1'], `{man} works hard and gives half his wages to his {mum}. The foreman says he is the best man on the shift. The priest says the same, which is rarer.`],
  [['kind:poor', 'good:0'], `{man} plays cards for money he does not have, and has done since he was fifteen. He owes somebody on the avenue.`],
];

const marry = (s: Stage) => wedding(s.c, s.p('man')!, s.p('daughter')!);
const bless = {
  say: `"Tell him to come to dinner on Sunday. Tell him to wear a tie."`, hint: `Your blessing. A wedding by the spring.`,
  does: [marry, new Bond('daughter', 'blessed', 16), new Bond('man', 'blessed', 10)],
  goes: [
    { when: 'kind:cop', does: [(s: Stage) => addHeat(s.you, -4)], ends: `{man} came to Sunday dinner in his good suit and called you [a man? sir|ma'am] eleven times, and refused a second helping in case it counted as a bribe. They were married at {parish} in the spring. There is a cop in the family now. The uncles sat him at the table nearest the door, and nobody said it was on purpose.` },
    { when: ['kind:rival', (s: Stage) => s.p('man')!.outfitId !== null], ends: `They were married in the spring, and the two families sat on opposite sides of the aisle like armies waiting for the priest to leave. The men from {man.outfit} kissed the bride and left envelopes like everybody else. It is a lot harder to shoot a man when you have danced at the same wedding. Not impossible. Harder.` },
    { ends: `{man} came to dinner and ate everything that was put in front of him, twice, and asked for the recipe, which counted for more than anything he said. They were married in the spring. {daughter} cried at the door of the church, and so did you, behind a pillar, where nobody could see. A cousin saw. A cousin always sees.` },
  ] as Outcome[],
};
const stubborn = (s: Stage) => has(s.p('daughter')!, 'proud');
const forbid = {
  say: `"No. Not him. I don't want to hear his name in this house."`, hint: `She may obey. She may climb out a window.`,
  does: [(s: Stage) => new Wound('daughter', 'forbade', stubborn(s) ? 22 : 14).run(s)],
  goes: [
    {
      odds: (s: Stage) => (stubborn(s) || has(s.p('daughter')!, 'modern') ? 0.45 : 0.25),
      does: [marry, new Wound('daughter', 'forbade', 10), new Written(`{daughter.full} married {man.full} at City Hall without her {you.father}'s blessing.`, (s) => [s.p('daughter'), s.p('man')], { public: true })],
      ends: `Three weeks later {daughter} married {man} at City Hall, with two of his friends for witnesses and nobody from her family. She sent a photograph, in a borrowed hat, grinning like she had robbed a bank. [ma? {ma} keeps it in her apron pocket.|You keep it in a drawer.]`,
    },
    { ends: `{daughter} stopped seeing {man}. She stopped a good many other things too. She stopped singing in the kitchen. She stopped coming to the table when she was called, and ate standing at the sink like a boarder. She'll get over it, everybody says. Everybody isn't her.` },
  ] as Outcome[],
};
const gone = `While you were making up your mind, the two of them made it up for you.`;
const single = (k: Person) => k.spouse === undefined;
const ma = new Spouse({ sex: 'f', optional: true });

const suitorAnswer = new Match('st_suitor_answer', ['daughter', 'man'], {
  stamp: MATCH, gone, weight: 0,
  cast: { daughter: new Child({ sex: 'f', age: [16, 60], also: single }), man: new PersonPart({ sex: 'm', also: single }), kind: new NotePart(() => 'poor'), good: new NotePart(() => 1), mum, ma },
  title: `{daughter} is waiting for an answer`,
  words: FOUND.map(([when, line]) => [when, `${line} {daughter} knows you have been asking about {man}. She has not said a word. She has ironed the same blouse three times.`] as const),
  answers: { bless, forbid },
});

const INTRO = `{daughter} brought a young man to the stoop on Sunday and introduced him in the offhand voice of a girl who has rehearsed it in the mirror all week. His name is {man.name}.`;
const suitor = new Match('st_suitor', ['daughter', 'man'], {
  mood: 'tense', size: 0.45,
  stamp: MATCH, gone, every: 18, weight: 3,
  cast: {
    daughter: new Child({ sex: 'f', age: [17, 26], once: ['suitor', 3], also: single }),
    kind: new ReasonPart(Object.fromEntries(Object.entries(POOLS).map(([k, part]) => [k, (c, so) => part.fits(c, so).length > 0]))),
    man: new YoungMan(), mum, ma, good: new NotePart(() => 1),
  },
  title: `{daughter} has a young man`,
  words: [
    ['kind:cop', `${INTRO} He has good manners and a firm handshake, and he is {man.role} out of the {man.station} precinct. He looked at your hands when he shook one of them. By Tuesday the butcher had it that he was a federal man in disguise, and the barber was sure he was Vice.`],
    ['kind:rival', `${INTRO} He is with {man.outfit}, which {daughter} knows, because everybody knows. His people and yours have done business, and the other thing, for years.`],
    ['kind:outsider', `${INTRO} He is not one of us. He works {trade}, speaks well, and called [ma? {ma}|the old women] "ma'am", which nobody here has ever done. By Tuesday the butcher had decided his people were Lutherans and the barber had decided they were Communists.`],
    ['kind:poor', `${INTRO} He is from the block. He works {trade}, he has nothing, and he does not pretend otherwise. He brought flowers he could not afford.`],
  ],
  answers: {
    bless,
    look: {
      say: `"Somebody find out who his people are. Then we'll see."`, hint: `A week of asking. Then you decide.`,
      does: [(s) => { s.x.good = s.rng.chance(0.65) ? 1 : 0; const { daughter, man, kind, good } = s.x; raise(s.c, 'st_suitor_answer', { daughter, man, kind, good }, true); }],
      goes: FOUND.map(([when, ends]) => ({ when, ends })).concat([{ when: [], ends: `Nobody had a word to say about {man}, for him or against him.` }]),
    },
    forbid,
  },
  auto: 'look',
});

// ---------------------------------------------------------------- an offer from another house

const pair = (w: World, so: Cast) => [so.groom, so.bride].map((id) => w.people[Number(id)]);
const feud = (w: World, so: Cast) => { const [g, b] = pair(w, so); return !!activeFeud(w, g.houseId, b.houseId); };
const mothers = (w: World, so: Cast) => pair(w, so).every((p) => isAlive(P(w, p.mother)));
const groomish: AsksPerson = { you: true, age: [16, 70], anywhere: true };
const marriageOffer = new Match('marriage_offer', ['groom', 'bride'], {
  stamp: MATCH, art: 'church', waits: 45,
  cast: {
    groom: new PersonPart({ ...groomish, sex: 'm' }), bride: new PersonPart({ ...groomish, sex: 'f' }),
    father: new PersonPart({ optional: true, anywhere: true, also: (q, { w }, so) => w.people[Number(so.bride)].father === q.id }),
    mine: new ReasonPart({ yes: ({ w }, so) => Number(so.groom) === w.player.charId }, true),
    blood: new ReasonPart({ mothers: (c, so) => feud(c.w, so) && mothers(c.w, so), yes: (c, so) => feud(c.w, so) && !mothers(c.w, so) }, true),
  },
  title: `A match for {groom}`,
  words: `It reaches you through a barber, a nun and a man who sells ice, so it is official by now: [father? {father.full} has let it be known that {father.his}|the {bride.last} family has let it be known that their] daughter {bride} is {bride.age} and not yet promised. [mine? You are|{groom} is] {groom.age}.\n\n[blood? There is blood between your families, and a wedding could end it.] [blood:mothers? The mothers are already circling.]`,
  answers: {
    accept: { say: `"Set the date."`, hint: `Two families become one, with everything each of them owes.`, does: [(s) => wedding(s.c, s.p('groom')!, s.p('bride')!)], ends: `[mine? You|{groom}] and {bride} were married inside two months, with both families on their best behaviour, and a cake that had to be turned sideways to get it through the door.` },
    decline: {
      say: `"Tell her [father? father|family] I am honoured, and it cannot be done."`, hint: `[father? Her father|Her family] will take it as it is meant.`, does: [new Slight('father', 'insulted', 10)],
      ends: `The answer went back with the priest, and a tray of pastries, so nobody could say you were rude.`,
    },
  },
  gone: `By the time the answer went back, one of the two had been spoken for.`,
  auto: 'accept',
});

export const MATCH_CARDS: FamilyCard[] = [suitor, suitorAnswer, marriageOffer];
