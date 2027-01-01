// The Director, and what is needed to work for it. Nothing in this folder may know a letter, a rank or a mechanic by name, or import a file
// that does: `npm run check:letters` fails if it does. What plugs in is in directors/, cards/ and the files of each mechanic.
import { Director } from './core';

/** It is told where it is and how to go about it when the game is wired (`OPEN` in directors/house.ts). */
export const director = new Director();

export { CastingOffice, Part, type Ref } from './casting';
export { arcOf, type Arc, type Phase } from './arc';
export { BestOffer, InTurn, type CastIt, type Choice, type Chooser, type Judge } from './chooser';
export { Director } from './core';
export { addFacts, Fact, fact, FACTS, look, once, type Look } from './facts';
export { type House, type Seat } from './house';
export { Pace, type PaceRules } from './pace';
export { type Weaver, type Woven } from './weave';
export { Scene, SubDirector, type Brewing, type Cast, type Pitch, type Report, type StandIn, type Word } from './scene';
