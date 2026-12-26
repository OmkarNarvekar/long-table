// Who answers to whom, as far as the player is allowed to see. The boss, the underboss, the consigliere and every capo of any
// outfit are common knowledge; below them a man is named only if the player could know him (a man of his own outfit, a man
// from his own streets, a man he has dealt with or a man with a name). The rest are counted, never named.
import { connOf } from './connected';
import { openPlaces } from './threads/place';
import { aimLine, aimProgress, canHold, crewState, isOwn, knownFor, knownName, MAX_OWN, ownMen, TIGHT_NOTE, tightWord } from './crews';
import { crewNameOf, mayNameCrew } from './crewnames';
import { monthYear, nm } from './text';
import { wouldCome } from './talk/hire';
import { YEAR } from './calendar';
import { NAME, seniority } from './minding';
import { atWar } from './ops';
import { liveOutfits, outfitStrength } from './family';
import { lineOfCommand } from './org';
import { members } from './outfits';
import { brewing, restlessOf } from './schism';
import { patternOf } from './view2';
import { intelOn, ref, sources } from './view';
import { isAlive, P } from './world';
import { CREW_NOTE, TITLES } from './data/titles';
import type { Outfit, Person, World } from './types';
import type { OrgChart, OrgCrew, OrgLine, OrgMan, OrgSoldier, OrgView } from './viewtypes';

const me = (w: World) => w.people[w.player.charId];

/** A capo who is talking, or who is close to it, is on the chart for the men of his own house. */
function restlessOf2(w: World, o: Outfit, k: Person): Pick<OrgCrew, 'restless'> {
  const s = brewing(w, o);
  if (s && s.leader === k.id) return { restless: { why: 'He is counting men. The season of bidding is on.', open: true } };
  const why = restlessOf(w, o, k);
  return why ? { restless: { why: why.charAt(0).toUpperCase() + why.slice(1), open: false } } : {};
}

/** What a stranger's standing must come to before the player knows of him: the higher the player's own seat, the further he sees. */
export function reach(rank: string): number {
  return rank === 'boss' || rank === 'underboss' || rank === 'consigliere' ? 22 : rank === 'capo' ? 28 : rank === 'soldier' ? 34 : 50;
}

/** One sub-crew's most senior associate, if there is someone to be senior to and he has a name. */
function markSenior(w: World, men: { p: Person; m: OrgMan }[]) {
  if (men.length < 2) return;
  const best = men.slice().sort((x, y) => seniority(w, y.p) - seniority(w, x.p) || x.p.id - y.p.id)[0];
  if (best.p.standing >= NAME) best.m.senior = true;
}

const STEP: Record<string, { as: string; note: string }> = {
  sponsor: { as: 'The made man you are with', note: 'Vouched for you, answers for you, and takes a piece of what you earn.' },
  capo: { as: 'Your capo', note: 'Hands out the work in the crew, and answers for it upstairs.' },
  underboss: { as: 'The underboss', note: 'Runs the street for the boss, and the capos answer to the underboss.' },
  boss: { as: 'The boss', note: 'The head of the outfit, and the last word on everything in it.' },
};

function lineView(w: World, pl: Person, src: Set<number>): OrgLine[] {
  return lineOfCommand(w, pl).map((p) => {
    const key = p.id === pl.sponsor ? 'sponsor' : p.id === pl.capo ? 'capo' : p.rank === 'underboss' ? 'underboss' : 'boss';
    const r = ref(w, p, src);
    const s = STEP[key];
    return { ref: r, as: s.as, note: r.kin ? `Your ${r.kin}. ${s.note}` : s.note };
  });
}

/** How a crew of the player's outfit stands: how tight, what it is known for, and (in his own) what it has been asked for. */
function standing(w: World, lead: number, own: boolean): Pick<OrgCrew, 'tight' | 'known' | 'aim'> {
  // a crew nobody has counted yet (a man just made capo, before the month turns) stands at fifty, the way tightOf reads it
  const s = crewState(w, lead) ?? { tight: 50 } as NonNullable<ReturnType<typeof crewState>>;
  const word = tightWord(s.tight), k = knownFor(w, lead);
  return {
    tight: { word, note: TIGHT_NOTE[word], n: Math.round(s.tight) }, known: k ? knownName(k) : undefined,
    aim: own && s.aim ? { line: aimLine(w, s.aim), so: aimProgress(w, s.aim), until: monthYear(s.aim.until) } : undefined,
  };
}

export function chartOf(w: World, o: Outfit, src: Set<number>, pat: Map<number, number>): OrgChart {
  const pl = me(w);
  const mine = !!pl && pl.outfitId === o.id;
  const m = members(w, o).filter(isAlive);
  const fog = w.player.fog;
  const far = pl ? reach(pl.rank) : 50;
  const named = (p: Person) => !fog || mine || p.standing >= far || intelOn(w, p.id, src).level >= 1;
  const guysOf = new Set(mine ? (w.player.guys ?? []) : []);
  const man = (p: Person): OrgMan => {
    const x: OrgMan = { ref: ref(w, p, src) };
    if (mine && isOwn(w, p) && p.rank === 'associate') x.own = true;
    else if (guysOf.has(p.id)) x.yours = true;
    return x;
  };

  const capos = m.filter((p) => p.rank === 'capo');
  const seconds = m.filter((k) => (k.rank === 'underboss' || k.rank === 'consigliere') && ((mine && !!openPlaces(w, o, k)) || m.some((x) => x.capo === k.id && (x.rank === 'soldier' || x.rank === 'associate'))));
  const capoIds = new Set([...capos, ...seconds].map((k) => k.id));
  const byCapo = new Map<number, Person[]>();
  const stray: Person[] = [];
  for (const p of m) {
    if (p.rank !== 'soldier' && p.rank !== 'associate') continue;
    if (p.capo !== undefined && capoIds.has(p.capo)) { const l = byCapo.get(p.capo) ?? []; l.push(p); byCapo.set(p.capo, l); } else stray.push(p);
  }

  /** What they call themselves, and whether it is the player's to change. */
  const named_ = (k: Person) => (mine && k.rank !== 'underboss' && k.rank !== 'consigliere' ? { name: crewNameOf(w, k.id), rename: (k.id === pl?.id && mayNameCrew(w)) || undefined } : {});
  // a soldier's sub-crew: the associates he sponsors, when he is in the same crew and still alive
  const place = (list: Person[]) => {
    const soldiers = list.filter((p) => p.rank === 'soldier').sort((a, b) => b.standing - a.standing || a.id - b.id);
    const sol = new Map(soldiers.map((s) => [s.id, s]));
    const guys = new Map<number, { p: Person; m: OrgMan }[]>();
    const loose: { p: Person; m: OrgMan }[] = [];
    let hidden = 0;
    for (const a of list.filter((p) => p.rank === 'associate').sort((x, y) => y.standing - x.standing || x.id - y.id)) {
      if (!named(a)) { hidden++; continue; }
      const s = a.sponsor !== undefined ? sol.get(a.sponsor) : undefined;
      const slot = { p: a, m: man(a) };
      if (s && named(s)) { const l = guys.get(s.id) ?? []; l.push(slot); guys.set(s.id, l); } else loose.push(slot);
    }
    // a made man you cannot name is not on the page, but the men who are with him still count on the crew's tally
    const shown: OrgSoldier[] = [];
    for (const s of soldiers) {
      if (!named(s)) { hidden++; continue; }
      const g = guys.get(s.id) ?? [];
      markSenior(w, g);
      shown.push({ ...man(s), guys: g.map((x) => x.m), ...named_(s) });
    }
    markSenior(w, loose);
    return { shown, loose: loose.map((x) => x.m), hidden };
  };

  const crews: OrgCrew[] = [...capos, ...seconds].map((k) => {
    const list = byCapo.get(k.id) ?? [];
    const placed = place(list);
    return {
      capo: ref(w, k, src), picked: k.rank === 'capo' ? undefined : k.rank, open: mine && k.rank !== 'capo' ? openPlaces(w, o, k) : undefined, soldiers: placed.shown, loose: placed.loose, men: list.length, hidden: placed.hidden,
      venues: w.venues.filter((v) => v.owner === o.id && (v.manager === k.id || P(w, v.manager)?.capo === k.id)).length,
      yours: !!pl && mine && (pl.capo === k.id || pl.id === k.id),
      ...named_(k),
      ...(mine ? standing(w, k.id, !!pl && (pl.capo === k.id || pl.id === k.id)) : {}),
      ...(mine && k.id !== w.player.charId ? restlessOf2(w, o, k) : {}),
    };
  });
  crews.sort((a, b) => Number(b.yours) - Number(a.yours) || b.men - a.men || a.capo.id - b.capo.id);

  const loosest = place(stray);
  const strayAssoc = loosest.shown.flatMap((s) => s.guys).concat(loosest.loose);
  const boss = P(w, o.boss);
  const by = (r: string) => m.find((p) => p.rank === r);
  const under = by('underboss'), cons = by('consigliere');
  return {
    id: o.id, name: o.name, kind: o.kind, heritage: o.heritage, pattern: pat.get(o.id) ?? 1, mine,
    kindLabel: o.kind === 'family' ? 'a Family' : o.kind === 'crew' ? 'a crew' : o.kind === 'syndicate' ? 'a syndicate' : 'a street gang',
    you: w.player.charId,
    titles: TITLES[o.heritage] ?? TITLES.italian,
    crewNote: CREW_NOTE[o.heritage],
    boss: boss && isAlive(boss) ? ref(w, boss, src) : undefined,
    underboss: under ? ref(w, under, src) : undefined,
    consigliere: cons ? ref(w, cons, src) : undefined,
    crews,
    stray: { soldiers: loosest.shown.map((s) => ({ ref: s.ref, senior: s.senior, yours: s.yours })), associates: strayAssoc, hidden: loosest.hidden },
    conn: mine ? connOf(w, o.id).length || undefined : undefined,
    counts: {
      men: m.length, capos: capos.length, soldiers: m.filter((p) => p.rank === 'soldier').length,
      associates: m.filter((p) => p.rank === 'associate').length, made: m.filter((p) => p.traits.includes('made')).length,
    },
    line: mine && pl ? lineView(w, pl, src) : [],
    guys: mine ? (w.player.guys ?? []).map((id) => P(w, id)).filter((p): p is Person => !!p && isAlive(p) && p.outfitId === o.id).map((p) => ref(w, p, src)) : [],
    own: mine && pl && canHold(pl) ? { men: ownMen(w).filter((p) => p.rank === 'associate').map((p) => ref(w, p, src)), max: MAX_OWN } : undefined,
    hire: mine ? wouldCome(w).map((q) => ({ ref: ref(w, q.who, src), from: q.from ? nm(q.from) : undefined, yes: q.yes })) : undefined,
  };
}

/** The chart of an outfit (the player's own when no id is given), and the list of outfits to choose from. */
export function orgView(w: World, id?: number): OrgView {
  const pl = me(w);
  const src = sources(w);
  const pat = patternOf(w);
  const live = liveOutfits(w);
  const own = pl && pl.outfitId !== null ? w.outfits[pl.outfitId] : undefined;
  const choices = live
    .slice().sort((a, b) => Number(b.id === own?.id) - Number(a.id === own?.id) || outfitStrength(w, b) - outfitStrength(w, a))
    .map((o) => ({
      id: o.id, name: o.name, kind: o.kind, mine: o.id === own?.id, pattern: pat.get(o.id) ?? 1, members: members(w, o).length,
      atWar: !!(own && own.id !== o.id && atWar(w, own.id, o.id)),
    }));
  const want = id !== undefined ? w.outfits[id] : own;
  const chart = want && !want.dissolved ? chartOf(w, want, src, pat) : undefined;
  return { chart, choices };
}
