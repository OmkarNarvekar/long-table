// The Director, and what is needed to work for it. Nothing in this folder may know a letter, a rank or a mechanic by name, or import a file
// that does: `npm run check:letters` fails if it does. What plugs in is in directors/, stories/ and the files of each mechanic.
import { InTurn } from './chooser';
import { Director } from './core';
import { Pace } from './pace';

export const director = new Director(new Pace({ gap: 9, afterCrisis: 4, afterBig: 21, held: 8, desk: 3 }), new InTurn());

export { CastingOffice, Part, type Ref } from './casting';
export type { Choice, Chooser } from './chooser';
export { Director } from './core';
export { addFacts, Fact, fact, FACTS, look, once, type Look } from './facts';
export { Pace, type PaceRules } from './pace';
export { Scene, SubDirector, type Cast, type Pitch, type Report, type StandIn, type Word } from './scene';
