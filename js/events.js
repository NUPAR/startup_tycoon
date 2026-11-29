'use strict';
/* =====================================================================
   EVENTS — 시드로 결정되는 경영 이벤트 (선택지 포함)
   각 이벤트: w(c) 가중치, run(c, r) → {icon,title,tone,text,fx?,kind?,choices?}
   ===================================================================== */
const U = c => c.I.unit;
const EVENTS = [
  {id:'outage', w:c => c.customers > 30 ? 0.6 + c.debt / 40 : 0, run(c){
    const lost = Math.max(1, Math.round(c.customers * (0.02 + c.debt / 100 * 0.08))), coupon = Math.round(c.mrr * 0.1);
    return {icon:'🔥', title:'서버 장애 발생', tone:'bad', fx:() => FX.crash(),
      text:`트래픽 폭주로 서비스가 6시간 동안 멈췄습니다.<br><small>기술부채(${Math.round(c.debt)})가 높을수록 피해가 커집니다.</small>`,
      choices:[
        {label:'전원 비상 대응', desc:`이탈 ${num(lost * 0.4)}${U(c)} · 사기 -6`, run:() => { c.customers -= lost * 0.4; c.morale -= 6; return '밤샘 복구로 피해를 최소화했지만 팀은 지쳤습니다.'; }},
        {label:'보상 쿠폰 지급', desc:`비용 ${won(coupon)} · 이탈 ${num(lost * 0.25)}${U(c)}`, run:() => { c.cash -= coupon; c.customers -= lost * 0.25; c.brand += 1; return '빠른 보상으로 신뢰를 지켰습니다.'; }},
        {label:'공지만 올린다', desc:`이탈 ${num(lost)}${U(c)} · 브랜드 -4`, run:() => { c.customers -= lost; c.brand -= 4; return '불만 글이 커뮤니티에 퍼졌습니다.'; }},
      ]};
  }},
  {id:'viral', w:c => c.customers > 10 ? 0.8 : 0, run(c, r){
    const gain = Math.round(c.customers * (0.05 + 0.08 * r()) + c.I.organic * 3 * (c.quality / 50));
    c.customers += gain; c.brand += 6;
    return {icon:'🚀', title:'바이럴 대박!', tone:'good', fx:() => FX.viral(),
      text:`유명 인플루언서가 제품을 극찬했습니다.<br><b>+${num(gain)}${U(c)}</b>, 브랜드 +6`};
  }},
  {id:'poc', w:c => c.ind === 'saas' && c.quality > 45 ? 0.9 : 0, run(c, r){
    const deal = Math.round((5e7 + c.mrr * 1.5) * (0.7 + 0.6 * r()));
    return {icon:'🏦', title:'대기업 PoC 제안', tone:'gold',
      text:`대기업이 3개월 PoC(시범 도입)를 제안했습니다. 성공하면 대형 계약이지만 개발팀 일부가 묶입니다.`,
      choices:[
        {label:'수락한다', desc:`즉시 계약금 ${won(deal)} · 2개월간 개발력 -25% · 고객 +30`, run:() => { c.cash += deal; c.customers += 30; c.brand += 3; c.mods.push({key:'devMult', v:0.75, until:c.month + 2}); FX.money(); return `계약금 ${won(deal)}을 받았습니다. 레퍼런스가 생겼습니다.`; }},
        {label:'제품에 집중', desc:'아무 일도 일어나지 않음', run:() => '로드맵에 집중하기로 했습니다.'},
      ]};
  }},
  {id:'rival', w:c => c.month > 8 ? 1 : 0, run(c){
    const atRisk = Math.round(c.customers * 0.06), burst = Math.max(3e7, c.totalSpend() * 0.6);
    return {icon:'🥊', title:'경쟁사 대규모 투자 유치', tone:'bad',
      text:'경쟁사가 대형 투자를 받고 공격적인 할인 마케팅을 시작했습니다.',
      choices:[
        {label:'가격 10% 인하', desc:'매출 단가 하락, 이탈 방어', run:() => { c.price = Math.max(c.I.minP, Math.round(c.price * 0.9 / c.I.pStep) * c.I.pStep); return '가격을 내려 고객을 지켰습니다.'; }},
        {label:'마케팅 맞대응', desc:`즉시 ${won(burst)} 집행 · 브랜드 +5`, run:() => { c.cash -= burst; c.brand += 5; return '맞불 캠페인으로 존재감을 지켰습니다.'; }},
        {label:'무시한다', desc:`3개월간 이탈률 +1.5%p (약 ${num(atRisk)}${U(c)} 위험)`, run:() => { c.mods.push({key:'churnAdd', v:0.015, until:c.month + 3}); return '경쟁사의 공세를 지켜보기로 했습니다.'; }},
      ]};
  }},
  {id:'poach', w:c => c.staff.dev >= 2 ? 1 : 0, run(c){
    const raise = ROLES.dev.salary * c.salaryLevel * 6;
    const ch = [
      {label:'연봉 인상으로 붙잡기', desc:`비용 ${won(raise)}`, run:() => { c.cash -= raise; c.morale += 2; return '핵심 개발자가 남기로 했습니다.'; }},
      {label:'보내준다', desc:'개발자 -1 · 품질 -3 · 사기 -4', run:() => { c.staff.dev--; c.quality -= 3; c.morale -= 4; syncWorkers(); return '핵심 개발자가 떠났습니다.'; }},
    ];
    if (c.poolPct() > 0.004) ch.splice(1, 0, {label:'스톡옵션 0.3% 부여', desc:'현금 대신 지분으로', run:() => { c.grantEquity('직원 스톡옵션', 'esop', 0.3); c.morale += 3; return '스톡옵션으로 핵심 인재를 지켰습니다.'; }});
    return {icon:'🕵️', title:'핵심 개발자 이직 제안', tone:'bad', text:'빅테크가 우리 핵심 개발자에게 2배 연봉을 제안했습니다.', choices:ch};
  }},
  {id:'breach', w:c => !c.effects().security && c.customers > 300 ? 1.2 : 0, run(c, r){
    const fine = Math.max(5e7, c.mrr * 0.5);
    return {icon:'🔓', title:'개인정보 유출 사고', tone:'bad', fx:() => FX.bad(),
      text:`해킹으로 고객 정보가 유출됐습니다. 과징금 <b>${won(fine)}</b>.<br><small>정보보호 인증(ISMS)이 있었다면 막을 수 있었습니다.</small>`,
      choices:[
        {label:'즉시 공개 사과', desc:'브랜드 -6 · 2개월간 이탈 +1%p', run:() => { c.cash -= fine; c.brand -= 6; c.mods.push({key:'churnAdd', v:0.01, until:c.month + 2}); return '투명한 대응으로 신뢰 하락을 최소화했습니다.'; }},
        {label:'조용히 처리', desc:'50% 확률로 들통 (브랜드 -25)', run:() => { c.cash -= fine; if (r() < 0.5){ c.brand -= 25; c.mods.push({key:'churnAdd', v:0.03, until:c.month + 3}); return '언론에 은폐 사실이 보도됐습니다. 최악의 결과입니다.'; } c.brand -= 2; return '조용히 넘어갔습니다… 이번에는.'; }},
      ]};
  }},
  {id:'press', w:() => 0.8, run(c){
    return {icon:'🎙️', title:'언론 인터뷰 요청', tone:'gold', text:'경제지에서 CEO 인터뷰를 요청했습니다.',
      choices:[
        {label:'응한다', desc:c.quality < 40 ? '품질이 낮아 혹평 위험' : '브랜드 +5', run:() => { if (c.quality < 40){ c.brand -= 3; return '제품 혹평 기사가 났습니다.'; } c.brand += 5; return '좋은 기사가 나갔습니다. 브랜드 +5'; }},
        {label:'정중히 거절', desc:'변화 없음', run:() => '제품으로 말하기로 했습니다.'},
      ]};
  }},
  {id:'grant', w:c => c.month < 40 ? 1.2 : 0, run(c, r){
    const amt = Math.round((1 + 2 * r()) * 1e8 / 1e7) * 1e7;
    return {icon:'🏛️', title:'정부 R&D 지원사업 공고', tone:'good', text:`최대 <b>${won(amt)}</b> 규모 비희석 지원금 사업입니다. 서류 준비에 개발팀 시간이 듭니다.`,
      choices:[
        {label:'신청한다', desc:'선정 확률 60% · 1개월간 개발력 -10%', run:() => { c.mods.push({key:'devMult', v:0.9, until:c.month + 1}); if (r() < 0.6){ c.cash += amt; FX.money(); c.log(`정부지원금 ${won(amt)}`); return `선정! ${won(amt)}을 지분 희석 없이 확보했습니다.`; } return '아쉽게 탈락했습니다.'; }},
        {label:'패스', desc:'변화 없음', run:() => '이번 공고는 넘겼습니다.'},
      ]};
  }},
  {id:'patent', w:c => c.mrr > 5e7 ? 0.8 : 0, run(c, r){
    const settle = Math.max(3e7, c.mrr * 1);
    return {icon:'⚖️', title:'특허 소송', tone:'bad', text:'특허 괴물이 침해 소송을 걸었습니다.',
      choices:[
        {label:'합의한다', desc:`비용 ${won(settle)}`, run:() => { c.cash -= settle; return '합의로 빠르게 정리했습니다.'; }},
        {label:'끝까지 싸운다', desc:`55% 승소(비용 ${won(settle * 0.3)}) / 패소 시 ${won(settle * 2.5)}`, run:() => { if (r() < 0.55){ c.cash -= settle * 0.3; c.brand += 2; return '승소했습니다!'; } c.cash -= settle * 2.5; return '패소했습니다. 큰 비용이 나갔습니다.'; }},
      ]};
  }},
  {id:'burnout', w:c => c.crunch === 2 ? 2.5 : c.morale < 45 ? 1 : 0, run(c, r){
    const bonus = c.staffTotal * 1e6;
    return {icon:'🥵', title:'팀 번아웃 경고', tone:'bad', text:'구성원들이 지쳐 있습니다. 퇴사 조짐이 보입니다.',
      choices:[
        {label:'2주 리프레시 휴가', desc:'1개월간 개발·영업 -15% · 사기 +12', run:() => { c.morale += 12; c.mods.push({key:'devMult', v:0.85, until:c.month + 1}, {key:'salesMult', v:0.85, until:c.month + 1}); if (c.crunch === 2) c.crunch = 1; return '팀이 재충전했습니다.'; }},
        {label:'보너스 지급', desc:`비용 ${won(bonus)} · 사기 +7`, run:() => { c.cash -= bonus; c.morale += 7; return '보너스로 사기를 끌어올렸습니다.'; }},
        {label:'버틴다', desc:'50% 확률로 2명 퇴사', run:() => { c.morale -= 5; if (r() < 0.5){ for (let i = 0; i < 2; i++){ const k = ROLE_KEYS.filter(k => c.staff[k] > 0 && c.staffTotal > 1); if (k.length) c.staff[rpick(r, k)]--; } syncWorkers(); return '두 명이 사표를 냈습니다.'; } return '일단 버텼습니다.'; }},
      ]};
  }},
  {id:'featured', w:c => c.ind === 'app' ? 1.3 : 0, run(c, r){
    const gain = Math.round(c.I.tam * c.effects().tam * (0.002 + 0.004 * r()) * (c.quality / 60));
    c.customers += gain; c.brand += 4;
    return {icon:'⭐', title:'앱스토어 투데이 피처드!', tone:'good', fx:() => FX.viral(), text:`앱스토어 메인에 소개됐습니다. <b>+${num(gain)}명</b> 구독자`};
  }},
  {id:'appReject', w:c => c.ind === 'app' && c.month > 3 ? 0.8 : 0, run(c, r){
    return {icon:'🚫', title:'앱 심사 거절', tone:'bad', text:'주요 업데이트가 스토어 심사에서 거절됐습니다.',
      choices:[
        {label:'정책에 맞게 수정', desc:'로드맵 진행 -40pt', run:() => { if (c.activeProj) c.projProgress[c.activeProj] = Math.max(0, (c.projProgress[c.activeProj] || 0) - 40); return '수정 후 통과했습니다.'; }},
        {label:'이의 제기', desc:'40% 즉시 통과 / 실패 시 2개월간 전환율 -20%', run:() => { if (r() < 0.4) return '이의 제기가 받아들여졌습니다!'; c.mods.push({key:'conv', v:0.8, until:c.month + 2}); return '거절이 유지됐습니다. 업데이트가 지연됩니다.'; }},
      ]};
  }},
  {id:'logistics', w:c => c.ind === 'commerce' ? 1.2 : 0, run(c){
    const air = Math.round((c.last ? c.last.cogs : 1e7) * 0.15);
    return {icon:'🚚', title:'물류 대란', tone:'bad', text:'택배 파업으로 배송이 밀리고 있습니다.',
      choices:[
        {label:'항공·퀵 긴급 배송', desc:`비용 ${won(air)}`, run:() => { c.cash -= air; return '비용을 들여 배송 약속을 지켰습니다.'; }},
        {label:'배송 지연 공지', desc:'1개월간 이탈 +3%p · 브랜드 -4', run:() => { c.mods.push({key:'churnAdd', v:0.03, until:c.month + 1}); c.brand -= 4; return '고객 불만이 쌓였습니다.'; }},
      ]};
  }},
  {id:'influencer', w:c => c.ind !== 'saas' ? 1 : 0, run(c, r){
    const cost = Math.max(2e7, c.mrr * 0.15);
    return {icon:'🤳', title:'인플루언서 협업 제안', tone:'gold', text:`구독자 200만 유튜버가 협업을 제안했습니다. 비용 <b>${won(cost)}</b>.`,
      choices:[
        {label:'진행한다', desc:'결과는 영상 반응에 따라 크게 달라짐', run:() => { c.cash -= cost; const hit = r(); const gain = Math.round(cost / c.I.cac.social * (hit < 0.3 ? 0.3 : hit < 0.8 ? 1.3 : 4)); c.customers += gain; c.brand += hit < 0.3 ? 1 : 5; if (hit >= 0.8) FX.viral(); return hit < 0.3 ? `반응이 미지근했습니다. +${num(gain)}명` : hit < 0.8 ? `괜찮은 성과! +${num(gain)}명` : `대박! +${num(gain)}명`; }},
        {label:'거절', desc:'변화 없음', run:() => '이번 기회는 넘겼습니다.'},
      ]};
  }},
  {id:'mna', w:c => c.valuation() > 2e10 && !c.ipoPrep && c.month > 18 ? 0.8 : 0, run(c, r){
    const buyer = rpick(r, BUYERS), val = c.valuation(), price = val * (1.1 + 0.5 * r());
    const pay = c.waterfall(price), mine = pay.founder || 0;
    const rows = c.holders.filter(h => h.type !== 'pool').sort((a, b) => (pay[b.id] || 0) - (pay[a.id] || 0)).slice(0, 6)
      .map(h => `<div class="holder"><span></span><span>${esc(h.name)}${h.pref > 1 ? ` <small>${h.pref}x 우선청산</small>` : ''}</span><b>${won(pay[h.id] || 0)}</b><small>${pct(h.shares / c.totalShares())}</small></div>`).join('');
    return {icon:'🤝', kind:'mna', title:'인수 제안 도착', tone:'gold',
      text:`<b>${buyer}</b>가 회사를 <b>${won(price)}</b>에 인수하겠다고 합니다 (현재 가치 ${won(val)}).<br>우선청산권 반영 후 당신의 수령액: <b class="goldc">${won(mine)}</b><div class="wf">${rows}</div><small>매각하면 게임이 끝나고 점수가 확정됩니다. 예상 점수 ${num((mine + c.personal) / 1e8 * speedMult(c.month))}</small>`,
      choices:[
        {label:'거절하고 계속 성장', primary:true, desc:'더 큰 엑싯을 노린다', run:() => '제안을 거절했습니다. 더 큰 그림을 그립니다.'},
        {label:`매각한다 (수령 ${won(mine)})`, desc:'게임 종료 · 점수 확정', run:() => { game.pendingExit = {kind:'mna', payout:mine, price, buyer}; return `${buyer}에 회사를 매각했습니다.`; }},
      ]};
  }},
  {id:'globalPartner', w:c => c.month > 18 ? 0.6 : 0, run(c){
    const cost = Math.max(1e8, c.mrr * 0.8);
    return {icon:'🌏', title:'해외 유통 파트너 제안', tone:'gold', text:'동남아 대형 파트너가 독점 유통 계약을 제안했습니다.',
      choices:[
        {label:'계약한다', desc:`비용 ${won(cost)} · 시장 규모 영구 +10%`, run:() => { c.cash -= cost; c.bonus.tam *= 1.1; c.log('동남아 파트너십', true); return '새 시장이 열렸습니다.'; }},
        {label:'보류', desc:'변화 없음', run:() => '아직 때가 아니라고 판단했습니다.'},
      ]};
  }},
  {id:'hackathon', w:c => c.staff.dev >= 3 ? 0.8 : 0, run(c){
    c.quality += 3; c.morale += 4; FX.hack();
    return {icon:'⚡', title:'사내 해커톤 대성공', tone:'good', text:'주말 해커톤에서 킬러 기능이 나왔습니다. <b>품질 +3, 사기 +4</b>'};
  }},
  {id:'regulation', w:c => c.month > 12 ? 0.7 : 0, run(c){
    const cost = Math.max(5e7, c.mrr * 0.6);
    return {icon:'📜', title:'신규 규제 시행', tone:'bad', text:'업계에 새로운 규제가 시행됩니다.',
      choices:[
        {label:'법무 대응', desc:`비용 ${won(cost)}`, run:() => { c.cash -= cost; return '규제에 맞춰 서비스를 정비했습니다.'; }},
        {label:'일부 기능 중단', desc:'고객 -5% · 2개월간 전환율 -10%', run:() => { c.customers *= 0.95; c.mods.push({key:'conv', v:0.9, until:c.month + 2}); return '일부 기능을 내렸습니다.'; }},
      ]};
  }},
  {id:'talent', w:c => c.roundIdx >= 1 ? 0.8 : 0, run(c){
    const cost = ROLES.dev.salary * 6;
    return {icon:'🌟', title:'스타 개발자 영입 기회', tone:'gold', text:'유명 오픈소스 메인테이너가 합류 의사를 밝혔습니다.',
      choices:[
        {label:'영입한다', desc:`사이닝 ${won(cost)} · 개발자 +1(즉시 숙련) · 개발력 영구 +5%`, run:() => { c.cash -= cost; c.staff.dev++; c.bonus.dev *= 1.05; syncWorkers(); c.log('스타 개발자 영입'); return '스타 개발자가 합류했습니다!'; }},
        {label:'아쉽지만 패스', desc:'변화 없음', run:() => '예산을 아끼기로 했습니다.'},
      ]};
  }},
  {id:'taxAudit', w:c => c.mrr > 3e8 ? 0.5 : 0, run(c){
    const fine = c.mrr * 0.3 * (c.execs.cfo ? 0.5 : 1);
    c.cash -= fine;
    return {icon:'🧾', title:'세무조사', tone:'bad', text:`정기 세무조사 결과 추징금 <b>${won(fine)}</b>이 부과됐습니다.${c.execs.cfo ? '<br><small>CFO 덕분에 절반으로 줄였습니다.</small>' : ''}`};
  }},
  {id:'award', w:() => 0.7, run(c){
    c.brand += 8; c.morale += 6; c.awards++; FX.confetti(140);
    return {icon:'🏆', title:'올해의 스타트업 수상', tone:'good', text:'브랜드 +8, 사기 +6. 사무실 선반에 트로피가 늘었습니다.'};
  }},
  {id:'pressure', w:c => c.holders.some(h => h.board) && c.growth3() < 0.02 && c.month > 12 ? 1.5 : 0, run(c){
    return {icon:'🧑‍⚖️', title:'이사회의 압박', tone:'bad', text:'성장이 둔화되자 이사회가 대책을 요구합니다.',
      choices:[
        {label:'비용 절감 계획 제출', desc:'모든 광고비 -30% · 사기 -6', run:() => { for (const k in c.budgets) c.budgets[k] = Math.round(c.budgets[k] * 0.7 / 1e6) * 1e6; c.morale -= 6; return '허리띠를 졸라맸습니다.'; }},
        {label:'비전으로 설득', desc:'다음 라운드 밸류 -15% 위험', run:() => { c.trust = 0.85; return '이사회는 일단 지켜보기로 했지만 신뢰가 깎였습니다.'; }},
      ]};
  }},
  {id:'cryptoScold', w:c => c.treasury.crypto > Math.max(1e7, c.cash * 0.3) && c.roundIdx >= 1 ? 2.5 : 0, run(c){
    return {icon:'😠', title:'투자자 경고', tone:'bad', text:'투자자들이 회사 돈을 가상자산에 넣은 것을 문제 삼고 있습니다.',
      choices:[
        {label:'즉시 전량 매도', desc:'가상자산 → 현금', run:() => { c.cash += c.treasury.crypto; c.treasury.crypto = 0; c.trBasis.crypto = 0; return '가상자산을 정리했습니다.'; }},
        {label:'무시한다', desc:'다음 라운드 밸류 -15%', run:() => { c.trust = 0.85; return '투자자 신뢰가 떨어졌습니다.'; }},
      ]};
  }},
];

function pickEvent(c){
  const r = rngFor('ev', c.month);
  const list = EVENTS.map(e => [e, (c.month - (c.lastEvents[e.id] || -99) < 6) ? 0 : e.w(c)]).filter(x => x[1] > 0);
  if (!list.length) return null;
  let t = r() * list.reduce((s, x) => s + x[1], 0);
  let chosen = list[list.length - 1][0];
  for (const [e, w] of list){ if ((t -= w) <= 0){ chosen = e; break; } }
  c.lastEvents[chosen.id] = c.month;
  return chosen.run(c, rngFor('evx', c.month, chosen.id));
}
