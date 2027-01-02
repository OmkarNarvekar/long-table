// What they look like: art. The pictures with beards and gold on them are in walls/old, the ones that somebody laughed at are in walls/new, and
// what stands on the floor or a shelf is in walls/solid. How a picture is framed, and hung behind somebody, is in walls/hang.
import type { Props } from '../../props/kit';
import { OLD } from './walls/old';
import { NEW } from './walls/new';
import { SOLID } from './walls/solid';
const { boats: _boats, ...old } = OLD;
export const WALLS: Props = { ...old, ...NEW, ...SOLID };
