// Trouble that belongs to one place, or to one way into it: the fur loft, the jeweller, the bank, the payroll, the depot. A way
// in names the ones that can happen to it (ways.ts); two or three of them come up in a night, at a time nobody has chosen.
import type { Env } from './env';
import { crewIn, fixOf, inside, knows, lead, roomOf, trait } from './env';
import { bolt, callLaw, did, drop, fixNow, halt, hit, hold, hurtFolk, later, leave, loud, once, send, sendFolk, shake, shot, steady, stir, tie, unitsIn } from './deeds';
import { setTo } from './night';
import { armful, fmt } from './lines';
import { add, by, cash, enters, extra, F, just, M, near, pay, some, top, usd, type TOpt } from './trouble';

/** Somebody who can be got at, besides the player. */
const other = (e: Env) => { const c = inside(e).filter((m) => !m.you && m.hurt < 2 && m.post !== 'watch'); return c.length ? e.rng.pick(c) : undefined; };
const one = (e: Env) => other(e) ?? lead(e);
const room = (e: Env, id: string) => crewIn(e, id).length > 0;

add({
  // ------------------------------------------------------------ the loft
  cold: {
    title: 'The cold',
    cast: (e) => { const m = inside(e).find((q) => q.post === 'locks') ?? inside(e)[0]; return m ? { m: m.id } : undefined; },
    text: (e) => fmt(e, '{Ms} fingers have gone white to the second joint from the rope. {He} {is|are} looking at them as if they belonged to somebody else, and {he} {has|have} the small work still to do.'.replace('as if they belonged to somebody else', 'and not feeling them')),
    opts: (e) => [
      just('wait', 'Under your arms. Three minutes. We can spare it.', () => { M(e).stuck = 180; did(M(e), 'spared'); return '{M} {stands|stand} hugging {himself|yourself} in the dark while everybody listens to nothing.'; }, 'Three minutes.'),
      by(e, 'work', 'Work them. They will come back.', 'mechanic', 'nerve', 0.5, (ok, m) => { if (ok) return '{M} {bites|bite} the ends of them until they hurt, and then they are only cold.'; stir(e, 26, m.r); return 'The bag of tools goes. It goes down the whole flight of metal steps, one at a time.'.replace('down the whole flight of metal steps, one at a time', 'over on the boards, and every tool in it has something to say'); }, { who: M(e) }),
      just('gloves', 'Take mine.', () => { const l = lead(e); l.stuck = 60; did(M(e), 'spared'); M(e).calm = Math.min(100, M(e).calm + 12); return 'They are too big for {him}, and warm. {He} {does|do} not say anything about it, tonight or ever.'; }),
    ],
  },
  rope: {
    title: 'The rope',
    cast: (e) => (e.way.enter === 'roof' && inside(e).length ? { m: one(e).id } : undefined),
    text: (e) => fmt(e, '{M} {has|have} looked up. The rope you came down has been sawing on the edge of the skylight every time somebody touched it, and it is down to about three strands.'),
    opts: (e) => [
      just('leave', 'Then nobody goes home that way.', () => { e.n.had.norope = 1; e.p.rear = e.p.front; return 'It was never going to be the lift and the stairs. Now it is only the lift and the stairs.'; }, 'If the police come to the alley, there will be no other way out.'),
      by(e, 'climb', 'Somebody go up it, carefully, and tie it off lower.', undefined, 'nerve', 0.62, (ok, m) => { m.stuck = 60; if (ok) { steady(e, 5); return '{M} {goes|go} up like a sailor. The new knot is the size of a cabbage.'; } hit(e, m, e.rng.chance(0.3)); stir(e, 30, m.r); return 'It goes when {m} {is|are} nine feet up.'; }),
    ],
  },
  phone_rings: {
    title: 'The telephone',
    cast: (e) => (e.p.fixes.some((f) => f.k === 'phone' && !e.n.fix[f.id]?.off) && inside(e).length ? {} : undefined),
    text: (e) => fmt(e, `It is ringing in the dark, in an empty office, at this time of night. Seven. Eight. It is very loud, and whoever it is has all night.`),
    opts: (e) => [
      by(e, 'answer', '"He left an hour ago, ma\'am. He said to tell you he was walking."', 'talker', 'presence', 0.62, (ok, m) => { if (ok) { did(m, 'talk'); steady(e, 5); return 'It was the owner\'s wife. She says he is a liar, and thanks {m}, and rings off. There will be words in that house tonight.'; } later(e, 'call', 240); return 'It was the owner. He asks who is speaking.'; }, { hint: 'Somebody has to be on the other end.' }),
      by(e, 'ring', 'Let it ring.', undefined, undefined, 0.68, (ok) => { if (ok) { stir(e, 8); return 'It stops at nineteen. The silence afterwards has a shape to it.'; } stir(e, 34, fixOf(e, 'phone')?.r); return 'It does not stop. It stops when somebody comes to see why.'; }, { who: lead(e) }),
      just('pull', 'Pull it out.', () => { for (const f of e.p.fixes) if (f.k === 'phone') { fixNow(e, f.id).off = 1; break; } stir(e, 10); return 'It comes out of the wall in the middle of a ring.'; }),
    ],
  },
  model: {
    title: 'A lady in the corner',
    cast: (e) => { const m = other(e); return m && room(e, m.r) ? { m: m.id } : undefined; },
    text: (e) => fmt(e, '{M} {has|have} {his} gun out and is telling somebody in the corner not to move. She does not move. She is a dressmaker\'s dummy in a full-length coat. Somebody has started to laugh, and cannot stop.'),
    opts: (e) => [
      just('coat', 'That is the sample. Take it off her.', () => { const m = M(e); m.stuck = 25; extra(e, m, 0.07); steady(e, 6); return '{M} {undresses|undress} her with great politeness. It is the best thing in the building, and the wife of a judge has been waiting for it since August.'; }, 'It is worth two of the others.'),
      by(e, 'quiet', 'Put a hand over that man\'s mouth.', undefined, 'presence', 0.7, (ok) => { if (ok) { steady(e, 12); return 'It stops, and starts again through the nose, and stops. Everybody feels better for it.'; } stir(e, 18, M(e).r); steady(e, 10); return 'It is catching. For half a minute there are grown men on the floor of a fur loft, holding on to the tables.'; }, { who: lead(e) }),
    ],
  },
  relief: {
    title: 'The other watchman',
    cast: (e) => { if (!some(e, 'watch', ['bought'])) return undefined; const r = e.p.rooms.some((q) => q.id === 'pass') ? 'pass' : e.p.rooms.find((q) => !q.out)!.id; const f = enters(e, 'watch', 'the relief man', r, 'm', { tough: 9, brave: 10 }); return { f: f.id, r, m: near(e, f).id }; },
    text: (e) => fmt(e, 'Nobody said there was a relief. He has come up the stairs an hour early because his feet hurt at home as well. He is standing there with a flask, and our man is awake after all, and has gone the colour of candles.'),
    opts: (e) => {
      const f = F(e), c = cash(e, 50);
      return [
        by(e, 'talk', '"Stock count. It is only once a year. Sit down, have your coffee."', 'talker', 'presence', 0.46, (ok, m) => { if (ok) { did(m, 'talk'); f.st = 'busy'; f.until = e.n.t + 2400; return 'He says nobody tells him anything. He has his coffee. He gives {m} some.'; } bolt(e, f); return 'He has been here nineteen years, and they count in June.'; }),
        { ...by(e, 'pay', `The same envelope for him. (${usd(c)})`, 'fixer', 'presence', 0.6, (ok) => { if (ok) { pay(e, c); f.st = 'bought'; return 'He looks at our man, and our man nods at him. They have each been afraid of the other for years.'; } bolt(e, f); return 'He throws the coffee.'; }), cost: c },
        by(e, 'take', 'Sit him down beside his friend.', 'muscle', 'nerve', 0.7, (ok, m) => { if (ok) { tie(e, f); m.stuck = 20; return 'Back to back, on two chairs, with the flask between them. They look quite companionable.'; } bolt(e, f); return 'He is quicker on those feet than he makes out.'; }),
      ];
    },
  },
  more_money: {
    title: 'He has been thinking',
    cast: (e) => { const f = some(e, 'watch', ['bought']); return f ? { f: f.id } : undefined; },
    text: (e) => fmt(e, 'The watchman has opened one eye. He has been lying there doing sums. Fifty dollars is one thing, he says, for a man who sleeps. But he can hear how many trips you are making, and a man who hears that is not really asleep, is he?'),
    opts: (e) => {
      const f = F(e), c = cash(e, 40);
      return [
        { key: 'pay', label: `"There. Now you are deaf as well." (${usd(c)})`, cost: c, run: () => { pay(e, c); return 'He puts it with the other, under his hat, and puts the hat over his face.'; } },
        by(e, 'gun', '"You had your price. I have it written down."', 'gun', 'presence', 0.68, (ok, m) => { if (ok) { did(m, 'gun'); return 'He shuts the eye. He had to ask, he says. A man has to ask.'; } f.st = 'calm'; stir(e, 20); return 'He sits up. He says there is no call to take that tone, and he looks at the telephone.'; }),
        by(e, 'tie', '"We ought to tie you up. It will look better for you."', 'talker', 'cunning', 0.74, (ok, m) => { if (ok) { did(m, 'kind'); e.n.tally.kind++; f.st = 'bought'; return 'He had not thought of that. He holds out his wrists. "Not so loose," he says. "They will look at the marks."'; } f.st = 'calm'; stir(e, 14); return 'He says he has a bad shoulder, and nobody said anything about rope.'; }),
      ];
    },
  },
  second_wire: {
    title: 'Another wire',
    cast: (e) => { if (!e.n.had.wire) return undefined; const m = inside(e).find((q) => q.did.wire); return m ? { m: m.id } : undefined; },
    text: (e) => fmt(e, '{M} {has|have} found another one. It is newer than the rest and it does not go to the box. It goes along the skirting and up behind the racks, and somebody has painted it the colour of the wall.'),
    opts: (e) => {
      const m = M(e), lv = m.lv.mechanic ?? 0;
      return [
        { key: 'trace', label: 'Follow it. All the way.', hint: 'Four minutes on his knees.', who: m, p: [0.7, 0.9, 0.97, 0.99][lv], run: (ok) => { m.stuck = 240; if (ok) { steady(e, 5); return 'It goes to a bell under the owner\'s own bed, two miles off. {M} {cuts|cut} it, and {wishes|wish} him good night.'; } callLaw(e, 'wire', false); return '{M} {finds|find} the end of it, and {cuts|cut} it, and {says|say} that it is probably all right.'; } },
        { key: 'cut', label: 'Cut it here.', who: m, p: [0.35, 0.55, 0.7, 0.82][lv], run: (ok) => { if (ok) return 'Nothing happens. Everybody waits a full minute for nothing to go on happening.'; callLaw(e, 'wire', lv > 1); return lv > 1 ? 'It was the kind that rings when you cut it. {M} {knows|know} it the moment after.' : 'Nothing happens. Everybody waits a full minute for nothing to go on happening.'; } },
        just('end', 'Leave that rack alone, then. Take the others.', () => { const f = fixOf(e, 'r3') ?? e.p.fixes.filter((q) => q.goods).pop(); if (f) fixNow(e, f.id).off = 1; return 'You leave the last rack where it is, looking as innocent as the rest.'; }),
      ];
    },
  },

  // ------------------------------------------------------------ the jeweller
  glass: {
    title: 'Blood',
    cast: (e) => (inside(e).length ? { m: one(e).id } : undefined),
    text: (e) => fmt(e, '{M} {has|have} opened {his} hand on the window. It is running down {his} wrist on to the velvet, and on to the watches, and on to a card that says A Gift For Life.'),
    opts: (e) => [
      just('wipe', 'Wrap it. And wipe that. All of it.', () => { M(e).stuck = 14; return 'Somebody uses a silk handkerchief off a dummy. It is quick work, and it is done on the knees with the bell going.'; }, 'It takes a few seconds you have not got.'),
      just('go', 'Never mind the blood. Fill the bag.', () => { e.n.tally.faces++; e.n.had.blood = 1; return '{M} {fills|fill} the bag with the other hand. There will be a man from the precinct with a little brush here in an hour.'; }),
    ],
  },
  crowd: {
    title: 'An audience',
    cast: (e) => (inside(e).length ? {} : undefined),
    text: () => 'The picture house has let out. There are thirty people on the other pavement in their good coats, watching you do it, and a boy on somebody\'s shoulders so that he can see.',
    opts: (e) => [
      by(e, 'gas', '"Gas! Get back! Get back, the whole street is going up!"', 'talker', 'presence', 0.56, (ok, m) => { if (ok) { did(m, 'talk'); stir(e, -14); return 'They go back. They take the boy. Two of them help to keep the others away.'; } e.n.tally.faces += 2; return 'Nobody can smell any gas. A man says, "That is not a gas man."'; }),
      just('hat', 'Hats down. They have seen worse at the pictures.', () => { e.n.tally.faces += 2; return 'They will all remember a different man. One or two of them will remember the right one.'; }),
      just('roof', 'One over their heads.', () => { shot(e, 'street'); stir(e, -10); return 'They go, and leave a hat and one shoe. The whole ward has heard it now.'; }),
    ],
  },
  late_customer: {
    title: 'A hand on the door',
    cast: (e) => { if (!room(e, 'shop') || e.n.stir > 80) return undefined; const f = enters(e, 'cust', 'the lady with the watch', 'street', 'f', { brave: 7 }); return { f: f.id }; },
    text: (e) => fmt(e, `There is a lady at the door with a man's watch in her hand. She has seen that the blinds are down, and she has seen the light, and she is knocking on the glass with her ring.`),
    opts: (e) => {
      const f = F(e);
      return [
        by(e, 'serve', 'Go to the door in the apron. "We are just closing, madam. Tomorrow?"', 'talker', 'presence', 0.58, (ok, m) => { e.n.tally.faces++; if (ok) { did(m, 'talk'); f.st = 'off'; m.stuck = 12; return 'She gives {m} the watch. It was her husband\'s. It stops at ten past four. {M} {writes|write} her out a ticket.'; } f.st = 'fled'; later(e, 'call', 60); return 'She has been coming here since she was a girl, and she looks past {m} at the counter, and says it does not matter.'; }),
        just('in', 'Let her in, and find her a chair.', () => { f.r = 'shop'; f.x = roomOf(e, 'shop').x + 20; f.y = 66; hold(e, f); e.n.tally.kind++; return 'She sits very straight, with the watch in her lap. She asks if it will take long.'; }, 'One more to mind.'),
        by(e, 'him', '"Tell her you are closed. You are a man who is closed."', 'gun', 'presence', 0.6, (ok) => { if (ok) { f.st = 'off'; return 'He tells her through the glass. He does it well. He has been closing for thirty years.'; } f.st = 'fled'; later(e, 'call', 70); return 'He tells her, and he tells her with his eyes as well, and she is not a stupid woman.'; }),
      ];
    },
  },
  daughter: {
    title: 'His supper',
    cast: (e) => { const b = some(e, 'boss'); if (!b || !room(e, 'shop')) return undefined; const f = enters(e, 'clerk', "the jeweller's daughter", 'hall', 'f', { brave: 11, tough: 6 }); return { f: f.id, m: near(e, f).id }; },
    text: (e) => fmt(e, 'The curtain moves, and it is a girl of about fourteen with a covered dish. "Papa, you said six," she says. Then she sees the rest of it. The old man makes a sound you would not think a man could make.'),
    opts: (e) => {
      const f = F(e), l = top(e, 'talker', 'presence');
      return [
        { key: 'sit', label: '"Put the dish down, sweetheart. Go and stand with your father."', who: l, run: () => { hold(e, f); f.r = 'shop'; f.x = 50; f.y = 52; stir(e, -12); e.n.tally.kind++; did(l, 'kind'); return 'She goes. He puts his arm round her and does everything you ask after that, quickly, and without being asked twice.'; } },
        just('lock', 'Shut her in the workroom.', () => { tie(e, f); f.r = 'work'; f.x = roomOf(e, 'work').x + 17; f.y = 30; stir(e, 16); return 'She does not cry. She kicks the door, slowly and hard, for as long as you are there.'; }),
        by(e, 'home', '"Go home and tell your mother he will be late."', 'talker', 'presence', 0.4, (ok) => { f.st = 'off'; if (ok) return 'She looks at her father, and he nods. She goes home and says he will be late, and does not eat anything.'; later(e, 'call', 40); return 'She says yes, sir. You hear her shoes in the alley. She is running.'; }, { hint: 'She is fourteen, not four.' }),
      ];
    },
  },
  heart: {
    title: 'His colour',
    cast: (e) => { const f = some(e, ['boss', 'clerk', 'cust'], ['held']); return f && crewIn(e, f.r).length ? { f: f.id, m: near(e, f).id } : undefined; },
    text: (e) => fmt(e, '{F} has gone grey round the mouth. {Fhe} has one hand inside {fhis} coat, and somebody says that is a gun, and somebody says that is not a gun.'),
    opts: (e) => {
      const f = F(e), m = near(e, f), real = (e.n.had.heart ??= e.rng.chance(0.65) ? 1 : 2) === 1;
      return [
        { key: 'help', label: 'Get his collar open. There will be a bottle in that pocket.', hint: 'It takes a man away for half a minute.', who: m, run: () => { m.stuck = 30; e.n.tally.kind++; did(m, 'kind'); stir(e, -16); return real ? 'Two small white pills, under the tongue. {F} holds on to {ms} sleeve until {fhis} colour comes back, and then is embarrassed about the sleeve.' : 'There is no bottle. There is a rosary. {F} says {fhe} is sorry, {fhe} only wanted to sit up.'; } },
        by(e, 'act', '"He is acting. Leave him."', undefined, undefined, 0.5, () => { if (!real) return 'He was acting. He gives it up after a minute, and looks offended.'.replace('He was', '{Fhe} was').replace('He gives', '{Fhe} gives'); hurtFolk(e, f, undefined, true); stir(e, 20); return '{Fhe} was not acting. It takes about as long as it takes to say so. Nobody has touched {fhim}, and it will be called murder.'; }, { p: undefined, who: undefined }),
        just('call', 'Leave the telephone in his lap when we go.', () => { later(e, 'call', 40); e.n.tally.kind++; leave(e, false); return 'You put the receiver in {fhis} hand and go. {Fhe} is asking for a doctor before you are through the door, and only then for the other thing.'; }, 'It means going now.'),
      ].map((o) => (f.sex === 'f' ? { ...o, label: o.label.replace(/\bhis\b/g, 'her').replace(/\bhim\b/g, 'her').replace('He is', 'She is') } : o)) as TOpt[];
    },
  },
  loupe: {
    title: 'The ring',
    cast: (e) => { const f = some(e, 'boss', ['calm', 'busy']); return f && e.n.mode === 'guise' && crewIn(e, f.r).length ? { f: f.id, m: top(e, 'talker', 'presence', crewIn(e, f.r)).id } : undefined; },
    text: (e) => fmt(e, 'The jeweller has put the glass in his eye, and it is not his stones he is looking at. It is the ring on {ms} finger. "Forgive me," he says. "It is a habit. Where did you buy this?" It is paste. He knows it is paste.'),
    opts: (e) => {
      const f = F(e), m = M(e);
      return [
        by(e, 'mother', '"It was my mother\'s. She never knew. We never told her."', 'talker', 'presence', 0.6, (ok) => { if (ok) { f.st = 'busy'; f.until = e.n.t + 300; stir(e, -18); did(m, 'talk'); return 'He takes the glass out of his eye and wipes it. "No," he says. "One does not tell them." He brings out the better tray.'; } stir(e, 24); return '"I see," says the jeweller, and moves the tray four inches nearer to himself.'; }, { who: m }),
        by(e, 'proud', '"I bought it from your brother-in-law."', 'talker', 'cunning', 0.42, (ok) => { if (ok) { f.st = 'busy'; f.until = e.n.t + 420; stir(e, -26); return 'He laughs until he has to sit down. He has one. He has been waiting years for somebody to say it.'; } stir(e, 20); return 'He is an only child, and a bachelor.'; }, { who: m }),
        just('go', 'Look at your watch. "We are late for the priest."', () => { leave(e, false); return 'You go, with what is in your pockets already. He holds the door.'; }),
      ];
    },
  },
  same_wedding: {
    title: 'The wedding',
    cast: (e) => { const f = some(e, ['cust', 'guest', 'clerk'], ['calm', 'busy']); return f && e.n.mode === 'guise' && crewIn(e, f.r).length ? { f: f.id, m: top(e, 'talker', 'presence', crewIn(e, f.r)).id } : undefined; },
    text: (e) => fmt(e, '{F} has turned round. "Did you say the Halloway wedding? But I am going to that. Whose side are you?"'),
    opts: (e) => {
      const f = F(e), m = M(e);
      return [
        by(e, 'secret', '"Then you must not say a word. It is a surprise for her."', 'talker', 'presence', 0.6, (ok) => { if (ok) { f.st = 'busy'; f.until = e.n.t + 400; stir(e, -16); did(m, 'talk'); return '{F} puts a finger to {fhis} lips. {Fhe} helps {m} choose. {Fhe} has a very good eye.'; } stir(e, 22); return '"But she has seen it," says {f}. "She chose it herself."'; }, { who: m }),
        by(e, 'his', '"His. We were in the army together. He never told you?"', 'talker', 'cunning', 0.48, (ok) => { if (ok) { f.st = 'busy'; f.until = e.n.t + 300; stir(e, -12); return 'He was in the army. Everybody was in the army. {F} wants to hear about it.'; } stir(e, 26); return '{F} says he was in the navy, and then says nothing else, and goes on looking.'; }, { who: m }),
        just('other', '"A different Halloway."', () => { stir(e, 10); return '{F} says there is only one, and lets it go, and does not quite let it go.'; }),
      ];
    },
  },
  real_buyer: {
    title: 'A man with money',
    cast: (e) => { const b = some(e, 'boss', ['calm', 'busy']); if (!b || e.n.mode !== 'guise' || !crewIn(e, 'shop').length) return undefined; const f = enters(e, 'cust', 'the man in the good coat', 'shop', 'm', { brave: 9 }); f.st = 'busy'; f.until = e.n.t + 240; return { f: b.id, m: (inside(e).find((q) => q.post === 'bags') ?? lead(e)).id }; },
    text: () => 'A man has come in who really does have money. You can tell by his shoes, and by how little he looks at anything. The jeweller has straightened his tie, and turned away from you altogether.',
    opts: (e) => {
      const f = F(e), m = M(e);
      return [
        by(e, 'now', 'Now. While he is bowing.', undefined, 'discretion', 0.62, (ok) => { f.st = 'busy'; f.until = e.n.t + 200; if (ok) { extra(e, m, 0.08); did(m, 'bag'); return '{M} {coughs|cough}, and {puts|put} a handkerchief to {his} mouth, and something small and very clear goes into it.'; } stir(e, 34); return 'The man in the good coat was looking in the mirror behind the counter. He was looking at {m}.'; }, { who: m }),
        just('wait', 'Wait. Let him have his sale.', () => { f.st = 'busy'; f.until = e.n.t + 260; stir(e, -10); return 'He buys a brooch without asking what it costs. The jeweller will be in a good mood for a week.'; }),
      ];
    },
  },
  counting: {
    title: 'He always counts',
    cast: (e) => { const f = some(e, 'boss', ['calm', 'busy']); const t = fixOf(e, 'tray'); return f && t && e.n.mode === 'guise' && unitsIn(e, 'tray') < (t.goods?.u ?? 0) && crewIn(e, f.r).length ? { f: f.id, m: top(e, undefined, 'cunning', crewIn(e, f.r)).id } : undefined; },
    text: (e) => fmt(e, 'The jeweller is putting the tray away, and his lips are moving. He counts them back in, every time, touching each one with a pencil. He has got to the end, and he is starting again from the beginning.'),
    opts: (e) => {
      const f = F(e), m = M(e);
      return [
        by(e, 'cloth', '"Is that one there? Under the cloth?"', undefined, 'cunning', 0.6, (ok) => { if (ok) { m.v = Math.max(0, m.v - fixOf(e, 'tray')!.goods!.each); stir(e, -22); did(m, 'switch'); return 'It is under the cloth. It was not, a second ago. He thanks {m}. He says his eyes are going.'; } stir(e, 40); return 'He lifts the cloth, and there is nothing under it, and he looks at {ms} hands.'; }, { who: m, hint: 'It costs a stone to put one back.' }),
        just('gun', 'Let him finish. Then lock the door.', () => { loud(e); stir(e, 10); return 'He gets to the end again. He looks up. By then {m} {has|have} turned the sign round.'; }, 'Guns out.'),
        just('go', 'Go, while he is still counting.', () => { leave(e, false); return 'You say you will think about it. The bell over the door rings. He has not looked up.'; }),
      ];
    },
  },
  upstairs: {
    title: 'Overhead',
    cast: (e) => (inside(e).length ? {} : undefined),
    text: () => 'Feet, on the ceiling. Somebody has got out of bed up there. He lives over the shop. A tap runs, and stops, and a board creaks at the top of a stair that nobody has mentioned.',
    opts: (e) => [
      by(e, 'still', 'Nobody breathes.', undefined, undefined, 0.76, (ok) => { for (const m of inside(e)) m.stuck = 50; if (ok) { steady(e, 4); return 'A door, and water, and the feet going back. He gets up at this time every night. He is that age.'; } const f = enters(e, 'boss', 'the old man', 'hall', 'm', { brave: 10 }); halt(e, 'walked_in', { f: f.id, m: near(e, f).id, r: 'hall' }); return 'The feet come down.'; }, { who: lead(e) }),
      by(e, 'stand', 'Somebody go and stand by that stair.', 'muscle', 'nerve', 0.72, (ok, m) => { m.stuck = 90; if (ok) return '{M} {stands|stand} behind the door at the bottom for a minute and a half with a cushion in {his} hands. The feet go back to bed.'; stir(e, 40); return 'The third step creaks for {m} just as it creaks for him. "Rosa?" says a voice.'; }),
      just('on', 'Work through it, softly.', () => { stir(e, 22, 'work'); return 'Everybody goes on, more slowly. So do the feet.'; }),
    ],
  },
  dresser_wants: {
    title: 'The window dresser',
    cast: (e) => (inside(e).length ? {} : undefined),
    text: () => 'He was told to be in a saloon on the other side of the city with twenty people looking at him. He is at the alley door instead, with his hat on the back of his head. He wants to see their faces, he says. There are no faces here, he is told. He wants to see it anyway.',
    opts: (e) => [
      just('in', 'Let him in, and put him to work.', () => { const m = lead(e); extra(e, m, 0.05); e.n.had.dresser = 1; stir(e, 14); return 'He goes along the cases in the dark, touching them. "Paste. Paste. Paste. This one." He is crying a little. He dressed that window for eleven years.'; }, 'He knows what is real. He is also drunk.'),
      by(e, 'home', '"Go and be seen somewhere. Go on. That is your share walking about."', 'talker', 'presence', 0.64, (ok) => { if (ok) return 'He thinks about his share. He goes, holding on to the wall.'; stir(e, 26, 'hall'); return 'He says he will not be spoken to like that, not in there, not again. He says it to the whole alley.'; }),
      by(e, 'sit', 'Sit on him.', 'muscle', undefined, 0.8, (ok, m) => { m.stuck = 60; if (ok) return 'He goes to sleep almost at once, under {ms} coat, on a sack.'; stir(e, 30, 'hall'); return 'He is stronger than he looks, and he bites.'; }),
    ],
  },

  // ------------------------------------------------------------ the bank
  pram: {
    title: 'A pram',
    cast: (e) => { if (e.n.mode !== 'open' || !room(e, 'hall')) return undefined; const f = enters(e, 'cust', 'the woman with the pram', 'hall', 'f', { brave: 9 }); hold(e, f); return { f: f.id, m: near(e, f).id }; },
    text: () => 'There is a woman half in and half out of the front door with a pram. One wheel has caught. The baby has looked at all of you in turn, and has made up its mind, and has begun to scream.',
    opts: (e) => {
      const f = F(e), m = M(e);
      return [
        just('go', 'Let her go. Hold the door for her.', () => { f.st = 'fled'; e.n.tally.kind++; did(m, 'kind'); stir(e, -14); if (e.rng.chance(0.5)) later(e, 'call', 50); return '{M} {lifts|lift} the wheel over the step. She says thank you before she can stop herself.'; }, 'She may walk home, or she may find a policeman.'),
        by(e, 'hold', 'Pick it up.', undefined, 'presence', 0.55, (ok) => { m.stuck = 20; if (ok) { stir(e, -26); did(m, 'kind'); e.n.tally.kind++; if (!f.face) { f.face = 1; e.n.tally.faces++; } return 'It stops. It gets hold of the brim of {ms} hat, and the whole bank watches {him} try to get it back.'; } stir(e, 18); return 'It does not like {m}. It is not the only one, but it says so.'; }, { who: trait(m, 'familyman') ? m : top(e, undefined, 'presence') }),
        just('shut', 'In. Shut the door.', () => { stir(e, 24); return 'She comes in. It goes on. People are looking at you now as if you had done something wrong.'.replace('as if you had done something wrong', 'with a different sort of face'); }),
      ];
    },
  },
  customer_walks_in: {
    title: 'A customer',
    cast: (e) => { if (e.n.mode !== 'open' || !room(e, 'hall')) return undefined; const f = enters(e, 'cust', 'the man with the racing page', 'hall', 'm', { brave: 7 }); return { f: f.id, m: near(e, f).id }; },
    text: () => 'A man has walked in reading the racing page. He has walked round two people on the floor, still reading, and he is standing at the counter with a paying-in book. He has not looked up.',
    opts: (e) => {
      const f = F(e);
      return [
        by(e, 'serve', 'Serve him.', 'talker', 'presence', 0.66, (ok, m) => { if (ok) { extra(e, m, 0.02); f.st = 'off'; stir(e, -18); did(m, 'talk'); return '{M} {counts|count} his money, and {stamps|stamp} his book, and {wishes|wish} him luck with the third race. He goes out, still reading. Somebody on the floor is shaking, and it is not with fear.'; } hold(e, f); stir(e, 10); return 'He looks up when {m} {asks|ask} him for his name. "Oh," he says, and lies down.'; }),
        just('down', '"Join the others."', () => { hold(e, f); return 'He says, "Is this for the insurance?" and lies down where there is room.'; }, 'One more to mind.'),
      ];
    },
  },
  guard_known: {
    title: 'He knows you',
    cast: (e) => { const f = some(e, 'guard', ['held', 'calm', 'tied']), m = other(e); return f && m && e.n.mode === 'open' ? { f: f.id, m: m.id } : undefined; },
    text: (e) => fmt(e, 'The guard has turned his head on the marble and is looking at {ms} shoes, and then higher up. "I know that voice," he says. "You are Teresa\'s boy. You carried the banner at Saint Rocco\'s."'.replace("Teresa's boy", M(e).sex === 'f' ? "Teresa's girl" : "Teresa's boy")),
    opts: (e) => {
      const f = F(e), m = M(e), c = cash(e, 120);
      return [
        by(e, 'no', '"Wrong parish, old man."', 'talker', 'presence', 0.44, (ok) => { if (ok) return 'He thinks about it. Perhaps it was the brother, he says.'; e.n.had.named = m.id; e.n.tally.faces += 2; return '"No," he says. "I never forget a banner." He says {ms} name, the whole of it, out loud, to the floor.'; }, { who: m }),
        { key: 'pay', label: `Put something in his pocket. (${usd(c)})`, cost: c, who: top(e, 'fixer', 'presence'), run: () => { pay(e, c); e.n.tally.kind++; f.st = 'bought'; return 'He feels it go in. He does not say anything for some time. "I was thinking of somebody else," he says.'; } },
        just('hit', 'Make him forget.', () => { hurtFolk(e, f, m); f.st = 'tied'; stir(e, 12); if (e.rng.chance(0.5)) { e.n.had.named = m.id; } m.calm = Math.max(0, m.calm - 20); did(m, 'cruel'); return '{M} {does|do} it, because it has to be {him}. The old man holds up one hand while it is happening. He used to give out the oranges.'; }, 'He may not forget.'),
      ];
    },
  },
  deaf: {
    title: 'He will not lie down',
    cast: (e) => { if (e.n.mode !== 'open' || !room(e, 'hall')) return undefined; const f = enters(e, 'cust', 'the old man in the scarf', 'hall', 'm', { brave: 12, tough: 5 }); return { f: f.id, m: near(e, f).id }; },
    text: () => 'There is one old man still standing in the middle of the floor. He has been told three times, louder each time. "What?" he says. He puts a hand behind his ear. "What do you want?"',
    opts: (e) => {
      const f = F(e), m = top(e, undefined, 'presence');
      return [
        { key: 'write', label: 'Write it down for him.', who: m, run: () => { m.stuck = 10; hold(e, f); e.n.tally.kind++; stir(e, -20); return '{M} {writes|write} THIS IS A ROBBERY PLEASE SIT DOWN on the back of a deposit slip. He finds his glasses. He reads it. "Well, why did you not say so?" he says, and sits.'; } },
        just('push', 'Put him down.', () => { hurtFolk(e, f); f.st = 'held'; stir(e, 20); return 'He goes down hard. There is a sound from the rest of them like a wind getting up.'; }),
        just('leave', 'Leave him be. He is doing no harm.', () => { hold(e, f); stir(e, -4); return 'He stands there through all of it, turning his head from one to another, like a man at a tennis match.'; }),
      ];
    },
  },
  pipe: {
    title: 'Water',
    cast: (e) => { const m = one(e); return e.n.t < 3 * 3600 && inside(e).length ? { m: m.id } : undefined; },
    text: (e) => fmt(e, 'Somebody has put a chisel through a pipe. It is a small hole, and it has the whole reservoir behind it. {M} {has|have} {his} thumb on it. There is an inch of water on the floor already, and it is going under the door, to the street.'),
    opts: (e) => {
      const m = M(e);
      return [
        by(e, 'main', 'Find the main. It will be in the cellar.', 'mechanic', 'cunning', 0.62, (ok, q) => { q.stuck = 150; if (ok) { steady(e, 5); return '{M} {finds|find} the wheel behind a coal heap, and {leans|lean} on it, and it goes down to a drip.'; } stir(e, 18); later(e, 'beat', 200); return '{M} {turns|turn} the wrong wheel, and the lights go in the shop next door but one.'; }),
        just('coat', 'Give me your coat. Now hold that there. No, you hold it.', () => { m.stuck = 900; return '{M} {sits|sit} with {his} back against the wall and a wet coat behind {him}. {He} will be there a quarter of an hour.'; }, 'It takes a man out of the work.'),
        just('run', 'Let it run. We will be gone before it gets anywhere.', () => { e.n.due.push({ k: 'beat', at: e.n.t + e.rng.int(5, 9) * 60 }); e.n.had.water = 1; return 'It finds the gutter. It shines all the way to the corner.'; }),
      ];
    },
  },
  dust: {
    title: 'A cough',
    cast: (e) => { const m = other(e); return m ? { m: m.id } : undefined; },
    text: (e) => fmt(e, 'The brick dust has got on {ms} chest. {He} {has|have} {his} face in {his} hat, and {his} shoulders are going, and each one is louder than the last. The agency man is due at the front in a few minutes.'),
    opts: (e) => {
      const m = M(e);
      return [
        just('water', 'Water. And sit him by the hole, in the air.', () => { m.stuck = 200; did(m, 'spared'); return '{He} {drinks|drink} out of a paint tin. It takes three or four minutes to go down.'; }),
        just('car', 'He goes home. Now, by the alley.', () => { m.v = 0; drop(m); send(e, m, { r: e.n.car.r, x: e.n.car.x, y: e.n.car.y }, { k: 'load', left: 0, of: 0 }); m.post = 'wheel'; did(m, 'spared'); return '{He} {goes|go} with {his} hat still over {his} face. You can hear {him} as far as the corner.'; }, 'One man fewer.'),
        by(e, 'swallow', 'Swallow it.', undefined, 'nerve', 0.5, (ok) => { if (ok) return '{He} {swallows|swallow} it. {His} eyes run down {his} face in two clean lines.'; stir(e, 34, m.r); return 'It comes out all at once, like a dropped tray.'; }, { who: m }),
      ];
    },
  },
  love_letters: {
    title: 'What people keep',
    cast: (e) => { const m = inside(e).find((q) => q.r === 'vault'); return m && unitsIn(e, 'v2') < 5 ? { m: m.id } : undefined; },
    text: (e) => fmt(e, '{M} {has|have} opened a box with no money in it. There are forty letters in a ribbon, and a photograph. You know the man in the photograph. Everybody does. He sits on the bench in the county court, and he is not with his wife.'),
    opts: (e) => [
      just('take', 'Put those in my pocket.', () => { e.n.had.letters = 1; return 'They weigh nothing. They smell of violets, very faintly, and of the vault.'; }, 'A judge would give a good deal to have them back.'),
      just('leave', 'Put them back. Tie the ribbon.', () => { e.n.tally.kind++; steady(e, 6); return '{M} {ties|tie} it the way it was. Nobody makes a joke.'; }),
    ],
  },
  street_shakes: {
    title: 'The elevated',
    cast: (e) => (inside(e).length ? {} : undefined),
    text: (e) => (e.year < 1956 ? 'The late train has gone over. For twenty seconds the whole block shook, and the bricks walked about in their holes. You could have fired a cannon. There is another one in nineteen minutes, and then no more until five.' : 'There is a night crew digging up the avenue. For twenty seconds at a time nobody could hear a cannon. Then they stop, and light cigarettes, and you can hear them strike the match.'),
    opts: (e) => {
      const b = e.p.fixes.find((f) => f.id === 'v2');
      return [
        just('use', 'Do nothing loud until the next one. Then do all of it.', () => { for (const m of inside(e)) m.stuck = Math.max(m.stuck ?? 0, 150); stir(e, -40); if (b) { fixNow(e, 'v2').open = 1; e.n.had.found_v2 = 1; } return 'You wait with the bars set, like men waiting for a starter\'s gun. When it comes, eleven boxes go in twenty seconds, and nobody hears a thing.'; }, 'A few minutes of waiting, for a great deal of noise.'),
        just('on', 'We have not got nineteen minutes. Go on as we are.', () => ''),
      ];
    },
  },
  manager_shakes: {
    title: 'His hands',
    cast: (e) => { const f = some(e, 'boss', ['calm', 'busy', 'held', 'bought']); return f && e.n.mode === 'guise' ? { f: f.id, m: near(e, f).id } : undefined; },
    text: (e) => fmt(e, `{F} has dropped the keys for the third time. There is a mark on the lock plate from every morning for ${e.rng.int(9, 22)} years, and {fhe} cannot find the hole. {Fhe} has begun to say {fhis} wife's name.`),
    opts: (e) => {
      const f = F(e);
      return [
        by(e, 'soft', '"She is having her breakfast. You will be home for lunch. Give me the keys."', 'talker', 'presence', 0.72, (ok, m) => { if (ok) { stir(e, -10); did(m, 'talk'); e.n.tally.kind++; return '{F} gives {m} the keys, and sits, and tells {him} which one.'; } stir(e, 18); return '{F} says you are lying. {Fhe} says it louder than you would like.'; }),
        just('hard', '"Then she will wonder what is keeping you."', () => { did(lead(e), 'cruel'); stir(e, 6); e.n.had.wife = 1; return 'The key goes in. {F} does not look at any of you after that, and will not, in any room, for the rest of {fhis} life.'; }, 'It works.'),
      ];
    },
  },
  manager_prays: {
    title: 'He wants to hear her',
    cast: (e) => { const f = some(e, 'boss', ['calm', 'busy', 'held', 'bought']); return f && e.n.mode === 'guise' ? { f: f.id, m: near(e, f).id } : undefined; },
    text: (e) => fmt(e, '{F} has stopped in the middle of the floor. {Fhe} will do whatever you like, {fhe} says. But {fhe} wants to hear her voice. One word. There is a telephone in {fhis} office.'),
    opts: (e) => {
      const f = F(e), m = M(e);
      return [
        { key: 'let', label: 'Ring the house. One word each.', hint: 'It takes a minute, and there is an operator on the line.', who: m, p: 0.86, run: (ok) => { m.stuck = 60; e.n.tally.kind++; if (ok) { stir(e, -24); f.st = 'busy'; f.until = 1e9; did(m, 'kind'); return '"Walter," says the telephone. "The man here has made eggs." {F} puts it down very carefully, and after that {fhe} does it all with {fhis} eyes open.'; } later(e, 'call', 120); return 'She says one word, and it is not his name. It is the name of the street.'; } },
        by(e, 'after', '"When we are out. You have my word, and it is worth something."', 'talker', 'presence', 0.6, (ok) => { if (ok) return '{F} looks at you for a time. It seems to be worth something.'; stir(e, 22); return '{F} says a man who does this has no word.'; }),
        just('no', '"Open the door."', () => { stir(e, 10); did(lead(e), 'cruel'); return '{F} opens the door.'; }),
      ];
    },
  },
  early_clerk: {
    title: 'Early',
    cast: (e) => { if (e.n.mode !== 'guise') return undefined; const f = enters(e, 'clerk', 'the junior clerk', 'street', 'm', { brave: 7 }); return { f: f.id }; },
    text: () => 'Twenty minutes early, with an umbrella and a clean collar, and wanting to be seen to be early. The junior clerk is looking in through the glass, and smiling, and tapping.',
    opts: (e) => {
      const f = F(e);
      return [
        by(e, 'send', '"Send him for coffee. You always send him for coffee."', 'gun', 'presence', 0.64, (ok) => { f.st = ok ? 'off' : 'fled'; if (ok) return 'The manager opens the door four inches and sends him for coffee. For six, he says. The boy counts the hats and goes.'; later(e, 'call', 50); return 'He has never been sent for coffee in his life. He goes. He goes the wrong way.'; }),
        just('in', 'Let him in. Take his umbrella.', () => { f.r = 'hall'; f.x = roomOf(e, 'hall').x + 33; f.y = 72; tie(e, f); return 'He gives you the umbrella and says good morning, sir. Then he sits where he is put, with his hands on his knees.'; }, 'One more to mind.'),
      ];
    },
  },
  note: {
    title: 'The note',
    cast: (e) => { const f = some(e, 'clerk', ['calm', 'busy']); return f && e.n.mode === 'guise' ? { f: f.id, m: lead(e).id } : undefined; },
    text: () => 'The drawer has gone in with the note in it. The girl has read it, and turned it over, and read it again. "I am sorry," says the loudspeaker. "Is this a withdrawal?"',
    opts: (e) => {
      const f = F(e), m = M(e);
      return [
        by(e, 'smile', 'Smile. "Yes, dear. All of it. Like a good girl."', 'talker', 'presence', 0.66, (ok) => { if (ok) { stir(e, -16); did(m, 'talk'); return 'She smiles back. She cannot help it. The drawer comes out so full that it will not shut.'; } stir(e, 26); f.st = 'alarmed'; later(e, 'call', 20); return 'She has gone quite white, and her foot has moved under the desk.'; }, { who: m }),
        by(e, 'show', 'Open the handbag and let her see.', 'gun', 'nerve', 0.72, (ok) => { seen(e, f); if (ok) return 'She looks into the handbag for some time. She begins to put money in the drawer in the wrong order.'; later(e, 'call', 8); stir(e, 20); return 'She drops out of sight behind the glass, and the drawer stays where it is.'; }, { who: m }),
        just('go', '"My mistake, dear." Drive on.', () => { leave(e, false); return 'You go round the building and out on to the avenue at fifteen miles an hour.'; }),
      ];
    },
  },
  car_behind: {
    title: 'The car behind',
    cast: (e) => (e.n.mode === 'guise' ? {} : undefined),
    text: () => 'There is a man behind you in a green sedan. He has a cheque to pay in and a lunch to go to, and he has put his hand on the horn and left it there.',
    opts: (e) => [
      by(e, 'wave', 'Wave to him in the mirror. "These girls today!"', 'talker', 'presence', 0.7, (ok) => { if (ok) { stir(e, -8); return 'He takes his hand off the horn. He waves back. He has nice manners, once you get to them.'; } e.n.tally.faces += 2; stir(e, 14); return 'He has got out of his car. He is coming up along the side of yours to discuss it.'; }),
      just('wait', 'Let him blow.', () => { stir(e, 16); return 'It goes on. The guard inside has turned round to see what it is.'; }),
    ],
  },
  camera: {
    title: 'A grey box on the wall',
    cast: (e) => (e.year >= 1962 && inside(e).length ? { m: one(e).id } : undefined),
    text: () => 'There is a grey box up in the corner with a glass eye in it, and a small red light. It is turning its head, slowly, from the door to the counter and back again.',
    opts: (e) => [
      by(e, 'coat', 'Hang your hat on it.', undefined, 'cunning', 0.72, (ok) => { if (ok) { e.n.tally.faces = Math.max(0, e.n.tally.faces - 1); return '{M} {hangs|hang} {his} hat on it. It goes on turning, with the hat on, like a man at a window.'; } e.n.tally.faces++; return '{M} {cannot|cannot} reach, and {jumps|jump}, and {jumps|jump} again. It is an excellent likeness.'.replace('{cannot|cannot}', 'cannot'); }),
      just('down', 'Heads down. Do not look at it.', () => { e.n.tally.faces++; return 'Everybody looks at the floor. Everybody has looked at it once already.'; }),
    ],
  },

  // ------------------------------------------------------------ the payroll
  whistle: {
    title: 'The whistle',
    cast: (e) => (inside(e).length ? {} : undefined),
    text: () => 'The works whistle has gone. Nobody told you they had moved the tea break. In about half a minute there will be two hundred men on that floor with nothing to do but look round.',
    opts: (e) => [
      by(e, 'walk', 'Jackets off. Pick up a box. You work here.', undefined, 'cunning', 0.6, (ok) => { if (ok) { stir(e, -12); return 'You go through the middle of them with the wages of every man there in tea chests, and one of them holds the door.'; } stir(e, 30); e.n.tally.faces += 2; return 'A man asks {m} what shop {he} {is|are} in, and there is no good answer to that.'; }),
      by(e, 'lock', 'Lock the corridor and stay here till they go back.', 'mechanic', 'nerve', 0.72, (ok) => { for (const m of inside(e)) m.stuck = Math.max(m.stuck ?? 0, 60); if (ok) return 'Somebody tries the handle, and says it is always the same with this place. The whistle goes again.'; stir(e, 24); return 'Somebody tries the handle, and tries it again, and goes to fetch somebody.'; }, { hint: 'Ten minutes of tea, and you in here with the paymaster.' }),
      just('go', 'Out by the lane. This second.', () => { leave(e, false); return 'You are through the bay before the first of them has found his cup.'; }),
    ],
  },
  known_face: {
    title: 'Somebody you know',
    cast: (e) => { const f = some(e, 'hand', ['calm', 'held', 'busy']), m = other(e); return f && m ? { f: f.id, m: m.id } : undefined; },
    text: (e) => fmt(e, 'One of the hands is staring at {m} over a handcart. He shares a landing with {ms} aunt. He was at the christening. He opens his mouth, and thinks, and does not shut it.'),
    opts: (e) => {
      const f = F(e), m = M(e), c = cash(e, 40);
      return [
        by(e, 'wink', 'Wink at him.', undefined, 'presence', 0.62, (ok) => { if (ok) { f.st = 'bought'; e.n.tally.kind++; return 'He shuts his mouth. He turns the handcart round, and goes and finds something to do at the other end of the building. It is not his payroll until Friday.'; } e.n.had.named = m.id; e.n.tally.faces += 2; return 'He says {ms} name. He says it quite happily, before he has seen the gun.'; }, { who: m }),
        { key: 'pay', label: `"You are paid up till Christmas. Go home." (${usd(c)})`, cost: c, run: () => { pay(e, c); f.st = 'bought'; return 'He goes home. He tells his wife he has a headache, and gives her the money, and she asks no questions of either.'; } },
        by(e, 'hold', 'Put him with the rest, face down.', 'muscle', undefined, 0.8, (ok) => { if (ok) { tie(e, f); if (e.rng.chance(0.4)) e.n.had.named = m.id; return 'He lies down. He has not said anything. He is looking at {m} from the floor, sideways, and thinking about it.'; } bolt(e, f); return 'He runs, shouting, and what he is shouting is a name.'; }),
      ];
    },
  },
  short_count: {
    title: 'It is short',
    cast: (e) => { const f = some(e, 'boss', ['held', 'tied', 'calm', 'busy']); return f && crewIn(e, f.r).length ? { f: f.id, m: near(e, f).id } : undefined; },
    text: (e) => fmt(e, '"That is all of it," says {f}. "Half of them were paid on Wednesday, because of the holiday." It is a good clear voice, and {fhe} has not blinked once. There ought to be twice this.'),
    opts: (e) => {
      const lie = (e.n.had.liar ??= e.rng.chance(0.6) ? 1 : 2) === 1;
      return [
        { key: 'look', label: 'Look under the table. And behind that calendar.', hint: 'It costs half a minute.', who: M(e), run: () => { const m = M(e); m.stuck = 30; if (lie) { extra(e, m, 0.12); steady(e, 6); return 'Behind the calendar there is a hole in the plaster, and in the hole there is a biscuit tin. {F} says {fhe} had forgotten about that.'; } return 'There is nothing under the table but a mousetrap. {F} says {fhe} told you.'; } },
        by(e, 'ask', '"Say that again, and look at me while you say it."', 'gun', 'presence', 0.6, (ok, m) => { if (!lie) return '{Fhe} says it again, and looks at {m}. It is only the truth.'; if (ok) { extra(e, m, 0.12); return '{Fhe} starts to say it again. {Fhe} gets as far as Wednesday. Then {fhe} points at the calendar.'; } return '{Fhe} says it again, word for word. You will read in Friday\'s paper about the biscuit tin.'; }),
        just('believe', 'Believe him. Take what there is.', () => ''),
      ];
    },
  },
  foreman: {
    title: 'The foreman',
    cast: (e) => { const r = e.p.rooms.some((q) => q.id === 'corr') ? 'corr' : undefined; if (!r) return undefined; const f = enters(e, 'hand', 'the foreman', r, 'm', { tough: 14, brave: 11 }); return { f: f.id, m: near(e, f).id }; },
    text: () => 'The door is filled by a man with a sheet of paper in his fist. He has come about the overtime. He is about six feet four, and he has been working himself up to this since breakfast.',
    opts: (e) => {
      const f = F(e);
      return [
        by(e, 'hear', '"Sit down. Tell me about the overtime."', 'talker', 'presence', 0.6, (ok, m) => { if (ok) { hold(e, f); stir(e, -14); did(m, 'talk'); e.n.tally.kind++; return 'He sits down and tells {m} about it. He has a very good case. He has got as far as February when he notices the paymaster on the floor.'; } bolt(e, f); stir(e, 16); return 'He looks at the floor, and at the bags, and puts the paper in his pocket, and hits the nearest thing to him, which is the door.'; }),
        by(e, 'gun', '"Whatever it is, it can wait."', 'gun', 'nerve', 0.62, (ok, m) => { if (ok) { hold(e, f); return 'He looks at the gun as he would at a spanner of the wrong size. He gets down, a piece at a time.'; } hit(e, m); f.st = 'held'; stir(e, 18); return 'He walks straight through the gun, and {m}, and part of a filing cabinet. It takes three of you.'; }),
      ];
    },
  },
  whose_bird: {
    title: 'A queue',
    cast: (e) => (e.n.mode === 'guise' && inside(e).length ? { m: one(e).id } : undefined),
    text: (e) => fmt(e, 'Word has gone round that the turkeys have come. There is a line of men from the floor to the yard, with their caps in their hands. The one at the front wants to know if they are given out by the alphabet or by how long you have been here.'),
    opts: (e) => [
      by(e, 'give', 'Give them the six on top. Slowly. Shake every hand.', 'talker', 'presence', 0.7, (ok, m) => { m.stuck = 40; if (ok) { stir(e, -26); did(m, 'talk'); e.n.tally.kind++; return '{M} {gives|give} away six turkeys to six men, with a word for each of them. The seventh is told they are bringing the big ones round at five. Everybody is delighted with {him}.'; } stir(e, 16); return 'The seventh man says his has straw in it. Then he says it is all straw.'; }),
      by(e, 'list', '"By the alphabet. Has anybody got the list? Then somebody had better fetch it."', undefined, 'cunning', 0.62, (ok) => { if (ok) { stir(e, -14); return 'Four of them go to look for a list. It will take them until New Year.'; } stir(e, 18); return 'One of them has the list. He has had it since Tuesday.'; }),
    ],
  },
  paymaster_drink: {
    title: 'A drop of something',
    cast: (e) => { const f = some(e, 'boss', ['calm', 'busy']); return f && e.n.mode === 'guise' && crewIn(e, f.r).length ? { f: f.id, m: near(e, f).id } : undefined; },
    text: () => 'The paymaster has a bottle in the bottom drawer, and it is that time of year. He is setting out the glasses among the pay packets. "You will not say no," he says. "You people work harder than any of us."',
    opts: (e) => {
      const f = F(e);
      return [
        just('drink', '"To absent friends."', () => { for (const m of crewIn(e, f.r)) m.stuck = 70; f.st = 'busy'; f.until = e.n.t + 500; stir(e, -40); e.n.tally.faces++; return 'You drink to absent friends. Then to the King of somewhere. He shows you all a photograph of his boys. It is going to be a hard thing to do, now.'; }, 'It takes a minute, and he will know your face.'),
        by(e, 'no', '"I drive, sir. But he will."', 'talker', undefined, 0.74, (ok) => { if (ok) { f.st = 'busy'; f.until = e.n.t + 300; stir(e, -14); return 'One man drinks, and the others get on with it behind his back.'; } stir(e, 12); return 'He is a little hurt. He puts the bottle away and looks about him, soberly.'; }),
        just('now', 'Thank him. Then show him the gun.', () => { loud(e); hold(e, f); e.n.tally.kind--; return 'He looks at it, with the bottle in his hand. "But I poured you one," he says.'; }, 'Guns out.'),
      ];
    },
  },

  // ------------------------------------------------------------ the depot
  our_man_shakes: {
    title: 'Our man',
    cast: (e) => { const f = some(e, 'guard', ['bought']); return f ? { f: f.id, m: near(e, f).id } : undefined; },
    text: () => 'Our guard is standing by the door he left open, wringing his cap. "They will ask me," he says. "They will sit me down and ask me, and I am no good at it. My ears go red."',
    opts: (e) => {
      const f = F(e), c = cash(e, 100);
      return [
        by(e, 'hit', '"Then we had better give you something to show them. Shut your eyes."', 'muscle', undefined, 0.85, (ok, m) => { e.n.tally.kind++; did(m, 'kind'); f.st = 'tied'; if (ok) { e.n.had.covered = 1; return 'One, on the cheekbone, clean. He sits down and feels it with great relief. "That is lovely," he says. "That will be blue by morning."'; } e.n.tally.hurt++; return '{M} {hits|hit} him harder than {he} meant to. He has gone to sleep. It will certainly look well.'; }),
        { key: 'pay', label: `"Think of it as red with exercise." (${usd(c)})`, cost: c, run: () => { pay(e, c); return 'He puts it inside his boot. He says he will say he has a rash.'; } },
        just('no', '"Then do not let them ask you. Get lost for a week."', () => { f.st = 'off'; e.n.had.inside_man = 1; return 'He goes, down the side hall, in his uniform, with his lunch. It is as good as signing his name.'; }),
      ];
    },
  },
  dispatcher: {
    title: 'The quarter past',
    cast: (e) => { const f = some(e, 'guard', ['held', 'tied']); return f && !fixNow(e, 'phone').off ? { f: f.id, m: near(e, f).id } : undefined; },
    text: (e) => (e.year < 1948 ? 'The telephone on the guard room wall is ringing. Head office rings every depot at a quarter past, and somebody has to say all is well, and the number of the day.' : 'The radio on the shelf has cleared its throat. "Depot Four, quarter-past check. Depot Four." Somebody has to say all is well, and the number of the day.'),
    opts: (e) => {
      const f = F(e), ours = some(e, 'guard', ['bought']);
      return [
        ...(ours ? [{ key: 'ours', label: 'Our man does it. He has a voice they know.', p: 0.82, run: (ok: boolean) => { if (ok) return '"All well. Seventy-one," he says, and it comes out in one piece. He has to sit down afterwards.'; callLaw(e, 'wire', false); return '"All well. Seventy-one," he says. It was seventy-one yesterday.'; } } as TOpt] : []),
        by(e, 'him', `Hold it to the sergeant's mouth.`, 'gun', 'presence', 0.6, (ok) => { if (ok) return '"All well," says {f}, looking at {m}. "Seventy-four."'; callLaw(e, 'wire', e.rng.chance(0.4)); return '"All well," says {f}. "Nineteen." There is a very short silence at the other end, and a click.'; }),
        just('ring', 'Let it go. They will think he is in the lavatory.', () => { callLaw(e, 'phone', true, -120); return 'It stops after a minute. They will ring again, and then they will not ring, they will come. There is a little time in it.'; }),
      ];
    },
  },
  early_truck: {
    title: 'Headlights',
    cast: (e) => (inside(e).length ? { m: (e.n.men.find((m) => m.post === 'watch') ?? lead(e)).id } : undefined),
    text: () => 'There are headlights on the steel shutter, and a horn: two short. A truck has come home early. There are two more of them in it, and whatever they picked up at the cinemas.',
    opts: (e) => [
      by(e, 'open', 'Run the shutter up. Welcome them in.', 'gun', 'nerve', 0.52, (ok, m) => { if (ok) { extra(e, m, 0.18); for (let i = 0; i < 2; i++) { const g = enters(e, 'guard', i ? 'the driver' : 'the second driver', 'bay', 'm', {}); tie(e, g); } stir(e, 10); return 'They drive in, talking, and stop talking. It is another whole truck, and somebody has left the doors on the latch.'; } shot(e, 'bay'); shot(e, 'bay'); hit(e, m); later(e, 'call', 10); return 'The driver sees it as the shutter goes up. He puts her in reverse with his foot flat and his friend firing out of the side.'; }, { hint: 'Two more guns. One more truck.' }),
      by(e, 'wait', 'Not a sound. Let them think it has stuck again.', undefined, undefined, 0.5, (ok) => { for (const m of inside(e)) m.stuck = Math.max(m.stuck ?? 0, 30); if (ok) { later(e, 'call', 260); return 'They blow twice more. One of them gets out and kicks it. They go to find a telephone, not hurrying, and that is four minutes.'; } later(e, 'call', 20); return 'One of them gets down, and puts his ear to the steel, and steps back.'; }, { who: lead(e) }),
      just('go', 'Out by the side. Now, while they are looking at the shutter.', () => { leave(e, false); return `You go past the end of their truck ${armful(e)}. The driver is lighting a cigarette. He nods.`; }),
    ],
  },
  keys_two: {
    title: 'Two keys',
    cast: (e) => { const f = some(e, ['guard', 'car'], ['held', 'tied']); return f ? { f: f.id, m: near(e, f).id } : undefined; },
    text: (e) => fmt(e, 'It takes two keys. There is one on {fhis} belt, and it goes in, and turns half way. "The other one is not here," says {f}. "That is the whole idea of it."'),
    opts: (e) => {
      const f = F(e), t = e.p.doors.find((d) => d.id === 'cgate')?.id ?? 'bag';
      const open = () => { const d = e.n.doors[t] ?? (e.n.doors[t] = {}); if (e.p.doors.some((q) => q.id === t)) { d.open = 1; d.lock = 0; } else fixNow(e, t).open = 1; };
      return [
        by(e, 'boot', 'Take his boots off.', undefined, 'cunning', 0.6, (ok, m) => { m.stuck = 15; if (ok) { open(); return 'Left boot, under the sole, in a slot cut for it. "Eleven years," says {f}. "Nobody ever looked in the boot."'; } return 'There is a hole in his sock. There is nothing else.'; }),
        by(e, 'saw', 'The bar, then. Lean on it.', 'muscle', 'nerve', 0.74, (ok, m) => { m.stuck = 40; stir(e, 14); if (ok) { open(); return 'It bends, and goes on bending, and then something inside it that cost a great deal of money breaks.'; } return 'It bends, and stays bent, and shut.'; }),
        just('leave', 'Take what is outside it.', () => ''),
      ];
    },
  },
  inside_man_fires: {
    title: 'The one in the back',
    cast: (e) => (e.n.had.stopped && inside(e).length ? { m: one(e).id } : undefined),
    text: () => 'There is a slot in the side of the truck the size of a letter box, and the end of a rifle has come out of it. The man in the back has been told to stay in the back. He is going to do what he has been told.',
    opts: (e) => {
      const t = top(e, 'talker', 'presence');
      return [
        { key: 'talk', label: '"Son. How much of it is yours? Any of it?"', who: t, p: chanceOf(e, t), run: (ok) => { if (ok) { fixNow(e, 'bag').open = 1; did(t, 'talk'); e.n.tally.kind++; return 'You can hear him thinking. The rifle goes back in. After a while there is a bolt, and a pale boy with a big moustache, holding the door for you.'; } shot(e); if (e.rng.chance(0.5)) hit(e, M(e)); return 'He answers through the slot.'; } },
        by(e, 'cap', 'Get up on the roof and put a coat over it.', undefined, 'nerve', 0.62, (ok, m) => { if (ok) { fixNow(e, 'bag').lock = 1; return '{M} {lies|lie} along the roof with {his} coat hanging down over the slot. The man inside fires through it twice and then begins to cough. He opens the door himself.'; } hit(e, m); return '{M} {gets|get} a foot on the wheel, and the rifle finds it.'; }),
        just('go', 'Leave it. He wants to be a hero.', () => { e.n.had.missed = 1; leave(e, false); return 'You leave him in there with all of it. He will get a watch from the company, with his name spelt wrong.'; }),
      ];
    },
  },
});
const chanceOf = (e: Env, m: ReturnType<typeof lead>) => Math.max(0.05, Math.min(0.95, 0.5 + ((m.sk.presence ?? 9) - 9) * 0.025 + [-0.12, 0.08, 0.16, 0.24][m.lv.talker ?? 0]));
const seen = (e: Env, f: ReturnType<typeof F>) => { if (!f.face) { f.face = 1; e.n.tally.faces++; } };
export { knows, once, sendFolk, setTo, shake };
