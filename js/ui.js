'use strict';
/* =====================================================================
   UI CORE — 게임 상태, 알림, 모달, HUD, 플레이어 행동
   ===================================================================== */
const game = {state:'title', c:null, seed:'DEMO', code:'', W:null, monthT:0, speedIdx:1, busy:false, modal:false,
  tab:'overview', turnMode:false, buyPct:0.25, hireN:1, memo:'', lastUI:0, pendingExit:null, lastClimate:null};

/* ---------- 화면 모드 (style.css 의 미디어 쿼리와 같은 조건) ---------- */
const Q_TICKER = '(max-width:1100px) and (orientation:portrait), (max-width:700px) and (min-height:541px), (orientation:landscape) and (max-height:540px)';
const Q_STACKED = '(max-width:1100px) and (orientation:portrait), (max-width:700px) and (min-height:541px)';
const mq = q => !!(window.matchMedia && window.matchMedia(q).matches);
const isTouch = () => mq('(pointer:coarse)');

/* ---------- 알림 ---------- */
function feed(icon, text, tone){
  const el = document.createElement('div'); if (tone) el.className = tone;
  const m = document.createElement('em'); m.textContent = game.c && game.state === 'playing' ? ym(game.c.month) : '';
  const s = document.createElement('span'); s.textContent = icon + ' ' + stripHtml(text);
  el.append(m, s); const f = $('feed'); f.prepend(el);
  while (f.children.length > 80) f.lastChild.remove();
}
function toast(icon, title, html, tone, ms){
  const box = $('toasts'), el = document.createElement('div');
  el.className = 'toast ' + (tone || '');
  el.innerHTML = `<div class="th"><span>${icon}</span><span>${esc(title)}</span></div>${html ? `<div class="tb">${html}</div>` : ''}`;
  box.prepend(el);
  while (box.children.length > 4) box.lastChild.remove();
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 450); }, ms || 4200);
}
function denied(msg){ sfx('error'); toast('⛔', '할 수 없습니다', esc(msg), 'bad', 3000); }

/* ---------- 모달 ---------- */
function showModal({icon, title, html, tone, buttons, kind, onRender}){
  $('mIcon').textContent = icon || ''; $('mTitle').textContent = title || ''; $('mText').innerHTML = html || '';
  const card = $('mCard'); card.className = 'mcard ' + (tone || ''); card.dataset.kind = kind || '';
  card.style.animation = 'none'; void card.offsetHeight; card.style.animation = '';
  const bx = $('mBtns'); bx.innerHTML = '';
  for (const b of (buttons || [])){
    const el = document.createElement('button'); el.className = 'btn ' + (b.primary ? 'primary' : '') + (b.big ? ' big' : ''); el.textContent = b.label;
    el.onclick = () => { sfx('click'); b.onClick(); }; bx.appendChild(el);
  }
  if (onRender) onRender($('mText'));
  card.scrollTop = 0; $('modal').scrollTop = 0; $('hud').classList.remove('more');
  $('modal').classList.add('show'); game.modal = true;
}
function closeModal(){ $('modal').classList.remove('show'); game.modal = false; }

function showEvent(ev){
  return new Promise(res => {
    if (ev.fx) ev.fx();
    sfx(ev.tone === 'good' ? 'good' : ev.tone === 'bad' ? 'bad' : 'notice');
    const done = () => { closeModal(); game.c.clampStats(); after(); res(); };
    if (!ev.choices){
      game.c.clampStats();
      feed(ev.icon, `${ev.title} — ${ev.text}`, ev.tone === 'gold' ? 'gold' : ev.tone);
      showModal({icon:ev.icon, title:ev.title, html:`<p>${ev.text}</p>`, tone:ev.tone, buttons:[{label:'확인', primary:true, onClick:done}]});
      return;
    }
    const html = `<p>${ev.text}</p>` + ev.choices.map((ch, i) =>
      `<button class="choice ${(ch.primary ?? i === 0) ? 'primary' : ''}" data-ch="${i}"><b>${esc(ch.label)}</b><small>${ch.desc || ''}</small></button>`).join('');
    showModal({icon:ev.icon, title:ev.title, html, tone:ev.tone, kind:ev.kind, onRender:box => {
      box.querySelectorAll('[data-ch]').forEach(b => b.onclick = () => {
        sfx('click'); const out = ev.choices[+b.dataset.ch].run(); game.c.clampStats();
        feed(ev.icon, `${ev.title}: ${out}`, ev.tone === 'gold' ? 'gold' : ev.tone);
        showModal({icon:ev.icon, title:ev.title, html:`<p>${out}</p>`, tone:ev.tone, buttons:[{label:'계속', primary:true, onClick:done}]});
      });
    }});
  });
}

/* ---------- 텀시트 ---------- */
function termSheetModal(offers){
  const c = game.c, R = ROUNDS[c.roundIdx];
  return new Promise(res => {
    const finish = msg => { closeModal(); if (msg) feed('📈', msg, 'gold'); after(); res(); };
    const draw = () => {
      if (!offers.length){
        c.raiseCooldown = 3;
        showModal({icon:'🥶', title:`${R.name} 투자 유치 실패`, tone:'bad',
          html:`<p>관심을 보인 투자사가 없습니다.<br><small>성장률·품질을 끌어올리거나 시장이 풀릴 때 다시 도전하세요. (3개월 후 재도전 가능)</small></p>`,
          buttons:[{label:'확인', primary:true, onClick:() => finish(`${R.name} 투자 유치 실패`)}]});
        return;
      }
      const tot = c.totalShares(), poolNeed = R.pool ? Math.max(0, (R.pool * tot - c.holder('pool').shares) / (1 - R.pool)) : 0;
      const cards = offers.map((o, i) => {
        const post = o.pre + o.amount, dil = o.amount / post;
        const myAfter = c.holder('founder').shares / (tot + poolNeed) * (o.pre / post);
        const tags = [o.board ? '이사회 1석' : '이사회 없음', o.pref > 1 ? `${o.pref}x 우선청산권 ⚠️` : '1x 우선청산 (표준)', o.type === 'lead' ? '리드 투자사' : o.type === 'clean' ? '깔끔한 조건' : '공격적 밸류'];
        return `<div class="offer"><div class="row"><b>${esc(o.vc)}</b><span>${tags.map(t => `<span class="tag ${t.includes('⚠️') ? 'warn' : ''}">${t}</span>`).join(' ')}</span></div>
          <div class="og"><div><small>투자금</small><b>${won(o.amount)}</b></div><div><small>프리머니</small><b>${won(o.pre)}</b></div>
          <div><small>희석</small><b>${pct(dil)}</b></div><div><small>내 지분 →</small><b>${pct(myAfter)}</b></div></div>
          <div class="row"><small class="dim">${o.pref > 1 ? '높은 밸류 대신, 매각 시 투자금의 ' + o.pref + '배를 먼저 가져갑니다.' : ''}</small>
          <span>${o.negotiated ? '' : `<button class="btn sm" data-neg="${i}">협상</button> `}<button class="btn sm cyan" data-ok="${i}">이 조건으로 체결</button></span></div></div>`;
      }).join('');
      showModal({icon:'📑', title:`${R.name} 텀시트 ${offers.length}건 도착`, tone:'',
        html:`<p class="left">현재 추정 기업가치 ${won(c.valuation())} · ${climateLabel(WORLD(c.month)).i} ${climateLabel(WORLD(c.month)).t}${poolNeed ? `<br><small>※ 라운드 전에 스톡옵션 풀을 ${pct(R.pool, 0)}로 확충합니다 (기존 주주 희석).</small>` : ''}</p>${cards}`,
        buttons:[{label:'모두 거절', onClick:() => { c.raiseCooldown = 2; finish(`${R.name} 텀시트를 모두 거절`); }}],
        onRender:box => {
          box.querySelectorAll('[data-ok]').forEach(b => b.onclick = () => {
            const o = offers[+b.dataset.ok]; acceptOffer(c, o); sfx('win'); FX.money(); FX.confetti(120);
            toast('🎉', `${R.name} 투자 유치 완료!`, `${esc(o.vc)} · ${won(o.amount)} (프리 ${won(o.pre)})`, 'gold', 6000);
            finish(`${R.name} ${won(o.amount)} 유치 — ${o.vc}, 프리머니 ${won(o.pre)}`);
          });
          box.querySelectorAll('[data-neg]').forEach(b => b.onclick = () => {
            const i = +b.dataset.neg, o = offers[i], r = rngFor('neg', c.month, i);
            if (r() < 0.5 + (c.execs.cfo ? 0.15 : 0)){ o.pre = Math.round(o.pre * 1.1 / 1e7) * 1e7; o.negotiated = true; sfx('coin'); toast('🤝', '협상 성공', `${esc(o.vc)}가 프리머니를 10% 올렸습니다.`, 'good'); }
            else { offers.splice(i, 1); sfx('bad'); toast('🚪', '협상 결렬', `${esc(o.vc)}가 테이블을 떠났습니다.`, 'bad'); }
            draw();
          });
        }});
    };
    draw();
  });
}

/* ---------- HUD ---------- */
function updateHud(){
  const c = game.c; if (!c) return;
  $('hName').textContent = c.name;
  $('hSub').textContent = `${c.I.icon} ${c.I.name} · 시드 ${game.code || '—'}`;
  $('hDate').textContent = game.state === 'title' ? '데모' : `${ym(c.month)}`;
  $('hMonth').style.width = (game.monthT * 100).toFixed(1) + '%';
  const hc = $('hCash'); hc.textContent = won(c.cash); hc.classList.toggle('neg', c.cash < 0);
  const rw = c.runway();
  const hr = $('hRunway'); hr.textContent = rw === Infinity ? '흑자 경영 ✓' : `런웨이 ${rw.toFixed(1)}개월`;
  hr.className = 'sub ' + (rw === Infinity ? 'up' : rw < 4 ? 'down' : '');
  $('hMrr').textContent = won(c.mrr);
  const h = c.history, prev = h.length > 1 ? h[h.length - 2].mrr : 0, last = h.length ? h[h.length - 1].mrr : 0;
  const mom = prev > 0 ? last / prev - 1 : 0, hg = $('hGrowth');
  hg.textContent = h.length > 1 ? `${mom >= 0 ? '▲' : '▼'} ${pct(Math.abs(mom))} 전월 대비` : '—';
  hg.className = 'sub ' + (mom > 0 ? 'up' : mom < 0 ? 'down' : '');
  const v = c.valuation(); $('hVal').textContent = won(v);
  const cl = climateLabel(WORLD(c.month)); $('hClimate').textContent = `${cl.i} ${cl.t}`;
  const mine = c.founderPct() * v + c.personal;
  $('hMine').textContent = won(mine);
  $('hScore').textContent = `지분 ${pct(c.founderPct())} · ${num(mine / 1e8 * speedMult(c.month))}점`;
  document.querySelectorAll('.ctrl [data-act=speed]').forEach(b => b.classList.toggle('on', +b.dataset.arg === game.speedIdx));
  $('turnBtn').classList.toggle('on', game.turnMode);
  $('sfxBtn').classList.toggle('off', !AudioFX.sfxOn); $('musBtn').classList.toggle('off', !AudioFX.musicOn);
  $('pausedTag').style.display = game.state === 'playing' && game.speedIdx === 0 && !game.modal ? 'block' : 'none';
}
function renderChips(){
  const c = game.c; if (!c) return;
  const o = OFFICES[c.office], cl = climateLabel(WORLD(c.month));
  const chips = [`<span class="schip">📍 <b>${o.name}</b> · ${c.headcount}/${o.seats}석</span>`];
  if (S.hidden > 0) chips.push(`<span class="schip">👥 다른 층 +${num(S.hidden)}명</span>`);
  if (c.headcount > c.seats) chips.push(`<span class="schip bad">🪑 자리 부족</span>`);
  chips.push(`<span class="schip ${cl.tone}">${cl.i} ${cl.t}</span>`);
  if (c.raising) chips.push(`<span class="schip good">📑 ${ROUNDS[c.raising.idx].name} 유치 중 (${c.raising.left}개월)</span>`);
  if (c.ipoPrep) chips.push(`<span class="schip good">🔔 상장 준비 (${c.ipoPrep.left}개월)</span>`);
  $('chips').innerHTML = chips.join('');
}
function after(){ renderTabs(); updateHud(); renderChips(); }

/* ---------- 행동 ---------- */
function canAct(){ return game.state === 'playing' && !game.modal; }
const ACT = {
  tab:a => { game.tab = a; renderTabs(true); },
  speed:a => { game.speedIdx = +a; },
  skip:() => { if (canAct() && !game.busy) game.monthT = 1; },
  turn:() => { game.turnMode = !game.turnMode; toast('⏯️', game.turnMode ? '턴제 모드 ON' : '턴제 모드 OFF', game.turnMode ? '매달 마감 후 자동으로 일시정지됩니다.' : '시간이 계속 흐릅니다.'); },
  sfx:() => { AudioFX.init(); AudioFX.sfxOn = !AudioFX.sfxOn; },
  music:() => { AudioFX.init(); AudioFX.setMusic(!AudioFX.musicOn); },
  help:() => { AudioFX.init(); $('hud').classList.remove('more'); showBriefing(false); },
  hire:(k, ev) => hire(k, ev.shiftKey ? 5 : game.hireN),
  fire:(k, ev) => fire(k, ev.shiftKey ? 5 : game.hireN),
  hireN:v => { game.hireN = +v; },
  more:() => { $('hud').classList.toggle('more'); },
  salary:v => { game.c.salaryLevel = +v; },
  welfare:v => { game.c.welfare = +v; },
  crunch:v => { game.c.crunch = +v; },
  esop:() => grantEsop(),
  exec:k => hireExec(k),
  office:() => upgradeOffice(),
  party:() => party(),
  proj:id => { const c = game.c; c.activeProj = id; sfx('click'); feed(PROJ[id].icon, `로드맵: ${PROJ[id].name} 개발 시작`); },
  projStop:() => { game.c.activeProj = null; },
  borrow:k => loan(k, 1), repay:k => loan(k, -1), repayAll:k => loan(k, -2),
  buyPct:v => { game.buyPct = +v; },
  buy:k => trade(k, 1), sell:k => trade(k, -1),
  angel:() => angelOffer(), raise:() => startRaise(), ipo:() => startIPO(), secondary:() => secondary(), acquire:i => acquire(+i),
  copy:() => copyShare(),
};
function hire(k, n){
  const c = game.c; if (!canAct()) return;
  n = Math.min(n, c.hireCapacity());
  if (n <= 0) return denied('이번 달 채용 가능 인원을 모두 썼습니다. 경영지원 인력·브랜드·COO가 채용 역량을 높입니다.');
  const fee = n * ROLES[k].salary * c.salaryLevel * 0.5;
  if (fee > c.cash) return denied(`채용 수수료 ${won(fee)}가 부족합니다.`);
  c.cash -= fee; c.pipeline[k] += n; c.hiredThisMonth += n; sfx('hire');
  feed(ROLES[k].icon, `${ROLES[k].label} ${n}명 채용 확정 — 다음 달 입사 (수수료 ${won(fee)})`);
}
function fire(k, n){
  const c = game.c; if (!canAct()) return;
  n = Math.min(n, c.staff[k]); if (!n) return;
  const sev = n * ROLES[k].salary * c.salaryLevel;
  c.staff[k] -= n; c.cash -= sev; c.morale = Math.max(0, c.morale - Math.min(15, n * 30 / (c.staffTotal + 5)));
  syncWorkers(); sfx('fire');
  feed('📦', `${ROLES[k].label} ${n}명 권고사직 — 위로금 ${won(sev)}, 사기 하락`, 'bad');
}
function hireExec(k){
  const c = game.c, E = EXECS[k]; if (!canAct() || c.execs[k]) return;
  if (c.roundIdx < E.req) return denied(`${E.name}는 ${ROUNDS[E.req - 1].name} 투자 이후에 영입할 수 있습니다.`);
  const fee = E.salary * 2; if (fee > c.cash) return denied(`헤드헌팅 비용 ${won(fee)}가 부족합니다.`);
  c.cash -= fee; c.execs[k] = true; c.grantEquity(`${E.name} (임원)`, 'exec', E.equity);
  c.log(`${E.name} 영입`, true); sfx('good'); toast(E.icon, `${E.name} 합류!`, E.desc, 'good');
  feed(E.icon, `${E.name} 영입 — 지분 ${E.equity}% 부여, 헤드헌팅 ${won(fee)}`, 'good');
}
function grantEsop(){
  const c = game.c; if (!canAct()) return;
  if (c.poolPct() < 0.01) return denied('스톡옵션 풀이 부족합니다. (시드 라운드에서 풀이 만들어집니다)');
  c.grantEquity('직원 스톡옵션', 'esop', 1); c.morale = Math.min(100, c.morale + 8);
  c.mods.push({key:'attr', v:0.5, until:c.month + 12}); sfx('good');
  feed('🎟️', '전 직원 스톡옵션 1% 부여 — 사기 +8, 12개월간 퇴사율 절반', 'good');
}
function upgradeOffice(){
  const c = game.c; if (!canAct() || c.office + 1 >= OFFICES.length) return;
  const nx = OFFICES[c.office + 1];
  if (nx.cost > c.cash) return denied(`이전 비용 ${won(nx.cost)}가 부족합니다.`);
  c.cash -= nx.cost; c.office++; c.morale = Math.min(100, c.morale + 8);
  S.flashT = .7; moveIn(); sfx('move'); setTimeout(() => FX.confetti(120), 250);
  c.log(nx.name, true); toast('🏢', '이사 완료!', `<b>${nx.name}</b> · ${nx.seats}석`, 'good');
  feed('🏢', `${nx.name}로 이전 — 사기 +8`, 'good');
}
function party(){
  const c = game.c; if (!canAct()) return;
  const cost = c.headcount * 3e5;
  if (c.partyCooldown > 0) return denied(`${c.partyCooldown}개월 후 다시 열 수 있습니다.`);
  if (cost > c.cash) return denied(`비용 ${won(cost)}가 부족합니다.`);
  c.cash -= cost; c.morale = Math.min(100, c.morale + 12); c.partyCooldown = 3;
  startParty(); sfx('party'); FX.confetti(80); feed('🎉', `전사 워크숍 개최 (${won(cost)}) — 사기 +12`, 'good');
}
function loan(k, dir){
  const c = game.c; if (!canAct()) return;
  const L = LOANS.find(x => x.id === k), lim = L.limit(c), step = niceStep(Math.max(lim, 1e7) / 4);
  if (dir > 0){
    const amt = Math.min(step, lim - c.loans[k]); if (amt <= 0) return denied('대출 한도를 모두 사용했습니다.');
    c.loans[k] += amt; c.cash += amt; sfx('coin'); feed('🏦', `${L.name} ${won(amt)} 차입`);
  } else {
    const amt = Math.floor(Math.min(dir === -2 ? Infinity : step, c.loans[k], Math.max(0, c.cash)));
    if (amt <= 0) return denied('상환할 대출이 없거나 현금이 부족합니다.');
    c.loans[k] -= amt; c.cash -= amt; sfx('click'); feed('🏦', `${L.name} ${won(amt)} 상환`, 'good');
  }
}
function trade(k, dir){
  const c = game.c; if (!canAct()) return;
  if (dir > 0){
    const amt = Math.floor(c.cash * game.buyPct / 1e5) * 1e5; if (amt < 1e6) return denied('운용할 현금이 부족합니다.');
    c.cash -= amt; c.treasury[k] += amt; c.trBasis[k] += amt; sfx('coin');
    feed('📊', `${ASSETS.find(a => a.id === k).name} ${won(amt)} 매수`);
  } else {
    const amt = c.treasury[k]; if (amt <= 0) return;
    const gain = amt - c.trBasis[k];
    c.cash += amt; c.treasury[k] = 0; c.trBasis[k] = 0; sfx(gain >= 0 ? 'coin' : 'click');
    feed('📊', `${ASSETS.find(a => a.id === k).name} 전량 매도 ${won(amt)} (손익 ${gain >= 0 ? '+' : ''}${won(gain)})`, gain >= 0 ? 'good' : 'bad');
  }
}
function angelOffer(){
  const c = game.c; if (!canAct() || c.angelDone || c.roundIdx > 0) return;
  const r = rngFor('angel', c.month), pre = Math.round(clamp(c.valuation() * (1.4 + 0.6 * r()), 6e8, 3e9) / 1e7) * 1e7;
  const amount = Math.round(pre * (0.08 + 0.05 * r()) / 1e6) * 1e6, dil = amount / (pre + amount);
  showModal({icon:'😇', title:'엔젤 투자 제안', tone:'gold',
    html:`<p>업계 선배 엔젤이 <b>${won(amount)}</b>를 프리머니 <b>${won(pre)}</b>에 투자하겠다고 합니다.<br>지분 <b>${pct(dil)}</b>를 넘겨주게 됩니다.</p><p><small>제안 조건은 이번 달 기준이며, 다음 달에는 달라질 수 있습니다.</small></p>`,
    buttons:[
      {label:'투자 받기', primary:true, onClick:() => {
        c.issue('엔젤 투자자', '엔젤', pre, amount, 1, false); c.angelDone = true; c.lastRoundMonth = c.month;
        c.rounds.push({name:'엔젤', month:c.month, pre, amount, vc:'엔젤 투자자', pref:1}); c.log(`엔젤 ${won(amount)}`, true);
        sfx('coin'); closeModal(); feed('😇', `엔젤 투자 ${won(amount)} 유치 (지분 ${pct(dil)})`, 'gold'); after();
      }},
      {label:'다음에', onClick:closeModal},
    ]});
}
function startRaise(){
  const c = game.c; if (!canAct()) return;
  if (!canRaise(c)) return denied('아직 투자 유치 조건을 충족하지 못했습니다.');
  c.raising = {idx:c.roundIdx, left:2}; sfx('notice');
  toast('📑', `${ROUNDS[c.roundIdx].name} 투자 유치 시작`, '2개월간 IR 진행. 그동안 개발·영업 효율이 12% 떨어집니다.', '');
  feed('📑', `${ROUNDS[c.roundIdx].name} 투자 유치 착수 (2개월)`);
}
function startIPO(){
  const c = game.c; if (!canAct() || c.ipoPrep) return;
  if (!ipoChecks(c).every(x => x[1])) return denied('상장 요건을 모두 충족해야 합니다.');
  if (c.cash < 1e9) return denied('상장 준비 비용 10억이 필요합니다.');
  c.cash -= 1e9; c.ipoPrep = {left:3}; sfx('notice'); c.log('IPO 추진', true);
  toast('🔔', 'IPO 추진 시작', '3개월 후 상장합니다. 상장 시점의 시장 분위기가 공모가에 반영됩니다.', 'gold', 6000);
  feed('🔔', 'IPO 준비 착수 — 주관사 선정, 비용 10억', 'gold');
}
function secondary(){
  const c = game.c; if (!canAct()) return;
  if (c.roundIdx < 3) return denied('구주 매각은 시리즈 B 이후 가능합니다.');
  if (c.month - c.lastSecondary < 12) return denied('구주 매각은 12개월에 한 번 가능합니다.');
  const f = c.holder('founder'), sh = c.totalShares() * 0.01, val = c.valuation() * 0.01 * 0.9;
  f.shares -= sh; const buyer = c.holders.filter(h => h.type === 'investor').pop(); buyer.shares += sh;
  c.personal += val; c.lastSecondary = c.month; sfx('coin'); c.log(`구주 1% 매각 ${won(val)}`);
  feed('💼', `구주 1% 매각 — 개인 자산 +${won(val)} (점수에 포함)`, 'gold');
}
function acquire(i){
  const c = game.c, t = c.targets[i]; if (!canAct() || !t || t.bought) return;
  if (t.price > c.cash) return denied(`인수 대금 ${won(t.price)}가 부족합니다.`);
  c.cash -= t.price; t.bought = true;
  c.customers += Math.round(t.cust * 0.85);
  const n = c.staff.dev; c.ramp.dev = (c.ramp.dev * n + 0.5 * t.devs) / (n + t.devs); c.staff.dev += t.devs;
  c.debt = Math.min(100, c.debt + 6); c.morale = Math.max(0, c.morale - 3); if (t.kind === 'tech') c.quality = Math.min(100, c.quality + 3);
  syncWorkers(); sfx('move'); FX.confetti(60); c.log(`${t.name} 인수`, true);
  feed('🧲', `${t.name} 인수 완료 — 고객 +${num(t.cust * 0.85)}, 개발자 +${t.devs} (${won(t.price)})`, 'gold');
}
