// What the letters of the law share: their words, and how the law looks at his whole outfit.
import { addOutfitHeat } from '../../law';
import { yearOf } from '../../calendar';
import { age, isAlive } from '../../world';
import { numberWord } from '../../text';
import { outfitOf, price } from '../../stories/kit';
import type { Person, World } from '../../types';
import { addWords } from '../say';
import { scenes } from '../scene';
import type { Does } from '../results';

export const scene = scenes({});
/** The law looks harder at the whole outfit, or less hard. */
export const outfitHeat = (n: number): Does => (s) => addOutfitHeat(outfitOf(s.w, s.you), n);
/** A sum in the money of 1945, paid at the time and never asked for first. */
export const spend = (n: number): Does => (s) => { s.you.wealth = Math.max(0, s.you.wealth - price(s.w, n)); };
/** Her own children who are still at home. */
export const young = (w: World, p: Person) => p.children.filter((id) => isAlive(w.people[id]) && age(w, w.people[id]) < 18).length;

addWords({
  lawpaper: (s) => ['the Herald', 'the Courier', 'the Evening Ledger'][s.w.player.houseId % 3],
  lawcar: (s) => (yearOf(s.w.day) < 1950 ? 'a Packard' : 'a Cadillac'),
  lawcalling: (s) => (s.you.role === 'clerk' ? 'clerk' : `${s.you.sex === 'm' ? 'man' : 'woman'} of your stated occupation`),
  lawcunning: (s) => String(s.you.skills.cunning),
  lawmenace: (s) => String(s.you.rep.menace),
  /** The year that he was ten. */
  lawtenth: (s) => String(yearOf(s.you.born + 3653)),
  lawbrood: (s) => { const q = s.p('woman'), n = q ? young(s.w, q) : 0; return n > 2 ? numberWord(n) : 'two'; },
});
