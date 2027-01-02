// What people are seen to have on, for the portraits. The player has on what he put on, and whatever else of his he would like in the picture.
// Everybody else has on whatever they've bought, or been given, or been left (theirs.ts). Where they've got nothing of their own they dress by
// taste: a few ordinary things of their year, the same ones for ten years.
import { faceOf, type Dress } from '../../face';
import { age, isInside } from '../../world';
import { me, type Person, type World } from '../kit';
import { LOOKS, type LookDef } from './data/looks';
import { THING, type ThingDef } from './data/things';
import { SHY, SPOT, type Spot } from './spots';
import type { Item, OwnV2 } from './types';

const d = (x: { k: string }) => THING[x.k];
export const spotOf = (x: { k: string }): Spot | undefined => SPOT[d(x)?.sort];
/** What's in his picture: one thing to a place. Where several could go, the one he asked for, and if he hasn't asked, the last one he got. */
export function posed(o: OwnV2): Item[] {
  const at = new Map<Spot, Item>();
  for (const x of o.things) {
    const s = spotOf(x); if (!s || !x.on || x.pawn || (SHY.includes(d(x).sort) && !x.pose)) continue;
    const y = at.get(s); if (!y || (x.pose ?? 0) > (y.pose ?? 0) || ((x.pose ?? 0) === (y.pose ?? 0) && x.id > y.id)) at.set(s, x);
  }
  return [...at.values()];
}
/** What somebody else has on: the last that they got for each place, if it's anything that's worn or held. */
export function dressed(o: OwnV2, q: Person): string[] {
  const at = new Map<Spot, string>();
  for (const x of o.theirs?.[q.id] ?? []) { const t = THING[x.k], s = t && SPOT[t.sort]; if (s && !SHY.includes(t.sort) && !(t.sex && t.sex !== q.sex)) at.set(s, x.k); }
  return [...at.values()];
}

/** Ordinary enough for anybody to have. */
const TASTE: Record<string, string> = {
  suit: 'wide shark brown drape grey white tlpane tlseer tlmod tlblazer tlpastel tlfive tlslim velvet good silkdress black lace wrap jacket trousers power tlfrock tltwin tlbow tlmini tllamp tlcard tlroll',
  coat: 'wool camel collar fur leather pea trench duffel sheepskin navy ctchester ctcovert ctpolo ctswing ctmod ctshort ctsuede ctastra ctfox ctdenim ctpuffer ctshawl raincoat',
  hat: 'felt straw hom close bowler panama beret pill scarf trilby fine htsnap htwide htstingy htpork httyrol htbeaver htcoconut htoptimo htnews htdonegal htdrive htslouch htfloppy htdeco httilt htcocktail htviolet htsunday htturban bigbrim veil knitted ball htbucket cap',
  neck: 'horn chain hbregiment hbfans hbtower hbhula hbatoms hbknitted hbnarrow hbplate hbrings hbstirrup hbyellow hbbow hbspots hbsilkbow hbcravat hbtartan hbbridle hbcross hblocket hblove hbchoker hbstring hbjet hbsweets hbsilver medal',
  lapel: 'hbcarn hbwhitecarn hbgardenia hborchid hbrose hbviolets hbcamellia hbunion hbflag hbpeacock hbcameo hbcherries hbbee hblinen hbredsilk hbfoulard hbribbons',
  eyes: 'spectacles eyround eyhorn eyshell eyhalf eyeight eyaviator eybrow eycat eystones eyheavy eyhuge eyred eyrimless eyclear eyrose',
  hair: 'hrside hrcentre hrslick hrshort hrcrew hrflat hrduck hrpomp hrmop hrcollar hrmullet hrmane hrcaesar hrfade hrunder hrafro hrbob hrshingle hrfinger hrwave hrplatinum hrpin hrpage hrvictory hrpeek hrpoodle hrgamine hrtwist hrbouffant hrbeehive hrflip hrlong hrshag hrwedge hrfeather hrbig hrlayers hrlob hrchignon',
};
const ROWS: Record<string, ThingDef[]> = Object.fromEntries(Object.entries(TASTE).map(([s, t]) => [s, t.split(' ').map((k) => THING[k]).filter((x) => x?.sort === s)]));
/** One of those: most people go into a shop for the same hat as everybody else. */
export const ordinary = new Set(Object.values(TASTE).flatMap((t) => t.split(' ')));
export const clothes = (k: string) => THING[k]?.sort in TASTE;
/** How many in a hundred have one, in each sort of dress. */
const ODDS: Partial<Record<Dress, Record<string, number>>> = {
  boss: { suit: 20, coat: 16, hat: 26, neck: 45, lapel: 32, hair: 40 }, suit: { suit: 16, coat: 12, hat: 20, neck: 40, lapel: 18, hair: 40 }, sport: { suit: 24, coat: 14, hat: 20, neck: 30, lapel: 8, hair: 50 }, street: { coat: 26, hat: 26, neck: 12, hair: 50 },
  work: { coat: 10, hat: 14, hair: 40 }, clerk: { neck: 40, hat: 8, hair: 40 }, lady: { suit: 35, coat: 22, hat: 30, neck: 40, lapel: 14, hair: 60 }, office: { suit: 15, neck: 20, lapel: 14, hat: 8, hair: 55 }, plain: { suit: 15, coat: 10, hat: 14, neck: 14, hair: 55 },
};
const UP_TO: Partial<Record<Dress, number>> = { street: 45, work: 20, clerk: 30, plain: 30, office: 60, sport: 90 };
const hash = (n: number) => { let x = (n | 0) ^ 0x9e3779b9; x = Math.imul(x ^ (x >>> 16), 0x85ebca6b); x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
function taste(w: World, p: Person, but: string[]): string[] {
  const f = faceOf(w, p), odds = ODDS[f.dress]; if (!odds || age(w, p) < 18 || f.marks.includes('mourning')) return [];
  const ten = Math.floor((f.style + p.id % 10) / 10), had = new Set(but.map((k) => SPOT[THING[k]?.sort])), out: string[] = [], most = UP_TO[f.dress] ?? 400;
  for (const [i, s] of Object.keys(TASTE).entries()) {
    if (had.has(s as Spot) || (s === 'eyes' ? !f.marks.includes('glasses') || hash(p.id * 41 + 9) > 0.6 : hash(p.id * 41 + i * 7 + ten * 1009) * 100 >= (odds[s] ?? 0)) || (s === 'coat' && out.length && hash(p.id) < 0.5)) continue;
    // nobody goes bald at the barber's, and nobody bald goes back
    if (s === 'hair' && p.sex === 'm' && age(w, p) > 44) continue;
    const all = ROWS[s].filter((t) => (t.from ?? 0) <= f.style && (t.to ?? 9999) >= f.style && (!t.sex || t.sex === p.sex) && (s === 'hair' || t.price <= most)); if (all.length) out.push(all[Math.floor(hash(p.id * 67 + i * 31 + ten * 211) * all.length)].key);
  }
  return out;
}
/** Everybody's. It's asked for every face on every page, so what doesn't change inside a month isn't worked out twice. */
const seen = new WeakMap<World, { at: number; by: Map<number, string[]> }>();
export function wears(w: World, p: Person): { on?: string[]; taste?: string[] } | undefined {
  const o = w.v2?.own; if (!o || (isInside(w, p) && p.died === undefined)) return undefined;
  if (p.id === me(w)?.id && o.of === p.id) return { on: posed(o).map((x) => x.k) };
  const on = dressed(o, p), at = Math.floor(w.day / 30);
  if (o.sat?.[p.id]) return { on: o.sat[p.id] };
  let m = seen.get(w); if (!m || m.at !== at) { m = { at, by: new Map() }; seen.set(w, m); }
  let t = m.by.get(p.id); if (!t) { t = taste(w, p, []); m.by.set(p.id, t); }
  const had = new Set(on.map((k) => SPOT[THING[k].sort])); return { ...(on.length ? { on } : {}), taste: t.filter((k) => !had.has(SPOT[THING[k].sort])) };
}

/** Which of the looks he has on, and which he's one thing short of. */
export function looksOf(o: OwnV2, fits: (k: string) => boolean): { done: LookDef[]; near: { l: LookDef; want: string }[] } {
  const on = new Set(posed(o).map((x) => x.k)), done: LookDef[] = [], near: { l: LookDef; want: string }[] = [];
  for (const l of LOOKS) { const short = l.need.filter((r) => !r.some((k) => on.has(k))), want = short[0]?.find((k) => THING[k] && fits(k)); if (!short.length) done.push(l); else if (short.length === 1 && l.need.length > 2 && want) near.push({ l, want }); }
  return { done, near };
}
