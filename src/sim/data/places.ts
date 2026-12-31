import type { Heritage } from '../types';

export const BOROUGHS = ['Battery Isle', 'Kingsferry', 'Northmoor', 'Ashgrove', 'Sorrel Island'] as const;

export interface HoodDef {
  name: string; borough: string; heritage: Heritage[]; wealth: number; streets: string[];
  x: number; y: number;       // position on the city map (1000 by 720)
  pop: number;                // thousands
  docks?: boolean;            // piers and cargo
  night?: boolean;            // theatres, clubs, the late trade
  from?: number;              // the year it starts to matter (an airfield before there are planes is a field)
}

export const HOODS: HoodDef[] = [
  // ---- Battery Isle: the long island, money at the south tip and tenements behind it
  { name: 'Mulberry Wards', borough: 'Battery Isle', heritage: ['italian'], wealth: 2, x: 486, y: 545, pop: 90, streets: ['Pell Row', 'Cask Street', 'Orchard Lane'] },
  { name: 'The Rookery', borough: 'Battery Isle', heritage: ['irish'], wealth: 1, x: 508, y: 492, pop: 70, streets: ['Tallow Street', 'Bayard Alley', 'Crosby Row'] },
  { name: 'Hester Flats', borough: 'Battery Isle', heritage: ['jewish'], wealth: 2, x: 530, y: 530, pop: 110, streets: ['Ludlow Way', 'Essex Market', 'Rivington Steps'] },
  { name: 'Exchange Hill', borough: 'Battery Isle', heritage: ['anglo'], wealth: 5, x: 480, y: 607, pop: 30, streets: ['Beaver Court', 'Stone Street', 'the Exchange steps'] },
  { name: 'Lantern Square', borough: 'Battery Isle', heritage: ['chinese'], wealth: 2, x: 512, y: 576, pop: 40, streets: ['Doyers Bend', 'Mott Passage', 'Pell Yard'] },
  { name: 'Tallow Docks', borough: 'Battery Isle', heritage: ['irish', 'italian'], wealth: 2, x: 510, y: 438, pop: 60, docks: true, streets: ['West Pier Road', 'Gansevoort Market', 'the meat sheds'] },
  { name: 'Gaslight Row', borough: 'Battery Isle', heritage: ['anglo', 'jewish'], wealth: 4, x: 550, y: 425, pop: 50, night: true, streets: ['the Rialto', 'Seventh Parade', 'Longacre Lane'] },
  { name: 'Furnace Ward', borough: 'Battery Isle', heritage: ['irish'], wealth: 1, x: 536, y: 362, pop: 80, docks: true, streets: ['Tenth Avenue', 'the freight cut', 'Ninth Row'] },
  { name: 'Fifth Parade', borough: 'Battery Isle', heritage: ['anglo'], wealth: 5, x: 574, y: 340, pop: 45, streets: ['Fifth Parade', 'Madison Walk', 'the park wall'] },
  { name: 'Cathedral Bluff', borough: 'Battery Isle', heritage: ['anglo', 'irish'], wealth: 3, x: 578, y: 252, pop: 55, streets: ['Amsterdam Rise', 'Claremont Walk'] },
  { name: 'Fort Ashe', borough: 'Battery Isle', heritage: ['irish'], wealth: 2, x: 604, y: 150, pop: 40, streets: ['Dyckman Row', 'the fort road'] },
  // ---- Northmoor: the mainland, the Hill and the river markets
  { name: 'Sugar Hill', borough: 'Northmoor', heritage: ['black'], wealth: 3, x: 668, y: 108, pop: 60, streets: ['Edgecombe Rise', 'St. Nicholas Terrace', 'Convent Walk'] },
  { name: 'Bethel Heights', borough: 'Northmoor', heritage: ['black'], wealth: 2, x: 680, y: 150, pop: 120, night: true, streets: ['Lenox Parade', 'One Hundred Twenty-Fifth', 'the Strivers\' Row'] },
  { name: 'East Harlan', borough: 'Northmoor', heritage: ['italian', 'puertorican'], wealth: 1, x: 716, y: 180, pop: 90, streets: ['Pleasant Avenue', 'First Street Market', 'the river drive'] },
  { name: 'Mott Haven', borough: 'Northmoor', heritage: ['irish', 'puertorican'], wealth: 1, x: 760, y: 160, pop: 80, streets: ['Willis Row', 'Brook Avenue', 'Alexander Walk'] },
  { name: 'Grand Concourse', borough: 'Northmoor', heritage: ['jewish'], wealth: 3, x: 726, y: 96, pop: 90, streets: ['the Concourse', 'Fordham Road', 'Tremont Rise'] },
  { name: 'Belmont Arthur', borough: 'Northmoor', heritage: ['italian'], wealth: 2, x: 794, y: 106, pop: 50, streets: ['Arthur Avenue', 'Crescent Street', 'the market hall'] },
  { name: 'Hammer Point', borough: 'Northmoor', heritage: ['irish', 'black'], wealth: 1, x: 840, y: 160, pop: 30, docks: true, streets: ['the produce terminal', 'Lafayette Spur', 'Oak Point'] },
  { name: 'Pell\'s Neck', borough: 'Northmoor', heritage: ['irish', 'italian'], wealth: 3, x: 896, y: 104, pop: 35, streets: ['Shore Drive', 'the old fort lane'] },
  { name: 'Kestrel Ridge', borough: 'Northmoor', heritage: ['anglo', 'jewish'], wealth: 5, x: 770, y: 50, pop: 20, streets: ['Palisade Walk', 'the ridge road'] },
  // ---- Ashgrove: factories, ash heaps, the track and later the airfield
  { name: 'Long Reach City', borough: 'Ashgrove', heritage: ['irish', 'italian'], wealth: 1, x: 676, y: 300, pop: 45, docks: true, streets: ['Vernon Row', 'the rail yards', 'Borden Street'] },
  { name: 'Steinway Corners', borough: 'Ashgrove', heritage: ['russian', 'anglo'], wealth: 2, x: 716, y: 250, pop: 60, streets: ['Ditmars Road', 'Steinway Street', 'the piano works'] },
  { name: 'Airfield', borough: 'Ashgrove', heritage: ['irish', 'anglo'], wealth: 2, x: 776, y: 236, pop: 25, docks: true, from: 1939, streets: ['the cargo road', 'Hangar Row', 'the marine terminal'] },
  { name: 'Corona Flats', borough: 'Ashgrove', heritage: ['italian'], wealth: 2, x: 806, y: 292, pop: 55, streets: ['National Street', 'the ash dumps', 'Roosevelt Walk'] },
  { name: 'Fennel Meadow', borough: 'Ashgrove', heritage: ['chinese', 'anglo'], wealth: 3, x: 876, y: 252, pop: 50, streets: ['Main Street', 'Prince Street', 'the meadow road'] },
  { name: 'Forest Rise', borough: 'Ashgrove', heritage: ['anglo', 'jewish'], wealth: 4, x: 752, y: 346, pop: 40, streets: ['Austin Walk', 'Metropolitan Row'] },
  { name: 'Ozone Gardens', borough: 'Ashgrove', heritage: ['italian', 'irish'], wealth: 2, x: 842, y: 362, pop: 45, streets: ['Rockaway Turnpike', 'the racetrack fence', 'Liberty Row'] },
  { name: 'Linden Crossing', borough: 'Ashgrove', heritage: ['black', 'anglo'], wealth: 2, x: 924, y: 326, pop: 55, streets: ['Linden Boulevard', 'Merrick Road', 'the Crossing'] },
  // ---- Kingsferry: the piers, the parishes and the long avenues south to the sea
  { name: 'Navy Yard', borough: 'Kingsferry', heritage: ['irish'], wealth: 1, x: 626, y: 432, pop: 50, docks: true, streets: ['Sands Street', 'the drydock gate', 'Flushing Row'] },
  { name: 'Larkspur Heights', borough: 'Kingsferry', heritage: ['anglo', 'irish'], wealth: 4, x: 592, y: 478, pop: 35, streets: ['Pierrepont Place', 'Hicks Terrace', 'the Promenade'] },
  { name: 'Gannet Point', borough: 'Kingsferry', heritage: ['italian', 'irish'], wealth: 2, x: 590, y: 530, pop: 60, docks: true, streets: ['Gannet Street', 'Columbia Wharf', 'Union Row'] },
  { name: 'Red Hook Basin', borough: 'Kingsferry', heritage: ['italian'], wealth: 1, x: 604, y: 590, pop: 45, docks: true, streets: ['Van Brunt Road', 'Coffey Street', 'the grain terminal'] },
  { name: 'Bedford Rise', borough: 'Kingsferry', heritage: ['black', 'jewish'], wealth: 2, x: 694, y: 452, pop: 90, streets: ['Fulton Row', 'Nostrand Walk', 'Halsey Street'] },
  { name: 'Calder Park', borough: 'Kingsferry', heritage: ['jewish', 'italian'], wealth: 2, x: 790, y: 462, pop: 85, streets: ['Pitkin Avenue', 'Saratoga Street', 'Livonia Row'] },
  { name: 'Bensonhollow', borough: 'Kingsferry', heritage: ['italian'], wealth: 3, x: 664, y: 598, pop: 70, streets: ['Eighteenth Avenue', 'Bath Street', 'Cropsey Road'] },
  { name: 'Shellbank Bay', borough: 'Kingsferry', heritage: ['italian', 'jewish'], wealth: 3, x: 788, y: 598, pop: 40, docks: true, streets: ['Emmons Walk', 'the fishing piers', 'Ocean Row'] },
  { name: 'Gull Strand', borough: 'Kingsferry', heritage: ['italian', 'jewish'], wealth: 2, x: 718, y: 648, pop: 35, night: true, streets: ['Surf Avenue', 'the boardwalk', 'Stillwell Row'] },
  { name: 'Rushmeadow', borough: 'Kingsferry', heritage: ['italian'], wealth: 2, x: 862, y: 520, pop: 35, streets: ['Rockaway Parkway', 'the marsh road'] },
  // ---- Sorrel Island: the ferry, the hill, the dumps and the far shore
  { name: 'Ferry Landing', borough: 'Sorrel Island', heritage: ['irish', 'anglo'], wealth: 2, x: 398, y: 522, pop: 30, docks: true, streets: ['Bay Street', 'the ferry slip', 'Richmond Terrace'] },
  { name: 'Todt Hill', borough: 'Sorrel Island', heritage: ['italian', 'anglo'], wealth: 5, x: 338, y: 562, pop: 15, streets: ['Todt Hill Road', 'the ridge', 'Flagg Place'] },
  { name: 'Fresh Kills', borough: 'Sorrel Island', heritage: ['italian'], wealth: 1, x: 268, y: 604, pop: 20, streets: ['the landfill road', 'Arthur Kill Road', 'Travis Lane'] },
  { name: 'Tottenville', borough: 'Sorrel Island', heritage: ['anglo', 'italian'], wealth: 3, x: 300, y: 660, pop: 20, streets: ['Amboy Road', 'Hylan Walk', 'the oyster docks'] },
];

/** The coastlines, drawn as polygons on the same 1000 by 720 plane. */
export const BOROUGH_SHAPES: Record<string, [number, number][]> = {
  'Battery Isle': [[446, 612], [452, 575], [462, 535], [474, 495], [487, 455], [500, 415], [513, 375], [526, 335], [538, 295], [550, 255], [562, 215], [573, 175], [584, 138], [596, 104], [608, 80], [622, 74], [636, 98], [632, 130], [626, 165], [618, 200], [610, 240], [600, 280], [592, 320], [584, 360], [576, 400], [568, 440], [560, 480], [550, 520], [538, 560], [522, 596], [500, 622], [474, 632], [455, 628]],
  Northmoor: [[644, 98], [654, 70], [682, 46], [732, 30], [792, 22], [852, 24], [906, 36], [942, 62], [950, 100], [932, 136], [900, 162], [862, 180], [816, 192], [770, 200], [726, 202], [690, 194], [662, 178], [648, 152], [642, 124]],
  Ashgrove: [[650, 262], [672, 230], [712, 216], [760, 212], [812, 206], [866, 204], [918, 214], [960, 240], [982, 282], [984, 330], [968, 372], [930, 396], [880, 404], [826, 402], [776, 396], [730, 388], [690, 374], [662, 352], [646, 320], [642, 290]],
  Kingsferry: [[580, 447], [596, 420], [640, 404], [690, 400], [740, 412], [790, 422], [840, 428], [888, 442], [912, 478], [908, 526], [884, 574], [840, 614], [786, 648], [728, 670], [670, 674], [620, 662], [584, 636], [568, 598], [561, 550], [569, 500]],
  'Sorrel Island': [[214, 574], [240, 532], [284, 500], [338, 486], [392, 494], [426, 522], [436, 566], [424, 612], [392, 654], [344, 684], [286, 694], [236, 676], [206, 640], [200, 606]],
};
/** Land that is not the city: the far shore across the river. */
export const MAINLAND: [number, number][] = [[0, 0], [372, 0], [390, 80], [404, 180], [410, 280], [398, 370], [364, 430], [304, 458], [224, 484], [150, 522], [60, 562], [0, 584]];

// Places where ordinary life happens, and so where violence arrives. Each carries its own preposition and moments.
export interface VenueDef { at: string; moments: string[]; from?: number }
export const VENUES: VenueDef[] = [
  { at: "in the barber's chair at a shop on {street}", moments: ['waiting for a shave', 'with a hot towel over his face and a cigar going', 'reading the racing results aloud to the room'] },
  { at: 'at a lunch counter on {street}', moments: ['between the soup and the meat', 'while his coffee was still too hot to drink', 'paying for a slice of pie and arguing about the nickel'] },
  { at: "on the steps of St. Agatha's", moments: ['coming out of early Mass', 'after a christening, before the photographs', 'lighting a cigarette off a candle'] },
  { at: 'in the kitchen at home', moments: ['in his undershirt', 'at supper, with the napkin still tucked in', 'while the radio played a polka'] },
  { at: 'outside the social club on {street}', moments: ['getting into his car', 'saying goodnight to the doorman', "with the day's envelopes in his coat"] },
  { at: 'in a parked car on {street}', moments: ['waiting for a friend who never came', 'with the engine running and the heater on', 'tying his shoe'] },
  { at: 'in the back room of a bakery on {street}', moments: ["counting the day's envelopes", 'in the middle of a pinochle hand', 'eating bread still warm from the oven'] },
  { at: 'at the fish market on {street}', moments: ['at dawn, before the trucks', 'arguing over the price of eels, as every man should'] },
  { at: 'at the bocce court behind {street}', moments: ['in the middle of a game he was winning', 'lining up a shot, tongue between his teeth'] },
  { at: 'at the ferry slip', moments: ['waiting for the six-fifteen, complaining about the six-fifteen', 'buying a newspaper he would not read'] },
  { at: 'in a candy store on {street}', moments: ['buying cigarettes and a lemon ice', 'on the telephone in the back, lying to his wife'] },
  { at: 'in a tavern on {street}', moments: ['on his third drink, telling the one about the priest', 'in the middle of a card game he was winning', 'paying his tab, short, again'] },
  { at: 'on the corner of {street}', moments: ['waiting for the light', 'buying chestnuts from a cart, burning his fingers', 'talking to a boy who ran numbers'] },
  { at: 'on the pier at {street}', moments: ['at the shift change', 'watching a ship come in'] },
  { at: 'in a diner on {street}', moments: ['over a plate of eggs, sunny side up', 'paying for his coffee and a slice of lemon meringue'] },
  { at: 'at a cab stand on {street}', moments: ['arguing with a driver about the route', 'waiting for a cab in the rain with a newspaper on his head'] },
  { at: 'in the church hall on {street}', moments: ['after a wedding, while the band packed up', 'at a bingo night, one number from a ham'] },
  { at: 'at a christening party on {street}', moments: ['after the photographs', 'holding somebody else\'s baby like a football'] },
  { at: "at a cousin's wake on {street}", moments: ['beside the coffin', 'in the kitchen with the men, eating the good ham'] },
  { at: 'at the tollbooth on the river parkway', moments: ['fishing in his pocket for change'], from: 1936 },
  { at: 'in a phone booth on {street}', moments: ['dialling his wife and rehearsing the lie'], from: 1928 },
];

/** `does` is what the helper says when somebody points at the trade. */
export const ROLES: Record<string, { label: string; crime: boolean; income: number; does?: string }> = {
  runner: { label: 'numbers runner', crime: true, income: 30, does: 'Carries bets on a three-figure number from the shops to the bank, and the winnings back. It is where most of them start.' },
  enforcer: { label: 'muscle', crime: true, income: 50, does: 'Stands behind whoever is talking, and is sent when talking has been tried.' },
  earner: { label: 'earner', crime: true, income: 80, does: 'Finds money where nobody else looked, and brings a share of it upstairs.' },
  bookmaker: { label: 'bookmaker', crime: true, income: 90, does: 'Takes bets on horses and ball games, and is seldom the one who loses.' },
  fixer: { label: 'fixer', crime: true, income: 120, does: 'Knows who to see about a permit, a summons or a jury.' },
  collector: { label: 'collector', crime: true, income: 50, does: 'Goes round for the envelopes and the loans, on the same day every week.' },
  burglar: { label: 'burglar', crime: true, income: 60, does: 'Goes in when nobody is home, or when they are asleep.' },
  hijacker: { label: 'hijacker', crime: true, income: 70, does: 'Takes a truck and what is in it, usually with its driver standing by the road.' },
  boss: { label: 'boss', crime: true, income: 400 },
  homemaker: { label: 'keeps the house', crime: false, income: 0 },
  shopkeeper: { label: 'shopkeeper', crime: false, income: 40, does: 'Keeps a shop, and is visited about it.' },
  baker: { label: 'baker', crime: false, income: 35, does: 'Up at three. Everybody\'s friend by seven.' },
  dockworker: { label: 'longshoreman', crime: false, income: 30, does: 'Loads and unloads ships. There are most of them near the piers, and fewer every year once the containers come.' },
  laborer: { label: 'labourer', crime: false, income: 25, does: 'Digs, carries and pulls down, by the day.' },
  factory: { label: 'factory hand', crime: false, income: 28, does: 'Works a machine by the shift. The city is full of them until the factories leave.' },
  teamster: { label: 'teamster', crime: false, income: 35, does: 'Drives a truck, and knows what is in it and when it leaves.' },
  driver: { label: 'cab driver', crime: false, income: 32, does: 'Drives a cab, and hears what is said in the back.' },
  mechanic: { label: 'mechanic', crime: false, income: 36, does: 'Mends cars and engines, and does not always ask whose they are.' },
  carpenter: { label: 'carpenter', crime: false, income: 36, does: 'Builds and mends in wood. On a big site it is union work.' },
  bricklayer: { label: 'bricklayer', crime: false, income: 36, does: 'Lays brick, when there is something going up.' },
  butcher: { label: 'butcher', crime: false, income: 38, does: 'Keeps a meat counter, and good knives.' },
  grocer: { label: 'grocer', crime: false, income: 38, does: 'Keeps a grocery, and half the street on credit.' },
  tailor: { label: 'tailor', crime: false, income: 32, does: 'Makes and mends suits. Most of the trade goes when suits come ready made.' },
  barber: { label: 'barber', crime: false, income: 32, does: 'Cuts hair and shaves, and hears everything twice.' },
  hairdresser: { label: 'hairdresser', crime: false, income: 26, does: 'Does hair, and knows the street\'s business by Friday.' },
  waiter: { label: 'waiter', crime: false, income: 24, does: 'Waits on tables. People forget that a waiter can hear.' },
  waitress: { label: 'waitress', crime: false, income: 22, does: 'Waits on tables. People forget that a waitress can hear.' },
  cook: { label: 'cook', crime: false, income: 28, does: 'Cooks in somebody else\'s kitchen, or runs a small one.' },
  doorman: { label: 'doorman', crime: false, income: 28, does: 'Minds the door of a building, and knows who came home and when.' },
  watchman: { label: 'night watchman', crime: false, income: 26, does: 'Sits up all night with somebody else\'s property.' },
  undertaker: { label: 'undertaker', crime: false, income: 60, does: 'Buries the neighbourhood, and asks the family nothing.' },
  nurse: { label: 'nurse', crime: false, income: 30, does: 'Works on the wards, by day or by night.' },
  maid: { label: 'maid', crime: false, income: 18, does: 'Cleans other people\'s houses, and sees what is in them.' },
  operator: { label: 'telephone operator', crime: false, income: 26, does: 'Puts calls through by hand. The work is gone once the exchange does it by itself.' },
  patrolman: { label: 'patrolman', crime: false, income: 35, does: 'Walks a beat, on a wage that does not go far.' },
  sergeant: { label: 'police sergeant', crime: false, income: 45 },
  detective: { label: 'detective', crime: false, income: 45 },
  reporter: { label: 'reporter', crime: false, income: 40 },
  priest: { label: 'parish priest', crime: false, income: 15 },
  lawyer: { label: 'lawyer', crime: false, income: 120 },
  wardheeler: { label: 'ward boss', crime: false, income: 90, does: 'Gets the votes out, and is owed for it.' },
  clerk: { label: 'clerk', crime: false, income: 30, does: 'Keeps somebody\'s papers in order, in an office or behind a window.' },
  seamstress: { label: 'seamstress', crime: false, income: 20, does: 'Sews by the piece, at home or in a loft.' },
  teacher: { label: 'schoolteacher', crime: false, income: 30, does: 'Teaches school, and has had half the neighbourhood in the front row.' },
  student: { label: 'student', crime: false, income: 0 },
  child: { label: 'child', crime: false, income: 0 },
  retired: { label: 'retired', crime: false, income: 10, does: 'Has stopped work, and has time to remember things.' },
  captain: { label: 'police captain', crime: false, income: 70 },
  official: { label: 'public official', crime: false, income: 110 },
  judge: { label: 'judge', crime: false, income: 150 },
  prosecutor: { label: 'prosecutor', crime: false, income: 120 },
  politician: { label: 'politician', crime: false, income: 140 },
  unionman: { label: 'union official', crime: false, income: 90, does: 'Runs a local: who works, who does not, and where the dues go.' },
  editor: { label: 'newspaperman', crime: false, income: 90 },
  warden: { label: 'prison official', crime: false, income: 70 },
  guard: { label: 'prison guard', crime: false, income: 35 },
  agent: { label: 'federal agent', crime: false, income: 80 },
  bishop: { label: 'bishop', crime: false, income: 40 },
  bondsman: { label: 'bail bondsman', crime: false, income: 110, does: 'Puts up bail, for a tenth of it that he keeps.' },
  landlord: { label: 'landlord', crime: false, income: 120, does: 'Owns the building, and comes on the first of the month.' },
  idle: { label: 'out of work', crime: false, income: 0, does: 'Has no work just now. Somebody out of work listens to offers.' },
};
