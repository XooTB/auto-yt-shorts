# Light and colour
One learning per line (a single "- " bullet, no wrapped lines), tagged (date, short). Add new lines at the end; git keeps both sides when two machines add lines (union merge), so never reflow or reorder existing lines.

- (2026-11-16, cake) sunAz is measured from the shot camera's forward axis: ~6 = backlit (everything goes purple and flat), ~140-150 = warm front light for golden shots, ~120-130 by day.
- (2026-11-17, geese) The engine has a "night" light (moonlit blue) and an optional moon disc per shot: ShotDef.moon = [az, el, size] in camera-relative degrees. A first try with lit ~0.6-0.7 still read as day; night needs lit about [0.36, 0.45, 0.82], a navy sky and world saturation ~0.8.
