// How the faces are printed: in colour, or as the engravings they used to be. One setting for the whole game, kept with the others. Every
// portrait listens to it, so they all change together; one that's told (`colour` on <Portrait>) doesn't ask.
import { useSyncExternalStore } from 'react';

export type PortraitStyle = 'colour' | 'classic';
const KEY = 'lt-portraits', heard = new Set<() => void>();
let style: PortraitStyle | undefined;
export function portraitStyle(): PortraitStyle {
  if (!style) { try { style = localStorage.getItem(KEY) === 'classic' ? 'classic' : 'colour'; } catch { style = 'colour'; } }
  return style;
}
export function setPortraitStyle(s: PortraitStyle) {
  style = s; try { localStorage.setItem(KEY, s); } catch { /* private mode */ }
  for (const f of heard) f();
}
const listen = (f: () => void) => { heard.add(f); return () => { heard.delete(f); }; };
export const usePortraitStyle = (): PortraitStyle => useSyncExternalStore(listen, portraitStyle, () => 'classic');
/** Whether to print in colour: as told, or else by the setting. Drawn with no browser there (the gallery), it's the engraving unless told. */
export const useColour = (told?: boolean): boolean => { const s = usePortraitStyle(); return told ?? s === 'colour'; };
