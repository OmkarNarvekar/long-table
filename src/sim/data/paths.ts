// The ways into the life, and the peoples a city holds in a given year. Data only, so the start screen can read it.
import type { Heritage } from '../types';

export type PathKey = 'soldier' | 'street' | 'born' | 'married' | 'godson' | 'recognised' | 'professional' | 'boat' | 'inside' | 'defector';

export interface PathDef { key: PathKey; label: string; line: string; strength: string; weakness: string }

export const PATHS: PathDef[] = [
  { key: 'soldier', label: 'The soldier\'s son', line: 'Your father is a made man. You run numbers on his corner, and your house carries an old wound.', strength: 'A father in the family, a numbers drop of your own, and a house that remembers.', weakness: 'An old killing nobody has answered for, and a father who is only a soldier.' },
  { key: 'street', label: 'Off the street', line: 'Sixteen years old, running numbers for men who could not pick you out of a lineup, with three friends who would follow you off a roof.', strength: 'The block knows you. Three friends who will rise with you or go down with you.', weakness: 'No name, no protection, no money. Your mother sews for a living.' },
  { key: 'born', label: 'Born into it', line: 'The boss is your mother\'s brother. You have a seat near the table you did nothing to earn.', strength: 'A name, the boss\'s ear, and a soldier\'s chair.', weakness: 'Every capo expects you to fail, and your cousins want what you have.' },
  { key: 'married', label: 'Married in', line: 'Three weeks ago you married a capo\'s daughter. Her father\'s friends are your friends now.', strength: 'Your father-in-law\'s crew and his network.', weakness: 'Her brothers think you married for the position.' },
  { key: 'godson', label: 'The godson', line: 'An orphan, raised by a made man who stood godfather to you. His word got you this far.', strength: 'A bond with your patron as deep as blood.', weakness: 'His enemies are yours, whether you like it or not.' },
  { key: 'recognised', label: 'Recognised', line: 'You did the boss a service nobody else could. Now he owes you, and everyone knows it.', strength: 'The boss\'s personal favour.', weakness: 'The men who waited years for what you were handed.' },
  { key: 'professional', label: 'The professional', line: 'A lawyer, an accountant or a detective on the take. You know where the bodies are filed.', strength: 'Friends in the courts and the precincts from the first day.', weakness: 'Never fully trusted, and you cannot be made for years.' },
  { key: 'boat', label: 'Off the boat', line: 'You came over last month with a cardboard suitcase and a letter of introduction to a man you have never met.', strength: 'A letter from the old country, and hunger.', weakness: 'No language, no papers, no friends.' },
  { key: 'inside', label: 'Raised inside', line: 'You are serving the last months of a stretch at Coldwater. The yard knows your name.', strength: 'Men inside who owe you, and a reputation.', weakness: 'You need parole before you can do anything at all.' },
  { key: 'defector', label: 'The defector', line: 'You left a rival family last month. You know its secrets; it wants you dead.', strength: 'What you know about the family you left.', weakness: 'Hunted by your old family, doubted by your new one.' },
];
export const PATH: Record<PathKey, PathDef> = Object.fromEntries(PATHS.map((p) => [p.key, p])) as Record<PathKey, PathDef>;

/** The heritages a city holds in a given year, for the start screen. */
export function heritagesFor(year: number): Heritage[] {
  const out: Heritage[] = ['italian', 'irish', 'jewish', 'black', 'chinese', 'anglo'];
  if (year >= 1946) out.push('puertorican');
  if (year >= 1970) out.push('russian');
  return out;
}

/** The years a new game can open in: the first year of the century, and two later bookmarks. */
export const BOOKMARKS: { year: number; era: string; line: string }[] = [
  { year: 1920, era: 'The Dry Years', line: 'Prohibition is a month old. Every outfit in the city is deciding what it thinks about liquor.' },
  { year: 1946, era: 'The Boom', line: 'The war is over. The men are home, the money is new, and the families have never been richer.' },
  { year: 1970, era: 'The Bad Years', line: 'The city is broke, the heroin is everywhere, and the new federal law has a name nobody can pronounce.' },
];

export interface StartOpts { path: PathKey; heritage: Heritage; firstName?: string; houseName?: string }
