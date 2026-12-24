// What a man in the outfit is told about its factions. The street hears what a faction says it is about, whose crowd it is,
// how big it looks, what it asked for and how the boss answered. The men at the top are told what the leader wants for himself,
// and exactly who is in it; a made man gets the head count and the men of his own crew who are with them.
import { fmtMonth, yearOf } from './calendar';
import { demandText, factionLabel, factionStrength, reasonsFor } from './family';
import { ref } from './view';
import { isAlive, P } from './world';
import type { Faction, Outfit, Person, World } from './types';
import type { FactionView, PastFaction } from './viewtypes';

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** How big a faction looks from the bottom: the share of the table it holds, in words. */
function sizeWords(share: number): string {
  return share < 0.08 ? 'a handful of men' : share < 0.16 ? 'a fair few' : share < 0.26 ? 'a good many' : share < 0.36 ? 'a third of the table' : share < 0.5 ? 'near half the table' : 'half the table and more';
}

function stageOf(w: World, f: Faction, detail: number): { key: FactionView['stageKey']; text: string } {
  if (f.ultimatum) {
    const months = Math.ceil((f.ultimatum + 150 - w.day) / 30.4);
    return {
      key: 'ultimatum',
      text: detail >= 1
        ? `They have given the boss an ultimatum, and the clock is running. ${months > 1 ? `The answer is due in about ${months} months.` : 'The answer is due any day now.'}`
        : 'They have given the boss an ultimatum, and everybody is waiting to see what the boss does.',
    };
  }
  if (f.outcome === 'refused') return { key: 'refused', text: 'They put it to the boss, and the boss said no. They are still together, and they are still angry.' };
  if (f.demanded) return { key: 'demanded', text: 'They have put their demand to the boss, and are waiting for an answer.' };
  return { key: 'talking', text: 'Still only talk. They have not gone to the boss yet.' };
}

export function factionViews(w: World, o: Outfit, pl: Person, src: Set<number>): FactionView[] {
  const high = pl.rank === 'boss' || pl.rank === 'underboss' || pl.rank === 'consigliere' || !w.player.fog;
  const boss = P(w, o.boss);
  return w.factions.filter((f) => f.outfit === o.id && !f.ended).map((f) => {
    const yours = pl.faction === f.id;
    const detail: 0 | 1 | 2 = high || yours ? 2 : pl.rank === 'capo' || pl.rank === 'soldier' ? 1 : 0;
    const leader = P(w, f.leader);
    const men = f.members.map((id) => P(w, id)).filter((p): p is Person => !!p && isAlive(p));
    // the men a person can put a name to: friends and family always, his own crew from the rank of a made man, everybody at the top
    const known = men.filter((p) => detail === 2 || src.has(p.id) || (detail === 1 && p.id !== pl.id && (p.capo === pl.capo || p.capo === pl.id)));
    const r = leader ? reasonsFor(w, o, f, boss, leader) : { why: '', behind: '' };
    const st = stageOf(w, f, detail);
    return {
      id: f.id, label: factionLabel(f, w), kind: f.kind, since: yearOf(f.since), yours, detail,
      why: f.why ?? r.why, behind: detail === 2 ? (f.behind ?? r.behind) : undefined,
      leader: leader && isAlive(leader) ? ref(w, leader, src) : undefined,
      size: sizeWords(factionStrength(w, o, f)), members: detail >= 1 ? men.length : undefined,
      known: known.filter((p) => p.id !== f.leader).map((p) => ref(w, p, src)),
      demand: f.demanded ? demandText(f, w) : undefined,
      stage: st.text, stageKey: st.key, ultimatum: !!f.ultimatum,
      // the first piece of talk carries the grievance on its end; the card already says it, so it is not said twice
      news: (f.talk ?? []).slice().reverse().slice(0, 6).map((t) => ({ date: fmtMonth(t.day), text: f.why && t.text.endsWith(` ${f.why}`) ? t.text.slice(0, -(f.why.length + 1)) : t.text })),
    };
  });
}

const ENDED: Record<string, string> = {
  conceded: 'The boss gave them what they asked for.',
  crushed: 'Broken by the boss, and the leader with them.',
  refused: 'They asked, were refused, and let it go.',
  faded: 'They asked, were refused, and let it go.',
  split: 'Walked out and took what they run.',
  coup: 'Went for the chair.',
  'backed down': 'Backed down, and went home.',
  scattered: 'Scattered. The men drifted back to their own crews.',
  'the outfit ended': 'The outfit ended.',
};

/** The ones that have been, lately: how each came out. */
export function pastFactions(w: World, o: Outfit): PastFaction[] {
  return w.factions
    .filter((f) => f.outfit === o.id && f.ended !== undefined && w.day - f.ended < 8 * 365)
    .sort((a, b) => b.ended! - a.ended!)
    .slice(0, 6)
    .map((f) => ({ label: cap(factionLabel(f, w)), since: yearOf(f.since), ended: yearOf(f.ended!), outcome: ENDED[f.outcome ?? ''] ?? cap(f.outcome ?? 'ended') }));
}
