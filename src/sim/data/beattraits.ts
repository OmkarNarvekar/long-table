// Ways out in the middle of a job that only some men have. A trait opens a door: the one who is handsome gets a
// patrolman to light his cigarette, the one who was in the war knows how to put a man down quietly. They sit beside
// the ordinary options when the leader, or anyone on the crew, has the trait.
import type { BeatOpt } from './jobs';

export interface TraitBeat extends BeatOpt { trait: string }
const T = (trait: string, o: BeatOpt): TraitBeat => ({ ...o, trait });

export const TRAIT_BEATS: Record<string, TraitBeat[]> = {
  beat_cop: [
    T('handsome', { key: 't_charm', label: 'Smile, and ask him for a light', hint: 'A joke about the weather and a face a patrolman remembers kindly.', skill: 'presence', base: 0.55, ok: { mod: 0.04 }, bad: { mod: -0.05, heat: 3 }, okText: 'He lit your cigarette, told you about his sister in the next borough, and was still talking when the crew went by behind him.', badText: 'He liked you well enough. He wrote down the plate number anyway.' }),
    T('veteran', { key: 't_war', label: 'Stop and talk about the war', hint: 'Half the force came back from it, and every one of them has a story.', skill: 'presence', base: 0.55, ok: { mod: 0.04 }, bad: { mod: -0.04, heat: 2 }, okText: 'He had been in the same country, a year before you. Neither of you said anything about what he could see over your shoulder.', badText: 'He listened politely and kept looking past you at the door.' }),
    T('connected', { key: 't_name', label: 'Say a name, quietly', hint: 'The right name, in the right precinct.', base: 0.7, ok: { mod: 0.06 }, bad: { mod: -0.04, heat: 6 }, okText: 'He heard the name, touched his cap, and became very interested in the other side of the street.', badText: 'He had never heard of the man, or said so, and he took a good look at your face.' }),
  ],
  driver_fight: [
    T('merciful', { key: 't_pay', label: 'Tell him the company will be paid for it', hint: 'You pay the load out of your own pocket. $100.', cost: 100, base: 0.8, ok: { mod: 0.05, fx: 'mercy' }, bad: { mod: -0.02 }, okText: 'He took the hundred like a man being handed a live bird, and went to sit on the curb. His wife will say a prayer for you.', badText: 'He took the money and held on to the wheel anyway, in case it was a trick.' }),
    T('veteran', { key: 't_quiet', label: 'Take the wheel out of his hands, quickly and without damage', hint: 'Somebody taught you where the grip gives.', skill: 'nerve', base: 0.75, ok: { mod: 0.05 }, bad: { mod: -0.06, heat: 2 }, okText: 'It took a second. He was more surprised than hurt.', badText: 'He was stronger than he looked, and it was not quiet.' }),
  ],
  seen: [
    T('cruel', { key: 't_scare', label: 'Make sure she remembers nothing', hint: 'A visit, and not a word said that could be repeated.', skill: 'nerve', base: 0.65, ok: { heat: -4, fx: 'dread_civ' }, bad: { heat: 6, fx: 'seen' }, okText: 'She was at her sister\'s in Jersey by the weekend. She will not be describing anybody.', badText: 'She screamed, and half the building heard it.' }),
    T('generous', { key: 't_baby', label: 'Send something round for the baby', hint: 'A basket, a card, no explanation. $120.', cost: 120, base: 0.75, ok: { heat: -6 }, bad: { heat: 2 }, okText: 'A woman who has been sent a basket does not call the police about the man who sent it.', badText: 'She took the basket and told her husband everything.' }),
    T('connected', { key: 't_lose', label: 'Have a friend at the precinct lose the statement', hint: 'Somebody who owes the family a small thing.', base: 0.7, ok: { heat: -8 }, bad: { heat: 4, fx: 'seen' }, okText: 'The statement was never typed. The sergeant has a very bad memory this week.', badText: 'It was typed, and it went upstairs before your friend could reach it.' }),
  ],
  hero: [
    T('veteran', { key: 't_down', label: 'Put him on the ground, quick and without a mark', hint: 'You have done it to better men than a customer in a good coat.', skill: 'nerve', base: 0.78, ok: { mod: 0.05 }, bad: { mod: -0.05, heat: 3 }, okText: 'He was face down before he had finished the thought, with his own arm behind him. He did not say anything for a long time.', badText: 'He got a hand free and shouted, and the street heard it.' }),
    T('merciful', { key: 't_thanks', label: 'Thank him for his courage and send him home', hint: 'Let him have the story. It is better for him than the truth.', skill: 'presence', base: 0.45, ok: { mod: 0.05, fx: 'mercy' }, bad: { mod: -0.1 }, okText: 'He shook your hand, which nobody had expected, and walked home with his chin up. He will tell it for years, and it will be a different story every time.', badText: 'He took it as an insult, and tried again.' }),
  ],
  guards: [
    T('sharp', { key: 't_count', label: 'Count the shift change', hint: 'Every guard in the city goes for a smoke at the same time.', skill: 'cunning', base: 0.55, ok: { mod: 0.1 }, bad: { mod: -0.05, heat: 2 }, okText: 'Twelve minutes after the hour the shotgun went round the corner for a cigarette. You were done before he finished it.', badText: 'You counted wrong, and a guard noticed a man counting.' }),
    T('paranoid', { key: 't_watch', label: 'Watch them for an hour before you move', hint: 'Whatever is wrong with this job, you will see it.', skill: 'discretion', base: 0.6, ok: { mod: 0.08 }, bad: { mod: -0.04, heat: 3 }, okText: 'An hour in a parked car showed you the fifth guard. You took the other door.', badText: 'You watched so long that somebody began to watch you.' }),
  ],
  getaway: [
    T('hotblooded', { key: 't_ram', label: 'Put the nose through the truck', hint: 'Fast, loud, and it will either work or it will not.', skill: 'nerve', base: 0.5, ok: { mod: 0.05, heat: 4 }, bad: { mod: -0.1, heat: 6, fx: 'hurt_crew' }, okText: 'The truck moved four feet, with a noise like the end of the world, and you were through.', badText: 'The truck did not move. Somebody went through the windscreen.' }),
  ],
  hard_case: [
    T('patient', { key: 't_sit', label: 'Sit in his kitchen until he finds it', hint: 'Say nothing. Drink his coffee. Leave when you have been paid.', skill: 'presence', base: 0.5, ok: { pay: 0.9 }, bad: { pay: 0.4 }, okText: 'After two hours his wife went into the bedroom and came out with a coffee tin full of dollar bills.', badText: 'He did not break. Neither did you, and in the end you left with a third.' }),
    T('cruel', { key: 't_thing', label: 'Break something he needs', hint: 'Not the man. The truck, the sign, the tools.', skill: 'nerve', base: 0.6, ok: { fx: 'dread_victim' }, bad: { pay: 0.5, fx: 'menace' }, okText: 'You took his tools out to the street one at a time. He found the money by evening.', badText: 'He stood in the doorway and watched you do it, and said nothing, and paid nothing.' }),
  ],
  sob_story: [
    T('merciful', { key: 't_favour', label: 'Leave the rent and take a favour in its place', hint: 'Less money. A family that owes you more than money.', base: 0.9, ok: { pay: 0.6, fx: 'mercy' }, okText: 'You left them the rent, and a card with a name on it. The woman said nothing, and held on to the card as if it were a ticket.' }),
    T('greedy', { key: 't_ring', label: 'Take the ring as well', hint: 'More money. The street will hear about the ring.', base: 0.9, ok: { pay: 1.1, fx: 'hard' }, okText: 'The ring was worth a month of it. You did not look at her face, and you will hear about it for a long time.' }),
  ],
  brawl: [
    T('hotblooded', { key: 't_fists', label: 'Wade in with both fists', hint: 'You were born for this and so is half the room.', skill: 'nerve', base: 0.7, ok: { mod: 0.05, fx: 'menace' }, bad: { mod: -0.1, heat: 4, fx: 'hurt_crew' }, okText: 'Four men were on the floor when you stopped. The bar will remember it, and so will the precinct.', badText: 'It went on longer than it should, and somebody got hurt who should not have.' }),
  ],
  press: [
    T('collegeman', { key: 't_quote', label: 'Give him a better story than the one he has', hint: 'You went to school. You know what a newspaperman likes.', skill: 'cunning', base: 0.55, ok: { heat: -3 }, bad: { heat: 3 }, okText: 'He left with three paragraphs about a landlord and a rent strike, and nothing about you.', badText: 'He was cleverer than he looked, and kept the first story too.' }),
  ],
  hijackers: [
    T('connected', { key: 't_name', label: 'Tell them whose friend you are, and watch their faces', hint: 'A name that most men in the city would rather not hear.', base: 0.55, ok: { mod: 0.08, fx: 'menace' }, bad: { mod: -0.1 }, okText: 'The tall one looked at the others. Then the car was moving, and nobody had said anything at all.', badText: 'They had not heard of him, or did not care, and then it was loud.' }),
  ],
  coastguard: [
    T('veteran', { key: 't_dark', label: 'Cut the lights and run dark, the way you learned', hint: 'A man who has been at sea at night in a war.', skill: 'nerve', base: 0.6, ok: { mod: 0.06 }, bad: { mod: -0.12, heat: 5 }, okText: 'The searchlight swept the water twice and found nothing but fog. You were inside the limit before it swung back.', badText: 'You ran onto something solid, and the cutter heard it.' }),
  ],
  tail: [
    T('sharp', { key: 't_mirror', label: 'Take a wrong turn at the bridge and watch the mirror', hint: 'See whether they take it too.', skill: 'cunning', base: 0.6, ok: { mod: 0.05 }, bad: { mod: -0.1, fx: 'seen' }, okText: 'They took the wrong turn with you. You went round the block and lost them at the lights.', badText: 'They were better at it than you were.' }),
  ],
  nerves: [
    T('patient', { key: 't_sit', label: 'Sit with him until it passes', hint: 'Ten minutes, a cigarette, nothing said about it afterwards.', skill: 'presence', base: 0.6, ok: { mod: 0.03, fx: 'crew1_bond' }, bad: { mod: -0.06 }, okText: 'He smoked the cigarette to the end and said it was nothing. You said it was nothing. He will remember that you did.', badText: 'It did not pass.' }),
  ],
  drunk: [
    T('drinker', { key: 't_match', label: 'Match him drink for drink until he sleeps it off', hint: 'It takes a certain kind of man. You are that kind.', base: 0.7, ok: { mod: 0.02, fx: 'crew1_bond' }, bad: { mod: -0.08, heat: 3 }, okText: 'He sang you the whole of one song and fell asleep on the table. You were standing at six.', badText: 'You matched him, and then some, and the morning was not kind to either of you.' }),
  ],
  welcher: [
    T('gambler', { key: 't_double', label: 'Play him double or nothing', hint: 'He is the kind who cannot say no to a hand of cards.', skill: 'acumen', base: 0.5, ok: { pay: 1.1 }, bad: { pay: 0.3 }, okText: 'He lost again, and wrote the number on the back of his hand. He will pay this one.', badText: 'He won, and you were out the first and the second.' }),
  ],
  watchman: [
    T('offtheboat', { key: 't_tongue', label: 'Speak to him in the old language', hint: 'There are watchmen from every old country.', skill: 'presence', base: 0.6, ok: { mod: 0.04 }, bad: { mod: -0.04 }, okText: 'He answered in the same tongue and asked after your mother. By the end of it he was holding your hat.', badText: 'He was from somewhere else entirely, and not amused.' }),
  ],
  alarm: [
    T('collegeman', { key: 't_wire', label: 'Read the wiring: the box is always behind the clock', hint: 'You remember the manual.', skill: 'cunning', base: 0.5, ok: { mod: 0.05 }, bad: { mod: -0.2, heat: 5 }, okText: 'Behind the clock, exactly where it said. You finished the job in the quiet.', badText: 'This one was installed by somebody who had not read the manual.' }),
  ],
  fence_low: [
    T('greedy', { key: 't_haggle', label: 'Haggle for an hour', hint: 'You do not mind. It is the best part.', skill: 'acumen', base: 0.6, ok: { pay: 0.85 }, bad: { pay: 0.5 }, okText: 'He called you a thief, a robber, and a poor man\'s ruin, and paid fifteen points more than he had meant to.', badText: 'He hung on to his number, and in the end you took a little more than the first offer.' }),
  ],
};
