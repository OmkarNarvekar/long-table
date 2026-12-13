// The seats of power, kept as data: offices, who tends to hold them in each era, what an envelope costs.
import type { Heritage, Institution, PrisonKey, SeatKind } from '../types';

export interface SeatDef {
  kind: SeatKind;
  inst: Institution;
  weight: number;           // how much it matters
  pay: number;              // a monthly envelope, in 1920 dollars
  opens?: number;
  elected?: boolean;
  role: string;             // occupation of a holder
  age: [number, number];
  crookedness: number;      // how easily the office is bought, before the person
  label: string;            // short name for lists
}

export const SEAT_DEFS: Record<SeatKind, SeatDef> = {
  commissioner: { kind: 'commissioner', inst: 'police', weight: 8, pay: 700, role: 'official', age: [48, 64], crookedness: 0.9, label: 'Commissioner' },
  captain: { kind: 'captain', inst: 'police', weight: 3, pay: 150, role: 'captain', age: [40, 58], crookedness: 1.2, label: 'Precinct captain' },
  vice: { kind: 'vice', inst: 'police', weight: 4, pay: 300, role: 'captain', age: [40, 58], crookedness: 1.2, label: 'Vice squad' },
  detectives: { kind: 'detectives', inst: 'police', weight: 5, pay: 380, role: 'detective', age: [44, 60], crookedness: 1, label: 'Chief of Detectives' },
  da: { kind: 'da', inst: 'courts', weight: 8, pay: 900, elected: true, role: 'prosecutor', age: [38, 58], crookedness: 0.7, label: 'District Attorney' },
  judge: { kind: 'judge', inst: 'courts', weight: 5, pay: 450, role: 'judge', age: [46, 70], crookedness: 0.8, label: 'Judge' },
  clerk: { kind: 'clerk', inst: 'courts', weight: 3, pay: 140, role: 'clerk', age: [36, 62], crookedness: 1.2, label: 'Grand jury clerk' },
  mayor: { kind: 'mayor', inst: 'cityhall', weight: 9, pay: 1400, elected: true, role: 'politician', age: [42, 66], crookedness: 0.8, label: 'Mayor' },
  council: { kind: 'council', inst: 'cityhall', weight: 4, pay: 380, role: 'politician', age: [40, 66], crookedness: 1.1, label: 'Council president' },
  ward: { kind: 'ward', inst: 'cityhall', weight: 3, pay: 240, role: 'wardheeler', age: [38, 66], crookedness: 1.4, label: 'Ward boss' },
  union: { kind: 'union', inst: 'unions', weight: 4, pay: 260, elected: true, role: 'unionman', age: [36, 62], crookedness: 1.3, label: 'Union local' },
  editor: { kind: 'editor', inst: 'press', weight: 4, pay: 380, role: 'editor', age: [40, 64], crookedness: 0.8, label: 'Editor' },
  columnist: { kind: 'columnist', inst: 'press', weight: 3, pay: 200, role: 'reporter', age: [30, 60], crookedness: 1.1, label: 'Columnist' },
  bishop: { kind: 'bishop', inst: 'church', weight: 4, pay: 300, role: 'bishop', age: [55, 74], crookedness: 0.6, label: 'Bishop' },
  priest: { kind: 'priest', inst: 'church', weight: 2, pay: 60, role: 'priest', age: [34, 70], crookedness: 1, label: 'Parish priest' },
  warden: { kind: 'warden', inst: 'prison', weight: 4, pay: 300, role: 'warden', age: [42, 62], crookedness: 1, label: 'Warden' },
  guards: { kind: 'guards', inst: 'prison', weight: 2, pay: 120, role: 'guard', age: [36, 58], crookedness: 1.3, label: 'Captain of the guard' },
  parole: { kind: 'parole', inst: 'prison', weight: 4, pay: 340, role: 'official', age: [45, 68], crookedness: 1, label: 'Parole board' },
  governor: { kind: 'governor', inst: 'federal', weight: 7, pay: 1500, elected: true, role: 'politician', age: [45, 68], crookedness: 0.5, label: 'Governor' },
  usattorney: { kind: 'usattorney', inst: 'federal', weight: 6, pay: 2000, role: 'prosecutor', age: [36, 56], crookedness: 0.25, label: 'U.S. Attorney' },
  tax: { kind: 'tax', inst: 'federal', weight: 4, pay: 600, role: 'agent', age: [36, 56], crookedness: 0.4, label: 'Treasury agents' },
  narcotics: { kind: 'narcotics', inst: 'federal', weight: 4, pay: 500, opens: 1930, role: 'agent', age: [36, 56], crookedness: 0.6, label: 'Narcotics bureau' },
  fbi: { kind: 'fbi', inst: 'federal', weight: 7, pay: 3000, opens: 1935, role: 'agent', age: [38, 56], crookedness: 0.12, label: 'The Bureau' },
};

export const INSTITUTIONS: { key: Institution; label: string; blurb: string }[] = [
  { key: 'police', label: 'Police', blurb: 'Raid warnings, quiet precincts, evidence that goes missing.' },
  { key: 'courts', label: 'Courts', blurb: 'Which cases are charged, bail, sentences, sealed records.' },
  { key: 'cityhall', label: 'City Hall', blurb: 'Permits, licences, contracts and patronage jobs for your men.' },
  { key: 'unions', label: 'Unions', blurb: 'Contracts, strikes as a weapon, pension funds.' },
  { key: 'press', label: 'Press', blurb: 'The story of a killing, the public\'s temper, a prosecutor\'s name.' },
  { key: 'church', label: 'Church', blurb: 'Street sentiment, gossip that comes near the confessional, sanctuary.' },
  { key: 'prison', label: 'Prison', blurb: 'Your men\'s safety inside, early release, messages through the walls.' },
  { key: 'federal', label: 'State and federal', blurb: 'Pardons, and the agencies that come later and cannot be bought.' },
];

export const UNIONS: { key: string; name: string; rackets: string[]; opens?: number; heritage: Heritage[] }[] = [
  { key: 'longshore', name: "Longshoremen's Local 791", rackets: ['docks', 'hijacking'], heritage: ['irish', 'italian'] },
  { key: 'drivers', name: "Drivers and Helpers, Local 202", rackets: ['hijacking', 'carting'], heritage: ['irish', 'jewish'] },
  { key: 'building', name: 'Hod Carriers and Building Laborers, Local 30', rackets: ['construction'], heritage: ['italian', 'irish'] },
  { key: 'hotels', name: 'Hotel and Restaurant Workers, Local 6', rackets: ['labour', 'gambling'], heritage: ['jewish', 'italian'] },
  { key: 'carters', name: "Private Carters' Association", rackets: ['carting'], opens: 1930, heritage: ['italian'] },
];

export const PAPERS: { key: string; name: string; kind: 'broadsheet' | 'tabloid' }[] = [
  { key: 'ledger', name: 'the New Harrow Ledger', kind: 'broadsheet' },
  { key: 'clarion', name: 'the Evening Clarion', kind: 'tabloid' },
  { key: 'bulletin', name: 'the Daily Bulletin', kind: 'tabloid' },
];

export const COURTS: { key: string; title: string; weight: number }[] = [
  { key: 'sessions', title: 'Judge of the Court of General Sessions', weight: 5 },
  { key: 'supreme', title: 'Justice of the State Supreme Court', weight: 5 },
  { key: 'night', title: 'Magistrate of the Night Court', weight: 2 },
];

export const PARISHES: Record<string, string> = {
  'Battery Isle': "St. Anthony's",
  Kingsferry: "St. Brigid's",
  Ashgrove: "St. Lucy's",
  Northmoor: "St. Columba's",
  'Sorrel Island': 'Our Lady of the Harbour',
};

export const PRISONS: { key: PrisonKey; name: string; opens: number; rooms: string[] }[] = [
  { key: 'halloran', name: 'the Halloran Island city jail', opens: 1900, rooms: ['the pens', 'the dayroom', 'the mess', 'the infirmary', 'the visiting room'] },
  { key: 'coldwater', name: 'Coldwater State Penitentiary', opens: 1900, rooms: ['the cell blocks', 'the yard', 'the mess hall', 'the laundry', 'the kitchen', 'the chapel', 'the infirmary', 'the visiting room', 'the hole'] },
  { key: 'federal', name: 'the federal penitentiary at Marlow Creek', opens: 1970, rooms: ['the units', 'the yard', 'the dining hall', 'the factory', 'the law library', 'the visiting room', 'the SHU'] },
];

/** Who tends to sit in a seat, by era: the Irish ran the police and City Hall for decades, and it changed slowly. */
export function holderHeritage(kind: SeatKind, year: number, pick: (w: [Heritage, number][]) => Heritage, local?: Heritage[]): Heritage {
  const late = year >= 1960, mid = year >= 1940;
  switch (kind) {
    case 'commissioner': case 'captain': case 'vice': case 'detectives': case 'guards':
      return pick(late ? [['irish', 4], ['italian', 3], ['anglo', 2], ['jewish', 1], ['black', 1], ['puertorican', 0.5]] : mid ? [['irish', 6], ['italian', 2], ['anglo', 2], ['jewish', 1]] : [['irish', 8], ['anglo', 2], ['italian', 1], ['jewish', 0.5]]);
    case 'da': case 'judge': case 'clerk': case 'usattorney':
      return pick(late ? [['anglo', 3], ['jewish', 3], ['irish', 2], ['italian', 2], ['black', 0.6]] : [['anglo', 4], ['irish', 3], ['jewish', 2], ['italian', 0.6]]);
    case 'mayor': case 'council': case 'governor':
      return pick(late ? [['irish', 2], ['italian', 3], ['jewish', 2], ['anglo', 3], ['black', 0.6]] : mid ? [['irish', 4], ['italian', 2], ['jewish', 1], ['anglo', 3]] : [['irish', 6], ['anglo', 3], ['jewish', 1]]);
    case 'ward': case 'priest': case 'union':
      if (local && local.length) return pick(local.map((h) => [h, 1] as [Heritage, number]));
      return pick([['irish', 3], ['italian', 2], ['jewish', 1]]);
    case 'bishop': return pick(late ? [['irish', 3], ['italian', 2]] : [['irish', 6], ['italian', 1]]);
    case 'editor': case 'columnist': return pick([['anglo', 3], ['jewish', 3], ['irish', 2], ['italian', 0.7]]);
    default: return pick([['anglo', 5], ['irish', 2], ['jewish', 1], ['italian', late ? 1 : 0.3]]);
  }
}

/** How often an office gets an honest man or a crooked one, by era. */
export function integrityOdds(year: number): { honest: number; crooked: number } {
  if (year < 1946) return { honest: 0.2, crooked: 0.45 };
  if (year < 1970) return { honest: 0.28, crooked: 0.35 };
  if (year < 1990) return { honest: 0.38, crooked: 0.25 };
  return { honest: 0.45, crooked: 0.18 };
}
