// The letters of friends and rivals: a man offers his hand, and the news when a friendship ends, a rival is named, or a friend dies.
// Registered at startup (see wire.ts).
import { raise } from './events';
import { tieHooks } from './ties';


export function wireTies() {
  tieHooks.raise = (c, kind, ctx) => raise(c, kind, ctx);
}
