# UI: how every page of The Long Table is built

Read this before touching a page, a sheet, a letter or a play. It holds for the second edition; the first gets the same stylesheet and has to keep working. Words: also docs/VOICE.md.

**The one idea.** The dark cloth on the left is where you are. The page is what you can do. The Morning Paper is what has happened. Nothing is said in two of them. Everything on a page is one of five things: a figure strip, rows, cards, deeds, or a picture. If the picture, the number or the bar says it, the words don't. If a player needs to be told once, it is a hover helper.

## 1. A page
`<PageHead>` (src/ui/kit.tsx), always in this order and at the same height: kicker (typewriter, only when the place has a proper name: "THE HOUSE OF", "ON PELL ROW"), title, one line, engraving at the right, tabs. Then sections.
- **Title** is the menu's name, letter for letter, in title case. Never changes with the tab.
- **Line**: one sentence, 14 words at most, true of tonight. No tour of the page, no rules, no instructions. How it works is `tip` on the title.
- **Engraving**: every page, unless it has a drawing of its own (Corner, City, Family, Dossier, Who's Who, The Day).
- **Tabs**: `<Tabs>`: underlined, never boxes, one row at most on a page, one or two words each. A number in a tab, in the menu or on a card always means "somebody is waiting for your answer" and is a `<Badge>`. Totals go at the right of a section head.
- **Section**: `<Section title aside>` or `<Fold>`: typewriter head on an ink rule. One to three words, a noun. The aside is a figure or one word. Inside a section, `.sub`. There is no third kind of heading.
- **Nothing there**: leave the section out. If it must stand, `<Nothing>`: one grey italic line, no box.

## 2. Type, space, colour
All in src/ui/tokens.css, the only file that may name a hex, a font size or a palette. Nine sizes `--f1` to `--f9`, seven spaces `--s1` to `--s7`.
- Garamond is for reading and for names, titles and figures. Barlow Condensed is for things you press and for labels. Courier is for section heads, stamps, tags and documents.
- Two palettes, `.lit` (paper) and `.night` (ink), that work on any box. No third.
- **Red** is trouble: against you, or about to run out. **Blue** is the law. **Brass** is you and yours. **Ink fill** is the one that is chosen. **Dashed** is not certain, or not open to you. Nothing else has a colour, except the band on a lead (The Work), which says whose money it is: red your own people's, blue a firm's, green somebody who has it coming, brown a stranger's, ink other crooks', grey nobody's. A lead keeps everything known and everything that can be done on the card: the owner asked for that, so don't fold it away. A mark is a 3px left edge, never a top edge. The one exception is the red pen that marks the place: under the open tab, beside the open menu row, and the bar at the head of a letter.
- Hairline between rows is dotted, ink line heads a section, double line heads a document. No radius, no shadow except under a thing that lies on the desk (letter, sheet, helper, toast). Hover darkens the edge; nothing moves.

## 3. Things to press
- **Deed** (`<Acts>`, `.act`): name in condensed, one line of what might come of it, then `<Price>`.
- **Answer** (`.opt`): the same box and the same Price, with the name in Garamond, because it is in a letter, a talk or a play. Those two are the only boxes that hold a choice.
- **Button** `.btn`, the one main thing `.btn.primary` (one in a view), and `.plink` for the quiet way out.
- **Price** is one line, always hours, money, chance: "2 hours · $60 · likely". Chance words: as good as done, likely, better than even, a long shot, next to none.
- **Not open to you**: dashed edge, no fill, full-strength text, and the reason in place of the hint, five words or so. Never faded. When three or more in a list are barred for one reason, say it once above and leave them out.
- **Hard** (`.hard`, red name) is only for what hurts somebody or can't be taken back, and it is pressed twice: the second time its name is the consequence.
- **What a press does.** A switch just moves. Something small answers on the card that was pressed (`useDo` puts the line where the hint was). A person's reply, a death, a price or a new state is a letter. A refusal stays on the button. A toast is only for the machine (saved, exported).
- A choice of a few settings is `<Seg>`. No `<select>` for people: pick a face.

## 4. People (src/ui/people.tsx)
`<Name>`, `<PersonRow>`, `<PersonCard>`, `<Face>`, and no others. A face or a name always opens the file, unless you are choosing somebody, and always has the same hover. The desk card (portrait, what he is, name, one line, facts, what he wants, what to do) is the card for a person everywhere. Never for a purchase or a place.

A portrait in colour sits on a card mount: a pale margin with a ruled line, drawn inside the portrait's own box (`Portrait` in portrait.tsx, `--pt-mount`, `--pt-line`, `--pt-rule`), so no page has to leave room for it or draw a border of its own. Somebody cut out and stood in a scene is `live`, and has none. What a player leaves out of the portraits (hats, things held up, the room behind, the mount itself) is in `src/ui/portraitstyle.ts` and is chosen in Settings; a new thing to draw on somebody needs its `Part` in `partOf`. Hiding never changes the story. Where somebody is trying a thing on, pass `show`, so that it's drawn whatever is hidden.

## 5. Figures
`<Strip>` for figures (one a page at most), `<Gauge>` for how much (6px, ink on pencil, red only past where it hurts), `<Pull>` for which way. Hours are round dots; anything else counted is a square. The word sits at the right end of the label, the number is in the hover.

## 6. Things that open
- **Sheet** (src/ui/sheet.tsx): everything short of a play. Three widths (480, 680, 960). Head: what it is about at the left, close at the right, always. Middle scrolls. Foot stays: price, quiet way out, one black button. Escape and a press outside close it unless an answer is owed. Focus goes in and stays in.
- **Letter**: a Sheet of 680 with its drawing, its stamp and its red bar. It keeps the answer: when one is pressed the others fade, a pen line goes under it, and what came of it is written beneath.
- **Stage** (src/ui/v2/stage/): every play by the hour. Fills the window. Head bar, one strip for time or pressure, the set at the left (picture and people, ink), the page at the right (what was said, the answers, what came of it, paper), foot with one main button. Phone: the same, stacked. Two ways out everywhere: "Leave it to them" (played for you) and "Walk away" (lost), with the rest in the hover.
- **The model** (src/ui/block/): a neighbourhood opened from the City's map. A Sheet as wide as the window, the isometric model on ink at the left, the page on paper at the right. It is the one picture that can be worked on directly: its switch puts every name and card on the model itself.

## 7. One home for each fact
Somewhere else it is a line with a link, or it isn't there. Hours and cash: the masthead. Who is waiting on you, what you want, the day's odd acts: The Day. Debts, favours, loans, promises of money: The Ledger. Heir: The House. Police: The Department. Other offices: Seats of Power. Prison people: The Yard. Who runs what: The Family. Wars, yours and theirs: The War Room. Other outfits and what bosses think, and (second edition) this month on the streets, the feuds and the times: Who's Who. Places: The Corner. The dead: The Chronicle. Two pages that answer one question read one function.

## 8. Words
- Capo for a man in an outfit; captain only for police. Outfit (any), family (yours, once it is big), gang (answers to an outfit), crew (a capo's men). Lead (offered), job (under way). Heat, not noise or attention. Regulars, not custom. Favour, loan, promise. "You", never "my". British spelling, no dashes, curly quotes (`typo`).
- 2 hours, 1 hour (never 2h). $1,250; $177 a month; a loss is ($58). 6 days left; until March 1952. 35%.
- Never "press", "click", "tap", "this page", "below" on a page. Name the page as a link.
- One joke a page, in the line under the title or a caption. Never in a head, a label, an aside or a barred reason.

## 9. Phone (under 761px) and hands
One rule: columns become one, tabs scroll sideways in their row, everything pressed is 44px high, type is the same type. Every helper opens on a tap, but a tap on a button presses the button. Contrast 4.5 to 1 for all text.
