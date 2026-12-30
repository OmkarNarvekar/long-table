// What an edition may change about the screens: its title, where its saves live, its menu, its own pages, the way a new
// game begins, and a card of its own that takes the whole window. The base game changes nothing.
import type { ComponentType, ReactNode } from 'react';
import type { PersonRef, Summary } from '../sim/viewtypes';
import type { Screen } from '../ui/components';

export interface MenuItem { key: Screen; label: string; kbd: string }
export interface MenuGroup { title: string; items: MenuItem[] }
export interface Edition {
  title: string;
  /** The browser database the saves are kept in. */
  db: string;
  Start?: ComponentType<{ onStarted: () => void }>;
  menu?: (s: Summary) => MenuGroup[];
  screens?: Partial<Record<Screen, ComponentType>>;
  /** The page a new game opens on. */
  home?: Screen;
  /** Something of the edition's is open that the clock waits for, and the card that shows it. */
  holding?: (s: Summary) => boolean;
  Overlay?: ComponentType;
  /** What the edition adds to the Back Room. `target` is whoever is being worked on there. */
  BackRoom?: ComponentType<{ run: (key: string, arg?: string) => void; target?: PersonRef }>;
  /** An outfit's name on the map pages, with whatever the edition has to say about it. */
  OutfitName?: ComponentType<{ id: number; hood?: number; children: ReactNode }>;
  /** What the edition draws on the street map, over the neighbourhoods and under their names. */
  OnMap?: ComponentType;
}

export const edition: Edition = { title: 'The Long Table', db: 'the-long-table' };
