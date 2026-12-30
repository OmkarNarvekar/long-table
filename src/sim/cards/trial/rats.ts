// Who is talking: the signs of it, the man who was, the tests, the offer in the car, and the morning that it is you.
import { murder } from '../../acts';
import { activeInformant, flip, killedAsRat, startTest } from '../../informants';
import { noteKilling } from '../../knows';
import { ensureLaw, witnessProtection } from '../../law';
import { members } from '../../outfits';
import { startScheme } from '../../schemes';
import { addHeatTo } from '../../events';
import { PersonPart } from '../../directors/parts';
import { bumpGen, isAlive, P, skill } from '../../world';
import type { Stage } from '../stage';
import { came, given, hands, Matter, merciful, outfit, suspects, theCase } from './kit';

const named = () => new PersonPart({ age: [0, 120], anywhere: true });
/** The first of the soldiers and capos, shoots him. */
const driven = (s: Stage, ...not: number[]) => hands(s, ...not)[0];

// ---------------------------------------------------------------- somebody is talking

const living = (s: Stage) => suspects(s).filter((id) => isAlive(s.w.people[id]));
const any = (s: Stage) => suspects(s).length > 0;

const ratSign = new Matter('rat_sign', {
  stamp: 'A RAT', art: 'telephone', domain: 'law',
  choice: () => 'watch',
  cast: { names: given(), text: given() },
  title: `Somebody is talking`,
  words: `{text} {trialnames}. One of them, or none of them.`,
  answers: {
    watch: { say: `"Keep your eyes open."`, hint: `Nothing yet.`, ends: '' },
    test: {
      if: any, say: `"Feed each of them a different story."`, hint: `Takes a month or two. Can be noticed.`,
      does: [(s) => {
        const ids = living(s); if (!ids.length) return;
        s.w.player.ap = Math.max(0, (s.w.player.ap ?? 0) - 2);
        s.x.told = startTest(s.c, s.you, ids.slice(0, 3));
      }],
      ends: `{trialtold}`,
    },
    kill: {
      if: any, say: `"It was {trialfirst}. Take care of it."`, hint: `If you are wrong, you have killed a loyal man, and the real one is still talking.`,
      does: [(s) => {
        const ids = living(s); if (!ids.length) return;
        const r = s.w.people[ids[0]], o = outfit(s);
        const shooter = o ? members(s.w, o).filter((m) => (m.rank === 'soldier' || m.rank === 'capo') && !m.inside && !ids.includes(m.id) && m.id !== s.you.id)[0] : undefined;
        if (!shooter || !r) { s.x.out = 'nobody'; return; }
        killedAsRat(s.c, o!.id, r);
        murder(s.c, shooter, r, {}); noteKilling(s.w, s.you, shooter, r);
        s.x.out = 'done'; s.x.gun = shooter.id; s.x.gone = r.id;
      }],
      goes: [
        { when: came('nobody'), ends: `There was nobody to send.` },
        { when: came('done'), ends: `{trialgone} went for a drive with {trialgun}.` },
        { ends: '' },
      ],
    },
  },
  auto: 'watch',
});

// ---------------------------------------------------------------- it is certain now

const rat = (s: Stage) => s.p('rat')!;
const file = (s: Stage) => activeInformant(s.w, rat(s).id) ?? (s.w.informants ?? []).find((i) => i.person === rat(s).id);

const ratFound = new Matter('rat_found', {
  stamp: 'A RAT', art: 'telephone', domain: 'law',
  choice: (s) => (merciful(s) ? 'away' : 'kill'),
  cast: { rat: named() },
  title: `{rat} was talking`,
  words: [`It is certain now. {rat.full} has been talking to the law. Every man at the table is going back over everything he ever said in front of {rat.him}. They are looking at you.`, `Somebody saw the file, and somebody else saw the signature. It's {rat.full}. There's nobody at the table who hasn't told {rat.him} something, and they've all gone quiet, trying to remember what. They're waiting for you to say something.`, `It was {rat.full}. {rat.He} was in a car with two of them on Tuesday, eating a sandwich that they'd bought {rat.him}. The man who saw it has told it three times now, and each time the table has looked at the empty chair and then at you.`],
  answers: {
    kill: {
      say: `"{rat} goes for a drive."`, hint: `The old answer.`,
      does: [(s) => {
        const r = rat(s), shooter = driven(s, r.id);
        if (!shooter) { s.x.out = 'nobody'; return; }
        killedAsRat(s.c, outfit(s)!.id, r); murder(s.c, shooter, r, {}); noteKilling(s.w, s.you, shooter, r);
        s.x.gun = shooter.id;
      }],
      goes: [{ when: came('nobody'), ends: `There was nobody to send.` }, { ends: `{rat} went for a drive with {trialgun}.` }],
    },
    away: {
      say: `"Send {rat.him} away. Never say {rat.his} name again."`, hint: `Merciful, and some will call it weak.`,
      does: [(s) => { const r = rat(s), inf = file(s); r.outfitId = null; r.rank = 'none'; r.capo = undefined; bumpGen(s.w); if (inf) inf.burned = s.w.day; }],
      ends: [`{rat} left for Florida with one suitcase.`, `{rat} went that night. {rat.He} left the radio on and a pot in the sink, and nobody has asked for an address.`],
    },
    feed: {
      say: `"Keep {rat.him} close, and feed {rat.him} lies."`, hint: `What {rat.he} passes on now is worthless to them. Dangerous if {rat.he} notices.`,
      does: [(s) => {
        const r = rat(s), inf = file(s);
        if (inf) { inf.burned = s.w.day; for (const cs of s.w.cases ?? []) for (const e of cs.evidence) if (e.source === r.id) e.lost = true; }
        if (s.rng.chance(Math.max(0.1, skill(r, 'cunning') / 25))) { witnessProtection(s.c, r); s.x.out = 'noticed'; }
      }],
      goes: [
        { when: came('noticed'), ends: `{rat} noticed. {rat.He} was gone before the week was out, with two marshals.` },
        { ends: [`{rat} is still at the table, and everything {rat.he} hears is a story.`, `{rat} still has {rat.his} chair. People tell {rat.him} about a warehouse that isn't there, and {rat.he} nods and asks how to spell the street.`] },
      ],
    },
  },
  auto: 'kill',
}, { open: (s) => isAlive(s.p('rat')) && !!outfit(s) });

// ---------------------------------------------------------------- what came back

const testResult = new Matter('test_result', {
  stamp: 'THE TEST', art: 'telephone', domain: 'notices',
  cast: { text: given() },
  title: `The stories`,
  words: `{text}`,
  answers: { ok: { say: `Continue` } },
});

// ---------------------------------------------------------------- the car at the kerb

const flipOffer = new Matter('flip_offer', {
  stamp: 'AN OFFER', art: 'court',
  cast: { inv: given() },
  title: `An offer in a parked car`,
  words: [`A car pulled up beside you on the avenue and the back door opened. {trialdriver} said you could get in or not, but that you should hear what {trialleadhe} had to say. They have more on you than you thought. They want the men above you. Or beside you.`, `You'd stopped to look in a window, and there was somebody next to you in the glass. {trialdriver} had a car at the kerb with its back door open. What they have on you fills two boxes. They'd let you see the boxes. They want the men above you, or beside you, and they don't mind which you begin with.`],
  answers: {
    no: { say: `"I have nothing to say. Ever."`, hint: `The car drives away. The case goes on.`, ends: `You got out at the next corner.` },
    yes: {
      say: `"Keep talking."`, hint: `You become an informant. Your own case goes quiet. Every day after this, you could be found out.`,
      does: [(s) => { const inv = theCase(s); if (inv) flip(s.c, s.you, inv); }],
      goes: [
        { when: (s) => !theCase(s), ends: `You got out at the next corner.` },
        { ends: `You stayed in the car for an hour. Now there is a phone number you have memorised, and a man who calls you by your first name.` },
      ],
    },
  },
  auto: 'no',
});

// ---------------------------------------------------------------- they know

const deny = (s: Stage) => !!outfit(s) && s.rng.chance(0.25 + skill(s.you, 'presence') * 0.03);
/** The boss sends somebody. */
const sent = (s: Stage) => {
  const o = outfit(s), p = s.you; if (!o) return;
  const boss = P(s.w, o.boss);
  if (boss && boss.id !== p.id && isAlive(boss)) { const shooter = members(s.w, o).filter((m) => m.rank === 'soldier' && m.id !== p.id)[0] ?? boss; startScheme(s.c, 'murder', shooter, p, 'a rat'); }
};

const exposed = new Matter('exposed', {
  stamp: 'THE PAPERS', art: 'paper',
  title: `They know`,
  words: `Your name is in the paper this morning, on the wrong page, under a picture of a man who is not you. At the club the card game stopped when you came in, and a man you have known since school found something interesting on the ceiling. Nobody has called. The phone is very quiet.`,
  answers: {
    witsec: { say: `"Call the marshals."`, hint: `Witness protection. A new name, a new city. This story ends for you; your house goes on without you.`, does: [(s) => witnessProtection(s.c, s.you)], ends: '' },
    deny: {
      say: `"(Presence) Walk into the club and deny it."`, hint: `If they believe you, they believe you. If not.`,
      does: [(s) => {
        if (deny(s)) { const lw = ensureLaw(s.w), o = outfit(s)!; if (lw.suspicion[o.id]) lw.suspicion[o.id][s.you.id] = 30; s.x.out = 'believed'; return; }
        sent(s);
      }],
      goes: [
        { when: came('believed'), ends: `You looked every man in the eye. By the end of the night some of them were apologising.` },
        { ends: `Nobody believed you. Nobody said so, and two of them shook your hand a second too long.` },
      ],
    },
    run: {
      say: `"Run."`, hint: `Out of the family, out of the borough. Hunted.`,
      does: [sent, (s) => { const p = s.you; p.outfitId = null; p.rank = 'none'; p.capo = undefined; bumpGen(s.w); addHeatTo(p, 30); }],
      ends: `You left with what was in the safe and the clothes you had on.`,
    },
  },
  auto: 'witsec',
}, { noted: { deny: (s) => (skill(s.you, 'presence') < 9 ? 'Presence 9' : undefined) } });

export const RAT_CARDS = [ratSign, ratFound, testResult, flipOffer, exposed];
