'use strict';
/* The intro film, v3. Built in code, not a video file: every style is computed from the time t in Intro.frame(t),
   with no CSS animations and no state between frames, so it can be sought and checked frame by frame.
   The language follows the reference Lorei named (a typed-line product film): a bright field with a soft colour haze,
   a sentence typed live, one large thing on screen at a time, and each thing turning into the next one
   (the word pill becomes the add button, the button becomes the search field, the search becomes a wall of food,
   one photo becomes the scan, the scan becomes the logged pill, the pill becomes today's number, and so on).
   No numbered steps, no title-and-cards layouts. Sound is one pre-mixed track (build/intro_mix.py lays the music bed
   and the sounds on Intro.events(), the same times the motion uses), played through Web Audio on one clock.
   Plays once (S.introSeen < Intro.V), then hands over to the tap-through tour. Bump Intro.V to show it again. */
const Intro = { V: 3, t: 0, on: false, raf: 0, hold: false };
(() => {
  const CL = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, TAU = Math.PI * 2;
  const D = 31; Intro.T = D;
  function bez(x1, y1, x2, y2) { return x => { if (x <= 0) return 0; if (x >= 1) return 1; let lo = 0, hi = 1, t = x; for (let i = 0; i < 22; i++) { t = (lo + hi) / 2; const xx = 3 * (1 - t) * (1 - t) * t * x1 + 3 * (1 - t) * t * t * x2 + t * t * t; if (xx < x) lo = t; else hi = t; } return 3 * (1 - t) * (1 - t) * t * y1 + 3 * (1 - t) * t * t * y2 + t * t * t; }; }
  function aex(m, k) { const Dn = Math.pow(2, k) - 1; return t => { if (t <= 0) return 0; if (t >= 1) return 1; return t < m ? m * (Math.pow(2, k * t / m) - 1) / Dn : 1 - (1 - m) * (Math.pow(2, k * (1 - t) / (1 - m)) - 1) / Dn; }; }
  function spring(z, w, dur) { const wd = w * Math.sqrt(1 - z * z); return x => { if (x <= 0) return 0; if (x >= 1) return 1; const t = x * dur; return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + (z * w / wd) * Math.sin(wd * t)); }; }
  const E = { AEX: aex(.42, 11), BRAKE: bez(.10, .23, .10, .90), OUT: x => x >= 1 ? 1 : 1 - Math.pow(2, -10 * x), EXIN: x => x <= 0 ? 0 : Math.pow(2, 10 * x - 10), IN3: x => x * x * x, E3: x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2, SIO: x => -(Math.cos(Math.PI * x) - 1) / 2, HERO: spring(.52, 10.5, 1.2), POP: spring(.45, 12.8, .9) };
  const P = (t, t0, d) => CL((t - t0) / d);
  const W = 390, H = 844;
  // the timeline, in seconds; the music is 120 BPM so everything sits on a half-second grid
  const T = { slot: [1, 2, 3], aOut: 4, click1: 5, dish: [5.15, 6, 7], wall: 8, pick: 9, lnC: 9.5, shut: 10.5, tag: [11.5, 12], log: 12.5, left: 13, blob: 14, watch: 15.5, sod: 16, dOut: 16.5, lnE: 16.6, btn: 17.5, click2: 18, verdict: 19, land: 19.5, rows: [20, 20.5, 21], eOut: 21.5, card: 22.5, fx: [23.5, 25.5], row1: 24.5, fOut: 26.5, drop: 27, words: [27, 27.5, 28], lock: 28.5, tag2: 29, go: 29.5 };
  const C = { ink: '#17141B', grey: '#6B6E79', or: '#F0601C', blue: '#3E7BE8', green: '#1F9D73', amber: '#C77700', red: '#D3382F' };
  const LN = {
    A: [['Meet your']],
        C: [['or just '], ['snap it.', C.or]],
    N: [['kcal left today']],
    E: [['Not sure about\n'], ['a food?', C.or]],
    V: [['30 g', C.amber], [' fits your day']],
    P: [['Chicharon, 60 g pack']],
    R: [['How much of each fits today']],
    F: [['Got '], ['lab results?', C.green]],
    Z: [['Set against official ranges.\nA guide, not a diagnosis.']],
  };
  const len = k => LN[k].reduce((n, s) => n + s[0].length, 0);
  const SLOT = [['food diary', 'bowl', C.or, '#FDE9DD'], ['meal scanner', 'camera', C.blue, '#E3EDFD'], ['health guide', 'heart', C.green, '#E0F4EC']];
  const DISH = ['bibimbap', 'jollof rice', 'sinigang'];
  const WALL = ['pho-ga', 'sushi', 'chana-masala', 'falafel', 'nasi-lemak', 'bibimbap', 'shakshuka', 'sinigang-na-bangus', 'jollof-rice', 'tonkotsu-ramen', 'ceviche', 'samosa', 'beef-rendang', 'tteokbokki', 'hummus', 'gado-gado', 'pepperoni-pizza', 'chicken-satay', 'idli', 'lechon'];
  const PICK = 7, WPH = [0, 25, -40, 10];
  const BARS = [['Protein', '33 / 61 g', .54, '#E4506A', '#F58CA0'], ['Carbs', '77 / 180 g', .43, '#F0A63A', '#F8C873'], ['Fat', '38 / 61 g', .62, '#3E96E8', '#7DBBF4']];
  const VERD = [['Eat it', C.green, '#DFF4EB'], ['Skip it', C.red, '#FCE4E1'], ['Have half', C.amber, '#FFF1D6']], VT = [T.verdict + .05, T.verdict + .25, T.land];
  const ROWS = [['chicharon', 'Chicharon', 'half a pack', C.amber], ['milk-tea', 'Milk tea', 'skip it today', C.red], ['banana', 'Saging', 'go ahead, 1 piece', C.green]];
  const LAB = [['Uric acid', '7.4', 'mg/dL', 'High', C.red, '#FCE4E1', .40, .80], ['HbA1c', '5.9', '%', 'Borderline', C.amber, '#FFF1D6', .42, .66]];
  const WORDS = ['Free.', 'Private.', 'Yours.'];
  const BC = [3, 1, 2, 1, 4, 1, 1, 3, 2, 1, 1, 4, 2, 1, 3, 1, 2, 4, 1, 1, 3, 2, 1, 4, 1, 2];   // barcode bar widths

  /* ---------- sound events: the same times the motion uses ---------- */
  Intro.events = () => {
    const ev = [], e = (t, k, n) => ev.push({ t: +t.toFixed(3), ev: k, n: n || '' }), keys = (t0, n, cps) => { for (let i = 0; i < n; i++) e(t0 + i * cps, 'type'); };
    e(0, 'hero_click'); keys(.3, len('A'), .04); T.slot.forEach(t => e(t, 'pop'));
    e(T.aOut - .05, 'whoosh_soft'); e(T.aOut + .4, 'word');
    e(T.click1, 'hero_click'); e(T.click1 + .03, 'sub', 'open'); keys(T.dish[0], DISH[0].length, .05); e(T.click1 + .4, 'word'); e(T.click1 + .52, 'word');
    e(T.dish[1] - .16, 'tick'); keys(T.dish[1], DISH[1].length, .05); e(T.dish[2] - .2, 'blink'); e(T.dish[2], 'word'); e(T.dish[2] + .5, 'tick_final');
    e(T.wall - .2, 'sub', 'whip'); [0, 1, 2, 3].forEach(r => e(T.wall + .1 + r * .07, 'pop_soft'));
    e(T.pick, 'hero_click'); e(T.pick + .02, 'whoosh_air'); keys(T.lnC, len('C'), .04);
    e(T.lnC + .5, 'pop'); e(T.shut, 'shutter'); e(T.shut + .12, 'load'); T.tag.forEach(t => e(t, 'tick')); e(T.log, 'morph', 'half'); e(T.log + .45, 'land');
    e(T.left + .08, 'word_deep'); keys(T.left + .3, len('N'), .03);
    e(T.blob - .05, 'sub', 'whip'); e(T.blob + .95, 'tick'); e(T.blob + 1.05, 'tick'); e(T.blob + 1.15, 'tick_final'); e(T.watch, 'pop'); e(T.sod, 'pop');
    e(T.watch - .08, 'sub', 'whip'); e(T.watch + .1, 'land'); e(T.dOut, 'tick'); keys(T.dOut + .3, len('E'), .027);
    e(T.btn, 'pop'); e(T.click2, 'hero_click'); e(T.click2 + .08, 'morph', 'curve'); e(T.click2 + .3, 'morph', 'curve');
    e(VT[0], 'tick'); e(VT[1], 'tick'); e(VT[2], 'stamp'); keys(T.land + .1, len('V'), .03);
    e(T.rows[0], 'pop'); e(T.rows[1], 'pop'); e(T.rows[2], 'tick_final');
    e(T.eOut - .27, 'riser_to', 'zoom'); keys(T.eOut + .15, len('F'), .03);
    e(T.card, 'fling'); e(T.card + .35, 'blink'); e(T.fx[0], 'pop'); e(T.row1, 'tick'); e(T.row1 + .25, 'pop_soft'); e(T.fx[1], 'pop'); e(T.fx[1] + .2, 'texture');
    e(T.fOut, 'sweep'); e(T.drop - .27, 'riser_to', 'drop'); e(T.drop, 'fill', 'brand'); e(T.drop, 'drop');
    T.words.forEach(t => e(t, 'word_deep')); e(T.lock, 'land'); [0, 1, 2, 3].forEach(i => e(T.lock + .22 + i * .05, 'word'));
    [0, 1, 2].forEach(i => e(T.tag2 + i * .1, 'word')); [0, 1, 2, 3, 4, 5].forEach(i => e(T.lock + .1 + i * .08, 'pop_soft')); e(T.go, 'open');
    return ev.sort((a, b) => a.t - b.t);
  };

  /* ---------- markup ---------- */
  const G = { search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>', mic: '<rect x="9" y="3.5" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/>', bar: '<path d="M4 6v12M7.5 6v12M10 6v12M14 6v12M16.5 6v12M20 6v12"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', watch: '<rect x="7" y="6.5" width="10" height="11" rx="3"/><path d="M9.5 6.5l.6-3h3.8l.6 3M9.5 17.5l.6 3h3.8l.6-3"/>', play: '<path d="M8.5 5.5v13l10.5-6.5z" fill="currentColor" stroke="none"/>' };
  const gl = n => `<svg viewBox="0 0 24 24">${G[n] || (typeof GLY !== 'undefined' && GLY[n]) || ''}</svg>`;
  const MARK = c => `<svg viewBox="0 0 48 48" fill="none" stroke="${c}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"><path class="mk1" pathLength="1" stroke-dasharray="1" d="M38 14a17 17 0 1 0 4 10"/><path class="mk2" pathLength="1" stroke-dasharray="1" d="M17 24l6 6 18-19"/></svg>`;
  const HAND = '<svg viewBox="0 0 32 32"><path d="M11 3.5c1.4 0 2.5 1.1 2.5 2.5v7.2l.6-.1c1.2-.2 2.3.5 2.7 1.5.4-.2.8-.3 1.2-.3 1.2 0 2.2.8 2.5 1.9.3-.1.6-.2 1-.2 1.4 0 2.5 1.1 2.5 2.5v4.5c0 4-3.1 7-7 7h-2.2c-2.3 0-4.4-1.1-5.7-3l-4.3-6.2c-.7-1-.5-2.4.5-3.2 1-.7 2.3-.6 3.1.3l.6.7V6c0-1.4 1.1-2.5 2.500-2.500z" fill="#fff" stroke="#17141B" stroke-width="1.7" stroke-linejoin="round"/></svg>';
  const tiles = list => list.map(([x, y, w, col, z, g]) => `<div class="gv-sh" data-z="${z}" style="left:${x - w / 2}px;top:${y - w / 2}px;width:${w}px;height:${w}px;border-radius:${(w * .27).toFixed(0)}px;color:${col === '#FBF4EA' ? '#F0601C' : '#fff'};background:linear-gradient(155deg,color-mix(in srgb,${col},#fff 30%),${col} 48%,color-mix(in srgb,${col},#000 16%));box-shadow:inset 0 1px .5px rgba(255,255,255,.6),inset 0 -3px 6px rgba(0,0,0,.12),0 ${9 * z}px ${14 * z}px rgba(20,18,22,.24)"><b></b>${gl(g)}</div>`).join('');
  let bcx = 0; const BCH = BC.map((w, i) => { const x = bcx; bcx += w * 4 + 5; return [x, w * 4, i]; });
  const html = () => `
<div class="gv-stage" id="gv-stage"><div class="gv-cam" id="gv-cam">
 <div class="gv-bg"><i id="gv-m0"></i><i id="gv-m1"></i><i id="gv-m2"></i></div>
 <div class="gv-ln" id="gv-lnA" style="left:36px;top:336px"></div>
 ${SLOT.map((s, i) => `<div class="gv-slot" id="gv-sl${i}" style="left:112px;top:393px"><span style="color:${s[2]}">${s[0]}</span></div>`).join('')}
 <div class="gv-cp" id="gv-capB" style="left:36px;top:498px"><div><span>Type it or say it,</span></div><div><span>in <b>any language.</b></span></div></div>
 <div class="gv-wall" id="gv-wall">${WALL.map((n, k) => `<div class="gv-wt" id="gv-w${k}" style="background-image:url(img/food/${n}.jpg)"></div>`).join('')}</div>
 <div class="gv-mb" id="gv-mb"><div class="mb-or" id="gv-mbor"></div>${SLOT.map((s, i) => `<em class="mb-ic" id="gv-ic${i}" style="color:${s[2]}">${gl(s[1])}</em>`).join('')}<div class="mb-lb" id="gv-mblb"><b>+</b> Add food</div>
  <div class="mb-s" id="gv-mbs">${gl('search')}<span id="gv-mbq"></span><i class="gv-car" id="gv-mbcar"></i><em id="gv-mbmic">${gl('mic')}<u>${[0, 1, 2, 3, 4].map(i => `<i id="gv-wv${i}"></i>`).join('')}</u></em></div></div>
 <div class="gv-ln" id="gv-lnC" style="left:36px;top:150px"></div>
 <div class="gv-clip" id="gv-clip"><div class="gv-ph" style="background-image:url(img/food/sinigang-na-bangus.jpg)"></div><div class="gv-vf" id="gv-vf"><i></i><i></i><i></i><i></i></div><div class="gv-scan" id="gv-cscan"></div><div class="gv-flash" id="gv-flash"></div></div>
 <div class="gv-tag" id="gv-tg0" style="left:22px;top:572px"><b>Sinigang na bangus</b><small>350 g</small></div>
 <div class="gv-tag" id="gv-tg1" style="left:206px;top:282px"><b>Bangus</b><small>1 slice</small></div>
 <div class="gv-sb" id="gv-sb"><i></i></div>
 <div class="gv-lp" id="gv-lp"><i id="gv-lpi" style="background-image:url(img/food/sinigang-na-bangus.jpg)"></i><span id="gv-lpt"><b>367</b> kcal</span><em id="gv-lpc">${gl('check')}</em></div>
 <div class="gv-num" id="gv-num" style="top:300px"><span id="gv-numv">1,600</span></div>
 <div class="gv-ln gv-md gv-c" id="gv-lnN" style="top:452px"></div>
 ${BARS.map((b, i) => `<div class="gv-bar" id="gv-b${i}" style="background:color-mix(in srgb,${b[3]},#fff 80%)"><i id="gv-bf${i}" style="background:linear-gradient(90deg,${b[3]},${b[4]})"></i><b id="gv-bn${i}">${b[0]}</b><small id="gv-bv${i}">${b[1]}</small></div>`).join('')}
 <div class="gv-wm" id="gv-wm"><i id="gv-wmf"></i><div id="gv-wma">${gl('watch')}<b>1,787</b><small>kcal burned,<br>from your watch</small></div><div id="gv-wmb"><b>Sodium limit</b><small>62%</small></div></div>
 <div class="gv-ln" id="gv-lnE" style="left:36px;top:346px"></div>
 <div class="gv-bc" id="gv-bc" style="left:${(390 - bcx + 5) / 2}px;top:330px;width:${bcx - 5}px">${BCH.map(b => `<i id="gv-bc${b[2]}" style="left:${b[0]}px;width:${b[1]}px"></i>`).join('')}</div>
 <div class="gv-ln gv-xs gv-c" id="gv-lnP" style="top:540px"></div>
 <div class="gv-ln" id="gv-lnF" style="left:36px;top:372px"></div>
 <div class="gv-mc" id="gv-mc"><div class="mc-or" id="gv-mcor"></div><em class="mc-ic" id="gv-ebi">${gl('bar')}</em>
  ${VERD.map((v, i) => `<div class="gv-vw" id="gv-vw${i}"><span style="color:${v[1]}">${v[0]}</span></div>`).join('')}
  ${ROWS.map((r, i) => `<div class="mc-l mc-fd" id="gv-fd${i}"><i style="background-image:url(img/food/${r[0]}.jpg)"></i><b>${r[1]}</b><small style="color:${r[3]}">${r[2]}</small></div>`).join('')}
  ${LAB.map((r, i) => `<div class="mc-l mc-lv" id="gv-lb${i * 2}"><small>${r[0]}</small><b>${r[1]}<u> ${r[2]}</u></b><em style="color:${r[4]};background:${r[5]}">${r[3]}</em><div class="lb-tr"><i></i><s id="gv-mk${i}" style="background:${r[4]}"></s></div></div>`).join('')}
  <div class="mc-l mc-fx" id="gv-lb1"><small>So go easy on</small><b>sardinas, atay, isaw</b></div>
  <div class="mc-l mc-lv" id="gv-lb3"><small>Added sugar limit</small><b><s>25</s> <span id="gv-fxn">25</span><u> g a day</u></b></div>
 </div>
 <div class="gv-ln gv-md gv-c" id="gv-lnV" style="top:482px"></div>
 <div class="gv-ln gv-sm gv-c" id="gv-lnR" style="top:512px"></div>
 <div class="gv-ln gv-xs gv-c" id="gv-lnZ" style="top:512px"></div>
 <div class="gv-fill" id="gv-fill"></div>
 <div class="gv-G gv-end" id="gv-gG"><div class="gv-flood"></div><div class="gv-lite"></div>
  ${tiles([[66, 232, 46, '#FBF4EA', 1, 'bowl'], [330, 204, 36, '#17141B', .7, 'camera'], [342, 420, 50, '#FBF4EA', 1.1, 'bar'], [46, 500, 34, '#17141B', .7, 'flask'], [72, 656, 60, '#FBF4EA', 1.5, 'leaf'], [328, 640, 42, '#17141B', 1, 'watch']])}
  ${WORDS.map((w, i) => `<div class="gv-word${i === 2 ? ' gv-ser' : ''}" id="gv-wd${i}">${w}</div>`).join('')}
  <div class="gv-mark" id="gv-mark" style="left:143px;top:292px">${MARK('#F0601C')}</div>
  <div class="gv-name" id="gv-name" style="top:412px">${[...'Kain'].map(c => `<i>${c}</i>`).join('')}</div>
  <div class="gv-tg" id="gv-tg" style="top:500px"><span>Free.</span> <span>Private.</span> <span class="gv-ser">Yours.</span></div>
 </div>
 <div class="gv-ring" id="gv-ring"></div>
 <div class="gv-dot" id="gv-dot"></div>
 <div class="gv-cur" id="gv-cur">${HAND}</div>
</div></div>
<div class="iv-gate" id="gv-gate"><button data-act="intro-start" aria-label="Play the intro"><em>${gl('play')}</em></button><b>Meet Kain</b><small>31 seconds, with sound</small></div>
<button class="iv-go" id="gv-go" data-act="intro-done">Show me around</button>
<button class="iv-skip" data-act="intro-done">Skip</button>`;

  /* ---------- helpers ---------- */
  const el = {}; let host = null, TR = 0, SH = [];
  const vis = (e, on) => { const s = e.style; if ((s.display === 'none') === on) s.display = on ? '' : 'none'; return on; };
  const flt = (i, a = 1) => `translate3d(${(a * 2.6 * Math.sin(TAU * TR * 2 / D + i * 1.7)).toFixed(2)}px,${(a * 3.7 * Math.sin(TAU * TR * 3 / D + i * 2.3)).toFixed(2)}px,0) rotateX(${(a * 2.4 * Math.sin(TAU * TR * 2 / D + i)).toFixed(3)}deg) rotateY(${(a * 3 * Math.sin(TAU * TR * 3 / D + i * .7)).toFixed(3)}deg)`;
  const pop = (e, t, t0, i, pre = '', a = .6) => { const p = E.POP(P(t, t0, .9)); e.style.transform = `${pre}scale(${p.toFixed(3)}) ${flt(i, a)}`; e.style.opacity = CL(P(t, t0, .05)); return p; };
  const dash = (e, v) => { e.style.strokeDashoffset = (1 - CL(v)).toFixed(4); };
  const txt = (e, s) => { if (e._s !== s) { e._s = s; e.textContent = s; } };
  const box = (e, g) => { const s = e.style; s.width = g.w.toFixed(1) + 'px'; s.height = g.h.toFixed(1) + 'px'; s.borderRadius = g.r.toFixed(1) + 'px'; s.transform = `translate3d(${g.x.toFixed(1)}px,${g.y.toFixed(1)}px,0)`; };
  const mixB = (a, b, p) => ({ x: mix(a.x, b.x, p), y: mix(a.y, b.y, p), w: mix(a.w, b.w, p), h: mix(a.h, b.h, p), r: mix(a.r, b.r, p) });
  const grow = (g, k) => ({ x: g.x - g.w * (k - 1) / 2, y: g.y - g.h * (k - 1) / 2, w: g.w * k, h: g.h * k, r: g.r * k });
  const circ = (e, x, y, r) => box(e, { x: x - r, y: y - r, w: 2 * r, h: 2 * r, r });
  // a line typed live: n characters shown, with a caret while it types and for a moment after
  const typed = (e, k, t, t0, cps = .04, hold = .5) => { const L = len(k), n = t < t0 ? 0 : CL(Math.floor((t - t0) / cps) + 1, 0, L), end = t0 + L * cps, car = t >= t0 - .05 && (t < end || (t < end + hold && Math.floor((t - end) * 3.4) % 2 === 0)), key = n + (car ? 'c' : ''); if (e._k !== key) { e._k = key; let h = '', left = n; for (const [s, c] of LN[k]) { if (left <= 0) break; const part = s.slice(0, left); left -= s.length; h += c ? `<b style="color:${c}">${part}</b>` : part; } e.innerHTML = h + (car ? '<i class="gv-car"></i>' : ''); } return n; };
  // a line leaves by motion: up, with blur, never a plain fade
  const lineOut = (e, t, t0, pre = '') => { const q = E.IN3(P(t, t0, .26)); e.style.transform = `${pre}translate3d(0,${(-30 * q).toFixed(1)}px,0)`; e.style.filter = q > .02 ? `blur(${(9 * q).toFixed(1)}px)` : ''; e.style.opacity = (1 - q * q).toFixed(3); return vis(e, t < t0 + .26); };
  const rise = (e, t, t0, d = .3) => { e.firstElementChild.style.transform = `translateY(${((1 - E.OUT(P(t, t0, d))) * 105).toFixed(1)}%)`; };
  // a whole section leaves by the camera pushing through it
  const slot = (e, t, tIn, tOut) => { if (!vis(e, t >= tIn - .02 && t < tOut + .22)) return; e.style.transform = `translate3d(0,${((1 - E.OUT(P(t, tIn, .3))) * 110 - E.IN3(P(t, tOut, .2)) * 110).toFixed(1)}%,0)`; };
  const zoomOut = (g, t, t0) => { const q = E.IN3(P(t, t0, .34)); g.style.transform = `scale(${(1 + 1.5 * q).toFixed(3)})`; g.style.filter = q > .02 ? `blur(${(14 * q).toFixed(1)}px)` : ''; g.style.opacity = (1 - q * q).toFixed(3); };

  /* ---------- camera ---------- */
  const drift = t => t < T.fOut ? .05 * t / T.fOut : t < T.drop ? .05 * (1 - E.E3(P(t, T.fOut, .5))) : .04 * E.SIO(P(t, T.drop, 3.5));
  const punch = t => [T.click1, T.dish[1], T.dish[2], T.shut, T.land].reduce((a, t0) => a + (t >= t0 ? .045 * (1 - E.BRAKE(P(t, t0, .45))) : 0), 0);
  const hand = t => { const env = E.SIO(P(t, .6, .8)); return { x: env * (2.2 * Math.sin(TAU * TR * 3 / D) + 1.1 * Math.sin(TAU * TR * 7 / D + 1)), y: env * (2.6 * Math.sin(TAU * TR * 2 / D + 2) + 1.1 * Math.sin(TAU * TR * 9 / D)), rz: env * .25 * Math.sin(TAU * TR * 2 / D + .5) }; };

  /* ---------- geometry of the things that turn into each other ---------- */
  const G0 = { x: 36, y: 397, w: 64, h: 46, r: 23 }, G1 = { x: 70, y: 380, w: 250, h: 84, r: 42 }, G2 = { x: 20, y: 374, w: 350, h: 96, r: 48 }, G3 = { x: 89, y: 112, w: 212, h: 58, r: 29 };
  const TILE = 132, PITCH = 146, tileX = (r, c, t) => c * PITCH - 170 + WPH[r] + (r % 2 ? -1 : 1) * 18 * (Math.min(t, T.pick) - T.wall), tileY = r => 236 + r * PITCH;
  const PK = { r: Math.floor(PICK / 5), c: PICK % 5 }, PKX = tileX(PK.r, PK.c, T.pick) + TILE / 2, PKY = tileY(PK.r) + TILE / 2;
  const CLIP = { x: 195, y: 448, s: 1 }, THUMB = { x: 109, y: 452, s: .16 };
  const WM = { x: 30, y: 372, w: 330, h: 100, r: 50 }, SB = { x: 30, y: 384, w: 330, h: 76, r: 38 }, CAR = { x: 37, y: 350, w: 3, h: 44, r: 1.5 };
  const M0 = { x: 164, y: 414, w: 8, h: 8, r: 4 }, EB0 = { x: 141, y: 368, w: 108, h: 108, r: 54 }, EB1 = { x: 40, y: 330, w: 310, h: 4, r: 2 }, VP1 = { x: 55, y: 382, w: 280, h: 86, r: 43 };
  const FC = { x: 30, y: 340, w: 330, h: 150, r: 36 }, UL = { x: 36, y: 430, w: 318, h: 4, r: 2 }, LC = { x: 24, y: 322, w: 342, h: 170, r: 34 }, DOT = { x: 182, y: 409, w: 26, h: 26, r: 13 };
  const LT = [T.card + .1, T.fx[0], T.row1, T.fx[1]];

  /* ---------- one frame ---------- */
  Intro.frame = t => {
    t = CL(t, 0, D); Intro.t = t; TR = t; if (!host) return;
    const hd = hand(t), sc = 1 + drift(t) + punch(t);
    el.cam.style.transform = `translate(${hd.x.toFixed(2)}px,${hd.y.toFixed(2)}px) rotate(${hd.rz.toFixed(3)}deg) scale(${sc.toFixed(4)})`;
    [el.m0, el.m1, el.m2].forEach((m, i) => { m.style.transform = `translate(${(46 * Math.sin(TAU * TR * (2 + i) / D + i * 2.1)).toFixed(1)}px,${(60 * Math.sin(TAU * TR * (3 - i * .5) / D + i * 1.3)).toFixed(1)}px) scale(${(1 + .14 * Math.sin(TAU * TR * 2 / D + i * 1.7)).toFixed(3)})`; });

    /* the play dot becomes the caret, and the first line types */
    if (vis(el.dot, t < .32)) { const p = E.AEX(P(t, .02, .3)); box(el.dot, mixB({ x: 161, y: 388, w: 68, h: 68, r: 34 }, { x: 37, y: 340, w: 3, h: 42, r: 1.5 }, p)); }
    if (vis(el.lnA, t >= .3 && t < T.aOut + .27)) { typed(el.lnA, 'A', t, .3, .04, .3); lineOut(el.lnA, t, T.aOut); }
    SLOT.forEach((s, i) => { const e = el['sl' + i], t0 = T.slot[i], t1 = T.slot[i + 1] || T.aOut; if (!vis(e, t >= t0 - .02 && t < t1 + .24)) return; e.firstElementChild.style.transform = `translateY(${((1 - E.OUT(P(t, t0, .3))) * 105 - E.IN3(P(t, t1, .22)) * 105).toFixed(1)}%)`; });

    /* one shape: word pill, then the add button, then the search field, then a small field above the wall */
    if (vis(el.mb, t >= T.slot[0] - .04 && t < T.pick + .32)) {
      let g = t < T.aOut ? G0 : t < T.click1 ? mixB(G0, G1, E.AEX(P(t, T.aOut + .12, .4))) : t < T.wall ? mixB(G1, G2, E.AEX(P(t, T.click1, .45))) : mixB(G2, G3, E.AEX(P(t, T.wall, .5)));
      const k = t < T.slot[0] + .9 ? E.POP(P(t, T.slot[0] - .04, .9)) : 1 - .07 * Math.sin(Math.PI * P(t, T.click1 - .09, .18)); g = grow(g, Math.max(.001, k)); g.y -= E.IN3(P(t, T.pick, .3)) * 240;
      box(el.mb, g);
      let si = 0; T.slot.forEach((a, i) => { if (t >= a) si = i; });
      el.mb.style.background = t < T.click1 ? SLOT[si][3] : '#F1ECE7'; el.mb.style.boxShadow = t >= T.click1 ? 'inset 0 0 0 1.5px rgba(23,20,27,.06)' : '';
      const orOn = E.SIO(P(t, T.aOut + .05, .22)) * (1 - E.SIO(P(t, T.click1, .16))); el.mbor.style.opacity = orOn.toFixed(3);
      SLOT.forEach((s, i) => { const ic = el['ic' + i], t1 = T.slot[i + 1] || T.aOut; ic.style.transform = `translate(-50%,-50%) scale(${(E.POP(P(t, T.slot[i], .9)) * (1 - E.IN3(P(t, t1, .14)))).toFixed(3)})`; });
      el.mblb.style.opacity = orOn.toFixed(3); el.mblb.style.transform = `translate(-50%,-50%) scale(${mix(.7, 1, E.OUT(P(t, T.aOut + .12, .4))).toFixed(3)})`;
      const so = E.SIO(P(t, T.click1 + .16, .2)); el.mbs.style.opacity = so.toFixed(3); el.mbs.style.transform = `scale(${(g.h / 96).toFixed(4)})`;
      let di = 0; T.dish.forEach((a, i) => { if (t >= a) di = i; }); const dn = DISH[di], spoken = di === 2;
      const n = t < T.dish[0] ? 0 : spoken ? dn.length : CL(Math.floor((t - T.dish[di]) / .05) + 1, 0, dn.length), sel = di < 2 && t >= T.dish[di + 1] - .18;
      txt(el.mbq, dn.slice(0, n)); el.mbq.style.background = sel ? 'rgba(240,96,28,.22)' : ''; el.mbcar.style.opacity = t < T.wall && !sel && (n < dn.length || Math.floor(t * 3.4) % 2 === 0) ? 1 : 0;
      const talk = E.SIO(P(t, T.dish[2] - .25, .15)) * (1 - E.SIO(P(t, T.dish[2] + .55, .2))); el.mbmic.classList.toggle('on', talk > .5); el.mbmic.style.transform = `scale(${(1 + .1 * talk).toFixed(3)})`;
      for (let i = 0; i < 5; i++) el['wv' + i].style.transform = `scaleY(${(.25 + talk * .75 * Math.abs(Math.sin(t * 17 + i * 1.9))).toFixed(3)})`;
    }
    if (vis(el.capB, t >= T.click1 + .3 && t < T.wall + .2)) { [...el.capB.children].forEach((d, i) => rise(d, t, T.click1 + .4 + i * .12, .34)); lineOut(el.capB, t, T.wall - .05); }

    /* the wall of food from everywhere, and the one that gets picked */
    if (vis(el.wall, t >= T.wall - .02 && t < T.pick + .4)) {
      const ex = E.IN3(P(t, T.pick + .02, .34)), press = 1 - .06 * Math.sin(Math.PI * P(t, T.pick - .09, .18));
      for (let k = 0; k < WALL.length; k++) { const r = Math.floor(k / 5), c = k % 5, e = el['w' + k], t0 = T.wall + r * .07 + c * .03, q = E.OUT(P(t, t0, .5)); let cx = tileX(r, c, t) + TILE / 2, cy = tileY(r) + TILE / 2 + (1 - q) * 150, s = mix(1.3, 1, q);
        if (k === PICK) { if (!vis(e, t < T.pick)) continue; s *= press; } else if (ex > 0) { cx = PKX + (cx - PKX) * (1 + 1.7 * ex); cy = PKY + (cy - PKY) * (1 + 1.7 * ex); s *= 1 + .7 * ex; }
        e.style.transform = `translate3d(${(cx - TILE / 2).toFixed(1)}px,${(cy - TILE / 2).toFixed(1)}px,0) scale(${s.toFixed(3)})`; e.style.opacity = (CL(P(t, t0, .08)) * (k === PICK ? 1 : 1 - ex * ex)).toFixed(3); e.style.filter = k !== PICK && ex > .02 ? `blur(${(10 * ex).toFixed(1)}px)` : ''; }
    }

    /* the picked photo: fills the view, gets scanned, then folds into the logged pill */
    if (vis(el.clip, t >= T.pick && t < T.log + .47)) {
      const a = E.AEX(P(t, T.pick, .5)), z = E.AEX(P(t, T.log, .45)); let cx = mix(PKX, CLIP.x, a), cy = mix(PKY, CLIP.y, a), s = mix(TILE / 300, 1, a) * (1 + .1 * E.SIO(P(t, T.shut, 2))); if (z > 0) { cx = mix(CLIP.x, THUMB.x, z); cy = mix(CLIP.y, THUMB.y, z); s = mix(1.1, THUMB.s, z); }
      el.clip.style.transform = `translate3d(${(cx - 150).toFixed(1)}px,${(cy - 150).toFixed(1)}px,0) scale(${s.toFixed(4)}) ${a >= 1 && z <= 0 ? flt(1, .5) : ''}`; el.clip.style.borderRadius = Math.min(150, mix(22 / (TILE / 300), 34, a) + z * 130).toFixed(1) + 'px';
      el.vf.style.opacity = (E.SIO(P(t, T.lnC + .3, .25)) * (1 - E.SIO(P(t, T.log - .05, .15)))).toFixed(3);
      const fp = P(t, T.shut, .42); el.flash.style.opacity = fp > 0 && fp < 1 ? ((1 - E.OUT(fp)) * .9).toFixed(3) : 0;
      const sp = P(t, T.shut + .12, .9), sv = sp > 0 && sp < 1; el.cscan.style.transform = `translate3d(0,${(E.SIO(sp) * 300).toFixed(1)}px,0)`; el.cscan.style.opacity = sv ? Math.sin(Math.PI * sp) ** .5 : 0;
    }
    if (vis(el.sb, t >= T.lnC + .5 && t < T.shut + .34)) { const k = E.POP(P(t, T.lnC + .5, .9)) * (1 - .12 * Math.sin(Math.PI * P(t, T.shut - .09, .18))) * (1 - E.IN3(P(t, T.shut + .1, .22))); el.sb.style.transform = `translate3d(157px,662px,0) scale(${Math.max(.001, k).toFixed(3)})`; }
    if (vis(el.lnC, t >= T.lnC - .05 && t < T.log + .27)) { typed(el.lnC, 'C', t, T.lnC); lineOut(el.lnC, t, T.log); }
    [[-5, 0], [4, 1]].forEach(([rot, i]) => { const e = el['tg' + i]; if (!vis(e, t >= T.tag[i] && t < T.log + .28)) return; const q = E.IN3(P(t, T.log, .26)), p = E.POP(P(t, T.tag[i], .9)), bx = i ? 270 : 110, by = i ? 300 : 590; e.style.transform = `translate3d(${((CLIP.x - bx) * q).toFixed(1)}px,${((CLIP.y - by) * q).toFixed(1)}px,0) rotate(${rot}deg) scale(${(p * (1 - q)).toFixed(3)}) ${flt(12 + i, .5)}`; });

    /* logged: the pill drops into today's number */
    if (vis(el.lp, t >= T.log && t < T.left + .68)) {
      const w = E.OUT(P(t, T.log + .05, .45)), mv = E.AEX(P(t, T.left, .4)), dr = E.IN3(P(t, T.left + .45, .22)), lw = mix(64, 236, w), cy = mix(mix(452, 250, mv), 350, dr), k = mix(1, .8, mv) * (1 - dr);
      el.lp.style.width = lw.toFixed(1) + 'px'; el.lp.style.transform = `translate3d(${(195 - lw / 2).toFixed(1)}px,${(cy - 32).toFixed(1)}px,0) scale(${Math.max(.001, k).toFixed(3)}) ${mv <= 0 ? flt(3, .5) : ''}`;
      el.lpi.style.opacity = t >= T.log + .45 ? 1 : 0; el.lpt.style.opacity = E.SIO(P(t, T.log + .22, .2)).toFixed(3); el.lpc.style.transform = `scale(${E.POP(P(t, T.log + .4, .9)).toFixed(3)})`;
    }
    if (vis(el.num, t >= T.left + .12 && t < T.blob + .38)) { rise(el.num, t, T.left + .15, .42); txt(el.numv, Math.round(mix(1600, 1233, E.OUT(P(t, T.left + .64, .9)))).toLocaleString('en-US')); lineOut(el.num, t, T.blob + .12); }
    if (vis(el.lnN, t >= T.left + .38 && t < T.blob + .36)) { typed(el.lnN, 'N', t, T.left + .4, .03, .3); lineOut(el.lnN, t, T.blob + .1); }

    /* three blobs sweep the number away and settle as the day's bars */
    BARS.forEach((b, i) => { const e = el['b' + i], t0 = T.blob + i * .1; if (!vis(e, t >= t0 && t < T.watch + .42)) return; const a = E.OUT(P(t, t0, .5)), p = E.AEX(P(t, t0 + .5, .45)), x = E.IN3(P(t, T.watch - .08 + i * .04, .28)), OV = { x: 30 + i * 26, y: 270 + i * 96, w: 300, h: 176, r: 88 }, g = p > 0 ? mixB(OV, { x: 30, y: 322 + i * 92, w: 330, h: 76, r: 38 }, p) : mixB({ x: 430 + i * 90, y: 260 + i * 150, w: 380, h: 260, r: 130 }, OV, a); g.x -= x * 460; box(e, g); e.style.transform += ` rotate(${(-16 * (1 - a) - 7 * a * (1 - p)).toFixed(2)}deg)`; e.style.filter = x > .02 ? `blur(${(9 * x).toFixed(1)}px)` : '';
      const f = E.AEX(P(t, t0 + .95, .5)), lab = E.OUT(P(t, t0 + 1.0, .35)); el['bf' + i].style.transform = `translate3d(${(-(1 - mix(1, b[2], f)) * 100).toFixed(2)}%,0,0)`; el['bn' + i].style.opacity = el['bv' + i].style.opacity = CL(P(t, t0 + 1.0, .12)).toFixed(3); el['bn' + i].style.transform = el['bv' + i].style.transform = `translate3d(0,${((1 - lab) * 10).toFixed(1)}px,0)`; });

    /* one pill: energy from the watch, then the sodium limit, then the caret of the next line */
    if (vis(el.wm, t >= T.watch && t < T.dOut + .3)) { const a = E.OUT(P(t, T.watch + .05, .45)), m = E.AEX(P(t, T.sod, .4)), c = E.AEX(P(t, T.dOut, .3)); let g = c > 0 ? mixB(SB, CAR, c) : mixB(WM, SB, m); g = grow(g, mix(.6, 1, a)); g.x += (1 - a) * 300; box(el.wm, g);
      el.wm.style.background = c > .4 ? '#F0601C' : m > .5 ? '#DDF1F4' : '#fff'; el.wm.classList.toggle('sh', m < .5);
      el.wma.style.transform = `translate3d(0,${(-E.IN3(P(t, T.sod, .2)) * 110).toFixed(1)}%,0)`; el.wmb.style.transform = `translate3d(0,${((1 - E.OUT(P(t, T.sod + .12, .3))) * 110).toFixed(1)}%,0)`;
      el.wmb.style.opacity = el.wmf.style.opacity = (1 - CL(c * 5)).toFixed(3); el.wmf.style.transform = `translate3d(${(-(1 - .62 * E.AEX(P(t, T.sod + .15, .5))) * 100).toFixed(2)}%,0,0)`; }
    if (vis(el.lnE, t >= T.dOut + .28 && t < T.btn + .22)) { typed(el.lnE, 'E', t, T.dOut + .3, .027, 0); lineOut(el.lnE, t, T.btn - .05); }

    /* one shape from here to the end: the scan button, the scan line, the answer, the food cards, the underline, the lab card, the dot */
    if (vis(el.bc, t >= T.click2 + .05 && t < T.verdict + .2)) { const q = E.AEX(P(t, T.verdict, .2)); el.bc.style.transform = `scale(${(1 - .45 * q).toFixed(3)},${Math.max(.02, 1 - q).toFixed(3)})`; BCH.forEach(b => { el['bc' + b[2]].style.transform = `scaleY(${E.OUT(P(t, T.click2 + .08 + Math.abs(b[2] - 13) * .012, .3)).toFixed(3)})`; }); }
    if (vis(el.lnP, t >= T.click2 + .3 && t < T.verdict + .27)) { typed(el.lnP, 'P', t, T.click2 + .35, .025, .2); lineOut(el.lnP, t, T.verdict); }
    if (vis(el.mc, t >= T.btn && t < T.drop - .27)) {
      let g; if (t < T.click2 + .05) g = grow(mixB(M0, EB0, E.OUT(P(t, T.btn, .45))), 1 - .08 * Math.sin(Math.PI * P(t, T.click2 - .09, .18)));
      else if (t < T.verdict) { g = mixB(EB0, EB1, E.AEX(P(t, T.click2 + .05, .3))); g.y += E.SIO(P(t, T.click2 + .3, .65)) * 190; }
      else if (t < T.rows[0]) g = grow(mixB({ x: 40, y: 520, w: 310, h: 4, r: 2 }, VP1, E.OUT(P(t, T.verdict, .35))), 1 + .1 * (t >= T.land ? 1 - E.BRAKE(P(t, T.land, .34)) : 0));
      else if (t < T.eOut) g = mixB(VP1, FC, E.AEX(P(t, T.rows[0], .4)));
      else if (t < T.card) g = mixB(FC, UL, E.AEX(P(t, T.eOut, .35)));
      else if (t < T.fOut) g = mixB(UL, LC, E.AEX(P(t, T.card, .45)));
      else g = mixB(LC, DOT, E.AEX(P(t, T.fOut, .28)));
      box(el.mc, g);
      el.mcor.style.opacity = (t < T.verdict ? 1 : t < T.fOut ? 1 - E.SIO(P(t, T.verdict, .12)) : E.SIO(P(t, T.fOut + .04, .14))).toFixed(3);
      let vi = 0, li = -1; VT.forEach((a, i) => { if (t >= a + .07) vi = i; }); LT.forEach((a, i) => { if (t >= a + .1) li = i; });
      el.mc.style.background = t < T.rows[0] + .08 ? VERD[vi][2] : t < T.eOut + .18 ? '#fff' : t < T.card + .06 ? C.green : li === 1 || li === 3 ? '#FFF1D6' : '#fff';
      el.mc.classList.toggle('sh', (t >= T.rows[0] + .08 && t < T.eOut + .1) || (t >= T.card + .08 && t < T.fOut + .08));
      el.ebi.style.opacity = (t < T.click2 + .05 ? CL(P(t, T.btn + .12, .15)) : 1 - CL(P(t, T.click2 + .05, .08))).toFixed(3);
      VERD.forEach((v, i) => { const e = el['vw' + i], t1 = VT[i + 1] || T.rows[0]; if (!vis(e, t >= VT[i] - .02 && t < t1 + .2)) return; e.firstElementChild.style.transform = `translateY(${((1 - E.OUT(P(t, VT[i], .18))) * 105 - E.IN3(P(t, t1, .14)) * 105).toFixed(1)}%)`; });
      ROWS.forEach((r, i) => slot(el['fd' + i], t, T.rows[i] + .08, T.rows[i + 1] || T.eOut));
      LT.forEach((a, i) => slot(el['lb' + i], t, a, LT[i + 1] || T.fOut));
      LAB.forEach((r, i) => { el['mk' + i].style.transform = `translate3d(${(mix(r[6], r[7], E.AEX(P(t, LT[i * 2] + .25, .5))) * 290 - 11).toFixed(1)}px,0,0)`; });
      txt(el.fxn, String(Math.round(mix(25, 20, E.AEX(P(t, T.fx[1] + .2, .4)))))); el.fxn.previousElementSibling.style.opacity = E.SIO(P(t, T.fx[1] + .2, .2)).toFixed(3);
    }
    if (vis(el.lnV, t >= T.land + .08 && t < T.rows[0] + .22)) { typed(el.lnV, 'V', t, T.land + .1, .025, .2); lineOut(el.lnV, t, T.rows[0] - .05); }
    if (vis(el.lnR, t >= T.rows[0] + .2 && t < T.eOut + .22)) { typed(el.lnR, 'R', t, T.rows[0] + .22, .018, .2); lineOut(el.lnR, t, T.eOut - .05); }
    if (vis(el.lnF, t >= T.eOut + .12 && t < T.card + .22)) { typed(el.lnF, 'F', t, T.eOut + .15, .03, .2); lineOut(el.lnF, t, T.card - .05); }
    if (vis(el.lnZ, t >= T.card + .45 && t < T.fOut + .22)) { typed(el.lnZ, 'Z', t, T.card + .5, .014, .2); lineOut(el.lnZ, t, T.fOut - .05); }

    /* everything folds into one dot, and the dot floods the screen on the drop */
    if (vis(el.fill, t >= T.drop - .27 && t < T.drop + .1)) circ(el.fill, 195, 422, mix(13, 1100, E.AEX(P(t, T.drop - .27, .3))));
    if (vis(el.gG, t >= T.drop - .02)) {
      WORDS.forEach((w, i) => { const e = el['wd' + i], t0 = T.words[i] - .06, t1 = (T.words[i + 1] || T.lock) - .16; if (!vis(e, t >= t0 && t < t1 + .16)) return; const p = E.BRAKE(P(t, t0, .34)), q = E.IN3(P(t, t1, .15)); e.style.transform = `translate3d(0,${(-70 * q).toFixed(1)}px,0) scale(${mix(1.8, 1, p).toFixed(3)})`; e.style.filter = (1 - p) + q > .03 ? `blur(${(14 * (1 - p) + 10 * q).toFixed(1)}px)` : ''; e.style.opacity = (CL(P(t, t0, .07)) * (1 - q * q)).toFixed(3); });
      const p = E.HERO(P(t, T.lock, 1.2)); el.mark.style.transform = `scale(${mix(.3, 1, p).toFixed(3)}) rotate(${((1 - Math.min(1, p)) * -30).toFixed(2)}deg) ${flt(2, .5)}`; el.mark.style.opacity = CL(P(t, T.lock, .08));
      dash(el.mk1, E.E3(P(t, T.lock + .15, .55))); dash(el.mk2, E.OUT(P(t, T.lock + .5, .45)));
      (el.name._l || (el.name._l = [...el.name.children])).forEach((s, i) => { const a = E.OUT(P(t, T.lock + .22 + i * .05, .4)); s.style.transform = `translateY(${((1 - a) * 105).toFixed(1)}%) rotateX(${((1 - a) * -75).toFixed(1)}deg)`; });
      (el.tg._w || (el.tg._w = [...el.tg.children])).forEach((w, i) => { const a = E.POP(P(t, T.tag2 + i * .1, .9)); w.style.transform = `translateY(${((1 - a) * 22).toFixed(1)}px)`; w.style.opacity = CL(P(t, T.tag2 + i * .1, .08)); });
      SH.forEach(o => { const a = E.POP(P(t, T.lock + .1 + o.i * .08, .9)); o.e.style.transform = `translate3d(${(6.5 * o.z * Math.sin(TAU * TR * 2 / D + o.i * 1.9)).toFixed(1)}px,${(9.4 * o.z * Math.sin(TAU * TR * 3 / D + o.i * 1.3)).toFixed(1)}px,0) rotate(${(12 * Math.sin(TAU * TR / D + o.i)).toFixed(2)}deg) scale(${a.toFixed(3)})`; });
    }
    const gb = P(t, T.go, .6); el.go.style.opacity = CL(gb * 3).toFixed(3); el.go.style.transform = `translate3d(0,${((1 - E.OUT(gb)) * 30).toFixed(1)}px,0)`; el.go.style.pointerEvents = gb > .5 ? 'auto' : 'none';

    /* the hand, and the ring where it clicks */
    let cx = 0, cy = 0, co = 0, cp = 0, rx = 0, ry = 0, rp = -1; const tap = (t0, from, to, at) => { if (t >= at && t < at + .5) { rx = to[0]; ry = to[1]; rp = (t - at) / .5; } if (t < t0 || t > at + .45) return; const p = E.AEX(P(t, t0, at - t0 - .05)), q = E.EXIN(P(t, at + .14, .3)); cx = mix(from[0], to[0], p) + q * 50; cy = mix(from[1], to[1], p) + q * 90; co = CL(P(t, t0, .12)) * (1 - q); cp = Math.sin(Math.PI * P(t, at - .06, .18)); };
    tap(T.aOut + .4, [330, 640], [236, 430], T.click1); tap(T.wall + .5, [330, 700], [PKX + 12, PKY + 22], T.pick); tap(T.lnC + .55, [330, 600], [205, 708], T.shut); tap(T.btn + .08, [320, 660], [212, 438], T.click2);
    if (vis(el.cur, co > .01)) { el.cur.style.opacity = co.toFixed(3); el.cur.style.transform = `translate3d(${cx.toFixed(1)}px,${cy.toFixed(1)}px,0) scale(${(1 - cp * .14).toFixed(3)})`; }
    if (vis(el.ring, rp >= 0)) { circ(el.ring, rx, ry, mix(16, 74, E.OUT(rp))); el.ring.style.opacity = (1 - rp).toFixed(3); }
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
