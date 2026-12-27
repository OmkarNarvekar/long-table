// The trails that a job leaves, as the police see them, and what is said when one of them is cut.
/** What each kind is called on the case, in two or three words. */
export const TRAIL: Record<string, string> = { face: 'a face', spender: 'money being spent', unpaid: 'somebody who wasn\'t paid', insurer: 'the insurance man', friends: 'his friends', car: 'a car', known: 'one of yours', room: 'where you meet', style: 'the way you work', goods: 'the goods' };
/** How warm it is, from the top. */
export const WARM: [number, string][] = [[75, 'They talk about it at breakfast'], [50, 'Somebody is on it every day'], [28, 'It\'s in the tray on his desk'], [12, 'It\'s under something else'], [0, 'He has nearly forgotten it']];
export const warmth = (n: number) => WARM.find(([at]) => n >= at)![1];

export const TOOK = ['{n} has it. He has bought a new pencil for it.', 'They\'ve given it to {n}, who goes home at five and thinks about it until nine.', '{n} came and stood in the street with his hands in his pockets, and counted the windows.', 'It\'s {n}\'s now. He has asked for the file, and there wasn\'t one, so he has started it.'];
export const COLD = ['Nothing new came in, and somebody has been stealing the lead off a church. {n} is looking for the lead.', '{n} has put it in the bottom drawer, under the spare shoes.', 'They needed the desk. It went down to the basement in a box marked HATS.', '{n} read it once more from the beginning, and then he went to lunch.'];
export const SUNK = ['It went off the end of the coal pier at ten to five. The horn sounded once, on the way down.', 'It\'s eleven different cars now, and one of them is a chicken house.', 'There\'s a yard where nobody counts. The man closed the press, and gave you the ashtray to remember it by.'];
export const FLOATED = ['It floated. It went down the river as far as the police launch, with the lights on.', 'The yard was shut. You drove round until it was light, and three milkmen waved.'];
export const COUSIN = ['a cousin in Baltimore', 'an aunt with a boarding house by the sea', 'an uncle who keeps pigs', 'somebody\'s godfather, two states away', 'a farm where nobody speaks'];
export const MOVED = ['You meet over a shop that sells trusses now. Nobody looks up at the window.', 'You carried the table out under a sheet and told the landlady that somebody had died. She has kept the deposit, out of respect.', 'It\'s the back of a dentist\'s. You\'ve all begun to brush your teeth.'];
export const TAUGHT = ['{o} did one just like it on Thursday. They were very pleased with themselves, and left the same door open in the same way.', 'You told it as a story, in a bar, to a man who can\'t resist one. By the weekend {o} had tried it. They got as far as the skylight.'];
export const UNTAUGHT = 'You told it well. The man listened to all of it, and asked how you came to know so much about skylights.';
export const LOST = ['A page is missing. A very expensive man in a very quiet suit is as puzzled about it as anybody.', 'The witness turns out to need glasses, and the lawyer had brought some.', 'It has been moved to another court, and then to another building, and then nobody could find the building.'];
export const LOW = 'You shut the door and put a card in the window that says CLOSED FOR FAMILY REASONS. Everybody has gone home to be a nuisance there. After two days somebody\'s mother asked how long this was going on.';
export const RESTLESS = 'Nobody has had anything to do for a week. {n} has been doing it in shops.';
