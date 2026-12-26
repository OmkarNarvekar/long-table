// The second edition's screens. What is not listed here is the base game's own page.
import type { Edition } from '../../edition/ui';
import './words';
import './v2.css';
import { V2War } from './Board';
import { V2Family } from './Family';
import { V2Law } from './Law';
import { menu, type Brief } from './menu';
import { MyWars } from './MyWars';
import { V2BackRoom } from './BackRoom';
import { NightOverlay } from './Night';
import { OutfitName, V2Outfits } from './Outfits';
import { V2Start } from './Start';
import { V2Corner } from './Street';

export const edition: Edition = {
  title: 'The Long Table', db: 'the-long-table-v2', home: 'rackets', Start: V2Start, menu,
  screens: { rackets: V2Corner, mywars: MyWars, war: V2War, family: V2Family, outfits: V2Outfits, law: V2Law },
  holding: (s) => !!(s.ext as Brief | undefined)?.night, Overlay: NightOverlay, OutfitName, BackRoom: V2BackRoom,
};
