/* Georgia Drive — games for when the car is parked or charging.
   Locks automatically while real GPS speed > 5 km/h. Exposes window.Games. */
(function(){
"use strict";
const GD = window.GD;
const L = () => GD.lang();
const TX = {
  ka:{title:"თამაშები",arcade:"არკადა",quiz:"ქვიზი",race:"რბოლა",two:"ორ მოთამაშეზე",score:"ქულა",best:"რეკორდი",again:"თავიდან",over:"თამაში დასრულდა",
      back:"უკან",locked:"მოძრაობისას თამაში მიუწვდომელია",lockedSub:"გაჩერდი — თამაში იქიდან გაგრძელდება, სადაც შეჩერდა.",turn:"სვლა:",wins:"მოიგო!",draw:"ფრე",
      newRound:"ახალი რაუნდი",correct:"სწორია!",wrong:"არასწორია. სწორი პასუხი:",result:"შედეგი",of:"-დან",next:"შემდეგი",start:"დაწყება",
      quizIntro:"10 შემთხვევითი შეკითხვა საქართველოზე — გეოგრაფია, ისტორია, ლიტერატურა, სპორტი.",tapToStart:"შეეხე დასაწყებად",lines:"ხაზები",level:"დონე",km:"მ",
      snake:"გველი",snakeSub:"შეჭამე და გაიზარდე",blocks:"ბლოკები",blocksSub:"შეავსე ხაზები",g2048:"2048",g2048Sub:"შეაერთე რიცხვები",
      racer:"გზატკეცილი",racerSub:"აარიდე მანქანებს",quizG:"საქართველო",quizSub:"10 შეკითხვა",ttt:"X და O",tttSub:"ორი მოთამაშე",c4:"ოთხი რიგში",c4Sub:"ორი მოთამაშე",
      red:"წითელი",yellow:"ყვითელი"},
  en:{title:"Games",arcade:"Arcade",quiz:"Quiz",race:"Racing",two:"Two players",score:"Score",best:"Best",again:"Play again",over:"Game over",
      back:"Back",locked:"Games are paused while driving",lockedSub:"Stop the car and the game continues where it paused.",turn:"Turn:",wins:"wins!",draw:"Draw",
      newRound:"New round",correct:"Correct!",wrong:"Wrong. Correct answer:",result:"Result",of:" of ",next:"Next",start:"Start",
      quizIntro:"10 random questions about Georgia — geography, history, literature, sport. Questions are in Georgian.",tapToStart:"Tap to start",lines:"Lines",level:"Level",km:"m",
      snake:"Snake",snakeSub:"Eat and grow",blocks:"Blocks",blocksSub:"Clear the lines",g2048:"2048",g2048Sub:"Merge the numbers",
      racer:"Highway",racerSub:"Dodge the traffic",quizG:"Georgia",quizSub:"10 questions",ttt:"Tic-tac-toe",tttSub:"Two players",c4:"Connect Four",c4Sub:"Two players",
      red:"Red",yellow:"Yellow"}
};
const tx = k => (TX[L()]||TX.en)[k];

/* ---------- styles ---------- */
const css = `
#gamesView{display:flex;flex-direction:column;padding:24px max(24px,env(safe-area-inset-right)) 24px max(24px,env(safe-area-inset-left));gap:18px;overflow:hidden}
.gTop{display:flex;align-items:center;gap:16px;flex:none}
.gTop h1{margin:0;font-size:30px;flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gStat{display:flex;gap:10px}
.gStat span{background:var(--panel);border-radius:14px;padding:8px 16px;text-align:center;font:700 26px/1.05 var(--num);font-variant-numeric:tabular-nums;min-width:96px}
.gStat small{display:block;font:400 12px var(--font);color:var(--muted);letter-spacing:.04em}
.gHub{overflow:auto;display:flex;flex-direction:column;gap:22px}
.gCat h2{margin:0 0 12px;font-size:15px;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);font-weight:500}
.gRow{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:14px}
.gTile{border:0;background:var(--panel);border-radius:22px;padding:20px;display:flex;gap:16px;align-items:center;text-align:left;min-height:104px}
.gTile:hover{background:var(--panel2)}
.gTile .gi{flex:none;width:62px;height:62px;border-radius:18px;display:grid;place-items:center;background:var(--c);color:#fff;font:700 24px var(--num)}
.gTile .gi svg{width:32px;height:32px}
.gTile b{display:block;font-size:22px}.gTile small{color:var(--muted);font-size:15px}
.gBody{flex:1;min-height:0;position:relative;display:flex}
.gPlay{flex:1;min-height:0;display:flex;gap:18px;align-items:stretch}
.gCv{flex:1;min-width:0;min-height:0;width:100%;height:100%;background:var(--panel);border-radius:22px;touch-action:none;display:block}
.gPad{flex:none;width:300px;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr);gap:10px;align-self:center;aspect-ratio:1}
.gPad button,.gBtns button{border:0;border-radius:20px;background:var(--panel2);font-size:34px;color:var(--ink);touch-action:manipulation}
.gPad button:active,.gBtns button:active{background:var(--accent)}
.gBtns{flex:none;width:300px;display:grid;grid-template-columns:1fr 1fr;gap:10px;align-content:center}
.gBtns button{height:96px}
.gBtns .wide{grid-column:span 2}
.gOver{position:absolute;inset:0;display:grid;place-items:center;background:rgba(8,8,10,.78);border-radius:22px;z-index:3}
.gOver .card{padding:30px 36px;display:flex;flex-direction:column;gap:14px;align-items:center;text-align:center;min-width:300px}
.gOver h2{margin:0;font-size:28px}
.gOver .n{font:700 64px/1 var(--num)}
.gOver p{margin:0;color:var(--muted);font-size:16px;line-height:1.5;max-width:460px}
.gSide .btn,.gQuiz .btn,.gOver .btn{flex:none}
.gLock{position:absolute;inset:0;z-index:20;display:grid;place-items:center;background:rgba(8,8,10,.94);text-align:center;padding:24px}
.gLock h2{font-size:30px;margin:14px 0 8px}.gLock p{color:var(--muted);font-size:18px;margin:0}
/* 2048 */
.g48{flex:1;display:grid;place-items:center;min-width:0}
.g48 .board{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;background:var(--panel);padding:12px;border-radius:22px;width:min(100%,calc(100vh - 220px));aspect-ratio:1}
.g48 .c{border-radius:14px;background:var(--panel2);display:grid;place-items:center;font:700 clamp(22px,4.2vh,48px) var(--num);color:#fff;transition:background .1s}
/* quiz */
.gQuiz{flex:1;display:flex;flex-direction:column;gap:18px;max-width:1100px;margin:0 auto;width:100%;overflow:auto}
.gQuiz .prog{height:8px;background:var(--panel);border-radius:4px;overflow:hidden}.gQuiz .prog i{display:block;height:100%;background:var(--accent);transition:width .3s}
.gQuiz .q{font-size:clamp(22px,3.2vh,32px);font-weight:500;line-height:1.35;text-wrap:balance;margin:6px 0}
.gQuiz .opts{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.gQuiz .opt{border:2px solid transparent;background:var(--panel);border-radius:18px;min-height:92px;padding:16px 20px;font-size:21px;text-align:left}
.gQuiz .opt.ok{border-color:var(--ok);background:rgba(34,197,94,.15)}.gQuiz .opt.no{border-color:var(--jam);background:rgba(239,68,68,.15)}
.gQuiz .fb{min-height:28px;font-size:18px;color:var(--muted)}
/* board games */
.gBoard{flex:1;display:flex;gap:24px;align-items:center;justify-content:center;min-width:0}
.gSide{display:flex;flex-direction:column;gap:14px;min-width:220px}
.gSide .who{font-size:24px;font-weight:700}
.gSide .tally{display:flex;gap:10px}
.gSide .tally span{flex:1;background:var(--panel);border-radius:14px;padding:10px;text-align:center;font:700 30px/1.1 var(--num)}
.gSide .tally small{display:block;font:400 13px var(--font);color:var(--muted)}
.ttt{display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr);gap:12px;width:min(62vh,100%);aspect-ratio:1}
.ttt button{border:0;border-radius:20px;background:var(--panel);font:700 clamp(48px,12vh,120px)/1 var(--num)}
.ttt button.x{color:#ef4444}.ttt button.o{color:#3E6AE1}.ttt button.win{background:var(--panel2);outline:3px solid var(--ok)}
.c4{display:grid;grid-template-columns:repeat(7,1fr);grid-template-rows:repeat(6,1fr);gap:8px;background:#1f3a8a;padding:12px;border-radius:22px;width:min(calc((100vh - 230px)*7/6),100%);aspect-ratio:7/6}
.c4 button{border:0;border-radius:50%;background:var(--bg);padding:0}
.c4 button.r{background:#ef4444}.c4 button.y{background:#facc15}.c4 button.win{outline:4px solid #fff;outline-offset:-4px}
@media (max-width:900px){
  .gPlay{flex-direction:column}.gPad,.gBtns{width:100%;max-width:360px;align-self:center}.gPad{aspect-ratio:auto;height:200px}.gBtns button{height:70px}
  .gQuiz .opts{grid-template-columns:1fr}.gBoard{flex-direction:column}.gStat span{min-width:70px;font-size:20px}
}
`;
const styleEl = document.createElement("style"); styleEl.textContent = css; document.head.appendChild(styleEl);

/* ---------- helpers ---------- */
const $ = (s, el=document) => el.querySelector(s);
const ICON = {
  snake:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M4 18h8a3 3 0 0 0 0-6H8a3 3 0 0 1 0-6h10"/><circle cx="19" cy="6" r="1" fill="currentColor"/></svg>',
  blocks:'<svg viewBox="0 0 24 24" fill="currentColor"><rect x="3" y="13" width="5" height="5" rx="1"/><rect x="9" y="13" width="5" height="5" rx="1"/><rect x="9" y="7" width="5" height="5" rx="1"/><rect x="15" y="13" width="5" height="5" rx="1"/></svg>',
  racer:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 3h10l1 5v11a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V8z"/><rect x="8" y="5" width="8" height="4" rx="1" fill="#0006"/></svg>',
  quiz:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M9 9a3 3 0 1 1 4 2.8c-.7.3-1 .9-1 1.6V14"/><circle cx="12" cy="18" r="1" fill="currentColor"/></svg>',
  ttt:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M4 4l6 6M10 4l-6 6"/><circle cx="17" cy="17" r="3.5"/></svg>',
  c4:'<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="6" cy="18" r="2.5"/><circle cx="12" cy="18" r="2.5"/><circle cx="12" cy="12" r="2.5"/><circle cx="18" cy="18" r="2.5"/><circle cx="18" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/></svg>'
};
function fit(cv){ const r=cv.getBoundingClientRect(), d=Math.min(2, window.devicePixelRatio||1);
  cv.width=Math.max(1,Math.round(r.width*d)); cv.height=Math.max(1,Math.round(r.height*d)); const c=cv.getContext("2d"); c.setTransform(d,0,0,d,0,0); return {c, w:r.width, h:r.height}; }
function swipe(el, cb){ let sx=null, sy=0;
  el.addEventListener("pointerdown", e => { sx=e.clientX; sy=e.clientY; });
  el.addEventListener("pointerup", e => { if(sx==null) return; const dx=e.clientX-sx, dy=e.clientY-sy; sx=null;
    if(Math.max(Math.abs(dx),Math.abs(dy))<28) return; cb(Math.abs(dx)>Math.abs(dy) ? (dx>0?"right":"left") : (dy>0?"down":"up")); }); }
function keys(map){ const h = e => { const f = map[e.key]; if(f){ e.preventDefault(); f(); } }; window.addEventListener("keydown", h); return () => window.removeEventListener("keydown", h); }
const ARROWS = {ArrowUp:"up",ArrowDown:"down",ArrowLeft:"left",ArrowRight:"right",w:"up",s:"down",a:"left",d:"right"};
function dpad(){ return '<div class="gPad">'+
  '<span></span><button data-d="up" aria-label="up">▲</button><span></span>'+
  '<button data-d="left" aria-label="left">◀</button><span></span><button data-d="right" aria-label="right">▶</button>'+
  '<span></span><button data-d="down" aria-label="down">▼</button><span></span></div>'; }
function bindPad(el, cb){ el.querySelectorAll("[data-d]").forEach(b => b.addEventListener("pointerdown", e => { e.preventDefault(); cb(b.dataset.d); })); }
const shuffle = a => { a=[...a]; for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };

/* ================= SNAKE ================= */
function Snake(el, api){
  el.innerHTML = '<div class="gPlay"><canvas class="gCv"></canvas>'+dpad()+'</div>';
  const cv = $("canvas", el), COLS=24, ROWS=14;
  let g, body, dir, queue, food, score, timer, alive=true, delay;
  function reset(){ body=[{x:6,y:7},{x:5,y:7},{x:4,y:7}]; dir={x:1,y:0}; queue=[]; score=0; delay=140; api.score(0); place(); }
  function place(){ do{ food={x:Math.floor(Math.random()*COLS), y:Math.floor(Math.random()*ROWS)}; }while(body.some(s=>s.x===food.x&&s.y===food.y)); }
  function turn(d){ const v={up:{x:0,y:-1},down:{x:0,y:1},left:{x:-1,y:0},right:{x:1,y:0}}[d]; const lastDir=queue.length?queue[queue.length-1]:dir;
    if(v && !(v.x===-lastDir.x && v.y===-lastDir.y) && queue.length<3) queue.push(v); }
  function tick(){
    if(api.paused() || !alive) return;
    if(queue.length) dir=queue.shift();
    const h={x:body[0].x+dir.x, y:body[0].y+dir.y};
    if(h.x<0||h.y<0||h.x>=COLS||h.y>=ROWS||body.some(s=>s.x===h.x&&s.y===h.y)){ alive=false; draw(); api.over(score); return; }
    body.unshift(h);
    if(h.x===food.x&&h.y===food.y){ score+=10; api.score(score); place(); if(delay>70){ delay-=3; clearInterval(timer); timer=setInterval(tick,delay); } } else body.pop();
    draw();
  }
  function draw(){
    g = g || fit(cv); const {c,w,h}=g, s=Math.floor(Math.min(w/COLS,h/ROWS)), ox=(w-s*COLS)/2, oy=(h-s*ROWS)/2;
    c.clearRect(0,0,w,h);
    c.fillStyle="rgba(255,255,255,.03)"; for(let y=0;y<ROWS;y++) for(let x=(y%2);x<COLS;x+=2) c.fillRect(ox+x*s,oy+y*s,s,s);
    c.strokeStyle="rgba(255,255,255,.12)"; c.lineWidth=2; c.strokeRect(ox,oy,s*COLS,s*ROWS);
    c.fillStyle="#ef4444"; c.beginPath(); c.arc(ox+food.x*s+s/2, oy+food.y*s+s/2, s*.38, 0, 7); c.fill();
    body.forEach((p,i)=>{ c.fillStyle = i===0 ? "#4ade80" : "hsl(142,"+(70-i)+"%,"+(45-Math.min(20,i/2))+"%)"; const pad=i===0?1:2; c.beginPath(); c.roundRect(ox+p.x*s+pad, oy+p.y*s+pad, s-pad*2, s-pad*2, s*.3); c.fill(); });
  }
  bindPad(el, turn); swipe(cv, turn);
  const unkey = keys(Object.fromEntries(Object.entries(ARROWS).map(([k,d])=>[k,()=>turn(d)])));
  const onR = () => { g=null; draw(); }; window.addEventListener("resize", onR);
  reset(); requestAnimationFrame(()=>{ draw(); timer=setInterval(tick, delay); });
  return { stop(){ clearInterval(timer); unkey(); window.removeEventListener("resize", onR); } };
}

/* ================= BLOCKS ================= */
function Blocks(el, api){
  el.innerHTML = '<div class="gPlay"><canvas class="gCv"></canvas><div class="gBtns">'+
    '<button data-k="rot" class="wide" aria-label="rotate">⟳</button><button data-k="left" aria-label="left">◀</button><button data-k="right" aria-label="right">▶</button>'+
    '<button data-k="down" aria-label="down">▼</button><button data-k="drop" aria-label="drop">⤓</button></div></div>';
  const cv=$("canvas",el), W=10, H=20;
  const SHAPES = { I:[[1,1,1,1]], O:[[1,1],[1,1]], T:[[0,1,0],[1,1,1]], S:[[0,1,1],[1,1,0]], Z:[[1,1,0],[0,1,1]], J:[[1,0,0],[1,1,1]], L:[[0,0,1],[1,1,1]] };
  const COL = {I:"#22d3ee",O:"#facc15",T:"#a855f7",S:"#22c55e",Z:"#ef4444",J:"#3E6AE1",L:"#f97316"};
  let grid, cur, next, score, lines, level, timer, alive=true, g, bag=[];
  const pick = () => { if(!bag.length) bag=shuffle(Object.keys(SHAPES)); const k=bag.pop(); return {k, m:SHAPES[k].map(r=>[...r]), x:0, y:0}; };
  const rot = m => m[0].map((_,i)=>m.map(r=>r[i]).reverse());
  const hit = (m,x,y) => m.some((r,j)=>r.some((v,i)=>v && (x+i<0||x+i>=W||y+j>=H||(y+j>=0&&grid[y+j][x+i]))));
  function spawn(){ cur=next||pick(); next=pick(); cur.x=Math.floor((W-cur.m[0].length)/2); cur.y=-cur.m.length+1; if(hit(cur.m,cur.x,cur.y+1) && cur.y>=-1){ } }
  function lock(){
    cur.m.forEach((r,j)=>r.forEach((v,i)=>{ if(v){ if(cur.y+j<0){ alive=false; } else grid[cur.y+j][cur.x+i]=cur.k; } }));
    if(!alive){ draw(); api.over(score); return; }
    let n=0; for(let y=H-1;y>=0;y--){ if(grid[y].every(Boolean)){ grid.splice(y,1); grid.unshift(Array(W).fill(0)); n++; y++; } }
    if(n){ lines+=n; score+=[0,100,300,500,800][n]*level; level=1+Math.floor(lines/10); api.score(score); restart(); }
    spawn();
  }
  function move(dx,dy){ if(!alive||api.paused()) return false; if(!hit(cur.m,cur.x+dx,cur.y+dy)){ cur.x+=dx; cur.y+=dy; draw(); return true; } if(dy){ lock(); draw(); } return false; }
  function rotate(){ if(!alive||api.paused()) return; const m=rot(cur.m); for(const k of [0,-1,1,-2,2]) if(!hit(m,cur.x+k,cur.y)){ cur.m=m; cur.x+=k; draw(); return; } }
  function drop(){ if(!alive||api.paused()) return; let d=0; while(!hit(cur.m,cur.x,cur.y+1)){ cur.y++; d++; } score+=d*2; api.score(score); lock(); draw(); }
  function restart(){ clearInterval(timer); timer=setInterval(()=>{ if(!api.paused()) move(0,1); }, Math.max(90, 650-level*55)); }
  function cell(c,x,y,s,col){ c.fillStyle=col; c.beginPath(); c.roundRect(x+1,y+1,s-2,s-2,s*.18); c.fill(); c.fillStyle="rgba(255,255,255,.18)"; c.fillRect(x+3,y+3,s-6,s*.18); }
  function draw(){
    g=g||fit(cv); const {c,w,h}=g, s=Math.floor(Math.min((h-20)/H, (w-20)/(W+6))), bw=s*W, ox=Math.max(10,(w-bw-s*6)/2), oy=(h-s*H)/2;
    c.clearRect(0,0,w,h);
    c.fillStyle="rgba(255,255,255,.04)"; c.fillRect(ox,oy,bw,s*H);
    c.strokeStyle="rgba(255,255,255,.05)"; for(let x=1;x<W;x++){ c.beginPath(); c.moveTo(ox+x*s,oy); c.lineTo(ox+x*s,oy+s*H); c.stroke(); }
    grid.forEach((r,y)=>r.forEach((k,x)=>{ if(k) cell(c,ox+x*s,oy+y*s,s,COL[k]); }));
    if(cur){ // ghost + piece
      let gy=cur.y; while(!hit(cur.m,cur.x,gy+1)) gy++;
      c.globalAlpha=.22; cur.m.forEach((r,j)=>r.forEach((v,i)=>{ if(v&&gy+j>=0) cell(c,ox+(cur.x+i)*s,oy+(gy+j)*s,s,COL[cur.k]); })); c.globalAlpha=1;
      cur.m.forEach((r,j)=>r.forEach((v,i)=>{ if(v&&cur.y+j>=0) cell(c,ox+(cur.x+i)*s,oy+(cur.y+j)*s,s,COL[cur.k]); }));
    }
    const px=ox+bw+s; c.fillStyle="#8c8c99"; c.font="500 15px 'Noto Sans Georgian',sans-serif"; c.textAlign="left";
    if(next) next.m.forEach((r,j)=>r.forEach((v,i)=>{ if(v) cell(c,px+i*s*.8,oy+s+j*s*.8,s*.8,COL[next.k]); }));
    c.fillText(tx("lines")+": "+lines, px, oy+s*5); c.fillText(tx("level")+": "+level, px, oy+s*6);
  }
  const act = k => ({rot:rotate,left:()=>move(-1,0),right:()=>move(1,0),down:()=>{ if(move(0,1)){ score+=1; api.score(score);} },drop}[k]());
  el.querySelectorAll("[data-k]").forEach(b=>b.addEventListener("pointerdown",e=>{ e.preventDefault(); act(b.dataset.k); }));
  swipe(cv, d => act({up:"rot",left:"left",right:"right",down:"drop"}[d]));
  const unkey = keys({ArrowLeft:()=>act("left"),ArrowRight:()=>act("right"),ArrowUp:()=>act("rot"),ArrowDown:()=>act("down")," ":()=>act("drop")});
  const onR=()=>{ g=null; draw(); }; window.addEventListener("resize",onR);
  grid=Array.from({length:H},()=>Array(W).fill(0)); score=0; lines=0; level=1; api.score(0); spawn();
  requestAnimationFrame(()=>{ draw(); restart(); });
  return { stop(){ clearInterval(timer); unkey(); window.removeEventListener("resize",onR); } };
}

/* ================= 2048 ================= */
function G2048(el, api){
  el.innerHTML = '<div class="gPlay"><div class="g48"><div class="board"></div></div>'+dpad()+'</div>';
  const board=$(".board",el), N=4; let b, score, done=false;
  const COLORS={2:"#3a3a44",4:"#4a4a56",8:"#f59e0b",16:"#f97316",32:"#ef4444",64:"#dc2626",128:"#a855f7",256:"#7c3aed",512:"#3E6AE1",1024:"#0891b2",2048:"#16a34a"};
  function add(){ const e=[]; b.forEach((r,y)=>r.forEach((v,x)=>{ if(!v) e.push([y,x]); })); if(!e.length) return; const [y,x]=e[Math.floor(Math.random()*e.length)]; b[y][x]=Math.random()<.9?2:4; }
  function draw(){ board.innerHTML = b.flat().map(v=>'<div class="c" style="background:'+(v?(COLORS[v]||"#15803d"):"var(--panel2)")+'">'+(v||"")+'</div>').join(""); }
  function slide(row){ const a=row.filter(Boolean); for(let i=0;i<a.length-1;i++) if(a[i]===a[i+1]){ a[i]*=2; score+=a[i]; a.splice(i+1,1); } while(a.length<N) a.push(0); return a; }
  function move(d){
    if(done||api.paused()) return; const before=JSON.stringify(b);
    for(let i=0;i<N;i++){
      let line = d==="left"||d==="right" ? b[i] : b.map(r=>r[i]);
      if(d==="right"||d==="down") line=[...line].reverse();
      let out=slide(line); if(d==="right"||d==="down") out.reverse();
      if(d==="left"||d==="right") b[i]=out; else out.forEach((v,y)=>b[y][i]=v);
    }
    if(JSON.stringify(b)!==before){ add(); api.score(score); draw(); if(!canMove()){ done=true; api.over(score); } }
  }
  function canMove(){ for(let y=0;y<N;y++) for(let x=0;x<N;x++){ const v=b[y][x]; if(!v||(x<N-1&&b[y][x+1]===v)||(y<N-1&&b[y+1][x]===v)) return true; } return false; }
  bindPad(el, move); swipe(board, move);
  const unkey = keys(Object.fromEntries(Object.entries(ARROWS).map(([k,d])=>[k,()=>move(d)])));
  b=Array.from({length:N},()=>Array(N).fill(0)); score=0; api.score(0); add(); add(); draw();
  return { stop(){ unkey(); } };
}

/* ================= RACER ================= */
function Racer(el, api){
  el.innerHTML = '<div class="gPlay"><canvas class="gCv"></canvas><div class="gBtns"><button data-k="-1" class="wide" style="height:150px" aria-label="left">◀</button><button data-k="1" class="wide" style="height:150px" aria-label="right">▶</button></div></div>';
  const cv=$("canvas",el), LANES=4;
  let g, lane=1, px=1, cars=[], dist=0, speed=0, spawnIn=0, alive=true, raf=0, last=0, dash=0;
  const COLORS=["#ef4444","#f59e0b","#22c55e","#a855f7","#e5e7eb","#0ea5e9"];
  function steer(d){ if(!alive||api.paused()) return; lane=Math.max(0,Math.min(LANES-1,lane+d)); }
  function car(c,x,y,w,h,col,me){
    c.fillStyle="rgba(0,0,0,.35)"; c.beginPath(); c.roundRect(x-w/2+3,y-h/2+5,w,h,w*.25); c.fill();
    c.fillStyle=col; c.beginPath(); c.roundRect(x-w/2,y-h/2,w,h,w*.25); c.fill();
    c.fillStyle="rgba(10,15,25,.75)"; c.beginPath(); c.roundRect(x-w*.36,y-h*(me?.18:.32),w*.72,h*.2,4); c.fill(); c.beginPath(); c.roundRect(x-w*.34,y+h*(me?.16:.08),w*.68,h*.14,4); c.fill();
    c.fillStyle= me ? "#fde68a" : "#fca5a5"; const ly = me ? y-h/2+3 : y+h/2-7; c.fillRect(x-w*.38,ly,w*.18,4); c.fillRect(x+w*.2,ly,w*.18,4);
  }
  function frame(ts){
    const dt=Math.min(.05,(ts-(last||ts))/1000); last=ts; raf=requestAnimationFrame(frame);
    g=g||fit(cv); const {c,w,h}=g, rw=Math.min(w*.9, h*.75), rx=(w-rw)/2, lw=rw/LANES, cw=lw*.56, ch=cw*1.85, py=h-ch*.9;
    if(alive && !api.paused()){
      speed = Math.min(1100, 320 + dist/9);
      dist += speed*dt/6; dash=(dash+speed*dt)%80;
      px += (lane-px)*Math.min(1,dt*12);
      spawnIn -= dt; if(spawnIn<=0){ const free=[...Array(LANES).keys()].filter(l=>!cars.some(o=>o.lane===l&&o.y<ch*1.5)); const l=free[Math.floor(Math.random()*free.length)];
        if(l!=null && cars.filter(o=>o.y<ch*2).length<LANES-1) cars.push({lane:l,y:-ch,v:.35+Math.random()*.3,col:COLORS[Math.floor(Math.random()*COLORS.length)]});
        spawnIn = Math.max(.35, 1.1 - dist/4000) * (.6+Math.random()*.8); }
      cars.forEach(o=>o.y += speed*(1-o.v)*dt); cars=cars.filter(o=>o.y<h+ch);
      const mx=rx+lw*px+lw/2;
      for(const o of cars){ const ox=rx+lw*o.lane+lw/2; if(Math.abs(ox-mx)<cw*.86 && Math.abs(o.y-py)<ch*.9){ alive=false; api.over(Math.floor(dist)); break; } }
      api.score(Math.floor(dist));
    }
    c.clearRect(0,0,w,h);
    c.fillStyle="#0f1a12"; c.fillRect(0,0,w,h);
    c.fillStyle="#26262e"; c.fillRect(rx,0,rw,h);
    c.fillStyle="#e5e7eb"; c.fillRect(rx,0,4,h); c.fillRect(rx+rw-4,0,4,h);
    c.fillStyle="rgba(255,255,255,.55)"; for(let i=1;i<LANES;i++) for(let y=-80+dash;y<h;y+=80) c.fillRect(rx+lw*i-2,y,4,40);
    cars.forEach(o=>car(c,rx+lw*o.lane+lw/2,o.y,cw,ch,o.col,false));
    car(c,rx+lw*px+lw/2,py,cw,ch,"#3E6AE1",true);
    c.fillStyle="rgba(8,8,10,.7)"; c.beginPath(); c.roundRect(12,12,132,46,12); c.fill();
    c.fillStyle="#fff"; c.font="700 28px 'Barlow Semi Condensed',sans-serif"; c.textAlign="left"; c.fillText(Math.round(speed/6)+" km/h", 26, 45);
  }
  el.querySelectorAll("[data-k]").forEach(b=>b.addEventListener("pointerdown",e=>{ e.preventDefault(); steer(+b.dataset.k); }));
  cv.addEventListener("pointerdown", e=>{ const r=cv.getBoundingClientRect(); steer(e.clientX-r.left < r.width/2 ? -1 : 1); });
  const unkey=keys({ArrowLeft:()=>steer(-1),ArrowRight:()=>steer(1),a:()=>steer(-1),d:()=>steer(1)});
  const onR=()=>{ g=null; }; window.addEventListener("resize",onR);
  api.score(0); raf=requestAnimationFrame(frame);
  return { stop(){ cancelAnimationFrame(raf); unkey(); window.removeEventListener("resize",onR); } };
}

/* ================= QUIZ (Georgia) ================= */
// a: index of the correct option in o (always 0 here; options are shuffled on screen)
const QUIZ = [
  ["რომელია საქართველოს ყველაზე მაღალი მწვერვალი?",["შხარა","მყინვარწვერი","უშბა","თეთნულდი"]],
  ["რომელია საქართველოს უდიდესი ტბა?",["ფარავანი","პალიასტომი","ბაზალეთი","ტაბაწყური"]],
  ["ვინ არის „ვეფხისტყაოსნის“ ავტორი?",["შოთა რუსთაველი","ილია ჭავჭავაძე","აკაკი წერეთელი","ვაჟა-ფშაველა"]],
  ["რომელ წელს მოხდა დიდგორის ბრძოლა?",["1121","1204","1008","1453"]],
  ["რამდენი ასოა თანამედროვე ქართულ ანბანში?",["33","26","36","30"]],
  ["სვეტიცხოვლის ტაძარი რომელ ქალაქშია?",["მცხეთა","ქუთაისი","თელავი","გორი"]],
  ["ვარძია რომელ მხარეშია?",["სამცხე-ჯავახეთი","კახეთი","სვანეთი","აჭარა"]],
  ["ბაგრატის ტაძარი რომელ ქალაქშია?",["ქუთაისი","თბილისი","ბათუმი","ზუგდიდი"]],
  ["ვინ დააარსა გელათის მონასტერი?",["დავით აღმაშენებელი","თამარ მეფე","ვახტანგ გორგასალი","ერეკლე II"]],
  ["რომელ წელს შეიტანა UNESCO-მ ქვევრში ღვინის დაყენების ტრადიცია არამატერიალური მემკვიდრეობის სიაში?",["2013","2001","2008","2019"]],
  ["ქართული დამწერლობის რამდენი სახეობაა შეტანილი UNESCO-ს სიაში (2016)?",["3","2","4","5"]],
  ["როდის აღნიშნავს საქართველო დამოუკიდებლობის დღეს?",["26 მაისს","9 აპრილს","14 იანვარს","3 მარტს"]],
  ["რა ჰქვია საქართველოს სახელმწიფო ჰიმნს?",["თავისუფლება","დიდება","სულიკო","ჩემო კარგო ქვეყანავ"]],
  ["ნიკო ფიროსმანაშვილი ცნობილია, როგორც…",["მხატვარი","კომპოზიტორი","პოეტი","არქიტექტორი"]],
  ["რომელია ზაქარია ფალიაშვილის ოპერა?",["აბესალომ და ეთერი","ქეთო და კოტე","მინდია","კარმენი"]],
  ["რომელია წითელი ყურძნის ჯიში?",["საფერავი","რქაწითელი","მწვანე","ქისი"]],
  ["უშგული რომელ მხარეშია?",["სვანეთი","რაჭა","თუშეთი","ხევსურეთი"]],
  ["რომელი ქალაქი არ მდებარეობს შავი ზღვის სანაპიროზე?",["ქუთაისი","ბათუმი","ფოთი","ქობულეთი"]],
  ["ნარიყალას ციხე რომელ ქალაქშია?",["თბილისი","მცხეთა","სიღნაღი","ახალციხე"]],
  ["გადმოცემით, ვინ დააარსა თბილისი?",["ვახტანგ გორგასალი","დავით აღმაშენებელი","ფარნავაზი","მირიან მეფე"]],
  ["ბორჯომი, პირველ რიგში, რით არის ცნობილი?",["მინერალური წყლით","ჩაის პლანტაციებით","ზღვის კურორტით","ქვანახშირით"]],
  ["რომელ წელს დამტკიცდა ხუთჯვრიანი დროშა სახელმწიფო დროშად?",["2004","1991","1918","2008"]],
  ["ვინ დაწერა „კაცია-ადამიანი?!“",["ილია ჭავჭავაძე","აკაკი წერეთელი","ნიკო ლორთქიფანიძე","გალაკტიონ ტაბიძე"]],
  ["ვინ არის „დათა თუთაშხიას“ ავტორი?",["ჭაბუა ამირეჯიბი","ნოდარ დუმბაძე","ოთარ ჭილაძე","მიხეილ ჯავახიშვილი"]],
  ["ვინ არის „ჯაყოს ხიზნების“ ავტორი?",["მიხეილ ჯავახიშვილი","კონსტანტინე გამსახურდია","ნოდარ დუმბაძე","ილია ჭავჭავაძე"]],
  ["ვის ეკუთვნის პოემა „ალუდა ქეთელაური“?",["ვაჟა-ფშაველა","აკაკი წერეთელი","ალექსანდრე ყაზბეგი","ნიკოლოზ ბარათაშვილი"]],
  ["გერგეტის სამება რომელ დასახლებასთანაა?",["სტეფანწმინდა","მესტია","ონი","ბორჯომი"]],
  ["დმანისში ნაპოვნი უძველესი ადამიანის ნაშთები დაახლოებით რამდენი წლისაა?",["1.8 მილიონი","180 ათასი","18 ათასი","5 მილიონი"]],
  ["რამდენ მხარედ იყოფა საქართველო (ავტონომიური რესპუბლიკებისა და თბილისის გარდა)?",["9","12","7","11"]],
  ["რომელ სპორტს მისდევს ხვიჩა კვარაცხელია?",["ფეხბურთი","რაგბი","კალათბურთი","ჭიდაობა"]],
  ["რომელ წელს ითამაშა საქართველოს ფეხბურთის ნაკრებმა ევროპის ჩემპიონატზე პირველად?",["2024","2016","2021","2008"]],
  ["რა ჰქვია საქართველოს რაგბის ნაკრებს?",["ბორჯღალოსნები","ჯვაროსნები","ლომები","არწივები"]],
  ["რომელი უღელტეხილი გადის საქართველოს სამხედრო გზაზე?",["ჯვრის","რიკოთის","გომბორის","ზეკარის"]],
  ["ენგურის ჰესის თაღოვანი კაშხლის სიმაღლე დაახლოებით:",["271 მ","120 მ","500 მ","75 მ"]],
  ["რომელ წელს გაიხსნა თბილისის მეტრო?",["1966","1980","1952","1991"]],
  ["ანანურის ციხე-სიმაგრე რომელი მდინარის ნაპირზეა?",["არაგვი","რიონი","ენგური","ალაზანი"]],
  ["პრომეთეს მღვიმე რომელ ქალაქთან ახლოსაა?",["წყალტუბო","თელავი","ზუგდიდი","რუსთავი"]],
  ["მარტვილის კანიონი რომელ მხარეშია?",["სამეგრელო","კახეთი","შიდა ქართლი","მცხეთა-მთიანეთი"]],
  ["რისგან მზადდება ტრადიციული ჩურჩხელა?",["თათარა და კაკალი","თაფლი და თხილი","შაქარი და ნუში","მაწონი და ხილი"]],
  ["რომელ წელს გამოაცხადა UNESCO-მ ქართული მრავალხმიანობა კაცობრიობის ზეპირი მემკვიდრეობის შედევრად?",["2001","2013","1995","2010"]],
  ["რამდენი თეთრია ერთ ლარში?",["100","10","1000","50"]],
  ["რომელ წელს გაიხსნა მშვიდობის ხიდი თბილისში?",["2010","2004","2015","1999"]],
  ["რომელ წელს ავიდა თამარი ერთპიროვნულად ტახტზე?",["1184","1089","1301","1490"]],
  ["ჯვრის მონასტერი რომელ ქალაქთანაა?",["მცხეთა","თბილისი","გორი","კასპი"]]
];
function Quiz(el, api){
  const set = shuffle(QUIZ).slice(0,10); let i=0, right=0, busy=false;
  function intro(){
    el.innerHTML = '<div class="gQuiz"><div class="q">'+tx("quizIntro")+'</div><button class="btn go" style="align-self:flex-start;min-width:240px" id="qzGo">'+tx("start")+'</button></div>';
    $("#qzGo",el).onclick = show;
  }
  function show(){
    const [q, o] = set[i], opts = shuffle(o.map((t,k)=>({t, ok:k===0}))); busy=false;
    el.innerHTML = '<div class="gQuiz"><div class="prog"><i style="width:'+(i/set.length*100)+'%"></i></div><div class="label" style="padding:0">'+(i+1)+' / '+set.length+'</div>'+
      '<div class="q"></div><div class="opts"></div><div class="fb"></div></div>';
    $(".q",el).textContent=q;
    const box=$(".opts",el);
    opts.forEach(op=>{ const b=document.createElement("button"); b.className="opt"; b.textContent=op.t; b.onclick=()=>answer(b,op,opts,box); box.appendChild(b); });
  }
  function answer(btn, op, opts, box){
    if(busy || api.paused()) return; busy=true;
    const btns=[...box.children], correct=btns[opts.findIndex(o=>o.ok)];
    correct.classList.add("ok");
    if(op.ok){ right++; api.score(right); $(".fb",el).textContent=tx("correct"); }
    else { btn.classList.add("no"); $(".fb",el).textContent=tx("wrong")+" "+correct.textContent; }
    setTimeout(()=>{ i++; if(i<set.length) show(); else api.over(right, right+(L()==="ka"?" / 10":" / 10")); }, op.ok?900:1900);
  }
  api.score(0); intro();
  return { stop(){} };
}

/* ================= TIC-TAC-TOE (2 players) ================= */
function TTT(el){
  let b, turn="x", over=false; const tally = {x:0,o:0,d:0}; let starter="x";
  const LINES=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  el.innerHTML = '<div class="gBoard"><div class="ttt"></div><div class="gSide"><div class="who"></div>'+
    '<div class="tally"><span style="color:#ef4444">0<small>X</small></span><span>0<small>'+tx("draw")+'</small></span><span style="color:#3E6AE1">0<small>O</small></span></div>'+
    '<button class="btn go" id="tttNew">'+tx("newRound")+'</button></div></div>';
  const grid=$(".ttt",el), who=$(".who",el), tl=el.querySelectorAll(".tally span");
  function round(){ b=Array(9).fill(""); over=false; turn=starter; starter = starter==="x"?"o":"x"; draw(); }
  function draw(win){
    grid.innerHTML=""; b.forEach((v,i)=>{ const c=document.createElement("button"); c.className=v+(win&&win.includes(i)?" win":""); c.textContent=v.toUpperCase(); c.setAttribute("aria-label","cell "+(i+1)); c.onclick=()=>play(i); grid.appendChild(c); });
    if(!over) who.innerHTML = tx("turn")+' <span style="color:'+(turn==="x"?"#ef4444":"#3E6AE1")+'">'+turn.toUpperCase()+'</span>';
    tl[0].firstChild.nodeValue=tally.x; tl[1].firstChild.nodeValue=tally.d; tl[2].firstChild.nodeValue=tally.o;
  }
  function play(i){
    if(over||b[i]) return; b[i]=turn;
    const w=LINES.find(l=>l.every(k=>b[k]===turn));
    if(w){ over=true; tally[turn]++; who.textContent=turn.toUpperCase()+" "+tx("wins"); draw(w); return; }
    if(b.every(Boolean)){ over=true; tally.d++; who.textContent=tx("draw"); draw(); return; }
    turn = turn==="x"?"o":"x"; draw();
  }
  $("#tttNew",el).onclick=round; round();
  return { stop(){} };
}

/* ================= CONNECT FOUR (2 players) ================= */
function C4(el){
  const C=7, R=6; let b, turn="r", over=false, starter="r"; const tally={r:0,y:0,d:0};
  el.innerHTML = '<div class="gBoard"><div class="c4"></div><div class="gSide"><div class="who"></div>'+
    '<div class="tally"><span style="color:#ef4444">0<small>'+tx("red")+'</small></span><span>0<small>'+tx("draw")+'</small></span><span style="color:#facc15">0<small>'+tx("yellow")+'</small></span></div>'+
    '<button class="btn go" id="c4New">'+tx("newRound")+'</button></div></div>';
  const grid=$(".c4",el), who=$(".who",el), tl=el.querySelectorAll(".tally span");
  const name = p => p==="r" ? tx("red") : tx("yellow");
  function round(){ b=Array.from({length:R},()=>Array(C).fill("")); over=false; turn=starter; starter=starter==="r"?"y":"r"; draw(); }
  function draw(win){
    grid.innerHTML="";
    for(let y=0;y<R;y++) for(let x=0;x<C;x++){ const c=document.createElement("button"); const v=b[y][x]; c.className=v+(win&&win.some(p=>p[0]===y&&p[1]===x)?" win":""); c.setAttribute("aria-label","column "+(x+1)); c.onclick=()=>drop(x); grid.appendChild(c); }
    if(!over) who.innerHTML = tx("turn")+' <span style="color:'+(turn==="r"?"#ef4444":"#facc15")+'">'+name(turn)+'</span>';
    tl[0].firstChild.nodeValue=tally.r; tl[1].firstChild.nodeValue=tally.d; tl[2].firstChild.nodeValue=tally.y;
  }
  function line(y,x,dy,dx){ const p=[]; let cy=y, cx=x; while(cy>=0&&cy<R&&cx>=0&&cx<C&&b[cy][cx]===turn){ p.push([cy,cx]); cy+=dy; cx+=dx; } return p; }
  function drop(x){
    if(over) return; let y=R-1; while(y>=0 && b[y][x]) y--; if(y<0) return; b[y][x]=turn;
    for(const [dy,dx] of [[0,1],[1,0],[1,1],[1,-1]]){ const p=[...line(y,x,-dy,-dx).reverse(), ...line(y,x,dy,dx).slice(1)]; if(p.length>=4){ over=true; tally[turn]++; who.textContent=name(turn)+" "+tx("wins"); draw(p); return; } }
    if(b[0].every(Boolean)){ over=true; tally.d++; who.textContent=tx("draw"); draw(); return; }
    turn = turn==="r"?"y":"r"; draw();
  }
  $("#c4New",el).onclick=round; round();
  return { stop(){} };
}

/* ---------- catalogue ---------- */
const GAMES = [
  {id:"snake", cat:"arcade", icon:ICON.snake, c:"#16a34a", fn:Snake, score:true},
  {id:"blocks", cat:"arcade", icon:ICON.blocks, c:"#7c3aed", fn:Blocks, score:true},
  {id:"g2048", cat:"arcade", icon:'<span style="font-size:16px">2048</span>', c:"#f59e0b", fn:G2048, score:true},
  {id:"racer", cat:"race", icon:ICON.racer, c:"#e0472f", fn:Racer, score:true},
  {id:"quizG", cat:"quiz", icon:ICON.quiz, c:"#3E6AE1", fn:Quiz, score:true},
  {id:"ttt", cat:"two", icon:ICON.ttt, c:"#0891b2", fn:TTT, score:false},
  {id:"c4", cat:"two", icon:ICON.c4, c:"#1d4ed8", fn:C4, score:false}
];
const SUB = {snake:"snakeSub",blocks:"blocksSub",g2048:"g2048Sub",racer:"racerSub",quizG:"quizSub",ttt:"tttSub",c4:"c4Sub"};

/* ---------- shell ---------- */
let current=null, curGame=null, locked=false, fast=0, slow=0;
function view(){ return document.getElementById("gamesView"); }
function hub(){
  stopCurrent(); const v=view(); if(!v) return;
  const cats=["arcade","race","quiz","two"];
  v.innerHTML = '<div class="gTop"><a class="iconBtn" href="#home" aria-label="'+tx("back")+'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M15 5l-7 7 7 7"/></svg></a><h1>'+tx("title")+'</h1></div>'+
    '<div class="gHub">'+cats.map(c=>'<div class="gCat"><h2>'+tx(c)+'</h2><div class="gRow">'+GAMES.filter(g=>g.cat===c).map(g=>{
      const best=GD.store.get("best_"+g.id,0);
      return '<button class="gTile" data-g="'+g.id+'" style="--c:'+g.c+'"><span class="gi">'+g.icon+'</span><span><b>'+tx(g.id)+'</b><small>'+tx(SUB[g.id])+(g.score&&best?' · '+tx("best")+' '+best:'')+'</small></span></button>'; }).join("")+'</div></div>').join("")+'</div>';
  v.querySelectorAll("[data-g]").forEach(b=>b.onclick=()=>open(b.dataset.g));
  lockOverlay();
}
function open(id){
  stopCurrent(); const g=GAMES.find(x=>x.id===id), v=view(); curGame=g;
  v.innerHTML = '<div class="gTop"><button class="iconBtn" id="gBack" aria-label="'+tx("back")+'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M15 5l-7 7 7 7"/></svg></button><h1>'+tx(g.id)+'</h1>'+
    (g.score?'<div class="gStat"><span id="gS">0<small>'+tx("score")+'</small></span><span id="gB">'+GD.store.get("best_"+g.id,0)+'<small>'+tx("best")+'</small></span></div>':'')+
    '<button class="iconBtn" id="gRe" aria-label="'+tx("again")+'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5"/></svg></button></div><div class="gBody" id="gBody"></div>';
  $("#gBack",v).onclick=hub; $("#gRe",v).onclick=()=>open(id);
  const body=$("#gBody",v);
  const api = {
    score(n){ const s=$("#gS",v); if(s) s.firstChild.nodeValue=n; },
    paused(){ return locked; },
    over(n, label){
      const key="best_"+g.id, best=GD.store.get(key,0), rec = n>best; if(rec) GD.store.set(key,n);
      const bEl=$("#gB",v); if(bEl) bEl.firstChild.nodeValue=Math.max(n,best);
      const o=document.createElement("div"); o.className="gOver";
      o.innerHTML='<div class="card"><h2>'+(rec&&n?"🏆 "+tx("best")+"!":tx("over"))+'</h2><div class="n">'+(label||n)+'</div><button class="btn go" style="min-width:240px">'+tx("again")+'</button></div>';
      $("button",o).onclick=()=>open(id); body.appendChild(o);
    }
  };
  current = g.fn(body, api);
  lockOverlay();
}
function stopCurrent(){ if(current){ try{ current.stop(); }catch(e){} current=null; } curGame=null; }
function lockOverlay(){
  const v=view(); if(!v) return; let o=$(".gLock",v);
  if(locked && !o){ o=document.createElement("div"); o.className="gLock";
    o.innerHTML='<div><svg viewBox="0 0 24 24" width="64" height="64" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg><h2>'+tx("locked")+'</h2><p>'+tx("lockedSub")+'</p></div>';
    v.appendChild(o); }
  if(!locked && o) o.remove();
}
// lock on real GPS movement (simulation does not lock)
document.addEventListener("gd-speed", e => {
  if(!e.detail.real) return;
  const k=e.detail.kmh||0;
  if(k>5){ fast++; slow=0; } else if(k<3){ slow++; fast=0; }
  const was=locked; if(fast>=2) locked=true; if(slow>=3) locked=false;
  if(was!==locked) lockOverlay();
});
document.addEventListener("gd-lang", () => { if(!view() || view().hidden) return; curGame ? open(curGame.id) : hub(); });

window.Games = { show(){ if(!current) hub(); else lockOverlay(); }, hide(){ stopCurrent(); }, get locked(){ return locked; } };
})();
