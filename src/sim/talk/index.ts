// Dealing with people: everything in talk/ is a list that registers itself when its file is loaded, so this file only has
// to load them, bind the letters, and hand out what the host and the calendar need.
import './word';
import './wants';
import './lines';
import './places';
import './topics';
import './matters';
import './asks';
import './hire';
import './plots';
import './trouble';
import './police';
import { wireTalkLetters } from './letters';

export function wireTalk() { wireTalkLetters(); }
export { talkMonthly } from './letters';
