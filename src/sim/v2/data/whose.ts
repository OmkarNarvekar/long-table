// Whose money it is. Every piece of work takes something from somebody, and this says from whom: which kinds of work rob a firm that
// nobody will cry for, which rob other crooks, which rob one man, and which rob nobody at all. heard.ts reads it.
import type { SkillKey } from '../../types';

export type Whose = 'own' | 'small' | 'firm' | 'crooks' | 'coming' | 'nobody';
/** The answers as the page says them. `short` is the chip on a card, `line` is what it means for you. */
export const WHOSE: Record<Whose, { short: string; line: string; tip: string }> = {
  own: { short: 'Your own people\'s', line: 'You know the door, and nobody there will call the police.', tip: 'Somebody who lives where you live. It\'s easy, and they may find out. A street that\'s robbed by its own stops hiding you, and stops telling you things.' },
  small: { short: 'A stranger\'s', line: 'It\'s one shop, or one house, and it isn\'t on your street.', tip: 'Somebody small in another neighbourhood. Nobody at home will hear about it. They\'ll feel it, though, and so will whoever they pay to stop this sort of thing.' },
  firm: { short: 'Nobody you know', line: 'They\'ll miss it on a sheet of paper.', tip: 'A bank, a railway, a shipping line. It\'s the best money and nobody at home minds. It gets into the papers, though, and there\'s an insurance man whose whole job it is.' },
  crooks: { short: 'Other crooks\'', line: 'They can\'t call the police.', tip: 'They come themselves. The police hardly notice, and every crew in the city hears about it.' },
  coming: { short: 'Has it coming', line: 'There are people who\'d hold the ladder.', tip: 'Somebody that the whole street can\'t stand. People will thank you for it, and nobody will have seen anything. That sort pays for friends, though, and one of them may come looking.' },
  nobody: { short: 'Nobody is robbed', line: 'Somebody wants something, and pays for it.', tip: 'A favour, a service, or a game that people walk into by themselves. It makes little noise, and it makes friends.' },
};
/** What sort of firm it is, when it is one, by the kind of work. */
export type FirmKind = 'bank' | 'works' | 'carrier' | 'jewels' | 'furs' | 'air' | 'broker' | 'shipping' | 'rail' | 'track' | 'store' | 'insurer' | 'state' | 'oil' | 'phones' | 'hotel' | 'museum' | 'realty';
const of = (k: FirmKind, keys: string) => keys.split(' ').map((x) => [x, k] as const);
export const FIRM_OF: Record<string, FirmKind> = Object.fromEntries([
  ...of('bank', 'bank plastic skimmer x_mortgage x_boxes big_airmail'), ...of('works', 'payroll scrap x_ghosts knockoffs big_payroll big_medicine big_chips'), ...of('carrier', 'armored'), ...of('jewels', 'jeweller gems big_stones big_vault big_ice big_mint'),
  ...of('furs', 'loft big_furs'), ...of('air', 'airfield big_cargo'), ...of('broker', 'bonds'), ...of('shipping', 'truck warehouse pilfer tally x_container x_barge x_customs big_liner'), ...of('rail', 'rail x_seal big_silk'),
  ...of('track', 'track race x_ringer big_trackmoney'), ...of('store', 'boosters crowd'), ...of('insurer', 'torch collision x_fall gallery big_paintings'), ...of('state', 'stamps queer bid gas relief snow taxstamp cigs x_clinic x_moved x_strip'),
  ...of('oil', 'fuel'), ...of('phones', 'x_coinbox x_phones x_cable'), ...of('hotel', 'x_hotel'), ...of('realty', 'x_zoning permit'),
]);
/** Work that robs one man, and what he is. The place or the mark says who. */
export const MAN_OF = new Set('cars bustout chop pawn bucket foreclosure x_till x_market x_safe x_house x_odometer x_slots x_wine x_will x_rent x_charity x_auction x_names x_photo x_repo points sweetheart pension evict collect lesson shylock nightclub jukebox carting x_sitin big_whisky big_church big_violin big_club'.split(' '));
/** Work that robs people in the trade. */
export const CROOKS_OF = new Set('x_game x_armoury x_getback x_clear windows big_club'.split(' '));

/** The firms of New Harrow. None of them is anybody. */
export const FIRMS: Record<FirmKind, { n: string; from?: number; to?: number }[]> = {
  bank: [{ n: 'the Upland and General Bank' }, { n: 'the Third Commercial Bank', to: 1970 }, { n: 'the Corn Market Bank', to: 1955 }, { n: 'Unity Federal', from: 1935 }, { n: 'the Continental Reserve', from: 1960 }],
  works: [{ n: 'Pell and Danner Boxes', to: 1975 }, { n: 'the Garrow Cannery', to: 1970 }, { n: 'Hollis Wire and Cable' }, { n: 'the Tamsin Machine Company', to: 1985 }, { n: 'Orbit Components', from: 1965 }, { n: 'Kestrel Laboratories', from: 1955 }],
  carrier: [{ n: 'Sentinel Carriers' }, { n: 'the Steadfast Armoured Company', from: 1925 }],
  jewels: [{ n: 'Vandeleur\'s, the jewellers' }, { n: 'the Stone Exchange' }, { n: 'Lowenthal and Daughters' }, { n: 'Corbin and Tate' }],
  furs: [{ n: 'Brandt\'s, the furriers', to: 1990 }, { n: 'the Northern Skin Company', to: 1980 }, { n: 'Marchmont Leather', from: 1975 }],
  air: [{ n: 'Pan Harrow Airways', from: 1930 }, { n: 'the night freight people', from: 1930 }, { n: 'Crosswind Cargo', from: 1965 }, { n: 'the Aerial Post', to: 1945 }],
  broker: [{ n: 'Whitlock, Stearne and Company' }, { n: 'Ames and Purdy, on the Exchange' }, { n: 'the brokers with the green door' }],
  shipping: [{ n: 'the Blue Anchor Line' }, { n: 'the Dunmore Steam Packet Company', to: 1965 }, { n: 'Harbour and Overseas Storage' }, { n: 'Pelican Freight', from: 1955 }],
  rail: [{ n: 'the Harrow and Western Railway', to: 1972 }, { n: 'the Coast and Interior line' }, { n: 'the freight railway', from: 1965 }],
  track: [{ n: 'the Gardens Racing Association' }, { n: 'the gentlemen who own the Gardens' }],
  store: [{ n: 'Ledyard\'s, the department store' }, { n: 'the Emporium', to: 1980 }, { n: 'Fairweather\'s, nine floors of it' }],
  insurer: [{ n: 'the Perpetual and Fire Insurance Company' }, { n: 'the Old Provident Assurance' }, { n: 'the people who insured it' }],
  state: [{ n: 'the government' }, { n: 'the City of New Harrow' }],
  oil: [{ n: 'Meridian Oil' }, { n: 'the refinery people' }],
  phones: [{ n: 'the telephone company' }],
  hotel: [{ n: 'the Hotel Belvoir' }, { n: 'the Grand Pacific Hotel' }, { n: 'the Sovereign Hotels Company', from: 1950 }],
  museum: [{ n: 'the Municipal Museum' }],
  realty: [{ n: 'Crown Heights Land and Building' }, { n: 'the Ostrander Estate' }],
};

/** What the one who told you wants out of it. `cut` is the part of the take that he expects; `line` is said about him. */
export interface Want { key: string; line: string; cut: number; spite?: boolean; in?: boolean; ask: string }
export const WANTS: Want[] = [
  { key: 'tenth', line: '{He} wants a tenth of it, and has already spent some of that in {his} head.', cut: 0.1, ask: 'a tenth, as agreed' },
  { key: 'rent', line: '{He} owes two months\' rent. The landlord has started leaving his umbrella in the hall.', cut: 0.1, ask: 'enough for the rent' },
  { key: 'spite', line: '{He} worked for them for nine years, and they gave {him} a clock. {He} doesn\'t want any money. {He} wants to hear about it afterwards.', cut: 0.04, spite: true, ask: 'a drink, and the whole story' },
  { key: 'teeth', line: '{He} needs new teeth. {He} has shown you why.', cut: 0.08, ask: 'a set of teeth' },
  { key: 'in', line: '{He} wants to come with you next time. {He} said it to {his} shoes.', cut: 0.07, in: true, ask: 'something, and a kind word' },
  { key: 'girl', line: '{He} is getting married in the spring, and {his} future mother-in-law can count.', cut: 0.1, ask: 'a wedding present' },
  { key: 'brag', line: '{He} told you because {he} can\'t keep anything to {himself}. You aren\'t the first thing {he} has told somebody.', cut: 0.06, ask: 'something to keep {him} quiet' },
  { key: 'debt', line: '{He} is into a man for four hundred, and the man has begun calling at the house.', cut: 0.12, ask: 'what {he} owes' },
];
/** How a stranger with a job there comes to know about it. */
export const TOLD = ['{n}, {job}, goes past it every day.', '{n}, {job}, does the floors there twice a week.', '{n}, {job}, has a cousin with a key.', '{n}, {job}, was turned away from the door once, and looked in while it was open.', '{n}, {job}, plays cards with the man who locks up.', '{n}, {job}, heard it through a wall.', '{n}, {job}, delivers there, and they always sign without looking.', '{n}, {job}, used to be married to somebody who works there.'];
/** The little leads: whose each place is. What is not here is a firm. */
export const PLACE_WHOSE: Record<string, Whose> = {
  shop: 'small', church: 'small', cellar: 'coming', pawn: 'coming', dice: 'crooks', milk: 'small', undertaker: 'small', garage: 'small', blackout: 'small', empty: 'nobody', bank: 'crooks', phones: 'crooks', bakery: 'small', butcher: 'small', barber: 'crooks', convent: 'small',
  school: 'small', laundry: 'small', icebarge: 'coming', gym: 'coming', yacht: 'coming', storage: 'small', bowl: 'small', circus: 'small', hospital: 'small', jukes: 'crooks', cinema: 'small', drivein: 'small', ice: 'small', theatre: 'small',
};
/** How well you know a neighbourhood, from the bottom up. */
export const KNOWN: [number, string][] = [[0, 'strange to you'], [15, 'you know a street or two'], [35, 'you know your way about'], [55, 'you know it well'], [80, 'like the back of your hand']];
/** What you learn when you go and look, before the thing itself is turned over. */
export const SCOUT = ['You sat in the window across the way until the coffee was cold, and then until it was gone.', 'You walked past it with a parcel. An hour later you walked past it with a different parcel.', 'You went in and asked for somebody who has never worked there. They were very helpful.', 'You borrowed a dog, and took it round the block nine times. The dog has had enough.', 'You read a newspaper on the steps opposite. You read all of it, and the shipping news twice.', 'You carried a ladder up one side of the street and down the other. Nobody has ever stopped a man with a ladder.'];
export const LOOKED = ['You took a day\'s work there, carrying boxes for a man who never asked your name.', 'You rented a bed by the week, from a lady with one eye and strong views about boots.', 'You drank in the same bar four nights running, and lost at dominoes.', 'You got your hair cut there twice. It didn\'t need it the first time.', 'You found somebody\'s cousin, and he found you a chair at his aunt\'s table.', 'You sat in the laundry with one shirt, and washed it three times.', 'You walked a dog round it for a week. It wasn\'t your dog.', 'You played cards on a crate with four old men, and let them win, which took some doing.'];
/** What came of it. {g} is what he heard of, {h} the neighbourhood. */
export const LOOKED_GOT = ['By the end of it you had heard of {g}.', 'It was worth the shoe leather: {g}.', 'You came home knowing about {g}.'];
export const LOOKED_NONE = ['Nobody had anything to tell you, and they told you so at length.', 'There\'s nothing there this month. You were offered a kitten.', 'All that you brought home was a cold.'];
export const LOOKED_KNOWN = ['You know {h} better than you did.', 'Two people in {h} say good morning to you now.', 'You\'ve begun to know which doors in {h} stick.'];
/** Somebody else did it. {o} is who, {j} is the job. */
export const GONE = ['{o} did it on a Tuesday, and are being quiet about it, loudly.', '{o} went in ahead of you. There were four of them and a van.', 'Somebody else had heard too. They say that it was {o}.', '{o} did it, and one of them has a new hat.', 'It\'s gone. {o} got there with a better key.'];
export const GONE_NOBODY = ['It went cold. They changed the day, and then the lock.', 'The man who knew about it has moved away.', 'There\'s a guard on it now, with a chair and a flask.', 'Nobody did it. It was there, and then the season for it was over.'];
export const LEAN: Record<SkillKey, string> = { nerve: 'keeping your head', cunning: 'seeing round corners', acumen: 'numbers', presence: 'talking', discretion: 'saying nothing' };
