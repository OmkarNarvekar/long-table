// The kinds of place there are in the city, what each can pass through its books, and how a new one gets its name. What is run out of
// them is in rackets/.
import type { VenueKind } from '../types';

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
