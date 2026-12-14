# Lore build queue (user is out; do not lose these)

From the last hour of prompts, in order received:

- [x] Theme parks on Yas with REAL bus legs, not taxi-only (`e0441eb`)
- [x] `themepark` + `pricey` vibe tags, budget slider raised to AED 400
- [x] Boss Fight renamed Combo everywhere a player can see it
- [x] Whole of Abu Dhabi emirate, Al Ain included → region picker (`793980d`, `423e10e`)
- [x] Mussafah spots, south of the old map bounds (`1b6e2ee`)
- [x] Al Qana premium spots: the aquarium and Adrenark, by bus 110 (`1b6e2ee`)
- [x] Niche aesthetic / fun cafes as spots (`c51c1ce`)
- [x] Onboarding: age + crew on first visit, two taps (`6f5c7b6`)
- [x] UI inspiration: 10 apps + 10 software + 10 websites to pick from
      → https://claude.ai/artifact/C84YsVgx2635mbkkmjnycq
- [x] Republish the live artifact (v24, in step with the repo)
- [x] Duplicate the app: built as `#demo` on the same URL instead of a second
      copy of the file, which would diverge within a week. The demo link opens
      a night already lived in (5 spots explored, 3 Lore Book entries) and
      writes nothing to the viewer's browser, so a pitch never touches anyone's
      own book. ASSUMPTION — say the word if the two builds should differ in
      more than seeded content.
- [ ] Visual redesign — only AFTER the user picks the UI
- [x] Slides: pitch deck → https://claude.ai/artifact/Nnud2uFDbSfV3eeYk6HPW7 (PRIVATE, share it)
- [x] Website: landing page → https://claude.ai/artifact/VH4afUQp55p2FVTJRr2oRy (PRIVATE, share it),
      source `site/index.html`, also built into `dist/site/` for Netlify
- [x] The whole Abu Dhabi emirate, not just the city and Al Ain: third region Al Dhafra
      (hub Madinat Zayed Bus Station, line X71 to Mirfa and Liwa, Moreeb Dune by cab)
      plus Baniyas on the mainland by bus 402. 83 spots now.
- [ ] Later, on the user's word: the same treatment for the other emirates

## Researched and deliberately not added

- **Masdar City / Luma Cafe** — Rome2rio puts it at 2h 9m each way by bus from
  Abu Dhabi Bus Station. That eats a 4pm-to-10:30pm window on its own.
- **Nolu's Cafe (Al Bandar), Milestones Coffee (Khalidiya)** — real places with
  real coordinates, but no bus line could be verified to either, and the user
  does not want taxi-only spots.
- **Pixoul Gaming (Al Qana)** — alqana.ae listed it temporarily closed.
- **Last Exit (Jebel Ali Hills)** — Dubai emirate, 91 km, no bus, off the map.
  Asked the user twice (skip / flag / extend the map); never answered.

## Answered 14 Dec 2026

1. **Last Exit** — flagged off the map. Too far, and reaching it means going to
   Dubai. It stays in the not-added list and never becomes a spot.
2. **Photo cap** — raised from 3 to 20 per entry. Three stay on screen and the
   rest fold into a drop-down. Twenty ~800px JPEGs is roughly 1.5 MB in
   localStorage, so a browser with several full entries will hit the quota; the
   app already refuses the add and says so rather than losing anything.
3. **`family` tags** — left to judgment. Mina Zayed and the Gold Centre stay
   tagged family: both are public markets with families in them on any evening.
4. **Pitch build vs personal build** — they do need to differ. The pitch build
   is the one that goes out for money and keeps the whole emirate. The personal
   build is narrower, because the user is not travelling the whole UAE. Not
   built yet: decide the cut (probably a region whitelist plus a max travel
   time) once the UI direction is picked.
5. **Baniyas** — stays in.

## Open

- Visual redesign — only AFTER the user picks a look direction:
  https://claude.ai/artifact/C84YsVgx2635mbkkmjnycq (8 live, animated directions)
- The narrower personal build (see 4 above).
- The deck and the landing page are still PRIVATE: share them from each page's
  Share menu.
