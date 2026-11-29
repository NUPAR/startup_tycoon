'use strict';
/* =====================================================================
   DATA — 게임 밸런스 상수
   ===================================================================== */
const MAX_MONTHS = 120, MONTH_SECONDS = 12;
const SPEEDS = [0, 1, 2, 4, 8];
const START_CASH = 5e7;

const IND = {
  saas: {key:'saas', code:'SAAS', name:'B2B SaaS', icon:'🧩', diff:'보통', unit:'개사',
    desc:'기업용 협업툴. 영업·품질이 핵심. 이탈 낮고 마진 높아 밸류 배수가 큼.',
    tip:'영업 인력과 엔터프라이즈 플랜이 성장 엔진입니다. 보안 인증을 일찍 따두세요.',
    price:300000, market:330000, minP:50000, maxP:1500000, pStep:10000, elasticity:1.1,
    churn:0.028, unitCost:30000, fee:0.03, tam:80000, csCap:60, salesRate:6,
    viral:0.008, organic:4, contentYield:1.6, prCost:2e7,
    cac:{search:2.4e6, social:3.4e6, partner:1.5e6}, capB:{search:1.5e8, social:2.5e8, partner:4e8}, multiple:9},
  app: {key:'app', code:'APP', name:'구독형 앱', icon:'📱', diff:'어려움', unit:'명',
    desc:'B2C 구독 앱. 광고·바이럴 싸움. 이탈 높고 앱스토어 수수료 30%.',
    tip:'이탈률과의 전쟁입니다. 웹 결제·커뮤니티 기능으로 수익성과 리텐션을 잡으세요.',
    price:9900, market:11000, minP:1900, maxP:29900, pStep:100, elasticity:1.6,
    churn:0.075, unitCost:400, fee:0.30, tam:3000000, csCap:8000, salesRate:30,
    viral:0.015, organic:90, contentYield:220, prCost:1.5e7,
    cac:{search:16000, social:10000, partner:7000}, capB:{search:1.2e8, social:4e8, partner:2e8}, multiple:5},
  commerce: {key:'commerce', code:'COM', name:'D2C 커머스', icon:'📦', diff:'어려움', unit:'명',
    desc:'정기배송 커머스. 매출은 빨리 크지만 원가가 높아 마진이 얇음.',
    tip:'매출은 쉽게 늘지만 현금이 빨리 탑니다. 물류 자동화와 PB 상품으로 마진을 만드세요.',
    price:45000, market:48000, minP:15000, maxP:120000, pStep:1000, elasticity:1.8,
    churn:0.06, unitCost:28000, fee:0.03, tam:1500000, csCap:1200, salesRate:15,
    viral:0.018, organic:25, contentYield:40, prCost:1.5e7,
    cac:{search:6e4, social:4.5e4, partner:3e4}, capB:{search:1.5e8, social:4e8, partner:2.5e8}, multiple:3},
};

const ROLE_KEYS = ['dev', 'sales', 'mkt', 'cs', 'ops'];
const ROLES = {
  dev:   {label:'개발자',   salary:550e4, color:'#4cc9f0', icon:'💻', desc:'개발력 생산 → 품질·로드맵', chat:['💻','⌨️','💡','🐛','☕']},
  sales: {label:'영업',     salary:420e4, color:'#ffb703', icon:'📞', desc:'계약·제휴 체결 (3개월 적응)', chat:['📞','🤝','💰','📈']},
  mkt:   {label:'마케터',   salary:450e4, color:'#f72585', icon:'📣', desc:'광고비 관리 역량 +2,500만/월', chat:['📣','🎨','📱','✨']},
  cs:    {label:'고객지원', salary:320e4, color:'#06d6a0', icon:'🎧', desc:'고객 응대 (부족 시 이탈↑)', chat:['🎧','💬','📧','🙂']},
  ops:   {label:'경영지원', salary:400e4, color:'#b388ff', icon:'🗂️', desc:'관리 부담 12명분 완화, 채용 +2', chat:['📋','🗂️','📊','✅']},
};

const EXECS = {
  cto: {name:'CTO',     icon:'🧠', salary:1800e4, equity:2,   req:0, desc:'개발력 +30%, 기술부채 발생 -30%'},
  cmo: {name:'CMO',     icon:'📣', salary:1500e4, equity:1,   req:2, desc:'광고 관리 역량 ×1.6'},
  vps: {name:'영업 VP', icon:'🤝', salary:1500e4, equity:1,   req:2, desc:'영업 성과 +30%'},
  coo: {name:'COO',     icon:'⚙️', salary:1600e4, equity:1,   req:2, desc:'관리 부담 -40명분, 채용 +5, 사기 +5'},
  cfo: {name:'CFO',     icon:'📑', salary:1600e4, equity:0.8, req:2, desc:'투자 밸류 +15%, 대출 한도 +50%, IPO 필수'},
};

const OFFICES = [
  {name:'원룸 사무실',   seats:4,   rent:7e5,   cost:0,     cols:2,  rows:2, theme:'garage'},
  {name:'공유오피스',    seats:12,  rent:6e6,   cost:1.2e7, cols:4,  rows:3, theme:'wood'},
  {name:'사무실 1개 층', seats:35,  rent:2.2e7, cost:6e7,   cols:7,  rows:5, theme:'carpet'},
  {name:'빌딩 3개 층',   seats:120, rent:8e7,   cost:3e8,   cols:10, rows:8, theme:'marble'},
  {name:'본사 사옥',     seats:400, rent:2.5e8, cost:1.5e9, cols:10, rows:8, theme:'campus'},
];

const PROJECTS = [
  {id:'onboard',   name:'온보딩 개선',            icon:'🚪', cost:60,   desc:'가입 전환율 +15%', apply:e => { e.conv *= 1.15; }},
  {id:'billing',   name:'결제·구독 관리 고도화',  icon:'💳', cost:90,   desc:'이탈률 -12%', apply:e => { e.churn *= 0.88; }},
  {id:'analytics', name:'데이터 분석 인프라',     icon:'📊', cost:120,  desc:'마케팅 효율 +12%', apply:e => { e.mktEff *= 1.12; }},
  {id:'referral',  name:'추천인 프로그램',        icon:'🎁', cost:110,  desc:'추천 유입 +60%', apply:e => { e.viral *= 1.6; }},
  {id:'mobile',    name:'모바일 앱 출시',         icon:'📲', cost:180,  ind:['saas','commerce'], desc:'시장 규모 +25%, 전환율 +8%', apply:e => { e.tam *= 1.25; e.conv *= 1.08; }},
  {id:'security',  name:'정보보호 인증 (ISMS)',   icon:'🛡️', cost:200,  desc:'유출 사고 차단, 이탈률 -5%', apply:e => { e.security = true; e.churn *= 0.95; }},
  {id:'infra',     name:'인프라 비용 최적화',     icon:'⚙️', cost:180,  desc:'고객당 원가 -30%', apply:e => { e.unitCost *= 0.7; }},
  {id:'enterprise',name:'엔터프라이즈 플랜',      icon:'🏢', cost:260,  req:['security'], ind:['saas'], key:true, desc:'ARPU +40%, 영업 성과 +25%', apply:e => { e.arpu *= 1.4; e.salesMult *= 1.25; }},
  {id:'webpay',    name:'웹 결제 도입',           icon:'🌐', cost:150,  ind:['app'], key:true, desc:'앱스토어 수수료 30% → 15%', apply:e => { e.fee = 0.15; }},
  {id:'community', name:'커뮤니티 기능',          icon:'💬', cost:200,  ind:['app'], desc:'이탈률 -15%, 추천 +30%', apply:e => { e.churn *= 0.85; e.viral *= 1.3; }},
  {id:'premium',   name:'프리미엄 요금제',        icon:'💎', cost:160,  ind:['app'], desc:'ARPU +25%', apply:e => { e.arpu *= 1.25; }},
  {id:'logistics', name:'물류 자동화 센터',       icon:'🏭', cost:300,  ind:['commerce'], key:true, desc:'원가 -18%', apply:e => { e.unitCost *= 0.82; }},
  {id:'pb',        name:'자체 브랜드(PB) 상품',   icon:'🏷️', cost:220,  ind:['commerce'], desc:'ARPU +15%, 원가 -6%', apply:e => { e.arpu *= 1.15; e.unitCost *= 0.94; }},
  {id:'api',       name:'파트너 API·마켓플레이스',icon:'🔌', cost:280,  desc:'제휴·파트너 채널 해금', apply:e => { e.partner = true; }},
  {id:'ai',        name:'AI 기능 탑재',           icon:'🤖', cost:420,  req:['analytics'], key:true, desc:'전환율 +20%, 가격 저항 -15%', apply:e => { e.conv *= 1.2; e.priceTol *= 1.15; }},
  {id:'refactor',  name:'아키텍처 리팩터링',      icon:'🧹', cost:250,  desc:'즉시 기술부채 -40, 개발 속도 +10%', apply:e => { e.devMult *= 1.1; }, onDone:c => { c.debt = Math.max(0, c.debt - 40); }},
  {id:'japan',     name:'일본 진출',              icon:'🗾', cost:500,  req:['onboard'], key:true, desc:'시장 규모 +60%', apply:e => { e.tam *= 1.6; }},
  {id:'usa',       name:'미국 진출',              icon:'🗽', cost:1000, req:['japan'], key:true, desc:'시장 규모 +150%', apply:e => { e.tam *= 2.5; }},
  {id:'platform',  name:'플랫폼화',               icon:'🪐', cost:1400, req:['api','ai'], key:true, desc:'ARPU +25%, 추천 +40%, 전환율 +10%', apply:e => { e.arpu *= 1.25; e.viral *= 1.4; e.conv *= 1.1; }},
];
const PROJ = Object.fromEntries(PROJECTS.map(p => [p.id, p]));

const CHANNELS = [
  {id:'search',  name:'검색 광고',     icon:'🔍', color:'#5aa9ff', desc:'즉시 효과. 지출을 늘릴수록 단가가 오름.'},
  {id:'social',  name:'SNS 광고',      icon:'📲', color:'#ff4fa0', desc:'대규모 확장에 유리.'},
  {id:'content', name:'콘텐츠·SEO',    icon:'✍️', color:'#2ee59d', desc:'느리지만 누적. 쌓인 콘텐츠가 매달 무료 유입.'},
  {id:'pr',      name:'PR·인플루언서', icon:'🎤', color:'#ffc94d', desc:'브랜드를 올려 모든 채널 효율 상승.'},
  {id:'partner', name:'제휴·파트너',   icon:'🤝', color:'#8b6cff', desc:'파트너 API 출시 후 사용 가능. 낮은 CAC.'},
];
const SOURCE_META = {
  search:['검색','#5aa9ff'], social:['SNS','#ff4fa0'], content:['콘텐츠','#2ee59d'], pr:['PR','#ffc94d'],
  partner:['제휴','#8b6cff'], sales:['영업','#ffb703'], organic:['자연유입','#9aa1cc'], viral:['추천','#22e4c4'],
};

const ROUNDS = [
  {id:'seed',   name:'시드',     mrr:1e7,   growth:0.08, floor:2.5e9,  raise:[0.16,0.26], pool:0.10},
  {id:'A',      name:'시리즈 A', mrr:7e7,   growth:0.05, floor:8e9,    raise:[0.15,0.25], pool:0.10},
  {id:'B',      name:'시리즈 B', mrr:5e8,   growth:0.04, floor:4e10,   raise:[0.12,0.2],  pool:0.08},
  {id:'C',      name:'시리즈 C', mrr:1.5e9, growth:0.03, floor:1.5e11, raise:[0.1,0.16],  pool:0.06},
  {id:'preipo', name:'프리 IPO', mrr:3e9,   growth:0.02, floor:3e11,   raise:[0.06,0.1],  pool:0},
];
const VCS = ['블루웨일 벤처스','북극성 인베스트먼트','모멘텀 캐피탈','그린필드 파트너스','하이퍼스케일 VC','새벽 벤처스',
  '오로라 캐피탈','퀀텀리프 파트너스','은하수 인베스트','라이트하우스 벤처스','아틀라스 그로스펀드','노스스타 글로벌'];
const BUYERS = ['메가테크','글로벌소프트','한빛그룹','타이탄 코퍼레이션','네오플래닛','유니버스 홀딩스'];
const TARGET_NAMES = ['코드너츠','데일리핏','블루스프링','모아모아','핀치AI','루프메이트','하이브웍스','스택플로우랩','버터플라이','오렌지박스'];

const ASSETS = [
  {id:'deposit', name:'예금',          icon:'🏦', risk:'무위험',   desc:'연 3% 고정'},
  {id:'bond',    name:'국채',          icon:'📜', risk:'낮음',     desc:'연 3.5% 내외'},
  {id:'index',   name:'주가지수 ETF',  icon:'📊', risk:'중간',     desc:'시장 평균, 폭락장 있음'},
  {id:'growth',  name:'기술 성장주',   icon:'🚀', risk:'높음',     desc:'고수익·고위험'},
  {id:'crypto',  name:'가상자산',      icon:'🪙', risk:'매우 높음', desc:'투자자들이 싫어함'},
];
const LOANS = [
  {id:'policy',  name:'정책자금 대출', rate:0.03,  desc:'정부 보증 창업 대출 · 한도 3억', limit:c => 3e8},
  {id:'bank',    name:'은행 대출',     rate:0.065, desc:'한도 = 월매출 × 6 (CFO ×1.5)', limit:c => c.mrr * 6 * (c.execs.cfo ? 1.5 : 1)},
  {id:'venture', name:'벤처 대출',     rate:0.11,  desc:'시리즈 A 이후 · 누적 투자금의 25%', limit:c => c.roundIdx >= 2 ? c.totalRaised * 0.25 : 0},
];

const MILESTONES = [
  {id:'m1', short:'MRR 1천만', name:'월 매출 1,000만원',        test:c => c.mrr >= 1e7,  prog:c => c.mrr / 1e7, txt:c => `MRR ${won(c.mrr)} / 1,000만`},
  {id:'m2', short:'MRR 1억',   name:'월 매출 1억 (ARR 12억)',    test:c => c.mrr >= 1e8,  prog:c => c.mrr / 1e8, txt:c => `MRR ${won(c.mrr)} / 1억`},
  {id:'m3', short:'흑자',      name:'흑자 전환 (MRR 1억 이상)',  test:c => c.last && c.last.ebitda > 0 && c.mrr >= 1e8,
    prog:c => c.mrr < 1e8 ? c.mrr / 1e8 * 0.5 : 0.5 + 0.5 * clamp(c.last ? c.last.gross / Math.max(1, c.last.gross - c.last.ebitda) : 0, 0, 1),
    txt:c => c.last ? `EBITDA ${won(c.last.ebitda)}` : ''},
  {id:'m4', short:'ARR 100억', name:'연 매출 100억',             test:c => c.mrr * 12 >= 1e10, prog:c => c.mrr * 12 / 1e10, txt:c => `ARR ${won(c.mrr * 12)} / 100억`},
  {id:'m5', short:'유니콘',    name:'유니콘 — 기업가치 1조',     test:c => c.valuation() >= 1e12, prog:c => c.valuation() / 1e12, txt:c => `기업가치 ${won(c.valuation())} / 1조`},
  {id:'m6', short:'ARR 1천억', name:'연 매출 1,000억',           test:c => c.mrr * 12 >= 1e11, prog:c => c.mrr * 12 / 1e11, txt:c => `ARR ${won(c.mrr * 12)} / 1,000억`},
  {id:'m7', short:'IPO',       name:'IPO 상장',                  test:c => false, prog:c => ipoChecks(c).filter(x => x[1]).length / 5,
    txt:c => `상장 요건 ${ipoChecks(c).filter(x => x[1]).length}/5 충족`},
];

const KR_LAST = '김이박최정강조윤장임한오서신권황안송류홍'.split('');
const KR_FIRST = ['지민','서준','하은','도윤','민서','예준','지우','시우','수아','하준','유나','태오','은우','다인','현우','서연','준호','채원','민재','지아','소율','건우','나은','우진'];

/* =====================================================================
   HELPERS
   ===================================================================== */
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const esc = s => String(s).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const stripHtml = s => String(s).replace(/<br>/g, ' ').replace(/<[^>]+>/g, '');
function fx(v, d){ return d === 0 ? Math.round(v).toLocaleString('ko-KR') : v.toFixed(d).replace(/\.?0+$/, ''); }
function won(x){
  if (!isFinite(x)) return '∞';
  const s = x < 0 ? '-' : ''; x = Math.abs(x);
  if (x >= 1e12) return s + fx(x / 1e12, x >= 1e14 ? 0 : x >= 1e13 ? 1 : 2) + '조';
  if (x >= 1e8)  return s + fx(x / 1e8, x >= 1e11 ? 0 : x >= 1e10 ? 1 : 2) + '억';
  if (x >= 1e4)  return s + Math.round(x / 1e4).toLocaleString('ko-KR') + '만';
  return s + Math.round(x).toLocaleString('ko-KR') + '원';
}
const num = x => Math.round(x).toLocaleString('ko-KR');
const pct = (x, d = 1) => (x * 100).toFixed(d) + '%';
const ym = m => `${Math.floor((m - 1) / 12) + 1}년차 ${(m - 1) % 12 + 1}월`;
function hexRgb(h){ const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function mixHex(a, b, u){ const A = hexRgb(a), B = hexRgb(b); return `rgb(${Math.round(lerp(A[0],B[0],u))},${Math.round(lerp(A[1],B[1],u))},${Math.round(lerp(A[2],B[2],u))})`; }
function niceStep(x){ if (x <= 0) return 0; const p = Math.pow(10, Math.floor(Math.log10(x))); const f = x / p; return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * p; }
const speedMult = months => 1 + Math.max(0, MAX_MONTHS - months) / MAX_MONTHS;

/* ---------- 시드 RNG (같은 시드 = 같은 세계) ---------- */
function xmur3(str){
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++){ h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; }
  return () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return (h ^= h >>> 16) >>> 0; };
}
function mulberry32(a){
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
function gauss(r){ let u = 0; while (u === 0) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); }
function rngFor(...k){ return mulberry32(xmur3(game.seed + '|' + k.join('|'))()); }
function rpick(r, arr){ return arr[Math.floor(r() * arr.length)]; }
const SEED_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function randomSeed(){ let s = ''; for (let i = 0; i < 5; i++) s += SEED_CHARS[Math.floor(Math.random() * SEED_CHARS.length)]; return s; }
function dailySeed(){
  const d = new Date(), key = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`, h = xmur3('daily' + key);
  let s = ''; for (let i = 0; i < 5; i++) s += SEED_CHARS[h() % SEED_CHARS.length];
  return {seed:s, ind:['saas','app','commerce'][h() % 3]};
}

/* ---------- 거시 경제 (시드로 결정) ---------- */
function buildWorld(seed){
  const r = mulberry32(xmur3(seed + '|world')());
  const ph1 = r() * 42, ph2 = r() * 56;
  const wStart = 20 + Math.floor(r() * 55), wLen = 10 + Math.floor(r() * 12);
  const bStart = Math.floor(r() * 100), bLen = 8 + Math.floor(r() * 10);
  const crashes = [30 + Math.floor(r() * 80)]; if (r() < 0.6) crashes.push(10 + Math.floor(r() * 100));
  const W = [null];
  for (let m = 1; m <= MAX_MONTHS + 10; m++){
    let econ = 1 + 0.07 * Math.sin(2 * Math.PI * (m + ph1) / 42) + 0.015 * gauss(r);
    let vc = 1 + 0.25 * Math.sin(2 * Math.PI * (m + ph2) / 56) + 0.04 * gauss(r);
    const winter = m >= wStart && m < wStart + wLen, boom = m >= bStart && m < bStart + bLen && !winter;
    if (winter){ vc -= 0.4; econ -= 0.05; }
    if (boom) vc += 0.3;
    let zm = gauss(r); const crash = crashes.includes(m);
    if (crash){ zm = -3.2; vc -= 0.15; }
    if (winter) zm -= 0.3; if (boom) zm += 0.3;
    const g2 = gauss(r), g3 = gauss(r), gb = gauss(r);
    W.push({
      econ: clamp(econ, 0.8, 1.15), climate: clamp(vc, 0.45, 1.6), crash, winter, boom,
      ret: {deposit:0.0025, bond:0.003 + 0.002 * gb,
        index: clamp(0.006 + 0.042 * zm, -0.4, 0.4),
        growth: clamp(0.009 + 0.085 * (0.8 * zm + 0.6 * g2), -0.6, 0.8),
        crypto: clamp(0.012 + 0.2 * (0.5 * zm + 0.87 * g3), -0.75, 1.5)},
    });
  }
  return W;
}
function WORLD(m){ return game.W[clamp(m, 1, game.W.length - 1)]; }
function climateLabel(w){
  if (w.winter) return {t:'투자 혹한기', i:'❄️', tone:'bad'};
  if (w.climate > 1.2) return {t:'투자 호황', i:'🔥', tone:'good'};
  if (w.climate < 0.85) return {t:'투자 위축', i:'🌧️', tone:'bad'};
  return {t:'투자 보통', i:'⛅', tone:''};
}
