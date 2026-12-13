# Voice
One learning per line (a single "- " bullet, no wrapped lines), tagged (date, short). Add new lines at the end; git keeps both sides when two machines add lines (union merge), so never reflow or reorder existing lines.

- (2026-11-16, cake) Kokoro at speed 1.36 swallows words. To hit ~60 s, set speed per line: 1.36 only where the speech check passes, 1.2-1.24 elsewhere.
- (bridge) The speech checker mishears too ("four across" heard as "for a cross"): listen (ask the user) before rewriting a line marked DIFF.
- (2026-12-13, emu) Speed 1.38 swallowed words on 8 of 22 lines ("In come" -> "and come", "mounts a" -> "amounts of"); 1.22-1.3 passed everywhere. The checker compares digits literally, so every line with a number needs "asr" with digits; it also merges "Day one. Fifty" into "150" and hears "Enter" as "Inter" (real takes, fine).
- (2026-12-13) Replaces the "to hit ~60 s" aim in the cake line above: there is no target length; choose Kokoro speeds for clarity and pace, not to reach a duration.
- (2026-12-14, skill) Character lines (a side character's snide aside in its own Kokoro voice) are stitched by make_voice.py: level-matched to the narrator's median line, 5 ms fades, a 0.24 s pause at each change of speaker. Judge the join by listening in context (the user), not the take alone.
- (2026-12-14, audit) Replaces the "every line with a number needs asr" part of the emu line: make_voice.py now accepts numbers in any spelling (1932 / nineteen thirty-two / 10,000), British spellings and the line's text as well as its say, asks the best cached bigger whisper model (large-v3-turbo here) before failing, and retries a failing line 0.08 slower (min 1.1), saving the speed that passed. The whole emu script passed with no asr fields in one 30 s run.
