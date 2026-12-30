// The photographer's window. The best wedding picture that he has ever taken is in his window, a yard wide. In the back row are two people who
// have both sworn in court that they never met: one of the player's own side, and one of another's. What they're doing in the picture says what
// they are to each other, to anybody who looks. So far everybody has looked at the bride. The photographer won't sell, which is the trouble with
// him, and it may turn out to be the best thing about him.
import { Block, Bond, Dread, Esteem, Gain, Heat, HoodHeat, Learns, Marker, Name, Owes, Rises, Shame, Slight, Standing, Wound } from '../../../../cards/results';
import '../../../../cards/family/card';
import type { Stage } from '../../../../cards/stage';
import { NotePart, OutfitPart, PersonPart, ReasonPart, SumPart } from '../../../../directors/parts';
import { atWar } from '../../../../ops';
import { askedOf, bossOf } from '../../../../scenekit';
import { befell, makeThing } from '../../../../things';
import { isAlive, kinWord } from '../../../../world';
import { me, mine, P, type Person, type World } from '../../../kit';
import { by, notIn, sum } from '../../cast';
import { Marks, said, Story, Then } from '../../kit';
import { Dies, Jailed, Talk } from '../../results';

const wedLately = (p: Person, w: World) => p.wedOn !== undefined && w.day - p.wedOn < 330 && isAlive(P(w, p.spouse));
const hangs = (text: string) => (s: Stage) => { const t = makeThing(s.w, 'picture', 'A wedding picture, a yard wide', { owner: s.you }); befell(s.w, t, text); };

export const WINDOW = new Story('v2_s_window', {
  name: 'The photographer\'s window', about: 'In the back row of a wedding picture are two people who have both sworn that they never met.', small: true,
  rests: 45, first: 'tuesday', needs: ['an outfit'],
  cast: {
    bride: new PersonPart({ sex: 'f', age: [18, 48], also: (p, { w }) => wedLately(p, w) && p.outfitId === null && !kinWord(w, me(w), p) }),
    groom: new PersonPart({ sex: 'm', age: [18, 80], also: (p, { w }, so) => p.spouse === Number(so.bride) && p.id !== me(w).id, anywhere: true }),
    ours: new PersonPart({ life: true, age: [20, 76], also: (p, c, so) => p.outfitId === mine(c.w)?.id && p.rank !== 'boss' && notIn('bride', 'groom')(p, c, so) }),
    foe: new PersonPart({ life: true, age: [20, 76], also: (p, c, so) => p.outfitId !== mine(c.w)?.id && p.rank !== 'boss' && !!bossOf(c.w, p) && notIn('bride', 'groom')(p, c, so) && !kinWord(c.w, p, c.w.people[Number(so.ours)]) && !kinWord(c.w, me(c.w), p), better: (p, { w }) => (atWar(w, p.outfitId!, mine(w)!.id) ? 30 : p.rank === 'associate' ? 0.3 : 1) }),
    photo: new PersonPart({ life: false, roles: ['shopkeeper'], age: [38, 84], also: notIn('bride', 'groom') }),
    law: new PersonPart({ life: false, roles: ['prosecutor', 'detective'], age: [28, 68], also: notIn('bride', 'groom') }),
    truth: new ReasonPart(['money', 'friends']),
  },
  later: {
    them: new OutfitPart({ optional: true, also: (o, { w }, so) => o.id === w.people[Number(so.foe)]?.outfitId }),
    chief: new PersonPart({ optional: true, anywhere: true, also: (p, { w }, so) => { const f = w.people[Number(so.foe)]; return !!f && bossOf(w, f)?.id === p.id; } }),
    old: new PersonPart({ optional: true, also: (p, { w }) => bossOf(w, me(w))?.id === p.id }),
    cost: sum(90), small: sum(30), fee: new SumPart(({ w }) => askedOf(w, me(w), 420)), seen: new NotePart(() => 'no'),
  },
  chapters: {
    tuesday: {
      stamp: 'A SHOP WINDOW', art: 'street', mood: 'light', size: 0.4, with: ['bride', 'ours', 'foe', 'photo', 'law'], meets: ['them', 'chief'],
      title: ['A yard wide', 'Everybody looks at the bride'],
      words: [
        `There's a wedding picture in {photo.name}'s window, and it's a yard wide. It went in on Tuesday. {bride.name} and {groom.name} are coming down the steps with rice in their hair, and she's laughing at somebody. It's really very good. People stop. Two women have cried on the glass.\n\nIn the back row, next to a hat, are {ours.name}, who's one of yours, and {foe.name}, of {foe.outfit}. They've both sworn in court, with a hand on the book, that they had never met. [truth:money? {foe} is putting an envelope inside {ours}'s jacket, and they're both looking at the sky.|{foe} has cake on {foe.his} nose, and {ours} is getting it off, with the corner of a wet handkerchief.]\n\n{law.name}, who'd asked them the question, comes past here on the way to work. {law.He} stops every morning, and looks at the bride.`,
        `You only stopped because everybody else had. It's a wedding, in a photographer's window, a yard wide. {photo.name} has put a lamp on it. The bride is {bride.name}, and she's laughing at somebody, and the whole street's in love with her. "Look at her," says somebody beside you. Nobody has looked at anybody else since Tuesday.\n\nSo it's only you who has got as far as the back row. That's {ours.name}, who's one of yours. That's {foe.name}, of {foe.outfit}. [truth:money? {foe} is putting an envelope inside {ours}'s jacket, and they're both looking at the sky.|{foe} has cake on {foe.his} nose, and {ours} is getting it off, with the corner of a wet handkerchief.] And last year {law.name} stood up in court and asked each of them if they'd ever met, and each of them said never, with a hand on the book.\n\nWhoever it is beside you sniffs, and moves along. It's {law.name}.`,
      ],
      answers: {
        shop: { say: `Go in and buy it.`, hint: `It's a photographer. They sell photographs.`, does: [new Then('shop')], ends: `There's a bell on the door. {photo.name} is up a ladder at the back, dusting somebody's twins, and asks if you've come about the picture. Everybody has.` },
        ours: { say: `Fetch {ours}, and show {ours.him}.`, hint: `{ours.He}'d have to tell you something. You mightn't like it.`, does: [new Then('ours', [0, 1])], ends: `You don't say what it's about. You tell {ours.him} to bring {ours.his} glasses.` },
        foe: { say: `Let {foe} know that it's a good likeness.`, hint: `{foe.He}'d want it gone more than you do. {foe.He}'d be glad to hear it from you, or {foe.he} wouldn't.`, does: [new Then('foe', [1, 2])], ends: `You send {foe.him} a card, with the name of the street on it, and "Next to the hat". {foe.He}'d like to see you by the river, by yourself.` },
        wait: { say: `Come back in the morning, and see who looks at what.`, hint: `It'd cost you a day. You'd know how long you had.`, does: [new Marks('seen', 'yes'), new Learns('you', 'discretion', 0.5), new Then('shop', [1, 2])], ends: `{law} is there at twenty to nine. {law.He} looks at the bride for a whole minute, and it does {law.him} good. {law.He} doesn't once look higher than the veil. After {law.him} come forty-one people, and you count them, and it's the same with every one.` },
        brick: { say: `Come back tonight, with half a brick.`, hint: `It's a big window. The picture's behind it, and {photo}'s asleep upstairs.`, goes: [
          { odds: by('nerve', 0.4), does: [new HoodHeat(3), new Slight('photo', 'v2_window_brick', 3), new Marks('broken', 'yes'), new Then('shop', [3, 5])], ends: `It makes a very good noise. You've got the picture out, and it's down the river by midnight. In the morning there are boards across the front of the shop, and a notice. Owing to demand, it says, it'll be back on Friday, and larger.` },
          { does: [new Heat(5), new HoodHeat(4), new Slight('photo', 'v2_window_brick', 12), new Marks('broken', 'yes'), new Then('law', [3, 6])], ends: `A light goes on, and then all the lights. You get four streets, and no picture. Everybody has come out to see what somebody wanted to break. They're all standing in the glass in their nightclothes, taking a good look.` },
        ] },
      },
    },
    shop: {
      stamp: 'THE SHOP', art: 'door', mood: 'light', size: 0.4, with: ['photo', 'bride'], broken: 'law', title: 'Nobody blinked',
      words: [
        `[broken:yes? The new one's drying on the back wall, and it's a yard and a half. {photo.name} has no idea who'd want to do such a thing.|{photo.name} won't sell it.] It isn't the money, {photo.he} says. {photo.He} has done weddings all {photo.his} life. That's eight hundred brides, and somebody has always had their eyes shut. Then this one comes down the steps, and somebody makes her laugh, and the sun comes out for as long as it takes to say so. "Nobody blinked," {photo.he} says. "A hundred and ten people. Look at them."\n\nYou say that you have. {photo.He} has turned down a magazine, and a chocolate company. {photo.He}'ll be buried one day, {photo.he} says, and it'll say on the stone that {photo.he} was a photographer, and there ought to be something to show for it.`,
        `"Count them," says {photo.name}. [broken:yes? The window's boarded up, and the new print's drying on the back wall, half as big again.|{photo.He} has got the small one out from under the counter to show you.] A hundred and ten people are coming down some steps, and every one of them has both eyes open. {photo.He} has been photographing weddings all {photo.his} life, and there was always an uncle.\n\nYou ask what {photo.he} wants for it. {photo.He} laughs, and then {photo.he} sees that you mean it. It isn't for sale. A magazine has asked, and so have some people who make chocolates. One day {photo.he}'ll be buried, {photo.he} says, and it'll say on the stone what {photo.he} did for a living, and {photo.he}'d like there to be something to show for it.`,
      ],
      answers: {
        her: { say: `"I've been standing outside. It's only her that they look at."`, if: 'seen:yes', hint: `You counted them. {photo.He} has never had anybody count.`, does: [new Esteem('photo', 'v2_window_eye', 14), new Name('cunning', 3), new Marks('strip', 'yes'), new Then('strip', [1, 3])], ends: `"Forty-one," {photo.he} says. "And not one of them at the sky?" {photo.He} goes out and stands on the pavement for a quarter of an hour, and comes back in and gets the big scissors. By noon it's only her in the window, a yard high. The rest's on the floor. {photo.He} tells you to mind it as you go out, so you pick it up.` },
        crop: { say: `Ask {photo.him} who all those people at the back are.`, hint: `{photo.He} might see that there are too many of them. Or {photo.he} might go and find out.`, goes: [
          { odds: by('presence', 0.3), does: [new Marks('strip', 'yes'), new Learns('you', 'presence', 0.4), new Then('strip', [1, 3])], ends: `{photo.He} opens {photo.his} mouth to tell you, and shuts one eye. {photo.He} holds up {photo.his} hands and makes a frame of them, and moves it down an inch. "They're wallpaper," {photo.he} says slowly. {photo.He} gets the big scissors. The back row comes off in one piece, like apple peel, and you ask if you can have it.` },
          { does: [new Then('law', [5, 8])], ends: `"That's a very good question," says {photo}. It's a thing that people would like to know. {photo.He}'s going to ask the family, and have a card printed with all of the names on it, in the right order, and stand it in front. It'll be there on Monday. {photo.He} shakes your hand.` },
        ] },
        bride: { say: `Go and see the bride.`, hint: `It's her face. Nobody has asked her about it.`, does: [new Then('bride', [1, 2])], ends: `"If she doesn't like it, of course," {photo.he} says, and laughs, because who wouldn't?` },
        me: { say: `Have your own picture taken, and pay for the window.`, cost: 'cost', booked: 'a portrait, large', hint: `It'd be you up there instead, for as long as you like. {law} would still be walking past.`, does: [new Block(4, 1), new Heat(3), new Talk(3, 0), new Bond('photo', 'v2_window_sat', 8), new Name('generosity', 1)], ends: `It takes three hours, and {photo.he} won't let you smile. You've been up for a month now, with a lamp on you. The wedding's in the back passage by the sink. {law} still stops every morning, and looks at you, and goes to work in a worse temper.` },
        plant: { say: `Give {photo.him} something green for the window.`, cost: 'small', booked: 'an aspidistra', hint: `A tall one, on the left. It'd be all right for as long as it was watered.`, goes: [
          { odds: 0.6, does: [new Bond('photo', 'v2_window_plant', 6), new Owes('ours', 'v2_window_plant', 10)], ends: `It's an aspidistra, and it does very well there. It has had four new leaves. {photo} says good morning to it. When {ours} was told, {ours.he} went pale, and then went round there with a watering can, and it's been every Sunday since.` },
          { does: [new Then('law', [20, 40])], ends: `It's an aspidistra, and {photo.he}'s very touched. {photo.He} puts it on the left. "It wants light, though," {photo.he} says, and {photo.he} looks at the lamp.` },
        ] },
      },
    },
    bride: {
      stamp: 'HER KITCHEN', art: 'table', mood: 'warm', size: 0.4, with: ['bride', 'photo'], broken: 'law', title: 'She goes round by the other street',
      words: `{bride.name} knew what it was about before you'd got your hat off. She's been going round by the other street since Tuesday. "It's my mouth," she says. "It's a yard wide, and it's open. People wave at me at the butcher's." {groom.first}, her husband, loves it. He goes past it on the way home from work, and it isn't on the way home from work.\n\nNobody had asked her. {photo.name} had only sent a note to say how proud she must be. She pours you some coffee, and looks at you over the pot. "Why?" she says. "What's the matter with it, for you?"`,
      answers: {
        truth: { say: `"There are two people at the back who'd rather not have been."`, hint: `She'd have seen them. It was her wedding.`, does: [new Bond('bride', 'v2_window_told', 12), new Owes('ours', 'v2_window_down', 14), new Marks('mine', 'yes')], ends: `[truth:money? "{ours.first} and {foe.first}?" she says. "They shut themselves in the cloakroom all through the speeches, the two of them, counting something. People went home without their coats."|"{ours.first} and {foe.first}?" she says. "They did the washing-up, the two of them. All of it, and they sang."] She has the picture out of the window by four o'clock. She's told {photo} that if two of her guests would rather not be in it, she'd rather not be in his window.` },
        present: { say: `"I never gave you a wedding present."`, cost: 'cost', booked: 'a wedding present, late', hint: `Something for something. She'd be able to think that it was only that.`, does: [new Bond('bride', 'v2_window_present', 10), new Name('generosity', 2), new Owes('ours', 'v2_window_down', 12)], ends: `It's a very good set of pans. She goes round to the shop in her best hat, and comes out with a yard of herself under her arm. It's in their bedroom now, on {groom}'s side. {photo} has a christening in the window, and one of the godfathers has his eyes shut.` },
        justice: { say: `"It doesn't do you justice."`, hint: `If she believes you, she'll want another one taken. {photo.He}'d never forgive you.`, goes: [
          { odds: by('presence', 0.4), does: [new Bond('bride', 'v2_window_justice', 8), new Slight('photo', 'v2_window_justice', 10), new Owes('ours', 'v2_window_down', 12)], ends: `She looks at herself in the side of the kettle. On the Saturday she puts the dress on again, and sits for {photo.him}, by herself, with her mouth shut. It's that one that goes in the window. It's quite nice. Nobody stops. {photo} takes the lamp out of the window and uses it to read by.` },
          { does: [new Then('law', [5, 9])], ends: `"Yes, it does," says {bride}. "That's what I don't like about it." She thinks for a bit, and laughs, and there it is again. She walks home past the window that evening, for the first time, quite slowly.` },
        ] },
      },
    },

    // -------------------------------------------------------------- the two of them
    ours: {
      stamp: 'ACROSS THE STREET', art: 'street', mood: 'tense', size: 0.5, with: ['ours', 'foe', 'photo'], broken: 'law', meets: ['old', 'them', 'fee'], title: [['truth:friends', 'Every other Sunday'], '"Only the small ones"'],
      words: [
        ['truth:friends', `{ours} looks at the bride first. Everybody does. Then you see {ours.him} get to the back row.\n\n"There's a breakwater," {ours.he} says after some time. "Out past the ferry. I used to go there by myself, every other Sunday. So did {foe.he}." It was months before either of them said anything, and then it was about bait. {foe.name} is with {foe.outfit}. {ours.He} knows that. They both know that. "We don't talk about it," {ours.he} says. "We don't talk. That's what's good about it. When they asked me in court if I'd ever met {foe.him}, I thought, well, have I?"`],
        `{ours} looks at the bride first. Everybody does. Then you see {ours.him} get to the back row, and take hold of the lamp post.\n\nIt was only the once, {ours.he} says. Then {ours.he} says that it was only five times. {foe.name} gives {ours.him} an envelope, and {ours} tells {foe.him} which night a truck's going out. "Only the small ones," {ours.he} says. "I never told {foe.him} a big one." {ours.He} did it at a wedding because {ours.he} thought that nobody looks at anybody at a wedding.`,
      ],
      answers: {
        stand: { say: `"Then you'd better go and stand in front of it."`, hint: `All day, until something's done. {ours.He}'d be grateful to be told what to do.`, does: [new Owes('ours', 'v2_window_stand', 18), new Then('law', [7, 10])], ends: `{ours.He} goes. {ours.He} stands there on the pavement for eight days, with {ours.his} back to the glass and {ours.his} hat pulled down, eating sandwiches. {photo} brings {ours.him} a chair. People have begun to ask each other what it is that {ours.he}'s hiding.` },
        turn: { say: `"Next time, you'll tell {foe.him} what I say."`, if: 'truth:money', hint: `{foe.He}'d go on paying. It'd be you who chose the nights.`, does: [new Owes('ours', 'v2_window_turn', 16), new Dread('ours', 'v2_window_turn', 14), new Gain('fee', 2), new Name('cunning', 6), new Then('shop', [0, 1])], ends: `On Thursday nine people from {foe.outfit} sit up all night on a cold road, for a truck with eleven crates of hymn books in it. {foe} says that these things happen. {ours} gives you the envelope with two fingers. There's still a wedding in the window, though.` },
        bait: { say: `"Would {foe.he} talk to me?"`, if: 'truth:friends', hint: `It isn't often that there's somebody over there who can be asked a thing. You'd be spoiling somebody's Sunday.`, does: [new Then('foe', [2, 5])], ends: `{ours.He} thinks about it. "Bring something to sit on," {ours.he} says. "And don't start with the weather. {foe.He} can't stand that."` },
        buy: { say: `"I haven't seen anything. Come on, we'll buy it."`, hint: `{ours.He}'d owe you as much as anybody can.`, does: [new Owes('ours', 'v2_window_blind', 26), new Marks('blind', 'yes'), new Then('shop')], ends: `{ours} doesn't say anything. {ours.He} holds the door for you, and it's the door of a photographer's, so there's a bell.` },
        above: { say: `[old? "You'll have to tell the boss. I'll come with you."|"I'll have to do something about this."]`, hint: `[truth:friends? It'd be the end of the fishing, and it might not be the end of it.|People have been put in the river for less than five envelopes.]`, does: [new Standing(4)], goes: [
          { when: ['truth:money', 'old'], odds: 0.5, does: [new Dies('ours', 'murder', 'old', { reason: 'selling the nights that the trucks went out' }), new Name('menace', 4), new Then('shop', [5, 9])], ends: `{old.name}, whom you both answer to, hears it all, and thanks you both, and asks {ours} to stay behind and help with the chairs. {photo} puts flowers in the window on the day of the funeral. They're in front of the left side. It's the wrong side.` },
          { when: 'truth:money', does: [new Shame('ours', 'v2_window_above', 14), new Rises('ours', -25), new Name('menace', 2), new Then('shop', [2, 4])], ends: `It takes all afternoon, and there's a good deal of shouting. {ours} comes out of it alive, and that's about all. {ours.He} sweeps the floor now, and has to say good evening to everybody first.` },
          { does: [new Slight('ours', 'v2_window_above', 14), new Wound('foe', 'v2_window_sunday', 6), new Rises('ours', -8), new Then('shop', [2, 4])], ends: `It takes a long time to explain. It'd have been easier if there had been money in it. {ours}'s to stay at home on Sundays. On the breakwater somebody has left a tin of worms with {ours.his} name on it.` },
        ] },
      },
    },
    foe: {
      stamp: 'BY THE RIVER', art: 'piers', mood: 'tense', size: 0.6, with: ['foe', 'ours', 'photo'], broken: 'law', meets: ['chief', 'them', 'fee'], title: '"Is it a good one of me?"',
      words: `{foe.name} has come by {foe.self}, and has brought a bag of peanuts. {foe.He} asks if it's a good one, and you say yes, and {foe.he}'s pleased for a moment, and then {foe.he} isn't.\n\n[chief? "{chief.name} gets {chief.his} hair cut across the road from there," {foe.he} says. "I've been buying {chief.him} lunch every day so that {chief.he}'ll get it cut somewhere else."|"My own people walk down that street," {foe.he} says.] {foe.He} holds out the bag to you.\n\n[truth:money? "It was business. {ours.He} came to me, if you want to know, not the other way round. But I'm paid to be hated by you people. If they thought I'd been giving you money, even for something useful, I'd be in there." {foe.He} nods at the river.|"I've got four hundred people over there who'd die for me, or say so. And I've got one who knows when to shut up, and {ours.he}'s with you." {foe.He} looks at the river. "How would I tell anybody that?"]`,
      answers: {
        price: { say: `Name a price, for seeing to it.`, hint: `{foe.He}'s got it with {foe.him}. {foe.He}'d remember that you asked.`, does: [new Gain('fee'), new Slight('foe', 'v2_window_price', 8), new Name('cunning', 2), new Marks('paid', 'yes'), new Then('shop', [0, 1])], ends: `{foe.He} counts it out next to the peanuts. {foe.He} was expecting it to be more, and looks at you as you'd look at a waiter who has added it up wrong. Now you've only got to see to it.` },
        favour: { say: `"Call it a favour."`, hint: `You'd see to the window. One day you'd need somebody over there, and you'd have {foe.him}.`, does: [new Marker('foe', 'large', 'a picture that nobody looked at closely'), new Owes('foe', 'v2_window_favour', 22), new Then('shop', [0, 1])], ends: `"I'd sooner have paid," says {foe}. {foe.He} gives you the peanuts.` },
        fish: { say: `Ask {foe.him} what they're biting on.`, if: 'truth:friends', hint: `You wouldn't get anything for it. You might get asked again.`, does: [new Bond('foe', 'v2_window_fish', 18), new Bond('ours', 'v2_window_fish', 18), new Learns('you', 'presence', 0.5)], ends: `There are three of you on the breakwater now, every other Sunday, and nobody has said anything yet. The window's all right. A sunblind has been ordered for it, as a gift, by somebody who won't leave a name. So has another one. {photo} doesn't know what to do with two.` },
        print: { say: `Send a copy to {chief.name}.`, if: 'chief', hint: `{photo} would be thrilled to sell one. {chief} would only have to look at the back row.`, does: [new Dies('foe', 'murder', 'chief', { reason: 'a wedding picture' }), new Name('menace', 5), new Name('honour', -10), (s) => { if (s.x.truth === 'friends') new Wound('ours', 'v2_window_print', 24).run(s); }, new Then('shop', [4, 8])], ends: `{chief.name} has it framed. It's the bride that {chief.he} likes. It's nine days before somebody who's waiting to see {chief.him}, with nothing else to do, reads along the back row. {foe} is found by the river. The peanuts are still in the bag.` },
      },
    },

    // -------------------------------------------------------------- how it ends
    strip: {
      stamp: 'YOUR TABLE', art: 'table', mood: 'plain', size: 0.4, meets: ['fee'], title: 'Four inches of other people',
      words: `It's a yard long and four inches high. It has thirty people in it, and the top of a hat. You've had to put a cup on one end to stop it from rolling up.\n\nThere they are, just left of the middle: {ours.name}, who's yours, and {foe.name}, who isn't. [truth:money? You can make out the corner of the envelope, now that you know. {ours}'s looking at the sky, and so is {foe}, and neither of them can have seen that there was somebody on a chair with a camera.|{foe}'s holding quite still, with {foe.his} chin up, like a child. {ours} has got {ours.his} tongue between {ours.his} teeth, because it's a fiddly job, getting cake off a nose.] There isn't another. {photo} has got rid of the original, so that nobody can ever print it the wrong way again.`,
      answers: {
        halves: { say: `Cut it in two, and send each of them the half with the other one on it.`, if: 'truth:friends', hint: `They'd know who it had come from. They'd know that you knew.`, does: [new Bond('ours', 'v2_window_halves', 24), new Bond('foe', 'v2_window_halves', 20), new Name('honour', 5)], ends: `You had to cut through the handkerchief. {ours} has never said anything about it. But there's a fish on your step, every other Monday, in newspaper, and one time in three it's somebody else's newspaper.` },
        burn: { say: `Burn it.`, hint: `Nobody would ever have to be grateful to you.`, does: [new Name('honour', 4), new Learns('you', 'discretion', 1)], ends: `It curls up from the ends. The last to go is somebody in the middle whom you've never seen before, with a glass up, wishing them luck.` },
        drawer: { say: `Put it in a drawer, and tell {ours} which drawer.`, hint: `{ours.He}'d never say no to you again. {ours.He}'d never quite like you, either.`, does: [new Dread('ours', 'v2_window_drawer', 22), new Slight('ours', 'v2_window_drawer', 8), new Rises('ours', 2), hangs('Only the back row of it. It\'s in a drawer.'), new Name('cunning', 4)], ends: `{ours} is always the first to get up now when you want something. {ours.He} looks at the sideboard as {ours.he} goes past, as other people look at a dog.` },
        sell: { say: `Offer it to {foe}.`, if: ['foe', (s) => s.x.paid !== 'yes'], hint: `It's worth more to {foe.him} than to anybody.`, does: [new Gain('fee'), new Slight('foe', 'v2_window_price', 8)], ends: `{foe.He} pays, and burns it in front of you, in an ashtray. Then {foe.he} sits there. "[truth:money? It was a good party|I'd have liked to keep my half]," {foe.he} says.` },
      },
    },
    law: {
      stamp: 'TEN PAST TWO', art: 'street', mood: 'tense', size: 0.6, with: ['law', 'photo'], broken: 'over', title: '{law} has got as far as the back row',
      words: `[broken:yes? It's back in the window, larger than ever, and this time there's a crowd.|This morning {law.name} looked at the bride, and then at the sky over the bride, and then {law.he} got {law.his} glasses out.] {law.He}'s been in the shop for an hour, and you can hear it from the pavement.\n\n"It's evidence," says {law}. "It's a wedding," says {photo.name}. There has been an offer to buy it, and {photo} has said what {photo.he} says to everybody. {law.He} has said the word "obstruction", and {photo} has said that there's nothing obstructed about it, you can see every face.\n\nNow {law.he}'s coming out, with {law.his} hat on crooked, to get a piece of paper from a judge. It'll take {law.him} until four.`,
      answers: {
        agree: { say: `Go in, and agree with {photo.him}.`, hint: `{photo.He} has never let it out of {photo.his} sight. But {photo.he} has never been so angry, either.`, goes: [
          { when: (s) => s.x.broken !== 'yes', odds: by('presence', 0.45, 0.92), does: [hangs('It was to have been evidence. It hangs in the hall.'), new Marks('mine', 'yes'), new Bond('photo', 'v2_window_hid', 16), new Owes('ours', 'v2_window_down', 20), new Slight('law', 'v2_window_gone', 6)], ends: `"In a cellar!" says {photo}. "With a number on it!" By half past three it's in your hall, wrapped in a sheet, and it's on loan. {photo.He} comes on the first Sunday of every month to see that it isn't in the sun. {law} got the paper signed. It was for a picture of a christening.` },
          { when: 'broken:yes', does: [new Then('trial', [30, 60])], ends: `{photo.He} lets you finish. "Somebody broke my window," {photo.he} says. "Then somebody wanted to know if I'd have it back in there. It's funny who takes an interest." At four o'clock {photo.he} holds the door for {law}.` },
          { does: [new Then('trial', [30, 60])], ends: `{photo.He} agrees with you, too. The two of you agree until ten to four. {photo.He} won't hide it, though. {photo.He} wants people to see it. "They'll have to put it up in the courtroom," {photo.he} says. {photo.He} hadn't thought of that until now.` },
        ] },
        swear: { say: `Stop {law} on the pavement. "I know those two. They're the groom's cousins."`, hint: `It'd go by how well you say it. If it goes badly, you'll have been seen saying it.`, goes: [
          { odds: by('presence', 0.25), does: [new Owes('ours', 'v2_window_swore', 24), new Name('cunning', 5), new Talk(1, 0)], ends: `"Both of them?" says {law}. Both of them, you say. They're from upstate. One's simple. {law.He} looks at {law.his} watch, and at you, and at the window. She really is very good. "I'll never get a judge at this time of day," {law.he} says.` },
          { does: [new Heat(12), new Then('trial', [30, 60])], ends: `{law.He} writes it down, and asks you to spell it. "That's three of you, then," {law.he} says, "who've never met."` },
        ] },
        trade: { say: `"You don't need them both."`, if: ['ours', 'foe'], hint: `{foe} would go to prison. {law} would have to put a thumb over {ours}, and {ours} would know what it had cost.`, does: [new Jailed('foe', 3, 'lying to a court'), new Heat(-8), new Name('honour', -8), new Wound('foe', 'v2_window_trade', 24)], goes: [
          { when: 'truth:friends', does: [new Wound('ours', 'v2_window_trade', 18)], ends: `It's printed in the Courier, and there's {foe}, with cake on {foe.his} nose, and a hand coming in from the side with a handkerchief. Nobody has ever found out whose hand it was. {ours} goes to visit on Sundays, and gives another name at the gate.` },
          { does: [new Owes('ours', 'v2_window_swore', 20), new Dread('ours', 'v2_window_swore', 10)], ends: `It's printed in the Courier, and there's {foe}, looking at the sky, with one arm cut off at the elbow. Where it goes to, the paper says, is not known. {ours} has given up weddings.` },
        ] },
        watch: { say: `Let {law.him} have it.`, hint: `They did swear. They'd get a year or so each, and it wouldn't have been you.`, does: [new Then('trial', [30, 60])], ends: `{law.He}'s back at five to four with the paper, and two men with a blanket. The whole street comes out to watch her go.` },
      },
    },
    trial: {
      stamp: 'EXHIBIT A', art: 'court', mood: 'light', size: 0.5, with: ['law', 'photo'], broken: 'over', title: 'It\'s a yard wide in court as well', meets: ['old'],
      words: `They've put it on an easel, beside the witness. {photo.name} was asked if it was a true likeness, and took forty minutes over it. The jury has been looking at the bride since ten o'clock. One of them has cried.\n\n{law.name} has a stick, and points to the back row with it. [ours? {ours}'s sitting with {ours.his} hands in {ours.his} lap.|There's an empty chair where {ours} would have been.] [foe? {foe}'s at the other end of the bench, and they're both looking hard at different walls.|There's nobody at the other end of the bench.] "Would you say," says {law}, "that these two people have met?"\n\nThere's room for one more, if anybody would like to be a witness.`,
      answers: {
        speak: { say: `Say that you were there, and that it was so crowded that nobody met anybody.`, hint: `You weren't. You'd have a hand on the book when you said so.`, goes: [
          { odds: by('presence', 0.2), does: [new Owes('ours', 'v2_window_swore', 30), new Owes('foe', 'v2_window_swore', 22), new Name('honour', -2), new Talk(3, 0)], ends: `There were a hundred and ten people, you say, and one ham. The jury has been to weddings. They're out for nine minutes. On the way down the steps one of them stops {photo}, and asks what {photo.he} charges.` },
          { does: [new Heat(15), new Jailed('ours', 1, 'lying to a court'), new Jailed('foe', 1, 'lying to a court'), new Owes('ours', 'v2_window_swore', 12)], ends: `{law} asks you to point to yourself. You look for some time. You're not next to the hat. It's a year each for the other two, and {law}'d like to have a word with you on Thursday.` },
        ] },
        sit: { say: `Sit at the back, and say nothing.`, hint: `It'd be a year each.`, does: [new Jailed('ours', 1, 'lying to a court'), new Jailed('foe', 1, 'lying to a court'), new Learns('you', 'discretion', 0.5)], ends: `It's a year each, and they put them in together, because they've never met. [truth:friends? You hear that they've been given a job in the laundry, and don't talk.|You hear that it was a bad idea.] The picture's still at the courthouse. They've hung it on the stairs. {photo} takes people to see it.` },
      },
    },
    over: { stamp: 'A SHOP WINDOW', art: 'street', mood: 'light', size: 0.2, title: 'It\'s a christening now', words: `They've taken the wedding down. There's a christening in the window, half a yard wide, and nobody stops. You did look along the back row. It's only aunts.`, answers: { ok: { say: `Walk on.`, ends: `The one on the end has the bride's mouth.` } } },
  },
  memories: {
    v2_window_brick: '{you} had a window broken in {yr}, and has wondered since about {who}.',
    v2_window_eye: '{who} stood outside {your} shop in {yr}, and counted who looked at what.',
    v2_window_sat: '{who} sat for {you} for three hours in {yr}, and didn\'t smile.',
    v2_window_plant: '{who} put an aspidistra in a window in {yr}. {you} has watered it ever since.',
    v2_window_told: '{who} came about {your} wedding picture in {yr}, and told {you} the truth about it.',
    v2_window_present: '{who} gave {you} a set of pans in {yr}, rather late.',
    v2_window_justice: '{who} said in {yr} that the picture didn\'t do the bride justice.',
    v2_window_down: '{who} had a picture taken down in {yr}, and {you} was in the back row of it.',
    v2_window_stand: '{who} told {you} what to do about the window in {yr}, and {you} stood there for eight days.',
    v2_window_turn: '{who} found out about the envelopes in {yr}, and told {you} what to put in the next one.',
    v2_window_blind: '{who} stood in front of a picture of {you} in {yr}, and said that there was nothing to see.',
    v2_window_above: '{who} walked {you} upstairs in {yr}, to explain a wedding.',
    v2_window_sunday: '{who} put an end to somebody\'s Sundays in {yr}.',
    v2_window_price: '{who} charged {you} for a picture in {yr}, and could have had more.',
    v2_window_favour: '{who} saw to a window for {you} in {yr}, and wouldn\'t be paid.',
    v2_window_fish: '{who} came and sat on the breakwater in {yr}, and didn\'t talk about the weather.',
    v2_window_print: '{who} sent somebody a wedding picture in {yr}, and {you} lost the only person who knew when to shut up.',
    v2_window_halves: '{who} sent {you} half of a photograph in {yr}. It was the right half.',
    v2_window_drawer: '{who} has a photograph of {you}, since {yr}, and {you} knows which drawer.',
    v2_window_hid: '{who} took a picture in for {you} in {yr}, when they wanted to put a number on it.',
    v2_window_gone: '{you} got a judge to sign for a picture in {yr}, and thinks that {who} knows where it went.',
    v2_window_swore: '{who} told the law in {yr} that it wasn\'t {you} next to the hat.',
    v2_window_trade: '{who} let them cut a photograph in half in {yr}, and {you} knows which half was given away.',
  },
  after: (s) => (s.x.mine === 'yes' ? 'There was a wedding picture that everybody had stopped to look at, and {you} was the only one who had ever got as far as the back row.'
    : s.holds(said('foe:fish')) ? undefined : s.holds(said('shop:me')) ? 'For a month there was a picture of {you} in a shop window, and nobody would say why.'
      : s.holds(said('trial')) ? 'They once had a bride a yard wide in the courtroom, and the jury cried, and two people went to prison for standing next to a hat.' : undefined),
});
