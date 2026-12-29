// Who stands up for him: the one the court gives you, your own man, or the best there is.
import { bestLawyer } from '../../law';
import { counsel } from '../../somebody';
import { P, type World } from '../kit';

/** Read only: the name of whoever is already his lawyer. `counsel` finds him one. */
export const counselName = (w: World, grade: number): string => { if (grade >= 2) return bestLawyer(w); if (grade === 0) return 'the court\'s own lawyer'; const p = P(w, w.player.counsel); return p ? `${p.first} ${p.last}` : counsel(w); };
