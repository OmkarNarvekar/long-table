// The dossier's career section: what the game wrote down (career.ts), and for a save that began before it, what can be
// worked out from the man's record, with "not written down" where the reason is not known. The quiet work that helped a
// man up is left out until the player knows him through and through, or it has come out.
import type { CareerStep, Person, Rank, World } from './types';
import { yearOf } from './calendar';
import { titleOf } from './data/titles';
import { CAREER_LABEL, officeName, seatsOf } from './seats';
import type { CareerRow } from './viewtypes';

const UNKNOWN = 'The game did not write down why.';
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
/** The one place a rank is turned into a title for this page, so local titles can be put in here. */
export const careerRank = (w: World, outfit: number | undefined, rank: Rank): string => (rank !== 'none' && titleOf(outfit !== undefined ? w.outfits[outfit]?.heritage : undefined, rank)?.one) || rank;

const her = (s: string, p: Person) => p.sex === 'f' ? s.replace(/\bHe\b/g, 'She').replace(/\bhe\b/g, 'she').replace(/\bhis\b/g, 'her').replace(/\bhim\b/g, 'her').replace(/\bHis\b/g, 'Her') : s;

export function careerRows(w: World, p: Person, L: number): CareerRow[] {
  if (L < 1) return [];
  const path = p.path ?? [];
  const rows: (CareerRow & { d: number })[] = [];
  const knowsQuiet = L >= 3 || !!p.ploys?.some((x) => x.out !== undefined);
  const fix = (s: string) => her(s, p);
  for (const x of path) {
    const of = x.of !== undefined ? w.outfits[x.of]?.name : undefined;
    const what = x.rank && of ? `${cap(careerRank(w, x.of, x.rank))} of ${of}` : cap(x.what);
    rows.push({ d: x.d, year: yearOf(x.d), kind: x.k, what, why: fix(x.why + (x.sly && knowsQuiet ? ` ${x.sly}` : '')), known: true });
  }
  const has = (k: CareerStep['k'], what: string) => path.some((x) => x.k === k && cap(x.what) === cap(what));
  const outfit = p.outfitId !== null ? w.outfits[p.outfitId] : undefined;
  if (outfit && p.rank !== 'none' && p.joined !== undefined && !path.some((x) => x.k === 'in')) {
    rows.push({ d: p.joined, year: yearOf(p.joined), kind: 'in', what: `Associate of ${outfit.name}`, why: UNKNOWN, known: false });
  }
  if (p.career) {
    const lbl = CAREER_LABEL[p.career.path];
    rows.push({ d: p.career.since, year: yearOf(p.career.since), kind: 'in', what: `Put through ${lbl.toLowerCase()}`, why: p.career.by !== undefined && w.outfits[p.career.by] ? `${cap(w.outfits[p.career.by].name)} paid for it years before it paid back.` : UNKNOWN, known: p.career.by !== undefined });
  }
  for (const s of seatsOf(w)) {
    const off = officeName(s.title);
    for (const h of s.history) {
      if (h.holder !== p.id || has('seat', off)) continue;
      rows.push({ d: h.from, year: yearOf(h.from), kind: 'seat', what: cap(off), why: UNKNOWN, known: false });
      if (!path.some((x) => x.k === 'left' && x.d === h.to)) rows.push({ d: h.to, year: yearOf(h.to), kind: 'left', what: `Left ${off}`, why: ({ retired: 'He retired.', died: 'He died in office.', removed: 'He was removed.', resigned: 'He resigned.', jailed: 'He was jailed.', lost: 'He lost the vote.', rotated: 'He was moved on to another post.' } as Record<string, string>)[h.how] ?? UNKNOWN, known: true });
    }
    if (s.holder === p.id && !has('seat', off)) rows.push({ d: s.since, year: yearOf(s.since), kind: 'seat', what: cap(off), why: UNKNOWN, known: false });
  }
  if (outfit && p.rank !== 'none' && p.rank !== 'associate' && !path.some((x) => x.rank === p.rank && x.of === outfit.id)) {
    rows.push({ d: (p.joined ?? 0) + 0.5, year: 0, kind: 'up', what: `${cap(careerRank(w, outfit.id, p.rank))} of ${outfit.name}`, why: `Held now. When he got it, and why, was not written down.`, known: false });
  }
  rows.sort((a, b) => a.d - b.d);
  return rows.map(({ d: _d, ...r }) => ({ ...r, why: r.why.startsWith('Held now') ? fix(r.why) : r.why }));
}
