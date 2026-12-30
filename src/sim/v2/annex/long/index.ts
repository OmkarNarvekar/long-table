// The long game: what he does about them, over eighty years. Which of you works for the other? Each idea is a file here, and this is the list.
import type { Shelf } from '../../scenes/shelves';
import { bookIdea } from './book';
import { endIdea } from './end';
import { insideIdea } from './inside';
import type { Idea } from './kit';
import { nextIdea } from './next';
import { slowIdea } from './slow';
import { twoIdea } from './two';
import { whichIdea } from './which';

export const LONG: readonly Idea[] = [bookIdea, twoIdea, insideIdea, whichIdea, slowIdea, nextIdea, endIdea];
export const LONG_STORIES = LONG.flatMap((x) => x.stories ?? []);
export const LONG_SHELF: Shelf = { key: 'long', label: 'THE ANNEX: THE LONG GAME', tip: 'What you do about them, over eighty years. Whatever each of these needs is arranged for you first.', stories: LONG_STORIES };
