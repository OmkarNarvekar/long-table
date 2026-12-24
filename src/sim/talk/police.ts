// Policemen across a table. They have a voice of their own, and a captain has the one thing they all want sooner or later:
// an arrest with a face on it before the figures are read out. What can be given to him is the Department's (force/collar.ts),
// so it costs the same here as on the page of the Law, and his numbers, his trust and his debt are the same numbers.
import type { Person, Seat, World } from '../types';
import { has, isLawman } from '../world';
import { He, he, his } from '../text';
import { desks, deskById, mine, seePre } from '../force/kit';
import { give, givesFor } from '../force/collar';
import { registerVoice, registerWants, VOICE_RULES, type Bank } from './kit';

const deskOf = (w: World, x: Person): Seat | undefined => desks(w).find((s) => s.holder === x.id);
const POLICE = new Set(['patrolman', 'sergeant', 'detective', 'captain']);
const isPolice = (w: World, x: Person) => isLawman(w, x) && (POLICE.has(x.role) || !!deskOf(w, x));

registerWants([{
  kind: 'arrest',
  gen: (w, x) => {
    const s = deskOf(w, x);
    if (!s || !mine(w)) return undefined;
    const need = seePre(w, s).need;
    return need >= 45 ? { n: s.id, bad: 1 + Number(need >= 62) + Number(need >= 80) } : undefined;
  },
  weight: () => 5,
  met: (w, _x, t) => { const s = deskById(w, t.n), z = s && seePre(w, s); return !!z && (z.need < 30 || (z.gave ?? -1) >= t.since); },
  gone: (w, x, t) => deskById(w, t.n)?.holder !== x.id || !mine(w),
  what: () => 'an arrest with a face on it',
  line: (_w, x, t) => (t.bad >= 3
    ? `The figures are read out at the end of the month, with the names, and ${his(x)} are the worst in the city. ${He(x)} wants a man in handcuffs, and ${he(x)} has stopped being particular about which.`
    : `${He(x)} wants an arrest before the figures are read out. It should have a face on it, and it should be able to stand up for the photograph.`),
  ways: (w, _me, _x, t) => {
    const s = deskById(w, t.n);
    if (!s) return [];
    return givesFor(w, s).filter((g) => g.key !== 'gift').map((g) => ({
      key: g.key, label: g.label, hours: 1, block: g.block, subs: g.subs?.map((q) => ({ key: q.key, label: q.label, hint: q.hint })),
      hint: g.cost ? `$${Math.round(g.cost).toLocaleString('en-US')}. ${g.hint}` : g.hint,
      run: (c, _a, _b, _u, sub) => give(c, s, g.key, sub),
    }));
  },
  word: () => 60,
}]);

const cop: Bank = {
  open_friend: ["I've got my coat on so I can say I was just leaving. Sit.", "You're late. I'd written down that you were never here, and now I'll have to change the time."],
  open_warm: ["I'm off duty. The coat's on duty. Don't talk to the coat.", "There's a sergeant who'd pay to see this. Sit where he can't."],
  open_even: ["Keep your hands on the table, would you? It isn't for me. It's the waitress, she worries.", "I've got half an hour and a dead horse on the avenue. Go ahead.", "Is it raining? I only ask because I'm out in it until six."],
  open_cool: ["I'm having a coffee. You're a man at the same table. That's all this is.", "If it's a complaint, there's a form. It's blue."],
  open_hard: ["I've got your name on a card. I brought it. I thought you'd like to see how we spell it.", "I could do this downtown, with a light in your face. The coffee's worse."],
  open_fear: ["Not so loud. The fellow by the door goes bowling with my lieutenant.", "Two minutes. Then I was asking you for directions."],
  open_above: ["I've got sixty men and every one of them has a bad back. What's wrong with you?", "Take the hard chair. The soft one's evidence."],
  open_below: ["You're sending a car for me now? The whole front desk saw the car.", "They told me to come and I came. I'd like it if they didn't tell me in front of the horses."],
  open_again: ["Twice in a month. They'll think I'm courting."],
  end_well: ["You go out the front. I'll go through the kitchen. The cook thinks I'm from the Board of Health."],
  end_cool: ["You were never here. I was hardly here myself."],
  end_badly: ["Mind how you drive home."],
  work_good: ["Eleven hours on a corner, watching a door. It was the wrong corner. The right one had a fire.", "I pulled a man out of the river on Tuesday. He wanted to know who was going to pay for his hat."],
  work_bad: ["It's police work. You wouldn't care for it. There's a lot of walking towards things."],
  praise_good: ["I had a letter from the mayor once, and it wasn't as nice as that. It was about where I'd parked."],
  praise_bad: ["That's what they say to me through the bars."],
  quiet_good: ["Four minutes and nobody's shouted my name. Don't move. You'll scare it."],
  drink_good: ["I'm not on duty until I've finished it."],
  drink_bad: ["Not in uniform. They can see the buttons from across the street."],
  joke_good: ["I'm going to tell that one to a man in a cell. He's got nowhere to go."],
  joke_bad: ["I've arrested the fellow in that joke. He cried."],
  health_good: ["It's my feet. Nobody tells you. They show you the gun and the badge, and nobody says a word about feet."],
  want_shut: ["What am I after? You. Generally speaking. It's up on the wall.", "You ask that like a man who's got it in his pocket."],
  want_half: ["It's getting on for the end of the month. They put the figures up at the end of the month. I'll say no more than that."],
  want_none: ["A chair that goes back, and a quiet Saturday. You can't get me either one."],
  want_lie: ["I've got a badge and a pair of boots. What else would I want?"],
  want_arrest: [
    "The commissioner reads the figures out loud. Out loud, in a room, with your name in front. I need a face, and I need it before the month's out.",
    "I want somebody in handcuffs on the steps, at ten in the morning, when the light's good. I'm not proud about who.",
    "Get me an arrest. I don't care if he did it. He'll have done something.",
  ],
  press_good: ["You know you're leaning on a policeman? I'm only asking. It's usually me that does it."],
  press_bad: ["Say that again, and go slower. I like to get it down word for word."],
  press_laugh: ["I've had that done to me by professionals."],
  accuse_clean: ["Me? I've got a clean sheet. I've got it at home, in a frame."],
  accuse_dirty: ["You want to be careful, asking a policeman that. He might ask you one."],
  sorry_good: ["Forget it. I've already lost the paperwork."],
  sorry_bad: ["You can say sorry. I'll put it in the file with the rest of it."],
  no_good: ["Fair enough. I ask, you say no, and nobody's under arrest."],
  no_bad: ["No. All right. I'll be seeing you, then. I mean that. I'll be outside."],
  you_good: ["You're the only one of them who's ever asked how the feet are."],
  you_even: ["You're a card in a drawer. It's a thin card, so far."],
  you_bad: ["I've got a man who does nothing but you. He's getting very good at it."],
  tell_none: ["Nothing that I'd tell a man at your address."],
  about_shut: ["Ask me that with a lawyer in the room. His lawyer."],
  heard_none: ["If I'd heard anything I'd have had to write it down."],
  ask_yes: ["All right. On Thursday I'll be looking at my shoes from nine until ten. What you do about it is up to you."],
  ask_no: ["I can't do it. I could, and then there'd be another man in my chair, wondering how."],
  ask_never: ["I'm going to finish this cup, and when I get to the bottom of it you never said that."],
  ask_price: ["Did I say no? I said my roof leaks."],
  word_good: ["I'd take your word before I'd take most people's signature. Don't tell them that at the precinct."],
  glad: ["That's handsome of you. I never saw you, and you look very well."],
  sour: ["I've locked up people I liked better than you. I'm only mentioning it."],
  pay_good: ["What's this? No, don't tell me. If you tell me, I'll know."],
  pay_bad: ["Pick that up. Go on, pick it up. There's a mirror behind that bar, and half my precinct drinks in it."],
};
registerVoice('cop', cop);
VOICE_RULES.unshift((w, x) => (isPolice(w, x) && !has(x, 'hotblooded') ? 'cop' : undefined));
