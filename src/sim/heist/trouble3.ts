// The rest of the trouble that belongs somewhere: the airfield, the street, the mail train, the track and the widow's house.
import type { Env } from './env';
import type { Folk } from './types';
import { crewIn, fixOf, inside, lead, roomOf } from './env';
import { bolt, callLaw, did, fixNow, halt, hit, hold, hurtFolk, later, leave, loud, openDoor, seenBy, shake, shot, steady, stir, tie, unitsIn } from './deeds';
import { fmt } from './lines';
import { add, by, cash, enters, extra, F, just, M, near, pay, some, top, usd } from './trouble';

const other = (e: Env) => { const c = inside(e).filter((m) => !m.you && m.hurt < 2 && m.post !== 'watch'); return c.length ? e.rng.pick(c) : undefined; };
const one = (e: Env) => other(e) ?? lead(e);
/** The man who had it, after it has been had off him. */
const mark = (e: Env) => e.n.folk.find((f) => f.k === 'mark' && f.from === undefined && f.st !== 'off' && f.st !== 'dead');
const holder = (e: Env) => e.n.men.find((m) => m.v > 0 && (m.st === 'in' || m.st === 'car')) ?? e.n.men.find((m) => m.st === 'in') ?? lead(e);
/** The case is on the wrong side of the glass, and he is out on the pavement. */
const fareTake = (e: Env, f: Folk) => { const id = f.has; if (id) { e.n.car.v += fixOf(e, id)!.goods!.each * (fixNow(e, id).u ?? 0); fixNow(e, id).u = 0; f.has = undefined; } f.st = 'fled'; seenBy(e, f); leave(e, false); };
/** What it has done to the moment, in hundredths: see moment() in kerb.ts. */
const edge = (e: Env, d: number) => { e.n.had.edge = (e.n.had.edge ?? 0) + d; };
const lose = (e: Env, share: number) => { const m = holder(e); m.v = Math.round(m.v * (1 - share)); e.n.car.v = Math.round(e.n.car.v * (1 - share)); };

add({
  // ------------------------------------------------------------ the airfield
  late_flight: {
    title: 'A late flight',
    cast: (e) => (inside(e).length ? {} : undefined),
    text: () => 'There are lights coming down out of the cloud that are not on anybody\'s list. The night flight was put back for weather, and here it is. In ten minutes there will be a dozen men and four carts coming through that door.',
    opts: (e) => [
      by(e, 'meet', 'Back our truck up to the aeroplane. Somebody has to.', 'talker', 'presence', 0.5, (ok, m) => { m.stuck = 60; if (ok) { extra(e, m, 0.16); did(m, 'talk'); stir(e, 10); return 'They hand it down to {m}, box by box, and {he} {signs|sign} for every one of them, and they thank {him} for being prompt.'; } stir(e, 40); e.n.tally.faces += 2; return 'The loadmaster has met the man who usually signs. He says so, over the noise, several times.'; }, { hint: 'They will hand us the cargo themselves, if they believe it.' }),
      just('fast', 'Ten minutes, then. Work.', () => { later(e, 'call', 11 * 60); shake(e, 4); return 'You work. The engines come round on to the apron and stop, one after another.'; }),
      by(e, 'hide', 'Behind the crates until they have been and gone.', undefined, 'discretion', 0.66, (ok) => { for (const m of inside(e)) m.stuck = Math.max(m.stuck ?? 0, 240); if (ok) { stir(e, -10); return 'You sit in the dark among other people\'s furniture while a dozen men talk about baseball. They go. One of them has left his gloves.'; } stir(e, 50, 'shed'); return 'Somebody comes round the crates to make water, and finds {m} there already.'; }),
    ],
  },
  customs_man: {
    title: 'Customs',
    cast: (e) => { if (!inside(e).length) return undefined; const f = enters(e, 'guard', 'the customs man', e.p.rooms.some((r) => r.id === 'dock') ? 'dock' : 'office', 'm', { brave: 9, tough: 8 }); return { f: f.id, m: near(e, f).id }; },
    text: () => 'He has a peaked cap, a cold, and a pair of pliers with the government\'s eagle on them. Nothing leaves here without his little lead seal on it. He would like to see the manifest. He would like to see it in triplicate.',
    opts: (e) => {
      const f = F(e), c = cash(e, 60);
      return [
        by(e, 'paper', '"Which manifest? The one before the correction, or the one after?"', 'books', 'acumen', 0.52, (ok, m) => { if (ok) { did(m, 'talk'); f.st = 'busy'; f.until = e.n.t + 2400; stir(e, -12); return '{M} {gives|give} him eleven sheets of paper and {tells|tell} him which ones to ignore. He is still at it when you leave. He has put his seal on two of your boxes.'; } stir(e, 26); bolt(e, f); return 'He has been reading manifests since before {m} {was|were} born.'; }),
        { ...by(e, 'pay', `"They told me you were the man to see about the corrections." (${usd(c)})`, 'fixer', 'presence', 0.56, (ok) => { if (ok) { pay(e, c); f.st = 'bought'; return 'He counts it as he would count anything. Then he puts a seal on everything you have, and wishes you good night.'; } bolt(e, f); return 'He writes the amount in his notebook.'; }), cost: c },
        by(e, 'take', 'Into the cage with him, and turn the key.', 'muscle', 'nerve', 0.72, (ok) => { if (ok) { tie(e, f); return 'He sneezes, in there. He asks if he might have his handkerchief, and is given it.'; } bolt(e, f); stir(e, 20); return 'He is stronger than his cold.'; }),
      ];
    },
  },
  clerk_shakes: {
    title: 'Our man inside',
    cast: (e) => { if (!inside(e).length) return undefined; const r = e.p.t === 'rail' ? 'path' : 'dock'; const f = enters(e, 'clerk', 'our clerk', r, 'm', { brave: 5 }); f.st = 'bought'; return { f: f.id, m: near(e, f).id }; },
    text: () => 'The clerk who sold it to us was told to stay at home. He is here in his good overcoat, walking up and down. He wants to give the money back. He has it with him. He would like everybody to put everything where it was.',
    opts: (e) => {
      const f = F(e), l = lead(e);
      return [
        by(e, 'soft', '"What did you do it for? A girl? A horse? Then it is done. Go home to her."', 'talker', 'presence', 0.64, (ok, m) => { if (ok) { did(m, 'kind'); e.n.tally.kind++; f.st = 'off'; return 'It was his boy\'s eyes. An operation. He says it several times, and each time it sounds better to him. He goes home.'; } stir(e, 24); return 'He says it was a horse, and starts to cry in earnest.'; }),
        just('tie', '"Then you had better have been here all along. Give me your hands."', () => { tie(e, f); e.n.had.covered = 1; e.n.tally.kind++; return 'He sees it. He sits down by the wall and is tied up with parcel string, and is much calmer. By morning he will be a hero.'; }, 'It is better for him, and better for you.'),
        by(e, 'hard', 'Take the money back, then. And take him by the throat.', 'muscle', 'nerve', 0.7, (ok) => { did(l, 'cruel'); if (ok) { f.st = 'off'; e.n.spent = (e.n.spent ?? 0) - cash(e, 40); return 'He goes away without it. He will tell somebody, one day, when he is asked nicely.'; } bolt(e, f); return 'He gets loose, and leaves you the overcoat.'; }),
      ];
    },
  },
  clipboard: {
    title: 'A signature',
    cast: (e) => { const f = some(e, ['clerk', 'guard'], ['calm', 'busy']); return f && e.n.mode === 'guise' && inside(e).length ? { f: f.id, m: top(e, 'talker', 'presence').id } : undefined; },
    text: (e) => fmt(e, '{F} has a docket for you. Name, badge, and the number of the truck, and there is a pencil on a string. {Fhe} is watching the pencil.'),
    opts: (e) => {
      const f = F(e);
      return [
        by(e, 'sign', 'Sign it. Badly.', 'books', 'cunning', 0.68, (ok, m) => { if (ok) { stir(e, -20); did(m, 'talk'); f.st = 'busy'; f.until = e.n.t + 260; return '{M} {signs|sign} it like a man who has signed forty tonight. {F} blows on it, and tears off the pink copy, and gives it to {him}.'; } stir(e, 24); return '{F} looks at the badge number. It has a letter in it. They have not had letters since the spring.'; }),
        by(e, 'pencil', '"Last week it was the blue form. Has nobody told you? It is the blue form."', 'talker', 'presence', 0.5, (ok) => { if (ok) { f.st = 'busy'; f.until = e.n.t + 600; stir(e, -14); return '{F} did not know about the blue form. {Fhe} goes to look for one. There is no blue form.'; } stir(e, 20); return '"I designed the form," says {f}.'; }),
      ];
    },
  },
  forklift: {
    title: 'The forklift',
    cast: (e) => (inside(e).some((m) => m.r === 'shed') && unitsIn(e, 'cr1') > 0 ? { m: top(e, 'wheelman', 'nerve').id } : undefined),
    text: () => 'There is a forklift standing by the pillar with the key in it. It would do in one trip what is going to take you eight. Nobody will say whether he has ever driven one.',
    opts: (e) => [
      by(e, 'drive', '"How hard can it be?"', 'wheelman', 'nerve', 0.6, (ok, m) => { const u = unitsIn(e, 'cr1'), fx = fixOf(e, 'cr1')!; m.stuck = 40; if (ok) { fixNow(e, 'cr1').u = 0; e.n.car.v += fx.goods!.each * u; e.n.car.load += fx.goods!.bulk * u * 0.6; stir(e, 12); steady(e, 8); return '{M} {finds|find} the lever that goes up, and then the one that goes along. The whole pallet goes out over the dock and into the truck as sweetly as a tray of cakes.'; } stir(e, 46, 'shed'); fixNow(e, 'cr1').u = Math.max(0, u - 2); return 'It goes backwards. It goes backwards through a partition, a time clock and somebody\'s bicycle.'; }),
      just('hands', 'Leave it alone. We have backs.', () => ''),
    ],
  },

  // ------------------------------------------------------------ on the street, before the word
  talking: {
    title: 'Somebody he knows',
    cast: (e) => { const f = mark(e); return f && e.n.signal && f.k !== 'car' ? { f: f.id, m: lead(e).id } : undefined; },
    text: (e) => fmt(e, '{F} has met somebody. It is a fat man with a newspaper, who has {fhim} by the sleeve and is telling {fhim} about an operation. They are standing in front of a barber\'s window, and there is a barber in it.'),
    opts: (e) => {
      const f = F(e);
      return [
        just('wait', 'Let him hear about the operation.', () => { f.st = 'busy'; f.until = e.n.t + 30; edge(e, 8); return 'It was the gall bladder. {F} gets away at last, late, looking at {fhis} watch and not at the street.'; }, 'He will be late, and thinking about it. So will everybody else in the street.'),
        by(e, 'ferry', '"Excuse me, gentlemen. Which way is the ferry?"', 'talker', 'presence', 0.66, (ok, m) => { if (ok) { m.stuck = 12; did(m, 'talk'); edge(e, 14); return 'The fat man knows the ferry. He takes {m} by the sleeve instead, and {f} walks on, smiling.'; } e.n.tally.faces++; edge(e, -8); return '"There is no ferry," says {f}, and looks at {m} for longer than the question needed.'; }),
        just('now', 'Never mind him. He goes down with the other one.', () => { edge(e, -10); return 'Two of them, then, and a barber.'; }),
      ];
    },
  },
  cop_shoe: {
    title: 'His shoe',
    cast: (e) => { const f = e.n.folk.find((q) => q.k === 'cop' && q.st === 'calm' && q.from === undefined), m = e.n.men.find((q) => q.st === 'car'); return f && m && e.n.signal ? { f: f.id, m: m.id } : undefined; },
    text: (e) => fmt(e, 'The patrolman has put a foot up on the bumper of the car to tie his shoe. He is talking to {m} through the window while he does it. He says it is a nice car. He had one like it, before the baby.'),
    opts: (e) => {
      const f = F(e), m = M(e);
      return [
        by(e, 'clutch', '"You want to watch the clutch on them."', 'wheelman', 'presence', 0.72, (ok) => { if (ok) { f.st = 'off'; edge(e, 6); did(m, 'talk'); return 'They talk about clutches. He goes off round the corner a happier man, to look at one.'; } e.n.tally.faces++; edge(e, -8); return 'He looks at the plate. He writes something on his cuff, in no hurry, and says to have a nice day.'; }, { who: m }),
        just('round', 'Round the block. Slowly, with an arm out.', () => { e.n.car.away = e.n.t + 42; return 'The car pulls out behind a milk cart. The patrolman waves it off.'; }, 'You will be without it for most of a minute.'),
        just('sit', 'Let him tie his shoe.', () => { edge(e, -4); return 'He ties it in a double bow. Then he does the other one.'; }),
      ];
    },
  },
  crosses: {
    title: 'He has crossed over',
    cast: (e) => { const f = mark(e); return f && e.n.signal && f.k !== 'car' && inside(e).length ? { f: f.id, m: top(e, undefined, 'nerve').id } : undefined; },
    text: (e) => fmt(e, '{F} has looked both ways, and crossed. {Fhe} has never crossed here before. There is a brown dog on a chain outside the hardware store, and it may be only that. You are all on the wrong pavement.'),
    opts: (e) => [
      by(e, 'dog', 'Somebody go and sit with that dog.', undefined, 'nerve', 0.64, (ok, m) => { m.stuck = 9; if (ok) { edge(e, 12); return '{M} {sits|sit} down on the step and {lets|let} it smell {his} hand. {F} looks across, sees a man with his dog, and crosses back.'; } edge(e, -6); return 'It knows what {m} {is|are}. Now it is telling the street.'; }),
      by(e, 'car', 'Bring the car over to that side.', 'wheelman', 'cunning', 0.72, (ok) => { if (ok) { edge(e, 5); return 'It drifts across and stops with two wheels in the gutter, like a man who has seen somebody he knows.'; } edge(e, -9); stir(e, 6); return 'It stops in front of a truck, and the truck has a horn.'; }),
      just('cross', 'Cross after him. One at a time.', () => { edge(e, -5); return 'You cross, one at a time, looking at the shops. It costs you thirty yards.'; }),
    ],
  },
  second_man: {
    title: 'A second man',
    cast: (e) => {
      const f = mark(e);
      if (!f || !e.n.signal || f.k === 'car' || !inside(e).length || e.n.folk.some((q) => q.k === 'guard' && q.st !== 'off')) return undefined;
      const g = enters(e, 'guard', 'the man in the brown hat', f.r, 'm', { armed: 1, brave: 10, tough: 10, x: Math.max(2, f.x - 7), y: f.y + 1, ...(f.go ? { go: f.go, ri: f.ri, pace: f.pace } : {}) });
      return { f: g.id, m: top(e, 'muscle', 'nerve').id };
    },
    text: (e) => fmt(e, 'There is a second man. He is ten feet behind the first, in a brown hat, with his right hand in his coat, and he looks in at every door he passes. Nobody said there was a second man.'),
    opts: (e) => {
      const f = F(e);
      return [
        by(e, 'light', '"Ask him for a light. By the alley."', 'muscle', 'nerve', 0.64, (ok, m) => { m.stuck = 7; if (ok) { f.st = 'tied'; f.path = undefined; f.go = undefined; f.r = 'al'; f.x = 60; f.y = 12; did(m, 'tie'); edge(e, 6); return '{M} {goes|go} into the alley with him, like two men looking at something, and {comes|come} out alone, doing up {his} coat.'; } edge(e, -14); return 'He does not smoke. He has stopped, with his back against the wall, and he has said something to the one in front.'; }),
        just('same', 'It is the same as before. It is just quicker.', () => { edge(e, -6); return 'Nobody answers. {M} {has|have} moved {his} hand to the other pocket.'; }, 'He will still be there, and so will what is in his coat.'),
        just('off', '"Not today." Let them both go by.', () => { e.n.had.missed = 1; e.n.over = 1; for (const q of e.n.men) q.end ??= 'home'; return 'They go by, near enough to touch. He even nods. You go home one at a time.'; }, 'No money, and nobody any the wiser.'),
      ];
    },
  },

  // ------------------------------------------------------------ on the street
  child: {
    title: 'A boy with a ball',
    cast: (e) => (inside(e).length ? { m: holder(e).id } : undefined),
    text: () => 'A ball has come across the pavement, and a boy after it. He has stopped in the middle of everything, about four feet from the gun. He is looking at it with great interest. He wants to know if it is real.',
    opts: (e) => [
      by(e, 'hold', '"Hold my hat. Do not let go of it till I come back."', undefined, 'presence', 0.76, (ok, m) => { m.stuck = 4; if (ok) { e.n.tally.kind++; did(m, 'kind'); stir(e, -8); return 'He holds it in both hands. He will still be holding it when the police come. It has no name in it, luckily.'; } e.n.tally.faces++; return 'He says it is too big. He has a very good look at who is under it.'; }),
      just('push', 'Put him behind that ash can, and keep him there.', () => { M(e).stuck = 5; steady(e, -4); return '{M} {puts|put} him behind it like a parcel. A few seconds. He is saying "Is it, though?"'; }),
      just('go', 'Go round him. Go.', () => { stir(e, 14); return 'You go round him, on both sides, like water round a post. Somewhere above a window has gone up, and a woman is screaming a name.'; }),
    ],
  },
  chain: {
    title: 'It is chained to him',
    cast: (e) => { const f = mark(e); return f ? { f: f.id, m: holder(e).id } : undefined; },
    text: (e) => fmt(e, '{M} {pulls|pull} the bag, and {f} comes with it. There is a steel chain from the handle, up inside {fhis} sleeve, and a cuff at the end of that. "I have not got the key," {fhe} says. "They do not give me the key."'),
    opts: (e) => {
      const f = F(e), m = M(e);
      const got = () => { hold(e, f); const id = f.has; if (id) { const fx = fixOf(e, id)!; m.v += fx.goods!.each * (fixNow(e, id).u ?? 0); m.load += fx.goods!.bulk; fixNow(e, id).u = 0; f.has = undefined; } did(m, 'grab'); };
      return [
        { key: 'cut', label: 'The cutters.', off: e.s.have.cutters ? undefined : 'Nobody thought to bring any.', run: () => { m.stuck = 5; got(); leave(e, false); return 'One bite. The chain falls in two pieces. {F} rubs {fhis} wrist, and looks almost pleased.'; } },
        { key: 'both', label: '"Then you had better come too."', hint: 'In the car, and out again when it is safe. It is a different word in court.', who: m, run: () => { got(); f.st = 'off'; e.n.had.took = 1; stir(e, 16); leave(e, false); return '{F} gets into the car as {fhe} is told, and moves along to make room. {Fhe} is let out four miles off, with a dime for the telephone.'; } },
        by(e, 'shoot', 'Shoot the chain.', 'gun', 'nerve', 0.66, (ok) => { shot(e); if (ok) { got(); leave(e, false); return 'It parts, and a piece of the pavement goes past everybody\'s ears.'; } hurtFolk(e, f, m); got(); leave(e, false); return 'It parts. So does something in {fhis} hand.'; }),
        just('go', 'Leave him. Go.', () => { e.n.had.missed = 1; leave(e, false); return 'You leave {fhim} standing there, with the money of four hundred people hanging off {fhis} arm.'; }),
      ];
    },
  },
  stalled: {
    title: 'The engine',
    cast: (e) => { const d = e.n.men.find((m) => m.post === 'wheel') ?? e.n.men.find((m) => m.st === 'car') ?? lead(e); return e.n.had.missed ? undefined : { m: d.id }; },
    text: (e) => fmt(e, 'It has stalled. {M} {has|have} {his} foot on the starter and it is going round and round and saying nothing. There is a smell of petrol. A man on the pavement is telling {him} to give it a minute.'),
    opts: (e) => {
      const m = M(e);
      return [
        by(e, 'choke', 'Give it a minute. Foot flat, and do not touch the choke.', 'wheelman', 'nerve', 0.7, (ok) => { m.stuck = 8; if (ok) { steady(e, 6); return 'It coughs, and catches, and goes off like a sewing machine. The man on the pavement nods. He knew it.'; } e.n.car.fast = Math.max(0, e.n.car.fast - 1); m.stuck = 30; stir(e, 18); return 'It catches at the ninth time. It is firing on three.'; }, { who: m }),
        by(e, 'theirs', 'Take that one.', 'wheelman', 'nerve', 0.74, (ok) => { e.n.tally.broke++; stir(e, 8); if (ok) { e.n.car.fast += 1; return 'There is a grey coupé at the kerb with a doctor\'s bag on the seat, and the key where doctors leave it. It is a better car than yours.'; } m.stuck = 20; return 'The first one has no key, and the second has a dog in it. The third goes.'; }),
      ];
    },
  },
  tram: {
    title: 'The streetcar',
    cast: (e) => (e.year < 1957 && !e.n.had.missed ? { m: top(e, 'talker', 'presence').id } : undefined),
    text: () => 'The streetcar has come up behind, because it cannot go anywhere else. It has stopped with its lamp against your back window. The motorman is ringing his bell. Forty people have stood up to see what the matter is.',
    opts: (e) => [
      by(e, 'wave', 'Hold up a hand like a policeman. "Accident. Back her up."', 'talker', 'presence', 0.6, (ok, m) => { if (ok) { stir(e, -14); did(m, 'talk'); return 'He backs her up. It is the first time in his life he has gone the other way, and he does it leaning out, looking behind him.'; } e.n.tally.faces += 2; stir(e, 12); return 'He says there is no accident here. He says it into his bell.'; }),
      just('leave', 'Let them look.', () => { e.n.tally.faces += 2; stir(e, 8); return 'They look. A girl has started to draw on the glass with her finger, how many of you there are.'; }),
    ],
  },
  track_man: {
    title: 'He can run',
    cast: (e) => { const f = mark(e); return f && inside(e).length ? { f: f.id, m: holder(e).id } : undefined; },
    text: (e) => fmt(e, 'Nobody mentioned that {f} ran the half mile for his school. He has got up out of the gutter, and thrown away his hat, and he is coming. He has a lovely action.'),
    opts: (e) => {
      const f = F(e), m = M(e), d = e.n.men.find((q) => q.st === 'car');
      return [
        by(e, 'foot', 'Stick out a foot.', undefined, 'cunning', 0.68, (ok) => { if (ok) { f.st = 'down'; return 'He goes through the air for some way, still running.'; } halt(e, 'tug', { f: f.id, m: m.id }); f.has = undefined; return 'He goes over it like a hurdle.'; }),
        { key: 'car', label: 'Into the car. He cannot outrun that.', who: d ?? m, p: d ? 0.82 : 0.5, run: (ok) => { if (ok) { f.st = 'calm'; f.go = undefined; e.n.tally.faces++; return 'He keeps up for a block and a half, with his hand on the back wing. He is reading the number out loud.'; } hit(e, m); f.st = 'held'; return 'He gets hold of the door, and {m}, and they all come out of it together.'; } },
      ];
    },
  },
  wrong_bag: {
    title: 'It is light',
    cast: (e) => { const f = mark(e); const m = holder(e); if (!f || !(m.v > 0)) return undefined; const v = m.v; m.v = 0; return { f: f.id, m: m.id, x: { v } }; },
    text: (e) => fmt(e, '{M} {has|have} it open. There are two sandwiches in it, and yesterday\'s paper, and an apple. Across the street {f} is feeling the front of {fhis} own coat, to make sure.'),
    opts: (e, st) => {
      const f = F(e), m = M(e);
      return [
        by(e, 'back', 'Go back. It is under his coat.', 'muscle', 'nerve', 0.66, (ok) => { stir(e, 18); if (ok) { m.v = Number(st.x?.v ?? 0); hold(e, f); m.stuck = 6; return 'It is under his coat, in a flat belt that his wife made for him. He says he told them it would not work.'; } m.v = 0; bolt(e, f); e.n.tally.faces++; return 'He sees {m} coming and goes in at the nearest door. It is a fire station.'; }, { who: m }),
        just('go', 'Eat the apple. Go home.', () => { e.n.had.missed = 1; return 'It is a good apple.'; }),
      ];
    },
  },
  looks_back: {
    title: 'He has stopped',
    cast: (e) => { const f = mark(e); return f && f.st === 'calm' && e.n.mode === 'guise' ? { f: f.id, m: holder(e).id } : undefined; },
    text: (e) => fmt(e, '{F} has stopped at the corner. {Fhe} is weighing the case in {fhis} hand, up and down, an inch or two. Then {fhe} turns round, and looks along the pavement at {m}.'),
    opts: (e) => {
      const f = F(e), m = M(e);
      return [
        by(e, 'hat', 'Lift your hat to him. Keep walking.', undefined, 'presence', 0.7, (ok) => { if (ok) { f.st = 'off'; steady(e, 6); return 'He lifts his. It is a civil sort of street. He goes on, and in at the bank, and there you will have to leave him.'; } bolt(e, f); stir(e, 40); callLaw(e, 'phone', true, 0); return 'He does not lift his. He sets the case down on the pavement, and undoes it.'; }, { who: m }),
        just('fast', 'Walk faster.', () => { stir(e, 20); if (e.rng.chance(0.5)) { bolt(e, f); callLaw(e, 'phone', true, 0); return 'He sees you do it. There is a shout, and it is the word everybody knows.'; } return 'He watches you go, and shakes his head at himself, and walks on.'; }),
      ];
    },
  },
  handcuff: {
    title: 'Small print',
    cast: (e) => { const f = mark(e), m = holder(e); return f && (m.v > 0 || e.n.car.v > 0) && e.n.mode === 'guise' ? { f: f.id, m: m.id } : undefined; },
    text: (e) => fmt(e, 'Two streets on, {m} {puts|put} the case on {his} knee to look at it. It is the right one. It is also the kind that sends up a little flag of red smoke when it is opened by somebody who does not know how, and it says so, in small print, on a brass plate.'),
    opts: (e) => {
      return [
        by(e, 'open', 'Open it from the hinges.', 'mechanic', 'cunning', 0.58, (ok) => { if (ok) return 'The hinges come out like teeth. The smoke is there in its tin, brand new, with a ribbon on it.'; lose(e, 0.35); e.n.tally.faces++; return 'It is a very bright red. It gets on the stones, and the seats, and {m}, and it does not come off.'; }),
        just('later', 'Leave it shut. There is a man who does these.', () => { lose(e, 0.12); return 'He does them for one in eight.'; }),
      ];
    },
  },
  thanks_you: {
    title: 'A gentleman',
    cast: (e) => { const f = mark(e); return f && f.st === 'calm' && e.n.mode === 'guise' ? { f: f.id, m: holder(e).id } : undefined; },
    text: (e) => fmt(e, '{F} has come after {m}. {Fhe} is out of breath. "You dropped your glove," {fhe} says. "And I was short with you. I am so sorry. Let me give you my card."'),
    opts: (e) => {
      const f = F(e), m = M(e);
      return [
        just('card', '"That is very good of you." Take the card.', () => { f.st = 'off'; e.n.tally.faces++; e.n.had.card = 1; return 'You shake hands. {Fhe} has a good dry handshake. The card gives {fhis} name, and says that {fhe} is bonded.'; }, `${f.sex === 'f' ? 'She' : 'He'} will have seen your face twice.`),
        by(e, 'foreign', 'Bow, and say something in no language.', undefined, 'cunning', 0.7, (ok) => { f.st = 'off'; if (ok) { steady(e, 8); return '{F} bows as well. {Fhe} speaks to {m} very loudly and slowly about the glove.'; } e.n.tally.faces += 2; return '{Fhe} answers {m} in it.'; }, { who: m }),
      ];
    },
  },
  ball_game: {
    title: 'The ball game',
    text: (e) => fmt(e, '"You see the game?" says {f}, from the back. {M} {has|have} not seen a game since {he} {was|were} nine. "What did you think of that call in the seventh?"'),
    opts: (e) => {
      const d = M(e);
      return [
        by(e, 'robbed', '"We were robbed."', 'talker', 'cunning', 0.76, (ok) => { halt(e, 'fare', { f: F(e).id, m: d.id }); if (ok) { e.n.had.friend = 1; stir(e, -18); return '"That is just what I said," says {f}, and says it again, with the names of everybody concerned, for six blocks.'; } stir(e, 18); e.n.had.doubt = 1; return '"We won," says {f}.'; }, { who: d }),
        just('drive', '"I only drive, mister."', () => { halt(e, 'fare', { f: F(e).id, m: d.id }); stir(e, 6); return '{F} sits back, and looks out at the shops with the case on {fhis} knees.'; }),
      ];
    },
  },
  wrong_turn: {
    title: 'The wrong way',
    text: (e) => fmt(e, '"This is not the way," says {f}. {Fhe} has a hand on the strap, and the other has gone inside {fhis} coat.'),
    opts: (e) => {
      const f = F(e), d = M(e);
      return [
        by(e, 'parade', '"They have the avenue shut. Some parade."', 'talker', 'cunning', 0.6, (ok) => { loud(e); fareTake(e, f); if (ok) { return '"There is always some parade," says {f}, and takes {fhis} hand out again. At the next corner both doors open at once.'; } shot(e); if (e.rng.chance(0.4)) hit(e, d); return 'There is no parade in {fhis} newspaper, and {fhe} has read all of it. You have the case. It has cost something.'; }, { who: d }),
        by(e, 'fast', 'Put your foot down. Let him hold on to something.', 'wheelman', 'nerve', 0.66, (ok) => { loud(e); fareTake(e, f); if (ok) { return '{F} goes from one side of the cab to the other, twice, and what was in {fhis} coat goes under the seat. {Fhe} is let out by the gasworks, without {fhis} case.'; } shot(e); hit(e, d); return 'You take a corner on two wheels, and {fhe} does not need both hands.'; }, { who: d }),
      ];
    },
  },
  tired_driver: {
    title: 'He has been expecting you',
    cast: (e) => { const f = e.n.folk.find((q) => q.k === 'car' && q.st === 'held'); return f ? { f: f.id, m: lead(e).id } : undefined; },
    text: () => 'The driver has got out by himself. He puts the keys on the roof. "Nine years," he says. "Every Saturday. I said to my wife, one of these Saturdays." He takes his glasses off, and folds them, and puts them in his top pocket. "Would you mind? On this side. I have a bridge on the other."',
    opts: (e) => {
      const f = F(e), c = cash(e, 100);
      return [
        by(e, 'hit', 'Oblige him.', 'muscle', undefined, 0.9, (ok, m) => { f.st = 'tied'; e.n.tally.kind++; e.n.had.covered = 1; did(m, 'kind'); return ok ? 'He sits down on the running board with his hand to his face. "Thank you," he says. "That is very natural."' : 'It was the side with the bridge.'; }),
        { key: 'pay', label: `"Take your wife somewhere." (${usd(c)})`, cost: c, run: () => { pay(e, c); e.n.tally.kind++; f.st = 'bought'; return 'He looks at it. They have never been anywhere. He says there is a place with a pier.'; } },
        just('go', 'Take the keys.', () => 'You take the keys. He stands there with his eyes shut for some time after you have gone.'),
      ];
    },
  },

  // ------------------------------------------------------------ the mail train
  clerks_wont_open: {
    title: 'They have bolted it',
    cast: (e) => { const f = some(e, 'clerk', ['calm', 'look', 'alarmed']); return f && f.r === 'mail' && !inside(e).some((m) => m.r === 'mail') ? { f: f.id, m: lead(e).id } : undefined; },
    text: () => 'The lamp has gone out in the mail car. There are two bolts on the inside, and you heard them both. "This is the United States mail," says a voice. It is a young voice. "I have a shotgun and I have been told I can use it."',
    opts: (e) => {
      const open = () => { openDoor(e, 'near'); for (const q of e.n.folk) if (q.r === 'mail' && q.st !== 'dead') hold(e, q); };
      return [
        by(e, 'talk', '"Son, there are four pounds of dynamite under your floor. Whose mail is it?"', 'talker', 'presence', 0.58, (ok, m) => { if (ok) { open(); did(m, 'talk'); return 'There is no dynamite. There is a conversation in there, in whispers. Then two bolts.'; } shot(e, 'path'); if (e.rng.chance(0.5)) hit(e, m); return 'He fires through the door. It goes a good deal wider than you would expect.'; }),
        by(e, 'sledge', 'The sledge. Stand to one side of it.', 'muscle', 'nerve', 0.76, (ok, m) => { m.stuck = 20; stir(e, 18); if (ok) { open(); return 'Nine blows, and on the tenth the whole door runs back on its rail. They are standing in the corner with the shotgun between them, pointing up.'; } openDoor(e, 'near'); shot(e, 'mail'); hit(e, m); return 'It gives, and the shotgun goes off as it does.'; }),
        { key: 'engineer', label: 'Bring the engineer. Let them hear him ask.', off: some(e, 'driver', ['held', 'tied', 'calm']) ? undefined : 'He has gone.', who: top(e, 'gun', 'presence'), p: 0.7, run: (ok) => { did(lead(e), 'cruel'); if (ok) { open(); return '"Billy," says the engineer. "It is Joe. I would take it as a kindness." The bolts go back.'; } stir(e, 12); return '"Billy," says the engineer, "you leave that door shut," and he shuts his own eyes.'; } },
        just('far', 'Keep him talking. The rest of you go round to the far door.', () => { openDoor(e, 'far', true); stir(e, 20); return 'It means the bank, and the dark, and a door that has not been opened since it was built. It opens.'; }, 'Slower. They will still be in there, with the shotgun.'),
      ];
    },
  },
  southbound: {
    title: 'The other train',
    cast: (e) => (inside(e).length ? { m: one(e).id } : undefined),
    text: () => 'You can feel it before you can hear it: a hum in the rail. The southbound is not due for forty minutes. Nobody has told the southbound. There are three hundred people on it, asleep, and it comes round that curve at fifty.',
    opts: (e) => {
      const m = M(e);
      return [
        { key: 'lamp', label: 'Take the red lamp and run. As far as you can get.', hint: 'It takes a man away, for good.', who: m, p: 0.92, run: (ok) => { m.v = 0; m.st = 'gone'; m.end = 'foot'; e.n.tally.kind += 2; did(m, 'lamp'); if (ok) { later(e, 'call', 380); return '{M} {runs|run}. You see the lamp going up and down, smaller and smaller, and then a scream of brakes a long way off. It will be in the papers, that somebody did that.'; } later(e, 'call', 120); return '{M} {runs|run}, and it stops, forty yards short of the last car. People are getting down on to the track to see why.'; } },
        by(e, 'main', 'Throw the points in the box. Send it round.', 'mechanic', 'cunning', 0.56, (ok, q) => { q.stuck = 60; if (ok) { e.n.tally.kind++; return '{M} {finds|find} the right lever at the second try. It goes by on the far line with all its windows dark, and the wind of it takes your hat.'; } later(e, 'call', 100); stir(e, 30); return 'It goes by on the far line, blowing its whistle the whole way. They know, now, at the next station.'; }),
        just('pray', 'It is on the other line. It has to be.', () => { if (e.rng.chance(0.75)) { shake(e, 10); return 'It is on the other line. It goes by a foot from everybody\'s face, for what seems like the whole of the night.'; } shake(e, 40); e.n.tally.dead += 2; e.n.tally.hurt += 9; e.n.had.wreck = 1; later(e, 'call', 20); leave(e, false); return 'It is not on the other line. The driver has seen the lamp on the last car, and he has all his brakes on, and it is not enough. You will hear that sound at odd times for as long as you live.'; }, 'Most likely.'),
      ];
    },
  },
  passengers: {
    title: 'The sleeping car',
    cast: (e) => (inside(e).length ? { m: top(e, 'talker', 'presence').id } : undefined),
    text: () => 'There are faces at the windows further down. A man in a dressing gown has got as far as the step. "I say," he calls. "Are we there?"',
    opts: (e) => [
      by(e, 'box', '"Hot axle, sir. Ten minutes. Go back to bed."', 'talker', 'presence', 0.72, (ok, m) => { if (ok) { stir(e, -18); did(m, 'talk'); return '"Thank you," he says. He tells the others it is a hot axle. You can hear it being passed along the car.'; } e.n.tally.faces += 2; stir(e, 14); return '"With a shotgun?" he says.'; }),
      just('in', 'Show him what it is. He will go in.', () => { stir(e, 12); e.n.tally.faces++; return 'He goes in. All the blinds come down, one after another, and under each there is an eye.'; }),
    ],
  },
  lantern: {
    title: 'A lantern',
    cast: (e) => { const f = some(e, 'guard', ['calm', 'look']); return f && !roomOf(e, f.r).out ? { f: f.id, m: top(e, 'talker', 'presence').id } : undefined; },
    text: (e) => fmt(e, '{F} has got down with a lantern, and is walking up the train to see what the matter is. {Fhe} is looking at {fhis} watch as {fhe} comes. {Fhe} has never been more than four minutes late.'),
    opts: (e) => {
      const f = F(e);
      return [
        by(e, 'take', 'Let him come. Take him as he passes the coupling.', 'muscle', 'nerve', 0.74, (ok, m) => { if (ok) { tie(e, f); m.stuck = 12; return 'The lantern goes out. He is sat down between two cars with his whistle in his pocket and his watch put back in his hand.'; } bolt(e, f); stir(e, 20); return 'He throws the lantern. There is a line of burning oil along the ballast, and he is blowing that whistle.'; }),
        by(e, 'ask', '"Signal\'s stuck. They are ringing down for you at the box."', 'talker', 'cunning', 0.6, (ok) => { if (ok) { f.st = 'off'; stir(e, -10); return 'He goes off up the line to the box, to give somebody a piece of his mind. It is a long walk in the dark.'; } bolt(e, f); return 'He knows the man in the box. He has known him for years. He asks you what his name is.'; }),
      ];
    },
  },
  whistle_blows: {
    title: 'She is going to move',
    cast: (e) => { const d = some(e, 'driver', ['calm', 'look']); return d && inside(e).length ? { f: d.id, m: one(e).id } : undefined; },
    text: () => 'The signal has dropped. The engine blows twice. In about a minute the whole train is going to go to the city, with whoever happens to be in it.',
    opts: (e) => {
      const f = F(e);
      return [
        by(e, 'pin', 'Pull the pin. Let him go without us.', 'mechanic', 'nerve', 0.64, (ok, m) => { m.stuck = 20; if (ok) { f.st = 'off'; later(e, 'call', 11 * 60); steady(e, 6); return 'The engine goes off into the night, very light on its feet, and leaves you the mail car standing by itself. He will not notice until the hill.'; } stir(e, 30); m.hurt = Math.max(m.hurt, 1) as typeof m.hurt; return 'The pin comes out, and catches {ms} hand as it comes. The couplings bang all the way down the line.'; }),
        by(e, 'cab', 'Get up on the footplate and keep him company.', 'gun', 'presence', 0.74, (ok, m) => { m.stuck = 240; if (ok) { hold(e, f); f.st = 'tied'; later(e, 'call', 9 * 60); return 'He puts the brake back on. He asks {m} if {he} {knows|know} what four minutes costs the company. {M} {does|do} not. He tells {him}.'; } f.st = 'alarmed'; callLaw(e, 'phone', true, 0); return 'He sees {m} coming up the steps, and opens the whistle, and ties it down.'; }),
        just('jump', 'Throw out what you can, and jump.', () => { for (const m of inside(e)) if (m.r === 'mail' && m.load) m.stuck = 10; leave(e, false); return 'It is moving at the pace of a man walking when the last of you comes down. The bags are all along the ditch.'; }),
      ];
    },
  },
  coupling: {
    title: 'The coupling',
    cast: (e) => (inside(e).length ? { m: top(e, 'mechanic', 'nerve').id } : undefined),
    text: () => 'It has to be let go, and it does not go quietly. It is forty pounds of iron on forty pounds of iron. If it falls it will ring like a church on a Sunday, and the yard bull is not deaf.',
    opts: (e) => [
      by(e, 'coat', 'Coats round it. Three of you. Let it down like a baby.', 'muscle', 'nerve', 0.74, (ok, m) => { for (const q of crewIn(e, m.r)) q.stuck = 20; if (ok) { steady(e, 6); return 'It comes down on to three coats with a noise like a man sitting in an armchair.'; } stir(e, 44, 'path'); return 'It comes down through three coats.'; }),
      by(e, 'wait', 'Wait for the freight on the main line.', undefined, undefined, 0.9, (ok) => { for (const q of inside(e)) q.stuck = Math.max(q.stuck ?? 0, 260); if (ok) return 'Four minutes, lying under a mail car, looking up at the stars between the ties. Then a mile and a half of coal goes by, and it could have been a real church.'; stir(e, 20, 'path'); return 'There is no freight tonight. You do it anyway in the end, and it rings.'; }, { p: 0.8, who: lead(e) }),
    ],
  },
  tramp: {
    title: 'Company',
    cast: (e) => { if (!inside(e).length) return undefined; const f = enters(e, 'cust', 'the man in the next car', 'bank', 'm', { brave: 9, tough: 9 }); f.st = 'busy'; f.until = 1e9; return { f: f.id, m: near(e, f).id }; },
    text: () => 'There is a man sitting in the open door of the next car with his legs hanging down, eating beans out of the tin. He has been there the whole time. "Do not mind me," he says. "I only wondered if you knew about the bull. He comes round by the tank at twenty past."',
    opts: (e) => {
      const f = F(e), c = cash(e, 10);
      return [
        { key: 'pay', label: `"Sit there and sing if you see him." (${usd(c)})`, cost: c, run: () => { pay(e, c); e.s.known.rounds = 1; f.st = 'bought'; e.n.tally.kind++; return 'He puts the spoon behind his ear and the money in the tin. He knows four songs, he says, and will use the one about Louisiana.'; } },
        just('sack', 'Give him a sack of the ordinary mail for a pillow.', () => { f.st = 'bought'; e.n.tally.kind++; e.s.known.rounds = 1; return 'He is reading other people\'s letters by a candle end when you leave. "She will not have him," he says. "Good for her."'; }),
        by(e, 'move', 'Move him along.', 'muscle', undefined, 0.6, (ok) => { did(lead(e), 'cruel'); if (ok) { f.st = 'off'; return 'He goes. He takes the beans. He says he was only being civil.'; } f.st = 'off'; stir(e, 34, 'bank'); return 'He goes, and tells the whole yard what he thinks of you, all the way along eleven cars.'; }),
      ];
    },
  },

  // ------------------------------------------------------------ the track
  password: {
    title: 'The word',
    cast: (e) => (e.n.mode === 'guise' && inside(e).length ? { m: top(e, 'talker', 'presence').id } : undefined),
    text: () => 'A shutter has opened in the steel door, and there are two eyes in it. "Evening, boys," say the eyes. "What is the word?" Nobody said anything about a word.',
    opts: (e) => [
      by(e, 'ring', '"The word is we are nine minutes late, and it is coming out of your end. Ring them."', 'talker', 'presence', 0.56, (ok, m) => { if (ok) { openDoor(e, 'steel'); stir(e, -14); did(m, 'talk'); return '"All right, all right," say the eyes. Three bolts, a bar and a key.'; } stir(e, 34); return 'The shutter closes. You can hear him ringing them.'; }),
      by(e, 'guess', 'It is a racetrack. Say the name of the winner.', undefined, 'cunning', 0.36, (ok) => { if (ok) { openDoor(e, 'steel'); stir(e, -20); steady(e, 14); return 'There is a pause that takes about a year off everybody\'s life. "That is the one," say the eyes. "I had two dollars on him."'; } stir(e, 24); return '"No," say the eyes. "But I wish I had known that this morning."'; }),
      by(e, 'gun', 'Put the gun through the shutter.', 'gun', 'nerve', 0.7, (ok) => { loud(e); if (ok) { openDoor(e, 'steel'); return 'The eyes cross, trying to see down it. A voice underneath them says please, and there are three bolts, a bar and a key.'; } callLaw(e, 'wire', true); return 'He drops flat, and he is a brave man, or a quick one. A bell has started somewhere under the stand.'; }),
    ],
  },
  real_guards: {
    title: 'The real ones',
    cast: (e) => (inside(e).length ? { m: (e.n.men.find((m) => m.post === 'watch' || m.post === 'wheel') ?? lead(e)).id } : undefined),
    text: () => 'There are three men coming across the grass with canvas sacks under their arms. They have the same caps as you. They are laughing about something. They are the armoured guards, and they are early.',
    opts: (e) => [
      by(e, 'send', '"Not this way, lads. They have moved it to the clubhouse. Ask for Mr Price."', 'talker', 'presence', 0.6, (ok, m) => { if (ok) { later(e, 'call', 8 * 60); did(m, 'talk'); steady(e, 5); return 'They go to the clubhouse. It is at the other end of the track, and there is no Mr Price, and it will be some time before they have asked everybody.'; } later(e, 'call', 30); stir(e, 24); return '"Who are you?" says the first of them. It is a fair question, from a man in the same hat.'; }),
      by(e, 'lock', 'Bolt the staff door, and go out the other way.', 'mechanic', 'nerve', 0.74, (ok) => { later(e, 'call', ok ? 200 : 60); return ok ? 'They knock. They wait. One of them says it is always the same on a Saturday.' : 'They have a key.'; }),
      just('go', 'Out. We have had the best of it.', () => { leave(e, false); return 'You pass them on the stairs. One of them holds the door for you, because of the sacks.'; }),
    ],
  },
  sleeve_garters: {
    title: 'He cannot stop',
    cast: (e) => { const f = some(e, 'clerk', ['held', 'busy', 'calm']); return f && f.r === 'cash' && crewIn(e, 'cash').length ? { f: f.id, m: near(e, f).id } : undefined; },
    text: (e) => fmt(e, `{F} is still counting. "Four thousand, four hundred and sixty," {fhe} says. {Fhis} hands are going by themselves. "Four thousand, four hundred and eighty. I am sorry. I cannot stop. If I stop I shall lose my place."`),
    opts: (e) => {
      const f = F(e), m = M(e);
      return [
        { key: 'let', label: '"Then finish it. And write me a receipt."', who: m, run: () => { m.stuck = 25; f.st = 'busy'; f.until = 1e9; stir(e, -24); e.n.tally.kind++; e.n.had.receipt = 1; steady(e, 6); return '{Fhe} finishes it. {Fhe} writes the total on a slip, and initials it, and gives it to {m}, and puts the band on. {Fhe} is out by nothing.'; } },
        just('take', 'Take it out of his hands.', () => { stir(e, 10); hold(e, f); return '{Fhis} hands go on without it for a little while.'; }),
      ];
    },
  },
  lost_child: {
    title: 'Somebody has hold of your hand',
    cast: (e) => { const m = other(e) ?? lead(e); return e.n.mode === 'guise' && inside(e).length ? { m: m.id } : undefined; },
    text: (e) => fmt(e, 'It is a girl of five or so, with a paper hat. She has lost her father. She has been told that if she is ever lost she is to find a man in a uniform and hold on to him, and she has found {m}, and is holding on.'),
    opts: (e) => {
      const m = M(e);
      return [
        { key: 'take', label: 'Take her to the lost children. Walk, do not run.', hint: 'You are a man short for a minute or two.', who: m, run: () => { m.stuck = 90; e.n.tally.kind++; did(m, 'kind'); stir(e, -30); return '{M} {goes|go} off across the hall with her. A guard salutes the two of them. {He} {comes|come} back wearing the hat.'; } },
        by(e, 'lady', 'Find a lady with a kind face.', undefined, 'presence', 0.7, (ok) => { m.stuck = 20; if (ok) { stir(e, -10); return 'There is one by the pie stand. She says what a nice young man.'; } e.n.tally.faces += 2; stir(e, 12); return 'The lady wants {ms} name, so that the father can write to the company.'; }, { who: m }),
        just('go', 'Shake her off.', () => { stir(e, 22); did(m, 'cruel'); return 'She sits down on the floor and opens her mouth. Everybody under the stand looks round to see who did that.'; }),
      ];
    },
  },
  knock: {
    title: 'Three short and one long',
    cast: (e) => { const f = some(e, 'guard', ['calm', 'look']); return f && !crewIn(e, f.r).length && crewIn(e, 'cash').length ? { f: f.id, m: lead(e).id } : undefined; },
    text: () => 'Somebody is knocking on the steel door. Three short and one long. Every man in the room with his face on the floor knows what the answer is to that, and not one of them is saying.',
    opts: (e) => {
      const f = F(e), g = top(e, 'gun', 'presence');
      return [
        { key: 'ask', label: `"You. With the green eyeshade. What do I do?"`, who: g, p: 0.62, run: (ok) => { if (ok) { f.st = 'busy'; f.until = e.n.t + 200; stir(e, -8); return 'Two and two. You give it two and two, and the feet go away down the corridor, whistling.'; } bolt(e, f); return 'He says two and two. It is not two and two.'; } },
        by(e, 'open', 'Open it, and take him.', 'muscle', 'nerve', 0.6, (ok, m) => { if (ok) { f.armed = undefined; f.r = 'cash'; f.x = roomOf(e, 'cash').x + 20; f.y = 45; hold(e, f); openDoor(e, 'steel'); return 'He comes in with his mouth open to say something about the last race. {M} {takes|take} his gun off him, and he sits down with the rest.'; } openDoor(e, 'steel'); shot(e, 'cash'); if (e.rng.chance(0.5)) hit(e, m); bolt(e, f); return 'He has his gun out before the door has stopped moving. He had been standing there wondering why it was so quiet.'; }),
        just('go', 'Out the back, now. He will knock again before he does anything else.', () => { leave(e, false); later(e, 'call', 45); return 'He knocks again as the last of you goes through the stores.'; }),
      ];
    },
  },

  // ------------------------------------------------------------ the widow's house
  mops: {
    title: 'A mop',
    cast: (e) => { const f = some(e, 'maid', ['calm', 'busy']); return f && e.n.mode === 'guise' && inside(e).length ? { f: f.id, m: one(e).id } : undefined; },
    text: (e) => fmt(e, '{F} has put a mop in {ms} hands, and a bucket at {his} feet. "Back stairs first," she says, "and then I will come and look at them." She is a woman who will come and look at them.'),
    opts: (e) => {
      const f = F(e), m = M(e);
      return [
        { key: 'mop', label: 'Mop the back stairs.', hint: 'Two minutes, and she will leave the rest of you alone.', who: m, run: () => { m.stuck = 120; f.st = 'busy'; f.until = e.n.t + 420; stir(e, -34); did(m, 'kind'); return '{M} {mops|mop} the back stairs. {He} {does|do} the corners. She comes and looks at them, and goes away without a word, and from her that is a medal.'; } },
        by(e, 'front', '"Front first, madam. The agency says always the front first."', 'talker', 'presence', 0.6, (ok) => { if (ok) { f.st = 'busy'; f.until = e.n.t + 240; stir(e, -12); return '"Do they," she says. She supposes the agency knows its own business. She goes to count the napkins.'; } stir(e, 24); return '"I have been twenty-six years in this house," she says, "and nobody has begun at the front."'; }),
      ];
    },
  },
  priest: {
    title: 'The priest',
    cast: (e) => { if (e.n.mode !== 'guise' || !inside(e).length) return undefined; const f = enters(e, 'guest', 'the priest', 'stairs', 'm', { brave: 11, tough: 7 }); return { f: f.id, m: one(e).id }; },
    text: (e) => fmt(e, 'There is a priest in the hall with his hat in his hand, come to sit with the widow. He looks up at the painting, as he does every Sunday, and then at {m}, for rather longer. "Have I seen you at Mass?" he says.'),
    opts: (e) => {
      const f = F(e), m = M(e);
      return [
        by(e, 'true', '"Not as often as you should have, Father."', undefined, 'presence', 0.74, (ok) => { if (ok) { f.st = 'busy'; f.until = e.n.t + 600; stir(e, -20); did(m, 'talk'); return 'He says it is never too late, and looks at the painting, and at the bucket. He goes and waits in the library with the door shut. It is possible that he knows.'; } stir(e, 16); return 'He would like to know what has kept you away. He has all morning.'; }, { who: m }),
        by(e, 'lib', '"She is in the library, Father. She asked for you."', 'talker', 'cunning', 0.62, (ok) => { f.st = 'busy'; f.until = e.n.t + (ok ? 420 : 90); if (ok) { stir(e, -14); return 'He goes in, and sits down, and takes a book of sermons off the shelf. He is a patient man. It is what he is for.'; } stir(e, 18); return 'She has not been in the library since her husband died in it. He was there.'; }),
      ];
    },
  },
  little_dog: {
    title: 'A small dog',
    cast: (e) => { const m = one(e); return inside(e).length ? { m: m.id } : undefined; },
    text: (e) => fmt(e, 'It is about the size of a boot, and it has {m} by the turn-up of {his} trousers. It is growling without a pause for breath. It has been waiting its whole life for this.'),
    opts: (e) => {
      const m = M(e);
      return [
        by(e, 'pick', 'Pick it up. Put it in your coat.', undefined, 'nerve', 0.68, (ok) => { if (ok) { stir(e, -10); e.n.had.littledog = 1; return 'It goes on growling in there for a while, and then it goes to sleep. {M} {works|work} with one arm round it. Nobody had better say anything.'; } stir(e, 20); return 'It lets go of the trousers and takes the thumb.'; }, { who: m }),
        by(e, 'pantry', 'Shut it in the pantry with a ham.', undefined, 'cunning', 0.8, (ok) => { m.stuck = 15; if (ok) return 'There is silence, and then a noise of great happiness.'; stir(e, 22); return 'It does not want a ham. It wants {m}.'; }, { who: m }),
        just('boot', 'Use your foot.', () => { stir(e, 30); did(m, 'cruel'); steady(e, -6); return 'It goes the length of the hall on its back, screaming. Two of your own men will not look at {m}.'; }),
      ];
    },
  },
  widow_home: {
    title: 'She has come home',
    cast: (e) => { if (e.n.mode !== 'guise' || !inside(e).length) return undefined; const f = enters(e, 'boss', 'the widow', 'street', 'f', { brave: 12, tough: 5 }); return { f: f.id, m: top(e, 'talker', 'presence').id }; },
    text: () => 'There is a cab at the kerb. She has come home from church in the middle of the sermon, with a headache, and she is on the step in her furs, hunting for a key. She will come through that door and look up, because she always looks up.',
    opts: (e) => {
      const f = F(e), hung = unitsIn(e, 'paint') > 0;
      return [
        by(e, 'dust', hung ? 'Stand on the stairs with a duster. "Mind the wet, madam."' : '"It is only down for the dusting, madam. Twenty years of candles."', 'talker', 'presence', hung ? 0.68 : 0.46, (ok, m) => { f.r = 'draw'; f.x = roomOf(e, 'draw').x + 15; f.y = 66; e.n.tally.faces++; if (ok) { f.st = 'busy'; f.until = e.n.t + 900; stir(e, -10); did(m, 'talk'); return 'She puts her gloves in {ms} hand without looking at whose hand it is. She is going to lie down. Nobody is to make any noise.'; } bolt(e, f); return 'She looks up. "Who are you?" she says. "Where is Mrs Dunne\'s girl?"'; }),
        by(e, 'back', 'Out through the kitchen while she is at the door.', undefined, 'discretion', 0.7, (ok) => { leave(e, false); if (ok) return 'The front door opens as the back one shuts. You hear her call out, and nobody answers.'; f.r = 'stairs'; f.x = 50; f.y = 78; bolt(e, f); return 'She is quicker with a key than you would think. She has seen the backs of you.'; }, { who: lead(e) }),
      ];
    },
  },
  widow_wakes: {
    title: 'On the stairs',
    cast: (e) => { const f = some(e, 'boss', ['asleep', 'look']); if (!f || !inside(e).length) return undefined; const m = inside(e).find((q) => q.r === 'stairs') ?? lead(e); return { f: f.id, m: m.id }; },
    text: (e) => fmt(e, 'She is standing at the turn of the stairs in a white nightgown, with one hand on the rail. She has not got her glasses on. She is looking at {m}, in {his} dark coat, under her husband\'s favourite picture. "Arthur?" she says.'),
    opts: (e) => {
      const f = F(e), m = M(e);
      return [
        { key: 'yes', label: '"Yes. Go back to sleep."', who: m, p: Math.min(0.92, 0.7 + (m.sk.presence - 5) * 0.03), run: (ok) => { if (ok) { f.st = 'asleep'; did(m, 'kind'); e.n.tally.kind++; for (const q of inside(e)) q.stuck = Math.max(q.stuck ?? 0, 20); return '"You will catch cold down there," she says. She stands a moment longer. Then she goes back, one hand on the wall, and you hear the bed. Nobody moves for some time, and it is not because of the noise.'; } f.st = 'look'; stir(e, 40); bolt(e, f); return '"Arthur is dead," she says, in a different voice.'; } },
        by(e, 'still', 'Say nothing. Be the coat stand.', undefined, 'discretion', 0.56, (ok) => { if (ok) { f.st = 'asleep'; return 'She waits for an answer. "No," she says at last, and goes back to bed.'; } bolt(e, f); return 'She comes down two more stairs, and puts out her hand, and touches {ms} face.'; }, { who: m }),
        by(e, 'take', 'Get to her before she calls out.', 'muscle', 'nerve', 0.84, (ok) => { did(m, 'cruel'); if (ok) { tie(e, f); e.n.tally.kind--; return 'She weighs nothing at all. {M} {carries|carry} her back up and {ties|tie} her hands with the cord of her own gown, and she says his name again, twice.'; } hurtFolk(e, f, m, e.rng.chance(0.3)); return 'She steps back, and there is no stair there.'; }, { who: m }),
      ];
    },
  },
  frame: {
    title: 'The frame',
    cast: (e) => { const m = inside(e).find((q) => q.r === 'stairs'); return m && unitsIn(e, 'paint') > 0 ? { m: m.id } : undefined; },
    text: (e) => fmt(e, 'The frame weighs more than {m} {does|do}. It is gilt over oak, and it is held to the wall with four brass screws the size of a thumb, and somebody painted over the screws in about 1910.'),
    opts: (e) => {
      const m = M(e), fx = fixOf(e, 'paint')!;
      return [
        by(e, 'screws', 'Take the screws out. All four.', 'mechanic', undefined, 0.8, (ok) => { m.stuck = ok ? 100 : 200; if (ok) { did(m, 'box'); return 'They come. {M} {puts|put} each one in {his} pocket, and {means|mean} to keep them.'; } stir(e, 14, 'stairs'); return 'Three come. The fourth takes as long as the other three, and complains.'; }, { who: m }),
        just('cut', 'Cut it out of the frame.', () => { fx.goods!.each = Math.round(fx.goods!.each * 0.72); fx.goods!.secs = 25; fx.goods!.bulk = 2; stir(e, 4); return 'It makes a noise like a skate on ice. It rolls up small. There is a dealer who will go white when he sees the edges, and pay you a good deal less.'; }, 'Quick, and it will cost you with the dealer.'),
      ];
    },
  },
  dance: {
    title: 'She would like to dance',
    cast: (e) => { const m = lead(e), f = some(e, 'guest', ['calm', 'busy']); return f && e.n.mode === 'guise' && inside(e).length ? { f: f.id, m: m.id } : undefined; },
    text: () => 'Somebody\'s wife has decided that you are going to dance with her. She has given her glass to a footman without looking to see if there was one there. Her husband is by the fire. He is something in the District Attorney\'s office.',
    opts: (e) => {
      const f = F(e), m = M(e);
      return [
        by(e, 'dance', 'Dance with her.', undefined, 'presence', 0.76, (ok) => { m.stuck = 80; if (ok) { stir(e, -36); f.st = 'busy'; f.until = e.n.t + 500; did(m, 'talk'); return 'You dance with her. She talks about her sister. Everybody looks at the two of you, and nobody at all is looking at the stairs.'; } stir(e, 10); e.n.tally.faces++; return 'You tread on her. She says it is quite all right, in the voice they keep for that, and asks who brought you.'; }, { who: m, hint: 'It takes you away for a minute, and everybody\'s eyes with you.' }),
        by(e, 'knee', '"Forgive me. My knee. The war."', 'talker', 'presence', 0.68, (ok) => { if (ok) { stir(e, -6); return 'She is very good about the knee. She asks which war.'; } stir(e, 20); return 'You crossed the room to get that glass a moment ago, and she watched you do it.'; }, { who: m }),
      ];
    },
  },
  expert: {
    title: 'The man from the museum',
    cast: (e) => { if (e.n.mode !== 'guise' || !inside(e).length || !unitsIn(e, 'paint')) return undefined; const f = enters(e, 'guest', 'the man from the museum', 'stairs', 'm', { brave: 8 }); const q = fixOf(e, 'paint')!; f.x = q.x; f.y = q.y + 7; return { f: f.id, m: top(e, 'talker', 'cunning').id }; },
    text: () => 'There is a man with a small beard standing in front of the painting, with five people round him. He has been explaining the light for some time. He has only got as far as the window.',
    opts: (e) => {
      const f = F(e);
      return [
        by(e, 'ask', '"But surely the better one is in the dining room?"', 'talker', 'cunning', 0.6, (ok, m) => { if (ok) { f.st = 'busy'; f.until = 1e9; f.r = 'dine'; f.x = roomOf(e, 'dine').x + 17; f.y = 70; stir(e, -12); did(m, 'talk'); return 'There is no better one in the dining room. There is a print of a stag. He is so angry about it that he takes all five of them to see.'; } stir(e, 16); return '"I hung the dining room," says the man from the museum. He would like to know where {m} studied.'; }),
        by(e, 'spill', 'Trip, with a full glass.', undefined, 'cunning', 0.74, (ok) => { if (ok) { f.st = 'busy'; f.until = e.n.t + 420; f.r = 'kitchen'; f.x = roomOf(e, 'kitchen').x + 16; f.y = 26; stir(e, -4); return 'Red, down the whole front of him. He goes to find salt, and everybody goes with him, telling him it is white wine you want for that.'; } stir(e, 18); return 'It misses him. It gets the wall, an inch from the frame, and everybody shrieks and comes to look.'; }),
        just('wait', 'Wait for him to finish.', () => { for (const m of inside(e)) m.stuck = Math.max(m.stuck ?? 0, 90); f.st = 'off'; return 'He finishes. It was a very good explanation. You find you are sorry, in a way, that nobody will be able to see the window any more.'; }, 'A minute and a half.'),
      ];
    },
  },
  photographer: {
    title: 'Hold still, please',
    cast: (e) => { if (e.n.mode !== 'guise' || !inside(e).length) return undefined; const f = enters(e, 'guest', 'the society photographer', 'draw', 'm', { brave: 7 }); return { f: f.id, m: lead(e).id }; },
    text: () => 'There is a young man with a camera, from the society page. He has got the widow, and a bishop, and he wants one more for the end of the row. "You. At the end there. Chin up."',
    opts: (e) => {
      const f = F(e), m = M(e), c = cash(e, 30);
      return [
        by(e, 'sneeze', 'Stand where he tells you, and sneeze.', undefined, 'cunning', 0.76, (ok) => { if (ok) { stir(e, -10); return 'On Sunday the page will have a widow, a bishop, and a large white handkerchief.'; } e.n.tally.faces += 3; return 'He has a very quick shutter. It is the best picture anybody has ever taken of you.'; }, { who: m }),
        { key: 'pay', label: `"My ${m.sex === 'f' ? 'husband' : 'wife'} thinks I am in Chicago." (${usd(c)})`, cost: c, run: () => { pay(e, c); f.st = 'busy'; f.until = 1e9; return 'He gives you the plate. He has a drawer full of those, he says. It pays better than the newspaper.'; } },
        just('refuse', '"Not me."', () => { stir(e, 16); return 'He looks at you with much more interest than before.'; }),
      ];
    },
  },
});
