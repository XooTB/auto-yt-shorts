# Script guide: how the reference channel writes a short (measured on all 35 of its story shorts, Dec 2026)
Study data: `references/reports/scripts.md` (one row per video, the numbers, the differences); transcripts and videos on the studying machine in `~/shorts/research/ricksclips/`. Private study only:
never copy a script, a story, a character or a joke from it. We copy the **structure and the rhythm**, never the content.
The quotes below are tiny fragments to show a device; a new script never reuses them.

Check every draft with `python3 bin/script_lint.py <project>/SCRIPT.md` (numbers) and the checklist at the end (story).

---
## 1. The idea: an invented story that dramatizes a real mechanism
- **About 30 of 35 scripts invent the people and the plot.** The hero is "he" / "a guy" / "you", the others are roles
  (his boss, the captain, the rival, his buddy, the guards). What is real is the **mechanism**: a physical, mental,
  legal or economic trick that really works (rails expand in heat; oil calms waves; drivers steer toward what they stare
  at; a "separate shop" that buys prize tokens; lotteries sending undercover agents).
- The story is a **demonstration** built so the mechanism decides the ending. The viewer leaves knowing one surprising,
  true thing, learned through a story that is not a lecture.
- Real history is used too (fire-arrow carts, hollow steel observation trees, buying forgiveness), but always told the
  same way: an anonymous man doing one strange thing, with no date and no full name.
- **Honesty rule (ours):** the facts list in SCRIPT.md holds the real mechanism with a source. When the story is invented,
  the narration never claims a date, a place or a real person for it. The reveal may say what is real in one clause:
  "sailors really carried oil just for this", "in real life, lotteries noticed …". A real person is named only when the
  story really happened to them.
- **Picking the mechanism**: it must (1) produce a **visible, physical payoff** (something crashes, flips, explodes,
  floats safely, gets caught), (2) be counter-intuitive enough that the setup looks stupid or impossible, (3) be
  explainable in one or two sentences with an everyday analogy. "X is good for you" facts with no visible payoff fail.

## 2. Pick the archetype (in this order of preference)
Average views per archetype across the 35: **A 15.6 M**, C 8.9 M, D 8.5 M, B 7.4 M, pure fiction 2.3 M.

### A. The mocked oddball (DEFAULT; 4 of the top 10)
A man does something that looks stupid. Everyone mocks him. A rival or the doubters seem to win. The oddity turns out to be
exactly right, usually at the rival's expense.
| Beat | Where | What it does |
|---|---|---|
| 1 Hook | sentence 1 | **Past tense**, one specific, strange action with a number or a vivid object, reason withheld: "He sawed gaps into a railroad every 39 feet." Optional stake in the same sentence ("…with a pirate ship so close behind them he could hear the pirates laughing"). |
| 2 Bridge + setting | 5-15 % | **"You see,"** then switch to the **present tense**: the stakes and the rival in 1-2 sentences (two companies racing; an army marching on the fort; a rich buyer coming tomorrow). |
| 3 Ridicule 1 | 10-25 % | An authority figure (boss, captain, commander, buddy) mocks the act in a **quoted line**, sarcastic and specific to the prop ("are we fighting them or grating cheese?"). |
| 4 Stubborn | right after | "But he won't…" / "But he doesn't even look up." He keeps going; maybe one cryptic line of his own ("Trust the oil."). He NEVER explains. |
| 5 Setback | 25-45 % | The rival / the "normal" way wins first: finishes first, gets the customers, the newspapers mock him, the crowd laughs. |
| 6 Escalation | 35-65 % | 2-4 beats driven by **time markers and numbers** ("In May… By July…", "race after race… by the fifth…"). The prep gets stranger; the doubters gloat (ridicule 2, often the comeback the ending pays off). Plant the detail the ending needs. |
| 7 Mystery | 55-75 % | One question that makes the viewer lean in: "Wait, what's a mirror going to do?", "So, what's in there?" (sometimes as the next ridicule line). |
| 8 Reveal | 60-80 % | **"You see,"** + the mechanism in plain words, usually with an everyday analogy ("Ever blown on a bowl of soup?", "think about the last time your phone slid off a table"). One or two sentences, no more. It can be skipped when the payoff image shows it (railroad). |
| 9 Payoff | last 1-3 sentences | The climax **plays out**: the rival's rail kicks sideways, the wave drops on the pirates' deck, the wire spells out nine. The last sentence is long and lands its image on the final word. Optionally a callback to the ridicule ("…nobody's laughing anymore"). |

### B. The hidden scheme (con, trap, betrayal, inside job)
The viewer follows someone whose plan looks pointless or doomed; the twist reveals who was really playing whom.
- Hook: a strange act with stakes ("He dug a tunnel under his cell, yet it didn't lead out", "He scanned a winning ticket and said 'not a winner'").
- Middle: the scheme runs, an obvious danger approaches (the search, the expert, the counter), a red herring (the wife "sitting in the dark"), a mystery beat ("Wait, practiced?").
- Twist at 75-90 %: the hidden player is revealed (the guards were in on it; the customer was an agent; the buyer was conning the sellers; the burglar is the buyer). A second twist is allowed (she never digs him up).
- Then "You see," + one or two sentences of why it worked, and the last line is the cold irony ("…the house was all hers", "…that's how the dashcam was invented").

### C. The strange phenomenon, dramatized
A place or a group where something keeps going wrong in an absurd way; every fix makes it worse.
- Hook: "If you X, Y" ("If you plant a tree beside an empty road, cars will steer right into it").
- Escalation: fix 1 makes it worse ("the crashes double") → a side character profits (the tow-truck guy with his lawn chair) → the authority tries it and fails too (the sheriff at 15 mph) → a final absurd proof (crashes into the stump).
- Mystery: "So, how does this keep happening?" → "Well, it's called …" + the mechanism → a callback image in the last sentence ("…even when it's just a stump").

### D. The second-person walkthrough (systems, laws, science, "what if")
For a mechanism with no natural hero: the viewer is the hero.
- Hook: a paradox or a dark claim ("X is illegal, yet there's an X hall on every street", "When humans invent X, billions will die and nobody will notice").
- "Imagine …" / "So you …" in the present tense, step by step; the viewer's **inner voice** in quotes ("And you're thinking, wait, I'm getting paid for this?"); a stranger to follow.
- "Here's the weird part." / "The catch?" → the reveal → ending: an aphorism (6-10 words is fine here), a question back to the viewer, or a deadpan advice joke. Run the linter with `--mode D`.
- Keep it ≥45 s of story: the 31-35 s pure explainers were the channel's weakest videos.

**Avoid:** pure fiction with no real mechanism, and long sentimental stories (the two lowest-performing types).

## 3. Sentence craft (the biggest gap in our old scripts)
- **Long, flowing, spoken sentences.** Median ~14 words, typical range 6-30. A short sentence (≤4 words) is a punch,
  used once or twice per script (the reference median: 7 % of sentences). **Never stack fragments** ("Charming. Speaks
  five languages. Professional liar." is our old style and is wrong here).
- **A cause-and-effect chain, not a list.** About half the sentences open on a link word: So, But, Then, And, Because,
  Until, While, Still, Yet, Instead, Meanwhile, Eventually, By (time). Every beat is "but …" or "so …" off the last one.
- Clauses chain with ", and", ", so", ", but", "until", "while", "right as": "…the pendulum swings into a rod, the rod
  snaps the dragon's jaw open, and the ball drops."
- **Tense:** the hook in the past tense, then the body in the present ("He poured oil… His captain grabs him…").
  Second-person scripts stay in the present ("Imagine you …").
- **Plain, spoken English** with contractions, slang-light ("bucks", "a guy", "pal"), no jargon unless the next clause explains it.
- **No dates, no years, no full real names** in invented stories. "Back then" or a decade, at most once.
- **Specific odd numbers and objects** everywhere: 39 feet, 82 holes, 47 scratches, exactly 15 minutes, 300 pounds of
  tattoos, a white suit. Round numbers sound invented; odd ones sound true.
- **Time markers drive the escalation:** "The first night… By the end of the week… By the end of the month…",
  "One, then two, then 30.", "Five minutes go by, then ten…".
- **Exaggeration jokes, 1-2 per script**, invented, quick, inside the narration: "that horse lost a race to the milk
  cart, and it was pulling the milk cart"; "he'd lose a race to the saloon against a guy carrying two beers"; "the
  favorite's so far ahead its jockey is waving to his mom". These do not need a source; the mechanism does.
- **The narrator never comments smugly** ("Big mistake.", "Lesson learned.", "Genius."). The events and the quoted
  characters carry the attitude.
- Every sentence must be drawable: a concrete person doing a concrete thing (the picture illustrates every line literally).

## 4. Quoted lines and our character voices
- Story scripts carry **2-4 quoted lines**: the doubters' ridicule, a gloat, a brush-off, sometimes one cryptic line from
  the hero or a short panic line. They are sarcastic and tied to the prop ("So we're shooting gold into a gold mine?",
  "Did your frogs get hungry again?", "Sir, this is your fifth neck injury this year.").
- **They are structural:** the doubt they voice is exactly what the ending overturns. Ideally the last sentence calls
  one back.
- **Our rule (user):** at least one character line in the character's own voice with a moving mouth. **Use the best
  ridicule line(s) for it**: the 1-2 sharpest mocking lines become `[speaker]` lines in the script table (their own
  Kokoro voice, step 3); the other quotes stay in the narrator's voice ("…and goes, so someone broke in to move your
  furniture an inch?"). A speaker line is 2-12 words.
- A quote is introduced in the flow ("His boss sees the gap and his face goes purple."), never with a stage direction.

## 5. Hooks (sentence 1, 6-31 words, median 14)
The reference uses only these forms. Pick the one that fits; do not invent other openings.
1. **"He [did a strange specific thing]"** (about half): past tense, a number or a vivid object, the reason withheld.
   It can carry a quote: "…and told the Emperor, if this ever falls out, run."
2. **"If you X, (you'll / you'd) Y."** A counter-intuitive consequence: "If you flush the toilet on a spaceship, you'll never make it back to Earth."
3. **A paradox:** "X is illegal in Y, yet …", "It's impossible to …, but …", "If your ship got hit by a cannonball, you'd actually be one of the lucky ones."
4. Rare: "Look at these two X. One's a winner and one's garbage." / a mystery object ("There's a button in the middle of town, and nobody's allowed to press it.") / a direct question.
- **Never**: a place/date opener ("Strasbourg, 1518."), "Imagine a man…" as sentence 1, "How did we get here", a quote-then-who-said-it, a fragment.
- The second sentence starts the story at once (often "You see, …"). No throat-clearing.

## 6. "You see," has two jobs
- **Bridge (≈15 of 35):** right after the hook, it slides into the setting: "He sawed gaps… You see, two companies are racing to build…".
- **Pivot (≈15 of 35):** into the reveal at 60-90 %: "You see, back then, betting rooms didn't find out who won until…".
- Use one or both. Other reveal openers: "Well, it's called …", "That's because …", "Here's the weird part.", "The catch?".

## 7. Endings (the last 1-3 sentences)
- **Stop at the peak.** The video ends on the payoff image or the mechanism's last, surprising consequence. No
  aftermath, no moral, no "to this day", no epilogue.
- **The last sentence is long** (median 17 words, often 20-38) and puts its punch on the final words: "…the perfect
  railroad kicks sideways like a snake, right as a train rolls onto it."
- Common shapes: the climax plays out after the explanation (storm oil, coaster, samurai bomb) · the explanation itself
  is the payoff (the jar's earthquake, target fixation) · the twist line (the buyer is him; the crime was robbing the
  priest) · a callback to the ridicule or the planted detail · an origin reveal ("…that's how the X was invented").
- **D mode only:** a short aphorism ("Because nobody can do nothing forever."), a question to the viewer, or an advice joke.
- **Retired devices** (not in the reference; our old habits): Luckily / Unluckily, the deadpan 2-5-word button
  ("In French, poisson means… fish."), "how did we get here", "the consequence still felt today".

## 8. Plants and payoffs
Plant one or two **specific** details early that the ending cashes in: "exactly 15 minutes" (and then someone forgets
the time), "47 scratches" (and then there are 48), "three short, one long" (the signal they practised), "not one
footprint" (the tunnel underneath), "the guy in the corner looks happier than anyone" (and then he's gone). The plant is
said as a plain detail, never flagged ("remember this").

## 9. Length and pace
- 170-250 words (≈45-68 s at 3.7 words/s); the reference runs 112-295, median ~220. No length limit (user rule), but
  under 45 s the reference's numbers drop.
- 10-20 sentences; one idea per sentence; every sentence moves the story.

## 10. Checklist (judge every draft against it; fix and redraft until all pass)
1. `python3 bin/script_lint.py SCRIPT.md` shows 0 FAIL; every WARN has a written reason.
2. The mechanism is real, sourced, produces a visible payoff, and can be said in ≤2 sentences.
3. Archetype named (A/B/C/D) and its beats are all there, in order, at roughly the right %.
4. Hook is one of the §5 forms, withholds the why, and would make a scroller stop.
5. The hero (A) never explains his plan before the reveal; the viewer sees the prep, not the reason.
6. 2-4 quoted lines; the doubt they voice is what the ending overturns; the sharpest one or two are `[speaker]` lines.
7. Time markers and specific odd numbers drive the escalation; 1-2 exaggeration jokes.
8. One mystery question between 55 % and 75 %.
9. Something planted early pays off at the end.
10. Sentences flow (median ~14 words), the chain runs on but/so/then, no fragment stacks, no narrator smugness.
11. No dates / years / full names unless the story is really theirs.
12. The ending stops at the peak, the last sentence is long and lands on its final words; no moral, no epilogue.
13. Read it aloud in your head at speed: no line that only fills time; nothing the picture would show without the words.
14. Nothing copied from the reference: different mechanism, story, characters, jokes and lines (compare with
    `references/reports/scripts.md`; a mechanism the channel already did is out).
