// What an edition may change about the screens: its title, where its saves live, its menu, its own pages, the way a new
// game begins, and a card of its own that takes the whole window. The base game changes nothing.
import type { ComponentType, ReactNode } from 'react';
import type { World } from '../sim/types';
import type { CallCount, PersonRef, Summary } from '../sim/viewtypes';
import type { Screen } from '../ui/components';

export interface MenuItem { key: Screen; label: string; kbd: string }
export interface MenuGroup { title: string; items: MenuItem[] }
/** Where a page went that is a tab of another page now. */
export interface Moved { key: Screen; at: string[] }
export interface Edition {
  title: string;
  /** The browser database the saves are kept in. */
  db: string;
  /** Why a save can't be opened here, in a sentence, if it belongs to another edition. */
  refuse?: (w: World) => string | undefined;
  Start?: ComponentType<{ onStarted: () => void }>;
  menu?: (s: Summary) => MenuGroup[];
  /** A link to a page that has moved, answered with where it is now. */
  moved?: (key: Screen, at?: string[]) => Moved | undefined;
  /** How many are waiting on each page, for the badges. */
  calls?: (s: Summary) => Record<string, CallCount | undefined>;
  /** Pages that writing still calls by a name that isn't in the menu. */
  names?: { name: string; key: Screen }[];
  screens?: Partial<Record<Screen, ComponentType>>;
  /** The page a new game opens on. */
  home?: Screen;
  /** Something of the edition's is open that the clock waits for, and the card that shows it. */
  holding?: (s: Summary) => boolean;
  Overlay?: ComponentType;
  /** What the edition adds to the Back Room. `target` is whoever is being worked on there. */
  BackRoom?: ComponentType<{ run: (key: string, arg?: string) => void; target?: PersonRef }>;
  /** Who's Who has a tab for the month, the feuds and the times, so the City page leaves them to it. */
  streetsElsewhere?: boolean;
  /** An outfit's name on the map pages, with whatever the edition has to say about it. */
  OutfitName?: ComponentType<{ id: number; hood?: number; children: ReactNode }>;
  /** What the edition draws on the street map, over the neighbourhoods and under their names. */
  OnMap?: ComponentType;
  /** What the edition adds to somebody's file, under what he is. */
  OnFile?: ComponentType<{ id: number }>;
  /** People can buy things, and be seen with them: whoever stands in the Settings with a bit of everything on, to show what each choice does. */
  sitter?: PersonRef;
}

export const edition: Edition = { title: 'The Long Table', db: 'the-long-table', refuse: (w) => ('v2' in w ? 'That book was written in the second edition. Open it there.' : undefined) };
