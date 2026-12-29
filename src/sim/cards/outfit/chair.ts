// The table and the house: the envelopes, a new boss, a seat, the oath, somebody else's seat, and the head of the house in the ground.
import type { Cast } from '../../director';
import { fmtMonth, YEAR } from '../../calendar';
import { lostClaimants } from '../../events';
import { heirLine } from '../../heirs';
import { NotePart, Later } from '../../directors/parts';
import { age, isAlive, kinLabel, recompute, rel, remember, skill, type Ctx } from '../../world';
import { he, his, nm, numberWord } from '../../text';
import type { Person } from '../../types';
import { Bond, Dread, Esteem, Owes } from '../results';
import { addWords, speak } from '../say';
import type { Stage } from '../stage';
import { Desk, letter, Named, Somebody, usual, Whoever } from './kit';

const lost = (s: Stage): Person[] => lostClaimants(s.c, s.x as Record<string, number | string>);
const mine = (s: Stage) => s.n('boss') === s.you.id;
const theirs = (s: Stage) => !mine(s);

addWords({
  /** The ones who stood for the chair and lost. */
  ofstood: (s) => {
    const names = lost(s).map((l) => nm(l));
    if (!names.length) return '';
    const who = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0];
    return `${who} stood for it and lost, and shook your hand at the funeral with the right face on and a cold palm.`;
  },
  oftook: (s) => {
    const n = s.you.joined !== undefined ? (s.w.day - s.you.joined) / 365 : 0;
    return n >= 1.5 ? `It took you ${numberWord(Math.round(n))} years.` : n > 0 ? 'It took you a year, give or take.' : '';
  },
  ofdeed: (s) => (s.you.kills >= 1 ? 'There was the night nobody speaks about, and the old men had not forgotten it.' : (s.you.scores ?? 0) >= 3 ? 'There were the jobs, and the way they had been done.' : ''),
  ofdied: (s) => fmtMonth(s.p('dead')!.died ?? s.w.day),
  ofkilled: (s) => (s.p('dead')!.cause === 'murder' ? ', killed' : ''),
  /** What the heir is to the dead, if anything. */
  ofties: (s) => { const d = s.p('dead')!, h = s.p('heir')!; return kinLabel(s.w, h, d) ? `, ${his(d)} ${kinLabel(s.w, d, h) ?? 'heir'}` : ''; },
  ofgrudges: (s) => { const d = s.p('dead')!; return `Everything ${d.first} owed, everything ${he(d)} was owed, every grudge ${he(d)} carried, is yours now.${heirLine(s.w, s.p('heir')!, d, !!s.n('named'))}`; },
});

// ---------------------------------------------------------------- the envelopes

/** It was somebody else's hand in it, he says. */
function blame(s: Stage) {
  const { w, rng } = s, p = s.you, boss = s.p('boss')!;
  const r = rel(w, boss.id, p.id);
  const crew = Object.values(w.people).filter((q) => isAlive(q) && q.outfitId === p.outfitId && q.rank === 'soldier' && q.id !== p.id);
  const scape = crew.length ? rng.pick(crew) : undefined;
  if (scape && rng.chance(0.3 + skill(p, 'cunning') * 0.03)) {
    for (const m of r.mems) if (m.act === 'skimmed') m.subject = scape.id;
    r.mems = r.mems.filter((m) => m.act !== 'skimmed'); recompute(r);
    remember(w, boss.id, scape.id, { kind: 'betrayal', act: 'skimmed', w: 40 });
    s.x.scape = scape.id;
    return;
  }
  remember(w, boss.id, p.id, { kind: 'betrayal', act: 'skimmed', w: 25 });
}
const skimFound = letter('skim_found', 'THE ENVELOPES', 'envelope', {
  cast: { boss: new Somebody(), scape: new Later() },
  title: `{boss.name} knows`,
  words: `A man you know from the club leans in over the cards and says {boss.full} has been counting your envelopes twice. Twice! {boss.He} has not said a word to you about it. You would pay a hundred dollars to be shouted at.`,
  answers: {
    repay: {
      say: `"Here. What was short, and the same again on top."`, hint: `Costs $1,500. Buys some of the trust back.`,
      does: [(s) => { const r = rel(s.w, s.p('boss')!.id, s.you.id); s.you.wealth -= 1500; for (const m of r.mems) if (m.act === 'skimmed') m.w *= 0.4; recompute(r); }],
      ends: `{boss} put the envelope in {boss.his} coat without counting it, and asked after your mother.`,
    },
    wait: { say: `"I say nothing. Maybe {boss.he} forgets."`, hint: `Maybe {boss.he} will let it go. Maybe.`, ends: `You waited. Every time the phone rang you counted to three before you picked it up.` },
    blame: {
      say: `"(Cunning) Somebody on the crew has been dipping, boss. I have been meaning to say."`, hint: `Someone else will pay for it. You will know who.`,
      if: (s) => skill(s.you, 'cunning') >= 11,
      does: [blame],
      goes: [
        { when: 'scape', ends: `{scape.full} got the blame and swore on {scape.his} mother's grave. Nobody listened.` },
        { ends: `It did not work. Nobody on the crew would have it, and the boss did not laugh. It made it worse.` },
      ],
    },
  },
  auto: 'repay',
}, { blame: () => ({ req: 'Cunning 11' }) });
// ---------------------------------------------------------------- a new boss

const newBoss = letter('new_boss', 'THE TABLE', 'table', {
  domain: 'notices',
  cast: { boss: new Somebody(), dead: new Named(), lost: new NotePart(() => '', true) },
  title: [[mine, `The chair is yours`], [theirs, `{boss.name} takes the chair`]],
  words: [
    // the chair came to the player: nobody kisses anybody's ring but theirs
    [mine, `{dead.full} is in the ground, the lunch is eaten, and the table has given the chair to you. {ofstood} Every man in the outfit is doing his arithmetic, and some of them are doing it out loud. You have the head of the table now, and everything that goes with it, including a chair that wobbles.`],
    [theirs, `{dead.full} is in the ground and {boss.full} sits at the head of the table, already complaining about the chair. Every man in the outfit is doing his arithmetic. So are you.`],
  ],
  answers: {
    mercy: {
      say: `"Every man keeps his seat."`, if: mine,
      hint: [[(s) => lost(s).length > 0, `The men who stood against you will remember it. Some will call it weakness.`], [(s) => !lost(s).length, `The table will remember that you began with a quiet hand.`]],
      does: [new Esteem(lost, 'kept_his_seat', 8)], ends: ``,
    },
    iron: { say: `"Let them see who sits here."`, hint: `They will think twice. They will also remember it.`, if: mine, does: [new Dread(lost, 'laid_down_the_law', 10)], ends: `` },
    quiet: { say: `"Say nothing. Let the chair speak."`, hint: `Nothing gained, nothing given.`, if: mine, ends: `` },
    kiss: { say: `"Kiss {boss.his} ring."`, hint: `A bond with the new boss. Some will call it fast.`, if: theirs, does: [new Esteem('boss', 'spoke_for', 8), new Bond('you', 'friends', 6, 'boss')], ends: `` },
    distance: { say: `"I will see which way the wind blows."`, hint: `Nothing gained, nothing given.`, if: theirs, ends: `` },
    speak: {
      say: `"(Presence) Speak for {boss.him} at the table."`, hint: `{boss.He} will remember who spoke first.`,
      if: (s) => theirs(s) && skill(s.you, 'presence') >= 12,
      does: [new Owes('boss', 'spoke_for', 18), (s) => { s.you.standing += 5; }], ends: ``,
    },
  },
  auto: (s) => (mine(s) ? 'mercy' : 'kiss'),
}, { speak: () => ({ req: 'Presence 12' }) });

// ---------------------------------------------------------------- a seat, the oath, and somebody else's

const outfitBoss = new Whoever(({ w }) => { const p = w.people[w.player.charId], b = p.outfitId === null ? undefined : w.outfits[p.outfitId].boss; return b === p.id ? undefined : b ?? undefined; });

const promoted = letter('promoted', 'THE TABLE', 'table', {
  domain: 'notices',
  cast: { seat: new NotePart(() => 'capo'), over: outfitBoss },
  title: `Made {seat}`,
  words: `They told you at the table, in front of everybody, between the pasta and the fruit. {seat}. Men who would not look at you last year are buying you coffee, and one of them wants to ask about his cousin.`,
  answers: { ok: { say: `[over? "Thank {over.him}, and mean it."|"Thank them, and mean it."]` } },
});

const made = letter('made', 'THE OATH', 'church', {
  domain: 'notices',
  cast: { boss: new Named(), spoke: new Named(true) },
  title: `The oath`,
  words: `A back room over a bakery, a card with a saint on it, a pin for your finger. {boss.full} said the words and you said them back, and your voice came out higher than you wanted. [spoke? {spoke.full} had put your name up, and stood behind you while it was done.] {oftook} {ofdeed} You are a made {you.man}. Nobody can touch you now without asking first. Your hands are still shaking, and everybody is pretending not to notice.`,
  answers: {
    ok: {
      say: `"Burn the card in your palm and do not flinch."`,
      does: [(s) => {
        const p = s.you, o = p.outfitId !== null ? s.w.outfits[p.outfitId] : undefined;
        if ((!o || o.kind === 'family') && !p.traits.includes('made')) p.traits.push('made');
        if (p.rank === 'associate') p.rank = 'soldier';
      }],
    },
  },
});

const passedOver = letter('passed_over', 'THE TABLE', 'table', {
  cast: { chosen: new Somebody(), seat: new NotePart(() => 'capo') },
  title: `Passed over`,
  words: `{chosen.full} got it. [seat:made? The oath, the card, the pin.|The {seat}'s seat.] You waited longer. Everybody at the table knows you waited longer, and a couple of them are being very kind about it, which is worse.`,
  answers: {
    congratulate: {
      say: `"Congratulations, {chosen}. Well deserved."`, hint: `Grace. It costs nothing you can see.`,
      does: [new Esteem('chosen', 'spoke_for', 8), (s) => { const r = rel(s.w, s.you.id, s.p('chosen')!.id); for (const m of r.mems) if (m.act === 'passed_over') m.w *= 0.6; recompute(r); }],
      ends: ``,
    },
    nothing: { say: `"Say nothing."`, hint: `It goes into the book in your head.`, ends: `` },
  },
  auto: 'nothing',
});

// ---------------------------------------------------------------- the house goes on

const SCHOOL = `The uncles and the old men kept the books and the envelopes and the feuds. {heir} went to school.`;
/** The answer that hands the house to the family also turns the autopilot on, and a card says nothing on the autopilot: it is said here. */
class Succession extends Desk {
  resolve(c: Ctx, x: Cast, key: string) {
    const was = c.w.player.auto, out = super.resolve(c, x, key);
    return out === undefined && key === 'regency' && !was && c.w.player.auto ? speak(this.stage(c, x), SCHOOL) : out;
  }
  protected date() { return ''; }
}
const succession = new Succession('succession', usual('THE HOUSE GOES ON', 'church', {
  ownPaper: true,
  cast: { dead: new Named(), heir: new Somebody(), named: new NotePart(() => 0, true) },
  title: `{dead.name} is gone`,
  words: `{ofdied}. {dead.full} is dead{ofkilled} at {dead.age}. The house goes on.\n\nYou are {heir.full}{ofties}. You are {heir.age}. {ofgrudges}`,
  answers: {
    ok: { say: `"Go on as {heir}."`, ends: `` },
    // a child at the head of the house: the family can keep it, the way it would have, until the child is grown
    regency: {
      say: `"Let the family keep the house until {heir} is sixteen."`, hint: `The years pass with your people deciding as you would have. You take it up again when {heir} is grown.`,
      if: (s) => age(s.w, s.p('heir')!) < 16,
      does: [(s) => { s.w.player.auto = true; s.w.player.regencyUntil = s.p('heir')!.born + Math.round(16 * YEAR); }],
      ends: SCHOOL,
    },
  },
  auto: 'ok',
}));

export const CHAIR_CARDS = [skimFound, newBoss, promoted, made, passedOver, succession];
