'use strict';
/* =====================================================================
   MAIN — 타이틀, 월 마감 흐름, 엔딩, 입력, 메인 루프
   ===================================================================== */
const title = {ind:'saas', mode:'random'};

function renderTitle(){
  $('indPick').innerHTML = Object.values(IND).map(I => `<button data-ind="${I.key}" class="${title.ind === I.key ? 'on' : ''}"><b>${I.icon} ${I.name}</b><small>${I.desc}</small><small class="${I.diff === '보통' ? 'up' : 'goldc'}">난이도 ${I.diff}</small></button>`).join('');
  document.querySelectorAll('#seedMode button').forEach(b => b.classList.toggle('on', b.dataset.sm === title.mode));
  $('seedInput').style.display = title.mode === 'code' ? '' : 'none';
  const d = dailySeed();
  $('seedHint').textContent = title.mode === 'daily' ? `오늘의 챌린지: ${d.seed}-${IND[d.ind].code} (${IND[d.ind].name} 고정). 모두가 같은 조건에서 경쟁합니다.`
    : title.mode === 'code' ? '친구에게 받은 코드를 입력하세요. 예: K7Q2M-SAAS' : '같은 시드 = 같은 경기 흐름·이벤트. 친구와 같은 코드로 겨뤄보세요.';
  $('titleLb').innerHTML = `<h3>🏆 명예의 전당</h3>${lbHtml(lbLoad(), 8)}<div class="hint">점수 = (창업자 지분가치 + 개인 자산) ÷ 1억 × 속도 배수<br>속도 배수 = 1 + (120 − 걸린 개월) ÷ 120 · 최대 ×2</div>`;
}
$('indPick').addEventListener('click', e => { const b = e.target.closest('[data-ind]'); if (b){ title.ind = b.dataset.ind; renderTitle(); } });
$('seedMode').addEventListener('click', e => { const b = e.target.closest('[data-sm]'); if (b){ title.mode = b.dataset.sm; renderTitle(); } });
$('startBtn').onclick = () => {
  AudioFX.init();
  let seed = randomSeed(), ind = title.ind;
  if (title.mode === 'daily'){ const d = dailySeed(); seed = d.seed; ind = d.ind; }
  if (title.mode === 'code'){
    const m = $('seedInput').value.trim().toUpperCase().match(/^([A-Z0-9]{5})-(SAAS|APP|COM)$/);
    if (!m) return denied('코드 형식이 올바르지 않습니다. 예: K7Q2M-SAAS');
    seed = m[1]; ind = Object.values(IND).find(I => I.code === m[2]).key;
  }
  startGame($('coInput').value, ind, seed);
};

function setupDemo(){
  game.seed = 'DEMO'; game.W = buildWorld('DEMO'); game.code = '';
  const c = new Company('픽셀랩스', 'saas');
  c.office = 2; c.staff = {dev:8, sales:5, mkt:3, cs:3, ops:2}; c.customers = 900; c.quality = 60; c.brand = 35; c.awards = 2;
  game.c = c; S.workers = []; S.particles = []; S.bugs = []; S.L = buildLayout(2); S.zoom = 0;
  syncWorkers(); placeInstantly();
}
function toTitle(){
  game.state = 'title'; game.busy = false; closeModal(); setupDemo();
  $('title').classList.add('show'); renderTitle(); after(); $('feed').innerHTML = '';
}
function startGame(name, ind, seed){
  name = (name || '').trim() || '픽셀랩스';
  game.seed = seed; game.code = `${seed}-${IND[ind].code}`; game.W = buildWorld(seed);
  game.c = new Company(name, ind); game.state = 'playing'; game.busy = false; game.monthT = 0; game.speedIdx = 0;
  game.pendingExit = null; game.tab = 'overview'; game.lastClimate = climateLabel(WORLD(1)).t;
  S.workers = []; S.particles = []; S.bugs = []; S.partyT = 0; S.fireT = 0; S.alarmT = 0;
  S.L = buildLayout(0); S.zoom = 0; S.flashT = .5;
  syncWorkers();
  $('title').classList.remove('show'); $('feed').innerHTML = '';
  feed('🚀', `${name} 창업! 자본금 ${won(START_CASH)}, 개발자 1명, 베타 고객 3${IND[ind].unit}. 시드 ${game.code}`, 'good');
  sfx('good'); after(); showBriefing(true);
}
function showBriefing(first){
  const c = game.c, I = c.I;
  showModal({icon:'🧑‍💼', title:first ? 'CEO 브리핑' : '도움말', tone:'',
    html:`<div class="left"><p><b>목표</b> — 10년(120개월) 안에 <b>IPO</b> 또는 <b>매각</b>으로 엑싯하세요. 빨리, 크게 끝낼수록 점수가 높습니다.</p>
      <p><b>점수</b> = (내 지분가치 + 개인 자산) ÷ 1억 × <b>속도 배수</b> (60개월에 엑싯하면 ×1.5)</p>
      <p><b>화면</b> — ${mq(Q_STACKED) ? '위쪽은 사무실, 아래 탭에서 경영합니다. 사무실 아래 뉴스 줄을 탭하면 지난 소식을 모두 볼 수 있습니다.' : mq(Q_TICKER) ? '왼쪽은 사무실, 오른쪽 탭에서 경영합니다. 사무실 아래 뉴스 줄을 탭하면 지난 소식을 모두 볼 수 있습니다.' : '왼쪽은 사무실과 뉴스, 오른쪽 탭에서 경영합니다.'} 빨간 점이 뜬 탭에 확인할 일이 있습니다. <b>📊 개요</b>의 참모 브리핑이 우선순위를 알려줍니다.</p>
      <p><b>시간</b> — 시작은 일시정지 상태입니다. 결정을 내리고 ▶(1×)를 누르세요. <b>턴제</b>${mq(Q_TICKER) ? '(⋯ 메뉴)' : ''}를 켜면 매달 자동으로 멈춥니다.</p>
      <p><b>${I.icon} ${I.name} 공략</b> — ${I.tip}</p>
      <p class="dim" style="font-size:1.2rem">${isTouch() ? '팁: 직원을 탭하면 이름과 상태를 볼 수 있습니다. 홈 화면에 추가하면 전체 화면으로 플레이할 수 있어요.' : '단축키: Space 일시정지 · 1~4 배속 · N 이번 달 마감 · M 음소거'}</p></div>`,
    buttons:[{label:first ? '경영 시작' : '닫기', primary:true, onClick:closeModal}]});
}

/* ---------- 월 마감 ---------- */
function coverShortfall(c){
  for (const a of ASSETS){
    if (c.cash >= 0) break;
    const take = Math.min(c.treasury[a.id], -c.cash); if (take <= 0) continue;
    const ratio = take / c.treasury[a.id]; c.trBasis[a.id] *= (1 - ratio); c.treasury[a.id] -= take; c.cash += take;
    feed('📉', `현금 부족 — ${a.name} ${won(take)} 강제 매도`, 'bad');
  }
  for (const l of LOANS){
    if (c.cash >= 0) break;
    const room = l.limit(c) - c.loans[l.id], take = Math.min(room, -c.cash); if (take <= 0) continue;
    c.loans[l.id] += take; c.cash += take;
    feed('🏦', `현금 부족 — ${l.name} ${won(take)} 자동 차입`, 'bad');
    toast('🏦', '긴급 차입', `${l.name}에서 ${won(take)}를 끌어왔습니다. 비용을 줄이세요!`, 'bad', 5000);
  }
  return c.cash >= 0;
}
function checkMilestones(c){
  for (const m of MILESTONES){
    if (c.milestones[m.id] || !m.test(c)) continue;
    c.milestones[m.id] = c.month; sfx('ach');
    toast('🏁', `스플릿 달성: ${m.short}`, `${m.name} — <b>${c.month}개월</b>`, 'gold', 5000);
    feed('🏁', `마일스톤: ${m.name} (${c.month}개월)`, 'gold');
  }
}
function marketNews(c){
  const W = WORLD(c.month), cl = climateLabel(W);
  if (cl.t !== game.lastClimate){
    feed('📰', `시장 분위기 변화: ${cl.i} ${cl.t}`, cl.tone);
    toast('📰', '시장 뉴스', `VC 시장 분위기가 <b>${cl.i} ${cl.t}</b>로 바뀌었습니다. 밸류에이션에 영향을 줍니다.`, cl.tone, 5000);
    game.lastClimate = cl.t;
  }
  if (W.crash) feed('📉', `증시 폭락! 주가지수 ${pct(W.ret.index)}`, 'bad');
  else if (Math.abs(W.ret.index) > 0.05) feed(W.ret.index > 0 ? '📈' : '📉', `증시 ${W.ret.index > 0 ? '랠리' : '급락'} — 주가지수 ${W.ret.index > 0 ? '+' : ''}${pct(W.ret.index)}`, W.ret.index > 0 ? 'good' : 'bad');
}
async function endMonth(){
  const c = game.c; game.busy = true;
  c.simulateMonth(); syncWorkers();
  const L = c.last;
  sfx(L.net >= 0 ? 'coin' : 'month');
  toast(L.net >= 0 ? '📈' : '📉', `${ym(c.month)} 마감`, `매출 <b>${won(L.revenue)}</b> · 순이익 <b class="${L.net >= 0 ? 'up' : 'down'}">${won(L.net)}</b><br>고객 +${num(L.newC)} / −${num(L.lost)} → ${num(c.customers)}`, L.net >= 0 ? 'good' : '', 4500);
  feed('🗓️', `${ym(c.month)} 마감 — 매출 ${won(L.revenue)}, 순이익 ${won(L.net)}, 고객 ${num(c.customers)}`, L.net >= 0 ? 'good' : '');
  for (const n of L.notes) feed(n.icon, n.text, n.tone);
  if (L.projDone){ sfx('good'); FX.hack(); toast(L.projDone.icon, '개발 완료!', `<b>${L.projDone.name}</b> — ${L.projDone.desc}`, 'good', 5000); feed(L.projDone.icon, `${L.projDone.name} 출시 — ${L.projDone.desc}`, 'good'); }
  if (L.net > 0 && S.L) for (let i = 0; i < Math.min(25, 5 + L.net / 2e7); i++) spawn({type:'text', text:'+₩', x:rand(S.L.margin, S.L.sideX), y:rand(S.L.desksTop, S.L.deskBottom), vy:rand(-40, -20), life:rand(1, 1.6), size:6, color:'#2ee59d'});
  checkMilestones(c); marketNews(c); after();

  if (c.raising){
    c.raising.left--;
    if (c.raising.left <= 0){ c.raising = null; await sleep(400); await termSheetModal(makeOffers(c)); }
  }
  if (c.ipoPrep){
    c.ipoPrep.left--;
    if (c.ipoPrep.left <= 0){
      const r = rngFor('ipo', c.month), W = WORLD(c.month);
      return gameOver('ipo', {val:c.valuation() * Math.sqrt(clamp(W.climate, 0.6, 1.5)) * (0.95 + 0.35 * r())});
    }
  }
  if (game.state === 'playing' && rngFor('evroll', c.month)() < 0.38){
    const ev = pickEvent(c);
    if (ev){ await sleep(500); await showEvent(ev); syncWorkers(); }
  }
  if (game.pendingExit) return gameOver('mna', game.pendingExit);
  if (c.cash < 0 && !coverShortfall(c)) return gameOver('bankrupt');
  if (c.runway() < 3 && c.runway() !== Infinity) toast('⚠️', '런웨이 경고', `현금이 ${c.runway().toFixed(1)}개월치 남았습니다.`, 'bad', 4500);
  if (c.month >= MAX_MONTHS) return gameOver('time');
  c.month++; game.monthT = 0; game.busy = false;
  checkMilestones(c);
  if (game.turnMode) game.speedIdx = 0;
  after();
}

function gameOver(kind, info = {}){
  const c = game.c; game.state = 'over'; game.busy = true; game.speedIdx = 0;
  let founderValue = 0, label, icon, tone;
  if (kind === 'ipo'){ founderValue = c.founderPct() * info.val; label = 'IPO 상장'; icon = '🔔'; tone = 'good'; c.milestones.m7 = c.month; c.log(`IPO 상장 (시총 ${won(info.val)})`, true); }
  else if (kind === 'mna'){ founderValue = info.payout; label = 'M&A 엑싯'; icon = '🤝'; tone = 'good'; c.log(`${info.buyer}에 ${won(info.price)} 매각`, true); }
  else if (kind === 'time'){ founderValue = c.founderPct() * c.valuation() * 0.7; label = '10년 경영 완료'; icon = '⌛'; tone = ''; }
  else { label = '파산'; icon = '💀'; tone = 'bad'; }
  const wealth = founderValue + c.personal;
  const score = kind === 'bankrupt' ? 0 : Math.round(wealth / 1e8 * speedMult(c.month));
  c.final = {score, label, icon, wealth};
  if (score > 0){
    const list = lbLoad();
    list.push({score, wealth, months:c.month, kind:label, ind:c.ind, code:game.code, name:c.name, date:new Date().toISOString().slice(0, 10)});
    list.sort((a, b) => b.score - a.score); lbSave(list);
  }
  if (tone === 'good'){ sfx('win'); startParty(14); FX.confetti(250); FX.money(); } else { sfx('lose'); shake(8, 1); }
  feed(icon, `${label} — 점수 ${num(score)}점`, tone === 'good' ? 'gold' : 'bad');
  const head = {ipo:`<b>${esc(c.name)}</b>이(가) 시가총액 <b>${won(info.val)}</b>으로 상장했습니다!`,
    mna:`<b>${esc(info.buyer)}</b>에 <b>${won(info.price)}</b>에 매각했습니다.`,
    time:`10년간 회사를 이끌었습니다. 비상장 지분은 70%로 평가됩니다.`,
    bankrupt:`현금과 대출 한도가 모두 바닥났습니다. ${ym(c.month)}에 문을 닫습니다.`}[kind];
  const rank = lbLoad().filter(e => e.code === game.code).findIndex(e => e.score === score && e.months === c.month) + 1;
  const html = `<p>${head}</p>
    <div style="font-size:42px;font-weight:900;margin:6px 0;color:var(--gold)">${num(score)}점</div>
    <p class="dim" style="font-size:12px">(창업자 자산 ${won(wealth)} ÷ 1억) × 속도 배수 ${speedMult(c.month).toFixed(2)}${rank ? ` · 이 시드 ${rank}위` : ''}</p>
    <div class="offer"><div class="og"><div><small>걸린 기간</small><b>${c.month}개월</b></div><div><small>최고 MRR</small><b>${won(c.peak.mrr)}</b></div><div><small>최종 지분</small><b>${pct(c.founderPct())}</b></div><div><small>최대 인원</small><b>${num(c.peak.headcount)}명</b></div></div></div>
    <textarea rows="7" readonly style="margin-top:10px">${esc(shareText(c))}</textarea>`;
  setTimeout(() => showModal({icon, title:label, html, tone, buttons:[
    {label:'📋 공유 텍스트 복사', onClick:() => copyShare()},
    {label:'↻ 같은 시드 재도전', primary:true, onClick:() => { closeModal(); startGame(c.name, c.ind, game.seed); }},
    {label:'메인 메뉴', onClick:() => toTitle()},
  ]}), tone === 'good' ? 1000 : 600);
  after();
}

/* ---------- 입력 ---------- */
document.addEventListener('click', e => {
  if (!e.target.closest('.ctrl')) $('hud').classList.remove('more');
  const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
  const f = ACT[b.dataset.act]; if (!f) return;
  AudioFX.init(); f(b.dataset.arg, e);
  if (b.dataset.act !== 'tab') sfx('click');
  after();
});
document.addEventListener('input', e => {
  if (e.target.dataset.sl) setSlider(e.target.dataset.sl, +e.target.value, false);
  if (e.target.id === 'memoInput'){ game.memo = e.target.value; const box = $('shareBox'); if (box) box.value = shareText(game.c); }
});
document.addEventListener('change', e => { if (e.target.dataset.sl) setSlider(e.target.dataset.sl, +e.target.value, true); });
document.addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA'){ if (e.key === 'Enter' && game.state === 'title') $('startBtn').click(); return; }
  if (e.key === 'Escape'){ $('hud').classList.remove('more'); $('feedWrap').classList.remove('open'); }
  if (game.modal || game.state !== 'playing') return;
  if (e.key === ' '){ e.preventDefault(); game.speedIdx = game.speedIdx ? 0 : 1; }
  else if ('1234'.includes(e.key)) game.speedIdx = +e.key;
  else if (e.key === 'n' || e.key === 'N') ACT.skip();
  else if (e.key === 'm' || e.key === 'M') ACT.sfx();
  else return;
  updateHud();
});
document.addEventListener('visibilitychange', () => { if (document.hidden && game.state === 'playing') game.speedIdx = 0; });
function worldPoint(e){ const r = canvas.getBoundingClientRect(), v = S.view; return {x:(e.clientX - r.left - v.ox) / v.z, y:(e.clientY - r.top - v.oy) / v.z, sx:e.clientX - r.left, sy:e.clientY - r.top}; }
function workerAt(p){ let best = null; for (const w of S.workers){ if (!w.started || w.delay > 0) continue; if (Math.abs(p.x - w.x) < 7 && p.y > w.y - 25 && p.y < w.y + 3 && (!best || w.y > best.y)) best = w; } return best; }
let tipTimer = 0;
function showTip(e){
  const p = worldPoint(e), w = workerAt(p), tip = $('tip'); S.hover = w; canvas.style.cursor = w ? 'pointer' : 'default';
  if (!w){ tip.style.display = 'none'; return null; }
  tip.style.display = 'block';
  tip.innerHTML = `<b style="color:${ROLES[w.role].color}">${ROLES[w.role].icon} ${esc(w.name)}</b>${ROLES[w.role].label} · ${esc(w.statusText())}`;
  tip.style.left = Math.max(6, Math.min(p.sx + 14, W - tip.offsetWidth - 6)) + 'px'; tip.style.top = Math.max(6, p.sy - 44) + 'px';
  return w;
}
function hideTip(){ S.hover = null; $('tip').style.display = 'none'; }
canvas.addEventListener('mousemove', e => { if (!isTouch()) showTip(e); });
canvas.addEventListener('mouseleave', hideTip);
canvas.addEventListener('click', e => {
  const w = isTouch() ? showTip(e) : workerAt(worldPoint(e));
  if (isTouch()){ clearTimeout(tipTimer); tipTimer = setTimeout(hideTip, 2600); }
  if (w){ sfx('click'); w.say(pick(['👋','안녕하세요!','🙂','☕?','넵!','🚀'])); }
});

/* 뉴스 티커 (작은 화면) — 탭하면 펼치고, 상단 바를 누르면 접기 */
$('feedWrap').addEventListener('click', e => {
  if (!mq(Q_TICKER)) return;
  const w = $('feedWrap');
  if (w.classList.contains('open') && !e.target.closest('#feedBtn')) return;
  w.classList.toggle('open'); $('feed').scrollTop = 0; sfx('click');
});

/* 크기 변화 — 창 크기, 회전, 패널 폭이 바뀌면 캔버스·차트를 다시 맞춤 */
let rzQueued = false;
function onResize(){
  if (rzQueued) return; rzQueued = true;
  requestAnimationFrame(() => {
    rzQueued = false; resize(); if (game.tab === 'overview') drawOvChart();
    if (!mq(Q_TICKER)) $('feedWrap').classList.remove('open');
  });
}
window.addEventListener('resize', onResize);
window.addEventListener('orientationchange', onResize);
if (window.ResizeObserver){ const ro = new ResizeObserver(onResize); ro.observe($('stage')); ro.observe($('tabBody')); }

/* ---------- 메인 루프 ---------- */
let lastT = performance.now();
function loop(now){
  const dt = Math.min(.05, (now - lastT) / 1000); lastT = now; S.time += dt;
  const spd = SPEEDS[game.speedIdx];
  const running = game.state === 'playing' && !game.busy && !game.modal && spd > 0;
  if (running) game.monthT += dt * spd / MONTH_SECONDS;
  if (game.state === 'playing' && !game.busy && !game.modal && game.monthT >= 1){ game.monthT = 1; endMonth(); }
  S.dayT = game.state === 'title' ? (S.time / 45) % 1 : Math.min(game.monthT, .999);
  updateScene(dt, dt * (running ? Math.min(4, Math.max(1, spd)) : 1), running ? dt * spd : 0);
  drawScene(dt);
  if (now - game.lastUI > 120){ updateHud(); game.lastUI = now; }
  requestAnimationFrame(loop);
}
resize(); toTitle(); requestAnimationFrame(loop);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (game.tab === 'overview') drawOvChart(); });
