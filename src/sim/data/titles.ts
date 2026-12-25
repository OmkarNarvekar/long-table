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
    boss: t('boss', 'bosses', 'The head of the gang.'),
    underboss: t('lieutenant', 'lieutenants', 'Underboss. The man who ran things when the big fellow was away.'),
    consigliere: t('counsellor', 'counsellors', 'Consigliere. The one the old man talked things through with, often a man with a ward seat.'),
    capo: t('captain', 'captains', 'Capo. He runs a crew, and answers for it.'),
    soldier: t('enforcer', 'enforcers', 'Soldier. A proven man of the crew.'),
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
    boss: t('banker', 'bankers', 'Boss. The policy kings, or bankers, ran the numbers game and grew rich on it.'),
    underboss: t('deputy', 'deputies', 'Underboss. The banker\'s second, who runs the bank day to day. A plain description: no period title is on record.'),
    consigliere: t('counsel', 'counsel', 'Consigliere. The banker\'s adviser, often a lawyer.'),
    capo: t('district head', 'district heads', 'Capo. Runs the writers and runners of one district for the bank. A plain description: no period title is on record.'),
    soldier: t('writer', 'writers', 'Soldier. The numbers writers took the bets, and a trusted one kept a book of his own.'),
    associate: t('runner', 'runners', 'Associate. Runners carried the slips and the money between the betting places and the bank.'),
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
    boss: t('pakhan', 'pakhans', 'Boss. The supreme boss of a Russian brotherhood, who rarely handles the day-to-day.'),
    underboss: t('deputy', 'deputies', 'Underboss. The pakhan\'s second. A plain description: no single title for this seat could be confirmed.'),
    consigliere: t('adviser', 'advisers', 'Consigliere. The pakhan\'s adviser. A plain description: no single title for this seat could be confirmed.'),
    capo: t('brigadir', 'brigadiry', 'Capo. The brigadier, who leads a brigade of fighters and answers to the pakhan.'),
    soldier: t('boyevik', 'boyeviki', 'Soldier. A fighter of the brigade, who does the work.'),
    associate: t('shestyorka', 'shestyorki', 'Associate. A junior errand man, literally a "six": the card nobody counts.'),
  },
  anglo: {
    boss: t('chairman', 'chairmen', 'Boss. A plain description: the old-money combinations kept the language of the board room.'),
    underboss: t('vice-chairman', 'vice-chairmen', 'Underboss. Second to the chairman.'),
    consigliere: t('counsel', 'counsel', 'Consigliere. The combination\'s lawyer or adviser.'),
    capo: t('superintendent', 'superintendents', 'Capo. Runs a gang of men for the combination.'),
    soldier: t('operative', 'operatives', 'Soldier. A trusted man of the combination.'),
    associate: t('hand', 'hands', 'Associate. A man on the payroll who is not yet in the confidence.'),
  },
  colombian: {
    boss: t('patrón', 'patrones', 'Boss. Spanish for the master of the house, the title of a cartel\'s head.'),
    underboss: t('lugarteniente', 'lugartenientes', 'Underboss. Spanish for lieutenant: the one who holds the place of the patrón.'),
    consigliere: t('asesor', 'asesores', 'Consigliere. Spanish for adviser, usually a lawyer or an accountant.'),
    capo: t('jefe de grupo', 'jefes de grupo', 'Capo. Spanish for group leader: runs a crew of men for the patrón.'),
    soldier: t('muchacho', 'muchachos', 'Soldier. The cartels called their armed men the lads.'),
    associate: t('campana', 'campanas', 'Associate. The bell: a lookout who rings the alarm.'),
  },
  dominican: {
    boss: t('head', 'heads', 'Boss. The head of the organisation. A plain description: no period title for these crews could be confirmed.'),
    underboss: t('second', 'seconds', 'Underboss. The head\'s second. A plain description.'),
    consigliere: t('adviser', 'advisers', 'Consigliere. The head\'s adviser. A plain description.'),
    capo: t('crew chief', 'crew chiefs', 'Capo. Runs a crew and its places. A plain description.'),
    soldier: t('enforcer', 'enforcers', 'Soldier. A man of the crew who does the hard work. A plain description.'),
    associate: t('courier', 'couriers', 'Associate. Couriers carried the goods and the money for these organisations.'),
  },
  albanian: {
    boss: t('krye', 'krerë', 'Boss. Albanian for head: the man who leads a unit.'),
    underboss: t('kryetar', 'kryetarë', 'Underboss. The man the unit leader picks to serve under him.'),
    consigliere: t('adviser', 'advisers', 'Consigliere. The unit leader\'s adviser. A plain description: no single title for this seat could be confirmed.'),
    capo: t('unit head', 'unit heads', 'Capo. Runs a band of men for the krye. A plain description.'),
    soldier: t('sworn man', 'sworn men', 'Soldier. A man bound by the besa, the code of honour. A plain description.'),
    associate: t('friend of the clan', 'friends of the clan', 'Associate. Trusted with errands without being sworn. A plain description.'),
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
  jewish: ['Boys', 'Landsmen', 'Mob'],
  black: ['Boys', 'Crew', 'Mob'],
  puertorican: ['Muchachos', 'Panas', 'Crew'],
  chinese: ['Brothers', 'Hall', 'Society'],
  russian: ['Brothers', 'Brigade', 'Crew'],
  anglo: ['Boys', 'Club', 'Company'],
  colombian: ['Muchachos', 'Boys', 'Crew'],
  dominican: ['Muchachos', 'Boys', 'Crew'],
  albanian: ['Lads', 'Clan', 'Fis'],
};
/** One line a hover can show for the local crew words, so a stranger's word is never a mystery. */
export const CREW_NOTE: Partial<Record<Heritage, string>> = {
  irish: 'Lads and Gang: plain Irish-American street words for a crew.',
  jewish: 'Landsmen are men from the same old town.',
  puertorican: 'Muchachos are the lads. Panas are pals, a Puerto Rican street word.',
  chinese: 'Brothers is what the societies called their men. A Hall is a tong\'s house.',
  russian: 'Brothers (the bratva) is what the Russian brotherhoods called themselves. A brigade is a crew of fighters under a brigadir.',
  anglo: 'The old families kept clubs and companies, and so did the men who worked for them.',
  colombian: 'Muchachos are the lads.',
  dominican: 'Muchachos are the lads.',
  albanian: 'A Fis is the clan of one family name.',
};
