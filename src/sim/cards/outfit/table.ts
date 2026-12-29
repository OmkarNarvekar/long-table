// The rest of the family's business: the men who want things changed, the sit-down, the Commission, the campaigns, and the news.
import * as commission from '../../commission';
import * as family from '../../family';
import * as ops from '../../ops';
import * as seats from '../../seats';
import { NotePart } from '../../directors/parts';
import { he, him, He, nm, numberWord } from '../../text';
import { has, remember } from '../../world';
import { addWords } from '../say';
import { SceneCard } from '../scene';
import type { Stage, When } from '../stage';
import type { Answer } from '../card';
import { Desk, letter, usual, Whoever } from './kit';

const OUT = `[out? {out}]`;
const out = () => new NotePart(() => '', true);
const outfit = (s: Stage) => (s.you.outfitId === null ? undefined : s.w.outfits[s.you.outfitId]);

// ---------------------------------------------------------------- the factions

const faction = (s: Stage) => s.w.factions.find((y) => y.id === s.n('faction'));
const live: When = (s) => !!faction(s) && !faction(s)!.ended;
const leader = new Whoever(({ w }, x) => w.factions.find((y) => y.id === Number(x.faction))?.leader);

addWords({
  ofwant: (s) => { const f = faction(s); return f ? family.demandText(f) : 'change'; },
  ofwants: (s) => family.demandText(faction(s)!, s.w),
  ofcount: (s) => String(faction(s)?.members.length ?? 'several'),
  ofbehind: (s) => { const n = faction(s)!.members.length - 1, l = s.p('leader')!; return n < 1 ? 'alone' : n === 1 ? `with one man behind ${him(l)}` : `with ${numberWord(n)} men behind ${him(l)}`; },
  ofhats: (s) => { const n = faction(s)!.members.length - 1, l = s.p('leader')!; return n < 1 ? '' : n === 1 ? ` The man behind ${him(l)} keeps his on.` : ` The men behind ${him(l)} keep theirs on.`; },
});

const BLOWN = `It has already blown over.`;
const invite = letter('faction_invite', 'A QUIET WORD', 'alley', {
  domain: 'factions',
  cast: { faction: new NotePart(() => -1), leader, boss: new Whoever(({ w }, x) => w.outfits[w.factions.find((y) => y.id === Number(x.faction))?.outfit ?? -1]?.boss) },
  title: `A drink after the wake`,
  words: `[leader? {leader.full}|A man you know] buys you a drink after the wake, then another, and talks for an hour about how the family is run, and who is eating, and who is only being fed. [leader? {leader.He} never says what {leader.he} wants. {leader.He} does not have to|He never says what he wants. He does not have to]: {ofwant}. There are {ofcount} of them already.`,
  answers: {
    join: {
      say: `"Count me in."`, hint: `You stand with them. When they move, you move.`,
      goes: [
        {
          when: live,
          does: [(s) => { const f = faction(s)!; s.you.faction = f.id; f.members.push(s.you.id); remember(s.w, f.leader, s.you.id, { kind: 'bond', act: 'friends', w: 10 }); }],
          ends: `You are one of them now. You shook on it in the cloakroom, the only room in the hall without ears.`,
        },
        { ends: BLOWN },
      ],
    },
    decline: { say: `"I didn't hear any of this."`, hint: `Nothing gained. They will wonder about you.`, goes: [{ when: live, ends: `` }, { ends: BLOWN }] },
    report: {
      say: `[leader? "Tell the boss what {leader} said."|"Tell the boss what he said."]`, hint: `The boss will owe you. If they find out, they will want you dead.`,
      goes: [
        {
          when: ['boss', live],
          does: [(s) => {
            const boss = s.p('boss')!;
            remember(s.w, boss.id, s.you.id, { kind: 'debt', act: 'warned', w: 22 });
            if (s.rng.chance(0.35)) remember(s.w, faction(s)!.leader, s.you.id, { kind: 'betrayal', act: 'gave_up_plot', w: 40 });
          }],
          ends: `{boss} listened without interrupting and thanked you without smiling.`,
        },
        { when: live, ends: `` },
        { ends: BLOWN },
      ],
    },
  },
  auto: 'decline',
  choice: () => 'decline',
});

const steps: When = (s) => faction(s)?.demand === 'step_aside' && s.there('leader');
const stays: When = (s) => !(faction(s)?.demand === 'step_aside' && s.there('leader'));
const answer = (key: string) => (s: Stage) => {
  const f = faction(s), o = f ? s.w.outfits[f.outfit] : undefined;
  s.x.out = !f || !o || f.ended ? '' : family.answerDemand(s.c, o, f, key) ?? '';
};
const demand = letter('faction_demand', 'A QUIET WORD', 'alley', {
  domain: 'factions',
  cast: { faction: new NotePart(() => -1), leader, out: out() },
  title: `[leader? {leader.full} wants|They want] a word`,
  words: `[leader? {leader.full} comes to the table {ofbehind}. {leader.He} is respectful, and takes off {leader.his} hat to say it.{ofhats} {leader.He} wants you to {ofwants}. Nobody says what happens if you will not.]`,
  answers: {
    concede: {
      say: [[steps, `"Then come round here and sit in it."`], [stays, `"Fine. You will have it."`]],
      hint: [[['leader', steps], `You give up the chair, and there is no taking it back. {leader.full} is boss from tonight. You keep a seat at the table and the title of counsellor.`], [stays, `They get what they want. Some will call it wisdom, some weakness.`]],
      does: [answer('concede')], ends: OUT,
    },
    refuse: { say: `"No. And you can tell your friends I said it."`, hint: `They will remember being refused. If they are strong enough, they will come back.`, does: [answer('refuse')], ends: OUT },
    crush: {
      say: `[leader? "Break {leader.him} in front of {leader.his} friends."|"Break him in front of his friends."]`,
      hint: `Demote the leader. The others will be afraid. [leader? {leader.He} will be something worse.|The leader will be something worse.]`,
      does: [answer('crush')], ends: OUT,
    },
  },
  auto: 'refuse',
  choice: (s) => {
    const f = faction(s), o = outfit(s);
    if (!f || !o) return 'refuse';
    const said = family.aiAnswer(s.w, s.you, f, family.factionStrength(s.w, o, f), s.rng.next());
    // a stand-in can give away a good deal, but not the chair
    return f.demand === 'step_aside' && said === 'concede' ? 'refuse' : said;
  },
});

// ---------------------------------------------------------------- the sit-down

const war = (s: Stage) => s.w.wars.find((y) => y.id === s.n('war'));
const going: When = (s) => !!war(s) && !war(s)!.ended;
/** Whoever does the talking for the other side. */
const talker = (s: Stage) => { const w = war(s)!, o = s.w.outfits[w.a === s.you.outfitId ? w.b : w.a]; return Object.values(s.w.people).find((p) => p.outfitId === o?.id && p.rank === 'consigliere' && p.died === undefined); };
addWords({
  oftable: (s) => {
    const w = war(s);
    if (!w) return '';
    const n = w.losses.a + w.losses.b, q = talker(s), sub = q ? he(q) : 'he';
    return `A neutral table: a restaurant with the shutters down and the chairs still up on every table but two. ${n === 1 ? 'One man is' : `${n || 'No'} men are`} dead between ${s.w.outfits[w.a]?.name} and ${s.w.outfits[w.b]?.name}. The other side's consigliere has terms in ${q && q.sex === 'f' ? 'her' : 'his'} breast pocket. ${q ? He(q) : 'He'} has not taken them out yet. ${sub.charAt(0).toUpperCase()}${sub.slice(1)} is eating the bread.`;
  },
});
const sitdown = letter('sitdown', 'THE SIT-DOWN', 'table', {
  domain: 'war',
  cast: { war: new NotePart(() => -1), out: out() },
  title: `The sit-down`,
  words: `{oftable}`,
  answers: {
    peace: {
      say: `"Hear the terms. End it."`, hint: `Venues, money or a man may change hands. The killing stops.`,
      goes: [{ when: going, does: [(s) => { s.x.out = ops.sitDown(s.c, war(s)!); }], ends: `[out? The terms: {out}.]` }, { ends: `` }],
    },
    refuse: { say: `"We are not finished."`, hint: `The war goes on.`, goes: [{ when: going, ends: `You stood up first and left your napkin on the chair. That was the answer.` }, { ends: `` }] },
  },
  auto: 'peace',
  choice: (s) => {
    const w = war(s), o = outfit(s);
    if (!w || !o) return 'peace';
    const mine = w.a === o.id ? w.losses.a : w.losses.b, theirs = w.a === o.id ? w.losses.b : w.losses.a;
    return mine > theirs || (s.w.day - w.started) > 365 || !has(s.you, 'vengeful') ? 'peace' : 'refuse';
  },
});

// ---------------------------------------------------------------- the Commission

const count = (s: Stage, key: string) => String((JSON.parse(String(s.x[key])) as number[]).length);
addWords({
  ofmotion: (s) => (JSON.parse(String(s.x.motion)) as { text: string }).text,
  ofayes: (s) => count(s, 'ayes'),
  ofnays: (s) => count(s, 'nays'),
});
const cast = (vote: string) => (s: Stage) => { s.x.out = commission.castPlayerVote(s.c, String(s.x.motion), String(s.x.ayes), String(s.x.nays), vote) ?? ''; };
const vote = letter('commission_vote', 'THE COMMISSION', 'table', {
  domain: 'commission',
  cast: { motion: new NotePart(() => '{}'), ayes: new NotePart(() => '[]'), nays: new NotePart(() => '[]'), out: out() },
  title: `The Commission`,
  words: `A hotel in the mountains, the curtains drawn, the ashtrays full, and nobody has taken off his overcoat. The motion is to {ofmotion}. Around the table, {ofayes} for and {ofnays} against so far. They are waiting for you.`,
  answers: {
    aye: { say: `"Aye."`, does: [cast('aye')], ends: OUT },
    nay: { say: `"No."`, does: [cast('nay')], ends: OUT },
    abstain: { say: `"I abstain. Write down that I abstained."`, hint: `Nobody will thank you; nobody can blame you.`, does: [cast('abstain')], ends: OUT },
  },
  auto: 'abstain',
  choice: (s) => {
    const o = outfit(s);
    if (!o) return 'abstain';
    const pref = commission.prefer(s.c, JSON.parse(String(s.x.motion)), o, s.you);
    return pref > 0.8 ? 'aye' : pref < -0.8 ? 'nay' : 'abstain';
  },
});

// ---------------------------------------------------------------- the campaigns

const race = (s: Stage) => (s.w.elections ?? []).find((y) => y.id === s.n('election'));
addWords({
  ofoffice: (s) => race(s)!.office.replace(/^President, /, ''),
  ofrace: (s) => {
    const e = race(s);
    if (!e) return '';
    const seat = seats.seatsOf(s.w).find((y) => y.id === e.seat), p = s.you;
    const lines = e.candidates.map((cd) => { const q = s.w.people[cd.id]; const hold = seat && seat.holder === cd.id && p.outfitId !== null ? seats.holdOf(s.w, seat, p.outfitId) : undefined; return `${nm(q)}${seat?.holder === cd.id ? ', the incumbent' : ''}${cd.reformer ? ', running as a reformer' : ''}${hold && hold !== 'neutral' ? ` (${seats.HOLD_LABEL[hold].toLowerCase()} to you)` : ''}`; });
    return `The race for ${seats.officeName(e.office)} is between ${lines.join(' and ')}. Sound trucks cost money. So do ward captains and poll watchers, and so do the men who remind the right people to vote, with a hand on the shoulder.`;
  },
});
const DRAWER = `The family kept its money in the drawer.`;
function back(s: Stage, id: number) {
  const { c, w } = s, p = s.you, e = race(s), o = outfit(s);
  if (!e || !o || e.winner !== -1) { s.x.out = DRAWER; return; }
  const cd = e.candidates.find((y) => y.id === id);
  if (!cd) return;
  const cost = seats.electionCost(c.w, e);
  if (o.cash >= cost) o.cash -= cost; else o.clean -= cost - Math.max(0, o.cash), o.cash = Math.min(o.cash, 0);
  cd.backers.push(o.id);
  cd.share += Math.min(0.09, cost / 22000);
  const q = w.people[id];
  if (q) remember(w, q.id, p.id, { kind: 'debt', act: 'paid_for_campaign', w: 18 });
  s.x.out = `The money went out in envelopes to the district clubs, and by Friday every precinct captain had a new hat. ${q ? `${q.first} ${q.last} knows where it came from.` : ''}`;
}
/** One answer for each name on the ballot, so the answers are worked out. */
class Campaign extends Desk {
  answers(s: Stage): Record<string, Answer> {
    const e = race(s), o = outfit(s), cost = seats.electionCost(s.w, e);
    const backs = (e?.candidates ?? []).map((cd): [string, Answer] => [`back_${cd.id}`, {
      say: `"Put our money behind ${s.w.people[cd.id].last}."`, hint: `$${cost} from the family. Ward bosses, unions and papers you hold will push the same way.`,
      does: [(t) => back(t, cd.id)], ends: OUT,
    }]);
    return { ...Object.fromEntries(backs), ...super.answers(s) };
  }
  options(c: Parameters<Desk['options']>[0], x: Parameters<Desk['options']>[1]) {
    const s = this.stage(c, x), e = race(s), o = outfit(s), cost = seats.electionCost(s.w, e);
    return super.options(c, x).map((q) => (q.key.startsWith('back_') && o && o.cash + o.clean < cost ? { ...q, req: `$${cost}` } : q));
  }
}
const election = new Campaign('election', usual('ELECTION NIGHT', 'paper', {
  waits: 4, domain: 'seats', gone: DRAWER,
  cast: { election: new NotePart(() => -1), out: out() },
  title: [[(s) => !!race(s), `Election season: {ofoffice}`], [(s) => !race(s), `Election season`]],
  words: `{ofrace}`,
  answers: { none: { say: `"We stay out of it."`, hint: `Whoever wins will not owe you anything.`, ends: DRAWER } },
  auto: 'none',
  choice: (s) => {
    const o = outfit(s), e = race(s);
    if (!e || !o) return 'none';
    const pick = seats.preferredCandidateFor(s.w, e, o);
    return pick === undefined ? 'none' : `back_${pick}`;
  },
}));

// ---------------------------------------------------------------- the news

/** A letter that other code fills with its own words. */
const carries = () => ({ title: new NotePart(() => 'Word from the club'), text: new NotePart(() => 'Something has happened.') });
/** It says when it happened itself, if it wants to. */
class Bare extends SceneCard { protected date() { return ''; } }
const read = { ok: { say: `Continue` } };
const notice = new Bare('notice', usual('NOTICE', 'paper', { waits: 14, domain: 'notices', cast: carries(), title: `{title}`, words: `{text}`, answers: read }));
const opResult = letter('op_result', 'THE STREET', 'paper', { waits: 14, domain: 'notices', cast: carries(), title: `{title}`, words: `{text}`, answers: read });

export const TABLE_CARDS = [invite, demand, sitdown, vote, election, notice, opResult];
