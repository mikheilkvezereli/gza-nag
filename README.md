# Georgia Drive

Navigation home screen for the Tesla browser. Map, live traffic, EV chargers and YouTube on one screen. Georgian and English.

**Site:** https://mikheilkvezereli.github.io/gza-nag/
**In Tesla (full screen):** https://www.youtube.com/redirect?q=https://mikheilkvezereli.github.io/gza-nag/

## Features
| Tile | What it does | Google service |
|---|---|---|
| Drive | Search, alternative routes with traffic delay, turn card, ETA, voice, rerouting, traffic refresh every 4 min | Places API (New) Autocomplete, Routes API (`TRAFFIC_AWARE` + `TRAFFIC_ON_POLYLINE`) |
| Traffic | Live traffic layer on a dark map | Maps JavaScript API (TrafficLayer) |
| Chargers | All chargers in the visible map area, merged from 3 sources (duplicates within 60 m combined): max kW, connectors, operator, status — live free/busy where Google has it, "out of order" from OSM/OCM, otherwise "no live status" | Places API (New) Text Search (up to 60), OpenStreetMap Overpass (free), Open Charge Map (free key, optional) |
| Saved | Starred and recent destinations (stored in the browser) | — |
| YouTube | Opens youtube.com | — |
| Games | Snake, Blocks, 2048, Highway racer, Georgia quiz (44 questions), Tic-tac-toe and Connect Four for 2 players. Locks while driving (GPS > 5 km/h) | — |
| Engine sound | Synthesized V8, V12, Turbo 4 (whistle + blow-off), Spaceship. Follows GPS speed/acceleration with an automatic gearbox; Test mode has a hold-to-accelerate pedal and a speed slider; quick on/off button on the map | — |

## Setup (one time)
1. Go to https://console.cloud.google.com, create a project and attach billing.
2. Under **APIs & Services → Library**, enable **Maps JavaScript API**, **Routes API** and **Places API (New)**.
3. Under **Credentials → Create credentials → API key**:
   - Application restriction: **Websites**, add `https://mikheilkvezereli.github.io/*`.
   - API restriction: only the three APIs above.
4. Under **Billing → Budgets & alerts**, set a monthly budget (for example $20) with alerts.
5. Add the key in one of two ways:
   - Open the site, tap the 🔑 button and paste it. It is stored only in that browser.
   - Or put it in `DEFAULT_KEY` at the top of the script in `index.html`. This is safe only with the referrer restriction from step 3.

## Testing at home
Add `?sim=1` to the URL. The car follows the route by itself at 50 km/h.
A link from a phone, `?to=41.7009,44.7980&name=Philharmonic`, opens the route directly.

## Cost (approximate; check current Google pricing)
- Map load: 10,000 free per month.
- Traffic-aware route: Pro or Enterprise SKU. About 1,000–5,000 free per month, then about $10–15 per 1,000.
- Charger search with `evChargeOptions`: Enterprise SKU. About 1,000 free per month.
- One trip uses about 1 route request, plus 1 every 4 minutes for traffic refresh, plus reroutes.

## Notes
- Google Maps Platform terms restrict real-time turn-by-turn navigation built on the web APIs. Read the terms before a commercial launch.
- Tesla's browser has no Georgian TTS voice, so Georgian mode plays beeps. English mode speaks if the car has an English voice.
