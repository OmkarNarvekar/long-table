// The two kinds of list there are. A third is a class of its own (a `People`), one line here, and `list` on the sheet of its racket.
import { addKind, listHooks } from './list';
import { Loans } from './loans';
import { Round } from './round';

export function wireLists(raise: typeof listHooks.raise) { listHooks.raise = raise; addKind('round', Round); addKind('loans', Loans); }
export * from './list';
