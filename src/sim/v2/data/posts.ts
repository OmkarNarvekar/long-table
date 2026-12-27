// The places where a man can have a job in the daytime. Each one pays, lends him something, and knows something that a stranger
// doesn't. `jobs` are the kinds of work that somebody on the inside could do there (see day/post.ts).
import type { NightKind } from '../types';

export interface PostDef {
  key: string; label: string; from?: number; to?: number;
  /** What it is called, and one name is picked for good. */
  names: string[];
  /** A month's pay in the money of 1920. */
  pay: number;
  /** What you do there, after "You". */
  does: string;
  boss: string; mate: string; role: string;
  /** Belongs to somebody who lives round the corner from it, and not to a company. */
  small?: boolean;
  jobs: string[];
  /** What you can bring away for one night, and the kind of night it's good for. */
  lend: { night: NightKind; label: string; out: string };
  /** What you've found out, a third of the way in, and two thirds. */
  learn: [string, string];
}
export const POSTS: PostDef[] = [
  { key: 'pier', label: 'On the fruit pier', to: 1975, names: ['Pier Nine', 'the Lemon Pier', 'the Garrow Street pier'], pay: 62, does: 'carry bananas off boats', boss: 'the hiring boss', mate: 'a longshoreman', role: 'dockworker', jobs: ['pilfer', 'tally', 'warehouse', 'x_barge', 'x_customs'],
    lend: { night: 'road', label: 'Borrow a hook and a hand truck', out: 'A hand truck, two hooks, and a pass with somebody\'s thumb on it. Nobody stops a man who is pushing something.' },
    learn: ['They count the crates on the way off the boat. After that they count the bill.', 'One man signs for everything that goes out of the gate after six. He can\'t see much without his glasses, and he hates his glasses.'] },
  { key: 'laundry', label: 'In a laundry', names: ['the Snow Lily Laundry', 'the Pell Row Steam Laundry', 'Oakes and Sister'], pay: 48, does: 'turn a mangle, and mind your fingers', boss: 'the owner', mate: 'a presser', role: 'shopkeeper', small: true, jobs: ['x_hotel', 'x_till', 'x_safe'],
    lend: { night: 'talk', label: 'Borrow a uniform', out: 'A doorman\'s coat, a waiter\'s jacket and a policeman\'s trousers. They want them back by Thursday, pressed.' },
    learn: ['You can tell a man\'s week from his shirts.', 'Four hotels send their uniforms here. On Wednesdays there are sixty of them on one rail, and nobody has counted the rail.'] },
  { key: 'theatre', label: 'Behind the stage at a theatre', names: ['the Alhambra', 'the Palace on Marble Street', 'the Little Regent'], pay: 55, does: 'pull ropes and sweep up feathers', boss: 'the stage manager', mate: 'a stagehand', role: 'clerk', jobs: ['show', 'x_safe', 'x_till', 'crowd'],
    lend: { night: 'talk', label: 'Borrow a costume and a nose', out: 'A grey wig, a bishop\'s ring, and a nose in a tin. The dresser showed you how the nose goes on.' },
    learn: ['The takings sit in the manager\'s office until the bank opens on Monday.', 'There\'s a trapdoor under the third row. It comes up in the shop next door, and the shop doesn\'t know.'] },
  { key: 'ice', label: 'On an ice wagon', to: 1948, names: ['Mazur\'s Ice', 'the Clear Pond Ice Company', 'Polar Ice and Coal'], pay: 52, does: 'carry ice up other people\'s back stairs', boss: 'the owner', mate: 'an ice man', role: 'shopkeeper', small: true, jobs: ['x_house', 'x_wine', 'pawn'],
    lend: { night: 'in', label: 'Borrow the back stairs', out: 'You know every kitchen door on the round, and which of them is only on a hook.' },
    learn: ['Cooks talk. They talk to the ice man most of all, because he\'s gone in a minute.', 'Eleven houses on the hill stop their ice for the summer. That\'s eleven empty houses, with dates.'] },
  { key: 'barber', label: 'Sweeping up for a barber', names: ['the Three Chairs', 'Salon Umberto', 'the Marble Street Barbers'], pay: 40, does: 'sweep up hair, and hold the towel', boss: 'the barber', mate: 'the second chair', role: 'shopkeeper', small: true, jobs: ['x_sitin', 'x_game', 'book', 'x_photo'],
    lend: { night: 'lean', label: 'Borrow what the barber knows', out: 'He told you about the man while he stropped the razor. It took an hour, and some of it was about the man\'s mother.' },
    learn: ['People tell a barber things that they wouldn\'t tell a priest, since he has the razor.', 'Three captains and a judge sit in the same chair on different days. They all complain about the same bookmaker.'] },
  { key: 'hotel', label: 'In a hotel kitchen', names: ['the Hotel Belvoir', 'the Grand Pacific Hotel', 'the Harcourt'], pay: 50, does: 'peel, scrub, and carry trays up the back stairs', boss: 'the head porter', mate: 'a waiter', role: 'clerk', jobs: ['x_hotel', 'gems', 'jeweller', 'x_photo'],
    lend: { night: 'in', label: 'Borrow a pass key', out: 'A key on a brass pear. It opens nineteen doors, and squeaks in one of them.' },
    learn: ['Room service knows who is in the room, and who ought to be.', 'The guests\' boxes are behind the desk. The night man goes out for a smoke at ten past three, every night, for as long as it takes to smoke it.'] },
  { key: 'yard', label: 'In the freight yard', names: ['the Harrow and Western yard', 'the Coast and Interior sidings', 'the Junction Street yard'], pay: 60, does: 'couple wagons, and jump when they shout', boss: 'the yard master', mate: 'a brakeman', role: 'dockworker', jobs: ['x_seal', 'truck', 'warehouse', 'rail'],
    lend: { night: 'road', label: 'Borrow the timetable', out: 'It\'s the real one, in pencil, with what each train is carrying and where it has to wait.' },
    learn: ['Every wagon has a seal, and every seal has a number. Nobody reads the number.', 'The 2.40 stops at the signal for eleven minutes because of a mistake that somebody made in 1911.'] },
  { key: 'watch', label: 'Night watchman at a warehouse', names: ['Harbour and Overseas Storage', 'the Dunmore warehouse', 'Coldwell Bonded Stores'], pay: 46, does: 'walk round with a lamp, and punch a clock', boss: 'the manager', mate: 'the other watchman', role: 'clerk', jobs: ['warehouse', 'loft', 'cigs', 'truck'],
    lend: { night: 'in', label: 'Borrow the lamp and the cap', out: 'A cap, a lamp and a time clock. Everybody says goodnight to a man with a time clock.' },
    learn: ['You can punch the whole night\'s clock in ten minutes if you walk fast.', 'The alarm goes to a box in the hall. The box goes to nobody. They stopped paying for it in the spring.'] },
  { key: 'undertaker', label: 'Driving for an undertaker', names: ['Coyle and Daughter', 'the Quiet Rest', 'Abruzzi Brothers, Funerals'], pay: 58, does: 'drive slowly, and look sorry', boss: 'the undertaker', mate: 'a bearer', role: 'shopkeeper', small: true, jobs: ['x_coroner', 'x_will', 'body', 'hearse'],
    lend: { night: 'road', label: 'Borrow the hearse', out: 'It\'s full of petrol, and it smells of lilies. Policemen take their hats off to it.' },
    learn: ['Nobody has ever asked to look inside.', 'The heirs all come on the same day, and they all talk in the car. You\'ve heard eleven wills this year.'] },
  { key: 'stables', label: 'At the racing stables', names: ['the Gardens stables', 'Dillard\'s yard, by the track', 'the Old Mile stables'], pay: 44, does: 'get up at four and walk horses round', boss: 'the trainer', mate: 'a groom', role: 'clerk', jobs: ['race', 'x_ringer', 'book', 'track'],
    lend: { night: 'talk', label: 'Borrow a gentleman\'s badge', out: 'An owner\'s badge, on a green string. People open gates for it and call you sir.' },
    learn: ['The horses don\'t know which of them is supposed to win. The grooms do.', 'The money leaves the track by the laundry gate, twenty minutes after the last race. It goes in a laundry basket.'] },
  { key: 'building', label: 'On a building site', names: ['Crown Heights Land and Building', 'Ostrander and Sons', 'the Tamsin Construction Company'], pay: 66, does: 'carry bricks up a ladder', boss: 'the site foreman', mate: 'a bricklayer', role: 'dockworker', jobs: ['x_ghosts', 'payroll', 'x_strip', 'inspector'],
    lend: { night: 'in', label: 'Borrow a ladder and a plan', out: 'Two ladders, and a drawing of every wall in the building with the thickness marked.' },
    learn: ['Forty men are paid here on a Friday. You\'ve only ever counted thirty-one.', 'The money comes in a biscuit tin, on the tram, with a boy of nineteen. He reads on the way.'] },
  { key: 'garage', label: 'In a garage', names: ['the Corner Garage', 'Lindqvist Motors', 'Vine Street Repairs'], pay: 57, does: 'lie under other people\'s cars', boss: 'the owner', mate: 'a mechanic', role: 'shopkeeper', small: true, jobs: ['x_getaway', 'x_odometer', 'cars', 'chop', 'x_repo'],
    lend: { night: 'road', label: 'Borrow a car that isn\'t in the book', out: 'It\'s black and it starts first time, and the owner is in the country until the ninth.' },
    learn: ['A car that comes in on Friday isn\'t missed until Monday.', 'Four of the customers never ask what it cost. One of them has two sets of plates, and a boot that\'s deeper on the inside than the outside.'] },
  { key: 'press', label: 'At a printer\'s', names: ['the Gutter Press', 'Pinder and Lowe, Printers', 'the Harbour Printing Works'], pay: 59, does: 'feed paper to a machine that would like your hand', boss: 'the printer', mate: 'a compositor', role: 'shopkeeper', small: true, jobs: ['labels', 'taxstamp', 'queer', 'x_names', 'x_will'],
    lend: { night: 'talk', label: 'Borrow a letterhead', out: 'Forty sheets, with the name of a firm that sounds as if you\'d heard of it.' },
    learn: ['People believe anything with a good margin.', 'The city has its permits printed here. The spoiled ones go in a bin, and there\'s nothing wrong with them.'] },
  { key: 'cinema', label: 'Tearing tickets at a cinema', from: 1925, names: ['the Majestic', 'the Orpheum', 'the Star on Vine Street'], pay: 42, does: 'tear tickets, and wake people up at the end', boss: 'the manager', mate: 'the projectionist', role: 'clerk', jobs: ['x_till', 'x_safe', 'x_coinbox', 'crowd'],
    lend: { night: 'lean', label: 'Borrow the back row', out: 'Row Z, for as long as you like, with a war on the screen. Nobody hears anything in row Z.' },
    learn: ['The same ticket can be sold three times, if you tear it with your thumb over the number.', 'Saturday\'s money goes up to the office in a popcorn box.'] },
  { key: 'phones', label: 'Climbing poles for the telephone company', from: 1928, to: 1998, names: ['the telephone company', 'Harrow Telephone and Telegraph'], pay: 72, does: 'climb poles and get shouted at by dogs', boss: 'the district foreman', mate: 'a lineman', role: 'clerk', jobs: ['x_wire', 'x_coinbox', 'x_phones', 'x_sweep'],
    lend: { night: 'lean', label: 'Borrow a pair of headphones', out: 'You sat in a box on Vine Street for an evening. He rings his sister every night at eight, and you know what about.' },
    learn: ['Anybody will let you in if you\'ve got a belt with tools on it.', 'Every line in the neighbourhood goes through one green cupboard. It\'s locked with a bit of wire.'] },
  { key: 'taxi', label: 'Driving a taxi', from: 1922, names: ['Checker Star Cabs', 'the Night Owl Cab Company', 'Harrow Yellow'], pay: 64, does: 'drive people home, and listen', boss: 'the dispatcher', mate: 'another driver', role: 'clerk', jobs: ['x_getaway', 'x_follow', 'x_carry', 'x_house'],
    lend: { night: 'road', label: 'Borrow a cab with the light off', out: 'Nobody in this city has ever remembered a taxi.' },
    learn: ['People in the back think that you can\'t hear.', 'You took a man with a black bag to the same door on four Thursdays. He tips well, and he looks behind him.'] },
  { key: 'airport', label: 'Loading at the airfield', from: 1946, names: ['the night freight at Harrow Field', 'Crosswind Cargo', 'Pan Harrow Airways'], pay: 78, does: 'load aeroplanes in the rain', boss: 'the shift supervisor', mate: 'a loader', role: 'dockworker', jobs: ['airfield', 'x_customs', 'truck', 'warehouse'],
    lend: { night: 'road', label: 'Borrow a van and a yellow jacket', out: 'A yellow jacket, a clipboard, and a van with a light on top. Gates go up when they see it.' },
    learn: ['What\'s valuable goes in the cage. What\'s very valuable is left outside the cage, with a coat over it, so that nobody will ask.', 'The paper and the box travel separately, and for one night a week nobody has both.'] },
  { key: 'club', label: 'On the door of a nightclub', from: 1934, names: ['the Blue Parrot', 'Club Mirabel', 'the Velvet Room'], pay: 60, does: 'say who comes in, and who has had enough', boss: 'the manager', mate: 'the barman', role: 'clerk', jobs: ['nightclub', 'x_door', 'x_till', 'x_photo', 'x_safe'],
    lend: { night: 'hold', label: 'Borrow two of the doormen', out: 'They\'re brothers. Between them they\'ve got one neck. They\'ll stand where you put them.' },
    learn: ['You know who came with whom, and who left with whom.', 'The barman pours short, the manager writes short, and the owner thinks that it\'s a bad year for clubs.'] },
  { key: 'hospital', label: 'A porter at the Mercy', names: ['the Mercy Hospital', 'St Brendan\'s'], pay: 49, does: 'push people about, some of them alive', boss: 'the head porter', mate: 'a nurse', role: 'clerk', jobs: ['x_fall', 'x_coroner', 'x_clinic', 'medicinal'],
    lend: { night: 'hold', label: 'Borrow a doctor', out: 'He\'s young, he owes you for a Thursday, and he\'ll sit in the car with his bag until it gets light.' },
    learn: ['Nobody stops a man with a trolley.', 'The files are in the cellar, in order. You could be anybody, in that cellar.'] },
  { key: 'market', label: 'On a market stall', names: ['the Corn Market', 'the Saturday market on Vine Street'], pay: 45, does: 'shout about cabbages', boss: 'the stallholder', mate: 'the next stall', role: 'shopkeeper', small: true, jobs: ['x_market', 'x_peddle', 'boosters', 'streetgames'],
    lend: { night: 'hold', label: 'Borrow the whole market', out: 'Nine men with barrows, who\'ll be in the way when you want them to be.' },
    learn: ['It all comes through here once. A lot of it comes through twice.', 'The toll man counts the stalls at seven. There are fourteen more by eight.'] },
  { key: 'parcels', label: 'Driving a parcel van', from: 1982, names: ['Swiftline Parcels', 'Door to Door Express', 'Kite Couriers'], pay: 66, does: 'leave parcels with people\'s neighbours', boss: 'the depot manager', mate: 'another driver', role: 'clerk', jobs: ['truck', 'x_house', 'knockoffs', 'package', 'x_names'],
    lend: { night: 'talk', label: 'Borrow the van and the scanner', out: 'A brown jacket and a thing that beeps. Everybody signs. Nobody has ever read what they sign.' },
    learn: ['You know who is out all day, because you\'re the one with their parcels.', 'The phones come in on Wednesday, in plain boxes, with a different name on the label. It\'s always the same different name.'] },
  { key: 'office', label: 'Cleaning offices at night', from: 1950, names: ['Whitlock, Stearne and Company', 'the Unity Federal building', 'the Exchange Tower'], pay: 47, does: 'empty bins on the ninth floor', boss: 'the supervisor', mate: 'another cleaner', role: 'clerk', jobs: ['bonds', 'stock', 'x_names', 'x_mortgage', 'x_safe'],
    lend: { night: 'in', label: 'Borrow a mop and a badge', out: 'A bucket, a badge and a bunch of keys. You could walk out with a desk.' },
    learn: ['The bins tell you everything, a day late.', 'There\'s a man on nine who writes his passwords inside his drawer. Before that he wrote the number of the safe there.'] },
];
export const POST: Record<string, PostDef> = Object.fromEntries(POSTS.map((p) => [p.key, p]));

/** What he is there, as he goes up. */
export const STAGES: { label: string; line: string; mult: number }[] = [
  { label: 'A hand', line: 'You do what you\'re told, and people see you do it.', mult: 1 },
  { label: 'The charge hand', line: 'You have a pencil, and you say who works on Saturday.', mult: 1.5 },
  { label: 'A partner', line: 'Part of it is yours, and it\'s written down somewhere.', mult: 3 },
  { label: 'The owner', line: 'Your name is over the door. You\'re a businessman, as far as anybody can prove.', mult: 7 },
  { label: 'The head of the trade', line: 'You\'re in the chair at the trade\'s dinner, with a chain round your neck. Bishops shake your hand.', mult: 10 },
];
export const PAYDAY = ['{b} counted it into your hand, and then counted your fingers.', 'It came in a brown envelope with your name spelt wrong.', 'You were paid on the Friday, and stood a round for {m}.', '{b} paid you, and said that you\'d earned it, and sounded surprised.'];
export const NOTICED = ['{b} has noticed that something went out and came back warm. {He} didn\'t say who.', '{b} asked everybody about it, one at a time, and looked at you for longest.', 'It was missed. {b} has put up a list, and people have to sign.'];
export const SWORE = ['{b} told him that you were there all night, and showed him the book. The ink was dry by then.', '"Him?" said {b}. "He was here. He broke a crate. I shouted at him." The detective wrote it down.', '{b} swore to it with {his} hat off, and then was cross with you for a week.'];
export const UNSWORN = ['{b} looked at the policeman, and then at the floor, and said that {he} couldn\'t be sure about the Thursday.', '{b} said that you were a good worker. It wasn\'t what {he} had been asked.'];
export const QUIT = ['You gave back the apron. {b} shook your hand and asked you what you would live on.', '{b} said that you were never there anyway, which was unfair, and nearly true.'];
