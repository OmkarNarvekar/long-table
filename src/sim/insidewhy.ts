// The one line that closes a page to a man who is locked up. It is on its own so that the pages can have it without the whole dossier.
import type { Person, World } from './types';

const SHORT: Record<string, string> = { halloran: 'Halloran', coldwater: 'Coldwater', federal: 'Marlow Creek' };
/** Where the player is locked up, for the line that says why most of the dossier is closed. */
export const insideName = (key: string | undefined) => SHORT[key ?? ''] ?? 'prison';

/** Why most of the dossier is closed to a man who is locked up, or away. */
export function insideWhy(w: World, pl: Person): string {
  if (pl.inside) return `You are in ${insideName(pl.inside.prison)}. From a cell a man can write, send a parcel and call in what he is owed, and that is all. The rest waits until he is out.`;
  return 'You are away. It will wait until you are home.';
}
