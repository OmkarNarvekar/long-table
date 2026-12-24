// The ten places a score can happen in, drawn as plans: a hundred wide, and no taller than fits above the buttons on a phone.
// Rooms are rectangles that share their walls. A door sits on a shared wall, or joins two rooms that do not touch (a stair, a
// skylight, a freight lift) with x2 and y2. What a box or a rack holds is written as its share of everything in the place;
// build.ts turns the shares into money. Which way in uses which doors is in ways.ts.
import type { Deco, Door, DoorKind, Fix, FixKind, Place, Room } from './types';

const r = (id: string, n: string, say: string, x: number, y: number, w: number, h: number, hide: number, o: Partial<Room> = {}): Room => ({ id, n, say, x, y, w, h, hide, ...o });
const d = (id: string, a: string, b: string, x: number, y: number, k: DoorKind, lock: 0 | 1 | 2 | 3, say: string, o: Partial<Door> = {}): Door => ({ id, a, b, x, y, k, lock, say, ...o });
const f = (id: string, room: string, x: number, y: number, k: FixKind, say: string, o: Partial<Fix> = {}): Fix => ({ id, r: room, x, y, k, say, ...o });
/** Share of the whole place, in so many armfuls, each so many seconds and so much to carry. */
const g = (each: number, u: number, secs: number, bulk: number, what: string) => ({ u, each, secs, bulk, what });
const c = (k: string, x: number, y: number, w?: number, h?: number): Deco => ({ k, x, y, w, h });
const across = (id: string, a: string, b: string, y: number, xs: number[]): Door[] => xs.map((x, i) => d(`${id}${i}`, a, b, x, y, 'step', 0, 'the kerb'));

/** A furrier's floor, four flights up, with the alley drawn underneath it. */
const loft = (): Place => ({
  t: 'loft', h: 102, front: 'alley', rear: 'roof',
  rooms: [
    r('roof', 'Roof', 'the roof', 0, 0, 100, 9, 2, { out: 1, floor: 'stone' }),
    r('office', 'Office', 'the office', 0, 11, 30, 27, 1, { lit: 1, floor: 'board' }),
    r('stock', 'Stock room', 'the stock room', 30, 11, 70, 27, 2, { floor: 'board' }),
    r('floor', 'Cutting room', 'the cutting room', 0, 38, 62, 45, 2, { floor: 'board' }),
    r('pass', 'Passage', 'the passage', 62, 38, 38, 26, 1, { floor: 'board' }),
    r('lift', 'Lift', 'the freight lift', 62, 64, 18, 19, 0),
    r('stair', 'Stairs', 'the stairs', 80, 64, 20, 19, 1),
    r('alley', 'Alley', 'the alley', 0, 86, 100, 16, 2, { out: 1, floor: 'cobble' }),
  ],
  doors: [
    d('sky', 'roof', 'floor', 31, 5, 'hatch', 1, 'the skylight', { x2: 31, y2: 57, lk: 'glass' }),
    d('off', 'office', 'floor', 16, 38, 'door', 0, 'the office door'),
    d('grille', 'stock', 'pass', 80, 38, 'grille', 2, 'the grille', { wired: 1 }),
    d('arch', 'floor', 'pass', 62, 51, 'arch', 0, 'the archway', { v: 1 }),
    d('sdoor', 'pass', 'stair', 90, 64, 'door', 1, 'the stair door', { free: 'pass' }),
    d('lgate', 'pass', 'lift', 71, 64, 'gate', 0, 'the lift gate'),
    d('back', 'alley', 'stair', 90, 90, 'stair', 1, 'the street door', { x2: 90, y2: 78, free: 'stair' }),
    d('fl', 'alley', 'lift', 71, 90, 'lift', 2, 'the lift doors', { x2: 71, y2: 76, free: 'lift' }),
  ],
  fixes: [
    f('r1', 'stock', 44, 17, 'rack', 'the mink rack', { goods: g(0.5, 6, 45, 4, 'mink') }),
    f('r2', 'stock', 64, 17, 'rack', 'the lamb rack', { goods: g(0.26, 5, 45, 4, 'Persian lamb') }),
    f('r3', 'stock', 90, 17, 'rack', 'the muskrat rack', { goods: g(0.12, 5, 45, 4, 'muskrat') }),
    f('box', 'office', 6, 16, 'safe', 'the office safe', { lock: 1, extra: 1, goods: g(0.12, 2, 20, 1, 'cash') }),
    f('alarm', 'pass', 96, 47, 'alarm', 'the alarm box'),
    f('phone', 'office', 25, 16, 'phone', 'the telephone'),
    f('clock', 'floor', 5, 78, 'clock', 'the watch clock'),
    f('look1', 'floor', 5, 45, 'look', 'the cutting room window', { sees: ['floor', 'office', 'alley'] }),
    f('look2', 'alley', 8, 95, 'look', 'the mouth of the alley', { sees: ['alley'] }),
  ],
  deco: [c('bench', 12, 50, 38, 6), c('bench', 12, 62, 38, 6), c('bench', 12, 74, 38, 6), c('desk', 15, 21, 11, 6), c('stairs', 84, 68, 12, 11), c('bin', 30, 94, 6, 5), c('bin', 38, 94, 6, 5)],
});

/** A jeweller's: the window, the counter, the workroom behind a curtain. */
const shop = (): Place => ({
  t: 'shop', h: 100, front: 'street', rear: 'alley',
  rooms: [
    r('alley', 'Alley', 'the alley', 0, 0, 100, 12, 2, { out: 1, floor: 'cobble' }),
    r('work', 'Workroom', 'the workroom', 13, 12, 44, 32, 1, { floor: 'board' }),
    r('hall', 'Back hall', 'the back hall', 57, 12, 30, 32, 1, { floor: 'board' }),
    r('shop', 'Shop', 'the shop', 13, 44, 74, 38, 1, { pub: 1, floor: 'tile' }),
    r('street', 'Street', 'the street', 0, 82, 100, 18, 1, { out: 1, pub: 1, lit: 1, floor: 'cobble' }),
  ],
  doors: [
    d('front', 'street', 'shop', 58, 82, 'door', 2, 'the front door', { wired: 1, free: 'shop' }),
    d('pane', 'street', 'shop', 30, 82, 'window', 1, 'the window', { lk: 'glass', wired: 1 }),
    d('curtain', 'shop', 'hall', 72, 44, 'arch', 0, 'the curtain'),
    d('wdoor', 'work', 'hall', 57, 28, 'door', 1, 'the workroom door', { v: 1 }),
    d('back', 'alley', 'hall', 74, 12, 'door', 2, 'the alley door', { wired: 1, free: 'hall' }),
  ],
  fixes: [
    f('tray', 'shop', 38, 57, 'case', 'the tray under the counter', { goods: g(0.32, 4, 15, 1, 'loose stones') }),
    f('case', 'shop', 58, 57, 'case', 'the ring case', { lock: 1, goods: g(0.16, 3, 15, 1, 'rings') }),
    f('show', 'shop', 30, 77, 'case', 'the window display', { goods: g(0.18, 3, 10, 1, 'watches') }),
    f('safe', 'work', 20, 18, 'safe', 'the safe', { lock: 3, wired: 1, goods: g(0.34, 4, 15, 1, 'the good stones') }),
    f('button', 'shop', 48, 60, 'button', 'the button under the counter'),
    f('alarm', 'hall', 61, 17, 'alarm', 'the alarm box'),
    f('phone', 'hall', 83, 38, 'phone', 'the telephone'),
    f('look1', 'street', 92, 92, 'look', 'the corner', { sees: ['street', 'shop'] }),
    f('look2', 'alley', 8, 6, 'look', 'the end of the alley', { sees: ['alley'] }),
  ],
  solid: [{ x: 0, y: 12, w: 13, h: 70, n: 'Hats' }, { x: 87, y: 12, w: 13, h: 70, n: 'Shoes' }],
  deco: [c('counter', 24, 59, 44, 4), c('case', 76, 62, 5, 16), c('bench', 26, 34, 24, 6), c('desk', 40, 16, 12, 6), c('lamp', 12, 88)],
});

/** The savings bank, with the rented shop on the other side of the vault wall. */
const bank = (): Place => ({
  t: 'bank', h: 102, front: 'street', rear: 'alley',
  rooms: [
    r('alley', 'Alley', 'the alley', 0, 0, 100, 9, 1, { out: 1, floor: 'cobble' }),
    r('back', 'Back passage', 'the back passage', 0, 9, 33, 27, 1, { floor: 'tile' }),
    r('vault', 'Vault', 'the vault', 33, 9, 34, 27, 0, { floor: 'stone' }),
    r('next', 'Shop next door', 'the shop next door', 67, 9, 33, 41, 3, { floor: 'board' }),
    r('desk', 'Tellers', 'behind the counter', 0, 36, 67, 14, 1, { floor: 'board' }),
    r('hall', 'Banking hall', 'the banking hall', 0, 50, 66, 36, 0, { pub: 1, floor: 'tile' }),
    r('boss', 'Manager', "the manager's office", 66, 50, 34, 36, 1, { floor: 'board' }),
    r('street', 'Street', 'the street', 0, 86, 100, 16, 1, { out: 1, pub: 1, lit: 1, floor: 'cobble' }),
  ],
  doors: [
    d('front', 'street', 'hall', 33, 86, 'double', 2, 'the front doors', { wired: 1, free: 'hall' }),
    d('cgate', 'hall', 'desk', 59, 50, 'gate', 0, 'the counter gate'),
    d('mdoor', 'hall', 'boss', 66, 68, 'door', 0, "the manager's door", { v: 1 }),
    d('bdoor', 'desk', 'back', 14, 36, 'door', 1, 'the passage door', { free: 'back' }),
    d('vdoor', 'back', 'vault', 33, 23, 'vault', 3, 'the vault door', { v: 1, lk: 'safe', wired: 1 }),
    d('back', 'alley', 'back', 9, 9, 'door', 2, 'the alley door', { wired: 1, free: 'back' }),
    d('hole', 'next', 'vault', 67, 23, 'hole', 3, 'the wall', { v: 1, lk: 'wall', hid: 1 }),
    d('ndoor', 'alley', 'next', 86, 9, 'door', 0, "the shop's back door"),
  ],
  fixes: [
    f('t1', 'desk', 12, 45, 'till', 'the first till', { goods: g(0.05, 1, 15, 2, 'till money') }),
    f('t2', 'desk', 27, 45, 'till', 'the second till', { goods: g(0.05, 1, 15, 2, 'till money') }),
    f('t3', 'desk', 42, 45, 'till', 'the third till', { goods: g(0.05, 1, 15, 2, 'till money') }),
    f('v1', 'vault', 43, 14, 'shelf', 'the note shelves', { goods: g(0.5, 5, 20, 3, 'banded notes') }),
    f('v2', 'vault', 61, 31, 'boxes', 'the deposit boxes', { lock: 1, extra: 1, goods: g(0.22, 5, 60, 2, 'what people keep in boxes') }),
    f('v3', 'vault', 43, 31, 'shelf', 'the coin shelf', { goods: g(0.13, 3, 25, 5, 'coin and small bills') }),
    f('button', 'desk', 34, 40, 'button', 'the button'),
    f('alarm', 'back', 28, 14, 'alarm', 'the alarm box'),
    f('phone', 'boss', 94, 57, 'phone', "the manager's telephone"),
    f('clock', 'hall', 4, 81, 'clock', 'the watch clock'),
    f('look1', 'street', 92, 95, 'look', 'the corner', { sees: ['street', 'hall'] }),
    f('look2', 'alley', 50, 4, 'look', 'the alley', { sees: ['alley'] }),
  ],
  deco: [c('counter', 3, 47, 50, 3), c('table', 20, 64, 16, 6), c('desk', 80, 62, 14, 7), c('rug', 74, 72, 22, 9), c('shelves', 72, 13, 3, 30), c('lamp', 12, 91)],
});

/** The works: the wages office is behind the floor, and the gatehouse is in front of it. */
const plant = (): Place => ({
  t: 'plant', h: 102, front: 'yard', rear: 'lane',
  rooms: [
    r('lane', 'Back lane', 'the back lane', 0, 0, 100, 10, 2, { out: 1, floor: 'cobble' }),
    r('bay', 'Loading bay', 'the loading bay', 0, 10, 58, 32, 3, { floor: 'stone' }),
    r('wages', 'Wages office', 'the wages office', 58, 10, 42, 34, 1, { floor: 'board' }),
    r('corr', 'Corridor', 'the corridor', 58, 44, 42, 14, 0, { floor: 'tile' }),
    r('gate', 'Gatehouse', 'the gatehouse', 58, 58, 42, 26, 1, { lit: 1, floor: 'board' }),
    r('floor', 'The floor', 'the works floor', 0, 42, 58, 42, 2, { floor: 'stone' }),
    r('yard', 'Yard', 'the yard', 0, 84, 100, 18, 1, { out: 1, floor: 'cobble' }),
  ],
  doors: [
    d('shut', 'lane', 'bay', 28, 10, 'shutter', 1, 'the loading shutter', { free: 'bay' }),
    d('bf', 'bay', 'floor', 28, 42, 'arch', 0, 'the archway'),
    d('fc', 'floor', 'corr', 58, 51, 'door', 0, 'the corridor door', { v: 1 }),
    d('wdoor', 'corr', 'wages', 80, 44, 'door', 2, 'the wages door', { free: 'wages' }),
    d('gc', 'corr', 'gate', 88, 58, 'door', 0, 'the inner door'),
    d('gy', 'gate', 'yard', 80, 84, 'door', 0, 'the gatehouse door'),
    d('fy', 'floor', 'yard', 28, 84, 'double', 1, 'the works doors', { free: 'floor' }),
  ],
  fixes: [
    f('table', 'wages', 80, 26, 'table', 'the counting table', { goods: g(0.6, 5, 20, 3, 'pay packets') }),
    f('safe', 'wages', 94, 15, 'safe', 'the wages safe', { lock: 2, goods: g(0.4, 3, 20, 3, 'the float') }),
    f('phone', 'wages', 63, 15, 'phone', 'the telephone'),
    f('phone2', 'gate', 94, 64, 'phone', "the gateman's telephone"),
    f('clock', 'floor', 53, 78, 'clock', 'the time clock'),
    f('look1', 'yard', 92, 94, 'look', 'the gate', { sees: ['yard', 'gate'] }),
    f('look2', 'lane', 8, 5, 'look', 'the end of the lane', { sees: ['lane', 'bay'] }),
  ],
  deco: [c('machine', 8, 50, 12, 8), c('machine', 8, 66, 12, 8), c('machine', 32, 50, 12, 8), c('machine', 32, 66, 12, 8), c('crates', 6, 16, 14, 10), c('crates', 40, 18, 12, 12), c('desk', 72, 23, 17, 6), c('desk', 64, 68, 12, 6)],
});

/** The armoured company's depot. */
const depot = (): Place => ({
  t: 'depot', h: 102, front: 'street', rear: 'lane',
  rooms: [
    r('lane', 'Back lane', 'the back lane', 0, 0, 100, 10, 2, { out: 1, floor: 'cobble' }),
    r('shop', 'Workshop', 'the workshop', 0, 10, 58, 26, 3, { floor: 'stone' }),
    r('cage', 'The cage', 'the cage', 58, 10, 42, 32, 0, { floor: 'stone', lit: 1 }),
    r('ready', 'Guard room', 'the guard room', 58, 42, 42, 25, 1, { floor: 'board', lit: 1 }),
    r('hall', 'Side hall', 'the side hall', 58, 67, 42, 17, 1, { floor: 'tile' }),
    r('bay', 'Truck bay', 'the truck bay', 0, 36, 58, 48, 2, { floor: 'stone', lit: 1 }),
    r('street', 'Street', 'the street', 0, 84, 100, 18, 1, { out: 1, lit: 1, floor: 'cobble' }),
  ],
  doors: [
    d('ws', 'lane', 'shop', 18, 10, 'door', 2, 'the workshop door', { wired: 1, free: 'shop' }),
    d('sb', 'shop', 'bay', 30, 36, 'arch', 0, 'the workshop arch'),
    d('cgate', 'bay', 'cage', 58, 39, 'grille', 3, 'the cage door', { v: 1, wired: 1 }),
    d('rg', 'ready', 'cage', 82, 42, 'door', 1, 'the inner cage door', { free: 'cage' }),
    d('br', 'bay', 'ready', 58, 55, 'door', 0, 'the guard room door', { v: 1 }),
    d('rh', 'ready', 'hall', 82, 67, 'door', 0, 'the hall door'),
    d('side', 'street', 'hall', 80, 84, 'door', 2, 'the side door', { wired: 1, free: 'hall' }),
    d('roll', 'street', 'bay', 28, 84, 'shutter', 3, 'the steel shutter', { wired: 1, free: 'bay' }),
  ],
  fixes: [
    f('sacks', 'cage', 88, 17, 'sack', 'the canvas sacks', { goods: g(0.62, 7, 20, 4, 'canvas sacks') }),
    f('truck', 'bay', 16, 56, 'truck', 'the loaded truck', { lock: 2, goods: g(0.26, 3, 25, 4, 'store takings') }),
    f('coin', 'cage', 66, 17, 'shelf', 'the coin racks', { goods: g(0.12, 3, 25, 6, 'boxed coin') }),
    f('button', 'ready', 64, 63, 'button', 'the button'),
    f('phone', 'ready', 95, 47, 'phone', 'the telephone'),
    f('alarm', 'hall', 96, 72, 'alarm', 'the alarm box'),
    f('look1', 'street', 8, 94, 'look', 'the corner', { sees: ['street'] }),
    f('look2', 'lane', 92, 5, 'look', 'the back lane', { sees: ['lane'] }),
  ],
  deco: [c('van', 8, 48, 16, 28), c('van', 34, 48, 16, 28), c('table', 74, 52, 14, 6), c('bench', 6, 14, 24, 5), c('crates', 42, 14, 10, 10)],
});

/** The freight shed at the airfield. */
const freight = (): Place => ({
  t: 'freight', h: 102, front: 'yard', rear: 'apron',
  rooms: [
    r('apron', 'Apron', 'the apron', 0, 0, 100, 14, 0, { out: 1, lit: 1, floor: 'stone' }),
    r('shed', 'Freight shed', 'the freight shed', 0, 14, 62, 54, 3, { floor: 'stone' }),
    r('cage', 'Valuables', 'the valuables cage', 62, 14, 38, 26, 0, { floor: 'stone', lit: 1 }),
    r('office', 'Cargo office', 'the cargo office', 62, 40, 38, 28, 1, { lit: 1, floor: 'board' }),
    r('dock', 'Loading dock', 'the loading dock', 0, 68, 100, 13, 1, { lit: 1, floor: 'board' }),
    r('yard', 'Truck yard', 'the truck yard', 0, 81, 100, 21, 2, { out: 1, floor: 'cobble' }),
  ],
  doors: [
    d('ap', 'apron', 'shed', 30, 14, 'shutter', 1, 'the apron doors', { free: 'shed' }),
    d('cgate', 'shed', 'cage', 62, 26, 'grille', 2, 'the cage', { v: 1, wired: 1 }),
    d('so', 'shed', 'office', 62, 54, 'door', 0, 'the office door', { v: 1 }),
    d('sd', 'shed', 'dock', 24, 68, 'shutter', 1, 'the shed doors', { free: 'shed' }),
    d('od', 'office', 'dock', 84, 68, 'door', 1, "the office's dock door", { free: 'office' }),
    ...[14, 50, 86].map((x, i) => d(`dy${i}`, 'dock', 'yard', x, 81, 'step', 0, 'the dock steps')),
  ],
  fixes: [
    f('reg', 'cage', 76, 19, 'shelf', 'the registered cases', { goods: g(0.52, 5, 25, 3, 'registered cases') }),
    f('reg2', 'cage', 93, 19, 'shelf', 'the watch cartons', { goods: g(0.18, 3, 25, 4, 'Swiss watches') }),
    f('cr1', 'shed', 12, 26, 'crate', 'the furs from the night flight', { goods: g(0.18, 4, 40, 6, 'furs') }),
    f('cr2', 'shed', 44, 48, 'crate', 'the crates by the pillar', { extra: 1, goods: g(0.12, 3, 40, 6, 'cameras') }),
    f('phone', 'office', 95, 45, 'phone', 'the telephone'),
    f('alarm', 'office', 67, 63, 'alarm', 'the alarm box'),
    f('clock', 'dock', 96, 72, 'clock', 'the watch clock'),
    f('look1', 'yard', 92, 95, 'look', 'the yard gate', { sees: ['yard', 'dock'] }),
    f('look2', 'apron', 8, 7, 'look', 'the edge of the apron', { sees: ['apron'] }),
  ],
  deco: [c('crates', 20, 20, 10, 9), c('crates', 44, 20, 12, 9), c('crates', 8, 40, 12, 10), c('crates', 28, 40, 10, 10), c('crates', 8, 56, 14, 8), c('forklift', 34, 57, 8, 6), c('desk', 72, 48, 14, 6), c('desk', 80, 58, 12, 6), c('plane', 60, 1, 30, 12)],
});

/** The mail train, standing where it was not meant to stand. */
const rail = (): Place => ({
  t: 'rail', h: 102, front: 'road', rear: 'bank',
  rooms: [
    r('bank', 'Embankment', 'the embankment', 0, 0, 100, 19, 3, { out: 1, floor: 'grass' }),
    r('eng', 'Engine', 'the engine', 0, 19, 20, 19, 0, { lit: 1 }),
    r('mail', 'Mail car', 'the mail car', 21, 19, 47, 19, 1, { lit: 1, floor: 'board' }),
    r('van', 'Caboose', 'the caboose', 69, 19, 31, 19, 1, { lit: 1, floor: 'board' }),
    r('path', 'Cinders', 'the cinder path', 0, 38, 100, 18, 1, { out: 1, floor: 'stone' }),
    r('slope', 'Slope', 'the slope', 0, 56, 68, 26, 3, { out: 1, floor: 'grass' }),
    r('box', 'Signal box', 'the signal box', 68, 56, 32, 26, 1, { lit: 1, floor: 'board' }),
    r('road', 'Road', 'the road', 0, 82, 100, 20, 2, { out: 1, floor: 'cobble' }),
  ],
  doors: [
    d('ep', 'eng', 'path', 10, 38, 'step', 0, 'the footplate'),
    d('near', 'mail', 'path', 36, 38, 'double', 2, 'the mail car door', { free: 'mail' }),
    d('far', 'mail', 'bank', 55, 19, 'double', 2, 'the far door', { free: 'mail' }),
    d('mv', 'mail', 'van', 68.5, 29, 'door', 2, 'the end door', { v: 1, free: 'mail' }),
    d('vp', 'van', 'path', 86, 38, 'step', 0, 'the caboose steps'),
    d('bp', 'box', 'path', 84, 56, 'door', 0, 'the signal box door'),
    ...[14, 34, 54].map((x, i) => d(`ps${i}`, 'path', 'slope', x, 56, 'step', 0, 'the slope')),
    ...[14, 34, 54].map((x, i) => d(`sr${i}`, 'slope', 'road', x, 82, 'step', 0, 'the ditch')),
    d('br', 'box', 'road', 84, 82, 'door', 0, "the signalman's steps"),
    d('be', 'bank', 'eng', 10, 19, 'step', 0, 'the far footplate'),
  ],
  fixes: [
    f('reg', 'mail', 28, 24, 'sack', 'the registered pouches', { goods: g(0.6, 7, 20, 4, 'registered pouches') }),
    f('safe', 'mail', 62, 24, 'safe', 'the express safe', { lock: 2, goods: g(0.28, 4, 20, 3, 'sealed packets') }),
    f('sacks', 'mail', 46, 24, 'sack', 'the ordinary sacks', { extra: 1, goods: g(0.12, 5, 20, 5, 'ordinary mail') }),
    f('phone', 'box', 95, 61, 'phone', 'the railway telephone'),
    f('phone2', 'van', 95, 24, 'phone', "the conductor's lantern and whistle"),
    f('look1', 'road', 8, 93, 'look', 'the bend in the road', { sees: ['road'] }),
    f('look2', 'bank', 92, 8, 'look', 'the top of the bank', { sees: ['bank', 'van', 'path'] }),
  ],
  deco: [c('rails', 0, 17, 100, 23), c('trees', 14, 6, 60, 8), c('tree', 8, 70), c('tree', 58, 66), c('table', 74, 27, 12, 5), c('levers', 72, 60, 16, 4)],
});

/** Behind the grandstand. */
const track = (): Place => ({
  t: 'track', h: 102, front: 'drive', rear: 'srv',
  rooms: [
    r('srv', 'Service road', 'the service road', 0, 0, 100, 13, 2, { out: 1, floor: 'cobble' }),
    r('store', 'Stores', 'the stores', 0, 13, 36, 39, 3, { floor: 'board' }),
    r('cash', 'Cash room', 'the cash room', 36, 13, 64, 39, 0, { lit: 1, floor: 'board' }),
    r('back', 'Back stairs', 'the back stairs', 0, 52, 28, 16, 1),
    r('corr', 'Corridor', 'the corridor', 28, 52, 72, 16, 0, { lit: 1, floor: 'tile' }),
    r('stand', 'Under the stand', 'the hall under the stand', 0, 68, 100, 18, 1, { pub: 1, floor: 'stone' }),
    r('drive', 'Front drive', 'the front drive', 0, 86, 100, 16, 1, { out: 1, pub: 1, floor: 'cobble' }),
  ],
  doors: [
    d('ss', 'srv', 'store', 18, 13, 'door', 1, "the stores' door", { free: 'store' }),
    d('bolt', 'store', 'cash', 36, 32, 'door', 2, 'the bolted door', { v: 1, free: 'cash' }),
    d('steel', 'corr', 'cash', 72, 52, 'door', 3, 'the steel door', { wired: 1, free: 'cash' }),
    d('bs', 'store', 'back', 14, 52, 'door', 0, "the stores' inner door"),
    d('bc', 'back', 'corr', 28, 60, 'door', 0, 'the stairs door', { v: 1 }),
    d('cs', 'corr', 'stand', 58, 68, 'door', 1, 'the staff door', { free: 'corr' }),
    d('bst', 'back', 'stand', 14, 68, 'door', 1, 'the sweepers\' door', { free: 'back' }),
    ...[24, 50, 76].map((x, i) => d(`sd${i}`, 'stand', 'drive', x, 86, 'arch', 0, 'the turnstiles')),
  ],
  fixes: [
    f('t1', 'cash', 54, 28, 'table', 'the first counting table', { goods: g(0.34, 4, 20, 3, 'the afternoon') }),
    f('t2', 'cash', 76, 28, 'table', 'the second counting table', { goods: g(0.3, 4, 20, 3, 'the afternoon') }),
    f('safe', 'cash', 94, 18, 'safe', 'the cash room safe', { lock: 2, goods: g(0.36, 4, 20, 3, "last Saturday's float") }),
    f('button', 'cash', 42, 47, 'button', 'the button'),
    f('phone', 'cash', 94, 47, 'phone', 'the telephone'),
    f('look1', 'drive', 8, 95, 'look', 'the turnstiles', { sees: ['drive', 'stand'] }),
    f('look2', 'srv', 92, 6, 'look', 'the service gate', { sees: ['srv'] }),
  ],
  deco: [c('table', 46, 27, 16, 7), c('table', 68, 27, 16, 7), c('crates', 6, 20, 14, 10), c('crates', 22, 40, 10, 8), c('stairs', 4, 55, 14, 9), c('booths', 34, 71, 48, 4)],
});

/** The widow's house. */
const house = (): Place => ({
  t: 'house', h: 102, front: 'street', rear: 'garden',
  rooms: [
    r('garden', 'Garden', 'the garden', 0, 0, 100, 12, 3, { out: 1, floor: 'grass' }),
    r('lib', 'Library', 'the library', 0, 12, 34, 38, 2, { floor: 'board' }),
    r('pantry', 'Pantry', 'the pantry', 34, 12, 28, 24, 2, { floor: 'tile' }),
    r('kitchen', 'Kitchen', 'the kitchen', 62, 12, 38, 24, 1, { floor: 'tile' }),
    r('stairs', 'The stairs', 'the stairs', 34, 36, 32, 48, 1, { floor: 'tile' }),
    r('draw', 'Drawing room', 'the drawing room', 0, 50, 34, 34, 1, { floor: 'board' }),
    r('dine', 'Dining room', 'the dining room', 66, 36, 34, 48, 1, { floor: 'board' }),
    r('street', 'Street', 'the street', 0, 84, 100, 18, 1, { out: 1, lit: 1, floor: 'cobble' }),
  ],
  doors: [
    d('front', 'street', 'stairs', 50, 84, 'double', 2, 'the front door', { wired: 1, free: 'stairs' }),
    d('french', 'garden', 'lib', 14, 12, 'window', 1, 'the French window', { lk: 'glass', wired: 1, free: 'lib' }),
    d('kdoor', 'garden', 'kitchen', 82, 12, 'door', 1, 'the kitchen door', { free: 'kitchen' }),
    d('kp', 'kitchen', 'pantry', 62, 24, 'door', 0, 'the pantry door', { v: 1 }),
    d('ps', 'pantry', 'stairs', 48, 36, 'door', 0, 'the baize door'),
    d('ls', 'lib', 'stairs', 34, 43, 'door', 0, 'the library door', { v: 1 }),
    d('ds', 'draw', 'stairs', 34, 66, 'double', 0, 'the drawing room doors', { v: 1 }),
    d('ns', 'dine', 'stairs', 66, 66, 'double', 0, 'the dining room doors', { v: 1 }),
    d('kd', 'kitchen', 'dine', 84, 36, 'door', 0, 'the serving door'),
  ],
  fixes: [
    f('paint', 'stairs', 58, 41, 'paint', 'the painting', { wired: 1, goods: g(0.8, 1, 90, 6, 'the painting') }),
    f('silver', 'dine', 94, 60, 'cabinet', 'the silver', { extra: 1, goods: g(0.08, 4, 30, 4, 'silver') }),
    f('safe', 'lib', 6, 18, 'safe', 'the little safe behind the books', { lock: 1, extra: 1, goods: g(0.12, 2, 20, 1, 'letters and bearer paper') }),
    f('phone', 'stairs', 39, 79, 'phone', 'the telephone in the hall'),
    f('alarm', 'pantry', 39, 17, 'alarm', 'the alarm box'),
    f('look1', 'street', 92, 94, 'look', 'the kerb', { sees: ['street'] }),
    f('look2', 'garden', 92, 6, 'look', 'the garden wall', { sees: ['garden', 'kitchen'] }),
  ],
  deco: [c('stairs', 40, 48, 20, 14), c('table', 76, 48, 12, 26), c('rug', 6, 58, 20, 18), c('piano', 6, 72, 10, 8), c('shelves', 2, 28, 3, 18), c('stove', 90, 16, 7, 8), c('tree', 30, 6), c('tree', 58, 6), c('lamp', 12, 90)],
});

/** Forty yards of an ordinary street. */
const street = (): Place => ({
  t: 'street', h: 98, front: 'road', rear: 'al',
  rooms: [
    r('door1', 'Doorway', 'the doorway', 26, 13, 14, 10, 2, { floor: 'stone' }),
    r('al', 'Alley', 'the alley', 54, 0, 14, 23, 3, { out: 1, floor: 'cobble' }),
    r('pn', 'Pavement', 'the north pavement', 0, 23, 100, 14, 1, { out: 1, pub: 1, floor: 'stone' }),
    r('road', 'Road', 'the road', 0, 37, 100, 24, 0, { out: 1, pub: 1, floor: 'cobble' }),
    r('ps', 'Pavement', 'the south pavement', 0, 61, 100, 14, 1, { out: 1, pub: 1, floor: 'stone' }),
    r('door2', 'Doorway', 'the shop doorway', 20, 75, 14, 10, 2, { floor: 'stone' }),
    r('lot', 'Yard', "the coal merchant's yard", 60, 75, 26, 23, 3, { out: 1, floor: 'cobble' }),
  ],
  doors: [
    d('a1', 'al', 'pn', 61, 23, 'arch', 0, 'the mouth of the alley'),
    d('a2', 'door1', 'pn', 33, 23, 'arch', 0, 'the doorway'),
    d('a3', 'door2', 'ps', 27, 75, 'arch', 0, 'the shop doorway'),
    d('a4', 'lot', 'ps', 73, 75, 'gate', 0, 'the yard gate'),
    ...across('kn', 'pn', 'road', 37, [8, 26, 44, 61, 78, 94]),
    ...across('ks', 'ps', 'road', 61, [8, 27, 44, 58, 73, 92]),
  ],
  fixes: [
    f('look1', 'ps', 6, 68, 'look', 'the corner', { sees: ['pn', 'ps', 'road'] }),
    f('look2', 'pn', 95, 27, 'look', 'the far corner', { sees: ['pn', 'ps', 'road'] }),
  ],
  solid: [{ x: 0, y: 0, w: 26, h: 23 }, { x: 40, y: 0, w: 14, h: 23 }, { x: 26, y: 0, w: 14, h: 13 }, { x: 68, y: 0, w: 32, h: 23 }, { x: 0, y: 75, w: 20, h: 23 }, { x: 20, y: 85, w: 14, h: 13 }, { x: 34, y: 75, w: 26, h: 23 }, { x: 86, y: 75, w: 14, h: 23 }],
  deco: [c('dash', 0, 49, 100), c('lamp', 46, 34), c('lamp', 84, 64), c('car', 12, 53, 14, 7), c('car', 80, 39, 14, 7), c('stand', 44, 66, 8, 5)],
});

export const PLANS: Record<string, () => Place> = { loft, shop, bank, plant, depot, freight, rail, track, house, street };

/** The same place, the other way round. */
export function mirror(p: Place): Place {
  const fx = (x: number) => Math.round((100 - x) * 10) / 10;
  return {
    ...p, flip: p.flip ? undefined : 1,
    rooms: p.rooms.map((q) => ({ ...q, x: fx(q.x + q.w) })),
    doors: p.doors.map((q) => ({ ...q, x: fx(q.x), ...(q.x2 !== undefined ? { x2: fx(q.x2) } : {}) })),
    fixes: p.fixes.map((q) => ({ ...q, x: fx(q.x) })),
    solid: p.solid?.map((q) => ({ ...q, x: fx(q.x + q.w) })),
    deco: p.deco?.map((q) => ({ ...q, x: fx(q.x + (q.w ?? 0)) })),
  };
}
