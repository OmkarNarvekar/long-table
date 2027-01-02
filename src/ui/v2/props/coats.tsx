// What they look like: coat. The cutting is in coats/: the table (rack), how a coat goes together (cut), the hair on it (fur), and the four rails.
import type { Props } from '../../props/kit';
import { FURS } from './coats/furs';
import { RARE } from './coats/rare';
import { SHORT } from './coats/short';
import { TOWN } from './coats/town';
export const COATS: Props = { ...TOWN, ...FURS, ...SHORT, ...RARE };
