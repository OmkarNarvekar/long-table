// The places where people work, the kinds of owner that they work for, and what each of those is like when it goes on for too long.
export interface Works { label: string; names: string[]; years: [number, number]; roles: string[]; sore: string; does: string }
export const WORKS: Record<string, Works> = {
  shirts: { label: 'a shirt loft', names: ['{last} Shirts', 'The Paragon Shirt Company', '{last} & Sons, Shirts'], years: [1920, 1985], roles: ['seamstress', 'clerk'], sore: 'The door is locked from the outside, so that nobody goes home early.', does: 'sew' },
  laundry: { label: 'a laundry', names: ['The Snowdrop Laundry', 'The {last} Laundry'], years: [1920, 2005], roles: ['seamstress', 'laborer', 'homemaker'], sore: 'There\'s no air in it. Somebody goes down every day in July.', does: 'press sheets' },
  ice: { label: 'an ice house', names: ['The {last} Ice Company', 'North Pier Ice'], years: [1920, 1958], roles: ['laborer', 'teamster', 'dockworker'], sore: 'It\'s eleven hours in the cold, and they take the gloves out of your pay.', does: 'cut ice' },
  bread: { label: 'a bread factory', names: ['Sunrise Bread', 'The {last} Bread Company'], years: [1920, 2019], roles: ['baker', 'laborer'], sore: 'The big mixer took a man\'s hand off in the spring, and it was running again by the afternoon.', does: 'bake' },
  docks: { label: 'a shipping line', names: ['The {last} Line', 'Harrow and Eastern'], years: [1920, 1980], roles: ['dockworker', 'laborer', 'teamster'], sore: 'You stand in a row at six in the morning, and somebody points. If he doesn\'t point at you, you go home.', does: 'load ships' },
  trams: { label: 'the tram sheds', names: ['The Harrow Street Railway', 'The Cross City Line'], years: [1920, 1965], roles: ['mechanic', 'laborer', 'teamster'], sore: 'They\'ve taken off the second man, and the first one is asleep.', does: 'run trams' },
  hotel: { label: 'a hotel', names: ['The Grand Meridian', 'The {last} Hotel'], years: [1920, 2019], roles: ['waiter', 'homemaker', 'cook', 'clerk'], sore: 'They count the spoons, and they count them in front of you.', does: 'make beds' },
  parcels: { label: 'a warehouse', names: ['{last} Parcels', 'Same Day'], years: [1986, 2019], roles: ['laborer', 'teamster', 'clerk'], sore: 'There\'s a clock on your wrist that tells them when you go to the lavatory.', does: 'pack boxes' },
};
export interface Owner { label: string; line: string; /** How many weeks he has in him, in fifths. */ last: [number, number]; /** What he does with an offer. */ early: number; clues: { long: string[]; mid: string[]; near: string[] } }
/** The clue is always so. It's about him, and not about what he says. */
export const OWNERS: Record<string, Owner> = {
  proud: { label: 'Proud', line: 'He won\'t offer you anything until the day before he falls over.', last: [48, 68], early: 0, clues: {
    long: ['The lights are on in the office until ten. He\'s writing to the paper again.', 'He drove in at the gate himself, at the usual time, and wished them all good morning.', 'He has had the front steps painted.'],
    mid: ['He drove in by the back.', 'His wife was at the early mass, by herself, and she isn\'t a woman who goes to the early mass.', 'The steps need painting again, and nobody has come.'],
    near: ['His car has been in the same place since Tuesday, and there are leaves on it.', 'The clerk says that he\'s eating lunch at his desk, and that it\'s the same lunch.', 'He came out as far as the gate, and looked at it, and went in again without his hat.'] } },
  careful: { label: 'Careful', line: 'He\'ll offer you something early, and it won\'t be the last of it.', last: [36, 52], early: 2, clues: {
    long: ['There are two lawyers going in, and they\'ve both brought sandwiches.', 'He has moved the big orders to a cousin\'s place, over the river.', 'He has let the cook go, and kept the chauffeur.'],
    mid: ['It\'s only one lawyer now, and he\'s bringing his own coffee.', 'The cousin over the river has sent him a bill.', 'The chauffeur has been asking about work.'],
    near: ['There hasn\'t been a lawyer since Friday.', 'Somebody has rung up from the bank three times, and he was out, and they could hear him being out.', 'He has asked the man at the paper what would look well.'] } },
  poor: { label: 'As poor as you are', line: 'He really hasn\'t got it. If you hold out for all of it, there won\'t be a place to go back to.', last: [18, 28], early: 1, clues: {
    long: ['He came out and asked one of them how the baby was. He wasn\'t being clever. He wanted to know.', 'His own daughter is in there, trying to do the work of nine people.', 'He takes the tram. He always has.'],
    mid: ['There\'s a man in there, measuring the machines.', 'His daughter has gone home. She was crying on the tram.', 'He has sold his watch. One of your own people saw it in the window.'],
    near: ['The sign has come down to be sold. It\'s good brass.', 'He sat down on the kerb with them, on the wrong side of the gate, and nobody knew what to say.', 'The man who was measuring the machines has come back with a truck.'] } },
  backed: { label: 'Somebody else\'s', line: 'There\'s somebody behind him who doesn\'t care how long it takes, and doesn\'t like to be seen.', last: [54, 76], early: 0, clues: {
    long: ['There\'s a man in the office who never takes his coat off.', 'A truck went in at two in the morning, with no name on the side of it.', 'He wanted to come out and talk. Somebody put a hand on his arm.'],
    mid: ['The man in the coat has started to look at the clock.', 'The trucks have stopped coming at night. One came at noon, and it was in a hurry.', 'They\'re arguing in there. You can\'t hear what about.'],
    near: ['The man in the coat has gone, and has left the door open.', 'The owner came out by himself, and lit a cigarette, and looked ten years younger.', 'Somebody has taken all of the files out, in a laundry basket.'] } },
};
export const TERMS: Record<string, { label: string; hint: string; hard: number }> = {
  pay: { label: 'A fifth more', hint: 'Money. Everybody understands it.', hard: 1 }, hours: { label: 'Ten hours, and no more', hint: 'They\'d see their children with the light on.', hard: 1.05 },
  safe: { label: 'That it doesn\'t kill anybody', hint: 'The door, the mixer, the air. It costs him more than you\'d think, and it\'s hard for him to say no to it out loud.', hard: 0.9 }, name: { label: 'That he signs with the union', hint: 'You\'d be in there for good. It\'s what he minds the most.', hard: 1.25 },
};
/** What a week of it can bring, and what can be said to it. */
export interface Blow { t: string; who?: 'low' | 'hungry' | 'loud'; answers: { key: string; label: string; hint: string; says: string; nerve?: number; one?: number; tin?: number; last?: number; heard?: number; hurt?: number; lie?: number; foul?: boolean; /** Out of his own pocket. */ mine?: number; skill?: 'nerve' | 'presence' | 'cunning'; bad?: string; badNerve?: number }[] }
export const BLOWS: Record<string, Blow> = {
  letters: { t: 'A letter has come to every house. It\'s been sent to the wives and the mothers, and not to the ones who are out. It\'s very kindly written. It asks them if they know what\'s in the tin.', answers: [
    { key: 'read', label: 'Read it out, at the meeting', hint: 'All of it, in the voice that it was written in.', says: 'You did the voice. You did it so well that you had to stop for them to finish laughing. Then an old woman at the back said, "But what is in the tin?"', nerve: 6 },
    { key: 'visit', label: 'Go round to the kitchens yourself', hint: 'It takes one of your evenings.', says: 'You went to eleven kitchens. In nine of them the letter was being used for something.', nerve: 9, one: -1 },
    { key: 'none', label: 'Don\'t mention it', hint: 'They\'ll all have read it.', says: 'Nobody mentioned it to you, either. That was how you knew.', nerve: -7 } ] },
  blacks: { t: 'There are forty men at the gate that nobody knows, with their collars up. They\'ve come in on the train. They\'ve been told that there\'s work. Nobody has told them why there is.', answers: [
    { key: 'talk', label: 'Tell them why', hint: 'It goes by your presence.', skill: 'presence', says: 'It took you an hour. Twenty-six of them went back to the station, and the others stood about, ashamed, and then one of them asked where he could sign.', nerve: 11, last: -4, bad: 'They listened to all of it. "I\'ve got children too," one of them said, and they went in.', badNerve: -9 },
    { key: 'line', label: 'Link arms, and don\'t move', hint: 'Somebody will be hurt. It goes by your nerve.', skill: 'nerve', says: 'Nobody got in. There\'s blood on the snow, and most of it isn\'t yours.', nerve: 10, last: -5, hurt: 1, bad: 'They got in, with the police on both sides of them. You found your hat in the afternoon.', badNerve: -12 },
    { key: 'food', label: 'Give them breakfast', hint: 'Out of the tin. They\'ve been on a train all night.', says: 'They ate it. Not one of them could look at the gate after that. It cost you two days\' soup.', tin: -0.22, nerve: 7, last: -3 } ] },
  one: { who: 'low', t: '{who} has been sent for. It was a car. They want {him} to be a foreman, at twice the money, from Monday, and {he} only has to walk in at the gate with {his} head up.', answers: [
    { key: 'say', label: 'Tell {him} to take it', hint: 'And to bring out what {he} hears.', says: '{He} went in on Monday. Everybody spat. {He} telephones you on Thursdays, from a drugstore, and {he} cries.', nerve: -5, heard: 1 },
    { key: 'child', label: 'Ask {him} what {he} would tell {his} children', hint: 'It goes by your presence.', skill: 'presence', says: '{He} was quiet for a long time. "You\'re a bastard," {he} said. {He} was on the line in the morning, before anybody.', nerve: 6, one: 0, bad: '"I\'d tell them that there was dinner," {he} said. {He} went in on Monday, and forty others watched {him} do it.', badNerve: -11 },
    { key: 'match', label: 'Pay {his} rent, out of the tin', hint: 'It would have to be a secret.', says: '{He} took it. {He} asked who else was getting it. You said nobody.', tin: -0.16, nerve: 2, lie: 1 } ] },
  sick: { who: 'hungry', t: 'There\'s a child ill at {who}\'s. It\'s the cold, and what they\'ve been eating. The doctor wants four dollars before he\'ll put his hat down.', answers: [
    { key: 'pay', label: 'Pay the doctor', hint: 'Out of the tin.', says: 'He put his hat down. The child will be all right. {He} hasn\'t missed a morning since, and {he} stands at the front.', tin: -0.12, nerve: 8 },
    { key: 'own', label: 'Pay him yourself', hint: 'Out of your own pocket.', says: 'It got round. You\'d asked them not to let it get round.', nerve: 11, mine: 9 },
    { key: 'cant', label: 'Say that there isn\'t enough', hint: 'There are four hundred of them.', says: '"I know," {he} said. {He} said it very gently, as if it was you who\'d come to {him}.', nerve: -9 } ] },
  window: { t: 'Somebody has put a brick through the owner\'s window, at home, at dinner. There was a note on it, and there are two mistakes in the note. It wasn\'t anybody that you sent.', answers: [
    { key: 'sorry', label: 'Send him a man with a pane of glass', hint: 'One of your own. For nothing.', says: 'He came out to watch it being put in. He said it was very good work. He held the putty.', last: -4, nerve: 3 },
    { key: 'quiet', label: 'Say that you don\'t know anything about it', hint: 'You don\'t.', says: 'It was in the paper, with a photograph of the soup.', nerve: -2, last: 3 },
    { key: 'more', label: 'Say that there are other windows', hint: 'He\'d be frightened. So would some of your own.', says: 'There was a policeman at his gate by nine, and one at yours.', last: -8, nerve: -5, foul: true } ] },
  priest: { t: 'The priest has been to see the owner, and now he has come to see you. He says that they\'re good people, on both sides. He says that it\'s nearly Easter.', answers: [
    { key: 'soup', label: 'Ask him to serve the soup', hint: 'In front of everybody, in his collar.', says: 'He did it for one day, and then he did it for all of them. The bishop wrote to him, and he used the letter to light the stove.', nerve: 9, last: -3 },
    { key: 'carry', label: 'Ask him what the owner looked like', hint: 'He can\'t tell you what was said.', says: '"Tired," he said, after a bit. He looked at his hat. "I oughtn\'t to have said that."', heard: 1 },
    { key: 'pray', label: 'Tell him to pray for the owner', hint: 'He would.', says: 'He said that he would. He mentioned you as well.', nerve: 1 } ] },
  gentlemen: { t: 'A man in a very good hat has come up the stairs. He\'s heard about the soup. His friends would like to pay for all of it, until it\'s over, however long that is. They like to see working people do well.', answers: [
    { key: 'no', label: 'Thank him, and show him the stairs', hint: 'He\'d know that you know who he is.', says: 'He looked at the soup. "It wants salt," he said.', nerve: 2 },
    { key: 'yes', label: 'Take it', hint: 'The tin would be full. You\'d never get them out of the hall.', says: 'It came in a van, with meat in it. Everybody cheered. One old man wouldn\'t eat it, and he wouldn\'t say why.', tin: 1.1, nerve: 9, foul: true } ] },
  fell: { t: 'It was the police horses. Somebody opened the gate from the inside and they came out at a trot. There\'s a woman with a broken arm, and the photograph of her is going to be in every paper in the country.', answers: [
    { key: 'paper', label: 'Sit with her while they take the picture', hint: 'She said that she didn\'t mind.', says: 'Money came, from people that you\'d never heard of, in towns that you\'d never been to. Some of it was stamps.', tin: 0.42, last: -7, nerve: 4 },
    { key: 'home', label: 'Take her home, and shut the door on them', hint: 'She\'s got a mother.', says: 'The mother gave you soup. Everybody heard that you\'d shut the door on the papers. You hadn\'t known that they were such a proud lot.', nerve: 10 } ] },
  dance: { t: 'It\'s Saturday, and nobody has been anywhere for weeks. Somebody has got a fiddle. Somebody\'s got a barrel.', answers: [
    { key: 'yes', label: 'Have a dance in the hall', hint: 'It would cost a bit. It would be the best thing that anybody remembers of it.', says: 'It went on until four. Two of them are getting married because of it. On Monday there were more on the line than there\'d been on the first day.', tin: -0.14, nerve: 13 },
    { key: 'no', label: 'Say that it isn\'t the time', hint: 'What would it look like?', says: 'They had it anyway, in somebody\'s yard. You could hear it from the hall.', nerve: -4 } ] },
};
export const VOICES: Record<string, { label: string; hint: string }> = {
  tin: { label: 'Tell them what\'s in the tin', hint: 'The number, whatever it is. If there\'s plenty, it cheers them up. If there isn\'t, they\'ll respect you for it, and be frightened.' },
  why: { label: 'Tell them again why they came out', hint: 'It works very well once, and not so well after that.' },
  soon: { label: 'Tell them that he\'s nearly finished', hint: 'If he is, they\'ll think that you can see through walls. If he isn\'t, they\'ll remember that you said it.' },
  lie: { label: 'Tell them that there\'s more money coming', hint: 'There isn\'t. It works every time, until somebody asks where it is.' },
};
