// What they look like: beast. Dogs, cats, birds, horses and the rest each have a file in beasts/.
import type { Props } from '../../props/kit';
import { BIRDS } from './beasts/birds';
import { CATS } from './beasts/cats';
import { DOGS } from './beasts/dogs';
import { HORSES } from './beasts/horses';
import { ODD } from './beasts/odd';
export const BEASTS: Props = { ...CATS, ...DOGS, ...BIRDS, ...HORSES, ...ODD };
