// The five kinds of evening: where each is held, the parts of the room, how it looks when the player walks in, how he is
// received, and what goes on in the background. The halls and parlours are the city's own and stay the same for a people.
import type { Heritage, Person, Room, World } from '../types';
import { dateOf, yearOf } from '../calendar';
import { feel, hatred, isAlive, P, type Ctx } from '../world';
import { first, he, him, his, nm } from '../text';
import { cleric, registerRooms, type RoomDef } from './kit';

const yr = (w: World) => yearOf(w.day);
type By = Partial<Record<Heritage, string[]>> & { default: string[] };
const by = (t: By, h: Heritage) => t[h] ?? t.default;

const HALL_OLD: By = {
  italian: ['the Sons of Ravenna hall, over the bank', "the upstairs room at Vitale's"], irish: ['the Hibernian Hall', "the long room over Murtagh's"],
  jewish: ['the Royal Paradise, second floor', 'the hall over the Royal Dairy'], black: ['the Carver Lodge ballroom', 'the church hall, with the folding doors open'],
  chinese: ['the Peking Pavilion, both floors', 'the association hall on Doyers Bend'], default: ["the Terrace Room at the Delmonte", 'the Odd Fellows hall'],
};
const HALL_NEW: By = {
  italian: ['the Villa Fortuna, which has a fountain', 'the Casa Bellini, out by the parkway'], irish: ['the Shannon Terrace, off the parkway', 'the Hibernian Hall, with the new floor'],
  jewish: ['the Crystal Room, under nine chandeliers', 'the Paradise Manor, out on the boulevard'], black: ['the Carver Lodge ballroom', 'the Blue Room at the Majestic'],
  chinese: ['the Golden Lotus, all three floors', 'the Jade Terrace, eighty tables'], default: ['the Terrace Room at the Delmonte', 'a hall on the parkway with a waterfall in the lobby'],
};
const PARLOUR: By = {
  italian: ["Farrugia's parlour, on the avenue", "Scarpaci and Sons, in the room with the good carpet"], irish: ["Carmody's, two doors from the saloon", 'the front parlour at the house'],
  jewish: ['the house, with the mirrors covered'], black: ["Baxter and Daughter, on the corner", 'the church, with the doors open'], chinese: ['the association hall, hung with white paper'],
  default: ["Harkness and Son"],
};
export const hall = (w: World, h: Heritage, n: number) => { const t = by(yr(w) >= 1952 ? HALL_NEW : HALL_OLD, h); return t[n % t.length]; };
export const parlour = (w: World, h: Heritage, n: number) => { void w; const t = by(PARLOUR, h); return t[n % t.length]; };

const lab = (s: string) => () => s;
const warm = (w: World, x: Person, me: Person) => (hatred(w, x.id, me.id) >= 18 || feel(w, x.id, me.id).affection <= -8 ? -1 : feel(w, x.id, me.id).affection >= 18 ? 1 : 0);
const isJewish = (w: World, r: Room) => P(w, r.host)?.heritage === 'jewish';
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** "My wife", if there is one. */
const spouse = (w: World, h: Person, or: string) => (isAlive(P(w, h.spouse)) ? (h.sex === 'm' ? 'my wife' : 'my husband') : or);
const lad = (me: Person) => (me.sex === 'm' ? 'him' : 'her');

const wedding: RoomDef = {
  kind: 'wedding', turns: 7, hours: 4, host: 'top', door: 'bar', aside: 'the yard behind the kitchen',
  spots: [{ key: 'top', label: lab('The top table') }, { key: 'floor', label: lab('The dance floor') }, { key: 'band', label: lab('The tables by the band') }, { key: 'bar', label: lab('The bar') }, { key: 'yard', label: lab('Outside, with the cigars') }, { key: 'kitchen', label: lab('The passage to the kitchen') }],
  scene: (c, _me, r) => {
    const { w, rng } = c, a = P(w, r.about[0]), b = P(w, r.about[1]), h = P(w, r.host);
    const bride = a?.sex === 'f' ? a : b, groom = a?.sex === 'f' ? b : a;
    return rng.pick([
      `The bride was twelve minutes late, and ${h ? first(h) : 'her father'} counted every one of them on ${h ? his(h) : 'his'} watch. That was at eleven. Now it's gone three, there are a hundred and forty people in ${r.at}, and somebody's uncle has found an accordion.`,
      `You could hear it from the corner. Inside, the band was playing something fast for the old people, and the old people were winning. There was a cake with a bridge on it, and a small bride and a small groom on the bridge.`,
      `They'd put paper lilies on everything that stood still. ${bride ? first(bride) : 'The bride'} had cried, and laughed, and eaten nothing since Thursday. ${groom ? first(groom) : 'The groom'} was holding ${groom ? his(groom) : 'his'} own elbows so as to have something to hold.`,
      `Two families, and an aisle of carpet between them that nobody had crossed yet but the waiters. The children had gone under it. You could see the tablecloths move.`,
    ]);
  },
  greet: (c, h, me, r) => {
    const { w, rng } = c, n = warm(w, h, me), f = me.first;
    if (r.gave === 3 && n >= 0) return rng.pick([`Look at this. Look what ${f} did. No, put it away, ${spouse(w, h, 'my sister')} will faint.`, `You're out of your mind, you know that? Sit up here. Somebody move your brother.`]);
    return n > 0 ? rng.pick([`You came! ${f} came! Somebody get ${lad(me)} a plate, look at ${lad(me)}, nothing but wrists!`, `There ${me.sex === 'm' ? 'he' : 'she'} is. I said to them, don't start the soup, ${f}'s not here. They'd started the soup.`])
      : n < 0 ? rng.pick([`I didn't think you'd come. Well. There's a chair somewhere.`, `You found it, then. Mind the cake.`])
        : rng.pick([`Good of you to come. Eat something. It's paid for, God help me, so eat something.`, `You know everybody? You know everybody. If you don't know them, they're from the other side.`]);
  },
  air: (w, r) => ['The band played the one that everybody knows, and an old man who had been asleep got up and did all the steps.', 'A tray went over in the passage. There was a cheer, and then a slap.', "The bride's shoes were under a chair by the wall. The bride was not in them.", 'Somebody has let the children have coffee.', yr(w) >= 1946 ? 'The photographer has asked three different women to be the mother of the bride.' : `${cap(cleric(P(w, r.host)))} is on his fourth plate, and is blessing the fifth.`, 'Two cousins from out of town are dividing up the centrepieces.'],
  coats: () => ['They were folding the tables up by the door, with people still at them.', 'The band had packed up all but the drum, and the drummer was asleep on it.', 'There was a line for the coats, and a woman crying in it, happily, into somebody else\'s.'],
};

const wake: RoomDef = {
  kind: 'wake', turns: 5, hours: 3, host: 'front', door: 'rows', aside: 'the alley at the side',
  spots: [{ key: 'front', label: (w, r) => (isJewish(w, r) ? 'The low chairs' : 'Up at the front') }, { key: 'rows', label: (w, r) => (isJewish(w, r) ? 'The front room' : 'The folding chairs') }, { key: 'back', label: lab('The back of the room') }, { key: 'steps', label: lab('Out on the steps') }, { key: 'kitchen', label: lab('Downstairs, with the food') }],
  scene: (c, _me, r) => {
    const { w, rng } = c, d = P(w, r.about[0]), h = P(w, r.host);
    if (!d) return 'The lilies got to you before the family did.';
    if (h?.heritage === 'jewish') return rng.pick([`The mirrors were covered and the door was on the latch. You don't knock. The family sat on the low chairs in their stockings, and people came up and said nothing, and sat, and it was the right thing to have said.`, `Somebody had brought a kugel, and somebody else had brought a kugel. ${first(d)}'s chair was where it always was. People walked round it.`]);
    const shut = d.killer !== undefined;
    return rng.pick([
      `The lilies got to you before the family did. ${shut ? `The lid was closed, and nobody mentioned it.` : `${first(d)} was up at the front in a suit ${he(d)} had worn twice, with ${his(d)} hands arranged by a stranger.`} There were forty folding chairs, and nobody in the first row but blood.`,
      `There was a book by the door with a pen on a string. You signed it under a judge, and over a man you'd have sworn was dead himself.`,
      `Somebody had stopped the clock. The women were at the front and the men were at the back, and the food was downstairs, where most of the talking was.${shut ? ` The lid was down. It had a photograph of ${first(d)} on it, from before.` : ''}`,
      `“Doesn't ${he(d)} look well,” a woman said, to the wreath. ${first(d)} ${shut ? `was under a closed lid with a great deal of brass on it` : `had never looked well a day in ${his(d)} life, and had been proud of it`}.`,
    ]);
  },
  greet: (c, h, me, r) => {
    const { w, rng } = c, n = warm(w, h, me), d = P(w, r.about[0]), D = d ? he(d) : 'he';
    if (r.gave === 3 && n >= 0) return rng.pick([`I opened it. I shouldn't have opened it here. God bless you, I had to sit down.`, `That's too much. ${D === 'he' ? 'He' : 'She'}'d have sent it back. I'm not sending it back.`]);
    return n > 0 ? rng.pick([`${D === 'he' ? 'He' : 'She'}'d have liked it that you came. ${D === 'he' ? 'He' : 'She'}'d have said you were late.`, `You're cold. You've got cold hands. Go down and have something hot, I mean it, go down.`])
      : n < 0 ? rng.pick([`You've got your nerve. Sign the book.`, `I saw you come in. I'd like it if you stood at the back.`])
        : rng.pick([`Thank you for coming. There's coffee downstairs.`, `You knew ${d ? him(d) : 'him'}? Everybody knew ${d ? him(d) : 'him'}. I'm finding out who.`]);
  },
  air: (w, r) => ['An old woman you did not know was crying harder than the family. It turned out she was in the wrong room.', 'Somebody laughed on the stairs, and stopped, and could be heard to go on stopping.', 'The men at the back have got on to horses.', `${cap(cleric(P(w, r.host)))} looked at his watch behind ${isJewish(w, r) ? 'the coffee urn' : 'the lilies'}.`, 'A child asked in a clear voice when he was going to get up.', 'They are running out of chairs, and the undertaker is counting heads with a pencil.'],
  coats: () => ['The undertaker had begun turning off the lamps, one side at a time, with great tact.', 'By nine there was nobody left but blood, and a man asleep.', 'You took your hat from a row of hats that were all the same hat.'],
};

const feast: RoomDef = {
  kind: 'feast', turns: 6, hours: 4, host: 'tables', door: 'church', aside: 'a doorway, off the street',
  spots: [{ key: 'church', label: lab('The church steps') }, { key: 'tables', label: lab('The long tables') }, { key: 'wheel', label: lab('The wheel, and the sausage stand') }, { key: 'band', label: lab('Under the bandstand') }, { key: 'corner', label: lab('The corner, by the parked cars') }],
  scene: (c, _me, r) => c.rng.pick([
    `They'd carried the saint out at noon with the money pinned on him, and by dark he had more on than anybody who was carrying him. There were lights from one end of ${r.at} to the other, and you could smell it in the next parish.`,
    `Nine hundred people, and one street. The children had been sick once already and had gone back for more. Up on the bandstand a very small man was singing a very large song.`,
    `The saint was back on the church steps with his hand up and the bills lifting on him in the wind. A boy had been put there with a rolled newspaper to see to it that they all stayed on.`,
  ]),
  greet: (c, h, me, r) => {
    const { w, rng } = c, n = warm(w, h, me);
    if (r.gave === 3 && n >= 0) return rng.pick([`They saw that. The whole street saw what you pinned on him. You'll never pay for a sausage again.`, `Holy God, you'll tear his robe.`]);
    return n > 0 ? rng.pick([`Here, here, sit, they're holding me a table and there's nobody at it but ${isAlive(P(w, h.spouse)) ? 'my mother-in-law' : 'a priest'}!`, `Eat that. Don't ask. It's better before you know.`])
      : n < 0 ? rng.pick([`It's a public street. I can't stop you.`, `Oh. You. Well, it's the saint's day, so good evening.`])
        : rng.pick([`Every year I say it's too much, and every year it's more.`, `You want to try your luck on the wheel, wait until the fat fellow's on it. He can't see the brake.`]);
  },
  air: (w) => ['The wheel came up on nine, and nobody had nine, and nobody has ever had nine.', yr(w) >= 1950 ? 'A blown fuse took out half the lights, and there was a good deal of kissing before they came on again.' : 'One of the lamps went out, and there was a good deal of kissing before it was lit again.', 'The priest is dealing cards for charity. The charity is well ahead.', 'A greased pole has been put up with a ham at the top. The ham is winning.', 'The small man has started the large song again from the beginning.', 'Somebody\'s grandmother has been carried out into the street on her own armchair, and is receiving people.'],
  coats: () => ['They were letting the lights down, a string at a time, and the street was coming back up underneath.', 'The saint had gone in. Two men were sitting on the steps with a cash box and a pencil.', 'It rained a little at the end, and nobody minded, and the paper lanterns ran on to people\'s shoulders.'],
};

const house = (w: World, r: Room) => { const h = P(w, r.host); return h ? nm(h) : 'the old man'; };
const feastName = (w: World, h?: Person) => {
  const m = dateOf(w.day).m;
  if (h?.heritage === 'jewish') return 'Passover'; if (h?.heritage === 'chinese') return 'the New Year';
  return m === 11 ? 'Christmas' : 'the holiday';
};
const table: RoomDef = {
  kind: 'table', turns: 7, hours: 4, host: 'long', door: 'front', aside: 'the back porch',
  spots: [{ key: 'long', label: lab('The long table') }, { key: 'front', label: (w, r) => { const h = P(w, r.host); return h?.heritage === 'jewish' || h?.heritage === 'chinese' ? 'The front room' : 'The front room, by the tree'; } }, { key: 'kitchen', label: lab('The kitchen') }, { key: 'stairs', label: lab('The stairs') }, { key: 'study', label: lab('The room with the door shut') }],
  scene: (c, _me, r) => {
    const { w, rng } = c, h = P(w, r.host), H = house(w, r);
    if (h?.heritage === 'jewish') return rng.pick([`Twenty-six people, and the youngest asked the four questions and was told to speak up. ${H} sat at the head of it on a pillow and corrected the Hebrew.`, `There was a chair for Elijah and there was somebody's coat on it. ${H} made them move the coat.`]);
    if (h?.heritage === 'chinese') return rng.pick([`There were tangerines on every flat thing in the house, and red envelopes, and nobody was allowed to sweep. ${H} had a chair by the door so as to see who came, and in what order.`]);
    return rng.pick([
      h?.heritage === 'italian' ? `Seven kinds of fish, and a chair for everybody, and four of the chairs didn't match. ${H} sat at the head of it and let them all come to ${h ? him(h) : 'him'}. The windows had steamed over by six.` : `There was a goose, and a second goose, in case. ${H} carved, and everybody watched to see who got the first slice.`,
      `There were coats on the bed and coats on top of the coats. The house was too hot and smelled of oranges and wet wool. You were handed a glass by somebody's wife before you had your scarf off.`,
      `Every man who mattered had come, and had brought his children to prove it. The presents made a pile on the piano, and people were reading the cards.`,
    ]);
  },
  greet: (c, h, me, r) => {
    const { w, rng } = c, n = warm(w, h, me), day = feastName(w, h);
    if (r.gave === 3 && n >= 0) return rng.pick([`${cap(spouse(w, h, 'my sister'))} is showing it to people. You've made trouble for every man in this house.`, `What did you do, rob somebody? Don't answer that. Sit here.`]);
    return n > 0 ? rng.pick([`Sit, sit. Not there. There, next to me. Move up, ${me.sex === 'm' ? "he's" : "she's"} thin.`, `You're here. Good. Now it's ${day}.`])
      : n < 0 ? rng.pick([`You came. ${cap(spouse(w, h, 'somebody'))} set a place, so there's a place.`, `It's ${day}. I'm in a good mood until ten o'clock.`])
        : rng.pick([`Have you eaten? That isn't a question. Have it again.`, isAlive(P(w, h.spouse)) ? `Say hello to ${spouse(w, h, '')}. Then say it again, ${h.sex === 'm' ? 'she' : 'he'} likes to be told twice.` : `Sit where you like. Not there. Not there either.`]);
  },
  air: (w, r) => ['Somebody has been sent to the cellar for more chairs, and has been gone some time.', 'Two of the children have been found asleep in the coats.', 'An old woman in the good chair asked who you belonged to, and was told, and asked again.', 'A plate came round with something on it that nobody could name, and everybody took one.', yr(w) >= 1955 ? 'The television is on in the front room with the sound down, and nine men are watching a choir.' : 'Somebody is picking out a tune on the piano with one finger, and has got it wrong in the same place six times.', 'The women have closed the kitchen door. There is a lot of laughing behind it.'],
  coats: (_w, _r) => ['They found your coat at the very bottom, with a child on it.', 'It had snowed on the cars. Men were standing in the road being quiet, with their breath going up.', 'You were given a parcel at the door, tied with string, still warm.'].slice(0, 3),
};

const party: RoomDef = {
  kind: 'party', turns: 7, hours: 3, host: 'bar', door: 'bar', aside: 'the fire escape',
  spots: [{ key: 'bar', label: lab('The bar') }, { key: 'tables', label: lab('The tables') }, { key: 'piano', label: lab('Round the piano') }, { key: 'cards', label: lab('The card table, in the back') }, { key: 'stairs', label: lab('The back stairs') }],
  scene: (c, me, r) => { void r; return c.rng.pick([
    `You'd paid for a trio and got four men, and the fourth played better than the other three. By nine they were two deep at the bar, and people had stopped looking at the door to see who else was coming.`,
    `The first hour was nobody but the ones who are always early. Then all of them at once, up the stairs, in their good coats, stamping. ${me.sex === 'm' ? 'You had a flower in your buttonhole that somebody had put there and that you could not get out.' : 'Three women had come in the same dress, and were handling it well.'}`,
    `There was enough food for twice the number, and that's the right amount. A man you had never met told you what a fine host he was, and shook your hand.`,
  ]); },
  greet: () => '',
  air: () => ['The fourth man at the piano has taken his jacket off, and then his collar.', 'Somebody has started the story about the goat. It goes better every year, and is less true.', 'A glass broke, and four people said that it was good luck, and one asked what it cost.', 'They have begun singing on the stairs.', 'The ice has run out. Somebody has gone for ice, and somebody has gone to look for him.'],
  coats: () => ['The last of them went down the stairs holding on to each other and the wall.', 'You found a hat, an earring, half a cigar and a man, and sent the man home.', 'You sat down in the middle of it with your shoes off. It looked like the scene of something.'],
};

registerRooms([wedding, wake, feast, table, party]);
