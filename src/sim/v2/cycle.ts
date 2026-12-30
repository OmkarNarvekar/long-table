// The city's own weather. Unaffiliated outfits in one neighbourhood rub against each other, and the heat of it is kept street
// by street; when enough of the city is hot, or enough men have died, it goes from filling to spark to blood to peace. Nobody
// decides it. The killings are done by people with reasons; this file only gives them more reasons to meet.
import { murder } from '../acts';
import { addHeat as streetHeat, venuesOf as held } from '../street';
import { addOutfitHeat, openCase } from '../law';
import { declareWar, inTruce } from '../ops';
import { scuffle } from '../threads/rivalry';
import { remember } from '../world';
import { nm } from '../text';
import { CYCLE } from './data/tiers';
import { fold } from './gangs';
import { patronOf } from './affiliates';
import type { V2 } from './types';
import { anew, another, boss, cap, free, has, hands, known, lim, members, mine, note, noise, orgOf, orgs, raise, skill, tell, v2, venuesOf, type Ctx, type Outfit, type Part, type Person, type World } from './kit';

export const CYCLE_START: V2['cycle'] = { phase: 'filling', since: 0, dead: 0, peak: 0, past: [] };
/** How likely two people are to go for each other just now. */
const EDGE = { filling: 1, spark: 1.6, blood: 2.3, peace: 0.35 };

const side = (w: World, o: Outfit) => patronOf(w, o)?.id ?? o.id;
const who = (w: World, o: Outfit): Person[] => members(w, o).filter((p) => free(w, p) && p.id !== w.player.charId);
const force = (w: World, o: Outfit) => members(w, o).filter((p) => free(w, p)).reduce((s, p) => s + 3 + skill(p, 'nerve') / 3, 0) * (0.8 + orgOf(w, o).presence / 200);

export function friction(c: Ctx) {
  const { w, rng } = c, v = v2(w), by = new Map<number, Outfit[]>();
  for (const o of orgs(w)) { const g = orgOf(w, o), hs = o.small ? [g.hood] : [...new Set(venuesOf(w, o).map((x) => x.hood))]; for (const h of hs) by.set(h, [...(by.get(h) ?? []), o]); }
  let hot = 0;
  for (const h of w.hoods) {
    const here = (by.get(h.id) ?? []).filter((o) => orgOf(w, o).tier < 4), sides = new Set(here.map((o) => side(w, o))).size, was = v.temp[h.id] ?? 0;
    const buffer = (v.buffers ?? []).some((b) => b.hood === h.id && b.until > w.day);
    v.temp[h.id] = lim(was * 0.9 + (buffer ? 0 : Math.max(0, sides - 1) * 3.2) + (v.cycle.phase === 'blood' ? -2 : 0));
    if (v.temp[h.id] > 45) hot++;
    const all = by.get(h.id) ?? [], small = all.filter((o) => o.small);
    // two of the small ones who answer to different people, or to nobody
    if (small.length >= 2 && rng.chance((0.035 + v.temp[h.id] / 420) * EDGE[v.cycle.phase])) { const a = rng.pick(small), b = rng.pick(small.filter((x) => x !== a && side(w, x) !== side(w, a))); if (b) clash(c, a, b, h.id); }
    // and two bigger ones, where the pavement is not wide enough
    const bigs = here.filter((o) => !o.small && !hands(w, o));
    if (bigs.length >= 2 && v.temp[h.id] > 38 && rng.chance((v.temp[h.id] - 30) / 1500 * EDGE[v.cycle.phase])) {
      const a = rng.pick(bigs), b = rng.pick(bigs.filter((x) => x !== a && side(w, x) !== side(w, a)));
      if (b) { (a.grudges ??= {})[b.id] = (a.grudges[b.id] ?? 0) + 12; (b.grudges ??= {})[a.id] = (b.grudges[a.id] ?? 0) + 12; v.temp[h.id] -= 10; if (v.cycle.phase === 'blood' && (a.grudges[b.id] ?? 0) > 50 && !inTruce(w, a.id, b.id) && w.wars.filter((x) => !x.ended).length < 5 && rng.chance(0.4)) declareWar(c, a, b, `who stands where in ${h.name}`); }
    }
  }
  turn(c, hot);
}

/** Two small outfits meet. Mostly it is fists. In a bad year it is not. */
export function clash(c: Ctx, a: Outfit, b: Outfit, hood: number): Outfit | undefined {
  const { w, rng } = c, A = who(w, a), B = who(w, b);
  if (!A.length || !B.length) return undefined;
  const won = rng.chance(force(w, a) / (force(w, a) + force(w, b))) ? a : b, lost = won === a ? b : a, x = rng.pick(who(w, won)), y = rng.pick(who(w, lost)), ph = v2(w).cycle.phase;
  scuffle(c, x, y, true); known(w, won, 2, 1.5); known(w, lost, 1, -2); noise(w, won, 'jobs', 3); streetHeat(w, hood, 2);
  const ob = boss(w, won), deadly = { filling: 0.05, spark: 0.1, blood: 0.24, peace: 0.02 }[ph] * (ob && has(ob, 'cruel') ? 1.5 : ob && has(ob, 'merciful') ? 0.4 : 1);
  if (rng.chance(deadly)) { murder(c, x, y, { reason: 'whose corner it was', place: 'on the corner' }); noise(w, won, 'jobs', 12); }
  // the losers lose a place, or their nerve
  let door: string | undefined;
  if (rng.chance(0.3)) { const v = venuesOf(w, lost)[0]; if (v && venuesOf(w, won).length < 3) { door = v.name; v.owner = won.id; v.manager = won.boss; v.since = w.day; } }
  const pw = patronOf(w, won), pl = patronOf(w, lost);
  if (pw && pl && pw !== pl) { (pl.grudges ??= {})[pw.id] = (pl.grudges[pw.id] ?? 0) + 4; v2(w).temp[hood] = lim((v2(w).temp[hood] ?? 0) + 5); }
  if (orgOf(w, lost).tier === 4 && !hands(w, lost) && members(w, lost).length < 4 && rng.chance(0.35) && !members(w, lost).some((p) => p.id === w.player.charId)) fold(c, lost, 'They were told to go home, and went.', !hands(w, won) && members(w, won).length < 11 ? won : undefined);
  if (mine(w) === lost || mine(w) === won) note(w, `${cap(won.name)} got the better of ${lost.name} in ${w.hoods[hood].name}. ${nm(y)} has a scar out of it.${door ? ` ${cap(door)} changed hands.` : ''}`, [x, y], 2, true);
  if (door && mine(w) === lost) tell(c, anew(c, 'v2:door:title', ['They have taken {d}', '{D} has gone']).replace('{d}', door).replace('{D}', cap(door)), another(c, 'v2:door', [`${cap(won.name)} came for it in the night, and there were more of them. They have put their own lock on the door of ${door}, and ${nm(y)} has a scar out of it. There are other rooms in the city. You will remember who took this one.`, `You went to open ${door}, and your key didn't fit. ${cap(won.name)} were inside, having breakfast. ${nm(y)} had been there all night, and has a scar to show for it.`, `There was a fight on the stairs of ${door}, and ${nm(y)} came down them the quick way. ${cap(won.name)} have it now. They sent your chairs back, which was meant as a joke.`]));
  return won;
}

function turn(c: Ctx, hot: number) {
  const { w, rng } = c, cy = v2(w).cycle, months = (w.day - cy.since) / 30.44, dead = w.deeds.filter((d) => d.act === 'murder' && w.day - d.day < 365).length, crowd = orgs(w).length;
  cy.dead = dead; cy.peak = Math.max(cy.peak, dead);
  const go = (phase: typeof cy.phase, text: string, head: string) => { cy.phase = phase; cy.since = w.day; note(w, text, [], 4, true, head, 'cycle'); if (!w.player.auto && mine(w)) raise(c, 'v2_note', { title: CYCLE[phase].label, text }); };
  if (cy.phase === 'filling' && months > 30 && (crowd > 82 || hot >= 7) && rng.chance(0.03 + Math.max(0, months - 60) * 0.0008)) go('spark', anew(c, 'v2:cy1', ['There are too many crews and not enough corners. Men who used to nod have stopped nodding. The undertaker on the avenue has ordered wood.', 'You can\'t buy a coffee without sitting next to somebody\'s soldier. Everybody has a grievance, and everybody is being very polite about it.', 'Three card games were robbed in a week, by three different crews, all of whom thought it was a fourth.']), 'Something is going to go');
  else if (cy.phase === 'spark' && (months > 4 && rng.chance(0.16))) go('blood', anew(c, 'v2:cy2', ['It has started. Two on Monday, one on Tuesday, and on Wednesday somebody put a bomb in a barber\'s. Nobody agrees who was first.', 'They\'re finding them in cars. The papers have given it a name. Mothers have started to walk their sons to work, and the sons are thirty.', 'Everybody was waiting for one man to do something stupid. Eleven of them did it at once.']), 'The bloodletting');
  else if (cy.phase === 'blood') {
    if (months > 3 && rng.chance(0.09)) outrage(c);
    if (months > 9 && rng.chance(0.05 + months * 0.004)) { cy.past.push({ from: cy.since, to: w.day, dead: cy.peak }); cy.peak = 0; go('peace', anew(c, 'v2:cy3', ['It\'s over. Nobody announced it. There was a week with no funerals in it, and then there was another one.', 'They sat down in a hotel by the lake, and shook hands. A third of the crews who were on the street two years ago are not there to be told about it.', 'The flower shops have let two girls go. You can hear children in the street after dark again.', 'Somebody left a gun in a church, with a note asking the priest to get rid of it. By the end of the month he had nine.']), 'The quiet after'); for (const x of w.wars) if (!x.ended && rng.chance(0.6)) x.asked = w.day; }
  } else if (cy.phase === 'peace' && months > 26 && rng.chance(0.05)) go('filling', anew(c, 'v2:cy0', ['There are boys on the steps again. Every empty corner has somebody standing on it who wasn\'t there in the spring.', 'Somebody has opened a card game where the last one was shot up. They\'ve papered over the holes, and put up the rent.', 'The tailor on the avenue is busy again. They\'re all very young, and they pay in small notes.']), 'New faces');
}
/** The wrong person dies, and the city wakes up. Everybody is squeezed, and a small loud outfit is the easiest to give up. */
function outrage(c: Ctx) {
  const { w, rng } = c, loud = orgs(w, 2, 3).sort((a, b) => orgOf(w, b).noise.jobs + (patronOf(w, b) ? -25 : 0) - orgOf(w, a).noise.jobs - (patronOf(w, a) ? -25 : 0)).slice(0, 3);
  for (const o of orgs(w, 1, 2)) { addOutfitHeat(o, 7); o.cash *= 0.9; }
  for (const h of w.hoods) if ((v2(w).temp[h.id] ?? 0) > 20) streetHeat(w, h.id, 9);
  const given = loud[0]; if (given && !given.small && rng.chance(0.5)) openCase(c, 'da', given, 'the city wants somebody\'s head');
  v2(w).scapegoat = given ? { outfit: given.id, day: w.day } : undefined;
  note(w, anew(c, 'v2:wrong', ['It was a girl of nine, with a skipping rope. The man who did it was aiming at a doorway. The mayor has been on the wireless and the police are kicking in doors they\'ve been paid not to see.', 'They shot a baker. He had flour on his hands. Eleven thousand people walked behind the coffin and every one of them was looking at somebody.', 'A nun was hit by a piece of a window. She\'ll live. The commissioner may not.']) + (given ? ` The families have been talking, and the name that keeps coming up is ${given.name}.` : ''), [], 4, true, 'The wrong person');
  for (const o of orgs(w, 3, 4)) if (rng.chance(0.1)) noise(w, o, 'jobs', 10);
}

/** Made men with nothing to look after lean on whoever is under them. */
function restless(c: Ctx) {
  const { w, rng } = c;
  for (const o of orgs(w, 1, 2)) {
    const idle = members(w, o).filter((p) => (p.rank === 'soldier' || p.rank === 'capo') && !w.venues.some((v) => v.manager === p.id)), room = held(w, o).length;
    if (!idle.length || idle.length < room * 0.9) continue;
    for (const d of v2(w).deals.filter((x) => x.to === o.id)) if (rng.chance(0.09)) { const g = w.outfits[d.gang], b = boss(w, g), m = rng.pick(idle); if (!g || !b) continue; g.cash *= 0.8; d.leash = lim(d.leash - 7); remember(w, b.id, m.id, { kind: 'slight', act: 'squeezed', w: 8, stack: 300 }); }
  }
}

export const cycle: Part = {
  key: 'cycle', month: (c, m) => { friction(c); if (m % 2 === 0) restless(c); },
  pages: { cycle: (z) => { const cy = z.v.cycle; return { ...CYCLE[cy.phase], phase: cy.phase, dead: cy.dead, months: Math.round((z.w.day - cy.since) / 30.44), past: cy.past.slice(-6), hot: z.w.hoods.filter((h) => (z.v.temp[h.id] ?? 0) > 30).sort((a, b) => z.v.temp[b.id] - z.v.temp[a.id]).slice(0, 8).map((h) => ({ id: h.id, name: h.name, n: Math.round(z.v.temp[h.id]) })) }; } },
};
