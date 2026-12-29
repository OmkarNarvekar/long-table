// Whoever has the headphones on. Each of them can't leave two sorts of small talk alone, and no two of them mind the same two. So one thing
// that somebody was seen to do is never enough to know who it is, and two always are. A new one is an `Ear` here.
import { Ear } from '../kit';

export const EARS = [
  new Ear('alone', {
    guess: 'Somebody who eats alone, and has started to mind', age: [44, 58],
    minds: {
      sauce: { sign: 'The grocer opposite says that a stranger in a grey coat bought one onion, one orange and a stick of cinnamon. They asked if it was for a sauce, and went red.', note: 'Tried this. Used too much. Ate it standing up.' },
      word: { sign: 'Somebody has left a newspaper on the wall across the road, folded to the crossword. The one that nobody at your table could get has been filled in.', note: 'It\'s OLEANDER. It\'s been OLEANDER for an hour.' },
    },
    notes: { true: ['Good. Checked it. Good.', 'He says it as if it\'s the weather. I wrote it down twice.'], lie: ['Sent nine men. It rained.', 'I stood there too. I\'d told them that I would.'], small: ['They all laugh at once. I took one side off to check that it was quiet in here.', 'Nobody has said goodnight to me since April. They say it to each other every week.'], dead: ['Rang upstairs about this at 2 a.m. They told me to go home. I didn\'t.', 'His mother is still at the same address. I looked.'] },
    bench: 'I\'ve had supper with you every Thursday since the spring. You were in your kitchen, and I was over a dry cleaner\'s.',
  }),
  new Ear('parent', {
    guess: 'Somebody with a sick parent at home', age: [36, 50],
    minds: {
      feet: { sign: 'There was an envelope under the wiper of {man}\'s car with nothing on it. It had the name of a foot doctor inside, and "ask for the Tuesday clinic".', note: 'She has the same. The Tuesday clinic is better than the Thursday one. Somebody ought to tell him.' },
      sauce: { sign: 'The woman who runs the bakery says that somebody from out of the neighbourhood asked her what an old person could eat with cinnamon in it.', note: 'Would she eat this? Leave out the peel.' },
    },
    notes: { true: ['Passed on. Home by eleven, and she was awake.', 'He knows a lot, and he says it to a room. Passed on.'], lie: ['Nothing there. I\'d paid a neighbour to sit with her.', 'Nothing there. I ought to be angrier.'], small: ['They argue like we used to.', 'Left the reel running through this. It\'s a nice noise.'], dead: ['Passed on. I wish that I hadn\'t heard him say it.', 'Passed on. Didn\'t sleep.'] },
    bench: 'My mother used to listen with me, near the end. She thought that you were on the radio. She liked the one with the feet.',
  }),
  new Ear('debts', {
    guess: 'Somebody who owes a bookmaker', age: [30, 46],
    minds: {
      horse: { sign: 'Your man at the track says that a stranger with a government haircut put sixty dollars on that horse. It\'s still running.', note: '4th. I had sixty on it. He\'d said it to the whole table.' },
      ball: { sign: 'Somebody rang the bar at midnight, wouldn\'t give a name, and said that it was the ninth inning, not the eighth. Then they hung up.', note: 'NINTH. It was the ninth. I was there. I lost forty dollars on it.' },
    },
    notes: { true: ['They liked this upstairs. Asked about a raise. They laughed.', 'Good one. That\'s the week paid for.'], lie: ['Told them it was a sure thing. I\'ve got to stop saying that.', 'Nothing. That\'s two in a row, and I don\'t only mean here.'], small: ['Nothing. Nothing. Somebody ate a peach.', 'If they ask me, it was a quiet night.'], dead: ['Worth more than all the rest of it. Took it up myself.', 'I know what this is worth. I had to go outside.'] },
    bench: 'I\'ve lost four hundred dollars on your cousin\'s opinion of horses. I thought that you ought to know that somebody was listening to him.',
  }),
  new Ear('altar', {
    guess: 'Somebody who nearly went into the Church', age: [34, 56],
    minds: {
      opera: { sign: 'The record that nobody could name came in the post, second-hand, with no letter. There\'s a pencil tick beside the third side.', note: 'It\'s the quartet, from the third act. My old rector had it. How can they not know?' },
      saint: { sign: 'The priest says that a stranger lit a candle on Friday, and asked him very politely which saint it was for lost keys.', note: 'It\'s Anthony. They\'ve been praying to the wrong man for forty years.' },
    },
    notes: { true: ['True. I went and saw it for myself, which was a sin of pride.', 'He informs on his neighbour, and then he says grace.'], lie: ['He lied to a room of people who love him. Or he lied to me.', 'Nobody came. I said a rosary in the car.'], small: ['I ought to turn this off. It isn\'t evidence.', 'They broke bread at 9.40.'], dead: ['God rest him. Date and place match.', 'He said it with his mouth full.'] },
    bench: 'I wanted to hear confessions, once. I\'ve heard a hundred and forty hours of yours, and I can\'t absolve you of any of it.',
  }),
  new Ear('father', {
    guess: 'Somebody whose children are asleep when they get home', age: [29, 42],
    minds: {
      ball: { sign: 'There\'s a ball on the step, signed. It\'s the right year. Nobody saw who left it.', note: 'It was the ninth. My boy could tell them that. I\'d have to wake him.' },
      baby: { sign: 'The chemist says that a stranger in a good coat wanted whatever it was that you rub on gums, and said that they\'d heard about it from a friend.', note: 'Clove oil! Four nights we\'ve had of it. Clove oil.' },
    },
    notes: { true: ['Verified. Home at 1.10. All asleep.', 'Verified. Missed the school play for it.'], lie: ['Six hours in the rain, on her birthday.', 'Nothing. Drove home past three toyshops, and they were shut.'], small: ['You can hear the children under the table.', 'He lets them stay up. I\'d let them stay up.'], dead: ['He had two girls. It\'s in the file.', 'I didn\'t tell my wife what I\'d heard. She asked.'] },
    bench: 'My eldest does an impression of you. He\'s never met you. I must have talked about it at breakfast.',
  }),
  new Ear('clever', {
    guess: 'Somebody too clever for the job', age: [27, 48],
    minds: {
      word: { sign: 'You\'ve had a postcard with one word on it, in capitals: OLEANDER. It fits.', note: 'OLEANDER. Eight letters, poisonous, and they said "rhubarb".' },
      opera: { sign: 'Somebody has written the name of that tune on the back of your parking ticket, and the year.', note: 'Third act. They have the tempo wrong, and he has a good ear for somebody who breaks legs.' },
    },
    notes: { true: ['Correct in every particular. People aren\'t, as a rule.', 'Correct. He speaks in whole sentences. Interesting.'], lie: ['No truck, no pier, and a very good story. Who writes these?', 'False. He paused before the name. I\'d have cut the pause.'], small: ['This is better than the play that I went to on Tuesday.', 'Three jokes in four minutes. The second one was for me, I think.'], dead: ['Correct. I compared it with the file, and the file was wrong.', 'Correct, and he knew that it would be.'] },
    bench: 'The one about the priest and the goat had no business being in the middle of a conspiracy. That\'s when I knew that somebody was writing it.',
  }),
  new Ear('luck', {
    guess: 'Somebody who won\'t walk under a ladder', age: [30, 60],
    minds: {
      saint: { sign: 'There was a medal in with the milk. It\'s the saint that they\'d been arguing about, and it\'s been blessed.', note: 'You don\'t joke about Anthony. Left something for them. I shouldn\'t have.' },
      horse: { sign: 'The boy who sells the racing paper says that a stranger bought one, shut both eyes, and put a pin in it. It was the horse from Thursday.', note: 'Three signs in one evening. Put ten on it. Won.' },
    },
    notes: { true: ['True. Thirteenth reel. I\'ve numbered it 12a.', 'True. My ear was itching before he said it.'], lie: ['Nothing there, and I\'d seen one magpie.', 'I knew it. The coffee went over at 8.15.'], small: ['Somebody spilled salt at 9. Nobody threw any. I did it for them.', 'He whistled indoors. God help them.'], dead: ['Wrote it with the other pen.', 'Didn\'t play this one back. You don\'t play them back.'] },
    bench: 'I sat down on the left because you\'re deaf on that side when you\'re lying. Everybody at your table knows it. I thought that you should, too.',
  }),
  new Ear('first', {
    guess: 'Somebody who\'s having a first child, and is frightened', age: [25, 38],
    minds: {
      baby: { sign: 'A parcel came for the baby that you\'d all been talking about. It has a yellow hat in it, badly knitted, and no card.', note: 'Is that normal? He says that they all do it. Wrote that down for home.' },
      feet: { sign: 'The shoe shop says that a stranger came in to ask what you did for swollen ankles, because a gentleman had said something about salt.', note: 'Hot water and salt. Told her when I got in. She cried, but it worked.' },
    },
    notes: { true: ['This is real. All of this is real.', 'Checked. He was right. I start to believe them, and then I remember who they are.'], lie: ['Nothing there. I was sure of it. I\'d told everybody that I was sure.', 'Nothing. The doctor rang while I was out on that pier.'], small: ['There must be fourteen of them round that table. How do you feed fourteen?', 'Somebody\'s asleep on somebody. You can hear it.'], dead: ['Wrote it down. Went and sat in the stairwell.', 'What do I tell a child that I do?'] },
    bench: 'It was a girl. I thought that you\'d like to know. You\'d all been very worried about somebody else\'s.',
  }),
];
