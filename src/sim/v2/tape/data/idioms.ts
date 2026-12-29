// Ways of not quite saying it, and what a man can swear that he was really talking about. An account explains some odd things and not others,
// so a man who sticks to one has to have chosen it with his eyes open. A new way of talking is an `Idiom` here, and a line under `side` for
// each piece of business.
//
// What can be odd about a line: `four` (four of what?), `force` (why would that need two men?), `night` (at two in the morning?), `hurry`
// (why by Sunday, and why wiped?), `saw` (what had he seen?), `count` (where did the other three go?), `gone` (so where is he?), `fire`
// (why would it need burning?).
import { Idiom } from '../kit';

export const IDIOMS = [
  new Idiom('fish', { name: 'fish', accounts: {
    kitchen: { say: 'It was for the kitchen. You were buying for a restaurant.', because: {
      four: 'Four dozen. A Friday in a restaurant is all fish.', force: 'A supplier who sells you a bad fish wants to be looked at by somebody large.', night: 'The boats come in at two in the morning. It\'s the only time that you can get turbot.', count: 'You took three crates home for the family. You ought to have paid for them, and you\'re sorry.', hurry: 'It was going to be Sunday, and there\'s an inspector who runs his finger along things.',
    } },
    feast: { say: 'It was for the parish. There\'s a supper on the eve of the feast, and it was meant to be a surprise.', because: {
      four: 'Four courses. Father wanted seven, and you\'d talked him down.', saw: 'He\'d seen the menu. It was supposed to be a surprise for the whole parish.', hurry: 'They were the hall\'s dishes. You have to give them back clean.', gone: 'He was meant to be carving. He went to his sister\'s, and nobody has had a word out of him.', count: 'Three went to the convent. The sisters don\'t like it talked about.',
    } },
    pond: { say: 'It was about angling. You all go out on the lake, and nobody will admit to what they caught.', because: {
      night: 'You go out at two because that\'s when they bite. Ask anybody.', saw: 'He\'d seen where you go. A man doesn\'t tell people where he fishes.', gone: 'It\'s a fish. They\'d called it after him. It got away.', force: 'It takes two to land a big one. One of them holds your belt.', fire: 'It was an old boat, full of worm. You burn them on the beach.',
    } },
  } }),
  new Idiom('wedding', { name: 'a wedding', accounts: {
    niece: { say: 'There was a wedding. Everybody at that table was paying for some of it.', because: {
      four: 'Four hundred guests. You\'d thought that it was four hundred dollars, too, until you saw the bill.', hurry: 'The chairs were hired. They charge you if there\'s cake on them.', count: 'Three of the envelopes had nothing in them, and you didn\'t want to shame anybody.', night: 'It had to come at two in the morning. The icing won\'t stand the sun.', saw: 'He\'d seen the dress. It\'s bad luck, and her mother was beside herself.',
    } },
    quarrel: { say: 'It was about a family that wasn\'t speaking. You were trying to get them all to the same wedding.', because: {
      force: 'It takes two people to get an apology out of him. One of them has to stand by the door.', saw: 'He\'d seen the two of them kissing in the car park, and one of them was engaged.', gone: 'He left before the speeches. He\'s sent nobody a card since, and his mother cries about it.', fire: 'It was a manner of speaking. You meant that somebody ought to warm the evening up.', count: 'Three of them weren\'t being thanked, and they knew why.',
    } },
    stag: { say: 'It was a joke on the groom. It was in poor taste, and you\'d like to apologise to his wife.', because: {
      night: 'It was a cake with a girl in it. They don\'t deliver those at lunch.', fire: 'You were going to set light to his hat. He wouldn\'t have been in it.', gone: 'They put him on a train with no trousers. He got as far as Baltimore, and he liked it.', force: 'He\'s a big fellow. Somebody had to hold his legs.', hurry: 'There was lipstick on them, and his mother-in-law was coming on Monday.',
    } },
  } }),
  new Idiom('house', { name: 'mending a house', accounts: {
    own: { say: 'You were having work done at home, and it was a nightmare.', because: {
      four: 'He charges four hundred just to look at a tap. You\'d kill him, if you could find another.', force: 'The roof was coming down. One man to hit it, and one to hold the ladder.', count: 'Three bags went on your brother\'s patio. He was going to be charged for it, and it slipped your mind.', fire: 'You burn old paint off. You use a lamp for it. You\'d have thought that a prosecutor would own a house.', hurry: 'Your wife wanted the cellar for the preserves, and she wasn\'t going to put them next to that.',
    } },
    landlord: { say: 'You\'ve got a few flats. It was about the tenants, and you\'re not proud of the state of them.', because: {
      night: 'If you deliver by day, the tenants help themselves. You\'ve lost two baths.', saw: 'He\'s a neighbour, and he\'d seen that there wasn\'t a permit.', gone: 'He owed five months, and went through the bathroom window. You put a new floor down, and let it to a nurse.', four: 'Four radiators. In January, for eleven flats. You\'re not proud of it.', hurry: 'There was an inspector on Monday. There\'s always an inspector on Monday.',
    } },
    church: { say: 'It was for the church. You\'d all promised to do up the hall for nothing.', because: {
      count: 'Three were a gift, and Father had asked you not to put it in the accounts.', saw: 'He\'d seen the crack in the tower. If people knew, nobody would sit under it.', fire: 'It was the old pews. They had worm, and you can\'t sell a pew.', night: 'It had to be done between the last mass and the first one.', force: 'It\'s a bell. You try lifting one by yourself.',
    } },
  } }),
];
