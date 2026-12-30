// The kinds of outfit: how each leans between the Office and the Street, how it lives, fights and passes on. Habits, not
// fate: an outfit's own lean moves with who runs it. A new kind is a new row.
import type { Heritage, Outfit } from '../../types';
import type { PolicyKey } from '../types';

export type KindKey = 'family' | 'combination' | 'strong' | 'bank' | 'association' | 'set' | 'cells' | 'young';
export interface KindDef {
  key: KindKey; label: string; line: string; lean: number;
  /** Whom it takes on, and what it lets a gang pay to others. */
  policy: PolicyKey;
  /** What it will do to a rival's home and family. */
  code: 'never' | 'answer' | 'any';
  war: { style: string; weak: string; money: number; hit: number; hold: number };
  nemesis: string;
  passes: { how: string; blood: number; line: string };
}
const k = (key: KindKey, label: string, lean: number, policy: PolicyKey, code: KindDef['code'], line: string, war: KindDef['war'], nemesis: string, passes: KindDef['passes']): KindDef => ({ key, label, lean, policy, code, line, war, nemesis, passes });

export const KINDS: Record<KindKey, KindDef> = {
  family: k('family', 'Family', 50, 'us', 'never', 'The Office and the Street watch each other, and the boss lives on the balance.',
    { style: 'Hits the men who give the orders, and waits.', weak: 'Slow to agree, and every capo has his own opinion.', money: 1, hit: 1.1, hold: 1 }, 'one case against the whole organisation', { how: 'The capos choose', blood: 0.35, line: 'Everybody decides again. A son has a claim, and a claim is a thing you can lose.' }),
  combination: k('combination', 'Combination', 66, 'tell', 'never', 'Partners first. Anything that can be settled with a pencil is.',
    { style: 'Buys the other side one man at a time.', weak: 'The men it hires go home when the money does.', money: 1.5, hit: 0.9, hold: 0.8 }, 'the men from the Treasury', { how: 'The partners buy', blood: 0.25, line: 'The partners try to buy your child out, at a fair price, with a smile.' }),
  bank: k('bank', 'Bank', 70, 'tell', 'answer', 'Runs on slips, runners and trust. It pays every winner, and everybody knows it.',
    { style: 'Shuts the other man\'s money off, and pays for quiet.', weak: 'Its runners are on the street every day, alone.', money: 1.4, hit: 0.8, hold: 0.9 }, 'the men from the Treasury', { how: 'The partners buy', blood: 0.3, line: 'Whoever can pay the winners on Monday is the banker.' }),
  strong: k('strong', 'Strong man\'s crew', 35, 'us', 'answer', 'One big man, and everybody who is afraid of him or fond of him.',
    { style: 'Comes through the front door, tonight.', weak: 'Lose the big man and there is no crew.', money: 0.8, hit: 1.3, hold: 1 }, 'witnesses who stop being afraid', { how: 'The strongest wins', blood: 0.2, line: 'Whoever can hold the room holds the crew.' }),
  association: k('association', 'Elders\' association', 60, 'us', 'any', 'Old men in a quiet room, and young men downstairs.',
    { style: 'Waits a year, then does it all in one night.', weak: 'The young men downstairs have their own ideas.', money: 1.2, hit: 1, hold: 1.2 }, 'customs, the ports, and somebody\'s nephew', { how: 'The elders name him', blood: 0.3, line: 'The elders name a man. They were always going to.' }),
  set: k('set', 'Neighbourhood set', 20, 'open', 'answer', 'It belongs to the blocks it stands on. Everybody has a say, and the loudest has two.',
    { style: 'Every night, on every corner, until somebody\'s mother makes it stop.', weak: 'No money put by, and no one man who can make peace.', money: 0.6, hit: 1.2, hold: 1.4 }, 'street sweeps', { how: 'One hearing', blood: 0.12, line: 'A famous name gets one hearing and no more.' }),
  cells: k('cells', 'Brotherhood of cells', 50, 'open', 'any', 'Small groups who share a name and a lawyer, and hardly know each other.',
    { style: 'A stranger does it and is on a train by morning.', weak: 'Half of them will not turn up.', money: 1, hit: 1.25, hold: 0.7 }, 'a phone somebody should have thrown away', { how: 'The cells vote', blood: 0.1, line: 'The cells look for the man who can keep them supplied.' }),
  young: k('young', 'Undecided', 40, 'open', 'answer', 'Too new to be any kind of outfit. What it does first decides what it will be.',
    { style: 'Whatever comes into its head.', weak: 'Everything.', money: 0.6, hit: 1, hold: 0.8 }, 'the nearest detective with numbers to make', { how: 'Whoever is left', blood: 0.15, line: 'The friends look at each other.' }),
};

const BY_PEOPLE: Partial<Record<Heritage, KindKey>> = { italian: 'family', irish: 'strong', anglo: 'strong', jewish: 'combination', black: 'bank', chinese: 'association', russian: 'cells', colombian: 'cells', albanian: 'strong', dominican: 'set', puertorican: 'set' };
/** What kind an outfit of these people tends to be. From the seventies, the young ones with no bank behind them are sets. */
export function kindFor(o: Pick<Outfit, 'heritage'>, tier: number, year: number): KindKey {
  if (tier === 4) return 'young';
  if (o.heritage === 'black' && (year >= 1968 || tier === 3)) return 'set';
  return BY_PEOPLE[o.heritage] ?? 'strong';
}

/** The four early choices a new outfit makes, and which way each answer pulls it. */
export const HABITS: Record<string, { q: string; a: { key: string; label: string; lean: number; kind: KindKey }[] }> = {
  money: { q: 'What do you do with the first real money?', a: [
    { key: 'spread', label: 'Lend it out, at a price', lean: 14, kind: 'combination' }, { key: 'share', label: 'Share it out on the step', lean: -10, kind: 'set' }, { key: 'guns', label: 'Buy what the others are afraid of', lean: -14, kind: 'strong' }, { key: 'pot', label: 'Put it in one box, with one key', lean: 6, kind: 'family' }] },
  second: { q: 'Who sits next to you?', a: [
    { key: 'clever', label: 'The clever one', lean: 14, kind: 'combination' }, { key: 'hard', label: 'The hard one', lean: -14, kind: 'strong' }, { key: 'loved', label: 'The one everybody likes', lean: -4, kind: 'set' }, { key: 'both', label: 'Two of them, so that neither gets ideas', lean: 0, kind: 'family' }] },
  attack: { q: 'Somebody hits you. What do you do?', a: [
    { key: 'back', label: 'Hit him back, the same night', lean: -14, kind: 'set' }, { key: 'wait', label: 'Wait until he has forgotten', lean: 8, kind: 'association' }, { key: 'pay', label: 'Find out what he costs', lean: 14, kind: 'bank' }, { key: 'head', label: 'Find out who sent him', lean: 0, kind: 'family' }] },
  quarrel: { q: 'Two of your own fall out. Who is right?', a: [
    { key: 'me', label: 'Whoever you say', lean: -6, kind: 'strong' }, { key: 'talk', label: 'Whoever the others think', lean: -8, kind: 'set' }, { key: 'rule', label: 'Whoever kept the rules', lean: 8, kind: 'family' }, { key: 'apart', label: 'Neither. They work apart from now on', lean: 4, kind: 'cells' }] },
};
