// Where he lives, and what the rooms can be used for. There are always more uses than rooms. `base` is what the base game knows it as,
// and it does whatever that does there; everything else about a use is said here.
import { age, houseMembers } from '../../../world';
import { has, isAlive, me, type World } from '../../kit';
import type { SpotKey } from '../types';

export interface HomeDef { label: string; line: string; base?: string; spots: SpotKey[]; show: number }
export const PLACES: HomeDef[] = [
  { label: 'Two rooms over a shop', line: 'The bath is in the kitchen, with a board over it. The board is the table.', spots: ['front', 'back'], show: 0 },
  { label: 'A flat with a doorman', line: 'He calls you by your name. He calls everybody else "you".', base: 'address1', spots: ['front', 'back', 'small'], show: 9 },
  { label: 'A house with a wall round it', line: 'There\'s a lawn, and somebody\'s mother on the porch.', base: 'address2', spots: ['front', 'back', 'small', 'cellar', 'yard'], show: 19 },
  { label: 'A big house with a gate', line: 'Eleven rooms, and somebody else\'s initials over the door.', base: 'address3', spots: ['front', 'back', 'small', 'up', 'cellar', 'yard', 'gate'], show: 34 },
];
export const SPOTS: Record<SpotKey, { label: string; tip: string }> = {
  front: { label: 'The front room', tip: 'Where people are shown in.' }, back: { label: 'The back room', tip: 'Next to the stove. It\'s warm, and everybody hears everything.' }, small: { label: 'The small room', tip: 'Everybody in the house has an idea about it.' },
  cellar: { label: 'The cellar', tip: 'It\'s dry on one side.' }, yard: { label: 'The yard', tip: 'It has a wall, and a tree that somebody else planted.' }, up: { label: 'The top of the house', tip: 'Six stairs that nobody uses.' }, gate: { label: 'The gate', tip: 'The first thing that anybody meets.' },
};
export interface UseDef {
  key: string; label: string; line: string; does: string; spots: SpotKey[]; price: number; keep?: number; base?: string; show?: number;
  from?: number; to?: number;
  /** Why not, if there's a reason. */
  can?: (w: World) => string | undefined;
  /** What it brings in each month, and what it says about where money comes from. */
  pays?: number; says?: string;
}
const kids = (w: World) => houseMembers(w, me(w).houseId).filter((p) => age(w, p) < 13);
export const elders = (w: World) => { const p = me(w); return [p.father, p.mother].map((id) => (id === undefined ? undefined : w.people[id])).filter((q) => q && isAlive(q)); };
export const USES: UseDef[] = [
  { key: 'kitchen', label: 'A proper kitchen, and a cook', line: 'She has fed forty men on an hour\'s notice, and not been thanked once.', does: 'Every table that you set costs less and counts for more. She hears things.', spots: ['back'], price: 380, base: 'kitchen' },
  { key: 'twelve', label: 'A table for twelve', line: 'It came in through the window.', does: 'Anybody can be asked to dinner here, whoever they are. Without one it\'s family and friends.', spots: ['front', 'back'], price: 90, show: 4 },
  { key: 'parlour', label: 'A parlour with a piano', line: 'Nobody\'s allowed in it. It\'s dusted twice a week.', does: '+1 presence while you keep it.', spots: ['front'], price: 450, base: 'parlour', show: 6 },
  { key: 'study', label: 'A study with a lock', line: 'A desk, a lamp and an adding machine.', does: '+1 acumen while you keep it.', spots: ['back', 'small', 'up'], price: 320, base: 'study' },
  { key: 'library', label: 'Books to the ceiling', line: 'You\'re on the third one.', does: '+1 cunning while you keep it.', spots: ['small', 'up', 'front'], price: 380, base: 'library', show: 3 },
  { key: 'gym', label: 'Weights and a heavy bag', line: 'A man comes on Tuesdays to tell you that you\'re slow.', does: '+1 nerve while you keep it.', spots: ['small', 'cellar', 'yard'], price: 260, base: 'gym' },
  { key: 'second', label: 'A wardrobe with a door behind it', line: 'It comes out in the alley, next to the bins.', does: '+1 discretion while you keep it.', spots: ['back', 'cellar'], price: 420, base: 'backroom' },
  { key: 'nursery', label: 'A room for the children', line: 'There are bars on the window and rabbits on the wall.', does: 'They get older knowing that it was theirs. Whoever has been sleeping with them will thank you.', spots: ['small', 'back', 'up'], price: 40, can: (w) => (kids(w).length ? undefined : 'There aren\'t any children.') },
  { key: 'mother', label: 'A room for your parents', line: 'The bed came with them, and so did the opinions.', does: 'They stop asking when you\'re coming. The street thinks better of you, and one of them hears whatever is said on the stairs.', spots: ['small', 'back', 'up'], price: 35, can: (w) => (elders(w).length ? undefined : 'They\'re not there to ask.') },
  { key: 'lodger', label: 'A lodger', line: 'He\'s a quiet man who mends clocks. He has one egg.', does: 'About $8 a month, in money that anybody can be told about.', spots: ['small', 'back', 'up'], price: 10, pays: 8, says: 'the lodger' },
  { key: 'safe', label: 'A safe in the wall', line: 'It\'s behind the calendar. Everybody\'s is behind the calendar.', does: 'What you keep at home stays there, whoever comes looking.', spots: ['small', 'cellar', 'up'], price: 140 },
  { key: 'bed', label: 'A bed for somebody who isn\'t here', line: 'There\'s a candle, and a pile of old newspapers with the crosswords done.', does: 'Whoever of yours the police want most lies low here, and is wanted less every month.', spots: ['cellar', 'up'], price: 45, can: (w) => (me(w).outfitId === null ? 'Nobody you know has anything to hide from.' : undefined) },
  { key: 'bunk', label: 'A bunk room', line: 'Army beds, one sink, and a row of nails for the coats.', does: 'Soldiers and associates under you can live here: two in an ordinary room, four in a cellar or upstairs. They eat at your table, and whoever comes for you has to get past them.', spots: ['small', 'cellar', 'up'], price: 160, can: (w) => (me(w).outfitId === null ? 'There\'s nobody under you to sleep in it.' : undefined) },
  { key: 'still', label: 'A still', line: 'It ticks. You\'ve told next door that it\'s the pipes.', does: 'About $34 a month, that you can\'t tell anybody about. The street smells it on a wet day.', spots: ['cellar'], price: 160, to: 1933, pays: 34 },
  { key: 'garden', label: 'Tomatoes and a fig tree', line: 'The fig is wrapped in an old carpet from November to March.', does: 'Everybody at home is easier to live with, and the neighbours get a bag of them in August.', spots: ['yard'], price: 20 },
  { key: 'garage', label: 'A garage with a door that shuts', line: 'There\'s a calendar in it from a tyre company, from another year.', does: 'What you drive isn\'t standing in the street for anybody to look at.', spots: ['yard'], price: 180 },
  { key: 'dog', label: 'Iron shutters, a dog, and a man on the porch', line: 'The dog bites. The man is a cousin.', does: 'A war comes to your door about half as often.', spots: ['gate', 'yard', 'front'], price: 500, base: 'shutters' },
];
export const USE: Record<string, UseDef> = Object.fromEntries(USES.map((u) => [u.key, u]));
/** Two things that aren't rooms, and are paid for by the month all the same. */
export const EXTRAS: { key: string; base: string; label: string; line: string; does: string; price: number }[] = [
  { key: 'phone', base: 'telephone', label: 'A telephone in the hall', line: 'It rings, and everybody looks at it.', does: 'More work comes to you, now and then.', price: 90 },
  { key: 'driver', base: 'driver', label: 'Somebody to drive you', line: 'He holds the door. You\'ll never get used to it, and then you will.', does: 'A seventh hour in every day.', price: 700 },
];
/** What the family lives on. `cost` is by the month, for each of them. */
export const BOARD: { label: string; line: string; cost: number; show: number }[] = [
  { label: 'Every penny is counted', line: 'Soup, and yesterday\'s bread in it. Nobody has said anything.', cost: 0, show: 0 },
  { label: 'Everybody eats', line: 'Meat on Sundays, fish on Fridays, and an orange each.', cost: 3, show: 3 },
  { label: 'Nothing but the best', line: 'The butcher comes out from behind the counter when he sees one of you.', cost: 11, show: 8 },
];
export const LAY: { label: string; hint: string; by: number }[] = [
  { label: 'Put things away', hint: 'The everyday plates. Whatever ticks or shines goes in a drawer.', by: -14 }, { label: 'As it always is', hint: 'They\'d see what anybody sees.', by: 0 }, { label: 'Bring everything out', hint: 'The good glasses, the good cloth, and candles in daylight.', by: 14 },
];
/** Tight with money, by nature. */
export const mean_ = (w: World, id: number) => { const p = w.people[id]; return !!p && has(p, 'greedy'); };
