// What a family's table, church and old people look like, by where the family came from. Small things, used lightly.
import type { Heritage, Person, World } from '../types';
import { P } from '../world';
import { HOODS } from '../data/places';

type H = Heritage | 'default';
const by = <T>(t: Partial<Record<H, T>>, h: Heritage): T => (t[h] ?? t.default)!;

const SUNDAY: Partial<Record<H, string>> = {
  italian: 'the gravy that has been on the stove since six in the morning',
  irish: 'a leg of lamb and potatoes done three ways',
  jewish: 'brisket, and a soup that took two days',
  black: 'smothered chicken, greens and two sweet potato pies',
  puertorican: 'pernil and rice with pigeon peas',
  chinese: 'a whole steamed fish and a soup that simmered all afternoon',
  russian: 'pelmeni and black bread and three kinds of herring',
  anglo: 'a rib roast and a pudding nobody finishes',
  colombian: 'ajiaco with the cream and capers on the side',
  dominican: 'a sancocho that takes the whole of Sunday',
  albanian: 'byrek and a shoulder of lamb',
  default: 'a roast and everything that goes with it',
};
export const sunday = (h: Heritage) => by(SUNDAY, h);

const FEAST: Partial<Record<H, string>> = {
  italian: 'Christmas Eve and the seven fishes',
  irish: 'Christmas, with the candle in the front window',
  jewish: 'the Passover seder',
  black: 'Thanksgiving',
  puertorican: 'Nochebuena, with the pig on the spit since dawn',
  chinese: 'the New Year, with the firecrackers on the stoop',
  russian: 'New Year\'s Eve, with the tree and the cold dishes',
  anglo: 'Christmas dinner',
  colombian: 'the Novena before Christmas',
  dominican: 'Nochebuena',
  albanian: 'Christmas, and the lamb',
  default: 'Christmas',
};
export const feast = (h: Heritage) => by(FEAST, h);

const GRAN: Partial<Record<H, string>> = {
  italian: 'Nonna', irish: 'Gran', jewish: 'Bubbe', black: 'Grandmama', puertorican: 'Abuela', chinese: 'Ah Ma', russian: 'Babushka',
  anglo: 'Grandmother', colombian: 'Abuela', dominican: 'Abuela', albanian: 'Gjyshe', default: 'Grandmother',
};
export const gran = (h: Heritage) => by(GRAN, h);

const DRINK: Partial<Record<H, string>> = {
  italian: 'anisette', irish: 'whiskey', jewish: 'schnapps', black: 'bourbon', puertorican: 'rum', chinese: 'rice wine', russian: 'vodka',
  anglo: 'Scotch', colombian: 'aguardiente', dominican: 'rum', albanian: 'raki', default: 'whiskey',
};
export const drink = (h: Heritage) => by(DRINK, h);

const GAME: Partial<Record<H, string>> = {
  italian: 'scopa', irish: 'twenty-five', jewish: 'pinochle', black: 'bid whist', puertorican: 'dominoes', chinese: 'mahjong', russian: 'preference',
  anglo: 'bridge', colombian: 'parqués', dominican: 'dominoes', albanian: 'backgammon', default: 'cards',
};
export const game = (h: Heritage) => by(GAME, h);

const OLD: Partial<Record<H, string[]>> = {
  italian: ['a village above Agrigento', 'Calabria', 'a hill town outside Naples', 'Bari'],
  irish: ['Mayo', 'a farm outside Galway', 'Cork', 'Donegal'],
  jewish: ['a village outside Vilna', 'Lodz', 'Odessa', 'a market town near Kiev'],
  black: ['Georgia', 'the Carolina low country', 'Alabama', 'the Virginia tidewater'],
  puertorican: ['Ponce', 'the hills above Caguas', 'Mayagüez', 'Arecibo'],
  chinese: ['Taishan', 'a village in Kaiping', 'Canton', 'a fishing town on the Pearl River'],
  russian: ['Odessa', 'Kiev', 'Minsk', 'a town on the Dniester'],
  anglo: ['Connecticut', 'a mill town in Massachusetts', 'Philadelphia', 'Baltimore'],
  colombian: ['Medellín', 'Cali', 'Barranquilla', 'Pereira'],
  dominican: ['Santiago', 'San Pedro de Macorís', 'La Vega', 'Baní'],
  albanian: ['Shkodër', 'the mountains above Tropojë', 'Prizren', 'Durrës'],
  default: ['the old country'],
};
export const oldPlace = (h: Heritage, n: number) => { const xs = by(OLD, h); return xs[n % xs.length]; };
/** Where a family is from, in the way an old man says it. */
export const fromLine = (h: Heritage, n: number) => (h === 'black' || h === 'anglo' ? `down home in ${oldPlace(h, n)}` : `back in ${oldPlace(h, n)}`);

/** A child's first rite in the family's faith, if there is one at that age. */
export interface Rite { name: string; ages: [number, number]; sons?: boolean; place: string; dress: string; /** What a girl wears, when it isn't the same. */ hers?: string; party: string }
const RITES: Partial<Record<H, Rite>> = {
  italian: { name: 'First Communion', ages: [7, 8], place: 'church', dress: 'a white suit with a ribbon on the sleeve', hers: 'a white dress and a veil', party: 'a hall with a band and envelopes on a silver tray' },
  irish: { name: 'First Communion', ages: [7, 8], place: 'church', dress: 'a suit with short pants', hers: 'a white dress and a veil', party: 'the front room and every aunt in the parish' },
  puertorican: { name: 'First Communion', ages: [7, 8], place: 'church', dress: 'white, head to toe, with a rosary', party: 'the community hall with a cake shaped like a Bible' },
  dominican: { name: 'First Communion', ages: [7, 8], place: 'church', dress: 'white linen, and new shoes that pinch', hers: 'white lace, and new shoes that pinch', party: 'the basement of the church and then the apartment until morning' },
  colombian: { name: 'First Communion', ages: [7, 8], place: 'church', dress: 'a white suit', hers: 'white, with gloves', party: 'a rented room above a bakery' },
  albanian: { name: 'First Communion', ages: [7, 8], place: 'church', dress: 'white, with a small gold cross', party: 'the social club with the old men dancing in a line' },
  jewish: { name: 'bar mitzvah', ages: [13, 13], sons: true, place: 'synagogue', dress: 'a new blue suit and a borrowed prayer shawl', party: 'a catering hall with a band and a sweet table' },
  russian: { name: 'bar mitzvah', ages: [13, 13], sons: true, place: 'synagogue', dress: 'a new suit with the price still in the pocket', party: 'a restaurant on the boardwalk' },
  black: { name: 'baptism', ages: [11, 13], place: 'church', dress: 'a white robe', party: 'the church hall, with the deaconesses serving' },
  anglo: { name: 'confirmation', ages: [12, 13], place: 'church', dress: 'a blazer', hers: 'white, with gloves', party: 'luncheon at the club' },
};
export const rite = (h: Heritage): Rite | undefined => RITES[h];

/** A family photograph's studio, by borough. */
export const studio = (w: World, p: Person) => `${['Moretti', 'Kaplan', 'Doyle', 'Lindqvist', 'Hale'][p.hood % 5]}'s studio on ${mainStreet(w, p)}`;
export const mainStreet = (w: World, p: Person) => { void w; return HOODS[p.hood]?.streets[0] ?? 'the avenue'; };

/** The oldest woman in the family who is still alive and still in charge of things, if there is one. */
export function matriarch(w: World, p: Person): Person | undefined {
  const cands = [P(w, p.mother), P(w, P(w, p.father)?.mother), P(w, P(w, p.mother)?.mother)];
  return cands.find((q) => q && q.died === undefined);
}

const CATHOLIC = new Set<Heritage>(['italian', 'irish', 'puertorican', 'dominican', 'colombian', 'albanian']);
export const catholic = (h: Heritage) => CATHOLIC.has(h);

const PAPA: Partial<Record<H, [string, string]>> = {
  italian: ['Papa', 'Mama'], irish: ['Da', 'Mam'], jewish: ['Papa', 'Mama'], black: ['Daddy', 'Mama'], puertorican: ['Papi', 'Mami'], chinese: ['Ba', 'Ma'],
  russian: ['Papa', 'Mama'], anglo: ['Dad', 'Mother'], colombian: ['Papá', 'Mamá'], dominican: ['Papi', 'Mami'], albanian: ['Baba', 'Nëna'], default: ['Papa', 'Mama'],
};
/** What the children call the player. */
export const papa = (p: Person) => by(PAPA, p.heritage)[p.sex === 'm' ? 0 : 1];

const FEAST_DAY: Partial<Record<H, string>> = { jewish: 'Passover', black: 'Thanksgiving', chinese: 'the New Year', russian: 'New Year\'s', default: 'Christmas' };
export const feastDay = (h: Heritage) => by(FEAST_DAY, h);
/** The months it can fall in, counted from January at 0. */
const FEAST_MONTHS: Partial<Record<H, number[]>> = { jewish: [3], black: [10], chinese: [0, 1], default: [11] };
export const feastMonths = (h: Heritage) => by(FEAST_MONTHS, h);
/** A house with a tree and a box of ornaments. */
export const keepsATree = (h: Heritage) => !['jewish', 'russian', 'chinese'].includes(h);
