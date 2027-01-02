// What they look like: suit. How things are cut is in tailor/cut.tsx (jackets, collars, ties), gown.tsx and top.tsx; what there is, in the other three.
import type { Props } from '../../props/kit';
import { BOTH } from './tailor/both';
import { MEN } from './tailor/men';
import { WOMEN } from './tailor/women';
export const TAILOR: Props = { ...MEN, ...WOMEN, ...BOTH };
