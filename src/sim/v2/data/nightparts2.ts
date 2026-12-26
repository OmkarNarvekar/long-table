// More parts for a night out. See nightparts.ts for how they are put together; the shapes are in nightshape.ts.
import { ch, type Place, type Prize, type Snag, type Way } from './nightshape';

export const MORE_PLACES: Place[] = [
  { key: 'laundry', name: 'the steam laundry on {s}', line: 'It never gets cold in there. The hotel sheets go out at five.', tags: ['dark'], holds: ['cloth', 'cash'], risk: 0 },
  { key: 'bakery', name: 'the bakery on {s}, before the ovens', line: 'The baker is up at three. You would have until ten to.', tags: [], holds: ['food', 'cash'], risk: 0 },
  { key: 'circus', name: 'the circus, on the waste ground', line: 'They count the gate in a caravan next to the lion.', tags: ['dogs', 'laugh'], holds: ['cash', 'food'], risk: 0.06 },
  { key: 'school', name: 'the school on {s}', line: 'Most of you went there. It hasn\'t forgiven any of you.', tags: ['dark'], holds: ['metal', 'goods'], risk: -0.04 },
  { key: 'ferry', name: 'the last ferry of the night', line: 'Four men on it, and three of them asleep.', tags: ['water'], holds: ['cash', 'goods', 'drink'], risk: 0.05 },
  { key: 'butcher', name: 'the wholesale butchers behind {s}', line: 'Everything is hanging up, and it all swings.', tags: ['blood', 'dark'], holds: ['food'], risk: 0.02 },
  { key: 'theatre', name: 'the stage door on {s}', line: 'They will all be taking a bow at twenty past ten.', tags: ['laugh', 'heights'], holds: ['cloth', 'cash', 'goods'], risk: 0 },
  { key: 'crane', name: 'the building going up on {s}', line: 'Fourteen floors of it, and no walls yet.', tags: ['heights'], holds: ['metal'], risk: 0.06 },
  { key: 'hospital', name: 'the back of the hospital on {s}', line: 'Nurses come out there to smoke. They have seen worse than you.', tags: ['blood'], holds: ['goods', 'cloth'], risk: 0.04 },
  { key: 'zoo', name: 'the kitchens at the zoo', line: 'The animals eat better than you do.', tags: ['dogs', 'dark'], holds: ['food', 'metal'], risk: 0.02 },
  { key: 'convent', name: 'the garden of the convent', line: 'They sell honey, and a green drink that takes the roof off your mouth.', tags: ['priest'], holds: ['drink', 'food'], risk: -0.05 },
  { key: 'barber', name: 'the barber\'s on {s}, with the blind down', line: 'There is a game in the back on Mondays, and nobody in it has had a haircut.', tags: ['laugh'], holds: ['cash', 'smokes'], risk: 0.08 },
  { key: 'icebarge', name: 'a barge tied up under the bridge', line: 'The bargeman goes home to his mother on Fridays.', tags: ['water', 'dark'], holds: ['metal', 'food', 'drink', 'goods'], risk: 0.02 },
  { key: 'dogtrack', name: 'the dog track, after the last race', line: 'The money goes home in a biscuit tin. So do some of the dogs.', tags: ['dogs'], holds: ['cash', 'food'], risk: 0.08, from: 1926 },
  { key: 'bowl', name: 'the bowling alley on {s}', line: 'You can hear it from the street. So nobody hears anything else.', tags: ['laugh'], holds: ['cash', 'goods', 'smokes'], risk: 0, from: 1930 },
  { key: 'drivein', name: 'the drive-in, out past the gasworks', line: 'Two hundred cars, and everybody in them looking the same way.', tags: ['dark'], holds: ['cash', 'cars', 'food'], risk: 0.02, from: 1948, to: 1988 },
  { key: 'mall', name: 'the loading bay behind the shopping centre', line: 'It is lit like a church, and nobody has ever gone in there to pray.', tags: [], holds: ['cloth', 'electric', 'goods'], risk: 0.05, from: 1960 },
  { key: 'storage', name: 'the lock-ups under the railway on {s}', line: 'Ninety little doors, and everybody has forgotten what is behind his.', tags: ['dark', 'dogs'], holds: ['goods', 'electric', 'metal', 'drink'], risk: 0, from: 1970 },
  { key: 'gym', name: 'the changing rooms at the fancy gym', line: 'Rich men run on the spot there, with their watches in a tin box.', tags: ['laugh'], holds: ['goods', 'cash', 'electric'], risk: 0.03, from: 1980 },
  { key: 'depot', name: 'the parcel depot by the ring road', line: 'Thirty thousand parcels a night, and they are thrown, mostly.', tags: ['heights'], holds: ['electric', 'cloth', 'goods'], risk: 0.06, from: 1995 },
  { key: 'gold', name: 'the smelter behind {s}', line: 'They sweep the floor every night and burn the broom, for what is in it.', tags: ['dark'], holds: ['metal', 'cash'], risk: 0.1, tier: 3 },
  { key: 'yacht', name: 'a white boat in the yacht basin', line: 'It belongs to a man in soap. He is asleep on it, or somebody is.', tags: ['water'], holds: ['goods', 'cash', 'drink'], risk: 0.1, tier: 3 },
];

export const MORE_PRIZES: Prize[] = [
  { key: 'rum', name: 'a barrel of rum', line: 'You could roll it. Everybody would hear you roll it.', pay: 70, kind: 'drink' },
  { key: 'beer', name: 'sixty crates of beer', line: 'It is mostly weight.', pay: 80, kind: 'drink' },
  { key: 'green', name: 'a green drink the monks make', line: 'Nobody has ever finished a glass of it. They sell it to Americans.', pay: 65, kind: 'drink' },
  { key: 'gowns', name: 'a rail of wedding dresses', line: 'All of them white, and so are you, carrying them.', pay: 120, kind: 'cloth' },
  { key: 'uniforms', name: 'forty policemen\'s uniforms', line: 'Think about it for a minute.', pay: 95, kind: 'cloth' },
  { key: 'gloves', name: 'nine gross of gloves', line: 'They are pairs. You have checked.', pay: 70, kind: 'cloth' },
  { key: 'sausage', name: 'half a mile of sausage', line: 'On a drum, like rope.', pay: 45, kind: 'food' },
  { key: 'sugar', name: 'sugar, ten sacks', line: 'One of them has a hole in it. You will find out which on the way home.', pay: 65, kind: 'food' },
  { key: 'cake', name: 'a wedding cake with five floors', line: 'For a banker\'s daughter. Tomorrow at noon.', pay: 35, kind: 'food' },
  { key: 'caviar', name: 'a crate of caviar, on ice', line: 'It is only fish eggs. Say nothing to anybody about the price.', pay: 210, kind: 'food', tier: 3 },
  { key: 'purse', name: 'a purse on a nail', line: 'It has been on the same nail since the old man died.', pay: 85, kind: 'cash' },
  { key: 'float', name: 'the float for the morning', line: 'All in change. You will be paying for things in nickels until June.', pay: 95, kind: 'cash' },
  { key: 'raffle', name: 'the raffle money', line: 'And the raffle tickets. You could win the ham as well.', pay: 75, kind: 'cash' },
  { key: 'mattress', name: 'a mattress that crackles', line: 'He didn\'t trust the banks. He was right about the banks.', pay: 180, kind: 'cash' },
  { key: 'lead', name: 'the lead off a roof', line: 'It rolls up like a carpet, and it weighs like a horse.', pay: 80, kind: 'metal' },
  { key: 'bell', name: 'a bronze bell', line: 'Whatever you do, don\'t let it ring.', pay: 105, kind: 'metal' },
  { key: 'tools', name: 'a chest of good tools', line: 'Swiss. A man could make a living with them.', pay: 90, kind: 'metal' },
  { key: 'bars', name: 'eleven little yellow bars', line: 'They are smaller than you would think, and heavier than you can believe.', pay: 480, kind: 'metal', tier: 3 },
  { key: 'accordions', name: 'nine accordions', line: 'They breathe when you pick them up.', pay: 85, kind: 'goods' },
  { key: 'bikes', name: 'a dozen bicycles', line: 'You could ride home on them, if there were twelve of you.', pay: 95, kind: 'goods' },
  { key: 'saints', name: 'plaster saints, a crate of them', line: 'Forty faces looking up out of the straw.', pay: 60, kind: 'goods' },
  { key: 'clocks', name: 'alarm clocks, two hundred', line: 'Somebody has wound them.', pay: 80, kind: 'goods' },
  { key: 'cigars', name: 'cigars in cedar boxes', line: 'For the men who own the men who own things.', pay: 125, kind: 'smokes' },
  { key: 'sedan', name: 'a doctor\'s sedan, with the key in it', line: 'He leaves it so that he can be quick. You can be quicker.', pay: 170, kind: 'cars', from: 1922 },
  { key: 'players', name: 'tape players, still in the plastic', line: 'Every one of them is worth a week\'s wages, and there are eighty.', pay: 190, kind: 'electric', from: 1972, to: 1999 },
  { key: 'consoles', name: 'games for the television', line: 'Every boy on the block would sell his sister for one.', pay: 230, kind: 'electric', from: 1985 },
];

export const MORE_WAYS: Way[] = [
  { key: 'nun', name: 'a nun who can\'t sleep', line: 'She walks up and down with her beads, and she knows all of your mothers.', stat: 'discretion' },
  { key: 'twins', name: 'two brothers who sleep across the door', line: 'One of them always has an eye open. They take it in turns.', stat: 'nerve' },
  { key: 'poet', name: 'a caretaker who writes poems', line: 'He says them out loud. He would like somebody to hear one.', stat: 'presence' },
  { key: 'geese', name: 'some geese', line: 'People laugh, until they have met them.', stat: 'nerve', tags: ['dogs'] },
  { key: 'clerk', name: 'a clerk who has stayed late to do the books', line: 'He has got them wrong, and he will be there until they are right.', stat: 'presence' },
  { key: 'wires', name: 'a wire across the bottom of the door', line: 'It goes to a bell, and the bell is next to somebody\'s ear.', stat: 'acumen' },
  { key: 'lovers', name: 'a couple in a doorway', line: 'They have been saying good night since nine.', stat: 'discretion' },
  { key: 'oldboy', name: 'an old boxer, sitting on a box', line: 'He is seventy. He still has the one punch.', stat: 'nerve' },
  { key: 'seal', name: 'a seal with a number on it', line: 'Somebody has written the number down. He is very proud of having done it.', stat: 'acumen' },
  { key: 'dues', name: 'a man who says that it is his street', line: 'It isn\'t. He has a friend with him who also says so.', stat: 'presence' },
  { key: 'stairs', name: 'a staircase with one bad step', line: 'Nobody can remember which.', stat: 'discretion' },
  { key: 'kid', name: 'a small boy who wants to come', line: 'He says that he will shout if he can\'t.', stat: 'cunning' },
];

export const MORE_SNAGS: Snag[] = [
  { key: 'bells', x: 'Every church in the neighbourhood has started to ring. {f} says that it can\'t be about you.', opts: [
    ch('use', 'Break the door while they ring', 'nerve', 0.66, 'You were through it by the sixth stroke. It was a fire on the docks, and it had nothing to do with you.', 'They stopped on the fifth.', { noise: 1 }), ch('wait', 'Sit it out', 'discretion', 0.78, 'They rang for a quarter of an hour. {f} said a rosary, to be on the safe side.', 'By the time they stopped, the whole street was out in its nightshirt.'), ch('ask', 'Go and ask somebody what it is', 'presence', 0.6, 'A bishop had died. Everybody was at the front windows, and you were at the back.', 'You were given a bucket, and a place in a line.')] },
  { key: 'stuck', x: '{f} is stuck. He is half in and half out, and he has begun to laugh.', opts: [
    ch('pull', 'Pull', 'nerve', 0.6, 'He came out like a cork, without his trousers.', 'The window came out with him.', { noise: 1 }), ch('soap', 'Find some soap', 'cunning', 0.7, 'There was lard. He smelled of breakfast for a week.', 'There was tar. You had thought that it was lard.'), ch('leave', 'Leave him there, and do it round him', 'acumen', 0.58, 'You handed everything out past his ears. He counted.', 'He got the hiccups.')] },
  { key: 'crying', x: 'There is a man sitting in the dark in there with his head in his hands. He looks up. "Take what you like," he says. "She has gone."', opts: [
    ch('sit', 'Sit with him for a minute', 'presence', 0.74, 'He told you about her. Then he showed you where the good stuff was.', 'It was not a minute. It got light.'), ch('take', 'Take what you like', 'nerve', 0.62, 'You took him at his word. {f} left him a cigarette.', 'He changed his mind when he saw what you liked.', { take: 0.15 }), ch('go', 'Go somewhere else', 'discretion', 0.8, 'You shut the door behind you. Some nights are not for it.', 'He followed you. He wanted to go on talking.', { out: true })] },
  { key: 'button', x: 'You are three streets off when {f} says that he has lost a button in there. It is the coat that his mother made.', opts: [
    ch('back', 'Go back for it', 'nerve', 0.56, 'It was on the sill, shining like a little moon.', 'So was a policeman, looking at it.'), ch('burn', 'Lose the coat', 'cunning', 0.7, 'The coat went off the bridge. He has told his mother that he gave it to a beggar, and she cried.', 'You threw it in the river. It has been handed in.'), ch('trust', 'Trust to luck', 'acumen', 0.52, 'Nobody has ever found a button and thought anything of it.', 'The button is in an envelope now, with a date on it.')] },
  { key: 'late', x: 'The man who was to bring the cart hasn\'t come. There you all are on {s} with {p}, like people waiting for a tram.', opts: [
    ch('tram', 'Take the tram', 'presence', 0.6, 'The conductor charged you for an extra seat.', 'It was full of the men from the night shift, who had views on it.'), ch('hide', 'Put it behind a wall until tomorrow', 'discretion', 0.66, 'It was still there, with a cat asleep on it.', 'It was mostly still there.', { take: -0.2 }), ch('steal', 'Find another cart', 'cunning', 0.6, 'You borrowed the milkman\'s. He was only a little late.', 'It was attached to a horse, and the horse knew its own way home.')] },
  { key: 'photo', x: 'There is a photograph on the wall in there. It is of your own street, before the war, and {f} says that the child on the steps is his father.', want: 'mother', opts: [
    ch('take', 'Let him take it', 'presence', 0.76, 'He put it inside his shirt. It is over his mother\'s stove.', 'The nail came out, and so did a good deal of the wall.', { noise: 1 }), ch('leave', 'Leave it where it is', 'discretion', 0.7, 'He looked back at it from the door. He has been quiet since.', 'He went back on his own account, on the Sunday, and asked for it.'), ch('ask', 'Find out whose place this is', 'acumen', 0.6, 'It belongs to an old neighbour. You took half, and left the best of it.', 'It belongs to {f}\'s uncle. There was a dinner about it.', { take: -0.3 })] },
  { key: 'smell', x: 'There is smoke. It isn\'t much. It is coming from under the door that you were going to use.', opts: [
    ch('out', 'Put it out', 'nerve', 0.6, 'You stamped it out between you. You have saved the building, and nobody can ever be told.', 'You put it out with what turned out to be brandy.', { take: -0.2 }), ch('call', 'Shout "fire", and help', 'presence', 0.64, 'You were in the chain of buckets with everybody else. Some of the buckets were heavier than others.', 'Somebody wanted your names, for a medal.'), ch('quick', 'Be quick', 'cunning', 0.58, 'You had it out in four minutes, with your scarves over your faces.', 'You had some of it out.', { take: -0.3 })] },
  { key: 'dare', x: 'There are some boys on the other side of the street, watching. One of them holds up a hand and counts to five on his fingers.', push: true, opts: [
    ch('race', 'Do it before he gets to five', 'nerve', 0.52, 'You were out on four. They clapped.', 'He counts very fast.', { take: 0.15 }), ch('nod', 'Nod to them, and take your time', 'presence', 0.64, 'They took their hats off. You have never seen them since.', 'They took their hats off, and then they took a good look.'), ch('buy', 'Send them a bottle', 'cunning', 0.72, 'They drank it, and sang, and were much more interesting than you were.', 'They wanted another bottle.', { take: -0.05 })] },
  { key: 'heavy', x: 'It is a good deal heavier than anybody had said. {f} has gone purple.', opts: [
    ch('rest', 'Put it down and rest', 'discretion', 0.7, 'You rested on every doorstep on {s}. It took until four.', 'You put it down on a foot.'), ch('strong', 'Get your shoulder under it', 'nerve', 0.6, 'You carried it like an ant with a loaf. {f} walked in front, clearing his throat.', 'Something went in your back. You heard it go.', { take: 0.05 }), ch('half', 'Leave some of it', 'acumen', 0.76, 'You left a third, in a neat pile, with a hat on it.', 'You left the good third.', { take: -0.3 })] },
  { key: 'neighbour', x: 'A window goes up. "Is that you?" says a woman. Nobody knows who she means.', opts: [
    ch('yes', '"Yes," you say', 'presence', 0.6, '"Then wipe your feet," she said, and shut it again.', '"Then who is this?" she said.'), ch('meow', '{f} does his cat', 'cunning', 0.56, 'It is a very good cat. She threw it a fish head.', 'It is not a very good cat.'), ch('still', 'Stand still', 'discretion', 0.7, 'She waited, and sighed, and went back to bed. You all felt a little sorry.', 'She came down to see.')] },
  { key: 'joke', x: 'There is a mirror in there. {f} has seen himself in it with {p} on his back, and he can\'t stop laughing.', fear: 'laugh', opts: [
    ch('hand', 'Put a hand over his mouth', 'nerve', 0.62, 'He laughed into your hand until his eyes ran. It passed.', 'He bit you.'), ch('join', 'Look in the mirror as well', 'presence', 0.6, 'It was very funny. You were all on the floor. Nobody came.', 'Somebody came. He didn\'t see what was funny.'), ch('cover', 'Cover up the mirror', 'cunning', 0.72, 'You hung a sheet on it. He says that it was like a wake, and that made it worse, and then better.', 'You hung a sheet on it, and it fell.', { noise: 1 })] },
  { key: 'extra', x: 'There is one more of you than there was when you set out. He has a bag too, and he is being very helpful.', opts: [
    ch('keep', 'Say nothing, and use him', 'cunning', 0.6, 'He carried twice what anybody else did, and left you at the corner with a wave.', 'He left at the corner too, with the good bag.', { take: 0.1 }), ch('who', 'Ask him who he is', 'presence', 0.66, 'He had thought that you were some other men. He was very embarrassed.', 'He asked you the same thing, and he has a badge.'), ch('lose', 'Lose him in the alleys', 'discretion', 0.64, 'He is probably still in there.', 'You lost {f}.')] },
];
