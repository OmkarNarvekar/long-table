// What they look like: neck, lapel.
import type { Props } from '../../props/kit';
import { TIES } from './haber/ties';
import { CHAINS } from './haber/chains';
import { SCARVES } from './haber/scarves';
import { LAPELS } from './haber/lapels';
export const HABER: Props = { ...TIES, ...CHAINS, ...SCARVES, ...LAPELS };
