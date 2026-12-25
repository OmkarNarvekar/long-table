// What a trait does, in plain words, worked out from the same tables the game plays by, so the page can never say one thing
// while the rules do another. And where a man got it.
import type { Person, World } from './types';
import { CAT_LABEL, JOBS, type JobCat } from './data/jobs';
import { TRAIT_BEATS } from './data/beattraits';
import { TRADE, TRADE_KEYS } from './data/trades';
import { clashes, TRAITS, type Lean } from './data/traits';
import { P } from './world';
import { first } from './text';

const LEAN_WORDS: Partial<Record<Lean, [string, string]>> = {
  violence: ['quicker to violence', 'slower to violence'], insult: ['quick with an insult', 'slow to insult'], kindness: ['kinder', 'colder'],
  favour: ['does more favours', 'does fewer favours'], scheme: ['plots more', 'plots less'], forgive: ['makes peace easily', 'makes peace hard'],
  betray: ['likelier to sell a friend', 'less likely to sell a friend'], affair: ['likelier to stray', 'faithful'], greed: ['wants more money', 'cares less for money'], social: ['good company', 'keeps to himself'],
};
const list = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

/** What the marks that are not numbers do. */
const PLAIN: Record<string, string> = {
  twofaced: 'Gets ahead behind other men\'s backs, and hides it until he is caught', coward: 'Lets another man take the blame, sends another man to the fight, and hides it until he is caught', smooth: 'Knows how to flatter a boss', envious: 'Puts stories about better placed men in the boss\'s ear', ambitious: 'Always puts his name up for a chair', content: 'Hardly ever puts his name up for a chair', diligent: 'Does more jobs, and is looked at sooner for a seat', lazy: 'Does fewer jobs, and is looked at later for a seat', just: 'As a boss, rules on the case and not the man',
  made: 'Protected: no one may touch him without permission', kinslayer: 'His own blood hold it against him', sickly: 'Starts with poor health', marked: 'Someone is planning to kill him',
  bookman: 'In a place that is in hand, 5% more reaches you and nothing is kept back', goodhost: 'In a place that is in hand, people start coming back half as fast again',
  housekeeper: 'In a place that is in hand, things wear out 40% more slowly', tightfist: 'In a place that is in hand, the upkeep costs half, and people come back a little more slowly',
  quiethouse: 'In a place that is in hand, a quarter less heat', slack: 'In a place that is in hand, things wear out 30% faster',
  honest: 'Hard to bribe', crooked: 'Easy to bribe', didtime: 'Knows prison, and stands a little better in court',
};

const cache = new Map<string, { rules: string[]; mind: string[] }>();
function work(key: string): { rules: string[]; mind: string[] } {
  let e = cache.get(key);
  if (e) return e;
  const t = TRAITS[key];
  const rules: string[] = [], mind: string[] = [];
  if (t) {
    if (PLAIN[key]) rules.push(PLAIN[key]);
    for (const [k, v] of Object.entries(t.skills ?? {})) rules.push(`${k.charAt(0).toUpperCase()}${k.slice(1)} ${v > 0 ? '+' : '\u2212'}${Math.abs(v)}`);
    const quick = TRADE_KEYS.filter((r) => (TRADE[r].traits[key] ?? 0) >= 2), slow = TRADE_KEYS.filter((r) => (TRADE[r].traits[key] ?? 0) <= -2);
    if (quick.length) rules.push(`Takes to ${list(quick.map((r) => TRADE[r].name.toLowerCase()))}`);
    if (slow.length) rules.push(`Poor at ${list(slow.map((r) => TRADE[r].name.toLowerCase()))}`);
    const cats = new Map<JobCat, number>();
    for (const j of JOBS) { const f = j.fits[key]; if (f) cats.set(j.cat, (cats.get(j.cat) ?? 0) + f); }
    const good = [...cats].filter(([, n]) => n >= 0.06).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k]) => CAT_LABEL[k]);
    if (good.length) rules.push(`Better odds leading some jobs: ${list(good)}`);
    if (Object.values(TRAIT_BEATS).some((bs) => bs.some((b) => b.trait === key))) rules.push('Opens a way out when some jobs go wrong');
    const sn = t.seen;
    if (sn) rules.push(`Men who know it ${list([...(sn.affection ? [sn.affection > 0 ? 'like him more' : 'like him less'] : []), ...(sn.respect ? [sn.respect > 0 ? 'respect him more' : 'respect him less'] : []), ...(sn.trust ? [sn.trust > 0 ? 'trust him more' : 'trust him less'] : [])])}`);
    if (t.group === 'temperament' && t.opposite) rules.push(clashes(key) ? `Two of a kind don't get on. Grates on ${TRAITS[t.opposite].label.toLowerCase()} men` : `Gets on with his own kind, grates on ${TRAITS[t.opposite].label.toLowerCase()} men`);
    if (t.fade) rules.push(t.fade < 1 ? 'Grudges hardly fade' : 'Grudges fade fast');
    const ls = Object.entries(t.lean ?? {}).filter(([k, v]) => LEAN_WORDS[k as Lean] && (v >= 1.2 || v <= 0.85)).sort((a, b) => Math.abs(Math.log(b[1])) - Math.abs(Math.log(a[1]))).slice(0, 3);
    for (const [k, v] of ls) mind.push(LEAN_WORDS[k as Lean]![v > 1 ? 0 : 1]);
  }
  cache.set(key, (e = { rules, mind }));
  return e;
}
/** One line. How it moves his mind is left out for the player's own man: the player does the deciding for him. */
export function traitDoes(key: string, you: boolean): string {
  const { rules, mind } = work(key);
  const m = you ? [] : mind;
  const parts = [...rules, ...(m.length ? [m.join(', ')] : [])];
  return parts.map((s) => s.charAt(0).toUpperCase() + s.slice(1)).join('. ');
}

/** Where he got it. */
export function traitFrom(w: World, p: Person, key: string): string {
  const g = p.got?.[key];
  if (g) return g.w;
  const f = P(w, p.father), m = P(w, p.mother);
  const grp = TRAITS[key]?.group;
  if (grp === 'inherited' || grp === 'temperament') {
    if (f?.traits.includes(key)) return `from his father, ${first(f)}`.replace('his', p.sex === 'm' ? 'his' : 'her');
    if (m?.traits.includes(key)) return `from his mother, ${first(m)}`.replace('his', p.sex === 'm' ? 'his' : 'her');
    return 'born that way';
  }
  return grp === 'background' ? (p.id === w.player.charId ? 'before the story starts' : 'from before you knew him') : grp === 'vice' || grp === 'code' ? 'the life he has led' : '';
}
