// What can be added to an honest shop: to any of them, or to the ones that it's for. `safe` is worth something on a bad night, and `run` is
// what it costs every month. Money is 1920's.
import type { Label } from './kit';

export interface UpDef { key: string; label: string; line: string; cost: number; from?: number; to?: number; only?: Label; draw?: number; good?: number; spend?: number; save?: number; safe?: number; run?: number }
export const UPS: UpDef[] = [
  { key: 'sign', label: 'A painted sign', line: 'Your name, in gold leaf, by a man who takes nine days over it.', cost: 60, draw: 0.04 },
  { key: 'glass', label: 'A bigger window', line: 'They can see in. So can everybody.', cost: 140, draw: 0.07, safe: -1 },
  { key: 'shutter', label: 'An iron shutter', line: 'It comes down at eight, and the whole street hears it.', cost: 110, safe: 2 },
  { key: 'night', label: 'A night man', line: 'He has a chair, a lamp and a dog. The dog does most of it.', cost: 30, safe: 2, run: 18 },
  { key: 'cover', label: 'Fire insurance', line: 'You\'ve read all four pages. There\'s a sentence on the third one that you had them take out.', cost: 40, safe: 1, run: 7 },
  { key: 'lamp', label: 'A lamp over the door', line: 'It lights eleven yards of pavement, and people walk home that way now.', cost: 45, draw: 0.02, safe: 1 },
  { key: 'machine', label: 'Better machinery', line: 'It does in an hour what took a morning. Somebody will ask you what happens to the morning.', cost: 260, save: 0.06 },
  { key: 'store', label: 'A store room', line: 'You can buy in the good months for the bad ones.', cost: 180, save: 0.05 },
  { key: 'van', label: 'A delivery van', line: 'With your name on both sides, and a dent on one.', cost: 420, from: 1922, draw: 0.08, run: 14 },
  { key: 'phone', label: 'A telephone', line: 'They ring up, and it\'s ready when they come.', cost: 70, to: 1995, draw: 0.04, run: 3 },
  { key: 'cold', label: 'A cold room', line: 'You throw away half of what you used to.', cost: 380, from: 1930, only: 'food', save: 0.08 },
  { key: 'till', label: 'A proper till', line: 'It rings, it adds up, and it doesn\'t have a cousin.', cost: 95, save: 0.03 },
  { key: 'chairs', label: 'Two chairs by the wall', line: 'People sit down for a minute, and then they\'re a regular.', cost: 25, good: 0.04 },
  { key: 'air', label: 'Cooled air', line: 'In August they come in to stand.', cost: 520, from: 1952, draw: 0.07, run: 16 },
  { key: 'card', label: 'It takes cards', line: 'There\'s a carbon copy, and later on there isn\'t.', cost: 160, from: 1974, spend: 0.08, run: 9 },
  { key: 'site', label: 'A page of your own', line: 'Your nephew made it. It has a photograph of the cat.', cost: 220, from: 1999, draw: 0.08, run: 8 },
];
export const UP = Object.fromEntries(UPS.map((u) => [u.key, u])) as Record<string, UpDef>;
