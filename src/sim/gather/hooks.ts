// The four places in the sim where an evening can begin: somebody is married, somebody is buried, the player inherits, and
// the player has paid for a hall. A file of its own, so that life.ts and spend.ts need not know about the rest of gather/.
import type { Person } from '../types';
import type { Ctx } from '../world';

export const gatherHooks: {
  wedding?: (c: Ctx, groom: Person, bride: Person, brideHouse: number) => void;
  funeral?: (c: Ctx, dead: Person, cause: string) => void;
  heir?: (c: Ctx, dead: Person, heir: Person) => void;
  own?: (c: Ctx, kind: 'wedding' | 'party', chairs: number, a?: number, b?: number) => void;
} = {};
