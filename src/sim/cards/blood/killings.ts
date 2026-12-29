// A death in the family, a try on his own life, and a plan of his own that is ready.
import * as acts from '../../acts';
import * as favours from '../../favours';
import * as hostility from '../../hostility';
import * as schemes from '../../schemes';
import * as variety from '../../variety';
import { Later, NotePart, ReasonPart } from '../../directors/parts';
import type { Cast } from '../../director';
import { him, nm } from '../../text';
import { age, getRel, has, houseMembers, isAlive, kinLabel, P, recompute, remember, skill, type Ctx } from '../../world';
import { EVENT } from '../formula';
import type { Stage } from '../stage';
import { asking, blow, Named, Victim } from './kit';

/** The street has a name, and it isn't the player's own. */
const accused = new ReasonPart({ yes: (c, x) => x.believed !== undefined && x.believed !== '' && Number(x.believed) !== c.w.player.charId }, true);
const standing = (s: Stage) => isAlive(s.p('believed'));
const deedOf = (s: Stage) => s.w.deeds.find((d) => d.id === Number(s.x.deed));

// ---------------------------------------------------------------- somebody of the house

/** Nothing said over the coffin. It is also what is left when the one he named has gone. */
const bury = {
  does: [(s: Stage) => { for (const m of houseMembers(s.w, s.you.houseId)) if (m.id !== s.you.id && has(m, 'proud')) remember(s.w, m.id, s.you.id, { kind: 'slight', act: 'insulted', w: 6 }); }],
  ends: `The family buried {victim.him} on a Thursday, in the rain, and half the street came back for the lunch. You said the prayers and nothing else. [a mother living? An aunt told your mother you had no feelings.|An aunt said you had no feelings.]`,
};
/** What the street said is put right: the grudge moves to the one who did it. */
const found = (s: Stage) => {
  const d = deedOf(s)!; d.known[s.you.id] = d.actor;
  return d;
};

const kinKilled = asking({ stamp: 'A DEATH IN THE FAMILY', art: 'church', waits: null }, { find: 'Cunning 8' })('kin_killed', {
  formula: EVENT,
  cast: {
    victim: new Victim(), believed: new Named({ optional: true }), accused,
    tie: new NotePart(({ w }, x) => kinLabel(w, w.people[w.player.charId], w.people[Number(x.victim)]) ?? '', true),
    way: new ReasonPart(['pier', 'van', 'morgue']),
    hname: new NotePart(({ w }, x) => { const b = P(w, Number(x.believed)); return b ? w.houses[b.houseId].name : ''; }, true),
    truth: new Later(), head: new Later(),
  },
  title: `{victim} is dead`,
  words: `They brought {victim.full} home [way:pier? under a sheet from the pier][way:van? in the back of a florist's van, with the lilies][way:morgue? from the morgue on First Avenue, in a suit somebody else had picked out]. [tie? {you.His} {tie}.] {victim} was {victim.age}.\n\nThe wake is loud, the way wakes are. The women sit with the body and cry in shifts, an aunt keeps count of who sent flowers and who only sent a card, and the men stand in the kitchen with their hats on, eating the sandwiches. [accused:yes? In the kitchen they are saying one name, and saying it low: {believed.full}.|In the kitchen nobody will say a name, and they talk louder about the weather to cover it.]`,
  answers: {
    swear: {
      if: ['accused:yes', standing], say: `"On {victim.his} coffin, I swear it. {believed.name} pays."`, hint: `{believed.full} becomes your nemesis. The family will remember you said it.`,
      goes: [
        {
          when: standing,
          does: [(s) => {
            const b = s.p('believed')!, v = s.p('victim')!;
            hostility.swearVendetta(s.c, s.you, b, hostility.definingMemory(s.w, s.you.id, b.id));
            for (const m of houseMembers(s.w, s.you.houseId)) if (m.id !== s.you.id && age(s.w, m) >= 8) remember(s.w, m.id, b.id, { kind: 'wound', act: 'killed_kin', w: 20, victim: v.id });
          }],
          ends: `{you.first} swore it on the coffin lid, in front of the whole family, and one of the aunts started to wail.`,
        },
        bury,
      ],
    },
    find: {
      if: (s) => skill(s.you, 'cunning') >= 8, say: `"Every man in that kitchen has a name. Let me find out whose is right."`, hint: `Cunning. Takes weeks; the street is not always right.`,
      does: [(s) => { const d = deedOf(s); if (d) { s.x.hit = s.rng.chance(0.3 + skill(s.you, 'cunning') * 0.03) ? 1 : 0; s.x.truth = d.actor; } }],
      goes: [
        { when: (s) => !deedOf(s), ends: `Nobody you asked knew anything, or nobody you asked would say.` },
        { when: (s) => !s.x.hit, ends: `Weeks of questions, a lot of free drinks, and nothing you could stand up in front of a priest. The street's version stands.` },
        {
          when: ['believed', (s) => s.x.truth !== s.p('believed')!.id],
          does: [(s) => {
            const d = found(s), b = s.p('believed')!, v = s.p('victim')!;
            const r = getRel(s.w, s.you.id, b.id);
            if (r) { r.mems = r.mems.filter((m) => m.deed !== d.id); recompute(r); }
            remember(s.w, s.you.id, d.actor, { kind: 'wound', act: 'killed_kin', w: 80, victim: v.id, deed: d.id });
          }],
          ends: `It was {truth.full}, and {believed.full} had nothing to do with it. The street had it wrong. So did you, at the top of your voice, in the kitchen.`,
        },
        {
          does: [(s) => { const d = found(s); remember(s.w, s.you.id, d.actor, { kind: 'wound', act: 'killed_kin', w: 20, victim: s.p('victim')!.id, deed: d.id }); }],
          ends: `It was {truth.full}. You have the name now from a man who saw it, and you can stop guessing.`,
        },
      ],
    },
    sitdown: {
      if: ['hname', standing], say: `"Get the old men to set a table with the {hname}s. We talk money before we talk blood."`, hint: `Blood money and a debt instead of more blood. Some will call it weakness.`,
      does: [(s) => { const b = s.p('believed'); if (b && isAlive(b)) s.x.head = (P(s.w, s.w.houses[b.houseId].head) ?? b).id; }],
      goes: [
        {
          when: standing,
          odds: (s) => { const head = s.p('head')!; return 0.4 + (has(head, 'merciful') ? 0.2 : 0) + (has(head, 'proud') ? -0.2 : 0); },
          does: [(s) => {
            const b = s.p('believed')!, v = s.p('victim')!, head = s.p('head')!, p = s.you;
            favours.grantFavour(s.c, head, p, 'large', `paid ${him(head)} blood money for ${nm(v)}`);
            const f = hostility.activeFeud(s.w, p.houseId, b.houseId);
            if (f) hostility.endFeud(s.c, f, 'sitdown', `${nm(p)} and ${nm(head)} sat down over ${nm(v)}'s death. Money changed hands, and a promise neither of them liked.`);
            acts.reconcile(s.c, p, head, 'in a priest\'s study');
          }],
          ends: `You paid, and the debt is in the book now. At the next Sunday dinner two of your uncles ate with their eyes on their plates.`,
        },
        {
          when: standing,
          does: [(s) => remember(s.w, s.you.id, s.p('head')!.id, { kind: 'humiliation', act: 'slapped_public', w: 20, witnesses: 4 })],
          ends: `{head.full} would not come to the table. The refusal came by a boy of about fourteen, who had it by heart and was chewing gum.`,
        },
        bury,
      ],
    },
    bury: { say: `"We bury {victim.him} Thursday. Nobody says a word."`, hint: `The family will notice what you did not say.`, ...bury },
  },
  auto: (s) => (s.p('believed') && has(s.you, 'forgiving') ? 'sitdown' : 'swear'),
});

// ---------------------------------------------------------------- a try on his own life

const walk = {
  does: [(s: Stage) => { s.you.rep.menace += 4; s.you.standing = Math.min(100, s.you.standing + 4); }],
  ends: `{you.first} [catholic? walked to Mass in the good hat and sat in the third row with {you.his} back to the door. The priest, who had heard, preached on the lilies of the field and kept looking at {you.him}.|walked down {street} in the good hat, in the middle of the morning, and did not once look behind.]`,
};

const survived = blow('AN ATTEMPT', 'car')('survived_attempt', {
  formula: EVENT,
  cast: { believed: new Named({ optional: true }), accused, truth: new Later() },
  title: `Someone tried`,
  words: `There is still glass from the car window in your collar, and your ears have not stopped ringing. The man at the garage says he has never seen a door look like that. [accused:yes? Everybody you trust says the same name, and says it before you ask: {believed.full}.|Nobody can tell you who sent them. Everybody has a theory, and no two match.]`,
  answers: {
    hit: {
      if: ['accused:yes', standing], say: `"{believed.name}? Then {believed.name} goes in the ground. This week."`, hint: [['men who answer to him', `A murder plot, already half in motion. Your men are angry enough.`], ['!men who answer to him', `A murder plot, already half in motion.`]],
      goes: [
        { when: standing, does: [(s) => { schemes.startScheme(s.c, 'murder', s.you, s.p('believed')!, 'answer').progress = 45; }], ends: `The boys are already asking which barber he uses, and when.` },
        walk,
      ],
    },
    dig: {
      say: `"Somebody paid for that. I want the name and the receipt."`, hint: `Cunning. You may learn it was not who they say.`,
      goes: [
        {
          when: (s) => !!deedOf(s), odds: (s) => 0.3 + skill(s.you, 'cunning') * 0.03,
          does: [(s) => { const d = found(s); s.x.truth = d.actor; remember(s.w, s.you.id, d.actor, { kind: 'wound', act: 'tried_to_kill', w: 50 }); }],
          ends: `It was {truth.full}. You write the name on a matchbook, then burn the matchbook.`,
        },
        { ends: `Hired men from out of town, two brothers from Albany, who have gone back to Albany. Nobody will tell you who bought them.` },
      ],
    },
    brave: { say: `[catholic? "Sunday I walk to Mass, front door, good hat, like nothing happened."|"Sunday I walk out, front door, good hat, like nothing happened."]`, hint: `Presence. The street respects a man who is not afraid. Or buries him.`, ...walk },
  },
  auto: (s) => (s.p('believed') ? 'hit' : 'brave'),
});

// ---------------------------------------------------------------- it is ready

const schemeOf = ({ w }: Ctx, x: Cast) => w.schemes.find((s) => s.id === Number(x.scheme));
const plan = (s: Stage) => schemeOf(s.c, s.x);

const schemeReady = blow('READY', 'car')('scheme_ready', {
  formula: EVENT,
  cast: {
    name: new NotePart((c, x) => { const s = schemeOf(c, x); return s ? schemes.describeScheme(c.w, s) : 'A plan'; }),
    line: new NotePart((c, x) => variety.readyLine(c.w, Number(x.scheme))),
    whom: new NotePart((c, x) => { const t = P(c.w, schemeOf(c, x)?.target); return t ? nm(t) : ''; }, true),
    crew: new NotePart((c, x) => {
      const s = schemeOf(c, x);
      return s && s.accomplices.length ? `${s.accomplices.map((id) => c.w.people[id]?.first).filter(Boolean).join(' and ')} ${s.accomplices.length > 1 ? 'are' : 'is'}` : '';
    }, true),
  },
  title: `{name}`,
  words: [
    ['a mother living', `{line} [whom? You know where {whom} will be, and when.] [crew? {crew} waiting for your word, and the coffee has gone cold.|Nobody else knows. Not the priest, not your mother.]`],
    ['!a mother living', `{line} [whom? You know where {whom} will be, and when.] [crew? {crew} waiting for your word, and the coffee has gone cold.|Nobody else knows. Not even the priest.]`],
  ],
  answers: {
    go: {
      say: `"Do it."`, hint: `It happens. What follows, follows.`,
      goes: [
        { when: (s) => !plan(s) || !!plan(s)!.done, ends: `Too late.` },
        { does: [(s) => { s.x.out = schemes.executeScheme(s.c, plan(s)!) || ''; }], ends: `{blout}` },
      ],
    },
    wait: {
      say: `"Not yet."`, hint: `Every month you wait is a month it can leak.`,
      goes: [
        { when: (s) => !plan(s) || !!plan(s)!.done, ends: `Too late.` },
        { does: [(s) => { plan(s)!.progress = 90; }], ends: `Not yet. You said it twice, the second time to yourself.` },
      ],
    },
    cancel: {
      say: `"Call it off."`, hint: `Those who were ready will wonder why.`,
      goes: [
        { when: (s) => !plan(s) || !!plan(s)!.done, ends: `Too late.` },
        { does: [(s) => { plan(s)!.done = true; }], ends: `It is off. The men put their coats back on and nobody looks at anybody.` },
      ],
    },
  },
  auto: 'go',
});

export const KILLING_CARDS = [kinKilled, survived, schemeReady];
