# Seedwork deck — NOTES
workflow: new-plain · last phase: finish
Start file: family/harvest-light/seedwork-harvest-light.pptx -> start.pptx; template/ and unpacked/ unpacked from it. Preview: preview.pptx; render renders/storyboard-1/.

## Families
- harvest-light: library template `photographer_pitch_deck` (18 slides), recolored. File: family/harvest-light/seedwork-harvest-light.pptx (js next to it).
  Palette: paper F4EFE6, forest 1E6B3A, sage A3B18A, ink 1F2A22. Fonts: Fraunces (headlines), Inter (body), Sacramento (template script accents).
  Custom slides: slide1 (title, half-bleed photo right), slide14 (half-bleed photo left + Android phone + headline right).
- night-garden: library template `green_energy_company_intro_pitch` (30 slides), recolored. File: family/night-garden/seedwork-night-garden.pptx.
  Palette: page 13291C deep forest, panels 0B1A12, leaf 7FBF6A, gold D9A441, text F2ECDF. Fonts: Space Grotesk bold (headlines), Manrope (body).
  Custom slides: slide1 (title, photo right third, gold circuit-dot motif kept), slide9 (full-bleed photo + dark scrim, headline bottom-left, Android phone right).
- Shared parts: family/seedwork-parts.js — seedMark (green rounded square + cream sprout), androidPhone (Pixel-style: punch-hole, right-edge keys, gesture pill, app screen in Inter on F4EFE6), photoSlot.
- Photos: placeholder gradients assets/ph-warm.jpg, assets/ph-night.jpg (image generation failed twice). Real Zimbabwe photos in build.

## Layout catalog (start.pptx, Harvest Light, 18 slides)
- title half-bleed: slide1.xml; logo mark, serif wordmark, tagline left, photo right half, green footer band
- contents tiles: slide2.xml; headline + 6 small captioned photo tiles on diagonal sage panel
- intro photo + text: slide3.xml; headline + 2 paras left, two stacked tilted photo cards, name/role sign-off
- scattered collage: slide4.xml; centered headline + short para, 5-6 tilted photo frames around it
- three quotes: slide5.xml; title + three photo cards each with a quote
- hero frames: slide6.xml; headline + para left, three large tilted photo frames right
- wide panel + caption card: slide7.xml; headline left, wide photo panels right, location caption card
- 2x2 photo grid + card: slide8.xml; headline, caption card, 4 portrait frames
- profile + progress bars: slide9.xml; headline + para + 3 labeled progress bars left, framed photo card with price label right, sage diagonal
- three rings + collage: slide10.xml; headline + para + 3 percentage rings left, 4 tilted frames top-right on sage band
- diagonal photo strip: slide11.xml; headline + para left, tilted frame strip right
- panel collage: slide12.xml; headline + subhead left, 1 wide + 1 tall + 2 small rounded photo panels right
- map with pins: slide13.xml; headline left, US map with 3 pins
- half-bleed photo + Android phone: slide14.xml (custom); photo left half, Pixel-style phone across the seam, kicker + 2-line headline + note right
- device screen: slide15.xml; headline left, large dark tablet/laptop-screen frame right
- three columns big numbers: slide16.xml; 3 pricing columns with big figures and lists
- contact + info strip: slide17.xml; headline + para, 2 photo frames, 4-column info strip
- thank-you big frame: slide18.xml; big serif headline, two large tilted photo frames, sage band bottom

## Final deck (finish, 3 Dec 2026)
Final pptx: seedwork-deck.pptx (cleaned, 11 slides, 14.5 MB). Google Slides (hardbody): https://docs.google.com/presentation/d/1zUv8kxitcFGZu5XWu_8qHBSW8ImjQ70exmzaBmdHHGM/edit
Order: 1 Trust (Evan) · 2 #ThisFlag (Evan) · 3 The problem + Harare stats (Evan) · 4 Meet Seedwork (Tyler) · 5 Neighbours speak (Teammate A) · 6 The community brain (Tyler) · 7 Plant a seed (Tyler) · 8 Everyone grows it (Tyler) · 9 One year at Hills, simulated (Tyler/teammate) · 10 Why this holds, 74% vs 48% (Teammate B) · 11 Close (Evan).
Build scripts (run in order on a fresh unpack of start.pptx if a rebuild is ever needed): gif_prep.py, g2_build.py, g3_build.py, g4_build.py (g2 includes g1's helpers; g1_build.py is superseded).
Checks at finish: 11 slides, no template slides left; notes on all 11; 5 GIFs (slides 5, 6, 7, 8 x2) embedded and survive Google conversion byte-identical; credits on all photo slides (1, 2, 3, 4, 5, 11); SIMULATED tags on 4-9; check-overlap clean; validate OK.
Design: Harvest Light; Fraunces headlines, Inter body; paper F4EFE6, forest 1E6B3A, sage A3B18A, ink 1F2A22, muted 5A6157. Phones are shape-built Android frames; fades are PNG overlays (LibreOffice and Google both drop alpha gradients).


---
# notes/g1.md
# g1 (slides 1-3) build notes
Slide files: 1 = slide6.xml, 2 = slide10.xml, 3 = slide3.xml. Built by g1_build.py (it rewrites those three slide spTrees, their rels and notes). Media: ppt/media/g1-s1.jpg, g1-s2.jpg, g1-s3.jpg (copies of assets/).
Layouts after rework: 1 = full-bleed photo + top cream gradient + 2-line serif line; 2 = full-bleed street photo + forest band with three big numerals; 3 = cream left text + half-bleed portrait right.
Render: renders/g1-2/.

## Facts and sources
- Slide 1: no stat. Notes TODO: swap in trust stat if found (Afrobarometer).
- 4 of 32 ambulances working, City of Harare, Nov 2024: https://www.zimlive.com/city-of-harare-has-4-ambulances-proposes-us1-emergency-services-levy/
- 219M litres (219 ML) of raw and partly treated sewage discharged by Harare daily (EMA), Lake Chivero deaths: https://www.voanews.com/a/sewage-polluted-lake-water-kills-rhinos-other-wildlife-in-zimbabwe/7905685.html ; https://www.heraldonline.co.zw/council-pumps-raw-sewage-into-lake-chivero/
- Up to 18 hrs daily power cuts, 2024: https://www.theeastafrican.co.ke/tea/news/southern-africa/zambia-and-zimbabwe-face-dark-days-ahead-4750548 ; Harare up to 20 hrs: https://theobserverzim.co.zw/2024/11/14/zesa-speaks-on-16-hour-daily-load-shedding-situation-to-get-worse/
- #ThisFlag: video 19 Apr 2016, stay-away 6 Jul 2016, arrest Jul 2016: https://en.wikipedia.org/wiki/2016%E2%80%932017_Zimbabwe_protests ; https://en.wikipedia.org/wiki/Evan_Mawarire

## Photos (all Wikimedia Commons; credit line on slide + notes)
- assets/s1-congregation-familyofgod-2013.jpg: "Her-Chit worship team", FirenziZim, 2013, CC BY-SA 3.0, https://commons.wikimedia.org/wiki/File:Her-Chit_worship_team.jpeg
- assets/s2-mbare-maze-harare.jpg: "Mbare's maze", Yann Macherez, 2017, CC BY-SA 4.0, https://commons.wikimedia.org/wiki/File:Mbare%27s_maze.jpg
- assets/s3-evan-mawarire-oslo-2017.jpg: "Evan Mawarire", Oslo Freedom Forum / Reka Nyari, 2017, CC BY-SA 4.0, https://commons.wikimedia.org/wiki/File:Evan_Mawarire.jpg

## Fix pass (renders/g1-4)
- Slide 2: the gradient-alpha shapes were replaced with one PNG overlay (ppt/media/g1-s2-fade.png, copy in assets/g1-s2-band-fade.png). It covers y=3.0-7.5in: forest 1E6B3A fades from 0 to about 92% opacity with a smoothstep over 1.55in, then stays solid. Seam is gone in the render.
- Slide 1: the credit moved to the top right over the cream tent fade (Inter 8pt, 5A6157).

## Defects left
- ph-warm.jpg / ph-night.jpg are still in assets/ (from the family phase), and these slides no longer use them.

---
# notes/g2.md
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

---
# notes/g3.md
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

---
# notes/g4.md
# g4 build notes (slides 9-11) + SIMULATED DATA tags on 4-5
Regenerate: gif_prep.py -> g2_build.py -> g3_build.py -> g4_build.py. Render: renders/g4-2/ (grid.jpg = full deck).
- 9 (slide16): forest background, "SIMULATED · ONE YEAR" tag, "One year at Hills Community Church.", 231 voices / 16 seeds / 74 milestones / 3 wins (Fraunces 96), Nostr line "The record lives with the community, not on one man's phone." No phone, no diagram.
- 10 (slide17): "The trust is already there. / Seedwork gives it somewhere to go." Two bars: religious leaders 74%, police 48%. Travel line "Any congregation. Any country where the pulpit outranks the state." Small source line. No ask.
  Checked in the Afrobarometer PDF (Q37L 34.0+40.0=74.0; Q37G 29.3+18.3=47.6): https://www.afrobarometer.org/wp-content/uploads/2024/10/ZIM.R10-Summary-of-results-Afrobarometer-31Oct24-rev-1nov25.pdf
- 11 (slide18): full-bleed photo, PNG forest corner fade bottom-left, small Seedwork mark (copied from slide 4's logo shapes, scaled), wordmark and tagline in small type, credit bottom-right. Evan's close draft in the notes.
- Slides 4 and 5: "SIMULATED DATA" tag added (slide 4 under "— Evan Mawarire"; slide 5 under the headline).

## Photo
- s11: "Women singing in Buhera, Zimbabwe", July 2016, Allison DiVincenzo / USAID Zimbabwe, public domain. https://commons.wikimedia.org/wiki/File:Women_singing_in_Buhera,_Zimbabwe_(36938576662).jpg -> assets/s11-women-singing-buhera.jpg. Adults only. Rural Buhera, not Harare.

## Defects left
- Slide 1: notes still carry "TODO: swap in trust stat if found". The stat is now verified (74% religious leaders, June 2024) and is on slide 10. Decide whether slide 1 keeps the plain line.
- Slide 11 photo is a community gathering, not a church service.
- Slide 9: "231" sits close to its column rule; it's readable and doesn't touch.

---
## Defects left (finish)
- GIFs animate only in present mode; editor thumbnails, PDF exports and the box renders show frame 0 (chosen to be a good still).
- No Google Slides thumbnail tool on the hardbody connection; checked Google's own pptx re-export instead (renders/google-1/contact.jpg matches the box render).
- Theme fonts Calibri/Arial are referenced only by masters/placeholders with no visible text.
- Slide 11 photo is a rural community gathering (Buhera), not a church service.
- Slide 5 photo has a small seated child in the crowd (not in focus).
- App headers read "Since 2025" next to the one-year figures.
