// A crackdown on the player's desk: the night the task force was announced, the agent with a bookmaker's debt, the witness who lives
// with his mother, the prosecutor who walks to the subway alone, the raid that somebody telephones about, and how it all ends.
import { answerRaid, feedRival, hitTheLead, leanOnWitness, politicalHold, pullStrings, setStance, tryBuy, buyCost } from '../../crackdown';
import { suspect } from '../../informants';
import { offerWarJob } from '../../jobs';
import type { CrackStance } from '../../types';
import { NotePart, PlacePart, PersonPart, ReasonPart } from '../../directors/parts';
import { has, P } from '../../world';
import { EVENT, Offer } from '../formula';
import { Over } from '../people';
import { Esteem, Heat, Name, Standing } from '../results';
import { trait } from '../street/kit';
import type { Stage } from '../stage';
import { cdOf, Fixed, Friend, isBoss, letter, meOf, outfitOf, post, senior, tell } from './kit';

const CRACK = 'THE CRACKDOWN';
const cd = (s: Stage) => cdOf(s.w, s.x);
/** It has been decided already, or there is nobody to decide it for. */
const gone = (s: Stage) => { const c = cd(s); return !c || c.ended || !outfitOf(s.w); };
const given = () => new NotePart(() => -1);
const somebody = () => new PersonPart({ age: [0, 130], anywhere: true });
const prosecutor = (optional = false) => new Fixed((w, x) => cdOf(w, x)?.lead, optional);
const hold = (s: Stage) => { const c = cd(s), o = outfitOf(s.w); return c && o ? politicalHold(s.w, o.id, c.level) : 0; };
const broke = (n: (s: Stage) => number) => (s: Stage) => { const o = outfitOf(s.w); return o && o.cash >= n(s) ? undefined : 'The family does not have it'; };

// ---------------------------------------------------------------- the announcement

const asBoss = (s: Stage) => isBoss(s.w) && !!cd(s) && !!outfitOf(s.w);
const asSenior = (s: Stage) => !asBoss(s) && senior(s.w);
const asLow = (s: Stage) => !asBoss(s) && !senior(s.w);
const stance = (k: CrackStance) => [tell((s) => setStance(s.c, cd(s)!, k))];

const crackdown = letter('crackdown', {
  needs: ['people of his own'],
  formula: EVENT, stamp: CRACK, art: 'court', domain: 'law',
  cast: { cd: given(), lead: prosecutor(true), honest: trait('lead', (q) => has(q, 'honest')), post: new NotePart(({ w }) => post(w)) },
  title: '{wrcd}',
  words: `[lead? {wrtitle} {lead.full}|The {wrtitle}] stood on the courthouse steps with {wrforce} behind [lead? {lead.him}|him] and named {wrtarget} as the reason. [honest? People who have tried say {wrleadhe} cannot be bought.|Nobody knows yet what this one costs.] The reason given: {wrwhy}. [post:boss? The men at the table are waiting to hear how you mean to meet it.|][post:senior? Your crew is looking at you to see whether to be frightened.|][post:low? At the club the old men say it has happened before, and that the ones who keep their mouths shut are the ones who come through it.|]`,
  answers: {
    lie_low: { if: asBoss, say: `"We go quiet. Close what they can see."`, hint: 'Income falls. With nothing to photograph, the papers lose interest, and the inquiry loses its will.', does: stance('lie_low'), ends: '{wrsaid}' },
    buy: { if: asBoss, say: `"Find the man on that task force with a price."`, hint: 'Envelopes. A man inside warns you of raids and loses files.', does: stance('buy'), ends: '{wrsaid}' },
    feed: { if: asBoss, say: `"Give them somebody else."`, hint: 'There are gangs in this city who would look better in the newspapers than we do.', does: stance('feed'), ends: '{wrsaid}' },
    strings: { if: asBoss, say: `"Call our friends at City Hall."`, hint: 'The mayor, the council and the editorial page can starve an inquiry.', does: stance('strings'), ends: '{wrsaid}' },
    fight: { if: asBoss, say: `"Let them come."`, hint: 'Nothing closes. People will die in the street, some of them police.', does: stance('fight'), ends: '{wrsaid}' },
    quiet: {
      if: asSenior, say: `"Close the crew's games for a while."`, hint: 'Less money; less to raid.',
      does: [tell((s) => {
        const o = outfitOf(s.w)!, p = s.you; let n = 0;
        for (const v of s.w.venues) if (v.owner === o.id && v.racket && (v.manager === p.id || P(s.w, v.manager)?.capo === p.id) && !(v.closedUntil && v.closedUntil > s.w.day)) { v.closedUntil = s.w.day + 60; n++; }
        return n ? `${n} of your crew's places closed their doors for two months. The task force photographed locked doors.` : 'Your crew has nothing open worth closing.';
      })],
      ends: '{wrsaid}',
    },
    wait: { if: asSenior, say: `"Wait for word from the boss."`, ends: '' },
    head: { if: asLow, say: `"Keep your head down."`, hint: 'Less heat on you.', does: [new Heat(-12)], ends: 'You stopped going to the club. You went to work, came home, ate what you were given, and went to Mass on Sunday and sat in the front where the cameras could see you.' },
    help: {
      if: asLow, say: `"Tell {wrover} you will do whatever is needed."`, hint: 'Standing, and work on your board.',
      does: [new Standing(3), (s: Stage) => { s.x.job = offerWarJob(s.c, 'crackdown') ? 1 : 0; }],
      goes: [
        { when: (s) => s.n('job') === 1, ends: '{wrover} looked you up and down, and grunted, and said {wroverhe} would remember it. {Wroverhe} says that about most things. {Wroverhe} is usually right. There is work on your board.' },
        { ends: '{wrover} looked you up and down, and grunted, and said {wroverhe} would remember it. {Wroverhe} says that about most things. {Wroverhe} is usually right.' },
      ],
    },
    nothing: { if: asLow, say: 'Say nothing to anybody.', ends: '' },
  },
  auto: 'lie_low',
  choice: (s) => {
    const o = outfitOf(s.w); if (!isBoss(s.w) || !o) return undefined;
    const c = (s.w.crackdowns ?? []).find((y) => !y.ended && y.target === o.id); if (!c) return 'lie_low';
    return politicalHold(s.w, o.id, c.level) > 0.6 ? 'strings' : o.cash > 8000 ? 'buy' : 'lie_low';
  },
}, {
  shut: { strings: (s) => (hold(s) > 0.3 ? undefined : 'Nobody at City Hall owes you enough') },
  moot: (s) => (gone(s) ? '' : undefined),
});

// ---------------------------------------------------------------- a man on the task force

const inside = letter('cd_inside', {
  formula: EVENT, stamp: CRACK, art: 'envelope', domain: 'law',
  cast: { cd: given(), agent: somebody() },
  title: 'A man with a debt',
  words: `A bookmaker who owes the family a kindness, and sweats when he says it, says that {agent.full} of {wrcd} {wrweakness}. {agent.He} would never take an envelope from a stranger. {agent.He} might take one from a friend of a friend, in a church, in cash, in a hymnal.`,
  gone: 'There is nobody left on the task force worth trying.',
  answers: {
    buy: { say: `"Send {agent.him} an envelope." ({wrbuy}, then a monthly one)`, hint: `About {wrodds} in 100 that {agent.he} takes it. If not, {agent.he} reports it.`, does: [tell((s) => tryBuy(s.c, cd(s)!, outfitOf(s.w)!, s.you, s.n('agent')))], ends: '{wrsaid}' },
    leave: { say: `"Leave it alone."`, hint: 'A bought man can be found out, and then he talks.', ends: 'You let it alone. The bookmaker shrugged.' },
  },
  auto: 'leave',
  choice: (s) => { const o = outfitOf(s.w), c = cd(s); return o && c && o.cash > buyCost(c) * 3 ? 'buy' : 'leave'; },
}, {
  shut: { buy: broke((s) => (cd(s) ? buyCost(cd(s)!) : 0)) },
  moot: (s, key) => (key !== 'leave' && gone(s) ? '' : undefined),
});

// ---------------------------------------------------------------- the witness

const lean = (how: 'pay' | 'scare' | 'kill') => [tell((s) => leanOnWitness(s.c, cd(s)!, outfitOf(s.w)!, s.you, s.n('witness'), how))];

const witness = letter('cd_witness', {
  formula: EVENT, stamp: CRACK, art: 'court', domain: 'law',
  cast: { cd: given(), witness: somebody(), ours: new ReasonPart({ yes: ({ w }, x) => w.people[Number(x.witness)]?.outfitId === cdOf(w, x)?.target }, true) },
  title: '{witness.full}',
  words: `The grand jury in {wrcase} case has a witness: {witness.full}, who [ours? used to sit at your table and eat your veal|saw something and has decided to remember it]. {witness.He} lives on {wrstreet.witness} with {witness.his} mother and takes the same bus every morning, and reads the sports page standing up.`,
  gone: 'The witness is beyond reach.',
  answers: {
    pay: { say: `"An envelope and a ticket to Florida." ($1,500)`, hint: 'Most people like Florida. Some people take the envelope to the task force.', does: lean('pay'), ends: '{wrsaid}' },
    scare: { say: `"Two men outside the building, every night."`, hint: 'Nobody says a word. Some witnesses forget. Some go to the newspapers.', does: lean('scare'), ends: '{wrsaid}' },
    kill: { say: `"The witness does not testify."`, hint: 'A dead witness is front-page news, and a federal matter.', does: lean('kill'), ends: '{wrsaid}' },
    leave: { say: `"Leave it. Let the lawyers earn their money."`, ends: 'You let the lawyers worry about it.' },
  },
  auto: 'scare',
  choice: (s) => (has(meOf(s.w), 'cruel') ? 'kill' : 'scare'),
}, {
  shut: { pay: broke(() => 1500) },
  moot: (s, key) => (key !== 'leave' && gone(s) ? '' : undefined),
});

// ---------------------------------------------------------------- the man himself

const theLead = letter('cd_lead', {
  needs: ['people of his own'],
  formula: EVENT, stamp: CRACK, art: 'street', domain: 'law',
  cast: { cd: given(), lead: prosecutor(), routine: new NotePart(({ w }, x) => (cdOf(w, x)?.routine ? 'yes' : 'no')) },
  title: `{lead.full}'s mornings`,
  words: `[routine:yes? Your people have done their work.|A cab driver who owes the family a favour has noticed something.] {lead.full} walks from {lead.his} house on {wrstreet.lead} to the subway at a quarter to seven every morning, alone, with a newspaper under {lead.his} arm and a lunch in a paper bag. {lead.He} has refused a bodyguard twice. {wrcd} is {lead.his} life; without {lead.him} it is a room full of files. The men at the table say nothing. They are waiting to see whether you will.`,
  answers: {
    do: {
      say: `"Do it."`,
      hint: [[(s) => !!cd(s)?.routine, 'If it works and nobody can tie it to you, the inquiry has no head. If they can, every family in the city pays for it. You know the route; the odds are better.'], [(s) => !cd(s)?.routine, 'If it works and nobody can tie it to you, the inquiry has no head. If they can, every family in the city pays for it.']],
      does: [tell((s) => hitTheLead(s.c, cd(s)!, outfitOf(s.w)!, s.you))], ends: '{wrsaid}',
    },
    wait: { say: `"Not yet."`, ends: 'You let it sit, and picked up the bread, and passed it.' },
    never: { say: `"Never. You do not shoot a prosecutor in this city."`, hint: 'The old men will respect it.', does: [new Name('honour', 3)], ends: 'You said it at the table, loud, so that everybody heard it. Some of them were relieved. One of them crossed himself and then looked around to see who saw.' },
  },
  auto: 'wait',
  choice: () => 'wait',
}, { moot: (s) => (gone(s) ? '' : undefined) });

// ---------------------------------------------------------------- somebody else for the newspapers

const family = (s: Stage) => s.w.outfits[s.n('rival')]?.kind === 'family';

const feed = letter('cd_feed', {
  needs: ['people of his own'],
  formula: EVENT, stamp: CRACK, art: 'paper', domain: 'law',
  cast: { cd: given(), rival: given(), dope: new NotePart(({ w }, x) => (w.outfits[Number(x.rival)]?.narcotics ? 'yes' : 'no')) },
  title: 'A gift for the task force',
  words: `{wrrival} have been [dope:yes? moving heroin|running guns and numbers] through {wrturf}, and they are loud about it, with new cars and a new tailor, and a man on the radio. Your people know where they keep it. A man at {wrcd} would be very glad to know too, and would not have to be told who said so.`,
  answers: {
    feed: {
      say: `"Give them the address."`,
      hint: [[family, 'The task force gets a better story than you. They are a family of the table: if it is known, the table will not forgive it.'], [(s) => !family(s), 'The task force gets a better story than you. If they find out who sent it, they will want blood.']],
      does: [tell((s) => feedRival(s.c, cd(s)!, outfitOf(s.w)!, s.w.outfits[s.n('rival')], s.you))], ends: '{wrsaid}',
    },
    leave: { say: `"We do not do the government's work."`, hint: 'Some things are not done.', does: [new Name('honour', 2)], ends: 'You let it go. Some things are not done, and your father would have spat on the floor to say so.' },
  },
  auto: 'feed',
  choice: (s) => { const r = s.w.outfits[s.n('rival')]; return r && r.kind !== 'family' ? 'feed' : 'leave'; },
}, { moot: (s) => (gone(s) || !s.w.outfits[s.n('rival')] ? '' : undefined) });

// ---------------------------------------------------------------- City Hall

const strings = letter('cd_strings', {
  formula: new Offer('who'), stamp: CRACK, art: 'envelope', domain: 'law',
  cast: { cd: given(), who: new Friend(), her: trait('who', (q) => q.sex === 'f'), level: new NotePart(({ w }, x) => cdOf(w, x)?.level ?? 'city') },
  title: 'A friend at City Hall',
  words: `[who? {who.full}, who has had your envelopes,|A man whose envelope you have paid] asks to see you [her? on a bench by the river, with a dog that belongs to somebody else. She has nothing in her hands and wants you to notice it.|in a steam room, where neither of you is wearing anything that could hold a wire. He wears a towel and a gold watch, and sweats on both.] [level:federal? {wrhe} knows a senator who would like to ask the Justice Department why so much money is being spent in one city.|The council's finance committee, {wrhe} says, could find the inquiry's budget excessive. The editorial page could ask what it has found.] It would cost something extra.`,
  answers: {
    pull: { is: 'take', say: `"Do it." ($1,000)`, hint: 'The inquiry loses money, men and patience. An honest columnist may notice who asked.', does: [tell((s) => pullStrings(s.c, cd(s)!, outfitOf(s.w)!, s.you))], ends: '{wrsaid}' },
    leave: { is: 'refuse', say: `"Not now."`, ends: 'You thanked {wrhim}, and left first.' },
  },
  auto: 'pull',
  choice: (s) => { const o = outfitOf(s.w); return o && o.cash > 3000 ? 'pull' : 'leave'; },
}, {
  shut: { pull: broke(() => 1000) },
  moot: (s, key) => (key !== 'leave' && gone(s) ? '' : undefined),
});

// ---------------------------------------------------------------- the telephone at midnight

const raid = (how: 'move' | 'burn' | 'leave') => [tell((s) => answerRaid(s.c, cd(s)!, s.n('venue'), how))];

const raided = letter('cd_raid', {
  formula: EVENT, stamp: 'A TELEPHONE CALL', art: 'telephone', domain: 'law',
  cast: { cd: given(), venue: new PlacePart() },
  title: 'A raid on {venue.name}',
  words: `The telephone at midnight, and a voice you know, whispering, with a baby crying behind it: {wrcd} goes into {venue.name} on {venue.street} at six in the morning, with warrants and a photographer. The books are in the back. So is the money.`,
  answers: {
    move: { say: `"Move the books and the money tonight."`, hint: 'They find coffee cups and a calendar with a saint on it.', does: raid('move'), ends: '{wrsaid}' },
    burn: { say: `"Burn it to the ground before they get there."`, hint: 'Nothing to find, and nothing to earn for a long while.', does: raid('burn'), ends: '{wrsaid}' },
    leave: { say: `"Let them come. There is nothing there they can use."`, hint: 'They padlock it, and whoever runs it goes downtown.', does: raid('leave'), ends: '{wrsaid}' },
  },
  auto: 'move',
  choice: () => 'move',
}, { moot: (s) => { const c = cd(s); return !c || c.ended ? '' : undefined; } });

// ---------------------------------------------------------------- two men on the pavement

const squeeze = letter('cd_squeeze', {
  formula: EVENT, stamp: CRACK, art: 'street',
  cast: { cd: given(), capo: new Over('capo', { anywhere: true }) },
  title: 'Two men in grey suits',
  words: `Two men in grey suits and brown shoes stopped you outside [a mother living? your mother's|your] building on {wrstreet}. They knew your name, {wrover}'s name and the name of [a man? the girl you took dancing on Saturday, and what she drinks|the fellow you went dancing with on Saturday, and what he drinks]. {wrcd}, they said, would like to talk to you. You could come in by yourself, or with handcuffs. One of them held out a card.`,
  answers: {
    nothing: { say: `"I don't know what you're talking about."`, hint: 'Walk away. They will remember your face.', does: [new Heat(5)], ends: 'You walked away. You could feel them watching you to the corner, and the back of your shirt was wet before you got there.' },
    capo: {
      say: `"(Tonight) Tell {wrover} every word."`, hint: '{wrover} will trust you more.', does: [new Esteem('capo', 'warned_boss', 12), new Standing(2)],
      goes: [
        { when: (s) => s.x.capo !== undefined, ends: '{capo} listened to every word, poured you a drink, and said you had done the right thing.' },
        { ends: 'You told the family. They remembered it.' },
      ],
    },
    lawyer: { say: `"Talk to my lawyer." ($300)`, hint: 'They lose interest in men with lawyers, a little.', does: [(s: Stage) => { s.you.wealth -= 300; }, new Heat(-6)], ends: 'Your lawyer called them the next morning, and shouted a good deal, and charged you for the shouting. They did not call back.' },
    card: {
      say: 'Take the card.', hint: 'Just the card. You can always throw it away. Somebody may have seen you take it.',
      goes: [
        { when: (s) => !!cd(s) && s.you.outfitId !== null, odds: 0.4, does: [(s: Stage) => suspect(s.c, s.you.outfitId!, s.you.id, 18, 'was seen taking an agent\'s card')], ends: 'You put the card in your pocket. Across the street, a man from your own crew was buying a newspaper, and looking at you over the top of it.' },
        { ends: 'You put the card in your pocket. It is still there.' },
      ],
    },
  },
  auto: 'nothing',
}, { shut: { lawyer: (s) => (s.you.wealth >= 300 ? undefined : 'You do not have it') } });

// ---------------------------------------------------------------- the end of it

const end = letter('cd_end', {
  formula: EVENT, stamp: CRACK, art: 'paper', domain: 'notices',
  cast: { cd: given(), won: new NotePart(({ w }, x) => (cdOf(w, x)?.outcome === 'victory' ? 'yes' : 'no')) },
  title: '{wrcd} {wrend}',
  words: `{wrlast} [won:yes? The family is smaller than it was, and every man at the table knows which chairs are empty.|The detectives outside your places got into their cars one morning and did not come back, and the guy at the newsstand who was paid to watch them sold his stand.]`,
  answers: { ok: { say: 'Go on' } },
  auto: 'ok',
});

export const CRACKDOWN_CARDS = [crackdown, inside, witness, theLead, feed, strings, raided, squeeze, end];
