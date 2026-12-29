'use strict';
/* The intro film, v2. Built in code, not a video file: every style is computed from the time t in Intro.frame(t),
   with no CSS animations and no state between frames, so it can be sought and checked frame by frame.
   The language is ported from the house SaaS Pop build: a beat grid, one hand-held camera that drifts in while it
   rests, scenes that whip up the plane and brake flat or flood in as a colour fill, tilted cards that fly in on z,
   glossy glyph tiles at three depths, a stepper that advances as each scene lands, and one object (the food photo)
   that travels through the whole piece. Sound is one pre-mixed track (build/intro_mix.py lays the music bed and the
   sounds on Intro.events(), the same times the motion uses), played through Web Audio so picture and sound share a clock.
   Plays once (S.introSeen < Intro.V), then hands over to the tap-through tour. Bump Intro.V to show it again. */
const Intro = { V: 2, t: 0, on: false, raf: 0, hold: false };
(() => {
  const CL = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, TAU = Math.PI * 2;
  const BEAT = .5, B = k => k * BEAT, D = 27.5; Intro.T = D;
  function bez(x1, y1, x2, y2) { return x => { if (x <= 0) return 0; if (x >= 1) return 1; let lo = 0, hi = 1, t = x; for (let i = 0; i < 22; i++) { t = (lo + hi) / 2; const xx = 3 * (1 - t) * (1 - t) * t * x1 + 3 * (1 - t) * t * t * x2 + t * t * t; if (xx < x) lo = t; else hi = t; } return 3 * (1 - t) * (1 - t) * t * y1 + 3 * (1 - t) * t * t * y2 + t * t * t; }; }
  function aex(m, k) { const Dn = Math.pow(2, k) - 1; return t => { if (t <= 0) return 0; if (t >= 1) return 1; return t < m ? m * (Math.pow(2, k * t / m) - 1) / Dn : 1 - (1 - m) * (Math.pow(2, k * (1 - t) / (1 - m)) - 1) / Dn; }; }
  function spring(z, w, dur) { const wd = w * Math.sqrt(1 - z * z); return x => { if (x <= 0) return 0; if (x >= 1) return 1; const t = x * dur; return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + (z * w / wd) * Math.sin(wd * t)); }; }
  const E = { AEX: aex(.42, 11), WHIP: bez(.70, .12, 0, .90), BRAKE: bez(.10, .23, .10, .90), OUT: x => x >= 1 ? 1 : 1 - Math.pow(2, -10 * x), EXIN: x => x <= 0 ? 0 : Math.pow(2, 10 * x - 10), IN3: x => x * x * x, E3: x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2, SIO: x => -(Math.cos(Math.PI * x) - 1) / 2, HERO: spring(.52, 10.5, 1.2), POP: spring(.45, 12.8, .9) };
  const P = (t, t0, d) => CL((t - t0) / d);
  const W = 390, H = 844, WH = .4;
  // scene starts (all on the beat) and the three whips that land on them
  const SC = { b2: B(14), b3: B(22), b4: B(30), b5: B(39), b6: B(48) }, WHIPS = [SC.b2 - WH, SC.b3 - WH, SC.b5 - WH];
  const DISH = [['sinigang', 'sinigang-na-bangus', 'Philippines'], ['bibimbap', 'bibimbap', 'Korea'], ['shakshuka', 'shakshuka', 'North Africa'], ['jollof rice', 'jollof-rice', 'Nigeria']], DT = i => B(3 + i * 2);
  const MODES = [['Type', 'search'], ['Say it', 'mic'], ['Barcode', 'bar'], ['Photo', 'camera']], MT = i => B(11 + i * .5);

  /* ---------- sound events: the same times the motion uses ---------- */
  Intro.events = () => {
    const ev = [], e = (t, k, n) => ev.push({ t: +t.toFixed(3), ev: k, n: n || '' });
    e(0, 'hero_click'); e(.30, 'word'); e(.42, 'word_deep'); e(.55, 'sub', 'stepper'); [.35, .42, .49].forEach(t => e(t, 'pop_soft'));
    e(B(2) - .12, 'whoosh_soft');
    DISH.forEach((d, i) => { for (let c = 0; c < d[0].length; c++) e(DT(i) + c * .04, 'type'); if (i) e(DT(i), i === 3 ? 'tick_final' : 'tick'); e(DT(i) + .38, 'pop'); });
    MODES.forEach((m, i) => e(MT(i), 'tick')); e(B(13) - .05, 'hero_click');
    e(WHIPS[0], 'sub', 'whip'); e(SC.b2, 'land'); e(SC.b2 + .1, 'word'); e(SC.b2 + .3, 'word_deep');
    e(B(15), 'shutter'); e(B(15) + .12, 'load'); e(B(17), 'tick'); e(B(18), 'tick'); e(B(19), 'tick_final'); e(B(20), 'word');
    e(WHIPS[1], 'sub', 'whip'); e(SC.b3, 'land'); e(SC.b3 + .1, 'word'); e(SC.b3 + .22, 'word_deep'); e(SC.b3 + .3, 'texture');
    [0, 1, 2].forEach(i => e(B(24 + i * .5), 'pop')); e(B(26), 'tick'); e(B(27), 'tick'); e(B(28), 'pop'); e(B(29) - .05, 'hero_click');
    e(SC.b4 - .27, 'riser_to'); e(SC.b4, 'fill'); e(SC.b4 + .12, 'word'); e(SC.b4 + .3, 'word_deep'); e(SC.b4 + .15, 'whoosh_air');
    e(B(32), 'blink'); e(B(33), 'stamp'); e(B(33) + .1, 'morph', 'half'); e(B(34), 'pop'); [0, 1, 2].forEach(i => e(B(35 + i), i === 2 ? 'tick_final' : 'tick'));
    e(WHIPS[2], 'sub', 'whip'); e(SC.b5, 'land'); e(SC.b5 + .1, 'word'); e(SC.b5 + .22, 'word_deep');
    [0, 1, 2].forEach(i => e(B(40 + i), 'tick')); e(B(43), 'blink'); e(B(44), 'morph', 'curve'); e(B(45), 'morph', 'curve'); e(B(46), 'word');
    e(SC.b6 - .27, 'riser_to'); e(SC.b6, 'fill'); e(SC.b6, 'drop'); e(SC.b6 + .15, 'land');
    [0, 1, 2, 3].forEach(i => e(SC.b6 + .5 + i * .05, 'word')); e(B(50), 'word'); e(B(51), 'word'); e(B(52), 'word_deep'); [0, 1, 2, 3, 4, 5].forEach(i => e(SC.b6 + .3 + i * .08, 'pop_soft')); e(B(53), 'open');
    return ev.sort((a, b) => a.t - b.t);
  };

  /* ---------- markup ---------- */
  const G = { search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>', mic: '<rect x="9" y="3.5" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/>', bar: '<path d="M4 6v12M7.5 6v12M10 6v12M14 6v12M16.5 6v12M20 6v12"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', watch: '<rect x="7" y="6.5" width="10" height="11" rx="3"/><path d="M9.5 6.5l.6-3h3.8l.6 3M9.5 17.5l.6 3h3.8l.6-3"/>', play: '<path d="M8.5 5.5v13l10.5-6.5z" fill="currentColor" stroke="none"/>' };
  const gl = n => `<svg viewBox="0 0 24 24">${G[n] || (typeof GLY !== 'undefined' && GLY[n]) || ''}</svg>`;
  const MARK = c => `<svg viewBox="0 0 48 48" fill="none" stroke="${c}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"><path class="mk1" pathLength="1" stroke-dasharray="1" d="M38 14a17 17 0 1 0 4 10"/><path class="mk2" pathLength="1" stroke-dasharray="1" d="M17 24l6 6 18-19"/></svg>`;
  const ringS = (c, id, r = 17, sw = 5, bg = 'rgba(120,95,70,.13)') => `<svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="${r}" fill="none" stroke="${bg}" stroke-width="${sw}"/><circle id="${id}" cx="22" cy="22" r="${r}" fill="none" stroke="${c}" stroke-width="${sw}" stroke-linecap="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1" transform="rotate(-90 22 22)"/></svg>`;
  const ln = (id, cls, txt, x, y, extra) => `<div class="iv-ln ${cls}" id="${id}" style="left:${x}px;top:${y}px;${extra || ''}"><span>${txt}</span></div>`;
  const lt = (id, cls, txt, y, extra) => `<div class="iv-ln iv-c ${cls}" id="${id}" style="top:${y}px;${extra || ''}">${[...txt].map(c => `<i>${c === ' ' ? '&nbsp;' : c}</i>`).join('')}</div>`;
  // depth tiles: [x, y, size, colour, depth, glyph]; depth 1.5 is near (big, soft), .7 is far (small, soft)
  const tiles = (k, list) => list.map(([x, y, w, col, z, g]) => g === 's'
    ? `<div class="iv-sh" data-g="${k}" data-z="${z}" style="left:${x - w / 2}px;top:${y - w / 2}px;width:${w}px;height:${w}px;border-radius:50%;background:radial-gradient(120% 120% at 28% 22%,rgba(255,255,255,.6) 0%,rgba(255,255,255,0) 40%),${col};box-shadow:0 ${8 * z}px ${12 * z}px rgba(20,18,22,.18)"></div>`
    : `<div class="iv-sh iv-tile" data-g="${k}" data-z="${z}" style="left:${x - w / 2}px;top:${y - w / 2}px;width:${w}px;height:${w}px;border-radius:${(w * .27).toFixed(0)}px;color:${col === 'var(--ipa)' ? '#F0601C' : '#fff'};background:linear-gradient(155deg,color-mix(in srgb,${col},#fff 30%),${col} 48%,color-mix(in srgb,${col},#000 16%));box-shadow:inset 0 1px .5px rgba(255,255,255,.6),inset 0 -3px 6px rgba(0,0,0,.12),0 ${9 * z}px ${14 * z}px rgba(20,18,22,.24)"><b></b>${gl(g)}</div>`).join('');
  const STEPS = ['Log', 'Snap', 'Track', 'Check', 'Labs'];
  const html = () => `
<div class="iv-stage" id="iv-stage"><div class="iv-cam" id="iv-cam">
 <div class="iv-L iv-paper"><u></u></div>
 <div class="iv-G" id="iv-g1"><div class="iv-lite" style="left:110px;top:-80px;width:380px;height:380px;background:radial-gradient(closest-side,rgba(240,96,28,.17),transparent)"></div>
  ${tiles(1, [[346, 262, 46, 'var(--ior)', 1, 'bowl'], [44, 790, 62, 'var(--good)', 1.5, 'leaf'], [358, 640, 34, 'var(--fat)', .7, 'cup'], [356, 438, 22, 'var(--sug)', .6, 's']])}
  ${ln('g1a', 'iv-h', 'Log it', 30, 168)}${ln('g1b', 'iv-s', 'your way.', 30, 212, 'color:var(--ior)')}
  <div class="iv-card iv-srch" id="g1s" style="left:30px;top:290px"><div>${gl('search')}<span id="g1q"></span><i id="g1car"></i></div></div>
  <div class="iv-chip" id="g1c" style="left:212px;top:652px"></div>
  ${MODES.map((m, i) => `<div class="iv-mode" id="g1m${i}" style="left:${27 + i * 86}px;top:716px"><em>${gl(m[1])}</em><small>${m[0]}</small></div>`).join('')}
  ${[['Bisaya', 30, 396, -8], ['Tagalog', 292, 418, 7], ['English', 24, 600, 5], ['or any kitchen in the world', 150, 362, -3]].map((q, i) => `<div class="iv-q" id="g1q${i}" style="left:${q[1]}px;top:${q[2]}px" data-r="${q[3]}">${q[0]}</div>`).join('')}
 </div>
 <div class="iv-G" id="iv-g2"><div class="iv-L iv-orf"></div><div class="iv-lite" style="left:-120px;top:120px;width:420px;height:420px;background:radial-gradient(closest-side,rgba(255,214,170,.42),transparent)"></div>
  ${tiles(2, [[340, 262, 46, 'var(--ipa)', 1, 'camera'], [38, 252, 32, 'var(--iink)', .7, 'fish'], [344, 772, 60, 'var(--ipa)', 1.5, 'bowl'], [40, 742, 24, 'var(--iink)', .6, 's']])}
  ${lt('g2a', 'iv-h', 'Or just', 168, 'color:#fff')}${lt('g2b', 'iv-s', 'snap it.', 212, 'color:#FFE7D3')}
  <div class="iv-chip" id="g2c0" style="left:24px;top:612px"><b>Sinigang na bangus</b><small>350 g</small></div>
  <div class="iv-chip" id="g2c1" style="left:226px;top:658px"><b>Kanin</b><small>155 g</small></div>
  <div class="iv-total" id="g2t" style="left:195px;top:716px"><b>367</b> kcal</div>
  <div class="iv-note" id="g2n" style="top:776px;color:rgba(255,255,255,.94)"><span>Read in about four seconds</span></div>
 </div>
 <div class="iv-G" id="iv-g3"><div class="iv-L iv-paper"><u></u></div><div class="iv-lite" style="left:120px;top:60px;width:380px;height:380px;background:radial-gradient(closest-side,rgba(240,96,28,.15),transparent)"></div>
  ${tiles(3, [[346, 256, 44, 'var(--pro)', 1, 'heart'], [42, 800, 56, 'var(--fat)', 1.5, 'drop'], [356, 724, 30, 'var(--carb)', .7, 'sun']])}
  ${ln('g3a', 'iv-h', 'Know what\u2019s', 30, 168)}${ln('g3b', 'iv-s', 'left today.', 30, 212, 'color:var(--ior)')}
  <div class="iv-hero" id="g3h" style="left:24px;top:290px"><small>Calories left</small><b id="g3n">1,600</b>${ringS('#fff', 'g3arc', 17, 4.6, 'rgba(255,255,255,.28)')}</div>
  <div class="iv-card iv-meal" id="g3m" style="left:24px;top:446px"><div><b>Lunch</b><small>Sinigang na bangus, kanin</small></div><em>367</em></div>
  ${[['Protein', 'var(--pro)', 61], ['Carbs', 'var(--carb)', 180], ['Fat', 'var(--fat)', 61]].map((m, i) => `<div class="iv-card iv-mt" id="g3t${i}" style="left:${24 + i * 118}px;top:522px">${ringS(m[1], 'g3r' + i)}<b><span id="g3v${i}">0</span><small> / ${m[2]} g</small></b><small style="color:${m[1]}">${m[0]}</small></div>`).join('')}
  <div class="iv-chip iv-watch" id="g3w" style="left:24px;top:662px">${gl('watch')}<b>1,787 burned</b><small>from your watch</small></div>
  <div class="iv-card iv-lim" id="g3l" style="left:238px;top:662px"><small>Sodium 62%</small><u><i id="g3lb"></i></u></div>
  <div class="iv-pill" id="g3p" style="left:195px;top:748px">Check a food</div>
 </div>
 <div class="iv-G" id="iv-g4"><div class="iv-L iv-inkf"></div><div class="iv-lite" style="left:-40px;top:230px;width:470px;height:470px;background:radial-gradient(closest-side,rgba(240,96,28,.26),transparent)"></div>
  ${tiles(4, [[342, 258, 46, 'var(--ior)', 1, 'bar'], [44, 306, 34, 'var(--good)', .7, 'leaf'], [362, 822, 56, 'var(--sug)', 1.5, 'flask'], [34, 560, 22, 'var(--ior)', .6, 's']])}
  ${lt('g4a', 'iv-h', 'Should I', 168, 'color:#fff')}${lt('g4b', 'iv-s', 'eat this?', 212, 'color:var(--ior2)')}
  <div class="iv-verdict" id="g4v" style="left:195px;top:548px"><b>Have half</b></div>
  <div class="iv-note" id="g4n" style="top:606px;color:#fff"><span>Up to <b>175 g</b> fits your day</span></div>
  ${[['var(--bad)', 'Sodium', 'high for today'], ['var(--good)', 'Protein', 'helps your target'], ['var(--good)', 'Purines', 'low, fine for gout']].map((r, i) => `<div class="iv-row" id="g4r${i}" style="left:40px;top:${644 + i * 50}px"><i style="background:${r[0]}"></i><b>${r[1]}</b><small>${r[2]}</small></div>`).join('')}
 </div>
 <div class="iv-G" id="iv-g5"><div class="iv-L iv-grf"></div><div class="iv-lite" style="left:90px;top:40px;width:420px;height:420px;background:radial-gradient(closest-side,rgba(255,255,255,.2),transparent)"></div>
  ${tiles(5, [[356, 548, 36, 'var(--ipa)', 1, 'flask'], [36, 262, 30, 'var(--iink)', .7, 'heart'], [348, 796, 58, 'var(--ipa)', 1.5, 'target'], [36, 772, 24, 'var(--iink)', .6, 's']])}
  ${lt('g5a', 'iv-h', 'Your labs', 168, 'color:#fff')}${lt('g5b', 'iv-s', 'guide your plate.', 216, 'color:#E9FFF4;font-size:46px')}
  <div class="iv-card iv-lab" id="g5c" style="left:30px;top:296px"><small>Lab result</small>
   ${[['Uric acid', '7.4', 'mg/dL', 'High', 'var(--bad)'], ['HbA1c', '5.9', '%', 'Borderline', 'var(--warn)'], ['LDL', '98', 'mg/dL', 'In range', 'var(--good)']].map((r, i) => `<div class="iv-lr" id="g5r${i}"><b>${r[0]}</b><em>${r[1]}<small> ${r[2]}</small></em><i style="color:${r[4]};background:color-mix(in srgb,${r[4]},#fff 86%)">${r[3]}</i></div>`).join('')}<s id="g5scan"></s></div>
  <div class="iv-adj" id="g5x0" style="left:30px;top:566px"><small>Added sugar limit</small><b><span id="g5n">25</span> g</b><u><i id="g5b0"></i></u></div>
  <div class="iv-adj" id="g5x1" style="left:30px;top:642px"><small>Sardinas, atay, isaw</small><b id="g5w">Okay</b><u><i id="g5b1"></i></u></div>
  <div class="iv-note" id="g5n2" style="top:730px;color:rgba(255,255,255,.94)"><span>A guide from official ranges, not a diagnosis</span></div>
 </div>
 <div class="iv-G" id="iv-g6"><div class="iv-L iv-orf"></div><div class="iv-lite" style="left:-30px;top:120px;width:450px;height:450px;background:radial-gradient(closest-side,rgba(255,214,170,.4),transparent)"></div>
  ${tiles(6, [[66, 236, 46, 'var(--ipa)', 1, 'bowl'], [330, 208, 36, 'var(--iink)', .7, 'camera'], [342, 420, 50, 'var(--ipa)', 1.1, 'bar'], [46, 500, 34, 'var(--iink)', .7, 'flask'], [72, 660, 60, 'var(--ipa)', 1.5, 'leaf'], [328, 640, 42, 'var(--iink)', 1, 'watch']])}
  <div class="iv-mark" id="g6m" style="left:143px;top:292px">${MARK('#F0601C')}</div>
  <div class="iv-ln iv-c iv-name" id="g6n" style="top:412px">${[...'Kain'].map(c => `<i>${c}</i>`).join('')}</div>
  <div class="iv-tag" id="g6t" style="top:500px"><span>Free.</span> <span>Private.</span> <span class="iv-ser">Yours.</span></div>
 </div>
 <div class="iv-fill" id="iv-fill"></div>
 <div class="iv-clip" id="iv-clip">${DISH.map((d, i) => `<div class="iv-ph" id="clp${i}" style="background-image:url(img/food/${d[1]}.jpg)"></div>`).join('')}<div class="iv-vf" id="clvf"><i></i><i></i><i></i><i></i></div><div class="iv-scan" id="clscan"></div><div class="iv-half" id="clhalf"></div><div class="iv-flash" id="clflash"></div></div>
 <div class="iv-ring" id="iv-ring"></div>
 <div class="iv-dot" id="iv-dot"></div>
 <div class="iv-stp" id="iv-stp"><div class="act" id="iv-act"></div>${STEPS.map((n, i) => `<div class="ch"><span class="ck">${i + 1}</span><span>${n}</span></div>`).join('')}</div>
 <div class="iv-toast" id="iv-toast">${gl('check')}Logged</div>
 <div class="iv-cur" id="iv-cur"><i></i></div>
</div></div>
<div class="iv-gate" id="iv-gate"><button data-act="intro-start" aria-label="Play the intro"><em>${gl('play')}</em></button><b>Meet Kain</b><small>27 seconds, with sound</small></div>
<button class="iv-go" id="iv-go" data-act="intro-done">Show me around</button>
<button class="iv-skip" data-act="intro-done">Skip</button>`;

  /* ---------- helpers ---------- */
  const el = {}; let host = null, TR = 0, SH = [], LT = [];
  const vis = (e, on) => { const s = e.style; if ((s.display === 'none') === on) s.display = on ? '' : 'none'; return on; };
  const flt = (i, a = 1) => `translate3d(${(a * 2.6 * Math.sin(TAU * TR * 2 / D + i * 1.7)).toFixed(2)}px,${(a * 3.7 * Math.sin(TAU * TR * 3 / D + i * 2.3)).toFixed(2)}px,0) rotateX(${(a * 2.4 * Math.sin(TAU * TR * 2 / D + i)).toFixed(3)}deg) rotateY(${(a * 3 * Math.sin(TAU * TR * 3 / D + i * .7)).toFixed(3)}deg)`;
  // tilted UI that flies in on z and brakes flat, then keeps floating
  const cardIn = (t, t0, d = .55) => { const p = E.BRAKE(P(t, t0, d)), q = E.OUT(P(t, t0, d)); return { y: (1 - q) * 62, s: mix(1.24, 1, q), rx: mix(38, 4, p), ry: mix(-14, -2, p), o: E.SIO(CL(P(t, t0, .1))) }; };
  const tr3 = c => `perspective(600px) translateY(${c.y.toFixed(1)}px) rotateX(${c.rx.toFixed(2)}deg) rotateY(${c.ry.toFixed(2)}deg) scale(${c.s.toFixed(4)})`;
  const card = (e, t, t0, i, a = .4, pre = '') => { const c = cardIn(t, t0); e.style.transform = `${pre}${tr3(c)} ${flt(i, a)}`; e.style.opacity = c.o; };
  const pop = (e, t, t0, i, pre = '', a = .6) => { const p = E.POP(P(t, t0, .9)); e.style.transform = `${pre}scale(${p.toFixed(3)}) ${flt(i, a)}`; e.style.opacity = CL(P(t, t0, .05)); return p; };
  const lineIn = (box, t, t0, d = .3) => { const p = E.OUT(P(t, t0, d)); box.firstElementChild.style.transform = `translateY(${((1 - p) * 105).toFixed(1)}%)`; };
  const lettersIn = (box, t, t0, stag = .04, d = .32) => { const ls = box._l || (box._l = [...box.children]); ls.forEach((s, i) => { const p = E.OUT(P(t, t0 + i * stag, d)); s.style.transform = `translateY(${((1 - p) * 105).toFixed(1)}%) rotateX(${((1 - p) * -75).toFixed(1)}deg)`; }); };
  const dash = (e, v) => { e.style.strokeDashoffset = (1 - CL(v)).toFixed(4); };
  const txt = (e, s) => { if (e._s !== s) { e._s = s; e.textContent = s; } };
  const circ = (e, x, y, r) => { e.style.width = e.style.height = (2 * r).toFixed(1) + 'px'; e.style.transform = `translate3d(${(x - r).toFixed(1)}px,${(y - r).toFixed(1)}px,0)`; };
  const speed = (f, t) => (f(t + 1 / 240) - f(t - 1 / 240)) * 2;

  /* ---------- camera ---------- */
  const HOLDS = [[0, WHIPS[0]], [SC.b2, WHIPS[1]], [SC.b3, SC.b4 - .25], [SC.b4, WHIPS[2]], [SC.b5, SC.b6 - .27], [SC.b6, D]];
  const dft = (u, a, b) => { const q = CL((u - a) / Math.max(.4, Math.min(4.5, b - a))); return .04 * q * (2 - q); };
  const drift = t => { for (let i = 0; i < HOLDS.length; i++) { const [a, b] = HOLDS[i]; if (t >= a && t <= b) return dft(t, a, b); const n = HOLDS[i + 1]; if (t > b && (!n || t < n[0])) { const gap = n ? n[0] - b : .27; return dft(b, a, b) * (1 - E.E3(P(t, b, gap))); } } return 0; };
  const whipP = t => { for (const w of WHIPS) if (t >= w && t < w + WH) return (t - w) / WH; return -1; };
  const hand = t => { const env = E.SIO(P(t, .75, .8)); return { x: env * (2.2 * Math.sin(TAU * TR * 3 / D) + 1.1 * Math.sin(TAU * TR * 7 / D + 1)), y: env * (2.6 * Math.sin(TAU * TR * 2 / D + 2) + 1.1 * Math.sin(TAU * TR * 9 / D)), rz: env * .28 * Math.sin(TAU * TR * 2 / D + .5), rx: env * .6 * Math.sin(TAU * TR * 3 / D + 1.3), ry: env * .6 * Math.sin(TAU * TR * 4 / D + .4) }; };
  const whipY = (t, w) => E.WHIP(P(t, w, WH)) * H;
  // the outgoing layout leaves up, the next arrives from below leaning back, and brakes flat on the downbeat
  const F = { 1: u => -whipY(u, WHIPS[0]), 2: u => u < WHIPS[1] ? H - whipY(u, WHIPS[0]) : -whipY(u, WHIPS[1]), 3: u => H - whipY(u, WHIPS[1]), 4: u => -whipY(u, WHIPS[2]), 5: u => H - whipY(u, WHIPS[2]) };
  const ON = { 1: t => t < SC.b2 + .02, 2: t => t >= WHIPS[0] && t < SC.b3 + .02, 3: t => t >= WHIPS[1] && t < SC.b4 + .45, 4: t => t >= SC.b4 - .02 && t < SC.b5 + .02, 5: t => t >= WHIPS[2] && t < SC.b6 + .47, 6: t => t >= SC.b6 - .02 };
  const placeGroups = t => { for (let k = 1; k <= 5; k++) { const g = el['g' + k], y = F[k](t), on = ON[k](t) && y > -H + 1 && y < H - 1; vis(g, on); if (!on) continue; const tilt = y > 0 ? 18 * (y / H) : -10 * (-y / H), bl = Math.min(9, Math.abs(speed(F[k], t)) * .23); g.style.transform = `perspective(700px) translateY(${y.toFixed(1)}px) rotateX(${tilt.toFixed(2)}deg)`; g.style.filter = bl > .4 ? `blur(${bl.toFixed(1)}px)` : ''; } vis(el.g6, ON[6](t)); };

  /* ---------- the food photo's path through the film ---------- */
  const C1 = { x: 212, y: 520, w: 206, h: 206, r: -5 }, C2 = { x: 195, y: 446, w: 292, h: 292, r: 0 }, C3 = { x: 62, y: 478, w: 44, h: 44, r: 0 }, C4 = { x: 195, y: 404, w: 232, h: 232, r: 0 };
  const mixG = (a, b, p) => ({ x: mix(a.x, b.x, p), y: mix(a.y, b.y, p), w: mix(a.w, b.w, p), h: mix(a.h, b.h, p), r: mix(a.r, b.r, p) });
  const clipGeo = t => {
    if (t < WHIPS[0]) { const p = E.HERO(P(t, B(1), 1.2)); return { ...C1, x: mix(560, C1.x, p), r: mix(-12, C1.r, p) }; }
    if (t < WHIPS[1]) return mixG(C1, C2, E.WHIP(P(t, WHIPS[0], WH)));
    if (t < SC.b4 - .02) return mixG(C2, C3, E.WHIP(P(t, WHIPS[1], WH)));
    if (t < WHIPS[2]) return mixG(C3, C4, E.AEX(P(t, SC.b4 + .02, .55)));
    return { ...C4, y: C4.y - whipY(t, WHIPS[2]) };
  };

  /* ---------- one frame ---------- */
  Intro.frame = t => {
    t = CL(t, 0, D); Intro.t = t; TR = t; if (!host) return;
    const hd = hand(t), wp = whipP(t), b = wp >= 0 ? Math.sin(Math.PI * wp) : 0, sc = 1 + drift(t) + (t >= SC.b6 ? .03 * E.SIO(P(t, SC.b6 + .2, 3)) : 0);
    el.cam.style.transform = `perspective(560px) rotateX(${(hd.rx + 5 * b).toFixed(3)}deg) rotateY(${hd.ry.toFixed(3)}deg) translate(${hd.x.toFixed(2)}px,${hd.y.toFixed(2)}px) rotate(${hd.rz.toFixed(3)}deg) scale(${(sc * (1 - .05 * b)).toFixed(4)})`;
    placeGroups(t);
    SH.forEach(o => { const par = wp >= 0 ? (o.z - 1) * -110 * b : 0, t0 = [0, .35, SC.b2 + .05, SC.b3 + .05, SC.b4 + .1, SC.b5 + .05, SC.b6 + .3][o.g], p = E.POP(P(t, t0 + o.i * .07, .9)); o.e.style.transform = `translate3d(${(6.5 * o.z * Math.sin(TAU * TR * 2 / D + o.n * 1.9)).toFixed(1)}px,${(9.4 * o.z * Math.sin(TAU * TR * 3 / D + o.n * 1.3) + par).toFixed(1)}px,0) rotate(${(12 * Math.sin(TAU * TR / D + o.n)).toFixed(2)}deg) scale(${p.toFixed(3)})`; });
    LT.forEach((e, i) => { e.style.transform = `translate(${(14 * Math.sin(TAU * TR * 2 / D + i)).toFixed(1)}px,${(18 * Math.sin(TAU * TR * 3 / D + i * 2)).toFixed(1)}px) scale(${(1 + .08 * Math.sin(TAU * TR * 2 / D + i)).toFixed(3)})`; });

    /* the stepper: the active step advances as each scene lands */
    if (vis(el.stp, t >= .5 && t < SC.b6 - .05)) { const ci = cardIn(t, .55), out = E.IN3(P(t, SC.b6 - .36, .3)); el.stp.style.transform = `translateX(-50%) translateY(${(ci.y * .5 - out * 90).toFixed(1)}px) perspective(600px) rotateX(${ci.rx.toFixed(2)}deg) scale(${ci.s.toFixed(4)})`; el.stp.style.opacity = ci.o;
      let k = 0; [SC.b2, SC.b3, SC.b4 + .1, SC.b5].forEach(a => { k += E.AEX(P(t, a - .12, .42)); }); const ch = el.stp._c || (el.stp._c = [...el.stp.querySelectorAll('.ch')]), i0 = Math.min(4, Math.floor(k)), f = k - i0, A0 = ch[i0], B0 = ch[Math.min(4, i0 + 1)];
      el.act.style.left = mix(A0.offsetLeft, B0.offsetLeft, f) + 'px'; el.act.style.width = mix(A0.offsetWidth, B0.offsetWidth, f) + 'px'; el.act.style.transform = `scaleY(${(1 - .1 * Math.sin(Math.PI * f)).toFixed(3)})`;
      ch.forEach((c, i) => { const ck = c.firstElementChild, on = CL(1 - Math.abs(k - i)), done = k >= i + .5 && i < Math.round(k); c.style.color = on > .5 ? '#fff' : done ? '#17141B' : 'rgba(20,18,22,.38)'; txt(ck, done ? '\u2713' : String(i + 1)); ck.style.background = done ? '#F0601C' : on > .5 ? 'rgba(255,255,255,.22)' : 'transparent'; ck.style.color = done || on > .5 ? '#fff' : ''; }); }

    /* 1 · Log it your way */
    if (t < SC.b2 + .02) {
      lineIn(el.g1a, t, .30); lineIn(el.g1b, t, .42);
      card(el.g1s, t, B(2) - .12, 3, .35); vis(el.g1s, t >= B(2) - .14);
      let di = 0; DISH.forEach((d, i) => { if (t >= DT(i) - .02) di = i; }); const dn = DISH[di][0], n = CL(Math.floor((t - DT(di)) / .04), 0, dn.length); txt(el.g1q, t < DT(0) ? '' : dn.slice(0, n)); el.g1car.style.opacity = (n < dn.length || Math.floor(t * 3.7) % 2 === 0) ? 1 : 0;
      pop(el.g1c, t, DT(di) + .38, 9, 'translateX(-50%) '); txt(el.g1c, DISH[di][2]);
      [B(4), B(4.6), B(5.2), B(8)].forEach((a, i) => { const q = el['g1q' + i]; pop(q, t, a, 20 + i, `rotate(${q.dataset.r}deg) `); });
      MODES.forEach((m, i) => { const e = el['g1m' + i], hot = i === 3 ? E.SIO(P(t, B(13) - .08, .14)) : 0, clk = i === 3 ? Math.sin(Math.PI * P(t, B(13) - .09, .16)) : 0; pop(e, t, MT(i), 30 + i, '', .5); e.style.transform += ` scale(${(1 - clk * .08).toFixed(3)})`; e.classList.toggle('hot', hot > .5); });
    }
    /* 2 · Or just snap it */
    if (ON[2](t)) {
      lettersIn(el.g2a, t, SC.b2 - .14); lettersIn(el.g2b, t, SC.b2 + .06);
      [[B(17), -6], [B(18), 5]].forEach((k, i) => pop(el['g2c' + i], t, k[0], 12 + i, `rotate(${k[1]}deg) `));
      pop(el.g2t, t, B(19), 15, 'translateX(-50%) '); lineIn(el.g2n, t, B(20));
    }
    /* 3 · Know what's left today */
    if (ON[3](t)) {
      lineIn(el.g3a, t, SC.b3 - .12); lineIn(el.g3b, t, SC.b3);
      card(el.g3h, t, SC.b3 - .14, 4, .4); const cnt = E.OUT(P(t, SC.b3 + .3, 1.3)); txt(el.g3n, Math.round(mix(1600, 1233, cnt)).toLocaleString('en-US')); dash(el.g3arc, cnt * .23);
      card(el.g3m, t, SC.b3 - .04, 5, .3);
      [33, 77, 38].forEach((v, i) => { const t0 = B(24 + i * .5); pop(el['g3t' + i], t, t0, 6 + i, '', .4); const f = E.OUT(P(t, t0 + .1, 1.1)); txt(el['g3v' + i], String(Math.round(v * f))); dash(el['g3r' + i], f * [.54, .43, .62][i]); });
      pop(el.g3w, t, B(26), 10, '', .5); pop(el.g3l, t, B(27), 11, '', .5); el.g3lb.style.transform = `scaleX(${(.62 * E.OUT(P(t, B(27) + .1, .9))).toFixed(3)})`;
      const clk = Math.sin(Math.PI * P(t, B(29) - .09, .16)); pop(el.g3p, t, B(28), 12, 'translateX(-50%) '); el.g3p.style.transform += ` scale(${(1 - clk * .07).toFixed(3)})`;
    }
    /* 4 · Should I eat this? */
    if (ON[4](t)) {
      lettersIn(el.g4a, t, SC.b4 + .1); lettersIn(el.g4b, t, SC.b4 + .28);
      pop(el.g4v, t, B(33), 14, 'translateX(-50%) '); lineIn(el.g4n, t, B(34));
      [0, 1, 2].forEach(i => { const p = E.OUT(P(t, B(35 + i), .45)); el['g4r' + i].style.transform = `translate3d(${((1 - p) * 60).toFixed(1)}px,0,0) ${flt(16 + i, .3)}`; el['g4r' + i].style.opacity = CL(P(t, B(35 + i), .12)); });
    }
    /* 5 · Your labs guide your plate */
    if (ON[5](t)) {
      lettersIn(el.g5a, t, SC.b5 - .14); lettersIn(el.g5b, t, SC.b5, .025);
      card(el.g5c, t, SC.b5 - .14, 5, .35);
      [0, 1, 2].forEach(i => { const p = E.OUT(P(t, B(40 + i), .4)); el['g5r' + i].style.transform = `translate3d(0,${((1 - p) * 18).toFixed(1)}px,0)`; el['g5r' + i].style.opacity = CL(P(t, B(40 + i), .1)); });
      const sp = P(t, B(43), .7); el.g5scan.style.transform = `translate3d(0,${(E.SIO(sp) * 196).toFixed(1)}px,0)`; el.g5scan.style.opacity = sp > 0 && sp < 1 ? Math.sin(Math.PI * sp) : 0;
      pop(el.g5x0, t, B(43.5), 20, '', .4); pop(el.g5x1, t, B(44.5), 21, '', .4);
      const m0 = E.AEX(P(t, B(44) + .02, .45)), m1 = E.AEX(P(t, B(45) + .02, .45)); txt(el.g5n, String(Math.round(mix(25, 20, m0)))); el.g5b0.style.transform = `scaleX(${mix(.78, .58, m0).toFixed(3)})`;
      txt(el.g5w, m1 > .5 ? 'Go easy' : 'Okay'); el.g5w.style.color = m1 > .5 ? 'var(--warn)' : 'var(--good)'; el.g5b1.style.transform = `scaleX(${mix(.7, .3, m1).toFixed(3)})`; el.g5b1.style.background = m1 > .5 ? 'var(--warn)' : 'var(--good)';
      lineIn(el.g5n2, t, B(46));
    }
    /* 6 · the mark */
    if (ON[6](t)) {
      const p = E.HERO(P(t, SC.b6 + .12, 1.2)); el.g6m.style.transform = `scale(${mix(.3, 1, p).toFixed(3)}) rotate(${((1 - Math.min(1, p)) * -30).toFixed(2)}deg) ${flt(2, .5)}`; el.g6m.style.opacity = CL(P(t, SC.b6 + .12, .08));
      dash(el.mk1, E.E3(P(t, SC.b6 + .3, .55))); dash(el.mk2, E.OUT(P(t, SC.b6 + .7, .45)));
      lettersIn(el.g6n, t, SC.b6 + .5, .05, .4);
      const ws = el.g6t._w || (el.g6t._w = [...el.g6t.children]); ws.forEach((w, i) => { const q = E.POP(P(t, B(50 + i), .9)); w.style.transform = `translateY(${((1 - q) * 26).toFixed(1)}px)`; w.style.opacity = CL(P(t, B(50 + i), .08)); });
    }
    const gb = P(t, B(53), .6); el.go.style.opacity = CL(gb * 3).toFixed(3); el.go.style.transform = `translate3d(0,${((1 - E.OUT(gb)) * 30).toFixed(1)}px,0)`; el.go.style.pointerEvents = gb > .5 ? 'auto' : 'none';

    /* the colour fills: ink floods from the tapped pill, orange from the centre */
    const f1 = t >= SC.b4 - .25 && t < SC.b4 + .45, f2 = t >= SC.b6 - .27 && t < SC.b6 + .47;
    if (vis(el.fill, f1 || f2)) { if (f1) { el.fill.style.background = '#17141B'; circ(el.fill, 195, 772, mix(10, 1100, E.AEX(P(t, SC.b4 - .25, .5)))); el.fill.style.opacity = 1 - E.SIO(P(t, SC.b4 + .08, .2)); } else { el.fill.style.background = '#F0601C'; circ(el.fill, 195, 420, mix(10, 1100, E.AEX(P(t, SC.b6 - .27, .52)))); el.fill.style.opacity = 1 - E.SIO(P(t, SC.b6 + .08, .2)); } }

    /* the photo */
    if (vis(el.clip, t >= B(1) && t < SC.b5 - .02)) {
      const g = clipGeo(t), s = g.w / 292, in4 = t >= SC.b4;
      el.clip.style.transform = `translate3d(${(g.x - 146).toFixed(1)}px,${(g.y - 146).toFixed(1)}px,0) rotate(${g.r.toFixed(2)}deg) scale(${s.toFixed(4)}) ${t < WHIPS[0] || (t >= SC.b2 && t < WHIPS[1]) || (in4 && t < WHIPS[2]) ? flt(1, .5) : ''}`;
      el.clip.style.borderRadius = Math.min(70, 34 / Math.max(.2, s)).toFixed(1) + 'px';
      const bl = wp >= 0 ? Math.min(8, b * 7) : 0; el.clip.style.filter = bl > .4 ? `blur(${bl.toFixed(1)}px)` : '';
      // the picture changes with each dish typed: the new one pushes up from below
      for (let i = 1; i < DISH.length; i++) { const p = t >= WHIPS[0] ? 0 : E.OUT(P(t, DT(i), .32)); el['clp' + i].style.transform = `translate3d(0,${((1 - p) * 101).toFixed(1)}%,0)`; }
      el.clvf.style.opacity = E.SIO(P(t, SC.b2 + .05, .25)) * (1 - E.SIO(P(t, WHIPS[1], .2)));
      const fp = P(t, B(15), .42); el.clflash.style.opacity = fp > 0 && fp < 1 ? ((1 - E.OUT(fp)) * .9).toFixed(3) : 0;
      let sp = P(t, B(15) + .12, 1.1), sv = sp > 0 && sp < 1; if (!sv && in4) { sp = P(t, B(32), .7); sv = sp > 0 && sp < 1; } el.clscan.style.transform = `translate3d(0,${(E.SIO(sp) * 292).toFixed(1)}px,0)`; el.clscan.style.opacity = sv ? Math.sin(Math.PI * sp) ** .5 : 0;
      el.clhalf.style.transform = `scaleX(${in4 ? E.AEX(P(t, B(33) + .08, .45)).toFixed(3) : 0})`;
    }
    /* the ring that pulses on the photo while it is read */
    const rp = P(t, B(32), .9); if (vis(el.ring, rp > 0 && rp < 1)) { circ(el.ring, C4.x, C4.y, mix(40, 170, E.OUT(rp))); el.ring.style.opacity = (1 - rp).toFixed(3); }

    /* the dot: the play button flies to the search button, as the first move */
    if (vis(el.dot, t < B(2) + .4)) { const p = E.AEX(P(t, .04, .62)), land = cardIn(t, B(2) - .12); circ(el.dot, mix(195, 335, p), mix(422, 315, p) + (t > B(2) - .14 ? land.y : 0), mix(34, 17, p)); el.dot.style.opacity = 1 - E.SIO(P(t, B(2) + .15, .2)); }
    /* "Logged" */
    const lg = P(t, B(13) - .02, .9); if (vis(el.toast, lg > 0 && t < WHIPS[0] + .1)) { el.toast.style.transform = `translate3d(-50%,${((1 - E.POP(lg)) * 20).toFixed(1)}px,0) scale(${mix(.7, 1, E.POP(lg)).toFixed(3)})`; el.toast.style.opacity = CL(lg * 8); }

    /* the finger */
    let cx = 0, cy = 0, co = 0, cp = 0; const tap = (t0, from, to, at) => { if (t < t0 || t > at + .42) return; const p = E.AEX(P(t, t0, at - t0 - .04)), q = E.EXIN(P(t, at + .12, .3)); cx = mix(from[0], to[0], p) + q * 40; cy = mix(from[1], to[1], p) + q * 70; co = CL(P(t, t0, .15)) * (1 - q); cp = Math.sin(Math.PI * P(t, at - .05, .16)); };
    tap(B(11.6), [330, 610], [318, 748], B(13) - .05); tap(B(27.8), [320, 640], [200, 772], B(29) - .05);
    if (vis(el.cur, co > .01)) { el.cur.style.opacity = co.toFixed(3); el.cur.style.transform = `translate3d(${cx.toFixed(1)}px,${cy.toFixed(1)}px,0) scale(${(1 - cp * .2).toFixed(3)})`; el.cur.firstChild.style.transform = `scale(${(1 + cp * 1.2).toFixed(3)})`; el.cur.firstChild.style.opacity = (cp * .6).toFixed(3); }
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
    host.querySelectorAll('[id]').forEach(n => { el[n.id.replace(/^iv-/, '')] = n; });
    el.mk1 = host.querySelector('.mk1'); el.mk2 = host.querySelector('.mk2');
    const cnt = {}; SH = [...host.querySelectorAll('.iv-sh')].map((e, n) => { const z = +e.dataset.z, g = +e.dataset.g; if (z > 1.2 || z < .8) e.style.filter = `blur(${(z > 1.2 ? (z - 1.2) * 5 : (.8 - z) * 3).toFixed(1)}px)`; cnt[g] = (cnt[g] || 0) + 1; return { e, z, g, n, i: cnt[g] - 1 }; });
    LT = [...host.querySelectorAll('.iv-lite')];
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
