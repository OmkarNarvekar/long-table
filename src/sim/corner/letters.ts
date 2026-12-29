// The letters of the corner: somebody is waiting, somebody is coming, somebody has noticed. A letter that only says that there is
// something to see to has `corner` for an option, and the page opens on it (Decision.tsx).
import { allowWait } from '../directors/window';
import { evOpt as opt, raise, registerSpecs } from '../events';
import { first, He, he, him, His, his, nm } from '../text';
import type { DecisionOption, Person } from '../types';
import { isAlive, loyalty, P, type Ctx } from '../world';
import { fmtMonth } from '../calendar';
import { angleOdds, angleOf, angleText, found, moneyHooks, soldOut } from './money';
import { courtHooks, mannerWord, playTable } from './court';
import { ownerOf, ownerSnaps, placeHooks } from './places';
import { $, cap, cornerOf, deed, era, fresh, lim, me, odds, oldMan, pct, purse, spend } from './kit';
import { applyFall, dinner, dinnerOdds, nameHooks, ride, rideOdds, RULES, wouldFollow, writeRule } from './name';
import { backOdds, raidLead, raidLetters, raidOf, raidView, takeBack, venueOf } from './raids';
import { TYPES } from './types2';
import type { TypeKey } from './types';

type X = Record<string, number | string>;
const N = (n: number) => ['Nobody', 'One person', 'Two people', 'Three people', 'Four people', 'Five people', 'Six people'][n] ?? `${n} people`;
const names = (c: Ctx, l: { who: number }[]) => { const s = l.map((x) => P(c.w, x.who)).filter((p): p is Person => !!p).map(nm); return s.length < 2 ? s.join('') : `${s.slice(0, -1).join(', ')} and ${s[s.length - 1]}`; };
/** Who can't come back next month, or how long they all have. */
const last = (c: Ctx, l: { who: number; until: number }[]) => { const soon = l.filter((q) => q.until - c.w.day <= 32); return soon.length ? `${soon.length === l.length ? (l.length > 1 ? 'None of them' : 'They') : names(c, soon)} ${soon.length === l.length && l.length > 1 ? 'will' : 'won\'t'} be here next month, so it's now or not at all.` : `They'll wait, until ${fmtMonth(Math.min(...l.map((q) => q.until)))} at the least, and you'll be told before anybody gives up.`; };
const go = (hint = 'It opens on your table.'): DecisionOption => opt('corner', 'Go to the Corner', hint);
/** The words are chosen when the letter is raised, so that it says the same thing however often it is read. */
const pre: Record<string, (c: Ctx, x: X) => X> = {
  cn_waiting: (c, x) => ({ ...x, l: fresh(c, 'wait', ['It\'s the first cold night, and they\'ve all sat down by the stove.', 'Two of them came together, and are pretending that they didn\'t.', 'There\'s a bicycle in the doorway, and an umbrella that nobody will own to.', 'You could hear them from the street. They stopped when you came in.', 'The waiter has put out the good sugar.', 'One of them has been here since four, and has eaten nothing, and has said so.', 'Somebody has saved your chair by putting a cake on it.', 'They all stood up. You wish they wouldn\'t.', 'The barber has sent them over to you. He says that he only does hair.', 'There\'s a list on the back of a menu, in the order that they came, and two of them are arguing about it.', 'It\'s quieter than last month, and it\'s the sort of quiet with people in it.', 'A dog has come as well. It seems to be with somebody.', 'There are chairs along the wall, and all of them have somebody in them.', 'The boy put his head round the door and held up some fingers.', 'They\'ve been coming in since it got dark. None of them has ordered anything.', 'There\'s a hat on every hook.', 'Somebody has brought a baby, and somebody has brought a ham.', 'It\'s raining, and they\'re waiting inside, and the windows have steamed up.', 'The waiter has given them all water, and has told them that you won\'t be long.', 'Nobody\'s talking to anybody. They\'ve all worked out who was here first.']) }),
  cn_urgent: (c, x) => ({ ...x, l: fresh(c, 'urg', ['won\'t come another time.', 'can\'t wait much longer.', 'will be gone by the end of the month, one way or the other.', 'asked the boy to ask you if you\'d forgotten.']) }),
  cn_raid: (c, x) => ({ ...x, l: fresh(c, 'raid', ['It mightn\'t be anything.', 'You don\'t get told twice, as a rule.', 'Nobody counts doors for his health.', 'It\'s how you\'d have gone about it.']) }),
};
const send = (c: Ctx, kind: string, x: X) => { raise(c, kind, pre[kind] ? pre[kind](c, x) : x); };

export function wireCorner() {
  raidLetters.raise = send; nameHooks.raise = send; courtHooks.raise = send; moneyHooks.raise = send; placeHooks.raise = send;
  registerSpecs({
    cn_waiting: {
      title: (c) => (cornerOf(c.w).waiting.length ? fresh(c, 't:wait', ['A fresh pot', 'The usual evening', 'Who\'s in tonight', 'They came in out of the wind', 'The back of the menu', `${N(cornerOf(c.w).waiting.length)} at your table`, `${N(cornerOf(c.w).waiting.length)} to see you`, 'Your table', 'They\'ve kept you a chair', 'Hats on the hooks', `${N(cornerOf(c.w).waiting.length)}, and a pot of coffee`]) : 'The chairs are empty'),
      text: (c, x) => { const k = cornerOf(c.w); return !k.waiting.length ? 'By the time that you\'d put your hat down there was nobody left to see. The waiter is wiping the chairs.' : `${x.l} ${names(c, k.waiting)}. ${k.waiting.length > 3 ? 'You\'ve got time for three of them. ' : ''}${last(c, k.waiting)}`; },
      options: (c) => (cornerOf(c.w).waiting.length ? [go(), opt('usual', `See them the way that you usually do (${mannerWord(c.w)})`, 'You see the three who can least wait, and hear how it went.'), opt('later', '"They can finish their coffee."', 'Nothing is lost yet.')] : [opt('home', 'Go home', '')]),
      auto: () => 'usual',
      resolve: (c, _x, k) => (k === 'usual' ? playTable(c) : k === 'later' ? 'The boy told them. One of them had brought a book.' : ''),
    },
    cn_urgent: {
      title: (c) => fresh(c, 't:urg', ['Somebody won\'t wait much longer', 'They\'ve been looking at the clock', 'The last of the coffee', 'A coat has gone from the hooks', 'Before they go home', 'Still in the chair']),
      text: (c, x) => { const l = cornerOf(c.w).waiting.filter((q) => q.warned); return l.length ? `${names(c, l)} ${l.length > 1 && x.l === 'asked the boy to ask you if you\'d forgotten.' ? 'asked the boy to ask you if you\'d forgotten.' : x.l} This is the last month that there'll be anybody in the chair.` : 'The chairs are empty. Whoever it was has gone home.'; },
      options: (c) => (cornerOf(c.w).waiting.length ? [go(), opt('usual', `See them the way that you usually do (${mannerWord(c.w)})`, 'You see as many as you have time for.'), opt('let', '"Then they\'ll have to go."', 'They will do something about it for themselves.')] : [opt('let', 'Go home', '')]),
      auto: () => 'usual',
      resolve: (c, _x, k) => (k === 'usual' ? playTable(c) : k === 'let' ? 'You put your coat on. They watched you do up the buttons.' : ''),
    },
    cn_played: { title: () => 'How the evening went', text: (_c, x) => String(x.t), options: () => [opt('ok', 'Good', '')], auto: () => 'ok', resolve: () => '' },

    cn_raid: {
      title: (c, x) => { const r = raidOf(c.w, Number(x.op)), v = r && venueOf(c.w, r.venue); return v ? (r.known > 1 ? `${raidLead(c.w, r) ? nm(raidLead(c.w, r)!) : 'Somebody'} wants ${v.name}` : `Somebody is looking at ${v.name}`) : 'It came to nothing'; },
      text: (c, x) => { const r = raidOf(c.w, Number(x.op)), v = r && raidView(c.w, r); return v ? (v.who ? `${v.who.name}, of ${v.outfit}, means to have ${v.place}. ${v.why ?? ''} ${v.when}` : `There was a stranger at ${v.place} who asked what time it shut, and how many doors it had. ${x.l} ${v.when} You don't know whose man he was.`) : 'Whoever it was has found something else to do.'; },
      options: (c, x) => { const r = raidOf(c.w, Number(x.op)), v = r && raidView(c.w, r); return v ? [go('Everything that you can do about it is there.'), ...(v.answers.some((a) => a.key.startsWith('raid.pit')) ? [opt('pit', 'Leave it to the pit boss', 'He does what he can with who is there.')] : []), opt('leave', '"Let them come."', 'It would be settled by whoever is there on the night.')] : [opt('leave', 'Good', '')]; },
      auto: () => 'leave',
      resolve: (c, x, k) => { const r = raidOf(c.w, Number(x.op)); if (k === 'pit' && r) { r.told = 9; return 'He moved the good glasses downstairs, and sent the cat to his sister\'s.'; } return k === 'leave' && r ? 'You had the lock on the back door changed, and left the rest to whoever was there on the night.' : ''; },
    },
    cn_held: {
      title: (c, x) => `They came for ${venueOf(c.w, Number(x.venue))?.name ?? 'the place'}, and went home`,
      text: (_c, x) => String(x.what),
      options: (c, x) => { const s = P(c.w, Number(x.stood)), d = P(c.w, Number(x.dead)); return [...(d && Number(x.dead) >= 0 ? [opt('widow', `Look after the family of ${nm(d)}`, `About ${$(era(c.w, 260))}. The others will hear of it.`)] : s && Number(x.stood) >= 0 && isAlive(s) ? [opt('thank', `See that ${nm(s)} is thanked`, `About ${$(era(c.w, 80))}, in front of everybody.`)] : []), opt('word', 'Let it be known how it went', 'People would think twice. So would your friends.'), opt('quiet', 'Say nothing, and mop the floor', 'It goes quiet sooner.')]; },
      auto: () => 'quiet',
      resolve: (c, x, k) => {
        const { w } = c, s = P(w, Number(x.stood)), v = venueOf(w, Number(x.venue));
        if (k === 'widow') { spend(w, Math.min(era(w, 260), Math.max(0, me(w).wealth)), 'for a widow'); deed(w, { love: 9, family: 3 }); return 'You went yourself, with your hat in your hand and an envelope in your hat. She didn\'t look inside it. She asked you if he\'d said anything, and you told her that he had.'; }
        if (k === 'thank' && s) { spend(w, Math.min(era(w, 80), Math.max(0, me(w).wealth)), `for ${nm(s)}`); cornerOf(w).won[s.id] = w.day + 3650; deed(w, { love: 5 }); return `You stood up and said ${his(s)} name. Everybody in the room clapped, and ${first(s)} looked behind ${him(s)} to see who it was for.`; }
        if (k === 'word') { const co = cornerOf(w); co.hard = Math.min(5, (co.hard ?? 0) + 1); deed(w, { fear: 5, show: 2 }); return 'By the Friday there had been thirty of them, and you\'d done it with a chair.'; }
        if (v) v.heat *= 0.8; return 'It was only a broken window. The insurance man was very interested in how it had been broken from the inside.';
      },
    },
    cn_lost: {
      title: (c, x) => `You have lost ${venueOf(c.w, Number(x.venue))?.name ?? 'the place'}`,
      text: (c, x) => `${x.what}${Number(x.inside) >= 0 && isAlive(P(c.w, Number(x.inside))) ? ` ${nm(P(c.w, Number(x.inside))!)} has stayed on under them, and has sent you word. There's a side door.` : ''}`,
      options: (c, x) => { const v = venueOf(c.w, Number(x.venue)); return [opt('now', 'Go straight back', `${pct(backOdds(c.w, Number(x.venue)))}. They don't know yet where the cups are kept.`), opt('table', 'Ask to sit down with them', `About ${$(era(c.w, 260 * (v?.tier ?? 1)))}, and ${pct(odds(c.w, 'presence', 0.2))}.`), go('You have about four months while they are still settling in.'), opt('let', 'Let it go', 'It would be over.')]; },
      auto: () => 'let',
      resolve: (c, x, k) => { if (k === 'now' || k === 'table') return takeBack(c, Number(x.venue), k); if (k === 'let') { const co = cornerOf(c.w); co.lost = co.lost.filter((q) => q.venue !== Number(x.venue)); return 'You walked by it once, on the other side. They\'d changed the curtains.'; } return ''; },
    },

    cn_name: {
      title: (_c, x) => `They have started to call you “${x.n}”`,
      text: (c, x) => { const t = TYPES[x.t as TypeKey]; return `${t.becomes[c.w.player.charId % t.becomes.length]} ${x.was ? `They used to say other things about you. ${TYPES[x.was as TypeKey].name}, it was. Not now.` : 'You never asked for a name. Nobody does.'} ${t.opens} ${t.shuts}`; },
      options: () => [opt('wear', '"I\'ve been called worse."', 'It sticks. More of the people who come to you will be of that kind.'), opt('laugh', '"Who, me?"', 'You make a joke of it. It would take longer to stick.'), opt('no', 'Let it be known that you don\'t care for it', 'Nobody will say it to your face. They will be a little afraid of you.')],
      auto: () => 'wear',
      resolve: (c, x, k) => { const d = TYPES[x.t as TypeKey]; if (k === 'wear') { const ax = Object.entries(d.likes).filter(([, n]) => n! > 0.6).map(([a]) => a); deed(c.w, Object.fromEntries(ax.map((a) => [a, 5]))); return 'You turned round when somebody said it. That\'s all that it takes.'; } if (k === 'laugh') { deed(c.w, { love: 4 }); return 'You looked over your shoulder for him, and they laughed. They\'ll say it again tomorrow.'; } deed(c.w, { fear: 6, love: -2 }); return 'It went very quiet. They call you mister now, and they call you the other thing when you\'ve gone round the corner.'; },
    },
    cn_fall: {
      title: (_c, x) => TYPES[x.t as TypeKey].fall.title, text: (_c, x) => TYPES[x.t as TypeKey].fall.text,
      options: (c, x) => TYPES[x.t as TypeKey].fall.opts.map((o) => opt(o.k, o.label, `${o.hint}${o.cost ? o.cost > 0 ? ` About ${$(era(c.w, o.cost))}.` : ` About ${$(era(c.w, -o.cost))} to you.` : ''}`, o.cost && o.cost > 0 && me(c.w).wealth < era(c.w, o.cost) ? 'You haven\'t got it' : undefined)),
      auto: (_c, x) => TYPES[x.t as TypeKey].fall.opts[0].k,
      resolve: (c, x, k) => applyFall(c, x.t as TypeKey, k),
    },
    cn_heir: {
      title: (_c, x) => (x.n ? `The one after “${x.n}”` : 'His chair'), text: (c, x) => { const was = P(c.w, Number(x.who)), t = TYPES[x.t as TypeKey]; return `${t.heir} The chair is where ${was ? nm(was) : 'he'} left it. There's a cushion on it that you never liked.`; },
      options: () => [opt('same', 'Sit in it', 'People expect you to be the same. Some of them would rather you were.'), opt('new', 'Have it taken out and burned', 'They will have to make up their minds about you from the start.')],
      auto: () => 'same',
      resolve: (c, x, k) => { const w = c.w, d = TYPES[x.t as TypeKey]; if (k === 'same') { deed(w, Object.fromEntries(Object.entries(d.likes).filter(([, n]) => n! > 0.3).map(([a]) => [a, 12]))); return 'It was still warm, or you thought that it was. The first of them had started talking before you\'d got the cushion straight.'; } const a = cornerOf(w).axis; for (const q of Object.keys(a) as (keyof typeof a)[]) a[q] = (a[q] ?? 0) * 0.5; deed(w, { self: 6, reach: 4 }); return 'It burned blue, from the varnish. You bought a plain one. Three people came in that week to look at it.'; },
    },
    cn_ride: {
      title: () => 'A car has pulled up', text: (c) => { const old = oldMan(c.w); return `It's ten at night, and you're forty yards from your door. The back window's down. There are three of them in it, and you know the one in front; you've had Christmas at his house. “Get in,” he says. “${old ? nm(old) : 'He'} wants a word.” ${old ? `${nm(old)} lives the other way.` : ''} You've got too big too quickly, and somebody has been counting.`; },
      options: (c) => [opt('in', 'Get in', 'You\'d be hurt. You\'d probably live, and they\'d know that you got in.'), opt('run', 'Run', `${pct(rideOdds(c.w, 'run'))}. If they catch you, they will be out of breath and out of temper.`), opt('talk', 'Get in, and keep talking', `${pct(rideOdds(c.w, 'talk'))}. The one in front has a brother who owes you something.`)],
      auto: () => 'in', resolve: (c, _x, k) => ride(c, k),
    },
    cn_dinner: {
      title: () => 'A table for three o\'clock', text: (c, x) => { const b = P(c.w, Number(x.boss)), k = cornerOf(c.w); return `${b ? nm(b) : 'The old man'} has asked you to have lunch, just the two of you, at the place by the water that does the clams. ${k.partners.length ? `${names(c, k.partners.map((p) => ({ who: p.id })))} ${k.partners.length > 1 ? 'have' : 'has'} heard about it too. ` : ''}Somebody has pointed out that ${b ? he(b) : 'he'} always sits with ${b ? his(b) : 'his'} back to the window, that the washroom's at the rear, and that a man who went to wash his hands at ten past three wouldn't see anything at all.`; },
      options: (c, x) => { const n = wouldFollow(c.w).length, b = P(c.w, Number(x.boss)); return [opt('loyal', `Tell ${b ? him(b) : 'him'} everything, over the fish`, 'Your friends would be finished with you. He would never doubt you again.'.replace('He', b ? He(b) : 'He')), opt('eat', 'Have lunch', 'You eat, you pay, and you go home. The question will come round again in some years.'), opt('walk', 'Put your napkin down and walk out for good', `You start an outfit of your own with those who would follow you: ${n}. There would be a war.`, n < 2 ? 'Nobody would follow you' : undefined), opt('wash', 'Get up at ten past three to wash your hands', `${pct(dinnerOdds(c.w))}. You would have the chair, or they would have you.`)]; },
      auto: () => 'eat', resolve: (c, x, k) => (k === 'eat' ? (deed(c.w, { family: 5 }), 'You had the clams. You talked about gardens. At ten past three nobody went anywhere, and you\'ve never been so aware of a clock.') : dinner(c, k === 'wash' ? 'kill' : k, Number(x.boss))),
    },
    cn_rules: {
      title: () => 'What everybody will live by', text: () => 'There\'s no family in the city now that does anything without wondering what you\'d think of it. They\'ve asked for a meeting. It\'s to be at a hotel in the mountains, with fishing rods in the cars, in case anybody should ask. They want to know how it\'s going to be, and they\'re going to agree to it. You can have one rule. It\'ll last about thirty years.',
      options: () => [...Object.entries(RULES).slice(0, 5).map(([k, r]) => opt(k, r.label, r.hint)), opt('none', '"Everybody go home and mind his own business."', 'There is no rule, and nobody can say that you made one.')],
      auto: () => 'none', resolve: (c, _x, k) => (k === 'none' ? 'They looked at each other. One of them had brought a pen. There was some very good fishing.' : writeRule(c, k)),
    },

    cn_short: {
      title: () => 'About the envelope', text: (c, x) => { const p = P(c.w, Number(x.who)); return p ? `${nm(p)} had it on the table in front of ${him(p)} when you came in. ${He(p)} hadn't opened it. ${He(p)} had put it on the kitchen scales. “It used to weigh more,” ${he(p)} said. “I'm not saying anything. I'm an old ${p.sex === 'f' ? 'woman' : 'man'}, and I've got bad scales.”` : 'He had it on the table in front of him.'; },
      options: (c) => [opt('own', '"I kept some back. Here it is."', `About ${$(era(c.w, 220))}, or all that you have put by. He might forgive a man who says so.`), opt('slow', '"It\'s been a slow year."', `${pct(odds(c.w, 'cunning', 0.28))} that you are believed.`), opt('hot', '"Then buy better scales."', 'You could laugh it off with him, or not.')],
      auto: () => 'own',
      resolve: (c, x, k) => { const { w } = c, p = P(w, Number(x.who)), e = cornerOf(w).env, pl = me(w); if (!p) return ''; if (k === 'own') { const n = Math.min(Math.max(era(w, 220), Math.round(e.stash * 0.6)), purse(w)); const s = Math.min(e.stash, n); e.stash -= s; if (n > s) spend(w, n - s, 'what was missing'); p.wealth += n; e.sus = Math.max(0, e.sus - 45); e.give = 'all'; pl.standing = Math.max(0, pl.standing - 3); deed(w, { family: 6 }); return `You put ${$(n)} next to it. ${nm(p)} moved it on to the scales with one finger. “There,” ${he(p)} said. “They only needed adjusting.” It goes up whole from now on, until you say otherwise.`; }
        if (k === 'slow') { if (c.rng.chance(odds(w, 'cunning', 0.28))) { e.sus = Math.max(0, e.sus - 20); return `You told ${him(p)} about the rain, the police and the price of veal. ${He(p)} said that ${he(p)} remembered years like that, and gave you ten dollars out of it for yourself.`; } e.sus = lim(e.sus + 18, 0, 100); pl.standing = Math.max(0, pl.standing - 7); return `${nm(p)} nodded all the way through. Then ${he(p)} took a piece of paper out of ${his(p)} pocket and read you your own figures. They were very good figures. They were better than yours.`; }
        const love = loyalty(w, p.id, pl.id) > 20; if (love) { e.sus = Math.max(0, e.sus - 12); deed(w, { show: 2, self: 2 }); return `There was a terrible silence. Then ${nm(p)} laughed until ${he(p)} had to be thumped on the back. ${He(p)} has told everybody. ${He(p)}'s bought the scales as well.`; } e.sus = lim(e.sus + 22, 0, 100); pl.standing = Math.max(0, pl.standing - 9); deed(w, { self: 5, family: -8 }); return `${nm(p)} didn't laugh. ${He(p)} said that ${he(p)} would do that.`; },
    },
    cn_angle: {
      title: (c, x) => angleOf(c.w, Number(x.k))?.d.name ?? 'Somebody else thought of it',
      text: (c, x) => { const q = angleOf(c.w, Number(x.k)); return q ? `${angleText(c.w, q.a, q.d.tell)} Nobody else has seen it yet. It'll be there until ${fmtMonth(q.a.until)}, or until somebody does.` : 'It was a good idea. It was so good that it has been done.'; },
      options: (c, x) => { const q = angleOf(c.w, Number(x.k)), old = oldMan(c.w); return q && !q.a.open ? [go(`“${q.d.do}.” ${pct(angleOdds(c.w, q.d))}, about ${$(era(c.w, q.d.cost))} to start, and about ${$(era(c.w, q.d.pay))} a month.${old ? ' You can tell the old man, or not.' : ''}`), opt('later', 'Turn it over in your mind', 'It stays on the Corner until then.')] : [opt('later', 'Well', '')]; },
      auto: () => 'later', resolve: () => '',
    },
    cn_copied: { title: (c, x) => `${angleOf(c.w, Number(x.k))?.d.name ?? 'It'}: they have caught on`, text: (c, x) => { const q = angleOf(c.w, Number(x.k)); return q ? `${angleText(c.w, q.a, q.d.copy)} It has made you ${$(q.a.made ?? 0)}, and it will make less than half as much from now on. You could sell it while it still looks like something.` : 'It had a good run.'; }, options: () => [go('You can sell it there.'), opt('ok', 'It was good while it lasted', '')], auto: () => 'ok', resolve: () => '' },
    cn_sold: {
      title: (c, x) => `${P(c.w, Number(x.who)) ? nm(P(c.w, Number(x.who))!) : 'A friend'} has been talking`, text: (c, x) => { const p = P(c.w, Number(x.who)); return p ? `You hadn't seen ${him(p)} for a while, and you'd wondered. ${nm(p)} has told ${his(p)} own people about your suppers, and ${he(p)} has told them as if they'd been your idea. It'll be across the river by Friday, and with your own people by Sunday.` : ''; },
      options: (c, x) => { const p = P(c.w, Number(x.who)); return [opt('pay', 'Pay to have it forgotten', `About ${$(era(c.w, 260))}. It would mostly work.`), opt('kill', `Go and see ${p ? him(p) : 'him'}`, `${pct(odds(c.w, 'nerve', 0.3))}. It would be a murder, and ${p ? he(p) : 'he'} is somebody's man.`), opt('let', 'Let it come', 'Your old man would hear most of it.')]; },
      auto: () => 'let', resolve: (c, x, k) => soldOut(c, Number(x.who), k),
    },
    cn_table_found: {
      title: () => 'Who you have been eating with', text: (c, x) => { const p = P(c.w, Number(x.who)), o = P(c.w, Number(x.old)); return `${o ? nm(o) : 'He'} poured you a glass first. “A man I know was at the pictures,” ${o ? he(o) : 'he'} said, “and he saw you in the third row, next to ${p ? nm(p) : 'somebody'}. Now, I like the pictures. What was it about?”`; },
      options: (c) => [opt('swear', 'Swear to it that you will never see any of them again', 'You would have to mean it. They would all be gone.'), opt('lie', '"He\'s trying to sell me a horse."', `${pct(odds(c.w, 'cunning', 0.25))} that it holds.`), opt('stand', '"He\'s a friend of mine."', 'Your friends would hear that you said so. So would everybody else.')],
      auto: () => 'swear', resolve: (c, x, k) => found(c, Number(x.who), k),
    },
    cn_owner: {
      title: (c, x) => { const v = venueOf(c.w, Number(x.venue)), p = v && ownerOf(c.w, v); return p ? `${nm(p)} is standing on the corner` : 'The name over the door'; },
      text: (c, x) => { const v = venueOf(c.w, Number(x.venue)), p = v && ownerOf(c.w, v); return v && p ? `It's ${his(p)} name over the door at ${v.name}. ${He(p)} went out this morning without a coat and left the till open, and ${he(p)}'s been on the corner for an hour, across from the station house, looking at the lamp. One of the boys is with ${him(p)}. He says that ${he(p)} isn't crying. ${He(p)} only keeps saying what the place used to take on a Saturday.` : 'The shop was empty, and the bell was gone.'; },
      options: (c, x) => { const v = venueOf(c.w, Number(x.venue)), p = v && ownerOf(c.w, v); return p ? [opt('let', '"Tell them to leave the till alone."', 'The squeezing stops. He would remember it.'.replace('He', He(p))), opt('pay', `Send ${him(p)} somewhere quiet`, `About ${$(era(c.w, 200))}. There would be another name over the door.`), opt('walk', `Go down and walk ${him(p)} home`, `${pct(odds(c.w, 'nerve', 0.3))}. If it goes wrong, ${he(p)} crosses the road.`)] : [opt('let', 'Go home', '')]; },
      auto: () => 'let', resolve: (c, x, k) => ownerSnaps(c, Number(x.venue), k),
    },
    cn_theft: {
      title: (c, x) => `It is short at ${venueOf(c.w, Number(x.venue))?.name ?? 'the place'}`, text: (c, x) => `It was short on Friday, and it was short on the Friday before. It isn't much. It's just more than anybody could drop. ${cap(venueOf(c.w, Number(x.venue))?.name ?? 'the place')} has only so many people in it, and you know all of their mothers. It'll go on until you find out who it is, and you'll hear a bit more every month.`,
      options: () => [go('What is known so far is there, and everybody who works in the place.'), opt('wait', 'Say nothing, and watch', 'There will be more to go on next month.')], auto: () => 'wait', resolve: (_c, _x, k) => (k === 'wait' ? 'You counted it yourself, and put it back as you\'d found it.' : ''),
    },
  }, {}, {});
  for (const [k, d] of [['cn_waiting', 25], ['cn_urgent', 25], ['cn_raid', 25], ['cn_held', 60], ['cn_lost', 60], ['cn_angle', 60], ['cn_theft', 60], ['cn_owner', 30], ['cn_short', 45], ['cn_sold', 30], ['cn_table_found', 45], ['cn_name', 90], ['cn_fall', 60], ['cn_heir', 120], ['cn_ride', 20], ['cn_dinner', 40], ['cn_rules', 90], ['cn_copied', 60], ['cn_played', 60]] as const) allowWait(k, d);
}
export { His };
