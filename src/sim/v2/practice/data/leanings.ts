// Why one of the twelve would believe somebody, or wouldn't. Each row looks at something that's really so about them, and says it the way that
// they'd say it. A few can be seen from across the room. The rest have to be asked about.
import { kinWord, loyalty } from '../../../world';
import { skill, type Person, type World } from '../../kit';

export interface Seen { w: World; j: Person; who: Person; hood: number; officer: (p: Person) => boolean; inside: (p: Person) => boolean; kin: (p: Person) => Person[] }
export interface Leaning { key: string; lean: number; plain?: boolean; is(s: Seen): boolean; says: string }
const has = (p: Person, ...ts: string[]) => p.traits.some((t) => ts.includes(t));
export const LEANINGS: Leaning[] = [
  { key: 'officer', lean: -3, is: (s) => s.kin(s.j).some(s.officer), says: 'Somebody at home is a policeman. {He} mentioned it before {he} was asked.' },
  { key: 'inside', lean: 3, is: (s) => s.kin(s.j).some(s.inside), says: 'Goes to Coldwater on the first Sunday of the month, with a cake.' },
  { key: 'friend', lean: 3, is: (s) => loyalty(s.w, s.j.id, s.who.id) > 22, says: 'Has met {who}, and thought {who} was all right.' },
  { key: 'enemy', lean: -3, is: (s) => loyalty(s.w, s.j.id, s.who.id) < -14, says: 'Has met {who}. {He} didn\'t say any more than that.' },
  { key: 'just', lean: 1, is: (s) => has(s.j, 'just', 'honest', 'patient'), says: 'Asked if {he} could have a pencil, so as to write down both sides.' },
  { key: 'merciful', lean: 2, is: (s) => has(s.j, 'merciful', 'forgiving', 'generous', 'trusting'), says: 'Feeds next door\'s cat, and hopes that they don\'t know.' },
  { key: 'vengeful', lean: -2, is: (s) => has(s.j, 'vindictive', 'cruel', 'envious', 'paranoid'), says: 'Says that they never arrest people for nothing.' },
  { key: 'devout', lean: -1, is: (s) => has(s.j, 'devout', 'oldschool'), says: 'Would like to know if {who} goes to church.' },
  { key: 'time', lean: 2, is: (s) => has(s.j, 'didtime', 'raisedinside'), says: 'Was in some trouble once {him}self, a long time ago, and hasn\'t told the clerk.' },
  { key: 'street', lean: -1, plain: true, is: (s) => s.j.hood === s.hood, says: 'Lives on the streets where it happened.' },
  { key: 'people', lean: 1, plain: true, is: (s) => s.j.heritage === s.who.heritage && s.j.hood !== s.hood, says: 'Has got the same sort of name as {who}, and the same sort of grandmother.' },
  { key: 'shop', lean: -1, plain: true, is: (s) => s.j.role === 'shopkeeper', says: 'Keeps a shop, and has had things taken from it.' },
  { key: 'teacher', lean: 1, plain: true, is: (s) => s.j.role === 'teacher', says: 'Teaches. {He} has been lied to by experts.' },
  { key: 'quiet', lean: 0, is: (s) => has(s.j, 'shy', 'coward', 'lonewolf'), says: 'Will go along with whoever speaks first.' },
  { key: 'clever', lean: 1, is: (s) => skill(s.j, 'acumen') >= 13, says: 'Did the sum on the clock before the clerk did.' },
];
