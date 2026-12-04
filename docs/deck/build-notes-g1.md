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
