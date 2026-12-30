// The drawings, by the key of the vigil that they belong to. One that hasn't got one is played in front of the street.
import type { Drawing } from '../Vigil';
import { narrows } from './narrows';
import { supper } from './supper';
import { woods } from './woods';
import { cameras } from './cameras';
import { ninedays } from './ninedays';
import { blackout } from './blackout';
import { eight } from './eight';
import { diner } from './diner';
import { oneroom } from './oneroom';
import { lift } from './lift';
import { tram } from './tram';
import { snow } from './snow';
import { memoir } from './memoir';

export const SETS: Record<string, Drawing | undefined> = { narrows, supper, woods, cameras, ninedays, blackout, eight, diner, oneroom, lift, tram, snow, memoir };
