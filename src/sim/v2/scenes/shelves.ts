// Every set piece there is, on its shelf: by the years that it belongs to, and the small ones by themselves. The Screenwriter picks from these, and
// the Back Room has a drawer for each shelf. A new story is a file in `data/`, and its name here.
import { BARRELS } from './data/barrels';
import { BESIDE } from './data/beside';
import { CAMERAS } from './data/cameras';
import { CANDIDATE } from './data/candidate';
import { CHAIN } from './data/chain';
import { CLEANMAN } from './data/cleanman';
import { COLDCASE } from './data/coldcase';
import { DARK } from './data/dark';
import { EIGHT } from './data/eight';
import { EMPTY } from './data/empty';
import { FALLS } from './data/falls';
import { FLOUR } from './data/flour';
import { GOODSUIT } from './data/goodsuit';
import { INNOCENT } from './data/innocent';
import { ISLE } from './data/island';
import { LASTTABLE } from './data/lasttable';
import { LEDGERS } from './data/ledgers';
import { LIFT } from './data/lift';
import { MEMOIR } from './data/memoir';
import { MOUNTAINS } from './data/mountains';
import { ONEROOM } from './data/oneroom';
import { POUR } from './data/pour';
import { RECORDING } from './data/recording';
import { RETURNED } from './data/returned';
import { ROAD } from './data/road';
import { RUBBISH } from './data/rubbish';
import { SAILING } from './data/sailing';
import { SEATING } from './data/seating';
import { SHIP } from './data/ship';
import { SOUP } from './data/soup';
import { STAMPS } from './data/stamps';
import { SUPPER } from './data/supper';
import { VERSIONS } from './data/versions';
import { VOICE } from './data/voice';
import { VOTES } from './data/votes';
import { WATER } from './data/water';
import { CAKE } from './data/small/cake';
import { CHOIR } from './data/small/choir';
import { COAT } from './data/small/coat';
import { DOG } from './data/small/dog';
import { HAT } from './data/small/hat';
import { LENT } from './data/small/lent';
import { PARROT } from './data/small/parrot';
import { PIANO } from './data/small/piano';
import { SANTA } from './data/small/santa';
import { SAUCE } from './data/small/sauce';
import { SNOW } from './data/small/snow';
import { TAILOR } from './data/small/tailor';
import { TIP } from './data/small/tip';
import { TRAM } from './data/small/tram';
import { WINDOW } from './data/small/window';
import { WRONGNUMBER } from './data/small/wrongnumber';
import type { Story } from './kit';

export interface Shelf { key: string; label: string; tip: string; stories: readonly Story[] }
export const SHELVES: readonly Shelf[] = [
  { key: 'dry', label: 'SET PIECES: THE DRY YEARS', tip: 'Longer stories that were written beforehand, and wait for the right people. These ones are from before 1933.', stories: [BARRELS, SHIP, SUPPER, MOUNTAINS] },
  { key: 'hard', label: 'SET PIECES: HARD TIMES, AND THE WAR', tip: 'Set pieces from 1933 to 1946.', stories: [LEDGERS, CANDIDATE, CLEANMAN, SOUP, WATER, RETURNED, STAMPS, SAILING] },
  { key: 'boom', label: 'SET PIECES: THE BOOM, AND THE CAMERAS', tip: 'Set pieces from 1946 to 1968.', stories: [ISLE, ROAD, POUR, VOICE, FALLS, CAMERAS, BESIDE, VOTES] },
  { key: 'bad', label: 'SET PIECES: THE BAD YEARS', tip: 'Set pieces from 1969 to 1979.', stories: [EMPTY, RUBBISH, FLOUR, DARK] },
  { key: 'late', label: 'SET PIECES: THE RECKONING, AND AFTER', tip: 'Set pieces from 1980 to 2019.', stories: [RECORDING, EIGHT, GOODSUIT, CHAIN, MEMOIR, COLDCASE, LASTTABLE] },
  { key: 'any', label: 'SET PIECES: ANY YEAR', tip: 'Set pieces that could happen in nearly any year.', stories: [VERSIONS, INNOCENT, SEATING, ONEROOM, LIFT] },
  { key: 'small', label: 'SMALL STORIES', tip: 'A scene or two. They come more often than the long ones.', stories: [PIANO, COAT, DOG, SAUCE, HAT, WINDOW, WRONGNUMBER, PARROT, TAILOR, SANTA, TRAM, CAKE, LENT, SNOW, TIP, CHOIR] },
];
export const SET_PIECES: readonly Story[] = SHELVES.flatMap((x) => x.stories);
