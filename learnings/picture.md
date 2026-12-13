# Picture: framing, staging, readability
One learning per line (a single "- " bullet, no wrapped lines), tagged (date, short). Add new lines at the end; git keeps both sides when two machines add lines (union merge), so never reflow or reorder existing lines.

- (bridge) **A swing drawn as one rope that disappears behind the kid reads as a HANGING.** Always two ropes to a wide plank with the kid between them, and a frame whose legs clear the arc (A-frame at each end).
- (bridge) Props or flotsam closer than ~2 m to a lens become huge cut-off blobs at the frame edge. When a camera moves, re-check every prop near its new position (the river cameras moved into the floating hats).
- (bridge) A foreground bush cut by the frame edge reads as a "green ball"; a foreground prop must be recognisable or gone.
- (bridge) Flags: red + yellow star/diamond reads as Vietnam's. Use a period-correct flag (St George's cross for England 1831).
- (bridge) Painted signs lit by a side sun go grey-blue and unreadable: give the sign face an unlit material.
- (bridge) Golden rim light done as an offset outer copy turns every hat into a picture frame: inner rim only, head/torso only.
- (bridge) Balcony/railing rails at chest height through characters: put the lens ~2.5 m up so rails cross legs, not torsos.
- (bridge) Flat holds read as freezes in QA (frozen span >= 12 f): every hold needs a creeping push-in.
- (2026-11-16, cake) Vertical 9:16 frames are narrow: at 5 m from the lens (fov 40) the visible half-width is only ~1.1 m, so crowds, icons and two-shots need tight spacing (two people ~0.9 m apart, lens ~5 m back).
- (2026-11-17, template) With the lens looking down +z, +x is screen-LEFT. A character handing something to a partner on screen-left needs a mirrored card (person(..., flip = true)) so the prop arm points at the partner, and handAt(..., flip = true) for the prop.
- (2026-11-17, geese) A cliff built as one big box reads as a wall: give a hill sloped shoulders (scaled hemispheres at its sides and back) and paint rock as big irregular slabs at a large texture tile (~22 m per tile); the stoneHD block texture reads as brick in daylight.
- (2026-11-17, geese) Raised bird wings drawn as long strips read as sheets of paper or crystals; draw them as rounded fans with a scalloped outer edge and a darker far wing.
- (2026-11-17, geese) A character popping up at the side of a vertical frame is lost at the edge (the Gaul over the cliff edge): frame the point between the two actors, not the one who moves first.
- (2026-11-17, geese) The engine has new Roman pieces: hat "galea" (bronze helmet, crest colour in Outfit.cap) and held items "sword", "shield" (a scutum, use ["hold","shield"] then ["give","shield",k] for a shield bash), "spear", "cup".
- (2026-11-17, geese) Inked smoke cards over a distant city read as stacked plates and drift across whatever is on the skyline (the temple on the hill): in wide shots let flames alone say "burning".
- (2026-11-17, geese) A wide held item (the shield) on a fully extended "give" arm runs past the 600-unit character canvas and gets cut flat: keep ["give", item, k] at k <= ~0.2 for wide items and sell the push by moving the whole card forward instead.
- (2026-11-17, geese) Replaces the line above about k <= 0.2: even a short "give" reach plus a body tilt still clipped the shield by a few pixels. For wide held items use ["hold", item] only, a tilt of 3 degrees or less, and move the whole card forward for the push.
- (2026-11-17, geese) Replaces the line above about rounded fans: fans read as floating clam shells. A raised cartoon wing that works: rooted at the shoulder, a smooth leading edge to the tip, 4 rounded feather fingers along the trailing edge swept back toward the tail, far wing darker and drawn behind the body, near wing over it (geese roles.ts fxGoose).
- (2026-12-13, emu) In 9:16 the visible half-width is distance x tan(fov/2) x 0.5625 (about 1 m at 5.5 m, fov 36): side characters placed 1.3-1.8 m off the look point were simply off-screen in four shots. Check every actor's sideways offset against that number before rendering stills.
- (2026-12-13, emu) Animals or people placed just behind a vehicle card read as riding in it (emus "in" the truck bed): put overtaking runners on the lens side of the vehicle, or well behind it.
- (2026-12-13, emu) The engine has hats "slouch" (Australian slouch hat, left brim pinned up with a rising-sun badge, colour Outfit.cap), "bush" (same felt hat, brim down) and "peaked" (officer's service cap, band colour Outfit.trim).
- (2026-12-13, emu) A side-view animal card that must also face the lens works best as one drawing with a face flag (head turned front: two eyes, short beak) on the same body; mirror the whole card for the other direction (emu roles.ts fxEmu).
- (2026-12-13, audit) The engine now has animals (engine/animals.ts: bird / beast presets, animal() to stage them) and a set kit for non-European places (flatHouse, hut, fence, windpump, waterTank, shed, hill; sand / dirt / dry grass / crop grounds): build the setting the research shows, not the first short's green European town.
