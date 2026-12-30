// The government's small witnesses. Each says four things, two or three of which can't be true at once. He writes down which, and it has to get
// to his lawyer by way of somebody at the table: `falls` is what happens if it gets there, `ready` is if the government had it first.
export interface Testimony { opens: string; says: Record<string, string>; right: readonly string[]; replies: Record<string, string>; about: string; falls: string; ready: string }
export const TESTIMONY: Record<string, Testimony> = {
  box: {
    opens: `{wit.name} has a shoe shop, and has dressed for this. {wit.He} says that some years ago you put a box down on {wit.his} counter, and asked {wit.him} to look after it until the morning.`,
    says: { ones: `I looked. A hundred thousand dollars, all of it in singles.`, arm: `{you.He} had it under one arm, and a cup of coffee in the other hand.`, rain: `It was a Tuesday, and it was raining.`, cat: `{you.He} said good night to my cat.` },
    right: ['ones', 'arm'], about: 'the box',
    replies: { rain: `{counsel} has sent out for the weather. It was a Tuesday, and it was raining.`, cat: `The cat was called Duchess, and she died in the spring. Two of the jurors write that down.` },
    falls: `{counsel} has brought a shoebox, and the government's own scales. A hundred thousand singles weigh two hundred and twenty pounds. "{you.He} was very strong," says {wit}. The whole jury looks at your arms, and you do what you can with them.`,
    ready: `"I say singles," says {wit}, before {counsel} has got to the end of asking. "It was hundreds. I was nervous on the first day." {wit.He} says it to the jury, and {wit.he} says it very well.`,
  },
  word: {
    opens: `{wit.name} was having supper in the next booth, on the night that you're supposed to have bought a policeman. {wit.He} has brought a notebook, and is looking after it with both hands.`,
    says: { music: `They'd put the jukebox on, loud, so that nobody would hear them.`, heard: `I heard every word, and I wrote it down when I got home.`, back: `{you.He} had {you.his} back to me.`, pie: `I had the cherry pie.` },
    right: ['music', 'heard'], about: 'the jukebox',
    replies: { back: `"It's a very particular back," says {wit}. You're asked to stand up and turn round. It is.`, pie: `It was cherry. They're known for it. Number three has had it, and nods.` },
    falls: `{counsel} walks to the far end of the room, turns round, and says something in an ordinary voice. "Pardon?" says {wit}. {counsel} says it again. "I'm sorry," says {wit}. "It's the radiators."`,
    ready: `"It was between two records," says {wit}. "That's when they said it. I've been thinking about it." {counsel} has nothing else on the page, and has to ask about the pie.`,
  },
  guns: {
    opens: `{wit.name} was playing cards in a back room when it was held up. {wit.He} says that they were your people, and that {wit.he} has never forgotten how polite they were.`,
    says: { two: `There were two of them, with a gun in each hand.`, light: `One of them gave me a cigarette, and lit it for me.`, door: `The other one held the door for my sister-in-law.`, shoes: `They both had brown shoes on.` },
    right: ['two', 'light', 'door'], about: 'the four guns',
    replies: { shoes: `"What sort of brown?" says {counsel}, who has nowhere else to go. It was the ordinary sort.` },
    falls: `"With which hand?" says {counsel}.\n\n{wit} points two fingers on each side, for the guns, and tries to light a cigarette. The jury's trying as well. It's quiet for some time, with twelve people and a marshal all working on it, and then somebody at your end begins to laugh.`,
    ready: `"He put one down on the table to do it," says {wit}. "I thought that was nice of him." {wit.He} looks round at the government's table, to see if that was right.`,
  },
  bank: {
    opens: `{wit.name} says that {wit.he} drove you about for a summer. {wit.He} remembers one day best, because it was the day that you showed {wit.him} how it was done.`,
    says: { easter: `It was Easter Sunday. {you.He} had a flower in {you.his} coat.`, bank: `We went straight to the bank, and the girl counted it out twice.`, sang: `{you.He} sang in the car.`, lamb: `We had the lamb, after.` },
    right: ['easter', 'bank'], about: 'the bank',
    replies: { sang: `{counsel} says that you don't sing. From along the table four or five people say, "{you.He} does."`, lamb: `It was very good lamb. It's getting on for noon, and the jury has begun to dislike {counsel}.` },
    falls: `"Was there a long line at the bank," says {counsel}, "on Easter Sunday?"\n\n{wit} says that it was quite quiet. {counsel} sits down. There's nothing that a lawyer likes better than sitting down.`,
    ready: `"The bank was the Saturday," says {wit}. "The Sunday was the lamb. I'd run them together." {wit.He} says it like somebody who heard last night what {wit.he} had run together.`,
  },
  dark: {
    opens: `{wit.name} lives on the fourth floor, over the street where a man was carried out to a car. {wit.He} has told this to {wit.his} neighbours a good many times, and it has got shorter and better.`,
    says: { lamp: `There hadn't been a light in that street since they broke the lamp.`, face: `I saw {you.his} face as plain as I see yours.`, clock: `It was ten past two. I've got a clock that lights up.`, water: `I was up for a glass of water.` },
    right: ['lamp', 'face'], about: 'the lamp',
    replies: { clock: `{wit.He} has got it with {wit.him}. It lights up. It's passed along the jury, and they're all very taken with it.`, water: `It was a glass of water. {counsel} asks how big a glass, and the judge asks {counsel} to come up to the bench.` },
    falls: `{counsel} asks for the blinds down and the lights off, and for {wit} to point you out when they come on. It's as black as a boot for half a minute.\n\nThe lights come on, and {wit} points straight at your chair. {mid.name} is in it. All eight of you have moved along one in the dark, and nobody had said a word. It's the only thing that this table has ever agreed on.`,
    ready: `"There was a moon," says {wit}. "I've looked it up." {wit.He} has got an almanac in {wit.his} bag, and there's a government stamp on it.`,
  },
  photo: {
    opens: `It's only a photograph, and {wit.name}, who took it, is proud of it. Five of you are standing about on a pavement, outside somewhere with its blinds down. The date's on the back.`,
    says: { july: `That's the ninth of July, at a quarter to six in the evening.`, breath: `It's very sharp. You can see everybody's breath.`, middle: `That's {you.him}, in the middle, with the collar up.`, flask: `I was in the car across the way, with a flask.` },
    right: ['july', 'breath', 'middle'], about: 'the photograph',
    replies: { flask: `It was soup. {counsel} asks what kind. You put your head down on your arms, and somebody pats it.` },
    falls: `"It's a lovely photograph," says {counsel}. "You can see everybody's breath. Was it cold, for July?"\n\nThe judge asks to have it passed up. Then the judge asks for a different pair of glasses, and to have it passed up again.`,
    ready: `"I'd put the wrong month on it," says {wit}. "It was January. I saw it last night, when I was going through them." {wit.He} turns it over to show the jury, and it has been put right, in new ink.`,
  },
};
