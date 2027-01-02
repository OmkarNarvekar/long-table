// The second edition's screens. What is not listed here is the base game's own page.
import type { Edition } from '../../edition/ui';
import './words';
import './props';
import './v2.css';
import { V2War } from './Board';
import { V2Family } from './Family';
import { V2Law } from './Law';
import { V2Day } from './Day';
import { calls, menu, moved, OLD, type Brief } from './menu';
import { V2BackRoom } from './BackRoom';
import { V2Seats } from './Seats';
import { V2Threads } from './Threads';
import { TonightOverlay } from './Outing';
import { OutfitName, V2Outfits } from './Outfits';
import { V2Town } from './Town';
import { V2Start } from './Start';
import { V2Corner } from './Street';
import { V2Work } from './Work';
import { V2Books } from './books/Books';
import { V2Practice } from './practice/Practice';
import './firm/Total';
import { V2Living } from './lives/Living';
import { V2Shop } from './honest/Shop';
import { V2Own } from './own/Own';
import { OnMap } from './road/Road';
import { OnFile } from './own/Round';
import { sitter } from './own/sitter';

export const edition: Edition = {
  title: 'The Long Table', db: 'the-long-table-v2', home: 'day', refuse: (w) => (w.v2 ? undefined : 'That book was written in the first edition. Open it there.'), Start: V2Start, menu, moved, calls, names: OLD,
  screens: { day: V2Day, shop: V2Shop, own: V2Own, books: V2Books, practice: V2Practice, living: V2Living, rackets: V2Corner, work: V2Work, war: V2War, family: V2Family, outfits: V2Outfits, town: V2Town, law: V2Law, seats: V2Seats, threads: V2Threads },
  holding: (s) => !!(s.ext as Brief | undefined)?.night, Overlay: TonightOverlay, OutfitName, streetsElsewhere: true, OnMap, OnFile, sitter, BackRoom: V2BackRoom,
};
