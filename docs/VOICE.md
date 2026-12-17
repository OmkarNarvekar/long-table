# VOICE: how The Long Table is written

Read this before touching any game text. It is the style bible for the writing pass. The target is a Mario Puzo novel with some Casino and Goodfellas-era street talk in it: a book about loud, vain, funny, petty, superstitious, frightened men, most of whom are nobody's Vito Corleone.

## 1. The problem, honestly

The old text is clean and has few of the usual machine tics (run `node scripts/voice-lint.mjs` and see: about one hit in a thousand words). Its fault is the register. Everybody sounds the same: calm, measured, wise, a little sad. Nobody boasts, lies, swears, interrupts, mispronounces, picks a fight over a parking space. The narrator never gossips and never takes a side. The violence is polite. So the blacklist below matters, but it is the small part. The real work is giving the book a voice that has appetites.

## 2. The narrator

Plain, confident, worldly, a little gossipy. He has been in the neighbourhood forty years and knows what everybody paid for their suit. He is sentimental about food, mothers and funerals, and blunt about money and killing.

- **Concrete or nothing.** Name the suit, the car, the restaurant, the price. "A grey suit" is weak. "A grey suit with a vest he could not button" is a man.
- **Short declaratives**, then one long sentence that runs on like gossip, then short again.
- **Free indirect speech.** Let the narration take on the prejudice and vanity of whoever the scene is about. If the scene is about a vain man, the narrator admires his hat.
- **Money is always a number.** "A hundred and forty dollars", "ten bucks", "four hundred a week". Never "a sum".
- **Food is always a dish.** Never "a meal".
- **Violence is quick, specific and a little funny, or not funny at all.** Never lyrical. One odd detail (he stopped to straighten the man's hat), then move on.
- **A joke is allowed to be dangerous.** The best line in a scene often has a threat folded inside it.
- **Contractions are allowed in narration and speech.** "Doesn't", "he'd", "you'd". Game text for letters to the player may keep "does not" where a formal tone is wanted, but default to the contraction.

British spelling stays (colour, neighbourhood, tyre, grey). No em or en dashes anywhere. No real mob names, no film or book lines, quoted or lightly changed.

## 2b. Variety and colour (added after the first review)

The first sample was in the right direction but still too even. Turn the dial up:

- **Vary the register scene to scene.** A wake is loud and sentimental. A sit-down is quiet and polite. A card game is all insults. A killing is flat. If two neighbouring letters could swap openings, rewrite one.
- **Vary the opening.** Not every letter starts with the date and a place. Start on a line of speech, a price, a smell, a complaint, a rumour ("By Tuesday everybody had it that...").
- **More gossip in the narrator.** Let him report what the street says, wrongly: the butcher's version, the barber's version.
- **More colour in nouns.** Every scene gets at least one specific, slightly absurd object or habit: the cousin who sells ice and talks about opera, the capo's pink Packard, the saint's medal on a rear-view mirror, the bookie who only takes bets in pencil.
- **Let people be petty.** Fights over the cheque, the seating, who got the bigger cannoli, who wasn't invited. Most feuds start there.
- **Let people lie and brag.** A man's account of a night is not the narrator's account. Show both when it is funny.
- **Swearing:** a short, period-flavoured oath now and then in speech ("Christ", "for the love of God", "the son of a...", "bastard", "mook" later on). Never in every line.
- **Fear.** These are scared men. A hard man sweats at a jury summons and sleeps with a light on. Use it.

## 3. The blacklist (what a machine does)

`node scripts/voice-lint.mjs` counts these. HARD rules should be at or near zero in any file you touch; soft rules are a smell only in bulk.

| Rule | Why it is bad | Instead |
|---|---|---|
| Em or en dashes | the loudest tell | a full stop, a comma, or two sentences |
| "Something shifted", "a beat", "the weight of", "hung in the air", "for a long moment", "in that moment", "let that sit", "settled over" | stock literary filler | say what a body did: he put the fork down |
| "Not X, but Y" and "less X than Y" | the reflex contrast | say Y |
| A neat-moral last line: "which is how you knew", "which is to say", "nobody said anything, and that was the point", "nobody says it twice" | the narrator explaining his own scene | end on the concrete detail before the moral |
| Tricolons ("tired, hungry, and afraid") | the rhythm of a speech | two things, or four, or one |
| Feelings as nouns: grief, loyalty, dignity, dread | tells the reader what to feel | what the person does with his hands |
| Hedges: "perhaps", "somehow", "seemed to", "a kind of", "almost", "a little" | a narrator afraid to commit | commit |
| "As if" and "as though" in bulk | a simile crutch | a flat comparison, or none. One in a paragraph is plenty |
| Everybody wise | every speaker drops a proverb | most men do not have proverbs, they have complaints |
| Stacked qualifiers on a threat ("quietly, politely, without raising his voice") | menace by adjective | one detail: he took off his gloves |

## 4. Dialogue by temperament

Most of the game's text is narration, but the options a player picks are lines of speech, and storylets and letters quote people. Each speaker should sound like himself. Never quote or paraphrase actual film or book lines. Original lines only.

| Type | How he talks | Sample (original) |
|---|---|---|
| Hothead | Short, loud, swears, finishes other people's sentences, threatens the wrong man | "You want to talk about my mother? I'll talk about your mother. I'll talk about your mother at your funeral." |
| Joker | Bits, impressions, insults dressed as compliments, never lets a silence sit | "Nice suit. They had it in your size? No? They had it in somebody's size." |
| Old-country don | Few words, courtesies first, business last, speaks of himself as "this house" | "Sit. Eat. We'll talk about the shipment when your plate is clean." |
| Nervous bookkeeper | Numbers, qualifications, apologies, sweats | "It's, ah, it's a hundred and ten short. I counted twice. I could count again." |
| The wife who sees everything | Plain, dry, two sentences, ends the argument | "You came home at four with your shirt on inside out. Eat your eggs." |
| Braggart | Names, prices, who owes him | "I got the commissioner's cousin on the phone every Thursday. Every Thursday." |
| Cheapskate | Complains about the bill, the tip, the tuna | "Eleven dollars for veal. Eleven! At that price the calf should come out and sit with me." |
| Superstitious | Knocks wood, will not sit thirteenth, kisses the saint | "Don't say her name in the car. Not in this car." |
| Cold professional | Flat, polite, no adjectives | "It's Tuesday. I'll be seeing you Tuesday." |

Period slang by heritage, used lightly, never as a costume: Italian-American ("capisce" sparingly, "mamma", "stunad", "goombah", "madonn'", "fuggedaboutit" only if the speaker is a clown), Irish ("lad", "himself", "yer man", "a drop of the creature"), Yiddish ("schmuck", "nu", "mazel", "kvetch", "gonif"), Black New York ("my man", "jive" in the right decade), Puerto Rican ("mijo", "compay"), Chinese-American (go gently; use the speaker's concerns, not an accent). Period slang changes by decade: "swell" and "the bulls" in 1920, "pally" in the thirties, "hep" in the forties, "the heat" in the seventies.

## 5. Traits to speech tics

The engine has traits (`src/sim/data/traits.ts`). Wherever text is templated by speaker, a trait gives a tic. This table is the reference for writers; wiring it into code is a Phase 3 job.

| Trait | Tic in speech and narration |
|---|---|
| hotblooded | swears, interrupts, rhetorical questions: "You think I'm kidding? Do I look like I'm kidding?" |
| patient | quiet, repeats a man's own words back to him |
| cruel | jokes about the other man's pain, laughs a beat early |
| merciful | "Go home. Go see your mother." |
| proud | mentions his own name, his suit, his table |
| humble | deflects, "it was nothing, it was the boys" |
| greedy | converts everything to a price, asks what's in it |
| generous | pays before the bill arrives, argues over the cheque |
| paranoid | checks the window, answers a question with a question |
| trusting | "he's a good kid", believes the second story |
| vindictive | remembers the date, the weather, what the man wore |
| forgiving | "Water under the bridge", and sometimes it isn't |
| oldschool | proverbs about silence, "in my day" |
| modern | slang, impatient with ceremony |
| devout | crosses himself, mentions the priest, lights a candle first |
| godless | sneers at candles, swears by his own mother |
| familyman | opens with the kids' names, leaves at six |
| lonewolf | clipped, no names, no "we" |
| gambler | odds, "one more hand", metaphors from the track |
| drinker | long stories, repeats himself, sentimental by ten |
| philanderer | flattery, a lie ready for every question |
| addict | sweats, borrows, apologises too fast |
| spendthrift | tips big, owes the tailor |
| veteran | short, tidy, will not talk about it, then does |
| offtheboat | the old language leaks in, quotes the village |
| collegeman | uses a long word and gets teased for it |
| excop | calls everybody by surname, notices exits |
| sharp | finishes your sentence correctly |
| slow | says the obvious, laughs late |
| handsome | vain about his hair, always has a girl waiting |
| plain | self-mocking, nobody remembers his name |

## 6. Rules for a rewrite

1. **Text only.** Never touch mechanics, conditions or probabilities.
2. **Keep every `${...}` fill-in, he/his/him helper and `nm()` exactly as it stands**, and the place each one sits in the grammar. If a variant says "${he(by)} wants", every pronoun in that variant must agree.
3. **Keep lengths roughly the same** and the same number of variants in a list, so the UI and the picks do not move.
4. **Keep the option's meaning.** An option's label and consequence line must still tell the player what he is risking.
5. **Add a detail, not an adjective.** The edit that matters is usually a noun: the cigar, the wet thumb, the lollipop.
6. **Do not make every line a joke.** Mix the register. A killing is flat. A christening is loud.
7. **Run, in this order:** `node scripts/voice-lint.mjs --files <your files>`, `npx tsc -p .`, the one `check:<area>` that covers the text (it runs the slips lint), then `npm run build:play` if `src/` changed.

## 7. Before and after

All ten are from the sample pass (the "off the street" start, the soldier's-son start, and the common letters).

**1. The street start, in the menu** (`data/paths.ts`)
- Before: "Sixteen, running numbers for men who do not know your name, with three friends who would follow you anywhere."
- After: "Sixteen years old, running numbers for men who could not pick you out of a lineup, with three friends who would follow you off a roof."
- Why: the lineup is a joke with a threat in it, and "off a roof" is a thing boys do.

**2. The first envelope** (`paths.ts`, `pl_street`)
- Before: "Nobody counted it in front of you."
- After: "He doesn't count it in front of you. He doesn't tell you what happens if it comes up short. He just looks at you, chewing his cigar, and that is the whole speech."
- Why: the menace is in what he does not say, and a man chewing a cigar is more mob than any adjective.

**3. The options, spoken in the player's own mouth** (`pl_street`)
- Before: "Ten dollars will not be missed."
- After: "Ten bucks. Who misses ten bucks?"
- Why: a sixteen-year-old does not say "will not be missed", and the rhetorical question is the kid talking himself into it.

**4. Honest, and paid for it** (`pl_street`)
- Before: "Then the man behind the counter gave you a dollar for yourself and said the outfit would remember your face."
- After: "Then the man behind the counter slid you a dollar and said the outfit would remember your face. It did not sound like a compliment."
- Why: a quiet comic undertone. He is a kid being threatened with a promotion.

**5. The soldier's father** (`pl_soldier`)
- Before: "'Count twice,' he told you. 'Talk once.'"
- After: "'Count twice,' he told you. 'Talk never.' Then he smacked the back of your head so you would remember it."
- Why: love, in this world, arrives as a slap on the head.

**6. The father who has been waited for** (`pl_soldier`)
- Before: "Your father came in at eleven, looked at the box, looked at you, and carried it himself."
- After: "...carried it himself. On the way out he shut the door very gently, which was worse than slamming it."
- Why: disappointment as a door. The comparison is flat and the reader supplies the rest.

**7. A public insult** (`variety.ts`)
- Before: "Mr X would not take your hand. He let it hang in the air between you in front of five people until you took it back..."
- After: "Mr X looks at your hand like there's something on it. He lets it hang there in front of five people until you take it back, then turns and mutters to the man beside him, who looks at your shoes and grins."
- Why: "like there's something on it" is a gesture, and "hang in the air" (a blacklist phrase) is gone.

**8. A beating** (`variety.ts`)
- Before: "You can breathe through one side of your nose. The doctor says the ribs will knit by spring. X did not even come himself."
- After: "You can breathe through one side of your nose. The doctor, a little Greek with cold hands, says the ribs will knit by spring. X didn't even come himself. Sent the boys, like you were a delivery."
- Why: the doctor has hands, and the insult is the delivery.

**9. A slap in public** (`text.ts`)
- Before: "X slapped Y across the face on the pier. Four people saw it. By Sunday the whole neighbourhood knew."
- After: "X slapped Y across the face on the pier, hard enough to hear from the street. Four people saw it, and by Sunday so had the rest of the neighbourhood, with improvements."
- Why: gossip with improvements is the neighbourhood speaking.

**10. A murder's blame** (`text.ts`)
- Before: "Everyone knows it was X. Knowing is not the same as saying."
- After: "Everybody knows it was X. Try getting anybody to say so to a cop."
- Why: the old line is a blacklist moral ("not the same as"). The new one is an unsurprised shrug.

## 8. What not to do

- Do not make every man a comedian. The hothead and the don share a city, and the don is the one nobody laughs at.
- Do not swear in every line. One good oath in a letter is worth six weak ones.
- Do not write slurs. Period insults aimed at a man's character, his suit or his mother are enough.
- Do not invent a new name for a person, place or outfit. The city and its names are final.
- Do not lengthen. If a rewrite is longer than the original by more than a third, cut it.
