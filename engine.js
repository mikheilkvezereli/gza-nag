/* Georgia Drive — synthesized engine sounds driven by GPS speed (or a test pedal).
   Exposes window.Engine. Listens for "gd-speed" events from index.html. */
(function(){
"use strict";
const GD = window.GD;
const L = () => GD.lang();
const TXT = {
  ka:{title:"ძრავის ხმა",on:"ჩართვა",off:"გამორთვა",gps:"GPS",test:"ტესტი",pedal:"გაზი",cruise:"სიჩქარე",volume:"ხმის სიმაღლე",
      gear:"გადაცემა",rpm:"ბრ/წთ",kmh:"კმ/სთ",hintGps:"ხმა მიჰყვება მანქანის სიჩქარეს და აჩქარებას GPS-ით. ნავიგაციის სიმულაციაც (?sim=1) ამოძრავებს.",
      hintTest:"დააჭირე და გეჭიროს „გაზი“ — აჩქარება. აუშვი — მანქანა სლაიდერის სიჩქარემდე ნელდება.",noGps:"GPS სიგნალი ჯერ არ არის",back:"უკან"},
  en:{title:"Engine sound",on:"Start",off:"Stop",gps:"GPS",test:"Test",pedal:"Throttle",cruise:"Speed",volume:"Volume",
      gear:"gear",rpm:"rpm",kmh:"km/h",hintGps:"Sound follows the car's speed and acceleration from GPS. Navigation simulation (?sim=1) drives it too.",
      hintTest:"Press and hold Throttle to accelerate. Release and the car slows to the slider speed.",noGps:"No GPS signal yet",back:"Back"}
};
const tx = k => (TXT[L()]||TXT.en)[k];

/* ---------- engine presets ----------
   gears: overall ratio per gear; final: differential; tire: radius in m.
   harm: harmonic amplitudes of the firing frequency. sub: crank-rate sub-oscillator. lope: idle burble depth. */
const PRESETS = {
  v8:  {name:{ka:"V8 მასლქარი",en:"V8 Muscle"}, sub:{ka:"დაბალი ბუბუნი",en:"Deep rumble"}, color:"#e0472f",
        cyl:8, idle:720, red:6500, up:5000, down:2000, gears:[2.97,1.94,1.34,1.0,0.80,0.63], final:3.55, tire:0.34,
        harm:[1,.85,.55,.6,.3,.28,.18,.12,.08], subGain:.95, lope:.45, drive:7, cut:[380,3000], noise:.25, turbo:0, accel:10, crack:.4},
  v12: {name:{ka:"V12 სუპერქარი",en:"V12 Supercar"}, sub:{ka:"მაღალი ყვირილი",en:"High scream"}, color:"#f59e0b",
        cyl:12, idle:1000, red:8800, up:8200, down:4200, gears:[3.08,2.19,1.63,1.29,1.03,0.84,0.69], final:3.73, tire:0.34,
        harm:[1,.35,.75,.25,.55,.2,.35,.15,.22,.1], subGain:.18, lope:.05, drive:3.5, cut:[900,7500], noise:.12, turbo:0, accel:14, crack:.8},
  t4:  {name:{ka:"ტურბო 4",en:"Turbo 4"}, sub:{ka:"რალი, ტურბოს სტვენა",en:"Rally, turbo whistle"}, color:"#3E6AE1",
        cyl:4, idle:850, red:7300, up:6500, down:3000, gears:[3.58,2.12,1.48,1.12,0.90,0.75], final:4.1, tire:0.32,
        harm:[1,.95,.6,.5,.42,.3,.22,.12], subGain:.35, lope:.1, drive:9, cut:[550,4200], noise:.3, turbo:1, accel:11, crack:.2},
  ship:{name:{ka:"სპეისშიპი",en:"Spaceship"}, sub:{ka:"ფუტურისტული ზუზუნი",en:"Futuristic hum"}, color:"#a855f7",
        synth:true, accel:12}
};

/* ---------- state ---------- */
const st = {
  id: GD.store.get("engine_car","v8"), vol: GD.store.get("engine_vol",.7), running:false, wantOn: GD.store.get("engine_on",false),
  mode:"gps", gpsKmh:0, gpsT:0, gpsAcc:0, gpsSeen:false,
  v:0, load:0, rpm:800, gear:1, boost:0, pedal:false, cruise:0, shiftT:0, lastLoad:0
};
let ctx=null, nodes=null, raf=0, last=0;

/* ---------- audio graph ---------- */
function noiseBuffer(c){ const b=c.createBuffer(1,c.sampleRate*2,c.sampleRate), d=b.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1; return b; }
function shaper(c, amount){ const n=2048, curve=new Float32Array(n); for(let i=0;i<n;i++){ const x=i/(n-1)*2-1; curve[i]=Math.tanh(x*amount)/Math.tanh(amount); } const s=c.createWaveShaper(); s.curve=curve; s.oversample="2x"; return s; }
function build(){
  if(nodes){ try{ nodes.out.disconnect(); }catch(e){} nodes.stop && nodes.stop(); }
  const p = PRESETS[st.id], c = ctx, N = {all:[]};
  N.out = c.createGain(); N.out.gain.value = 0; N.out.connect(c.destination);
  N.shiftGain = c.createGain(); N.shiftGain.connect(N.out);
  const noise = c.createBufferSource(); noise.buffer = noiseBuffer(c); noise.loop = true; noise.start(); N.all.push(noise);
  if(p.synth){
    N.filter = c.createBiquadFilter(); N.filter.type="lowpass"; N.filter.Q.value=6; N.filter.connect(N.shiftGain);
    N.o1 = c.createOscillator(); N.o1.type="sawtooth"; N.o2 = c.createOscillator(); N.o2.type="sawtooth"; N.o3 = c.createOscillator(); N.o3.type="sine";
    N.g1=c.createGain(); N.g1.gain.value=.22; N.g2=c.createGain(); N.g2.gain.value=.22; N.g3=c.createGain(); N.g3.gain.value=.5;
    N.o1.connect(N.g1).connect(N.filter); N.o2.connect(N.g2).connect(N.filter); N.o3.connect(N.g3).connect(N.shiftGain);
    N.vib = c.createOscillator(); N.vib.frequency.value = 5.5; N.vibG = c.createGain(); N.vibG.gain.value = 3; N.vib.connect(N.vibG); N.vibG.connect(N.o1.frequency); N.vibG.connect(N.o2.frequency);
    N.wind = c.createBiquadFilter(); N.wind.type="bandpass"; N.wind.Q.value=.7; N.windG=c.createGain(); N.windG.gain.value=0; noise.connect(N.wind).connect(N.windG).connect(N.shiftGain);
    [N.o1,N.o2,N.o3,N.vib].forEach(o=>{ o.start(); N.all.push(o); });
  } else {
    const real = new Float32Array(p.harm.length+1), imag = new Float32Array(p.harm.length+1);
    p.harm.forEach((a,i)=>{ imag[i+1]=a; });
    N.osc = c.createOscillator(); N.osc.setPeriodicWave(c.createPeriodicWave(real, imag));
    N.sub = c.createOscillator(); N.sub.type="sine";
    N.mix = c.createGain(); N.mix.gain.value = .5;
    N.subG = c.createGain(); N.subG.gain.value = p.subGain*.6;
    N.osc.connect(N.mix); N.sub.connect(N.subG).connect(N.mix);
    N.nb = c.createBiquadFilter(); N.nb.type="bandpass"; N.nb.Q.value=1.2; N.nG=c.createGain(); N.nG.gain.value=0;
    noise.connect(N.nb).connect(N.nG).connect(N.mix);
    N.shape = shaper(c, p.drive);
    N.filter = c.createBiquadFilter(); N.filter.type="lowpass"; N.filter.Q.value=1.5;
    N.lope = c.createGain(); N.lope.gain.value = 1;
    N.lfo = c.createOscillator(); N.lfo.type="sine"; N.lfoG = c.createGain(); N.lfoG.gain.value = 0; N.lfo.connect(N.lfoG).connect(N.lope.gain);
    N.mix.connect(N.shape).connect(N.filter).connect(N.lope).connect(N.shiftGain);
    [N.osc,N.sub,N.lfo].forEach(o=>{ o.start(); N.all.push(o); });
    if(p.turbo){
      N.tw = c.createOscillator(); N.tw.type="sine"; N.twG=c.createGain(); N.twG.gain.value=0; N.tw.connect(N.twG).connect(N.out); N.tw.start(); N.all.push(N.tw);
    }
  }
  // one-shot noise path for shift cracks and turbo blow-off
  N.burstF = c.createBiquadFilter(); N.burstF.type="highpass"; N.burstG = c.createGain(); N.burstG.gain.value = 0;
  noise.connect(N.burstF).connect(N.burstG).connect(N.out);
  N.stop = () => N.all.forEach(o=>{ try{o.stop();}catch(e){} });
  nodes = N;
}
function burst(freq, type, peak, dur){ if(!nodes) return; const t=ctx.currentTime, g=nodes.burstG.gain;
  nodes.burstF.type=type; nodes.burstF.frequency.setValueAtTime(freq,t);
  g.cancelScheduledValues(t); g.setValueAtTime(peak,t); g.exponentialRampToValueAtTime(.0001,t+dur); }

/* ---------- physics: speed -> rpm, gear, load ---------- */
function gearRpm(p, kmh, g){ const wheel = (kmh/3.6)/(2*Math.PI*p.tire)*60; return wheel*p.gears[g-1]*p.final; }
function step(dt){
  const p = PRESETS[st.id];
  let target, accel; // km/h, km/h per s
  if(st.mode==="test"){
    const prev = st.v;
    if(st.pedal) st.v += p.accel*(1 - st.v/260)*dt;
    else if(st.cruise > st.v+0.5) st.v += Math.min(p.accel*.45, (st.cruise-st.v)*1.2)*dt;
    else st.v += Math.max(-9, (st.cruise-st.v)*.8 - 1.2)*dt;
    st.v = Math.max(0, Math.min(250, st.v));
    if(st.v < st.cruise && !st.pedal && st.cruise-st.v<0.6) st.v = st.cruise;
    accel = (st.v-prev)/dt;
    const want = st.pedal ? 1 : st.cruise > st.v+0.5 ? .55 : Math.abs(st.cruise-st.v)<1 && st.v>2 ? .25 : 0;
    st.load += (want - st.load)*Math.min(1,dt*6);
  } else {
    // GPS: smooth 1 Hz fixes, extrapolate with estimated acceleration
    const age = Math.min(2, (performance.now()-st.gpsT)/1000);
    target = Math.max(0, st.gpsKmh + st.gpsAcc*age*.5);
    const prev = st.v; st.v += (target - st.v)*Math.min(1, dt*2.5); accel = (st.v-prev)/dt;
    const want = st.gpsAcc > .4 ? Math.min(1, .3 + st.gpsAcc/7) : st.gpsAcc < -1.5 ? 0 : (st.v>3 ? .25 : .05);
    st.load += (want - st.load)*Math.min(1,dt*3);
  }
  if(p.synth){ st.rpm = st.v; return; }
  // automatic gearbox; shift earlier at light load
  const upAt = p.down + 900 + (p.up - p.down - 900)*Math.min(1, st.load*1.3);
  let r = gearRpm(p, st.v, st.gear);
  const now = performance.now();
  if(now - st.shiftT > 450){
    if(r > upAt && st.gear < p.gears.length){ st.gear++; st.shiftT=now; onShift(p,true); }
    else if(st.gear>1 && gearRpm(p, st.v, st.gear) < p.down*(st.load>.7?1.25:1)){ st.gear--; st.shiftT=now; onShift(p,false); }
  }
  r = gearRpm(p, st.v, st.gear);
  // clutch slip at low speed: let revs rise with throttle
  const launch = p.idle + st.load*(p.up*.45);
  if(st.gear===1 && r < launch) r = r + (launch - r)*(1 - Math.min(1, st.v/18));
  r = Math.max(p.idle + st.load*120, Math.min(p.red, r));
  // limiter bounce
  if(r >= p.red-20 && st.load>.8) r -= Math.random()*250;
  st.rpm += (r - st.rpm)*Math.min(1, dt*(now-st.shiftT<250 ? 14 : 8));
  // turbo spool
  if(p.turbo){ const want = st.load>.35 ? st.load*Math.min(1,(st.rpm-p.idle)/(p.up*.6)) : 0;
    if(st.lastLoad>.55 && st.load<.25 && st.boost>.35){ burst(1800,"highpass",.35*st.boost,.45); st.boost*=.2; }
    st.boost += (want - st.boost)*Math.min(1, dt*(want>st.boost?1.6:4)); }
  st.lastLoad = st.load;
}
function onShift(p, up){
  if(!nodes || !ctx) return; const t=ctx.currentTime, g=nodes.shiftGain.gain;
  g.cancelScheduledValues(t); g.setValueAtTime(up?.35:.7,t); g.linearRampToValueAtTime(1,t+(up?.16:.12));
  if(up && st.load>.5 && p.crack) burst(900,"lowpass",.5*p.crack,.12);
}
function render(){
  if(!nodes || !ctx) return;
  const p = PRESETS[st.id], t = ctx.currentTime, k=.04;
  const vol = st.vol * (st.running?1:0);
  if(p.synth){
    const f = 48 + st.v*1.6;
    nodes.o1.frequency.setTargetAtTime(f, t, k); nodes.o2.frequency.setTargetAtTime(f*1.007+.8, t, k); nodes.o3.frequency.setTargetAtTime(f/2, t, k);
    nodes.filter.frequency.setTargetAtTime(220 + st.v*22 + st.load*900, t, .08);
    nodes.windG.gain.setTargetAtTime(Math.min(.25, st.v/600), t, .2); nodes.wind.frequency.setTargetAtTime(400+st.v*12, t, .2);
    nodes.vibG.gain.setTargetAtTime(2 + st.load*6, t, .1);
    nodes.out.gain.setTargetAtTime(vol*(.35 + st.load*.35 + Math.min(.3, st.v/400)), t, .08);
    return;
  }
  const f = st.rpm/60*p.cyl/2, n = (st.rpm-p.idle)/(p.red-p.idle);
  nodes.osc.frequency.setTargetAtTime(f, t, k);
  nodes.sub.frequency.setTargetAtTime(f/2, t, k);
  nodes.nb.frequency.setTargetAtTime(f*2.5, t, k);
  nodes.nG.gain.setTargetAtTime(p.noise*(.3+st.load*.7), t, .05);
  nodes.lfo.frequency.setTargetAtTime(st.rpm/60/2, t, k);
  nodes.lfoG.gain.setTargetAtTime(p.lope*Math.max(0, 1 - n*2.5)*(1 - st.load*.6), t, .1);
  nodes.filter.frequency.setTargetAtTime(p.cut[0] + (p.cut[1]-p.cut[0])*(n*.6 + st.load*.4), t, .05);
  if(nodes.tw){ nodes.tw.frequency.setTargetAtTime(1800 + st.boost*5200, t, .08); nodes.twG.gain.setTargetAtTime(st.boost*.045, t, .08); }
  nodes.out.gain.setTargetAtTime(vol*(.32 + st.load*.45 + n*.2), t, .05);
}
function loop(ts){
  const dt = Math.min(.1, (ts - (last||ts))/1000) || .016; last = ts;
  step(dt); render(); drawUI();
  raf = requestAnimationFrame(loop);
}

/* ---------- public control ---------- */
async function start(){
  try{
    if(!ctx) ctx = new (window.AudioContext||window.webkitAudioContext)();
    if(ctx.state==="suspended") await ctx.resume();
    build(); st.running = true; st.wantOn = true; GD.store.set("engine_on",true);
    if(!raf){ last=0; raf = requestAnimationFrame(loop); }
  }catch(e){ GD.toast("Audio: "+e.message); }
  sync();
}
function stop(){
  st.running=false; st.wantOn=false; GD.store.set("engine_on",false);
  if(nodes && ctx){ nodes.out.gain.setTargetAtTime(0, ctx.currentTime, .15); }
  sync();
}
function select(id){ if(!PRESETS[id]) return; st.id=id; GD.store.set("engine_car",id); st.gear=1; st.boost=0; if(ctx && st.running) build(); renderView(); sync(); }
function setMode(m){ st.mode=m; if(m==="test"){ st.v=0; st.cruise=0; st.gear=1; } renderView(); }
document.addEventListener("gd-speed", e => {
  const now=performance.now(), kmh=e.detail.kmh||0, dt=(now-st.gpsT)/1000;
  if(st.gpsT && dt>.2 && dt<5){ const a=(kmh-st.gpsKmh)/dt; st.gpsAcc += (a - st.gpsAcc)*.6; }
  st.gpsKmh=kmh; st.gpsT=now; st.gpsSeen=true;
});
// browsers need a tap before audio may start: resume a previously-on engine on the first tap
document.addEventListener("pointerdown", function once(){ if(st.wantOn && !st.running) start(); document.removeEventListener("pointerdown", once); }, {once:false});

/* ---------- UI ---------- */
const css = `
#engineView{display:flex;flex-direction:column;gap:20px;padding:24px max(24px,env(safe-area-inset-right)) 24px max(24px,env(safe-area-inset-left));overflow:auto}
.eTop{display:flex;align-items:center;gap:16px}
.eTop h1{margin:0;font-size:32px;flex:1}
.eGrid{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:20px;flex:1;min-height:0}
.eCars{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;align-content:start}
.eCar{border:2px solid transparent;background:var(--panel);border-radius:22px;padding:20px;text-align:left;display:flex;flex-direction:column;gap:6px;min-height:130px}
.eCar b{font-size:22px}.eCar small{color:var(--muted);font-size:15px}
.eCar i{width:38px;height:6px;border-radius:3px;background:var(--c)}
.eCar[aria-pressed="true"]{border-color:var(--c);background:var(--panel2)}
.eSide{display:flex;flex-direction:column;gap:16px;min-width:0}
.eGauge{background:var(--panel);border-radius:22px;padding:12px;display:grid;place-items:center}
.eGauge canvas{width:100%;max-width:440px;aspect-ratio:1.45;height:auto}
.eRow{display:flex;gap:12px;align-items:center;flex-wrap:wrap}
.eBig{flex:1;height:72px;border:0;border-radius:18px;font-size:22px;font-weight:700;background:var(--accent);color:#fff;min-width:140px}
.eBig.off{background:var(--panel2);color:var(--ink)}
.eHint{color:var(--muted);font-size:15px;line-height:1.5;margin:0}
.eTest{background:var(--panel);border-radius:22px;padding:18px;display:flex;flex-direction:column;gap:14px}
.ePedal{height:110px;border:0;border-radius:20px;background:linear-gradient(#2b2b33,#1c1c22);font-size:24px;font-weight:700;touch-action:none;user-select:none}
.ePedal.down{background:var(--jam);color:#fff}
.eSl{display:flex;align-items:center;gap:14px;font-size:16px;color:var(--muted)}
.eSl input{flex:1;height:44px;accent-color:var(--accent)}
.eSl b{font:700 24px var(--num);color:var(--ink);min-width:64px;text-align:right;font-variant-numeric:tabular-nums}
@media (max-width:900px){.eGrid{grid-template-columns:1fr}}
`;
const styleEl = document.createElement("style"); styleEl.textContent = css; document.head.appendChild(styleEl);

let gauge=null;
function renderView(){
  const v = document.getElementById("engineView"); if(!v) return;
  const lang=L();
  v.innerHTML = `
    <div class="eTop"><a class="iconBtn" href="#home" aria-label="${tx("back")}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M15 5l-7 7 7 7"/></svg></a>
      <h1>${tx("title")}</h1>
      <div class="seg" role="group"><button id="eMgps" aria-pressed="${st.mode==="gps"}">${tx("gps")}</button><button id="eMtest" aria-pressed="${st.mode==="test"}">${tx("test")}</button></div></div>
    <div class="eGrid">
      <div class="eCars">${Object.entries(PRESETS).map(([id,p])=>`<button class="eCar" data-car="${id}" style="--c:${p.color}" aria-pressed="${id===st.id}"><i></i><b>${p.name[lang]}</b><small>${p.sub[lang]}</small></button>`).join("")}</div>
      <div class="eSide">
        <div class="eGauge"><canvas id="eGauge" width="880" height="606"></canvas></div>
        <div class="eRow"><button class="eBig ${st.running?"off":""}" id="eToggle">${st.running?tx("off"):tx("on")}</button></div>
        <div class="eSl"><span>${tx("volume")}</span><input id="eVol" type="range" min="0" max="100" value="${Math.round(st.vol*100)}"><b id="eVolV">${Math.round(st.vol*100)}</b></div>
        ${st.mode==="test" ? `<div class="eTest">
            <button class="ePedal" id="ePedal">${tx("pedal")}</button>
            <div class="eSl"><span>${tx("cruise")}</span><input id="eCruise" type="range" min="0" max="200" value="${Math.round(st.cruise)}"><b id="eCruiseV">${Math.round(st.cruise)}</b></div>
            <p class="eHint">${tx("hintTest")}</p></div>`
          : `<p class="eHint">${tx("hintGps")}</p>`}
      </div>
    </div>`;
  gauge = document.getElementById("eGauge");
  v.querySelectorAll("[data-car]").forEach(b => b.onclick = () => { select(b.dataset.car); if(!st.running) start(); });
  document.getElementById("eToggle").onclick = () => st.running ? stop() : start();
  document.getElementById("eMgps").onclick = () => setMode("gps");
  document.getElementById("eMtest").onclick = () => { setMode("test"); if(!st.running) start(); };
  const vol = document.getElementById("eVol");
  vol.oninput = () => { st.vol = vol.value/100; GD.store.set("engine_vol", st.vol); document.getElementById("eVolV").textContent = vol.value; };
  const pedal = document.getElementById("ePedal");
  if(pedal){
    const down = e => { e.preventDefault(); st.pedal=true; pedal.classList.add("down"); if(!st.running) start(); try{pedal.setPointerCapture(e.pointerId);}catch(_){} };
    const up = () => { st.pedal=false; pedal.classList.remove("down"); };
    pedal.addEventListener("pointerdown", down); pedal.addEventListener("pointerup", up); pedal.addEventListener("pointercancel", up); pedal.addEventListener("lostpointercapture", up);
    const cr = document.getElementById("eCruise");
    cr.oninput = () => { st.cruise = +cr.value; document.getElementById("eCruiseV").textContent = cr.value; };
  }
  if(!raf){ last=0; raf=requestAnimationFrame(loop); }
}
function drawUI(){
  if(!gauge || !gauge.isConnected || gauge.offsetParent===null) return;
  const p = PRESETS[st.id], c = gauge.getContext("2d"), W=gauge.width, H=gauge.height, cx=W/2, cy=H*.62, R=Math.min(W*.42,H*.56);
  const css = getComputedStyle(document.documentElement), ink=css.getPropertyValue("--ink").trim()||"#fff", muted=css.getPropertyValue("--muted").trim()||"#888";
  c.clearRect(0,0,W,H);
  const a0=Math.PI*.8, a1=Math.PI*2.2;
  const max = p.synth ? 220 : Math.ceil(p.red/1000)*1000;
  const val = p.synth ? st.v : st.rpm;
  const ang = v => a0 + (a1-a0)*Math.min(1, v/max);
  c.lineCap="round";
  c.lineWidth=26; c.strokeStyle="rgba(255,255,255,.08)"; c.beginPath(); c.arc(cx,cy,R,a0,a1); c.stroke();
  if(!p.synth){ c.strokeStyle="rgba(239,68,68,.55)"; c.beginPath(); c.arc(cx,cy,R,ang(p.red*.92),a1); c.stroke(); }
  c.strokeStyle=p.color; c.beginPath(); c.arc(cx,cy,R,a0,ang(val)); c.stroke();
  // ticks
  c.fillStyle=muted; c.font="500 30px 'Barlow Semi Condensed',sans-serif"; c.textAlign="center"; c.textBaseline="middle";
  const stepV = p.synth ? 40 : 1000;
  for(let v=0; v<=max; v+=stepV){ const a=ang(v), x=cx+Math.cos(a)*(R-58), y=cy+Math.sin(a)*(R-58); c.fillText(p.synth? v : v/1000, x, y); }
  // centre readout
  c.fillStyle=ink; c.font="700 150px 'Barlow Semi Condensed',sans-serif";
  c.fillText(Math.round(st.v), cx, cy-18);
  c.fillStyle=muted; c.font="400 30px 'Noto Sans Georgian',sans-serif"; c.fillText(tx("kmh"), cx, cy+60);
  c.font="700 44px 'Barlow Semi Condensed',sans-serif";
  if(!p.synth){
    c.fillStyle=p.color; c.fillText(st.gear, cx, cy+130);
    c.fillStyle=muted; c.font="400 26px 'Noto Sans Georgian',sans-serif"; c.fillText(Math.round(st.rpm/50)*50+" "+tx("rpm")+" · "+tx("gear"), cx, cy+180);
  }
  if(st.mode==="gps" && !st.gpsSeen){ c.fillStyle=muted; c.font="400 26px 'Noto Sans Georgian',sans-serif"; c.fillText(tx("noGps"), cx, H-24); }
}
function sync(){
  const b = document.getElementById("bEngine"); if(b) b.setAttribute("aria-pressed", st.running);
  const t = document.getElementById("eToggle"); if(t){ t.textContent = st.running?tx("off"):tx("on"); t.classList.toggle("off", st.running); }
}
document.addEventListener("gd-lang", renderView);

window.Engine = { start, stop, toggle(){ st.running?stop():start(); }, select, renderView, get running(){ return st.running; }, presets:PRESETS, state:st };
})();
