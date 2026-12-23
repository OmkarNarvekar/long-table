// Every way into every big score, set up for the night: which place, how it is played (quiet, under a story, or with the guns
// out), who is in the building and where they walk, what is on the latch, and what the crew is there for. The words a player
// reads about a way in are still the approach's own, in data/jobs*.ts; this is what those words mean on the floor.
import type { FolkSpec, Way } from './types';

const M = 60;
/** The watchman and his round. */
const watch = (o: Partial<FolkSpec> = {}): FolkSpec => ({ k: 'watch', r: 'office', ...o });
const cust = (r: string, n: number, o: Partial<FolkSpec> = {}): FolkSpec[] => Array.from({ length: n }, () => ({ k: 'cust' as const, r, ...o }));
/** People going about their business on a street, both ways. */
const passers = (n: number): FolkSpec[] => Array.from({ length: n }, (_, i) => ({ k: 'cust' as const, r: i % 2 ? 'ps' : 'pn', go: i % 2 ? [['ps', 98, 68], ['ps', 2, 68]] : [['pn', 2, 30], ['pn', 98, 30]], from: i * 14, p: 0.75 } as FolkSpec));
const cop = (from: number, o: Partial<FolkSpec> = {}): FolkSpec => ({ k: 'cop', r: 'ps', go: [['ps', 98, 66], ['ps', 2, 66]], armed: 1, tough: 11, brave: 13, from, p: 0.6, pace: 2.4, ...o });
/** The satchel, the canvas bag, the steel case: carried down the north pavement from left to right. */
const walk: [string, number, number][] = [['pn', 2, 29], ['pn', 30, 31], ['pn', 61, 29], ['pn', 97, 30]];
const drive: [string, number, number][] = [['road', 1, 43], ['road', 97, 43]];

export const WAYS: Record<string, Way> = {
  // ------------------------------------------------------------ the fur loft
  'loft.roof': {
    t: 'loft', mode: 'quiet', at: [1, 10], mins: 210, enter: 'roof', car: 'alley', alarm: 'era',
    folk: [watch({ round: [['office', 5 * M], ['floor', 80], ['pass', 60], ['floor', 40], ['office', 6 * M]] })],
    posts: ['lead', 'locks', 'bags', 'wheel'], beat: ['alley'], trouble: ['cold', 'rope', 'phone_rings', 'model'],
  },
  'loft.watchman': {
    t: 'loft', mode: 'quiet', at: [0, 40], mins: 200, enter: 'alley', car: 'alley', alarm: 'era', set: { sdoor: 0, back: 0 },
    folk: [watch({ bought: 1, asleep: 1 })], known: ['rounds', 'doors', 'who'],
    posts: ['lead', 'locks', 'bags', 'wheel'], beat: ['alley'], trouble: ['relief', 'more_money', 'phone_rings', 'model'],
  },
  'loft.alarm': {
    t: 'loft', mode: 'quiet', at: [2, 0], mins: 180, enter: 'alley', car: 'alley', alarm: 'wire',
    folk: [watch({ round: [['office', 6 * M], ['floor', 90], ['pass', 50], ['floor', 40], ['office', 5 * M]] })], known: ['alarm'],
    posts: ['locks', 'lead', 'bags', 'wheel'], beat: ['alley'], trouble: ['phone_rings', 'model', 'second_wire'],
  },
  // ------------------------------------------------------------ the jeweller
  'jeweller.smash': {
    t: 'shop', mode: 'open', at: [21, 40], mins: 6, enter: 'street', car: 'street', alarm: 'bell', want: ['show', 'case'],
    set: { wdoor: 0 }, folk: [...cust('street', 2), { k: 'boss', r: 'work', brave: 11, p: 0.5 }],
    posts: ['lead', 'bags', 'wheel'], trouble: ['glass', 'crowd'],
  },
  'jeweller.closing': {
    t: 'shop', mode: 'open', at: [17, 55], mins: 25, enter: 'street', car: 'street', alarm: 'era', set: { front: 0, wdoor: 0 },
    folk: [{ k: 'boss', r: 'shop', x: 46, y: 53 }, { k: 'cust', r: 'shop', p: 0.35 }],
    posts: ['lead', 'mind', 'watch'], trouble: ['late_customer', 'daughter', 'phone_rings', 'heart'],
  },
  'jeweller.appraisal': {
    t: 'shop', mode: 'guise', at: [15, 20], mins: 45, enter: 'street', car: 'street', alarm: 'era', set: { front: 0, wdoor: 0 }, dress: 1, want: ['tray', 'case'],
    folk: [{ k: 'boss', r: 'shop', x: 46, y: 53 }, { k: 'clerk', r: 'shop', x: 66, y: 52, sex: 'f' }, { k: 'cust', r: 'shop', p: 0.5 }],
    posts: ['lead', 'bags', 'wheel'], trouble: ['loupe', 'same_wedding', 'real_buyer', 'counting'], span: 420,
  },
  'jeweller.dresser': {
    t: 'shop', mode: 'quiet', at: [1, 30], mins: 200, enter: 'alley', car: 'alley', alarm: 'era', set: { back: 0, wdoor: 0 }, known: ['alarm', 'doors', 'goods'],
    folk: [], posts: ['locks', 'lead', 'wheel'], beat: ['street', 'alley'], trouble: ['upstairs', 'dresser_wants', 'phone_rings'],
  },
  // ------------------------------------------------------------ the bank
  'bank.noon': {
    t: 'bank', mode: 'open', at: [12, 5], mins: 40, enter: 'street', car: 'street', alarm: 'wire', set: { front: 0, bdoor: 0, vdoor: 2 },
    folk: [{ k: 'guard', r: 'hall', x: 6, y: 78, armed: 1, tough: 9, brave: 10 }, ...cust('hall', 3), { k: 'clerk', r: 'desk', x: 14, y: 41 }, { k: 'clerk', r: 'desk', x: 44, y: 41 }, { k: 'boss', r: 'boss', x: 88, y: 60 }],
    posts: ['lead', 'mind', 'bags', 'wheel', 'watch'], trouble: ['pram', 'customer_walks_in', 'guard_known', 'deaf', 'heart'],
  },
  'bank.wall': {
    t: 'bank', mode: 'quiet', at: [23, 30], mins: 330, enter: 'next', car: 'alley', alarm: 'wire', known: ['back'],
    folk: [watch({ r: 'hall', n: 'the agency man', from: 20 * M, round: [['hall', 3 * M], ['desk', 40], ['hall', 60], ['street', 26 * M]] })],
    want: ['v1', 'v2', 'v3'], posts: ['locks', 'bags', 'lead', 'watch'], beat: ['alley'], trouble: ['pipe', 'dust', 'love_letters', 'street_shakes'],
  },
  'bank.manager': {
    t: 'bank', mode: 'guise', at: [6, 40], mins: 60, enter: 'alley', car: 'alley', alarm: 'wire', set: { back: 0, bdoor: 0, vdoor: 0, front: 1 }, known: ['alarm', 'box', 'doors', 'who', 'goods'], want: ['v1', 'v3'],
    folk: [{ k: 'boss', r: 'back', x: 22, y: 26 }, { k: 'maid', r: 'hall', n: 'the charwoman' }, { k: 'clerk', r: 'street', from: 26 * M, x: 60, y: 92 }, { k: 'guard', r: 'street', from: 40 * M, armed: 1, tough: 9, brave: 9, x: 80, y: 92 }],
    cover: ['bag', 'door', 'box'], posts: ['lead', 'bags', 'mind', 'wheel'], trouble: ['manager_shakes', 'manager_prays', 'early_clerk'], span: 460,
  },
  'bank.window': {
    t: 'bank', mode: 'guise', at: [14, 10], mins: 14, enter: 'street', car: 'street', alarm: 'wire', set: { front: 0 }, dress: 1, want: ['tw'],
    fixes: [{ id: 'tw', r: 'hall', x: 60, y: 84, k: 'till', say: 'the drive-up drawer', goods: { u: 4, each: 0.62, secs: 12, bulk: 2, what: 'the drive-up money' } }],
    folk: [{ k: 'clerk', r: 'hall', x: 60, y: 78, sex: 'f', n: 'the window girl' }, { k: 'guard', r: 'hall', x: 8, y: 60, armed: 1 }, ...cust('hall', 2)],
    posts: ['lead', 'wheel', 'watch'], trouble: ['note', 'car_behind', 'camera'], span: 240,
  },
  // ------------------------------------------------------------ the payroll
  'payroll.sidewalk': {
    t: 'street', mode: 'open', signal: 1, at: [11, 40], mins: 9, enter: 'ps', car: 'road', alarm: 'none',
    fixes: [{ id: 'bag', r: 'pn', x: 2, y: 29, k: 'sack', say: 'the payroll bag', goods: { u: 2, each: 1, secs: 3, bulk: 4, what: 'the payroll' } }],
    folk: [{ k: 'mark', r: 'pn', n: 'the paymaster', x: 2, y: 29, go: walk, has: 'bag', pace: 1.9, from: 45 }, { k: 'guard', r: 'pn', n: 'the old guard', x: 2, y: 32, go: walk.map(([r, x, y]) => [r, Math.max(1, x - 5), y + 3]), pace: 1.9, armed: 1, tough: 6, brave: 10, from: 48 }, ...passers(3), cop(20)],
    posts: ['lead', 'wheel', 'watch', 'mind'], trouble: ['tug', 'child', 'chain'],
  },
  'payroll.office': {
    t: 'plant', mode: 'open', at: [10, 20], mins: 30, enter: 'lane', car: 'lane', alarm: 'none', set: { shut: 0, fy: 0, wdoor: 1 }, known: ['doors', 'goods'],
    folk: [{ k: 'boss', r: 'wages', n: 'the paymaster', x: 80, y: 18 }, { k: 'clerk', r: 'wages', x: 70, y: 18 }, { k: 'clerk', r: 'wages', x: 90, y: 34, sex: 'f' }, { k: 'guard', r: 'gate', n: 'the gateman', x: 70, y: 76, brave: 8 }, { k: 'hand', r: 'floor', x: 14, y: 60 }, { k: 'hand', r: 'floor', x: 38, y: 60, tough: 13 }],
    posts: ['lead', 'bags', 'mind', 'wheel'], trouble: ['whistle', 'known_face', 'short_count', 'foreman'],
  },
  'payroll.box': {
    t: 'street', mode: 'open', signal: 1, at: [11, 25], mins: 8, enter: 'ps', car: 'road', alarm: 'none',
    fixes: [{ id: 'bag', r: 'road', x: 1, y: 43, k: 'sack', say: 'the strongbox', goods: { u: 2, each: 1, secs: 5, bulk: 5, what: 'the payroll' } }],
    folk: [{ k: 'car', r: 'road', n: 'the payroll car', x: 1, y: 43, go: drive, has: 'bag', pace: 4.2, from: 50, tough: 10, brave: 11, armed: 1 }, ...passers(2), cop(30)],
    posts: ['wheel', 'lead', 'mind', 'watch'], trouble: ['stalled', 'tram', 'chain'],
  },
  'payroll.turkey': {
    t: 'plant', mode: 'guise', at: [15, 10], mins: 40, enter: 'yard', car: 'yard', alarm: 'none', set: { fy: 0, wdoor: 1, gc: 0 }, dress: 1,
    folk: [{ k: 'boss', r: 'wages', n: 'the paymaster', x: 80, y: 18 }, { k: 'clerk', r: 'wages', x: 90, y: 34, sex: 'f' }, { k: 'guard', r: 'gate', n: 'the gateman', x: 70, y: 76, brave: 9 }, { k: 'hand', r: 'floor', x: 14, y: 60 }, { k: 'hand', r: 'floor', x: 38, y: 60 }],
    posts: ['lead', 'bags', 'mind', 'wheel'], trouble: ['whose_bird', 'paymaster_drink', 'foreman'],
  },
  // ------------------------------------------------------------ the armoured car
  'armored.depot': {
    t: 'depot', mode: 'open', at: [5, 10], mins: 50, enter: 'street', car: 'street', alarm: 'wire', set: { side: 0, cgate: 3, rg: 1 }, known: ['doors', 'rounds', 'who'],
    folk: [{ k: 'guard', r: 'ready', n: 'the sergeant', x: 78, y: 48, armed: 1, tough: 12, brave: 12 }, { k: 'guard', r: 'ready', x: 90, y: 58, armed: 1, tough: 10, brave: 10 }, { k: 'guard', r: 'bay', x: 28, y: 44, armed: 1, tough: 10, brave: 9 }, { k: 'guard', r: 'hall', n: 'our guard', x: 72, y: 74, bought: 1 }, { k: 'hand', r: 'shop', n: 'the mechanic', x: 16, y: 22, p: 0.6 }],
    posts: ['lead', 'mind', 'bags', 'wheel', 'watch'], trouble: ['our_man_shakes', 'dispatcher', 'early_truck', 'keys_two'],
  },
  'armored.road': {
    t: 'street', mode: 'open', signal: 1, at: [6, 35], mins: 8, enter: 'lot', car: 'lot', alarm: 'none',
    fixes: [{ id: 'bag', r: 'road', x: 1, y: 43, k: 'truck', say: 'the back of the truck', lock: 2, goods: { u: 6, each: 1, secs: 10, bulk: 4, what: 'canvas sacks' } }],
    folk: [{ k: 'car', r: 'road', n: 'the armoured car', x: 1, y: 43, go: drive, has: 'bag', pace: 3.6, from: 45, tough: 14, brave: 13, armed: 1 }, ...passers(1), cop(70, { p: 0.35 })],
    posts: ['wheel', 'lead', 'mind', 'bags', 'watch'], trouble: ['stalled', 'inside_man_fires', 'keys_two'],
  },
  // ------------------------------------------------------------ the airfield
  'airfield.clerk': {
    t: 'freight', mode: 'quiet', at: [2, 40], mins: 150, enter: 'yard', car: 'yard', alarm: 'wire', set: { cgate: 0, sd: 1 }, known: ['alarm', 'rounds', 'goods', 'who'],
    folk: [watch({ r: 'office', round: [['office', 4 * M], ['shed', 100], ['dock', 80], ['shed', 40], ['office', 5 * M]] }), { k: 'hand', r: 'dock', n: 'the loader', x: 70, y: 74, round: [['dock', 8 * M], ['yard', 60], ['dock', 10 * M]], p: 0.6 }],
    posts: ['lead', 'bags', 'locks', 'wheel'], beat: ['yard'], trouble: ['late_flight', 'customs_man', 'phone_rings', 'clerk_shakes'],
  },
  'airfield.uniforms': {
    t: 'freight', mode: 'guise', at: [3, 10], mins: 70, enter: 'yard', car: 'yard', alarm: 'wire', set: { sd: 0, cgate: 1, ap: 0, od: 0 }, dress: 1,
    folk: [{ k: 'clerk', r: 'office', n: 'the cargo clerk', x: 78, y: 46 }, { k: 'hand', r: 'shed', n: 'the loader', x: 24, y: 34 }, { k: 'hand', r: 'dock', x: 60, y: 74 }, { k: 'guard', r: 'dock', x: 90, y: 74, armed: 1, tough: 10, brave: 10 }],
    cover: ['bag'], posts: ['lead', 'bags', 'locks', 'wheel'], trouble: ['clipboard', 'late_flight', 'customs_man', 'forklift'],
  },
  // ------------------------------------------------------------ the messenger
  'bonds.snatch': {
    t: 'street', mode: 'open', signal: 1, at: [12, 10], mins: 8, enter: 'ps', car: 'road', alarm: 'none',
    fixes: [{ id: 'bag', r: 'pn', x: 2, y: 29, k: 'sack', say: 'the satchel', goods: { u: 1, each: 1, secs: 2, bulk: 1, what: 'bearer paper' } }],
    folk: [{ k: 'mark', r: 'pn', n: 'the messenger', x: 2, y: 29, go: walk, has: 'bag', pace: 2.5, from: 40, tough: 8, brave: 8 }, ...passers(4), cop(25)],
    posts: ['lead', 'wheel', 'watch'], trouble: ['tug', 'track_man', 'wrong_bag'],
  },
  'bonds.clerk': {
    t: 'street', mode: 'open', signal: 1, at: [15, 40], mins: 8, enter: 'ps', car: 'road', alarm: 'none', known: ['goods', 'rounds'],
    fixes: [{ id: 'bag', r: 'pn', x: 2, y: 29, k: 'sack', say: 'the satchel', goods: { u: 1, each: 1, secs: 2, bulk: 1, what: 'bearer paper' } }],
    folk: [{ k: 'mark', r: 'pn', n: 'the messenger', x: 2, y: 29, go: walk, has: 'bag', pace: 2.2, from: 40, tough: 7, brave: 7 }, ...passers(3), cop(60, { p: 0.4 })],
    posts: ['lead', 'wheel', 'watch'], trouble: ['tug', 'wrong_bag'],
  },
  'bonds.pledge': {
    t: 'street', mode: 'guise', signal: 1, at: [12, 10], mins: 9, enter: 'ps', car: 'road', alarm: 'none', dress: 1,
    fixes: [{ id: 'bag', r: 'pn', x: 2, y: 29, k: 'sack', say: 'the satchel', goods: { u: 1, each: 1, secs: 4, bulk: 1, what: 'bearer paper' } }],
    folk: [{ k: 'mark', r: 'pn', n: 'the messenger', x: 2, y: 29, go: walk, has: 'bag', pace: 2.2, from: 40, tough: 8, brave: 8 }, ...passers(4), cop(25)],
    posts: ['lead', 'wheel', 'watch'], trouble: ['wrong_bag', 'looks_back'],
  },
  // ------------------------------------------------------------ the mail train
  'rail.signal': {
    t: 'rail', mode: 'open', at: [0, 40], mins: 16, enter: 'slope', car: 'road', alarm: 'none', set: { mv: 1 },
    folk: [{ k: 'driver', r: 'eng', n: 'the engineer', x: 8, y: 28, tough: 11, brave: 10 }, { k: 'hand', r: 'eng', n: 'the fireman', x: 14, y: 31, tough: 12, brave: 9 }, { k: 'clerk', r: 'mail', n: 'the mail clerk', x: 38, y: 32, armed: 1, brave: 11 }, { k: 'clerk', r: 'mail', n: 'the other clerk', x: 54, y: 32, brave: 8 }, { k: 'guard', r: 'van', n: 'the conductor', x: 80, y: 32, brave: 11 }],
    posts: ['lead', 'locks', 'mind', 'bags', 'wheel', 'watch'], trouble: ['clerks_wont_open', 'southbound', 'passengers', 'lantern'],
  },
  'rail.clerk': {
    t: 'rail', mode: 'quiet', at: [0, 55], mins: 24, enter: 'slope', car: 'road', alarm: 'none', set: { near: 0, mv: 1 }, known: ['doors', 'goods', 'who'],
    folk: [{ k: 'clerk', r: 'mail', n: 'the old clerk', x: 60, y: 32, asleep: 1 }, watch({ k: 'guard', r: 'van', n: 'the conductor', round: [['van', 5 * M], ['path', 70], ['van', 6 * M]] }), { k: 'driver', r: 'eng', n: 'the engineer', x: 8, y: 28 }],
    posts: ['lead', 'bags', 'locks', 'wheel', 'watch'], beat: ['road'], trouble: ['southbound', 'whistle_blows', 'clerk_shakes'],
  },
  'rail.siding': {
    t: 'rail', mode: 'quiet', at: [2, 15], mins: 75, enter: 'bank', car: 'road', alarm: 'none', set: { mv: 2, far: 2, near: 2 },
    folk: [watch({ k: 'guard', r: 'path', n: 'the yard bull', armed: 1, tough: 12, brave: 11, round: [['path', 60], ['bank', 60], ['box', 6 * M], ['path', 40], ['van', 2 * M]] }), { k: 'clerk', r: 'mail', n: 'the mail clerk', x: 54, y: 32, asleep: 1, p: 0.5 }],
    posts: ['locks', 'bags', 'lead', 'wheel', 'watch'], beat: ['road'], trouble: ['coupling', 'tramp', 'southbound'],
  },
  // ------------------------------------------------------------ the track
  'track.after': {
    t: 'track', mode: 'guise', at: [17, 50], mins: 28, enter: 'drive', car: 'srv', alarm: 'wire', set: { cs: 0, ss: 0, bst: 0 }, dress: 1,
    folk: [{ k: 'clerk', r: 'cash', n: 'the head counter', x: 54, y: 22 }, { k: 'clerk', r: 'cash', x: 64, y: 36 }, { k: 'clerk', r: 'cash', x: 78, y: 36 }, { k: 'boss', r: 'cash', n: 'the cash room manager', x: 88, y: 28 }, { k: 'guard', r: 'corr', x: 84, y: 60, armed: 1, tough: 11, brave: 11 }, ...cust('stand', 3)],
    cover: ['bag', 'door'], posts: ['lead', 'mind', 'bags', 'wheel'], trouble: ['password', 'real_guards', 'sleeve_garters', 'lost_child'],
  },
  'track.teller': {
    t: 'track', mode: 'open', at: [17, 35], mins: 35, enter: 'srv', car: 'srv', alarm: 'wire', set: { ss: 0, bolt: 0 }, known: ['doors', 'goods', 'who'],
    folk: [{ k: 'clerk', r: 'cash', n: 'the head counter', x: 54, y: 22 }, { k: 'clerk', r: 'cash', x: 64, y: 36 }, { k: 'clerk', r: 'cash', x: 78, y: 36 }, { k: 'boss', r: 'cash', n: 'the cash room manager', x: 88, y: 28 }, { k: 'guard', r: 'corr', x: 84, y: 60, armed: 1, tough: 11, brave: 11 }],
    posts: ['lead', 'mind', 'bags', 'wheel'], trouble: ['knock', 'sleeve_garters', 'heart'],
  },
  'track.road': {
    t: 'street', mode: 'open', signal: 1, at: [18, 50], mins: 8, enter: 'lot', car: 'lot', alarm: 'none',
    fixes: [{ id: 'bag', r: 'road', x: 1, y: 43, k: 'sack', say: 'the deposit bags', goods: { u: 4, each: 1, secs: 5, bulk: 4, what: 'the deposit' } }],
    folk: [{ k: 'car', r: 'road', n: 'the deposit car', x: 1, y: 43, go: drive, has: 'bag', pace: 4.4, from: 45, tough: 8, brave: 7, armed: 1 }, ...passers(1), cop(80, { p: 0.3 })],
    posts: ['wheel', 'lead', 'mind', 'watch'], trouble: ['stalled', 'tired_driver'],
  },
  // ------------------------------------------------------------ the painting
  'gallery.cleaners': {
    t: 'house', mode: 'guise', at: [10, 30], mins: 75, enter: 'street', car: 'street', alarm: 'era', set: { front: 0, kdoor: 0 }, dress: 1, want: ['paint', 'silver'],
    folk: [{ k: 'maid', r: 'kitchen', n: 'the housekeeper', sex: 'f', round: [['kitchen', 4 * M], ['dine', 90], ['stairs', 40], ['draw', 60], ['stairs', 20]] }, { k: 'hand', r: 'dine', n: 'the butler', p: 0.45, round: [['dine', 5 * M], ['pantry', 2 * M], ['stairs', 30]] }],
    posts: ['lead', 'locks', 'bags', 'wheel'], trouble: ['mops', 'priest', 'little_dog', 'widow_home'], span: 400,
  },
  'gallery.copy': {
    t: 'house', mode: 'quiet', at: [2, 20], mins: 160, enter: 'garden', car: 'street', alarm: 'era', known: ['alarm', 'doors'], want: ['paint', 'safe'],
    folk: [{ k: 'boss', r: 'draw', n: 'the widow', sex: 'f', asleep: 1, x: 12, y: 60 }, { k: 'dog', r: 'kitchen', n: 'the dog', asleep: 1, p: 0.6 }, { k: 'maid', r: 'pantry', n: 'the maid', sex: 'f', asleep: 1, p: 0.6 }],
    posts: ['locks', 'lead', 'wheel', 'watch'], beat: ['street'], trouble: ['widow_wakes', 'frame', 'phone_rings'],
  },
  'gallery.party': {
    t: 'house', mode: 'guise', at: [22, 10], mins: 60, enter: 'street', car: 'street', alarm: 'none', set: { front: 0, kdoor: 0 }, dress: 1, want: ['paint'],
    folk: [{ k: 'boss', r: 'draw', n: 'the widow', sex: 'f' }, { k: 'guest', r: 'draw' }, { k: 'guest', r: 'draw', sex: 'f' }, { k: 'guest', r: 'dine' }, { k: 'guest', r: 'stairs', x: 42, y: 72, round: [['stairs', 3 * M], ['draw', 4 * M], ['dine', 3 * M]] }, { k: 'maid', r: 'dine', n: 'the maid', sex: 'f', round: [['dine', 80], ['draw', 60], ['stairs', 25], ['kitchen', 70]] }],
    posts: ['lead', 'bags', 'wheel'], trouble: ['dance', 'expert', 'same_wedding', 'photographer'], span: 270,
  },
  // ------------------------------------------------------------ the courier's case
  'gems.bump': {
    t: 'street', mode: 'guise', signal: 1, at: [15, 5], mins: 9, enter: 'pn', car: 'road', alarm: 'none', dress: 1,
    fixes: [{ id: 'bag', r: 'pn', x: 2, y: 29, k: 'sack', say: 'the steel case', goods: { u: 1, each: 1, secs: 4, bulk: 1, what: 'the stones' } }],
    folk: [{ k: 'mark', r: 'pn', n: 'the courier', x: 2, y: 29, go: walk, has: 'bag', pace: 2, from: 40, armed: 1, tough: 10, brave: 11 }, ...passers(4), cop(25)],
    cover: ['bag'], posts: ['lead', 'watch', 'wheel'], trouble: ['looks_back', 'handcuff', 'thanks_you'],
  },
  'gems.cab': {
    t: 'street', mode: 'guise', signal: 1, at: [15, 5], mins: 10, enter: 'road', car: 'road', alarm: 'none', dress: 1,
    fixes: [{ id: 'bag', r: 'pn', x: 2, y: 29, k: 'sack', say: 'the steel case', goods: { u: 1, each: 1, secs: 4, bulk: 1, what: 'the stones' } }],
    folk: [{ k: 'mark', r: 'pn', n: 'the courier', x: 2, y: 29, go: walk, has: 'bag', pace: 2, from: 40, armed: 1, tough: 10, brave: 11 }, ...passers(3), cop(25)],
    posts: ['wheel', 'lead', 'watch'], trouble: ['ball_game', 'wrong_turn', 'looks_back'],
  },
  'gems.cutter': {
    t: 'street', mode: 'guise', signal: 1, at: [16, 20], mins: 9, enter: 'pn', car: 'road', alarm: 'none', dress: 1, known: ['rounds', 'goods', 'who'],
    fixes: [{ id: 'bag', r: 'pn', x: 2, y: 29, k: 'sack', say: 'the case', goods: { u: 1, each: 1, secs: 4, bulk: 1, what: 'the stones' } }],
    folk: [{ k: 'mark', r: 'pn', n: 'the boy with the case', x: 2, y: 29, go: walk, has: 'bag', pace: 2.2, from: 40, tough: 6, brave: 6 }, ...passers(3), cop(70, { p: 0.35 })],
    posts: ['lead', 'watch', 'wheel'], trouble: ['looks_back', 'thanks_you'],
  },
};
