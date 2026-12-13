# Working with the user
One learning per line (a single "- " bullet, no wrapped lines), tagged (date, short). Add new lines at the end; git keeps both sides when two machines add lines (union merge), so never reflow or reorder existing lines.

- (bridge) Sub-agents cannot write report files in this harness: ask them for a <=150-word final message and save it yourself to out/<name>/<n>/REPORT.md.
- (2026-11-17) Preview before the final render: when a short is built, stop, start Remotion Studio (npm run studio) in the background, give the user the URL, wait for their notes (timestamps or frames), fix them, and run the final render only after they approve. (VideoHub was evaluated and does not fit: it only previews plain HTML pages with a synchronous renderOut(t), not Remotion + R3F.)
- (2026-11-17) The user works on more than one machine and wants every learning to travel both ways through the skill repo, with the video style never changing: record learnings here (not in local memory), pull before and push after a short (sh bin/sync.sh).
- (2026-12-13) No length limit for a short: storytelling comes first. The story must be quick-paced and entertaining; if it is, the length does not matter. Never pad or squeeze a script to hit a duration (this replaces any 55-70 s target).
- (2026-12-13, audit) Story choices of the first short (Luckily/Unluckily double line, callback ending, swing analogy, marches) had become a template; SKILL.md step 2 now has a hook / turn / explainer / ending menu, and learnings/shorts.md logs what each short used so the next one differs.
