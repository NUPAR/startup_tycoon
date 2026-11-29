'use strict';
/* =====================================================================
   AUDIO — WebAudio 합성음 (외부 파일 없음)
   ===================================================================== */
const midi = m => 440 * Math.pow(2, (m - 69) / 12);
const AudioFX = {
  ctx:null, sfxOn:true, musicOn:true, step:0, next:0,
  init(){
    if (this.ctx){ if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      const c = this.ctx = new AC();
      this.master = c.createGain(); this.master.gain.value = 0.5; this.master.connect(c.destination);
      this.sfxG = c.createGain(); this.sfxG.connect(this.master);
      this.musG = c.createGain(); this.musG.gain.value = this.musicOn ? 0.32 : 0; this.musG.connect(this.master);
      const len = Math.floor(c.sampleRate * 0.25), buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.noise = buf; this.next = c.currentTime + 0.1;
      setInterval(() => this.schedule(), 40);
    } catch (e){ this.ctx = null; }
  },
  toneAt(t, f, d, type, v, f2, dest){
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type || 'square'; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v || 0.1, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(dest || this.sfxG); o.start(t); o.stop(t + d + 0.05);
  },
  tone(f, d, type, v, f2, delay){ if (this.ctx) this.toneAt(this.ctx.currentTime + (delay || 0), f, d, type, v, f2); },
  noiseAt(t, d, v, freq, dest){
    const c = this.ctx, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; fl.type = 'highpass'; fl.frequency.value = freq || 6000;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(fl); fl.connect(g); g.connect(dest || this.sfxG); s.start(t); s.stop(t + d + 0.02);
  },
  schedule(){
    const c = this.ctx; if (!c) return;
    const party = S.partyT > 0, sd = 60 / (party ? 136 : 100) / 4;
    if (this.next < c.currentTime - 0.5) this.next = c.currentTime + 0.05;
    while (this.next < c.currentTime + 0.2){
      if (this.musicOn) this.playStep(this.step, this.next, party);
      this.next += sd; this.step++;
    }
  },
  playStep(step, t, party){
    const CH = [[57,60,64],[53,57,60],[48,52,55],[55,59,62]];
    const ch = CH[Math.floor(step / 16) % 4], s = step % 16, M = this.musG;
    if (s % 4 === 0) this.toneAt(t, midi(ch[0] - 24), 0.24, 'triangle', 0.18, null, M);
    if (s % 2 === 0){ const seq = [0,1,2,1,0,2,1,2]; this.toneAt(t, midi(ch[seq[(s / 2) % 8]] + 12), 0.09, 'square', 0.022, null, M); }
    if (s % 4 === 2) this.noiseAt(t, 0.04, 0.04, 7000, M);
    if (s === 0 || s === 8 || (party && s % 4 === 0)) this.toneAt(t, 150, 0.14, 'sine', 0.26, 40, M);
    if (party && (s === 4 || s === 12)) this.noiseAt(t, 0.1, 0.1, 1500, M);
  },
  play(n){
    if (!this.ctx || !this.sfxOn) return;
    const T = (...a) => this.tone(...a);
    switch (n){
      case 'click':  T(660, .05, 'square', .035); break;
      case 'coin':   T(988, .08, 'square', .05); T(1319, .2, 'square', .05, null, .08); break;
      case 'hire':   [523,659,784,1047].forEach((f,i) => T(f, .09, 'square', .045, null, i * .07)); break;
      case 'fire':   T(440, .25, 'sawtooth', .045, 180); break;
      case 'bad':    T(220, .35, 'sawtooth', .06, 90); T(110, .4, 'square', .035, 60, .05); break;
      case 'good':   [523,784,1047].forEach((f,i) => T(f, .14, 'triangle', .1, null, i * .09)); break;
      case 'notice': T(587, .12, 'triangle', .1); T(880, .2, 'triangle', .1, null, .12); break;
      case 'alarm':  for (let i = 0; i < 6; i++) T(i % 2 ? 660 : 880, .14, 'square', .045, null, i * .15); break;
      case 'month':  T(440, .08, 'triangle', .07); T(660, .12, 'triangle', .07, null, .07); break;
      case 'error':  T(160, .15, 'square', .05); break;
      case 'party':  T(300, .5, 'sawtooth', .045, 1200); [784,988,1175,1568].forEach((f,i) => T(f, .1, 'square', .035, null, .3 + i * .07)); break;
      case 'ach':    [784,988,1175,1568,1976].forEach((f,i) => T(f, .12, 'square', .045, null, i * .06)); break;
      case 'move':   [392,523,659,784,1047].forEach((f,i) => T(f, .15, 'triangle', .1, null, i * .1)); break;
      case 'win':    [523,659,784,1047,784,1047,1319].forEach((f,i) => T(f, .22, 'square', .055, null, i * .14)); break;
      case 'lose':   [392,349,330,262,196].forEach((f,i) => T(f, .35, 'triangle', .12, null, i * .25)); break;
    }
  },
  setMusic(on){ this.musicOn = on; if (this.musG) this.musG.gain.value = on ? 0.32 : 0; },
};
function sfx(n){ AudioFX.play(n); }
