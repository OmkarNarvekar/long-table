// The Telling: twice a year the oldest at the table tells what was done to the family. It is one story for forty years, so every time it is told
// from another side: by the feast, by who is there and who isn't, by how long ago it was, and by what has become of the one who did it. A letter
// takes one opening, one way of telling it, and one last look round the table. When nobody older is left, the player tells it himself.
import { anew } from '../../again';
import { dateOf, MONTHS, YEAR, yearOf } from '../../calendar';
import type { Cast, Ref } from '../../director';
import { Later, NotePart, PersonPart } from '../../directors/parts';
import { blamed, heavyGrievances, letStoryRest, performTelling, tellerOf } from '../../memory';
import { mark } from '../../scenekit';
import { memoryLine, numberWord } from '../../text';
import type { Memory, Person } from '../../types';
import { tellingOccasion } from '../../variety';
import { age, has, houseMembers, isAlive, isInside, kinLabel, P, type Ctx } from '../../world';
import { Slight } from '../results';
import { addWords, speak, type Line } from '../say';
import type { Stage, When } from '../stage';
import { FamilyCard } from './card';

/** Whatever is worked out as the table is laid. */
const given = () => new NotePart(() => '');
/** Somebody whom only the story puts at this table, so another letter can have him the same week. `evenDead`: he needn't be alive. */
class Named extends Later {
  readonly sole = false;
  constructor(private readonly evenDead = false) { super(); }
  there(c: Ctx, who: Ref | undefined) { return this.evenDead ? who !== undefined && who !== '' : super.there(c, who); }
  holds(c: Ctx, who: Ref, so: Cast) { return this.evenDead || super.holds(c, who, so); }
}

// ---------------------------------------------------------------- what is so at the table this year

const at = (s: Stage) => houseMembers(s.w, s.you.houseId).filter((p) => !isInside(s.w, p) && p.id !== s.you.id && p.id !== s.x.elder);
const ago = (s: Stage) => (s.w.day - s.n('day')) / YEAR;
const same = (s: Stage) => s.x.foe === s.x.doer && s.there('foe');
type Ask = (s: Stage) => boolean;
/** Somebody older tells it, or it has come down to the player. */
const theirs: Ask = (s) => !s.x.mine, mine: Ask = (s) => !!s.x.mine;
/** In one family it is told at the graves, in the spring. */
const graves: Ask = (s) => s.x.holiday === 'Qingming', table: Ask = (s) => !graves(s);
const feast = (...f: string[]): Ask => (s) => f.includes(String(s.x.holiday));
const years = (from: number, to: number): Ask => (s) => yearOf(s.w.day) >= from && yearOf(s.w.day) <= to;
const again: Ask = (s) => s.n('n') >= 1, often: Ask = (s) => s.n('n') >= 2;
const killed: Ask = (s) => s.x.act === 'killed_kin' && s.there('dead'), placed: Ask = (s) => killed(s) && !!s.x.at;
const long: Ask = (s) => ago(s) >= 6, fresh: Ask = (s) => ago(s) < 2.5;
const young = (s: Stage, to: number) => at(s).filter((p) => age(s.w, p) >= 4 && age(s.w, p) <= to).length;
const kidTo = (n: number): Ask => (s) => { const k = s.p('kid'); return s.there('kid') && !!k && age(s.w, k) <= n; };
const several: Ask = (s) => at(s).length >= 3, alone: Ask = (s) => !at(s).length;
/** The player works for the man, or with him. */
const colleague: Ask = (s) => same(s) && s.you.outfitId !== null && s.p('foe')!.outfitId === s.you.outfitId && !isInside(s.w, s.p('foe'));
/** The last time, the player wouldn't have it told. */
const rested: Ask = (s) => { const m = s.w.player.marks ?? {}; return m['telling:rest'] !== undefined && m['telling:rest'] > (m['telling:told'] ?? -1e9); };
const once = (k: string): Ask => (s) => s.w.player.marks?.[`telling:${k}`] === undefined;
const older: Ask = (s) => { const d = s.p('dead'); return killed(s) && !!d && age(s.w, s.p('elder')!) > age(s.w, d) + 1; };

/** The dead, by what they were to the player, or else to whoever tells it. */
function whom(s: Stage): string {
  const v = s.p('dead'), e = s.p('elder')!; if (!v) return 'one of ours';
  const you = kinLabel(s.w, s.you, v), theirs_ = kinLabel(s.w, e, v);
  return you ? `your ${you} ${v.first}` : theirs_ ? `${e.first}'s ${theirs_} ${v.first}` : `${v.first} ${v.last}`;
}
const RANKS: Record<string, string> = { boss: 'a boss', underboss: 'an underboss', consigliere: 'a consigliere', capo: 'a capo' };
addWords({
  tlwho: whom,
  tlat: (s) => String(s.x.at ?? ''), tlyear: (s) => String(yearOf(s.n('day'))),
  tlday: (s) => { const d = dateOf(s.n('day')); return `a ${['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][d.wd]} in ${MONTHS[d.m]}`; },
  tlage: (s) => numberWord(Math.floor(age(s.w, s.p('dead')!))),
  tlthen: (s) => numberWord(Math.max(1, Math.floor((s.n('day') - s.p('elder')!.born) / YEAR))),
  tlwit: (s) => numberWord(s.n('wit')),
  tldied: (s) => String(yearOf(s.p('doer')!.died ?? s.w.day)),
  tlrank: (s) => RANKS[s.p('foe')!.rank] ?? 'a big man',
});

// ---------------------------------------------------------------- how it begins

const OPEN: Line[] = [
  [[theirs, table, 'kid', again], `The table is cleared and the children are told to sit still. {elder.full} pours the last of the {drink} and starts, the way {elder.he} always starts, with the year: {tlyear}.`],
  [[theirs, table, again], `The dishes are in the sink and the men have loosened their belts. {elder.full} taps a spoon on a glass, and the room goes quiet, because everybody knows what comes now.`],
  [[theirs, table, years(1925, 1952)], `Somebody turns off the radio. {elder.full} has had exactly enough {drink}, and looks around the table at every face, one by one, counting who is missing, and then begins with the year: {tlyear}.`],
  [[theirs, table, 'kid', often, long, (s) => !graves(s) && s.x.holiday !== 'the winter solstice'], `Every {holiday} it is the same story, and every year the children who have heard it mouth the words along with {elder.full}, and every year {elder.he} tells it like the first time, with the pauses in the same places.`],
  [[theirs, table, killed, long], `There was {sunday}, and now there are crumbs and a candle end. {elder.full} takes out the old photograph with the torn corner and props it up where everyone can see it, and begins.`],
  [[theirs, table, killed, 'kid'], `{kid} asks why there's always an empty chair. You could have heard a fork go down. {elder.full} puts {elder.his} glass of {drink} on the floor, where it won't be knocked, and tells {kid.him}. It was {tlyear}.`],
  [[theirs, table, feast('Christmas', 'Hanukkah', `New Year's Eve`, 'the winter solstice')], `It's snowing hard, and nobody can go home. {elder.full} has been waiting for that. “Since you're here,” {elder.he} says, and it's {tlyear} again, in a kitchen smaller than this one.`],
  [[theirs, table, feast('Easter', 'Passover')], `The rain has found the hole in the gutter, and nobody wants to be the first to go home in it. {elder.full} turns {elder.his} chair round to face them all. It was raining in {tlyear} too, {elder.he} says.`],
  [[theirs, table], `They thought that {elder.full} was asleep. {elder} wasn't asleep. {elder.He} says the name of the year with {elder.his} eyes still shut: {tlyear}. Somebody's hand stops over the nuts.`],
  [[theirs, table], `There was an argument about a coat, and then about money, and then {elder.full} hit the table once with a flat hand. “I'll tell you what we lost,” {elder.he} says. “It was {tlyear}.”`],
  [[theirs, table, years(1953, 2019)], `There's a game on in the next room with the sound turned down, and nobody has been fooled by that. {elder.full} goes and stands in front of the set until they've all come back to the table.`],
  [[theirs, table, years(2006, 2019)], `{elder.full} goes round with the bread basket, and everybody puts a telephone in it. {elder.He} puts the basket on top of the refrigerator, beside the good scissors, and sits down again.`],
  [[theirs, years(1964, 1998), 'kid', (s) => !kidTo(8)(s)], `{kid} has brought a tape recorder home from school. The class is collecting old people. {elder.full} asks whether it's on, and asks again, and then gives it {elder.his} full name and the year: {tlyear}.`],
  [[theirs, table, 'kid'], `{kid} wants to know whose initials are on the big spoon. {elder.full} takes it out of {kid.his} hand and looks at it, and round the table people put down what they were eating.`],
  [[theirs, table], `{elder.full} won't have it told over food. {elder.He} waits for the last plate to go out, wipes {elder.his} place with {elder.his} own napkin, and puts both hands flat on the cloth.`],
  [[theirs, table, 'mate'], `Your {mate.wife} has reached for the coffee pot twice, to show how late it is. {elder.full} has seen it twice. {elder.He} moves {elder.his} cup out of range and begins with the year: {tlyear}.`],
  [[theirs, table, 'other'], `{elder.full} and {other} have been at it since the soup about whose turn it is to tell it. {elder} wins, by starting.`],
  [[theirs, rested], `Last time you told {elder.him} to let it rest. {elder.full} has thought about that since. This year {elder.he} doesn't look at you for leave. {elder.He} folds {elder.his} handkerchief, puts it away, and begins.`],
  [[theirs, table, 'gone', again], `There's one plate fewer. It was always {gone} who got {elder.him} going, by asking whether it had rained that day. This year {elder.full} has to ask it {elder.self}.`],
  [[theirs, table, 'cell'], `A plate has been filled for {cell}, who can't come and won't for some time, and nobody is to sit in front of it. {elder.full} waits until it's been covered with another plate. Then {elder.he} starts.`],
  [[theirs, table, years(1920, 1932)], `The wine is against the law, and there's a second gallon of it under the table. {elder.full} fills the glass of everybody who's old enough, and then of everybody.`],
  [[theirs, table, years(1931, 1936), long, (s) => s.you.wealth < 3000], `The roast is a chicken this year, and no great size, and nobody has said so. {elder.full} says that they ate worse in {tlyear}, and then of course {elder.he} has to tell them why.`],
  [[theirs, table, years(1943, 1945)], `There's been a quarrel over the butter, which is rationed, and a silence over the coffee, which is chicory. Into the silence {elder.full} puts the year: {tlyear}.`],
  [[theirs, table, 'tot'], `The coats are on the bed, {tot} is asleep on the coats, and so nobody is leaving. {elder.full} has the whole table where {elder.he} wants it.`],
  // the spring
  [[theirs, feast('Easter'), kidTo(11)], `The lamb is down to the bone, and {kid} has been caught under the table with the sugar eggs. {elder.full} lets {kid.him} keep them. {elder.He} wants quiet, and that's the price of it.`],
  [[theirs, feast('Easter'), 'catholic', several], `They've all come from Mass in new shoes, and they've all taken them off under the table. {elder.full} keeps {elder.his} on for this.`],
  [[theirs, feast('Easter'), 'catholic'], `{elder.full} has worn the palm cross on {elder.his} chest since last Sunday. {elder.He} unpins it, lays it on the cloth and puts it straight with one finger. That's the sign to sit down.`],
  [[theirs, feast('Easter', 'Passover')], `It's warm enough to have the window open. Somebody across the way is learning the trumpet. {elder.full} gets up, shuts the window on him, and sits down again with the year ready: {tlyear}.`],
  [[theirs, feast('Passover'), killed, 'kid'], `{kid} has asked the four questions and been given the four answers. Then {kid.he} asks one that isn't in the book: who's that in the photograph? {elder.full} shuts the book on {elder.his} finger, to keep the place.`],
  [[theirs, feast('Passover')], `They've done the plagues, with a drop of wine on the plate for each. {elder.full} puts {elder.his} finger in the glass again and makes an eleventh.`],
  [[theirs, feast('Passover')], `The door has been opened for the prophet, and there was nobody there but the cat from downstairs. {elder.full} shuts it, turns the key, and comes back to the table with the year: {tlyear}.`],
  [[theirs, feast('Passover')], `It says in the book that you're to tell it to your children. {elder.full} has finished with Egypt by nine o'clock, and moves on to {tlyear}.`],
  // the winter
  [[theirs, feast('Christmas'), years(1920, 1945)], `The tree has been lit, admired, and put out again on account of the curtains. {elder.full} draws {elder.his} chair in to where the light was.`],
  [[theirs, feast('Christmas'), kidTo(9)], `There's wrapping paper up to the ankles, and {kid} has a tin drum. {elder.full} waits until it has been taken away from {kid.him}, and waits until it has been taken away from {kid.him} again.`],
  [[theirs, feast('Christmas')], `The singers from the parish have been, and have been paid to move along to the next house. {elder.full} watches them to the corner. Then {elder.he} pulls down the blind and says that it was {tlyear}.`],
  [[theirs, feast('Christmas', 'Nochebuena')], `The oranges have come out, and the hard ribbon candy that no one likes. {elder.full} takes a piece, for something to hold. {elder.He} says that there wasn't any in {tlyear}.`],
  [[theirs, feast('Hanukkah'), 'kid'], `The candles have burned down to the brass, and {kid} has won everybody's nuts. {elder.full} takes the top out of {kid.his} hand and lays it on its side.`],
  [[theirs, feast('Hanukkah')], `They've been frying since four o'clock, and the windows are blind with it. {elder.full} draws a street on the glass with one finger, and a door, and a mark beside the door.`],
  [[theirs, feast('Hanukkah')], `The tune goes wrong where it goes wrong every year. When the rest of you sit down {elder.full} stays standing, with the match still in {elder.his} hand.`],
  [[theirs, feast(`New Year's Eve`)], `It's twenty to twelve, and {elder.full} says that there's time. There isn't, and the whole table knows it, and the glasses are filled anyway.`],
  [[theirs, feast(`New Year's Eve`)], `The old year has been seen out, with a glass for every bad thing in it. {elder.full} holds {elder.his} out again. {elder.He} has another year to see out, {elder.he} says: {tlyear}.`],
  [[theirs, feast(`New Year's Eve`), (s) => young(s, 24) > 0], `The young ones want to go up on the roof for the whistles. {elder.full} has the key to the roof. {elder.He} puts it on the cloth in front of {elder.him}, and begins.`],
  [[theirs, feast('the winter solstice'), several], `The sweet dumplings have gone round, one for each year of your age, and the old ones have begged off at ten. {elder.full} pushes {elder.his} bowl away with three still in it.`],
  [[theirs, feast('the winter solstice')], `It's the longest night of the year, and {elder.full} says that there's time for all of it.`],
  [[theirs, feast('the winter solstice'), several], `The shutters came down at three for once, and everybody is at one table. {elder.full} counts them. Then {elder.he} counts them again, with the ones who aren't there.`],
  [[theirs, feast('Nochebuena')], `The pig has been round three times and the dominoes are out. {elder.full} keeps {elder.his} hand on the lid of the box.`],
  [[theirs, feast('Nochebuena')], `There's a neighbour with a guitar, who only knows the one song. {elder.full} asks him for it once more, very politely, out in the hall, and shuts the door behind him.`],
  [[theirs, feast('Nochebuena'), kidTo(12)], `It's gone two in the morning, the {drink} is low, and {kid} is asleep in the coats. {elder.full} has {kid.him} woken up for it.`],
  // at the graves
  [[theirs, graves, killed], `The weeds are out, the stone has been washed, and the oranges are in a row. {elder.full} lights the paper money. While it burns {elder.he} tells the young ones who it's for.`],
  [[theirs, graves, several], `It rains, as it does every year for this, and there are more of you than umbrellas. {elder.full} stands out in it with nothing on {elder.his} head, so that nobody else can very well complain, and begins with the year: {tlyear}.`],
  [[theirs, graves], `The chicken has been offered, and now it can be eaten, off newspaper, on the grass. {elder.full} doesn't sit. {elder.He} reads the names off the stone, and then says one that isn't on it.`],
  [[theirs, graves], `The gatekeeper wants everybody out by five. {elder.full} gives him a dollar and tells him to go and have some tea.`],
  [[theirs, graves, 'kid', killed, (s) => !kidTo(6)(s)], `{kid} has been running between the rows, and is fetched back by the ear. “You can read,” says {elder.full}. “Read me that.” {kid} reads it out: {dead}, and the year, {tlyear}.`],
  // it has come down to him
  [[mine, table, once('first')], `There's nobody older left at the table. They look at you. You tap a glass with a spoon, the way it was always done, and you're surprised at how fast it gets quiet.`],
  [[mine, table, 'mate'], `You said that you'd be short this year. You've got as far as {tlyear}, and your {mate.wife} has already gone to see about the coffee.`],
  [[mine, table, 'kid'], `{kid} asks for it. Nobody ever had to ask for it when you were the one on the floor.`],
  [[mine, table], `You look round the table at every face and count who's missing. You know whose habit that was.`],
  [[mine, table], `You've had exactly enough {drink}. You move the salt and the bread, so that there's room for your hands, and say the year: {tlyear}.`],
  [[mine, table, several], `They've started looking for their coats. “Sit,” you say. You know who used to say it like that, and they do what you did. They sit.`],
  [[mine, 'kid', often], `You start with the year. {kid} says it along with you: {tlyear}.`],
  [[mine, rested], `Last time you let it go by, and it's been on your mind since, like a gas tap. This year you put down your fork and say that it was {tlyear}.`],
  [[mine, table, 'cell'], `There's a plate covered with another plate, for {cell}, who can't come. You wait until everybody has finished looking at it. Then you begin.`],
  [[mine, graves, killed], `You pull the weeds yourself. When the stone's clean you stand up, which takes longer than it did, and tell them who's under it, and why.`],
  [[mine, graves], `The paper money won't light in the wind. You do it with your back to them, and you've begun before you turn round.`],
  [[mine, graves], `Somebody has peeled an orange, and it's gone round, and there's nowhere to put the peel. You put it in your pocket and say that it was {tlyear}.`],
];

// ---------------------------------------------------------------- the story, from another side

/** What nobody had heard before can only be said once. Its name is the mark that it leaves. */
const SECRET: Record<string, readonly [When, string]> = {
  tooth: [[theirs, killed, often, long, once('tooth')], `{doer.full} killed {tlwho} {tlat} in {tlyear}. They could all say that part in their sleep. Then {elder.he} puts something in. {elder.He} was meant to have been there, {elder.he} says, and had stayed home with a tooth. Nobody has ever heard about the tooth.`],
  dollars: [[theirs, killed, often, long, once('dollars')], `{doer.full} killed {tlwho} {tlat} in {tlyear}. This year there's a bit more of it. The last thing that {elder} said to {dead.him} that morning was that {dead.he} owed {elder.him} two dollars. “{dead.He} did, too,” says {elder}, and has some trouble with {elder.his} collar.`],
  door: [[theirs, placed, often, long, once('door')], `{doer.full} wasn't alone, it turns out. {Tlat}, in {tlyear}, when {tlwho} was killed, some other man kept the way clear. {elder} has always known who. “He's eaten at this table,” {elder.he} says, and won't give the name, and takes an olive.`],
  hat: [[mine, killed, (s) => s.n('day') - s.you.born > 14 * YEAR, once('hat')], `You were {tlthen} when {doer.full} killed {tlwho} {tlat}. You'd had words with {dead.him} that morning, over nothing, over a hat. This year you put the hat in.`],
};
const STORY: Line[] = [
  [killed, `{doer.full} killed {tlwho} {tlat} in {tlyear}. The family set a place at the table for the dead, and a long memory for the rest.`],
  [[placed, (s) => s.n('wit') >= 3], `{doer.full} killed {tlwho} {tlat} in {tlyear}, with {tlwit} people looking on. The police asked every one of them. All {tlwit} had been tying a shoe.`],
  [[theirs, placed, long, (s) => s.p('dead')!.sex === s.p('elder')!.sex], `There were eleven dollars in {dead}'s pocket, and a ticket from the shoe repair. {doer.full} had killed {dead.him} {tlat}, in {tlyear}, and the shoes were ready on the Thursday. {elder} went and got them. {elder.He} has them on.`],
  [[theirs, killed, long], `{doer.full} killed {tlwho} {tlat} in {tlyear}, and then sent flowers. White ones. {elder} can tell you what they cost, because {elder.he} took them back to the shop and asked.`],
  [[theirs, killed, 'other'], `{doer.full} killed {tlwho} {tlat} in {tlyear}. {elder} says that it was raining. {other} says that it was dry as a bone, and that {elder} is thinking of the funeral. It takes ten minutes to get them past the weather.`],
  [[theirs, placed, often, long], `{doer.full}, {tlwho}, {tlat}, {tlyear}. The first time you heard it {doer} was alone. Then there was a man with {doer.him}. This year there are four of them, and a boy on the corner to whistle.`],
  [[theirs, placed, often], `It's short this year. “{doer.full},” {elder.he} says. “{Tlat}.” {elder.He} drinks to {dead}, cracks a walnut, and looks at what's in it.`],
  [[theirs, killed, 'kid', same, (s) => !isInside(s.w, s.p('foe'))], `{doer.full} killed {tlwho} {tlat} in {tlyear}. {kid} asks where {doer.he} is now. “{doer.hood},” says {elder}. “{doer.He}'s {doer.age}. {doer.He} looks well.”`],
  [[killed, colleague], `{doer.full} killed {tlwho} {tlat} in {tlyear}. You look at your plate. You had coffee with {doer} on Tuesday, and {doer.he} paid.`],
  [[theirs, killed, (s) => !same(s)], `{doer.full} killed {tlwho} {tlat} in {tlyear}. {doer.He}'s been in the ground since {tldied} {doer.self}. {elder} mentions it the way you'd mention that a shop had closed.`],
  [[theirs, killed, 'foe', (s) => !same(s) && s.p('doer')!.children.includes(Number(s.x.foe))], `{doer.full} killed {tlwho} {tlat} in {tlyear}. {doer} is dead. There's a {foe.son}, {foe}, and {elder} goes over what {foe.he} looks like, twice, for the ones at the end of the table.`],
  [[theirs, killed, long], `{doer.full} killed {tlwho} {tlat} in {tlyear}. A sergeant came to the house, sat down, and asked whether anybody had had anything against {dead.him}. {elder} does the sergeant. It's the only funny part, and nobody laughs before {elder.he} does.`],
  [[placed, table, again, kidTo(11), (s) => young(s, 11) >= 2], `The small ones have parts in it by now. {kid} is {dead}, and knows when to lie down. Nobody will be {doer.full}, so that's a broom. {Tlat}, in {tlyear}, the broom comes up behind {kid.him}, and {kid.he} does it very well.`],
  [[theirs, killed, table, fresh], `It isn't a story yet. {doer.full} killed {tlwho} {tlat}, and {dead.his} coat is still on its hook in the hall. {elder} gets as far as the coat.`],
  [[placed, fresh, several], `Nobody has had it long enough to tell it properly. {doer.full} did it, {tlat}. Then they're all saying something at once: what {dead} had on, what {dead.he} said on the telephone, what {dead.he} owed.`],
  [[theirs, placed, (s) => ago(s) >= 15 && [s.you, ...at(s)].every((p) => p.born > s.n('day') - 3 * YEAR)], `Nobody else at the table ever heard {dead} speak. {elder} does the voice. Then {doer.full} comes into it, {tlat}, in {tlyear}, and the voice stops.`],
  [[theirs, older], `{dead} was {tlage} when {doer.full} killed {dead.him} {tlat}, in {tlyear}. {elder} is {elder.age}. “I got older than {dead.he} did,” {elder.he} says, and looks round for somebody to blame for that as well.`],
  [[theirs, killed, long], `It was {tlday}, {tlyear}. {elder} has the day and the weather and what {dead} had had for lunch. What {elder.he} hasn't got is why. {doer.full} killed {dead.him} {tlat}, and nobody ever came and told them why.`],
  [[theirs, killed, same, (s) => s.p('foe')!.rank in RANKS], `{doer.full} killed {tlwho} {tlat} in {tlyear}. {doer.He}'s {tlrank} now. “So there's a living in it,” {elder} tells the young ones.`],
  ...Object.values(SECRET),
  // told by the player
  [[mine, killed, (s) => ago(s) >= 15], `{doer.full} killed {tlwho} {tlat} in {tlyear}. You hear yourself put in the rain. You couldn't swear to the rain.`],
  [[mine, placed, again], `It takes four minutes if you tell it straight: {doer.full}, {tlwho}, {tlat}, {tlyear}. You've never yet got it under half an hour.`],
  [[mine, killed, long], `{doer.full} killed {tlwho} {tlat} in {tlyear}. When it was told to you, you used to think that it was being laid on. You lay it on, and you can see from the faces that they think so too.`],
  [[mine, killed, fresh], `So far you've only told it to a doctor and two policemen. {doer.full} killed {tlwho} {tlat}. Said at a table it's eleven words long.`],
  [[mine, older], `{dead} was {tlage} when {doer.full} killed {dead.him} {tlat}, in {tlyear}. You're {you.age}. You say so out loud, because you've only just worked it out.`],
  [[mine, killed], `{doer.full} killed {tlwho} {tlat} in {tlyear}. You tell them what was in {dead.his} pockets, and how much, and who came to the house, and in what order. You find that you have it all.`],
  // what isn't a killing
  [(s) => !killed(s), `{tale}`],
  [[theirs, (s) => !killed(s)], `{tale} {elder} gives the day of the week as well, and what {doer} had on, down to the hat. It's the hat that {elder.he} can't get over.`],
  [[theirs, several, (s) => !killed(s)], `{tale} There's a place in it where everybody has to say “No!” They say it.`],
  [[theirs, 'kid', (s) => !killed(s)], `{tale} {kid} asks why nobody hit {doer.him}. It's a fair question, and they all eat round it.`],
  [[theirs, same, (s) => !killed(s)], `{tale} {elder} has met {doer.him} in the street since then. One of them crossed over. {elder} wants it understood which.`],
  [[colleague, (s) => !killed(s)], `{tale} You know {doer.him}. You had coffee with {doer.him} on Tuesday, and {doer.he} paid.`],
  [[mine, several, (s) => !killed(s)], `{tale} The first time through you tell it as a joke. Somebody laughs, so you tell it again, properly.`],
  [[mine, (s) => !killed(s)], `{tale} You'd thought that it would sound like more, out loud.`],
];

// ---------------------------------------------------------------- one last look round the table

const LAST: Line[] = [
  [[theirs, again, (s) => young(s, 11) > 0], `The youngest ones have heard it before. They listen anyway.`],
  [[again, (s) => { const k = s.p('kid'); return s.there('kid') && !!k && Math.floor(age(s.w, k)) === 7; }], `{kid} is seven, and has been allowed to stay up for it.`],
  [[again, 'teen'], `{teen} is looking at the ceiling. {teen.His} lips move with the words.`],
  [[theirs, table, often, 'mate'], `Your {mate.wife} gets up at the worst part and sees to the coffee, as usual.`],
  [[table, (s) => young(s, 11) >= 2], `Two of the small ones stop kicking each other under the table.`],
  [[theirs, table, again], `{elder.He} has picked up the bread knife to show how. Somebody takes it off {elder.him}, at the usual place.`],
  [[theirs, (s) => age(s.w, s.you) >= 16], `When {elder.he} comes to the name, {elder.he} looks along the faces until {elder.he} gets to you.`],
  [['cell'], `{cell} will have it by letter, in pencil, with the names left out.`],
  [[theirs, table, alone], `There's only the two of you. {elder.He} tells it to the empty chairs as well.`],
  [['tot'], `{tot} sleeps right through it on somebody's shoulder, with {tot.his} mouth open.`],
  [[table], `The coffee is going cold. Nobody pours it.`],
  [[table, several], `Somebody's fork is still going. It stops.`],
  [[theirs, 'grown', (s) => has(s.p('grown')!, 'collegeman')], `{grown}, who's been to college, says that there are two sides to everything. {grown.He}'s sent out for ice.`],
  [[theirs, 'other', again], `{other} puts {elder.him} right about the number of the house.`],
  [[table, several, 'grown'], `{grown} has started to clear, very quietly, one spoon at a time, and is looked at until {grown.he} puts the spoons back.`],
  [[mine, 'kid'], `{kid} watches your hands the whole time, and not your face.`],
  [[mine, often, 'mate'], `Your {mate.wife} is saying it with you, under {mate.his} breath. You hadn't known that {mate.he} knew it.`],
  [[mine, table], `Nobody looks at the clock. You do.`],
  [[graves, (s) => young(s, 11) > 0], `The ash goes up, and the small ones watch the ash.`],
  [[graves], `Down the hill another family is doing the same thing, just out of earshot.`],
  [[graves], `An orange rolls off and away down the path, and nobody goes after it.`],
  [[graves], `Two rows over a man is eating his lunch, and has stopped chewing.`],
];

// ---------------------------------------------------------------- what came of it

const ownKid: Ask = (s) => kidTo(11)(s) && s.you.children.includes(Number(s.x.kid));
const readsIt: Ask = (s) => s.there('kid') && age(s.w, s.p('kid')!) >= 8;
const listeners: Ask = (s) => at(s).some((p) => age(s.w, p) >= 7 && age(s.w, p) <= 35);
const TOLD: Line[] = [
  [[theirs, table, listeners, again], `{elder} told it standing up, with the hands, and more detail than the last time. The [kid? children|young ones] listened with their mouths open.`],
  [[theirs, 'kid', 'foe'], `{kid} asked for {foe}'s address. {elder} knew it, and which floor.`],
  [[theirs, often, readsIt], `{elder} got as far as the name and needed some water. {kid} finished it for {elder.him}, word for word, with the pauses.`],
  [[theirs, table, killed, kidTo(12)], `It took forty minutes, and the coffee went cold. Afterwards {kid} was found in the hall, doing it to the coats with a ruler.`],
  [[theirs, table, several, readsIt], `{elder} told it to {kid}, across the whole table, until the rest of you might have been furniture. At the end {elder.he} asked {kid.him} for the name. {kid} had it.`],
  [[theirs, killed, 'kid'], `{kid} wanted to know whether {dead} had been a good {dead.man}. {elder} thought about it for some time. “{dead.He} was in the right that day,” {elder.he} said.`],
  [[ownKid, 'foe', (s) => !isInside(s.w, s.p('foe'))], `That night {kid} stood at the foot of your bed and asked whether {foe} knew where you lived. You said no. {foe.He} does.`],
  [[theirs, table, 'mate', (s) => young(s, 11) >= 2], `Your {mate.wife} took the small ones into the kitchen for the worst of it, and they stood behind the door and got every word.`],
  [[theirs, table], `{elder} did it sitting down this year, and not loud. When it was over somebody asked whether there was any more cake. There was, and people were grateful to it.`],
  [[theirs, 'foe', (s) => young(s, 12) >= 2], `Two of the small ones fell out on the way home over which of them would do it, when they were big. {elder} tossed a coin for them.`],
  [[theirs, 'grown', 'foe'], `{elder} told all of it, and wasn't interrupted. Later, over the coats, {grown} asked you, low, what {foe} was doing with {foe.self} these days.`],
  [[theirs, colleague], `{elder} told it well. You said what you're supposed to say at the end. On Monday you'll be in a room with {foe}, and {foe.he}'ll ask you how the holiday was.`],
  [[theirs, table, killed, (s) => !same(s)], `{elder} buried {doer} all over again, from the beginning, and then ate a good piece of cake on top of {doer.him}.`],
  [[theirs, alone], `There was only you to tell it to. {elder} didn't leave anything out on that account.`],
  [[theirs, table, 'other'], `{elder} told it, and {other} told the parts that {elder} had got wrong, and by the end there were two stories, and the young ones had both.`],
  [[theirs, graves], `{elder} told it over the stone, to the stone as much as to you. Everybody stood with their hands folded and ash on their shoes.`],
  [[theirs, graves, killed, 'kid'], `{kid} asked whether {dead} could hear. {elder} said that {dead.he}'d better.`],
  [[graves, 'kid'], `On the way down to the gate {kid} said the name over to {kid.self}, in time with {kid.his} feet.`],
  [[mine, listeners], `You told it standing up, with the hands, and an older voice than yours came out. The young ones listened with their mouths open.`],
  [[mine, 'kid'], `You told it. {kid} asked if you'd been frightened. You said no, and {kid.he} gave you a look that you remember giving somebody.`],
  [[mine, 'mate'], `You told it well. Your {mate.wife} said so, much later, in the dark, and asked whether you thought that they'd sleep.`],
  [[mine, 'kid', 'foe'], `{kid} asked for {foe}'s address. You gave {kid.him} the wrong street.`],
  [[mine, killed, several], `You kept it short. They wanted the rest: the weather, what {dead} had on, who ran. You were some time over it, in the end.`],
  [[mine], `You told it to the end. Then you sat there with your hands on the cloth, and somebody was kind enough to ask for the salt.`],
];
const NOBODY: Line[] = [
  `There was nobody left who wanted to hear it.`,
  [[theirs, (s) => at(s).length > 0], `{elder} told it to people who had all been told. They nodded in the right places, and one of them was counting the spoons.`],
  [theirs, `{elder} got as far as the middle, and stopped, and said that it was late.`],
  [[mine, (s) => at(s).length > 0], `You told it to people who had all been told. They were very good about it.`],
  [mine, `You got as far as the middle, and saw that they were being kind, and asked who wanted coffee.`],
];
const REST: Line[] = [
  [[theirs, (s) => young(s, 30) >= 2], `The young ones talked about baseball. The old ones said nothing, and ate twice as much as usual to have something to do with their mouths.`],
  [[theirs, table, several], `{elder} shut {elder.his} mouth with a click, and passed the bread to everybody but you.`],
  [[theirs, table], `{elder} put on {elder.his} coat, went out on the steps, and told it to a neighbour who'd come out to smoke. You could follow it through the window, with the pauses.`],
  [[theirs, feast('Christmas', 'Nochebuena', `New Year's Eve`), several], `So they sang. It was badly done and it went on till eleven. {elder} sat with {elder.his} arms folded, and came in on the last verse.`],
  [[theirs, kidTo(10), several], `{kid} asked what the story was. Everybody over thirty said “Later.”`],
  [[theirs], `{elder} peeled an orange, all in one piece, looking at you the whole time. {elder.He} didn't offer it round.`],
  [[theirs, table, 'mate'], `Your {mate.wife} put {mate.his} hand on yours under the table, and took it away again when {elder} looked.`],
  [[theirs, table, several], `There was {game} instead, for matches, and by ten o'clock two people weren't speaking over that.`],
  [[theirs, table], `Before bed {elder} said the name once, in the hall, to you alone, so that it had been said.`],
  [[theirs, table, killed], `“I'll tell {dead} you were hungry,” said {elder}, and passed the bread.`],
  [[theirs, table, colleague], `You'll see {foe} on Monday, and you'd like to be able to look at {foe.him}. {elder} watched you butter your bread, right out to the edges.`],
  [[graves, several], `You all stood there a minute longer than you needed to. Then the oranges were shared out, and people talked about what the trip had cost.`],
  [[theirs, graves], `{elder} swept the stone again, which was clean, until the rest of you had started down for the gate.`],
  [[mine, (s) => young(s, 30) >= 2], `The young ones talked about baseball. You found that you knew the scores.`],
  [[mine, 'kid'], `You said next year. {kid} looked at you like a customer with a shutter coming down in front of {kid.him}.`],
  [[mine, table, 'mate'], `“No story?” said your {mate.wife}. No story. {mate.He} cut you a bigger piece than you'd asked for.`],
  [[mine], `Nobody asked for it. You'd thought that somebody would.`],
];

// ---------------------------------------------------------------- the card

/** The people that a line can lean on. Two lines of one letter don't lean on the same one. */
const ASIDE = /\{(mate|other|gone|cell|teen|tot|grown|kid)\b/g;
const leans = (line: string) => [...line.matchAll(ASIDE)].map((m) => m[1]);
const PIECES = { open: OPEN, story: STORY, last: LAST };

class Telling extends FamilyCard {
  protected date() { return ''; }
  open(c: Ctx, x: Cast) { return !!x.doer && super.open(c, x); }
  /** Which story it is this year, and who is there to hear it. */
  ready(c: Ctx, brought: Cast): Cast {
    const { w } = c, x: Cast = { ...brought }, you = w.people[w.player.charId], e = P(w, Number(x.elder ?? -1));
    const foes = (tellerOf(w, you.houseId)?.mems ?? []).map((m) => ({ m, foe: blamed(w, m) })).filter((t) => t.foe && t.foe.houseId !== you.houseId);
    // of the two that he carries, the one that this table has heard less often
    const heard = (m: Memory) => w.player.told?.[`tale:${m.day}`] ?? 0, tale = foes.sort((a, b) => heard(a.m) - heard(b.m))[0];
    if (!e || !tale || x.doer !== undefined) return super.ready(c, x);
    const { m } = tale, foe = tale.foe!, doer = P(w, m.orig) ?? w.people[m.subject], victim = P(w, m.victim), own = e.id === you.id, years = (p: Person) => Math.floor(age(w, p));
    const house = houseMembers(w, you.houseId).filter((p) => p.id !== you.id && p.id !== e.id), here = house.filter((p) => !isInside(w, p)), set = (k: string, p: Person | undefined) => { x[k] = p?.id ?? ''; };
    const aged = (lo: number, hi: number, not?: Cast[string]) => { const all = here.filter((p) => years(p) >= lo && years(p) <= hi && p.id !== not); return all.length ? c.rng.pick(all) : undefined; };
    Object.assign(x, { holiday: tellingOccasion(you.heritage, dateOf(w.day).m < 7).replace(/,.*| dinner$/, ''), day: m.day, act: m.act, at: m.place ?? '', wit: m.witnesses, n: heard(m), mine: own ? 1 : '', tale: memoryLine(w, e, m, own) });
    set('doer', doer); set('foe', foe); set('dead', victim && !isAlive(victim) ? victim : undefined);
    set('mate', here.find((p) => p.id === you.spouse)); set('cell', house.find((p) => isInside(w, p) && years(p) >= 16)); set('tot', aged(0, 2));
    // whoever is seven this year hears it for the first time
    set('kid', here.find((p) => years(p) === 7) ?? aged(5, 14)); set('teen', aged(13, 17, x.kid)); set('grown', aged(18, 26, x.mate));
    set('gone', Object.values(w.people).find((p) => p.houseId === you.houseId && p.died !== undefined && w.day - p.died < 365 && w.day - p.died > 20 && p.died - p.born > 16 * YEAR && p.id !== victim?.id));
    set('other', here.find((p) => years(p) >= 45 && heavyGrievances(w, p).some((q) => q.day === m.day && q.act === m.act)));
    return super.ready(c, x);
  }
  text(c: Ctx, x: Cast): string {
    const s = this.stage(c, x), used = new Set<string>(), so: string[] = [];
    for (const [key, list] of Object.entries(PIECES)) {
      const all = list.filter((l) => s.holds(l[0] as When)).map((l) => l[1]), apart = all.filter((l) => !leans(l).some((k) => used.has(k))), line = anew(c, `telling:${key}`, apart.length ? apart : all);
      for (const k of leans(line)) used.add(k);
      for (const [k, l] of Object.entries(SECRET)) if (l[1] === line) mark(c.w, `telling:${k}`);
      so.push(speak(s, line));
    }
    if (x.mine) mark(c.w, 'telling:first');
    const told = (c.w.player.told ??= {}), k = `tale:${x.day}`; told[k] = (told[k] ?? 0) + 1;
    return so.join('\n\n');
  }
}
export const telling = new Telling('telling', {
  stamp: 'THE TELLING', art: 'table', waits: 10,
  cast: {
    occasion: given(), elder: new PersonPart({ you: true, age: [45, 120], anywhere: true }), doer: new Named(true), foe: new Named(), dead: new Named(true), gone: new Named(true),
    mate: new Named(), kid: new Named(), teen: new Named(), tot: new Named(), grown: new Named(), other: new Named(), cell: new Named(),
    holiday: given(), day: given(), act: given(), at: given(), wit: given(), n: given(), mine: given(), tale: given(),
  },
  title: `{occasion}`, words: [...OPEN, ...STORY, ...LAST], gone: `There was nobody old enough to tell it.`,
  answers: {
    tell: {
      say: `"Tell it again. They must never forget."`, hint: `The young will carry the grievance further.`,
      does: [(s) => { s.x.unheard = performTelling(s.c, s.w.player.houseId, 'holiday') ? '' : 1; mark(s.w, 'telling:told'); }],
      goes: [{ when: (s) => !!s.x.unheard, ends: NOBODY }, { ends: TOLD }],
    },
    rest: {
      say: [[graves, `"Enough. Let it rest this year. Pass the oranges."`], `"Enough. Let it rest this year. Pass the bread."`], hint: `The young will forget some of it. Some of the old ones will not forgive you for it.`,
      does: [(s) => { letStoryRest(s.w, s.w.player.houseId); mark(s.w, 'telling:rest'); }, new Slight((s) => houseMembers(s.w, s.w.player.houseId).filter((m) => age(s.w, m) >= 55 && has(m, 'vindictive')), 'insulted', 8)],
      ends: REST,
    },
  },
  auto: 'tell',
});
