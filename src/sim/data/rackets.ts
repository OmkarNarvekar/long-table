// Rackets and the places that host them. Income is dollars a month at tier 1, before the neighbourhood,
// the man running it and the heat have their say. Eras are inclusive years.
import type { RacketKind, VenueKind } from '../types';
import { liveIn } from '../calendar';

export interface RacketDef {
  key: RacketKind;
  label: string;
  from: number; to: number;
  income: number;           // per month at tier 1
  spiky?: boolean;          // income arrives in lumps
  heat: number;             // attention added per month at tier 1
  hosts: VenueKind[];       // where it can be run from
  clean?: boolean;          // earns clean money (needs no washing)
  street: number;           // how it touches the street: positive buys sentiment, negative costs it
  blurb: string;
}

export const RACKETS: Record<RacketKind, RacketDef> = {
  bootlegging: { key: 'bootlegging', label: 'bootlegging', from: 1920, to: 1933, income: 950, heat: 2.6, hosts: ['warehouse', 'pier', 'garage', 'bar'], street: 1, blurb: 'Whisky off the boats and gin out of the bathtubs. The founding fortune, until Repeal.' },
  numbers: { key: 'numbers', label: 'the numbers', from: 1920, to: 2019, income: 320, heat: 0.5, hosts: ['candy_store', 'bakery', 'social_club', 'storefront', 'bar'], street: 1, blurb: 'A penny on three digits from the racing handle. Cash-heavy and loved on the block.' },
  loansharking: { key: 'loansharking', label: 'loansharking', from: 1920, to: 2019, income: 290, heat: 0.7, hosts: ['social_club', 'bar', 'storefront', 'restaurant'], street: -1, blurb: 'Six for five, by Friday. Every debtor is an asset, a recruit or an informant.' },
  protection: { key: 'protection', label: 'protection', from: 1920, to: 2019, income: 200, heat: 1.2, hosts: ['restaurant', 'bakery', 'bar', 'storefront', 'candy_store', 'laundromat'], street: -2, blurb: 'The envelope by the register. Squeeze too hard and the street turns.' },
  gambling: { key: 'gambling', label: 'gambling', from: 1920, to: 2019, income: 480, heat: 1.3, hosts: ['social_club', 'bar', 'nightclub', 'track'], street: 0, blurb: 'Card rooms, dice, the book on the horses.' },
  hijacking: { key: 'hijacking', label: 'hijacking and fencing', from: 1920, to: 2019, income: 520, spiky: true, heat: 3.5, hosts: ['pier', 'garage', 'warehouse'], street: 0, blurb: 'Trucks off the piers and later the airfield. It needs men on the inside.' },
  docks: { key: 'docks', label: 'the docks', from: 1920, to: 1975, income: 560, heat: 1.6, hosts: ['pier', 'union_hall'], street: 0, blurb: 'Theft, kickbacks and the shape-up. Nothing moves without the longshore local.' },
  blackmarket: { key: 'blackmarket', label: 'the black market', from: 1942, to: 1946, income: 1100, heat: 1.0, hosts: ['warehouse', 'garage', 'storefront'], street: 0, blurb: 'Ration stamps and gasoline while the boys are overseas.' },
  construction: { key: 'construction', label: 'construction and concrete', from: 1946, to: 2019, income: 1150, heat: 0.5, hosts: ['yard', 'union_hall'], street: 0, blurb: 'Every new building in the city pays a little extra for its concrete.' },
  carting: { key: 'carting', label: 'garbage carting', from: 1950, to: 2019, income: 640, heat: 0.6, hosts: ['yard', 'garage'], street: 0, blurb: 'Route monopolies. Boring, and very lucrative.' },
  narcotics: { key: 'narcotics', label: 'narcotics', from: 1950, to: 2019, income: 1900, heat: 7, hosts: ['bar', 'nightclub', 'storefront', 'pier', 'warehouse'], street: -4, blurb: 'Enormous money. It splits families and brings the federal government to the door.' },
  labour: { key: 'labour', label: 'labour racketeering', from: 1920, to: 2019, income: 600, heat: 1.6, hosts: ['union_hall'], street: 0, blurb: 'Union locals and their pension funds: the bridge to politics.' },
  fraud: { key: 'fraud', label: 'fuel tax and stock fraud', from: 1980, to: 2019, income: 1050, heat: 1.4, hosts: ['storefront', 'garage', 'yard'], street: 0, blurb: 'White-collar crime for the modern family.' },
  realestate: { key: 'realestate', label: 'real estate', from: 1970, to: 2019, income: 760, heat: 0.2, hosts: ['storefront', 'yard', 'restaurant', 'laundromat', 'nightclub'], clean: true, street: 0, blurb: 'Buy Northmoor at the bottom and sell it at the top.' },
  vending: { key: 'vending', label: 'jukeboxes and vending machines', from: 1934, to: 2019, income: 280, heat: 0.4, hosts: ['bar', 'restaurant', 'candy_store', 'social_club', 'laundromat'], street: 0, blurb: 'Every bar on the avenue takes our jukebox and our cigarette machine, and our man counts the coins.' },
  garment: { key: 'garment', label: 'the garment trucks', from: 1920, to: 1995, income: 560, heat: 0.6, hosts: ['garage', 'warehouse', 'yard'], street: 0, blurb: 'Nothing leaves the cutting rooms unless one of our trucks carries it.' },
  airport: { key: 'airport', label: 'airfield cargo', from: 1948, to: 2019, income: 680, spiky: true, heat: 2.2, hosts: ['warehouse', 'garage'], street: 0, blurb: 'Furs, cash and watches come in on the night freight at Harrow Field. Some of it goes missing between the plane and the truck.' },
  chop: { key: 'chop', label: 'a chop shop', from: 1930, to: 2019, income: 380, heat: 1.4, hosts: ['garage', 'yard'], street: 0, blurb: 'A car goes in on Tuesday and comes out on Thursday as four doors, an engine and a set of wheels.' },
  afterhours: { key: 'afterhours', label: 'an after-hours club', from: 1934, to: 2019, income: 430, heat: 1.1, hosts: ['nightclub', 'social_club', 'bar', 'storefront'], street: 0, blurb: 'When the bars close at four, the door on the side opens.' },
  fish: { key: 'fish', label: 'the fish market', from: 1920, to: 2005, income: 360, heat: 0.4, hosts: ['pier', 'warehouse'], street: 0, blurb: 'Every crate unloaded at the market pays a nickel to the men in the white coats.' },
  cigarettes: { key: 'cigarettes', label: 'untaxed cigarettes', from: 1950, to: 2019, income: 520, heat: 1.0, hosts: ['warehouse', 'storefront', 'garage', 'candy_store'], street: 0, blurb: 'Trucks up from the south with no tax stamps on the cartons, and a quarter a pack in it for everybody.' },
  parking: { key: 'parking', label: 'parking garages and lots', from: 1950, to: 2019, income: 300, heat: 0.2, hosts: ['garage', 'yard'], clean: true, street: 0, blurb: 'A cash business where nobody counts the cars. The cleanest money the family makes.' },
  bookmaking: { key: 'bookmaking', label: 'a sports book', from: 1920, to: 2019, income: 420, heat: 0.9, hosts: ['storefront', 'social_club', 'candy_store', 'bar'], street: 0, blurb: 'A wire room in the back: the fights, the races, and later every game on the radio.' },
  counterfeit: { key: 'counterfeit', label: 'counterfeit money', from: 1920, to: 2019, income: 480, spiky: true, heat: 2.6, hosts: ['storefront', 'warehouse'], street: 0, blurb: 'Twenties printed in a basement. The Secret Service takes it personally.' },
};

export const RACKET_KEYS = Object.keys(RACKETS) as RacketKind[];
export const racketLive = (k: RacketKind, year: number) => year >= RACKETS[k].from && liveIn(RACKETS[k].to, year);

export interface VenueKindDef { key: VenueKind; label: string; front: boolean; from?: number; to?: number; washes: number }
/** washes: dollars a month the business can pass through its books at tier 1 */
export const VENUE_KINDS: Record<VenueKind, VenueKindDef> = {
  social_club: { key: 'social_club', label: 'social club', front: false, washes: 0 },
  bar: { key: 'bar', label: 'bar', front: true, washes: 500 },
  candy_store: { key: 'candy_store', label: 'candy store', front: true, washes: 250 },
  bakery: { key: 'bakery', label: 'bakery', front: true, washes: 450 },
  pier: { key: 'pier', label: 'pier', front: false, washes: 0 },
  warehouse: { key: 'warehouse', label: 'warehouse', front: false, washes: 200 },
  garage: { key: 'garage', label: 'garage', front: true, washes: 450 },
  restaurant: { key: 'restaurant', label: 'restaurant', front: true, washes: 800 },
  nightclub: { key: 'nightclub', label: 'nightclub', front: true, washes: 1100 },
  laundromat: { key: 'laundromat', label: 'laundromat', front: true, from: 1948, washes: 700 },
  union_hall: { key: 'union_hall', label: 'union hall', front: false, washes: 300 },
  yard: { key: 'yard', label: 'yard', front: true, washes: 900 },
  storefront: { key: 'storefront', label: 'storefront', front: true, washes: 350 },
  track: { key: 'track', label: 'racetrack', front: true, washes: 1500 },
};

const SAINTS = ['St. Rocco', 'San Gennaro', 'St. Lucy', 'Our Lady of Mercy', 'St. Anthony', 'St. Brendan', 'St. Patrick', 'Columbus', 'Garibaldi', 'Ravenna', 'Palermo', 'Hibernian',
  'St. Cecilia', 'St. Vincent', 'St. Jude', 'St. Agnes', 'St. Finbar', 'St. Columba', 'San Rocco', 'St. Joseph', 'St. Bridget', 'St. Dominic', 'Our Lady of Sorrows', 'Calabria', 'Sicilia', 'Naples', 'Tipperary', 'Shannon', 'Kerry', 'Avellino', 'Bari', 'Lucca', 'Dunmore', 'Galway', 'Emerald', 'Liberty', 'Tammany'];
const CLUBS = ['Social Club', 'Athletic Association', 'Mutual Aid Society', 'Benevolent Society', 'Pleasure Club', 'Democratic Club', 'Fraternal Order', 'Sporting Club', 'Beneficial League', 'Working Men\'s Club', 'Gentlemen\'s Club', 'Cooperative'];
const BARS = ['the Shamrock', 'the Anchor', 'the Harp and Crown', 'the Blue Door', 'the Gaslight', 'the Copper Kettle', 'the Rail', 'the Lamplighter', 'the Starboard', 'the Old Tom', 'the Brass Rail', 'the Hob and Nail',
  'the Dog and Pail', 'the Cooper\'s Arms', 'the Three Bells', 'the Wren', 'the Nag\'s Head', 'the Pewter Mug', 'the Salt Barrel', 'the Black Anchor', 'the Crooked Mile', 'the Tin Whistle', 'the Foxglove', 'the Short Pour', 'the Half Moon', 'the Rusty Nail', 'the Sailor\'s Rest', 'the Cask and Crown', 'the Green Lantern', 'the Drover', 'the Bell and Hammer', 'the Wheelwright', 'the Last Round', 'the Mariner', 'the Thistle', 'the Gilded Cage', 'the Bent Elbow', 'the Pig and Whistle'];
const CLUBS_NIGHT = ['the Silver Slipper', 'the Blue Lantern', 'the Velvet Room', 'the Crescent', 'the Paradise', 'the Club Marigold', 'the Black Swan', 'the Harbour Lights', 'the Midnight Sun', 'the Starlight Roof',
  'the Cotton Room', 'the Orchid', 'the Moonglow', 'the Copacabana Rooms', 'the Ruby Door', 'the Jade Terrace', 'the Gold Coast', 'the Satin Hour', 'the Rose Cage', 'the Ivory Room', 'the Blue Parrot', 'the Moulin Gris', 'the Cobalt', 'the Carousel', 'the Silver Fox', 'the Nine Lamps', 'the Stardust Room', 'the Lido', 'the Palm Court', 'the Green Door'];
const SURN = ['Mancuso', 'Fiorello', 'Brady', 'Kaplan', 'Duffy', 'Greco', 'Rosen', 'Lombardi', 'Healy', 'Moskowitz', 'Ruggeri', 'Gallucci', 'Keane', 'Weiss', 'Amato', 'Byrne', 'Lucarelli', 'Feld', 'Doyle', 'Sorrento',
  'Abruzzi', 'Barone', 'Cassidy', 'DeLuca', 'Egan', 'Finnegan', 'Galvin', 'Horowitz', 'Iacono', 'Jablonski', 'Kowalski', 'Lanza', 'Maguire', 'Napoli', 'O\'Dea', 'Pagano', 'Quill', 'Rinaldi', 'Silverman', 'Tagliaferro', 'Ungar', 'Vitale', 'Walsh', 'Zito', 'Costa', 'Dwyer', 'Esposito', 'Fahey', 'Goldfarb', 'Hanrahan', 'Ingram', 'Joyce', 'Klein', 'Lyons', 'Moretti', 'Nolan', 'Orsini', 'Pasternak', 'Quinn', 'Reilly', 'Spada', 'Torres', 'Valenti', 'Wong', 'Yarrow', 'Zeller'];

export function venueName(kind: VenueKind, pick: <T>(a: T[]) => T, n: () => number, street: string): string {
  switch (kind) {
    case 'social_club': { const saint = pick(SAINTS); return saint.startsWith('Our Lady') ? `${saint} ${pick(CLUBS)}` : `the ${saint} ${pick(CLUBS)}`; }
    case 'bar': return pick(BARS);
    case 'candy_store': return `${pick(SURN)}'s candy store`;
    case 'bakery': return `${pick(SURN)}'s bakery`;
    case 'pier': return `Pier ${n()}`;
    case 'warehouse': return `the ${pick(SURN)} warehouse`;
    case 'garage': return `${pick(SURN)} Garage`;
    case 'restaurant': return pick([`${pick(SURN)}'s`, `the ${pick(['Villa', 'Trattoria', 'Grill', 'Chop House', 'Oyster Bar'])} ${pick(SURN)}`]);
    case 'nightclub': return pick(CLUBS_NIGHT);
    case 'laundromat': return `${pick(SURN)} Wash and Dry`;
    case 'union_hall': return `the Local ${n()} hall`;
    case 'yard': return `${pick(SURN)} & Sons ${pick(['Carting', 'Concrete', 'Trucking', 'Salvage'])}`;
    case 'storefront': return `a storefront on ${street}`;
    case 'track': return 'the Gardens racetrack';
  }
}
