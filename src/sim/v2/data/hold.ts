// Doors, gates and corners, who comes to them, and what an hour of standing there does to a man.
export type Scene = 'strike' | 'door' | 'guard' | 'street' | 'room';
export const SCENE_OF: Record<string, Scene> = { strike: 'strike', union_vote: 'strike', rally: 'strike', show: 'door', x_door: 'door', dice: 'door', x_guard: 'guard', x_lookout: 'street', h_men: 'door', h_peace: 'room' };
export const PLACES: Record<Scene, string[]> = { strike: ['The main gate', 'The side road', 'The railway end'], door: ['The front door', 'The alley', 'The kitchen way'], guard: ['The stairs', 'The street door', 'The roof'], street: ['The corner', 'The court', 'The roof'], room: ['The two big chairs', 'The door to the street', 'The kitchen'] };
/** Who comes: how he sounds from a long way off, how he looks close to, and how hard he pushes. */
export interface Comer { push: number; far: string; near: string; held: string; lost: string }
export const COMERS: Record<Scene, Comer[]> = {
  strike: [
    { push: 24, far: 'singing', near: 'Forty men with a banner, and most of them know somebody that you know.', held: 'They shouted for a while. Then somebody\'s wife came with soup, and they all sat down.', lost: 'They walked through, singing. Nobody had told your lot what to do about singing.' },
    { push: 34, far: 'a truck, with men on it', near: 'The truck has stopped. They\'re getting down, and they\'re all holding something.', held: 'It took ten minutes. The truck went home with a flat tyre and a man asleep in the back.', lost: 'They came off the truck and they didn\'t stop until they were inside.' },
    { push: 44, far: 'horses', near: 'Police, on horses. One of the horses doesn\'t want to be here either.', held: 'You all sat down in the road. The horses wouldn\'t walk on anybody. It was the horses who were kind.', lost: 'You can\'t stand in front of a horse. You\'d all thought that you could.' },
  ],
  door: [
    { push: 20, far: 'somebody laughing', near: 'Five sailors, very happy, and one of them has lost a shoe.', held: 'You found him a shoe. They went off to look for another place, arm in arm.', lost: 'They\'re inside, and dancing. One of them has a tray.' },
    { push: 32, far: 'a car door, and then three more', near: 'A man who lost last week, and three of his cousins.', held: 'You told him that luck was a wheel. He looked at the size of the man beside you, and agreed that it was.', lost: 'He got past you and turned over two tables, and found that he felt no better.' },
    { push: 42, far: 'nobody, which is odd at this hour', near: 'They were in the alley all the time. They\'ve got scarves on, in this heat.', held: 'It was quick, and there was nobody to see it. You\'ve kept the scarves.', lost: 'They went through you like a door. You were the door.' },
  ],
  guard: [
    { push: 22, far: 'a man asking the time', near: 'He has asked three people the time, and he\'s wearing a watch.', held: 'You told him the time. You told him what time he\'d better be gone by, too.', lost: 'He got as far as the landing. He only wanted to see the number on the door, and now he has.' },
    { push: 36, far: 'a van, going slowly', near: 'Laundry, at two in the morning.', held: 'You opened one of the baskets. There was no laundry in it. He ran for some distance.', lost: 'They were on the stairs with the basket before anybody thought about laundry.' },
    { push: 46, far: 'footsteps overhead', near: 'Two of them, on the roof, and they aren\'t there for the pigeons.', held: 'There was a chimney between you. When it was light there was only you and the chimney.', lost: 'They were through the skylight. He was under the bed, thank God, being sick.' },
  ],
  room: [
    { push: 20, far: 'a chair being pushed back', near: 'One of them has stood up. He says that it\'s only to stretch his legs.', held: 'You asked him how he liked his coffee. He had to sit down again to think about it.', lost: 'He walked round the table to tell the other one something in his ear, and it took four people to end the conversation.' },
    { push: 33, far: 'somebody saying the name of a dead man', near: 'It has gone very quiet. They\'re all looking at the bread knife.', held: 'You took the bread knife away, and came back with the cake. It was somebody\'s birthday. You had to think quickly whose.', lost: 'Somebody picked up the bread knife. He says that he was going to cut the bread.' },
    { push: 44, far: 'cars, three of them, and the doors all at once', near: 'Those are the ones who weren\'t invited, and they\'ve come to see why.', held: 'You stood in the way and told them that it was going well. It hadn\'t been, until then.', lost: 'They came in with their hats on, and sat down in other people\'s chairs.' },
  ],
  street: [
    { push: 18, far: 'a dog', near: 'It\'s only a man with a dog, but it\'s the third time that he\'s been past.', held: 'You asked him what the dog was called. He didn\'t know.', lost: 'He looked at every one of you, and at the numbers on the doors, and went off to tell somebody.' },
    { push: 32, far: 'a motor, ticking over', near: 'Two in the front with the lights off, and they\'re writing something down.', held: 'Somebody took them out some coffee, and asked them what they were writing. They drove off with the cups.', lost: 'They sat there until they had all of it, and one of them waved.' },
    { push: 42, far: 'boots', near: 'They\'ve come to see who it is that\'s been standing here.', held: 'You stood where you were. In the end it was they who were cold.', lost: 'They moved you along. You can see where you were standing from where you are now.' },
  ],
};
export const QUIET = ['Nothing at {p}. Somebody told the one about the bishop.', 'It was so quiet at {p} that you could hear the lamp.', 'Nobody came to {p}. It\'s hard work, standing there while nobody comes.'];
export const COFFEE = ['Somebody\'s aunt sent a can of soup and nine spoons. You could see them get taller.', 'You went for coffee yourself, and carried it back, and spilt most of it on your cuffs. They noticed.'];
export const SPOKE = ['You said a few words. You forgot the end, so you told them that you\'d break the legs of the first man to go home, and they cheered.', 'You went from one to the next and called each of them by his name.'];
export const SPOKE_BAD = ['You said a few words. A few of them looked at their feet. It\'s hard to make a speech to three people.'];
export const OUT = ['You went out to meet them with your hands in your pockets. It took the wind out of it.', 'You walked out into the road and asked them who was in charge. They had to have a talk about that.'];
/** The same, when it's a room with a table in it. */
export const ROOM_OUT = ['You sat down between them, in the only chair that was left. It\'s hard to shout across a man who\'s eating.', 'You stopped them in the doorway, and asked for their coats. They\'d given you three before they thought about it.'];
export const ROOM_OUT_BAD = ['You got between them, and somebody hit you with a chair that belongs to you.'];
export const OUT_BAD = ['You went out to meet them, and one of them met you.'];
export const LIGHT = ['There\'s a grey line over the roofs. A milk cart went by, and the milkman said good morning, and that was that.', 'It\'s light. You\'re all still here, and you look terrible.'];
export const NERVE_WORD: [number, string][] = [[75, 'steady'], [50, 'cold'], [28, 'looking at his watch'], [0, 'about to go home']];
