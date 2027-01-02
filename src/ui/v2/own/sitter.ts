// The sitter: nobody in the story. They stand in the Settings with a bit of everything on, so that each choice there has something to change.
import { GENES, GI } from '../../../sim/facegenes';
import type { PersonRef } from '../../../sim/viewtypes';

const g = GENES.map((_, i) => 32 + ((i * 29) % 40)); g[GI.skin] = 34; g[GI.hairTone] = 78; g[GI.curl] = 30;
export const sitter: PersonRef = {
  id: -1, first: 'The', last: 'Sitter', post: '', portraitSeed: 20261, sex: 'm', age: 41, alive: true, intel: 2,
  face: { g, year: 1936, style: 1936, dress: 'suit', wear: 0, marks: [], mood: 'contempt', on: ['whitefedora', 'hbcarn', 'eyround', 'smcorona', 'hrslick', 'stick', 'parrot', 'stag', 'brown'], taste: ['hbregiment'] },
} as unknown as PersonRef;
