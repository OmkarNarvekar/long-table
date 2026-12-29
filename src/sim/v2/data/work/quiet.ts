// The big things that a few careful people can do, and that nobody ever finds out about. They are jobs like any other (see
// kind.ts), always goods, and always worth sitting on. The eighteen of them, and their years, are in ../law.ts.
import type { BeatDef, JobApproach, JobDef } from '../../../data/jobs';
import { BreakIn } from '../../../data/crimes/kit';
import { BIG_JOBS, type BigJob } from '../law';

/** What can happen on a night like that. */
export const QUIET_BEATS: BeatDef[] = [
  { key: 'q_stair', title: 'The fourth stair', text: 'Somebody has put a foot on the fourth stair, and it has said so. Behind the door at the top a chair has moved.', opts: [
    { key: 'still', label: 'Nobody moves', hint: 'For as long as it takes.', skill: 'discretion', base: 0.6, ok: {}, bad: { mod: -0.08, heat: 5 }, okText: 'You stood on one leg for eleven minutes. Then the chair creaked again, and somebody began to snore.', badText: 'You stood on one leg for four minutes. After that you were all sitting on the stairs, very suddenly.' },
    { key: 'cat', label: 'Be a cat', hint: 'Somebody has to.', skill: 'cunning', base: 0.5, ok: { mod: 0.04 }, bad: { mod: -0.1, heat: 6 }, okText: 'It was a very good cat. "Get out of it, Duchess," said the man behind the door.', badText: 'It was a terrible cat. The man behind the door hasn\'t got a cat.' } ] },
  { key: 'q_late', title: 'He\'s early', text: 'The man who locks up at ten has locked up at a quarter to. He\'s coming down the passage with the keys, and he\'s whistling.', opts: [
    { key: 'hide', label: 'Behind the coats', hint: 'All of you, and there are four coats.', skill: 'discretion', base: 0.55, ok: {}, bad: { mod: -0.1, heat: 5 }, okText: 'He hung his own coat on {crew1}, and went home.', badText: 'He put out his hand for a coat, and the coat had a nose.' },
    { key: 'greet', label: 'Say good evening to him', hint: 'With a clipboard.', skill: 'presence', base: 0.5, ok: { mod: 0.06 }, bad: { mod: -0.08, heat: 7 }, okText: 'You asked him to sign for you. He signed. He even wrote the time.', badText: 'He asked what the clipboard was for. You looked at it together. There was a drawing of a horse on it.' } ], crew: true },
  { key: 'q_wrongbox', title: 'It isn\'t where they said', text: 'You\'ve opened the one that you were told to open. It has a pair of galoshes in it. There are eleven others, all the same.', opts: [
    { key: 'think', label: 'Work out which', hint: 'Look at the dust.', skill: 'cunning', base: 0.55, ok: { mod: 0.05 }, bad: { mod: -0.06, pay: 0.8 }, okText: 'One of them had no dust on the handle. You could have kissed whoever doesn\'t clean in there.', badText: 'You were sure about the one by the window. It had the other galoshes in it.' },
    { key: 'all', label: 'Open the lot', hint: 'It takes time, and it makes a noise.', role: 'mechanic', base: 0.6, ok: { pay: 1.15, heat: 4 }, bad: { mod: -0.1, heat: 8 }, okText: 'It was in the ninth. There was something nice in the fourth as well.', badText: 'By the seventh there were people talking in the yard.' } ] },
  { key: 'q_child', title: 'A boy in pyjamas', text: 'There\'s a boy of about six at the end of the corridor, in pyjamas, with a glass of water. He\'s looking at you with great interest.', opts: [
    { key: 'bed', label: 'Take him back to bed', hint: 'He\'ll want a story.', skill: 'presence', base: 0.65, ok: { fx: 'honour' }, bad: { heat: 5, mod: -0.05 }, okText: 'You told him the one about the wolf. He corrected you twice, and then he was asleep.', badText: 'He said that you were doing the wolf wrong. He said it loudly.' },
    { key: 'coin', label: 'A dollar, and a finger to your lips', hint: 'Every child is for sale at that age.', cost: 1, skill: 'acumen', base: 0.6, ok: {}, bad: { heat: 7 }, okText: 'He put it down his sock and went back to bed. He never told anybody, until he was forty.', badText: 'He wanted two.' } ] },
];
/** The base game's honest inspector is reading the bids for a city contract. For any other work this one comes instead. */
export const INSPECTOR: BeatDef = { key: 'v2_inspector', title: 'A man with a clipboard', text: 'A man from the city has stopped outside, and he\'s writing down the address. He has very clean shoes, and he hasn\'t asked anybody for anything yet.', opts: [
  { key: 'lunch', label: 'Offer him some lunch', hint: 'With something in the napkin.', cost: 60, skill: 'presence', base: 0.6, ok: { mod: 0.05 }, bad: { heat: 6, mod: -0.06 }, okText: 'He ate the lunch and folded the napkin into his pocket. The page went with it.', badText: 'He gave the napkin back. He had written the time on it.' },
  { key: 'papers', label: 'Show him some papers', hint: 'Any papers, and a great many of them.', skill: 'acumen', base: 0.5, ok: { mod: 0.03 }, bad: { heat: 5, mod: -0.05 }, okText: 'He read four pages about drains, and asked where he should sign.', badText: 'He read all of it. He said that one of the drains was in another city.' },
  { key: 'wait', label: 'Put the lights out, and wait', hint: 'He has to go home sometime.', skill: 'discretion', base: 0.55, ok: {}, bad: { heat: 4, pay: 0.85 }, okText: 'He knocked twice, and wrote “nobody in”. That\'s what it says in the city\'s files to this day.', badText: 'He had brought a sandwich and a folding stool. By the time he went there wasn\'t time to do all of it.' } ] };
const NEEDS: Record<BigJob['need'], JobDef['roles']> = { cunning: ['mechanic', 'eyes'], nerve: ['gun', 'eyes'], discretion: ['inside', 'eyes'] };
const WAYS: JobApproach[] = [
  { key: 'dark', label: 'In at one and out by two', hint: 'Few people, no shots, nobody seen.', skill: 'discretion', heat: -5 },
  { key: 'front', label: 'In by the front, with the right papers', hint: 'A uniform, a form in three colours, and a straight face.', skill: 'cunning', roles: ['talker'], odds: 0.02 },
  { key: 'fast', label: 'Four minutes, and everybody shouting', hint: 'It works, and the whole city hears that it did.', skill: 'nerve', roles: ['wheelman'], heat: 9, odds: 0.05, pay: 1.1 },
];
const TALE: { win: Record<string, string[]>; mess: string[]; fail: string[] } = {
  win: { dark: ['Nobody was seen and nobody was hurt. It was eleven hours before anybody noticed, and then they thought that it had been tidied away.', 'You were home by three. You lay there listening for it, and there was only the milkman.'], front: ['Somebody held the door for you on the way out. He said to mind the step.', 'They have a signature for it. It\'s a very nice signature, and it belongs to a man who died in 1911.'], fast: ['Four minutes, and somebody had counted them out loud. Your ears rang until Sunday.'] },
  mess: ['It\'s done, and somebody heard it being done.', 'It\'s done, but there\'s a glove missing, and everybody has looked at everybody else\'s hands.'], fail: ['It\'s still there. You\'d got as far as touching it.', 'You came home with nothing but a screwdriver that isn\'t yours.'],
};
const low = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
export const quietDef = (b: BigJob) => new BreakIn({
  key: `big_${b.key}`, label: b.label, cat: 'heist', from: b.from ?? 1920, to: b.to ?? 2019, crew: [1, 4], roles: NEEDS[b.need], lead: b.need === 'discretion' ? { discretion: 1 } : { [b.need]: 0.6, discretion: 0.4 }, fits: { patient: 0.05, hotblooded: -0.05, drinker: -0.05 },
  pay: [Math.round(b.take * 0.8), Math.round(b.take * 1.5)], heat: 9, danger: 0.1, base: 0.5, respect: 5, place: {}, goods: true, noun: low(b.label.split(',')[0]), blurb: b.line, cargo: b.sale, ways: WAYS.map((a) => ({ ...a, win: TALE.win[a.key] })), mess: TALE.mess, fail: TALE.fail, beats: QUIET_BEATS.map((q) => q.key),
});
export const QUIET = BIG_JOBS.map(quietDef);
