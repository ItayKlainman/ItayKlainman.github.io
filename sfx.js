/* Sound effects, all made in code: nothing to download.
   sfx('candy', { x }) plays a sound; x (a screen position) pans it left or right.
   Browsers only allow sound after the first tap or key, so it wakes up then. */
(() => {
  let ctx = null, out = null, NOISE = null, on = true, last = 0, streak = 0, streakT = 0;
  try { on = localStorage.sound !== 'off'; } catch {}
  const gap = { pixel: 28, scribble: 45, blip: 50, boing: 70, pop: 30, candy: 45, tick: 40, click: 40, land: 90, dab: 40, smack: 60, nope: 150, honk: 120 }, at = {};

  const wake = () => {
    if (ctx) { if (ctx.state !== 'running') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC();
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; comp.connect(ctx.destination);
    out = ctx.createGain(); out.gain.value = 0.55; out.connect(comp);
    NOISE = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = NOISE.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, 22050); s.connect(ctx.destination); s.start(0); // unlocks iPhone audio
  };
  for (const t of ['pointerdown', 'touchend', 'keydown']) addEventListener(t, wake, { capture: true, passive: true });

  /* building blocks */
  const now = () => ctx.currentTime;
  const panOf = (x) => (x == null ? 0 : Math.max(-0.7, Math.min(0.7, (x / innerWidth) * 1.4 - 0.7)));
  const send = (node, pan) => { if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; node.connect(p).connect(out); } else node.connect(out); };
  const env = (g, t, v, a, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + d); };
  function tone({ f = 440, to, type = 'sine', d = 0.15, v = 0.3, a = 0.004, wait = 0, pan = 0, lp }) {
    const t = now() + wait, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
    env(g, t, v, a, d); let n = o.connect(g); if (lp) { const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = lp; n = n.connect(fl); } send(n, pan); o.start(t); o.stop(t + d + 0.03); return o;
  }
  function hiss({ d = 0.1, v = 0.3, f = 2000, to, q = 1, type = 'bandpass', a = 0.002, wait = 0, pan = 0 }) {
    const t = now() + wait, s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = NOISE; s.loop = true; fl.type = type; fl.Q.value = q;
    fl.frequency.setValueAtTime(f, t); if (to) fl.frequency.exponentialRampToValueAtTime(to, t + d); env(g, t, v, a, d); send(s.connect(fl).connect(g), pan); s.start(t, Math.random() * 0.5); s.stop(t + d + 0.03);
  }
  function wobble({ f = 180, d = 0.32, v = 0.2, rate = 24, pan = 0, wait = 0 }) { // a spring
    const t = now() + wait, o = ctx.createOscillator(), l = ctx.createOscillator(), lg = ctx.createGain(), g = ctx.createGain(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.5, t + d);
    l.frequency.value = rate; lg.gain.setValueAtTime(f * 0.35, t); lg.gain.exponentialRampToValueAtTime(1, t + d); l.connect(lg).connect(o.frequency); env(g, t, v, 0.005, d); send(o.connect(g), pan); o.start(t); l.start(t); o.stop(t + d + 0.03); l.stop(t + d + 0.03);
  }
  const note = (n, base = 523.25) => base * 2 ** (n / 12); // semitones above C5
  const PENT = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28];
  const vary = (k = 0.06) => 1 + (Math.random() * 2 - 1) * k;
  const arp = (notes, { step = 0.07, type = 'triangle', v = 0.16, d = 0.16, base, last = 0.35, pan = 0, wait = 0 } = {}) => notes.forEach((n, i) => { const f = note(n, base); tone({ f, type, v, d: i === notes.length - 1 ? last : d, wait: wait + i * step, pan }); tone({ f: f * 2, v: v * 0.25, d: d * 0.8, wait: wait + i * step, pan }); });
  const sparkle = (n = 5, { from = 0, span = 0.4, v = 0.05, pan = 0 } = {}) => { for (let i = 0; i < n; i++) tone({ f: note(PENT[6 + ((Math.random() * 7) | 0)]) * 2, v, d: 0.12, wait: from + Math.random() * span, pan }); };

  /* the sounds */
  const S = {
    click({ pan }) { tone({ f: 1100, to: 700, type: 'triangle', d: 0.05, v: 0.14, pan }); hiss({ f: 5000, d: 0.012, v: 0.05, pan }); },
    tick({ v = 0.5, pan }) { tone({ f: 900 + v * 1400, type: 'triangle', d: 0.03, v: 0.1, pan }); },
    candy({ pan, soft }) { const t = performance.now(); streak = t - streakT < 1100 ? Math.min(streak + 1, PENT.length - 3) : 0; streakT = t; const f = note(PENT[streak] + 12), v = soft ? 0.1 : 0.2;
      tone({ f, type: 'triangle', d: 0.08, v, pan }); tone({ f: f * 1.5, type: 'triangle', d: 0.2, v, wait: 0.055, pan }); tone({ f: f * 3, d: 0.18, v: v * 0.25, wait: 0.06, pan }); },
    reward({ n = 2 }) { arp(PENT.slice(3, 3 + Math.min(6, n + 2)), { step: 0.065 }); sparkle(4, { from: 0.15 }); },
    fanfare() { arp([0, 4, 7, 12], { step: 0.1, d: 0.14, last: 0.6, v: 0.18 }); [0, 4, 7].forEach((n) => tone({ f: note(n + 12), type: 'square', v: 0.035, d: 0.7, wait: 0.4, lp: 2400 })); sparkle(9, { from: 0.35, span: 0.7 }); },
    magic() { for (let i = 0; i < 10; i++) tone({ f: note(PENT[i] + 5), type: 'sine', v: 0.07, d: 0.25, wait: i * 0.035 }); hiss({ f: 3000, to: 9000, q: 0.7, d: 0.5, v: 0.06 }); },
    pop({ size = 0.5, pitch = 1, pan }) { const p = pitch * vary(); tone({ f: (420 + 700 * (1 - size)) * p, to: 110 * p, d: 0.07 + size * 0.08, v: 0.22, pan }); hiss({ type: 'highpass', f: 2500, d: 0.03, v: 0.05 + 0.1 * size, pan }); },
    smack({ power = 0.7, pan }) { const k = vary(0.12); tone({ f: 170 * k, to: 48, d: 0.2, v: 0.55 * (0.6 + power * 0.4), pan }); hiss({ type: 'lowpass', f: 1100, to: 180, d: 0.13, v: 0.5, pan });
      hiss({ f: 3600 * k, q: 1.8, d: 0.09, v: 0.22, wait: 0.012, pan }); hiss({ f: 2400, q: 3, d: 0.05, v: 0.1, wait: 0.05, pan }); },
    crash({ pan }) { tone({ f: 130, to: 32, d: 0.5, v: 0.65, pan }); hiss({ type: 'lowpass', f: 2600, to: 120, d: 0.6, v: 0.55, pan });
      for (let i = 0; i < 9; i++) hiss({ f: 1800 + Math.random() * 4000, q: 2.5, d: 0.05, v: 0.14, wait: 0.02 + Math.random() * 0.3, pan: pan + (Math.random() - 0.5) * 0.6 });
      arp([0, 4, 7, 12, 16], { step: 0.06, v: 0.12, wait: 0.25, base: note(12) }); sparkle(10, { from: 0.3, span: 0.8, v: 0.06 }); },
    assemble() { for (let i = 0; i < 8; i++) tone({ f: 300 + i * 70, type: 'triangle', d: 0.05, v: 0.05, wait: i * 0.09 }); },
    jump({ pan }) { tone({ f: 280, to: 640, type: 'square', d: 0.13, v: 0.05, lp: 2600, pan }); tone({ f: 280, to: 640, type: 'triangle', d: 0.13, v: 0.12, pan }); },
    land({ pan }) { tone({ f: 150, to: 70, d: 0.08, v: 0.25, pan }); hiss({ type: 'lowpass', f: 600, d: 0.05, v: 0.16, pan }); },
    boing({ f = 170, pan }) { wobble({ f: f * vary(), pan }); },
    grab({ pan }) { tone({ f: 420, to: 820, d: 0.07, v: 0.14, pan }); },
    drop({ pan }) { tone({ f: 640, to: 260, d: 0.09, v: 0.13, pan }); hiss({ type: 'lowpass', f: 500, d: 0.05, v: 0.14, wait: 0.05, pan }); },
    whoosh({ pan }) { hiss({ f: 400, to: 2600, q: 1.4, d: 0.16, v: 0.2, a: 0.04, pan }); },
    swap({ pan }) { hiss({ f: 700, to: 2200, q: 2, d: 0.11, v: 0.14, a: 0.02, pan }); tone({ f: 500, to: 760, type: 'triangle', d: 0.08, v: 0.06, pan }); },
    select({ pan }) { tone({ f: 660, type: 'triangle', d: 0.06, v: 0.12, pan }); tone({ f: 990, d: 0.08, v: 0.06, wait: 0.03, pan }); },
    nope({ pan }) { tone({ f: 230, type: 'square', d: 0.08, v: 0.06, lp: 1400, pan }); tone({ f: 170, type: 'square', d: 0.14, v: 0.06, lp: 1400, wait: 0.09, pan }); },
    match({ chain = 1, n = 3, pan }) { S.pop({ size: 0.4, pan }); const s = PENT[Math.min(PENT.length - 1, (chain - 1) * 2 + Math.max(0, n - 3))], f = note(s + 7);
      tone({ f, type: 'triangle', d: 0.22, v: 0.16, wait: 0.02, pan }); tone({ f: f * 2, d: 0.2, v: 0.05, wait: 0.03, pan }); if (chain > 1) sparkle(chain + 1, { span: 0.25, pan }); },
    popper({ pan }) { hiss({ type: 'highpass', f: 900, to: 7000, d: 0.28, v: 0.2, pan }); tone({ f: 200, to: 60, d: 0.15, v: 0.4, pan }); arp([7, 12, 16, 19], { step: 0.05, v: 0.1, pan }); },
    win() { arp([0, 4, 7, 12], { step: 0.09, last: 0.5 }); sparkle(6, { from: 0.3, span: 0.5 }); },
    yum({ pan }) { arp([4, 7, 12], { step: 0.07, v: 0.14, last: 0.3, pan }); sparkle(3, { from: 0.15, pan }); },
    lose() { [7, 6, 5].forEach((n, i) => tone({ f: note(n - 12), type: 'triangle', d: 0.22, v: 0.15, wait: i * 0.25 })); wobble({ f: note(4 - 12), d: 0.7, v: 0.14, rate: 7, wait: 0.75 }); },
    coin({ pan }) { tone({ f: 988, type: 'square', d: 0.07, v: 0.07, lp: 4000, pan }); tone({ f: 1319, type: 'square', d: 0.3, v: 0.07, lp: 4000, wait: 0.07, pan }); tone({ f: 2638, d: 0.25, v: 0.04, wait: 0.07, pan }); },
    levelup() { arp([0, 4, 7, 12, 16, 19], { step: 0.055, type: 'square', v: 0.06, last: 0.4 }); arp([0, 4, 7, 12, 16, 19], { step: 0.055, v: 0.1, last: 0.4 }); sparkle(8, { from: 0.3 }); },
    honk({ pan, short }) { for (const [w, f] of [[0, 349], [short ? -1 : 0.16, 349]]) if (w >= 0) { tone({ f, type: 'square', d: 0.11, v: 0.05, lp: 1600, wait: w, pan }); tone({ f: f * 1.26, type: 'square', d: 0.11, v: 0.04, lp: 1600, wait: w, pan }); } },
    busgo({ pan }) { tone({ f: 90, to: 200, type: 'sawtooth', d: 0.35, v: 0.06, lp: 700, pan }); S.coin({ pan }); },
    pixel({ i = 0, pan }) { tone({ f: note(PENT[i % 8] + 12), d: 0.035, v: 0.06, pan }); },
    scribble({ pan }) { hiss({ f: 2200 + Math.random() * 2400, q: 4, d: 0.05, v: 0.09, a: 0.01, pan }); },
    dab({ pan }) { hiss({ f: 1600 + Math.random() * 800, q: 3, d: 0.04, v: 0.1, pan }); tone({ f: 700 * vary(0.15), d: 0.03, v: 0.04, pan }); },
    rub() { hiss({ type: 'lowpass', f: 1400, to: 500, d: 0.3, v: 0.18, a: 0.05 }); },
    blip() { tone({ f: 620 + Math.random() * 260, type: 'triangle', d: 0.03, v: 0.05 }); },
    hoot() { for (const w of [0, 0.32]) tone({ f: 420, to: 370, d: 0.24, v: 0.16, a: 0.05, wait: w }); },
    woof({ pan }) { tone({ f: 300, to: 170, type: 'sawtooth', d: 0.11, v: 0.09, lp: 900, pan }); hiss({ f: 700, q: 3, d: 0.08, v: 0.15, pan }); },
    meow({ pan }) { const t = now(), o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(560, t); o.frequency.linearRampToValueAtTime(920, t + 0.13); o.frequency.linearRampToValueAtTime(520, t + 0.42); env(g, t, 0.13, 0.04, 0.45); send(o.connect(g), pan); o.start(t); o.stop(t + 0.5); },
    vroom({ pan }) { tone({ f: 70, to: 230, type: 'sawtooth', d: 0.55, v: 0.08, lp: 900, a: 0.05, pan }); hiss({ type: 'lowpass', f: 500, d: 0.5, v: 0.12, a: 0.05, pan }); },
    door() { tone({ f: 75, to: 120, type: 'sawtooth', d: 0.45, v: 0.07, lp: 900, a: 0.05 }); hiss({ type: 'lowpass', f: 400, d: 0.2, v: 0.2, wait: 0.42 }); },
    start() { arp([0, 7, 12], { step: 0.06, type: 'square', v: 0.05, last: 0.2 }); arp([0, 7, 12], { step: 0.06, v: 0.1, last: 0.2 }); },
    stop() { arp([12, 7, 0], { step: 0.06, v: 0.09, last: 0.15 }); },
    padin() { hiss({ f: 500, to: 3000, q: 1, d: 0.25, v: 0.12, a: 0.06 }); tone({ f: note(7), type: 'triangle', d: 0.12, v: 0.1, wait: 0.12 }); tone({ f: note(12), type: 'triangle', d: 0.2, v: 0.1, wait: 0.22 }); },
    on() { arp([0, 7], { step: 0.08, v: 0.12, last: 0.2 }); },
  };

  const sfx = (name, o = {}) => {
    if (!on || !ctx || ctx.state !== 'running' || !S[name]) return;
    const t = performance.now(); if (t - (at[name] || 0) < (gap[name] || 0)) return; at[name] = last = t;
    try { S[name]({ ...o, pan: o.pan ?? panOf(o.x) }); } catch {}
  };
  sfx.recent = (ms = 60) => performance.now() - last < ms;
  sfx.toggle = () => { on = !on; try { localStorage.sound = on ? 'on' : 'off'; } catch {} if (on) { wake(); setTimeout(() => sfx('on'), 30); } return on; };
  Object.defineProperty(sfx, 'on', { get: () => on });
  window.sfx = sfx;

  /* any button or link that has no sound of its own clicks */
  addEventListener('click', (e) => { const el = e.target.closest?.('button,a,summary,[role="button"]'); if (!el || el.closest('.pad,[data-quiet]') || sfx.recent(80)) return; sfx('click', { x: e.clientX }); });
})();
