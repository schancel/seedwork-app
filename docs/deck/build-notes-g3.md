# g3 build notes (slides 6-8) + slide 5 headline + order cleanup
Run order to regenerate: python3 gif_prep.py (it rebuilds the loop GIFs from app-repo) -> python3 g2_build.py -> python3 g3_build.py. g1_build.py is superseded.
Final order (11 slides): 1 slide6 trust · 2 slide3 #ThisFlag · 3 slide10 problem + stats · 4 slide1 Meet Seedwork · 5 slide14 Neighbours speak · 6 slide15 Brain · 7 slide9 Plant · 8 slide12 Grow · 9 slide16 One year (template) · 10 slide17 Why this holds (template) · 11 slide18 Close (template).
Removed from sldIdLst: slide4.xml (old "Pastors' power" template; office pptx clean drops it at finish). There's no separate stats-only slide: the g1 stats slide (slide10) was rebuilt in place as slide 3, so only one copy exists.
Slide 5 headline changed to "Anyone can speak. / The pastor listens." (kicker and GIF unchanged).
Render: renders/g3-3/ (slide 8) and renders/g3-2/ (slides 5-7, plus grid.jpg of the deck).

## Media (seedwork-app, branch cursor/seedwork-mvp-e1e6, commit be3bf46)
gif_prep.py: removes the black fade-in/out frames, rotates the loop so frame 0 is a good still, and re-encodes with ffmpeg palettegen. Same frames; no pixel edits.
- s6 browser: deck-assets/clips/brain-desktop.gif -> assets/app-brain-desktop-loop.gif (starts at original frame 100, the settled graph) -> media g3-s6-desktop.gif
- s6 phone: deck-assets/stills/brain-phone.png -> assets/app-brain-phone.png -> g3-s6-phone.png
- s7 phone: deck-assets/clips/plant.gif -> assets/app-plant-loop.gif (starts at frame 45, "Set the harvest goal") -> g3-s7-app.gif
- s7 card: crop of ux-screens/android/seed-story.png rows 2452-3800 (milestone ladder, Budiriro sewer burst) -> assets/app-seed-story-ladder-crop.png -> g3-s7-ladder.png
- s8 right phone: deck-assets/clips/jump-in.gif -> assets/app-jump-in-loop.gif (starts at frame 59, after "I'm in") -> g3-s8-app.gif
- s8 left phone: deck-assets/clips/grow.gif -> assets/app-grow-loop.gif (starts at frame 49, "This step worked.") -> g3-s8-grow.gif
- s5: voice loop re-encoded by the same script (1.05 MB, down from 5.3 MB) -> g2-s5-app.gif
Numbers on slide 8: 140 / 74 from the app's real strip (ux-screens/android/neighbours-strip.png: "Neighbours did 140 tasks · Steward did 74").

## Defects left
- GIFs animate only in present mode; renders show frame 0.
- The app screens show "Since 2025" in their header (with one-year counts: 231 voices, 105 hands, 74 milestones, 3 wins). Fine for one year; flag it if the demo year should read differently.
- "SIMULATED DATA" tags are on slides 6-8 only; slides 4-5 also show demo screens and have no tag (outside g3).
- Slide 8: on the in-app jump-in screen, the small "Neighbours did 4 tasks · Steward did 2" is that one seed's count, not the 140/74 total.
