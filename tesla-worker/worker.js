/* Georgia Drive — Tesla Fleet API bridge (Cloudflare Worker)
 *
 * What it does
 *   /.well-known/appspecific/com.tesla.3p.public-key.pem  public key Tesla requires on the app domain
 *   /register   one-time: registers this domain with Tesla Fleet API (partner account)
 *   /login      sends you to Tesla sign-in
 *   /callback   Tesla returns here; tokens are stored in KV, the app gets a private session id
 *   /car        battery, range, charging, temperatures (cached 50 s so polling stays cheap)
 *   /logout     forgets the session
 *
 * Settings (Worker → Settings → Variables and Secrets)
 *   CLIENT_ID      Tesla app Client ID
 *   CLIENT_SECRET  Tesla app Client Secret  (type: Secret)
 *   APP_URL        https://mikheilkvezereli.github.io/gza-nag/
 * Binding (Worker → Settings → Bindings → KV namespace)
 *   TESLA          a KV namespace
 */

const PUBLIC_KEY = `-----BEGIN PUBLIC KEY-----
MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEW7L4z2dsyasTnRV4xtQqZ127mcXz
5gVxDe2NHiQdaqUSqMS4VQZLOrJqZQAD2nguylWHjCdGC4T7ZzYG7WBN1A==
-----END PUBLIC KEY-----
`;
const AUTH_URL  = "https://auth.tesla.com/oauth2/v3/authorize";
const TOKEN_URL = "https://fleet-auth.prd.vn.cloud.tesla.com/oauth2/v3/token";
const API       = "https://fleet-api.prd.eu.vn.cloud.tesla.com";   // Europe region (Georgia)
const SCOPES    = "openid offline_access vehicle_device_data vehicle_location";
const MI = 1.609344;

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const app = env.APP_URL || "https://mikheilkvezereli.github.io/gza-nag/";
    const cors = {
      "Access-Control-Allow-Origin": new URL(app).origin,
      "Access-Control-Allow-Headers": "Authorization",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Vary": "Origin"
    };
    const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { ...cors, "Content-Type": "application/json" } });
    if (req.method === "OPTIONS") return new Response(null, { headers: cors });

    try {
      switch (url.pathname) {
        case "/":
          return new Response("Georgia Drive Tesla bridge is running.", { headers: { "Content-Type": "text/plain; charset=utf-8" } });

        case "/.well-known/appspecific/com.tesla.3p.public-key.pem":
          return new Response(PUBLIC_KEY, { headers: { "Content-Type": "application/x-pem-file" } });

        case "/register": {   // run once after creating the Tesla app
          const tk = await token(env, { grant_type: "client_credentials", scope: "openid vehicle_device_data vehicle_location", audience: API });
          const r = await fetch(API + "/api/1/partner_accounts", {
            method: "POST",
            headers: { Authorization: "Bearer " + tk.access_token, "Content-Type": "application/json" },
            body: JSON.stringify({ domain: url.hostname })
          });
          return new Response("Tesla answered " + r.status + ":\n" + await r.text(), { status: r.ok ? 200 : 502, headers: { "Content-Type": "text/plain; charset=utf-8" } });
        }

        case "/login": {
          const state = rand(16);
          await env.TESLA.put("state:" + state, "1", { expirationTtl: 600 });
          const q = new URLSearchParams({ response_type: "code", client_id: env.CLIENT_ID, redirect_uri: url.origin + "/callback", scope: SCOPES, state, prompt_missing_scopes: "true" });
          return Response.redirect(AUTH_URL + "?" + q, 302);
        }

        case "/callback": {
          const code = url.searchParams.get("code"), state = url.searchParams.get("state");
          if (url.searchParams.get("error")) return Response.redirect(app + "#setup", 302);
          if (!code || !state || !(await env.TESLA.get("state:" + state))) return new Response("Sign-in expired. Start again from the app.", { status: 400 });
          await env.TESLA.delete("state:" + state);
          const tk = await token(env, { grant_type: "authorization_code", code, audience: API, redirect_uri: url.origin + "/callback" });
          const sid = rand(32);
          await saveSession(env, sid, tk);
          return Response.redirect(app + "#tesla=" + sid, 302);
        }

        case "/logout": {
          const sid = bearer(req); if (sid) await env.TESLA.delete("sess:" + sid);
          return json({ ok: true });
        }

        case "/car": {
          const sid = bearer(req);
          const sess = sid && JSON.parse(await env.TESLA.get("sess:" + sid) || "null");
          if (!sess) return json({ error: "not_signed_in" }, 401);

          // 50-second cache: each Tesla call is billed, the app polls once a minute
          const cache = caches.default, ck = new Request(url.origin + "/__cache/" + sid);
          const hit = await cache.match(ck);
          if (hit) return json(await hit.json());

          const at = await accessToken(env, sid, sess);
          if (!sess.vin) {
            const v = await api(at, "/api/1/vehicles");
            const car = (v.json.response || [])[0];
            if (!car) return json({ error: "no_vehicle" }, 404);
            sess.vin = car.vin; sess.name = car.display_name || "Tesla";
            await env.TESLA.put("sess:" + sid, JSON.stringify(sess));
          }
          const r = await api(at, "/api/1/vehicles/" + sess.vin + "/vehicle_data?endpoints=" + encodeURIComponent("charge_state;climate_state;drive_state;vehicle_state"));
          let out;
          if (r.status === 408) out = { state: "asleep", name: sess.name, t: Date.now() };    // car asleep: we never wake it (wakes cost extra)
          else if (!r.ok) return json({ error: "tesla_" + r.status }, 502);
          else {
            const d = r.json.response || {}, c = d.charge_state || {}, cl = d.climate_state || {}, v = d.vehicle_state || {}, dr = d.drive_state || {};
            out = {
              state: "online", name: d.display_name || sess.name, t: Date.now(),
              batt: c.battery_level ?? null, usable: c.usable_battery_level ?? null,
              rangeKm: c.battery_range != null ? Math.round(c.battery_range * MI) : null,
              estRangeKm: c.est_battery_range != null ? Math.round(c.est_battery_range * MI) : null,
              charging: c.charging_state || null, powerKw: c.charger_power ?? null,
              minToFull: c.minutes_to_full_charge ?? null, limit: c.charge_limit_soc ?? null,
              inside: cl.inside_temp ?? null, outside: cl.outside_temp ?? null,
              odoKm: v.odometer != null ? Math.round(v.odometer * MI) : null,
              speedKmh: dr.speed != null ? Math.round(dr.speed * MI) : null,
              locked: v.locked ?? null
            };
          }
          await cache.put(ck, new Response(JSON.stringify(out), { headers: { "Cache-Control": "max-age=50" } }));
          return json(out);
        }
      }
      return new Response("Not found", { status: 404 });
    } catch (e) {
      return json({ error: String(e && e.message || e) }, 500);
    }
  }
};

function rand(n) { const b = new Uint8Array(n); crypto.getRandomValues(b); return [...b].map(x => x.toString(16).padStart(2, "0")).join(""); }
function bearer(req) { const h = req.headers.get("Authorization") || ""; return /^Bearer [a-f0-9]{64}$/.test(h) ? h.slice(7) : null; }

async function token(env, params) {
  const body = new URLSearchParams({ client_id: env.CLIENT_ID, client_secret: env.CLIENT_SECRET, ...params });
  const r = await fetch(TOKEN_URL, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) throw new Error("token " + r.status + " " + (j.error_description || j.error || ""));
  return j;
}
async function saveSession(env, sid, tk, old = {}) {
  await env.TESLA.put("sess:" + sid, JSON.stringify({ ...old, at: tk.access_token, rt: tk.refresh_token || old.rt, exp: Date.now() + (tk.expires_in || 28800) * 1000 - 120000 }));
}
async function accessToken(env, sid, sess) {
  if (sess.exp > Date.now()) return sess.at;
  const tk = await token(env, { grant_type: "refresh_token", refresh_token: sess.rt });
  await saveSession(env, sid, tk, sess);
  sess.at = tk.access_token;
  return tk.access_token;
}
async function api(at, path) {
  const r = await fetch(API + path, { headers: { Authorization: "Bearer " + at } });
  return { ok: r.ok, status: r.status, json: await r.json().catch(() => ({})) };
}
