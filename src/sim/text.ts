// The prose. Short sentences, concrete, quiet. Never winks.
import { dateOf, MONTHS, YEAR } from './calendar';
import { HOODS, ROLES, VENUES } from './data/places';
import type { Rng } from './rng';
import type { DeathNote, Memory, Person, World } from './types';
import { bookWords, whatDone } from './favours';
import { age, isAlive, kinLabel, P } from './world';
import { titleOf } from './data/titles';
import { rules } from './ext';

export const monthYear = (day: number) => { const t = dateOf(day); return `${MONTHS[t.m]} ${t.y}`; };
export const yearOfDay = (day: number) => dateOf(day).y;

/** "a" or "an", by the sound of the next word: an agent, an official, a clerk. */
/** By the sound of it: an apple, a union, an honest man. */
export const an = (word: string): string => (/^(?:hour|honest|heir|(?!uni[^mn]|eu|one\b|us[eu])[aeiou])/i.test(word) ? 'an' : 'a');

export function nm(p: Person | undefined): string {
  if (!p) return 'someone';
  return p.nick ? `${p.first} "${p.nick}" ${p.last}` : `${p.first} ${p.last}`;
}
export const first = (p: Person | undefined) => (p ? p.first : 'someone');
export const He = (p: Person) => (p.sex === 'm' ? 'He' : 'She');
export const he = (p: Person) => (p.sex === 'm' ? 'he' : 'she');
export const his = (p: Person) => (p.sex === 'm' ? 'his' : 'her');
export const His = (p: Person) => (p.sex === 'm' ? 'His' : 'Her');
export const him = (p: Person) => (p.sex === 'm' ? 'him' : 'her');
/** Something is his, or hers. */
export const theirs = (p: Person) => (p.sex === 'm' ? 'his' : 'hers');
export const man = (p: Person) => (p.sex === 'm' ? 'man' : 'woman');

export function street(w: World, rng: Rng, hood: number): string {
  const H = HOODS[hood] ?? HOODS[0];
  void w;
  return rng.pick(H.streets);
}
export function venueDef(w: World, rng: Rng) {
  const yr = dateOf(w.day).y;
  const pool = VENUES.filter((v) => !v.from || v.from <= yr);
  return rng.pick(pool);
}
export function venue(w: World, rng: Rng, hood: number): string {
  return venueDef(w, rng).at.replace('{street}', street(w, rng, hood));
}
/** An ordinary moment that fits the place. */
export function momentAt(rng: Rng, place: string, p: Person): string {
  const v = VENUES.find((x) => place.startsWith(x.at.split('{street}')[0]));
  const m = v ? rng.pick(v.moments) : rng.pick(MOMENTS);
  if (p.sex === 'f') return m.replace(/\bhis wife\b/g, 'her husband').replace(/\bin his undershirt\b/g, 'in her slip').replace(/\bhis\b/g, 'her').replace(/\bhe\b/g, 'she');
  return m.replace(/\bhis\b/g, his(p)).replace(/\bhe\b/g, he(p));
}
export const hoodName = (w: World, hood: number) => w.hoods[hood]?.name ?? 'the city';

/** An associate who has proved himself: money earned, a score pulled or a body dropped. The street calls him an earner. */
export const isSenior = (p: Person) => p.rank === 'associate' && (p.standing >= 17 || p.kills >= 1 || (p.scores ?? 0) >= 3);
export const rankWord = (p: Person) => (p.rank === 'associate' ? (isSenior(p) ? 'senior associate' : 'associate') : p.rank === 'none' ? 'outside the life' : p.rank);

/** What a man's rank is called in his own outfit: a Red Pole in a triad, a controller in the numbers bank, a capo in a Family.
 *  The rank underneath is the same. With no world to look the outfit up, or no outfit, it is the plain word. */
export function rankName(w: World | undefined, p: Person): string {
  const h = w && p.outfitId !== null ? w.outfits[p.outfitId]?.heritage : undefined;
  return (p.rank !== 'none' && titleOf(h, p.rank)?.one) || p.rank;
}
/** "the boss", "a capo", "an associate": the rank with its article, in the outfit's own words. */
export function rankPhrase(w: World | undefined, p: Person): string {
  if (p.rank === 'none') return 'nobody, yet';
  const n = rankName(w, p);
  return p.rank === 'boss' || p.rank === 'underboss' || p.rank === 'consigliere' ? `the ${n}` : `${an(n)} ${n}`;
}
const YOUR_CAPO = /\b([Yy])our (?:own )?capo\b/g;
/** A capo and the men above him have no "your capo". A letter that says so is put right for them: the man above a capo, an underboss or a
 *  consigliere is the boss, and a boss has an underboss to speak of, or nobody. Letters are written for the commonest reader, a soldier. */
export function notYourCapo(rank: string | undefined, s: string): string {
  if (!s || !rank || !['capo', 'underboss', 'consigliere', 'boss'].includes(rank)) return s;
  const to = rank === 'boss' ? 'underboss' : 'boss';
  return s.replace(YOUR_CAPO, (_m, y: string) => (y === 'Y' ? (rank === 'boss' ? 'Your underboss' : 'The boss') : (rank === 'boss' ? 'your underboss' : 'the boss')));
}
/** A letter written in the Italian words ("your capo", "the consigliere"), put into the words of the player's own outfit.
 *  Only the three words that mean nothing else are touched, and only in the player's outfit: the rest of a letter is left alone. */
export function ownWords(w: World, s: string): string {
  const pl = w.people[w.player.charId], o = pl && pl.outfitId !== null ? w.outfits[pl.outfitId] : undefined;
  if (!s) return s;
  // a man whose capo is dead or gone, or who never had one, has somebody else to answer to, or nobody
  const over = pl && pl.capo !== undefined && pl.capo !== pl.id ? w.people[pl.capo] : undefined, low = pl && !['capo', 'underboss', 'consigliere', 'boss'].includes(pl.rank);
  const above = rules.above(w) ?? (low && (!over || over.died !== undefined) ? (o && pl.rank !== 'none' ? 'the boss' : 'whoever has work to give') : undefined);
  s = above ? s.replace(YOUR_CAPO, (_m, y: string) => (y === 'Y' ? Cap(above) : above)) : notYourCapo(pl?.rank, s);
  if (!o || o.heritage === 'italian' || !s) return s;
  const pick = (rank: 'capo' | 'consigliere' | 'underboss', plural: boolean, up: boolean) => { const t = titleOf(o.heritage, rank); const x = t ? (plural ? t.many : t.one) : rank; return up ? x.charAt(0).toUpperCase() + x.slice(1) : x; };
  return s
    .replace(/\b([Aa])n? (capo|consigliere|underboss)\b/g, (_m, a: string, r: string) => { const x = pick(r as 'capo', false, false); return `${a === 'A' ? 'A' : 'a'}${/^[aeiou]/i.test(x) ? 'n' : ''} ${x}`; })
    .replace(/\b(capo|consigliere|underboss|consiglieri)(s|es)?\b/gi, (m: string, r: string, suf: string | undefined) => { const k = r.toLowerCase(); return pick((k === 'consiglieri' ? 'consigliere' : k) as 'capo', !!suf || k === 'consiglieri', m[0] !== m[0].toLowerCase()); });
}
export function roleLabel(p: Person, w?: World): string {
  if (p.rank === 'associate') return `${isSenior(p) ? 'senior ' : ''}${rankName(w, p)}, ${ROLES[p.role]?.label ?? p.role}`;
  if (p.rank !== 'none') return rankName(w, p);
  const at = p.conn && w?.venues.find((v) => v.id === p.conn!.venue);
  return `${ROLES[p.role]?.label ?? p.role}${at ? `, with a post at ${at.name}` : ''}`;
}

/** The same, and who it is with: a list of names should say whose man each of them is. */
export function postLabel(p: Person, w: World): string {
  const o = p.outfitId !== null && p.rank !== 'none' ? w.outfits[p.outfitId] : undefined;
  if (!o) return roleLabel(p, w);
  return `${p.rank === 'associate' && isSenior(p) ? 'senior ' : ''}${rankName(w, p)} of ${o.name}${p.rank === 'associate' ? `, ${ROLES[p.role]?.label ?? p.role}` : ''}`;
}

export function numberWord(n: number): string {
  const W = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
  return n <= 20 ? W[n] : String(n);
}
/** Writes a line that was drafted about a man so it is true of this person: he, his, him and "the man" follow their sex. For lines about exactly one person. */
export function agree(text: string, p: Person | undefined): string {
  if (!p || p.sex === 'm') return text;
  return text.replace(/\b(He|he)\b/g, (m) => (m === 'He' ? 'She' : 'she')).replace(/\b(His|his)\b/g, (m) => (m === 'His' ? 'Her' : 'her'))
    .replace(/\bhimself\b/g, 'herself').replace(/\bhim\b/g, 'her').replace(/\b(T|t)he man\b/g, (_m, t: string) => `${t}he woman`);
}
/** An action or a hint written for anybody, on the page of somebody: {he} {him} {his} {theirs}, and {He} {His} to open a sentence. */
export const whom = (s: string, p: Person) => (s.includes('{') ? s.replace(/\{(he|him|his|theirs|He|His)\}/g, (_m, k: string) => (k === 'he' ? he(p) : k === 'him' ? him(p) : k === 'his' ? his(p) : k === 'theirs' ? (p.sex === 'm' ? 'his' : 'hers') : k === 'He' ? He(p) : p.sex === 'm' ? 'His' : 'Her')) : s);
/** A family by its name, all of them together: the Earlys, the Brookses. */
export const folk = (last: string) => `${last}${/(s|x|z|ch|sh)$/i.test(last) ? 'es' : 's'}`;
export const Cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const MOMENTS = [
  'with a hot towel on his face', 'buying bread for his mother', 'between the soup and the veal', 'after the photographs at a christening, still holding the cake',
  'paying a nickel for his newspaper', 'coming out of early Mass with a candle stub in his pocket', 'on his way home from the piers, humming', 'in the middle of a card game he was winning, which nobody forgave',
  'while his coffee was still too hot to drink', 'bent over, tying his shoe', 'counting the day\'s envelopes with a wet thumb', 'arguing about a horse that had already run',
];
const AFTERMATH = [
  'The patrolman on the beat heard nothing, and was very firm about it.', 'The barber, who has a window on the whole street, said he had been in the back, doing a customer. Nobody asked which customer.', 'Nobody on the block saw a thing. Forty people could have drawn you the car.',
  'His hat was found a little way off, brim up, like he had set it down to rest.', 'The newspapers gave it four lines on page nine, under a sale on mattresses.', 'His wife was told by a priest before the police arrived, which tells you who got there first.',
  'The car was found burned on the landfill road two days later, and the radio still worked.', 'Somebody left the radio playing, and a ballgame went on over him till the ninth.',
  'By lunch the butcher had it that he owed money, and the baker had it that he owed a woman. Both of them were selling it by the pound.',
];

export function murderText(w: World, rng: Rng, victim: Person, believed: Person | undefined, place: string, publicKnown: boolean, truth: Person): string {
  const a = age(w, victim);
  const moment = momentAt(rng, place, victim);
  const opener = rng.pick([
    `${nm(victim)}, ${a}, was shot ${place}, ${moment}.`,
    `${nm(victim)} was killed ${place}, ${moment}. It was over before anybody got out of a chair.`,
    `They found ${nm(victim)} ${place} on a ${rng.pick(['Monday', 'Tuesday', 'Thursday', 'Sunday'])} morning, with one shoe off. ${He(victim)} was ${a}.`,
  ]);
  const after = rng.pick(AFTERMATH).replace(/\bHis\b/g, His(victim)).replace(/\bhis\b/g, his(victim));
  let blame: string;
  if (publicKnown) blame = `Everybody knows it was ${nm(truth)}. Try getting anybody to say so to a cop.`;
  else if (believed && believed.id !== truth.id) blame = `On ${rng.pick(['the street', 'the piers', 'the avenue', 'the stoops'])} they are saying it was ${nm(believed)}'s doing, and ${nm(believed)}, who is no fool, is not saying different.`;
  else if (believed) blame = `On the street they say ${nm(believed)}, and then they find something interesting to look at on the pavement.`;
  else blame = 'Nobody will say whose men they were. Ask around and see how fast the street gets deaf.';
  return `${opener} ${after} ${blame}`;
}

export function failedHitText(rng: Rng, target: Person, place: string): string {
  return rng.pick([
    `Two men fired at ${nm(target)} ${place}. ${He(target)} lived. ${He(target)} was back at work the following week with ${his(target)} arm in a sling, and the street was calling ${him(target)} lucky. By Saturday ${he(target)} believed it, and was buying drinks on the strength of it.`,
    `Someone tried to kill ${nm(target)} ${place}. The first shot took a piece out of the doorframe and the second took the window of a dry cleaner's. ${He(target)} has not sat with ${his(target)} back to a door since, and sleeps with the light on, and tells people it is the cat.`,
  ]);
}

export function slapText(rng: Rng, actor: Person, target: Person, place: string, n: number): string {
  return rng.pick([
    `${nm(actor)} slapped ${nm(target)} across the face ${place}, hard enough to hear from the street. ${Cap(numberWord(n))} people saw it, and by Sunday so had the rest of the neighbourhood, with improvements.`,
    `${Cap(place)}, in front of ${numberWord(n)} people, ${nm(actor)} told ${nm(target)} what ${he(actor)} thought of ${him(target)}, and then what ${he(actor)} thought of ${his(target)} mother. ${first(target)} said nothing. Everybody noticed ${he(target)} said nothing, and everybody will be waiting to see what ${he(target)} says later.`,
    `${nm(actor)} took ${nm(target)} by the collar ${place} and talked to ${him(target)} like a child who had wet the bed. ${Cap(numberWord(n))} people pretended to be deaf, and one of them went on stirring a cup of coffee for a full minute after the sugar was gone.`,
  ]);
}

export function beatingText(rng: Rng, actor: Person, target: Person, place: string): string {
  const hurt = rng.pick(['broke three of his ribs', 'broke his hand in a car door', 'broke his jaw', 'put him in St. Vincent\'s for a month', 'cracked his skull against a bumper']).replace(/\bhis\b/g, his(target)).replace(/\bhim\b/g, him(target));
  return rng.pick([
    `${nm(actor)}'s boys caught ${nm(target)} ${place} and ${hurt}. They left ${his(target)} wallet in ${his(target)} pocket, with the money still in it, so nobody would mistake it for a robbery. It was a message, and the post office had nothing to do with it.`,
    `${nm(target)} was beaten ${place}. The men who did it ${hurt}, and one of them stopped to straighten ${his(target)} hat, like a valet. Everybody knows whose men they were. Nobody is going to say it out loud.`,
  ]);
}

/** A good turn, for the record. `what` is about the one who owes, as his and him. */
export function favourText(rng: Rng, giver: Person, receiver: Person, what: string): string {
  const named = what.replace(/\bhis\b/g, `${nm(receiver)}'s`).replace(/\bhim\b/g, nm(receiver));
  return rng.pick([
    `${nm(giver)} ${named}. ${He(giver)} would not take the envelope ${first(receiver)} brought round, and ${first(receiver)} walked home with it, thinking.`,
    `${nm(giver)} ${named}. ${first(receiver)} sent a ham at Easter, a big one, with a ribbon.`,
    `${nm(giver)} ${named}. Nobody wrote it down. ${first(receiver)} could tell you the date.`,
  ]);
}

const CHURCH: Record<string, string[]> = {
  italian: ['St. Agatha\'s', 'Our Lady of the Piers', 'St. Lucy\'s on Mulberry', 'the church of the Holy Rosary'],
  irish: ['St. Brendan\'s', 'St. Columba\'s', 'Our Lady of Sorrows', 'St. Malachy\'s'],
  jewish: ['the Grand Street synagogue', 'Beth Hamedrash on Hester Street', 'the shul on Calder Avenue'],
  black: ['Mount Olive Baptist', 'Mother Zion on the Terrace', 'Abyssinian Hall'],
  puertorican: ['La Milagrosa', 'St. Cecilia\'s', 'Our Lady of Guadalupe on Fourteenth'],
  chinese: ['the Mott Haven benevolent hall', 'the Church of the Transfiguration'],
  russian: ['the Sea Gate synagogue', 'St. Nicholas on the Parade'],
  anglo: ['Trinity on Exchange Hill', 'St. Bart\'s', 'Grace Church'],
  colombian: ['Our Lady of Sorrows in Corona', 'St. Leo\'s'],
  dominican: ['La Altagracia on the Avenue', 'St. Rose of Lima'],
  albanian: ['St. Paul\'s Albanian church', 'the mosque on Kestrel Avenue'],
};
export const weddingPlace = (rng: Rng, h: string) => rng.pick(CHURCH[h] ?? CHURCH.anglo);

/** How a violent death reads in an obituary, from where and what the man was doing. Empty if nothing is known beyond the cause. */
function violentClause(rng: Rng, p: Person, cause: string, note: DeathNote | undefined, a: number): string {
  const at = note?.place ? ` ${note.place}` : '';
  if (note?.scene === 'job') return rng.pick([`${nm(p)} was killed on a job${at}, aged ${a}.`, `${nm(p)} did not come home from a job${at}. ${He(p)} was ${a}.`, `${nm(p)}, ${a}, died on a job${at}. The others brought ${him(p)} home themselves, and the doctor was not told.`]);
  if (note?.scene === 'defence') return rng.pick([`${nm(p)}, ${a}, was shot dead${at}, on a hit that went wrong.`, `${nm(p)} went${at} to kill a man and was killed instead, aged ${a}.`]);
  if (cause === 'beating') return `${nm(p)}, ${a}, was beaten to death${at}.`;
  if (cause === 'shot by the police') return `${nm(p)}, ${a}, was shot by the police${at}.`;
  if (cause === 'murder' || cause.startsWith('killed') || cause.startsWith('shot')) return `${nm(p)}, ${a}, ${cause === 'murder' ? 'was shot' : 'was ' + cause}${at}.`;
  return '';
}

export function obituary(w: World, rng: Rng, p: Person, cause: string, note?: DeathNote): string {
  const a = age(w, p);
  const where = hoodName(w, p.hood);
  if (cause === 'war') return `${nm(p)} of ${where} was killed in the war, aged ${a}. ${rng.pick([`${His(p)} mother keeps the flag on the piano and dusts it before the saints.`, `${His(p)} name is on the plaque at the parish hall.`, `${He(p)} is buried overseas, among the men ${he(p)} served with, and a long way from a decent plate of macaroni.`])}`;
  const what = p.rank !== 'none' && p.outfitId !== null
    ? rng.pick([`${He(p)} had been ${p.rank === 'boss' ? 'at the head of the table' : 'with the ' + (w.outfits[p.outfitId]?.name.replace(/^the /, '') ?? 'outfit')} for many years.`, `${He(p)} was ${rankPhrase(w, p)} to the end, and never once missed a Sunday.`])
    : p.role === 'homemaker' ? `${He(p)} kept house on ${street(w, rng, p.hood)} for ${numberWord(Math.min(20, Math.max(2, Math.floor(a / 3))))} years.`
      : p.role === 'idle' ? `${He(p)} had been out of work, and was at the hiring hall by six every morning regardless.`
      : p.role === 'retired' || p.role === 'child' ? `${He(p)} lived on ${street(w, rng, p.hood)}.`
        : rng.pick([`${He(p)} was ${an(roleLabel(p))} ${roleLabel(p)}.`, `${He(p)} was ${an(roleLabel(p))} ${roleLabel(p)} on ${street(w, rng, p.hood)} for many years.`]);
  const violent = (note?.scene || cause === 'murder' || cause === 'beating' || cause.startsWith('killed') || cause.startsWith('shot')) ? violentClause(rng, p, cause, note, a) : '';
  if (violent) {
    const kidsN = p.children.filter((id) => { const k = w.people[id]; return !!k && isAlive(k); }).length;
    return `${violent} ${what} ${kidsN ? `${He(p)} leaves ${numberWord(kidsN)} ${kidsN === 1 ? 'child' : 'children'}.` : ''}`.trim();
  }
  const causeLine = cause === 'illness' ? rng.pick(['after a long illness, and a longer argument with the doctor', 'of a fever that would not break, with the priest in the kitchen', 'of his heart, in his sleep, with the radio on'])
    : cause === 'age' ? rng.pick(['in his sleep', 'in his chair by the window, with the paper on his knee', 'surrounded by his family, who were arguing about the will'])
    : cause === 'accident' ? rng.pick(['in a fall on the pier, off a plank he had been warned about', 'when a bread truck lost its brakes on the hill', 'in a fire on the third floor, where the landlord had nailed the stairs shut'])
    : 'suddenly';
  const kids = p.children.filter((id) => { const k = w.people[id]; return !!k && isAlive(k); }).length;
  const survivors = kids ? `${He(p)} leaves ${numberWord(kids)} ${kids === 1 ? 'child' : 'children'}.` : '';
  return `${nm(p)} died ${causeLine.replace(/\bhis\b/g, his(p)).replace(/\bhe\b/g, he(p)).replace(/\bhim\b/g, him(p))} in ${where}, aged ${a}. ${what} ${survivors}`.trim();
}

/** A memory, phrased for a dossier. `you` means the holder is the reader. */
/** Lines for acts an extension adds: {who} did it, {you} remembers it (`your`, `You`), in {yr}. */
export const MORE_LINES: Record<string, string> = {};
/** Fills in the two people of such a line. `place`: at the head of a sentence, doing something ("and {who} paid"), or having it done. */
function withPeople(line: string, say: (key: string, place: 'head' | 'does' | 'done', again: boolean) => string): string {
  let who = 0;
  return line.replace(/\{(who|you|You|yourself|yours|your)\}('s\b)?/g, (x, k: string, own: string | undefined, at: number) => {
    const before = line.slice(0, at), after = line.slice(at + x.length);
    if (own && k === 'who') { const t = say('whose', 'done', who++ > 0); return at ? t : t.charAt(0).toUpperCase() + t.slice(1); }
    const place = /(^|[.!?]["”]? +)$/.test(before) ? 'head' : /\b(?:and|but|that|when|if|because|where|what|until|while|before|after|as|since|how|why|which|so|than|once)\s+$|, $/.test(before) && /^ (?!(?:and|or|in|at|to|for|with|on|before|after|about|down|up|out|off|back|again|twice|once|by|from|of|so)\b)\w/.test(after) || /^(?:'d| (?:didn't|did|had|hadn't|was|wasn't|were|has|would|wouldn't|could|couldn't|never))\b/.test(after) ? 'does' : 'done';
    return say(k, place, k === 'who' && who++ > 0);
  });
}
export function memoryLine(w: World, holder: Person, m: Memory, you: boolean): string {
  const subj = w.people[m.subject];
  const orig = P(w, m.orig);
  const victim = P(w, m.victim);
  const yr = yearOfDay(m.day);
  // on somebody else's page, what the player did is told to the player: "You put him on a weekly in 1931"
  const yours = subj.id === w.player.charId && subj.id !== holder.id && !(orig && orig.id !== subj.id);
  const his = (p: Person) => (yours && p.id === subj.id ? 'your' : hisOf(p)), him = (p: Person) => (yours && p.id === subj.id ? 'you' : himOf(p)), he = (p: Person) => (yours && p.id === subj.id ? 'you' : heOf(p));
  const kin = victim && victim.id !== holder.id ? (kinLabel(w, holder, victim) ?? null) : null;
  /** The same one, doing something: "he", where vref says "him". */
  const vsub = !victim || victim.id === holder.id ? (you ? 'you' : he(holder)) : victim.id === w.player.charId ? 'you' : nm(victim);
  const vref = victim ? (victim.id === holder.id ? (you ? 'you' : him(holder)) : victim.id === w.player.charId ? 'you' : kin ? `${you ? 'your' : his(holder)} ${kin} ${victim.first}` : nm(victim)) : (you ? 'you' : him(holder));
  const doer = orig && orig.id !== subj.id ? `${nm(orig)}, ${subj.sex === 'm' ? 'whose blood ' + subj.first + ' carries' : 'of ' + subj.first + '\'s blood'},` : yours ? 'You' : nm(subj);
  // the same two people inside a sentence, for the lines that do not start with the one who did it
  const dm = yours ? 'you' : nm(subj), hm = you ? 'you' : him(holder), hs = you ? 'your' : his(holder), hh = you ? 'you' : he(holder), Hh = you ? 'You' : He(holder);
  const pair = you ? `You and ${nm(subj)}` : yours ? `You and ${he(holder)}` : `${nm(subj)} and ${he(holder)}`;
  const vposs = vref === 'him' ? 'his' : vref === 'her' ? 'her' : vref === 'you' ? 'your' : `${vref}'s`, vnom = vref === 'him' ? 'he' : vref === 'her' ? 'she' : vref;
  const at = m.place ? ` ${m.place}` : '';
  const heard = m.inherited ? (you ? ' You were told this at the family table.' : ` ${He(holder)} was raised on the story.`) : '';
  // a good turn is remembered in its own words, and by a son in his father's name
  if (m.what) {
    const forWhom = victim ?? holder;
    const said = forWhom.id === holder.id ? bookWords(m.what, holder, you ? holder.id : undefined) : whatDone(m.what, forWhom, undefined, vref);
    return `${doer} ${said} in ${yr}.${m.act === 'saved_life' ? ` There is no paying that back, and ${you ? 'you know' : `${he(holder)} knows`} it.` : ''}${heard}`;
  }
  const tbl: Record<string, string> = {
    killed_kin: `${doer} killed ${vref}${at} in ${yr}. The family set a place at the table for the dead, and a long memory for the rest.`,
    crippled_kin: `${doer} crippled ${vref} over a debt in ${yr}.`,
    stole_racket: `${doer} took the bread out of ${vposs} mouth in ${yr}, and has been seen eating it.`,
    slapped_public: `${doer} humiliated ${vref}${at} in front of ${m.witnesses > 1 ? `${numberWord(m.witnesses)} people` : 'one person, who told the rest'} in ${yr}.`,
    insulted: `${doer} said something about ${vref} in ${yr} that got repeated at every table in the neighbourhood.`,
    beat: `${doer} had ${vref} beaten${at} in ${yr}.`,
    beat_kin: `${doer} had ${vref} beaten${at} in ${yr}.`,
    plotted_murder: `${doer} plotted to kill ${vref} in ${yr}. Men who plot that kind of thing eat very little at dinner.`,
    tried_to_kill: `${doer} tried to kill ${vref}${at} in ${yr}, and missed, and has been looking over ${his(subj)} shoulder at every corner since.`,
    gave_up_plot: `${doer} warned the intended victim of ${you ? 'your' : his(holder)} plan in ${yr}, and went home and was sick in the sink.`,
    warned: `${doer} warned ${vref} of a plot against ${you ? 'your' : his(holder)} life in ${yr}, by telephone, from a booth, with a handkerchief over the mouthpiece.`,
    favour: `${doer} did ${vref} a favour in ${yr}. It is on the books, and so is the interest.`,
    favour_large: `${doer} did ${vref} a great service in ${yr}. Nobody has been able to pay it off since, and nobody has tried very hard.`,
    forgave_debt: `${doer} told ${vref} in ${yr} that the debt was forgotten, and has never brought it up since, which is a way of bringing it up.`,
    put_off: `${doer} asked ${vref} for a little time in ${yr}, when ${he(subj)} was asked for what ${he(subj)} owed.`,
    saved_life: `${doer} saved ${vposs} life in ${yr}, and ever since has been introduced at parties as the man who did it.`,
    gift: `${doer} sent ${vref} an envelope in ${yr} fat enough to shut a door with.`,
    hosted: `${doer} sat ${vref} at ${his(subj)} own table in ${yr} and paid for every bottle, the good wine too.`,
    on_the_weekly: `${doer} put ${vref} on a weekly in ${yr}: an envelope on the first Friday, with no name on it and a fresh ten on top for the wife.`,
    bailed_out: `${doer} had a lawyer at the station before ${vnom} had been booked, in ${yr}. The lawyer had a carnation in his lapel, at that hour.`,
    looked_after: `${doer} kept ${you ? 'your' : his(holder)} family fed while ${you ? 'you were' : he(holder) + ' was'} inside, in ${yr}: a bag of coal, a side of beef, a ten in the mail slot, and no questions.`,
    godfather: `${doer} stood godfather to ${you ? 'your' : his(holder)} child in ${yr}, and held the baby like it might go off.`,
    // a save from before the teacher's side had its own line holds the same act with the boy as both doer and victim
    mentored: victim && victim.id === subj.id ? `${doer} came to ${you ? 'you' : him(holder)} to learn in ${yr}, and listened.` : `${doer} took ${vref} under ${his(subj)} wing in ${yr}.`,
    friends: `${doer} and ${vnom} have spent long evenings together since ${yr}, and a lot of it involved wine and one particular joke.`,
    skimmed: `${doer} skimmed from ${vref} in ${yr}, a little at a time, like a man shaving.`,
    affair: `${doer} carried on with ${vposs} ${victim && victim.sex === 'f' ? 'wife' : 'husband'} in ${yr}, and everybody on the block could name the day.`,
    affair_spouse: `${doer} was unfaithful to ${you ? 'you' : him(holder)} in ${yr}. The whole neighbourhood knew before ${you ? 'you' : he(holder)} did, and some of them sent flowers, for the occasion.`,
    refused_favour: `${doer} refused to honour a debt owed to ${you ? 'your' : his(holder)} family in ${yr}, and had the nerve to smile while doing it.`,
    refused_the_hat: `${doer} was asked in ${yr} to put something in the hat for the Department, and found that ${he(subj)} had left ${his(subj)} wallet at home.`,
    paid_the_hat: `${doer} put ${his(subj)} share in the hat in ${yr} without being asked twice.`,
    kept_down: `${doer} kept ${you ? 'you' : holder.first} down while the old men ran things, and called it patience, in ${yr}.`,
    overruled: `${doer} overruled ${you ? 'you' : holder.first} at the table in ${yr}, in front of the soup.`,
    came_home: `${doer} came home from the war in ${yr}, thinner, and did not sit with ${his(subj)} back to a window again.`,
    stood_with: `${doer} gave ${vref} ${his(subj)} word as a friend in ${yr}, and has kept it, which is more than you can say for most of the people at the table.`,
    fell_out: `${doer} fell out with ${vref} in ${yr}. There was no shouting, and the two of them have used different doors ever since.`,
    turned_down: `${doer} turned down ${you ? 'your' : his(holder)} offer of friendship in ${yr}, politely, like a man refusing the second helping.`,
    grew_up_together: `${doer} grew up on the same stoop as ${you ? 'you' : him(holder)}, and knows which of you cried when the ice man came.`,
    looked_up_to: `${doer} is the one ${you ? 'you have' : he(holder) + ' has'} looked up to since ${you ? 'you were' : he(holder) + ' was'} small, and still checks the hat before walking in.`,
    looks_after: `${doer} is ${you ? 'yours' : his(holder)} to look after, and always has been, and complains about it at every wedding.`,
    raised_me: `${doer} raised ${you ? 'you' : him(holder)} when nobody else would, and was never once thanked in front of company.`,
    my_godson: `${doer} is ${you ? 'your' : his(holder)} godson, raised in ${you ? 'your' : his(holder)} house, and still has the baptism candle in a drawer.`,
    his_godson: `${doer} was raised by a man ${you ? 'you have' : he(holder) + ' has'} no love for.`,
    was_there: `${doer} was there for ${vref} when it mattered, in ${yr}, and did not ask for a thing.`,
    not_there: `${doer} was not there for ${vref} when it mattered, in ${yr}, and had a very good excuse, and a very bad one in reserve.`,
    blessed: `${doer} gave ${vref} ${his(subj)} blessing in ${yr}, with a hand on the head, like a bishop.`,
    forbade: `${doer} forbade ${vref} the thing ${you ? 'you' : he(holder)} wanted most, in ${yr}, and then sat there and ate.`,
    brought_in: `${doer} brought ${vref} into the life in ${yr}, and sometimes wonders whether that was a favour or a curse.`,
    kept_out: `${doer} kept ${vref} out of the life in ${yr}. Whether that was love or a lack of faith is argued about at every wake.`,
    told_truth: `${doer} told ${vref} the truth in ${yr}, when a lie was right there on the table and cost nothing.`,
    lied_to: `${doer} lied to ${vref} in ${yr}, straight to ${hs} face, and ${you ? 'you' : he(holder)} could tell by the ears.`,
    frightened_me: `${doer} frightened ${vref} in ${yr}, without meaning to. ${He(subj)} only asked about the weather, but asked it very slowly.`,
    trusted_me: `${doer} trusted ${vref} with something dangerous in ${yr}, and has not slept well since.`,
    put_family_first: `${doer} put ${his(subj)} family before the work, in ${yr}, and was home by six for the macaroni.`,
    sent_regrets: `${doer} sent regrets instead of coming, in ${yr}, with a very nice card and a very bad reason.`,
    honoured_me: `${doer} honoured ${vref} with ${his(subj)} presence in ${yr}, and arrived forty minutes late in a new hat.`,
    took_the_fall: `${doer} took the fall for ${vref} in ${yr}, did the time, and has never once sent a bill.`,
    let_me_fall: `${doer} let ${vref} take the fall in ${yr} and sent a fruit basket to the courthouse.`,
    covered_for: `${doer} covered for ${vref} in ${yr}, and never said a word about it, not even to the priest.`,
    turned_away: `${doer} turned ${vref} away from the door in ${yr}, with the chain still on.`,
    made_it_right: `${doer} put ${vposs} money right in ${yr}, to the dollar, and said what had happened to it.`,
    paid_debts: `${doer} paid off ${vposs} debts in ${yr}, all of them, including the one to the tailor.`,
    nursed: `${doer} sat up nights with ${vref} through a sickness in ${yr}, with a basin and a rosary and a very bad crossword.`,
    kept_secret: `${doer} kept ${vposs} secret in ${yr}, and has been sitting on it like a hen.`,
    shamed: `${doer} shamed ${vref} in front of people in ${yr}, and made sure there were people.`,
    sent_for: `${doer} sent for ${vref} from the old country in ${yr}, and paid for the ticket, and the suit to get off the boat in.`,
    gave_work: `${doer} gave ${vref} work when ${you ? 'you' : he(holder)} needed it, in ${yr}, and never brought it up again, except at Christmas.`,
    remembered: `${doer} remembered ${vposs} dead in ${yr}, when others had forgotten, and lit a candle for each of them.`,
    broke_word: `${doer} broke ${his(subj)} word to ${vref} in ${yr}, and did it with a handshake on top.`,
    kept_word: `${doer} kept ${his(subj)} word to ${vref} in ${yr}, at a cost, and without mentioning it.`,
    took_side: `${doer} took ${vposs} side against ${his(subj)} own in ${yr}, and had to eat dinner alone for a month.`,
    sold_out: `${doer} sold ${vref} out to save ${yours ? 'yourself' : `${him(subj)}self`} in ${yr}, and bought a new coat the same week.`,
    cheap: `${doer} gave ${vref} a gift that said too little, in ${yr}: a calendar from the butcher. It was noticed.`,
    welshed: `${doer} welshed on what was owed to ${vref} in ${yr}, and then moved to a different barber.`,
    left_early: `${doer} left ${you ? 'your' : his(holder)} celebration early, and made sure it was noticed, in ${yr}, by saying goodbye to every table.`,
    seen_with_rivals: `${doer} was seen drinking with the other side in ${yr}, out in the open, in the window of a restaurant, so that he would be seen.`,
    knows_past: `${doer} knows what ${you ? 'you' : he(holder)} did, long ago, and let ${you ? 'you' : him(holder)} know it, in ${yr}, by humming a certain song.`,
    his_past: `${doer} has a past that ${you ? 'you know' : he(holder) + ' knows'} about, since ${yr}.`,
    suspect: `${doer} has questions to answer, as far as ${you ? 'you are' : he(holder) + ' is'} concerned, since ${yr}.`,
    careless: `${doer} was careless in ${yr}, and it cost, and the funeral was well attended.`,
    grew_up_with_me: `${doer} lived in ${you ? 'your' : his(holder)} house when ${you ? 'you were' : he(holder) + ' was'} small, and shared a bed and a cold.`,
    my_nephew: `${doer} is ${you ? 'your' : his(holder)} sister's son, and has her nose, and her temper.`,
    my_uncle: `${doer}, ${you ? 'your' : his(holder)} mother's brother, gave ${you ? 'you' : him(holder)} a place near the table in ${yr}, right next to the fat man with the cough.`,
    never_earned_it: `${doer} was handed a chair in ${yr} that ${you ? 'you' : he(holder)} had to earn, and sat in it like a man in a stolen coat.`,
    married_for_position: `${doer} married ${you ? 'your' : his(holder)} sister in ${yr}, for the position. She knew. Everybody knew. The cake was excellent.`,
    jumped_the_line: `${doer} jumped the line ahead of ${you ? 'you' : him(holder)} in ${yr}, and said sorry in a voice that meant nothing.`,
    outsider: `${doer} came in from outside in ${yr}, and has never been one of us, and still orders the wrong wine.`,
    turncoat: `${doer} walked out on ${you ? 'your' : his(holder)} family in ${yr}, with everything ${he(subj)} knew, and a suitcase of the good silver.`,
    turncoat_doubt: `${doer} turned on ${his(subj)} own family in ${yr}, and could turn again. Sit with your back to the wall.`,
    took_me_in: `${doer} took ${you ? 'you' : him(holder)} in, in ${yr}, gave ${you ? 'you' : him(holder)} soup, and asked nothing.`,
    brought_a_letter: `${doer} came to ${you ? 'you' : him(holder)} with a letter from the old country in ${yr}. It was sad. They are all sad.`,
    promised: `${doer} made ${you ? 'you' : him(holder)} a promise in ${yr}, with a hand over the heart and a very wet eye.`,
    promised_to: `${you ? 'You' : He(holder)} made ${doer} a promise in ${yr}, and had better keep it.`,
    stood_up: `${doer} stood up when it counted, in ${yr}, and knocked over a chair doing it.`,
    waited: `${doer} waited for somebody else to do it, in ${yr}, and has been waiting ever since, with a long face.`,
    humble: `${doer} came to ${you ? 'you' : him(holder)} humbly in ${yr}, with the hat turning round and round in the hands.`,
    proud: `${doer} was too proud to take ${you ? 'your' : his(holder)} money in ${yr}, and went hungry for a month to prove it.`,
    generous: `${doer} was generous in ${you ? 'your' : his(holder)} name in ${yr}, and the whole parish got a turkey.`,
    greedy: `${doer} named ${his(subj)} price in ${yr}, and it was high, and ${he(subj)} did not blush.`,
    patient: `${doer} asked ${you ? 'you' : him(holder)} for nothing in ${yr}, and waited, the way a cat waits at a mousehole.`,
    paid_my_way: `${doer} paid ${you ? 'your' : his(holder)} way into a different life in ${yr}: a new suit, a night school, a word in the right ear.`,
    passed_over: `${doer} was given the seat ${you ? 'you' : holder.first} waited for, in ${yr}. Somebody dropped a glass. It was a good glass.`,
    reconciled: `${doer} made peace with ${vref} in ${yr}, over a bottle, and then they both pretended it had been the other's idea.`,
    saw_kill: `${holder.first === subj.first ? '' : ''}${you ? 'You' : He(holder)} saw what ${nm(subj)} did${at} in ${yr}.`,
    saw_beating: `${you ? 'You' : He(holder)} watched ${nm(subj)}'s people work${at} in ${yr}.`,
    reputation: `${you ? 'You have' : He(holder) + ' has'} heard what ${dm} did in ${yr}.`,
    paid_funeral: `${doer} paid for ${vposs} funeral in ${yr}, and the band played a song that was not on the programme.`,
    stayed_away: `${doer} stayed away from ${vposs} funeral in ${yr}, and the empty seat has not been forgotten.`,
    attended_funeral: `${doer} stood with the family at ${vposs} funeral in ${yr}, and carried the casket, and did not say a word.`,
    married_in: `${doer} married into ${you ? 'your' : his(holder)} family in ${yr}, and the mother-in-law has had opinions every Sunday since.`,
    in_laws: `The two of you became family by marriage in ${yr}, which means you now have to like each other's mothers.`,
    spoke_for: `${doer} spoke for ${vref} at the table in ${yr}, standing up, with a glass in the hand.`,
    kept_his_seat: `${doer} let ${vref} keep ${you ? 'your' : his(holder)} seat when the chair changed hands, in ${yr}, and never mentioned it, except to the priest.`,
    laid_down_the_law: `${doer} laid down the law at the first table after the funeral, in ${yr}, and looked at ${vref} while ${he(subj)} did it, with a toothpick.`,
    shared_commissary: `${doer} shared ${his(subj)} commissary with ${vref} in ${yr}, and asked for nothing: candy bars, cigarettes, a bar of good soap.`,
    leaned_on: `${doer} leaned on ${vref} in ${yr}, in front of the tier, for a carton and a lesson.`,
    took_his_cut: `${doer} took a cut of ${vposs} commissary in ${yr}, and called it protection, with a straight face.`,
    worked_our_ground: `${doer} had men working ${you ? 'your' : his(holder)} ground in ${yr}, and did not ask, and the men had good manners and no idea whose ground it was.`,
    // the Threads: the ladder, the crew, the family, the ledger, the plan
    ran_errands: `${doer} ran errands for ${vref} without being asked, in ${yr}, with a dust of sugar still on the lip from somebody's cannoli.`,
    asked_straight: `${doer} asked ${vref} straight what a man in ${his(subj)} place had to do, in ${yr}, which is not the done thing, and got an answer anyway.`,
    asked_too_soon: `${doer} asked ${vref} for something before the time was right, in ${yr}, and was told to go home and eat.`,
    did_the_job: `${doer} did what ${vnom} set ${him(subj)} to do, and did it well, in ${yr}, and got a handshake and a pat on the cheek.`,
    put_name_up: `${doer} put ${you ? 'your' : his(holder)} name up for the oath in ${yr}, and has not let ${you ? 'you' : him(holder)} forget it.`,
    a_favour: `${doer} did ${vref} a service without being asked, in ${yr}, and dropped a hint about it a week later.`,
    useful: `${doer} took the long errand nobody wanted for ${vref} in ${yr}, through the rain, with a bad umbrella.`,
    pressed: `${doer} pressed ${vref} about the oath in ${yr}, like a man leaning on a doorbell.`,
    angled_for_chair: `${doer} put ${his(subj)} name about for a chair in ${yr}, and ${vnom} noticed, because that is what the name-putting was for.`,
    put_name_forward: `${doer} put ${you ? 'your' : his(holder)} name in front of the old man in ${yr}, and polished it first.`,
    came_to_him: `${doer} came to ${vref} first, in ${yr}, and said it plain, with the hat off.`,
    covered_the_count: `${doer} covered a shortfall for ${vref} out of ${his(subj)} own pocket in ${yr}, and counted it twice so nobody could say otherwise.`,
    given_the_chair: `${doer} gave ${vref} a chair at the table in ${yr}, with a speech nobody wanted and a toast everybody drank.`,
    stood_aside: `${doer} stood aside for ${vref} when the chair was given, in ${yr}, and smiled the whole way to the door.`,
    short_split: `${doer} shorted ${vref} on a split in ${yr}, by about the price of a good pair of shoes, and was seen wearing them.`,
    called_out: `${doer} called ${vref} a name in front of the club in ${yr}, a good one, with a history.`,
    took_his_job: `${doer} got the job that was meant for ${vref} in ${yr}, and sent the other man a cigar.`,
    courted_his_girl: `${doer} danced twice with ${you && !m.inherited ? 'the girl you had stood up to ask' : `${vposs} girl`} in ${yr}, and she did not mind, and that is the part everybody remembers.`,
    ducked_a_debt: `${doer} ducked a debt to ${vref} in ${yr}, and has kept to the other side of the street ever since.`,
    dealt_from_the_bottom: `${doer} was called a bottom-dealer by ${vref}, across a table, in ${yr}, and the chairs went back very fast.`,
    sent_her_flowers: `${doer} sent flowers to ${vposs} wife in ${yr}, for a cold that nobody else had noticed.`,
    walked_her_home: `${doer} walked a girl of ${vposs} family home in ${yr}, more than once, and it was the butcher who mentioned it.`,
    dog_bit_him: `${doer} had a dog that bit ${vref} outside the club in ${yr}, and it was the dog that was taken to be looked at.`,
    borrowed_his_coat: `${doer} borrowed a good overcoat from ${vref} in ${yr}, and brought it back with a burn on the cuff.`,
    gave_him_a_horse: `${doer} gave ${vref} a horse in ${yr} that could not lose, and backed another one.`,
    had_his_seat: `${doer} had ${vposs} seat at a wedding in ${yr}. The children's table had one more at it than it was laid for.`,
    took_his_chair: `${doer} got in early one night in ${yr} and sat in ${vposs} chair.`,
    sent_him_the_bill: `${doer} sent ${vref} a bill in ${yr}, itemised.`,
    ate_on_his_tab: `${doer} ate at ${vposs} place four nights a week in ${yr}, and signed for it in the wrong name.`,
    told_it_on_him: `${doer} told a story on ${vref} round the club in ${yr}, about a piece of work they had both been on, and it got a laugh.`,
    chose_another_godfather: `${doer} asked a man in linoleum to stand godfather in ${yr}, when everybody had taken it that it would be ${vref}.`,
    sent_him_out: `${doer} sent ${vref} out for cigarettes in ${yr}, in front of a full room.`,
    took_up_the_trumpet: `${doer} took up the trumpet across the yard from ${vref} in ${yr}, and never got to the end of the tune.`,
    wore_his_suit: `${doer} came to a wake in ${yr} in the same suit as ${vref}, and the widow said which of them it looked better on.`,
    rivalled: `${doer} and ${vnom} have been running each other hard since ${yr}, and each knows what the other pays for lunch.`,
    out_earned_him: `${doer} out-earned ${vref} one month in ${yr}, and showed the book to anybody who stood still.`,
    ran_each_other_hard: `${doer} and ${vnom} ran each other hard for years, and enjoyed it, and would never admit it, and went to each other's funerals.`,
    fudged_the_count: `${doer} was said to have fudged the count against ${vref} in ${yr}, with a pencil, behind the coat rack.`,
    earned_it: `${doer} was given the better piece in ${yr}, and ${vnom} clapped, loudly, with his jaw tight.`,
    answered_back: `${doer} answered ${vref} in front of the room in ${yr}, and the room put its forks down.`,
    complained: `${doer} went to the capo about ${vref} in ${yr}, and was told to grow up, and was told it kindly, which hurt more.`,
    kept_his_head: `${doer} kept ${his(subj)} head on a job with ${vref} in ${yr}, while the whole thing went to pieces round the car.`,
    worked_the_job: `${doer} and ${vnom} worked a job together in ${yr} with a smile on, and a knife in each pocket, as the saying goes.`,
    caught_out: `${doer} was caught trying to make ${vref} look bad in ${yr}, with a lie so thin you could read the paper through it.`,
    refused_orders: `${doer} refused the capo's orders about ${vref} in ${yr}, and the room got very interested in its shoes.`,
    walked_away: `${doer} walked out on ${vref} in front of the club in ${yr}, slowly, the way a man leaves a bad movie.`,
    offered_his_hand: `${doer} offered ${vref} ${his(subj)} hand first, in ${yr}, which cost ${him(subj)} something.`,
    took_it_for_weakness: `${doer} took ${vposs} offered hand for weakness in ${yr}, and will be sorry, or ${vnom} will.`,
    took_his_side: `${doer} took ${you ? 'your' : his(holder)} side in a quarrel in ${yr}, and got a black eye for it, which ${he(subj)} wears like a medal.`,
    took_the_others_side: `${doer} took the other man's side in a quarrel in ${yr}, and said it in front of ${his(subj)} mother.`,
    settled_it: `${doer} put a quarrel to rest in ${yr}, and did not ask for thanks, only a plate of something.`,
    stirred_it: `${doer} was found to have stirred a quarrel up in ${yr}, like a man putting a spoon in a pot to see what floats.`,
    cold_shoulder: `${doer} has hardly spoken to ${vref} since ${yr}, and crosses the street to avoid the greeting.`,
    did_nothing: `${doer} did nothing when ${vnom} needed ${him(subj)} to do something, in ${yr}, and had a sandwich while doing it.`,
    crossed_his_crew: `${doer} crossed ${you ? 'your' : his(holder)} crew in ${yr}, and then tried to buy the beer.`,
    went_between: `${doer} carried words between two crews in ${yr}, and both heard them the way they were meant, which was not the way they were said.`,
    came_through: `${doer} came through for ${vref} when it was asked, in ${yr}, and did not mention the cost.`,
    turned_him_away: `${doer} turned ${vref} away when ${he(holder)} came asking, in ${yr}, and gave a reason that fooled nobody.`,
    told_him_everything: `${doer} kept what ${vnom} told ${him(subj)} in ${yr}, and did not repeat it, not in confession and not to the wife.`,
    was_trusted: `${doer} trusted ${vref} with something that mattered in ${yr}, and hardly slept till it came back.`,
    took_his_advice: `${doer} gave ${vref} advice that worked, in ${yr}, and now will not shut up about it.`,
    told_his_secret: `${doer} told ${you ? 'your' : his(holder)} secret to someone it would help, in ${yr}, and smiled like it was a gift.`,
    made_it_up: `${doer} and ${vnom} made it up after a quarrel in ${yr}, over a plate of calamari that neither of them finished.`,
    cleared_the_air: `${doer} cleared the air with ${vref} in ${yr}, loudly, with a chair involved, and then they both ordered grappa.`,
    said_the_unsayable: `${doer} said what could not be taken back to ${vref} in ${yr}. Nobody has repeated it. Everybody remembers it.`,
    stood_by_him: `${doer} stood by ${vref} when it counted, in ${yr}, and got rained on.`,
    helped_him: `${doer} helped ${vref} from a distance in ${yr}, through a cousin, so nobody could prove a thing.`,
    left_him_to_it: `${doer} left ${vref} to it when it counted, in ${yr}, and went to a movie.`,
    saved_his_neck: `${doer} saved ${you ? 'your' : his(holder)} neck in ${yr}, and has never said so, but orders the best bottle whenever you are there.`,
    sold_him: `${doer} sold ${vref} to somebody who kept it, in ${yr}, for a price that would not buy a good hat.`,
    long_evenings: `${doer} and ${vnom} have spent long evenings together since ${yr}.`,
    trusted_with_it: `${doer} told ${vref} what ${he(subj)} meant to do, and why, in ${yr}, which is the most dangerous thing you can tell a man.`,
    had_him_followed: `${doer} had ${vref} followed in ${yr}, by a man in a loud tie who was not good at it.`,
    stood_with_him: `${doer} stood with ${vref} at the table in ${yr}, shoulder to shoulder, while the room chewed its cigars.`,
    would_not_stand: `${doer} would not stand with ${vref} when it was asked, in ${yr}, and kept ${his(subj)} chair a little further from the table.`,
    overreached: `${doer} reached for more than ${his(subj)} place in ${yr}, and the table looked at ${his(subj)} hand like it held a fish.`,
    did_the_watching: `${doer} did the watching ${vref} asked for, and did it well, in ${yr}, from a parked Ford, with a thermos.`,
    broke_the_table: `${doer} offered a sit-down and broke it in ${yr}, with a sentence that has since been repeated at several funerals.`,
    brought_him_word: `${doer} brought ${vref} word that mattered in ${yr}, and then asked, politely, for a cup of tea.`,
    did_not_say_yes: `${doer} heard ${vref} out in ${yr} and did not say yes, and did not say no, and ordered another coffee.`,
    was_one_of_them: `${doer} stood behind the men who put it to ${vref} in ${yr}, with ${his(subj)} arms folded.`,
    slipped_away: `${doer} slipped away from ${vref} before it came to a head, in ${yr}, out a side door, with a very nice excuse.`,
    left_him: `${doer} left ${vposs} side before the day, in ${yr}, and took the good umbrella.`,
    stayed_loyal: `${doer} stayed loyal to ${vref} in ${yr}, when it was not easy, and had the nose broken to prove it.`,
    brought_him_something: `${doer} brought ${vref} something worth knowing in ${yr}, wrapped in a newspaper, with the fish.`,
    talked_about: `${doer} was the subject of talk in ${yr}, and the talk had come from ${his(subj)} own family, over the dishes.`,
    could_not_settle: `${doer} asked ${vref} to sit a quarrel down in ${yr}, and could not make it hold, and went to bed with a headache.`,
    scuffled: `${doer} had it out with ${vref} behind the club in ${yr}, fists and a lot of language, and then they shared a cigarette.`,
    fought_in_the_yard: `${doer} fought ${vref} in the yard in ${yr}, in front of the whole tier, and there was a pool, and somebody won it.`,
    wrote_from_inside: `${doer} wrote from inside in ${yr}, and the letter was kept, in a drawer, under the good tablecloth.`,
    gave_lunch: `${doer} sat down with ${vref} in ${yr} and talked for two hours, and the food was good.`,
    cut_dead: `${doer} got up and walked out on ${vref} in ${yr}, and left a dime for the coffee.`,
    threatened: `${doer} threatened ${vref}${at} in ${yr}, politely, and asked after the family.`,
    threatened_children: `${doer} named ${you ? 'your' : his(holder)} children in a threat in ${yr}, by first name, with the ages right.`,
    exposed_secret: `${doer} let the street know ${vposs} secret in ${yr}, and the barber got it by lunch.`,
    sat_down: `${doer} sat down with ${vref} and settled a blood debt in ${yr}, over a table with too many cups.`,
    accused: `${doer} accused ${vref} of something ${you ? 'you' : he(holder)} did not do, in ${yr}, in front of the priest.`,
    vouched: `${doer} vouched for ${vref} in ${yr}, out loud, with his hand on the Book.`,
    made_together: `${doer} and ${vnom} took the oath on the same night in ${yr}, and held each other's finger over the candle, and each pretended not to wince.`,
    raised: `${doer} raised ${vref}.`,
    kinslayer: `${doer} spilled ${his(subj)} own family's blood in ${yr}. The old women cross themselves when ${he(subj)} walks by.`,
    cheat: `${doer} is remembered for something that never quite happened, in ${yr}.`,
    // layer 2: the table, the street, the wars
    ruled_for: `${doer} ruled for ${vref} at the Sunday table in ${yr}, and the gravy was passed in a very respectful silence.`,
    ruled_against: `${doer} ruled against ${vref} at the Sunday table, in front of everyone, in ${yr}, and the macaroni went cold.`,
    took_venue: `${doer} took a racket away from ${vref} in ${yr}, and put a cousin behind the counter.`,
    // the men who hold a place (feared.ts)
    made_example: `${doer} made an example of ${vref} in ${yr}, and people still lower their voices when they tell it.`,
    saw_example: `${doer} made an example of ${vref} in ${yr}, and ${hh} saw what was left of the bar.`,
    quiet_word: `${doer} was the subject of a quiet word in ${yr}, over coffee, and ${hh} listened to all of it.`,
    went_upstairs: `${doer} left the crew in ${yr} for a place upstairs, and ${hh} had to hear about it from the barber.`,
    picked_him: `${doer} picked ${vref} out of a whole outfit in ${yr}, to stand with three or four others and nobody else.`,
    brought_trouble: `${doer} brought another outfit's men to the door in ${yr}, and ${hh} had to be polite to them.`,
    summoned: `${doer} sent for ${vref} in ${yr}, and kept ${vref} sitting in a kitchen for two hours first.`,
    sent_collecting: `${doer} sent the crew round to ${vref} for money in ${yr}. They waited while ${vnom} looked for it.`,
    took_street: `${doer} said in ${yr} that ${vposs} street was not to be bothered, and it has not been.`,
    squeezed_by_place: `${doer} told ${vref} in ${yr} that the envelope was light, and named the right figure.`,
    ended_quarrel: `${doer} sat between ${vref} and an old quarrel in ${yr} until there was nothing left of it.`,
    spoke_for_life: `${doer} said in ${yr} that ${vsub} was not to be touched. It was one sentence, and it held.`,
    vowed: `${doer} let ${vref} know in ${yr} that there would be something done about it.`,
    spoke_against_quietly: `${doer} said something against another man in ${yr}, very gently, and ${hh} noticed how gently.`,
    made_second: `${doer} put ${vref} in the chair next to ${his(subj)} own in ${yr}.`,
    lost_the_seat: `${doer} took ${vposs} chair away in ${yr} and gave it to another man.`,
    granted_sanction: `${doer} gave ${vref} permission to settle an account, in ${yr}, with a nod you could have missed if you blinked.`,
    denied_sanction: `${doer} refused ${vref} permission to settle an account, in ${yr}, and the answer was a short word and a long look.`,
    blessed_marriage: `${doer} blessed ${you ? 'your' : his(holder)} marriage in ${yr}, and gave the bride a gold chain and the groom a lecture.`,
    forbade_marriage: `${doer} forbade ${you ? 'your' : his(holder)} marriage in ${yr}, and the girl's mother lit a candle for ${his(subj)} soul, and not in a nice way.`,
    paid_widow: `${doer} looked after ${you ? 'your' : his(holder)} family when ${victim ? victim.first : 'the man of the house'} was gone, from ${yr}.`,
    abandoned_widow: `${doer} let ${you ? 'your' : his(holder)} family go hungry after a death in the life, in ${yr}.`,
    kept_waiting: `${doer} kept ${vref} waiting for the oath, again, in ${yr}, and had a haircut while ${he(subj)} did it.`,
    let_him_stop: `${doer} let ${vref} go home for good in ${yr}, on two feet. It is not how ${vnom} had expected to leave.`,
    took_less: `${doer} told the men on the Friday round to take less from ${hs} shop, in ${yr}, and they did.`,
    gave_him_back: `${doer} gave ${vref} back in ${yr}, when ${hh} came and asked, and did not want anything for it.`,
    refused_loan: `${doer} refused ${vref} a loan, and laughed, in ${yr}, and the laugh got around.`,
    went_over_head: `${doer} went over ${you ? 'your' : his(holder)} head to the boss in ${yr}, and was back in time for dinner.`,
    listened: `${doer} listened to what ${you ? 'you' : he(holder)} and the others wanted, in ${yr}, and wrote nothing down, which is a bad sign.`,
    made_demands: `${doer} made demands of ${vref} at ${you ? 'your' : his(holder)} own table in ${yr}, between the soup and the veal.`,
    crushed_faction: `${doer} broke ${you ? 'your' : his(holder)} friends in front of everyone in ${yr}, and then bought them a drink, which is the cruelest part.`,
    took_my_men: `${doer} moved some of ${you ? 'your' : his(holder)} men to another crew in ${yr}, and called it a loan.`,
    refused_demands: `${doer} turned ${vref} away in ${yr}, with a pat on the shoulder, like a doctor.`,
    walked_out: `${doer} walked out of the family and took men with ${his(subj)} in ${yr}, and left the cheque.`,
    broke_up_job: `${doer} broke up a job of ${you ? 'yours' : his(holder)} in ${yr}.`,
    walked_into_trap: `${Hh} went to take a place in ${yr} and found ${nm(subj)} waiting. People still ask ${hm} how it went.`,
    sent_to_catch: `${doer} sent a man to catch ${vref} alone in ${yr}. The man came back with a limp, and it has been talked about since.`,
    burned_place: `${doer} had a place burned in ${yr} that ${you ? 'you were' : `${nm(holder)} was`} minding. You could smell it three streets off.`,
    talked_out_of_it: `${doer} sat ${vref} down in ${yr} and talked ${hm} out of taking a place. It was done with manners.`,
    spoiled_job: `${doer} spoiled a job of ${you ? 'yours' : his(holder)} in ${yr}.`,
    tipped_police: `${doer} put the police on ${you ? 'you' : him(holder)} in ${yr}.`,
    heard_contract: `${You(you, holder)} heard ${nm(subj)} had been given a contract on ${you ? 'you' : him(holder)}, in ${yr}.`,
    lost_war: `${doer} beat ${vposs} family in a war, and the terms were ${his(subj)} terms, in ${yr}.`,
    voted_against: `${doer} voted against ${vref} at the Commission in ${yr}, and then shook ${vposs} hand at the door.`,
    kicked_up: `${doer} kicked up more than ${he(subj)} had to, in ${yr}, and the old man noticed, and so did the others.`,
    raised_kickup: `${doer} raised the kick-up in ${yr}, and everybody paid, and everybody hated it, and everybody went to the christening anyway.`,
    lowered_kickup: `${doer} lowered the kick-up in ${yr}, and the men remembered, and were ashamed of how much it moved them.`,
    allowed_narcotics: `${doer} let the family into narcotics in ${yr}, and the old men crossed themselves and counted.`,
    forbade_narcotics: `${doer} kept the family out of narcotics in ${yr}, and the young men called it old-fashioned, in a whisper.`,
    // marriages between the houses, and who comes after
    kin_refused: `${doer} was asked for help in ${yr}, as family, and turned out to have a prior engagement.`,
    kin_came: `${doer} came through for ${vref} in ${yr}, as family should, and only mentioned it at Christmas.`,
    turned_match_down: `${doer} turned down a match with ${you ? 'your' : his(holder)} family in ${yr}, very politely, which was the insulting part.`,
    made_the_match: `${doer} and ${vnom} shook hands on a wedding in ${yr}, and split the bill for the hall after eleven telephone calls.`,
    married_off: `${doer} married ${vref} off in ${yr} to suit ${his(subj)} own business, and danced at it.`,
    let_off_match: `${doer} called off a wedding for ${vref} in ${yr}, with the fish already ordered.`,
    left_at_altar: `${doer} called off a wedding with ${you ? 'your' : his(holder)} family in ${yr}, after the invitations. There is still a box of them.`,
    brought_home: `${doer} sent a car to bring ${vref} home from the in-laws in ${yr}.`,
    let_it_go: `${doer} let a killing in the family go in ${yr}, for the sake of a marriage.`,
    given_up: `${doer} put ${vref} out in ${yr} to please ${his(subj)} in-laws, and sent a boy after ${you ? 'you' : him(holder)} with the hat.`,
    gave_up_friend: `${doer} put a friend of ${you ? 'yours' : his(holder).replace('her', 'hers')} out in ${yr} to keep the in-laws sweet.`,
    stood_by: `${doer} stood by ${vref} in ${yr}, when it would have been cheaper not to.`,
    named_heir: `${doer} said ${vref} would come after ${him(subj)}, at Sunday dinner, in ${yr}.`,
    unnamed_heir: `${doer} said it would be ${vref}, and then in ${yr} said it would be somebody else.`,
    passed_over_heir: `${doer} said in ${yr} who would come after ${him(subj)}, and it was not ${vref}.`,
    got_the_chair: `${doer} was named in ${yr} for what ${you ? 'you' : he(holder)} thought was ${you ? 'yours' : his(holder).replace('her', 'hers')}, and had seconds.`,
    trusted_with_heir: `${doer} sent ${his(subj)} heir to learn from ${vref} in ${yr}, which is a compliment, and also somebody to drive.`,
    taught_heir: `${doer} carried coffee for ${vref} from ${yr}, and learned when to put it down and leave.`,
    learned_from: `${doer} taught ${vref} the work from ${yr}, mostly by sighing.`,
    brought_round: `${doer} and ${vnom} were put at the same table one night in ${yr}, to see how they would get on.`,
    promised_crew: `${doer} promised ${vref} a crew in ${yr}.`,
    given_crew: `${doer} gave ${vref} a crew in ${yr}, the first week in the chair.`,
    set_up: `${doer} set ${vref} up with money in ${yr}, so as not to talk about the other thing.`,
    shown_door: `${doer} showed ${vref} the door in ${yr}, with the flowers still in the hall.`,
    told_why: `${doer} sat down with ${vref} in ${yr} and tried to say why.`,
    hard_school: `${doer} was no soft touch in ${yr}, when there was a hard lesson going and ${you ? 'you were' : `${he(holder)} was`} there for it.`,
    went_easy: `${doer} went easy in ${yr}, when the lesson should have been a hard one.`,
    given_place: `${doer} gave ${vref} a place to run in ${yr}, and handed over the keys in front of people.`,
    passed_over_place: `${doer} took ${vref} along to win a place in ${yr}, and then gave it to somebody who had stayed at home.`,
    kept_it_all: `${doer} took ${vref} along to win a place in ${yr}, and kept it, like the last two.`,
    took_him_on: `${doer} took ${vref} on in ${yr}, and said so at the bar, where it counts.`,
    took_his_man: `${doer} walked off with a man of ${you ? 'yours' : `${nm(holder)}'s`} in ${yr}, and nodded across the room about it afterwards.`,
    kept_sweet: `${doer} stood ${vref} a night out in ${yr}, or the price of one, for no reason anybody could see.`,
    looked_after_inside: `${doer} looked after ${vref} in ${yr}, when ${you ? 'you were' : `${he(holder)} was`} locked up and the telephone had stopped ringing.`,
    met_the_aim: `${doer} said what the crew would do in ${yr}, and the crew did it, and there was a dinner.`,
    gave_me_up: `${doer} told the police about ${vref} in ${yr}, over a sandwich.`,
    got_me_out: `${doer} got ${vref} out of town in ${yr}, before anybody came looking.`,
    refused_carry: `${doer} was asked in ${yr} to carry ${you ? 'your' : `${his(holder)}`} word, and said ${yours ? 'you had' : 'there was'} a bad back to think of.`,
    told_to_go: `${doer} told ${vref} in ${yr} that ${vnom} looked tired, and that the sea air would do ${vref} good. ${Hh} ${you ? 'were' : 'was'} not tired.`,
    used_brother: `${doer} sat ${hm} in a courtroom in ${yr}${victim ? `, where ${first(victim)} could see ${hm}` : ''}, and bought ${hm} lunch.`,
    brought_brother: `${doer} put ${vref} in the third row of a courtroom in ${yr}, in a good suit, for ${hm} to look at.`,
    asked_to_carry: `${doer} asked ${hm} in ${yr} to do somebody else's years, and asked it over coffee.`,
    carried_it: `${doer} stood up in ${yr} and said it was all ${yours ? 'your' : hisOf(subj)} own idea, and did the time for it.`,
    kept_up_payments: `${doer} never missed an envelope, all the time ${hh} ${you ? 'were' : 'was'} away. The last one came in ${yr}.`,
    envelopes_stopped: `${doer} let the envelopes stop in ${yr}, with ${hm} doing the years.`,
    kept_it_back: `${doer} knew in ${yr} that they were asking about ${hm}, and said it was a quiet week.`,
    came_and_said: `${doer} came in ${yr} and said the police had been round, before anybody else could say it.`,
    asked_if_killed: `${doer} asked ${hm} in ${yr}, to ${hs} face, whether ${yours ? 'you were' : `${heOf(subj)} was`} going to be killed over it.`,
    told_to_keep_quiet: `${doer} had it explained to ${vref} in ${yr} what a man remembers and what he doesn't.`,
    brought_word: `${doer} came to ${vref} in ${yr} with word of a squad, while there was still time to do something.`,
    answered_for: `${doer} answered for ${vref} in ${yr}, when ${you ? 'you' : he(holder)} had been wronged and could not do it alone.`,
    left_to_it: `${doer} knew what had been done to ${vref} in ${yr}, and said these things happen.`,
    trusted_with: `${doer} trusted ${vref} with a contract in ${yr}, and has been checking the newspaper ever since.`,
    warned_boss: `${doer} warned ${vref} about a faction in ${yr}, at night, in a car, with the radio on.`,
    // layer 3: seats, the law, prison
    killed_my_witness: `${doer} had ${vref} killed before ${victim ? he(victim) : 'the witness'} could testify, in ${yr}, and the judge adjourned for lunch.`,
    was_tested: `${doer} fed ${you ? 'you' : him(holder)} a false story to see if ${you ? 'you' : he(holder)} would carry it to the police, in ${yr}.`,
    was_a_fed: `${doer} sat at ${you ? 'your' : his(holder)} table for years and was a federal agent the whole time. It came out in ${yr}.`,
    vouched_for_a_fed: `${doer} vouched for a man who turned out to be a federal agent, in ${yr}.`,
    informed: `${doer} talked to the police about ${you ? 'your' : his(holder)} people in ${yr}, over a cheap coffee, and was paid in cigarettes.`,
    offered_bribe: `${doer} offered ${vref} money to look the other way, in ${yr}, folded into a menu.`,
    paid_for_campaign: `${doer} paid for ${vposs} campaign in ${yr}, and the posters had a very flattering photograph.`,
    stopped_paying: `${doer} stopped paying ${vref} in ${yr}, and the telephone stopped ringing the next day.`,
    did_business: `${doer} did business with ${vref} in ${yr}, and kept ${his(subj)} word, and shook hands with a clean palm.`,
    cornered_sugar: `${doer} bought up all the sugar in the borough in ${yr}, and ${vref} had to put treacle in the gin.`,
    killed_innocent: `${doer} had ${vref} killed for a rat in ${yr}, and ${victim ? he(victim) : 'he'} was not one.`,
    beat_me: `${doer} put ${vref} on the floor in front of the whole tier in ${yr}, and went back to ${his(subj)} soup.`,
    sent_away: `${doer} sent ${vref} away from the city, under suspicion, in ${yr}, on a train with a good lunch and a bad ending.`,
    kept_in_touch: `${doer} kept in touch with ${vref} from inside, in ${yr}, with a postcard every month, always of the same church.`,
    did_time_together: `${doer} and ${vnom} did time together in ${yr}, and can tell you what the soup was like on every day of the week.`,
    looked_after_family: `${doer} looked after the families of the men inside, in ${yr}, and nobody forgot the coal.`,
    let_it_go_by: `${doer} was asked for something by ${vref}, from inside, in ${yr}, and let it go by.`,
    family_not_looked_after: `${doer} let the families of the men inside go without, in ${yr}, and the wives have long memories and good aim.`,
    looked_after_me: `${doer} looked after ${vref} when the law came, in ${yr}, and had a lawyer at the door before the detective had his hat off.`,
    left_me_inside: `${doer} left ${vref} to the lawyer the court gave ${you ? 'you' : him(holder)}, in ${yr}: a man who read the file in the elevator.`,
    // evenings, gifts, favours, pressure
    night_out: `${doer} took ${vref} out for an evening${at} in ${yr}, and the headwaiter bowed twice.`,
    drank_together: `${doer} and ${vnom} drank${at} until they closed, in ${yr}, and were poured into separate cabs by a bartender who had seen worse.`,
    raised_hell: `${doer} and ${vnom} raised hell${at} in ${yr}, and a piano paid for it.`,
    ringside: `${doer} took ${vref} ringside at the fights in ${yr}, and bet on the wrong man, loudly.`,
    the_track: `${doer} took ${vref} to the track in ${yr}, and the horse had a name nobody could say with a straight face.`,
    at_mass: `${doer} sat beside ${vref} at Mass in ${yr}, and shared a hymnal and a cough drop.`,
    put_forward: `${doer} put ${vref} forward in ${yr}, for a place that ${you ? 'you' : he(holder)} would never have asked for.`,
    opened_the_door: `${doer} opened a door for ${vref} in ${yr}, and stood back to let ${you ? 'you' : him(holder)} go first.`,
    let_me_go: `${doer} told ${vref} in ${yr} that there was nothing owing. ${Hh} ${you ? 'have' : 'has'} gone over it since, and there wasn't a catch.`,
    got_out: `${doer} got ${vref} out in ${yr}, sooner than the judge had in mind.`,
    sunday_dinner: `${doer} had ${vref} to Sunday dinner in ${yr}, and the gravy was the good gravy.`,
    walk_piers: `${doer} and ${vnom} walked the length of the piers in ${yr}, and bought roasted chestnuts, and did not talk about work.`,
    confided: `${doer} heard ${vref} out on the piers and kept it quiet, in ${yr}, and told nobody, not even the gull.`,
    ballgame: `${doer} took ${vref} to a ball game in ${yr}, and the hot dogs were bad and the memories good.`,
    talked_business: `${doer} showed ${vref} how the money moves, in ${yr}, with a pencil and a napkin, and then ate the napkin, to be safe.`,
    asked_advice: `${doer} came to ${vref} for advice in ${yr}, and listened, which is rarer than advice.`,
    wine: `${doer} sent ${vref} a case of wine in ${yr}, the red with the cork, not the screw top.`,
    toys: `${doer} sent toys for ${you ? 'your' : his(holder)} children at Christmas, ${yr}, and the biggest one was a fire engine nobody could afford.`,
    paid_doctor: `${doer} paid the doctor's bills for ${you ? 'your' : his(holder)} family in ${yr}, and the doctor, who is a Methodist, sent a note of thanks.`,
    gold_cross: `${doer} sent a gold cross for ${you ? 'your' : his(holder)} baby in ${yr}, and the grandmother wore it first.`,
    tribute: `${doer} brought ${vref} tribute in ${yr}, more than ${he(subj)} had to, in an envelope that did not close.`,
    hospital_bed: `${doer} found ${you ? 'your' : his(holder)} mother a bed at the good hospital in ${yr}, with a window and a nurse who brought lemon ices.`,
    paid_for_school: `${doer} paid for ${you ? 'your' : his(holder)} child's schooling in ${yr}, and the child now corrects everybody's grammar.`,
    paid_for_funeral: `${doer} paid for the funeral, and would not hear a word about it, in ${yr}, and sent the band home with a ham.`,
    paid_the_doctor: `${doer} paid for a specialist when ${you ? 'your' : his(holder)} family could not, in ${yr}, and the specialist wore spats.`,
    brokered_peace: `${doer} sat ${vref} down with an enemy and made the peace, in ${yr}, at a table with the knives taken away.`,
    meddled: `${doer} tried to make a peace that nobody had asked for, in ${yr}, and nearly started a war over the sauce.`,
    blood_price: `${doer} paid ${vref} the blood price in ${yr}, in cash, in a box, with a priest standing by.`,
    apologised: `${doer} apologised to ${vref} in front of everyone in ${yr}, and it cost ${him(subj)} a year's sleep and a good hat.`,
    mocked: `${doer} made ${vref} the joke of the club in ${yr}, and the joke has legs.`,
    refused_hand: `${doer} refused ${you ? 'your' : his(holder)} hand in front of people in ${yr}, and looked at it like a dead fish.`,
    insulted_spouse: `${doer} said something about ${you ? 'your' : his(holder)} ${holder.sex === 'm' ? 'wife' : 'husband'} in ${yr}, and the whole table inspected the tablecloth.`,
    old_country_insult: `${doer} insulted ${vref} in the old language, in front of the old men, in ${yr}, and one of them dropped a spoon.`,
    made_wait: `${doer} kept ${vref} three hours on a hard chair in ${yr}, with a clock on the wall and no coffee.`,
    threw_drink: `${doer} threw a drink in ${you ? 'your' : his(holder)} face in ${yr}. It was a good whiskey, which made it worse.`,
    dressed_down: `${doer} dressed ${vref} down in front of the whole crew in ${yr}, with the language of a longshoreman and the volume of a church bell.`,
    sent_men: `${doer} sent men to stand outside ${you ? 'your' : his(holder)} door in ${yr}, in good hats, doing nothing, for a week.`,
    dead_canary: `${doer} left a dead canary in ${you ? 'your' : his(holder)} mailbox in ${yr}, with a ribbon on it.`,
    burned_car: `${doer} burned ${you ? 'your' : his(holder)} car in the street in ${yr}. The whole block came out to watch, and a kid sold lemonade.`,
    shakedown: `${doer} leaned on ${you ? 'your' : his(holder)} business in ${yr}, and bought an apple on the way out and did not pay.`,
    squeezed: `${doer} put ${vref} on an envelope in ${yr}, and the envelope has been getting fatter.`,
    lent_vig: `${doer} lent ${vref} money at the vig in ${yr}, six for five, and smiled at the arithmetic.`,
    blackmailed: `${doer} used what ${he(subj)} knew against ${vref} in ${yr}, and kept it in a drawer for when it was needed.`,
    stood_up_for: `${doer} stood up for ${vref} in ${yr}, in a place where it was not safe, with a chair under ${his(subj)} arm.`,
    introduced: `${doer} was brought to ${vref} as a friend of the family in ${yr}, which means somebody vouched, and somebody will pay if it goes wrong.`,
    won_at_cards: `${doer} took ${vposs} money at cards in ${yr}, and counted it twice, slowly, in front of ${vref}.`,
    lost_at_cards: `${doer} lost to ${vref} at cards in ${yr}, paid on the spot, and made a joke of it. The joke cost ${him(subj)} a week of sleep.`,
    flattered: `${doer} said in ${yr}, in front of people, that there was never a man like ${vref}. It was the best Christmas toast anybody had heard.`,
    heard_worse: `${doer} was the subject of a story ${vsub} heard in ${yr}, over a plate of clams, from somebody who hated to bring it up.`,
    stole_credit: `${doer} told the table in ${yr} about a job ${vsub} did, and told it as his own.`,
    whispered: `${doer} went to the boss in ${yr} with a story about ${vref}, and it was traced back to the chair it came from.`,
    blamed_him: `${doer} put ${vref} in the frame for a mistake of ${his(subj)} own, in ${yr}.`,
    set_at_odds: `${doer} said something about ${vref} in ${yr}. At least, that is how it was told.`,
    caught_lying: `${doer} was caught in a lie in ${yr}, at the table, with ${his(subj)} mouth full.`,
    smeared: `${doer} spread a lie about ${vref} in ${yr}, and by Friday it had a second half.`,
    framed: `${doer} framed ${vref} for the police in ${yr}, with a gun, a bag and a good cousin.`,
    burned_out: `${doer} burned ${you ? 'your' : his(holder)} business to the ground in ${yr}, and the whole neighbourhood stood in its slippers and watched.`,
    rigged: `${doer} sat ${vref} down at a rigged game in ${yr}, and dealt with a smile, and pocketed with a bigger one.`,
    lured: `${doer} invited ${vref} to dinner in ${yr}, to be killed there, and ordered the veal for the table first.`,
    tried_to_turn: `${doer} tried to turn ${vref} against ${you ? 'your' : his(holder)} own people in ${yr}, over a glass of anisette.`,
    // the work
    pulled_off_job: `${doer} pulled off a job with ${vref} in ${yr}, and the two of them split a lobster, and have not mentioned it since.`,
    worked_together: `${doer} and ${vnom} did a piece of work together in ${yr}, and nobody talks about it. That is the kind of job it was.`,
    botched_job: `${doer} botched a job ${vsub} was on, in ${yr}, and spent a week in a different borough.`,
    left_holding: `${doer} left ${vref} holding the bag on a job in ${yr}, and the bag was heavy, and smelled of fish.`,
    turned_down_job: `${doer} turned ${vref} down for a piece of work in ${yr}, with a story about a bad knee.`,
    took_our_work: `${doer} did a job in ${yr} that ${vsub} had put aside, and sent over a box of pastry afterwards, and the pastry was yesterday's.`,
    let_it_ride: `${doer} heard ${vref} out in ${yr} about the work going to another crew, said something would be done, and went back to ${his(subj)} soup.`,
    let_job_go: `${doer} let a piece of work ${vnom} offered go to waste in ${yr}, and a rival picked it up and was seen wearing a new coat.`,
    fair_end: `${doer} gave ${vref} a fair end of a job in ${yr}, and counted it out on the table in front of the crew.`,
    short_end: `${doer} gave ${vref} the short end of a job in ${yr}, and said the rest went to expenses. Some joke.`,
    // the night of a score (sim/heist/after.ts): what a man remembers of the others, and what the people in the building do
    left_behind: `${doer} drove away from a job${at} in ${yr} with ${vref} still inside.`,
    carried_out: `${doer} carried ${vref} out of a job${at} in ${yr}, when ${he(subj)} could have had both hands free for the money.`,
    went_back_for_him: `${doer} went back for ${vref} on a job${at} in ${yr}, and nobody had told ${him(subj)} to.`,
    held_his_nerve: `${doer} kept ${his(subj)} hands steady on a job${at} in ${yr}, with the police already on their way.`,
    lost_his_head: `${doer} went to pieces on a job${at} in ${yr}, and has never brought it up.`,
    shouted_at_on_job: `${doer} took ${vref} by the coat on a job${at} in ${yr}, in front of the others.`,
    steadied_on_job: `${doer} put a hand on ${vref}'s shoulder${at} in ${yr}, until the shaking stopped, and told nobody.`,
    saw_and_said_nothing: `${doer} saw ${vref} put something in a pocket on a job in ${yr}, and looked at the ceiling.`,
    pocketed_on_job: `${doer} put something in ${his(subj)} own coat on a job${at} in ${yr}, and thought nobody saw.`,
    fat_share: `${doer} gave ${vref} more than had been agreed for a job in ${yr}, and did not mention it.`,
    kept_my_end: `${doer} kept ${you ? 'your' : `${his(holder)}`} end of a job safe in ${yr}, until there was a hand free to take it.`,
    spent_my_end: `${doer} had ${you ? 'your' : `${his(holder)}`} end of a job to look after in ${yr}, and by the first visit there was nothing left of it to talk about.`,
    brought_his_end: `${doer} brought ${victim && victim.id !== holder.id ? nm(victim) : vref}'s end of a job to the house in ${yr}, all of it, and would not sit down.`,
    kept_his_end: `${doer} kept ${victim && victim.id !== holder.id ? nm(victim) : vref}'s end of a job in ${yr}, and came to the funeral in a new hat.`,
    tied_to_chair: `${doer} tied ${vref} to a chair${at} in ${yr}, and asked whether it was too tight.`,
    robbed_the_place: `${doer} robbed ${vref}${at} in ${yr}, to ${you ? 'your' : his(holder)} face.`,
    decent_on_a_job: `${doer} robbed the place where ${vref} worked, in ${yr}, and was decent about it.`,
    showed_mercy: `${doer} showed ${vref} mercy in ${yr}, when ${he(subj)} did not have to, and went home and was quiet at dinner.`,
    took_rent: `${doer} took what ${vsub} had, and took it hard, in ${yr}, down to the clock off the wall.`,
    stood_by_me: `${doer} stood by ${vref} when a job went wrong, in ${yr}, and drove the car with one wheel on the curb.`,
    drove_for_me: `${doer} drove for ${vref} in ${yr}, and never once asked where.`,
    // the deniables
    pulled_in: `${doer} pulled ${vref} into ${his(subj)} business in ${yr}, on a handshake and a promise about Christmas.`,
    cut_loose: `${doer} cut ${vref} loose in ${yr}, when ${you ? 'you were' : he(holder) + ' was'} no more use to ${him(subj)}.`,
    stood_behind: `${doer} stood behind ${vref} when the police came, in ${yr}, and did not blink while the detective did.`,
    took_my_part: `${doer} stood up for ${vref} in ${yr}, when somebody had laid a hand on ${vref === 'you' ? 'you' : 'one of the help'}.`,
    visit_seen: `${doer} gave ${vref} the chair on visiting day in ${yr}, and there was only the one chair.`,
    visit_missed: `${doer} left ${vref} standing in the corridor in ${yr}, three visiting days running.`,
    did_time_with: `${doer} and ${vsub} did time together, and walked round the same yard until ${yr}.`,
    table_helped: `${doer} saw ${vref} at the table in ${yr}, and did what was asked.`,
    table_kin: `In ${yr} ${dm} did a good turn for ${vref}, by way of somebody who had asked for it at the table.`,
    table_kin_no: `Somebody went to the table in ${yr} to ask for something for ${vref}, and ${doer} said no.`,
    table_warned: `${doer} was asked in ${yr} to do something about ${vref}, and did.`,
    table_refused: `${doer} heard ${vref} out in ${yr}, to the end, and said no.`,
    table_missed: `${doer} kept ${vref} waiting in ${yr}, two evenings running, and never looked over.`,
    held_the_door: `${doer} thanked ${vref} by name in ${yr}, the morning after they came for the place and didn't get it.`,
    spoke_up: `${doer} answered ${vref} back in ${yr}, in front of a waiter.`,
    paid_over: `${doer} sent ${vref} more than was asked in ${yr}, six months running.`,
    brought_him_in: `${doer} had an idea in ${yr}, and told ${vref} about it before doing it.`,
    showed_them_up: `${doer} filled the envelope so fat in ${yr} that ${vsub} had to explain ${vsub === 'you' ? 'your' : his(holder)} own.`,
    wrongly_called: `${doer} called ${vref} a thief in ${yr}, in front of the others, and it was somebody else.`,
    beaten_for_it: `${doer} had ${vref} taken down to the cellar in ${yr}, over what was missing from the drawer.`,
    shrugged_off: `${doer} left ${vref} to it in ${yr}, and went in to dinner.`,
    kept_at_post: `${doer} kept ${hm} standing at another man's door in ${yr}, and said it suited ${hm}.`,
    hung_out: `${doer} let ${vref} take the fall alone in ${yr}, and sent a fruit basket to the jail.`,
    silenced: `${doer} had ${vref} silenced in ${yr}, and the church bells went on ringing.`,
    gave_alibi: `${doer} swore ${vsub} was somewhere else, in ${yr}, with ${his(subj)} hand on a Bible ${he(subj)} had never opened.`,
    // wars and crackdowns
    shot_down_kin: `${doer}'s task force shot ${vref} down in ${yr}, in front of a bakery, and left the door open.`,
    fed_to_feds: `${doer} gave ${you ? 'your' : his(holder)} people to the government in ${yr}, in a nice suit, with a nice smile.`,
    came_over: `${doer} came over from the other side in ${yr}, with names, and a suitcase, and a reason.`,
    held_the_line: `${doer} held the line beside ${vref} in the war, in ${yr}, with a cold coffee and a hot pistol.`,
    sent_back: `${doer} sent ${vref} back to ${you ? 'your' : his(holder)} own people with a message, in ${yr}, and the message was a hat full of something unpleasant.`,
    // orders from above
    kicked_up_more: `${doer} kicked up more than was asked, and let it be known, in ${yr}, with a bow.`,
    came_up_short: `${doer} came up short when the family needed it, in ${yr}, and was told so in front of a priest.`,
    stood_behind_chair: `${doer} stood behind ${vposs} chair at a sit-down, in ${yr}, and did not say a word, and did not need to.`,
    noticed_nerve: `${doer} noticed that ${vnom} came to a sit-down with empty hands, in ${yr}, and decided it was either courage or stupidity.`,
    covered_for_me: `${doer} swore ${vsub} was at ${his(subj)} table the night the police came asking, in ${yr}, and described the soup.`,
    refused_alibi: `${doer} would not swear to where ${vnom} had been that night, in ${yr}, and went home early.`,
    took_the_boy: `${doer} took ${vposs} boy in hand when nobody else would, in ${yr}, and taught him to tie a tie.`,
    carried_envelope: `${doer} carried an envelope across town for ${vref} and asked nothing, in ${yr}, and did not peek, much.`,
    opened_envelope: `${doer} opened an envelope that ${vsub} had sealed, in ${yr}, and put it back with a steaming kettle and a worried face.`,
    christening_gift: `${doer} came to the christening with a gift that was noticed, in ${yr}: a silver cup with the baby's name misspelled, which made it more precious.`,
    skipped_christening: `${doer} was not at the christening, in ${yr}, and everybody saw the empty place, and somebody put a hat on it.`,
    outshone: `${doer} gave more at a christening than ${vsub} could, in ${yr}, and made sure it showed, from the door.`,
    lawyers_fund: `${doer} gave to the lawyers' fund without being chased, in ${yr}, and the lawyers noticed.`,
    told_the_boss: `${doer} told ${vref} what the men were really saying, in ${yr}, and had to say it twice, because the first time was too polite.`,
    talked: `${doer} talked about ${vref} to the one person who should not have heard it, in ${yr}, at a wake, between the sandwiches.`,
    drove_the_boss: `${doer} drove ${vref} at night and kept what was said in the car, in ${yr}, and has the radio on now whenever anybody gets in.`,
    // at home, with the crew, between the families
    kitchen_table: `${doer} and ${vnom} sat up at the kitchen table in ${yr}, and nobody looked at the clock, and the coffee went cold twice.`,
    old_stories: `${doer} and ${vnom} went through the old stories in ${yr}, all of them, and some twice, and the fish got bigger each time.`,
    put_to_bed: `${doer} put ${vref} to bed in ${yr}, and stayed until ${you ? 'you were' : he(holder) + ' was'} asleep, and then took off ${his(subj)} shoes.`,
    stayed_in: `${doer} and ${vnom} stayed in together in ${yr}, which is rarer than it should be, and the radio was on.`,
    shore_day: `${doer} and ${vnom} spent a day at the shore in ${yr}, and got sunburned like a pair of lobsters, and nobody asked either of them for anything.`,
    pictures_night: `${doer} and ${vnom} sat through the pictures together in ${yr}, and cried at the wrong parts.`,
    street_feast: `${doer} and ${vnom} walked the feast together in ${yr}, pinned dollars on the saint, and were seen.`,
    graves_visit: `${doer} and ${vnom} went to the graves together in ${yr}, and said the names, and argued about the flowers.`,
    new_coat: `${doer} bought ${vref} a coat that fit, in ${yr}, camel hair, with a good lining.`,
    paid_the_rent: `${doer} paid ${you ? 'your' : his(holder)} rent for the year, in ${yr}, and walked out of the room when anybody tried to say thank you.`,
    holiday_present: `${doer} remembered ${vref} at the holidays in ${yr}, with a panettone the size of a hatbox.`,
    remembered_birthday: `${doer} remembered ${you ? 'your' : his(holder)} birthday in ${yr}, when nobody else did, with a cake and a bad candle.`,
    birthday_party: `${doer} gave ${vref} a birthday party in ${yr}, with too many people in the room and one dead plant.`,
    taught_me: `${doer} taught ${vref} something worth the learning, in ${yr}, and made ${him(victim ?? subj)} wash the car first.`,
    took_a_pupil: `${doer} came to ${vref} to learn in ${yr}, and listened, with a notebook ${he(subj)} never wrote in.`,
    showed_the_ropes: `${doer} showed ${vref} the ropes in ${yr}, with the mistakes left in, and the lesson in the mistakes.`,
    made_us_talk: `${doer} would not let ${vref} leave the table until it was settled, in ${yr}, and locked the door, and put the key in the soup.`,
    club_afternoon: `${doer} and ${vnom} spent a long afternoon at the club in ${yr}, and talked about nothing much, over a pot of coffee that could have stripped paint.`,
    stood_a_round: `${doer} stood the table a round in ${yr}, and did not look at the bill, and everybody noticed that, too.`,
    botched_my_round: `${doer} covered ${you ? 'your' : his(holder)} round in ${yr} and got it wrong, and a baker has not spoken to anyone since.`,
    covered_my_shift: `${doer} walked ${you ? 'your' : his(holder)} round for a day in ${yr}, and nothing was missing, and the tailor sent a note.`,
    spoke_well: `${doer} spoke well of ${vref} where it counted, in ${yr}, and it got around, with improvements.`,
    fumbled_errand: `${doer} was late with something that mattered, in ${yr}, and made no excuse, which was worse than any excuse.`,
    kept_company: `${doer} sat with ${vref} at the club in ${yr} and said nothing, which was noticed, and discussed, and approved.`,
    ran_with: `${doer} and ${vnom} agreed to run together in ${yr}, and shook on it, and then washed their hands.`,
    poached_man: `${doer} took a man from ${you ? 'your' : his(holder)} crew without asking, in ${yr}, and the man was wearing a new hat.`,
    after_his_man: `${doer} went after one of ${you ? 'your' : his(holder)} men in ${yr}, and the man told it at breakfast.`,
    left_standing: `${doer} asked ${vref} to come and work for ${yours ? 'you' : him(subj)} in ${yr}, got a yes, and then thought better of it.`,
    given_away: `${doer} gave ${vref} away in ${yr} to settle a bill, the way you'd leave a watch.`,
    sent_home_again: `${doer} asked ${vref} to come over in ${yr}, and then sent ${vref} home again with the man ${vnom} had left.`,
    cut_loose_quietly: `${doer} told ${vref} that the calls would be fewer, in ${yr}, in a voice you use for a dying aunt.`,
    courted_openly: `${doer} and ${vnom} walked out together in ${yr}, in daylight, where everyone could see, and the mothers in the windows took notes.`,
    courted_properly: `${doer} came to the front door in ${yr} as a man should, with flowers and a clean collar, and asked after ${you ? 'your' : his(holder)} family's daughter.`,
    unwelcome_suit: `${doer} came calling on ${you ? 'your' : his(holder)} family's daughter in ${yr}, and was not wanted, and was fed anyway, which is manners.`,
    courted_in_secret: `${doer} and ${vnom} met where nobody would look, in ${yr}, and everybody looked.`,
    courted_my_daughter: `${doer} was seeing ${vref} behind the family's back, in ${yr}, and the whole parish brought it up at the baker's.`,
    sent_word: `${doer} paid ${vref} the courtesy of a call in ${yr}, with something for the children, and did not stay for coffee.`,
    unwelcome_visit: `${doer} called at the house in ${yr} while ${you ? 'you were' : he(holder) + ' was'} out, and was not wanted, and left a very large cake.`,
    paid_respects: `${doer} came to the wake in ${yr}, and knelt, and was seen to, and ate a sandwich.`,
    stood_by_her: `${doer} stood on the step in ${yr} and said it to ${you ? 'your' : his(holder)} face, and did not look away, and did not take off the hat.`,
    beaten_at_door: `${doer} and ${his(subj)} brothers put ${vref} on the pavement outside the door, in ${yr}, and went back in for their coffee.`,
    // across a table (talk/)
    accused_me: `${doer} put something to ${hm} in ${yr}, and watched ${hs} face while ${hh} answered.`,
    asked_for_time: `${doer} asked ${hm} for more time, in ${yr}, when the day had come.`,
    asked_the_price: `${doer} asked ${hm} what was in it, in ${yr}, on the way there.`,
    broke_word_to_kin: `${doer} gave ${vref} a promise and did not keep it, in ${yr}.`,
    called_me_off: `${doer} called ${hm} off in ${yr}, like a dog, and did not say why.`,
    confided_in: `${doer} told ${hm} something in ${yr} that does not get told to everybody.`,
    cut_short: `${doer} got up and left, in ${yr}, with ${hm} half way through a sentence.`,
    gave_me_the_seat: `${doer} put ${hm} in the chair in ${yr}. It was still warm.`,
    gave_me_time: `${doer} gave ${hm} until the spring, in ${yr}, with the money already late.`,
    good_counsel: `${doer} told ${hm} what to do about the boy, in ${yr}, and did not make a speech of it.`,
    heard_me_out: `${doer} sat and listened to ${hm} in ${yr}, to the end, and did not look at the clock.`,
    in_it_together: `There is something ${pair.charAt(0) === 'Y' ? `y${pair.slice(1)}` : pair} were in together, in ${yr}. It does not get talked about.`,
    keeps_accounts: `${Hh} came to say thank you in ${yr}, and ${dm} said that it was in the book. ${Hh} thought that was right.`,
    kept_his_place: `${doer} reminded ${hm} in ${yr} who worked for whom, and ${hh} took it.`,
    kept_my_house: `They came at six in the morning, in ${yr}, and after that ${dm} kept the house going. The rent was paid, and the milk.`,
    kept_my_secret: `${doer} found out something about ${hm} in ${yr}. Nothing has come of it.`,
    kept_quiet_about_it: `${Hh} told ${dm} something dangerous in ${yr}, and nobody else ever heard of it.`,
    led_me_wrong: `${Hh} stood up with ${dm} at the table in ${yr}. It came to nothing, and people had seen who was standing.`,
    left_me_wondering: `${doer} found out something about ${hm} in ${yr}, and smiled, and changed the subject.`,
    left_out: `${doer} told ${hm} in ${yr} that it was off. It was only off for ${hm}.`,
    left_the_house: `${doer} had promised to look after the house in ${yr}, when they took ${vref}. The grocer stopped the credit on the first of the month.`,
    lent_me: `${doer} lent ${hm} money in ${yr}, and did not ask what it was for.`,
    lied_to_me: `${doer} told ${hm} a lie in ${yr}, across a table, and ${hh} let it go by.`,
    made_excuses: `${doer} had reasons, in ${yr}. ${Hh} had been hoping for something else.`,
    made_me_small: `${doer} made ${hm} ask twice for a loan, in ${yr}.`,
    made_the_introduction: `${doer} got two families into one room in ${yr}, and there was a match in it.`,
    made_trouble: `${doer} brought ${hm} a quarrel in ${yr}, at the table, on a night ${hh} had meant to enjoy.`,
    moved_against: `${doer} went round asking people, in ${yr}, to have ${hm} put out of ${hs} seat.`,
    nerve_to_ask: `${doer} asked ${hm} for something in ${yr} that ${hh} still tells people about.`,
    no_regrets: `${doer} told ${hm} in ${yr} that it would be done again the same way.`,
    paid_early: `${doer} paid ${hm} back in ${yr}, before the day. ${Hh} had not known that people did that.`,
    put_a_price_on_it: `${Hh} came to say thank you in ${yr}, and ${dm} told ${hm} what it had cost.`,
    put_him_off: `${Hh} asked to see ${dm} in ${yr}, and it had to wait.`,
    put_out: victim && victim.id !== holder.id ? `${doer} had ${vref} put out in ${yr}. ${Hh} had been ${hisOf(victim)} man.` : `${doer} had ${hm} put out of ${hs} seat in ${yr}, between the soup and the meat.`,
    quick_tongue: `${doer} made ${hm} laugh in ${yr}, at ${hs} own expense.`,
    remembered_mine: `${doer} remembered ${victim ? vref : 'the day'} in ${yr}, without being told what day it was.`,
    said_it_to_my_face: `${doer} said it to ${hs} face in ${yr}, and did not dress it up.`,
    sat_badly: `${pair} sat down together in ${yr}, and it did not go well.`,
    sat_with: `${pair} sat down together in ${yr}, and nobody was in a hurry to get up.`,
    saw_through_me: `${doer} asked ${hm} one question in ${yr}, and had the answer off ${hs} face before ${hh} gave it.`,
    taught_him: `${yours ? 'You' : doer} taught ${hm} something worth knowing, in ${yr}, and did it ${yours ? 'yourself' : subj.sex === 'f' ? 'herself' : 'himself'}, at a kitchen table, with the clock going.`,
    took_him_in: `${you ? 'You were' : `${He(holder)} was`} in the wrong crew, and in ${yr} ${dm} paid to have ${hm} in ${yours ? 'yours' : subj.sex === 'f' ? 'hers' : 'his'}.`,
    fathers_friend: yours ? `You were a friend of ${vref}, and you still come to the house.` : `${doer} was a friend of ${vref}, and still comes to the house.`,
    friends_child: `${yours ? 'You are' : `${doer} is`} ${victim ? nm(victim) : 'an old friend'}'s ${subj.sex === 'm' ? 'boy' : 'girl'}, and for ${hm} that settles a good many questions.`,
    bought_me_in: `${doer} put up the money in ${yr} that got ${hm} ${hs} own counter to stand behind.`,
    paid_me_to_go: `${doer} paid ${hm} to walk away from a place in ${yr}, and paid properly.`,
    asked_what_i_wanted: `${doer} asked ${hm} in ${yr} what sort of husband ${hh} wanted. Nobody else had.`,
    took_me_to_supper: `${doer} took ${hm} to supper in ${yr}, more than once, and asked how things were, and waited for the answer.`,
    talked_me_out_of_it: `${doer} sat up with ${hm} in ${yr} until ${hh} had put it down. ${vref === 'you' ? 'You are' : `${Cap(vref)} is`} alive because of that night.`,
    asked_me_to_forget: `${doer} asked ${hm} in ${yr} to let ${vref} alone. ${Hh} had a photograph on the shelf at the time.`,
    spoke_up_for_me: `${doer} said a word for ${hm} in ${yr}, to somebody who mattered.`,
    paid_for_lessons: `${doer} paid for ${hm} to be taught something in ${yr}, and asked once how it was going.`,
    saw_to_it: `There was something ${hh} wanted, in ${yr}, and ${dm} saw to it.`,
    seen_with: `Somebody saw ${dm} with ${vref} in ${yr}, and made a point of mentioning it.`,
    spoken_for: `${Hh} heard ${dm} well spoken of in ${yr}, by ${vref}, who does not do it for everybody.`,
    squeezed_me: `${doer} found out something about ${hm} in ${yr}, and sent in a bill.`,
    stood_up_against: `${doer} stood up at the table in ${yr} with the ones who wanted ${hm} out.`,
    stood_up_with_me: `${Hh} stood up with ${dm} at the table in ${yr}, and it came off.`,
    stood_with_another: `${doer} promised to stand behind ${vref}, in ${yr}, for a chair that ${hh} had not got out of.`,
    talked_down_to: `${doer} reminded ${hm} in ${yr} who worked for whom. ${Hh} had not forgotten.`,
    told_me_straight: `${doer} told ${hm} no in ${yr}, and told ${hm} why.`,
    told_no: `${doer} told ${hm} no, in ${yr}. It took one word.`,
    told_on_me: `${doer} told somebody something about ${hm} in ${yr}, and it went round.`,
    told_the_truth: `${doer} told ${hm} something in ${yr} that nobody else would.`,
    told_to_sit: `${doer} told ${hm} to sit down, in ${yr}, in front of everybody, and ${hh} sat.`,
    told_who: `${doer} told ${hm} in ${yr} who killed ${vref}.`,
    took_him_back: `${Hh} had got ${vref} out of the life. In ${yr} ${dm} brought ${him(victim ?? subj)} back into it.`,
    took_it_back: `${doer} had promised ${hm} something, and in ${yr} took it back.`,
    took_it_quietly: `${Hh} said something sharp to ${dm} in ${yr}, and nothing came back.`,
    took_my_boy: `${Hh} wanted ${vref} kept out of the life. In ${yr} ${dm} took the boy in.`,
    took_my_boy_on: `${doer} took ${vref} on in ${yr}, and gave the boy something to do.`,
    took_my_side: victim && victim.id !== holder.id ? `${doer} took ${hs} side against ${vref} in ${yr}.` : `${doer} took ${hs} side in ${yr}, when there was another one going.`,
    took_my_warning: `${doer} listened, in ${yr}, when ${hh} said to be careful.`,
    took_on_the_word: `${doer} took on a dead man's promise to ${hm}, in ${yr}, and shook on it again.`,
    walked_away_from: `${Hh} got up from the table in ${yr} and left ${dm} sitting there.`,
    took_other_side: `${doer} took ${vposs} side against ${hm} in ${yr}, and said so.`,
    leant_on_me: `${doer} leaned on ${hm} in ${yr}, across a table, to get something out of ${hm}.`,
    sent_round: `${doer} sent two men round to ${hm} in ${yr}, about money.`,
    left_the_table: `${doer} got up from the table in ${yr}, with ${hm} still talking.`,
    wants_my_chair: `Somebody told ${hm} in ${yr} that ${dm} had an eye on ${hs} chair.`,
    gave_an_arrest: `${doer} brought ${vref} a man to arrest in ${yr}, in a month when the numbers were thin.`,
    gave_to_the_fund: `${doer} put money in the box for the police widows in ${yr}, and made sure of being seen, and it was still money.`,
    gave_to_the_police: `${doer} picked up a telephone in ${yr} and gave a man to the police. They came to the right door.`,
    gave_up_our_own: `${doer} gave one of our own to the police in ${yr}, and sat down to dinner the same night.`,
    talks_to_police: `The police were lucky a good many times around ${doer} in ${yr}, and somebody counted.`,
    printed_about_him: `${doer} had ${vref} put in the newspapers in ${yr}, with a photograph.`,
    hurt_my_man: `${doer} put a policeman in the hospital in ${yr}. He was one of ${you ? 'yours' : he(holder) === 'she' ? 'hers' : 'his'}.`,
    made_a_fool_of: `${doer} had the whole city laughing at ${vref} in ${yr}. People still bring it up.`,
    cost_the_table: `${doer} did something about a policeman in ${yr} without asking first, and the table paid for it.`,
    brought_down: `${doer} was behind it when ${vref} lost a desk downtown, in ${yr}.`,
    carried_a_tale: `${doer} went to another policeman with a story about ${vref} in ${yr}, and it got back.`,
    had_me_beaten: `${doer} had ${vref} beaten in ${yr}, and ${vref === 'you' ? 'you know' : `${he(holder)} knows`} who sent them, and ${vref === 'you' ? 'you look' : `${he(holder)} looks`} under the car in the mornings.`,
    backed_for_the_chair: `${doer} put money behind ${vref} for the commissioner's chair in ${yr}, when it could have gone to anybody.`,
    backed_the_other: `${doer} had money on the other man in ${yr}, when the commissioner's chair was going.`,
    backed_them_all: `${doer} sent the same envelope to every man who wanted the chair in ${yr}. They compared them.`,
    robbed_him: `${doer} sent somebody in by the kitchen window in ${yr} and took ${you ? 'your' : `${his(holder)}`} work, and the plant.`,
    helped_my_boy: `${doer} did something about half an inch in ${yr}, for ${you ? 'your' : `${his(holder)}`} boy.`,
    // the evenings (see gather/)
    kept_the_photograph: `${doer} hung an old photograph by the door in ${yr}, with ${victim ? vref : 'somebody'} in it. ${Hh} had to walk past it.`,
    sent_me_the_photograph: `${doer} sent ${hm} an old photograph in ${yr}, with ${victim ? vref : 'somebody'} in it, laughing.`,
    stood_between: `${doer} got between ${hm} and a bad quarter of an hour in ${yr}, with a hand flat on each of them.`,
    kept_the_peace: `${doer} stopped a fight under ${hs} nose in ${yr}, and saved the glasses.`,
    spoilt_the_day: `${doer} had a fight in the middle of ${hs} day in ${yr}, among the plates.`,
    laughed_it_off: `Somebody stood on a chair and shouted at ${dm} in ${yr}. ${Hh} saw how it was taken.`,
    repeated_it: `${doer} said one thing to a loud man in ${yr}, and it has been round the ward twice since.`,
    had_walked_out: `${doer} had ${hm} walked out of a party in ${yr}, with a cousin on each elbow.`,
    finished_the_drink: `${Hh} sent for ${dm} across a crowded room in ${yr}. ${Hh} was told in a minute, and watched a drink being finished.`,
    posed_for_them: `${doer} stood out on the step in ${yr} and gave the police the good side.`,
    went_to_the_door: `Somebody turned up in ${yr} whom nobody had asked, and it was ${dm} who went to the door.`,
    said_not_today: `${doer} met ${hm} at a door in ${yr}, with a room full of people behind, and said, “Not today.”`,
    walked_me_in: `Nobody had asked ${hm} in ${yr}, and ${dm} walked in beside ${hm}, the whole length of the room.`,
    walked_him_in: `In ${yr} ${dm} walked a man down the whole length of the room whom ${hh} had not asked, and everybody looked at ${hs} face.`,
    gave_a_wrong_name: `${doer} gave ${hm} a name at a wake in ${yr}. It was the wrong one, and ${hh} knew it.`,
    would_find_out: `${doer} told ${hm} at a wake in ${yr} that it would be found out, who did it, and looked ${hm} in the face to say so.`,
    said_not_to_ask: `${Hh} asked ${dm} at a wake in ${yr} who had done it, and was told that it was better not to ask.`,
    spoke_for_us: `${doer} got up in ${yr} and said a few words in front of everybody, and they were the right ones.`,
    wrong_words: `${doer} got up in ${yr} and said a few words in front of everybody, and they were the wrong ones.`,
    sent_out_a_plate: `${doer} sent two plates out to the men in the car in ${yr}, with compliments. It was the veal.`,
    said_good_evening: `${doer} opened the wrong door in ${yr}, and ${hh} was behind it, and ${dm} said good evening, by name.`,
    stood_in_the_photograph: victim && victim.id !== holder.id ? `There is a photograph from ${yr} with ${dm} in it, standing next to ${vref}. ${Hh} was in the room.` : `${doer} came and stood next to ${hm} for the photograph in ${yr}.`,
    said_it_could_wait: `They were sharing out what was ${hs} at the back of the wake in ${yr}, and it was ${dm} who told them it could wait.`,
    told_me_my_manners: `${doer} told ${hm} how to behave at a wake in ${yr}. ${Hh} had a pencil in ${hs} hand at the time.`,
    spoke_for_the_family: m.kind === 'slight' ? `${doer} promised part of ${hs} money to a dead man's family in ${yr}, with ${hm} standing there.` : `${doer} saw to it in ${yr} that an envelope would come to ${hs} door on the first of the month.`,
    asked_over_the_coffin: `${doer} asked for the place at the wake in ${yr}, with the lid not ten yards off.`,
    left_him_standing: `Somebody held out a hand to ${dm} in ${yr}, in front of a roomful, and it was left there. ${Hh} saw it.`,
    took_my_hand: `${Hh} held out ${hs} hand to ${dm} in ${yr}, the whole way across a floor, and it was taken.`,
    picked_up_my_hat: `${doer} found ${hm} holding on to a wall in ${yr}, and picked up ${hs} hat, and talked about baseball until ${hh} could stand.`,
    asked_how_long: `${doer} asked ${hm} in ${yr} how long it had been. ${Hh} had thought that nobody could tell.`,
    told_me_first: `${doer} told ${hm} in ${yr} that ${vref} was ill, before anybody else had it.`,
    let_me_tell_it: `${doer} let ${hm} tell the old story in ${yr}, all the way through, with the voices.`,
    stopped_the_story: `${doer} stopped ${hm} in the middle of the old story in ${yr}, in front of the children.`,
    told_the_other_half: `${doer} told the children the other half of the old story in ${yr}, the half that always gets left out.`,
    heard_it_out: `${doer} stood by a bench in ${yr} and heard ${hm} say what that whole family was, and did not interrupt.`,
    said_who_i_was: `${Hh} was telling a story against a family in ${yr}, and ${dm} stepped up and gave the name.`,
    danced_with: victim && victim.id !== holder.id ? (m.kind === 'slight' ? `${doer} danced with ${vref} in ${yr}, and ${hh} stood and counted.` : `${doer} got ${vref} up to dance in ${yr}, bad feet and all, and the whole family saw.`) : `${doer} asked ${hm} to dance in ${yr}, and trod on ${hm}, and was forgiven.`,
    asked_what_i_saw: `${doer} asked ${hm} in ${yr} what ${hh} had noticed at a party, and listened to the answer.`,
    not_now: `${Hh} had something to tell ${dm} in the middle of a party in ${yr}, and was told, “Not now.”`,
    took_me_over: `${doer} took ${hm} by the elbow in ${yr} and walked ${hm} across a room to ${vref}.`,
    met_through: `${Hh} and ${dm} were put in front of each other at a party in ${yr}, and it took.`,
    walked_me_into_it: `${doer} walked ${hm} up to ${vref} in ${yr}, with a roomful looking on, and thought that it would help.`,
    let_me_win: `${doer} let ${hm} win at cards in ${yr}, and ${hh} saw it done.`,
    sent_a_bottle: `${doer} sent a bottle over to ${hs} table in ${yr}.`,
    came_to_mine: `${doer} came when ${hh} asked people in ${yr}, and stayed until they were stacking the chairs.`,
    fat_envelope: `${doer} gave ${hm} an envelope in ${yr} that ${hh} had to sit down to open.`,
    said_it_was_thin: `${doer} gave ${hm} a thin envelope in ${yr}, and said so to ${hs} face.`,
    empty_hands: `${doer} came in ${yr} with nothing to hand over, and ${hh} saw it.`,
    took_his_coat_off: `${doer} had nothing to bring in ${yr}, and rolled up a pair of sleeves instead.`,
    thin_envelope: `${doer} gave ${hm} an envelope in ${yr} that you could have read a newspaper through.`,
    walked_past_me: `${doer} was in the same room with ${hm} for a whole evening in ${yr}, and never came over.`,
    did_not_come: `${doer} was asked in ${yr}, and did not come, and there was a chair with nobody in it.`,
    sent_an_envelope: `${doer} did not come in ${yr}, and sent an envelope instead, and it was a fair one.`,
    kept_it_to_the_family: `${doer} shut the door on all of them in ${yr}, and kept the wake to the family.`,
    not_asked: `There was a party in ${yr}, and ${dm} made the list for it, and ${hh} was not on the list.`,
    sat_beside: `${doer} had ${hm} in the next chair in ${yr}, where everybody could see who it was.`,
    sat_lower_down: `${doer} gave ${vref} a better chair than ${hs} in ${yr}.`,
  };
  const more = MORE_LINES[m.act] && withPeople(MORE_LINES[m.act], (k, place, again) => {
    if (k === 'your') return hs; if (k === 'yours') return hs === 'her' ? 'hers' : hs === 'your' ? 'yours' : hs; if (k === 'yourself') return you ? 'yourself' : holder.sex === 'm' ? 'himself' : 'herself'; if (k === 'whose') return yours ? 'your' : again ? hisOf(subj) : `${nm(subj)}'s`;
    if (k !== 'who') return place === 'head' || k === 'You' ? Hh : place === 'does' ? hh : hm;
    // whoever did it has a name the first time, and after that is he or she, if it's plain who that is
    const name = !again ? (place === 'head' ? doer : dm) : yours ? 'you' : subj.sex !== holder.sex || you ? (place === 'done' ? himOf(subj) : heOf(subj)) : subj.first;
    return place === 'head' ? name.charAt(0).toUpperCase() + name.slice(1) : name;
  }).replace('{yr}', String(yr));
  const line = more ?? tbl[m.act] ?? `${doer} ${m.act.replace(/_/g, ' ')} in ${yr}.`;
  const right = line.replace(/\b([Yy])ou was\b/g, '$1ou were').replace(/\b([Yy])ou has\b/g, '$1ou have').replace(/\b([Yy])ou (say|know|think)s\b/g, '$1ou $2').replace(/\b([Hh]e|[Ss]he) were\b/g, '$1 was').replace(/\bhim was\b/g, 'he was').replace(/\bher was\b/g, 'she was');
  return (yours && !/^\{you\}/i.test(MORE_LINES[m.act] ?? '') ? toYou(right) : right) + heard;
}

const [heOf, hisOf, himOf] = [he, his, him];
/** "You was seen, and has been" into "You were seen, and have been": only where it is still the one who did it that the sentence is about. */
const toYou = (s: string) => s.replace(/^You was\b/, 'You were').replace(/^You is\b/, 'You are').replace(/^You has\b/, 'You have').replace(/^You's\b/, 'Your')
  .replace(/, and was (?=told|sick|quiet|civil|very|polite|asked|not wanted|fed|seen|paid|never|home|back|a federal)/g, ', and were ').replace(/,? and has (?=been|not|never|taken|kept|the radio|her nose)/g, ', and have ')
  .replace(', and ever since has been', ', and ever since have been').replace(/^You (?=have hardly|are|grew up|brought|took)(.*)\band (still |sometimes )?(knows|checks|complains|wonders|crosses|has)\b/, (_m, a: string, b: string | undefined, v: string) => `You ${a}and ${b ?? ''}${v === 'has' ? 'have' : v === 'crosses' ? 'cross' : v.replace(/s$/, '')}`)
  .replace(/^You knows\b/, 'You know').replace(/\bwhich you wears\b/, 'which you wear').replace('and always has been', 'and always have been');
const You = (you: boolean, h: Person) => (you ? 'You' : He(h));

export function feelingWord(v: number, key: 'affection' | 'respect' | 'fear' | 'trust'): string {
  const scale: Record<string, [number, string][]> = {
    affection: [[60, 'loves'], [30, 'is fond of'], [8, 'likes'], [-8, 'is indifferent to'], [-30, 'dislikes'], [-60, 'hates'], [-101, 'loathes']],
    respect: [[60, 'reveres'], [30, 'rates highly'], [8, 'respects'], [-8, 'has no view of'], [-30, 'looks down on'], [-101, 'despises']],
    fear: [[60, 'is terrified of'], [30, 'fears'], [10, 'is wary of'], [-101, 'is not afraid of']],
    trust: [[60, 'would trust with his life'], [30, 'trusts'], [8, 'mostly believes'], [-8, 'is unsure of'], [-30, 'distrusts'], [-101, 'would not believe under oath']],
  };
  for (const [t, word] of scale[key]) if (v >= t) return word;
  return '';
}

export const yearsAgo = (w: World, day: number) => Math.floor((w.day - day) / YEAR);
