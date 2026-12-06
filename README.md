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
| Weather | Temperature on the home screen; in route preview the weather at arrival and a warning for snow, ice, storms, heavy rain or fog along the route at the time you'll pass | Open-Meteo (free, no key) |
| Driving view | 3D or 2D map that turns with the car (button on the right), smooth camera, compact turn card with ETA, current street name at the bottom, automatic day/night colours by the sun | Map ID (vector map), Geocoding API |
| Tesla | Battery %, range, charging (kW, time to limit), cabin temperature on the home screen; battery % on arrival for each route and in the turn card | Tesla Fleet API through your own Cloudflare Worker (`tesla-worker/worker.js`) |
| Home tiles | ✎ Edit: move, hide, add your own links (Netflix included) | — |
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

## 3D / rotating map (free Map ID)
1. Go to https://console.cloud.google.com/google/maps-apis/studio/maps and click **Create Map ID**.
2. Choose Map type **JavaScript**, then **Vector**, and tick **Tilt** and **Rotation**. Save.
3. Copy the Map ID into ⚙ Settings → Google Maps.
4. For the street name at the bottom, also enable **Geocoding API**. It makes about 1 request per turn, and 10,000 a month are free.

## Georgian voice (Azure, free tier)
1. Go to https://portal.azure.com, then **Create a resource → Speech**.
2. Pricing tier **Free F0**. Pick a region, for example West Europe.
3. Open the resource → **Keys and Endpoint**. Copy **KEY 1** and **Location/Region** (for example `westeurope`).
4. In the app, open ⚙ Settings → Georgian voice. Paste the key and region, choose **Eka** or **Giorgi**, and tap **Test**.

The free tier covers 0.5 million characters per month; a navigation prompt is about 50. Phrases are cached in the browser, so repeated prompts cost nothing.

## Tesla (Fleet API, free under $10/month)
The app talks to Tesla through a small free Cloudflare Worker that keeps your Tesla tokens safe. Tesla bills about $0.002 per data request and gives every account a $10 monthly credit. The app asks once a minute while it is open, and every 5 minutes when the car is asleep. It never wakes the car.

1. **Cloudflare Worker**
   1. Sign up at https://dash.cloudflare.com (free).
   2. Go to **Workers & Pages → Create → Create Worker**, name it `georgia-drive` and click **Deploy**.
   3. Click **Edit code**, replace everything with `tesla-worker/worker.js` from this repo, and **Deploy**.
   4. Note your address, for example `https://georgia-drive.<you>.workers.dev`.
2. **Storage**
   1. Go to **Storage & Databases → KV → Create** and name it `tesla`.
   2. Open the Worker → **Settings → Bindings → Add → KV namespace**. Set the variable name to `TESLA` and choose the `tesla` namespace.
3. **Tesla developer app** at https://developer.tesla.com (sign in with your Tesla account) → **Request app access**:
   - Allowed origin: `https://georgia-drive.<you>.workers.dev`
   - Allowed redirect URI: `https://georgia-drive.<you>.workers.dev/callback`
   - Scopes: **Vehicle Information** and **Vehicle Location**
   - Under **Billing**, add a card (required even when usage stays under the free $10).
   - Copy the **Client ID** and **Client Secret**.
4. **Worker settings** (Worker → **Settings → Variables and Secrets**, then **Deploy**):
   - `CLIENT_ID`: Text, your Client ID
   - `CLIENT_SECRET`: **Secret**, your Client Secret
   - `APP_URL`: Text, `https://mikheilkvezereli.github.io/gza-nag/`
5. Open `https://georgia-drive.<you>.workers.dev/register` once. It should say **Tesla answered 200**.
6. In the app, go to ⚙ Settings → Tesla, paste the Worker address and tap **Sign in to Tesla**. Repeat on each device you use (the car, your phone).

The public key the Worker serves is part of `worker.js`. Its private key is not needed for reading data; keep it only if you later want commands (climate, locks).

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
