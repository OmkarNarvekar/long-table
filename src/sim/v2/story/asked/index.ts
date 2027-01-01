// Every question that the story can ask. To add one: write it in a file of its own (docs/V2.md, "A question"), and put it in this list.
import type { Asks } from '../kit';
import { BLOOD } from './blood';
import { FEAR } from './fear';
import { HEIR } from './heir';
import { MERCY } from './mercy';
import { PRICE } from './price';
import { RISE } from './rise';
import { TALK } from './talk';
import { TWO } from './two';
import { VOWS } from './vows';
import { WORD } from './word';

export const QUESTIONS: readonly Asks[] = [TALK, PRICE, RISE, BLOOD, TWO, VOWS, MERCY, WORD, FEAR, HEIR];
export const byStory = (id: string): Asks | undefined => QUESTIONS.find((q) => q.story.id === id);
