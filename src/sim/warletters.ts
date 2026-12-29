// Letters a war or a crackdown puts on the player's desk: the night the task force was announced, the agent with a
// bookmaker's debt, the witness who lives with his mother, the prosecutor who walks to the subway alone; a car that
// slows beside you, a capo eating with his back to the door, a man from the other side at the back door, a priest
// with a message. Registered with the event system at startup (see wire.ts).
import type { CrackStance, Delegation, Person, World } from './types';
import { chron, has, isAlive, isInside, P, remember, skill, type Ctx } from './world';
import { evMonth, evOpt as opt, type EventCtx, type EventSpec } from './events';
import { first, He, he, his, him, nm } from './text';
import { members } from './outfits';
import { failedHit, murder } from './acts';
import { enlist } from './family';
import { recordLoss, sitDown, startOp } from './ops';
import { addHeat as personHeat } from './law';
import { suspect } from './informants';
import { answerRaid, theName, buyChance, buyCost, crackdownById, feedRival, hitTheLead, leanOnWitness, politicalHold, pullStrings, setStance, tryBuy, weaknessOf, OUTCOME_LABEL } from './crackdown';
import { isHiding, POSTURE_HINT, POSTURE_LABEL, setPosture } from './war';
import { offerWarJob } from './jobs';
import { PARISHES } from './data/seats';

type X = EventCtx;
const me = (c: Ctx) => c.w.people[c.w.player.charId];
const per = (c: Ctx, id: number | string | undefined) => (id === undefined || Number(id) < 0 ? undefined : c.w.people[Number(id)]);
const cdOf = (c: Ctx, x: X) => crackdownById(c.w, Number(x.cd));
const warOf = (c: Ctx, x: X) => c.w.wars.find((y) => y.id === Number(x.war));
const off = (key: string, label: string, hint: string | undefined, why: string | undefined) => ({ ...opt(key, label, hint, why), off: !!why });
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const outfitOf = (c: Ctx) => { const p = me(c); return p && p.outfitId !== null ? c.w.outfits[p.outfitId] : undefined; };
const enemy = (c: Ctx, x: X) => { const war = warOf(c, x); const o = outfitOf(c); return war && o ? c.w.outfits[war.a === o.id ? war.b : war.a] : undefined; };
const parish = (w: World, p: Person) => PARISHES[w.hoods[p.hood]?.borough ?? ''] ?? "St. Anthony's";
const streetOf = (w: World, hood: number) => w.venues.find((v) => v.hood === hood)?.street ?? 'the avenue';
const isBoss = (c: Ctx) => me(c)?.rank === 'boss';
const senior = (c: Ctx) => ['boss', 'underboss', 'consigliere', 'capo'].includes(me(c)?.rank ?? '');
const hurt = (p: Person, n: number) => { p.health = Math.max(5, p.health - n); };

// ---------------------------------------------------------------- the crackdown

const crackdown: Record<string, EventSpec> = {
  crackdown: {
    title: (c, x) => { const cd = cdOf(c, x); return cd ? cap(cd.name) : 'The crackdown'; },
    text: (c, x) => {
      const cd = cdOf(c, x); if (!cd) return '';
      const lead = P(c.w, cd.lead); const o = c.w.outfits[cd.target]; const p = me(c);
      const who = lead ? `${cap(cd.leadTitle)} ${nm(lead)}` : `The ${cd.leadTitle}`;
      const kind = lead && has(lead, 'honest') ? `People who have tried say ${lead.sex === 'm' ? 'he' : 'she'} cannot be bought.` : 'Nobody knows yet what this one costs.';
      const line = p.rank === 'boss' ? 'The men at the table are waiting to hear how you mean to meet it.' : p.rank === 'capo' || p.rank === 'underboss' || p.rank === 'consigliere' ? 'Your crew is looking at you to see whether to be frightened.' : 'At the club the old men say it has happened before, and that the ones who keep their mouths shut are the ones who come through it.';
      return `${evMonth(c)}. ${who} stood on the courthouse steps with ${cd.force.length} ${cd.level === 'federal' ? 'federal agents' : 'detectives'} behind ${lead ? him(lead) : 'him'} and named ${o?.name ?? 'your family'} as the reason. ${kind} The reason given: ${cd.why}. ${line}`;
    },
    options: (c, x) => {
      const cd = cdOf(c, x); const o = outfitOf(c);
      if (isBoss(c) && cd && o) return [
        opt('lie_low', '"We go quiet. Close what they can see."', 'Income falls. With nothing to photograph, the papers lose interest, and the inquiry loses its will.'),
        opt('buy', '"Find the man on that task force with a price."', 'Envelopes. A man inside warns you of raids and loses files.'),
        opt('feed', '"Give them somebody else."', 'There are gangs in this city who would look better in the newspapers than we do.'),
        off('strings', '"Call our friends at City Hall."', 'The mayor, the council and the editorial page can starve an inquiry.', politicalHold(c.w, o.id, cd.level) > 0.3 ? undefined : 'Nobody at City Hall owes you enough'),
        opt('fight', '"Let them come."', 'Nothing closes. People will die in the street, some of them police.'),
      ];
      if (senior(c)) return [opt('quiet', '"Close the crew\'s games for a while."', 'Less money; less to raid.'), opt('wait', '"Wait for word from the boss."')];
      return [opt('head', '"Keep your head down."', 'Less heat on you.'), opt('help', '"Tell your capo you will do whatever is needed."', 'Standing, and work on your board.'), opt('nothing', 'Say nothing to anybody.')];
    },
    auto: () => 'lie_low',
    resolve: (c, x, k) => {
      const cd = cdOf(c, x); const p = me(c); const o = outfitOf(c);
      if (!cd || cd.ended || !o) return;
      if (['lie_low', 'buy', 'feed', 'strings', 'fight'].includes(k)) return setStance(c, cd, k as CrackStance);
      if (k === 'quiet') { let n = 0; for (const v of c.w.venues) if (v.owner === o.id && v.racket && (v.manager === p.id || P(c.w, v.manager)?.capo === p.id) && !(v.closedUntil && v.closedUntil > c.w.day)) { v.closedUntil = c.w.day + 60; n++; } return n ? `${n} of your crew's places closed their doors for two months. The task force photographed locked doors.` : 'Your crew has nothing open worth closing.'; }
      if (k === 'head') { personHeat(p, -12); return 'You stopped going to the club. You went to work, came home, ate what you were given, and went to Mass on Sunday and sat in the front where the cameras could see you.'; }
      if (k === 'help') { p.standing = Math.min(100, p.standing + 3); const j = offerWarJob(c, 'crackdown'); return `Your capo looked you up and down, and grunted, and said he would remember it. He says that about most things. He is usually right.${j ? ' There is work on your board.' : ''}`; }
      return '';
    },
  },
  cd_inside: {
    title: () => 'A man with a debt',
    text: (c, x) => { const cd = cdOf(c, x); const a = per(c, x.agent); if (!cd || !a) return ''; return `${evMonth(c)}. A bookmaker who owes the family a kindness, and sweats when he says it, says that ${nm(a)} of ${cd.name} ${weaknessOf(a) ?? 'is not what the newspapers think'}. ${He(a)} would never take an envelope from a stranger. ${He(a)} might take one from a friend of a friend, in a church, in cash, in a hymnal.`; },
    options: (c, x) => { const cd = cdOf(c, x); const a = per(c, x.agent); const o = outfitOf(c); const p = me(c); const cost = cd ? buyCost(cd) : 0; return [off('buy', `"Send ${a ? him(a) : 'him'} an envelope." ($${cost.toLocaleString()}, then a monthly one)`, cd && a ? `About ${Math.round(buyChance(c.w, cd, a, p) * 100)} in 100 that ${a.sex === 'm' ? 'he' : 'she'} takes it. If not, ${a.sex === 'm' ? 'he' : 'she'} reports it.` : '', o && o.cash >= cost ? undefined : 'The family does not have it'), opt('leave', '"Leave it alone."', 'A bought man can be found out, and then he talks.')]; },
    auto: () => 'leave',
    resolve: (c, x, k) => { const cd = cdOf(c, x); const o = outfitOf(c); if (!cd || cd.ended || !o || k !== 'buy') return k === 'leave' ? 'You let it alone. The bookmaker shrugged.' : ''; return tryBuy(c, cd, o, me(c), Number(x.agent)); },
  },
  cd_witness: {
    title: (c, x) => { const wit = per(c, x.witness); return wit ? `${nm(wit)}` : 'A witness'; },
    text: (c, x) => { const cd = cdOf(c, x); const wit = per(c, x.witness); if (!cd || !wit) return ''; return `${evMonth(c)}. The grand jury in ${theName(cd.name)} case has a witness: ${nm(wit)}, who ${wit.outfitId === cd.target ? 'used to sit at your table and eat your veal' : 'saw something and has decided to remember it'}. ${He(wit)} lives on ${streetOf(c.w, wit.hood)} with ${his(wit)} mother and takes the same bus every morning, and reads the sports page standing up.`; },
    options: (c) => { const o = outfitOf(c); return [off('pay', '"An envelope and a ticket to Florida." ($1,500)', 'Most people like Florida. Some people take the envelope to the task force.', o && o.cash >= 1500 ? undefined : 'The family does not have it'), opt('scare', '"Two men outside the building, every night."', 'Nobody says a word. Some witnesses forget. Some go to the newspapers.'), opt('kill', '"The witness does not testify."', 'A dead witness is front-page news, and a federal matter.'), opt('leave', '"Leave it. Let the lawyers earn their money."')]; },
    auto: () => 'scare',
    resolve: (c, x, k) => { const cd = cdOf(c, x); const o = outfitOf(c); if (!cd || cd.ended || !o || k === 'leave') return k === 'leave' ? 'You let the lawyers worry about it.' : ''; return leanOnWitness(c, cd, o, me(c), Number(x.witness), k as 'pay' | 'scare' | 'kill'); },
  },
  cd_lead: {
    title: (c, x) => { const cd = cdOf(c, x); const lead = cd ? P(c.w, cd.lead) : undefined; return lead ? `${nm(lead)}'s mornings` : 'The man himself'; },
    text: (c, x) => { const cd = cdOf(c, x); const lead = cd ? P(c.w, cd.lead) : undefined; if (!cd || !lead) return ''; return `${evMonth(c)}. ${cd.routine ? 'Your people have done their work.' : 'A cab driver who owes the family a favour has noticed something.'} ${nm(lead)} walks from ${his(lead)} house on ${streetOf(c.w, lead.hood)} to the subway at a quarter to seven every morning, alone, with a newspaper under ${his(lead)} arm and a lunch in a paper bag. ${He(lead)} has refused a bodyguard twice. ${cap(cd.name)} is ${lead.sex === 'm' ? 'his' : 'her'} life; without ${him(lead)} it is a room full of files. The men at the table say nothing. They are waiting to see whether you will.`; },
    options: (c, x) => { const cd = cdOf(c, x); return [opt('do', '"Do it."', `If it works and nobody can tie it to you, the inquiry has no head. If they can, every family in the city pays for it.${cd?.routine ? ' You know the route; the odds are better.' : ''}`), opt('wait', '"Not yet."'), opt('never', '"Never. You do not shoot a prosecutor in this city."', 'The old men will respect it.')]; },
    auto: () => 'wait',
    resolve: (c, x, k) => { const cd = cdOf(c, x); const o = outfitOf(c); const p = me(c); if (!cd || cd.ended || !o) return; if (k === 'do') return hitTheLead(c, cd, o, p); if (k === 'never') { p.rep.honour = Math.min(100, p.rep.honour + 3); return 'You said it at the table, loud, so that everybody heard it. Some of them were relieved. One of them crossed himself and then looked around to see who saw.'; } return 'You let it sit, and picked up the bread, and passed it.'; },
  },
  cd_feed: {
    title: (c, x) => { const r = c.w.outfits[Number(x.rival)]; return r ? `A gift for the task force` : 'A gift'; },
    text: (c, x) => { const cd = cdOf(c, x); const r = c.w.outfits[Number(x.rival)]; if (!cd || !r) return ''; const where = c.w.hoods[r.turf[0] ?? 0]?.name ?? 'the city'; return `${evMonth(c)}. ${cap(r.name)} have been ${r.narcotics ? 'moving heroin' : 'running guns and numbers'} through ${where}, and they are loud about it, with new cars and a new tailor, and a man on the radio. Your people know where they keep it. A man at ${cd.name} would be very glad to know too, and would not have to be told who said so.`; },
    options: (c, x) => { const r = c.w.outfits[Number(x.rival)]; return [opt('feed', '"Give them the address."', `The task force gets a better story than you. ${r?.kind === 'family' ? 'They are a family of the table: if it is known, the table will not forgive it.' : 'If they find out who sent it, they will want blood.'}`), opt('leave', '"We do not do the government\'s work."', 'Some things are not done.')]; },
    auto: () => 'feed',
    resolve: (c, x, k) => { const cd = cdOf(c, x); const o = outfitOf(c); const r = c.w.outfits[Number(x.rival)]; if (!cd || cd.ended || !o || !r) return; if (k === 'feed') return feedRival(c, cd, o, r, me(c)); me(c).rep.honour = Math.min(100, me(c).rep.honour + 2); return 'You let it go. Some things are not done, and your father would have spat on the floor to say so.'; },
  },
  cd_strings: {
    title: () => 'A friend at City Hall',
    text: (c, x) => { const cd = cdOf(c, x); if (!cd) return ''; const f = per(c, x.who); return `${evMonth(c)}. ${f ? `${nm(f)}, who has had your envelopes,` : 'A man whose envelope you have paid'} asks to see you ${f?.sex === 'f' ? 'on a bench by the river, with a dog that belongs to somebody else. She has nothing in her hands and wants you to notice it.' : 'in a steam room, where neither of you is wearing anything that could hold a wire. He wears a towel and a gold watch, and sweats on both.'} ${cd.level === 'federal' ? `${f ? He(f) : 'He'} knows a senator who would like to ask the Justice Department why so much money is being spent in one city.` : `The council's finance committee, ${f ? he(f) : 'he'} says, could find the inquiry's budget excessive. The editorial page could ask what it has found.`} It would cost something extra.`; },
    options: (c) => { const o = outfitOf(c); return [off('pull', '"Do it." ($1,000)', 'The inquiry loses money, men and patience. An honest columnist may notice who asked.', o && o.cash >= 1000 ? undefined : 'The family does not have it'), opt('leave', '"Not now."')]; },
    auto: () => 'pull',
    resolve: (c, x, k) => { const cd = cdOf(c, x); const o = outfitOf(c); if (!cd || cd.ended || !o || k !== 'pull') return k === 'leave' ? `You thanked ${per(c, x.who) ? him(per(c, x.who)!) : 'him'}, and left first.` : ''; return pullStrings(c, cd, o, me(c)); },
  },
  cd_raid: {
    title: (c, x) => { const v = c.w.venues.find((y) => y.id === Number(x.venue)); return v ? `A raid on ${v.name}` : 'A raid'; },
    text: (c, x) => { const cd = cdOf(c, x); const v = c.w.venues.find((y) => y.id === Number(x.venue)); if (!cd || !v) return ''; return `${evMonth(c)}. The telephone at midnight, and a voice you know, whispering, with a baby crying behind it: ${cd.name} goes into ${v.name} on ${v.street} at six in the morning, with warrants and a photographer. The books are in the back. So is the money.`; },
    options: () => [opt('move', '"Move the books and the money tonight."', 'They find coffee cups and a calendar with a saint on it.'), opt('burn', '"Burn it to the ground before they get there."', 'Nothing to find, and nothing to earn for a long while.'), opt('leave', '"Let them come. There is nothing there they can use."', 'They padlock it, and whoever runs it goes downtown.')],
    auto: () => 'move',
    resolve: (c, x, k) => { const cd = cdOf(c, x); if (!cd || cd.ended) return ''; return answerRaid(c, cd, Number(x.venue), k as 'move' | 'burn' | 'leave'); },
  },
  cd_squeeze: {
    title: () => 'Two men in grey suits',
    text: (c, x) => { const cd = cdOf(c, x); const p = me(c); if (!cd) return ''; return `${evMonth(c)}. Two men in grey suits and brown shoes stopped you outside your mother's building on ${streetOf(c.w, p.hood)}. They knew your name, your capo's name and the name of the girl you took dancing on Saturday, and what she drinks. ${cap(cd.name)}, they said, would like to talk to you. You could come in by yourself, or with handcuffs. One of them held out a card.`; },
    options: (c) => { const p = me(c); return [opt('nothing', '"I don\'t know what you\'re talking about."', 'Walk away. They will remember your face.'), opt('capo', '"(Tonight) Tell your capo every word."', 'Your capo will trust you more.'), off('lawyer', '"Talk to my lawyer." ($300)', 'They lose interest in men with lawyers, a little.', p.wealth >= 300 ? undefined : 'You do not have it'), opt('card', 'Take the card.', 'Just the card. You can always throw it away. Somebody may have seen you take it.')]; },
    auto: () => 'nothing',
    resolve: (c, x, k) => {
      const p = me(c); const cd = cdOf(c, x); const capo = P(c.w, p.capo);
      if (k === 'nothing') { personHeat(p, 5); return 'You walked away. You could feel them watching you to the corner, and the back of your shirt was wet before you got there.'; }
      if (k === 'capo') { if (capo && isAlive(capo)) remember(c.w, capo.id, p.id, { kind: 'esteem', act: 'warned_boss', w: 12 }); p.standing = Math.min(100, p.standing + 2); return capo ? `${first(capo)} listened to every word, poured you a drink, and said you had done the right thing.` : 'You told the family. They remembered it.'; }
      if (k === 'lawyer') { p.wealth -= 300; personHeat(p, -6); return 'Your lawyer called them the next morning, and shouted a good deal, and charged you for the shouting. They did not call back.'; }
      if (k === 'card' && cd && p.outfitId !== null && c.rng.chance(0.4)) { suspect(c, p.outfitId, p.id, 18, 'was seen taking an agent\'s card'); return 'You put the card in your pocket. Across the street, a man from your own crew was buying a newspaper, and looking at you over the top of it.'; }
      return 'You put the card in your pocket. It is still there.';
    },
  },
  cd_end: {
    title: (c, x) => { const cd = cdOf(c, x); return cd ? `${cap(cd.name)} ${cd.outcome ? OUTCOME_LABEL[cd.outcome] : 'is over'}` : 'It is over'; },
    text: (c, x) => { const cd = cdOf(c, x); if (!cd) return ''; const last = cd.log[cd.log.length - 1]; return `${evMonth(c)}. ${last?.text ?? ''} ${cd.outcome === 'victory' ? 'The family is smaller than it was, and every man at the table knows which chairs are empty.' : 'The detectives outside your places got into their cars one morning and did not come back, and the guy at the newsstand who was paid to watch them sold his stand.'}`; },
    options: () => [opt('ok', 'Go on')],
    resolve: () => undefined,
  },
};

// ---------------------------------------------------------------- the war

const war: Record<string, EventSpec> = {
  war: {
    replaces: true,
    title: (c, x) => { const e = enemy(c, x); return `War with ${e?.name ?? 'them'}`; },
    text: (c, x) => { const wr = warOf(c, x); if (!wr) return ''; const mine = outfitOf(c); const e = enemy(c, x); const p = me(c); const fronts = (wr.fronts ?? []).map((f) => c.w.hoods[f.hood]?.name).filter(Boolean); return `${evMonth(c)}. ${cap(mine?.name ?? 'Your family')} and ${e?.name ?? 'them'} are at war over ${wr.cause}.${fronts.length ? ` It will be fought in ${fronts.join(', ').replace(/, ([^,]*)$/, ' and $1')}.` : ''} ${p.rank === 'boss' ? 'It is your war. The men are waiting to hear how you mean to fight it.' : 'Your capo has told everyone to stop sitting with their backs to doors, and to stop going to the barber at the same hour, and to stop wearing the white hat.'}`; },
    options: (c) => me(c).rank === 'boss'
      ? [opt('hit', `"${POSTURE_LABEL.hit}."`, POSTURE_HINT.hit), opt('streets', `"${POSTURE_LABEL.streets}."`, POSTURE_HINT.streets), opt('head', `"${POSTURE_LABEL.head}."`, POSTURE_HINT.head), opt('mattresses', `"${POSTURE_LABEL.mattresses}."`, POSTURE_HINT.mattresses), opt('talk', '"Send the consigliere to talk."', 'A sit-down, sooner.')]
      : [opt('ok', '"Keep your head down."'), opt('volunteer', '"Tell your capo you want work."', 'Standing, and war work on your board.'), opt('hide', '"Sleep somewhere else for a while."', 'Safer. Harder to do anything.')],
    auto: () => 'hit',
    resolve: (c, x, k) => {
      const wr = warOf(c, x); const mine = outfitOf(c); const p = me(c);
      if (!wr || wr.ended || !mine) return;
      if (k === 'talk') { sitDown(c, wr); return 'They sat down sooner than anyone expected.'; }
      if (['hit', 'streets', 'head', 'mattresses'].includes(k)) return setPosture(c, wr, mine, k as 'hit');
      if (k === 'volunteer') { p.standing = Math.min(100, p.standing + 4); const j = offerWarJob(c, 'war'); return `Your capo grunted, and said he would remember it, and slapped your face lightly, twice.${j ? ' There is work on your board.' : ''}`; }
      if (k === 'hide') { p.hiding = c.w.day + 60; return 'You moved into a room over a bakery, with a cot, a hot plate, and a picture of the Pope. Your mother brings food on Sundays and tells you about your cousins.'; }
      return '';
    },
  },
  war_ambush: {
    title: (c) => `A car on ${streetOf(c.w, me(c).hood)}`,
    text: (c, x) => { const e = enemy(c, x); const p = me(c); return `${evMonth(c)}. You are coming out of the barber's on ${streetOf(c.w, p.hood)} when a ${c.rng.pick(['Buick', 'Packard', 'Hudson', 'black sedan'])} with the back windows down slows beside you. You know the face in the back seat. It belongs to ${e?.name ?? 'the other side'}.`; },
    options: (c) => { const p = me(c); return [opt('dive', '"Through the barber\'s window."', 'Glass, and a long way down to the floor.'), off('fire', '"(Nerve) Draw and fire first."', 'If it works, the street will talk about it for a year.', skill(p, 'nerve') >= 9 ? undefined : 'Nerve 9'), opt('run', '"Run for the subway."')]; },
    auto: () => 'dive',
    resolve: (c, x, k) => {
      const { w, rng } = c; const p = me(c); const e = enemy(c, x); const wr = warOf(c, x);
      if (k === 'fire') {
        const shooters = e ? members(w, e).filter((m) => (m.rank === 'soldier' || m.rank === 'associate') && !isInside(w, m)) : [];
        const t = shooters.length ? rng.pick(shooters) : undefined;
        if (rng.chance(0.3 + skill(p, 'nerve') / 50) && t) { murder(c, p, t, { reason: 'the war', place: `on ${streetOf(w, p.hood)}` }); if (wr) recordLoss(w, wr.id, t); p.standing = Math.min(100, p.standing + 8); p.rep.menace = Math.min(100, p.rep.menace + 5); return `You fired first, twice, through the open window. The car went up on the curb. ${nm(t)} did not get out of it.`; }
        hurt(p, rng.int(25, 45)); return 'You both fired. The car drove away. You did not feel the bullet until you sat down on the curb.';
      }
      if (k === 'dive') { if (rng.chance(0.7)) { hurt(p, rng.int(3, 10)); return 'You went through the window as the first shots took the barber\'s pole. You came out of it with cuts on your hands and a customer\'s towel on your head, and the barber, God bless him, had not stopped shaving the man in the chair.'; } hurt(p, rng.int(20, 40)); return 'You went through the window, but not fast enough. The doctor took the bullet out on his kitchen table.'; }
      if (rng.chance(0.6)) { p.standing = Math.max(0, p.standing - 2); return 'You ran. They did not follow you down the stairs. Somebody on the street saw you run, and by supper it was a different street and a longer run.'; }
      hurt(p, rng.int(15, 35)); return 'You ran, and they shot at your back. You made it down the subway stairs, bleeding.';
    },
  },
  war_chance: {
    title: (c, x) => { const t = per(c, x.target); return t ? `${nm(t)}, alone` : 'A chance'; },
    text: (c, x) => { const t = per(c, x.target); const e = enemy(c, x); if (!t) return ''; return `${evMonth(c)}. ${nm(t)} of ${e?.name ?? 'the other side'} is eating alone in a restaurant on ${streetOf(c.w, t.hood)}, with ${his(t)} back to the door. ${His2(t)} driver went for cigarettes. There is a plate of linguine in front of him, and a napkin tucked in his collar. You have a pistol in your coat, and nobody has told you to use it.`; },
    options: (c, x) => { const t = per(c, x.target); return [opt('now', '"(Nerve) Do it now, yourself."', `${t && has(t, 'made') ? 'He is a made man. In a war, the table allows it.' : 'Now, before the driver comes back.'}`), opt('call', '"Call your capo from the pay phone."', 'Your capo sends somebody. You get some of the credit.'), opt('leave', 'Finish your coffee and go home.')]; },
    auto: () => 'call',
    resolve: (c, x, k) => {
      const { w, rng } = c; const p = me(c); const t = per(c, x.target); const wr = warOf(c, x); const o = outfitOf(c);
      if (!t || !isAlive(t) || !wr || wr.ended || !o) return 'The chance passed.';
      if (k === 'now') {
        if (rng.chance(0.42 + skill(p, 'nerve') / 45 - skill(t, 'cunning') / 80)) { murder(c, p, t, { reason: 'the war', place: `in a restaurant on ${streetOf(w, t.hood)}` }); recordLoss(w, wr.id, t); p.standing = Math.min(100, p.standing + 10); const boss = P(w, o.boss); if (boss && boss.id !== p.id) remember(w, boss.id, p.id, { kind: 'esteem', act: 'stood_by_me', w: 16 }); return `You walked in, walked up behind ${him(t)}, and walked out. The waiter dropped a tray and did not look up. Nobody in the restaurant could describe you afterwards, though two of them could describe your shoes. By morning the whole family knew who had done it.`; }
        failedHit(c, p, t); if (rng.chance(0.4)) hurt(p, rng.int(15, 35)); return `You missed, or ${t.sex === 'm' ? 'he' : 'she'} moved. ${nm(t)} went out through the kitchen, and knows your face now.`;
      }
      if (k === 'call') { const capo = P(w, p.capo); const shooter = members(w, o).filter((m) => (m.rank === 'soldier' || m.rank === 'associate') && !isInside(w, m) && m.id !== p.id).sort((a, b) => skill(b, 'nerve') - skill(a, 'nerve'))[0]; if (shooter && !w.ops.some((op) => !op.done && op.target === t.id && op.outfit === o.id)) { const op = startOp(c, o, 'hit', shooter, { target: t.id, war: wr.id }); if (op) op.progress = 70; } if (capo && isAlive(capo)) remember(w, capo.id, p.id, { kind: 'esteem', act: 'kicked_up', w: 6 }); return `You made the call. ${shooter ? `${first(shooter)} was on the way before you hung up.` : 'Nobody was free.'}`; }
      return 'You finished your coffee, and paid, and tipped too much. On the way out you passed close enough to touch the back of his chair, and he never looked up.';
    },
  },
  war_defector: {
    title: () => 'A man from the other side',
    text: (c, x) => { const m = per(c, x.man); const e = enemy(c, x); if (!m) return ''; return `${evMonth(c)}. ${nm(m)} of ${e?.name ?? 'the other side'} came to the back door at the kitchen end, by the garbage, with ${his(m)} hat in ${his(m)} hands and a bruise going yellow under one eye. ${He(m)} wants to come over. ${He(m)} says ${he2(m)} knows where their capos are sleeping.`; },
    options: () => [opt('take', '"Take him, and his addresses."', 'You learn where their leaders hide. A man who sells once can sell twice.'), opt('kill', '"A man who sells once sells twice."', 'He does not leave the alley. The street will know what you do to turncoats.'), opt('back', '"Send him back with a message."', 'His own people will deal with him. They will know you sent him back.')],
    auto: () => 'take',
    resolve: (c, x, k) => {
      const { w, rng } = c; const m = per(c, x.man); const wr = warOf(c, x); const o = outfitOf(c); const p = me(c); const e = enemy(c, x);
      if (!m || !isAlive(m) || !wr || wr.ended || !o || !e) return 'He was gone before you came to the door.';
      if (k === 'take') {
        const hidden = members(w, e).filter((y) => isHiding(w, y) && !(wr.found ?? []).includes(y.id));
        for (const y of hidden.slice(0, 2)) (wr.found ??= []).push(y.id);
        w.metrics.found += Math.min(2, hidden.length);
        enlist(c, o, m, p);
        remember(w, m.id, p.id, { kind: 'debt', act: 'came_over', w: 20 });
        if (rng.chance(0.15)) { const ours = members(w, o).filter((y) => isHiding(w, y)); const known = ours.slice(0, 2); for (const y of known) (wr.found ??= []).push(y.id); return `${first(m)} works for you now. ${hidden.length ? `${He(m)} gave you ${hidden.length === 1 ? 'one address' : 'two addresses'}.` : 'His addresses were old.'} Three weeks later, two of your own safe houses were shot up. Somebody had been talking in both directions.`; }
        return `${first(m)} works for you now. ${hidden.length ? `${He(m)} gave you ${hidden.length === 1 ? 'an address' : 'two addresses'}, and they were good.` : 'His addresses were old, but he is one more gun.'}`;
      }
      if (k === 'kill') { const shooter = members(w, o).filter((y) => (y.rank === 'soldier' || y.rank === 'associate') && !isInside(w, y) && y.id !== p.id)[0] ?? p; murder(c, shooter, m, { reason: 'a turncoat', place: 'in an alley' }); recordLoss(w, wr.id, m); p.rep.menace = Math.min(100, p.rep.menace + 4); return `${first(m)} did not leave the alley. Somebody put a newspaper over ${his(m)} face, out of politeness. On both sides of the war, men who had been thinking about it stopped thinking about it.`; }
      (e.grudges ??= {})[o.id] = Math.max(0, (e.grudges[o.id] ?? 0) - 8); p.rep.honour = Math.min(100, p.rep.honour + 3); remember(w, m.id, p.id, { kind: 'humiliation', act: 'sent_back', w: 16 }); return `You sent ${him(m)} back. ${cap(e.name)} will know you could have kept ${him(m)}, and did not.`;
    },
  },
  war_feeler: {
    title: () => 'A message through a priest',
    text: (c, x) => { const e = enemy(c, x); const wr = warOf(c, x); const eb = e ? P(c.w, e.boss) : undefined; const p = me(c); if (!wr) return ''; const dead = wr.losses.a + wr.losses.b; return `${evMonth(c)}. Father ${c.rng.pick(['Donnelly', 'Ruane', 'Mazzei', 'Costigan', 'Ferrante'])} of ${parish(c.w, p)} came to your house with his hat in his hands, and took off his overcoat, and was very hard to throw out. ${eb ? `${nm(eb)}` : `The other side`} would sit down, at a neutral table, if you would. ${dead ? `${dead} men are dead so far.` : 'Nobody is dead yet.'} The priest says he will pray for both of you either way, and that it will be a long prayer, and that he is not paid by the hour.`; },
    options: () => [opt('hear', '"Tell him we will hear them."', 'A sit-down now. Terms depend on who is winning.'), opt('wait', '"Tell him we are not finished."', 'The war goes on.'), opt('insult', '"Send the priest home with nothing."', 'They will take it as the answer it is.')],
    auto: () => 'hear',
    resolve: (c, x, k) => {
      const wr = warOf(c, x); const e = enemy(c, x); const o = outfitOf(c);
      if (!wr || wr.ended || !o) return;
      if (k === 'hear') { const t = sitDown(c, wr); return `They sat down. The terms: ${t}.`; }
      if (k === 'insult' && e) { (e.grudges ??= {})[o.id] = (e.grudges[o.id] ?? 0) + 20; return 'The priest went home with nothing, and a headache. On the other side they understood it perfectly, and ordered more flowers.'; }
      return 'You told the priest to pray harder, and gave him a cigar for the walk.';
    },
  },
  war_restless: {
    title: () => 'The mattresses',
    text: (c) => { const o = outfitOf(c); const men = o ? members(c.w, o).filter((m) => m.rank === 'soldier' && m.id !== me(c).id) : []; const m = men.length ? c.rng.pick(men) : undefined; return `${evMonth(c)}. Nine weeks over the laundry. The place smells of soap and old socks. The men play cards for matchsticks, fight over the radio, eat out of cans, and talk about their wives, whom they have never loved so much. ${m ? `${nm(m)} put ${his(m)} fist through a wall last night.` : 'Somebody put his fist through a wall last night.'} They want to go home, or they want to go out and shoot somebody, and they do not much care which.`; },
    options: () => [opt('home', '"Let them go home for Sunday dinner."', 'They will love you for it. Somebody may be waiting outside one of those houses.'), opt('keep', '"Nobody leaves."', 'Safe, expensive, and the men will remember who kept them there.'), opt('work', '"Give them work. Tonight."', 'Go after their men. The mattresses end.')],
    auto: () => 'keep',
    resolve: (c, x, k) => {
      const { w, rng } = c; const wr = warOf(c, x); const o = outfitOf(c); const p = me(c);
      if (!wr || wr.ended || !o) return;
      if (k === 'home') { o.mattresses = undefined; for (const m of members(w, o)) if (m.rank === 'soldier' && m.id !== p.id && rng.chance(0.3)) remember(w, m.id, p.id, { kind: 'esteem', act: 'listened', w: 6 }); const e = enemy(c, x); if (e && rng.chance(0.25)) { const ours = members(w, o).filter((m) => m.rank === 'soldier' && !isInside(w, m) && m.id !== p.id); const theirs = members(w, e).filter((m) => m.rank === 'soldier' && !isInside(w, m)); if (ours.length && theirs.length) { const v = rng.pick(ours); murder(c, rng.pick(theirs), v, { reason: 'the war', place: 'outside his mother\'s house' }); recordLoss(w, wr.id, v); return `They went home. ${nm(v)} was shot on ${his(v)} mother's front steps with a plate of food in ${his(v)} hands.`; } } return 'They went home, and came back on Monday fat, rested, and ready, and one of them had a new tie from his sister.'; }
      if (k === 'work') { return setPosture(c, wr, o, 'hit'); }
      for (const m of members(w, o)) if (m.rank === 'soldier' && m.id !== p.id && rng.chance(0.2)) remember(w, m.id, p.id, { kind: 'slight', act: 'kept_waiting', w: 5 });
      o.cash -= 500;
      return 'Nobody left. The radio went out the window on Thursday, followed by a chair, and by Friday somebody was frying eggs on the iron.';
    },
  },
};
const he2 = (p: Person) => (p.sex === 'm' ? 'he' : 'she');
const His2 = (p: Person) => (p.sex === 'm' ? 'His' : 'Her');

export const WAR_LETTERS: Record<string, EventSpec> = { ...crackdown, ...war };
export const WAR_DOMAINS: Record<string, keyof Delegation> = {
  crackdown: 'law', cd_inside: 'law', cd_witness: 'law', cd_lead: 'law', cd_feed: 'law', cd_strings: 'law', cd_raid: 'law', cd_end: 'notices',
  war: 'war', war_defector: 'war', war_feeler: 'war', war_restless: 'war',
};
export const WAR_CHOOSERS: Record<string, (c: Ctx, x: X) => string | undefined> = {
  crackdown: (c) => { const o = outfitOf(c); if (!isBoss(c) || !o) return undefined; const cd = (c.w.crackdowns ?? []).find((y) => !y.ended && y.target === o.id); if (!cd) return 'lie_low'; return politicalHold(c.w, o.id, cd.level) > 0.6 ? 'strings' : o.cash > 8000 ? 'buy' : 'lie_low'; },
  cd_inside: (c, x) => { const o = outfitOf(c); const cd = cdOf(c, x); return o && cd && o.cash > buyCost(cd) * 3 ? 'buy' : 'leave'; },
  cd_witness: (c) => has(me(c), 'cruel') ? 'kill' : 'scare',
  cd_lead: () => 'wait',
  cd_feed: (c, x) => { const r = c.w.outfits[Number(x.rival)]; return r && r.kind !== 'family' ? 'feed' : 'leave'; },
  cd_strings: (c) => { const o = outfitOf(c); return o && o.cash > 3000 ? 'pull' : 'leave'; },
  cd_raid: () => 'move',
  war: (c) => isBoss(c) ? 'hit' : 'ok',
  war_defector: () => 'take',
  war_feeler: (c, x) => { const wr = warOf(c, x); const o = outfitOf(c); if (!wr || !o) return 'hear'; const mine = wr.a === o.id ? wr.losses.a : wr.losses.b, theirs = wr.a === o.id ? wr.losses.b : wr.losses.a; return mine >= theirs ? 'hear' : 'wait'; },
  war_restless: () => 'keep',
};
void chron;
