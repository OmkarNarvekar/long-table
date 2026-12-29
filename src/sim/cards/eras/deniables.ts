// Word from a man nobody knows is yours. What can be done for him, or to him, is the deniables' own business (sim/deniables.ts).
import { NotePart } from '../../directors/parts';
import { bringIn, calm, cutLoose, sendAway, silence, standBehind } from '../../deniables';
import { addHeat } from '../../law';
import type { Person } from '../../types';
import { remember } from '../../world';
import { first, him, He } from '../../text';
import { EVENT } from '../formula';
import type { Stage } from '../stage';
import { era, Given } from './kit';

const STAMP = 'OFF THE BOOKS';
/** Only while he is still on the books. */
const live = (run: (s: Stage, m: Person) => string | void) => (s: Stage) => { const m = s.p('man'); return !m || !m.cutout || m.cutout.done ? undefined : run(s, m); };
const short = (n: number, req: string) => (s: Stage) => (s.you.wealth < n ? req : undefined);
const man = () => new Given();

const report = era(STAMP, 'telephone')('deniable_report', {
  formula: EVENT, domain: 'notices',
  cast: { man: man(), text: new NotePart(() => '') },
  title: `Word from {man}`,
  words: `{text}`,
  answers: { ok: { say: `Go on` } },
  auto: 'ok',
});

const caught = era(STAMP, 'bars')('deniable_caught', {
  formula: EVENT,
  cast: { man: man(), kind: new NotePart(() => '') },
  title: `{man} is held at Halloran`,
  words: `{man.full} is on Halloran Island, held for trial. Nobody knows {man.he} works for you. {man.He} knows. A frightened {man.man} in a cell does arithmetic all night, and the district attorney has a sharp pencil and all the time in the world.`,
  answers: {
    best: { say: `"Get {man.him} a real lawyer, and look after {man.his} mother."`, hint: `$2,700. The best insurance there is.`, ends: `` },
    local: { say: `"The lawyer from the neighbourhood, and an envelope for the family."`, hint: `$800.`, ends: `` },
    silence: { say: `"Make sure {man.he} never testifies."`, hint: `Inside is harder than outside. If it fails, {man.he} talks for certain.`, ends: `` },
    nothing: { say: `"{man.He} knew what {man.he} was doing."`, hint: `Nothing spent. {man.He} will remember who did nothing.`, ends: `` },
  },
  auto: (s) => (s.you.wealth >= 2700 ? 'best' : s.you.wealth >= 800 ? 'local' : 'nothing'),
}, {
  shut: { best: short(2700, '$2,700'), local: short(800, '$800') },
  told: {
    best: live((s, m) => standBehind(s.c, s.you, m, 2)),
    local: live((s, m) => standBehind(s.c, s.you, m, 1)),
    silence: live((s, m) => silence(s.c, s.you, m)),
    nothing: live((s, m) => {
      m.cutout!.nerves = Math.min(100, m.cutout!.nerves + 15);
      remember(s.w, m.id, s.you.id, { kind: 'slight', act: 'hung_out', w: 10 });
      return `${first(m)} got the lawyer the court gave ${him(m)}, a kid with a briefcase and a cold. ${He(m)} has a lot of time to think, and nobody to think it to.`;
    }),
  },
});

const cracking = era(STAMP, 'bar')('deniable_cracking', {
  formula: EVENT,
  cast: { man: man() },
  title: `{man} is coming apart`,
  words: `{man.full} is not sleeping. {man.He} has been drinking in the wrong bars and saying things that are nearly sentences, and {man.his} mother has been to see the priest twice this month, and the priest has been to see nobody, which is the only good news. A {man.man} like that is one bad night from walking into a precinct with {man.his} hat in {man.his} hands.`,
  answers: {
    calm: { say: `"Take {man.him} out. Talk to {man.him}."`, hint: `$300 and a long night. It buys time.`, ends: `` },
    away: { say: `"Put {man.him} on a bus."`, hint: `$800. Out of the city, out of reach. {man.He} is no more use to you.`, ends: `` },
    bring: { say: `"Bring {man.him} in properly."`, hint: `{man.He} works for the outfit, with your name behind {man.him}. Men inside the life have reasons to keep quiet.`, ends: `` },
    loose: { say: `"Tell {man.him} it is over."`, hint: `{man.He} goes home. What {man.he} does with what {man.he} knows is up to {man.him}.`, ends: `` },
    silence: { say: `"Make sure {man.he} never talks."`, hint: `Certain, and never quite forgotten.`, ends: `` },
  },
  auto: (s) => (s.you.wealth >= 800 ? 'away' : 'calm'),
}, {
  shut: {
    calm: short(300, '$300'), away: short(800, '$800'),
    bring: (s) => { const p = s.you, o = p.outfitId !== null ? s.w.outfits[p.outfitId] : undefined; return !!o && (p.rank !== 'associate' || o.kind !== 'family') ? undefined : 'not in your gift'; },
  },
  told: {
    calm: live((s, m) => calm(s.c, s.you, m)),
    away: live((s, m) => sendAway(s.c, s.you, m)),
    bring: live((s, m) => bringIn(s.c, s.you, m)),
    loose: live((s, m) => cutLoose(s.c, s.you, m)),
    silence: live((s, m) => silence(s.c, s.you, m)),
  },
});

const flipped = era(STAMP, 'court')('deniable_flipped', {
  formula: EVENT,
  cast: { man: man() },
  title: `{man} is talking`,
  words: `Word from the courthouse: {man.full} asked to see the district attorney, was in there six hours, and came out with a sandwich. Your name will be in the transcript. Whatever was deniable is not deniable any more.`,
  answers: {
    silence: { say: `"{man.He} does not get to the courthouse."`, hint: `{man.He} is in protective custody. It can be done. It is very hard, and if it fails it is a second case.`, ends: `` },
    ride: { say: `"Let {man.him} talk. Get the lawyers ready."`, hint: `A jury may not believe a frightened {man.man}. Then again, it may.`, ends: `Your lawyer has started reading everything ever written about frightened witnesses, and has asked you, twice, for the rest of his fee.` },
  },
  auto: 'ride',
}, {
  told: {
    silence: (s) => {
      const m = s.p('man'); if (!m) return;
      if (m.cutout) m.cutout.done = undefined;
      if (s.rng.chance(0.4)) return silence(s.c, s.you, m);
      addHeat(s.you, 25);
      return `The marshals moved ${him(m)} the night before, at three in the morning, in a laundry truck. Somebody told them to.`;
    },
  },
});

export const DENIABLE_CARDS = [report, caught, cracking, flipped];
