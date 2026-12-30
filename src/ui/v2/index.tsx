// The second edition's screens. What is not listed here is the base game's own page.
import type { Edition } from '../../edition/ui';
import './words';
import './v2.css';
import { V2War } from './Board';
import { V2Chairs } from './Chairs';
import { V2Family } from './Family';
import { V2Law } from './Law';
import { V2Day } from './Day';
import { menu, type Brief } from './menu';
import { MyWars } from './MyWars';
import { V2BackRoom } from './BackRoom';
import { TonightOverlay } from './Outing';
import { OutfitName, V2Outfits } from './Outfits';
import { V2Town } from './Town';
import { V2Start } from './Start';
import { V2Corner } from './Street';
import { V2Work } from './Work';
import { V2Books } from './books/Books';
import { V2Practice } from './practice/Practice';
import { V2Firm } from './firm/Firm';
import { V2Living } from './lives/Living';
import { V2Shop } from './honest/Shop';
import { V2Own } from './own/Own';
import { OnMap } from './road/Road';

export const edition: Edition = {
  title: 'The Long Table', db: 'the-long-table-v2', home: 'rackets', Start: V2Start, menu,
  screens: { day: V2Day, shop: V2Shop, own: V2Own, books: V2Books, practice: V2Practice, living: V2Living, firm: V2Firm, rackets: V2Corner, work: V2Work, mywars: MyWars, war: V2War, family: V2Family, outfits: V2Outfits, chairs: V2Chairs, town: V2Town, law: V2Law },
  holding: (s) => !!(s.ext as Brief | undefined)?.night, Overlay: TonightOverlay, OutfitName, OnMap, BackRoom: V2BackRoom,
};
