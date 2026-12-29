'use strict';
/* The intro film, v5. Built in code, not a video file: every style is computed from the time t in Intro.frame(t),
   with no CSS animations and no state between frames, so it can be sought and checked frame by frame.
   What Lorei asked for after v1 to v4: not a slideshow, not messy, not robotic, not boring; engaging and visually intuitive.
   So this one shows instead of tells. Each feature is one physical action with a visible result:
   snap a meal and its calories pop out of the food, say a dish and it becomes a logged chip, the chips fly into the day's
   ring and the number drops, food cards get stamped HALF / SKIP / GO and are tossed away, a lab sheet is scanned and the
   foods to go easy on drop out of it. One short chant of headlines ("Snap it. Say it. Track it. Check it."), a new colour
   world per feature, everything cut to the 120 BPM bed. Things that share a place still never overlap in time
   (build/intro_overlap.cjs checks every frame).
   Sound is one pre-mixed track (build/intro_mix.py lays the bed and the sounds on Intro.events()).
   Plays once (S.introSeen < Intro.V), then hands over to the tap-through tour. Bump Intro.V to show it again. */
const Intro = { V: 5, t: 0, on: false, raf: 0, hold: false };
(() => {
  const CL = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, TAU = Math.PI * 2;
  const D = 27; Intro.T = D;
  function bez(x1, y1, x2, y2) { return x => { if (x <= 0) return 0; if (x >= 1) return 1; let lo = 0, hi = 1, t = x; for (let i = 0; i < 22; i++) { t = (lo + hi) / 2; const xx = 3 * (1 - t) * (1 - t) * t * x1 + 3 * (1 - t) * t * t * x2 + t * t * t; if (xx < x) lo = t; else hi = t; } return 3 * (1 - t) * (1 - t) * t * y1 + 3 * (1 - t) * t * t * y2 + t * t * t; }; }
  function spring(z, w, dur) { const wd = w * Math.sqrt(1 - z * z); return x => { if (x <= 0) return 0; if (x >= 1) return 1; const t = x * dur; return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + (z * w / wd) * Math.sin(wd * t)); }; }
  const E = {
    OUT: bez(.16, 1, .3, 1), SOFT: bez(.6, 0, .1, 1), IN: x => x * x * x, SIO: x => -(Math.cos(Math.PI * x) - 1) / 2, BRAKE: bez(.10, .23, .10, .90),
    POP: spring(.46, 13, .9),       // lively: lands with a clear overshoot
    DROP: spring(.52, 10, 1.1),     // something with weight falling into place
    EASY: spring(.7, 9, 1),         // settles with only a hint of overshoot
    HERO: spring(.6, 10.5, 1.2),
  };
  const P = (t, t0, d) => CL((t - t0) / d);
  const W = 390, H = 844;
  const C = { ink: '#17141B', grey: '#6B6E79', or: '#F0601C', blue: '#3E7BE8', green: '#1F9D73', amber: '#C77700', red: '#D3382F', vio: '#7A5AE0' };
  // the timeline, in seconds, on the music's half-second beat
  const T = {
    h: [.5, 4.6, 8.35, 12.65, 18.75], hOut: [4.2, 8.05, 12.3, 18.3, 22.35],
    photo: .08, btn: 1, shut: 1.5, pin: [2, 2.2, 2.4], total: 2.9, hitp: [3.3, 3.5, 3.7], fold1: 4.05,
    w2: 4.45, mic: 4.75, bub: [5.4, 5.75, 6.5, 6.85], pick2: 7.3, chipB: 7.75,
    w3: 8.15, ring: 8.5, fly: [9.05, 9.8], macro: 11, out3: 12.3,
    w4: 12.2, card: [12.95, 15.6, 17.12], scan: 13.5, stamp: [14.5, 16, 17.6], toss: [15.45, 16.98, 18.12],
    w5: 18.55, paper: 18.95, beam: 19.5, high: 20.1, food: [20.6, 20.8, 21], note: 21.3, out5: 22.4,
    drop: 23, words: [23, 23.5, 24], lock: 24.45, tag2: 24.95, go: 25.5,
  };
  const HEAD = [['Snap', 'it.', C.or, 'Point. Shoot. Logged.'], ['Say', 'it.', C.blue, 'In any language.'], ['Track', 'it.', C.or, 'See what is left today.'], ['Check', 'it.', C.green, 'Before you eat it.'], ['Know your', 'labs.', C.vio, 'Your results shape your guide.']];
  const WORLD = [['#FFF1E6', 195, 420], ['#E9F0FF', 195, 440], ['#FFF4E3', 195, 724], ['#E8F6EE', 195, 440], ['#F1ECFF', 420, 430]];
  const PINS = [['Bangus', 180, 300, 372, 5], ['Sabaw', 150, 92, 476, -4], ['Kangkong', 37, 100, 296, -6]], SUMS = [180, 330, 367];
  const BUBS = [['sinigang', 100, 306, -6], ['bibimbap', 292, 330, 5], ['jollof rice', 96, 584, 5], ['ph\u1edf b\u00f2', 296, 566, -5]];
  const CHIPS = [['sinigang-na-bangus', 367, 106], ['bibimbap', 560, 284]], TRAY = 724, BUDGET = 1600;
  const MAC = [['Protein', .54, '#E4506A'], ['Carbs', .43, '#F0A63A'], ['Fat', .62, '#3E96E8']];
  const CARDS = [['chicharon', 'Chicharon', 'HALF', '30 g fits today', C.amber, '#FFF1D6'], ['milk-tea', 'Milk tea', 'SKIP', 'over your sugar limit', C.red, '#FCE4E1'], ['banana', 'Saging', 'GO', '1 piece fits today', C.green, '#DFF4EB']];
  const LABS = [['Uric acid', '7.4', .8, C.red], ['HbA1c', '5.4', .36, C.green], ['LDL', '98', .42, C.green]];
  const EASE = [['sardinas', 'Sardinas'], ['atay', 'Atay'], ['isaw', 'Isaw']], LEFT = [673, 513, 513, 408];
  const WORDS = ['Free.', 'Private.', 'Yours.'];

  /* ---------- sound events: the same times the motion uses ---------- */
  Intro.events = () => {
    const ev = [], e = (t, k, n) => ev.push({ t: +t.toFixed(3), ev: k, n: n || '' });
    e(0, 'hero_click'); T.h.forEach(t => { e(t + .05, 'word'); e(t + .3, 'word'); });
    e(T.photo + .4, 'land'); e(T.btn, 'pop_soft'); e(T.shut, 'shutter'); T.pin.forEach(t => e(t, 'pop')); T.hitp.forEach((t, i) => e(t, i < 2 ? 'tick' : 'tick_final')); e(T.fold1, 'morph', 'half'); e(T.fold1 + .4, 'tick');
    e(T.w2, 'sub', 'open'); e(T.mic, 'pop'); T.bub.forEach(t => e(t, 'pop')); e(T.bub[0] - .3, 'blink'); e(T.pick2, 'whoosh_soft'); e(T.chipB, 'tick');
    e(T.w3, 'morph', 'curve'); e(T.ring, 'word_deep'); e(T.fly[0], 'whoosh_air'); T.fly.forEach(t => e(t + .45, 'land')); [0, 1, 2].forEach(i => e(T.macro + i * .1, 'tick'));
    e(T.w4, 'morph', 'curve'); T.card.forEach(t => e(t + .1, 'pop_soft')); e(T.scan, 'load');
    e(T.stamp[0], 'stamp'); e(T.stamp[1], 'hero_click'); e(T.stamp[2], 'hero_click'); T.stamp.forEach(t => e(t + .1, 'word_deep')); T.toss.forEach(t => e(t - .15, 'sub', 'whip'));
    e(T.paper, 'fling'); e(T.beam, 'texture'); e(T.high, 'tick_final'); T.food.forEach(t => e(t + .35, 'pop')); e(T.note, 'texture');
    e(T.out5, 'sweep'); e(T.drop - .27, 'riser_to', 'drop'); e(T.drop, 'fill', 'brand'); e(T.drop, 'drop');
    T.words.forEach(t => e(t, 'word_deep')); e(T.lock, 'land'); [0, 1, 2, 3].forEach(i => e(T.lock + .22 + i * .05, 'word'));
    [0, 1, 2].forEach(i => e(T.tag2 + i * .1, 'word')); [0, 2].forEach(i => e(T.lock + .6 + i * .1, 'pop_soft')); e(T.go, 'open');
    return ev.sort((a, b) => a.t - b.t);
  };

  /* ---------- markup ---------- */
  const G = { bar: '<path d="M4 6v12M7.5 6v12M10 6v12M14 6v12M16.5 6v12M20 6v12"/>', mic: '<rect x="9" y="3.5" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', minus: '<path d="M6 12h12"/>', watch: '<rect x="7" y="6.5" width="10" height="11" rx="3"/><path d="M9.5 6.5l.6-3h3.8l.6 3M9.5 17.5l.6 3h3.8l.6-3"/>', play: '<path d="M8.5 5.5v13l10.5-6.5z" fill="currentColor" stroke="none"/>' };
  const gl = n => `<svg viewBox="0 0 24 24">${G[n] || (typeof GLY !== 'undefined' && GLY[n]) || ''}</svg>`;
  const MARK = c => `<svg viewBox="0 0 48 48" fill="none" stroke="${c}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"><path class="mk1" pathLength="1" stroke-dasharray="1" d="M38 14a17 17 0 1 0 4 10"/><path class="mk2" pathLength="1" stroke-dasharray="1" d="M17 24l6 6 18-19"/></svg>`;
  const tiles = list => list.map(([x, y, w, col, z, g]) => `<div class="gv-sh" data-z="${z}" style="left:${x - w / 2}px;top:${y - w / 2}px;width:${w}px;height:${w}px;border-radius:${(w * .27).toFixed(0)}px;color:${col === '#FBF4EA' ? '#F0601C' : '#fff'};background:linear-gradient(155deg,color-mix(in srgb,${col},#fff 30%),${col} 48%,color-mix(in srgb,${col},#000 16%));box-shadow:inset 0 1px .5px rgba(255,255,255,.6),inset 0 -3px 6px rgba(0,0,0,.12),0 ${9 * z}px ${14 * z}px rgba(20,18,22,.24)"><b></b>${gl(g)}</div>`).join('');
  const letters = (w, col) => [...w].map(c => `<i${col ? ` style="color:${col}"` : ''}>${c === ' ' ? '&nbsp;' : c}</i>`).join('');
  const html = () => `
<div class="gv-stage" id="gv-stage"><div class="gv-cam" id="gv-cam">
 <div class="gv-bg"></div>
 ${WORLD.map((w, i) => `<div class="kv-w" id="gv-wd-${i}" style="background:${w[0]}"></div>`).join('')}
 ${HEAD.map((h, i) => `<div class="kv-h${i === 4 ? ' kv-h5' : ''}" id="gv-hd${i}">${letters(h[0] + ' ')}${letters(h[1], h[2])}</div><div class="kv-s" id="gv-sb${i}">${h[3]}</div>`).join('')}

 <div class="kv-ph" id="gv-ph"><i style="background-image:url(img/food/sinigang-na-bangus.jpg)"></i><div class="kv-vf" id="gv-vf"><b></b><b></b><b></b><b></b></div></div>
 <div class="kv-sht" id="gv-sht"></div>
 ${PINS.map((p, i) => `<div class="kv-pin" id="gv-pn${i}"><b>${p[0]}</b><small>${p[1]}</small></div>`).join('')}
 <div class="kv-tot" id="gv-tot"><em>${gl('check')}</em><b id="gv-totv">0</b><small>kcal</small></div>
 ${CHIPS.map((c, i) => `<div class="kv-chip" id="gv-cp${i}"><i style="background-image:url(img/food/${c[0]}.jpg)"></i><b>${c[1]}</b><small>kcal</small></div>`).join('')}

 <div class="kv-pulse" id="gv-pu0"></div><div class="kv-pulse" id="gv-pu1"></div>
 <div class="kv-mic" id="gv-mic">${gl('mic')}<u>${[0, 1, 2, 3, 4].map(i => `<s id="gv-wv${i}"></s>`).join('')}</u></div>
 ${BUBS.map((b, i) => `<div class="kv-bub" id="gv-bb${i}">${b[0]}</div>`).join('')}

 <div class="kv-ring" id="gv-rg"><svg viewBox="0 0 280 280"><circle cx="140" cy="140" r="118" class="rg-t"/><circle cx="140" cy="140" r="118" class="rg-p" id="gv-rgp" pathLength="1" stroke-dasharray="1" transform="rotate(-90 140 140)"/></svg><b id="gv-rgv">1,600</b><small>kcal left</small></div>
 ${MAC.map((m, i) => `<div class="kv-mac" id="gv-mc${i}" style="left:${33 + i * 112}px"><b>${m[0]}</b><div><i id="gv-mf${i}" style="background:${m[2]}"></i></div></div>`).join('')}
 <div class="kv-day" id="gv-day"><b id="gv-dayv">673</b><small>kcal left today</small></div>

 ${CARDS.map((c, i) => `<div class="kv-card" id="gv-cd${i}"><div class="cd-ph" style="background-image:url(img/food/${c[0]}.jpg)">${i ? '' : `<div class="cd-dim" id="gv-dim"></div><div class="cd-scan" id="gv-scn"></div>`}</div><b>${c[1]}</b><small id="gv-cv${i}" style="color:${c[4]}">${c[3]}</small><div class="cd-st" id="gv-st${i}" style="color:${c[4]};border-color:${c[4]};background:${c[5]}">${c[2]}</div></div>`).join('')}

 <div class="kv-paper" id="gv-pp"><div class="pp-t">Lab results</div>${LABS.map((l, i) => `<div class="pp-r" id="gv-pr${i}"><b>${l[0]}</b><div><i style="left:${(l[2] * 100).toFixed(0)}%;background:${l[3]}"></i></div>${i ? '' : `<em id="gv-hi">High</em>`}<small>${l[1]}</small></div>`).join('')}<div class="pp-beam" id="gv-beam"></div></div>
 ${EASE.map((f, i) => `<div class="kv-fd" id="gv-fd${i}"><i style="background-image:url(img/food/${f[0]}.jpg)"></i><em>${gl('minus')}</em><b>${f[1]}</b></div>`).join('')}
 <div class="kv-note" id="gv-nt0">Go easy on these.</div><div class="kv-note kv-n2" id="gv-nt1">A guide, not a diagnosis.</div>

 <div class="kv-flash" id="gv-fl"></div>
 <div class="gv-fill" id="gv-fill"></div>
 <div class="gv-G gv-end" id="gv-gG"><div class="gv-flood"></div><div class="gv-lite"></div>
  ${tiles([[62, 206, 48, '#FBF4EA', 1, 'bowl'], [326, 178, 44, '#17141B', 1, 'camera'], [64, 664, 48, '#FBF4EA', 1, 'bar'], [330, 648, 44, '#17141B', 1, 'flask']])}
  ${WORDS.map((w, i) => `<div class="gv-word${i === 2 ? ' gv-ser' : ''}" id="gv-wo${i}">${w}</div>`).join('')}
  <div class="gv-mark" id="gv-mark" style="left:143px;top:292px">${MARK('#F0601C')}</div>
  <div class="gv-name" id="gv-name" style="top:412px">${[...'Kain'].map(c => `<i>${c}</i>`).join('')}</div>
  <div class="gv-tg" id="gv-tg" style="top:500px"><span>Free.</span> <span>Private.</span> <span class="gv-ser">Yours.</span></div>
 </div>
</div></div>
<div class="iv-gate" id="gv-gate"><button data-act="intro-start" aria-label="Play the intro"><em>${gl('play')}</em></button><b>Meet Kain</b><small>${Math.round(D)} seconds, with sound</small></div>
<button class="iv-go" id="gv-go" data-act="intro-done">Show me around</button>
<button class="iv-skip" id="gv-skip" data-act="intro-done">Skip</button>`;

  /* ---------- helpers ---------- */
  const el = {}; let host = null, TR = 0, SH = [];
  const vis = (e, on) => { const s = e.style; if ((s.display === 'none') === on) s.display = on ? '' : 'none'; return on; };
  const bobx = (i, a = 1) => a * 2.2 * Math.sin(TAU * TR * 5 / D + i * 1.7), boby = (i, a = 1) => a * 3.4 * Math.sin(TAU * TR * 7 / D + i * 2.3), bobr = (i, a = 1) => a * 1.1 * Math.sin(TAU * TR * 4 / D + i * 1.3);
  const dash = (e, v) => { e.style.strokeDashoffset = (1 - CL(v)).toFixed(4); };
  const txt = (e, s) => { if (e._s !== s) { e._s = s; e.textContent = s; } };
  const circ = (e, x, y, r) => { const s = e.style; s.width = s.height = (2 * r).toFixed(1) + 'px'; s.borderRadius = '50%'; s.transform = `translate3d(${(x - r).toFixed(1)}px,${(y - r).toFixed(1)}px,0)`; };
  // place an element by its centre, with scale, turn, opacity and blur in one go
  const put = (e, x, y, s = 1, r = 0, o = 1, bl = 0) => { e.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) translate(-50%,-50%) rotate(${r.toFixed(2)}deg) scale(${Math.max(.001, s).toFixed(4)})`; e.style.opacity = CL(o).toFixed(3); e.style.filter = bl > .3 ? `blur(${bl.toFixed(1)}px)` : ''; };
  // standard leave: shrink a little, drift up, blur. q = 0..1
  const gone = (t, t1, d = .28) => E.IN(P(t, t1, d));
  const arc = (a, b, p, lift) => [mix(a[0], b[0], p), mix(a[1], b[1], p) - lift * Math.sin(Math.PI * p)];

  /* ---------- one frame ---------- */
  Intro.frame = t => {
    t = CL(t, 0, D); Intro.t = t; TR = t; if (!host) return;
    // the camera breathes in slowly, and takes a small knock on each hard hit
    const hit = [T.shut, ...T.hitp.slice(2), ...T.fly.map(x => x + .45), ...T.stamp, ...T.words].reduce((a, t0) => a + (t >= t0 ? .022 * (1 - E.BRAKE(P(t, t0, .4))) : 0), 0);
    el.cam.style.transform = `scale(${(1 + .02 * E.SIO(P(t, 0, T.drop)) * (1 - E.SIO(P(t, T.out5, .6))) + hit + (t >= T.drop ? .03 * E.SIO(P(t, T.drop, D - T.drop)) : 0)).toFixed(4)})`;
    WORLD.forEach((w, i) => { const e = el['wd-' + i], t0 = [-1, T.w2, T.w3, T.w4, T.w5][i], t1 = [T.w2, T.w3, T.w4, T.w5, T.drop][i] + .8; if (vis(e, t >= t0 && t < t1)) circ(e, w[1], w[2], 40 + 1100 * E.SOFT(P(t, t0, .75))); });

    /* the chant: each headline springs in letter by letter and is gone before the next one starts */
    HEAD.forEach((h, i) => { const e = el['hd' + i], sb = el['sb' + i], t0 = T.h[i], t1 = T.hOut[i]; if (!vis(e, t >= t0 && t < t1 + .3)) { vis(sb, false); return; }
      const L = e._l || (e._l = [...e.children]), q = gone(t, t1, .26), ts = t0 + .25 + L.length * .034;
      L.forEach((c, k) => { const a = E.POP(P(t, t0 + k * .032, .9)); c.style.transform = `translate3d(0,${((1 - a) * 46 - q * 26).toFixed(1)}px,0) rotate(${((1 - Math.min(1, a)) * (k % 2 ? 9 : -9)).toFixed(1)}deg)`; c.style.opacity = (E.SIO(P(t, t0 + k * .032, .12)) * (1 - q)).toFixed(3); });
      e.style.filter = q > .03 ? `blur(${(7 * q).toFixed(1)}px)` : '';
      if (vis(sb, t >= ts)) { const a = E.OUT(P(t, ts, .55)); sb.style.transform = `translate3d(0,${((1 - a) * 14 - q * 18).toFixed(1)}px,0)`; sb.style.opacity = (E.SIO(P(t, ts, .2)) * (1 - q)).toFixed(3); } });

    /* 1. SNAP: the meal drops in, the shutter is pressed, the foods name themselves, and they add up */
    if (vis(el.ph, t >= T.photo && t < T.fold1 + .42)) {
      const a = E.DROP(P(t, T.photo, 1.1)), z = E.SOFT(P(t, T.fold1, .4)), sq = 1 - .07 * Math.sin(Math.PI * P(t, T.shut - .02, .28));
      const [x, y] = z > 0 ? arc([195, 392], [CHIPS[0][2] - 40, TRAY], z, 60) : [195 + bobx(1, a), mix(-220, 392, a) + boby(1, a)];
      put(el.ph, x, y, mix(sq, .15, z), mix(-16, -3, a) * (1 - z) + bobr(1, a), 1 - E.IN(P(t, T.fold1 + .28, .12)));
      el.vf.style.opacity = (E.SIO(P(t, T.btn, .2)) * (1 - E.SIO(P(t, T.shut + .3, .25)))).toFixed(3); el.vf.style.transform = `scale(${(mix(1.14, 1, E.OUT(P(t, T.btn, .4))) - .08 * Math.sin(Math.PI * P(t, T.shut - .1, .3))).toFixed(3)})`;
    }
    if (vis(el.sht, t >= T.btn && t < T.shut + .5)) { const a = E.POP(P(t, T.btn, .9)), pr = Math.sin(Math.PI * P(t, T.shut - .08, .24)), q = gone(t, T.shut + .22, .26); put(el.sht, 195, 612 - q * 14, a * (1 - .16 * pr) * (1 - .4 * q), 0, 1 - q); }
    { const fp = P(t, T.shut, .32); if (vis(el.fl, fp > 0 && fp < 1)) el.fl.style.opacity = ((1 - E.OUT(fp)) * .92).toFixed(3); }
    PINS.forEach((p, i) => { const e = el['pn' + i], th = T.hitp[i]; if (!vis(e, t >= T.pin[i] && t < th)) return; const a = E.POP(P(t, T.pin[i], .9)), z = E.SOFT(P(t, th - .24, .24)), [x, y] = arc([p[2], p[3]], [195, 612], z, 50 * (p[2] > 195 ? 1 : -1) * 0 + 36); put(e, x + bobx(4 + i, .7) * (1 - z), y + boby(4 + i, .7) * (1 - z), a * (1 - .45 * E.IN(z)), p[4] * (1 - z), 1); });
    if (vis(el.tot, t >= T.total && t < T.fold1 + .3)) {
      const a = E.POP(P(t, T.total, .9)), z = gone(t, T.fold1, .26), bump = T.hitp.reduce((s, h) => s + (t >= h ? .09 * (1 - E.BRAKE(P(t, h, .3))) : 0), 0); let n = 0; T.hitp.forEach((h, i) => { if (t >= h) n = mix(i ? SUMS[i - 1] : 0, SUMS[i], E.OUT(P(t, h, .2))); });
      put(el.tot, 195, 612 - z * 20, a * (1 + bump) * (1 - .3 * z), 0, 1 - z, 7 * z); txt(el.totv, String(Math.round(n))); el.tot.firstElementChild.style.transform = `scale(${E.POP(P(t, T.hitp[2] + .08, .9)).toFixed(3)})`;
    }
    // the logged chips: they wait in a tray at the bottom, then swing round the ring and land where it fills
    CHIPS.forEach((c, i) => { const e = el['cp' + i], tin = i ? T.chipB : T.fold1 + .3, tf = T.fly[i]; if (!vis(e, t >= tin && t < tf + .47)) return; const a = E.POP(P(t, tin, .9)), f = E.SOFT(P(t, tf, .45)), x = mix(c[2], 195, f) + (i ? 96 : -96) * Math.sin(Math.PI * f), y = mix(TRAY, 324, E.SIO(f)); put(e, x, y + (f > 0 ? 0 : boby(8 + i, .6)), a * (1 - .35 * f), (i ? 3 : -3) * (1 - f) + (i ? -1 : 1) * 24 * Math.sin(Math.PI * f), 1); });

    /* 2. SAY: the mic listens, dishes from anywhere fly out of it, and the one you said becomes a logged chip */
    if (vis(el.mic, t >= T.mic && t < T.pick2 + .5)) {
      const a = E.POP(P(t, T.mic, .9)), z = E.IN(P(t, T.pick2 + .12, .3)), talk = E.SIO(P(t, T.bub[0] - .35, .25)) * (1 - E.SIO(P(t, T.pick2 - .1, .2))), kick = T.bub.reduce((s, b) => s + (t >= b ? .1 * (1 - E.BRAKE(P(t, b, .3))) : 0), 0);
      put(el.mic, 195, 440, a * (1 + kick) * (1 - z), 0, 1); el.mic.classList.toggle('on', talk > .4);
      for (let i = 0; i < 5; i++) el['wv' + i].style.transform = `scaleY(${(.2 + talk * .8 * (.5 + .5 * Math.sin(t * 14 + i * 1.9)) * (.55 + .45 * Math.sin(t * 5.3 + i))).toFixed(3)})`;
      [0, 1].forEach(i => { const e = el['pu' + i], ph = ((t - T.mic) / 1.0 + i * .5) % 1; if (vis(e, talk > .05)) { circ(e, 195, 440, mix(56, 130, ph)); e.style.opacity = (talk * (1 - ph) * .5).toFixed(3); } });
    } else { vis(el.pu0, false); vis(el.pu1, false); }
    BUBS.forEach((b, i) => { const e = el['bb' + i], win = i === 1; if (!vis(e, t >= T.bub[i] && t < (win ? T.chipB + .04 : T.pick2 + .26))) return; const a = E.EASY(P(t, T.bub[i], .8)), s0 = E.OUT(P(t, T.bub[i], .3));
      let x = mix(195, b[1], a) + bobx(12 + i) * a, y = mix(440, b[2], a) - 26 * Math.sin(Math.PI * Math.min(1, a)) + boby(12 + i) * a, sc = mix(.3, 1, s0), r = b[3] * a + bobr(12 + i), o = 1;
      if (win) { const g = E.POP(P(t, T.pick2, .9)), f = E.SOFT(P(t, T.pick2 + .2, .25 + .0)), f2 = E.SOFT(P(t, T.chipB - .32, .34)); sc *= 1 + .18 * g * (1 - f2); x = mix(x, CHIPS[1][2], f2); y = mix(y, TRAY, f2) - 40 * Math.sin(Math.PI * f2); r *= 1 - f2; sc *= 1 - .3 * f2; }
      else { const q = E.IN(P(t, T.pick2, .24)); sc *= 1 - .5 * q; o = 1 - q; }
      put(e, x, y, sc, r, o); });

    /* 3. TRACK: the day's ring. Each chip that lands takes its calories off what is left */
    if (vis(el.rg, t >= T.ring && t < T.out3 + .32)) {
      const a = E.POP(P(t, T.ring, .9)), q = gone(t, T.out3), l0 = E.OUT(P(t, T.fly[0] + .45, .7)), l1 = E.OUT(P(t, T.fly[1] + .45, .7)), eaten = CHIPS[0][1] * l0 + CHIPS[1][1] * l1;
      const knock = T.fly.reduce((s, f) => s + (t >= f + .45 ? .07 * (1 - E.BRAKE(P(t, f + .45, .45))) : 0), 0);
      put(el.rg, 195 + bobx(20, .6), 440 + boby(20, .6) + knock * 90 - q * 26, a * (1 + knock) * (1 - .25 * q), 0, 1 - q, 8 * q); dash(el.rgp, eaten / BUDGET); el.rgp.style.opacity = eaten > 2 ? 1 : 0; txt(el.rgv, Math.round(BUDGET - eaten).toLocaleString('en-US'));
    }
    MAC.forEach((m, i) => { const e = el['mc' + i], t0 = T.macro + i * .1; if (!vis(e, t >= t0 && t < T.out3 + .3)) return; const a = E.POP(P(t, t0, .9)), q = gone(t, T.out3 + i * .02); e.style.transform = `translate3d(0,${((1 - a) * 30 - q * 22).toFixed(1)}px,0) scale(${mix(.8, 1, a).toFixed(3)})`; e.style.opacity = (E.SIO(P(t, t0, .15)) * (1 - q)).toFixed(3); el['mf' + i].style.transform = `scaleX(${(m[1] * E.SOFT(P(t, t0 + .15, .8))).toFixed(3)})`; });

    /* 4. CHECK: three foods, three answers, and what is left of the day reacts to each. Stamped, then tossed */
    CARDS.forEach((c, i) => { const e = el['cd' + i], t0 = T.card[i], ts = T.stamp[i], tt = T.toss[i]; if (!vis(e, t >= t0 && t < tt + .42)) return;
      const a = E.EASY(P(t, t0, .9)), z = E.IN(P(t, tt, .4)), dir = [1, -1, 1][i], thud = t >= ts ? 1 - E.BRAKE(P(t, ts, .4)) : 0, side = [0, -1, 1][i];
      put(e, mix(195 + side * 430, 195, a) + dir * z * 470 + bobx(30 + i, .6), (side ? 430 : mix(1010, 430, a)) + thud * 16 - z * 40 + boby(30 + i, .6), 1 - .05 * thud, mix(side ? side * 14 : -7, i % 2 ? 1.5 : -1.5, a) + thud * (i % 2 ? -2 : 2) + dir * z * 26, 1);
      const st = el['st' + i]; if (vis(st, t >= ts - .12)) { const k = t < ts ? mix(2.1, .9, E.IN(P(t, ts - .12, .12))) : mix(.9, 1, E.POP(P(t, ts, .5))); st.style.transform = `translate(-50%,-50%) rotate(-11deg) scale(${k.toFixed(3)})`; st.style.opacity = E.SIO(P(t, ts - .12, .06)).toFixed(3); }
      const v = el['cv' + i], va = E.OUT(P(t, ts + .1, .4)); v.style.opacity = E.SIO(P(t, ts + .1, .15)).toFixed(3); v.style.transform = `translate3d(0,${((1 - va) * 10).toFixed(1)}px,0)`;
      if (!i) { const sp2 = P(t, T.scan, .6); el.scn.style.transform = `translate3d(0,${(E.SIO(sp2) * 196).toFixed(1)}px,0)`; el.scn.style.opacity = sp2 > 0 && sp2 < 1 ? Math.sqrt(Math.sin(Math.PI * sp2)).toFixed(3) : 0; el.dim.style.transform = `scaleX(${E.OUT(P(t, ts + .06, .4)).toFixed(3)})`; } });
    if (vis(el.day, t >= T.card[0] + .3 && t < T.toss[2] + .3)) {
      const a = E.POP(P(t, T.card[0] + .3, .9)), q = gone(t, T.toss[2]), bump = [0, 2].reduce((s, i) => s + (t >= T.stamp[i] ? .12 * (1 - E.BRAKE(P(t, T.stamp[i], .4))) : 0), 0), sh = P(t, T.stamp[1], .5), shake = sh > 0 && sh < 1 ? 9 * Math.sin(sh * TAU * 3) * (1 - sh) : 0;
      let n = LEFT[0]; T.stamp.forEach((s, i) => { if (t >= s) n = mix(LEFT[i], LEFT[i + 1], E.OUT(P(t, s + .05, .45))); });
      put(el.day, 195 + shake, 716 - q * 18, a * (1 + bump) * (1 - .3 * q), 0, 1 - q); txt(el.dayv, String(Math.round(n)));
      let ci = -1; T.stamp.forEach((s, i) => { if (t >= s && t < s + .7) ci = i; }); el.dayv.style.color = ci < 0 ? C.or : CARDS[ci][4];
    }

    /* 5. LABS: the sheet is read, the high value lights up, and the foods to go easy on jump out of it */
    if (vis(el.pp, t >= T.paper && t < T.out5 + .32)) {
      const a = E.EASY(P(t, T.paper, .9)), ar = E.DROP(P(t, T.paper, 1.1)), q = gone(t, T.out5), up = E.SOFT(P(t, T.food[0] - .3, .5)), jolt = t >= T.high ? 1 - E.BRAKE(P(t, T.high, .35)) : 0;
      put(el.pp, mix(580, 195, a) + bobx(40, .5), 392 - up * 40 + boby(40, .5) - q * 26, (1 + .03 * jolt) * (1 - .25 * q), mix(14, -2.5, ar), 1 - q, 8 * q);
      const bp = P(t, T.beam, .6); el.beam.style.transform = `translate3d(0,${(E.SIO(bp) * 232).toFixed(1)}px,0)`; el.beam.style.opacity = bp > 0 && bp < 1 ? Math.sqrt(Math.sin(Math.PI * bp)).toFixed(3) : 0;
      const hp = E.OUT(P(t, T.high, .4)); el.pr0.style.background = `rgba(211,56,47,${(.12 * hp).toFixed(3)})`; el.hi.style.transform = `scale(${E.POP(P(t, T.high, .9)).toFixed(3)})`;
    }
    EASE.forEach((f, i) => { const e = el['fd' + i], t0 = T.food[i]; if (!vis(e, t >= t0 && t < T.out5 + .3)) return; const a = E.SOFT(P(t, t0, .42)), land = E.POP(P(t, t0 + .3, .7)), q = gone(t, T.out5 + i * .02), x = mix(150, 85 + i * 110, a), y = mix(300, 596, a) - 70 * Math.sin(Math.PI * a) - q * 24;
      put(e, x + bobx(44 + i, .6) * a, y + boby(44 + i, .6) * a, mix(.25, 1, E.OUT(P(t, t0, .4))) * (1 + .1 * (1 - land) * (a >= 1 ? 1 : 0)) * (1 - .25 * q), 0, 1 - q); e.children[1].style.transform = `scale(${E.POP(P(t, t0 + .42, .9)).toFixed(3)})`; e.children[2].style.opacity = E.SIO(P(t, t0 + .42, .2)).toFixed(3); });
    [0, 1].forEach(i => { const e = el['nt' + i], t0 = T.note + i * .2; if (!vis(e, t >= t0 && t < T.out5 + .3)) return; const a = E.OUT(P(t, t0, .5)), q = gone(t, T.out5); e.style.transform = `translate3d(0,${((1 - a) * 12 - q * 18).toFixed(1)}px,0)`; e.style.opacity = (E.SIO(P(t, t0, .2)) * (1 - q)).toFixed(3); });

    /* the end: the colour floods in on the drop, three words, and the name */
    if (vis(el.fill, t >= T.drop - .3 && t < T.drop + .1)) circ(el.fill, 195, 422, mix(0, 1100, E.IN(P(t, T.drop - .3, .32))));
    if (vis(el.gG, t >= T.drop - .02)) {
      // three words land one under the other, each one nudging the stack, then the stack is pulled into the mark
      WORDS.forEach((w, i) => { const e = el['wo' + i], t0 = T.words[i]; if (!vis(e, t >= t0 && t < T.lock + .2)) return; const p = E.BRAKE(P(t, t0, .24)), nudge = T.words.reduce((s, x, k) => s + (k > i && t >= x ? 10 * (1 - E.BRAKE(P(t, x, .35))) : 0), 0), q = E.IN(P(t, T.lock - .12, .3)), y0 = (i - 1) * 96;
        e.style.transform = `translate3d(0,${(mix(y0 - nudge, -74, q) + (1 - p) * 30).toFixed(1)}px,0) scale(${(mix(1.5, 1, p) * (1 - .8 * q)).toFixed(3)})`; e.style.filter = (1 - p) > .03 ? `blur(${(8 * (1 - p)).toFixed(1)}px)` : ''; e.style.opacity = (E.SIO(P(t, t0, .07)) * (1 - q * q)).toFixed(3); });
      const p = E.HERO(P(t, T.lock, 1.2)); el.mark.style.transform = `scale(${mix(.5, 1, p).toFixed(3)}) rotate(${((1 - Math.min(1, p)) * -18).toFixed(2)}deg) translate3d(${bobx(2).toFixed(1)}px,${boby(2).toFixed(1)}px,0)`; el.mark.style.opacity = E.SIO(P(t, T.lock, .12)).toFixed(3);
      dash(el.mk1, E.SIO(P(t, T.lock + .15, .55))); dash(el.mk2, E.OUT(P(t, T.lock + .5, .5)));
      (el.name._l || (el.name._l = [...el.name.children])).forEach((s, i) => { const a = E.OUT(P(t, T.lock + .22 + i * .05, .55)); s.style.transform = `translateY(${((1 - a) * 105).toFixed(1)}%) rotateX(${((1 - a) * -60).toFixed(1)}deg)`; });
      (el.tg._w || (el.tg._w = [...el.tg.children])).forEach((w, i) => { const a = E.OUT(P(t, T.tag2 + i * .1, .55)); w.style.transform = `translateY(${((1 - a) * 18).toFixed(1)}px)`; w.style.opacity = E.SIO(P(t, T.tag2 + i * .1, .2)).toFixed(3); });
      SH.forEach(o => { const a = E.POP(P(t, T.lock + .6 + o.i * .1, .9)); o.e.style.transform = `translate3d(${(6.5 * o.z * Math.sin(TAU * TR * 2 / D + o.i * 1.9)).toFixed(1)}px,${(9.4 * o.z * Math.sin(TAU * TR * 3 / D + o.i * 1.3)).toFixed(1)}px,0) rotate(${(12 * Math.sin(TAU * TR / D + o.i)).toFixed(2)}deg) scale(${a.toFixed(3)})`; o.e.style.opacity = E.SIO(P(t, T.lock + .6 + o.i * .1, .1)).toFixed(3); });
    }
    const gb = P(t, T.go, .6); el.go.style.opacity = CL(gb * 3).toFixed(3); el.go.style.transform = `translate3d(0,${((1 - E.OUT(gb)) * 30).toFixed(1)}px,0)`; el.go.style.pointerEvents = gb > .5 ? 'auto' : 'none'; el.skip.style.opacity = (1 - CL(gb * 3)).toFixed(3);
  };

  /* ---------- sound: one pre-mixed track on the Web Audio clock ---------- */
  let ctx = null, buf = null, src = null, gain = null, t0c = 0, bufP = null;
  const loadSound = () => bufP || (bufP = fetch('audio/intro.m4a').then(r => r.ok ? r.arrayBuffer() : Promise.reject()).catch(() => null));
  const startSound = async () => { try { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false; ctx = ctx || new AC(); ctx.resume(); const ab = await loadSound(); if (!ab || !Intro.on) return false; buf = buf || await new Promise((ok, no) => ctx.decodeAudioData(ab.slice(0), ok, no)); if (!Intro.on) return false; src = ctx.createBufferSource(); src.buffer = buf; gain = ctx.createGain(); src.connect(gain); gain.connect(ctx.destination); t0c = ctx.currentTime + .06; src.start(t0c); return true; } catch (e) { return false; } };
  const stopSound = () => { try { if (gain && ctx) { gain.gain.setValueAtTime(gain.gain.value, ctx.currentTime); gain.gain.linearRampToValueAtTime(0, ctx.currentTime + .35); } const s = src; src = null; if (s) setTimeout(() => { try { s.stop(); } catch (e) { } }, 400); } catch (e) { } };

  const fit = () => { if (host) el.stage.style.transform = el.gate.style.transform = `translate(-50%,-50%) scale(${Math.min(innerWidth / W, innerHeight / H).toFixed(4)})`; };
  Intro.open = () => {
    if (Intro.on) return; Intro.on = true; Intro.played = false;
    host = document.createElement('div'); host.id = 'intro'; host.innerHTML = html(); document.body.appendChild(host);
    host.querySelectorAll('[id]').forEach(n => { el[n.id.replace(/^gv-/, '')] = n; });
    el.mk1 = host.querySelector('.mk1'); el.mk2 = host.querySelector('.mk2');
    SH = [...host.querySelectorAll('.gv-sh')].map((e, i) => { const z = +e.dataset.z; if (z > 1.2 || z < .8) e.style.filter = `blur(${(z > 1.2 ? (z - 1.2) * 5 : (.8 - z) * 3).toFixed(1)}px)`; return { e, z, i }; });
    el.go.textContent = !S.onboarded ? 'Get started' : (typeof Tour !== 'undefined' && (S.tourSeen || 0) < Tour.V) ? 'Show me around' : 'Done';
    fit(); addEventListener('resize', fit); loadSound(); Intro.frame(0);
  };
  // the tap on the play button is what lets the phone play sound, and it is the film's first beat
  Intro.play = async () => {
    if (!Intro.on || Intro.played) return; Intro.played = true; host.classList.add('go');
    const sound = await startSound(); if (!Intro.on) return; const p0 = performance.now() + (sound ? 60 : 0);
    const tick = () => { if (!Intro.on) return; if (!Intro.hold) Intro.frame(sound && ctx.state === 'running' ? ctx.currentTime - t0c : (performance.now() - p0) / 1000); if (Intro.t < D) Intro.raf = requestAnimationFrame(tick); }; Intro.raf = requestAnimationFrame(tick);
  };
  Intro.close = () => { if (!Intro.on) return; Intro.on = false; Intro.hold = false; cancelAnimationFrame(Intro.raf); removeEventListener('resize', fit); stopSound(); const h = host; host = null; S.introSeen = Intro.V; saveS(); h.classList.add('bye'); setTimeout(() => h.remove(), 420); };
  Intro.seek = t => { if (!Intro.on) Intro.open(); host.classList.add('go'); Intro.played = true; Intro.hold = true; Intro.frame(t); };   // check a frame by hand: Intro.seek(8.4)
  Intro.want = () => (S.introSeen || 0) < Intro.V;
  A['intro-start'] = () => Intro.play();
  A['intro-done'] = () => { Intro.close(); setTimeout(() => { if (typeof Tour !== 'undefined') Tour.maybe(); }, 380); };
  A['intro-play'] = () => { closeSheet(true); Intro.open(); Intro.play(); };
})();
