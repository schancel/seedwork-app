# g2 build notes (reorder + slides 3-5)
Script: g2_build.py. It runs after g1_build.py and replaces it for slide10 and slide6: don't rerun g1_build.py on its own, or slide 3 and slide 1's PNG cream fade go back to the old versions.
New order (presentation.xml): 1 slide6 (trust), 2 slide3 (#ThisFlag), 3 slide10 (problem), 4 slide1 (Meet Seedwork), 5 slide14 (Neighbours speak), 6 slide15 (Brain), 7 slide9 (Plant), 8 slide12 (Grow), 9 slide16 (One year), 10 slide17 (Why this holds), 11 slide18 (Close), 12 slide4 (old "Pastors' power", not in the v2 order; parked last, to cut at finish).
Render: renders/g2-4/.

## Slides
- 3 (slide10): problem line in Fraunces 40pt over a PNG cream fade (media g2-s3-cream.png); stats band smaller (54pt numerals, 15pt labels) over the forest fade PNG; Harare 2024 tag right-aligned above the band. Same three sourced stats and URLs in the notes.
- 4 (slide1): kept the family logo mark, wordmark, tagline, "— Evan Mawarire" and the footer band; replaced the placeholder photo with Dawn in Highfield; Android phone (shapes: dark rounded body, side keys, punch-hole, rounded screen) with the real congregant-home screen.
- 5 (slide14): rebuilt. Epworth outdoor worship photo left half, phone with the real voice.gif across the seam, kicker + 2-line headline right, sage strip.
- Slide 1 (slide6): the alpha-gradient shape was swapped for a PNG cream fade (g1-s1-cream.png) so it renders the same in LibreOffice and Google. Nothing else changed.

## App assets (seedwork-app, branch cursor/seedwork-mvp-e1e6, commit be3bf46)
- Slide 4: ux-screens/android/congregant-home.png (1082x2636) -> assets/app-congregant-home.png -> media g2-s4-app.png. Shows "231 neighbours have spoken" (one-year figure); no three-year counters.
- Slide 5: deck-assets/clips/voice.gif (360x800, 122 frames) -> assets/app-voice.gif. Deck copy assets/app-voice-loop.gif (media g2-s5-app.gif) has the same frames with the 4 black fade-in and 5 fade-out frames removed, and the loop starts at original frame 52 ("What needs fixing?" with "Sewage is in the lane again." typed). No pixels edited. Still for reference: deck-assets/stills/voice.png -> assets/app-voice.png.

## Photos
- s4: "Dawn in Highfield Harare 1", Achitate, 2015, CC BY-SA 4.0, https://commons.wikimedia.org/wiki/File:Dawn_in_Highfield_Harare_1.jpg -> assets/s4-dawn-highfield-harare.jpg
- s5: "Epworth, KwaChiremba (Zimbabwe) - 1", outdoor worship near Epworth, René Edward Knupfer-Müller, 2018, CC BY-SA 4.0, https://commons.wikimedia.org/wiki/File:Epworth,_KwaChiremba_(Zimbabwe)_-_1.jpg -> assets/s5-epworth-kwachiremba-worship.jpg

## Defects left
- Slide 5: a small seated child sits in the crowd (lower centre). The face is tiny and not the subject, but if Tyler wants zero minors, swap the photo.
- Slide 5: GIF plays only in present mode; static renders and thumbnails show the first frame (the typed voice).
- Slide 4: the screenshot is 1082x2636 (taller than the 2402 stills), so this phone is a little taller than the slide 5 phone.
- Slide 12 (slide4.xml) is still template content, parked at the end.
