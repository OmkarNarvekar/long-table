// The formulas of the stories that are told at the table. A formula is a kind of story: who has to be in it, what makes sense, who
// remembers it, and what becomes of them. A story says only what is its own: which relative, how old, and any twist. The words are in
// cases.ts and asks.ts.
//
//   Plea          somebody asks for something for somebody close to him. Both remember who helped.
//     Against     he asks for something to be done about him. The one it is done to is afraid, not grateful.
//     Slipping    a plea about somebody who is lost if nobody helps
//     Match       he wants to marry. They are both single, and a yes marries them.
//     Behind      a relative who only comes into it when the player asks what is behind it. He owes nobody anything.
//   Arrival       somebody nobody here has met. A yes brings him to the city.
//
// In the words {kin} is "son Paul", to go after "{f}'s"; {k} is "Paul"; {kn} is the whole name. Whoever has a name is real. Where nobody
// fits, a story with `passing` can be told about somebody who has none, and it says where he is going, so nobody looks for him.
import { RING } from '../directors/close';
import { makePerson, marry } from '../gen';
import { die } from '../life';
import { first, nm } from '../text';
import type { Person, World } from '../types';
import { age, ensureIndex, isAlive, isAway, isInside, isLawman, kinLabel, P, remember, tieWord, type Ctx } from '../world';

type Ring = (w: World, of: Person) => (Person | undefined)[];
/** What is true of him afterwards, by the answer that was given and came off. "gone" is when the one who asked was never seen; "well" and "ill" are when it comes round again. A sentence, if there is something to add. */
type Fates = Record<string, (c: Ctx, p: Person, k: Person) => string | void>;

/** The player's own house: he would know about it already, and it would be told differently. */
const own = (w: World, k: Person) => /^(father|mother|son|daughter|wife|husband)$/.test(kinLabel(w, w.people[w.player.charId], k) ?? '');
const single = (w: World, q: Person) => !isAlive(P(w, q.spouse));
/** Somebody from the same streets, who is no relative. */
const near = (ok: (w: World, q: Person) => boolean = () => true): Ring => (w, p) => [...ensureIndex(w).alive].map((id) => w.people[id]).filter((q) => q.hood === p.hood && q.houseId !== p.houseId && q.outfitId === null && ok(w, q));
const off = (w: World, k: Person, days: number, why: string, where: string) => { k.away = { since: w.day, until: w.day + days, why, where }; };
const better = (k: Person, s: 'acumen' | 'nerve', n: number) => { k.skills[s] = Math.min(20, k.skills[s] + n); };
const wed = (c: Ctx, a: Person, b: Person) => { if (single(c.w, a) && single(c.w, b)) marry(c, a.sex === 'm' ? a : b, a.sex === 'm' ? b : a); };

export abstract class Formula {
  /** Everybody it could be about, for this one who is asking. Nobody is made up. */
  cast(_w: World, _p: Person): Person[] { return []; }
  /** It is about somebody, so it can't be told without him. */
  get needs(): boolean { return true; }
  words(_w: World, _p: Person, _k?: Person): Record<string, string> { return {}; }
  /** What is said after the story, if he is only passing through. */
  leaving(_k?: Person): string { return ''; }
  /** What he feels about the player for it. `f` is how the one who asked feels. */
  remembers(_c: Ctx, _k: Person, _f: number): void {}
  /** What becomes of him. */
  then(_c: Ctx, _what: string, _p: Person, _k: Person): string { return ''; }
  /** Somebody who comes into the city by it. */
  brings(_c: Ctx, _what: string, _p: Person): Person | undefined { return undefined; }
  /** How many years until it comes round again as bad news, where it isn't the usual. */
  readonly ill?: number;
}

interface PleaDef {
  /** Where to look for him, nearest first. */
  who: readonly Ring[]; sex?: 'm' | 'f'; age: readonly [number, number];
  /** He is close to the player, and not to the one who is asking. */
  yours?: boolean;
  /** Overseas will do. */
  anywhere?: boolean;
  asker?: (w: World, p: Person) => boolean; ok?: (w: World, k: Person, p: Person) => boolean;
  /** What to call him, if "son" or "nephew" won't do. */
  word?: string;
  passing?: { kin: string; k: string; line: string };
  fates?: Fates;
}
export class Plea extends Formula {
  constructor(readonly def: PleaDef) { super(); }
  private of(w: World, p: Person) { return this.def.yours ? w.people[w.player.charId] : p; }
  protected suits(w: World, k: Person, p: Person): boolean {
    const d = this.def, a = age(w, k);
    return isAlive(k) && k.id !== w.player.charId && k.id !== p.id && !isLawman(w, k) && (d.yours || !own(w, k)) && (!d.sex || k.sex === d.sex) && a >= d.age[0] && a < d.age[1] + 1 && (d.anywhere || (!isInside(w, k) && !isAway(w, k))) && (!d.ok || d.ok(w, k, p));
  }
  protected asks(w: World, p: Person): boolean { return !this.def.asker || this.def.asker(w, p); }
  cast(w: World, p: Person): Person[] {
    if (!this.asks(w, p)) return [];
    for (const ring of this.def.who) { const l = [...new Set(ring(w, this.of(w, p)))].filter((k): k is Person => !!k && this.suits(w, k, p)); if (l.length) return l; }
    return [];
  }
  get needs() { return !this.def.passing; }
  words(w: World, p: Person, k?: Person): Record<string, string> {
    const { word, passing } = this.def;
    return k ? { kin: `${word ?? tieWord(w, this.of(w, p), k)} ${first(k)}`, k: first(k), kn: nm(k) } : passing ? { kin: passing.kin, k: passing.k, kn: passing.k } : {};
  }
  leaving(k?: Person) { return k ? '' : this.def.passing?.line ?? ''; }
  remembers({ w }: Ctx, k: Person, f: number) { if (f) remember(w, k.id, w.player.charId, f > 0 ? { kind: 'debt', act: 'table_kin', w: f * 0.9 } : { kind: 'slight', act: 'table_kin_no', w: -f * 0.5 }); }
  then(c: Ctx, what: string, p: Person, k: Person) { return this.def.fates?.[what]?.(c, p, k) || ''; }
}
export class Against extends Plea {
  remembers({ w }: Ctx, k: Person, f: number) { if (f > 0) remember(w, k.id, w.player.charId, { kind: 'dread', act: 'table_warned', w: 7 }); }
}
export class Slipping extends Plea {
  readonly ill = 1.5;
  constructor(private readonly how: string, def: PleaDef) { super(def); }
  then(c: Ctx, what: string, p: Person, k: Person) {
    const own = this.def.fates?.[what]; if (own) return own(c, p, k) || '';
    if (what === 'gone' || what === 'ill') die(c, k, this.how);
    return '';
  }
}
export class Match extends Plea {
  constructor(private readonly yes: readonly string[], def: PleaDef) { super(def); }
  protected asks(w: World, p: Person) { return p.sex !== this.def.sex && single(w, p) && super.asks(w, p); }
  protected suits(w: World, k: Person, p: Person) { return single(w, k) && super.suits(w, k, p); }
  then(c: Ctx, what: string, p: Person, k: Person) { if (this.yes.includes(what)) wed(c, p, k); return super.then(c, what, p, k); }
}
export class Behind extends Plea { remembers() { /* he doesn't know that it was said */ } }
export class Arrival extends Formula {
  constructor(private readonly yes: readonly string[]) { super(); }
  get needs() { return false; }
  words(_w: World, _p: Person, k?: Person) { return k ? { k: first(k), kn: nm(k) } : {} as Record<string, string>; }
  brings(c: Ctx, what: string, p: Person) {
    if (!this.yes.includes(what)) return undefined;
    const { w, rng } = c, pa = P(w, p.father), k = makePerson(c, { sex: 'm', age: Math.max(19, Math.min(60, age(w, p) + rng.int(-7, 7))), heritage: p.heritage, houseId: p.houseId, last: p.sex === 'm' ? p.last : pa?.last ?? p.last, hood: p.hood, tier: 'full', role: 'dockworker', father: p.father, mother: p.mother });
    if (!k.traits.includes('offtheboat')) k.traits.push('offtheboat');
    remember(w, k.id, w.player.charId, { kind: 'debt', act: 'table_kin', w: 18 });
    return k;
  }
}

// ---------------------------------------------------------------- which story goes by which

const { children, grandchildren, nephews, siblings, siblingsMates, matesSiblings, cousins, parents, matesParents, mate } = RING;
const YOUNG = [children, nephews, siblings, grandchildren];
/** The girl marries somebody from the same streets, and he is real as well. */
const groom = (c: Ctx, p: Person, k: Person): string | void => {
  const { w, rng } = c, l = near((q, m) => m.sex === 'm' && single(q, m) && Math.abs(age(q, m) - age(q, k)) < 9 && age(q, m) >= 19 && !isInside(q, m) && !isAway(q, m))(w, p); if (!l.length) return;
  const m = rng.pick(l)!; wed(c, m, k); return `${first(k)} is married to ${nm(m)} now, and has told everybody how it's spelled.`;
};
const toWar = ({ w }: Ctx, _p: Person, k: Person) => off(w, k, 700, 'the war', 'overseas');
const toDocks = (_c: Ctx, _p: Person, k: Person) => { k.role = 'dockworker'; };

const NEEDS_BY: Record<string, Formula> = {
  bed: new Plea({ who: [children, grandchildren, nephews], sex: 'm', age: [4, 15] }),
  nephew: new Plea({ who: [children, nephews, siblings, matesSiblings, cousins], sex: 'm', age: [16, 34], passing: { kin: 'nephew', k: 'the boy', line: 'The boy was only ever here on a visit. The boy goes home to Scranton on the day that it\'s settled.' } }),
  school: new Plea({ who: [children, grandchildren, nephews], sex: 'f', age: [6, 11] }),
  stove: new Plea({ who: [children, grandchildren], age: [0, 4] }),
  coat: new Plea({ who: [children, grandchildren], sex: 'm', age: [6, 17] }),
  bully: new Plea({ who: [children, grandchildren, nephews], sex: 'm', age: [6, 13] }),
  night_nurse: new Plea({ who: [parents, matesParents], sex: 'f', age: [58, 110] }),
  license: new Match(['yes', 'owe'], { who: [near()], sex: 'f', age: [17, 25] }),
};
const CATCHES_BY: Record<string, Formula> = {
  crossed: new Behind({ who: [siblings], sex: 'm', age: [18, 80] }),
  sweet: new Behind({ who: [siblings], sex: 'f', age: [18, 45], ok: single }),
};
const CASES_BY: Record<string, Formula> = {
  boy_window: new Plea({ who: [near()], sex: 'm', age: [10, 15], fates: { well: (_c, _p, k) => { k.role = 'shopkeeper'; } } }),
  husband: new Against({ who: [mate], sex: 'm', age: [18, 80], fates: { ticket: ({ w }, p) => off(w, p, 1200, 'a new start', 'another city') } }),
  son_smart: new Plea({ who: YOUNG, sex: 'm', age: [15, 20], fates: {
    pay: (_c, _p, k) => { better(k, 'acumen', 3); if (!k.traits.includes('collegeman')) k.traits.push('collegeman'); }, work: (_c, _p, k) => { k.role = 'clerk'; better(k, 'acumen', 2); }, no: toDocks, gone: toDocks,
    well: (_c, _p, k) => { if (k.outfitId === null) k.role = 'lawyer'; } } }),
  dowry: new Plea({ who: [children, nephews, siblings], sex: 'f', age: [18, 32], ok: single, fates: { do: groom, come: groom } }),
  missing_girl: new Plea({ who: [children, nephews, siblings], sex: 'f', age: [18, 21], ok: single }),
  fight_fix: new Plea({ who: [parents], sex: 'm', age: [30, 90] }),
  baker_marriage: new Match(['ask', 'push'], { who: [near((_w, q) => q.role === 'seamstress')], sex: 'f', age: [20, 45] }),
  bad_card: new Plea({ who: [matesParents], sex: 'm', age: [36, 100] }),
  ration_wife: new Plea({ who: [mate], sex: 'm', age: [18, 45], anywhere: true, ok: isAway, asker: (w, p) => p.children.some((id) => isAlive(w.people[id]) && age(w, w.people[id]) < 7) }),
  draft: new Slipping('the war', { who: YOUNG, sex: 'm', age: [18, 25], fates: { go: toWar, gone: toWar, north: ({ w }, _p, k) => off(w, k, 365 * 6, 'the draft', 'Montreal') } }),
  son_pills: new Slipping('the needle', { who: YOUNG, sex: 'm', age: [17, 26], fates: { farm: ({ w }, _p, k) => off(w, k, 45, 'the cure', 'a farm upstate') } }),
  two_brothers: new Slipping('a long illness', { who: [siblings], sex: 'm', age: [45, 100] }),
  cousin_talks: new Against({ who: [cousins, siblings, siblingsMates, matesSiblings], sex: 'm', age: [18, 65], fates: { send: ({ w }, _p, k) => off(w, k, 1000, 'the climate', 'the desert'), hurt: (_c, _p, k) => { k.health = Math.max(15, k.health - 25); } } }),
  phone_photo: new Plea({ who: [nephews, cousins, children, matesSiblings], sex: 'm', age: [14, 32], yours: true }),
  immigrant: new Arrival(['job', 'pay']),
};
/** Every formula by its story, for the check. */
export const FORMULAS = [...Object.entries(CASES_BY), ...Object.entries(NEEDS_BY).map(([k, f]) => [`n:${k}`, f] as const), ...Object.entries(CATCHES_BY).map(([k, f]) => [`c:${k}`, f] as const)];
/** The formula that a story at the table goes by. A small need is "n:need:catch", and one relative is enough for it: the need's, or else the catch's. */
export function formulaOf(key: string): Formula | undefined { const [n, a, b] = key.split(':'); return n === 'n' ? NEEDS_BY[a] ?? CATCHES_BY[b] : CASES_BY[n]; }
export const needFormula = (need: string) => NEEDS_BY[need];
export const catchFormula = (what: string) => CATCHES_BY[what];
