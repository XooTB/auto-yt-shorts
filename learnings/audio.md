# Sound
One learning per line (a single "- " bullet, no wrapped lines), tagged (date, short). Add new lines at the end; git keeps both sides when two machines add lines (union merge), so never reflow or reorder existing lines.

- (2026-11-16, mansa-musa) Calling a Lemo sampler instrument from a pack that is not installed (only vsco2ce and vcsl are standard) starts a ~400 MB download: keep LEMO_FETCH=0 (the machine config sets it) when exploring instruments.
- (2026-11-17, geese) A believable goose honk from scratch: ~15 harmonics at 330-430 Hz bending up ~12 % and back over 0.15-0.26 s, formant boosts at ~1150 and ~2600 Hz, a 55-80 Hz rasp (geese audio/fx.py honk_snd); a "car alarm" is the same honk alternating two pitches every 0.25 s.
- (2026-12-13, audit) Bridge, cake and emu all scored a 2/4 tuba-snare-fife march in the same "hall" reverb, so every short sounded alike: write a music brief per story (groove, tempo, leads, room from audio/grooves.py) and differ from the last 2-3 shorts in learnings/shorts.md.
- (2026-12-13, audit) sampled.py's level match reads only a note's first 0.3 s, which boosted slow-speaking soft bowed / reed takes ~15 dB; held strings and winds (bowed, wind) measure their loudest 0.4 s instead (_held). The old band path is unchanged (style lock).
- (2026-12-13, audit) The library's modelled banjo / guitars (pluck.py) need numba (its music tier, not installed by default); without it sampled.modelled / strum fall back to the sampled strumstick. Ask the user before installing.
