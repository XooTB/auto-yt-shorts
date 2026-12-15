# Engine and tooling
One learning per line (a single "- " bullet, no wrapped lines), tagged (date, short). Add new lines at the end; git keeps both sides when two machines add lines (union merge), so never reflow or reorder existing lines.

- (bridge) Kenney nature-kit materials are teal: recolour them by material name in build.ts.
- (bridge) Cameras end up inside houses: the sight-line culler in build.ts/world.ts removes anything blocking any camera ray.
- (bridge) Ink in the same merged effect pass as DOF gets overwritten. Ink must be its own pass before the blur.
- (bridge) Pixel-sized post parameters must scale with resolution: stills are at 0.5, the final at 1.333. R3F clamps dpr to >= 1, so --scale 0.5 stills still render a 1080x1920 buffer.
- (bridge) Disk: every Remotion bundle copies public/ into the temp folder and never deletes it; 60+ GB once filled a system drive and a render died with ENOSPC. stills.mjs and build.sh keep bundles in a folder of the project only (out/remotion-tmp, or REMOTION_TMP/<slug>), build.sh deletes it; after many stills delete it when nothing renders; never sweep a shared system temp folder without asking.
- (bridge) Remotion writes a silent audio track: mux with -map 0:v:0 -map 1:a:0.
- (bridge) Scratch .ts files inside out/ break tsc: name them .txt.
- (bridge) Rough timing: 2K renders ~4 fps (about 10 min for 67 s); stills at 0.5 take 3-10 s each after a ~40 s bundle.
- (bridge) Film grain at 2.5 % made the 2K file 910 MB instead of ~250 MB and turns to mush on YouTube; the reference has none. Keep it off.
- (2026-11-15, mansa-musa) @react-three/postprocessing 3 builds its composer one render late, so Remotion captured blank frames: engine/Short.tsx holds each frame with delayRender until the pass list is stable, then calls advance(). Never remove that block; it is also why the package versions are locked.
- (2026-11-15, mansa-musa) The skill ships no Kenney GLBs: vegetation (prop(b, {}, "tree_oak" | "tree_fat", ...)) and house() work with an empty kit; any other Kenney prop silently vanishes.
- (2026-12-13, emu) To iterate on story drawings without Remotion, bundle a scratch TS that draws them with the Pen API on one big canvas (node_modules/.bin/esbuild file.ts --bundle --format=iife), open it in a browser and save the canvas: seconds per round instead of a bundle + stills.
- (2026-12-13, rats) Before rendering stills, check framing by numbers: visible half-width at a subject = distance x tan(fov/2) x 0.5625 (9:16, vertical fov); a 0.45 m rat at 1 m with fov 30 is wider than the frame. Lens looking down +x: screen-right is +z (right = forward x up).
- (2026-12-13, rats) Sheet.tsx is a fixed 2400x3000 page: about 20 entries silently cut off the silhouette and wide-shot rows; group small drawings into strip entries.
- (2026-12-14, audit) scripts/framing.mjs runs story.ts cameras + scenes.ts staging in Node (esbuild bundle, stub document) and projects every card: it found the same off-screen subjects the emu and rats still rounds found by vision, in 0.4 s. Head estimates assume the adult build; a face-cut finding on a kid or seated person is worth one still.
- (2026-12-14, moose) The drawing lab without Remotion: chrome-headless-shell --screenshot hangs on this machine; open the esbuild-bundled scratch page in the browser tool and save canvas.toDataURL() instead (seconds per page). Put a bbox of non-background pixels in document.title to catch clipping at the canvas edge by numbers.
- (2026-12-14, moose) A cast too big for the fixed Sheet page: sheet.ts exports PAGES of strip entries and picks one with getInputProps().page, rendered with PROPS='{"page":n}' COMP=Sheet node scripts/stills.mjs out/sheet_p<n>_ 0 1.
- (2026-12-16, holes) Moving 3D set pieces (planes, vehicles): sets.ts may export animate(sets, shotId, t), which engine/world.ts calls every frame right after picking the visible set; build each vehicle as its own THREE.Group (Batch.build into it), clone variants once and toggle .visible / move them per shot there, and export the path functions so story.ts cameras and scenes.ts cards track the same positions.
- (2026-12-16, holes) A flying shot needs no moving camera rig: keep the aircraft still high in its set and scroll the ground group backward in animate(); clouds as cards streaming past sell the speed (skip any within ~60 m of the lens or they fill the frame).
- (2026-12-16, holes) An interior (hangar) under the global sun goes dark: build the roof in its own Batch and call build(parent, false) so it casts no shadow; the inside then reads as skylit.
