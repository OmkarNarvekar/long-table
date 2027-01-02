// More of: coat. Wool, fur, leather, nylon, and a few that had another life first.
import { row, type ThingDef } from '../row';
const coat = row('coat'), m = { sex: 'm' as const }, f = { sex: 'f' as const };
export const COATS: ThingDef[] = [
  // ---- wool, for going about in
  coat('ctchester', 'herringbone coat with a velvet collar', 110, 7, 'The velvet is for brushing dandruff off. Nobody in the shop would say so until you asked.', { quals: ['warm', 'fine'] }),
  coat('ctulster', 'travelling coat with a cape sewn on', 46, 5, 'It has a belt, a cape and eleven pockets. There\'s a sandwich in one of them, and you\'ve looked.', { to: 1938, quals: ['warm', 'roomy'] }),
  coat('ctinver', 'tartan coat that\'s all cape', 52, 6, 'It has no sleeves, so nobody can see what your hands are doing. The tartan belongs to a family in Nova Scotia, and they\'ve written.', { to: 1936, quals: ['warm', 'known', 'hidden'] }),
  coat('ctcovert', 'short fawn coat with four rows of stitching', 78, 6, 'You wear it to the races. It has a pocket for the winnings, and the lining of that one is like new.', { quals: ['fine'] }),
  coat('ctpolo', 'white coat with pearl buttons', 165, 9, 'It was for keeping polo players warm between horses. You\'ve never met a horse that you liked.', { from: 1924, to: 1959, quals: ['warm', 'fine', 'known'] }),
  coat('ctduster', 'linen coat for motoring', 9, 2, 'It was made for keeping the road off you, back when the road came with you. It comes down to your shoes.', { to: 1932, quals: ['plain'] }),
  coat('ctfrock', 'black frock coat', 20, 4, 'The last three people seen in one were an undertaker, a judge and a man playing a judge.', { ...m, to: 1934, quals: ['known'] }),
  coat('ctloden', 'green coat from the mountains', 38, 3, 'The rain runs off it. Nobody can hear you in it either, and the deer used to complain.', { from: 1927, quals: ['warm', 'quiet'] }),
  coat('ctvicuna', 'vicuna overcoat', 2400, 16, 'It comes off an animal that lives on top of a mountain and can only be caught every other year. It took twenty-six of them, and you left the bill in the sleeve.', { from: 1932, quals: ['warm', 'fine', 'rises'] }),
  coat('ctswing', 'tangerine coat that swings', 54, 6, 'There are five yards of cloth in the back of it. When you turn round it gets there after you.', { ...f, from: 1947, to: 1963, quals: ['warm', 'known'] }),
  coat('ctmod', 'short white coat with four black buttons', 45, 6, 'The buttons are as big as saucers. You left it on a chair, and somebody put a cup on it.', { ...f, from: 1963, to: 1972, quals: ['known'] }),
  coat('ctshort', 'short black coat with a red silk square', 64, 5, 'The square is sewn in, and there\'s only an inch of it. Everybody on the terraces knows that, because they\'ve all got one.', { ...m, from: 1968, to: 1989, quals: ['warm'] }),

  // ---- rain
  coat('ctoilskin', 'yellow oilskin', 6, 1, 'It\'s off a fishing boat, and it still smells like the whole crew. You always get a seat.', { quals: ['known'] }),
  coat('ctclear', 'raincoat you can see through', 4, 3, 'Everybody can see what you\'ve got on under it. In the rain it sounds like a small roof.', { from: 1953, to: 1974, quals: ['known'] }),
  coat('ctvinyl', 'shiny red raincoat', 32, 6, 'You wipe it with a cloth, like a kitchen. Traffic stops, and some of it is police.', { ...f, from: 1964, to: 1975, quals: ['known'] }),
  coat('ctlined', 'plain raincoat with mink on the inside', 1450, 9, 'From across the street it\'s a raincoat. You know, and the cloakroom knows, and the cloakroom has told everybody.', { from: 1957, quals: ['warm', 'fine', 'plain'] }),

  // ---- the services
  coat('ctbridge', 'naval captain\'s coat with gold on the shoulders', 72, 8, 'There\'s a name inked in the neck. On the ferry they asked if you\'d like to have a go.', { quals: ['warm', 'known'] }),
  coat('ctguards', 'Russian guardsman\'s greatcoat', 130, 9, 'He sold it to a pawnbroker in Constantinople in 1920, and kept one of the buttons. Nobody has ever matched it.', { to: 1965, quals: ['warm', 'known', 'rises'] }),
  coat('ctbuffalo', 'mounted policeman\'s buffalo coat', 58, 6, 'They come up at auction, when the horses do. It still has the badge on, and people slow down.', { to: 1948, quals: ['warm', 'known'] }),
  coat('ctfield', 'Army jacket with KOVAC on it', 7, 1, 'You aren\'t Kovac. Twice now a man has bought you a drink because of something that Kovac did.', { from: 1966, quals: ['plain'] }),

  // ---- leather, and the other skins
  coat('ctbomber', 'bomber crew\'s jacket', 48, 5, 'It has been over Germany thirty-one times. There\'s a mark inside for each of them, and a phone number.', { from: 1945, quals: ['warm', 'known', 'rises'] }),
  coat('ctbiker', 'black jacket with eleven zips', 42, 5, 'You know what nine of them are for.', { from: 1948, quals: ['known'] }),
  coat('ctblazer', 'butterscotch leather blazer', 88, 6, 'It squeaks on a bar stool. You\'ve learned to sit down in the middle of somebody else\'s sentence.', { ...m, from: 1970, to: 1986, quals: ['known'] }),
  coat('ctsuede', 'suede jacket with a fringe', 46, 5, 'The fringe gets into the soup first. It was made for sitting round a fire, by a firm on Ninth Street.', { from: 1965, to: 1980, quals: ['known'] }),
  coat('ctafghan', 'embroidered goatskin coat', 34, 5, 'There are roses on the front, and the goat is still in it somewhere. You found that out on a wet day.', { from: 1966, to: 1979, quals: ['warm', 'known'] }),
  coat('ctpurple', 'purple coat with white fur down the front', 260, 11, 'You ordered it over the telephone, and you said plum. The tailor says he has only ever made two, and the other customer isn\'t around to ask.', { ...m, from: 1970, to: 1982, quals: ['warm', 'known'] }),
  coat('ctfloor', 'black leather coat to the floor', 520, 10, 'It weighs sixteen pounds. On an escalator you have to hold it up with both hands, like a bride.', { from: 1997, quals: ['known'] }),

  // ---- the cold room
  coat('ctpair', 'pair of silver foxes with their faces on', 185, 9, 'There\'s one for each shoulder. They were from different farms, and you\'ve turned them so that they don\'t have to talk.', { ...f, to: 1961, quals: ['warm', 'fine', 'known'] }),
  coat('ctastra', 'black astrakhan with a grey collar', 360, 12, 'It was made in 1911 for a tenor. He said that it was the coat they clapped.', { to: 1978, quals: ['warm', 'fine', 'known'] }),
  coat('ctfox', 'red fox jacket', 290, 11, 'You\'re twice as wide in it. Dogs on the other side of the street sit down.', { ...f, from: 1930, to: 1994, quals: ['warm', 'fine', 'known'] }),
  coat('ctleopard', 'leopard coat that was printed on rabbits', 68, 7, 'It took forty rabbits, and for one winter they were all leopards.', { ...f, from: 1952, quals: ['warm', 'known'] }),
  coat('ctchin', 'chinchilla wrap', 2900, 19, 'They had to shut the shop to show you. It weighs the same as a newspaper, and it\'s insured by a firm that does ships.', { ...f, from: 1925, quals: ['warm', 'fine', 'known'] }),
  coat('cterm', 'ermine wrap with the tails on', 2200, 18, 'Every black spot is the end of somebody. It was ordered for a coronation, and there wasn\'t one.', { ...f, to: 1968, quals: ['warm', 'fine', 'known', 'rises'] }),
  coat('ctsable', 'sable that came out of Russia in a piano', 5200, 22, 'There were two of them, and the piano. The piano is in a school in New Jersey, and it has never been in tune. The other coat is at the bottom of the Baltic.', { quals: ['warm', 'fine', 'known', 'rises'] }),
  coat('ctfake', 'bright pink fur', 55, 7, 'It was made in a factory, out of oil. It sheds all the same, and the cat won\'t come into the room.', { from: 1994, quals: ['warm', 'known'] }),

  // ---- short ones, and sporting ones
  coat('ctvarsity', 'college jacket with a letter on it', 18, 3, 'You had to play four seasons for it, or give a fellow eighteen dollars.', { from: 1931, quals: ['known'] }),
  coat('cthunt', 'scarlet hunting coat', 92, 7, 'It\'s red. Everybody who has one calls it pink, and that\'s how they know who hasn\'t.', { quals: ['fine', 'known'] }),
  coat('ctcardigan', 'heavy cardigan with deer on it', 16, 2, 'The deer go all the way round and meet at the buttons. They don\'t line up, and there\'s one in two halves.', { from: 1948, quals: ['warm', 'known'] }),
  coat('ctsatin', 'sailor\'s satin jacket with two dragons', 26, 5, 'He had it sewn in Yokosuka, in four days, for a carton of cigarettes. It says something under the collar, and nobody will tell you what.', { from: 1947, quals: ['known', 'rises'] }),
  coat('ctdenim', 'denim jacket', 6, 1, 'It was stiff for a year. Now it has your elbows in it, even when you\'re out.', { from: 1950, quals: ['plain'] }),
  coat('ctgolf', 'pale blue jacket for golf', 19, 2, 'It has two little clubs on the chest. Nobody who wears one on your street has ever been asked what he goes round in.', { from: 1956, to: 1999, quals: ['plain'] }),
  coat('ctnylon', 'green nylon jacket with an orange lining', 24, 2, 'You turn it inside out if you crash, and then they can find you. You can also turn it inside out round a corner, and then they can\'t.', { from: 1962, quals: ['warm', 'masks'] }),
  coat('ctparka', 'parka with fur round the hood', 32, 3, 'With the hood up you can see one person at a time. Nobody can see who\'s in there.', { from: 1954, quals: ['warm', 'masks', 'plain'] }),
  coat('ctvest', 'padded coat with no arms', 48, 2, 'Your middle is in the Alps. Your arms are still in New Harrow.', { from: 1980, quals: ['warm', 'plain'] }),
  coat('ctpuffer', 'silver padded jacket', 130, 6, 'You can\'t put your arms down. In a doorway you have to be let out of it a bit.', { from: 1992, quals: ['warm', 'known'] }),
  coat('ctarctic', 'orange coat made for the South Pole', 480, 8, 'It\'s good down to seventy below. You wear it to the corner for milk, and you have to lie down afterwards.', { from: 1986, quals: ['warm', 'known'] }),
  coat('cthivis', 'bright yellow waistcoat with silver bands', 4, 0, 'You can walk into any building in the city in it. You\'ve come out of one with the photocopier, and somebody held the door.', { from: 1994, quals: ['plain', 'opens'] }),

  // ---- round the shoulders
  coat('ctshawl', 'black crocheted shawl', 3, 1, 'It has sat on a great many kitchen chairs and heard all of it.', { ...f, to: 1972, quals: ['warm', 'plain'] }),
  coat('ctpiano', 'silk shawl with roses, off a piano', 62, 7, 'It came from Canton, by way of Seville, and it was on a piano on Mercer Street. The piano has a ring on it now, from a glass.', { ...f, to: 1940, quals: ['fine', 'known'] }),
  coat('ctponcho', 'striped wool poncho', 9, 3, 'You made the hole for your head bigger, and then it rained, and now it\'s a blanket with you in the middle.', { from: 1963, to: 1984, quals: ['warm', 'known'] }),

  // ---- evenings, and things that had another life
  coat('ctopera', 'emerald velvet coat lined with gold', 240, 12, 'There\'s one button, in the shape of a flower. It holds up the whole business, and the woman who sewed it on asked you not to laugh in it.', { ...f, to: 1941, quals: ['fine', 'known'] }),
  coat('ctkimono', 'blue silk kimono with cranes', 88, 8, 'You shut it left over right. The other way is for the dead, and you did it the other way for a month.', { quals: ['fine', 'known'] }),
  coat('ctfeather', 'cape of pink ostrich feathers', 210, 10, 'You can\'t eat in it, or go near a candle, or stand by a fan. You went to a dinner with candles and a fan.', { ...f, from: 1928, to: 1979, quals: ['fine', 'known'] }),
  coat('ctsequin', 'jacket covered in gold sequins', 145, 9, 'The singer who had it before you sweated through four linings. When you turn, there are little lights on the ceiling.', { from: 1957, quals: ['known'] }),
  coat('ctrobe', 'boxing robe with KID MALLOY on it', 240, 8, 'He wore it into the ring nineteen times, and was carried out in it six. It\'s been washed. You can see where.', { from: 1934, quals: ['warm', 'known', 'rises'] }),
  coat('ctmatador', 'bullfighter\'s jacket', 560, 13, 'It weighs nine pounds, and most of that is gold. There\'s a darn under the left arm, very neat, about the size of a horn.', { from: 1922, quals: ['fine', 'known', 'rises'] }),
  coat('ctcope', 'bishop\'s cope, with jewels in the clasp', 1700, 17, 'It was in a cathedral sale, next to the lawnmower. It has been blessed, and nobody can tell you how to get that out.', { quals: ['fine', 'known', 'rises'] }),
];
