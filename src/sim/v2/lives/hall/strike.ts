// One strike, a week at a time. On Monday something happens. There are three evenings, and more kitchens than that. On Thursday he stands up in
// front of all of them. On Friday there may be an offer, and he can take it, or hold on for another week, and see who's still there.
import { nm } from '../../../text';
import { remember } from '../../../world';
import { addHeat } from '../../../law';
import { era, isAlive, lim, me, P, pay, skill, yearOf, $, type Ctx, type World } from '../../kit';
import { side } from '../../honest/state';
import { pickBy, say } from '../kit';
import { BLOWS, OWNERS, TERMS, VOICES, WORKS, type Blow } from './data/works';
import { HALL, heads, soup } from './hall';
import type { HallV2, LeadV2, WeekV2, WorksV2 } from './types';

const EVENINGS = 3, SHARE = { full: 1, half: 0.55, none: 0 } as const, HUNGER = { full: -3, half: 5, none: 14 } as const;
const placeOf = (b: HallV2, s: WeekV2) => b.works.find((x) => x.n === s.works)!;
export const outside = (b: HallV2, s: WeekV2) => placeOf(b, s).leads.filter((l) => s.out.includes(l.id));
const share = (b: HallV2, s: WeekV2) => outside(b, s).reduce((a, l) => a + l.n, 0) / Math.max(1, heads(placeOf(b, s)));
const worn = (s: WeekV2) => 1 - s.last / s.most;
const tellIt = (s: WeekV2, t: string) => { if (t) { s.said.push(t); if (s.said.length > 5) s.said.shift(); } return t; };

export function openStrike(c: Ctx, b: HallV2, x: WorksV2, ask: string) {
  const { rng } = c, o = OWNERS[x.nature], most = rng.int(...o.last) * TERMS[ask].hard;
  const s: WeekV2 = { week: 1, works: x.n, tin: b.tin, soup: 'full', last: most, most, evenings: EVENINGS, seen: [], out: x.leads.filter((l) => l.nerve > 14).map((l) => l.id), lies: 0, said: [], had: [], clue: '', ask, heard: 0, hurt: 0 }; b.now = s; b.had[`out:${x.n}`] = c.w.day; monday(c, b, s); HALL.jot(c.w, `${x.name} came out, for ${TERMS[ask].label.toLowerCase()}.`);
}
function monday(c: Ctx, b: HallV2, s: WeekV2) {
  const { w, rng } = c, x = placeOf(b, s), r = worn(s), o = OWNERS[x.nature]; s.evenings = EVENINGS; s.seen = []; s.meeting = undefined; s.clue = rng.pick(o.clues[r > 0.68 ? 'near' : r > 0.34 ? 'mid' : 'long'].filter((t) => t !== s.clue));
  const give = x.nature === 'careful' ? (s.week > 1 ? 0.32 + r * 0.55 : 0) : x.nature === 'poor' ? 0.34 + Math.max(0, r) * 0.34 : r > (x.nature === 'proud' ? 0.8 : 0.72) ? 0.86 : 0;
  s.offer = give > 0.05 ? { pay: Math.min(0.95, Math.round(give * 20) / 20), key: x.nature, t: OFFER[x.nature](Math.round(give * 100), r) } : undefined;
  const l = outside(b, s), keys = Object.keys(BLOWS).filter((k) => !s.had.includes(k) && (k !== 'gentlemen' || !b.friend) && (k !== 'priest' || yearOf(w.day) < 1990) && (k !== 'fell' || (s.week > 2 && yearOf(w.day) < 1975)) && (k !== 'blacks' || x.nature !== 'poor') && (k !== 'letters' || s.week > 1));
  if (keys.length && l.length) { const key = rng.pick(keys), q = BLOWS[key].who; s.had.push(key); s.blow = { key, ...(q ? { who: [...l].sort((a, z) => (q === 'low' ? a.nerve - z.nerve : z.hungry - a.hungry))[0].id } : {}) }; }
}
const OFFER: Record<string, (n: number, r: number) => string> = {
  proud: () => 'He\'s sent for you. He didn\'t look up when you came in. He\'d written a figure on a piece of paper, and he pushed it across with the end of his pencil, as if it had been your idea.',
  careful: (_n, r) => (r > 0.6 ? '"This really is the last of it," said the lawyer. He\'d said so last week, and it was less.' : 'The lawyer has got it typed. "It\'s a generous offer," he said. There was room at the bottom of the page.'),
  poor: () => '"I can do that much," he said. He showed you the book. He turned it round so that you could read it. It\'s so.',
  backed: () => 'He put it in your hand, at the back door, folded up small. "Take it today," he said. "I might not be allowed to say it tomorrow."',
};
const answersOf = (s: WeekV2): Blow['answers'] => (s.blow ? BLOWS[s.blow.key].answers : []);
const stir = (b: HallV2, s: WeekV2, n: number) => { for (const l of outside(b, s)) l.nerve = lim(l.nerve + n); };
function goesIn(c: Ctx, b: HallV2, s: WeekV2, l: LeadV2) { const p = P(c.w, l.id); s.out = s.out.filter((id) => id !== l.id); s.last += 2.5; for (const q of outside(b, s)) q.nerve = lim(q.nerve - 4); return p ? tellIt(s, say(p, pickBy(['{name} went in on Friday, with ' + l.n + ' behind {him}. {He} kept {his} hat over {his} face, and everybody knew the hat.', '{name} has gone in. There are ' + l.n + ' who do what {he} does. Somebody had chalked a word on {his} door by the evening.'], l.id))) : ''; }

export function press(c: Ctx, b: HallV2, arg: unknown): unknown {
  const { w, rng } = c, s = b.now, a = arg as { do: string; key?: string; id?: number }; if (!s) return; if (a.do === 'home') { if (s.end) b.now = undefined; return; } if (s.end) return; const x = placeOf(b, s), you = me(w);
  if (a.do === 'blow') {
    const o = answersOf(s).find((q) => q.key === a.key), p = P(w, s.blow?.who); if (!o || (o.tin && o.tin < 0 && s.tin <= 0) || (o.mine && you.wealth < era(w, o.mine))) return; const key = s.blow!.key; s.blow = undefined;
    const ok = !o.skill || rng.chance(lim(0.4 + (skill(you, o.skill) - 8) * 0.05 + b.name / 300, 0.12, 0.92)), say_ = (t: string) => tellIt(s, p ? say(p, t) : t);
    if (o.tin && ok) s.tin = Math.max(0, s.tin + o.tin * soup(w, x) * 2); if (o.mine) pay(w, -era(w, o.mine), 'a doctor'); if (o.lie) s.lies += o.lie; if (o.heard) s.heard += o.heard; if (o.foul && ok) { s.fouled = true; if (key === 'window') addHeat(you, 8); } if (key === 'gentlemen' && o.key === 'yes') b.had.owes = w.day;
    if (o.hurt) { s.hurt += o.hurt; you.health = Math.max(25, you.health - 12); } if (o.last && ok) s.last += o.last; stir(b, s, ok ? o.nerve ?? 0 : o.badNerve ?? 0); if (o.one !== undefined && p && ok) { const l = x.leads.find((q) => q.id === p.id); if (l) l.nerve = lim(l.nerve + 34); } if (o.one === -1) s.evenings = Math.max(0, s.evenings - 1);
    const t = say_(ok ? o.says : o.bad ?? o.says); if (p && ((key === 'one' && (o.key === 'say' || !ok)))) { const l = x.leads.find((q) => q.id === p.id); if (l) { s.out = s.out.filter((id) => id !== l.id); } } check(c, b, s); return { t, ok };
  }
  if (a.do === 'soup' && a.key && a.key in SHARE) { s.soup = a.key as WeekV2['soup']; return; }
  if (a.do === 'visit') { const l = outside(b, s).find((q) => q.id === a.id), p = l && P(w, l.id); if (!l || !p || s.evenings < 1 || s.seen.includes(l.id)) return; s.evenings--; s.seen.push(l.id); l.nerve = lim(l.nerve + 8 + skill(you, 'presence') * 0.45); return { t: tellIt(s, say(p, KITCHEN[l.want][l.hungry > 45 ? 1 : 0])) }; }
  if (a.do === 'gate' && s.evenings > 0) { s.evenings--; s.heard++; s.last -= 1.4; return { t: tellIt(s, pickBy(['You stood at the back of the place in the dark, and watched who came out, and what they were carrying.', 'You bought the night watchman a coffee. He used to be on a line himself.'], s.week)) }; }
  if (a.do === 'meet' && a.key && VOICES[a.key] && !s.meeting) { s.meeting = a.key; return { t: tellIt(s, speak(c, b, s, a.key)) }; }
  if (a.do === 'take' && s.offer) { finish(c, b, 'met'); return; }
  if (a.do === 'friday' && !s.blow) { friday(c, b, s); return; }
  if (a.do === 'off') { finish(c, b, 'broke'); return; }
}
const KITCHEN: Record<string, [string, string]> = {
  bread: ['{name} had made something out of nearly nothing, and wouldn\'t begin until you had. "How long?" {he} said. You told {him} what you thought. {He} nodded, and gave you the end of the loaf.', 'There was one plate on the table, and {name} said that they\'d already eaten. You could see that they hadn\'t. You ate it, because {he} was watching you, and then you left what was in your pocket under the plate.'],
  proud: ['{name} didn\'t want to talk about it. {He} showed you a chair that {he}\'d mended. "I\'m not going in," {he} said, to the chair.', '{name} came out and shut the door behind {him}. "It\'s fine in there," {he} said. {He} sat down on the step with you. {He} wouldn\'t let you see.'],
  afraid: ['"Everybody else is staying out?" said {name}. "Everybody?" You gave {him} the names, one after another. {He} counted them on {his} fingers, and then {he} got up and put the kettle on.', '{name} had a letter from the landlord. {He} had read it so often that it had come apart. You read it as well. You sat there until {he} laughed at something.'],
  angry: ['{name} walked up and down for an hour, telling you what {he}\'d do to him. You agreed with all of it. When {he}\'d finished, {he} asked if you\'d like a bun.', '"They\'re hungry," said {name}. "Look at them." The children looked at you. {name} hit the wall with {his} hand, and said that {he}\'d stand there until it fell down.'],
};
function speak(c: Ctx, b: HallV2, s: WeekV2, k: string): string {
  const { w } = c, x = placeOf(b, s), weeks = s.tin / Math.max(1, soup(w, x)), n = (key: string) => (s.had.filter((q) => q === `said:${key}`).length); const times = n(k); s.had.push(`said:${k}`);
  if (k === 'tin') { if (weeks >= 2.5) { stir(b, s, 8); return `"There's ${$(s.tin)}," you said. "That's ${Math.floor(weeks)} weeks, if you like cabbage." They cheered the cabbage.`; } stir(b, s, -5 + (s.lies ? 4 : 0)); s.lies = 0; for (const l of outside(b, s)) l.nerve = Math.max(l.nerve, 23); return `"There's ${$(s.tin)}," you said. It was very quiet. Then somebody at the back stood up, and came all the way to the front, and put a dollar on the table.`; }
  if (k === 'why') { stir(b, s, [12, 6, 2][Math.min(2, times)]); return times ? 'You said it again. They know it by heart now. Somebody\'s child was saying it along with you.' : `"${WORKS[x.kind].sore}" That was all that you said. You said it twice. Nobody needed the rest of it.`; }
  if (k === 'soon') { if (worn(s) > 0.66) { stir(b, s, 14); return '"He\'s nearly finished," you said. "Look at his hat." They laughed, and then on the way home a good many of them went round by his gate, and looked at it.'; } stir(b, s, times ? -8 : 4); s.had.push('early'); return times ? '"You said that last time," said somebody. He wasn\'t shouting.' : '"He\'s nearly finished," you said. They wanted it to be so. You watched them go home and tell people.'; }
  s.lies++; stir(b, s, 9); return `"There's money coming," you said. "From the other cities." It was wonderful to see. An old man took your hand in both of his, and you'd have given a good deal to have it back.`;
}
function friday(c: Ctx, b: HallV2, s: WeekV2) {
  const { w, rng } = c, x = placeOf(b, s), part = share(b, s), cost = soup(w, x) * SHARE[s.soup] * part; if (s.tin < cost) { s.soup = 'none'; tellIt(s, 'There wasn\'t enough in the tin for Friday. You turned it over, and hit the bottom of it, and everybody heard that.'); s.tin = 0; } else s.tin -= cost;
  for (const l of outside(b, s)) { l.hungry = lim(l.hungry + HUNGER[s.soup]); l.nerve = lim(l.nerve - 5.5 - s.week * 1.45 - l.hungry * 0.09 + (s.seen.includes(l.id) ? 2 : 0)); }
  if (s.had.includes('early') && s.week > 2 && worn(s) < 0.6) { stir(b, s, -4); s.had = s.had.filter((q) => q !== 'early'); }
  if (s.lies && rng.chance(0.3 * s.lies)) { s.lies = 0; stir(b, s, -17); tellIt(s, '"Which other cities?" somebody asked you, on the stairs, with a lot of people listening. You named one. Somebody had a cousin there.'); }
  for (const l of [...outside(b, s)].sort((a, q) => a.nerve - q.nerve)) if (l.nerve < 24 && rng.chance((26 - l.nerve) / 24)) goesIn(c, b, s, l);
  s.last -= (3.6 + share(b, s) * 3.2) * (0.88 + rng.next() * 0.24); s.week++; if (!check(c, b, s)) monday(c, b, s);
}
function check(c: Ctx, b: HallV2, s: WeekV2): boolean { if (s.end) return true; if (share(b, s) < 0.45) { finish(c, b, 'broke'); return true; } if (s.last <= 0) { finish(c, b, placeOf(b, s).nature === 'poor' ? 'ruined' : 'won'); return true; } return false; }

export function finish(c: Ctx, b: HallV2, k: NonNullable<WeekV2['end']>['k']) {
  const { w } = c, s = b.now!, x = placeOf(b, s), o = P(w, x.owner), you = me(w), out = outside(b, s), marks: string[] = [], weeks = `${s.week} ${s.week === 1 ? 'week' : 'weeks'}`; b.tin = Math.max(0, s.tin); s.blow = undefined; x.strikes++; const kept = k === 'won' ? 1 : k === 'met' ? s.offer!.pay : 0, all = x.leads.filter((l) => isAlive(P(w, l.id)));
  if (k === 'won' || k === 'met') {
    const full = kept >= 0.6; if (full) x.terms.push(s.ask); if (s.ask === 'name' ? full : kept >= 0.45) x.signed ??= w.day; x.sore = lim(x.sore - 60 * kept - 12); b.won++; HALL.talk(w, 6 + 17 * kept); side(w, 'street', 6 * kept); you.standing = lim(you.standing + 5 * kept);
    for (const l of all) { const stayed = out.includes(l); if (stayed) remember(w, l.id, b.who, { kind: kept > 0.8 ? 'debt' : 'esteem', act: 'v2_l_stood_with', w: 8 + 14 * kept }); l.nerve = lim(l.nerve + (stayed ? 24 : 4)); l.hungry = 12; }
    marks.push(kept >= 0.99 ? `${TERMS[s.ask].label}. All of it` : `${TERMS[s.ask].label}. You got about ${Math.round(kept * 100)} in every hundred of it`); if (x.signed === w.day) marks.push(`${heads(x)} of them pay their dues to you now`); marks.push(`It took ${weeks}, and there's ${$(b.tin)} left in the tin`);
  } else { HALL.talk(w, k === 'broke' ? -9 : -14); b.lost++; x.sore = lim(x.sore - 25); you.standing = Math.max(0, you.standing - 3); for (const l of all) { l.nerve = lim(l.nerve - 16); if (k === 'ruined' || out.includes(l)) remember(w, l.id, b.who, { kind: k === 'ruined' ? 'slight' : 'humiliation', act: k === 'ruined' ? 'v2_l_no_gate' : 'v2_l_went_back', w: k === 'ruined' ? 18 : 8 }); if (k === 'broke' && out.includes(l)) b.blacklisted.push(l.id); } marks.push(k === 'broke' ? `${out.length ? `${out.length} of them were still standing there. They won't be let back in` : 'There was nobody left at the gate but you'}` : `${heads(x)} people have got nowhere to go back to`); marks.push(`It took ${weeks}`); if (k === 'ruined') x.shut = w.day; }
  if (s.fouled) marks.push('There are things about it that you wouldn\'t want written down'); if (b.had.owes) { marks.push('A man in a good hat will want to be thanked'); } if (s.hurt) marks.push('Your hand has never quite closed since'); if (o && k !== 'ruined') remember(w, o.id, b.who, { kind: 'slight', act: 'v2_l_out_gate', w: k === 'won' ? 14 : 7 });
  s.end = { k, marks, t: ENDS[k](x, o ? nm(o) : 'He', kept) }; HALL.jot(w, k === 'won' ? `${x.name} gave in, after ${weeks}.` : k === 'met' ? `${x.name} settled, after ${weeks}.` : k === 'broke' ? `They went back in at ${x.name}, after ${weeks}.` : `${x.name} has shut.`);
}
const ENDS: Record<string, (x: WorksV2, o: string, n: number) => string> = {
  won: (x, o) => `${o} came out at ten in the morning, by himself, with no coat on. He walked all along the line until he got to you. "All right," he said. That was all there was of it. Nobody cheered for a moment. They were looking at each other to see if they'd heard.\n\nThen they opened the gate of ${x.name}, and everybody went in, very slowly, with their heads up, as if they'd bought it.`,
  met: (x, _o, n) => (n > 0.65 ? `You read it out in the hall. You read out what they hadn't got, first, and then what they had. There was a vote, with hands, and you counted the hands twice, because you wanted to.\n\nOn Monday the whistle went at ${x.name}, and somebody whistled back.` : `You read it out in the hall. It isn't much. You said so. Somebody asked you if it could have been more, if they'd waited, and you said that you didn't know.\n\nThey went back in on Monday. They didn't look at you, or they all did.`),
  broke: (x) => `By Friday there were more of them inside than out. You could hear the machines at ${x.name} from the hall. You'd got used to not hearing them.\n\nYou went down to the gate to tell the ones who were still there. They'd already folded up the sign. One of them had wrapped it in newspaper, to keep it dry, for next time.`,
  ruined: (x, o) => `It didn't open on Monday, for anybody. There's a chain on it. ${o} gave the keys of ${x.name} to a man with a truck, and then he came across the road and shook hands with everybody, all down the line, and he got to you, and he shook hands with you too.\n\nHe'd told you. He'd turned the book round so that you could read it.`,
};
export function alone(c: Ctx, b: HallV2) { const s = b.now!; for (let i = 0; i < 14 && !s.end; i++) { s.blow = undefined; if (s.offer && s.offer.pay > 0.5) finish(c, b, 'met'); else friday(c, b, s); } if (!s.end) finish(c, b, 'broke'); b.now = undefined; }
const NERVE = (n: number) => (n > 72 ? 'Singing' : n > 52 ? 'Standing up straight' : n > 36 ? 'Stamping {his} feet' : n > 24 ? 'Looking at the gate' : 'Not looking at you');
export function nowView(w: World, b: HallV2) {
  const s = b.now!, x = placeOf(b, s), wk = soup(w, x) * share(b, s), bl = s.blow && BLOWS[s.blow.key], bp = P(w, s.blow?.who), r = worn(s);
  return { kind: 'strike' as const, name: x.name, year: yearOf(w.day), week: s.week, ask: TERMS[s.ask].label, tin: Math.round(s.tin), weeks: Math.floor((s.tin / Math.max(1, wk)) * 10) / 10, soup: s.soup, soupCost: { full: Math.round(wk), half: Math.round(wk * SHARE.half), none: 0 }, share: Math.round(share(b, s) * 100), heads: heads(x), evenings: s.evenings, owner: { id: x.owner }, nature: x.strikes > 0 ? OWNERS[x.nature].label : undefined, natureTip: x.strikes > 0 ? OWNERS[x.nature].line : 'You don\'t know what kind of man he is. You could have found out before you brought them out.', clue: s.clue, clue2: s.heard > 0 ? (r > 0.68 ? 'Whoever you\'ve got in there says that it\'s a matter of days.' : r > 0.34 ? 'Whoever you\'ve got in there says that he\'s about half way through what he can stand.' : 'Whoever you\'ve got in there says that he sleeps very well.') : undefined, offer: s.offer && { pay: Math.round(s.offer.pay * 100), t: s.offer.t }, inRoom: [x.owner, ...x.leads.map((l) => l.id)],
    leads: x.leads.map((l) => ({ id: l.id, n: l.n, out: s.out.includes(l.id), nerve: Math.round(l.nerve), word: say(P(w, l.id)!, NERVE(l.nerve)), hungry: l.hungry > 60 ? 2 : l.hungry > 34 ? 1 : 0, seen: s.seen.includes(l.id) })), voices: s.meeting ? [] : Object.entries(VOICES).map(([key, v]) => ({ key, ...v })), said: s.said[s.said.length - 1],
    blow: bl && { t: bp ? say(bp, bl.t, { who: nm(bp) }) : bl.t, who: bp?.id, opts: bl.answers.map((o) => ({ key: o.key, label: bp ? say(bp, o.label) : o.label, hint: bp ? say(bp, o.hint) : o.hint, off: !!(o.tin && o.tin < 0 && s.tin <= 0) || !!(o.mine && me(w).wealth < era(w, o.mine)) })) }, end: s.end };
}
