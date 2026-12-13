# Learnings

Everything learned while making shorts that should carry to the next short **on any machine**. The skill's git repo
is how it travels: pull before a short, commit and push after (`sh bin/sync.sh`).

| File | What goes in it |
|---|---|
| `picture.md` | Framing, staging, readability, props, characters on screen |
| `light.md` | Light presets, sun angles, colour |
| `voice.md` | Narration: Kokoro speeds, the speech check, pacing |
| `audio.md` | Score, sampled band, effects, the mix |
| `tech.md` | Engine and tooling gotchas (Remotion, three.js, renders, QA) |
| `workflow.md` | How the user wants to work: approvals, previews, delivery |
| `shorts.md` | One line per finished short: its story devices, groove, lead instruments, room (so the next one differs) |

Rules:
- One learning per line (a single "- " bullet, no wrapped lines), tagged (date, short). Add new lines at the end; git keeps both sides when two machines add lines (union merge), so never reflow or reorder existing lines.
- Write it so it holds on any machine: no paths, GPU names or OS details (those go in the machine config,
  `~/.config/cartoon-3d-shorts/machine.env`, or in the local memory of that one machine).
- A learning that would change **the look or the sound** (an engine value, a palette, a mix level) is not a
  learning: it needs the user's explicit OK, an engine change, and new style-lock references (`bin/style_check.sh`).
- If a new line contradicts an old one, add the new line saying which one it replaces; do not edit the old line.
