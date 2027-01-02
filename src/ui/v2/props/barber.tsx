// What they look like: hair, eyes, smoke. The barber's drawings are in barber/men, women and beards, the optician's in barber/eyes, the tobacconist's in barber/smoke.
import type { Props } from '../../props/kit';
import { MEN } from './barber/men';
import { WOMEN } from './barber/women';
import { BEARDS } from './barber/beards';
import { EYES } from './barber/eyes';
import { SMOKES } from './barber/smoke';
export const BARBER: Props = { ...MEN, ...WOMEN, ...BEARDS, ...EYES, ...SMOKES };
