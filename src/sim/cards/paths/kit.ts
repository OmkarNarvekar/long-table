// What the ways in have in common. Each is told once, on the first morning, to whoever has just been built (paths.ts). Nobody who brings
// one says who is in it, so every part works itself out from the city, and works it out again when the letter is answered: the man for
// whom a letter of introduction was written is whoever runs things when it is handed over.
import type { Cast, Ref } from '../../director';
import { PersonPart, PlacePart } from '../../directors/parts';
import { outfitFor } from '../../paths';
import type { Person, World } from '../../types';
import { ensureIndex, isAlive, P, type Ctx } from '../../world';
import type { CardDef } from '../card';
import { addWords } from '../say';
import { SceneCard } from '../scene';
import { EVENT } from '../formula';
import type { Stage } from '../stage';

const you = ({ w }: Ctx) => w.people[w.player.charId];
export const myOutfit = (w: World, p: Person) => (p.outfitId === null ? undefined : w.outfits[p.outfitId]);

/** The one person that the city itself points at. If he is gone, nobody has the part. He is in no other letter's way. */
export class Known extends PersonPart {
  readonly sole = false;
  constructor(private readonly who: (c: Ctx) => Person | undefined, sex?: 'm' | 'f') { super({ age: [0, 130], anywhere: true, optional: true, sex }); }
  protected pool(c: Ctx): Iterable<Person> { const q = this.who(c); return q ? [q] : []; }
  protected weigh() { return 1; }
}
/** A place that the answer itself will find. */
export class FoundPlace extends PlacePart {
  constructor() { super({ optional: true }); }
  fits(): [Ref, number][] { return []; }
}

// ---------------------------------------------------------------- who there is

export const father = new Known((c) => P(c.w, you(c).father), 'm');
export const spouse = new Known((c) => P(c.w, you(c).spouse), 'f');
export const mentor = new Known((c) => P(c.w, you(c).mentor));
export const capo = new Known((c) => P(c.w, you(c).capo));
export const boss = new Known((c) => P(c.w, myOutfit(c.w, you(c))?.boss));
/** The friends from the stoop, one at a time. */
export const friendsOf = (w: World, p: Person): Person[] => [...(ensureIndex(w).relsBy.get(p.id) ?? [])].map((id) => w.people[id]).filter((q) => q && isAlive(q) && w.rels[`${p.id}>${q.id}`]?.mems.some((m) => m.act === 'grew_up_together'));
export const friend = (n: number) => new Known((c) => friendsOf(c.w, you(c))[n]);
/** Whoever the letter of introduction is for: the man who runs the outfit of his own people. */
export const addressee = new Known((c) => { const o = outfitFor(c.w, you(c).heritage); return o ? P(c.w, o.boss) : undefined; });

// ---------------------------------------------------------------- he or she, and other words

const woman = (s: Stage, key: string) => s.p(key)?.sex === 'f';
/** {bosshe}, {bosshim}, {bosshis}, and the same for a capo and a godfather. With nobody in the part, it is a man. */
const pronouns = (stem: string, key: string) => ({ [`${stem}he`]: (s: Stage) => (woman(s, key) ? 'she' : 'he'), [`${stem}him`]: (s: Stage) => (woman(s, key) ? 'her' : 'him'), [`${stem}his`]: (s: Stage) => (woman(s, key) ? 'her' : 'his') });
const her = (s: Stage) => s.you.heritage;
addWords({
  ...pronouns('boss', 'boss'), ...pronouns('capo', 'capo'), ...pronouns('gf', 'mentor'),
  /** The boss, who is your mother's brother, or sister. */
  unc: (s) => (woman(s, 'boss') ? 'aunt' : 'uncle'),
  /** The bride's two parents: the one who is the capo, and the other. */
  bridepa: (s) => (woman(s, 'capo') ? 'mother' : 'father'), bridema: (s) => (woman(s, 'capo') ? 'father' : 'mother'),
  boatcame: (s) => (her(s) === 'black' ? 'came up from the South on the train' : her(s) === 'anglo' ? 'came down from the mill towns upstate' : 'came over'),
  boatpriest: (s) => (her(s) === 'black' ? 'the pastor of your church back home' : her(s) === 'anglo' ? 'the foreman who fired you' : her(s) === 'jewish' || her(s) === 'russian' ? 'the rabbi of your town' : her(s) === 'chinese' ? 'the elders of your village association' : 'the priest of your village'),
  /** The family he walked out of. */
  oldfamily: (s) => s.w.outfits[Number(s.x.old)]?.name ?? 'your old family',
});

// ---------------------------------------------------------------- the card

export class Path extends SceneCard {
  /** Everything that the city points at is looked for again, and what was worked out at the start and kept is kept. */
  private now(c: Ctx, x: Cast): Cast {
    const y: Cast = { ...x };
    for (const [k, part] of Object.entries(this.parts)) if (part instanceof Known) delete y[k];
    return this.ready(c, y);
  }
  resolve(c: Ctx, x: Cast, key: string) { return super.resolve(c, this.now(c, x), key); }
  /** On the autopilot it arrives with no cast at all. */
  alone(c: Ctx, x: Cast) { super.alone(c, this.ready(c, x)); }
}
export const path = (name: string, art: string, def: CardDef): SceneCard => new Path(name, { formula: EVENT, stamp: 'THE BEGINNING', art, waits: null, ...def });
