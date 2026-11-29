'use strict';
/* =====================================================================
   DRAW — 픽셀 아트 사무실 렌더링
   ===================================================================== */
const EMOJI_FONT = '"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
const KR_FONT = 'Pretendard,"Malgun Gothic","Apple SD Gothic Neo",sans-serif';
const SKY = [
  [0,'#3b2c6b','#ffb37a'],[0.12,'#4ba3e3','#b8e6ff'],[0.55,'#3d8fd9','#a6dcff'],[0.68,'#5a3f8f','#ff8a5c'],
  [0.78,'#1c1745','#6b3c7a'],[0.86,'#070a1f','#1a1840'],[0.96,'#070a1f','#1a1840'],[1,'#3b2c6b','#ffb37a']];
function skyAt(t, i){
  for (let k = 0; k < SKY.length - 1; k++){ const a = SKY[k], b = SKY[k + 1]; if (t >= a[0] && t <= b[0]) return mixHex(a[i + 1], b[i + 1], (t - a[0]) / (b[0] - a[0])); }
  return SKY[0][i + 1];
}
function nightness(t){ if (t < .7) return 0; if (t < .82) return (t - .7) / .12; if (t < .95) return 1; return 1 - (t - .95) / .05; }
function R(x, y, w, h, c){ ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }
function circle(x, y, r, c){ ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
function rrect(x, y, w, h, r){ ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

function drawSky(L){
  const t = S.dayT, n = nightness(t);
  ctx.save(); ctx.beginPath(); for (const w of L.windows) ctx.rect(w.x, w.y, w.w, w.h); ctx.clip();
  const g = ctx.createLinearGradient(0, L.skyTop, 0, L.skyBase);
  g.addColorStop(0, skyAt(t, 0)); g.addColorStop(1, skyAt(t, 1)); ctx.fillStyle = g; ctx.fillRect(0, 0, L.worldW, L.skyBase);
  if (n > 0) for (const s of L.stars){ ctx.fillStyle = `rgba(255,255,255,${n * (.5 + .5 * Math.sin(S.time * 2 + s.tw))})`; ctx.fillRect(s.x, s.y, 1, 1); }
  const skyH = L.skyBase - L.skyTop;
  if (t < .8){ const u = t / .8; circle(L.worldW * (.05 + u * .9), L.skyBase - Math.sin(u * Math.PI) * skyH * .85, Math.max(3, skyH * .12), '#ffe27a'); }
  if (t > .74){ const u = (t - .74) / .26; ctx.globalAlpha = Math.min(1, n * 1.2); circle(L.worldW * (.1 + u * .8), L.skyBase - Math.sin(u * Math.PI) * skyH * .8 - 2, Math.max(2.5, skyH * .09), '#f1f1ff'); ctx.globalAlpha = 1; }
  for (const b of L.city){
    const by = L.skyBase - b.h; R(b.x, by, b.w, b.h, b.c);
    for (const wn of b.wins){ ctx.fillStyle = wn.th < n * .75 ? '#ffd166' : 'rgba(255,255,255,0.05)'; ctx.fillRect(b.x + wn.x, by + wn.y, 3, 3); }
  }
  ctx.restore();
  ctx.strokeStyle = L.th.frame; ctx.lineWidth = L.style === 'marble' ? 1.5 : 3;
  for (const w of L.windows){
    ctx.strokeRect(w.x, w.y, w.w, w.h);
    if (L.style !== 'garage'){
      const step = L.style === 'marble' ? 60 : w.w / 2;
      for (let xx = w.x + step; xx < w.x + w.w - 2; xx += step) R(xx - 1, w.y, 2, w.h, L.th.frame);
      ctx.fillStyle = 'rgba(255,255,255,.07)'; ctx.beginPath(); ctx.moveTo(w.x + 6, w.y + w.h); ctx.lineTo(w.x + 18, w.y); ctx.lineTo(w.x + 30, w.y); ctx.lineTo(w.x + 18, w.y + w.h); ctx.fill();
    }
  }
  if (L.style === 'marble'){ ctx.shadowColor = L.th.trim; ctx.shadowBlur = 8; R(46, L.wallH - 18, L.sideX - 56, 2, L.th.trim); ctx.shadowBlur = 0; }
}
function drawSign(L){
  const name = game.c ? game.c.name : '스타트업', cx = (L.margin + L.sideX) / 2, st = L.style;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `800 ${st === 'marble' ? 11 : 8}px ${KR_FONT}`;
  const tw = ctx.measureText(name).width + 14;
  if (st === 'garage'){
    ctx.save(); ctx.translate(Math.min(cx, L.sideX - tw / 2 - 4), 54); ctx.rotate(-.04);
    R(-tw / 2, -8, tw, 16, '#c9a26b'); R(-tw / 2, 6, tw, 2, '#a07a45'); ctx.fillStyle = '#2b2b2b'; ctx.fillText(name, 0, 0.5); ctx.restore();
  } else if (st === 'wood'){
    R(cx - tw / 2, 3, tw, 15, '#5d4037'); R(cx - tw / 2 + 2, 5, tw - 4, 11, '#8d6e63'); ctx.fillStyle = '#fff3d6'; ctx.fillText(name, cx, 11);
  } else if (st === 'carpet'){
    R(cx - tw / 2, 2, tw, 15, '#1b2a6b'); ctx.fillStyle = '#ffffff'; ctx.fillText(name, cx, 10);
  } else {
    const campus = L.o.theme === 'campus', c1 = campus ? '#ffc94d' : '#ff4fa0';
    ctx.globalAlpha = Math.random() < .02 ? .4 : 1;
    ctx.shadowColor = c1; ctx.shadowBlur = 14; ctx.fillStyle = campus ? '#ffe9a8' : '#ff9ccf'; ctx.fillText(name, cx, 26);
    ctx.shadowColor = L.th.trim; ctx.shadowBlur = 10; ctx.font = '5px "Press Start 2P", monospace'; ctx.fillStyle = '#e8fffb';
    ctx.fillText(campus ? '★ CAMPUS ★' : '★ HEADQUARTERS ★', cx, 41);
    ctx.shadowBlur = 0; ctx.globalAlpha = 1;
  }
}
function drawWall(L){
  const th = L.th;
  R(0, 0, L.worldW, L.wallH, th.wall);
  if (L.style === 'garage'){
    const g = L.garageDoor; R(g.x, g.y, g.w, g.h, '#8d99ae');
    for (let y = g.y + 4; y < g.y + g.h; y += 8) R(g.x, y, g.w, 1.5, '#6c7589');
    R(g.x - 4, g.y - 4, g.w + 8, 4, '#3b4048'); R(g.x - 4, g.y, 4, g.h, '#3b4048'); R(g.x + g.w, g.y, 4, g.h, '#3b4048');
  } else R(0, L.wallH - 16, L.worldW, 16, th.wall2);
  drawSky(L); drawSign(L);
  R(0, L.wallH - 3, L.worldW, 3, 'rgba(0,0,0,.35)');
  const cx = L.sideX + 40, cy = 26; circle(cx, cy, 10, '#222'); circle(cx, cy, 8.5, '#f8f9fa');
  const a1 = S.dayT * Math.PI * 4 - Math.PI / 2, a2 = S.dayT * Math.PI * 48 - Math.PI / 2;
  ctx.strokeStyle = '#222'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a1) * 4.5, cy + Math.sin(a1) * 4.5); ctx.stroke();
  ctx.strokeStyle = '#e63946'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a2) * 7, cy + Math.sin(a2) * 7); ctx.stroke();
  const aw = game.c ? Math.min(game.c.awards, 10) : 0;
  if (aw > 0){
    const sx = 46, sy = L.wallH - 20; R(sx - 2, sy, aw * 11 + 4, 3, '#6d4c41');
    for (let i = 0; i < aw; i++){ const x = sx + i * 11 + 4; R(x - 3, sy - 9, 7, 5, '#ffd166'); R(x - 1, sy - 4, 3, 2, '#e0a800'); R(x - 2, sy - 2, 5, 2, '#b8860b'); }
  }
}
function drawFloor(L){
  const th = L.th, y0 = L.wallH, h = L.worldH - y0, W2 = L.worldW;
  if (L.style === 'garage'){
    R(0, y0, W2, h, th.floorA);
    for (let x = 80; x < W2; x += 80) R(x, y0, 1, h, 'rgba(0,0,0,.18)');
    for (let y = y0 + 80; y < L.worldH; y += 80) R(0, y, W2, 1, 'rgba(0,0,0,.18)');
    for (const s of L.stains){ ctx.fillStyle = 'rgba(20,20,25,.25)'; ctx.beginPath(); ctx.ellipse(s.x, s.y, s.r, s.r * .55, 0, 0, 7); ctx.fill(); }
  } else if (L.style === 'wood' || L.o.theme === 'campus'){
    for (let y = y0, row = 0; y < L.worldH; y += 10, row++){
      R(0, y, W2, 10, row % 2 ? th.floorA : th.floorB);
      for (let x = (row * 37) % 80; x < W2; x += 80) R(x, y, 1, 10, 'rgba(0,0,0,.3)');
    }
  } else if (L.style === 'carpet'){
    R(0, y0, W2, h, th.floorA);
    for (let y = y0, r = 0; y < L.worldH; y += 30, r++) for (let x = (r % 2) * 30; x < W2; x += 60) R(x, y, 30, 30, th.floorB);
  } else {
    for (let y = y0, r = 0; y < L.worldH; y += 24, r++) for (let x = 0, k = 0; x < W2; x += 24, k++) R(x, y, 24, 24, (r + k) % 2 ? th.floorA : th.floorB);
  }
  const g = ctx.createLinearGradient(0, y0, 0, y0 + 16); g.addColorStop(0, 'rgba(0,0,0,.32)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(0, y0, W2, 16);
}
function drawBackProps(L){
  const wh = L.wallH, th = L.th, d = L.door, dx = d.x - 12, dy = wh - 46;
  R(dx - 3, dy - 3, 30, 49, th.trim);
  if (S.doorT > 0){ R(dx, dy, 24, 46, '#0b0b14'); R(dx, dy, 5, 46, '#8b5a2b'); }
  else { R(dx, dy, 24, 46, '#8b5a2b'); R(dx + 3, dy + 4, 18, 16, '#7a4c22'); R(dx + 3, dy + 24, 18, 18, '#7a4c22'); R(dx + 18, dy + 24, 3, 3, '#ffd166'); }
  R(d.x - 9, dy - 13, 18, 8, '#0a7a33'); ctx.fillStyle = '#d8ffe4'; ctx.font = '4px "Press Start 2P"'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('EXIT', d.x, dy - 8.6);
  const cx = L.coffee.x;
  R(cx - 15, wh - 12, 30, 18, '#7f5539'); R(cx - 15, wh - 13, 30, 3, '#9c6644');
  R(cx - 8, wh - 36, 16, 24, '#2d2d2d'); R(cx - 6, wh - 33, 12, 6, '#555'); R(cx + 3, wh - 25, 2, 2, '#ff4d6d'); R(cx - 3, wh - 18, 6, 5, '#f8f9fa');
  const kx = L.cooler.x;
  R(kx - 6, wh - 22, 12, 28, '#e9ecef'); R(kx - 6, wh + 2, 12, 4, '#ced4da');
  ctx.fillStyle = 'rgba(116,192,252,.85)'; rrect(kx - 6, wh - 40, 12, 18, 3); ctx.fill();
  R(kx - 4, wh - 36, 2, 10, 'rgba(255,255,255,.5)'); R(kx - 1, wh - 14, 2, 3, '#4dabf7');
  const sx = L.server.x, fire = S.fireT > 0;
  R(sx - 14, wh - 66, 28, 72, '#16161d'); R(sx - 14, wh - 66, 28, 3, '#2b2b38');
  for (let r = 0; r < 8; r++){
    const y = wh - 60 + r * 8; R(sx - 12, y, 24, 6, '#22222e');
    for (let k = 0; k < 3; k++){
      const on = ((r * 7 + k * 13 + Math.floor(S.time * (fire ? 12 : 4))) * 2654435761 >>> 0) % 5 > 1;
      R(sx - 10 + k * 4, y + 2, 2, 2, fire ? (on ? '#ff1f3d' : '#4a0010') : (on ? '#39ff88' : '#0b3d1f'));
    }
    R(sx + 2, y + 2, 8, 1.5, '#444');
  }
  if (fire){ ctx.globalAlpha = .25 + .2 * Math.sin(S.time * 18); circle(sx, wh - 30, 34, '#ff3d00'); ctx.globalAlpha = 1; }
}
function drawChair(x, y){
  R(x - 1, y - 2, 2, 4, '#1a1a22'); R(x - 6, y + 1, 12, 2, '#1a1a22');
  R(x - 7, y - 8, 14, 5, '#3d3d52'); R(x - 7, y - 17, 14, 9, '#2b2b38'); R(x - 7, y - 17, 14, 2, '#4a4a63');
}
function drawScreen(x, y, w, h, role, t, id){
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  if (role === 'dev'){
    R(x, y, w, h, '#071a12'); const off = Math.floor(t * 4);
    for (let i = 0; i < 4; i++){ const k = (i + off + id) % 7, lw = 3 + ((k * 37 + id * 13) % 11); R(x + 1 + (k % 2) * 2, y + 1 + i * 2.6, Math.min(w - 3, lw), 1.4, k % 3 === 0 ? '#4cc9f0' : '#39ff88'); }
  } else if (role === 'sales'){
    R(x, y, w, h, '#1a1205');
    for (let i = 0; i < 4; i++){ const bh = 2 + ((i * 3 + Math.floor(t * 1.5) + id) % 5) * 1.6; R(x + 2 + i * 4, y + h - 1 - bh, 3, bh, '#ffb703'); }
  } else if (role === 'mkt'){
    const g = ctx.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, '#7b2ff7'); g.addColorStop(1, '#f72585'); ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    const s = 1 + Math.sin(t * 4) * .3; R(x + w / 2 - 2 * s, y + h / 2 - 1.5 * s, 4 * s, 3 * s, '#fff');
  } else if (role === 'ops'){
    R(x, y, w, h, '#160f24'); for (let i = 0; i < 3; i++) R(x + 2, y + 2 + i * 3, w - 4, 1.5, i === Math.floor(t) % 3 ? '#b388ff' : '#4a3a6a');
  } else {
    R(x, y, w, h, '#04140f'); const k = Math.floor(t * .8 + id) % 3;
    for (let i = 0; i < 3; i++){ const left = (i + k) % 2 === 0; R(left ? x + 1 : x + w - 9, y + 1 + i * 3.3, 8, 2.2, left ? '#06d6a0' : '#e9ecef'); }
  }
  R(x, y, w, 2, 'rgba(255,255,255,.07)'); ctx.restore();
}
function drawDesk(d, L){
  const th = L.th, x = d.x, y = d.y, w = d.occ, working = w && w.state === 'work' && !w.moving && w.started;
  if (!working) drawChair(x, d.seatY);
  R(x - 17, y + 12, 2, 10, th.deskEdge); R(x + 15, y + 12, 2, 10, th.deskEdge);
  R(x - 19, y, 38, 13, th.desk); R(x - 19, y + 13, 38, 3, th.deskEdge);
  R(x - 2, y - 1, 4, 3, '#1a1a1a'); R(x - 10, y - 15, 20, 14, '#1a1a1a');
  if (working) drawScreen(x - 9, y - 14, 18, 11, w.role, w.anim, w.id); else R(x - 9, y - 14, 18, 11, '#0d0d10');
  R(x - 6, y + 4, 12, 3, '#cfd4da'); R(x + 11, y + 3, 4, 5, d.mug); R(x - 16, y + 3, 6, 4, '#f1f3f5');
}
function drawProp(p){
  const x = p.x, y = p.y;
  if (p.type === 'plant'){
    R(x - 6, y - 10, 12, 10, '#b5651d'); R(x - 7, y - 11, 14, 3, '#cd7f32');
    circle(x - 4, y - 16, 5, '#2d6a4f'); circle(x + 4, y - 17, 5, '#40916c'); circle(x, y - 22, 5, '#52b788');
  } else if (p.type === 'couch'){
    R(x - 30, y - 22, 60, 14, '#5a4bd1'); R(x - 30, y - 9, 60, 10, '#6c5ce7'); R(x - 34, y - 16, 6, 18, '#4b3cc0'); R(x + 28, y - 16, 6, 18, '#4b3cc0');
    R(x - 26, y - 20, 24, 10, '#7d6ff0'); R(x + 2, y - 20, 24, 10, '#7d6ff0');
  } else if (p.type === 'arcade'){
    R(x - 10, y - 38, 20, 38, '#1d1d2c'); R(x - 10, y - 38, 20, 6, '#f72585');
    ctx.fillStyle = `hsl(${Math.floor(S.time * 60) % 360},90%,55%)`; ctx.fillRect(x - 7, y - 30, 14, 11);
    R(x - 2 + Math.sin(S.time * 3) * 4, y - 26, 3, 3, '#fff'); R(x - 9, y - 17, 18, 5, '#2b2b40'); R(x - 4, y - 19, 2, 3, '#ff4d6d');
  } else if (p.type === 'pong'){
    R(x - 25, y - 12, 50, 22, '#2d6a4f'); R(x - 25, y - 12, 50, 2, '#40916c'); R(x - 1, y - 14, 2, 24, '#e9ecef'); R(x - 25, y - 2, 50, 1, 'rgba(255,255,255,.6)');
    R(x - 22, y + 10, 2, 6, '#333'); R(x + 20, y + 10, 2, 6, '#333');
    if (S.workers.some(w => w.state === 'poi' && w.poi && w.poi.pong && !w.moving)){ const u = (Math.sin(S.time * 4) + 1) / 2; circle(x - 22 + u * 44, y - 4 - Math.abs(Math.sin(S.time * 8)) * 6, 1.6, '#fff'); }
  }
}
function drawWorker(w){
  const Rr = ROLES[w.role], x = Math.round(w.x), y = Math.round(w.y), t = w.anim;
  let bob = w.moving ? Math.abs(Math.sin(t * 12)) * 1.2 : 0;
  if (w.state === 'dance' && !w.moving) bob = Math.abs(Math.sin(t * 9 + w.id)) * 4;
  const atDesk = w.state === 'work' && !w.moving;
  const sitting = !w.moving && (atDesk || w.state === 'floor' || (w.state === 'poi' && w.poi && w.poi.sit));
  ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(x, y, 6, 2.2, 0, 0, 7); ctx.fill();
  const by = y - bob - (sitting ? 3 : 0), face = w.facing;
  if (!sitting){
    const s = w.moving ? Math.sin(t * 12) * 2 : 0;
    R(x - 4, by - 6, 3, 6 - Math.max(0, s), w.pants); R(x + 1, by - 6, 3, 6 - Math.max(0, -s), w.pants);
    R(x - 4, by - 1 - Math.max(0, s), 3, 1, '#111'); R(x + 1, by - 1 - Math.max(0, -s), 3, 1, '#111');
  } else if (face !== 'up'){ R(x - 5, by - 3, 10, 3, w.pants); }
  R(x - 5, by - 14, 10, 9, Rr.color); R(x - 5, by - 7, 10, 2, 'rgba(0,0,0,.2)');
  let aL = 0, aR = 0;
  if (atDesk){ aL = Math.sin(t * 22 + w.id) > 0 ? 1 : 0; aR = 1 - aL; }
  if (w.state === 'dance' && !w.moving){ aL = Math.round(Math.sin(t * 9 + w.id) * 4); aR = -aL; }
  R(x - 7, by - 13 - aL, 2, 6, Rr.color); R(x + 5, by - 13 - aR, 2, 6, Rr.color);
  R(x - 7, by - 8 - aL, 2, 2, w.skin); R(x + 5, by - 8 - aR, 2, 2, w.skin);
  R(x - 4, by - 21, 8, 7, w.skin);
  if (face === 'up') R(x - 4, by - 22, 8, 6, w.hair);
  else {
    R(x - 4, by - 22, 8, 3, w.hair);
    const blink = (t + w.id) % 4 < .12, ex = face === 'left' ? -1 : face === 'right' ? 1 : 0;
    if (face !== 'right') R(x - 4, by - 20, 1, 3, w.hair);
    if (face !== 'left') R(x + 3, by - 20, 1, 3, w.hair);
    if (!blink){ R(x - 2 + ex, by - 18, 1, 2, '#1a1a1a'); R(x + 1 + ex, by - 18, 1, 2, '#1a1a1a'); }
    if (game.c && game.c.morale > 70) R(x - 1 + ex, by - 15.5, 2, 1, '#8a3b2b');
  }
  if (atDesk){ R(x - 7, by - 10, 14, 9, '#2b2b38'); R(x - 7, by - 10, 14, 2, '#4a4a63'); R(x - 1, y - 1, 2, 3, '#1a1a22'); R(x - 6, y + 1, 12, 2, '#1a1a22'); }
  if (w.state === 'floor' && !w.moving){ R(x - 6, by - 10, 12, 7, '#9aa0a6'); R(x - 1, by - 8, 2, 2, '#e9ecef'); R(x - 7, by - 3, 14, 2, '#bfc5cc'); }
  if (w.leaving){ R(x - 6, by - 13, 12, 8, '#c68b59'); R(x - 6, by - 13, 12, 2, '#9c6b3f'); R(x - 2, by - 16, 3, 3, '#2a9d8f'); }
}
function drawBubble(x, y, text, alpha){
  ctx.globalAlpha = alpha;
  ctx.font = /[가-힣a-z]/i.test(text) ? `700 6px ${KR_FONT}` : `9px ${EMOJI_FONT}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const tw = ctx.measureText(text).width, bw = tw + 8, bh = 13, bx = x - bw / 2, byy = y - bh;
  ctx.fillStyle = '#fff'; rrect(bx, byy, bw, bh, 4); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x - 3, y - .5); ctx.lineTo(x + 3, y - .5); ctx.lineTo(x, y + 3); ctx.fill();
  ctx.fillStyle = '#111'; ctx.fillText(text, x, byy + bh / 2 + .5); ctx.globalAlpha = 1;
}
function drawWorkerOverlay(w){
  const x = w.x, top = w.y - 26;
  if (w.bubble) drawBubble(x, top - 2, w.bubble.text, Math.min(1, w.bubble.t * 2));
  else if (w.newT > 0 && !w.leaving){
    ctx.font = '4px "Press Start 2P", monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const yy = top - 4 - Math.abs(Math.sin(S.time * 4)) * 2; R(x - 9, yy - 4, 18, 8, '#ffd166'); ctx.fillStyle = '#3a2a00'; ctx.fillText('NEW', x, yy + .5);
  } else if (game.c && game.c.morale < 30 && !w.leaving && w.started){
    const yy = top - 4 + Math.sin(S.time * 2 + w.id);
    circle(x - 3, yy, 3, '#555c66'); circle(x + 2, yy - 1, 3.5, '#626a75'); circle(x + 5, yy + 1, 2.5, '#555c66');
  }
  if (S.hover === w){ ctx.strokeStyle = ROLES[w.role].color; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(x, w.y, 9, 3.5, 0, 0, 7); ctx.stroke(); }
}
function drawBugs(){
  for (const b of S.bugs){
    ctx.globalAlpha = Math.min(1, b.life); ctx.fillStyle = '#111'; ctx.beginPath(); ctx.ellipse(b.x, b.y, 3, 2, b.a, 0, 7); ctx.fill();
    const lg = Math.sin(S.time * 30) > 0 ? 1 : -1; ctx.strokeStyle = '#111'; ctx.lineWidth = .6;
    for (let i = -1; i <= 1; i++){ ctx.beginPath(); ctx.moveTo(b.x + i * 1.5, b.y); ctx.lineTo(b.x + i * 1.5 + lg, b.y - 3); ctx.moveTo(b.x + i * 1.5, b.y); ctx.lineTo(b.x + i * 1.5 - lg, b.y + 3); ctx.stroke(); }
    ctx.globalAlpha = 1;
  }
}
function drawParticles(){
  for (const p of S.particles){
    const a = clamp(p.life / p.max, 0, 1); ctx.globalAlpha = a;
    if (p.type === 'text'){
      ctx.font = `${p.size}px "Press Start 2P", monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.strokeText(p.text, p.x, p.y); ctx.fillStyle = p.color; ctx.fillText(p.text, p.x, p.y);
    } else if (p.type === 'emoji'){
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.font = `${p.size}px ${EMOJI_FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(p.text, 0, 0); ctx.restore();
    } else if (p.type === 'confetti'){
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.color; ctx.fillRect(-2, -1, 4, 2.5); ctx.restore();
    } else if (p.type === 'fire'){
      ctx.globalCompositeOperation = 'lighter'; circle(p.x, p.y, Math.max(.3, p.size * a), p.color); ctx.globalCompositeOperation = 'source-over';
    } else if (p.type === 'smoke'){
      ctx.globalAlpha = a * .35; circle(p.x, p.y, p.size * (2 - a), `rgb(${p.color})`);
    }
  }
  ctx.globalAlpha = 1;
}
function drawLighting(L){
  const n = nightness(S.dayT);
  if (n > .01){
    ctx.fillStyle = `rgba(10,12,45,${.3 * n})`; ctx.fillRect(0, 0, L.worldW, L.worldH);
    ctx.globalCompositeOperation = 'lighter';
    for (const d of L.desks){
      const w = d.occ; if (!w || w.state !== 'work' || w.moving) continue;
      const c = hexRgb(ROLES[w.role].color).join(','), g = ctx.createRadialGradient(d.x, d.y - 6, 1, d.x, d.y - 6, 30);
      g.addColorStop(0, `rgba(${c},${.32 * n})`); g.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = g; ctx.fillRect(d.x - 30, d.y - 36, 60, 60);
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  if (S.partyT > 0){
    const k = Math.min(1, S.partyT, 2), cx = (L.margin + L.sideX) / 2, cy = (L.desksTop + L.deskBottom) / 2;
    ctx.fillStyle = `rgba(20,0,40,${.45 * k})`; ctx.fillRect(0, 0, L.worldW, L.worldH);
    ctx.globalCompositeOperation = 'lighter';
    const cols = ['255,0,128','0,245,212','255,209,102','123,47,247','76,201,240'];
    for (let i = 0; i < 8; i++){
      const a = S.time * 1.3 + i * .8, r = 60 + 40 * Math.sin(S.time * .7 + i), x = cx + Math.cos(a) * r * 1.4, y = cy + Math.sin(a * 1.2) * r * .7;
      const g = ctx.createRadialGradient(x, y, 0, x, y, 42); g.addColorStop(0, `rgba(${cols[i % 5]},${.5 * k})`); g.addColorStop(1, `rgba(${cols[i % 5]},0)`);
      ctx.fillStyle = g; ctx.fillRect(x - 42, y - 42, 84, 84);
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = '#aaa'; ctx.lineWidth = .7; ctx.beginPath(); ctx.moveTo(cx, 0); ctx.lineTo(cx, L.wallH + 2); ctx.stroke();
    circle(cx, L.wallH + 9, 8, '#b8bcc8');
    for (let i = 0; i < 12; i++) R(cx - 6 + (i % 4) * 3.5, L.wallH + 4 + Math.floor(i / 4) * 3.5, 2.5, 2.5, Math.sin(S.time * 10 + i * 2) > .3 ? '#fff' : '#7a7f8c');
  }
}
function drawScene(dt){
  const L = S.L;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const bg = ctx.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#0e0f2a'); bg.addColorStop(1, '#05050f');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(139,108,255,.09)';
  for (let x = 12; x < W; x += 28) for (let y = 12; y < H; y += 28) ctx.fillRect(x, y, 2, 2);
  if (!L) return;
  const tz = Math.min((W - 28) / L.worldW, (H - 28) / L.worldH);
  S.zoom = S.zoom ? lerp(S.zoom, tz, Math.min(1, dt * 3.5)) : tz;
  const z = S.zoom; let ox = (W - L.worldW * z) / 2, oy = (H - L.worldH * z) / 2;
  if (S.shakeT > 0){ ox += rand(-1, 1) * S.shakeMag; oy += rand(-1, 1) * S.shakeMag; }
  S.view = {z, ox, oy};
  ctx.setTransform(DPR * z, 0, 0, DPR * z, DPR * ox, DPR * oy);
  ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(5, 7, L.worldW, L.worldH);
  drawWall(L); drawFloor(L); drawBackProps(L);
  const items = [];
  for (const d of L.desks) items.push([d.y + 16, 0, d]);
  for (const p of L.props) items.push([p.y, 1, p]);
  for (const w of S.workers) if (w.delay <= 0 && w.started) items.push([w.y, 2, w]);
  items.sort((a, b) => a[0] - b[0]);
  for (const it of items){ if (it[1] === 0) drawDesk(it[2], L); else if (it[1] === 1) drawProp(it[2]); else drawWorker(it[2]); }
  drawBugs(); drawLighting(L); drawParticles();
  for (const w of S.workers) if (w.delay <= 0 && w.started) drawWorkerOverlay(w);
  ctx.strokeStyle = 'rgba(255,255,255,.1)'; ctx.lineWidth = 2 / z; ctx.strokeRect(0, 0, L.worldW, L.worldH);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  if (S.alarmT > 0){
    const a = (Math.sin(S.time * 14) * .5 + .5) * .38 * Math.min(1, S.alarmT);
    const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .3, W / 2, H / 2, Math.max(W, H) * .7);
    g.addColorStop(0, 'rgba(255,0,40,0)'); g.addColorStop(1, `rgba(255,0,40,${a})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  if (S.flashT > 0){ ctx.fillStyle = `rgba(255,255,255,${S.flashT / .7})`; ctx.fillRect(0, 0, W, H); }
}
