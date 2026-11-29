'use strict';
/* =====================================================================
   SIMULATION — 회사 한 곳의 모든 경영 수치
   ===================================================================== */
let HID = 0;
class Company {
  constructor(name, ind){
    this.name = name; this.ind = ind; this.month = 1;
    this.cash = START_CASH; this.personal = 0;
    this.staff = {dev:1, sales:0, mkt:0, cs:0, ops:0};
    this.ramp = {dev:1, sales:1, mkt:1, cs:1, ops:1};
    this.pipeline = {dev:0, sales:0, mkt:0, cs:0, ops:0};
    this.hiredThisMonth = 0;
    this.execs = {}; this.salaryLevel = 1; this.welfare = 0; this.crunch = 1; this.maintPct = 30;
    this.office = 0; this.price = IND[ind].price; this.customers = 3;
    this.quality = 22; this.debt = 8; this.brand = 3; this.morale = 78; this.contentStock = 0;
    this.budgets = {search:0, social:0, content:0, pr:0, partner:0};
    this.done = new Set(); this.activeProj = null; this.projProgress = {};
    this.loans = {policy:0, bank:0, venture:0};
    this.treasury = {deposit:0, bond:0, index:0, growth:0, crypto:0};
    this.trBasis = {deposit:0, bond:0, index:0, growth:0, crypto:0};
    this.holders = [
      {id:'founder', name:'창업자 (나)', type:'founder', shares:1e7},
      {id:'pool', name:'스톡옵션 풀 (미부여)', type:'pool', shares:0},
    ];
    this.roundIdx = 0; this.angelDone = false; this.rounds = []; this.lastRoundMonth = -99;
    this.raising = null; this.raiseCooldown = 0; this.ipoPrep = null; this.trust = 1; this.totalRaised = 0;
    this.lastSecondary = -99; this.lossCarry = 0;
    this.history = []; this.last = null; this.prevLast = null;
    this.milestones = {}; this.buildLog = []; this.mods = []; this.bonus = {tam:1, dev:1};
    this.partyCooldown = 0; this.awards = 0; this.lastEvents = {};
    this.peak = {mrr:0, headcount:1, customers:3};
    this.targets = []; this.targetsPeriod = -1; this.final = null;
  }
  get I(){ return IND[this.ind]; }
  get staffTotal(){ return ROLE_KEYS.reduce((s, k) => s + this.staff[k], 0); }
  get execCount(){ return Object.keys(this.execs).length; }
  get headcount(){ return this.staffTotal + this.execCount; }
  get seats(){ return OFFICES[this.office].seats; }
  get mrr(){ return this.customers * this.price * this.effects().arpu; }
  has(id){ return this.done.has(id); }
  log(t, key){ this.buildLog.push({m:this.month, t, key:!!key}); }

  effects(){
    const I = this.I;
    const e = {conv:1, churn:1, churnAdd:0, viral:1, arpu:1, tam:this.bonus.tam, unitCost:1, fee:I.fee,
      mktEff:1, salesMult:1, devMult:this.bonus.dev, debtGen:1, priceTol:1, partner:false, security:false, morale:0, attr:1};
    for (const id of this.done){ const p = PROJ[id]; if (p && p.apply) p.apply(e); }
    if (this.execs.cto){ e.devMult *= 1.3; e.debtGen *= 0.7; }
    if (this.execs.vps) e.salesMult *= 1.3;
    for (const m of this.mods){
      if (m.until < this.month) continue;
      if (m.key === 'churnAdd' || m.key === 'morale') e[m.key] += m.v; else e[m.key] *= m.v;
    }
    return e;
  }
  payroll(){
    let p = 0; for (const k of ROLE_KEYS) p += ROLES[k].salary * this.staff[k];
    p *= this.salaryLevel; for (const k in this.execs) p += EXECS[k].salary; return p;
  }
  overload(){ return Math.max(0, this.headcount - 10 - this.staff.ops * 12 - (this.execs.coo ? 40 : 0)); }
  productivity(){
    const base = 0.55 + this.morale / 100 * 0.6;
    const crowd = this.headcount > this.seats ? 0.7 : 1;
    return base * crowd / (1 + this.overload() * 0.012);
  }
  busy(){ return (this.raising || this.ipoPrep) ? 0.88 : 1; }
  devPoints(e){
    e = e || this.effects();
    return this.staff.dev * this.ramp.dev * 10 * this.productivity() * e.devMult * [0.85, 1, 1.3][this.crunch] * (1 - this.debt / 250) * this.busy();
  }
  mktCapacity(){ return (5e6 + this.staff.mkt * this.ramp.mkt * 2.5e7 * this.productivity()) * (this.execs.cmo ? 1.6 : 1); }
  spend(ch, e){ if (ch === 'partner' && !(e || this.effects()).partner) return 0; return this.budgets[ch]; }
  totalSpend(e){ e = e || this.effects(); return CHANNELS.reduce((s, ch) => s + this.spend(ch.id, e), 0); }
  debtTotal(){ return this.loans.policy + this.loans.bank + this.loans.venture; }
  treasuryTotal(){ return Object.values(this.treasury).reduce((a, b) => a + b, 0); }
  hireCapacity(){ return Math.max(0, 2 + this.staff.ops * 2 + Math.floor(this.brand / 15) + (this.execs.coo ? 5 : 0) + (this.roundIdx >= 2 ? 3 : 0) - this.hiredThisMonth); }
  runway(){
    const net = this.last ? this.last.net : -(this.payroll() * 1.1 + OFFICES[this.office].rent + 3e6);
    if (net >= 0) return Infinity;
    return Math.max(0, this.cash + this.treasuryTotal()) / -net;
  }
  growth3(){
    const h = this.history; if (h.length < 2) return 0;
    const n = h.length, k = Math.min(3, n - 1);
    return Math.pow(Math.max(1e6, h[n - 1].mrr) / Math.max(1e6, h[n - 1 - k].mrr), 1 / k) - 1;
  }
  valMultiple(){
    const g = this.growth3(), gf = clamp(1 + g * 8, 0.5, 2.6), qf = 0.75 + this.quality / 250 + this.brand / 400;
    const L = this.last, margin = L && L.revenue > 0 ? L.ebitda / L.revenue : -1;
    const pf = margin > 0.1 ? 1.2 : margin > 0 ? 1.08 : 1, cl = WORLD(this.month).climate;
    return {total:this.I.multiple * gf * qf * pf * cl, base:this.I.multiple, gf, qf, pf, cl};
  }
  valuation(){
    const base = 2e8 + this.staff.dev * 4e7 + this.quality * 1e7;
    return Math.max(base, this.mrr * 12 * this.valMultiple().total + base + this.cash + this.treasuryTotal() - this.debtTotal());
  }
  /* ----- cap table ----- */
  totalShares(){ return this.holders.reduce((s, h) => s + h.shares, 0); }
  holder(id){ return this.holders.find(h => h.id === id); }
  founderPct(){ return this.holder('founder').shares / this.totalShares(); }
  poolPct(){ return this.holder('pool').shares / this.totalShares(); }
  topUpPool(target){
    if (!target) return; const pool = this.holder('pool'), total = this.totalShares();
    const need = (target * total - pool.shares) / (1 - target);
    if (need > 0) pool.shares += need;
  }
  issue(name, roundName, pre, amount, pref, board){
    const price = pre / this.totalShares();
    this.holders.push({id:'h' + (++HID), name, round:roundName, type:'investor', shares:amount / price, invested:amount, pref, board});
    this.cash += amount; this.totalRaised += amount;
  }
  grantEquity(name, type, pctOfCompany){
    const total = this.totalShares(), need = total * pctOfCompany / 100, pool = this.holder('pool');
    const fromPool = Math.min(pool.shares, need); pool.shares -= fromPool;
    const extra = need - fromPool;
    const shares = fromPool + (extra > 0 ? extra * total / (total - extra) : 0);
    let h = this.holders.find(x => x.name === name && x.type === type);
    if (!h){ h = {id:'h' + (++HID), name, type, shares:0}; this.holders.push(h); }
    h.shares += shares;
  }
  waterfall(price){
    let conv = this.holders.filter(h => h.type !== 'pool'); const prefTakers = [];
    for (let loop = 0; loop < 20; loop++){
      const prefSum = prefTakers.reduce((s, h) => s + h.invested * h.pref, 0);
      const rest = Math.max(0, price - prefSum), sh = conv.reduce((s, h) => s + h.shares, 0);
      const t = conv.find(h => h.type === 'investor' && h.invested * h.pref > rest * h.shares / sh);
      if (!t) break; prefTakers.push(t); conv = conv.filter(h => h !== t);
    }
    const out = {}; let rem = price;
    for (const h of prefTakers){ const p = Math.min(rem, h.invested * h.pref); out[h.id] = p; rem -= p; }
    const sh = conv.reduce((s, h) => s + h.shares, 0);
    for (const h of conv) out[h.id] = rem * h.shares / sh;
    return out;
  }

  /* ----- 월 마감 ----- */
  simulateMonth(){
    const I = this.I, m = this.month, W = WORLD(m), r = rngFor('sim', m), notes = [];
    const nz = () => clamp(1 + 0.12 * gauss(r), 0.6, 1.4);
    let arrived = 0;
    for (const k of ROLE_KEYS){
      const p = this.pipeline[k]; if (!p) continue;
      const n = this.staff[k]; this.ramp[k] = (this.ramp[k] * n + 0.3 * p) / (n + p);
      this.staff[k] += p; this.pipeline[k] = 0; arrived += p;
    }
    if (arrived) notes.push({icon:'🧑‍💼', text:`신규 입사 ${arrived}명`, tone:'good'});
    this.hiredThisMonth = 0;
    const e = this.effects(), prod = this.productivity();

    // 개발
    const dev = this.devPoints(e), maint = dev * this.maintPct / 100; let road = dev - maint;
    let qGain = maint / (maint + 40) * 6 * (1 - this.quality / 105), projDone = null;
    if (this.activeProj){
      const p = PROJ[this.activeProj];
      this.projProgress[p.id] = (this.projProgress[p.id] || 0) + road;
      if (this.projProgress[p.id] >= p.cost){
        this.done.add(p.id); projDone = p; this.activeProj = null;
        if (p.onDone) p.onDone(this);
        this.log(`${p.name} 완료`, p.key);
      }
    } else { qGain += road / (road + 60) * 3 * (1 - this.quality / 105); road *= 0.3; }
    this.quality = clamp(this.quality + qGain - 0.7 - this.debt * 0.025, 0, 100);
    this.debt = clamp(this.debt + road * 0.05 * e.debtGen * [0.8, 1, 1.6][this.crunch] - maint * 0.12 + 0.3, 0, 100);

    // 수요
    const tam = I.tam * e.tam, sat = Math.max(0, 1 - this.customers / tam);
    const priceF = clamp(Math.pow(I.market * e.priceTol / this.price, I.elasticity), 0.12, 2.5);
    const qualF = 0.35 + this.quality / 100 * 1.1, brandF = 0.85 + this.brand / 100 * 0.5;
    const conv = qualF * priceF * brandF * W.econ * e.conv * sat;
    const cap = this.mktCapacity(), spendTot = this.totalSpend(e);
    const mEff = (spendTot <= cap ? 1 : Math.sqrt(cap / spendTot)) * e.mktEff;
    const chan = {};
    for (const ch of ['search', 'social', 'partner']){
      const B = this.spend(ch, e);
      chan[ch] = B > 0 ? B / (I.cac[ch] * (1 + B / (I.capB[ch] * e.tam))) * mEff * conv * nz() : 0;
    }
    this.contentStock = this.contentStock * 0.97 + this.budgets.content / 1e7 * mEff;
    chan.content = this.contentStock * I.contentYield * conv * nz();
    chan.pr = this.budgets.pr > 0 ? this.budgets.pr / (I.cac.social * 4) * mEff * conv * nz() : 0;
    // 창업자 직접 영업: 초기엔 CEO가 발로 뛰지만, 조직이 커질수록 시간이 줄어든다
    const founderHustle = I.salesRate * 0.9 * Math.max(0, 1 - this.headcount / 25);
    chan.sales = (this.staff.sales * this.ramp.sales * I.salesRate * prod * e.salesMult + founderHustle) * this.busy() * Math.sqrt(qualF * priceF) * sat * W.econ * nz();
    chan.organic = I.organic * (0.3 + this.brand / 25) * conv * nz();
    chan.viral = this.customers * I.viral * e.viral * (this.quality / 60) * sat * nz();
    let newC = 0; for (const k in chan){ chan[k] = Math.max(0, chan[k]); newC += chan[k]; }
    newC = Math.round(newC);
    this.brand = clamp(this.brand + this.budgets.pr / I.prCost * mEff * (1 - this.brand / 110)
      + this.staff.mkt * this.ramp.mkt * 0.25 * prod * (1 - this.brand / 110) + (this.quality > 70 ? 0.3 : 0) - this.brand * 0.025, 0, 100);

    // 이탈
    const needCS = this.customers / I.csCap;
    const gap = needCS > 0.3 ? Math.max(0, needCS - this.staff.cs * prod) / Math.max(1, needCS) : 0;
    const over = Math.max(0, this.price / (I.market * e.priceTol) - 1);
    let churn = I.churn * e.churn * (1.35 - this.quality / 100 * 0.7) + gap * 0.05 + over * 0.06 + this.debt / 100 * 0.012 + e.churnAdd + (W.econ < 0.95 ? 0.003 : 0);
    churn = clamp(churn, 0.004, 0.5);
    const lost = Math.round(this.customers * churn);
    if (gap > 0.25) notes.push({icon:'🎧', text:`고객지원 인력 부족 — 이탈률 +${(gap * 5).toFixed(1)}%p`, tone:'bad'});
    this.customers = Math.max(0, this.customers + newC - lost);

    // 손익
    const revenue = this.customers * this.price * e.arpu, fees = revenue * e.fee;
    const unit = I.unitCost * e.unitCost * (1 - Math.min(0.3, Math.log10(this.customers + 1) * 0.035));
    const cogs = this.customers * unit, gross = revenue - fees - cogs;
    const payroll = this.payroll() * 1.1, hc = this.headcount;
    const welfare = hc * [0, 3e5, 8e5][this.welfare], other = 3e6 + hc * 4e5, rent = OFFICES[this.office].rent;
    const ebitda = gross - payroll - welfare - other - rent - spendTot;
    const interest = LOANS.reduce((s, l) => s + this.loans[l.id] * l.rate / 12, 0);
    const pretax = ebitda - interest; let tax = 0;
    if (pretax > 0){ const use = Math.min(this.lossCarry, pretax); this.lossCarry -= use; tax = (pretax - use) * 0.2; }
    else this.lossCarry += -pretax;
    const net = pretax - tax;
    this.cash += net;

    // 자산 운용
    let trGain = 0;
    for (const a of ASSETS){
      const b = this.treasury[a.id]; if (b <= 0) continue;
      const g = b * (W.ret[a.id] + (this.execs.cfo && a.id !== 'crypto' ? 0.0008 : 0));
      this.treasury[a.id] = b + g; trGain += g;
    }

    // 사기 · 퇴사
    const prevMrr = this.history.length ? this.history[this.history.length - 1].mrr : 0;
    let target = 62 + (this.salaryLevel - 1) * 55 + [0, 6, 12][this.welfare] + (this.execs.coo ? 5 : 0) + [4, 0, -14][this.crunch] + e.morale;
    if (hc > this.seats){ target -= 18; notes.push({icon:'🪑', text:'사무실이 비좁습니다 — 사기·생산성 하락', tone:'bad'}); }
    if (this.cash < this.payroll() * 2){ target -= 15; notes.push({icon:'😰', text:'월급 지급 불안 — 사기 하락', tone:'bad'}); }
    if (prevMrr > 0 && revenue / prevMrr > 1.05) target += 5;
    this.morale = clamp(this.morale + (target - this.morale) * 0.25, 0, 100);
    for (const k of ROLE_KEYS) this.ramp[k] += (1 - this.ramp[k]) * 0.35;
    const rate = (0.008 + Math.max(0, 55 - this.morale) / 100 * 0.25) * e.attr;
    let quits = Math.floor(this.staffTotal * rate + r()); const quitRoles = [];
    while (quits > 0 && this.staffTotal > 1){
      let t = r() * this.staffTotal;
      for (const k of ROLE_KEYS){ if ((t -= this.staff[k]) < 0){ this.staff[k]--; quitRoles.push(k); break; } }
      quits--;
    }
    if (quitRoles.length) notes.push({icon:'🚪', text:`${quitRoles.length}명 퇴사 (${[...new Set(quitRoles)].map(k => ROLES[k].label).join(', ')})`, tone:quitRoles.length > 1 ? 'bad' : ''});

    this.mods = this.mods.filter(x => x.until > m);
    if (this.partyCooldown > 0) this.partyCooldown--;
    if (this.raiseCooldown > 0) this.raiseCooldown--;
    this.prevLast = this.last;
    this.last = {revenue, fees, cogs, gross, payroll, welfare, other, rent, mkt:spendTot, ebitda, interest, tax, net,
      newC, lost, churn, chan, mEff, cap, spendTot, dev, maint, road, gap, prod, trGain, conv, priceF, notes, projDone, quitRoles};
    this.history.push({month:m, mrr:revenue, customers:this.customers, cash:this.cash, ebitda, net, newC, lost});
    this.history[this.history.length - 1].val = this.valuation();
    this.peak.mrr = Math.max(this.peak.mrr, revenue);
    this.peak.headcount = Math.max(this.peak.headcount, this.headcount);
    this.peak.customers = Math.max(this.peak.customers, this.customers);
  }
  clampStats(){
    this.morale = clamp(this.morale, 0, 100); this.brand = clamp(this.brand, 0, 100);
    this.quality = clamp(this.quality, 0, 100); this.debt = clamp(this.debt, 0, 100);
    this.customers = Math.max(0, Math.round(this.customers));
  }
}

/* ----- 투자 · 엑싯 판정 ----- */
function roundChecks(c){
  const R = ROUNDS[c.roundIdx]; if (!R) return [];
  return [
    [`월 매출 ${won(R.mrr)} 이상`, c.mrr >= R.mrr, true],
    [`최근 3개월 월평균 성장률 ${pct(R.growth, 0)} 이상 (권장)`, c.growth3() >= R.growth, false],
    ['직전 라운드 후 4개월 경과', c.month - c.lastRoundMonth >= 4, true],
    ['재도전 대기 기간 아님', c.raiseCooldown <= 0, true],
  ];
}
function canRaise(c){ return !!ROUNDS[c.roundIdx] && !c.raising && !c.ipoPrep && roundChecks(c).every(x => x[1] || !x[2]); }
function ipoChecks(c){
  return [
    ['시리즈 B 이상 투자 유치', c.roundIdx >= 3],
    ['월 매출 40억 이상 (ARR 480억)', c.mrr >= 4e9],
    ['흑자 또는 월 성장률 3% 이상', !!c.last && (c.last.ebitda > 0 || c.growth3() >= 0.03)],
    ['제품 품질 60 이상', c.quality >= 60],
    ['CFO 재직', !!c.execs.cfo],
  ];
}
function makeOffers(c){
  const R = ROUNDS[c.roundIdx], r = rngFor('offers', c.month, c.roundIdx), W = WORLD(c.month);
  const g = c.growth3();
  let val = Math.max(c.valuation(), R.floor) * c.trust * (c.execs.cfo ? 1.15 : 1);
  if (g < R.growth) val *= 0.8;
  let n = 1 + (g >= R.growth ? 1 : 0) + (c.quality > 55 ? 1 : 0) + (W.climate > 1.1 ? 1 : 0) - (W.climate < 0.8 ? 1 : 0) - (c.trust < 1 ? 1 : 0);
  n = clamp(n, 0, 3); if (c.mrr < R.mrr) n = 0;
  const types = ['clean', 'lead', 'structured'].sort(() => r() - 0.5);
  const names = VCS.slice().sort(() => r() - 0.5);
  const offers = [];
  for (let i = 0; i < n; i++){
    const t = types[i];
    const rng = {clean:[0.85, 1.0], lead:[0.95, 1.12], structured:[1.15, 1.35]}[t];
    const pre = Math.round(val * (rng[0] + (rng[1] - rng[0]) * r()) / 1e7) * 1e7;
    const amount = Math.round(pre * (R.raise[0] + (R.raise[1] - R.raise[0]) * r()) / 1e7) * 1e7;
    offers.push({vc:names[i], type:t, pre, amount, pref:t === 'structured' ? (r() < 0.5 ? 1.5 : 2) : 1, board:t !== 'clean', negotiated:false});
  }
  return offers;
}
function acceptOffer(c, o){
  const R = ROUNDS[c.roundIdx];
  c.topUpPool(R.pool);
  c.issue(`${o.vc}`, R.name, o.pre, o.amount, o.pref, o.board);
  c.rounds.push({name:R.name, month:c.month, pre:o.pre, amount:o.amount, vc:o.vc, pref:o.pref});
  c.log(`${R.name} ${won(o.amount)}@${won(o.pre)}`, true);
  c.roundIdx++; c.lastRoundMonth = c.month; c.trust = 1; c.morale = Math.min(100, c.morale + 8);
}
function genTargets(c){
  const period = Math.floor((c.month - 1) / 6);
  if (c.targetsPeriod === period) return;
  c.targetsPeriod = period; c.targets = [];
  if (c.roundIdx < 1) return;
  const r = rngFor('targets', period);
  for (let i = 0; i < 2; i++){
    const kind = r() < 0.5 ? 'tech' : 'cust';
    const cust = Math.round(Math.max(60, c.customers) * (kind === 'cust' ? 0.12 + 0.25 * r() : 0.03 + 0.06 * r()));
    const devs = 1 + Math.floor(r() * Math.max(2, c.staff.dev * (kind === 'tech' ? 0.4 : 0.15)));
    const price = (cust * c.price * 12 * 1.4 + devs * 1.5e8) * (0.8 + 0.6 * r());
    c.targets.push({name:rpick(r, TARGET_NAMES), kind, cust, devs, price:Math.round(price / 1e6) * 1e6, bought:false});
  }
}
