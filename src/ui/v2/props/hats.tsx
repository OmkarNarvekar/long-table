// What they look like: hat. The block that they're all made on is hats/block.tsx.
import type { Props } from '../../props/kit';
import { CAPS } from './hats/caps';
import { FELTS } from './hats/felts';
import { FINERY } from './hats/finery';
export const HATS: Props = { ...FELTS, ...CAPS, ...FINERY };
