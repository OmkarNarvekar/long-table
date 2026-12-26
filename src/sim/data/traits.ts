import type { SkillKey } from '../types';

export type TraitGroup = 'temperament' | 'code' | 'vice' | 'background' | 'earned' | 'inherited' | 'office';

export interface TraitDef {
  key: string;
  label: string;
  group: TraitGroup;
  desc: string;
  skills?: Partial<Record<SkillKey, number>>;
  opposite?: string;
  /** multiplier on how quickly this person's grievances fade */
  fade?: number;
  /** behavioural leanings, read by the character mind. 1 = neutral */
  lean?: Partial<Record<Lean, number>>;
  /** What men who meet him make of him, on top of who he is (world.ts). A two-faced man's only counts once he has been caught at it. */
  seen?: { affection?: number; respect?: number; trust?: number };
  heritable?: number; // chance to pass to a child
}

export type Lean = 'violence' | 'insult' | 'kindness' | 'favour' | 'scheme' | 'forgive' | 'betray' | 'affair' | 'caution' | 'greed' | 'pride' | 'social' | 'paranoia' | 'family';

export const TRAITS: Record<string, TraitDef> = {
  hotblooded: { key: 'hotblooded', label: 'Hot-blooded', group: 'temperament', opposite: 'patient', desc: 'Answers an insult before he has thought about it.', skills: { nerve: 2, discretion: -2 }, lean: { violence: 1.8, insult: 1.6, caution: 0.5, forgive: 0.8 } },
  patient: { key: 'patient', label: 'Patient', group: 'temperament', opposite: 'hotblooded', desc: 'Can wait years for the right moment, and does.', skills: { cunning: 1, discretion: 1 }, lean: { violence: 0.7, scheme: 1.5, caution: 1.5 } },
  cruel: { key: 'cruel', label: 'Cruel', group: 'temperament', opposite: 'merciful', desc: 'Takes something from other people\'s pain.', skills: { nerve: 2 }, lean: { violence: 1.7, kindness: 0.4, forgive: 0.4 } },
  merciful: { key: 'merciful', label: 'Merciful', group: 'temperament', opposite: 'cruel', desc: 'Will let a man live who would not have done the same.', lean: { violence: 0.5, forgive: 1.8, kindness: 1.4 } },
  proud: { key: 'proud', label: 'Proud', group: 'temperament', opposite: 'humble', desc: 'A public slight weighs on him twice as long.', skills: { presence: 2 }, lean: { pride: 2, insult: 1.3, forgive: 0.6 } },
  humble: { key: 'humble', label: 'Humble', group: 'temperament', opposite: 'proud', desc: 'Lets other men take the credit, and remembers who did.', lean: { pride: 0.4, social: 1.2, forgive: 1.2 } },
  greedy: { key: 'greedy', label: 'Greedy', group: 'temperament', opposite: 'generous', desc: 'Counts it twice and keeps the difference.', skills: { acumen: 1 }, lean: { greed: 2, betray: 1.4, kindness: 0.6 } },
  generous: { key: 'generous', label: 'Generous', group: 'temperament', opposite: 'greedy', desc: 'Pays for the funeral before anyone asks.', lean: { kindness: 2, favour: 1.6, greed: 0.4 } },
  paranoid: { key: 'paranoid', label: 'Paranoid', group: 'temperament', opposite: 'trusting', desc: 'Sees a knife in every handshake. Sometimes he is right.', skills: { cunning: 1, discretion: 2 }, lean: { paranoia: 2.2, social: 0.6 } },
  trusting: { key: 'trusting', label: 'Trusting', group: 'temperament', opposite: 'paranoid', desc: 'Takes a man at his word.', skills: { presence: 1, cunning: -2 }, lean: { paranoia: 0.3, social: 1.3 } },
  vindictive: { key: 'vindictive', label: 'Vindictive', group: 'temperament', opposite: 'forgiving', desc: 'Forgets nothing. Grievances barely fade.', fade: 0.3, lean: { forgive: 0.2, scheme: 1.5, violence: 1.2 } },
  forgiving: { key: 'forgiving', label: 'Forgiving', group: 'temperament', opposite: 'vindictive', desc: 'Lets grudges go. Some call it weakness.', fade: 2.5, lean: { forgive: 2.2, violence: 0.7 } },
  twofaced: { key: 'twofaced', label: 'Two-Faced', group: 'temperament', opposite: 'standup', desc: 'Asks after your mother, and tells the next man what you said about his.', skills: { cunning: 2, presence: 1 }, lean: { scheme: 1.8, betray: 1.6, violence: 0.7, insult: 0.5, social: 1.2 }, seen: { affection: -4, trust: -12 } },
  standup: { key: 'standup', label: 'Stand-Up', group: 'temperament', opposite: 'twofaced', desc: 'Says it to your face, and is still there when it goes wrong.', skills: { presence: 1 }, lean: { betray: 0.4, scheme: 0.6, favour: 1.2 }, seen: { trust: 8, respect: 3 } },
  coward: { key: 'coward', label: 'Coward', group: 'temperament', opposite: 'fearless', desc: 'Has a bad back on the nights that matter.', skills: { nerve: -4, cunning: 1, discretion: 1 }, lean: { violence: 0.3, insult: 0.6, scheme: 1.3, betray: 1.5, caution: 1.8 }, seen: { respect: -10 } },
  fearless: { key: 'fearless', label: 'Fearless', group: 'temperament', opposite: 'coward', desc: 'Goes through the door first, and has the hat to prove it.', skills: { nerve: 2, discretion: -1 }, lean: { caution: 0.5, scheme: 0.8 }, seen: { respect: 6 } },
  ambitious: { key: 'ambitious', label: 'Ambitious', group: 'temperament', opposite: 'content', desc: 'Has already picked out where he would put the desk.', skills: { cunning: 1, acumen: 1 }, lean: { scheme: 1.4, betray: 1.2, social: 1.2 } },
  content: { key: 'content', label: 'Content', group: 'temperament', opposite: 'ambitious', desc: 'Has a chair, a dog and a view of the street, and wants no more of any of them.', skills: { discretion: 1 }, lean: { scheme: 0.5, greed: 0.6, forgive: 1.3 }, seen: { affection: 3 } },
  envious: { key: 'envious', label: 'Envious', group: 'temperament', desc: 'Knows what you paid for the car, and what he would have paid.', skills: { cunning: 1, presence: -1 }, lean: { scheme: 1.5, kindness: 0.6, forgive: 0.7 }, seen: { affection: -3 } },
  shy: { key: 'shy', label: 'Shy', group: 'temperament', opposite: 'smooth', desc: 'Has been standing by the coats since eight.', skills: { presence: -2, discretion: 2 }, lean: { social: 0.5, insult: 0.6 } },
  just: { key: 'just', label: 'Fair', group: 'temperament', opposite: 'arbitrary', desc: 'Hears both sides, even when one of them is his cousin.', skills: { presence: 1 }, lean: { betray: 0.7, kindness: 1.2 }, seen: { trust: 5, respect: 3 } },
  arbitrary: { key: 'arbitrary', label: 'Arbitrary', group: 'temperament', opposite: 'just', desc: 'Rules one way on Monday and the other way on Thursday, depending on lunch.', lean: { insult: 1.2, kindness: 0.8 }, seen: { trust: -5 } },
  diligent: { key: 'diligent', label: 'Hard-Working', group: 'temperament', opposite: 'lazy', desc: 'First in, last out, and knows how many chairs there are.', skills: { acumen: 2 }, seen: { respect: 4 } },
  lazy: { key: 'lazy', label: 'Lazy', group: 'temperament', opposite: 'diligent', desc: 'Would have done it, only it was raining.', skills: { acumen: -1, presence: 1 }, lean: { violence: 0.8, scheme: 0.8 }, seen: { respect: -4 } },
  smooth: { key: 'smooth', label: 'Smooth', group: 'temperament', opposite: 'shy', desc: 'Could sell a drowning man a glass of water, and be thanked for it.', skills: { presence: 3, nerve: -1 }, lean: { social: 1.6, insult: 0.5, affair: 1.3 }, seen: { affection: 6 } },

  oldschool: { key: 'oldschool', label: 'Old School', group: 'code', opposite: 'modern', desc: 'Lives by the old rules: silence, respect, family.', skills: { discretion: 1 }, lean: { betray: 0.5, pride: 1.3 } },
  modern: { key: 'modern', label: 'Modern', group: 'code', opposite: 'oldschool', desc: 'Thinks the old rules are for old men.', skills: { acumen: 1 }, lean: { betray: 1.3, greed: 1.2 } },
  devout: { key: 'devout', label: 'Devout', group: 'code', opposite: 'godless', desc: 'Mass every Sunday. Confession, eventually.', lean: { forgive: 1.4, violence: 0.8, affair: 0.5 } },
  godless: { key: 'godless', label: 'Godless', group: 'code', opposite: 'devout', desc: 'Has never been afraid of what comes after.', lean: { violence: 1.2 } },
  familyman: { key: 'familyman', label: 'Family Man', group: 'code', opposite: 'lonewolf', desc: 'Home by supper. Anyone who touches his children is dead.', lean: { family: 2, affair: 0.3 } },
  lonewolf: { key: 'lonewolf', label: 'Lone Wolf', group: 'code', opposite: 'familyman', desc: 'Owes no one and prefers it that way.', lean: { social: 0.5, family: 0.5, favour: 0.6 } },

  gambler: { key: 'gambler', label: 'Gambler', group: 'vice', desc: 'Always one race from even.', lean: { greed: 1.3, caution: 0.7 } },
  drinker: { key: 'drinker', label: 'Drinker', group: 'vice', desc: 'Talks more after the third glass.', skills: { discretion: -3 }, lean: { insult: 1.3 } },
  philanderer: { key: 'philanderer', label: 'Philanderer', group: 'vice', desc: 'Keeps an apartment his wife does not know about.', lean: { affair: 3 } },
  addict: { key: 'addict', label: 'Addict', group: 'vice', desc: 'Needs it, and will do things to get it.', skills: { discretion: -2, nerve: -1 }, lean: { betray: 1.6 } },
  spendthrift: { key: 'spendthrift', label: 'Spendthrift', group: 'vice', desc: 'Money does not stay in his pocket long.', lean: { greed: 1.3, kindness: 1.2 } },

  veteran: { key: 'veteran', label: 'Veteran', group: 'background', desc: 'Came back from the war with a steady hand, and something he does not talk about.', skills: { nerve: 2 } },
  orphan: { key: 'orphan', label: 'Orphan', group: 'background', desc: 'Raised by no one in particular.', skills: { nerve: 1, cunning: 1 } },
  offtheboat: { key: 'offtheboat', label: 'Off the Boat', group: 'background', desc: 'New to the city, still dreams in the old language.', skills: { presence: -1 } },
  collegeman: { key: 'collegeman', label: 'College Man', group: 'background', desc: 'Read law, or pretended to.', skills: { acumen: 2, cunning: 1 } },
  excop: { key: 'excop', label: 'Ex-Cop', group: 'background', desc: 'Used to wear the blue. Knows how they think.', skills: { cunning: 1, discretion: 1 } },
  raisedinside: { key: 'raisedinside', label: 'Raised Inside', group: 'background', desc: 'Grew up behind walls. Fears nothing out here.', skills: { nerve: 2, presence: -1 } },

  made: { key: 'made', label: 'Made', group: 'earned', desc: 'Took the oath. Cannot be touched without sanction.' },
  scarred: { key: 'scarred', label: 'Scarred', group: 'earned', desc: 'Carries the mark of a bad night on his face.', skills: { presence: 1 } },
  limp: { key: 'limp', label: 'Limp', group: 'earned', desc: 'One leg is shorter than it used to be. You can hear him on the stairs.', skills: { nerve: -1, discretion: -1 } },
  badhand: { key: 'badhand', label: 'Bad Hand', group: 'earned', desc: 'Two of his fingers don\'t close. He keeps that hand in his pocket.', skills: { nerve: -1, presence: 1 } },
  didtime: { key: 'didtime', label: 'Did Time', group: 'earned', desc: 'Served a stretch and kept his mouth shut.', skills: { nerve: 1 } },
  widower: { key: 'widower', label: 'Widowed', group: 'earned', desc: 'Buried a spouse.', lean: { forgive: 0.8 } },
  kinslayer: { key: 'kinslayer', label: 'Kinslayer', group: 'earned', desc: 'Has the blood of his own family on him. Nobody forgets it.', skills: { presence: -2 } },
  hero: { key: 'hero', label: 'Hero of the Street', group: 'earned', desc: 'The neighbourhood would hide him in its cellars.', skills: { presence: 2 } },
  hardened: { key: 'hardened', label: 'Hardened', group: 'earned', desc: 'Came home from Coldwater harder than he went in.', skills: { nerve: 2, presence: 1 }, lean: { violence: 1.2, forgive: 0.8 } },
  connected: { key: 'connected', label: 'Connected', group: 'earned', desc: 'Knows men from every borough. He met them in the yard.', skills: { cunning: 1, presence: 1 } },
  institutionalised: { key: 'institutionalised', label: 'Institutionalised', group: 'earned', desc: 'Too many years inside. The street moves too fast for him now.', skills: { acumen: -2, presence: -1 }, lean: { caution: 1.2 } },
  honest: { key: 'honest', label: 'Honest', group: 'office', opposite: 'crooked', desc: 'Cannot be bought. Has been offered, and remembers who offered.', lean: { greed: 0.5 } },
  crooked: { key: 'crooked', label: 'Crooked', group: 'office', opposite: 'honest', desc: 'Takes the envelope and asks what it is for afterwards.', lean: { greed: 1.4 } },
  climber: { key: 'climber', label: 'Climber', group: 'office', desc: 'Wants the next office up, and will step on whoever is in the way.', lean: { scheme: 1.2 } },
  // learned by running a place (house.ts), one to a man
  bookman: { key: 'bookman', label: 'Careful Bookkeeper', group: 'earned', desc: 'Adds it up twice, in ink. Nobody keeps any back where he works.' },
  goodhost: { key: 'goodhost', label: 'Good Host', group: 'earned', desc: 'Remembers your name, your drink and your brother\'s operation.' },
  housekeeper: { key: 'housekeeper', label: 'Good Housekeeper', group: 'earned', desc: 'Has a wrench in the car, and has had words with the plumber.' },
  tightfist: { key: 'tightfist', label: 'Tight-Fisted', group: 'earned', desc: 'Gets the plaster at half price, and waters the soup.' },
  quiethouse: { key: 'quiethouse', label: 'Keeps a Quiet House', group: 'earned', desc: 'No shouting, no singing, and everybody goes home by the side door.' },
  slack: { key: 'slack', label: 'Lets Things Slide', group: 'earned', desc: 'He knows about the leak. He has known about it since Easter.' },
  marked: { key: 'marked', label: 'Marked', group: 'earned', desc: 'Everyone knows someone wants him dead.' },

  sharp: { key: 'sharp', label: 'Sharp', group: 'inherited', opposite: 'slow', desc: 'Quick behind the eyes.', skills: { cunning: 3, acumen: 2 }, heritable: 0.35 },
  slow: { key: 'slow', label: 'Slow', group: 'inherited', opposite: 'sharp', desc: 'Takes a while to see it.', skills: { cunning: -3, acumen: -2 }, heritable: 0.3 },
  robust: { key: 'robust', label: 'Robust', group: 'inherited', opposite: 'sickly', desc: 'Built like the pier pilings.', skills: { nerve: 1 }, heritable: 0.4 },
  sickly: { key: 'sickly', label: 'Sickly', group: 'inherited', opposite: 'robust', desc: 'Always a cough, always a fever.', heritable: 0.3 },
  handsome: { key: 'handsome', label: 'Handsome', group: 'inherited', opposite: 'plain', desc: 'Turns heads at the christening.', skills: { presence: 2 }, lean: { affair: 1.5 }, heritable: 0.35 },
  plain: { key: 'plain', label: 'Plain', group: 'inherited', opposite: 'handsome', desc: 'Nobody remembers his face. Useful.', skills: { discretion: 1, presence: -1 }, heritable: 0.3 },
};

export const TEMPERAMENT = Object.values(TRAITS).filter((t) => t.group === 'temperament').map((t) => t.key);
export const CODES = Object.values(TRAITS).filter((t) => t.group === 'code').map((t) => t.key);
export const VICES = Object.values(TRAITS).filter((t) => t.group === 'vice').map((t) => t.key);
/** How two men's natures sit together: the same thing in both is a bond, its opposite grates. Two proud men, or two men after the
 *  same chair, are the exception. A nature that a man hides (`unseen`) does neither. */
const CLASH = new Set(['proud', 'ambitious', 'envious', 'paranoid', 'twofaced', 'arbitrary']);
export function suits(a: string[], b: string[], unseen: (t: string) => boolean): number {
  let n = 0;
  for (const t of a) {
    const d = TRAITS[t];
    if (!d || (d.group !== 'temperament' && d.group !== 'code') || unseen(t)) continue;
    if (b.includes(t)) n += CLASH.has(t) ? -5 : 4;
    else if (d.opposite && b.includes(d.opposite) && !unseen(d.opposite)) n -= 5;
  }
  return Math.max(-10, Math.min(8, n));
}
export const clashes = (t: string) => CLASH.has(t);
export const INHERITED = Object.values(TRAITS).filter((t) => t.group === 'inherited').map((t) => t.key);

export function lean(traits: string[], l: Lean): number {
  let m = 1;
  for (const t of traits) { const v = TRAITS[t]?.lean?.[l]; if (v !== undefined) m *= v; }
  return m;
}
