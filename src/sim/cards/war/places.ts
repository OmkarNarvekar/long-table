// Where the war finds people. ALONE: the places where a man on the other side is by himself for once, with what is read if it's done, if it
// goes wrong, and if he is left to it. SLOWS: the places where a car slows beside the player, and what he has there to get behind.
// Each goes round by itself (Round, cards/pieces.ts): a man in a long war doesn't find two of them in the same place.
import { dateOf } from '../../calendar';
import type { Cast } from '../../director';
import { catholic } from '../../flavor';
import type { Person } from '../../types';
import { isAlive, P, type Ctx } from '../../world';

type On = (c: Ctx, target: Person | undefined, you: Person) => boolean | number;
const from = (a: number, b = 3000): On => ({ w }) => { const y = dateOf(w.day).y; return y >= a && y <= b; };
/** Its months, counted from January at 0. What has a season is taken first while it lasts. */
const inMonths = (...m: number[]): On => ({ w }) => (m.includes(dateOf(w.day).m) ? 3 : 0);
const all = (...is: On[]): On => (c, t, p) => is.reduce<number>((n, f) => n * Number(f(c, t, p)), 1);
const men: On = (_c, t, p) => t?.sex === 'm' && p.sex === 'm';
/** The table as a part asks for it: which of them there can be today. */
export const placesOf = (table: Record<string, { on?: On }>, target?: string) => Object.fromEntries(Object.entries(table).map(([k, { on }]) => [k, (c: Ctx, x: Cast) => on?.(c, target ? P(c.w, Number(x[target])) : undefined, c.w.people[c.w.player.charId]) ?? 1]));

interface Alone {
  on?: On; art?: string;
  words: string;
  /** Where the paper says that it was. */
  where: string;
  done: string; missed: string; left: string;
}
/** {target} is one of theirs, and the player is there too. */
export const ALONE: Record<string, Alone> = {
  restaurant: {
    art: 'table', where: `in a restaurant on {wrstreet.target}`,
    words: `{target.full} of {wrthem} is eating alone in a restaurant on {wrstreet.target}, with {target.his} back to the door. {target.His} driver went for cigarettes. There is a plate of linguine in front of {target.him}, and a napkin tucked in {target.his} collar. You have a pistol in your coat, and nobody has told you to use it.`,
    done: `You walked in, walked up behind {target.him}, and walked out. The waiter dropped a tray and did not look up. Nobody in the restaurant could describe you afterwards, though two of them could describe your shoes. By morning the whole family knew who had done it.`,
    missed: `You missed, or {target.he} moved. {target.name} went out through the kitchen, and knows your face now.`,
    left: `You finished your coffee, and paid, and tipped too much. On the way out you passed close enough to touch the back of {target.his} chair, and {target.he} never looked up.`,
  },
  baths: {
    on: all(men, from(1920, 1979)), art: 'door', where: `at the steam baths on {wrstreet.target}`,
    words: `You came for the heat. On the top bench of the steam room, at the baths on {wrstreet.target}, there's one other customer, with a wet newspaper over {target.his} face, and it's {target.full} of {wrthem}. {target.His} man is out in the hall, minding the trousers. You have a towel, and a pistol rolled up in it, because you don't leave one in a locker with a war on.`,
    done: `The attendant heard a pipe go. Pipes have been going there for thirty years. You were out on {wrstreet.target} with your hair still wet before anybody thought to look under the newspaper.`,
    missed: `The steam was thicker than you thought, and what you shot was the bench. {target.name} went out past you like a cake of soap, and got a good look at you on the way.`,
    left: `You gave it ten minutes and had your shower. {target.His} man was still in the hall when you came out, minding the trousers. He wished you a good evening.`,
  },
  church: {
    on: (_c, t) => !!t && catholic(t.heritage), art: 'church', where: `on the church steps on {wrstreet.target}`,
    words: `{target.full} of {wrthem} goes to the early Mass on weekdays, and makes the driver wait round the corner, because {target.he}'s ashamed of it. {target.He}'s coming down the church steps on {wrstreet.target} now, by {target.self}, doing up {target.his} coat with both hands. You're across the street. You have a pistol, and a good view of all four buttons.`,
    done: `{target.He} had got to the third. An old woman behind {target.him} told the police that you were somebody running for a doctor, and it went into the book as your description.`,
    missed: `You hit the saint over the door. {target.name} was back inside before the pieces came down, and took a good look at you through the crack.`,
    left: `{target.He} got to the bottom step, looked straight across at you, and nodded, as people do outside a church. You'd nodded back before you thought.`,
  },
  grave: {
    on: ({ w }, t) => { const m = P(w, t?.mother); return !!m && !isAlive(m); }, art: 'church', where: `at {target.his} mother's grave`,
    words: `{target.full} of {wrthem} is at {target.his} mother's grave, by {target.self}, with a bunch of carnations. {target.He}'s telling her something. It's a long story, and {target.he} does the voices. There's nobody else in that corner of the cemetery but a man with a wheelbarrow and you, and you have a pistol.`,
    done: `You let {target.him} get to the end of the story. The man with the wheelbarrow said afterwards that he'd taken you for family.`,
    missed: `You hit the angel on the next plot. {target.name} went out through the hedge, over three generations of strangers, and had a good look at you from the road.`,
    left: `You stood two rows off, in front of somebody called Abernathy, until {target.he}'d finished. {target.He} nodded to you on the way out, one mourner to another.`,
  },
  races: {
    on: all(inMonths(3, 4, 5, 6, 7, 8, 9), from(1920, 2005)), art: 'track', where: `at the rail at the racetrack`,
    words: `The last race has been run and the crowd has gone home. {target.full} of {wrthem} is still at the rail, by {target.self}, tearing up tickets one at a time and telling each horse what {target.he} thinks of it. The driver has gone to bring the car round. You lost on the same horses. You have a pistol as well, and there's nobody between you.`,
    done: `{target.He}'d got as far as the fourth race. The police put it down to the bookmakers, and the bookmakers let them.`,
    missed: `You put a hole in the board where the odds go up. {target.name} went under the rail and away across the track, and turned round on the far side to see who it was.`,
    left: `You went home on the train with the rest of the losers. One of {target.his} tickets had stuck to your shoe. It was a winner. {target.He}'d torn it in half.`,
  },
  pictures: {
    on: from(1920, 1985), art: 'stage', where: `in a picture house on {wrstreet.target}`,
    words: `There are four people in the picture house on {wrstreet.target} for the two o'clock show, and two of them are asleep. The one in the ninth row, with {target.his} feet up on the seat in front and a bag of peanuts, is {target.full} of {wrthem}. You only came in to get out of the rain. You've seen this one. There's a storm coming, and it's loud, and you have a pistol.`,
    done: `You waited for the storm. The girl with the torch found {target.him} at the six o'clock show. She'd asked {target.him} twice to take {target.his} feet down.`,
    missed: `The storm stopped a second before you did. {target.name} went out by the side door, into a great deal of daylight, and so did you, and you saw each other very well.`,
    left: `You stayed to the end, four rows back. {target.He} cried at the wedding. You'd have been happier not knowing that.`,
  },
  shoes: {
    on: all((_c, t) => t?.sex === 'm', from(1920, 1969)), art: 'street', where: `at a shoeshine stand on {wrstreet.target}`,
    words: `{target.full} of {wrthem} is up in the high chair at the shoeshine stand on {wrstreet.target}, with both feet on the irons and the paper open in front of {target.his} face. The driver has been sent for cigars. The left one's done, and the boy is starting on the right. You have a pistol, and a clear view of the racing page.`,
    done: `You gave the boy five dollars to go and look at the trains. They buried {target.name} in those shoes. One of them was a good deal brighter than the other.`,
    missed: `The paper moved before you did. It has two holes in it, through the four o'clock. {target.name} went off down {wrstreet.target} with one clean shoe, looking back at you the whole way.`,
    left: `You took the next chair. {target.He} handed you the paper when {target.he}'d done with it, with a horse ringed in the third. It came in last.`,
  },
  booth: {
    on: from(1922, 1988), art: 'telephone', where: `in a telephone booth on {wrstreet.target}`,
    words: `{target.full} of {wrthem} has been in the telephone booth on {wrstreet.target} for twenty minutes, with the door shut and {target.his} back to the street. You can't hear a word. By the shoulders, {target.he}'s losing. The driver's asleep at the wheel. You've been waiting your turn for that telephone, and you have a pistol.`,
    done: `The glass went everywhere. The receiver hung down on its cord, and whoever was on the other end went on shouting at {target.him} for another minute and a half.`,
    missed: `It's good glass, in those. {target.name} came out of there on hands and knees and got behind the car. The driver's awake now, and they've both seen you.`,
    left: `{target.He} held the door for you. The receiver was still warm. You'd nobody to ring, so you stood there for as long as a person would, and moved your lips.`,
  },
  hospital: {
    art: 'door', where: `in a hospital corridor`,
    words: `Visiting's over. On a chair in the third-floor corridor of the hospital {target.full} of {wrthem} is asleep, by {target.self}, with a box of chocolates open on {target.his} knee. {target.He} brought it for somebody who can't have them, and {target.he}'s eaten the good ones. You came up to see somebody yourself. The nurse has gone round the corner, and you have a pistol.`,
    done: `There was a doctor beside {target.him} in eleven seconds, and two more inside the minute. You'd have to go a long way to find a better place to be shot. It made no difference.`,
    missed: `A trolley of linen came round the corner between you and took all of it. {target.name} woke up, saw who it was, threw the chocolates at you, and ran.`,
    left: `You took the stairs. On the second floor you found that you had one of the chocolates in your hand. It was the coffee one. By then it always is.`,
  },
  ferry: {
    art: 'piers', where: `on the ferry`,
    words: `{target.full} of {wrthem} is at the back rail of the ferry, on the top deck, by {target.self}, giving a sandwich to the gulls. It's the last boat, and everybody with any sense is below where it's warm. You came up for the air. You have a pistol, and it's eleven minutes to the other side.`,
    done: `The gulls went up, and the engines covered the rest. You stood at the rail until it docked, and gave them what was left of the sandwich.`,
    missed: `The deck lifted, as decks do. {target.name} went over the rail in {target.his} overcoat and swam for it, and a barge picked {target.him} up, and {target.he}'s told everybody on it who you are.`,
    left: `The two of you stood at that rail the whole way across with ten feet between you. {target.He} gave you half of what was left, for the gulls.`,
  },
  pigeons: {
    on: from(1920, 1985), art: 'street', where: `on a roof on {wrstreet.target}`,
    words: `{target.full} of {wrthem} keeps pigeons on a roof on {wrstreet.target}. Every evening at six {target.he} goes up to let them out, and takes nobody with {target.him}, because they don't like strangers. You're on the next roof, lying down, with tar on your elbows and a pistol. It's five to six.`,
    done: `They went up all together at the noise, and went round twice, and came down again to see about their corn. Somebody on the top floor feeds them now.`,
    missed: `You got a pigeon. {target.name} went down through the skylight shouting what {target.he}'d do to you, by name, and most of it was on the pigeon's account.`,
    left: `You lay there until it was dark. They came back in ones and twos, and {target.he} counted them in. There were thirty-one, and one of them was called Mother.`,
  },
  dentist: {
    art: 'door', where: `in a dentist's waiting room on {wrstreet.target}`,
    words: `You have a toothache, and the dentist on {wrstreet.target} has one other patient waiting. It's {target.full} of {wrthem}, holding {target.his} jaw, with a magazine upside down on {target.his} knee. {target.He} sent the driver round the block, so that nobody would hear. The nurse has gone in. You have the appointment after {target.theirs}, and a pistol.`,
    done: `{target.He} didn't look surprised. If you want to know, {target.he} looked relieved. Behind the door somebody called, “Next.”`,
    missed: `You put one in the ceiling and one in the magazines. {target.name} went out by the window, and by all accounts the tooth hasn't troubled {target.him} since. {target.He}'d know you anywhere.`,
    left: `You gave up your place, and took the toothache home with you. You could hear {target.him} from the stairs.`,
  },
  bench: {
    on: inMonths(4, 5, 6, 7, 8), art: 'street', where: `on a park bench`,
    words: `{target.full} of {wrthem} is asleep on a bench in the park with {target.his} shoes off and a newspaper over {target.his} face. It goes up and down. The war's on page three of it. The driver is buying an ice by the gate. There's a pond, and some ducks, and you, and you have a pistol.`,
    done: `The paper stopped going up and down. A boy with a toy boat asked whether the {target.man} was asleep. You said yes. He told you to be quiet, then.`,
    missed: `You shot the bench. {target.name} went into the pond in {target.his} socks, and came up on the far side of it, among the ducks, with a very good view of you.`,
    left: `It got hotter. Before you went you moved the paper an inch, to keep the sun off {target.his} chin.`,
  },
  stalled: {
    on: inMonths(11, 0, 1), art: 'car', where: `in a stalled car on {wrstreet.target}`,
    words: `It's snowing, and a car has died in the middle of {wrstreet.target}. The driver has walked off to find a garage. In the back, with a rug over {target.his} knees and the window down an inch for the smoke, sits {target.full} of {wrthem}, by {target.self}. Everybody else is indoors. You have a pistol, and snow in your shoes.`,
    done: `An inch was enough. When the driver came back with the garage man, the snow had filled your footprints, both ways. The garage man said that it was only the plugs.`,
    missed: `The pistol was as cold as the car. By the time that it went off, {target.name} was out on the other side and away up {wrstreet.target} with the rug round {target.him}, looking back.`,
    left: `You gave it a push. {target.He} leaned out and thanked you, and at the corner it started.`,
  },
  bears: {
    art: 'street', where: `at the zoo, in front of the bears`,
    words: `When there's something on {target.his} mind, {target.full} of {wrthem} goes to look at the bears. {target.He}'s there now, by {target.self}, in front of the big brown one, with a bag of buns. It's Monday, and wet, and the zoo's empty. You have a pistol. The bear has seen it.`,
    done: `The bear stood up on its back legs and looked at you, and went on looking until you'd gone. Then it had the buns.`,
    missed: `There was a bun under your foot. {target.name} got away through the llamas, and you were seen by {target.him}, by a keeper, and by the bear.`,
    left: `{target.He} asked if you had a light. You had. The two of you stood there and watched it eat. It had the paper bag as well.`,
  },
  lift: {
    on: from(1920, 1969), art: 'door', where: `in a lift on {wrstreet.target}`,
    words: `The lift has stuck between the second and third floors of a building on {wrstreet.target}, and {target.full} of {wrthem} is in it, by {target.self}. Through the gate you can see {target.him} from the knees down. You can hear {target.him} from the street. The driver has run for the janitor. You were only calling on the third. You have a pistol.`,
    done: `At twenty to three it started again by itself, and brought {target.him} down to the lobby, and opened the gate.`,
    missed: `You hit the gate, mostly. Then the thing gave a jerk and went on up, and {target.name} had a good long look at you on the way by.`,
    left: `You called up that somebody had gone for the janitor. {target.He} said God bless you, whoever you were.`,
  },
  roofs: {
    on: all(inMonths(6, 7), from(1920, 1958)), art: 'street', where: `on a roof on {wrstreet.target}`,
    words: `Nobody can sleep in this heat, and all of {wrstreet.target} is up on the roofs with its mattresses. {target.full} of {wrthem} has a roof to {target.self}, on account of who {target.he} is. {target.He}'s on {target.his} back, with {target.his} shoes under {target.his} head and {target.his} mouth open. There's a plank across to it from yours. You have a pistol.`,
    done: `Forty people on the next six roofs sat up, and looked, and lay down again. It was too hot to have seen anything.`,
    missed: `The plank gave you away. {target.name} was down the fire escape in {target.his} socks, calling you by your name, and forty people lay there with their eyes shut.`,
    left: `You lay down where you were. At four there was a wind off the river, and everybody on {wrstreet.target} said “Ah,” and you heard {target.him} say it too.`,
  },
  blackout: {
    on: ({ w }) => { const y = dateOf(w.day).y; return y >= 1942 && y <= 1944 ? 4 : 0; }, art: 'street', where: `on {wrstreet.target}, in the blackout`,
    words: `There's a blackout practice, and {wrstreet.target} is as black as a boot. All that shows is one cigarette, going up and down, and each time that it goes up there's {target.full} of {wrthem} behind it, by {target.self}, waiting for {target.his} car. The warden's at the far end. You have a pistol.`,
    done: `The cigarette went down and stayed down. From the far end the warden shouted to put that light out.`,
    missed: `{target.He}'d been holding it out to one side, on account of the ash, and that was what you aimed at. {target.name} saw you plainly, by your own flash.`,
    left: `You said good evening as you went by. {target.He} said good evening. You couldn't see who anybody was, {target.he} said, and it was a disgrace.`,
  },
  bowling: {
    on: from(1935, 2008), art: 'alley', where: `in a bowling alley on {wrstreet.target}`,
    words: `It's a Tuesday afternoon, and {target.full} of {wrthem} is bowling by {target.self}, on the end lane of the alley on {wrstreet.target}. {target.He} keeps {target.his} own score, and cheats. The driver's at the bar. You've been watching for two games with your coat on, and there's a pistol in it.`,
    done: `You waited until the ball was on its way. It took all ten. Somebody ought to have told {target.him}.`,
    missed: `You let go too early, which {target.he}'d been doing all afternoon. {target.name} went down the lane on {target.his} stomach, through the pins and out at the back. {target.He} knows your face.`,
    left: `You handed in your shoes. On the way past you had a look at {target.his} card. {target.He}'d given {target.self} a hundred and ninety.`,
  },
  laundry: {
    on: from(1950, 2012), art: 'street', where: `in a laundromat on {wrstreet.target}`,
    words: `It's eleven at night, and {target.full} of {wrthem} is in the laundromat on {wrstreet.target}, by {target.self}, watching {target.his} shirts go round. With the war on {target.he} sleeps in a different bed every night, and nobody does shirts. {target.His} back's to the window, and you're outside it with a pistol.`,
    done: `The woman who opens up at six found {target.him} on the bench, with {target.his} shirts folded in a basket beside {target.him}. You read about the folding in the paper. That wasn't you.`,
    missed: `{target.name} saw you in the glass of the machine, going round among the shirts, and was out at the back before you'd got it out of your pocket. What you shot was a dryer.`,
    left: `You watched until the thing stopped. {target.He} can't fold. You'd have thought that somebody would have shown {target.him}.`,
  },
  carwash: {
    on: from(1955), art: 'car', where: `in a car wash on {wrstreet.target}`,
    words: `{target.full} of {wrthem} lets nobody else take the car to be washed. {target.He}'s halfway through the tunnel on {wrstreet.target}, by {target.self}, with the windows up and the brushes going, singing. You can see {target.his} mouth move. You're at the end where they come out, with a pistol. There's one boy, with a cloth, and he's looking the other way.`,
    done: `It came out beautifully. The boy had done both doors and all the chrome before he looked in.`,
    missed: `The brushes came down between you. When they went up again {target.name} was driving out backwards with the windows still shut, looking at you, and as far as you could tell still singing.`,
    left: `{target.He} came out shining, and gave the boy two dollars. The boy gave you a look, since you hadn't got a car.`,
  },
  airport: {
    on: from(1960, 2001), art: 'bar', where: `in the bar at the airport`,
    words: `{target.full} of {wrthem} is afraid of flying, so {target.he}'s in the bar at the airport three hours early, by {target.self}, on {target.his} fourth whisky. There's a ticket for Florida sticking out of {target.his} pocket. The driver has been sent home. You came to see somebody off, and you have a pistol under your arm.`,
    done: `They called {target.him} to the gate three times, by name, all over the building. You heard the last one from the taxi.`,
    missed: `{target.name} got behind the bar, and from there to the gate, and onto the plane without {target.his} coat. {target.He}'s had three days in the sun to remember your face in.`,
    left: `You bought {target.him} the fifth. It was the taking off that bothered {target.him}, {target.he} said. You said that they were very safe these days, and you don't know the first thing about it.`,
  },
  cash: {
    on: from(1985, 2015), art: 'street', where: `at a cash machine on {wrstreet.target}`,
    words: `It's ten past midnight, and {target.full} of {wrthem} is at the cash machine on {wrstreet.target}, by {target.self}, with {target.his} nose to the screen, because {target.he} won't put {target.his} glasses on where people can see. It's asking {target.him} something. The car's round the corner. You're next in the line, with a pistol.`,
    done: `It asked {target.him} if {target.he} needed more time. Then it kept the card.`,
    missed: `They put a mirror over the screen, so that you can see who's behind you. {target.name} saw. {target.He} went round the corner with {target.his} card in {target.his} teeth, and there was a hundred and forty dollars sticking out of the wall. You left it there.`,
    left: `{target.He} turned round and asked you what it said. It said that {target.he} could only have two hundred. {target.He} thanked you, and told you that it was {target.his} own money.`,
  },
  gym: {
    on: from(1998), art: 'street', where: `in a gym on {wrstreet.target}`,
    words: `{target.full} of {wrthem} has been told to lose thirty pounds. It's six in the morning, and {target.he}'s on a machine in the window of a gym on {wrstreet.target}, by {target.self}, with wires in {target.his} ears, running as hard as {target.he} can. The driver's asleep in the car. You're on the pavement with a coffee and a pistol.`,
    done: `The machine went on for twenty minutes without {target.him}. It gave {target.him} four miles.`,
    missed: `{target.name} couldn't hear it, with the wires in, but saw the window star, and got off that machine faster than {target.he}'d run all morning. {target.He} had been looking straight at you.`,
    left: `You finished the coffee. {target.He} waved. {target.He} waves at everybody from up there. It's all that {target.he} has the breath for.`,
  },
  smoker: {
    on: from(2003), art: 'street', where: `outside a restaurant on {wrstreet.target}`,
    words: `You can't smoke indoors any more. {target.full} of {wrthem} is out on the pavement on {wrstreet.target}, by {target.self}, in {target.his} shirt sleeves in the rain, outside a restaurant with six of {target.his} friends in it. They have their backs to the window. You have a pistol, and as long as it takes to smoke one.`,
    done: `After a quarter of an hour the friends sent somebody out to say that the veal was getting cold.`,
    missed: `{target.name} had bent down to put it out, and you shot the menu. {target.He} looked at you through the rain from about six feet. Then the friends came out.`,
    left: `{target.He} lit a second one off the first. You haven't got all night. You went home, and your coat smelled of it in the morning.`,
  },
};

interface Slows {
  on?: On;
  words: string;
  /** What there is to get behind: the answer, what it risks, and how it is when it works. */
  dive: string; hint: string; good: string;
  /** When the way out isn't the subway steps. */
  run?: string;
}
/** {car} is what they came in. */
export const SLOWS: Record<string, Slows> = {
  barber: {
    words: `You are coming out of the barber's on {wrstreet} when a {car} with the back windows down slows beside you. You know the face in the back seat. It belongs to {wrthem}.`,
    dive: `"Through the barber's window."`, hint: 'Glass, and a long way down to the floor.',
    good: `You went through the window as the first shots took the barber's pole. You came out of it with cuts on your hands and a customer's towel on your head, and the barber, God bless him, had not stopped shaving the man in the chair.`,
  },
  lemons: {
    words: `You're at the fruit stand on {wrstreet} with a lemon in each hand, because you've been told not to come home without them. A {car} comes round the corner with its back windows down. Nobody drives that slowly who's going anywhere. Whoever's in the back is one of {wrthem}.`,
    dive: `"Under the fruit stand."`, hint: 'An inch of pine, and four hundred lemons.',
    good: `You went in under the stand and it came down on top of you. What they shot was lemons. You had cuts on both hands, and anybody who's had lemon in a cut needn't be told any more.`,
  },
  lock: {
    words: `You have the key in your own front door on {wrstreet}, and your supper in a paper bag, when a {car} stops in the middle of the road with its engine running. Nobody parks like that. You know two of the hats. They go with {wrthem}.`,
    dive: `"Through the door."`, hint: 'The lock sticks.',
    good: `The lock has stuck every night since you've had the place. That night it turned. You left some skin on the floor of the hall, and there are seven holes in the door at the height of your hat.`,
  },
  papers: {
    words: `You're buying the evening paper on {wrstreet} and feeling for the change. A {car} pulls out from behind a bread van and comes along the kerb with its lights off. You know who's leaning out of the back of it. {wrthem} sent him.`,
    dive: `"Behind the newsstand."`, hint: 'Paper stops more than you\'d think.',
    good: `The newsstand took all of it: the Herald, the Courier, and a month of a magazine about fishing. You came up with ink on your face and splinters in it. The man inside still had your change in his hand.`,
  },
  funeral: {
    words: `There's a funeral going by on {wrstreet}, and you've stopped at the kerb for it, as you should, when the last car slows down. It's a {car}. It has its lamps lit like the others, and no flowers. The man in the back isn't in mourning. He belongs to {wrthem}.`,
    dive: `"In behind the hearse."`, hint: 'There\'s one person in there who won\'t mind.',
    good: `You went down behind the hearse, and lost some skin off both knees. The deceased took two, and made no complaint. The family would like to know who's paying for the lid.`,
  },
  cellar: {
    words: `The cellar doors are up outside the grocer's on {wrstreet}, and you're stepping round the hole, when a {car} comes up beside you at a walk with a window open in the back. You've seen that face before, across a street, standing with {wrthem}.`,
    dive: `"Down the cellar."`, hint: 'It\'s dark, and you don\'t know what\'s at the bottom.',
    good: `It was potatoes. They fired down after you until the hole was full of smoke. You had a bump on your head and earth in both ears, and on Monday the grocer sent round a bill for a hundredweight.`,
  },
  counter: {
    words: `For the first time in a month you're sitting with your back to a window, because it was the only stool at the lunch counter on {wrstreet}. In the mirror behind the pies you see a {car} stop. The window goes down at the back of it, and there's a face there that goes with {wrthem}.`,
    dive: `"Over the counter."`, hint: 'Coffee, crockery, and a cook.',
    good: `You went over the counter and took the pies with you. They got the window, the mirror and the clock. The man who cooks lay down next to you with cherry all down his front, and it was a minute before either of you was sure that it was cherry.`,
    run: `"Out through the kitchen, and down the subway."`,
  },
  taxi: {
    on: from(1925),
    words: `You're in the back of a taxi, stopped at the light on {wrstreet}, when a {car} draws up on the left with its back window down. There's room for it to go by. It doesn't go by. You know the face in there, and it knows you, and it takes its money from {wrthem}.`,
    dive: `"Down on the floor. Tell the driver to go."`, hint: 'You\'d be trusting the driver.',
    good: `The driver went from there to the river without touching the brake, and you went with him, on the floor, under his lunch. You were picking glass out of your hair until Thursday. He asked for the fare.`,
    run: `"Out of the far door, and down the subway."`,
  },
  mass: {
    on: (_c, _t, p) => catholic(p.heritage),
    words: `Mass is out, and you're on the church steps in your good coat, being told about somebody's operation, when a {car} stops across the street. People are shaking hands all round you. The back window comes down, and the face in it belongs to {wrthem}, and it hasn't come for the sermon.`,
    dive: `"Back through the church doors."`, hint: 'They\'re heavy doors.',
    good: `You went in again backwards, on top of two ushers and the collection. There's a hole in St. Joseph. You were finding dimes in your clothes for a week, and you gave them back.`,
  },
  rain: {
    words: `It's coming down in sheets on {wrstreet}, and you have your head down under an umbrella, so you hear the {car} before you see it. It's been beside you for half a block. The back window is open, in this weather. {wrthem} must want you very much.`,
    dive: `"Behind the mailbox."`, hint: 'Cast iron, and not very wide.',
    good: `They hit the umbrella four times. You weren't under it. You were behind the mailbox with your chin split open on the kerb, and for a week people on {wrstreet} got letters with holes in them.`,
  },
};
