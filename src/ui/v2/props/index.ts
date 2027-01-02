// What everything in the shops looks like, in colour, and on whoever has it.
import { addProps } from '../../props/kit';
import { TAILOR } from './tailor';
import { COATS } from './coats';
import { HATS } from './hats';
import { JEWELS } from './jewels';
import { HABER } from './haber';
import { BARBER } from './barber';
import { WALLS } from './walls';
import { ROOMS } from './rooms';
import { BEASTS } from './beasts';
import { CELLAR } from './cellar';
import { MOTOR } from './motor';
import { COUNTER } from './counter';
for (const x of Object.values(BEASTS)) x.pet = true;
addProps(TAILOR, COATS, HATS, JEWELS, HABER, BARBER, WALLS, ROOMS, BEASTS, CELLAR, MOTOR, COUNTER);
