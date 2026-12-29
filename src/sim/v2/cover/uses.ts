// What you can ask of them when nothing has gone wrong yet: a page out of a file, a name out of a newspaper, a padlock off a door. Each asks
// the room who could, so whatever else in the game has somebody to offer is offered here as well.
import { casesAgainst } from '../../law';
import { nm } from '../../text';
import { acts, cap, known, lim, noise, v2, venuesOf, type Z } from '../kit';
import { wasAsked, whoCould, type Need } from '../room';
import { coverOf } from './state';

interface Use { need: Need; label: string; hint: string; tip: string; again: number; none: string; can(z: Z): string | undefined; did(z: Z): string; run(z: Z): string }
const ours = (z: Z) => (z.o ? casesAgainst(z.w, z.o.id).filter((v) => v.phase !== 'closed' && v.knownBy.includes(z.o!.id)) : []);
const page = (z: Z) => ours(z).flatMap((v) => v.evidence.filter((e) => !e.lost && e.kind !== 'informant').map((e) => ({ e, v }))).sort((a, b) => b.e.w - a.e.w)[0];
const shut = (z: Z) => (z.o ? venuesOf(z.w, z.o).filter((v) => (v.closedUntil ?? 0) > z.w.day + 3).sort((a, b) => (b.earned ?? 0) - (a.earned ?? 0))[0] : undefined);
export const USES: Record<string, Use> = {
  page: { need: 'paper', label: 'Have a page go missing', hint: 'The heaviest thing in the case against you that isn\'t a person.', tip: 'It takes one piece of evidence out of a case that you know about. Whoever does it has done it for ever.', again: 75, none: 'You don\'t know anybody who works near the drawer.', can: (z) => (page(z) ? undefined : ''), did: () => 'Took a page out of a file', run: (z) => { const x = page(z)!; x.e.lost = true; return `It was ${x.e.what}. It isn't in the file now, and nobody can remember that it was.`; } },
  print: { need: 'print', label: 'Keep it out of the paper', hint: 'People stop talking about what you\'ve been doing.', tip: 'Noise from jobs goes down at once, and so does how easy an arrest you look.', again: 50, none: 'You don\'t know anybody at a newspaper.', can: (z) => (z.o && (z.v.orgs[z.o.id]?.noise.jobs ?? 0) > 18 ? undefined : ''), did: () => 'Kept your name out of a newspaper', run: (z) => { noise(z.w, z.o, 'jobs', -17); known(z.w, z.o, 0, 2); if (v2(z.w).scapegoat?.outfit === z.o!.id) v2(z.w).scapegoat = undefined; return ''; } },
  lock: { need: 'hall', label: 'Get the padlock taken off', hint: 'One of your places has been closed, and it needn\'t be.', tip: 'Whichever place of yours earns the most opens again tomorrow.', again: 30, none: 'You don\'t know anybody at City Hall.', can: (z) => (shut(z) ? undefined : ''), did: (z) => `Got ${shut(z)?.name ?? 'a place'} opened again`, run: (z) => { const v = shut(z)!; v.closedUntil = z.w.day + 1; return `${cap(v.name)} opens tomorrow.`; } },
};
acts('cu', Object.fromEntries(Object.entries(USES).map(([k, u]) => [k, {
  label: u.label, hint: u.hint, hours: 1, tip: u.tip,
  can: (z: Z) => { const no = u.can(z); if (no !== undefined) return no; const last = z.w.v2?.cover?.had[`u:${k}`]; return last !== undefined && z.w.day - last < u.again ? 'Not again so soon. Somebody would notice.' : !whoCould(z.c, u.need).length ? u.none : undefined; },
  subs: (z: Z) => whoCould(z.c, u.need).map((h) => ({ key: h.key, label: nm(z.w.people[h.who]), hint: h.how })),
  run: (z: Z, _t: number, a: string) => { const h = whoCould(z.c, u.need).find((x) => x.key === a); if (!h) return 'They couldn\'t, tonight.'; if (!z.rng.chance(lim(h.sure ?? 0.94, 0.2, 0.98))) { wasAsked(z.c, h.key, u.need, `Tried to do something for you, and couldn't`, 0.5); return `${nm(z.w.people[h.who])} tried. It wasn't there to be done.`; } coverOf(z.w).had[`u:${k}`] = z.w.day; const did = u.did(z), t = wasAsked(z.c, h.key, u.need, did); return [h.t, t, u.run(z)].filter(Boolean).join(' '); },
}])));
