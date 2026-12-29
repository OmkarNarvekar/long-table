// One ink drawing for each sort of thing, as a shop would put it on a bill, and a few for things that don't look like the rest of their sort.
import type { Sort } from '../../../sim/v2/own/types';
const D: Record<Sort, string> = {
  coat: 'M17 6 9 11 5 25l5 1 1-6v23h26V20l1 6 5-1-4-14-8-5-7 6zM24 12v31M20 6l-4 9 8 8 8-8-4-9M28 25h1M28 32h1',
  suit: 'M17 6 9 10 7 42h34L39 10l-8-4-7 5zM17 6l7 20 7-20M24 11l-2 4 2 11 2-11zM24 26v16M30 20h5',
  hat: 'M4 33q20 9 40 0-3-3-9-4L33 14q-2-5-5-3l-4 2-4-2q-3-2-5 3l-2 15q-6 1-9 4zM14 25q10 4 20 0',
  watch: 'M24 13a15 15 0 1 0 .1 0zM24 17v11l7 4M21 13V8h6v5M24 40v2M12 28h-2M38 28h-2M24 8q-6-6-13-1',
  ring: 'M24 18a12 12 0 1 0 .1 0zM24 21a9 9 0 1 0 .1 0zM17 9h14l4 4-11 8-11-8zM13 13h22M21 9l-2 4 5 8 5-8-2-4',
  room: 'M12 44V14Q12 4 24 4t12 10v30zM24 9a7 7 0 1 0 .1 0zM24 12v4l3 2M18 26h12v14H18zM24 26v9M24 35a2 2 0 1 0 .1 0z',
  car: 'M4 32V25l8-2 5-9h14l6 9 7 2v7h-4M10 32H8M32 32H17M13.5 28a4 4 0 1 0 .1 0zM36 28a4 4 0 1 0 .1 0zM24 14v9M12 23h25',
  gun: 'M6 14h34v7H24l-2 5h-6l-4 14H5l4-16-3-3zM16 26q1-5 5-5M30 14v-2h3v2M10 17h16',
};
const OWN: Record<string, string> = {
  medal: 'M10 6q14 26 28 0M24 20a10 10 0 1 0 .1 0zM24 24v12M20 28h8',
  lighter: 'M14 20h20v22H14zM14 20l-4-9 18-6 3 8M24 20v-5M21 15q-2-5 3-9 5 4 3 9M18 26h12',
  launch: 'M4 28h40l-7 10H11zM14 28l4-9h12l6 9M22 19v-7M4 42q5-3 10 0t10 0 10 0 10 0',
  cap: 'M6 29q2-13 18-14 16 1 18 12l2 4q-10-2-16 1-12 2-22-3zM24 15v-2M28 32q8-4 15-1',
  boats: 'M5 9h38v30H5zM9 13h30v22H9zM14 29h12l-3 3h-6zM20 29V18l6 9M31 29h6M10 32h5',
  tv: 'M6 14h36v24H6zM10 18h22v16H10zM36 20v2M36 26v2M24 14 15 5M24 14l9-9M12 38v4M36 38v4',
  phono: 'M8 33h28v10H8zM18 33q-3-11 7-14L40 5q5 10 2 23L25 19M30 38h2',
};
export const Glyph = ({ sort, k = '', size = 48 }: { sort: Sort; k?: string; size?: number }) => <svg className="own-glyph" viewBox="0 0 48 48" width={size} height={size} aria-hidden="true"><path d={OWN[k] ?? D[sort]} /></svg>;
