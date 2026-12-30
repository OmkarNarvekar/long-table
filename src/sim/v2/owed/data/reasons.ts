// Why somebody asks for money, and how they go about it. `says` is what they tell him. Some of them mean something else, and `real` is what
// it turns out to be. `eyes`: what he might notice if he's any good at people. It's true either way.
// Gaps (kit.ts, `fill`): {He} {he} {him} {his} {His} are whoever is asking, {p} the whole name, {p.first} the first, {mate} a husband or a wife,
// and [mate? a|b] goes by whether there's one.
export interface Reason {
  key: string; sum: number; for_: string; says: string; real: string; eyes: [honest: string, bent: string]; /** How likely it is to be the other thing. */ bent: number;
  years?: [number, number]; /** Only in the cold months. */ cold?: true; /** Before this year, only a man would say it. */ men?: number;
  /** Who there has to be for it to be so. Somebody who's lying can say it all the same. */ kin?: 'sister' | 'son' | 'girl' | 'abroad';
  /** What there is to see has to be seen in his own house. */ home?: true;
  /** How old he has to be to say it. */ from?: number;
}
export const REASONS: Reason[] = [
  { key: 'wedding', sum: 90, for_: 'a wedding', kin: 'sister', says: 'My sister\'s getting married. It\'s the hall. They want half of it by Friday, and I told her that it was all paid.', real: 'horses', eyes: ['{He} has the caterer\'s bill, and somebody has gone down it with a pencil, crossing out the lobster.', '{He} can\'t remember what the hall is called. {His} shoes are new.'], bent: 0.25 },
  { key: 'tooth', home: true, sum: 40, for_: 'a dentist', kin: 'son', says: 'It\'s for the boy. It\'s his teeth. He doesn\'t cry any more, he only sits there.', real: 'whisky', eyes: ['There\'s a small boy on your step with a scarf tied round his head.', '{He} smells of cloves. It isn\'t for teeth.'], bent: 0.15 },
  { key: 'truck', sum: 220, for_: 'a truck', men: 1960, says: 'There\'s a man selling a truck. It runs. If I had it by Monday, I\'d have three days\' work a week, and I\'d pay you out of that.', real: 'a cousin who said that he had a truck', eyes: ['{He} has worked it out on the back of an envelope: tyres, fuel, you.', '{He} hasn\'t seen the truck. {He} has seen a photograph.'], bent: 0.3, years: [1920, 1990] },
  { key: 'rent', sum: 45, for_: 'the rent', says: 'It\'s two months. He\'s putting us out on the first. He\'s been very decent about it, up to now.', real: 'horses', eyes: ['[mate?{His} {mate} is on the other side of the road, pretending to look at hats.|{He} has brought the landlord\'s letter, and has ironed it.]', 'It was two months at Christmas as well.'], bent: 0.25 },
  { key: 'mother', sum: 130, for_: 'a passage', kin: 'abroad', says: 'I want to bring my mother over. She\'s got a cough, and she\'s got nobody. I\'ve got the letter here, if you want to read it.', real: 'a girl in Baltimore', eyes: ['The letter has been folded so often that it\'s in four pieces. {He} knows it by heart.', 'You asked to see the letter. It\'s from {his} mother. It says that she\'s very well.'], bent: 0.2, years: [1920, 1965] },
  { key: 'shop', from: 28, sum: 260, for_: 'a shop', says: 'I\'ve been cutting other people\'s hair for eleven years. There\'s a place on the corner with two chairs already in it.', real: 'a card game with a man called Dutch', eyes: ['{He} looked at your hair, twice, and couldn\'t help it.', 'You asked how many chairs. {He} said three.'], bent: 0.25 },
  { key: 'bail', sum: 110, for_: 'somebody\'s bail', says: 'They\'ve got our lodger, and he didn\'t do it. Well, he was there. He\'s the only one in the house who pays on time.', real: 'a debt to somebody worse than you', eyes: ['{He} has come straight from the courthouse, and still has the ticket for the cloakroom.', '{He} keeps looking at the street behind {him}.'], bent: 0.3 },
  { key: 'grave', sum: 60, for_: 'a funeral', says: 'I\'d like there to be a stone. There\'s only a number on it at the moment. I go on Sundays and I have to count.', real: 'whisky', eyes: ['There\'s mud on {his} knees.', 'You remember the funeral. There\'s a stone.'], bent: 0.12 },
  { key: 'machine', sum: 150, for_: 'a sewing machine', says: 'With two machines I could take on my cousin, and we\'d do shirts for the store on Tenth Street. They\'ve said so. They\'ve put it in writing.', real: 'the last machine, which was never paid for', eyes: ['{His} fingers have got holes in them.', 'You read what they\'d put in writing. It says that they\'d think about it.'], bent: 0.2, years: [1920, 1970] },
  { key: 'school', sum: 170, for_: 'a school', kin: 'girl', says: 'She came top. Of all of them. They\'ll take her, but there\'s a uniform, and there are books, and I sweep the floor there, so I know what the others have got.', real: 'the rent, really', eyes: ['{He} has brought the certificate, in a frame.', '{He} said "she" and then "he".'], bent: 0.1 },
  { key: 'glasses', sum: 25, for_: 'a pair of glasses', says: 'I\'ve put salt in the coffee twice this week, and on Friday I said good morning to a coat. It\'s only a pair of glasses. They won\'t grind them until they\'ve seen the money.', real: 'gin', eyes: ['You showed {him} the headline. {He} held it out at the end of {his} arm, and then asked you what it said.', '{He} told you the time, from the clock at the other end of the street.'], bent: 0.15 },
  { key: 'coal', home: true, sum: 30, for_: 'coal', cold: true, says: 'The coal man won\'t leave any more until he has seen something for the last four sacks. We\'ve burned the shelf. We\'ve all begun to look at the table.', real: 'cards', eyes: ['{He} has two coats on, and has got as near to your stove as anybody can without being cooked.', 'There\'s smoke coming out of {his} chimney. You can see it from your window.'], bent: 0.15, years: [1920, 1958] },
  { key: 'tools', sum: 70, for_: 'a set of tools', men: 1965, says: 'I start on the Monday. But you have to bring your own tools, and mine have been in the pawnshop for a year. I go by and look at them.', real: 'cards', eyes: ['{He} has had the pawn ticket in {his} hand for so long that the number has come off on {his} thumb.', 'You shook hands. {He} has never held a hammer in {his} life.'], bent: 0.25 },
  { key: 'coat', sum: 40, for_: 'a coat', says: 'They\'ll see me on Thursday, about a desk. I can do a desk. But you can\'t go in and ask for one in this.', real: 'horses', eyes: ['{He} turned round, to show you. You could see daylight through the back of it.', 'There were two tickets from the track sticking out of the pocket.'], bent: 0.2 },
  { key: 'cart', sum: 60, for_: 'a licence', says: 'I\'ve got the cart, and I\'ve got the apples. What I haven\'t got is the licence. A policeman has been to ask me about it three times, and he\'s had nine apples.', real: 'a cart that was never there', eyes: ['{He} has brought you an apple, and has polished it.', 'You asked what kind of apples they were. "Round," {he} said.'], bent: 0.2, years: [1920, 1955] },
  { key: 'horse', sum: 140, for_: 'a horse', men: 2020, says: 'It\'s the horse. He\'s lying down, and he never lies down. I can\'t do the round without him, and there\'s a man at the yard who\'d let me have his.', real: 'a faster horse', eyes: ['There\'s straw all down {his} back. {He} has been sleeping beside it.', 'You asked what the horse was called. You\'d seen the name in the paper, at nine to two.'], bent: 0.3, years: [1920, 1936] },
  { key: 'roof', sum: 90, for_: 'a roof', says: 'It comes in on the bed. I\'ve moved the bed twice, and there isn\'t anywhere left to move it to.', real: 'a man who was going to double it by Friday', eyes: ['It has been raining since Sunday, and only one side of {him} is wet.', 'There are two more floors on top of {his}. You\'d never thought to count them before.'], bent: 0.25 },
  { key: 'fine', sum: 35, for_: 'a fine', says: 'I can pay it, or I can sit it out. If I sit it out, it\'s ten days, and I\'ve told everybody at home that it was settled.', real: 'the beginning of another one', eyes: ['The paper has a stamp on it, and a date. The date is tomorrow.', 'It\'s somebody else\'s name on the paper. {He} kept {his} thumb over it for as long as {he} could.'], bent: 0.2 },
  { key: 'doctor', home: true, sum: 110, for_: 'a doctor', says: 'He says that it\'s got to come out. He\'s drawn me a picture of it. He won\'t do it for the picture.', real: 'whisky', eyes: ['{He} sat down very carefully, and didn\'t lean back.', '{He} told you that it was on the left, and had {his} hand on the right.'], bent: 0.2 },
  { key: 'cab', sum: 200, for_: 'half of a cab', men: 1965, says: 'There\'s half of a cab going. He\'d have the days, and I\'d have the nights. It\'s a good cab. It\'s only been in the river once.', real: 'cards', eyes: ['{He} told you the quickest way to three places that you hadn\'t asked about.', '{He} can\'t drive. There\'s a wall on your street that still shows where {he} tried.'], bent: 0.25, years: [1925, 2012] },
  { key: 'papers', sum: 95, for_: 'a lawyer', says: 'It\'s one more form. The lawyer says so, and he has said so about every form. If it isn\'t in by the thirtieth, they go back to the beginning.', real: 'a man with an office who wasn\'t a lawyer', eyes: ['{He} has all of it with {him}, in a pillowcase, tied up by the year.', 'You\'d heard of the lawyer. You\'d been to his funeral.'], bent: 0.2, years: [1924, 2019] },
  { key: 'van', home: true, sum: 180, for_: 'a van', says: 'There\'s a van going. It says "Fresh Fish" down the side, and it\'d cost more to take that off than to buy it. I\'d be doing carpets.', real: 'a van that nobody could start', eyes: ['{He} had a tape with {him}, and measured your doorway while you thought about it.', 'You asked whose van it was. {He} said that it was a friend\'s, and then that it was red.'], bent: 0.25, years: [1960, 2019] },
  { key: 'phone', sum: 20, for_: 'a phone', says: 'They ring you with the work now. If they can\'t ring you, they ring the next one on the list, and I\'ve been the next one on the list all my life.', real: 'the rent, really', eyes: ['The one that {he} has got is held shut with a rubber band.', 'It rang in {his} pocket while {he} was telling you.'], bent: 0.2, years: [1998, 2019] },
];
export const REASON = Object.fromEntries(REASONS.map((r) => [r.key, r])) as Record<string, Reason>;

/** Who's asking, for the ways of telling it that aren't always so. `last`: how it went, if they've asked before. */
export interface Asker { month: number; known: boolean; last?: 'no' | 'gave' | 'paid' }
/** One way that a letter can be told: its title goes with its words. */
export interface Way { title: string; t: string }
/** How they go about it. {quote} is what they say, and {sum} is what it comes to. `at`: it's in the street, or they won't come in any further. */
export const ASKING: (Way & { at?: 'street' | 'mat'; if?: (a: Asker) => boolean; last?: Asker['last'] })[] = [
  { title: '{p} has been standing outside for a while', t: '{quote}\n\n{He} wants {sum}. {He} said the last part to your shoes. {nod}' },
  { title: '{p} will only be a minute', at: 'mat', t: 'You were at your supper. {p} stood on the mat, and couldn\'t be got past it.\n\n{quote}\n\nIt\'s {sum}. {He} told your plate that it smelled very nice.' },
  { title: '{p} happened to be going your way', at: 'street', t: '{p} walked beside you for three streets, and talked about the weather. At the fourth {he} stopped.\n\n{quote}\n\n{He} had to be asked twice how much. It\'s {sum}.' },
  { title: '{p} wondered if you had a minute', t: 'Somebody knocked, and by the time that you\'d opened the door {p} was going back down the steps. {He} had to be called up them again.\n\n{quote}\n\n"{sum}," {he} said, "if it\'s no trouble."' },
  { title: '{p} has written it down', t: 'It\'s on a piece of paper, so that nothing would be left out. {p} read it to you, with one finger under the words.\n\n{quote}\n\nThe last line is {sum}. {He} turned the paper round, so that you could see for yourself.' },
  { title: '{p} hasn\'t come about anything', t: 'It isn\'t about money, {he} says, before you\'ve said a word.\n\n{quote}\n\nIt\'s {sum}.' },
  { title: '{p} was only passing', at: 'street', t: 'You were buying a newspaper. {p} stopped beside you, and waited for the change to go back into your pocket.\n\n{quote}\n\n"{sum}," {he} said. The man who sells the papers had begun to count his pennies, very slowly, with his head on one side.' },
  { title: 'There was a queue, and {p} was in no hurry', at: 'street', t: '{p} let two people go in front of {him} at the baker\'s, so as to be standing next to you.\n\n{quote}\n\nIt came to {sum}. {He} told you that behind {his} hand, and then asked for one roll.' },
  { title: '{p} has tried three other people', t: '{p} has told this to three other people already, and it\'s getting shorter.\n\n{quote}\n\n"So it\'s {sum}," {he} said. "This is where they say that they\'ll think about it."' },
  { title: '{p} wouldn\'t sit down', at: 'mat', if: (a) => a.month > 10 || a.month < 2, t: 'There was snow on both of {p}\'s shoulders, so {he} can\'t have only just come.\n\n{quote}\n\nIt\'s {sum}. {He} wouldn\'t sit, because of what it would do to your chair.' },
  { title: '{p} has been working up to it since noon', if: (a) => a.month > 4 && a.month < 8, t: 'It was too hot for anybody to be out, and {p} was out, across from your door, on the side of the street without any shade.\n\n{quote}\n\n{He} drank two glasses of water, and then told you how much. It\'s {sum}.' },
  { title: '"{Sir}," said {p}', if: (a) => a.known, t: '{p} has known you for years, and has never called you that before.\n\n{quote}\n\n"It\'s {sum}, {sir}," {he} said, and did it again.' },
  { title: '{p} has crossed the road', at: 'street', last: 'gave', t: '{He} crosses it when {he} sees you, as a rule, on account of the money that you wouldn\'t let {him} call a loan. Today {he} crossed it in your direction.\n\n{quote}\n\nIt\'s {sum}. {He} would like it to be a loan this time.' },
  { title: '{p} isn\'t going to bring it up', last: 'no', t: '{p} asked you once before, and you couldn\'t manage it. {He} would like you to know that {he} never thinks about that.\n\n{quote}\n\nIt\'s {sum}.' },
  { title: '{p} is good for it', last: 'paid', t: '{p} paid you back, the last time, to the dollar, and has come to see if there\'s any more where that came from.\n\n{quote}\n\n"{sum}," {he} said. "You know what I\'m like."' },
];
/** When he has had a look at them, and said nothing yet. {eyes} is what he saw. */
export const LOOKED: Way[] = [
  { title: '{p.first} is still standing there', t: '{eyes}\n\n{He} wants {sum}, for {for}.' },
  { title: 'You took a good look at {p.first}', t: 'You didn\'t say anything for a while, and {he} let you not say it.\n\n{eyes}\n\nIt\'s {sum}. It\'s for {for}.' },
  { title: '{p.first} is waiting', t: '"It\'s for {for}," {he} said again, because nobody had said anything.\n\n{eyes}\n\nIt\'s still {sum}.' },
  { title: '{p.first} saw you looking', t: '{eyes}\n\n{He} saw you see it. It\'s {sum}, for {for}.' },
  { title: 'It\'s your turn to say something', t: 'You let {him} get to the end of it, and looked.\n\n{eyes}\n\n{sum}, {he} says, for {for}.' },
];
/** How it ends: [when, what's said]. `seen`: they both know that it isn't for that. */
type Ends = { t: string; at?: 'in' | 'out'; seen?: true }[];
export const ASKED: Record<'yes' | 'half' | 'no', Ends> = {
  yes: [
    { t: '{He} counted it, and then was ashamed of having counted it. "By the month," {he} said. You said that by the month was fine.' },
    { at: 'in', t: 'You put it on the table, and talked about something else until that was easier. {He} went off without it, and had to come back up the steps.' },
    { t: 'There wasn\'t anything to sign. {He} wrote {his} name on the edge of your newspaper, and the sum, and underlined it, and tore it off for you.' },
    { t: '"The first of the month," {he} said. "You\'ll see me coming." {He} put half of it in one pocket and half in the other, in case of thieves.' },
    { t: '{He} asked what you wanted for it. You said that you wanted it back. {He} waited for the rest of it.' },
    { at: 'in', t: 'It went into an envelope that had had the gas bill in it. {He} promised to bring you back the envelope as well.' },
    { at: 'in', t: '{He} thanked you four times, going backwards. The last one was to the coat stand.' },
    { at: 'out', t: 'You both turned your backs on the street to do it. {He} counted it, and lost count, and said that {he} trusted you.' },
    { seen: true, t: '{He} counted it, and then was ashamed of having counted it. You both know that it isn\'t for that. Neither of you said so.' },
    { seen: true, t: '{He} began to tell you some more about it, and you held up your hand. {He} took the money.' },
    { seen: true, t: 'You said that you hoped it would all go well. {He} had to think for a moment what you meant.' },
    { seen: true, t: '"For {for}," you said, and gave it to {him}. "For {for}," {he} said.' },
  ],
  half: [
    { t: '{He} said that {he} couldn\'t take it, and then {he} took it. {He} crosses the road now when {he} sees you. It isn\'t that {he} doesn\'t like you.' },
    { t: '"Then what is it?" {he} said. You hadn\'t got a word for it. {He} put it away without folding it, and has been very polite to you ever since.' },
    { t: '{He} made you say it twice, that you didn\'t want it back. There was a cake on your step that Sunday, and it weighed as much as a cake can.' },
    { t: '{He} wouldn\'t go until you\'d taken something for it. You\'ve got {his} umbrella now. It has rained since, and you saw {him} go by.' },
    { t: '{He} told the whole street what you\'d done. {He} told them what {he}\'d asked you for, too.' },
    { t: '"I asked for a loan," {he} said, and took it. {His} ears were red. They were red again on the Saturday, when {he} met you by the fish.' },
  ],
  no: [
    { t: '"No, no," {he} said. "Of course." {He} thanked you. {He} went as far as the corner, and stood there, and then went the other way.' },
    { t: 'You said that things were tight. {He} looked at your coat, and said that they were.' },
    { t: 'You\'d got as far as "The thing is" when {he} remembered that {he} had to be somewhere.' },
    { t: 'You gave {him} the name of somebody who might. {He} had just come from there.' },
    { t: '{He} was very good about it. {He} asked if you were all right yourself.' },
    { t: '{He} said that it didn\'t matter. Then {he} stood there, because {he} hadn\'t thought about what came after that.' },
    { t: '"That\'s what I said you\'d say," {he} told you. {He} didn\'t say whom {he}\'d said it to.' },
    { seen: true, t: '{He} had a second story ready. You could see {him} decide not to bother with it.' },
    { seen: true, t: '{He} said that it was sad, what money does to people, and asked you for the fare home.' },
  ],
};
/** What goes on the page when they're late with it the first time, and when it has all come back. */
export const LATE = ['{p.first} wasn\'t in when it was due. The curtain moved.', '{p.first} had a cold on the day that it was due. You could hear {him} having it, through the door.', '{p.first} said that it would be Friday. It has been two Fridays.', '{p.first} met you on the day that it was due, and told you about {his} back.'];
export const PAID = ['{p} has paid you all of it. {He} brought the last of it in {his} good clothes.', '{p} has paid you all of it, and then didn\'t know how to leave.', '{p} has paid you all of it. {He} wanted something that said so, and you wrote it on a paper bag.'];
