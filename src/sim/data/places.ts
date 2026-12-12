import type { Heritage } from '../types';

export const BOROUGHS = ['Battery Isle', 'Kingsferry', 'Northmoor', 'Ashgrove', 'Sorrel Island'] as const;

export interface HoodDef { name: string; borough: string; heritage: Heritage[]; wealth: number; streets: string[] }

export const HOODS: HoodDef[] = [
  { name: 'Mulberry Wards', borough: 'Battery Isle', heritage: ['italian'], wealth: 2, streets: ['Pell Row', 'Cask Street', 'Orchard Lane'] },
  { name: 'The Rookery', borough: 'Battery Isle', heritage: ['irish'], wealth: 1, streets: ['Tallow Street', 'Bayard Alley', 'Crosby Row'] },
  { name: 'Hester Flats', borough: 'Battery Isle', heritage: ['jewish'], wealth: 2, streets: ['Ludlow Way', 'Essex Market', 'Rivington Steps'] },
  { name: 'Exchange Hill', borough: 'Battery Isle', heritage: ['anglo'], wealth: 5, streets: ['Beaver Court', 'Stone Street', 'the Exchange steps'] },
  { name: 'Lantern Square', borough: 'Battery Isle', heritage: ['chinese'], wealth: 2, streets: ['Doyers Bend', 'Mott Passage'] },
  { name: 'Gannet Point', borough: 'Kingsferry', heritage: ['italian', 'irish'], wealth: 2, streets: ['Gannet Street', 'Columbia Wharf', 'Union Row'] },
  { name: 'Red Hook Basin', borough: 'Kingsferry', heritage: ['italian'], wealth: 1, streets: ['Van Brunt Road', 'Coffey Street', 'the grain terminal'] },
  { name: 'Larkspur Heights', borough: 'Kingsferry', heritage: ['anglo', 'irish'], wealth: 4, streets: ['Pierrepont Place', 'Hicks Terrace'] },
  { name: 'Navy Yard', borough: 'Kingsferry', heritage: ['irish'], wealth: 1, streets: ['Sands Street', 'the drydock gate', 'Flushing Row'] },
  { name: 'Calder Park', borough: 'Kingsferry', heritage: ['jewish', 'italian'], wealth: 2, streets: ['Pitkin Avenue', 'Saratoga Street'] },
  { name: 'Bensonhollow', borough: 'Kingsferry', heritage: ['italian'], wealth: 3, streets: ['Eighteenth Avenue', 'Bath Street', 'Cropsey Road'] },
  { name: 'Sugar Hill', borough: 'Northmoor', heritage: ['black'], wealth: 3, streets: ['Edgecombe Rise', 'St. Nicholas Terrace'] },
  { name: 'East Harlan', borough: 'Northmoor', heritage: ['italian', 'puertorican'], wealth: 1, streets: ['Pleasant Avenue', 'First Street Market', 'the river drive'] },
  { name: 'Mott Haven', borough: 'Northmoor', heritage: ['irish', 'puertorican'], wealth: 1, streets: ['Willis Row', 'Brook Avenue'] },
  { name: 'Grand Concourse', borough: 'Northmoor', heritage: ['jewish'], wealth: 3, streets: ['the Concourse', 'Fordham Road'] },
  { name: 'Belmont Arthur', borough: 'Northmoor', heritage: ['italian'], wealth: 2, streets: ['Arthur Avenue', 'Crescent Street'] },
  { name: 'Steinway Corners', borough: 'Ashgrove', heritage: ['russian', 'anglo'], wealth: 2, streets: ['Ditmars Road', 'Steinway Street'] },
  { name: 'Corona Flats', borough: 'Ashgrove', heritage: ['italian'], wealth: 2, streets: ['National Street', 'the ash dumps'] },
  { name: 'Ozone Gardens', borough: 'Ashgrove', heritage: ['italian', 'irish'], wealth: 2, streets: ['Rockaway Turnpike', 'the racetrack fence'] },
  { name: 'Airfield', borough: 'Ashgrove', heritage: ['irish', 'anglo'], wealth: 2, streets: ['the cargo road', 'Hangar Row'] },
  { name: 'Tottenville', borough: 'Sorrel Island', heritage: ['anglo', 'italian'], wealth: 3, streets: ['Amboy Road', 'the ferry slip'] },
  { name: 'Fresh Kills', borough: 'Sorrel Island', heritage: ['italian'], wealth: 1, streets: ['the landfill road', 'Arthur Kill Road'] },
  { name: 'Todt Hill', borough: 'Sorrel Island', heritage: ['italian', 'anglo'], wealth: 5, streets: ['Todt Hill Road', 'the ridge'] },
];

// Places where ordinary life happens, and so where violence arrives. Each carries its own preposition and moments.
export interface VenueDef { at: string; moments: string[]; from?: number }
export const VENUES: VenueDef[] = [
  { at: "in the barber's chair at a shop on {street}", moments: ['waiting for a shave', 'with a hot towel over his face', 'reading the racing results'] },
  { at: 'at a lunch counter on {street}', moments: ['between the soup and the meat', 'while his coffee was still too hot to drink', 'paying for a slice of pie'] },
  { at: "on the steps of St. Agatha's", moments: ['coming out of early Mass', 'after a christening, before the photographs', 'lighting a cigarette'] },
  { at: 'in his own kitchen', moments: ['in his undershirt', 'at supper', 'while the radio played'] },
  { at: 'outside the social club on {street}', moments: ['getting into his car', 'saying goodnight to the doorman', "with the day's envelopes in his coat"] },
  { at: 'in a parked car on {street}', moments: ['waiting for a friend who never came', 'with the engine running', 'tying his shoe'] },
  { at: 'in the back room of a bakery on {street}', moments: ["counting the day's envelopes", 'in the middle of a pinochle hand', 'eating bread still warm from the oven'] },
  { at: 'at the fish market on {street}', moments: ['at dawn, before the trucks', 'arguing over the price of eels'] },
  { at: 'at the bocce court behind {street}', moments: ['in the middle of a game he was winning', 'lining up a shot'] },
  { at: 'at the ferry slip', moments: ['waiting for the six-fifteen', 'buying a newspaper'] },
  { at: 'in a candy store on {street}', moments: ['buying cigarettes', 'on the telephone in the back'] },
  { at: 'in a tavern on {street}', moments: ['on his third drink', 'in the middle of a card game he was winning', 'paying his tab'] },
  { at: 'on the corner of {street}', moments: ['waiting for the light', 'buying chestnuts from a cart', 'talking to a boy who ran numbers'] },
  { at: 'on the pier at {street}', moments: ['at the shift change', 'watching a ship come in'] },
  { at: 'in a diner on {street}', moments: ['over a plate of eggs', 'paying for his coffee'] },
  { at: 'at a cab stand on {street}', moments: ['arguing with a driver', 'waiting for a cab in the rain'] },
  { at: 'in the church hall on {street}', moments: ['after a wedding, while the band packed up', 'at a bingo night'] },
  { at: 'at a christening party on {street}', moments: ['after the photographs', 'holding the baby'] },
  { at: "at a cousin's wake on {street}", moments: ['beside the coffin', 'in the kitchen with the men'] },
  { at: 'at the tollbooth on the river parkway', moments: ['reaching for change'], from: 1936 },
  { at: 'in a phone booth on {street}', moments: ['dialling his wife'], from: 1928 },
];

export const ROLES: Record<string, { label: string; crime: boolean; income: number }> = {
  runner: { label: 'numbers runner', crime: true, income: 30 },
  enforcer: { label: 'muscle', crime: true, income: 50 },
  earner: { label: 'earner', crime: true, income: 80 },
  bookmaker: { label: 'bookmaker', crime: true, income: 90 },
  fixer: { label: 'fixer', crime: true, income: 120 },
  boss: { label: 'boss', crime: true, income: 400 },
  homemaker: { label: 'keeps the house', crime: false, income: 0 },
  shopkeeper: { label: 'shopkeeper', crime: false, income: 40 },
  baker: { label: 'baker', crime: false, income: 35 },
  dockworker: { label: 'longshoreman', crime: false, income: 30 },
  patrolman: { label: 'patrolman', crime: false, income: 35 },
  detective: { label: 'detective', crime: false, income: 45 },
  reporter: { label: 'reporter', crime: false, income: 40 },
  priest: { label: 'parish priest', crime: false, income: 15 },
  lawyer: { label: 'lawyer', crime: false, income: 120 },
  wardheeler: { label: 'ward boss', crime: false, income: 90 },
  clerk: { label: 'clerk', crime: false, income: 30 },
  seamstress: { label: 'seamstress', crime: false, income: 20 },
  teacher: { label: 'schoolteacher', crime: false, income: 30 },
  student: { label: 'student', crime: false, income: 0 },
  child: { label: 'child', crime: false, income: 0 },
  retired: { label: 'retired', crime: false, income: 10 },
};
