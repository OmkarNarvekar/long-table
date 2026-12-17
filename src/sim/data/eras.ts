// The century, in eight eras. Each changes the rules the whole city plays by, opens with a short chapter, and asks
// every outfit (the player's too) how it means to meet the new times. Some answers are right for some outfits and
// ruinous for others; a few are the answer an old man gives, and the families that give them tend not to last.
import type { EraKey, OutfitKind, Person, RacketKind, World, Outfit } from '../types';
export type { EraKey };

/** Multipliers on how the city works. 1 changes nothing. flip and legit are added, not multiplied. */
export interface EraMods {
  racket?: Partial<Record<RacketKind, number>>;
  all?: number;        // every racket's income
  heat?: number;       // attention the rackets draw
  fed?: number;        // the federal government's appetite for a case
  tax?: number;        // the tax man's
  flip?: number;       // added to how easily a man can be turned
  recruit?: number;    // how many boys come off the corners
  war?: number;        // how quickly grievances become wars
  seatCost?: number;   // what an envelope costs
  legit?: number;      // added to the weight a boss gives honest business
  draft?: number;      // how many young men the draft takes (the war only)
  commission?: number; // how much the Commission's word counts
}

export interface FitCtx {
  w: World; o: Outfit; boss: Person; year: number;
  share: (...k: RacketKind[]) => number;   // the share of the outfit's take from these rackets, 0 to 1
  piers: number;                            // piers and union halls it holds
  old: boolean;                             // an old man, or an old-school one
  t: (trait: string) => boolean;
  kind: OutfitKind;
  men: number;
  money: number;                            // cash and clean together
}

export interface StanceDef extends EraMods {
  key: string;
  label: string;       // the choice, in the words a boss would use at the table
  short: string;       // for the ledger: "the unions and the docks"
  hint: string;        // what it does, plainly
  news: string;        // what the street says: "{o} went into the unions." ({o} is the outfit's name)
  misread?: boolean;   // the old man's answer: tempting, and usually wrong
  stills?: boolean;    // keeps bootlegging alive for a few years after Repeal
  island?: boolean;    // takes a stake in the casino island
  narcotics?: boolean; // the boss allows the trade
  exempt?: boolean;    // pays to keep the young men out of uniform
  fit: (f: FitCtx) => number;
}

export interface EraDef extends EraMods {
  key: EraKey;
  name: string;
  from: number; to: number;
  start: [number, number];   // year and month (0-11) the era turns
  line: string;              // one sentence for the header
  changes: string[];         // what is different now
  head: string;              // the chapter's headline
  chapter: string;           // the chapter itself, as the newspapers and the long tables saw it
  ask: string;               // what the men at the table want to know
  stances: StanceDef[];
}

export const ERAS: EraDef[] = [
  {
    key: 'dry', name: 'The Dry Years', from: 1920, to: 1933, start: [1920, 0],
    line: 'The city has gone dry, and every long table in the five boroughs is doing the same arithmetic.',
    changes: [
      'Bootlegging is the founding fortune: whisky off the ships, gin out of the bathtubs.',
      'The old-country bosses and the young Americans want different things from the same city.',
      'The Bureau in Washington is not interested yet. A precinct can be bought by the week.',
    ],
    head: 'The city goes dry',
    chapter: 'In sixteen days the Eighteenth Amendment takes hold and New Harrow goes dry. Nobody at any long table in the five boroughs believes the drinking will stop. A priest in Mulberry Wards says it is a sin. His brother-in-law has already ordered forty cases. Every one of them is doing the same arithmetic.',
    ask: 'The men want to know where the family stands when the bars close, and who is going to pay for the funerals.',
    fed: 0.6, tax: 0.8, war: 1.15, recruit: 1.1,
    stances: [
      {
        key: 'rumrow', label: '"Rum Row. We bring it in off the ships ourselves."', short: 'Rum Row',
        hint: 'Bootlegging and hijacking pay much more, best with piers of your own. The heat is louder.',
        news: '{o} sent boats out to Rum Row, and a cousin on every one of them with a flask and a rosary.',
        racket: { bootlegging: 1.35, hijacking: 1.2 }, heat: 1.15,
        fit: (f) => f.piers * 0.35 + f.share('bootlegging', 'hijacking') * 2 + (f.t('modern') ? 0.6 : 0) + (f.t('greedy') ? 0.4 : 0) - (f.old ? 0.4 : 0),
      },
      {
        key: 'speakeasy', label: '"Speakeasies and card rooms. Let other men take the risk on the water."', short: 'the speakeasies',
        hint: 'Gambling, the sports book and protection pay more, and bootlegging a little more. Steadier money.',
        news: '{o} opened speakeasies behind half the florists in its neighbourhoods. Funeral wreaths have never been so well attended.',
        racket: { gambling: 1.3, bookmaking: 1.2, protection: 1.15, bootlegging: 1.1 },
        fit: (f) => (f.kind === 'syndicate' ? 0.8 : 0) + f.share('gambling', 'bookmaking') * 1.5 + (f.t('patient') ? 0.4 : 0) + 0.3,
      },
      {
        key: 'oldways', label: '"The old ways. The lottery, the loan and the envelope."', short: 'the old ways', misread: true,
        hint: 'The numbers, loans and protection pay more; bootlegging pays less. Quieter, and the old men approve. The young ones watch other families get rich.',
        news: '{o} kept to the numbers and the envelope, and let the liquor go to younger men. The old man called it dirty, and counted his nickels.',
        racket: { numbers: 1.3, loansharking: 1.3, protection: 1.15, bootlegging: 0.7 }, heat: 0.85,
        fit: (f) => (f.old ? 1.4 : 0) + (f.t('oldschool') ? 0.8 : 0) + (f.t('devout') ? 0.3 : 0),
      },
    ],
  },
  {
    key: 'hard', name: 'Hard Times', from: 1933, to: 1941, start: [1933, 11],
    line: 'Repeal has taken the main racket. The tax man is the most dangerous man in the city, and the money has gone to the unions.',
    changes: [
      'Bootlegging is over. Every place that ran it must run something else.',
      'Tax cases are the government\'s best weapon. A stash that is not washed is evidence.',
      'The unions and the docks are rising, and so are card rooms, slot machines and the wire.',
      'Men are desperate for work. Recruits are easy to find.',
    ],
    head: 'Repeal',
    chapter: 'At half past five on a Tuesday evening a telegram from Utah made it legal to drink in New Harrow again. In the speakeasies they drank to it, and then, being sentimental, to the speakeasies. At the long tables the men who had got rich on thirteen dry years sat very still and wondered what they would be in the morning. One of them asked for the check. It was the first time in years he had needed one.',
    ask: 'The bonded warehouses are full and the speakeasies are applying for licences. The men want to know what the family does now.',
    tax: 1.6, fed: 0.7, recruit: 1.25, seatCost: 0.9, war: 0.95,
    stances: [
      {
        key: 'unions', label: '"Into the unions, and onto the docks."', short: 'the unions and the docks',
        hint: 'Labour rackets, the docks, the garment trucks and the fish market pay much more. Union men lead to City Hall, and envelopes cost less.',
        news: '{o} went into the unions. By summer it had a man on three executive boards, and a new suit on every one of them.',
        racket: { labour: 1.45, docks: 1.35, garment: 1.3, fish: 1.2 }, seatCost: 0.9,
        fit: (f) => f.piers * 0.3 + f.share('labour', 'docks', 'garment', 'fish') * 2 + (f.t('patient') ? 0.3 : 0) + (f.t('modern') ? 0.3 : 0) + 0.2,
      },
      {
        key: 'gaming', label: '"Card rooms, wire rooms, and a slot machine in every candy store."', short: 'gambling',
        hint: 'Gambling, the sports book, the vending machines and the after-hours clubs pay more.',
        news: '{o} put a slot machine in every candy store it could reach. The kids lost their allowance, and learned something.',
        racket: { gambling: 1.35, bookmaking: 1.4, vending: 1.4, afterhours: 1.3, numbers: 1.15 },
        fit: (f) => (f.kind === 'syndicate' ? 0.8 : 0) + f.share('gambling', 'numbers', 'bookmaking') * 1.5 + 0.4,
      },
      {
        key: 'stills', label: '"People will always want it without the tax. Keep the stills running."', short: 'the stills', misread: true, stills: true,
        hint: 'Keeps a little of the old liquor money for a few years. The tax man notices, and the customers drift back to the bars.',
        news: '{o} kept its stills running in the marshes past Fresh Kills, for the customers who still preferred it untaxed, and a bit sour.',
        racket: { bootlegging: 0.45 }, tax: 1.8, heat: 1.15,
        fit: (f) => (f.old ? 1 : 0) + f.share('bootlegging') * 3 + (f.t('oldschool') ? 0.6 : 0) + (f.t('greedy') ? 0.3 : 0),
      },
    ],
  },
  {
    key: 'war', name: 'The War', from: 1941, to: 1945, start: [1941, 11],
    line: 'The draft boards take the young men. Ration stamps and gasoline are worth more than whisky ever was, and the Navy wants the waterfront quiet.',
    changes: [
      'The draft takes soldiers from every outfit. Some come home changed; some do not come home.',
      'The black market booms: ration stamps, gasoline, tyres, meat.',
      'The Navy wants the docks quiet, and will deal with whoever can keep them quiet.',
      'The police and the Bureau have the war on their minds.',
    ],
    head: 'The draft boards open',
    chapter: 'On the Monday after Pearl Harbor the lines outside the recruiting offices went round the block on Fifth Parade. By spring the draft boards had the names of every man between eighteen and thirty-eight in the five boroughs, including a great many who had never had their names written down anywhere, and several whose names were written down wrong on purpose.',
    ask: 'Half the young men at the club have letters from the draft board in their pockets. The rest are waiting for theirs.',
    fed: 0.6, heat: 0.85, tax: 0.8, recruit: 0.6, war: 0.7,
    stances: [
      {
        key: 'blackmarket', label: '"Ration stamps, gasoline and tyres. Whatever the war is short of."', short: 'the black market',
        hint: 'The black market, hijacking and counterfeit stamps pay a fortune. The price administrators and the Bureau take an interest.',
        news: '{o} went into ration stamps. You could buy a C-card for gasoline in its bars by the summer, and a steak in the back, with a wink thrown in.',
        racket: { blackmarket: 1.4, hijacking: 1.25, counterfeit: 1.3 }, fed: 1.3, heat: 1.1,
        fit: (f) => (f.t('greedy') ? 0.5 : 0) + (f.t('modern') ? 0.4 : 0) + f.share('hijacking', 'counterfeit') * 1.5 + (f.kind === 'crew' || f.kind === 'gang' ? 0.3 : 0) + 0.8,
      },
      {
        key: 'navy', label: '"Keep the waterfront quiet for the Navy, and let them owe us."', short: 'the Navy\'s waterfront',
        hint: 'Needs piers. The docks pay more, the federal government looks the other way, and wars are bad for business. Without piers it is only a quiet war.',
        news: '{o} let it be known that nothing would burn on its piers while there was a war on, and the Navy, which had asked nobody, said thank you.',
        racket: { docks: 1.25, fish: 1.15 }, fed: 0.4, heat: 0.8, war: 0.5,
        fit: (f) => f.piers * 0.8 + (f.t('patient') ? 0.3 : 0) - (f.piers === 0 ? 1 : 0),
      },
      {
        key: 'exempt', label: '"Keep our young men home. Doctors, deferments, a job at the Navy Yard."', short: 'deferments', exempt: true,
        hint: 'Most of your men stay out of uniform. It costs money every month, and the draft board does not like being lied to.',
        news: '{o} found its young men deferments: bad backs, flat feet, essential work at the Navy Yard, and one case of a nervous condition which was never seen to be nervous.',
        draft: 0.25, fed: 1.15,
        fit: (f) => (f.t('familyman') ? 0.5 : 0) + (f.money > 15000 ? 0.3 : 0) + Math.min(0.4, f.men / 60),
      },
    ],
  },
  {
    key: 'boom', name: 'The Boom', from: 1946, to: 1957, start: [1946, 0],
    line: 'The men are home, the city is building, and the suburbs need concrete, garbage trucks and somebody to run the unions that build them.',
    changes: [
      'Construction, carting and the unions are the new money.',
      'A casino island to the south wants partners, and pays like nothing else.',
      'The Commission is at its strongest. The families keep the peace with each other.',
      'Narcotics is the great temptation, and the great division.',
    ],
    head: 'The men come home',
    chapter: 'They came home in the autumn and the winter, in uniforms that no longer fit, and found the city building as if it meant to start again. Every new apartment house in Ashgrove needed concrete. Every new street on Sorrel Island needed a garbage truck. Somebody was going to pour it, and somebody was going to collect, and it was not going to be the same somebody for long.',
    ask: 'There is more money in the city than there has ever been. The men want to know which of it is the family\'s.',
    fed: 0.75, heat: 0.95, war: 0.8, commission: 1.4, legit: 0.2,
    stances: [
      {
        key: 'concrete', label: '"Concrete, carting, and the unions that build the new city."', short: 'concrete and carting',
        hint: 'Construction, carting, labour and parking pay more. Slow money, and the cleanest the family has ever made.',
        news: '{o} went into concrete. Every new building in its boroughs paid a dollar a yard extra, and nobody who poured it ever said why.',
        racket: { construction: 1.35, carting: 1.35, labour: 1.15, parking: 1.2 }, legit: 0.3,
        fit: (f) => f.share('labour', 'construction', 'carting') * 1.5 + (f.t('patient') ? 0.4 : 0) + (f.kind === 'family' ? 0.4 : 0) + (f.t('modern') ? 0.2 : 0) + 0.4,
      },
      {
        key: 'island', label: '"The casinos on the island. Put the money where no auditor can follow it."', short: 'the casino island', island: true,
        hint: 'A stake in the island\'s casinos: part of the stash goes south, and a great deal comes back clean every month, for as long as the island stays friendly. Gambling pays more at home too.',
        news: '{o} bought into the casinos on Isla Dorada. Its men came home from the island with tans, new watches and a sudden interest in rum.',
        racket: { gambling: 1.2 },
        fit: (f) => (f.kind === 'syndicate' ? 1 : 0) + f.share('gambling', 'bookmaking') * 1.5 + (f.money > 15000 ? 0.6 : 0) + (f.t('greedy') ? 0.3 : 0),
      },
      {
        key: 'powder', label: '"Narcotics. The money is too big to leave to the others."', short: 'narcotics', narcotics: true,
        hint: 'Opens the narcotics pipeline, which pays more than anything. The Bureau of Narcotics comes, the old men object, and the Commission may forbid it.',
        news: '{o} opened a pipeline for heroin through the piers. The old men at the other tables stopped returning its calls, and stopped sending it Christmas hams.',
        racket: { narcotics: 1.4 }, fed: 1.4, heat: 1.25,
        fit: (f) => (f.t('greedy') ? 0.8 : 0) + (f.t('modern') ? 0.5 : 0) + (f.kind === 'gang' ? 0.8 : 0) - (f.old ? 0.8 : 0) - (f.t('oldschool') ? 0.6 : 0) - (f.t('devout') ? 0.4 : 0),
      },
    ],
  },
  {
    key: 'exposure', name: 'Exposure', from: 1957, to: 1968, start: [1957, 10],
    line: 'The state police found sixty men at a country house who could not explain why they were there. Now the whole country knows the families exist.',
    changes: [
      'The federal government believes in the families now, and means to prove it.',
      'Senate hearings on television: bosses called to answer in front of the country.',
      'The first famous informant talks about the thing nobody talks about.',
      'Narcotics splits the families between the old men and the young.',
    ],
    head: 'The summit at Alder Falls',
    chapter: 'A state trooper noticed a great many large black cars outside a house in Alder Falls, a hamlet two hours upstate, and called for help. By evening men from every corner of the country had been stopped on the roads and in the woods, in good suits and city shoes, and not one of them could say what he had come for. A few had the wrong shoes for the woods and were limping. The newspapers could say what he had come for.',
    ask: 'The newspapers have printed the names. The men want to know what the family does with the whole country watching.',
    fed: 1.25, heat: 1.05, flip: 2, war: 0.9, commission: 1.1,
    stances: [
      {
        key: 'ground', label: '"Close the doors. Nothing on paper, nothing on the phone, nobody new."', short: 'going to ground',
        hint: 'Every racket pays a little less. The heat, the Bureau and its informants find less to work with. Fewer wars, fewer recruits.',
        news: '{o} closed its card rooms for a season and told its men to go to work, come home, and stay out of the papers. The men found it very boring, and slightly frightening.',
        all: 0.88, heat: 0.75, fed: 0.7, flip: -3, war: 0.6, recruit: 0.7,
        fit: (f) => (f.t('patient') ? 0.8 : 0) + (f.t('paranoid') ? 0.6 : 0) + (f.old ? 0.4 : 0) + 0.3,
      },
      {
        key: 'buyback', label: '"Buy the city back. Judges, ward bosses, the editorial page."', short: 'buying the city',
        hint: 'Every envelope costs less to place and the people in the seats come cheaper to keep. The rackets go on as they were.',
        news: '{o} spent the winter buying lunches for judges. The oyster bars did very well.',
        seatCost: 0.75, fed: 0.9,
        fit: (f) => f.boss.skills.acumen / 15 + (f.t('modern') ? 0.3 : 0) + (f.kind === 'syndicate' ? 0.4 : 0) + (f.money > 12000 ? 0.4 : 0),
      },
      {
        key: 'usual', label: '"It is newspapers. It will pass. Business as usual."', short: 'business as usual', misread: true,
        hint: 'The rackets pay as they did, a little better. The Bureau and its informants are given every chance.',
        news: '{o} carried on as if nobody had printed anything, which is a brave way to be stupid.',
        all: 1.08, fed: 1.45, flip: 4, heat: 1.1,
        fit: (f) => (f.t('proud') ? 0.6 : 0) + (f.old ? 0.6 : 0) + (f.t('hotblooded') ? 0.3 : 0) + (f.t('greedy') ? 0.3 : 0),
      },
    ],
  },
  {
    key: 'bad', name: 'The Bad Years', from: 1969, to: 1979, start: [1969, 0],
    line: 'The city is going broke. Politicians come cheap, Northmoor is burning, and there is heroin on every corner.',
    changes: [
      'The city is near bankruptcy. Seats on the payroll cost less than they ever have.',
      'Heroin pays more than anything, and the federal government will spend anything to stop it.',
      'Northmoor burns, block by block. The man who buys it at the bottom will own it at the top.',
      'Witness protection begins, and the Enterprise Act passes. Prosecutors do not yet know how to use it.',
    ],
    head: 'The city goes broke',
    chapter: 'The city\'s bonds would not sell. The mayor went to Washington with his hat in his hand and came home with nothing in it, not even the hat. The garbage piled up on the sidewalks of Battery Isle during the strike, and in Northmoor the landlords had started paying boys to set fire to the buildings they could not sell.',
    ask: 'A city with no money is a city for sale. The men want to know what the family is buying.',
    seatCost: 0.7, heat: 1.2, fed: 1.1, flip: 2, recruit: 1.1, war: 1.1,
    stances: [
      {
        key: 'heroin', label: '"Heroin. It is going to be sold anyway."', short: 'heroin', narcotics: true,
        hint: 'Narcotics pays enormously. The federal government, its informants and the street all turn against you.',
        news: '{o} went into heroin. The young men in its crews started wearing very good shoes, and nobody asked how they paid for the polish.',
        racket: { narcotics: 1.5 }, fed: 1.4, flip: 3, heat: 1.3,
        fit: (f) => (f.t('greedy') ? 0.8 : 0) + (f.t('modern') ? 0.5 : 0) + (f.kind === 'gang' ? 0.8 : 0) - (f.old ? 0.8 : 0) - (f.t('oldschool') ? 0.6 : 0),
      },
      {
        key: 'cheapcity', label: '"Buy the broke city. The politicians, the permits, and Northmoor at the bottom."', short: 'buying the broke city',
        hint: 'Envelopes cost even less, real estate and construction pay more, and the money starts to come out clean.',
        news: '{o} started buying burned-out blocks in Northmoor for the price of a car, a used one, with a cracked windshield.',
        seatCost: 0.75, racket: { realestate: 1.45, construction: 1.15, parking: 1.15 }, legit: 0.3,
        fit: (f) => f.boss.skills.acumen / 15 + (f.kind === 'syndicate' ? 0.6 : 0) + (f.t('patient') ? 0.3 : 0) + (f.money > 15000 ? 0.4 : 0),
      },
      {
        key: 'oldrackets', label: '"The old rackets, done properly. No drugs, no noise."', short: 'the old rackets',
        hint: 'The numbers, gambling, loans, protection and the unions pay a little more. Less heat, and fewer men talk.',
        news: '{o} kept to the numbers and the unions, and told its men what would happen to anybody caught with powder. It was said calmly, over a plate of eggs, which made it worse.',
        racket: { numbers: 1.15, gambling: 1.15, loansharking: 1.15, protection: 1.1, labour: 1.15 }, heat: 0.9, flip: -2,
        fit: (f) => (f.t('oldschool') ? 0.8 : 0) + (f.old ? 0.6 : 0) + (f.kind === 'family' ? 0.3 : 0) + 0.2,
      },
    ],
  },
  {
    key: 'reckoning', name: 'The Reckoning', from: 1980, to: 1995, start: [1980, 0],
    line: 'The prosecutors have learned to use the Enterprise Act. Every boss in the city is a defendant waiting to happen.',
    changes: [
      'Enterprise cases put a boss away for a hundred years for what his soldiers did.',
      'Mass trials: whole Commissions in one courtroom.',
      'Cocaine brings new outfits with new rules.',
      'Informants are everywhere. Dynasties fall.',
    ],
    head: 'The strike force',
    chapter: 'A young federal prosecutor stood up in a lecture hall in Ashgrove and explained, to a room of students taking notes, that the Enterprise Act meant a boss could be convicted for every crime his family had committed since the day he took the chair. At the long tables nobody had read the Act. Within the year their lawyers had read it to them, aloud, slowly, at a hundred dollars an hour.',
    ask: 'The lawyers are frightened, which frightens everybody else. The men want to know how the family means to live through this.',
    fed: 1.35, flip: 3, heat: 1.05, commission: 0.8, recruit: 0.9,
    stances: [
      {
        key: 'insulate', label: '"Insulate the top. Walks in the street, no phones, a man between every man."', short: 'insulating the top',
        hint: 'Federal cases find it far harder to reach the boss, and fewer men can be turned. The money comes up slower.',
        news: '{o} stopped using telephones. Its capos took their meetings walking round the block, in the rain, in overcoats, saying very little to each other. The block has never been so well walked.',
        all: 0.88, fed: 0.6, flip: -4,
        fit: (f) => (f.t('paranoid') ? 0.8 : 0) + (f.t('patient') ? 0.6 : 0) + f.boss.skills.cunning / 15,
      },
      {
        key: 'cocaine', label: '"Cocaine. The new money is in powder, and we will not watch others take it."', short: 'cocaine', narcotics: true,
        hint: 'Narcotics pays more than ever, and more young men come looking for you. So do the federal government and its informants.',
        news: '{o} went into cocaine, and the money came in faster than its people could count it. One bookkeeper started weighing it, and bought a bigger scale.',
        racket: { narcotics: 1.5 }, fed: 1.5, flip: 4, recruit: 1.2, heat: 1.3,
        fit: (f) => (f.t('greedy') ? 0.8 : 0) + (f.t('modern') ? 0.6 : 0) + (f.kind === 'gang' ? 1 : 0) - (f.old ? 1 : 0),
      },
      {
        key: 'whitecollar', label: '"Fuel tax, stock fraud and the airfield. Crimes with paperwork."', short: 'white-collar crime',
        hint: 'Fraud, the airfield and real estate pay more. Juries find paperwork boring.',
        news: '{o} discovered the gasoline tax, and how a daisy chain of shell companies could make it vanish. Several accountants discovered religion.',
        racket: { fraud: 1.5, airport: 1.2, realestate: 1.15 }, fed: 0.9, legit: 0.4,
        fit: (f) => f.boss.skills.acumen / 15 + (f.t('collegeman') ? 0.8 : 0) + (f.t('modern') ? 0.4 : 0) + (f.kind === 'syndicate' ? 0.5 : 0),
      },
    ],
  },
  {
    key: 'shadow', name: 'The Long Shadow', from: 1995, to: 2019, start: [1995, 5],
    line: 'The old families are smaller, older and richer. The money is in real estate and screens, and the legitimate side of a family may matter more than the rest of it.',
    changes: [
      'The old families shrink, or go white-collar.',
      'After 2001 the federal government turns most of its agents to other enemies.',
      'Fraud, real estate and digital money.',
      'The legitimate side of the family may matter more than the rest of it.',
    ],
    head: 'Smaller tables',
    chapter: 'At the funerals now there are more lawyers than soldiers. The social clubs on Mulberry Wards have become boutiques, and the grandsons of the men who ran the piers have degrees in finance. The old men say the life is over. They have said so before, in 1934, 1951 and 1969, and each time went on to a long lunch.',
    ask: 'The young men have choices their grandfathers never had. The family has to decide what it is for.',
    fed: 0.8, heat: 0.85, recruit: 0.6, war: 0.6, commission: 0.6, legit: 0.6,
    stances: [
      {
        key: 'straight', label: '"Go straight, as far as anyone can."', short: 'going straight',
        hint: 'The money goes into honest business: real estate, parking, construction. The street rackets pay less, and the heat and the federal government lose interest.',
        news: '{o} put its money into buildings and parking garages, and its sons into business school, where they were taught to say synergy with a straight face.',
        racket: { realestate: 1.4, parking: 1.3, construction: 1.2, protection: 0.7, loansharking: 0.8, numbers: 0.8 }, heat: 0.7, fed: 0.6, legit: 1,
        fit: (f) => (f.boss.ambition.kind === 'legit' ? 1.2 : 0) + (f.t('collegeman') ? 0.6 : 0) + (f.money > 30000 ? 0.6 : 0) + 0.3,
      },
      {
        key: 'screens', label: '"Fraud, the internet, and money that does not exist on paper."', short: 'digital money',
        hint: 'Fraud, counterfeiting and an online sports book pay more.',
        news: '{o} put a sports book on the internet, run from an island nobody could find on a map. The old men do not know what a browser is, and do not wish to learn.',
        racket: { fraud: 1.6, counterfeit: 1.3, bookmaking: 1.3 },
        fit: (f) => (f.t('modern') ? 0.8 : 0) + (f.t('collegeman') ? 0.5 : 0) + (f.kind === 'gang' ? 0.3 : 0) + 0.3,
      },
      {
        key: 'block', label: '"Hold the old neighbourhood. The block is the family."', short: 'holding the old block', misread: true,
        hint: 'Nothing changes. The young do not want the life any more, and the old rackets are drying up.',
        news: '{o} kept its social club open on the old block, with the same old men at the same card tables, and the same joke that was not funny in 1950.',
        recruit: 0.7, all: 0.92,
        fit: (f) => (f.t('oldschool') ? 0.8 : 0) + (f.old ? 0.8 : 0) + (f.t('proud') ? 0.3 : 0),
      },
    ],
  },
];

export const ERA: Record<EraKey, EraDef> = Object.fromEntries(ERAS.map((e) => [e.key, e])) as Record<EraKey, EraDef>;

/** The era a given year and month falls in. */
export function eraAt(year: number, month: number): EraDef {
  let cur = ERAS[0];
  for (const e of ERAS) if (year > e.start[0] || (year === e.start[0] && month >= e.start[1])) cur = e;
  return cur;
}

export const stanceOf = (era: EraKey, key: string | undefined) => (key ? ERA[era].stances.find((s) => s.key === key) : undefined);

/** The island and the casinos on it, which a revolution takes on New Year's Day, 1959. */
export const ISLAND = 'Isla Dorada';
export const SUMMIT_TOWN = 'Alder Falls';
