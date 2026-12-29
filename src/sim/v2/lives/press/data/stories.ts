// What comes in on the night desk. Every story has something true that matters, something false that two or three people will say in the same
// words, because the same man told it to all of them, and something true that would only hurt somebody. Nobody rings up and says which is which.
// {key} is somebody in it, by name: {key.first}, {key.last}, {key.he}, {key.him}, {key.his}, {key.He}, {key.His}.
export interface FactDef { head: string; line: string; /** What it's called when you ask somebody about it. */ ask: string; /** How much it matters, 1 to 4. */ n: number; hits?: string; frames?: string; hurts?: string }
export interface SaysDef { f: string; t: string; /** Who told them: somebody else in it, or the man who's been going round. Nothing means that they saw it. */ from?: string; how?: string }
export interface RoleDef { label: string; sex?: 'm' | 'f'; age?: readonly [number, number]; /** Whoever really does that, if there is one. */ roles?: readonly string[]; /** Somebody in one of the families, if there's one to be had. */ mob?: true; /** Nobody can ring them. */ off?: true; says?: readonly SaysDef[] }
export interface StoryDef { label: string; years?: readonly [number, number]; wire: string; cast: Record<string, RoleDef>; facts: Record<string, FactDef>; mouth: string; prize: { head: string; line: string }; side: string; after: string; weight?: number }

export const STORIES: Record<string, StoryDef> = {
  loft: {
    label: 'The fire on the fourth floor', years: [1920, 1972], wire: 'There\'s been a fire in a shirt factory. They were still working. Somebody says that there are coats on the pavement, and nobody has come back for them.',
    cast: {
      v: { label: 'owns the building', sex: 'm', age: [38, 70] },
      girl: { label: 'was on the fourth floor', sex: 'f', age: [17, 34], says: [{ f: 'door', t: 'I pushed it. It\'s got a blue handle. It\'s always locked until six, so that we don\'t go home early.' }, { f: 'key', t: 'There was a key. {fore} had it round her neck. She went down the front stairs, and she didn\'t stop.' }] },
      fire: { label: 'was on the first engine', sex: 'm', age: [24, 52], says: [{ f: 'ladder', t: 'It goes up to the second floor. That\'s how long it is. I\'ve told them how long it is.' }, { f: 'door', t: 'We broke it in. The lock was on our side of it. I\'ve got the lock here, on the table.' }, { f: 'pipe', t: 'It was a pipe. He\'d been told about that pipe.', from: 'mouth' }] },
      road: { label: 'lives across the road', age: [30, 80], says: [{ f: 'pipe', t: 'It was old {sweep.last}. He\'d been told about that pipe.', from: 'mouth' }, { f: 'march', t: 'There was one in March as well, in the same window. I held the baby up to look at it.' }] },
      sweep: { label: 'sweeps up there at night', sex: 'm', age: [48, 78], says: [{ f: 'march', t: 'I put that one out by myself, with a bucket. I showed him the wall. He had it painted.' }, { f: 'door', t: 'I hang my coat on the back of that door. I have to wait for somebody to let me in to it.' }] },
      clerk: { label: 'works at the insurance office', age: [22, 60], says: [{ f: 'twice', t: 'It\'s been insured twice since June. I typed it. I thought that I\'d typed it wrong.' }, { f: 'pipe', t: 'I was told to write that he\'d been told about that pipe. It\'s here. It was written down before the fire was out.', from: 'mouth' }] },
      fore: { label: 'the forewoman', sex: 'f', age: [30, 62], off: true },
    },
    facts: {
      door: { head: 'THE DOOR WAS LOCKED', ask: 'the door', n: 4, hits: 'v', line: 'The door on the fourth floor was locked from the outside. It was locked every day until six, so that nobody could go home early.' },
      ladder: { head: 'LADDERS TWO FLOORS SHORT', ask: 'the ladder', n: 2, line: 'The longest ladder in the district goes up to the second floor.' },
      march: { head: 'A FIRE IN THE SAME ROOM IN MARCH', ask: 'the fire in March', n: 2, hits: 'v', line: 'There was a fire in the same room in March. The wall was painted.' },
      twice: { head: 'INSURED TWICE SINCE JUNE', ask: 'the insurance', n: 3, hits: 'v', line: 'The building was insured twice between June and now.' },
      pipe: { head: 'SWEEPER\'S PIPE BLAMED', ask: 'the pipe', n: 3, frames: 'sweep', line: 'The fire was started by {sweep}, who sweeps the floor, and who had been warned about his pipe.' },
      key: { head: 'FOREWOMAN RAN WITH THE KEY', ask: 'the key', n: 3, hurts: 'fore', line: '{fore}, the forewoman, had the key round her neck. She ran.' },
    },
    mouth: 'a man from the owner\'s office', prize: { head: 'WHO SAID THAT IT WAS A PIPE?', line: 'Before the fire was out, a man from the owner\'s office was going from door to door, telling people about a pipe.' },
    side: 'I\'ve lost everything. You might put that in. I\'ve lost a whole order of shirts.', after: 'They changed the law about doors. It took them four months. They called it after somebody on the committee.',
  },
  bridge: {
    label: 'The bridge has been shut', wire: 'They\'ve put a rope across the new bridge, and a policeman. He says that it\'s being painted. It\'s eleven at night.',
    cast: {
      v: { label: 'had the contract', sex: 'm', age: [36, 70], mob: true },
      eng: { label: 'measures the bridges for the city', age: [28, 64], says: [{ f: 'crack', t: 'You could put your hand in it. I did put my hand in it.' }, { f: 'sand', t: 'I took a piece home. My little boy broke it with a spoon.' }] },
      pour: { label: 'poured it', sex: 'm', age: [24, 60], says: [{ f: 'sand', t: 'It was four of sand, and then it was six, and by the end it was a beach. We used to joke about it.' }, { f: 'bid', t: 'There were three others who wanted it. I know, because I carried their envelopes to the river.', }] },
      carter: { label: 'drove over it last', sex: 'm', age: [22, 62], says: [{ f: 'crack', t: 'It moved. I\'ve driven on ice, and it was like that, but it was July.' }, { f: 'wife', t: 'I shouldn\'t have been on that side of town. There\'s somebody I see on Thursdays. You won\'t put that, will you?' }] },
      toll: { label: 'has the coffee stall at the end of it', age: [30, 78], says: [{ f: 'load', t: 'He was carrying twice what he\'s allowed. It\'s a wonder that it held him.', from: 'mouth' }, { f: 'crack', t: 'The policeman showed me. He put a coin in it, and we listened, and we didn\'t hear it land.' }] },
      hall: { label: 'types for the council', age: [20, 60], says: [{ f: 'bid', t: 'It says here that nobody else asked for it. There\'s a coffee ring on the page, and nothing under the ring.' }, { f: 'load', t: 'We\'ve been told to say that he was carrying twice what he\'s allowed.', from: 'mouth' }] },
    },
    facts: {
      crack: { head: 'NEW BRIDGE CRACKS', ask: 'the crack', n: 3, line: 'There is a crack in the new bridge that a man could put his hand into. It isn\'t being painted.' },
      sand: { head: 'IT WAS MADE OF SAND', ask: 'the concrete', n: 4, hits: 'v', line: 'The concrete was nearly all sand. A child has broken a piece of it with a spoon.' },
      bid: { head: 'THREE ENVELOPES IN THE RIVER', ask: 'the contract', n: 3, hits: 'v', line: 'Three other firms asked for the work. The council\'s book says that nobody did.' },
      load: { head: 'DRIVER BLAMED FOR BRIDGE', ask: 'the load', n: 3, frames: 'carter', line: 'The damage was done by {carter}, whose load was twice what is allowed.' },
      wife: { head: 'DRIVER WAS VISITING A FRIEND', ask: 'the driver', n: 1, hurts: 'carter', line: '{carter} was on his way back from a lady whom he sees on Thursdays. He is married.' },
    },
    mouth: 'somebody from the contractor, in a very clean coat', prize: { head: 'THEY\'D CHOSEN SOMEBODY TO BLAME', line: 'By ten o\'clock somebody from the contractor had been to the council and the coffee stall with the same sentence about the same driver.' },
    side: 'It\'s a beautiful bridge. Have you looked at it? Go and look at it.', after: 'They took it down, a piece at a time, at night. The next one is uglier. People go across it without thinking about it.',
  },
  judge: {
    label: 'The judge has got a new house', wire: 'Somebody has moved into the big house on the hill, with the glass in the roof. My cousin carried the piano. He says that it was a judge.',
    cast: {
      v: { label: 'gave him the house', sex: 'm', age: [38, 74], mob: true },
      j: { label: 'the judge', sex: 'm', age: [40, 84], roles: ['judge'], off: true },
      piano: { label: 'carried the piano', sex: 'm', age: [20, 50], says: [{ f: 'house', t: 'He walked round it with his hat on, as if he was in a shop. He didn\'t know where the kitchen was.' }, { f: 'girl', t: 'There\'s a daughter. They took her in at the back, in a blanket. It\'s her chest. He asked us not to say.' }] },
      deed: { label: 'keeps the deeds at the hall of records', age: [30, 70], says: [{ f: 'dollar', t: 'It says here what he paid. He paid a dollar. It doesn\'t say if he got a receipt.' }, { f: 'house', t: 'It\'s in his wife\'s name. They usually are.' }] },
      usher: { label: 'stands at the door of his court', sex: 'm', age: [40, 74], says: [{ f: 'let', t: 'That\'s nine of them he\'s let go since Easter. I open the door for them. I know their hats.' }, { f: 'aunt', t: 'An aunt of his died. She\'d always been careful.', from: 'mouth' }] },
      maid: { label: 'used to clean for him', sex: 'f', age: [20, 60], says: [{ f: 'let', t: 'There\'d be a man in the hall with his hat on his knee, and there\'d be a man let go on the Friday. I noticed because of the hats.' }, { f: 'dollar', t: 'He told his wife that it was a dollar. She laughed, and then she stopped.' }] },
      club: { label: 'plays cards with him', sex: 'm', age: [40, 76], says: [{ f: 'aunt', t: 'It was an aunt. She\'d always been careful.', from: 'mouth' }, { f: 'girl', t: 'He wouldn\'t have taken it for himself. It\'s the air, up there. The doctor gave her until spring.' }] },
    },
    facts: {
      house: { head: 'JUDGE\'S NEW HOUSE ON THE HILL', ask: 'the house', n: 2, line: '{j}, who has sat on the bench for eleven years at a judge\'s pay, has moved into the house with the glass roof.' },
      dollar: { head: 'HE PAID A DOLLAR', ask: 'what he paid', n: 4, hits: 'v', line: 'The hall of records says that the house was sold to him for one dollar. It was sold by a friend of {v}.' },
      let: { head: 'NINE WALK FREE SINCE EASTER', ask: 'who he let go', n: 3, hits: 'v', line: 'Nine men who know {v} have stood in front of him since Easter. All nine went home.' },
      aunt: { head: 'JUDGE COMES INTO MONEY', ask: 'the aunt', n: 1, frames: 'j', line: 'The money was left to him by an aunt, who had always been careful.' },
      girl: { head: 'SICK GIRL IN THE GLASS ROOM', ask: 'his daughter', n: 2, hurts: 'j', line: 'He has a daughter with a bad chest, who isn\'t expected to see the summer. They have put her bed under the glass.' },
    },
    mouth: 'his clerk, on the telephone, twice', prize: { head: 'THERE WAS NEVER AN AUNT', line: 'His clerk has been ringing people up to tell them about an aunt. There isn\'t an aunt in the parish register, careful or not.' },
    side: 'I like to see a man comfortable. Is that a crime? You\'d have to ask a judge.', after: 'He resigned, because of his health. She lived until the August. There was a lot of glass, and somebody has bought it to grow tomatoes.',
  },
  milk: {
    label: 'Children are ill in the Wards', years: [1920, 1965], wire: 'That\'s nineteen of them now, at the children\'s hospital, all from the same nine streets. A nurse rang. She wouldn\'t say which nurse.',
    cast: {
      v: { label: 'owns the dairy', sex: 'm', age: [38, 72] },
      nurse: { label: 'is on the ward tonight', sex: 'f', age: [22, 58], says: [{ f: 'nine', t: 'I put pins in a map. It\'s all one milk round. I showed the doctor, and he took the pins out.' }, { f: 'knew', t: 'I thought it was the milk on Monday. I didn\'t say so. It\'s Thursday. I\'ve got a mother to keep.' }] },
      cart: { label: 'drives the milk cart', sex: 'm', age: [20, 60], says: [{ f: 'pump', t: 'It comes in thick, and it goes out thin. There\'s a pump in the yard. It isn\'t for the horse.' }, { f: 'nine', t: 'It\'s my round. I\'ve been past all of the houses. There\'s a ribbon on two of the doors.' }] },
      mum: { label: 'has got two of them in there', sex: 'f', age: [22, 44], says: [{ f: 'blue', t: 'It was blue. I held it up to the window. I thought that it was the window.' }, { f: 'cloth', t: 'I boil everything. They looked at me as if I didn\'t.' }] },
      doc: { label: 'is the doctor on the ward', age: [30, 68], says: [{ f: 'dirty', t: 'It\'s dirty bottles. Those people don\'t boil them.', from: 'mouth' }, { f: 'nine', t: 'Yes, nineteen. I wouldn\'t make anything of where they live.' }] },
      health: { label: 'works at the Board of Health', age: [28, 66], says: [{ f: 'dirty', t: 'We\'re saying dirty bottles. Those people don\'t boil them.', from: 'mouth' }, { f: 'tests', t: 'The last time that anybody tested it was two years ago. I\'m looking at the form. He\'s signed it for next year as well.' }] },
    },
    facts: {
      nine: { head: 'NINETEEN CHILDREN, ONE MILK ROUND', ask: 'the nine streets', n: 3, line: 'All nineteen of the children live on the same milk round.' },
      pump: { head: 'THERE\'S A PUMP IN THE YARD', ask: 'the pump', n: 4, hits: 'v', line: 'At {v}\'s dairy the milk is watered from a pump in the yard, forty feet from the stable.' },
      blue: { head: 'THE MILK WAS BLUE', ask: 'the colour of it', n: 2, line: 'One mother held it up to the window, and saw that it was blue.' },
      tests: { head: 'NOT TESTED FOR TWO YEARS', ask: 'the tests', n: 3, hits: 'v', line: 'It hasn\'t been tested for two years. The form has been signed for next year.' },
      dirty: { head: 'MOTHERS TO BLAME, SAYS BOARD', ask: 'the bottles', n: 3, frames: 'mum', line: 'The Board of Health blames dirty bottles, and mothers like {mum}, who don\'t boil them.' },
      cloth: { head: 'ONE MOTHER BOILS EVERYTHING', ask: 'whether she boils them', n: 1, line: 'The mother of two of them has boiled every bottle since they were born.' },
      knew: { head: 'NURSE KNEW ON MONDAY', ask: 'when they knew', n: 2, hurts: 'nurse', line: '{nurse}, a nurse on the ward, thought on Monday that it was the milk, and told nobody until Thursday.' },
    },
    mouth: 'somebody who plays golf with the Board', prize: { head: 'THE BOARD WAS TOLD WHAT TO SAY', line: 'The words "dirty bottles" were given to the Board of Health over the telephone, on Tuesday, by a friend of the dairy.' },
    side: 'I drink it myself.', after: 'They made him drink it, in court. Somebody had kept a bottle. He asked for a clean glass.',
  },
  payroll: {
    label: 'The payroll has gone', wire: 'It\'s the cannery payroll. It never got there. Neither did the man who was carrying it. There are six hundred people standing in a yard.',
    cast: {
      v: { label: 'owns the cannery', sex: 'm', age: [36, 70] },
      lady: { label: 'the paymaster rents a room from her', sex: 'f', age: [36, 74], says: [{ f: 'hat', t: 'He\'s left his good hat. You don\'t run away without your good hat.' }, { f: 'weeks', t: 'He\'s been borrowing. He borrowed from me. He came in with sweet tins, and he put it in them, for the girls.' }] },
      teller: { label: 'works at the bank window', age: [22, 62], says: [{ f: 'empty', t: 'He came in for it. I had to tell him that there wasn\'t any. He asked me to look again, and I did look again.' }, { f: 'weeks', t: 'There\'s been nothing in that account for five weeks. It goes in on Monday, and it\'s gone by Monday night.' }, { f: 'till', t: 'I gave him some, last week, out of the till. I\'m going to put it back. He was crying. I shouldn\'t have told you that.' }] },
      gate: { label: 'is on the gate at the cannery', sex: 'm', age: [30, 74], says: [{ f: 'blonde', t: 'He\'s gone off with a girl from the label room. They took the night train.', from: 'mouth' }, { f: 'boat', t: 'The boss has had his things sent on. Three trunks. They went down to the docks at lunch.' }] },
      label: { label: 'works in the label room', sex: 'f', age: [18, 40], says: [{ f: 'blonde', t: 'It\'s supposed to be me. I\'m here. I\'ve gone off on the night train, and I\'m here.', how: 'The foreman came round and told everybody. He didn\'t look to see if I was in the room.', from: 'mouth' }, { f: 'weeks', t: 'We\'ve been paid late since August. He\'s been bringing it round in sweet tins, out of his own pocket.' }] },
      port: { label: 'carries bags at the docks', sex: 'm', age: [20, 64], says: [{ f: 'boat', t: 'Three trunks, very heavy, for a warm country. He gave me a nickel.' }, { f: 'hat', t: 'There was a man on the end of the pier, this morning, with no hat. He gave me his watch to hold. I\'ve still got it.' }] },
    },
    facts: {
      empty: { head: 'THE BAG WAS EMPTY', ask: 'the money', n: 4, hits: 'v', line: 'There was never any payroll. The paymaster went to the bank for it on Friday, and the bank told him that there was nothing there.' },
      weeks: { head: 'NOTHING FOR FIVE WEEKS', ask: 'the account', n: 2, hits: 'v', line: 'The account has been empty for five weeks. The paymaster had been paying people out of his own pocket.' },
      boat: { head: 'OWNER\'S TRUNKS ON THE PIER', ask: 'the trunks', n: 3, hits: 'v', line: 'Three trunks belonging to {v} were put on a boat at lunch time. It sails in the morning.' },
      hat: { head: 'HE LEFT HIS HAT', ask: 'the hat', n: 2, line: 'The paymaster left his good hat at home. A man without a hat was on the end of the pier this morning, and gave somebody his watch to hold.' },
      blonde: { head: 'PAYMASTER GONE WITH LABEL GIRL', ask: 'the night train', n: 3, frames: 'label', line: 'The paymaster has gone off with {label}, a girl from the label room, on the night train, with the money.' },
      till: { head: 'CLERK TOOK IT FROM THE TILL', ask: 'the till', n: 2, hurts: 'teller', line: '{teller}, who works at the bank window, gave him some last week, out of the till.' },
    },
    mouth: 'the foreman, who\'d had it from the owner', prize: { head: 'THE GIRL WAS THERE ALL THE TIME', line: 'The girl whom he\'s supposed to have run away with was in the label room when the foreman came in to announce it.' },
    side: 'I trusted him like a brother. I haven\'t got a brother.', after: 'They stopped the boat. The money was in the second trunk, under some shirts. They never found the paymaster. His landlady has got the watch, and she winds it.',
  },
  ward: {
    label: 'They\'ve closed a ward', wire: 'There\'s an old woman in a bed on the pavement, outside the hospital. She\'s got a blanket. She says that it\'s a nice night.',
    cast: {
      v: { label: 'is chairman of the hospital', sex: 'm', age: [44, 76] },
      sis: { label: 'ran the ward', sex: 'f', age: [32, 66], says: [{ f: 'beds', t: 'They sold the beds. I got the patients out of them, and a man wrote a number on each one, in chalk.' }, { f: 'gave', t: 'I gave some of them something, at the end, so that it wouldn\'t hurt. I\'d do it again. I\'m tired, and I shouldn\'t have told you.' }] },
      old: { label: 'is on the pavement', sex: 'f', age: [66, 92], says: [{ f: 'beds', t: 'It\'s number fourteen, this one. It\'s chalked on the end. They\'re coming back for it.' }, { f: 'lift', t: 'He asked if I could walk, and I said no, and he said that was a pity.' }] },
      port: { label: 'pushes the trolleys', sex: 'm', age: [20, 66], says: [{ f: 'fever', t: 'It was fever. It had to be emptied by midnight.', from: 'mouth' }, { f: 'wing', t: 'They\'re putting in a carpet. I\'ve never pushed a trolley on a carpet. It\'s for people who pay.' }] },
      arch: { label: 'drew the plans', age: [28, 66], says: [{ f: 'wing', t: 'There are eleven rooms, and each of them has got a balcony. He wanted a place for the flowers.' }, { f: 'fund', t: 'I\'m being paid out of the Widows\' Fund. I thought that it was only a name.' }] },
      cab: { label: 'takes people home from there', sex: 'm', age: [24, 66], says: [{ f: 'fever', t: 'Fever, they said. It had to be emptied by midnight.', from: 'mouth' }, { f: 'lift', t: 'I took six of them. I asked where to, and he said, "Wherever they used to live."' }] },
    },
    facts: {
      beds: { head: 'THEY SOLD THE BEDS', ask: 'the beds', n: 3, hits: 'v', line: 'The beds in the charity ward were sold, with a number chalked on each, while there were people in them.' },
      lift: { head: 'SENT HOME AT MIDNIGHT', ask: 'where they went', n: 2, line: 'Those who could walk were sent home at midnight. Those who couldn\'t were put on the pavement.' },
      wing: { head: 'ELEVEN ROOMS WITH BALCONIES', ask: 'the new wing', n: 3, hits: 'v', line: 'There are going to be eleven private rooms there instead, with a carpet, and a place for the flowers.' },
      fund: { head: 'PAID FOR BY THE WIDOWS\' FUND', ask: 'who\'s paying', n: 4, hits: 'v', line: 'It is being paid for out of the Widows\' Fund, of which {v} is also the chairman.' },
      fever: { head: 'FEVER ON THE WARD', ask: 'the fever', n: 3, frames: 'old', line: 'The ward was emptied because of a fever, which may have been brought in by {old}.' },
      gave: { head: 'SISTER HELPED THEM DIE', ask: 'what she gave them', n: 4, hurts: 'sis', line: '{sis}, who ran the ward, says that she gave some of her patients something at the end.' },
    },
    mouth: 'the chairman\'s secretary, with a list', prize: { head: 'NOBODY HAD A FEVER', line: 'The chairman\'s secretary went round with a list, telling people that there was a fever. Nobody on the ward had a temperature.' },
    side: 'We\'ve all had to make sacrifices. I\'ve given up the Tuesday committee.', after: 'They had to open it again. They bought the same beds back, for more. Number fourteen has still got the chalk on it, because she won\'t let anybody wipe it off.',
  },
  boxer: {
    label: 'He went down in the third', years: [1920, 1999], wire: 'The champion went down in the third, and I was in the front row, and I\'ll tell you something. There wasn\'t any wind in it. I\'ve been hit harder by a door.',
    cast: {
      v: { label: 'had money on it', sex: 'm', age: [30, 70], mob: true },
      box: { label: 'went down in the third', sex: 'm', age: [21, 35], says: [{ f: 'eye', t: 'I can\'t see out of the left one. I haven\'t for a year. It\'s all I know how to do. Don\'t.' }, { f: 'third', t: 'I was told which round. They showed me a photograph of my mother\'s front door.' }] },
      cut: { label: 'was in his corner', sex: 'm', age: [40, 76], says: [{ f: 'third', t: 'There was nothing on the glove. I had my hand on his heart, and it was like a clock. You can\'t knock out a clock.' }, { f: 'eye', t: 'I hold up fingers for him, on the left. I tell him how many. We\'ve been doing it for a year.' }] },
      book: { label: 'takes bets', age: [28, 68], says: [{ f: 'odds', t: 'It all came in at five o\'clock, and it all said third. I\'ve never seen that much money be that sure.' }, { f: 'drunk', t: 'He was drunk. He\'d been at it since Tuesday.', from: 'mouth' }] },
      bar: { label: 'has the bar next door', age: [28, 70], says: [{ f: 'drunk', t: 'Drunk. Since Tuesday, they say.', from: 'mouth', how: 'A man in a good coat told me. I said that it was funny, because he hadn\'t been in here.' }, { f: 'coat', t: 'There was a man buying for everybody by nine. He bought for people who weren\'t here yet. The fight hadn\'t begun.' }] },
      ref: { label: 'was the referee', sex: 'm', age: [36, 70], says: [{ f: 'count', t: 'I counted slowly. I was giving him a chance. He looked up at me at six, and he shook his head.' }, { f: 'odds', t: 'My own brother had it in the third. I asked him how, and he put his finger on his lips.' }] },
    },
    facts: {
      third: { head: 'HE WAS TOLD WHICH ROUND', ask: 'the third round', n: 4, hits: 'v', line: 'He was told to go down in the third. They showed him a photograph of his mother\'s front door.' },
      odds: { head: 'THE MONEY KNEW AT FIVE O\'CLOCK', ask: 'the betting', n: 3, hits: 'v', line: 'By five o\'clock all of the money in the city was on the third round. Most of it had come from people who know {v}.' },
      count: { head: 'HE SHOOK HIS HEAD AT SIX', ask: 'the count', n: 2, line: 'The referee says that he counted slowly, and that at six the champion looked up and shook his head.' },
      coat: { head: 'DRINKS BOUGHT BEFORE THE BELL', ask: 'the man in the coat', n: 2, line: 'In the bar next door a man was buying drinks to celebrate before the fight had begun.' },
      drunk: { head: 'CHAMPION WAS DRUNK', ask: 'the drinking', n: 3, frames: 'box', line: '{box} was drunk. He\'d been drinking since Tuesday.' },
      eye: { head: 'CHAMPION IS HALF BLIND', ask: 'his eye', n: 3, hurts: 'box', line: '{box} can\'t see out of his left eye. He hasn\'t been able to for a year.' },
    },
    mouth: 'a man in a good coat, who was buying', prize: { head: 'THE MAN WHO SAID HE WAS DRUNK', line: 'The man who told everybody that the champion had been drinking since Tuesday had put four hundred dollars on the third round.' },
    side: 'I love the sport. I cried. You can put that I cried.', after: 'They gave him his belt back, in an office. He hung it on the back of the kitchen door. He sees it when he comes in from the right.',
  },
  roof: {
    label: 'The roof has come in at a school', wire: 'It was at half past four, so there was nobody in there. There are forty little chairs under it. I counted them. Get somebody down here.',
    cast: {
      v: { label: 'passed it as safe', sex: 'm', age: [34, 68] },
      miss: { label: 'teaches in that room', age: [22, 62], says: [{ f: 'bucket', t: 'We\'ve had a bucket there since October. The children take turns to empty it. They think that it\'s a prize.' }, { f: 'letters', t: 'I wrote to them. I\'ve got copies. There are fourteen, and I got more polite each time.' }] },
      care: { label: 'looks after the building', sex: 'm', age: [40, 76], says: [{ f: 'never', t: 'He never went up. I had the ladder out for him. He signed it on the bonnet of his car.' }, { f: 'read', t: 'They sent me a paper about the roof. I didn\'t say anything about it. I can\'t read. Nobody there knows that.' }] },
      boy: { label: 'was playing outside', sex: 'm', age: [16, 22], says: [{ f: 'boys', t: 'It wasn\'t us. They\'re saying that there were boys on the roof. We were on the wall.', from: 'mouth' }, { f: 'noise', t: 'It made a noise first, like somebody sitting down. Then it sat down.' }] },
      shop: { label: 'has the sweet shop opposite', age: [30, 80], says: [{ f: 'boys', t: 'There were boys on the roof. There always are.', from: 'mouth' }, { f: 'never', t: 'He bought a paper from me, and signed something on his car, and drove off. I thought, that\'s a quick look at a roof.' }] },
      board: { label: 'does the letters for the school board', age: [24, 64], says: [{ f: 'letters', t: 'I\'ve got them in a drawer. There are fourteen. We\'ve been told to say that there was one.' }, { f: 'boys', t: 'The line is that there were boys on the roof.', from: 'mouth' }] },
    },
    facts: {
      never: { head: 'HE NEVER WENT UP', ask: 'the inspection', n: 4, hits: 'v', line: '{v} passed the roof as safe in the summer. He signed for it on the bonnet of his car, and never went up.' },
      letters: { head: 'FOURTEEN LETTERS IN A DRAWER', ask: 'the letters', n: 3, line: 'The teacher wrote to the school board fourteen times. The letters are in a drawer.' },
      bucket: { head: 'A BUCKET SINCE OCTOBER', ask: 'the bucket', n: 2, line: 'There has been a bucket under it since October. The children took turns to empty it, as a prize.' },
      noise: { head: 'HALF AN HOUR EARLIER', ask: 'the noise', n: 2, line: 'It made a noise like somebody sitting down. Half an hour earlier there were forty children under it.' },
      boys: { head: 'BOYS WERE ON THE ROOF', ask: 'the boys', n: 2, frames: 'boy', line: 'The board says that there were boys on the roof. One of them was {boy}.' },
      read: { head: 'CARETAKER CAN\'T READ', ask: 'the paper that they sent', n: 2, hurts: 'care', line: '{care}, the caretaker, was sent a warning about the roof. He told nobody, because he can\'t read.' },
    },
    mouth: 'the board, on a piece of paper', prize: { head: 'THE BOARD\'S LITTLE PIECE OF PAPER', line: 'The school board had a piece of paper sent round, with a sentence on it about boys. It was typed before anybody had asked a boy.' },
    side: 'I looked at it. I looked at it from where I was.', after: 'The new one has got a brass plate on it, with the names of the board. Somebody has scratched a bucket under them.',
  },
  shelf: {
    label: 'There\'s a shelf empty at the police station', wire: 'I can\'t say who this is. There was something on a shelf in the basement of the Fifth, and it\'s not there now, and it took four men to carry it in.',
    cast: {
      v: { label: 'has the key to the basement', sex: 'm', age: [26, 66], roles: ['captain', 'detective', 'patrolman'] },
      desk: { label: 'is on the desk at the Fifth', sex: 'm', age: [22, 64], roles: ['patrolman'], says: [{ f: 'gone', t: 'I went down for the lost umbrellas. The whole shelf\'s gone. They\'ve taken the shelf.' }, { f: 'mop', t: 'It\'ll be the cleaner. She\'s got a brother inside.', from: 'mouth' }] },
      mop: { label: 'cleans there', sex: 'f', age: [28, 68], says: [{ f: 'van', t: 'It was a laundry van. We don\'t have a laundry. I do it, in the sink.' }, { f: 'kid', t: 'My brother\'s inside, for bread. I told them that I hadn\'t got a brother, to get the job.' }] },
      van: { label: 'was asked to lend a van', sex: 'm', age: [24, 66], says: [{ f: 'van', t: 'He borrowed it on Sunday. He brought it back washed. Nobody\'s ever brought it back washed.' }, { f: 'keyed', t: 'It was him. He had his policeman\'s trousers on, with a fisherman\'s jersey.' }] },
      law: { label: 'was going to use it in court', age: [30, 68], says: [{ f: 'case', t: 'It was the whole case. I\'ve got six men in the dock on Monday, and I\'ve got a photograph of a shelf.' }, { f: 'mop', t: 'I\'ve been told that it\'s the cleaner. She\'s got a brother inside.', from: 'mouth' }] },
      nite: { label: 'sleeps in the doorway opposite', age: [30, 80], says: [{ f: 'keyed', t: 'He unlocked it, and he held the door for them, like at a wedding. He\'s always been good to me, that one. He gives me his sandwiches.' }, { f: 'van', t: 'Four of them, and a van with a swan on it.' }] },
    },
    facts: {
      gone: { head: 'EVIDENCE GONE FROM THE FIFTH', ask: 'the shelf', n: 3, line: 'Everything that was on one shelf in the basement of the Fifth has gone. So has the shelf.' },
      keyed: { head: 'HE HELD THE DOOR FOR THEM', ask: 'the key', n: 4, hits: 'v', line: '{v}, who has the key, opened the door on Sunday night, and held it.' },
      van: { head: 'A VAN WITH A SWAN ON IT', ask: 'the van', n: 2, line: 'It was taken away in a laundry van with a swan on it. The Fifth hasn\'t got a laundry.' },
      case: { head: 'SIX MEN WILL WALK ON MONDAY', ask: 'the case', n: 3, line: 'It was the whole of the case against six men. They are in the dock on Monday.' },
      mop: { head: 'CLEANER SUSPECTED', ask: 'the cleaner', n: 3, frames: 'mop', line: 'The police suspect {mop}, who cleans there, and who has a brother in prison.' },
      kid: { head: 'CLEANER LIED TO GET JOB', ask: 'her brother', n: 1, hurts: 'mop', line: '{mop}, who cleans there, told the police that she hadn\'t got a brother. She has. He\'s in prison.' },
    },
    mouth: 'whoever has got the key', prize: { head: 'THE MAN WITH THE KEY HAD A NAME READY', line: 'The man with the key was telling people that it was the cleaner on Sunday afternoon. It didn\'t go until Sunday night.' },
    side: 'I\'ve been down there with a torch. I\'m as upset as you are.', after: 'The six of them walked. So did he, a year later, and he sells boats. She\'s still there. They gave her a key.',
  },
  ferry: {
    label: 'The ferry has hit something', wire: 'The late ferry hasn\'t come in. There are people on the pier with lamps. Somebody said that they could hear singing, and then that they couldn\'t.',
    cast: {
      v: { label: 'owns the line', sex: 'm', age: [38, 74] },
      mate: { label: 'was at the wheel', sex: 'm', age: [18, 30], says: [{ f: 'alone', t: 'I was up there by myself. I\'d only ever steered it in the daytime. He said that it was the same, but dark.' }, { f: 'lamp', t: 'There isn\'t a lamp on that rock. There\'s a post, where the lamp goes.' }] },
      saved: { label: 'was pulled out', age: [20, 66], says: [{ f: 'cork', t: 'I put it on, and it went down faster than I did. It was full of sawdust.' }, { f: 'who', t: 'I wasn\'t alone. Put that I was alone. He\'s got a family, and they think that he\'s in Boston.' }] },
      keep: { label: 'looks after the lamps', sex: 'm', age: [40, 78], says: [{ f: 'lamp', t: 'They stopped the money for that one in April. I lit it myself until I ran out of oil.' }, { f: 'rum', t: 'He\'d had a drink. The boy had had a drink.', from: 'mouth' }] },
      tick: { label: 'sells the tickets', age: [20, 64], says: [{ f: 'full', t: 'I sold three hundred and ten. It\'s meant to be two hundred. He comes down and tells me to keep selling.' }, { f: 'rum', t: 'It was the boy. The boy had had a drink.', from: 'mouth' }] },
      sew: { label: 'sewed the life jackets', sex: 'f', age: [24, 68], says: [{ f: 'cork', t: 'He told us to use sawdust. It weighs the same, when it\'s dry.' }, { f: 'full', t: 'We made two hundred. He said that nobody would count.' }] },
    },
    facts: {
      cork: { head: 'LIFE JACKETS FULL OF SAWDUST', ask: 'the life jackets', n: 4, hits: 'v', line: 'The life jackets had been filled with sawdust. It weighs the same as cork when it\'s dry.' },
      full: { head: 'THREE HUNDRED ON A BOAT FOR TWO', ask: 'how many were on it', n: 3, hits: 'v', line: 'There were three hundred and ten people on a boat that is allowed two hundred.' },
      lamp: { head: 'NO LAMP ON THE ROCK', ask: 'the lamp', n: 2, line: 'There has been no lamp on the rock since April.' },
      alone: { head: 'AT THE WHEEL FOR THE FIRST NIGHT', ask: 'who was steering', n: 2, line: 'The boy at the wheel had never steered it in the dark.' },
      rum: { head: 'DRINK BLAMED FOR FERRY', ask: 'the drink', n: 3, frames: 'mate', line: '{mate}, who was at the wheel, had been drinking.' },
      who: { head: 'COUPLE FOUND CLINGING TO A DOOR', ask: 'who they were with', n: 2, hurts: 'saved', line: '{saved} was found holding on to a door with somebody whose family thinks that he\'s in Boston.' },
    },
    mouth: 'the line\'s own lawyer, in a boat', prize: { head: 'A LAWYER IN THE FIRST BOAT', line: 'There was a lawyer in the first boat that went out. Before he\'d asked if anybody was hurt, he\'d told two of them that the boy had been drinking.' },
    side: 'I\'d rather have been on it myself. I said so to my wife, at dinner.', after: 'They were all counted, in the end, and there were three hundred and four. There are six who nobody has ever asked about.',
  },
  killing: {
    label: 'Somebody has been shot', weight: 2.4, wire: '{dead}. You\'ll have heard the name. They\'ve put a tablecloth over him. The police are standing with their backs to it, and nobody saw anything, and there were about thirty people there.',
    cast: {
      v: { label: 'the one that nobody will name', off: true }, dead: { label: 'is dead', off: true },
      win: { label: 'lives over the place', age: [30, 82], says: [{ f: 'saw', t: 'I know him. I\'ve known him since he was that high. It was {v}. If you put my name I\'ll say that I\'m blind.' }, { f: 'car', t: 'It was parked there for an hour, with the engine going. In this heat.' }] },
      bar: { label: 'was serving', age: [22, 66], says: [{ f: 'rob', t: 'It was a robbery. He\'d just been paid.', from: 'mouth' }, { f: 'chair', t: 'He always sat facing the door. Somebody had moved the chair. I didn\'t move it.' }] },
      cop: { label: 'was the first policeman there', sex: 'm', age: [21, 60], roles: ['patrolman'], says: [{ f: 'rob', t: 'Robbery. He\'d just been paid.', from: 'mouth' }, { f: 'wallet', t: 'It\'s all still in his wallet. I counted it. I\'d put it back before I thought about it.' }] },
      kid: { label: 'was selling papers outside', age: [16, 26], says: [{ f: 'car', t: 'It\'s one of ours that he was reading. He had it upside down.' }, { f: 'saw', t: 'He bought one from me after. He gave me a dollar, and he had a look at me. It was {v}.' }] },
      doc: { label: 'came down with a bag', age: [32, 70], says: [{ f: 'wallet', t: 'He\'d still got his ring, his watch and his money. They\'d taken nothing except the obvious.' }, { f: 'talk', t: 'He\'d been to see somebody, down town. He told me. He was tired of it. If you print that, his boys won\'t be able to walk down the street.' }] },
    },
    facts: {
      saw: { head: 'THIRTY PEOPLE SAW HIM', ask: 'who did it', n: 4, hits: 'v', line: 'There were thirty people there, and none of them will say who it was. Two of them have said it to this newspaper. It was {v}.' },
      car: { head: 'A CAR WITH ITS ENGINE GOING', ask: 'the car', n: 2, line: 'A car had been outside for an hour, with its engine going, and a man in it was reading a newspaper upside down.' },
      chair: { head: 'SOMEBODY HAD MOVED THE CHAIR', ask: 'the chair', n: 2, line: '{dead} always sat facing the door. Somebody had moved the chair.' },
      wallet: { head: 'NOTHING WAS TAKEN', ask: 'the wallet', n: 3, line: 'He still had his ring, his watch and his money.' },
      rob: { head: 'KILLED FOR HIS WAGES', ask: 'the robbery', n: 2, line: 'It was a robbery. {dead} had just been paid.' },
      talk: { head: 'DEAD MAN WAS TALKING', ask: 'why', n: 3, hurts: 'dead', line: '{dead} had been going to see somebody down town. He was tired of it.' },
    },
    mouth: 'a man at the back, who paid for everybody', prize: { head: 'HE PAID FOR EVERYBODY', line: 'A man at the back paid for everybody\'s dinner, and told them, one table at a time, that it was a robbery.' },
    side: '', after: 'Nobody was ever charged with it. People still read out what you wrote, though, when they\'ve had a drink, and they lower their voices for the name.',
  },
};
/** What somebody says when they don't know anything about it. */
export const DRY = ['I couldn\'t tell you anything about that. I\'d have to make it up.', 'I don\'t know. Ask somebody who was closer.', 'You\'ve asked the wrong one. I only know what I\'ve told you.', 'That\'s the first I\'ve heard of it.'];
export const DONE = ['I\'ve told you all of it. I\'m going to bed.', 'There isn\'t any more. I wish there was.', 'That\'s everything that I\'ve got, and I\'ve got to be up at five.'];
export const SAW = ['"I was standing there," {he} said.', '"How do I know? I\'ve got eyes."', '"I was as close to it as I am to this telephone."', '{He} was quiet for a second. "I saw it," {he} said. "I\'d rather not have."'];
export const TOLD = ['"Well, I was told. It was {from}. He was very nice about it."', '{He} had to think. "It was {from}," {he} said. "He\'d learned it off by heart."', '"{From}. He said that I\'d be asked."'];
export const HEARD = ['"{from} told me."', '"I had it from {from}, on the stairs."'];
