// Whose word it was (chain.ts, hands.ts): the player gives orders, so somebody can name him; or he is the man in the middle; or he is
// asked to be the one who carries another man's word. The ways of dealing with it are the mechanic's own, in chainletters.ts.
import { act, cut, cutCost, cutOdds, stepUp, type Cut } from '../../chain';
import { askOdds, barred, cmdHand, HINT, kindly, LABEL, pay, playerCut, scene, slipOdds, tell, waysFor } from '../../chainletters';
import { NotePart, ReasonPart } from '../../directors/parts';
import { couldCarry, nameHand } from '../../hands';
import { activeInformant } from '../../informants';
import { infl } from '../../kit';
import { TONGUE, tongueOf } from '../../knows';
import { addEvidence, caseFor } from '../../law';
import { sendToPrison } from '../../prison';
import { raise } from '../../events';
import { nm } from '../../text';
import type { Person } from '../../types';
import { has, isAlive, isInside, loyalty, P, remember, skill, type Ctx } from '../../world';
import { YEAR } from '../../calendar';
import type { Cast } from '../../director';
import { EVENT } from '../formula';
import { Slight } from '../results';
import { addWords } from '../say';
import type { Stage } from '../stage';
import { Found, Given, matter, not, out, Past } from './kit';

const GONE = 'It had settled itself before the letter was opened.';
const card = matter({ formula: EVENT, waits: null, gone: GONE });
const usd = (n: number) => `$${n.toLocaleString('en-US')}`;
const pct = (n: number) => `${Math.round(n * 100)}%`;
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

/** The trail that the letter is about, while it is still being worked. */
const sc = (s: Stage) => scene(s.c, s.x);
const inv = new NotePart(() => 0);
/** The next one up from him on the trail. */
const upFrom = (c: Ctx, x: Cast) => { const t = scene(c, x)?.t, i = t ? t.path.indexOf(c.w.player.charId) : -1; return t && i >= 0 ? P(c.w, t.path[i + 1]) : undefined; };
const top = (c: Ctx, x: Cast) => { const t = scene(c, x)?.t; return t && P(c.w, t.path[t.path.length - 1]); };
const sawOdds = (s: Stage) => clamp(0.35 + (skill(s.you, 'cunning') - 7) * 0.05, 0.1, 0.9);
/** The men he could name to carry his word, the most loyal first. */
const men = (s: Stage): Person[] => Object.values(s.w.people).filter((q) => couldCarry(s.w, s.you, q)).sort((a, b) => loyalty(s.w, b.id, s.you.id) - loyalty(s.w, a.id, s.you.id)).slice(0, 3);
const abroad = (s: Stage) => cutCost(s.w, 'away', s.p('who')!);

addWords({
  splwhat: (s) => (s.x.inv === undefined ? '' : caseFor(s.w, s.n('inv'))?.trail?.what ?? ''),
  spltongue: (s) => { const v = s.p('who')!; return TONGUE[tongueOf(s.c, v)].replace('himself', v.sex === 'm' ? 'himself' : 'herself'); },
  splaskodds: (s) => pct(askOdds(s.c, s.p('by')!)),
  splasking: (s) => (sc(s) ? `They have been asking about ${sc(s)!.t.what} again, and you're the one who could tell them who wanted it.` : ''),
  splyears: (s) => String(s.x.years ?? 3),
  splabroad: (s) => usd(abroad(s)),
  splseeodds: (s) => pct(cutOdds(s.c, s.p('boss')!, s.p('who')!, 'away')),
  splslip: (s) => pct(slipOdds(s.c)),
  splsawodds: (s) => pct(sawOdds(s)),
  /** What the man who doesn't know him well forgets about him. */
  splforgot: (s) => { const m = P(s.w, s.you.spouse); return m && isAlive(m) ? `your middle name, or your ${m.sex === 'f' ? "wife's" : "husband's"} first one` : 'your middle name, or your birthday'; },
});

// ---------------------------------------------------------------- a right hand who has gone up

const handLost = card('hand_lost', {
  needs: ['capos in his outfit', 'soldiers', 'men who answer to him'],
  dated: true,
  cast: { who: new Past() },
  live: (s) => isAlive(s.p('who')),
  can: () => true,
  title: `{who} has been made capo`,
  words: `{who.full} is a capo now, and a capo doesn't carry another capo's word. From today you give your orders to your men yourself. {who.He} still knows what {who.he} carried for you. If you want somebody new to say it for you, it has to be one of your own soldiers. You don't have to decide today.`,
  more: (s) => Object.fromEntries(men(s).map((q) => [`n${q.id}`, { say: `Name ${nm(q)}`, hint: `${q.sex === 'm' ? 'He' : 'She'} carries your word from today.`, does: [out((t) => cmdHand(t.c, q.id))], ends: '{splout}' }])),
  answers: {
    hold: { say: 'Hold off', hint: 'Do your own talking for now. You can name somebody later, on the Department page.', ends: 'You will go on giving your orders yourself, and think about who.' },
  },
  auto: 'hold',
});
// ---------------------------------------------------------------- they are asking whose idea it was

const sign = card('chain_sign', {
  dated: true, domain: 'law',
  cast: { inv, who: new Given(), doer: new Found((c, x) => { const d = P(c.w, scene(c, x)?.t.path[0]); return d && d.id !== Number(x.who) ? d : undefined; }, true) },
  live: (s) => !!sc(s) && isAlive(s.p('who')),
  title: 'They are asking whose idea it was',
  over: { answers: { leave: 'Leave it' } },
  words: `Two detectives had a long lunch at the place across from the club and paid for it themselves, which nobody can remember happening. They were asking about {splwhat}. They know who did it. What they want now is who told [doer? {doer.full}|{who.him}] to. Somebody has been helping them, and you don't know who, or how far up they've got. You know this much: you said it to {who.full}, and to nobody else. {who} is the one {who.man} alive who can put your name to it.`,
  more: (s) => {
    const v = s.p('who')!;
    return Object.fromEntries(waysFor(s.c, v).map((h) => [h, { say: LABEL[h](s.c, v), hint: HINT[h](s.c, v), does: [out((t) => playerCut(t.c, t.p('who')!, h))], ends: '{splout}' }]));
  },
  shut: Object.fromEntries((['pay', 'away', 'carry', 'kin', 'kill'] as Cut[]).map((h) => [h, (s: Stage) => barred(s.c, s.p('who')!, h)])),
  answers: {
    leave: { say: `"{who}'s all right"`, hint: `Costs nothing. People say {who.he} {spltongue}.`, ends: `You left {who} alone. {who.He} waved to you from the barber's chair on Friday, with the sheet on.` },
  },
  auto: (s) => (isAlive(s.p('who')) && !barred(s.c, s.p('who')!, 'pay') ? 'pay' : 'leave'),
});

// ---------------------------------------------------------------- they only want one name

const squeeze = card('chain_squeeze', {
  dated: true,
  cast: { inv, up: new Found(upFrom), lead: new Found((c, x) => P(c.w, scene(c, x)?.inv.lead), true) },
  live: (s) => !!sc(s) && isAlive(upFrom(s.c, s.x)),
  title: 'They only want one name',
  over: { answers: { shut: 'Go in to dinner' } },
  words: `[lead? {lead.full}|A detective] was sitting on your front step when you got home, eating an apple. Somebody has already told [lead? {lead.him}|him] it was you who passed on the word about {splwhat}. [lead? {lead.He}|He] isn't even angry about it. "You didn't dream it up," [lead? {lead.he}|he] said. "Somebody told you. I only want the one name, and then you can go in to your dinner." The one name is {up.full}.`,
  answers: {
    shut: { say: '"Mind the cat on your way out"', hint: 'They keep what they have on you, and it stays with you. They may be back.', ends: 'You went in to your dinner. In the morning there was an apple core on the step.' },
    warn: {
      say: `Go and tell {up}`, hint: `{up.He} will think better of you for it. {up.He} will also know that you're the only thing between {up.him} and them.`,
      does: [(s) => {
        const up = s.p('up')!, at = sc(s)!;
        remember(s.w, up.id, s.you.id, { kind: 'esteem', act: 'came_and_said', w: 12 });
        const hard = has(up, 'cruel') || has(up, 'paranoid') || has(up, 'coward');
        if (s.rng.chance(hard ? 0.6 : 0.2)) raise(s.c, 'chain_kind', { inv: at.inv.id, by: up.id, how: hard && s.rng.chance(0.6) ? 'kill' : 'pay' });
      }],
      ends: `{up} thanked you, and asked who else you'd told, and then asked it again while {up.he} was pouring. "Nobody," you said, both times.`,
    },
    carry: {
      say: '"It was my idea"', hint: `You plead to it and do three to six years. It stops with you. {up} will owe you for it.`,
      does: [(s) => {
        const up = s.p('up')!, at = sc(s)!, c = s.c, p = s.you, y = c.rng.int(3, 6);
        s.x.years = y;
        at.t.end = c.w.day; at.t.how = 'cut'; (at.inv.worked ??= []).push(at.t.work);
        addEvidence(at.inv, 'witness', p.id, 6, c.w.day, 'his own word that it was his idea', p.id);
        remember(c.w, up.id, p.id, { kind: 'debt', act: 'carried_it', w: 34 });
        p.standing = Math.min(100, p.standing + 10);
        const o = up.outfitId !== null ? c.w.outfits[up.outfitId] : undefined, n = Math.round(1500 * infl(c.w) / 50) * 50;
        if (o && o.cash > n * 2) { o.cash -= n; p.wealth += n; (c.w.ledger ??= []).push({ day: c.w.day, line: `from ${nm(up)}, for the family`, amount: n }); }
        sendToPrison(c, p, 'coldwater', c.w.day + y * YEAR, 'something you said was your own idea', at.inv.id);
      }],
      ends: `You told the judge you'd thought of it in the bath. {splyears} years. {up} was in the back of the court with {up.his} hat off, and {up.he} was at your house before you were in the van.`,
    },
    name: {
      say: `"{up.full}"`, hint: 'You become an informant. Your own trouble goes quiet, and every day after this you could be found out.',
      does: [(s) => { const at = sc(s)!; stepUp(s.c, at.inv, at.t, s.you); }],
      ends: `You said it to the apple, more or less. [lead? {lead.He}|{you.He}] wrote it down, and spelled it right the first time, so they'd had it already and only wanted to hear it. Your dinner was cold.`,
    },
  },
  auto: 'shut',
});

// ---------------------------------------------------------------- he wants to take you fishing

// `how` is what he has in mind. The letter gives only his manners
const kind = card('chain_kind', {
  dated: true,
  cast: { inv, by: new Given(), how: new NotePart(() => 'none') },
  live: (s) => isAlive(s.p('by')),
  title: `{by} wants to take you fishing`,
  over: { title: 'A fishing trip', answers: { go: 'Leave it' } },
  words: `{by.full} has started being nice to you. [a mother living? {by.He} asked after your mother by name.] {by.He} held your coat. Now {by.he} wants the two of you to drive out to the island on Saturday, early, for the flounder. In all the time you've known {by.him} {by.he} has never mentioned a flounder. {splasking} [how:kill? When you came into the club {by.he} stopped talking, and the man {by.he} was talking to went out by the kitchen.] [how:pay? {by.He} asked if you were all right for money.] [!how:kill,pay? {by.He} has bought a new reel, and will show it to anybody who stands still.]`,
  answers: {
    go: { say: `"I'll bring the sandwiches"`, hint: 'It may be only fishing.', does: [out((s) => kindly(s.c, s.p('by')!, String(s.x.how), 'go', sc(s)?.inv))], ends: '{splout}' },
    ask: { say: `(Presence) Ask {by.him} what this is`, hint: `{splaskodds} that it clears the air. If not, {by.he} knows that you know.`, does: [out((s) => kindly(s.c, s.p('by')!, String(s.x.how), 'ask', sc(s)?.inv))], ends: '{splout}' },
    strike: { say: `Say yes, and get to {by.him} first`, hint: `You start arranging it. If you're wrong about {by.him}, you've killed a {by.man} for asking after your mother.`, does: [out((s) => kindly(s.c, s.p('by')!, String(s.x.how), 'strike', sc(s)?.inv))], ends: '{splout}' },
    law: {
      say: 'Ring the detective', hint: `You give them {by}, and you belong to them.`, if: (s) => !!sc(s) && !activeInformant(s.w, s.you.id),
      does: [out((s) => kindly(s.c, s.p('by')!, String(s.x.how), 'law', sc(s)?.inv))], ends: '{splout}',
    },
    run: { say: `Get out while it's dark`, hint: 'You leave the outfit tonight, with nothing. Nobody will look for you very hard.', does: [out((s) => kindly(s.c, s.p('by')!, String(s.x.how), 'run', sc(s)?.inv))], ends: '{splout}' },
  },
  auto: 'go',
});

// ---------------------------------------------------------------- you heard it before the boss did

const counsel = card('chain_counsel', {
  dated: true,
  cast: { inv, who: new Given(), boss: new Found(top) },
  live: (s) => !!sc(s) && isAlive(s.p('who')) && isAlive(top(s.c, s.x)),
  title: 'You heard it before the boss did',
  over: { answers: { tell: 'Leave it' } },
  words: `A clerk at the courthouse, who likes his Scotch and never has to buy it, tells you they're asking about {splwhat}, and that they've stopped asking who did it. They want who ordered it. You sat in the room when {boss} gave the word, and {boss.he} gave it to {who.full}. If {who} goes, it stops at {who.him}. If {who} stays, it goes on up to {boss}, and somebody will have to look after things. {boss} hasn't heard. {boss.He} is upstairs, asking where {boss.his} glasses are.`,
  answers: {
    tell: {
      say: `Go up and tell {boss.him}`, hint: `{boss.He} will thank you, and decide about {who} {boss.self}.`,
      does: [(s) => { const b = s.p('boss')!, v = s.p('who')!; remember(s.w, b.id, s.you.id, { kind: 'esteem', act: 'came_and_said', w: 14 }); act(s.c, sc(s)!.inv, b, v, true); }],
      ends: `{boss} listened to it standing at the window. "{who}," {boss.he} said. "I held {who.his} kid at the font." Then {boss.he} asked you to send somebody up, and to shut the door.`,
    },
    see: {
      say: `See to {who} yourself`, hint: `{splabroad} to send {who.him} abroad, {splseeodds} that {who.he} goes. {boss} will owe you more for hearing about it afterwards.`,
      does: [(s) => {
        const b = s.p('boss')!, v = s.p('who')!, p = s.you, w = s.w;
        if (p.wealth < cutCost(w, 'away', v)) { s.x.saw = 'broke'; return; }
        const r = cut(s.c, b, v, 'away');
        if (r.ok) { pay(s.c, cutCost(w, 'away', v), `a passage for ${nm(v)}`); remember(w, b.id, p.id, { kind: 'debt', act: 'came_and_said', w: 24 }); p.standing = Math.min(100, p.standing + 3); }
        s.x.saw = r.ok ? 'gone' : 'stayed'; s.x.out = tell(s.c, v, 'away', r);
      }],
      goes: [
        { when: (s) => s.x.saw === 'broke', ends: 'You do not have it.' },
        { when: (s) => s.x.saw === 'gone', ends: `{splout} You told {boss} on the Sunday, when it was done. {boss.He} took {boss.his} glasses off and looked at you, and put them back on.` },
        { ends: `{splout} You'll have to tell {boss} now, and tell {boss.him} that you tried.` },
      ],
    },
    open: {
      say: 'Say nothing about it', hint: `The way up to {boss} stays open, and there's a chair at the top of it. {splslip} that it comes back to you.`,
      does: [(s) => { s.w.metrics.leftOpen = (s.w.metrics.leftOpen ?? 0) + 1; }],
      goes: [
        { odds: (s) => slipOdds(s.c), does: [(s) => remember(s.w, s.p('boss')!.id, s.you.id, { kind: 'betrayal', act: 'kept_it_back', w: 32 })], ends: `You found {boss.his} glasses for {boss.him}, and said it was a quiet week. On Thursday the clerk had one more Scotch than usual and told {boss.him} the whole thing, and what day he'd told you.` },
        { ends: `You found {boss.his} glasses for {boss.him}. "Anything?" {boss.he} asked. You said it was a quiet week.` },
      ],
    },
  },
  shut: { see: (s) => (s.you.wealth < abroad(s) ? 'You do not have it.' : isInside(s.w, s.p('who')!) ? `{who.He} is locked up.` : undefined) },
  auto: 'tell',
});

// ---------------------------------------------------------------- somebody to carry his word

const patsy = new NotePart(() => 0);
/** He wants somebody who won't be missed, and there was one before. */
const before = new ReasonPart({ yes: (c, x) => Number(x.patsy) === 1 && (P(c.w, Number(x.by))?.handsLost ?? 0) > 0 }, true);
const first = new ReasonPart({ yes: (c, x) => Number(x.patsy) === 1 && !((P(c.w, Number(x.by))?.handsLost ?? 0) > 0) }, true);
const again = (s: Stage, saw: number) => raise(s.c, 'hand_offer2', { by: s.n('by'), patsy: s.n('patsy'), saw }, true);
const refused = new Slight('by', 'refused_carry', 4);

const offer = card('hand_offer', {
  dated: true,
  cast: { by: new Given(), patsy, before, unsaid: first },
  live: (s) => isAlive(s.p('by')),
  can: (s) => isAlive(s.p('by')) && s.p('by')!.outfitId === s.you.outfitId,
  title: `{by} wants somebody to carry {by.his} word`,
  over: { title: 'A quiet word', answers: { no: 'Leave it' } },
  words: `{by.full} doesn't want to be heard giving orders any more. When there's something serious to be done, {by.he}'ll tell you, and you'll tell whoever does it. You go on working like everybody else. People will see you coming out of {by.his} office, and that's worth something on the street. You'd also be the one {you.man} who can say what was said in there. [patsy:1? {by.He} asked who you had at home, and seemed pleased when it wasn't many.] [before? Nobody has mentioned the man who did it before you.] [unsaid? The two men who have been with {by.him} longest are studying their shoes.] [!patsy:1? {by.He} said {by.he}'d thought about it, and that there were men {by.he}'d known longer that {by.he} wouldn't ask. {by.He} told you which ones, too.]`,
  answers: {
    yes: {
      say: '"Who do I tell?"', hint: `A little standing for each serious order you carry. If the man you told talks, he names you. If you talk, you name {by.him}.`,
      goes: [
        { when: (s) => !couldCarry(s.w, s.p('by')!, s.you), ends: GONE },
        { does: [(s) => nameHand(s.w, s.p('by')!, s.you, s.n('patsy') ? 'patsy' : 'trust')], ends: `The first one came on the Monday. {by} said it into the sink with the tap running, and you said it again to a man in a parked car. It got shorter on the way.` },
      ],
    },
    why: {
      say: '(Cunning) "Why me?"', hint: `{splsawodds} that you see what {by.he} has in mind. You can still take it.`,
      goes: [
        { when: 'patsy:1', odds: sawOdds, does: [(s) => again(s, 1)], ends: `"Because you're reliable," {by.he} said, and couldn't remember {splforgot}. You've seen men picked for that before. They get picked because the funeral will be small.` },
        { when: not('patsy:1'), odds: sawOdds, does: [(s) => again(s, 1)], ends: `"Because the last time you were told to keep your mouth shut you kept it shut for a year and a half," {by.he} said, "and I only meant till Tuesday." {by.He} means it.` },
        { does: [(s) => again(s, 0)], ends: `"Why not you?" {by.he} said, and laughed, and you laughed. You're no further on.` },
      ],
    },
    no: { say: `"I'd only get it wrong"`, hint: `{by.He} will find somebody else, and think a little less of you.`, does: [refused], ends: `{by} said that was a pity, and looked past you, at the next man along.` },
  },
  auto: 'yes',
});

const can = (s: Stage) => isAlive(s.p('by')) && couldCarry(s.w, s.p('by')!, s.you);
const offer2 = card('hand_offer2', {
  cast: { by: new Given(), patsy, saw: new NotePart(() => 0) },
  live: (s) => isAlive(s.p('by')),
  can,
  title: `{by} is waiting for an answer`,
  over: { title: 'Somebody is waiting for an answer', answers: { no: '"Find somebody else"' } },
  words: [
    [['saw:1', 'patsy:1'], `{by.full} still wants you to carry {by.his} word. You think {by.he} wants somebody who won't be missed.`],
    [['saw:1', '!patsy:1'], `{by.full} still wants you to carry {by.his} word. You think {by.he} wants somebody {by.he} can trust, and has looked for one.`],
    ['!saw:1', `{by.full} still wants you to carry {by.his} word. You can't tell what {by.he} wants with you.`],
  ],
  answers: {
    yes: { say: '"All right"', hint: 'You carry the word. A little standing each time it is serious.', does: [(s) => nameHand(s.w, s.p('by')!, s.you, s.n('patsy') ? 'patsy' : 'trust')], ends: `You shook on it. {by}'s hand was dry and yours wasn't.` },
    no: { say: '"Find somebody else"', hint: `{by.He} will think a little less of you.`, does: [refused], ends: `{by} said to forget {by.he} asked. You could see {by.he} wasn't going to.` },
  },
  auto: 'yes',
});

// ---------------------------------------------------------------- the envelope that didn't go

const missed = card('carry_missed', {
  domain: 'notices',
  cast: { who: new Past(), n: new NotePart(() => 1), twice: new ReasonPart({ yes: (_c, x) => Number(x.n) >= 2 }, true) },
  live: (s) => isAlive(s.p('who')),
  can: () => true,
  title: `{who}'s family has had nothing this month`,
  over: { title: 'A family has had nothing this month', answers: { ok: 'Find the money' } },
  words: `{who.full} is doing your years, and the envelope you promised didn't go. You didn't have it to send. {who.His} people have been polite. [twice? That is twice. They have stopped being polite, and somebody has looked up the visiting hours.|They asked if it had been left with a neighbour.] After the third, {who.he} is likely to remember whose idea it was.`,
  answers: { ok: { say: 'Find the money' } },
  auto: 'ok',
});

export const CHAIN_CARDS = [handLost, sign, squeeze, kind, counsel, offer, offer2, missed];
