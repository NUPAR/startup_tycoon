'use strict';
/* =====================================================================
   SCENE — 사무실 레이아웃, 직원 AI, 파티클
   ===================================================================== */
const canvas = $('scene'), ctx = canvas.getContext('2d');
let W = 1, H = 1, DPR = 1;
const S = {L:null, workers:[], particles:[], bugs:[], zoom:0, shakeT:0, shakeMag:0, alarmT:0, fireT:0, partyT:0,
  flashT:0, coffeeT:0, doorT:0, time:0, dayT:0, coinAcc:0, codeAcc:0, steamAcc:0, view:{z:1, ox:0, oy:0}, hover:null, hidden:0};

const THEMES = {
  garage:{wall:'#5d6470', wall2:'#4a505b', floorA:'#5b6068', floorB:'#53585f', desk:'#9c7a5b', deskEdge:'#6f5640', trim:'#3b4048', frame:'#2c3036'},
  wood:  {wall:'#efe0c2', wall2:'#c8a46a', floorA:'#b07d48', floorB:'#a4713e', desk:'#6d4c41', deskEdge:'#4e342e', trim:'#8d6e4a', frame:'#7a5a3a'},
  carpet:{wall:'#d9e4fb', wall2:'#4361ee', floorA:'#2f4b8a', floorB:'#34539a', desk:'#e9ecef', deskEdge:'#adb5bd', trim:'#3a56c4', frame:'#8f9bb3'},
  marble:{wall:'#15152a', wall2:'#22224a', floorA:'#e9ecef', floorB:'#d3d7dc', desk:'#f8f9fa', deskEdge:'#9aa3ad', trim:'#00f5d4', frame:'#00f5d4'},
  campus:{wall:'#1a1426', wall2:'#2a1f3d', floorA:'#3b2f2a', floorB:'#33281f', desk:'#f8f9fa', deskEdge:'#9aa3ad', trim:'#ffc94d', frame:'#ffc94d'},
};

function resize(){
  const r = canvas.parentElement.getBoundingClientRect();
  DPR = Math.min(2, window.devicePixelRatio || 1);
  W = Math.max(1, r.width); H = Math.max(1, r.height);
  canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
}

function buildLayout(tier){
  const o = OFFICES[tier], th = THEMES[o.theme], style = o.theme === 'campus' ? 'marble' : o.theme;
  const cellW = 60, cellH = 54, margin = 40, wallH = 92, sideW = 130;
  const sideX = margin + o.cols * cellW + 12, worldW = sideX + sideW;
  const desksTop = wallH + 46, deskBottom = desksTop + o.rows * cellH;
  const worldH = Math.max(deskBottom + 78, wallH + 260);
  const L = {tier, o, th, style, cellW, cellH, margin, wallH, sideX, sideW, worldW, worldH, desksTop, deskBottom, corridorY:wallH + 20};
  L.desks = [];
  const nd = Math.min(o.seats, o.cols * o.rows);
  for (let r = 0; r < o.rows; r++) for (let k = 0; k < o.cols; k++){
    if (L.desks.length >= nd) break;
    const x = margin + k * cellW + cellW / 2, y = desksTop + r * cellH;
    L.desks.push({x, y, seatX:x, seatY:y + 31, aisleX:x + cellW / 2, occ:null, mug:pick(['#ff6b6b','#ffd166','#4cc9f0','#ffffff','#7b2ff7'])});
  }
  L.door = {x:22, y:wallH + 10, aisleX:22};
  L.coffee = {x:sideX + 20}; L.cooler = {x:sideX + 52}; L.server = {x:sideX + 100};
  L.pois = [
    {x:sideX + 20, y:wallH + 24, face:'up', name:'커피 타임 ☕'},
    {x:sideX + 52, y:wallH + 24, face:'up', name:'정수기 앞 수다'},
  ];
  L.props = [];
  if (tier >= 1){
    L.props.push({type:'plant', x:sideX + sideW - 14, y:worldH - 12}, {type:'couch', x:sideX + 60, y:wallH + 110});
    L.pois.push({x:sideX + 46, y:wallH + 122, face:'down', sit:true, name:'소파에서 휴식'}, {x:sideX + 74, y:wallH + 122, face:'down', sit:true, name:'소파에서 휴식'});
  }
  if (tier >= 2){
    L.props.push({type:'arcade', x:sideX + 30, y:wallH + 176}, {type:'plant', x:14, y:worldH - 12}, {type:'plant', x:sideX + 96, y:wallH + 178});
    L.pois.push({x:sideX + 30, y:wallH + 189, face:'up', name:'오락기 삼매경 🕹️'});
  }
  if (tier >= 3){
    L.props.push({type:'pong', x:sideX + 82, y:wallH + 250}, {type:'plant', x:sideX + sideW - 14, y:wallH + 50});
    L.pois.push({x:sideX + 50, y:wallH + 254, face:'right', pong:true, name:'탁구 한 판 🏓'}, {x:sideX + 114, y:wallH + 254, face:'left', pong:true, name:'탁구 한 판 🏓'});
  }
  L.windows = [];
  if (style === 'garage'){
    L.garageDoor = {x:46, y:16, w:Math.min(200, sideX - 60), h:wallH - 16};
    const gw = (L.garageDoor.w - 20) / 4;
    for (let i = 0; i < 4; i++) L.windows.push({x:L.garageDoor.x + 10 + i * gw, y:24, w:gw - 6, h:13});
  } else if (style === 'marble'){
    L.windows.push({x:46, y:8, w:sideX - 56, h:wallH - 26});
  } else {
    const n = style === 'wood' ? 2 : 3, avail = sideX - 60, ww = Math.min(96, avail / n - 18);
    for (let i = 0; i < n; i++){ const cx = 50 + avail * (i + .5) / n; L.windows.push({x:cx - ww / 2, y:14, w:ww, h:wallH - 40}); }
  }
  L.skyTop = Math.min(...L.windows.map(w => w.y));
  L.skyBase = Math.max(...L.windows.map(w => w.y + w.h));
  const skyH = L.skyBase - L.skyTop;
  L.stars = []; for (let i = 0; i < 70; i++) L.stars.push({x:rand(0, worldW), y:rand(L.skyTop, L.skyBase - skyH * .3), tw:rand(0, 6)});
  L.city = []; let x = 0;
  while (x < worldW){
    const w = Math.floor(rand(16, 44)), h = Math.max(6, skyH * rand(.3, .85)), wins = [];
    for (let yy = 4; yy < h - 3; yy += 6) for (let xx = 3; xx < w - 4; xx += 6) wins.push({x:xx, y:yy, th:Math.random()});
    L.city.push({x, w, h, c:pick(['#1b1f3b','#232946','#2d3250','#1f2544','#28284d']), wins});
    x += w + Math.floor(rand(0, 5));
  }
  L.stains = []; for (let i = 0; i < 9; i++) L.stains.push({x:rand(20, worldW - 20), y:rand(wallH + 20, worldH - 20), r:rand(5, 16)});
  return L;
}
function nearestAisle(x){ const L = S.L; return clamp(L.margin + Math.round((x - L.margin) / L.cellW) * L.cellW, L.margin, L.margin + L.o.cols * L.cellW); }
function overflowSpot(i){
  const L = S.L, cols = Math.max(3, Math.floor((L.sideX - L.margin - 10) / 26));
  const row = Math.floor(i / cols) % 3, col = i % cols, layer = Math.floor(i / (cols * 3)) % 2;
  const x = L.margin + 8 + col * 26 + layer * 13, y = L.deskBottom + 18 + row * 22 + layer * 6;
  return {x, y, aisleX:nearestAisle(x)};
}

/* ---------------- 직원 ---------------- */
let workerId = 0;
class Worker {
  constructor(role){
    const L = S.L;
    this.id = ++workerId; this.role = role; this.name = pick(KR_LAST) + pick(KR_FIRST);
    this.skin = pick(['#f8d5b8','#eac0a0','#d9a77c','#b97a56','#8d5a3b']);
    this.hair = pick(['#2b1b14','#4a2f1d','#7a4a24','#c58b3c','#1d1d1d','#9b3d2e','#6a6a6a','#5b2a86']);
    this.pants = pick(['#2b2d42','#3d405b','#22333b','#4a4e69','#283618']);
    this.x = L.door.x; this.y = L.door.y; this.aisleX = L.door.x;
    this.path = []; this.state = 'walk'; this.goal = null; this.desk = null; this.spot = null; this.poi = null;
    this.timer = rand(6, 14); this.chatT = rand(2, 12); this.anim = Math.random() * 10;
    this.bubble = null; this.newT = 7; this.facing = 'down'; this.moving = false;
    this.leaving = false; this.dead = false; this.started = false; this.delay = 0;
  }
  walkTo(x, y, ax, goal){
    const cy = S.L.corridorY;
    this.path = [{x:this.aisleX, y:this.y}, {x:this.aisleX, y:cy}, {x:ax, y:cy}, {x:ax, y}, {x, y}];
    this.aisleX = ax; this.goal = goal; this.state = 'walk';
  }
  goSeat(){
    if (this.desk) this.walkTo(this.desk.seatX, this.desk.seatY, this.desk.aisleX, 'seat');
    else { const sp = this.spot || overflowSpot(0); this.walkTo(sp.x, sp.y, sp.aisleX, 'seat'); }
  }
  goPoi(){
    const p = pick(S.L.pois); this.poi = p; const fixed = p.sit || p.pong;
    this.walkTo(p.x + (fixed ? 0 : rand(-5, 5)), p.y + (fixed ? 0 : rand(-2, 3)), p.x, 'poi');
  }
  leave(){
    this.leaving = true; this.newT = 0;
    if (this.desk){ this.desk.occ = null; this.desk = null; }
    if (!this.started){ this.dead = true; return; }
    this.say(pick(['😢','👋','📦']));
    this.walkTo(S.L.door.x, S.L.door.y, S.L.door.aisleX, 'leave');
  }
  say(t){ this.bubble = {text:t, t:2.4}; }
  moodText(){
    const m = game.c ? game.c.morale : 70;
    if (this.state === 'floor' && Math.random() < .5) return pick(['자리 없어요!','🪑?','😣']);
    if (m < 35) return pick(['😩','😡','💢','😓']);
    if (m > 80 && Math.random() < .5) return pick(['😄','❤️','✨','🙌']);
    return pick(ROLES[this.role].chat);
  }
  arrive(){
    const g = this.goal; this.moving = false;
    if (g === 'leave'){ this.dead = true; return; }
    if (g === 'seat'){ this.state = this.desk ? 'work' : 'floor'; this.facing = this.desk ? 'up' : 'down'; this.timer = rand(8, 20); }
    else if (g === 'poi'){ this.state = 'poi'; this.facing = this.poi.face; this.timer = rand(3, 7); }
    else if (g === 'dance'){ this.state = 'dance'; this.facing = 'down'; }
  }
  statusText(){
    if (this.leaving) return '퇴사합니다 📦';
    if (this.moving) return this.goal === 'dance' ? '파티 가는 중!' : '이동 중';
    return {work:'열일 중', floor:'자리가 없어 바닥에서 근무', poi:this.poi ? this.poi.name : '휴식', dance:'파티 중! 🎉'}[this.state] || '출근 중';
  }
  update(dt){
    this.anim += dt;
    if (this.delay > 0){ this.delay -= dt; return; }
    if (!this.started){ this.started = true; S.doorT = 0.8; if (!this.leaving) this.goSeat(); }
    if (this.newT > 0) this.newT -= dt;
    if (this.bubble){ this.bubble.t -= dt; if (this.bubble.t <= 0) this.bubble = null; }
    if (this.path.length){
      const p = this.path[0], dx = p.x - this.x, dy = p.y - this.y, d = Math.hypot(dx, dy), sp = (this.leaving ? 62 : 50) * dt;
      if (d > 0.01){ if (Math.abs(dx) > Math.abs(dy)) this.facing = dx < 0 ? 'left' : 'right'; else this.facing = dy < 0 ? 'up' : 'down'; }
      if (d <= sp){ this.x = p.x; this.y = p.y; this.path.shift(); if (!this.path.length) this.arrive(); }
      else { this.x += dx / d * sp; this.y += dy / d * sp; }
      this.moving = this.path.length > 0;
      if (Math.hypot(this.x - S.L.door.x, this.y - S.L.door.y) < 18) S.doorT = 0.4;
      return;
    }
    this.moving = false; this.timer -= dt; this.chatT -= dt;
    if (this.chatT <= 0 && this.state !== 'dance'){ this.chatT = rand(6, 16); if (Math.random() < .6) this.say(this.moodText()); }
    if (this.state === 'work' || this.state === 'floor'){
      if (this.timer <= 0){ const low = game.c && game.c.morale < 40; if (Math.random() < (low ? .55 : .3)) this.goPoi(); else this.timer = rand(6, 14); }
    } else if (this.state === 'poi'){ if (this.timer <= 0) this.goSeat(); }
    else if (this.state === 'dance'){ if (S.partyT <= 0) this.goSeat(); else if (Math.random() < dt * .35) this.say(pick(['🎉','🕺','💃','🎶','🥳'])); }
    else if (this.state === 'walk') this.goSeat();
  }
}

function syncWorkers(){
  const c = game.c; if (!c || !S.L) return;
  const L = S.L, hc = c.staffTotal;
  const over = hc > c.seats ? Math.min(24, hc - c.seats) : 0;
  const cap = Math.min(L.desks.length, c.seats) + over, scale = hc > cap ? cap / hc : 1;
  let delay = 0, shown = 0;
  for (const role of ROLE_KEYS){
    const target = Math.round(c.staff[role] * scale); shown += target;
    const alive = S.workers.filter(w => w.role === role && !w.leaving);
    let diff = target - alive.length;
    while (diff > 0){ const w = new Worker(role); w.delay = delay; delay += 0.4; S.workers.push(w); diff--; }
    if (diff < 0){
      const order = alive.slice().sort((a, b) => ((a.desk ? 1 : 0) - (b.desk ? 1 : 0)) || (b.id - a.id));
      for (let i = 0; i < -diff; i++) order[i].leave();
    }
  }
  S.hidden = Math.max(0, hc - shown);
  assignDesks();
}
function assignDesks(){
  const L = S.L;
  for (const d of L.desks) if (d.occ && (d.occ.leaving || d.occ.dead)) d.occ = null;
  const free = L.desks.filter(d => !d.occ); let fi = 0, oi = 0;
  for (const w of S.workers){
    if (w.leaving || w.desk || fi >= free.length) continue;
    w.desk = free[fi++]; w.desk.occ = w; w.spot = null;
    if (w.started && w.state !== 'dance' && w.goal !== 'dance') w.goSeat();
  }
  for (const w of S.workers){
    if (w.leaving || w.desk) continue;
    const sp = overflowSpot(oi++), changed = !w.spot || w.spot.x !== sp.x || w.spot.y !== sp.y;
    w.spot = sp;
    if (changed && w.started && w.state === 'floor') w.goSeat();
  }
}
function placeInstantly(){
  for (const w of S.workers){
    w.delay = 0; w.started = true; w.newT = 0; w.path = [];
    const t = w.desk ? {x:w.desk.seatX, y:w.desk.seatY, aisleX:w.desk.aisleX} : w.spot;
    w.x = t.x; w.y = t.y; w.aisleX = t.aisleX;
    w.state = w.desk ? 'work' : 'floor'; w.facing = w.desk ? 'up' : 'down'; w.timer = rand(2, 16);
  }
}
function moveIn(){
  S.L = buildLayout(game.c.office);
  S.workers = S.workers.filter(w => !w.leaving);
  S.workers.forEach((w, i) => {
    w.desk = null; w.spot = null; w.path = []; w.x = S.L.door.x; w.y = S.L.door.y; w.aisleX = S.L.door.x;
    w.started = false; w.delay = i * 0.12; w.state = 'walk'; w.goal = null;
  });
  S.bugs = []; S.particles = [];
  syncWorkers();
}
function startParty(sec){
  const L = S.L; S.partyT = sec || 10;
  const cx = (L.margin + L.sideX) / 2, cy = (L.desksTop + L.deskBottom) / 2, rad = Math.min(120, (L.sideX - L.margin) / 2 - 10);
  for (const w of S.workers){
    if (w.leaving || !w.started) continue;
    const a = rand(0, Math.PI * 2), r = rand(8, rad), x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * .55;
    w.walkTo(x, y, nearestAisle(x), 'dance');
  }
}

/* ---------------- 파티클 & 효과 ---------------- */
function spawn(p){
  if (S.particles.length > 700) return;
  const o = Object.assign({x:0, y:0, vx:0, vy:0, g:0, life:1, size:6, color:'#fff', type:'text', text:'', rot:0, vr:0}, p);
  o.max = o.life; S.particles.push(o);
}
function shake(m, t){ S.shakeMag = Math.max(S.shakeMag, m); S.shakeT = Math.max(S.shakeT, t); }
const FX = {
  confetti(n){
    const L = S.L; if (!L) return;
    const cols = ['#f72585','#00f5d4','#ffd166','#7b2ff7','#4cc9f0','#06d6a0'];
    for (let i = 0; i < n; i++) spawn({type:'confetti', x:rand(0, L.worldW), y:rand(-30, 10), vx:rand(-20, 20), vy:rand(20, 70), g:30, life:rand(2.5, 4.5), color:pick(cols), rot:rand(0, 6), vr:rand(-8, 8)});
  },
  viral(){
    const L = S.L; if (!L) return;
    for (let i = 0; i < 45; i++) spawn({type:'emoji', text:pick(['💰','⭐','❤️','🚀','👍']), x:L.door.x + rand(0, L.sideX), y:L.wallH + rand(10, 80), vx:rand(-25, 25), vy:rand(-70, -25), g:35, life:rand(1.6, 2.6), size:rand(9, 15)});
    this.confetti(60); shake(2, .3);
  },
  crash(){ S.fireT = 9; S.alarmT = 3.2; shake(7, .9); sfx('alarm'); },
  money(){
    const L = S.L; if (!L) return;
    for (let i = 0; i < 55; i++) spawn({type:'emoji', text:pick(['💵','💰','🪙']), x:rand(0, L.worldW), y:rand(-60, 0), vx:rand(-10, 10), vy:rand(40, 90), g:50, life:rand(2, 3.2), size:rand(9, 14), vr:rand(-3, 3)});
  },
  bad(){ shake(3.5, .45); },
  bugs(n){ const L = S.L; if (!L) return; for (let i = 0; i < n; i++) S.bugs.push({x:rand(L.margin, L.sideX), y:rand(L.desksTop, L.worldH - 10), a:rand(0, 7), life:rand(18, 30)}); },
  hack(){
    for (const w of S.workers) if (w.role === 'dev' && w.started) for (let i = 0; i < 8; i++)
      spawn({type:'text', text:pick(['</>','{ }','⚡','+1']), x:w.x + rand(-8, 8), y:w.y - 24, vx:rand(-15, 15), vy:rand(-50, -20), life:rand(1, 1.8), size:5, color:pick(['#4cc9f0','#39ff88','#ffd166'])});
    this.confetti(40);
  },
};

function updateScene(dt, vdt, simDt){
  const L = S.L; if (!L) return;
  for (const w of S.workers) w.update(vdt);
  if (S.workers.some(w => w.dead)) S.workers = S.workers.filter(w => !w.dead);
  S.shakeT = Math.max(0, S.shakeT - dt); if (S.shakeT <= 0) S.shakeMag = 0;
  for (const k of ['alarmT','flashT','doorT','fireT','coffeeT','partyT']) S[k] = Math.max(0, S[k] - dt);
  if (S.fireT > 0){
    const s = L.server;
    for (let i = 0; i < 2; i++) spawn({type:'fire', x:s.x + rand(-12, 12), y:L.wallH - rand(4, 64), vx:rand(-6, 6), vy:rand(-45, -20), life:rand(.4, .8), size:rand(3, 6), color:pick(['#ff6b00','#ffb703','#ff3d00'])});
    if (Math.random() < .35) spawn({type:'smoke', x:s.x + rand(-10, 10), y:L.wallH - 66, vx:rand(-6, 6), vy:rand(-25, -12), life:rand(1.2, 2), size:4, color:'50,50,60'});
  }
  S.steamAcc += dt;
  if (S.steamAcc > .55){ S.steamAcc = 0; spawn({type:'smoke', x:L.coffee.x + 2 + rand(-2, 2), y:L.wallH - 38, vx:rand(-3, 3), vy:rand(-14, -8), life:1.3, size:1.6, color:'255,255,255'}); }
  if (S.partyT > 0 && Math.random() < .7)
    spawn({type:'confetti', x:rand(0, L.worldW), y:-5, vx:rand(-15, 15), vy:rand(25, 55), g:20, life:rand(3, 5), color:pick(['#f72585','#00f5d4','#ffd166','#7b2ff7','#4cc9f0']), rot:rand(0, 6), vr:rand(-8, 8)});
  if (simDt > 0 && game.c){
    S.coinAcc += simDt * clamp(game.c.mrr / 3e7, .25, 5);
    while (S.coinAcc >= 1){
      S.coinAcc -= 1;
      const ws = S.workers.filter(w => w.state === 'work' && w.role !== 'dev' && !w.moving);
      const src = ws.length ? pick(ws) : pick(S.workers.filter(w => w.started && !w.moving && !w.leaving));
      if (src) spawn({type:'text', text:'₩', x:src.x + rand(-3, 3), y:src.y - 27, vy:-24, life:1.3, size:6, color:'#2ee59d'});
    }
    S.codeAcc += simDt * Math.min(20, game.c.staff.dev) * .3;
    while (S.codeAcc >= 1){
      S.codeAcc -= 1;
      const es = S.workers.filter(w => w.role === 'dev' && w.state === 'work' && !w.moving);
      if (es.length){ const e = pick(es); spawn({type:'text', text:pick(['</>','+q','{ }']), x:e.x + rand(-4, 4), y:e.y - 27, vy:-20, life:1.2, size:4, color:'#4cc9f0'}); }
    }
  }
  for (const b of S.bugs){
    b.life -= dt; b.a += rand(-3, 3) * dt; b.x += Math.cos(b.a) * 20 * dt; b.y += Math.sin(b.a) * 20 * dt;
    if (b.x < 5 || b.x > L.worldW - 5) b.a = Math.PI - b.a;
    if (b.y < L.wallH + 5 || b.y > L.worldH - 5) b.a = -b.a;
    b.x = clamp(b.x, 5, L.worldW - 5); b.y = clamp(b.y, L.wallH + 5, L.worldH - 5);
  }
  S.bugs = S.bugs.filter(b => b.life > 0);
  for (const p of S.particles){ p.life -= dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; }
  S.particles = S.particles.filter(p => p.life > 0);
}
