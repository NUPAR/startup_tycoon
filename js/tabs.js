'use strict';
/* =====================================================================
   TABS — 오른쪽 경영 패널 (한 번에 한 주제만)
   ===================================================================== */
const TABS = [
  {id:'overview', icon:'📊', label:'개요'},
  {id:'team',     icon:'👥', label:'팀'},
  {id:'product',  icon:'🛠️', label:'제품'},
  {id:'growth',   icon:'📣', label:'성장'},
  {id:'finance',  icon:'💰', label:'재무'},
  {id:'invest',   icon:'📈', label:'투자'},
  {id:'records',  icon:'🏆', label:'기록'},
];
const card = (title, body, right = '', cls = '') => `<section class="card ${cls}"><div class="ch"><h3>${title}</h3><span>${right}</span></div>${body}</section>`;
const kpi = (l, v, s, tone) => `<div class="kpi ${tone || ''}"><small>${l}</small><b>${v}</b>${s ? `<span>${s}</span>` : ''}</div>`;
const chip = (l, v, tone) => `<div class="chip ${tone || ''}"><small>${l}</small><b>${v}</b></div>`;
const bar = (p, color) => `<div class="pbar"><i style="width:${clamp(p, 0, 100).toFixed(1)}%;${color ? 'background:' + color : ''}"></i></div>`;
const seg = (act, opts, cur) => `<div class="seg">${opts.map(([v, l]) => `<button data-act="${act}" data-arg="${v}" class="${String(v) === String(cur) ? 'on' : ''}">${l}</button>`).join('')}</div>`;
const btn = (label, act, arg = '', cls = '', dis = false, title = '') => `<button class="btn ${cls}" data-act="${act}" data-arg="${arg}" ${dis ? 'disabled' : ''} title="${esc(title)}">${label}</button>`;

function tabBadges(c){
  const b = {};
  if (canRaise(c) || (!c.angelDone && c.roundIdx === 0) || (ipoChecks(c).every(x => x[1]) && !c.ipoPrep)) b.invest = 1;
  if (!c.activeProj && c.staff.dev > 0) b.product = 1;
  if (c.headcount > c.seats || (c.last && c.last.gap > 0.25)) b.team = 1;
  if (c.runway() < 4) b.finance = 1;
  if (c.last && c.last.spendTot > c.last.cap * 1.2) b.growth = 1;
  return b;
}
function renderTabs(resetScroll){
  const c = game.c; if (!c) return;
  const badges = tabBadges(c);
  $('tabs').innerHTML = TABS.map(t => `<button data-act="tab" data-arg="${t.id}" class="${game.tab === t.id ? 'on' : ''}"><span class="ti">${t.icon}</span>${t.label}${badges[t.id] ? '<i class="dot"></i>' : ''}</button>`).join('');
  const body = $('tabBody'), st = body.scrollTop;
  body.innerHTML = TAB_RENDER[game.tab](c);
  body.scrollTop = resetScroll ? 0 : st;
  if (game.tab === 'overview') drawOvChart();
}

/* ---------------- 개요 ---------------- */
function advisor(c){
  const out = [], L = c.last, e = c.effects(), rw = c.runway();
  if (rw < 6) out.push(['bad', '⏳', `런웨이 ${rw.toFixed(1)}개월. 투자 유치(투자 탭)나 비용 절감이 필요합니다.`]);
  if (canRaise(c)) out.push(['gold', '📑', `${ROUNDS[c.roundIdx].name} 조건 충족! 투자 탭에서 유치를 시작할 수 있습니다.`]);
  if (!c.angelDone && c.roundIdx === 0) out.push(['gold', '😇', '엔젤 투자로 초기 자금을 확보할 수 있습니다 (투자 탭).']);
  if (ipoChecks(c).every(x => x[1]) && !c.ipoPrep) out.push(['gold', '🔔', 'IPO 요건을 모두 충족했습니다!']);
  if (L && L.gap > 0.25) out.push(['bad', '🎧', `고객지원 인력 부족 → 이탈률 +${(L.gap * 5).toFixed(1)}%p. 고객지원을 채용하세요.`]);
  if (L && L.spendTot > L.cap * 1.1) out.push(['bad', '📣', `광고비가 관리 역량을 초과 (효율 ${pct(L.mEff / e.mktEff, 0)}). 마케터를 채용하세요.`]);
  if (c.headcount > c.seats) out.push(['bad', '🪑', '자리가 부족해 생산성이 30% 떨어졌습니다. 사무실을 옮기세요.']);
  if (c.overload() > 5) out.push(['bad', '🗂️', `관리 부담 ${c.overload()}명 초과 → 생산성 저하. 경영지원 인력/COO가 필요합니다.`]);
  if (c.debt > 60) out.push(['bad', '🧱', `기술부채 ${Math.round(c.debt)} — 장애·이탈 위험. 유지보수 비중을 높이세요.`]);
  if (!c.activeProj && c.staff.dev > 0) out.push(['', '🛠️', '진행 중인 로드맵이 없습니다. 제품 탭에서 프로젝트를 고르세요.']);
  if (c.quality < 40) out.push(['', '💎', '품질이 낮아 전환율이 떨어집니다. 개발자를 늘리세요.']);
  if (c.morale < 45) out.push(['bad', '😞', '사기가 낮아 퇴사가 늘고 있습니다. 연봉·복지·워크숍을 검토하세요.']);
  if (!out.length) out.push(['good', '✅', '특별한 위험 신호가 없습니다. 성장 페달을 밟으세요!']);
  return out.slice(0, 4);
}
function tabOverview(c){
  const L = c.last, e = c.effects(), I = c.I;
  const nx = MILESTONES.find(m => !c.milestones[m.id]);
  const goal = nx ? `<div class="goalbox"><div class="gl"><span class="muted">🎯 다음 목표</span><b>${nx.name}</b></div>${bar(nx.prog(c) * 100)}
    <div class="gs"><span>${nx.txt(c)}</span><span>${c.month - 1}개월 경과 · 속도 배수 ×${speedMult(c.month).toFixed(2)}</span></div>
    <div class="splits">${MILESTONES.map(m => `<div class="${c.milestones[m.id] ? 'on' : ''}" title="${m.name}"><i></i>${m.short}<b>${c.milestones[m.id] ? c.milestones[m.id] + '개월' : '—'}</b></div>`).join('')}</div></div>` : '';
  const h = c.history, prev = h.length > 1 ? h[h.length - 2].mrr : 0, mom = prev > 0 && L ? L.revenue / prev - 1 : 0;
  const arpu = c.price * e.arpu;
  const gm = L && L.revenue > 0 ? L.gross / L.revenue : 1 - e.fee - I.unitCost / arpu;
  const cac = L ? (L.spendTot + c.staff.sales * ROLES.sales.salary * c.salaryLevel) / Math.max(1, L.newC) : 0;
  const churn = L ? L.churn : I.churn, ltv = arpu * gm / Math.max(0.005, churn), ratio = cac > 0 ? ltv / cac : 0, rw = c.runway();
  const kpis = `<div class="kpis">
    ${kpi('월 매출 MRR', won(c.mrr), h.length > 1 ? `${mom >= 0 ? '▲' : '▼'} ${pct(Math.abs(mom))}` : '첫 달', mom > 0 ? 'up' : mom < 0 ? 'down' : '')}
    ${kpi('고객 수', num(c.customers), L ? `+${num(L.newC)} / −${num(L.lost)}` : '')}
    ${kpi('월 이탈률', pct(churn), `업종 평균 ${pct(I.churn)}`, churn > I.churn * 1.25 ? 'down' : '')}
    ${kpi('매출총이익률', pct(gm, 0), `ARPU ${won(arpu)}`, gm < 0.2 ? 'down' : '')}
    ${kpi('CAC', won(cac), '신규 1명 획득 비용')}
    ${kpi('LTV / CAC', ratio ? ratio.toFixed(1) + 'x' : '—', '3x 이상이 건강', ratio >= 3 ? 'up' : ratio && ratio < 1.5 ? 'down' : '')}
    ${kpi('월 순이익', won(L ? L.net : 0), L && L.net < 0 ? '현금 소진 중' : '흑자', L && L.net >= 0 ? 'up' : 'down')}
    ${kpi('런웨이', rw === Infinity ? '∞' : rw.toFixed(1) + '개월', '현금+운용자산', rw < 6 ? 'down' : '')}
  </div>`;
  const adv = `<div class="adv">${advisor(c).map(([t, i, s]) => `<div class="${t}"><span>${i}</span><span>${s}</span></div>`).join('')}</div>`;
  return goal + card('핵심 지표', kpis, ym(c.month)) +
    card('성장 곡선', `<div class="chartwrap"><canvas id="ovChart"></canvas></div><div class="legend" style="margin-top:6px"><span><i style="background:#2ee59d"></i>MRR</span><span><i style="background:#22e4c4"></i>현금</span><span><i style="background:#ffc94d"></i>투자 라운드</span></div>`) +
    card('🧭 참모 브리핑', adv, '이번 달 우선순위');
}
function drawOvChart(){
  const cv = $('ovChart'); if (!cv) return;
  const r = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
  if (r.width < 2) return;
  cv.width = r.width * dpr; cv.height = r.height * dpr;
  const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const w = r.width, h = r.height, c = game.c, hist = game.state === 'title' ? [] : c.history;
  if (hist.length < 2){ g.fillStyle = '#6a71a0'; g.font = `12px ${KR_FONT}`; g.textAlign = 'center'; g.fillText('한 달이 지나면 그래프가 그려집니다', w / 2, h / 2); return; }
  const pl = 6, pr = 6, pt = 14, pb = 16, iw = w - pl - pr, ih = h - pt - pb, n = hist.length;
  const X = i => pl + (n === 1 ? iw / 2 : i / (n - 1) * iw);
  const maxM = Math.max(1, ...hist.map(d => d.mrr)), cs = hist.map(d => d.cash), mn = Math.min(0, ...cs), mx = Math.max(1, ...cs);
  g.strokeStyle = 'rgba(255,255,255,.06)';
  for (let i = 0; i <= 3; i++){ const y = pt + ih * i / 3; g.beginPath(); g.moveTo(pl, y); g.lineTo(w - pr, y); g.stroke(); }
  for (const rd of c.rounds){
    const i = hist.findIndex(d => d.month === rd.month); if (i < 0) continue;
    g.strokeStyle = 'rgba(255,201,77,.5)'; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(X(i), pt); g.lineTo(X(i), pt + ih); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#ffc94d'; g.font = `10px ${KR_FONT}`; g.textAlign = 'center'; g.fillText(rd.name, X(i), pt - 3);
  }
  const grad = g.createLinearGradient(0, pt, 0, pt + ih); grad.addColorStop(0, 'rgba(46,229,157,.35)'); grad.addColorStop(1, 'rgba(46,229,157,0)');
  g.beginPath(); hist.forEach((d, i) => { const y = pt + ih - d.mrr / maxM * ih; i ? g.lineTo(X(i), y) : g.moveTo(X(i), y); });
  g.lineTo(X(n - 1), pt + ih); g.lineTo(X(0), pt + ih); g.closePath(); g.fillStyle = grad; g.fill();
  g.strokeStyle = '#2ee59d'; g.lineWidth = 2; g.beginPath(); hist.forEach((d, i) => { const y = pt + ih - d.mrr / maxM * ih; i ? g.lineTo(X(i), y) : g.moveTo(X(i), y); }); g.stroke();
  g.strokeStyle = '#22e4c4'; g.lineWidth = 1.5; g.setLineDash([4, 3]); g.beginPath();
  hist.forEach((d, i) => { const y = pt + ih - (d.cash - mn) / (mx - mn || 1) * ih; i ? g.lineTo(X(i), y) : g.moveTo(X(i), y); }); g.stroke(); g.setLineDash([]);
  g.fillStyle = '#9aa1cc'; g.font = `10px ${KR_FONT}`; g.textAlign = 'left'; g.fillText(`MRR 최고 ${won(maxM)}`, pl + 2, h - 3);
  g.textAlign = 'right'; g.fillText(`${hist[0].month}~${hist[n - 1].month}개월`, w - pr, h - 3);
}

/* ---------------- 팀 ---------------- */
function tabTeam(c){
  const e = c.effects(), I = c.I, L = c.last, prod = c.productivity(), cap = c.hireCapacity(), ov = c.overload();
  const metric = {
    dev:`월 개발력 ${Math.round(c.devPoints(e))}pt`,
    sales:`지난달 계약 ${num(L ? L.chan.sales : 0)}${I.unit}`,
    mkt:`광고 관리 역량 ${won(c.mktCapacity())}/월`,
    cs:`처리 ${num(c.staff.cs * I.csCap)} / 고객 ${num(c.customers)}${I.unit}`,
    ops:ov > 0 ? `관리 부담 ${ov}명 초과` : '관리 여유 있음',
  };
  const rows = ROLE_KEYS.map(k => { const Rr = ROLES[k];
    return `<div class="role" style="--c:${Rr.color}"><div class="ric">${Rr.icon}</div>
      <div class="rinfo"><b>${Rr.label}</b> <small style="display:inline">${won(Rr.salary * c.salaryLevel)}/월</small><small>${k === 'cs' ? `고객 ${num(I.csCap)}${I.unit}당 1명 필요` : Rr.desc}</small><small class="${k === 'ops' && ov > 0 ? 'down' : ''}">${metric[k]} · 숙련도 ${pct(c.ramp[k], 0)}</small>${bar(c.ramp[k] * 100)}</div>
      <div class="rcount"><button class="mini" data-act="fire" data-arg="${k}" ${c.staff[k] ? '' : 'disabled'} title="권고사직 (위로금 1개월)">−</button>
      <span>${c.staff[k]}${c.pipeline[k] ? `<em>+${c.pipeline[k]} 입사예정</em>` : ''}</span>
      <button class="mini" data-act="hire" data-arg="${k}" ${cap > 0 ? '' : 'disabled'} title="채용 (수수료 = 월급 50%)">+</button></div></div>`; }).join('');
  const summary = `<div class="chips">${chip('인원 / 좌석', `${c.headcount} / ${c.seats}`, c.headcount > c.seats ? 'bad' : '')}${chip('월 인건비', won(c.payroll() * 1.1))}${chip('사기', Math.round(c.morale), c.morale < 45 ? 'bad' : '')}${chip('생산성', pct(prod, 0), prod < 0.8 ? 'bad' : '')}</div>`;
  const execs = Object.entries(EXECS).map(([k, E]) => {
    const has = c.execs[k], locked = c.roundIdx < E.req;
    const right = has ? '<span class="tag ok">재직 중</span>' : locked ? `<span class="tag lock">🔒 ${ROUNDS[E.req - 1].name} 이후</span>` : btn('영입', 'exec', k, 'sm', c.cash < E.salary * 2, `헤드헌팅 ${won(E.salary * 2)}`);
    return `<div class="exec"><span class="ei">${E.icon}</span><div><b>${E.name}</b><small>${E.desc}</small><small class="dim">월 ${won(E.salary)} · 지분 ${E.equity}%</small></div>${right}</div>`;
  }).join('');
  const o = OFFICES[c.office], nx = OFFICES[c.office + 1];
  const office = `<div class="row"><span><b>${o.name}</b> <span class="muted">· ${o.seats}석 · 월세 ${won(o.rent)}</span></span></div>
    ${nx ? `<div class="row">${btn(`🚚 ${nx.name}로 이전 — ${won(nx.cost)} (${nx.seats}석, 월세 ${won(nx.rent)})`, 'office', '', 'wide', c.cash < nx.cost)}</div>` : '<div class="hint">최고의 사옥입니다.</div>'}`;
  const comp = `<div class="row"><span class="lbl">연봉 수준</span>${seg('salary', [[0.9,'90%'],[1,'시장가'],[1.2,'120%'],[1.5,'150%']], c.salaryLevel)}</div>
    <div class="row"><span class="lbl">복지</span>${seg('welfare', [[0,'기본'],[1,'좋음 30만/인'],[2,'최고 80만/인']], c.welfare)}</div>
    <div class="row"><span class="lbl">스톡옵션 풀 ${pct(c.poolPct())}</span>${btn('전 직원 1% 부여', 'esop', '', 'sm', c.poolPct() < 0.01, '사기 +8, 12개월 퇴사율 절반')}</div>
    <div class="row"><span class="lbl">전사 워크숍</span>${btn(c.partyCooldown ? `${c.partyCooldown}개월 후 가능` : `🎉 개최 ${won(c.headcount * 3e5)} (사기 +12)`, 'party', '', 'sm', c.partyCooldown > 0 || c.cash < c.headcount * 3e5)}</div>
    <div class="hint">연봉·복지가 높을수록 사기↑ 퇴사↓. 사기는 생산성(최대 115%)과 퇴사율을 좌우합니다.</div>`;
  const unit = `<div class="row"><span class="lbl">＋/− 한 번에</span>${seg('hireN', [[1,'1명씩'],[5,'5명씩']], game.hireN)}</div>`;
  return summary + card('직군별 인원', `${unit}<div class="list">${rows}</div><div class="hint">이번 달 채용 가능 <b>${cap}명</b> · 채용 확정 시 다음 달 입사 · 신규 입사자는 숙련도 30%에서 시작${isTouch() ? '' : ' · Shift+클릭 ×5'}</div>`, `채용 가능 ${cap}명`)
    + card('보상 · 조직문화', comp) + card('경영진 (C-레벨)', `<div class="list">${execs}</div>`, '지분으로 영입') + card('사무실', office);
}

/* ---------------- 제품 ---------------- */
function tabProduct(c){
  const e = c.effects(), I = c.I, dev = c.devPoints(e), road = dev * (100 - c.maintPct) / 100;
  const summary = `<div class="chips">${chip('제품 품질', Math.round(c.quality), c.quality < 40 ? 'bad' : '')}${chip('기술부채', Math.round(c.debt), c.debt > 60 ? 'bad' : '')}${chip('월 개발력', Math.round(dev) + 'pt')}${chip('로드맵 투입', Math.round(road) + 'pt')}</div>`;
  const ops = `<div class="row"><span class="lbl">개발 배분</span><b id="sl-maint">${sliderLabel('maint')}</b></div>
    <input type="range" data-sl="maint" min="0" max="100" step="5" value="${c.maintPct}">
    <div class="hint">유지보수는 품질↑·기술부채↓, 신규 개발은 로드맵을 진행합니다 (부채 증가).</div>
    <div class="row" style="margin-top:12px"><span class="lbl">개발 강도</span>${seg('crunch', [[0,'여유'],[1,'보통'],[2,'크런치 🔥']], c.crunch)}</div>
    <div class="hint">${['여유: 속도 -15%, 사기 +4, 부채 적게', '보통: 표준', '크런치: 속도 +30%, 사기 -14, 부채 급증, 번아웃 위험'][c.crunch]}</div>`;
  const tol = I.market * e.priceTol, pf = clamp(Math.pow(tol / c.price, I.elasticity), 0.12, 2.5), over = Math.max(0, c.price / tol - 1);
  const price = `<div class="row"><span class="lbl">월 구독료</span><b id="sl-price">${sliderLabel('price')}</b></div>
    <input type="range" data-sl="price" min="${I.minP}" max="${I.maxP}" step="${I.pStep}" value="${c.price}">
    <div class="row"><span class="muted">시장 평균 ${won(I.market)} · 체감 기준가 ${won(tol)}</span><span>가입 전환 <b class="${pf >= 1 ? 'up' : 'down'}">×${pf.toFixed(2)}</b>${over > 0 ? ` · 이탈 <b class="down">+${(over * 6).toFixed(1)}%p</b>` : ''}</span></div>
    <div class="hint">실제 ARPU ${won(c.price * e.arpu)} (요금제 효과 포함) · 품질·AI 기능이 가격 저항을 낮춥니다.</div>`;
  let roadmap = '';
  if (c.activeProj){
    const p = PROJ[c.activeProj], prog = c.projProgress[p.id] || 0, eta = road > 0 ? Math.ceil((p.cost - prog) / road) : '∞';
    roadmap += `<div class="active-proj"><div class="row"><span><b>${p.icon} ${p.name}</b> <span class="tag ok">개발 중</span></span>${btn('중단', 'projStop', '', 'sm')}</div>
      <div class="hint" style="margin:4px 0 8px">${p.desc}</div>${bar(prog / p.cost * 100)}<div class="row" style="margin-top:6px"><small class="muted">${Math.round(prog)} / ${p.cost}pt</small><small class="muted">예상 ${eta}개월</small></div></div>`;
  }
  const avail = PROJECTS.filter(p => !c.done.has(p.id) && p.id !== c.activeProj && (!p.ind || p.ind.includes(c.ind)));
  avail.sort((a, b) => ((a.req || []).every(r => c.done.has(r)) ? 0 : 1) - ((b.req || []).every(r => c.done.has(r)) ? 0 : 1) || a.cost - b.cost);
  roadmap += `<div class="list">${avail.map(p => {
    const lockedBy = (p.req || []).filter(r => !c.done.has(r)), prog = c.projProgress[p.id] || 0;
    const eta = road > 0 ? Math.ceil((p.cost - prog) / road) + '개월' : '—';
    return `<div class="proj ${lockedBy.length ? 'locked' : ''}"><span class="pi">${p.icon}</span><div><b>${p.name}</b>${p.key ? ' <span class="tag gold">핵심</span>' : ''}<small>${p.desc}</small>
      <small class="dim">${p.cost}pt · 예상 ${eta}${prog ? ` · 진행 ${Math.round(prog / p.cost * 100)}%` : ''}${lockedBy.length ? ' · 선행: ' + lockedBy.map(r => PROJ[r].name).join(', ') : ''}</small></div>
      ${lockedBy.length ? '<span class="tag lock">🔒</span>' : btn(prog ? '재개' : '개발', 'proj', p.id, 'sm')}</div>`; }).join('')}</div>`;
  if (c.done.size) roadmap += `<div class="donechips">${[...c.done].map(id => `<span class="tag ok">${PROJ[id].icon} ${PROJ[id].name}</span>`).join('')}</div>`;
  return summary + card('개발 운영', ops) + card('가격 정책', price) + card('제품 로드맵', roadmap, `완료 ${c.done.size}개`);
}

/* ---------------- 성장 ---------------- */
function tabGrowth(c){
  const e = c.effects(), I = c.I, L = c.last, cap = c.mktCapacity(), tot = c.totalSpend(e);
  let mix = '<div class="hint">한 달이 지나면 유입 경로가 표시됩니다.</div>';
  if (L && L.newC > 0){
    const parts = Object.entries(L.chan).filter(([, v]) => v >= 0.5).sort((a, b) => b[1] - a[1]), sum = parts.reduce((s, [, v]) => s + v, 0);
    mix = `<div class="stack">${parts.map(([k, v]) => `<i style="width:${v / sum * 100}%;background:${SOURCE_META[k][1]}" title="${SOURCE_META[k][0]}"></i>`).join('')}</div>
      <div class="legend">${parts.map(([k, v]) => `<span><i style="background:${SOURCE_META[k][1]}"></i>${SOURCE_META[k][0]} ${num(v)}</span>`).join('')}</div>`;
  }
  const eff = tot <= cap ? 1 : Math.sqrt(cap / tot);
  const summary = `<div class="chips">${chip('지난달 신규', L ? num(L.newC) + I.unit : '—')}${chip('총 광고비', won(tot) + '/월')}${chip('관리 효율', pct(eff, 0), eff < 0.9 ? 'bad' : '')}${chip('브랜드', Math.round(c.brand))}</div>`;
  const chans = CHANNELS.map(ch => {
    const locked = ch.id === 'partner' && !e.partner;
    const max = ch.id === 'content' ? niceStep(I.capB.search * 1.5) : ch.id === 'pr' ? niceStep(I.prCost * 15) : niceStep(I.capB[ch.id] * e.tam * 2.5);
    const step = Math.max(1e6, niceStep(max / 100));
    const got = L ? L.chan[ch.id] || 0 : 0, cacv = got >= 1 ? c.budgets[ch.id] / got : 0;
    return `<div class="chan"><div class="row"><span><b>${ch.icon} ${ch.name}</b>${locked ? ' <span class="tag lock">🔒 파트너 API 필요</span>' : ''}</span><b id="sl-ch-${ch.id}">${sliderLabel('ch:' + ch.id)}</b></div>
      <input type="range" data-sl="ch:${ch.id}" min="0" max="${max}" step="${step}" value="${Math.min(max, c.budgets[ch.id])}" ${locked ? 'disabled' : ''}>
      <div class="row"><small>${ch.desc}</small><small>${L && c.budgets[ch.id] ? `지난달 ${num(got)}${I.unit}${cacv ? ' · CAC ' + won(cacv) : ''}` : ''}</small></div></div>`;
  }).join('');
  const tam = I.tam * e.tam, share = c.customers / tam;
  const market = `<div class="kpis" style="grid-template-columns:repeat(3,1fr)">
    ${kpi('시장 규모 (TAM)', num(tam) + I.unit, '해외 진출로 확장')}${kpi('점유율', pct(share, 2), share > 0.5 ? '포화 — 성장 둔화' : '')}${kpi('콘텐츠 자산', num(c.contentStock), '매달 3% 감소')}</div>
    <div class="row" style="margin-top:10px"><span class="lbl">브랜드 인지도</span><b>${Math.round(c.brand)}</b></div>${bar(c.brand)}
    <div class="hint">브랜드는 모든 전환율과 자연 유입을 올립니다. PR 예산과 마케터가 키우고 매달 2.5%씩 잊혀집니다.</div>`;
  return summary + card('유입 경로 (지난달)', mix) +
    card('마케팅 채널 예산', chans + `<div class="row" style="margin-top:6px"><span class="lbl">관리 역량</span><span>${won(tot)} / ${won(cap)}</span></div>${bar(tot / Math.max(1, cap) * 100, tot > cap ? 'var(--red)' : '')}<div class="hint">마케터 1명당 월 2,500만원까지 효율적으로 집행합니다. 초과하면 효율이 떨어집니다.</div>`, '월 예산') +
    card('시장 & 브랜드', market);
}

/* ---------------- 재무 ---------------- */
function tabFinance(c){
  const L = c.last, P = c.prevLast;
  let pl = '<div class="hint">첫 달 마감 후 손익계산서가 표시됩니다.</div>';
  if (L){
    const rows = [
      ['매출', 'revenue', 'sum'], ['플랫폼·결제 수수료', 'fees', 'sub', -1], ['매출원가', 'cogs', 'sub', -1], ['매출총이익', 'gross', 'sum'],
      ['인건비 (4대보험 포함)', 'payroll', 'sub', -1], ['임대료', 'rent', 'sub', -1], ['마케팅', 'mkt', 'sub', -1], ['복지·운영비', x => x.welfare + x.other, 'sub', -1],
      ['EBITDA', 'ebitda', 'sum'], ['이자비용', 'interest', 'sub', -1], ['법인세', 'tax', 'sub', -1], ['순이익', 'net', 'sum']];
    const val = (x, k) => typeof k === 'function' ? k(x) : x[k];
    pl = `<table class="tbl"><tr><th>항목</th><th>이번 달</th><th>전월</th></tr>${rows.map(([n, k, cls, sg]) => {
      const a = val(L, k) * (sg || 1), b = P ? val(P, k) * (sg || 1) : null;
      return `<tr class="${cls}"><td>${n}</td><td class="${cls === 'sum' ? (a >= 0 ? 'up' : 'down') : ''}">${won(a)}</td><td class="dim">${b === null ? '—' : won(b)}</td></tr>`; }).join('')}</table>
      <div class="hint">이월결손금 ${won(c.lossCarry)} (흑자 시 법인세 20% 감면에 사용) · 자산운용 손익 ${won(L.trGain)}</div>`;
  }
  const loans = LOANS.map(l => {
    const lim = l.limit(c), used = c.loans[l.id], step = niceStep(Math.max(lim, 1e7) / 4);
    return `<div class="asset"><span class="pi">🏦</span><div><b>${l.name}</b> <span class="tag">연 ${pct(l.rate)}</span><small>${l.desc}</small>${bar(lim > 0 ? used / lim * 100 : 0, 'var(--gold)')}<small class="dim">사용 ${won(used)} / 한도 ${won(lim)}</small></div>
      ${btn('+' + won(step), 'borrow', l.id, 'sm', used >= lim)}${btn('상환', 'repayAll', l.id, 'sm', used <= 0)}</div>`;
  }).join('');
  const W = WORLD(Math.max(1, c.month - 1));
  const assets = ASSETS.map(a => {
    const b = c.treasury[a.id], basis = c.trBasis[a.id], ret = basis > 0 ? b / basis - 1 : 0;
    return `<div class="asset"><span class="pi">${a.icon}</span><div><b>${a.name}</b> <span class="tag">${a.risk}</span><small>${a.desc} · 지난달 ${c.month > 1 ? (W.ret[a.id] >= 0 ? '+' : '') + pct(W.ret[a.id]) : '—'}</small>
      <small>${b > 0 ? `보유 <b>${won(b)}</b> · 수익률 <b class="${ret >= 0 ? 'up' : 'down'}">${ret >= 0 ? '+' : ''}${pct(ret)}</b>` : '<span class="dim">미보유</span>'}</small></div>
      ${btn('매수', 'buy', a.id, 'sm', c.cash < 1e6)}${btn('매도', 'sell', a.id, 'sm', b <= 0)}</div>`;
  }).join('');
  const summary = `<div class="chips">${chip('현금', won(c.cash), c.cash < 0 ? 'bad' : '')}${chip('운용 자산', won(c.treasuryTotal()))}${chip('총 부채', won(c.debtTotal()))}${chip('누적 투자', won(c.totalRaised))}</div>`;
  return summary + card('손익계산서 (월)', pl) + card('대출', `<div class="list">${loans}</div><div class="hint">월말 현금이 바닥나면 운용 자산 → 대출 한도 순으로 자동 충당되고, 그래도 부족하면 파산합니다.</div>`) +
    card('자산 운용 (회사 유휴자금)', `<div class="row"><span class="lbl">매수 금액 = 현금의</span>${seg('buyPct', [[0.1,'10%'],[0.25,'25%'],[0.5,'50%']], game.buyPct)}</div><div class="list" style="margin-top:6px">${assets}</div><div class="hint">수익률은 시드로 정해진 시장을 따릅니다. 폭락장이 언제 올지는 아무도 모릅니다.</div>`);
}

/* ---------------- 투자 ---------------- */
const CAP_COLORS = {founder:'#22e4c4', pool:'#4a5080', investor:'#8b6cff', exec:'#ffc94d', esop:'#2ee59d'};
function tabInvest(c){
  const v = c.valuation(), m = c.valMultiple(), tot = c.totalShares();
  const val = `<div class="bigval">${won(v)}</div><div class="hint">ARR ${won(c.mrr * 12)} × 배수 ${m.total.toFixed(1)} (업종 ${m.base} × 성장 ${m.gf.toFixed(2)} × 품질·브랜드 ${m.qf.toFixed(2)} × 수익성 ${m.pf.toFixed(2)} × 시장 ${m.cl.toFixed(2)}) + 순현금·기본가치</div>`;
  const hs = c.holders.slice().sort((a, b) => b.shares - a.shares);
  const cap = `<div class="captbar">${hs.map(h => `<i style="width:${h.shares / tot * 100}%;background:${CAP_COLORS[h.type]};opacity:${h.type === 'investor' ? 0.55 + 0.45 * (h.shares / tot) : 1}" title="${esc(h.name)}"></i>`).join('')}</div>
    ${hs.filter(h => h.shares > 0).map(h => `<div class="holder"><span class="sw" style="background:${CAP_COLORS[h.type]}"></span><span>${esc(h.name)}${h.round ? ` <small>${h.round}</small>` : ''}${h.pref > 1 ? ` <span class="tag warn">${h.pref}x</span>` : ''}${h.board ? ' <small>이사회</small>' : ''}</span><small>${won(h.shares / tot * v)}</small><b>${pct(h.shares / tot)}</b></div>`).join('')}
    <div class="row" style="margin-top:8px"><span class="lbl">구주 매각 (개인 자산화)</span>${btn('지분 1% 매각', 'secondary', '', 'sm', c.roundIdx < 3 || c.month - c.lastSecondary < 12, '시리즈 B 이후, 12개월에 1회')}</div>`;
  let raise;
  const R = ROUNDS[c.roundIdx];
  if (c.raising) raise = `<p>📑 <b>${ROUNDS[c.raising.idx].name}</b> IR 진행 중 — ${c.raising.left}개월 후 텀시트 도착</p><div class="hint">진행 중에는 개발·영업 효율이 12% 떨어집니다.</div>`;
  else if (!R) raise = '<p>모든 사모 라운드를 마쳤습니다. 이제 IPO입니다.</p>';
  else {
    const chk = roundChecks(c);
    raise = `<div class="row"><b>다음 라운드: ${R.name}</b><span class="muted">예상 프리머니 ${won(Math.max(v, R.floor) * 0.85)} ~ ${won(Math.max(v, R.floor) * 1.3)}</span></div>
      <div class="checks">${chk.map(([t, ok, hard]) => `<div class="${ok ? 'ok' : 'no'}">${ok ? '✓' : hard ? '✗' : '△'} ${t}</div>`).join('')}</div>
      ${btn(`📑 ${R.name} 투자 유치 시작 (2개월)`, 'raise', '', 'primary wide', !canRaise(c))}
      ${!c.angelDone && c.roundIdx === 0 ? `<div style="margin-top:8px">${btn('😇 엔젤 투자 제안 보기 (즉시)', 'angel', '', 'wide')}</div>` : ''}
      <div class="hint">성장률·품질·시장 분위기가 좋을수록 텀시트가 많고 밸류가 높습니다. 라운드마다 옵션 풀이 확충되어 지분이 희석됩니다.</div>`;
  }
  const hist = c.rounds.length ? `<div class="list" style="margin-top:10px">${c.rounds.map(r => `<div class="holder"><span></span><span>${r.name} · ${esc(r.vc)} <small>${r.month}개월차</small></span><small>프리 ${won(r.pre)}</small><b>${won(r.amount)}</b></div>`).join('')}</div>` : '';
  const ic = ipoChecks(c);
  const ipo = c.ipoPrep ? `<p>🔔 상장 준비 중 — <b>${c.ipoPrep.left}개월</b> 후 상장합니다.</p>`
    : `<div class="checks">${ic.map(([t, ok]) => `<div class="${ok ? 'ok' : 'no'}">${ok ? '✓' : '✗'} ${t}</div>`).join('')}</div>${btn('🔔 상장 추진 (3개월 · 비용 10억)', 'ipo', '', 'primary wide', !ic.every(x => x[1]))}
      <div class="hint">상장하면 게임이 끝나고 점수가 확정됩니다. 점수 = (내 지분가치 + 개인 자산) ÷ 1억 × 속도 배수.</div>`;
  genTargets(c);
  const tg = c.roundIdx < 1 ? '<div class="hint">시드 투자 이후 인수 후보가 6개월마다 나타납니다.</div>'
    : `<div class="list">${c.targets.map((t, i) => `<div class="proj ${t.bought ? 'locked' : ''}"><span class="pi">${t.kind === 'tech' ? '🧪' : '👥'}</span><div><b>${esc(t.name)}</b> <span class="tag">${t.kind === 'tech' ? '기술 인수' : '고객 인수'}</span><small>고객 ${num(t.cust)}${c.I.unit} · 개발자 ${t.devs}명${t.kind === 'tech' ? ' · 품질 +3' : ''} · 통합 시 부채 +6</small></div>${t.bought ? '<span class="tag ok">인수 완료</span>' : btn(won(t.price), 'acquire', i, 'sm', c.cash < t.price)}</div>`).join('')}</div><div class="hint">다음 후보 갱신: ${6 - (c.month - 1) % 6}개월 후</div>`;
  return card('기업가치', val, `${climateLabel(WORLD(c.month)).i} ${climateLabel(WORLD(c.month)).t}`) + card('지분 구조 (Cap Table)', cap, `내 지분 ${pct(c.founderPct())}`) +
    card('투자 유치', raise + hist, `누적 ${won(c.totalRaised)}`) + card('IPO (엑싯)', ipo) + card('인수합병 (M&A)', tg, '현금으로 인수');
}

/* ---------------- 기록 ---------------- */
function shareText(c){
  const f = c.final, mine = c.founderPct() * c.valuation() + c.personal;
  const L = [`🏢 창업 타이쿤 | ${c.I.icon} ${c.I.name} | ${c.name}`];
  if (f) L.push(`${f.icon} ${f.label} · ${c.month}개월 · 점수 ${num(f.score)}점`);
  else L.push(`⏳ 진행 중 ${ym(c.month)} · 현재 ${num(mine / 1e8 * speedMult(c.month))}점`);
  L.push(`💰 창업자 자산 ${won(f ? f.wealth : mine)} (지분 ${pct(c.founderPct())})`);
  const sp = MILESTONES.filter(m => c.milestones[m.id]).map(m => `${m.short} ${c.milestones[m.id]}개월`);
  if (sp.length) L.push('⏱ ' + sp.join(' → '));
  L.push(`📈 최고 MRR ${won(c.peak.mrr)} · 최대 ${num(c.peak.headcount)}명 · 누적 투자 ${won(c.totalRaised)}`);
  const b = c.buildLog.filter(x => x.key).slice(0, 12).map(x => `M${x.m} ${x.t}`);
  if (b.length) L.push('🧭 빌드: ' + b.join(' › '));
  if (game.memo.trim()) L.push('💬 ' + game.memo.trim());
  L.push(`🎯 같은 시드로 도전: ${game.code}`);
  return L.join('\n');
}
function lbLoad(){ try { return JSON.parse(localStorage.getItem('ct2_lb') || '[]'); } catch (e){ return []; } }
function lbSave(list){ try { localStorage.setItem('ct2_lb', JSON.stringify(list.slice(0, 30))); } catch (e){} }
function lbHtml(list, n){
  if (!list.length) return '<div class="hint">아직 기록이 없습니다. 첫 엑싯을 노려보세요!</div>';
  return `<div class="list">${list.slice(0, n).map((e, i) => `<div class="lb"><span class="rk">${i + 1}</span><span><b>${esc(e.name)}</b> <span class="tag">${IND[e.ind].icon} ${e.kind}</span><small>${e.code} · ${e.months}개월 · 자산 ${won(e.wealth)} · ${e.date}</small></span><b>${num(e.score)}점</b></div>`).join('')}</div>`;
}
function tabRecords(c){
  const splits = `<div class="list">${MILESTONES.map(m => `<div class="holder"><span class="sw" style="background:${c.milestones[m.id] ? 'var(--gold)' : 'var(--line2)'}"></span><span>${m.name}</span><span></span><b>${c.milestones[m.id] ? c.milestones[m.id] + '개월' : '—'}</b></div>`).join('')}</div>`;
  const log = c.buildLog.length ? `<div class="list">${c.buildLog.slice().reverse().map(b => `<div class="holder"><span class="sw" style="background:${b.key ? 'var(--violet)' : 'var(--line2)'}"></span><span>${esc(b.t)}</span><span></span><small>${ym(b.m)}</small></div>`).join('')}</div>` : '<div class="hint">투자·이전·임원 영입·핵심 프로젝트 같은 주요 결정이 기록됩니다.</div>';
  const share = `<textarea id="shareBox" rows="8" readonly>${esc(shareText(c))}</textarea>
    <input id="memoInput" placeholder="전략 한 줄 메모 (예: 초반 영업 올인 → 시리즈A 후 미국 진출)" maxlength="80" value="${esc(game.memo)}" class="memo">
    <div class="row" style="margin-top:8px"><span class="hint" style="margin:0">시드 코드 <b>${game.code}</b> — 같은 코드면 같은 시장·이벤트</span>${btn('📋 복사', 'copy', '', 'cyan sm')}</div>`;
  const all = lbLoad(), same = all.filter(e => e.code === game.code);
  return card('⏱ 스플릿', splits, '마일스톤 달성 개월') + card('📣 공유 카드', share) +
    card('🧭 빌드 로그', log, `${c.buildLog.length}건`) + card('🏆 이 시드 순위', lbHtml(same, 5)) + card('🌐 명예의 전당 (이 기기)', lbHtml(all, 10));
}
function copyShare(){
  const t = shareText(game.c);
  const fallback = () => { const box = $('shareBox'); if (box){ box.select(); try { document.execCommand('copy'); } catch (e){} } };
  if (navigator.clipboard) navigator.clipboard.writeText(t).then(() => toast('📋', '복사 완료', '친구에게 붙여넣어 자랑하세요!', 'good'), fallback);
  else fallback();
  sfx('coin');
}

/* ---------------- 슬라이더 ---------------- */
function sliderLabel(k){
  const c = game.c;
  if (k === 'price') return `${won(c.price)}/월`;
  if (k === 'maint') return `유지보수 ${c.maintPct}% · 신규 ${100 - c.maintPct}%`;
  if (k.startsWith('ch:')) return `${won(c.budgets[k.slice(3)])}/월`;
  return '';
}
function setSlider(k, v, final){
  const c = game.c; if (game.state !== 'playing') return;
  if (k === 'price') c.price = v; else if (k === 'maint') c.maintPct = v; else if (k.startsWith('ch:')) c.budgets[k.slice(3)] = v;
  const lbl = $('sl-' + k.replace(':', '-')); if (lbl) lbl.textContent = sliderLabel(k);
  if (final){ renderTabs(); updateHud(); }
}
const TAB_RENDER = {overview:tabOverview, team:tabTeam, product:tabProduct, growth:tabGrowth, finance:tabFinance, invest:tabInvest, records:tabRecords};
