// What a sentence does to the life outside, and what is left of it at the gate: the man who minds the corner, the one chair in the
// visiting room, the hole, the marks he takes home, who is waiting when the door opens, and who comes to find him afterwards.
import { dateOf, MONTHS, YEAR } from '../calendar';
import { LAST } from '../data/names';
import { evOpt as opt, raise } from '../events';
import type { Cast } from '../director';
import { Later, NotePart } from '../directors/parts';
import type { Outcome } from '../cards/card';
import { EVENT } from '../cards/formula';
import type { Stage } from '../cards/stage';
import type { LiveDef } from '../cards/live';
import { newHouseFor } from '../family';
import { makePerson } from '../gen';
import { MANNERS, type Manner } from '../manner';
import { anew } from '../again';
import { nm, He, he, him, his, numberWord } from '../text';
import { dated, type Routine } from '../paper';
import type { Heritage, Person, World } from '../types';
import { closeKin, chron, gainTrait, has, isAlive, isInside, kinLabel, loyalty, P, remember, skill, writing, type Ctx } from '../world';
import { cornerOf, deed, earn, era, me, oldMan, purse, spend, standIn } from '../corner/kit';
import { minding, playTable } from '../corner/court';
import { answers, freeMen, ownPlaces, raidAct, raidLetters, raidOf } from '../corner/raids';
import type { Raid } from '../corner/types';
import { meOf } from '../prison/state';
import { earnJuice } from '../prison/juice';
import { fill, inHole, note, penOf, youIn } from './kit';
import { Anybody, Inside, OldMan, Told, While } from './inside';
import type { Pen } from './types';

/** The day of a visit, by who had the chair. */
export type Caller = 'home' | 'law' | 'old' | 'mind';

// ---------------------------------------------------------------- the man who minds it

const MIND_LINE: Record<Manner, string> = {
  warm: 'He\'d see everybody, and ask after their mothers.', open: 'He\'d say yes, and pay for it out of your pocket.', careful: 'He\'d promise nothing, and write it all down.',
  hard: 'He\'d say it once. They\'d do it, and they\'d remember whose table it was.', business: 'He\'d see the ones who could pay.',
};
/** How a man would go about it, from what he is like. */
export function wayOf(p: Person): Manner {
  const l: [Manner, string[]][] = [['hard', ['cruel', 'hotblooded', 'vindictive', 'hardened', 'raisedinside']], ['open', ['generous', 'spendthrift', 'gambler']], ['careful', ['paranoid', 'patient', 'sharp', 'discreet', 'coward']], ['business', ['greedy', 'ambitious', 'climber']], ['warm', ['familyman', 'merciful', 'devout', 'humble', 'forgiving']]];
  const best = l.map(([m, t]) => ({ m, n: t.filter((x) => has(p, x)).length })).sort((a, b) => b.n - a.n)[0];
  if (best.n) return best.m;
  const s = (['nerve', 'presence', 'cunning', 'acumen'] as const).map((k) => ({ k, n: skill(p, k) })).sort((a, b) => b.n - a.n)[0].k;
  return ({ nerve: 'hard', presence: 'warm', cunning: 'careful', acumen: 'business' } as const)[s];
}
export const hasCorner = (w: World) => !!w.player.corner && (ownPlaces(w).length > 0 || me(w).rank !== 'associate');
export function minders(w: World): Person[] {
  const pl = me(w), k = cornerOf(w), l = [...k.partners.map((x) => P(w, x.id)), ...closeKin(w, pl).filter((p) => (w.day - p.born) / YEAR >= 18 && !p.legit), ...freeMen(w)];
  return [...new Map(l.filter((p): p is Person => isAlive(p) && !isInside(w, p) && !(p.away && p.away.until > w.day)).map((p) => [p.id, p])).values()].sort((a, b) => loyalty(w, b.id, pl.id) - loyalty(w, a.id, pl.id) || a.id - b.id).slice(0, 4);
}
export const minderOf = (w: World): Person | undefined => { const m = w.player.corner?.minder, p = P(w, m?.id); return isAlive(p) && !isInside(w, p) ? p : undefined; };
/** How much of it he has come to think of as his. */
export const ownWord = (n: number, p: Person) => (n >= 65 ? `${He(p)} calls it ${his(p)} corner` : n >= 35 ? `People have started to ask for ${him(p)}` : `${He(p)} tells everybody that ${he(p)}'s only minding it`);
function appoint(w: World, p: Person): string {
  cornerOf(w).minder = { id: p.id, since: w.day, own: 0, kept: 0, way: wayOf(p), log: [] };
  const t = `${nm(p)} has your chair, and the key to the back room. ${He(p)} asked if there was anything that ${he(p)} should know. You had two minutes left, so you told ${him(p)} about the drain.`;
  note(w, t); return t;
}
/** Once a month, in his chair. False when there's nobody to do it, and then they wait. */
minding.sit = (c: Ctx, month: () => void): boolean => writing('quiet', () => sitIn(c, month));
function sitIn(c: Ctx, month: () => void): boolean {
  const { w, rng } = c, k = cornerOf(w), p = minderOf(w), m = k.minder; if (!youIn(w) || !p || !m) return false;
  standIn.id = p.id;
  try {
    month();
    if (k.waiting.length) {
      const seen = k.waiting.map((x) => x.who), t = playTable(c, m.told ?? m.way).split('\n\n').map(heard), gone = seen.filter((id) => !k.waiting.some((x) => x.who === id));
      for (const id of gone) { const q = P(w, id); if (isAlive(q)) remember(w, q.id, p.id, { kind: 'debt', act: 'table_helped', w: 5 }); }
      if (gone.length) for (const x of t) line(m.log, w.day, x);
    }
    for (const r of [...k.raids]) mindRaid(c, r, p);
  } finally { standIn.id = undefined; }
  const loyal = loyalty(w, p.id, me(w).id), grasping = ['greedy', 'ambitious', 'climber', 'twofaced', 'envious'].filter((x) => has(p, x)).length;
  m.own = Math.max(0, Math.min(100, m.own + 2.2 + grasping * 1.6 - Math.max(0, loyal) / 28 + rng.next()));
  const took = era(w, 10 * ownPlaces(w).length + 8); if (grasping || m.own > 45) m.kept += took; else earn(w, took, `sent in by ${nm(p)}, for your corner`);
  return true;
}
/** What the paper on the right makes of it: a line, and his log under it. */
export const CHAIR: Routine = {
  key: 'chair', label: 'Your chair', page: { key: 'yard', at: ['out'], label: 'See to your chair' },
  tip: 'Somebody sits at your table on the corner while you are inside, and gives the answers. What he said to everybody is kept in his own log, and this is the sum of it. The longer he sits there, the more of it is his. You can tell him how you want it done after he has been in to see you.',
  line: (w) => {
    const p = minderOf(w), m = w.player.corner?.minder; if (!p || !m || !youIn(w)) return undefined;
    const n = m.log.filter((l) => w.day - l.d <= 31).length;
    return `${nm(p)} has it, and ${n ? `saw ${numberWord(n)} ${n === 1 ? 'person' : 'people'} this month` : 'had nobody to see this month'}. ${ownWord(m.own, p)}.`;
  },
  log: (w) => (w.player.corner?.minder?.log ?? []).slice().reverse().map((l) => dated(l.d, l.t)),
};
/** What reaches him about one case. The table's own words are written to whoever sat at it, so only the part that isn't about him is passed on. */
const heard = (t: string) => { const l = t.match(/[^.!?”"]+[.!?]+[”"]?\s*|[“"][^”"]+[”"]\s*/g) ?? [t], keep = l.slice(0, 2), rest = l.slice(2).join(''); return (keep.join('') + (/\b(you|your|yours)\b/i.test(rest) ? '' : rest)).trim(); };
const line = (l: { d: number; t: string }[], d: number, t: string) => { l.push({ d, t }); if (l.length > 24) l.shift(); };
/** A raid that he deals with in the way that he deals with things. */
function mindRaid(c: Ctx, r: Raid, p: Person, how?: string) {
  const { w } = c, m = cornerOf(w).minder!; if (!r.known || (r.minded && !how)) return '';
  const way = m.told ?? m.way, first = how ?? (way === 'hard' || way === 'warm' ? 'men' : way === 'open' || way === 'business' ? 'pay' : 'copper'), l = answers(w, r), ok = (k: string) => { const d = l.find((x) => x.key === k); return d && !d.block && !(d.price && me(w).wealth < d.price) ? d : undefined; };
  const d = ok(first) ?? ok('men') ?? ok('copper') ?? ok('pay'); if (!d) return '';
  r.minded = true; const men = d.key === 'men' ? d.subs?.[0]?.key : undefined, t = raidAct(c, r, d.key, men);
  line(m.log, w.day, `${nm(p)} heard that somebody wanted a place of yours. ${t}`); return t;
}
/** Word of a raid, brought to him inside. */
raidLetters.inside = (c: Ctx, op: number) => { if (minderOf(c.w) && penOf(c.w)?.biz !== 'auto' && youIn(c.w)) raise(c, 'pen_raid', { op }); };

/** A note about a raid. If it has blown over before he reads it, there is still the sandwich. */
class Sandwich extends Inside {
  constructor(id: string, def: LiveDef<Pen>) { super(id, def); }
  protected matter(s: Stage) { const r = raidOf(s.w, Number(s.x.op)); return r && minderOf(s.w) && s.w.venues.some((q) => q.id === r.venue) ? super.matter(s) : undefined; }
  protected get over() { return { title: 'An old matter', words: 'It had blown over before the note reached you.', ok: 'Eat the sandwich' }; }
  resolve(c: Ctx, x: Cast, key: string) { return this.matter(this.stage(c, x)) ? super.resolve(c, x, key) : 'It was a good sandwich.'; }
}
const RAID = new Sandwich('pen_raid', {
  stamp: 'TROUBLE COMING', art: 'envelope',
  title: ({ c }) => anew(c, 'pen:rt', ['Word from the street', 'Somebody has been counting doors', 'A note in a sandwich']),
  words: ({ c, w, x }) => { const p = minderOf(w)!, r = raidOf(w, Number(x.op))!, v = w.venues.find((q) => q.id === r.venue)!; return `Somebody means to take ${v.name}. ${fill(anew(c, 'pen:rn', ['{n} got a note in to you, inside a ham sandwich, and there\'s mustard on the important part.', '{n} sent word of it in a sandwich. It was between the ham and the cheese, and you\'d eaten the date before you noticed.', 'It came in with your sandwich, on a piece of paper bag, and it\'s in {n}\'s writing, only faster.']), { n: nm(p) })}\n\n${He(p)} can do one thing about it before ${he(p)} hears from you again. What should ${he(p)} do?`; },
  choices: ({ w, x }) => { const r = raidOf(w, Number(x.op))!, p = minderOf(w)!; standIn.id = p.id; try { const l = answers(w, r), g = (k: string, label: string) => { const d = l.find((y) => y.key === k); return d ? [{ ...opt(`m:${k}`, label, d.price ? `${d.hint} It would cost $${d.price}.` : d.hint), off: !!d.block || (!!d.price && me(w).wealth < d.price) }] : []; }; return [...g('men', 'Put a man in it at night'), ...g('copper', 'Get a policeman to stand outside'), ...g('pay', 'Pay them'), opt('his', `“You're there. I'm not.”`, `${He(p)} would do it ${his(p)} own way.`)]; } finally { standIn.id = undefined; } },
  auto: 'his',
  chosen: ({ c, w, x }, _pen, key) => { const r = raidOf(w, Number(x.op))!, p = minderOf(w)!; standIn.id = p.id; try { return mindRaid(c, r, p, key.startsWith('m:') ? key.slice(2) : undefined) || `${nm(p)} did what ${he(p)} could.`; } finally { standIn.id = undefined; } },
});
const MINDER = new Inside('pen_minder', {
  stamp: 'YOUR TABLE', art: 'telephone', waits: 20,
  title: ({ c }) => anew(c, 'pen:mt', ['Who minds the corner?', 'Somebody has to sit in your chair', 'Your chair is empty']),
  words: ({ c, w }) => `${anew(c, 'pen:mw', ['They let you have one telephone call that nobody listens to, or so they say.', 'The guard turned his back while you used the telephone. He turned it so far that he nearly came round again.', 'You\'ve got three minutes on the telephone, and somebody behind you is counting them.'])}\n\nPeople still come to your table in ${w.hoods[cornerOf(w).hood].name}. They stand about, and then they go home again. Somebody could sit there for you. It wouldn't be done your way, and the longer you're gone, the less of it would be yours.`,
  choices: ({ w }) => [...minders(w).map((p) => { const k = kinLabel(w, me(w), p); return opt(`p:${p.id}`, `${nm(p)}${k ? `, your ${k}` : ''}`, `${MANNERS[wayOf(p)].label}. ${MIND_LINE[wayOf(p)].replace(/He'd/g, `${He(p)}'d`)}`); }), opt('no', 'Nobody. Let them wait.', 'Nobody new would come, and a raid would have to be met by whoever was there.')],
  auto: ({ w }) => { const l = minders(w); return l.length ? `p:${l[0].id}` : 'no'; },
  chosen: ({ w }, _pen, key) => { const p = key.startsWith('p:') ? P(w, Number(key.slice(2))) : undefined; return isAlive(p) ? appoint(w, p) : 'You said to put the chairs up on the tables.'; },
});

// ---------------------------------------------------------------- one chair

const homeOne = (w: World): Person | undefined => { const pl = me(w), ok = (p?: Person) => isAlive(p) && !isInside(w, p) && (w.day - p.born) / YEAR >= 16; const s = P(w, pl.spouse); return ok(s) ? s : closeKin(w, pl).filter((p) => ok(p) && p.id !== w.player.corner?.minder?.id).sort((a, b) => Number(b.id === pl.mother) - Number(a.id === pl.mother) || loyalty(w, b.id, pl.id) - loyalty(w, a.id, pl.id))[0]; };
export function callers(w: World): { k: Caller; label: string; hint: string }[] {
  const h = homeOne(w), o = oldMan(w), m = minderOf(w), pl = me(w), par = pl.inside?.parole;
  return [
    ...(h ? [{ k: 'home' as const, label: `${nm(h)}, your ${kinLabel(w, pl, h) ?? 'cousin'}`, hint: 'You\'d sleep better for a month. It would be remembered on the day that you walk out.' }] : []),
    { k: 'law' as const, label: 'Your lawyer', hint: par !== undefined && par > w.day ? 'The parole board would see you about six weeks sooner.' : 'The guards would be told to leave you alone for a while.' },
    ...(o ? [{ k: 'old' as const, label: `${nm(o)}'s messenger`, hint: `${nm(o)} would know that you're still ${his(o)} man. ${He(o)}'d bring three cartons.` }] : []),
    ...(m ? [{ k: 'mind' as const, label: `${nm(m)}, about the corner`, hint: `${He(m)} would remember whose it is, and you could tell ${him(m)} how to go about it.` }] : []),
  ];
}
const SEEN: Record<Caller, string[]> = {
  home: ['{n} had a new hat, and wouldn\'t say what it had cost. You talked about the roof for forty minutes. When the bell went, {he} put {his} hand flat on the glass, and then wiped the glass with {his} sleeve.', '{n} had brought a cake. The guard had cut it into eight to look for a file, so the two of you gave him a piece.', 'Neither of you could think of anything to say until there were four minutes left. Then you both talked at once.',
    '{n} had written it all down on the back of a bill, so as not to forget, and read it out to you from the top. The last thing on it was the bill.', '{n} told you about the neighbours, and the drains, and a dream. You were in the dream. You were late for something.', '{n} asked what you\'d like to eat, the first day that you\'re home, and wrote it down. Then {he} asked about the second day.',
    '{n} had walked all the way round the outside of the wall, to see how big it was. It takes twenty-five minutes, {he} says. You\'d always wondered.', 'You said that the food was good, and {n} said that everything was fine at home. It was a nice talk. Neither of you believed a word of it.', '{n} laughed at something that you said, and the guard looked round. The whole room had looked round.', '{n} did most of the talking. {He} has painted the kitchen. {He} had some of it on {his} wrist, so you know the colour.'],
  law: ['He\'s got a cough, a case full of paper, and a cousin on the board. He says that it\'s only a second cousin.', 'He read you eleven pages. Then he took his spectacles off and said, “Behave yourself until I say, can you?”', 'He never once looked at you. He looked at the clock, which was costing you four dollars.', 'He had you sign it in three places, and put your initials by the place where he\'d spelled your name wrong.',
    'He says that there are two ways of looking at it, and he went through them both. You liked the first. He\'s going to send you a bill for the second.', 'He\'d brought a young man with him to carry the case. The young man had never been in a prison. He asked if it was always so loud, and you told him that this was Sunday.'],
  old: ['He was a boy of about nineteen in a man\'s coat. He\'d learnt it by heart. “He says he hasn\'t forgotten. He says eat.” Then he couldn\'t remember the third thing.', 'He asked if you needed anything, and you said no, and he nodded, because that had been the right answer.', 'He didn\'t say who had sent him. He said that a certain party was asking after your health, and he pushed three cartons across the table.',
    'It was a woman of about seventy, who said that she was your aunt. “He says that you\'ve got a very good memory,” she said, “for what to forget.” She had three cartons in with her knitting.', 'He\'d been told to ask you three things, and to remember what your face did. He looked at it very carefully, one side at a time.', 'It was the driver, with his driving gloves on. He said that there was a chair being kept for you, and that he dusts it himself. He left the three cartons with the guard.'],
  mind: ['{n} went through it all, door by door, and left out the bit about the drain. You asked about the drain.', 'You told {n} what you wanted. {He} wrote it down on {his} cuff, and by the end {he} had both cuffs full.', '{n} had your chair\'s cushion under {his} arm. {He}\'d got into the habit of carrying it.', '{n} told you who still comes, and who has stopped coming. You asked about one of the names. It was some time before you got an answer, and it was to a different question.',
    '{n} has had the table moved nearer to the window. You said to move it back. It was the only thing that you could think of.', '{n} does your voice now, telling you what was said to people. It isn\'t bad.'],
};
export function visit(c: Ctx, k: Caller): string {
  const { w } = c, pen = penOf(w), pl = youIn(w); if (!pen || !pl) return '';
  const my = meOf(pl.inside!), h = homeOne(w), m = minderOf(w), who = k === 'home' ? h : k === 'mind' ? m : undefined, v = (pen.visits ??= {}); v[k] = (v[k] ?? 0) + 1;
  if (k === 'home' && h) { pl.health = Math.min(100, pl.health + 8); pen.smokes += 1; pen.missed = 0; remember(w, h.id, pl.id, { kind: 'bond', act: 'visit_seen', w: 7 }); }
  else if (h) { pen.missed = (pen.missed ?? 0) + 1; if (pen.missed % 3 === 0) remember(w, h.id, pl.id, { kind: 'slight', act: 'visit_missed', w: 6 }); }
  if (k === 'law') { const i = pl.inside!; if (i.parole !== undefined && i.parole > w.day) i.parole = Math.max(w.day + 20, i.parole - 45); my.scrut = Math.max(0, my.scrut - 15); }
  if (k === 'old') { pl.standing = Math.min(100, pl.standing + 2); cornerOf(w).env.credit = Math.min(100, cornerOf(w).env.credit + 6); pen.smokes += 3; }
  if (k === 'mind' && m) { const x = cornerOf(w).minder!; x.own = Math.max(0, x.own - 16); x.word = w.day; }
  const t = fill(anew(c, `pen:v:${k}`, SEEN[k]), who ? { n: nm(who), he: he(who), his: his(who), him: him(who), He: He(who) } : {});
  // where to say it is only told him the first times
  note(w, t); return `${t}${k === 'mind' && v[k]! < 3 ? '\n\nYou can tell him how to go about it, on the Yard page, under Outside.'.replace('him', m ? him(m) : 'him') : ''}`;
}
/** What it's like in there on the day. */
const corridor = (w: World): string[] => {
  const { m } = dateOf(w.day);
  return ['There\'s one chair on the other side of the glass, and it\'s screwed to the floor.', 'You\'ve shaved. Everybody has shaved. It\'s the only day that the place smells of soap.', 'They\'re all in the corridor. The guard has a list, and there\'s room on it for one.',
    'Somebody has scratched a heart into the counter, on your side of the glass. Somebody else has scratched it out.', 'You\'ve had your shirt under the mattress since Thursday. It has got a crease in it that you could shave with.', 'They\'ve painted the visiting room green. It\'s supposed to be good for people.',
    'A small boy has got through on to your side of the glass, and none of the guards wants to be the one who sends him back.', 'It\'s an hour, less the ten minutes that they take to find the key.', 'The man in front of you in the line has combed his hair four times. You\'ve seen the list, and nobody has come for him.',
    'You can hear them all through the wall, talking at once. It goes quiet when the door opens.', 'There\'s a new guard on the door, and he\'s reading out everybody\'s name as if it were a question.', 'Somebody\'s mother has gone to sleep on the bench out there, with her hat on. They\'re all stepping round her.',
    ...(m === 11 ? ['There\'s a paper bell over the door, on account of the season, and a guard to see that nobody takes it.'] : []), ...(m === 0 || m === 1 ? ['They\'ve come through the snow, and you can see it melting off their hats, all along the bench.'] : []), ...(m > 4 && m < 8 ? [`Everybody out there has put on the one good thing that they own, and it's wool, and it's ${MONTHS[m]}.`] : [])];
};
const VISIT = new Inside('pen_visit', {
  stamp: 'VISITING DAY', art: 'bars', waits: 15,
  title: ({ c }) => anew(c, 'pen:vt', ['One chair', 'Visiting day', 'Sunday, from two till three', 'A clean shirt', 'Room for one', 'They\'re in the corridor', 'Through the glass']),
  words: ({ c, w }, pen) => { const h = homeOne(w), n = pen.missed ?? 0; return `${anew(c, 'pen:vx', corridor(w))} Who do you see?${h && n >= 2 ? `\n\n${nm(h)} has come ${n === 2 ? 'twice' : `${numberWord(n)} times`} now, and gone home again.` : ''}`; },
  choices: ({ w }) => callers(w).map((x) => opt(x.k, x.label, x.hint)),
  auto: ({ w }) => usual(w),
  chosen: ({ c }, _pen, key) => visit(c, key as Caller),
});
/** Left to himself he goes round them, and starts at home. */
const usual = (w: World): Caller => { const v = penOf(w)?.visits ?? {}; return callers(w).map((x, i) => ({ k: x.k, n: (v[x.k] ?? 0) + i / 10 })).sort((a, b) => a.n - b.n)[0].k; };

// ---------------------------------------------------------------- the hole

const DARK: Record<string, [string, string, string[]]> = {
  pipe: ['Put your ear to the pipe', 'You\'d hear what they mean to do, the next time that you\'re out in the yard.', ['Two men were talking, three floors up, about where you stand. They might have been in bed with you.', 'It was water for an hour, and then it was a voice, and the voice was saying your name to somebody.', 'They were arguing about who would hold your arms. Neither of them wanted to.', 'A man was telling somebody which door you come out of. He had it right.', 'You got a time of day, and a cough. You\'d know the cough again anywhere.']],
  voice: ['Knock on the wall', 'Somebody is in the next one. He\'s knocking back.', ['One knock is yes. Two is no. It took you all day to find out that he likes horses.', 'He tells you the whole of a film through the wall. He does the music. You never do find out how it ends, because they let him out.', 'He asked for your name, a letter at a time, and that took till supper. He said that he\'d heard of you, and that took till morning.', 'You played draughts with him, each of you on a board that wasn\'t there. He cheats.', 'He\'d been knocking for an hour before you understood that it was a tune. You\'ve had it in your head ever since.']],
  arms: ['Do your press-ups', 'It\'s something to do, and you\'d come out stronger than you went in.', ['You did four hundred. Then you did them again, because you\'d lost count.', 'Your arms shook so much that you spilled the soup. You did fifty more, and licked the floor.', 'You did them until the soup came, and then you did them with the bowl on your back.', 'It was a thousand by the Friday, or by what you\'re calling the Friday.', 'The guard put his eye to the slot to see what the noise was. He asked if you were saying your prayers, and you said that you were.']],
  still: ['Lie there and give them nothing', 'The guards would lose interest in you.', ['He looks through the slot every hour. By Thursday he\'d started saying good night.', 'You were so quiet that somebody came in to see if you had died. He said that he was sorry to have bothered you.', 'He shouted in that there was a fire. Some time later you asked him if he\'d mind shutting the door.', 'They sent the chaplain down, and he sat in the dark with you, and neither of you said a word. He told the guard that it was the best talk he\'d had all year.', 'They\'d been told to write down whatever you said. The page was still white on the last day, and somebody had drawn a cat on it.']],
};
/** What he does with it, and what he has to say for it afterwards. */
function inTheDark({ c, w, rng }: Stage, k: string): string {
  const pen = penOf(w)!, pl = youIn(w)!, my = meOf(pl.inside!); let more = '';
  if (k === 'pipe') pen.heard = true;
  if (k === 'arms') { pl.health = Math.min(100, pl.health + 9); earnJuice(w, pl, 'hole_arms', 3); }
  if (k === 'still') my.scrut = Math.max(0, my.scrut - 22);
  if (k === 'voice') { pen.voice = (pen.voice ?? 0) + 1; if (pen.voice >= 2 && pen.crews.me.men.length < 7) { pen.voice = 0; const used = new Set(Object.values(pen.crews).flatMap((x) => x.men.map((m) => m.n))), n = rng.pick(LAST.irish.filter((x) => !used.has(x))); pen.crews.me.men.push({ id: ++pen.nid, n }); more = ` His name is ${n}. When you're both out he walks across the yard and stands next to you, and that's that.`; } }
  const t = anew(c, `pen:h:${k}`, DARK[k][2]) + more; note(w, t); return t;
}
const HOLE = new Told('pen_hole', {
  stamp: 'THE HOLE', art: 'bars', waits: null,
  formula: new While((s) => !!youIn(s.w) && !!penOf(s.w)), gone: 'They let you out.',
  // the man on the other side of the wall, and the one at the slot
  cast: { man: new Later({ sex: 'm' }) },
  title: ['The dark', 'Nine feet by five', 'You can hear your own eyes', 'The slot', 'Under the kitchen', 'What you\'re calling Thursday'],
  words: ['There\'s no light, and no bed. There\'s a pipe, a slot and a bucket. You\'ve found all the corners. There are four.', 'It could be Tuesday. The soup comes at what you\'ve decided is noon. Somebody a long way off is singing, and he only knows half of it.', 'You lay and listened to the footsteps. The heavy one is on nights. The one who drags his foot is kind, and he leaves the slot open a minute longer than he ought to.', 'There was a button on the floor. You\'ve thrown it, and gone to look for it by hand, about two hundred times. You\'ve lost it now.', 'There\'s something written on the wall, done with a nail. You\'ve been reading it with your finger. It\'s either a prayer or a recipe.', 'You\'ve given the rat a name. You aren\'t going to tell anybody whose.', 'The water runs behind the wall whenever somebody upstairs pulls a chain. You\'ve worked out what time they get up. You\'ve worked out who had the stew.'].map((t) => `${t}\n\nYou've got nothing except time. What do you do with it?`),
  answers: Object.fromEntries(Object.entries(DARK).map(([k, [say, hint, ]]) => [k, { say, hint, tells: (s: Stage) => inTheDark(s, k) }])),
  auto: 'arms',
});
/** Every day that he is inside: only the dark has days in it. */
export function penDaily(c: Ctx) {
  const { w } = c, pen = penOf(w), pl = youIn(w); if (!pen || !pl || w.player.auto || pen.biz === 'auto') return;
  if (!inHole(w)) { pen.dark = undefined; return; }
  if (pen.dark === undefined || w.day - pen.dark >= 8) { pen.dark = w.day; raise(c, 'pen_hole', {}); }
}

// ---------------------------------------------------------------- what he takes home on him

const MARKS: [string, string, string][] = [
  ['scarred', 'There\'s a cut across your cheek, and they\'ve told you that it will always show.', 'cut in the yard'], ['limp', 'The leg has set, more or less. It aches when it\'s going to rain.', 'the knee went, in the yard'], ['badhand', 'Two of the fingers don\'t close. You\'re learning to do your buttons with the other hand.', 'two fingers, in the yard'],
];
export function scar(c: Ctx, p: Person): string { const l = MARKS.filter(([t]) => !has(p, t)); if (!l.length || !c.rng.chance(0.4)) return ''; const [t, say, why] = c.rng.pick(l); gainTrait(c.w, p, t, why); return say; }

// ---------------------------------------------------------------- the gate, and afterwards

const LATER: Record<string, [string, string]> = {
  laundry: ['nerve', 'He ran the laundry. He can carry a safe up a flight of stairs, and he folds beautifully.'], cook: ['presence', 'He was the cook. He\'s got his own knives now.'], clerk: ['acumen', 'He typed the warden\'s letters. He says that he could keep your books, and that he could keep two of them.'],
  medic: ['discretion', 'He was the orderly. He\'s brought his own bag.'], store: ['cunning', 'He kept the store. He\'s already found something on your street that\'s cheaper than it should be.'], mate: ['nerve', 'He stood on your left in the yard, and he took what came from that side.'],
};
/** The door has opened. Whoever he gave his visits to is standing there, or isn't. */
export function atTheGate(c: Ctx, p: Person, how: string) {
  const { w, rng } = c, pen = w.player.pen, k = w.player.corner; if (!pen || w.player.auto) return;
  const served = w.day - pen.stint; w.player.pen = undefined;
  if (how === 'escape' || served < 60) return;
  const used = new Set<string>(), pals = [...pen.keepers.filter((x) => x.role !== 'guard' && x.role !== 'priest' && (x.warm >= 2 || x.st === 'owes')).map((x) => ({ n: x.n, r: x.role as string })), ...pen.crews.me.men.filter((m) => !m.boss && m.pid === undefined).slice(0, 1).map((m) => ({ n: m.n, r: 'mate' }))].filter((x) => !used.has(x.n) && !!used.add(x.n)).slice(0, 2);
  w.player.after = { char: p.id, out: w.day, pals: pals.map((x, i) => ({ ...x, due: w.day + rng.int(70, 200) + i * 260 })) };
  const v = pen.visits ?? {}, h = homeOne(w), m = minderOf(w);
  raise(c, 'pen_gate', { home: h && (v.home ?? 0) >= Math.max(1, Math.floor(served / 200)) ? h.id : -1, left: h?.id ?? -1, old: (v.old ?? 0) >= 2 && oldMan(w) ? 1 : 0, mind: m && k!.minder!.own < 60 ? m.id : -1, keys: pen.keys !== undefined ? 1 : 0, years: Math.round(served / YEAR) }, true);
  if (m) raise(c, 'pen_back', { who: m.id });
  else if (k?.minder) k.minder = undefined;
}
/** Who is on the pavement: the old man if he has been seen to, and the date only matters when nobody is. */
function atTheDoor({ w }: Ctx, x: Cast): Cast {
  const here = (id: number | string | undefined) => isAlive(P(w, Number(id))), pa = Number(x.old) ? oldMan(w)?.id ?? '' : '';
  const alone = !here(x.home) && pa === '' && !here(x.mind);
  return { pa, why: alone ? 1 : '', left: alone ? x.left : '' };
}
const out = (clothes: string) => `They give you back your watch, which has stopped, and ${clothes}.[keys:1? Behind you, all along the wall, men are banging on the windows.|]\n\n[home? {home.full} is there, in {home.his} good coat, holding yours. {home.He} says that you've got thin, and then {home.he} fixes your collar for much longer than it needs.]\n\n[pa? There's a car across the road with its engine running. {pa.full} sent it. The driver has got out and taken his hat off.]\n\n[mind? {mind.full} has brought your chair. {mind.He} thought that you'd laugh.]\n\n[why? There's nobody there. There's a bus stop, and a dog.] [left? You'd written to {left.full} with the date.]`;
const GATE = new Told('pen_gate', {
  stamp: 'THE GATE', art: 'car', waits: null,
  formula: EVENT,
  cast: { home: new Anybody(), left: new Anybody(), mind: new Anybody(), pa: new OldMan(), old: new NotePart(() => 0), keys: new NotePart(() => 0), years: new NotePart(() => 0), why: new NotePart(() => '', true) },
  title: ['The gate', 'Out', 'Your own shoes'],
  words: [[(s) => s.n('years') >= 5, out('a suit that belonged to a younger man')], [(s) => s.n('years') < 5, out('your own shoes')]],
  answers: {
    home: {
      if: 'home', say: 'Go home with {home.him}', hint: 'There\'s supper.',
      does: [(s) => { const h = s.p('home'); s.you.health = Math.min(100, s.you.health + 12); if (h) remember(s.w, h.id, s.you.id, { kind: 'bond', act: 'visit_seen', w: 12 }); }],
      ends: 'You couldn\'t sleep. The bed was too soft, and nobody counted you. About four in the morning you went and lay on the floor, and somebody put a blanket over you and didn\'t say anything.',
    },
    old: {
      if: 'pa', say: 'Get into the car', hint: '{pa.full} would like to look at you.',
      does: [({ w, you }) => { you.standing = Math.min(100, you.standing + 5); cornerOf(w).env.credit = Math.min(100, cornerOf(w).env.credit + 10); gift(w, 160); }],
      ends: '[pa? {pa.full} looked at you for some time, and then held your face in both hands. “You never said a word,” {pa.he} said. There was an envelope under the plate, and nobody mentioned it.]',
    },
    corner: {
      say: 'Walk down your own street', hint: 'Let them see that you\'re back.', does: [({ w }) => deed(w, { love: 5, show: 3 })],
      ends: 'You only meant to walk to the end of it. The barber came out with the towel still over his arm. By the time you got to the corner there were thirty people behind you, and somebody had put a loaf under each of your arms.',
    },
    walk: {
      say: 'Just walk', hint: 'It\'s been a long time since you went further than a wall.', does: [({ w, you }) => { you.health = Math.min(100, you.health + 5); deed(w, { self: 3 }); }],
      ends: 'You walked until it got dark, and then you kept on, because nobody had told you to come in.',
    },
  },
  auto: (s) => (s.n('home') >= 0 ? 'home' : 'corner'),
}, atTheDoor);
const gift = (w: World, n: number) => earn(w, era(w, n), 'an envelope, the day you came home');
/** Whoever is in his chair, and is still there to be asked to get out of it. */
const seated = (s: Stage) => s.there('who') && !!s.w.player.corner?.minder;
const owns = (lo: number, hi = 101) => (s: Stage) => seated(s) && s.n('own') >= lo && s.n('own') < hi;
/** He gets out of it, one way or another. */
const rise = ({ w }: Stage) => { w.player.corner!.minder = undefined; };
const poor = (s: Stage) => purse(s.w) < s.n('price') || undefined;
const thanks = (s: Stage, t: number) => remember(s.w, s.p('who')!.id, s.you.id, { kind: 'debt', act: 'table_helped', w: t });
const handsOver = (s: Stage, line: string) => { const kept = s.n('kept'); if (kept) earn(s.w, kept, `${line} ${nm(s.p('who'))}`); };
const GETS_UP: Outcome = {
  does: [(s) => { deed(s.w, { fear: 7 }); handsOver(s, 'taken back from'); }],
  ends: 'It went quiet. You\'d spent all that time in a place where you learn how to stand, and {who.he} hadn\'t. {who.He} got up.[kept? {who.He} left $\{kept} on the table without being asked.|]',
};
const BACK = new Told('pen_back', {
  stamp: 'YOUR TABLE', art: 'table', waits: null,
  formula: new While(seated), gone: 'You sat down.',
  cast: { who: new Anybody(), own: new NotePart(() => 0, true), kept: new NotePart(() => '', true), long: new NotePart(() => '', true), price: new NotePart(() => 0) },
  title: [[seated, '{who.full} is in your chair'], [(s) => !seated(s), 'Your chair']],
  words: [
    [(s) => !seated(s), 'It was empty, and somebody had dusted it.'],
    [owns(65), '{who.full} doesn\'t get up. There are four men behind {who.him} that you\'ve never seen before.\n\n“We\'ve made some changes,” {who.he} says. [kept? You can see some of the changes. They\'re on {who.his} fingers.|]'],
    [owns(35, 65), '{who.full} gets up, but not at once.\n\n“They\'re used to me now,” {who.he} says. “I\'ve been [long?years|months] learning their names. I thought that maybe there\'d be something in it for me.”'],
    [owns(0, 35), '{who.full} is standing up before you\'re through the door. The book is on the table, with a pencil in it, and every page is added up.\n\n“It\'s all there,” {who.he} says. “I never sat in the good chair.” There\'s dust on it.'],
  ],
  answers: {
    ok: { if: (s) => !seated(s), say: 'Sit down', ends: 'You sat down.' },
    pay: {
      if: seated, shut: poor, say: 'Give {who.him} $\{price}, in front of people', hint: '{who.He}\'d be proud of it.',
      does: [rise, (s) => { spend(s.w, s.n('price'), `to ${nm(s.p('who'))}, for minding your corner`); thanks(s, 14); handsOver(s, 'handed over by'); }],
      ends: '{who.He} counted it later, where nobody could see.[kept? In the morning there was a cigar box on your table with $\{kept} in it, and no note.|] {who.He}\'d do it again.',
    },
    share: {
      if: owns(35), say: 'Let {who.him} keep what {who.he}\'s made', hint: 'You\'d get the chair and nothing that went with it.',
      does: [rise, (s) => { thanks(s, 10); s.p('who')!.wealth += s.n('kept'); deed(s.w, { love: 2, fear: -3 }); }],
      ends: '“That\'s fair,” {who.he} said. Everybody in the room thought that it was more than fair, and some of them were working out what they might ask for.',
    },
    out: {
      if: owns(35), say: '“Get up.”',
      hint: [[owns(65), 'It could go badly. {who.He} has got friends in the room.'], [(s) => !owns(65)(s), '{who.He}\'d get up. {who.He}\'d remember it.']],
      does: [rise, (s) => remember(s.w, s.p('who')!.id, s.you.id, { kind: 'humiliation', act: 'table_refused', w: 14 })],
      goes: [
        { when: (s) => s.n('own') < 65, ...GETS_UP },
        { odds: (s) => Math.min(0.85, 0.35 + skill(s.you, 'nerve') * 0.03), ...GETS_UP },
        {
          does: [({ w, you }) => { you.health = Math.max(10, you.health - 14); you.standing = Math.max(0, you.standing - 4); deed(w, { fear: -5 }); }],
          ends: '{who.He} didn\'t get up. One of the four walked you to the door, with your arm up behind your back, and told you to come again when you\'d rested. You came again on the Thursday, early, with a chair leg. You\'ve got your corner. You\'ve got a cracked rib as well, and people know about both.',
        },
      ],
    },
    thank: {
      if: owns(0, 35), say: 'Shake {who.his} hand', hint: 'And sit down in the good chair.',
      does: [rise, (s) => { thanks(s, 6); handsOver(s, 'handed over by'); }],
      ends: 'You sat down. It creaked in the same place.',
    },
  },
  auto: (s) => (s.n('own') >= 35 ? 'share' : 'thank'),
}, ({ w }, x) => { const m = w.player.corner?.minder; return { own: m?.own ?? 0, kept: Math.round(m?.kept ?? 0) || '', long: m && w.day - m.since > 500 ? 1 : '', price: era(w, 150), who: x.who }; });

/** He has come in off the pavement, and lives here now. */
function takeOn(s: Stage) {
  const { c, w, rng, x } = s, n = String(x.n);
  const her = ((Object.keys(LAST) as Heritage[]).find((h) => LAST[h].includes(n)) ?? 'anglo'), hood = cornerOf(w).hood, house = newHouseFor(c, her, hood), sk = (LATER[String(x.r)]?.[0] ?? 'nerve') as 'nerve';
  const p = makePerson(c, { sex: 'm', age: rng.int(27, 46), heritage: her, houseId: house.id, last: n, hood, tier: 'full', role: x.r === 'clerk' ? 'clerk' : x.r === 'mate' ? 'enforcer' : 'runner' }); house.name = n; house.head = p.id;
  p.skills[sk] = Math.min(18, Math.max(12, p.skills[sk] + 4)); gainTrait(w, p, 'didtime', 'inside, with you'); remember(w, p.id, me(w).id, { kind: 'bond', act: 'did_time_with', w: 24 }); cornerOf(w).won[p.id] = w.day + 12 * YEAR; deed(w, { friends: 5, love: 2 });
  chron(w, { kind: 'action', text: `${nm(p)}, who did time with you, came to live on your street.`, people: [me(w).id, p.id], houses: [me(w).houseId], weight: 1, public: false });
  x.man = p.id;
}
const FRIEND = new Told('pen_friend', {
  stamp: 'FROM INSIDE', art: 'street', waits: 40,
  formula: EVENT,
  cast: { n: new NotePart(() => ''), r: new NotePart(() => ''), man: new Later({ sex: 'm' }), price: new NotePart(() => 0) },
  title: ['{n} is standing outside', '“You said to look you up”'],
  words: `{n} has been across the road since the morning, in a suit that they gave him at the gate. ${Object.entries(LATER).map(([k, [, t]]) => `[r:${k}? ${t}|]`).join('')}\n\n“I wasn't sure that you'd know me,” he says, “with a hat on.”`,
  answers: {
    work: {
      say: '“Come in. You\'re working for me.”', hint: 'He\'d take any post that you gave him, at any place of yours, and he\'d remember why.', does: [takeOn],
      ends: '{man.full} came in and stood with {man.his} back to the wall, where {man.he} could see both doors. You were standing there too. It took a minute for either of you to notice.\n\nHe lives on your street now. {man.He}\'d say yes to any post you offered {man.him}.',
    },
    money: {
      shut: poor, say: 'Give him $\{price} and a train ticket', hint: 'It would square it.',
      does: [(s) => { spend(s.w, s.n('price'), `a train ticket for ${s.x.n}`); deed(s.w, { love: 2 }); }],
      ends: 'He looked at it. “I\'ve got a sister in the country,” he said. “I always said I had. I might go and see if it\'s true.”',
    },
    no: {
      say: '“That was in there.”', hint: 'He\'d go. People would hear of it.', does: [({ w }) => deed(w, { self: 4, love: -3 })],
      ends: 'He nodded for a while. “No,” he said. “That\'s right.” He shook your hand, and he had gone before you\'d thought of anything else to say.',
    },
  },
  auto: 'work',
}, ({ w }) => ({ price: era(w, 60) }));

/** Every month: the visits and the empty chair while he is in, and after that whoever has got out behind him. */
export function homeMonthly(c: Ctx) {
  const { w } = c, a = w.player.after, pen = penOf(w);
  if (a && a.char !== w.player.charId) w.player.after = undefined;
  else if (a && !isInside(w, me(w))) { const x = a.pals.find((y) => y.due <= w.day); if (x) { a.pals = a.pals.filter((y) => y !== x); raise(c, 'pen_friend', { n: x.n, r: x.r }); } }
  const k = w.player.corner;
  // over the wall, out in a week, or dead in there: whoever was minding it just gets up
  if (k?.minder && !youIn(w) && !w.pending.some((d) => d.kind === 'pen_back')) { if (k.minder.kept) earn(w, Math.round(k.minder.kept), 'left in the drawer at your corner'); k.minder = undefined; }
  if (!pen || !youIn(w)) return;
  if (k?.minder && !minderOf(w)) { note(w, 'Your chair is empty again. The one who was minding it can\'t.'); k.minder = undefined; pen.minded = undefined; }
  if (!k?.minder && !pen.minded && hasCorner(w) && minders(w).length) { pen.minded = true; if (pen.biz === 'auto') appoint(w, minders(w)[0]); else raise(c, 'pen_minder', {}); }
  if (pen.month % 2 === 0 && !inHole(w) && callers(w).length > 1) { if (pen.biz === 'auto') visit(c, usual(w)); else raise(c, 'pen_visit', {}); }
}
export function tellMinder(w: World, way: string): string {
  const m = w.player.corner?.minder, p = minderOf(w); if (!m || !p || !(way in MANNERS)) return ''; if (m.word === undefined || w.day - m.word > 62) return `You'd have to see ${him(p)} first.`;
  m.told = way as Manner; m.word = undefined; const t = `You told ${nm(p)} how you want it done. ${He(p)} nodded all the way through.`; note(w, t); return t;
}
/** Somebody who has been out of the yard tells him what is coming, before he goes. */
export const whisperer = (pen: Pen) => pen.keepers.find((x) => (x.role === 'guard' || x.role === 'medic' || x.role === 'priest') && (x.warm >= 2 || x.st === 'owes'));
export const askRound = (w: World): boolean => { const pen = penOf(w); if (!pen) return false; if (!whisperer(pen)) { if (pen.smokes < 2) return false; pen.smokes -= 2; } pen.heard = true; return true; };
export const HOME_LETTERS = [MINDER, RAID, VISIT, HOLE, GATE, BACK, FRIEND];
