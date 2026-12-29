// A crooked squad. Four detectives and one car, gone into business for themselves: they rob card rooms with their badges on, sell what
// is in the evidence room, and go to early Mass. They're competition. They can be paid, caught at it, thrown out in their socks or given
// somebody else's address, and in the end one of them has always kept a notebook. How that finishes is a matter between policemen, but
// they ask the player whether he minds.
import type { Outfit, Person, Thread, Venue } from '../types';
import { fmtMonth, yearOf } from '../calendar';
import { isAlive, isInside, P, skill, type Ctx } from '../world';
import { He, he, him, his, nm, numberWord } from '../text';
import { grantFavour } from '../favours';
import { addEvidence, addHeat, addOutfitHeat, casesAgainst, ensureLaw, openCase } from '../law';
import { liveOutfits } from '../family';
import { holderOf, pressCover } from '../seats';
import { die } from '../life';
import { venuesOf } from '../street';
import { startThreadCool, threadReady } from '../force/arcs';
import { addSore, answersFor, bigMatter, callHim, cap, chairSide, cost, dealOf, deskAt, forceOf, lim, mine, money, note, paper, pinch, running, short, sideOf, spend, type Mine } from '../force/kit';
import { officer } from '../force/precinct';
import { volunteers, whisper } from '../force/collar';
import { close, go, me, num, openThread, per, registerArc, vary, type Arc, type Beat, type TAct } from './kit';

const lead = (c: Ctx, t: Thread): Person | undefined => { const p = per(c.w, t.b); return p && isAlive(p) ? p : undefined; };
const kidOf = (c: Ctx, t: Thread): Person | undefined => { const p = per(c.w, t.c); return p && isAlive(p) ? p : undefined; };
const room = (c: Ctx, t: Thread): Venue | undefined => c.w.venues.find((v) => v.id === Number(t.vars.room));
const about = (c: Ctx): Mine | undefined => { const m = mine(c.w); return m && !isInside(c.w, m.p) && !m.p.hiding ? m : undefined; };
/** Anywhere with cash on a table. */
const TILL = new Set(['gambling', 'numbers', 'bookmaking', 'afterhours', 'loansharking', 'bootlegging']);
const rooms = (c: Ctx, m: Mine) => venuesOf(c.w, m.o).filter((v) => running(c.w, v) && TILL.has(v.racket!) && answersFor(c.w, m, v)).sort((a, b) => b.tier - a.tier || a.id - b.id);
const has1 = (t: Thread, k: string) => num(t, k) > 0;
/** Is there anything about the player in the notebook? */
const inBook = (t: Thread) => has1(t, 'paid') || has1(t, 'bought') || has1(t, 'lent');
const other = (c: Ctx, m: Mine): Outfit | undefined => liveOutfits(c.w).filter((o) => o.id !== m.o.id && venuesOf(c.w, o).some((v) => running(c.w, v) && TILL.has(v.racket!))).sort((a, b) => (m.o.grudges?.[b.id] ?? 0) - (m.o.grudges?.[a.id] ?? 0) || b.cash - a.cash || a.id - b.id)[0];

/** What is on the tables on a Friday: a night's money, never a man's living. */
const till = (w: Ctx['w'], m: Mine, v: Venue | undefined, share = 1) => Math.round(Math.min(cost(w, 1400), Math.max(cost(w, 60), (m.o.cash * 0.05 + cost(w, 160) * (v?.tier ?? 1)) * share), Math.max(0, m.o.cash)) / 10) * 10;
/** What they take off the table, and who pays for it. */
function rob(c: Ctx, m: Mine, t: Thread, share: number): number {
  const v = room(c, t), n = till(c.w, m, v, share);
  m.o.cash -= n; t.vars.took = num(t, 'took') + n;
  (c.w.ledger ??= []).push({ day: c.w.day, line: `${cap(v?.name ?? 'a card room')}, robbed by policemen`, amount: -n });
  return n;
}
/** They go and do it to somebody else. */
function lend(c: Ctx, m: Mine, o: Outfit, p: Person): string {
  const { w, rng } = c, take = Math.round(Math.min(Math.max(0, o.cash) * 0.2, cost(w, 1500)) / 10) * 10, cut = Math.round((take * 0.4) / 10) * 10;
  o.cash -= take; m.o.cash += cut; whisper(w, 5);
  (w.ledger ??= []).push({ day: w.day, line: 'A present from four detectives', amount: cut });
  if (rng.chance(0.2)) { (o.grudges ??= {})[m.o.id] = (o.grudges[m.o.id] ?? 0) + 22; return `They did three of ${o.name}'s rooms in one night and brought you ${money(cut)} in a hatbox. There was a hat in it, too. On Monday ${o.name} had a word with a doorman who'd held one of the detectives' coats, and it turns out ${p.last} talks when somebody holds ${his(p)} coat.`; }
  return `They did three of ${o.name}'s rooms in one night and brought you ${money(cut)} in a hatbox. ${p.last} says one of the players had a bad heart, and they'd had to stop and find him his pills. ${He(p)} told you that twice.`;
}

const squad: Arc = {
  kind: 'squad', noun: 'Four men and a car', cap: 1,
  name: (c, t) => { const p = lead(c, t); return p ? `Detective ${p.last} and friends` : 'The squad'; },
  line: (c, t) => { const p = lead(c, t); return !p ? 'It has been broken up.' : has1(t, 'photos') ? `${p.last} and three others have been robbing card rooms with their badges on. You have their photograph.` : has1(t, 'thrown') ? `${p.last}'s four have stopped coming to your rooms, and walk on the other side of the street.` : `${p.last} and three others have been robbing card rooms with their badges on. They've had ${money(num(t, 'took'))} of yours so far.`; },
  mine: () => true,
  over: (c, t) => {
    const p = lead(c, t), you = me(c);
    if (!p || isInside(c.w, p)) return 'the squad was broken up';
    if (!you || !isAlive(you) || you.id !== t.a) return 'it died with him';
    if (!mine(c.w) && !c.w.player.auto && !isInside(c.w, you)) return 'you are out of the life';
    return undefined;
  },
  seed: (c) => {
    const { w, rng } = c, m = about(c);
    if (!m || !threadReady(w, 'squad') || bigMatter(w, m.o) || w.pending.length > 1) return;
    const vs = rooms(c, m), side = chairSide(w);
    if (!vs.length || !rng.chance((side === 'friday' ? 0.018 : side === 'front' ? 0.009 : 0.005) * (m.top ? 1.4 : 1))) return;
    const v = rng.pick(vs.slice(0, 4)), s = deskAt(w, v.hood);
    if (!s) return;
    const bend = (p: Person, extra: string) => { p.traits = p.traits.filter((q) => q !== 'honest' && q !== 'crooked' && q !== 'climber'); p.traits.push('crooked'); if (!p.traits.includes(extra)) p.traits.push(extra); return p; };
    const p = bend(officer(c, s, 'detective', rng.int(39, 50)), 'greedy'), kid = bend(officer(c, s, 'detective', rng.int(27, 31)), 'coward'), h = holderOf(w, s);
    p.standing = 40;
    startThreadCool(w, 'squad', 12);
    // whether the captain has a share of it was settled long before anybody asks him
    openThread(c, 'squad', { a: m.p.id, b: p.id, c: kid.id, outfit: m.o.id, stage: 'taken', wait: [0, 1], heat: 45, vars: { room: v.id, bent: h && rng.chance(sideOf(h) === 'friday' ? 0.6 : sideOf(h) === 'front' ? 0.2 : 0) ? 1 : 0, took: 0, y: yearOf(w.day) } });
  },
  beat: (c, t) => {
    const p = lead(c, t), m = about(c), kid = kidOf(c, t), v = room(c, t);
    if (!p || !m || !kid || !v) return undefined;
    return t.stage === 'taken' ? taken(c, t, m, p, v) : t.stage === 'again' ? again(c, t, m, p) : last(c, t, m, p, kid);
  },
  acts: (c, t) => {
    const { w } = c, p = lead(c, t), m = about(c), o = m && other(c, m), out: TAct[] = [];
    if (!p || !m || !o || !inBook(t)) return out;
    const wait = (w.player.cool?.fsquad ?? 0) > w.day;
    out.push({ key: 'lend', label: `Send them to ${o.name}`, hint: 'Three card rooms in a night, and forty cents in the dollar for you. It goes in somebody\'s notebook.', req: wait ? 'They\'re resting. It\'s heavy work.' : undefined, off: wait, hours: 2, run: (c2) => { (w.player.cool ??= {}).fsquad = w.day + 150; t.vars.lent = num(t, 'lent') + 1; return lend(c2, m, o, p); } });
    return out;
  },
};

/** They came through the door with badges, and there was no arrest. */
function taken(c: Ctx, t: Thread, m: Mine, p: Person, v: Venue): Beat {
  const { w } = c, lost = till(w, m, v), s = deskAt(w, v.hood), h = s && holderOf(w, s);
  const g = P(w, v.manager), at = g && isAlive(g) ? (g.id === m.p.id ? 'you' : nm(g)) : 'the man on the door', nerve = skill(m.p, 'nerve'), cun = skill(m.p, 'cunning');
  const nPay = cost(w, 240), nTrap = cost(w, 160), after = (wait: [number, number]) => { t.since = w.day; go(c, t, 'again', wait); };
  return {
    stamp: 'THE LAW', art: 'cards', me: true, title: vary(t, 'ti', ['Four detectives and no arrests', 'They took the watches as well', `A receipt from Detective ${p.last}`]),
    text: vary(t, 'tx', [
      `Four detectives came into ${v.name} on Friday at ten past eleven, stood forty people against the wall, and took ${money(lost)} off the tables. They had the watches as well. There wasn't an arrest, there isn't a report, and one of them made himself a sandwich. ${cap(at)} knew the one who did the talking. It was ${nm(p)}, of the Detective Bureau, who goes to early Mass at St. Brendan's and sits at the front. Yours is the fourth room since the summer. They've got a car and a list, and they do Fridays.`,
      `“It's a raid,” the man said, so ${at} put ${at === 'you' ? 'your' : g ? his(g) : 'his'} hands up, because everybody in ${v.name} knows how a raid goes. This one went differently. They didn't bring a wagon. They didn't take names. They counted ${money(lost)} on the bar and had an argument about whose turn it was to drive. Somebody's wedding ring was in it. The big one is Detective ${p.last}, fifteen years in the Department, two commendations, and ${he(p)} left a receipt. It says "Thank you".`,
    ]),
    opts: [
      { key: 'pay', label: `“Fridays would suit us better somewhere else” (${money(nPay)})`, hint: 'Put them on the list with everybody else. They\'ll go and do it to other people, and they\'ll be back when it\'s spent.', req: short(w, nPay), off: !!short(w, nPay), w: 2, run: (c2) => { rob(c2, m, t, 1); spend(w, nPay, `Detective ${p.last}, not to come back`); t.vars.paid = 1; after([90, 200]); return `${p.last} met you in the back pew. ${He(p)} counted it behind a hymn book. ${He(p)} said ${he(p)} was sorry about the wedding ring, and gave it back, and it was a different ring.`; } },
      ...(h ? [{ key: 'capt', label: `Tell ${callHim(h)}`, hint: `They're working ${his(h)} ground, and either ${he(h)} doesn't know, or ${he(h)} does.`, w: 1, run: (c2: Ctx) => {
        rob(c2, m, t, 1);
        if (has1(t, 'bent')) { rob(c2, m, t, 0.6); t.vars.told = 1; after([60, 130]); return `${callHim(h)} was shocked. ${He(h)} took out a pencil. ${He(h)} asked you for all the details, what time, and how much, and when you said how much ${he(h)} stopped writing and said, “How much?” It seems ${he(h)}'d been told a smaller number. They came back on Friday and did the room again, in very bad tempers.`; }
        const d = s && dealOf(w, s); if (d) d.trust = lim(d.trust + 8);
        t.vars.tamed = 1; after([110, 220]);
        return `${callHim(h)} went the colour of ham. ${He(h)} didn't mind them robbing you, ${he(h)} said, ${he(h)} wanted to be plain about that. What ${he(h)} minded was hearing about it from you. One of the four is directing traffic in Tottenville now. The other three have been told to stay off ${his(h)} ground, and they've been sulking on the next one.`;
      } }] : []),
      { key: 'trap', label: `(Cunning) Put a photographer in the wall (${money(nTrap)})`, hint: 'Marked bills, a hole behind the clock, and let them do it once more. With their picture in your safe you\'d have four detectives in there as well.', req: short(w, nTrap), off: !!short(w, nTrap), w: 1, run: (c2) => { rob(c2, m, t, 1); spend(w, nTrap, 'a photographer who fits behind a clock'); rob(c2, m, t, 0.5); if (c2.rng.chance(lim(0.36 + cun * 0.027, 0.25, 0.9))) { t.vars.photos = 1; after([50, 120]); note(w, `You have a photograph of four detectives robbing ${v.name}.`); return `It came out beautifully. There's ${p.last} with ${his(p)} hat on the back of ${his(p)} head and both hands full, and the young one behind ${him(p)} eating an olive. You can read the clock. You had five prints made, and sent ${him(p)} one, for ${his(p)} mother.`; } after([60, 130]); return `The photographer sneezed. They were very decent about it. They helped him out from behind the clock, and dusted him off, and ate his lunch, and one of them has been taking pictures of his kids with that camera ever since.`; } },
      { key: 'wait', label: '(Nerve) Have eight men behind the curtain on Friday', hint: 'Robbers get thrown out. If it goes well the whole street will hear about their socks. If it goes badly, they hit a policeman, and there are three more policemen in the room.', w: 1, run: (c2) => {
        rob(c2, m, t, 1); addSore(w, m.o.id, 7);
        if (c2.rng.chance(lim(0.4 + nerve * 0.026, 0.3, 0.88))) { t.vars.thrown = 1; m.p.rep.menace = Math.min(100, m.p.rep.menace + 5); m.p.standing = Math.min(100, m.p.standing + 4); after([110, 230]); return `They came in saying it was a raid, and the curtain opened. It took under a minute, most of it getting ${p.last}'s boots off. They walked home up the middle of the avenue at midnight, four detectives of the first grade in their socks, and people brought chairs out. Nobody's put in a report. There'd be a line on the form for what they were doing there.`; }
        const vs = volunteers(w, m, 2); for (const q of vs) pinch(c2, q, c2.rng.int(30, 80)); v.closedUntil = Math.max(v.closedUntil ?? 0, w.day + 32); after([80, 160]);
        return `Somebody behind the curtain had been eating garlic, and ${p.last} has a nose. They came in with their guns out. ${vs.length ? `${vs.map(nm).join(' and ')} ${vs.length === 1 ? 'is' : 'are'} on the island for assaulting an officer` : 'Two of the men went off in a wagon'}, and ${v.name} is shut, and for once the paperwork is perfect.`;
      } },
    ],
  };
}

/** The evidence room is a shop, if you know the man with the key. */
function again(c: Ctx, t: Thread, m: Mine, p: Person): Beat {
  const { w } = c, y = yearOf(w.day), o = other(c, m), v = room(c, t), press = pressCover(w, m.o.id) > 0.2, proof = has1(t, 'photos') || press;
  const n = Math.min(cost(w, 900), Math.max(cost(w, 300), Math.round((m.top ? m.o.cash * 0.25 : m.p.wealth * 0.5) / 50) * 50)), no = short(w, n);
  const what = y < 1934 ? 'four hundred cases of real Scotch' : y < 1950 ? 'nineteen fur coats and a truckload of sugar' : y < 1975 ? 'eleven hundred cartons of cigarettes and a church organ' : 'sixty television sets and a speedboat';
  const file = casesAgainst(w, m.o.id).find((x) => x.agency === 'police' && x.evidence.some((e) => !e.lost));
  const came = has1(t, 'photos') ? `Detective ${p.last} came by ${him(p)}self, with ${his(p)} hat in both hands. ${He(p)}'d like to say that it was a good likeness.` : has1(t, 'thrown') ? `Detective ${p.last} has bought new boots, and would like bygones to be bygones.` : has1(t, 'paid') ? `Detective ${p.last} says the arrangement's working out very nicely, and ${he(p)}'s come about another one.` : has1(t, 'tamed') ? `The captain has had a word with them, and Detective ${p.last} came to say there were no hard feelings. ${He(p)} had some hard feelings. ${He(p)} got through them quickly.` : `Detective ${p.last} came into ${v?.name ?? 'your place'} on a Tuesday, and everybody put their hands up out of habit. ${He(p)} told them to sit down. ${He(p)}'d come to buy a drink.`;
  const next = () => { t.since = w.day; go(c, t, 'end', [170, 360]); };
  return {
    stamp: 'THE LAW', art: 'vault', me: true, title: vary(t, 'ti', ['The evidence room', 'Nobody counts it but his cousin'.replace('his', his(p)), `Detective ${p.last} is selling`]),
    text: `${came} ${He(p)}'s got a key to the evidence room. It's under the old armoury, it's as long as a ball field, and everything the Department has taken off anybody since ${num(t, 'y') - 9} is in there with a tag on it. The only man who counts it is ${his(p)} cousin, who can't. There's ${what} that nobody's asked after. ${He(p)} wants ${money(n)}.${file ? ` There's a box down there with your people's name on it as well, ${he(p)} says. ${He(p)} could drop that in. ${He(p)} said it looking at the ceiling.` : ''}`,
    opts: [
      { key: 'buy', label: `Buy it (${money(n)})`, hint: `It ought to fetch better than twice that.${file ? ' And the box would be empty when anybody opened it.' : ''} Somebody in that car will have written it down.`, req: no, off: !!no, w: 2, run: (c2) => {
        spend(w, n, 'the Department, for its own evidence'); const got = Math.round((n * (1.9 + c2.rng.next() * 0.7)) / 10) * 10; m.o.cash += got; (w.ledger ??= []).push({ day: w.day, line: 'Sold on, with the tags cut off', amount: got }); t.vars.bought = 1; next();
        let box = ''; if (file) { const ev = file.evidence.filter((e) => !e.lost).sort((a, b) => b.w - a.w).slice(0, 2); for (const e of ev) e.lost = true; box = ` The box had ${ev.length === 1 ? 'one thing' : `${numberWord(ev.length)} things`} in it when it left the building and a brick in it when it got back.`; }
        return `It came up the ramp at four in the morning in two police wagons, with a motorcycle in front. You had the tags off by six and ${money(got)} for it by the end of the month.${box} The motorcycle was ${p.last}'s idea. ${He(p)} said people would only have stared at it without one.`;
      } },
      ...(o ? [{ key: 'lend', label: `Give them an address: ${o.name}`, hint: 'They like card rooms, and you know where some are. They\'d bring you forty cents in the dollar. It\'s what an informer does, with a hatbox.', w: 1, run: (c2: Ctx) => { t.vars.lent = 1; next(); return lend(c2, m, o, p); } }] : []),
      { key: 'print', label: has1(t, 'photos') ? 'Send the photograph to all three papers' : 'Give the whole story to your man at the paper', hint: 'That\'s the end of the four of them, and every captain in the city goes home and looks in his own drawers. They\'ll be too busy to bother you for the better part of a year.', req: proof ? undefined : 'You\'ve got forty witnesses, and every one of them was at home that night.', off: !proof, w: 1, run: (c2) => scandal(c2, t, p, `${has1(t, 'photos') ? 'It ran across five columns' : 'It ran for three days'}. There was ${his(p)} hat, and there were ${his(p)} hands, and by noon somebody'd found the wife, and the other wife. ${nm(p)} told the Ledger ${he(p)}'d been working under cover, and the Ledger asked who for.`) },
      { key: 'no', label: '“I like to buy my stolen goods from criminals”', hint: `${He(p)}'ll sell it to somebody. You'll have hurt ${his(p)} feelings.`, w: 1, run: (c2) => { const k = has1(t, 'thrown') || has1(t, 'photos') ? 0 : rob(c2, m, t, 0.5); next(); return `${He(p)} finished ${his(p)} drink. ${He(p)} said some people were snobs.${k ? ` On Friday they did ${v?.name ?? 'the room'} again, ${money(k)}, and took the clock.` : ` It went to a man in Northmoor, who's been selling it off a barrow under a policeman's nose, at a discount to the policeman.`}`; } },
    ],
  };
}

/** One of them always keeps a notebook. */
function last(c: Ctx, t: Thread, m: Mine, p: Person, kid: Person): Beat {
  const { w } = c, book = inBook(t), cun = skill(m.p, 'cunning'), nHide = cost(w, 380), nPage = cost(w, 520);
  return {
    stamp: 'THE LAW', art: 'court', me: true, title: vary(t, 'ti', ['One of them kept a notebook', `${kid.first} ${kid.last} had lamb for lunch`, 'Room 9, on Monday']),
    text: `The youngest of the four is ${kid.first} ${kid.last}, and ${he(kid)} kept a notebook. ${He(kid)} put down every job, with the date, and what they got, and what ${he(kid)} had for lunch. There's a hearing at City Hall on Monday, in room 9, with a stenographer. Until then they've got ${him(kid)} on the sixth floor of the Hotel Marguerite, with four policemen in the room and two in the corridor, for ${his(kid)} safety. Detective ${p.last} came to see you at two in the morning without a hat. ${book ? `You're on page nine, ${he(p)} said. You're on page fourteen as well. On fourteen ${he(kid)}'s spelled you wrong, but anybody could tell.` : `You're in it, but only as a victim. It says so. It says "victim", and then your name.`} The four in the room are friends of ${p.last}'s, ${he(p)} said. ${He(p)} wanted to ask how you'd feel.`,
    opts: [
      { key: 'mind', label: '“How would I feel about what?”', hint: `That's all ${he(p)} came to hear. It'd be done by policemen, to a policeman, and you'd only have been asked. ${He(p)}'d owe you for it, and ${he(p)}'s still a detective.`, w: 1, run: (c2) => {
        die(c2, kid, 'accident'); close(c2, t, 'one of them fell out of a window'); grantFavour(c2, m.p, p, 'large', `did not mind about ${nm(kid)}`); m.p.rep.menace = Math.min(100, m.p.rep.menace + 3); ensureLaw(w).outrage = Math.min(100, ensureLaw(w).outrage + 4);
        paper(w, `Detective ${nm(kid)}, who was to have given evidence at City Hall on Monday, fell from a window on the sixth floor of the Hotel Marguerite in the early hours of Saturday. Six policemen were guarding him. All six were asleep. The Department finds that he had been trying to get home.`.replace('guarding him', `guarding ${him(kid)}`).replace('that he had', `that ${he(kid)} had`), [kid, p], 4, true, 'Witness dies in fall', 'law');
        return `${He(kid)} went out of the window on Saturday, some time after four, with two bedsheets knotted together and neither one of them tied to anything. All six policemen were asleep. All six said so in the same words. The notebook hasn't turned up. ${p.last} sent a wreath, and signed it from the squad. ${He(p)} says that if there's ever anything ${he(p)} can do for you downtown, you've only to ask, and ${he(p)} couldn't look at you while ${he(p)} said it.`;
      } },
      { key: 'hide', label: `(Cunning) Get ${him(kid)} out of there first (${money(nHide)})`, hint: `A laundry cart, and a farm upstate with a cousin on it. There's no hearing without ${him(kid)}, and nobody's dead, and ${he(kid)}'d owe you ${his(kid)} neck.`, req: short(w, nHide), off: !!short(w, nHide), w: 2, run: (c2) => {
        spend(w, nHide, 'a laundry cart, and a farm');
        if (c2.rng.chance(lim(0.42 + cun * 0.026, 0.3, 0.9))) { close(c2, t, 'the witness went to keep chickens'); kid.role = 'farmer'; grantFavour(c2, m.p, kid, 'life', 'got him out of the Hotel Marguerite in a laundry cart'); grantFavour(c2, m.p, p, 'small', 'made a hearing go away for him'); return `${He(kid)} went down in the service lift under forty pounds of towels, with ${his(kid)} notebook in ${his(kid)} mouth. ${He(kid)} keeps chickens now. The hearing sat on Monday for eleven minutes and looked at a chair. You had the notebook for a while, and read some of it. ${He(kid)} was very fond of lamb.`; }
        close(c2, t, 'the witness was caught in a laundry cart'); addOutfitHeat(m.o, 7); addHeat(m.p, 6); const inv = book ? openCase(c2, 'police', m.o, 'a notebook, read out at City Hall') : undefined; if (inv) { if (!inv.knownBy.includes(m.o.id)) inv.knownBy.push(m.o.id); addEvidence(inv, 'witness', m.p.id, 13, w.day, `Detective ${kid.last}'s notebook, pages nine and fourteen`); }
        return `The lift stuck between three and four. When they got it open there was a detective in a laundry cart and a man of yours holding a towel. The hearing went ahead, and it was a better hearing than it would've been.${inv ? ' They read out page nine. Somebody\'s opened a file.' : ''}`;
      } },
      ...(book ? [{ key: 'page', label: `Buy pages nine and fourteen (${money(nPage)})`, hint: 'The stenographer has a sister who wants to be married. The rest of the book gets read out on Monday, and you can go and listen.', req: short(w, nPage), off: !!short(w, nPage), w: 1, run: (c2: Ctx) => { spend(w, nPage, 'two pages of a notebook'); return `They cost you ${money(nPage)}, which is more than a page of Shakespeare. You kept them. On fourteen you had the veal. ${scandal(c2, t, p, '')}`; } }] : []),
      { key: 'let', label: `Let ${him(kid)} read it out`, hint: book ? 'The four of them go to Coldwater, and the captains are frightened of their own shadows for a year. Your name gets read out too, twice.' : 'The four of them go to Coldwater, and the captains are frightened of their own shadows for a year. It costs you nothing but a clean collar.', w: 1, run: (c2) => {
        let tail = book ? '' : ` You were called as a victim. You said you couldn't remember a thing about it, and the room laughed, and the judge wrote that down.`;
        if (book) { const inv = openCase(c2, 'police', m.o, 'a notebook, read out at City Hall'); addHeat(m.p, 8); if (inv) { if (!inv.targets.includes(m.p.id)) inv.targets.unshift(m.p.id); if (!inv.knownBy.includes(m.o.id)) inv.knownBy.push(m.o.id); addEvidence(inv, 'witness', m.p.id, 12, w.day, `Detective ${kid.last}'s notebook, pages nine and fourteen`); tail = ' They read out page nine, and then they read out page fourteen, and spelled you for the stenographer. Somebody\'s opened a file.'; } }
        return `${scandal(c2, t, p, `${He(kid)} read for two days, with a glass of water. ${He(kid)} read out the lunches as well.`)}${tail}`;
      } },
    ],
  };
}

/** It is all in the newspapers. The four go, and the rest of the Department goes home to look in its drawers. */
function scandal(c: Ctx, t: Thread, p: Person, how: string): string {
  const { w, rng } = c, f = forceOf(w), kid = kidOf(c, t);
  close(c, t, 'four detectives went to Coldwater');
  p.role = 'convict'; p.prisonUntil = w.day + rng.int(1500, 3600); if (kid) kid.role = 'clerk';
  f.careful = Math.max(f.careful ?? 0, w.day + 320);
  const law = ensureLaw(w); law.outrage = Math.min(100, law.outrage + 7);
  law.scandals.push({ day: w.day, text: `Four detectives of the ${w.hoods[p.hood]?.name ?? 'city'} squad were found to have been robbing card rooms with their badges on.` });
  paper(w, `Four detectives are to stand trial for robbing the card rooms they were paid to close. The Department says it is a few bad apples. It was asked how many apples there are, and said it would find out.`, [p], 4, true, 'Detectives held as robbers', 'law');
  note(w, `Every captain in the city is looking in his own drawers, on account of Detective ${p.last}. They'll leave you be until about ${fmtMonth(f.careful)}.`);
  return `${how} The four of them went up the river in the same van they used to come and see you in.`.trim();
}
registerArc(squad);
