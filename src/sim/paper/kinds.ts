// What the paper calls each kind of news when it has no room to print it: "two weddings, a funeral and a raid". A kind that is not
// in here still makes the paper. It is only counted as an "other item" when it doesn't fit. The base game's kinds are below; a
// mechanic that brings a kind of its own describes it from outside, with `paper.knows({ ... })` in its wiring.

export type Noise = 'shot' | 'toll' | 'burst' | 'blast' | 'bells' | 'cradle' | 'siren' | 'gavel' | 'clang' | 'rise' | 'fall' | 'drums';
export interface Kind {
  one: string;
  many: string;
  /** The line to print, about the first person in the story, when it was given a headline that names nobody. */
  line?: (name: string) => string;
  /** What is heard when it happens in the player's own house. The screens have a noise for each of these names (src/ui/audio/fx.ts). */
  sound?: Noise;
  /** It is about who sits in an outfit's chair, so one after another in the same outfit is one story. */
  chair?: true;
}
const k = (one: string, many: string, more: Partial<Kind> = {}): Kind => ({ one, many, ...more });

export const KINDS: Record<string, Kind> = {
  // blood
  murder: k('a killing', 'killings', { line: (n) => `${n} killed`, sound: 'shot' }),
  attempt: k('an attempted killing', 'attempted killings'),
  shootout: k('a gunfight', 'gunfights', { sound: 'burst' }),
  bombing: k('a bombing', 'bombings', { sound: 'blast' }),
  beating: k('a beating', 'beatings'),
  slap: k('a scene in public', 'scenes in public'),
  insult: k('an insult', 'insults'),
  threat: k('a threat', 'threats'),
  warning: k('a warning', 'warnings'),
  example: k('a lesson taught', 'lessons taught'),
  // families
  death: k('a death', 'deaths', { sound: 'toll' }),
  funeral: k('a funeral', 'funerals', { sound: 'toll' }),
  war_dead: k('a telegram from overseas', 'telegrams from overseas'),
  wedding: k('a wedding', 'weddings', { sound: 'bells' }),
  match: k('an engagement', 'engagements'),
  marriage_end: k('a marriage over', 'marriages over'),
  birth: k('a birth', 'births', { sound: 'cradle' }),
  heir: k('a new heir', 'new heirs'),
  scandal: k('a scandal', 'scandals'),
  affair: k('an affair', 'affairs'),
  romance: k('a romance found out', 'romances found out'),
  family: k('a family decision', 'family decisions'),
  life: k('a family story', 'family stories'),
  telling: k('an old story told again', 'old stories told again'),
  mentor: k('a young one taken in hand', 'young ones taken in hand'),
  nickname: k('a nickname', 'nicknames'),
  generosity: k('a good work', 'good works'),
  favour: k('a favour done', 'favours done'),
  reconcile: k('a quarrel made up', 'quarrels made up'),
  tie: k('a change of heart', 'changes of heart'),
  trouble: k('a neighbour in trouble', 'neighbours in trouble'),
  feud: k('a new feud', 'new feuds'),
  feud_end: k('a feud over', 'feuds over'),
  kin_blood: k('blood between in-laws', 'quarrels between in-laws'),
  nemesis: k('a vendetta', 'vendettas'),
  nemesis_end: k('a vendetta over', 'vendettas over'),
  plot: k('a plot', 'plots'),
  // the outfits
  promotion: k('a promotion', 'promotions', { sound: 'rise' }),
  made: k('a new made man', 'new made men', { sound: 'rise' }),
  succession: k('a new boss', 'new bosses', { chair: true }),
  sly: k('a quiet step up', 'quiet steps up'),
  crew: k('a story about a crew', 'stories about crews'),
  table: k('a request at the table', 'requests at the table'),
  faction: k('a quarrel at somebody\'s table', 'quarrels at somebody\'s table'),
  schism: k('a quarrel at somebody\'s table', 'quarrels at somebody\'s table'),
  split: k('an outfit split', 'outfits split'),
  defection: k('a man gone over', 'men gone over'),
  outfit: k('a story about an outfit', 'stories about outfits'),
  outfit_end: k('an outfit gone', 'outfits gone'),
  war: k('a turn in a war', 'turns in a war', { sound: 'drums' }),
  takeover: k('a place in new hands', 'places in new hands'),
  pivot: k('a place with a new trade', 'places with a new trade'),
  skim: k('a short count', 'short counts'),
  sitdown: k('a sit-down', 'sit-downs'),
  commission: k('a vote at the Commission', 'votes at the Commission'),
  thread: k('a turn in an old story', 'turns in old stories'),
  // the law, and the offices
  law: k('a police story', 'police stories'),
  raid: k('a raid', 'raids', { sound: 'siren' }),
  crackdown: k('a crackdown', 'crackdowns', { sound: 'siren' }),
  hunt: k('a manhunt', 'manhunts'),
  hearings: k('a day of hearings', 'days of hearings'),
  release: k('somebody home from prison', 'people home from prison'),
  prison: k('a story from inside', 'stories from inside'),
  escape: k('an escape', 'escapes'),
  pardon: k('a pardon', 'pardons'),
  seat: k('an appointment', 'appointments'),
  election: k('an election', 'elections'),
  reform: k('a visit from the reformers', 'visits from the reformers'),
  crusade: k('a crusade', 'crusades'),
  indictment: k('an indictment', 'indictments', { sound: 'gavel' }),
  trial: k('a trial', 'trials', { sound: 'gavel' }),
  rat: k('an informer', 'informers'),
  undercover: k('an agent in the ranks', 'agents in the ranks'),
  interference: k('a job broken up', 'jobs broken up'),
  witsec: k('a witness gone away', 'witnesses gone away'),
  riot: k('a riot', 'riots'),
  career: k('a career begun', 'careers begun'),
  // the rest
  score: k('a robbery', 'robberies'),
  fire: k('a fire', 'fires'),
  era: k('news from outside the city', 'stories from outside the city'),
  stance: k('an outfit with its mind made up', 'outfits with their minds made up'),
  notice: k('a small notice', 'small notices'),
  action: k('a small matter', 'small matters'),
};
