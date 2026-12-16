# Lore

A sidequest generator for friend hangouts in Abu Dhabi. Tell it how many people are out, when you have to be home and what you can spend. It picks a niche spot, gives you the real bus route there and back, and hands you a game to play when you arrive. Finished quests clear the fog on a map of your own city and land in a shared Lore Book.

**Live prototype:** https://claude.ai/artifact/LwNwhfV2J2aWaz7CTd35DH

**Landing page:** https://claude.ai/artifact/VH4afUQp55p2FVTJRr2oRy (source in `site/`, served at `/site/` by the same build)

<p>
  <img src="docs/phone-quest.png" alt="A quest card for Hudayriyat Island with cost per person, time there and the day's timeline" width="260">
  <img src="docs/phone-spots.png" alt="The All spots list on a phone" width="260">
  <img src="docs/phone-share.png" alt="Sharing the Lore Book with a sync code" width="260">
</p>

## Why

Most hangouts end up in a mall because nobody knows where else to go, and growing up in one city makes it feel like there's nothing new. Existing "things to do" apps give you a pin on a map. They don't tell you whether a group of students can get there by bus, how long you'd actually have once you arrive, or what to do when you get there.

## What works now

- **Group size (1–8)** changes the fare totals, how many dares get dealt, and which games unlock. Team games need 4 or more.
- **Time window** ("out from" / "home by"). Every quest gets a timeline: bus there, time at the spot, bus home, with today's sunset marked. Spots that don't fit get filtered out.
- **Budget cap per person**, covering bus fare both ways, entry, food and game money.
- **A narrated walkthrough** sits on the landing page (`site/img/tour.mp4`) and opens the app itself on a first visit (`site/img/tour-phone.mp4`). Both are recorded from the running app by `node tools/tour.js`, which drives a real browser and overlays its own captions, so re-running it after a change keeps the video honest. Needs ffmpeg.
  - `node tools/tour.js --voice` narrates it. What is said lives in `tools/narration.js`, one caption and one spoken line per beat, and each beat is held for as long as its line takes. The voice is Kokoro, run offline by `tools/voice.py`: `pip install kokoro-onnx soundfile` once, and the 350 MB model caches in `~/.cache/lore-voice` on first run. `--voice bm_george` picks another of its 54 voices.
  - `node tools/tour.js --phone --voice` records the portrait copy the app's own first run uses. Re-record both after a change, or one will show an older Lore than the other.
- **Areas** are a multi-select: pick one and every route starts from its station, or pick several and the pool spans them all, with each quest naming the station it starts from. The map and the explored counter cover whatever you picked.
- **122 spots** across the whole emirate in ten regions: 53 on Abu Dhabi island, 3 on Hudayriyat, 5 on Yas, 4 on Saadiyat & Jubail, 6 in Al Maqta & Al Qana, 15 in Mussafah & MBZ, 7 in Khalifa City & the North, 5 in Baniyas & Al Shamkha, 16 around Al Ain, 8 in Al Dhafra. Most are reached by a named DARB/ITC line with the walking distance from the stop; a few are a short walk from the station, and the rest, where no bus goes, are priced as a cab split per person.
- **Vibe filter**: sunset, chaos, chill, edge, food, theme parks, big spend.
- **Region picker**: Abu Dhabi City, Al Ain or Al Dhafra, each with its own hub station, map and warning about how to get there. Al Dhafra rides line X71 between Madinat Zayed, Mirfa and Liwa, and its hub station closes at 22:00.
- **Games:** eighteen mains and fourteen fillers. NPC Dialogue (a deck of harmless stranger dares, one per person), the AED 5 Draft, Split Hunt (4+ people), Ask the Oracle, Tour Guide Lies and the rest, plus Cover Art (an album-cover group photo that becomes the Lore Book entry).
- **Romance** is its own deck, not an extra option: pick it with two or more people out and the group games and dares are replaced by date ones (the 36 Questions, You Order For Me, Letter For Later), and the spot list narrows to the quiet ones.
- **Combos:** two-stop runs, for example markets before dusk followed by a 3.5 km walk to dinner.
- **All spots** browser, so you can pick a spot directly instead of rolling.
- **Fog-of-war map** and **Lore Book**, saved in the browser.
- **Shared Lore Book with no server:** copy your sync code into the group chat, and paste a friend's code to merge their entries and cleared map into yours. Built on [Campfire](../campfire), a CRDT that guarantees everyone ends up with the same book.

- **Two questions on a first visit** (everyone 18 or over? who are you out with?), then never again. Both answers stay in the browser.
- **Demo mode:** add `#demo` to the end of the link and it opens a day already lived in, five spots cleared and three Lore Book entries. That version reads and writes nothing, so showing the app never touches your own book.
- **Installable PWA:** add it to your home screen, and it keeps working offline once loaded.

## How it works

`prototype.html` is the single source of truth: one self-contained HTML file with no dependencies apart from Google Fonts. `tools/build.js` wraps it into an installable app in `dist/`, adding a document shell, the web manifest, icons and a service worker, and wraps `site/index.html` the same way into `dist/site/`. The service worker loads the page network-first so new spots show up, falls back to the cache offline, and caches fonts after their first load.

| Piece | Approach |
|---|---|
| Spot data | A `SPOTS` array: coordinates, route legs, minutes door to door, walking metres, tags, costs |
| Bus fare | Hafilat rule: AED 2 + 5 fils/km, capped at AED 5 per trip |
| Taxi fare | Abu Dhabi metered fare: AED 5 flag fall + AED 1.82/km, AED 12 minimum, 4 people per cab |
| Sunset | NOAA solar equations, computed for Abu Dhabi time |
| Planning | `planQuest` / `planBoss` fit travel and stay into the time window and reject plans under 45 minutes |
| Map | Canvas with an offscreen fog layer, cleared with radial gradients around explored spots |
| Storage | A [Campfire](../campfire) CRDT in `localStorage` (try/catch guarded). Older v1 saves migrate automatically |
| Sharing | Campfire sync codes: compressed, checksummed and validated before merging. Campfire is inlined by `campfire/tools/bundle.js` |

## Data sources

- Routes: Google Maps transit data for ITC buses, pulled 10 Nov 2026, for the first 10 spots. The 9 spots added later by the daily research job keep their own source notes in each spot's text. The 30 added on 20 Nov 2026 use DARB line and stop lists from Moovit (lines 34, 54, 56, 102, 5 and N2 from Abu Dhabi Bus Station), with road distances from OpenStreetMap's OSRM. Their trip times are estimates: wait, about a minute per stop, plus walking.
- Fares: Abu Dhabi Mobility (admobility.gov.ae).
- Spot details: r/abudhabi, Time Out Abu Dhabi, Visit Abu Dhabi, wow-abudhabi.com, digiflow.ae and the venues' own pages (opening hours and prices checked 20 Nov 2026). Coordinates from OpenStreetMap.
- New spots get added by a daily research job that verifies each route before adding it.

Every route currently starts at the bus station, and fares are estimates. Check a route the first time you take it.

## Run it

Open `prototype.html` in any modern browser for the quick version. For the installable app:

```bash
npm run build                    # writes dist/
npx serve dist                   # or any static server; service workers need http(s), not file://
```

Deploying: `netlify.toml` builds and publishes `dist/` as is.

## Tests

```bash
npm install    # playwright
npm test
```

- **Data integrity** for every spot: complete fields, coordinates inside the map, valid bus legs and tags, bosses that point at real spots. This also guards the daily job that adds new spots.
- **Fare and taxi maths** against the published Abu Dhabi rules.
- **Sunset** within 5 minutes of real Abu Dhabi times in June, November and December.
- **Planner:** market closing times, the curfew, the 45-minute minimum stay, and the last bus home: every out-time and home-time the pickers offer is swept against every spot that names one, so no quest can send you to the stop after the last X71.
- **Sharing end to end:** two separate browser profiles. One finishes a quest and shares its code, the other merges it and gets the entry and the cleared map. A damaged code changes nothing.
- **Hostile codes:** a code that would overflow the Lore Book is refused and changes nothing, and a saved book that can't be read is never overwritten.
- **Migration:** an old v1 save keeps its entries, notes and map.
- **PWA end to end:** builds the app, checks the manifest, installs the service worker, cuts the network, reloads, and confirms a quest still renders.
- **Demo mode:** `#demo` opens seeded, skips the first-visit questions, hides the viewer's own saved book, and leaves this browser's storage exactly as it found it.
- **Landing page:** every figure printed on `site/index.html` is checked against the live app, so the pitch cannot drift from the build.

## Roadmap

- [ ] Start from your own location instead of the bus station
- [x] Shared Lore Book across a friend group (no accounts: sync codes)
- [x] Installable PWA for phones
- [ ] Photo upload for Cover Art
- [ ] More cities after Abu Dhabi

## Rules the app follows

- Public, legal spots only. No trespassing and no abandoned buildings.
- Dares never involve filming strangers, because UAE privacy law is strict.

## License

MIT. See [LICENSE](LICENSE).
