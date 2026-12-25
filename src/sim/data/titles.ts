import type { Heritage, Rank } from '../types';

// What each people called the men of its own outfits. The game's ranks are the Italian ones (boss, underboss, consigliere,
// capo, soldier, associate); every other outfit keeps the same seven chairs under the names its own tradition gave them:
// the numbers bankers of Harlem, the Hong Kong triads and the tongs, the Russian thieves' world, the Spanish of the
// Caribbean and the cartels, the Albanian clans. The rank underneath never changes, only the word on the page.
// `note` is the plain-English line a hover helper shows beside it, so nobody has to remember which is which.

export interface Title { one: string; many: string; note: string }
type Ladder = Record<Exclude<Rank, 'none'>, Title>;

const t = (one: string, many: string, note: string): Title => ({ one, many, note });

export const TITLES: Record<Heritage, Ladder> = {
  italian: {
    boss: t('boss', 'bosses', 'The head of the Family.'),
    underboss: t('underboss', 'underbosses', 'Second at the table.'),
    consigliere: t('consigliere', 'consiglieri', 'The counsellor at the table.'),
    capo: t('capo', 'capos', 'A captain who runs a crew.'),
    soldier: t('soldier', 'soldiers', 'A made man.'),
    associate: t('associate', 'associates', 'Works for the outfit, not yet made.'),
  },
  irish: {
    boss: t('big fellow', 'big fellows', 'Boss. The Irish gangs of the river wards called the man at the top the big fellow.'),
    underboss: t('lieutenant', 'lieutenants', 'Underboss. The man who ran things when the big fellow was away.'),
    consigliere: t('counsellor', 'counsellors', 'Consigliere. The one the old man talked things through with, often a man with a ward seat.'),
    capo: t('captain', 'captains', 'Capo. He runs a crew, and answers for it.'),
    soldier: t('gunman', 'gunmen', 'Soldier. A proven man of the crew.'),
    associate: t('hanger-on', 'hangers-on', 'Associate. Around the saloon and the work, not yet trusted.'),
  },
  jewish: {
    boss: t('boss', 'bosses', 'The head of the combination.'),
    underboss: t('partner', 'partners', 'Underboss. The combination was a partnership first, and the senior partner stood next to the boss.'),
    consigliere: t('macher', 'machers', 'Consigliere. Yiddish for a big man who arranges things: the one whose advice is taken.'),
    capo: t('foreman', 'foremen', 'Capo. Runs a crew, as a foreman ran a shop.'),
    soldier: t('shtarker', 'shtarkers', 'Soldier. Yiddish for a strong man: the muscle of the crew.'),
    associate: t('boychik', 'boychiks', 'Associate. A young man around the work, not yet counted on.'),
  },
  black: {
    boss: t('banker', 'bankers', 'Boss. The man who held the bank of the numbers game and paid out the hit.'),
    underboss: t('chief controller', 'chief controllers', 'Underboss. The man over the controllers, who ran the banker\'s business day to day.'),
    consigliere: t('counsel', 'counsel', 'Consigliere. The banker\'s adviser, often a lawyer or a preacher.'),
    capo: t('controller', 'controllers', 'Capo. Ran a district of writers and collectors for the bank.'),
    soldier: t('collector', 'collectors', 'Soldier. Went round for the slips and the money, and was trusted with both.'),
    associate: t('runner', 'runners', 'Associate. Carried the slips from the writers, and was paid by the day.'),
  },
  puertorican: {
    boss: t('jefe', 'jefes', 'Boss. Spanish for chief.'),
    underboss: t('mano derecha', 'manos derechas', 'Underboss. The right hand.'),
    consigliere: t('consejero', 'consejeros', 'Consigliere. Spanish for counsellor.'),
    capo: t('teniente', 'tenientes', 'Capo. A lieutenant, who runs the men of a few blocks.'),
    soldier: t('hombre', 'hombres', 'Soldier. A man of the crew whose word is good.'),
    associate: t('socio', 'socios', 'Associate. A partner, in the loose Spanish sense: not yet one of them.'),
  },
  chinese: {
    boss: t('Dragon Head', 'Dragon Heads', 'Boss. The triad word for the head of the society (Shan Chu, the Mountain Master). A tong calls him the Dai Lo, the big brother.'),
    underboss: t('Deputy Mountain Master', 'Deputy Mountain Masters', 'Underboss. The triad\'s second officer.'),
    consigliere: t('White Paper Fan', 'White Paper Fans', 'Consigliere. The triad\'s adviser and planner (Pak Tsz Sin), who carried a white paper fan.'),
    capo: t('Red Pole', 'Red Poles', 'Capo. The triad\'s enforcer and fighting leader (Hung Kwan), who commands the men with the pole.'),
    soldier: t('Forty-nine', 'Forty-nines', 'Soldier. The triad\'s ordinary sworn member (Sei Gau, the number 49).'),
    associate: t('Blue Lantern', 'Blue Lanterns', 'Associate. An unsworn man on the edge of the society, who has not yet taken the oath.'),
  },
  russian: {
    boss: t('pakhan', 'pakhans', 'Boss. The Russian word for the head of a criminal brotherhood.'),
    underboss: t('smotryashchiy', 'smotryashchiye', 'Underboss. The overseer, who watched a whole district for the pakhan.'),
    consigliere: t('sovetnik', 'sovetniki', 'Consigliere. Russian for adviser.'),
    capo: t('brigadir', 'brigadiry', 'Capo. The leader of a brigade.'),
    soldier: t('boyevik', 'boyeviki', 'Soldier. A fighter of the brigade.'),
    associate: t('shestyorka', 'shestyorki', 'Associate. A runner, literally "the six": the card nobody counts.'),
  },
  anglo: {
    boss: t('chairman', 'chairmen', 'Boss. The old-money combinations kept the language of the board room.'),
    underboss: t('vice-chairman', 'vice-chairmen', 'Underboss. Second to the chairman.'),
    consigliere: t('counsel', 'counsel', 'Consigliere. The combination\'s lawyer or adviser.'),
    capo: t('superintendent', 'superintendents', 'Capo. Runs a gang of men for the combination.'),
    soldier: t('operative', 'operatives', 'Soldier. A trusted man of the combination.'),
    associate: t('hand', 'hands', 'Associate. A man on the payroll who is not yet in the confidence.'),
  },
  colombian: {
    boss: t('patrón', 'patrones', 'Boss. Spanish for the master of the house, the title of a cartel\'s head.'),
    underboss: t('lugarteniente', 'lugartenientes', 'Underboss. The one who holds the place of the patrón.'),
    consigliere: t('asesor', 'asesores', 'Consigliere. Spanish for adviser, usually a lawyer or an accountant.'),
    capo: t('jefe de plaza', 'jefes de plaza', 'Capo. The man who holds one plaza, one patch of the city, for the cartel.'),
    soldier: t('muchacho', 'muchachos', 'Soldier. The cartels called their armed men the lads.'),
    associate: t('campana', 'campanas', 'Associate. The bell: a lookout who rings the alarm.'),
  },
  dominican: {
    boss: t('jefe', 'jefes', 'Boss. Spanish for chief.'),
    underboss: t('segundo', 'segundos', 'Underboss. The second.'),
    consigliere: t('consejero', 'consejeros', 'Consigliere. Spanish for counsellor.'),
    capo: t('coordinador', 'coordinadores', 'Capo. The man who coordinates a crew and its places.'),
    soldier: t('gatillero', 'gatilleros', 'Soldier. A man of the crew who does the hard work.'),
    associate: t('tíguere', 'tígueres', 'Associate. Dominican for a sharp young street man, not yet trusted.'),
  },
  albanian: {
    boss: t('bajraktar', 'bajraktarë', 'Boss. The standard-bearer: the head of a clan in the old mountain order.'),
    underboss: t('nënkryetar', 'nënkryetarë', 'Underboss. The deputy to the chief.'),
    consigliere: t('plak', 'pleq', 'Consigliere. Albanian for an elder, whose advice the clan takes.'),
    capo: t('krye', 'krerë', 'Capo. The head of a band of men.'),
    soldier: t('trim', 'trima', 'Soldier. A brave man, sworn to the besa, the word of honour.'),
    associate: t('djalë', 'djem', 'Associate. A lad of the clan\'s friends, not yet sworn.'),
  },
};

/** The title for a rank in an outfit of this people. Anything outside the ladder keeps its plain word. */
export function titleOf(h: Heritage | undefined, rank: Rank): Title | undefined {
  if (rank === 'none') return undefined;
  return (TITLES[h ?? 'italian'] ?? TITLES.italian)[rank];
}
/** What the Italian Family calls a rank, for a hover to say which seat a local title is. */
export const STANDARD: Record<Exclude<Rank, 'none'>, string> = { boss: 'boss', underboss: 'underboss', consigliere: 'consigliere', capo: 'capo', soldier: 'soldier', associate: 'associate' };

/** What each people calls a bunch of men who stand about together: the tail of "the Pier Boys", "the Pier Crew" and "the Pier Mob".
 *  The three are the Family's Boys, Crew and Mob, in the order the crew-name ideas draw them. */
export const CREW_WORDS: Record<Heritage, [string, string, string]> = {
  italian: ['Boys', 'Crew', 'Mob'],
  irish: ['Lads', 'Boys', 'Gang'],
  jewish: ['Boys', 'Landsmen', 'Combination'],
  black: ['Boys', 'Crew', 'Set'],
  puertorican: ['Muchachos', 'Panas', 'Combo'],
  chinese: ['Brothers', 'Hall', 'Society'],
  russian: ['Brothers', 'Brigade', 'Artel'],
  anglo: ['Boys', 'Club', 'Company'],
  colombian: ['Muchachos', 'Parceros', 'Oficina'],
  dominican: ['Tígueres', 'Panas', 'Combo'],
  albanian: ['Lads', 'Clan', 'Besa'],
};
/** One line a hover can show for the local crew words, so a stranger's word is never a mystery. */
export const CREW_NOTE: Partial<Record<Heritage, string>> = {
  irish: 'Lads and Gang: the river-ward gangs called themselves that.',
  jewish: 'Landsmen are men from the same old town. A Combination was what the Jewish mobs called their partnerships.',
  black: 'A Set is a close crew of the street.',
  puertorican: 'Muchachos are the lads, Panas are pals, a Combo is a crew.',
  chinese: 'A Hall is a tong\'s house, and a Society is what the old brotherhoods called themselves.',
  russian: 'An Artel was a work-gang of the old country, men who shared the work and the pot.',
  anglo: 'The old families kept clubs and companies, and so did the men who worked for them.',
  colombian: 'Parceros are pals, an Oficina is the office a neighbourhood gang runs from.',
  dominican: 'Tígueres are sharp street boys, Panas are pals, a Combo is a crew.',
  albanian: 'A Besa is a sworn word of honour, and a Clan is the men of one name.',
};
