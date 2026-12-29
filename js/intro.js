'use strict';
/* The intro film, v4. Built in code, not a video file: every style is computed from the time t in Intro.frame(t),
   with no CSS animations and no state between frames, so it can be sought and checked frame by frame.
   Rules this version is built on (from Lorei's notes on v1 to v3):
   - one thing on screen at a time, on one centre axis; the page scrolls one way (things leave upward, arrive from below)
   - nothing arrives in a place until what was there has fully left (build/intro_overlap.cjs checks every frame)
   - words that swap in place roll on one masked track, so the old and the new can never sit on top of each other
   - lines are typed with an uneven, human rhythm, and every idea is held long enough to read
   Sound is one pre-mixed track (build/intro_mix.py lays the music bed and the sounds on Intro.events(), the same times
   the motion uses), played through Web Audio on one clock.
   Plays once (S.introSeen < Intro.V), then hands over to the tap-through tour. Bump Intro.V to show it again. */
const Intro = { V: 4, t: 0, on: false, raf: 0, hold: false };
(() => {
  const CL = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, TAU = Math.PI * 2;
  const D = 39.6; Intro.T = D;
  function bez(x1, y1, x2, y2) { return x => { if (x <= 0) return 0; if (x >= 1) return 1; let lo = 0, hi = 1, t = x; for (let i = 0; i < 22; i++) { t = (lo + hi) / 2; const xx = 3 * (1 - t) * (1 - t) * t * x1 + 3 * (1 - t) * t * t * x2 + t * t * t; if (xx < x) lo = t; else hi = t; } return 3 * (1 - t) * (1 - t) * t * y1 + 3 * (1 - t) * t * t * y2 + t * t * t; }; }
  function spring(z, w, dur) { const wd = w * Math.sqrt(1 - z * z); return x => { if (x <= 0) return 0; if (x >= 1) return 1; const t = x * dur; return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + (z * w / wd) * Math.sin(wd * t)); }; }
  const E = {
    OUT: bez(.16, 1, .3, 1),            // arrivals: quick start, long soft landing
    SOFT: bez(.6, 0, .1, 1),            // shape changes and rolls: eases both ways, settles gently
    IN: x => x * x * x,                 // exits
    SIO: x => -(Math.cos(Math.PI * x) - 1) / 2,
    BRAKE: bez(.10, .23, .10, .90),
    HERO: spring(.6, 10.5, 1.2),
  };
  const P = (t, t0, d) => CL((t - t0) / d);
  const W = 390, H = 844, OUTD = .3;
  // the timeline, in seconds. Big moments sit on the music's half-second grid; small ones follow the typing.
  const T = {
    slot: [1, 2, 3], aOut: 4.2, field: 4.5,
    key: 5.05, cap: 5.7, sel: 6.6, clr: 6.85, mic: 7, say: 7.35, micOff: 7.95, capOut: 8.1,
    wall: 8.45, pick: 9.8,
    lnC: 10.5, vf: 11.2, shut: 12, tag: 13, cOut: 14.1,
    num: 14.45, count: 14.95, chip: [14.85, 16.2], nOut: 17.4,
    lnB: 17.8, bars: 18.3, bOut: 20.5,
    lnE: 20.95, eOut: 22.6, bc: 22.95, scan: 23.2, bcOut: 24.75,
    lnR: 25.15, card: 26.1, rows: [27.4, 28.7], rOut: 30,
    lnF: 30.45, fOut: 31.8, lab: 32.15, lt: [33.75], zOut: 35.45,
    drop: 36, words: [36, 36.7, 37.4], lock: 38.1, tag2: 38.6, go: 39,
  };
  const C = { ink: '#17141B', grey: '#6B6E79', or: '#F0601C', blue: '#3E7BE8', green: '#1F9D73', amber: '#C77700', red: '#D3382F' };
  // a typed line: every character gets its own time, with the small unevenness of a person typing
  const rnd = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const line = (seed, parts, t0, cps = .044) => { const s = parts.map(p => p[0]).join(''), ts = []; let t = t0; for (let i = 0; i < s.length; i++) { ts.push(+t.toFixed(3)); const c = s[i]; t += cps * (.55 + .9 * rnd(i + seed * 31)) + (c === ' ' ? .025 : 0) + (c === ',' || c === '\n' ? .16 : 0); } return { parts, s, ts, t0, end: t }; };
  const LN = {
    A: line(1, [['Meet your']], .5),
    Q: line(2, [['bibimbap']], T.key, .06),
    C: line(3, [['Or just '], ['snap it.', C.or]], T.lnC),
    N: line(4, [['kcal left today']], T.count, .04),
    B: line(9, [['Every nutrient,\n'], ['counted.', C.or]], T.lnB, .04),
    E: line(5, [['Not sure about\n'], ['a food?', C.or]], T.lnE, .042),
    P: line(6, [['Chicharon, 60 g pack']], T.scan, .03),
    R: line(7, [['How much fits\n'], ['your day?', C.or]], T.lnR, .04),
    F: line(8, [['Got '], ['lab results?', C.green]], T.lnF),
  };
  const SLOT = [['food diary', 'bowl', C.or, '#FDE9DD'], ['meal scanner', 'camera', C.blue, '#E3EDFD'], ['health guide', 'heart', C.green, '#E0F4EC']];
  const SAY = 'sinigang';
  const WALL = ['pho-ga', 'sushi', 'chana-masala', 'falafel', 'nasi-lemak', 'bibimbap', 'shakshuka', 'sinigang-na-bangus', 'jollof-rice', 'tonkotsu-ramen', 'ceviche', 'samosa', 'beef-rendang', 'tteokbokki', 'hummus'];
  const PICK = 7, WPH = [0, 25, -40, 10];
  const BARS = [['Protein', '33 / 61 g', .54, '#E4506A', '#F58CA0'], ['Carbs', '77 / 180 g', .43, '#F0A63A', '#F8C873'], ['Fat', '38 / 61 g', .62, '#3E96E8', '#7DBBF4'], ['Sodium', '1.2 / 2 g', .62, '#1FA7B8', '#6FCFDB']];
  const ROWS = [['chicharon', 'Chicharon', 'have half, 30 g', C.amber], ['milk-tea', 'Milk tea', 'skip it today', C.red], ['banana', 'Saging', 'go ahead, 1 piece', C.green]];
  const LAB = ['Uric acid', '7.4', 'mg/dL', 'High', C.red, '#FCE4E1', .40, .80];
  const WORDS = ['Free.', 'Private.', 'Yours.'];
  const BC = [3, 1, 2, 1, 4, 1, 1, 3, 2, 1, 1, 4, 2, 1, 3, 1, 2, 4, 1, 1, 3, 2, 1, 4, 1, 2];   // barcode bar widths

  /* ---------- sound events: the same times the motion uses ---------- */
  Intro.events = () => {
    const ev = [], e = (t, k, n) => ev.push({ t: +t.toFixed(3), ev: k, n: n || '' }), keys = k => LN[k].ts.forEach((t, i) => { if (LN[k].s[i] !== ' ' && LN[k].s[i] !== '\n') e(t, 'type'); });
    e(0, 'hero_click'); keys('A'); T.slot.forEach(t => e(t + .22, 'word'));
    e(T.aOut, 'whoosh_soft'); e(T.field + .3, 'sub', 'open');
    keys('Q'); e(T.cap, 'pop_soft'); e(T.sel, 'tick'); e(T.mic, 'blink'); e(T.say, 'word');
    e(T.wall - .2, 'sub', 'whip'); [0, 1, 2].forEach(r => e(T.wall + .1 + r * .1, 'pop_soft'));
    e(T.pick, 'hero_click'); e(T.pick + .02, 'whoosh_air'); keys('C'); e(T.vf, 'pop');
    e(T.shut, 'shutter'); e(T.shut + .12, 'load'); e(T.tag, 'tick_final');
    e(T.cOut, 'morph', 'half'); e(T.num + .1, 'word_deep'); keys('N'); e(T.chip[0], 'pop'); e(T.chip[1] + .06, 'pop');
    keys('B'); BARS.forEach((b, i) => e(T.bars + i * .1 + .05, i < 3 ? 'pop_soft' : 'tick'));
    keys('E'); e(T.bc, 'morph', 'curve'); e(T.scan, 'texture'); keys('P');
    keys('R'); e(T.card, 'land'); T.rows.forEach(t => e(t + .06, 'pop'));
    keys('F'); e(T.lab, 'fling'); e(T.lab + .5, 'tick'); e(T.lt[0] + .06, 'pop'); e(T.lt[0] + .3, 'texture');
    e(T.zOut, 'sweep'); e(T.drop - .27, 'riser_to', 'drop'); e(T.drop, 'fill', 'brand'); e(T.drop, 'drop');
    T.words.forEach(t => e(t, 'word_deep')); e(T.lock, 'land'); [0, 1, 2, 3].forEach(i => e(T.lock + .22 + i * .05, 'word'));
    [0, 1, 2].forEach(i => e(T.tag2 + i * .1, 'word')); [0, 2].forEach(i => e(T.lock + .7 + i * .1, 'pop_soft')); e(T.go, 'open');
    return ev.sort((a, b) => a.t - b.t);
  };

  /* ---------- markup ---------- */
  const G = { bar: '<path d="M4 6v12M7.5 6v12M10 6v12M14 6v12M16.5 6v12M20 6v12"/>', search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>', mic: '<rect x="9" y="3.5" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', watch: '<rect x="7" y="6.5" width="10" height="11" rx="3"/><path d="M9.5 6.5l.6-3h3.8l.6 3M9.5 17.5l.6 3h3.8l.6-3"/>', play: '<path d="M8.5 5.5v13l10.5-6.5z" fill="currentColor" stroke="none"/>' };
  const gl = n => `<svg viewBox="0 0 24 24">${G[n] || (typeof GLY !== 'undefined' && GLY[n]) || ''}</svg>`;
  const MARK = c => `<svg viewBox="0 0 48 48" fill="none" stroke="${c}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"><path class="mk1" pathLength="1" stroke-dasharray="1" d="M38 14a17 17 0 1 0 4 10"/><path class="mk2" pathLength="1" stroke-dasharray="1" d="M17 24l6 6 18-19"/></svg>`;
  const HAND = '<svg viewBox="0 0 32 32"><path d="M11 3.5c1.4 0 2.5 1.1 2.5 2.5v7.2l.6-.1c1.2-.2 2.3.5 2.7 1.5.4-.2.8-.3 1.2-.3 1.2 0 2.2.8 2.5 1.9.3-.1.6-.2 1-.2 1.4 0 2.5 1.1 2.5 2.5v4.5c0 4-3.1 7-7 7h-2.2c-2.3 0-4.4-1.1-5.7-3l-4.3-6.2c-.7-1-.5-2.4.5-3.2 1-.7 2.3-.6 3.1.3l.6.7V6c0-1.4 1.1-2.5 2.500-2.500z" fill="#fff" stroke="#17141B" stroke-width="1.7" stroke-linejoin="round"/></svg>';
  const tiles = list => list.map(([x, y, w, col, z, g]) => `<div class="gv-sh" data-z="${z}" style="left:${x - w / 2}px;top:${y - w / 2}px;width:${w}px;height:${w}px;border-radius:${(w * .27).toFixed(0)}px;color:${col === '#FBF4EA' ? '#F0601C' : '#fff'};background:linear-gradient(155deg,color-mix(in srgb,${col},#fff 30%),${col} 48%,color-mix(in srgb,${col},#000 16%));box-shadow:inset 0 1px .5px rgba(255,255,255,.6),inset 0 -3px 6px rgba(0,0,0,.12),0 ${9 * z}px ${14 * z}px rgba(20,18,22,.24)"><b></b>${gl(g)}</div>`).join('');
  let bcx = 0; const BCH = BC.map((w, i) => { const x = bcx; bcx += w * 3 + 4; return [x, w * 3, i]; }); const BCW = bcx - 4;
  const html = () => `
<div class="gv-stage" id="gv-stage"><div class="gv-cam" id="gv-cam">
 <div class="gv-bg"><i id="gv-m0"></i><i id="gv-m1"></i><i id="gv-m2"></i></div>
 <div class="gv-ln" id="gv-lnA" style="top:328px"></div>
 <div class="gv-slot" id="gv-slot">${SLOT.map((s, i) => `<span id="gv-sw${i}" style="color:${s[2]}">${s[0]}</span>`).join('')}</div>
 <div class="gv-cp" id="gv-capB" style="top:490px">Type it or say it,<br>in <b>any language.</b></div>
 <div class="gv-wall" id="gv-wall">${WALL.map((n, k) => `<div class="gv-wt" id="gv-w${k}" style="background-image:url(img/food/${n}.jpg)"></div>`).join('')}</div>
 <div class="gv-mb" id="gv-mb"><div class="mb-or" id="gv-mbor"></div><em class="mb-pl" id="gv-mbpl">${gl('play')}</em>${SLOT.map((s, i) => `<em class="mb-ic" id="gv-ic${i}" style="color:${s[2]}">${gl(s[1])}</em>`).join('')}
  <div class="mb-s" id="gv-mbs">${gl('search')}<div class="mb-q"><span id="gv-mbq"></span><i id="gv-mbcar"></i></div><em class="mb-mic" id="gv-mbmic">${gl('mic')}<u>${[0, 1, 2, 3, 4].map(i => `<i id="gv-wv${i}"></i>`).join('')}</u></em></div></div>
 <div class="gv-ln" id="gv-lnC" style="top:172px"></div>
 <div class="gv-clip" id="gv-clip"><div class="gv-ph" style="background-image:url(img/food/sinigang-na-bangus.jpg)"></div><div class="gv-vf" id="gv-vf"><i></i><i></i><i></i><i></i></div><div class="gv-scan" id="gv-cscan"></div><div class="gv-flash" id="gv-flash"></div></div>
 <div class="gv-sb" id="gv-sb"></div>
 <div class="gv-tag" id="gv-tg0" style="top:626px"><span><em>${gl('check')}</em><b>Sinigang na bangus</b><small>367 kcal</small></span></div>
 <div class="gv-num" id="gv-num" style="top:286px"><span id="gv-numv">1,600</span></div>
 <div class="gv-tag" id="gv-ch0" style="top:514px"><span><em style="background-image:url(img/food/sinigang-na-bangus.jpg)"></em><b>Sinigang</b><small>&minus;367 kcal</small></span></div>
 <div class="gv-ln gv-md" id="gv-lnN" style="top:444px"></div>
 <div class="gv-tag gv-wch" id="gv-wm" style="top:514px"><span><em>${gl('watch')}</em><b>Synced</b><i>with your watch</i></span></div>
 <div class="gv-ln" id="gv-lnB" style="top:158px"></div>
 ${BARS.map((b, i) => `<div class="gv-bar" id="gv-b${i}" style="top:${296 + i * 84}px;background:color-mix(in srgb,${b[3]},#fff 80%)"><i id="gv-bf${i}" style="background:linear-gradient(90deg,${b[3]},${b[4]})"></i><b>${b[0]}</b><small>${b[1]}</small></div>`).join('')}
 <div class="gv-ln" id="gv-lnE" style="top:352px"></div>
 <div class="gv-bc" id="gv-bc" style="left:${(390 - BCW) / 2}px;top:322px;width:${BCW}px">${BCH.map(b => `<i id="gv-bc${b[2]}" style="left:${b[0]}px;width:${b[1]}px"></i>`).join('')}<div class="gv-bcs" id="gv-bcs"></div></div>
 <div class="gv-ln gv-md" id="gv-lnP" style="top:486px"></div>
 <div class="gv-mc" id="gv-mc">${ROWS.map((r, i) => `<div class="mc-fd" id="gv-fd${i}"><i style="background-image:url(img/food/${r[0]}.jpg)"></i><b>${r[1]}</b><small style="color:${r[3]}">${r[2]}</small></div>`).join('')}</div>
 <div class="gv-ln" id="gv-lnR" style="top:236px"></div>
 <div class="gv-ln" id="gv-lnF" style="top:376px"></div>
 <div class="gv-lc" id="gv-lc">
  <div class="lc-l lc-v" id="gv-lb0"><small>${LAB[0]}</small><b>${LAB[1]}<u> ${LAB[2]}</u></b><em style="color:${LAB[4]};background:${LAB[5]}">${LAB[3]}</em><div class="lb-tr"><i></i><s id="gv-lm0" style="background:${LAB[4]}"></s></div></div>
  <div class="lc-l lc-x" id="gv-lb1"><small>So go easy on</small><b>sardinas, atay,<br>isaw</b></div>
  <div class="lc-or" id="gv-lcor"></div></div>
 <div class="gv-cp gv-cz" id="gv-lnZ" style="top:552px">Set against official ranges.<br>A guide, not a diagnosis.</div>
 <div class="gv-fill" id="gv-fill"></div>
 <div class="gv-G gv-end" id="gv-gG"><div class="gv-flood"></div><div class="gv-lite"></div>
  ${tiles([[62, 206, 48, '#FBF4EA', 1, 'bowl'], [326, 178, 44, '#17141B', 1, 'camera'], [64, 664, 48, '#FBF4EA', 1, 'bar'], [330, 648, 44, '#17141B', 1, 'flask']])}
  ${WORDS.map((w, i) => `<div class="gv-word${i === 2 ? ' gv-ser' : ''}" id="gv-wd${i}">${w}</div>`).join('')}
  <div class="gv-mark" id="gv-mark" style="left:143px;top:292px">${MARK('#F0601C')}</div>
  <div class="gv-name" id="gv-name" style="top:412px">${[...'Kain'].map(c => `<i>${c}</i>`).join('')}</div>
  <div class="gv-tg" id="gv-tg" style="top:500px"><span>Free.</span> <span>Private.</span> <span class="gv-ser">Yours.</span></div>
 </div>
 <div class="gv-ring" id="gv-ring"></div>
 <div class="gv-cur" id="gv-cur">${HAND}</div>
</div></div>
<div class="iv-gate" id="gv-gate"><button data-act="intro-start" aria-label="Play the intro"><em>${gl('play')}</em></button><b>Meet Kain</b><small>${Math.round(D)} seconds, with sound</small></div>
<button class="iv-go" id="gv-go" data-act="intro-done">Show me around</button>
<button class="iv-skip" data-act="intro-done">Skip</button>`;

  /* ---------- helpers ---------- */
  const el = {}; let host = null, TR = 0, SH = [];
  const vis = (e, on) => { const s = e.style; if ((s.display === 'none') === on) s.display = on ? '' : 'none'; return on; };
  // a slow breath, so nothing on screen is ever perfectly still
  const bob = (i, a = 1) => `translate3d(${(a * 1.6 * Math.sin(TAU * TR * 3 / D + i * 1.7)).toFixed(2)}px,${(a * 2.6 * Math.sin(TAU * TR * 4 / D + i * 2.3)).toFixed(2)}px,0)`;
  const dash = (e, v) => { e.style.strokeDashoffset = (1 - CL(v)).toFixed(4); };
  const txt = (e, s) => { if (e._s !== s) { e._s = s; e.textContent = s; } };
  const box = (e, g, post = '') => { const s = e.style; s.width = g.w.toFixed(1) + 'px'; s.height = g.h.toFixed(1) + 'px'; s.borderRadius = g.r.toFixed(1) + 'px'; s.transform = `translate3d(${g.x.toFixed(1)}px,${g.y.toFixed(1)}px,0) ${post}`; };
  const mixB = (a, b, p) => ({ x: mix(a.x, b.x, p), y: mix(a.y, b.y, p), w: mix(a.w, b.w, p), h: mix(a.h, b.h, p), r: mix(a.r, b.r, p) });
  const circ = (e, x, y, r) => box(e, { x: x - r, y: y - r, w: 2 * r, h: 2 * r, r });
  // the one way anything arrives and leaves: up from below with a soft focus pull, and out upward the same way.
  // t0 null = already there (it was typed or morphed in); t1 null = it does not leave this way.
  const fx = (e, t, t0, t1, o = {}) => {
    if (!vis(e, (t0 == null || t >= t0) && (t1 == null || t < t1 + OUTD))) return false;
    const a = t0 == null ? 1 : E.OUT(P(t, t0, o.d || .6)), q = t1 == null ? 0 : E.IN(P(t, t1, OUTD)), bl = (1 - a) * 8 + q * 9;
    e.style.transform = `${o.pre || ''}translate3d(0,${((1 - a) * (o.dy == null ? 28 : o.dy) - q * 34).toFixed(1)}px,0) scale(${mix(o.s0 || 1, 1, a).toFixed(4)}) ${o.post || ''}`;
    e.style.opacity = ((t0 == null ? 1 : E.SIO(P(t, t0, .22))) * (1 - q * q)).toFixed(3); e.style.filter = bl > .25 ? `blur(${bl.toFixed(1)}px)` : '';
    return true;
  };
  // a line typed live. The whole line is laid out from the start (the untyped part is invisible), so it never shifts as it grows.
  const typed = (e, L, t, hold = .9) => {
    let n = 0; while (n < L.ts.length && L.ts[n] <= t) n++;
    const car = t >= L.t0 - .12 && (t < L.end + .15 || (t < L.end + hold && Math.floor((t - L.end) * 2.4) % 2 === 1)), key = n + (car ? 'c' : '');
    if (e._k === key) return; e._k = key;
    const put = (s, c, hid) => s ? `<span style="${hid ? 'opacity:0' : c ? 'color:' + c : ''}">${s.replace(/\n/g, '<br>')}</span>` : '';
    let h = '', left = n, placed = false;
    for (const [s, c] of L.parts) { const k = CL(left, 0, s.length); h += put(s.slice(0, k), c, false); if (!placed && left <= s.length) { h += `<i class="gv-car"${car ? '' : ' style="opacity:0"'}></i>`; placed = true; } h += put(s.slice(k), c, true); left -= s.length; }
    e.innerHTML = h;
  };
  // things that swap in one place: the old one leaves completely, a short empty beat, then the new one arrives
  const swap = (list, times, tEnd, t, dy = 14) => list.forEach((e, i) => { const t0 = times[i], t1 = i + 1 < times.length ? times[i + 1] - .26 : tEnd; if (!vis(e, t >= t0 && (t1 == null || t < t1 + .2))) return; const a = E.OUT(P(t, t0, .5)), q = t1 == null ? 0 : E.IN(P(t, t1, .2)), bl = (1 - a) * 6 + q * 7; e.style.transform = `translate3d(0,${((1 - a) * dy - q * dy).toFixed(1)}px,0)`; e.style.opacity = (E.SIO(P(t, t0, .18)) * (1 - q)).toFixed(3); e.style.filter = bl > .25 ? `blur(${bl.toFixed(1)}px)` : ''; });

  /* ---------- geometry ---------- */
  const DOT0 = { x: 161, y: 388, w: 68, h: 68, r: 34 }, G0 = { x: 163, y: 262, w: 64, h: 46, r: 23 }, G2 = { x: 24, y: 356, w: 342, h: 88, r: 44 }, G3 = { x: 85, y: 96, w: 220, h: 56.6, r: 28.3 };
  const TILE = 132, PITCH = 146, tileX = (r, c, t) => c * PITCH - 170 + WPH[r] + (r % 2 ? -1 : 1) * 16 * (Math.min(t, T.pick) - T.wall), tileY = r => 214 + r * PITCH;
  const PK = { r: Math.floor(PICK / 5), c: PICK % 5 }, PKX = tileX(PK.r, PK.c, T.pick) + TILE / 2, PKY = tileY(PK.r) + TILE / 2;
  const CLIP = { x: 195, y: 420 }, LC = { x: 24, y: 318, w: 342, h: 206, r: 38 }, DOT = { x: 182, y: 409, w: 26, h: 26, r: 13 };

  /* ---------- one frame ---------- */
  Intro.frame = t => {
    t = CL(t, 0, D); Intro.t = t; TR = t; if (!host) return;
    const sc = 1 + (t < T.zOut ? .03 * t / T.zOut : t < T.drop ? .03 * (1 - E.SIO(P(t, T.zOut, T.drop - T.zOut))) : .035 * E.SIO(P(t, T.drop, D - T.drop)));
    el.cam.style.transform = `scale(${sc.toFixed(4)})`;
    [el.m0, el.m1, el.m2].forEach((m, i) => { m.style.transform = `translate(${(46 * Math.sin(TAU * TR * (2 + i) / D + i * 2.1)).toFixed(1)}px,${(60 * Math.sin(TAU * TR * (3 - i * .5) / D + i * 1.3)).toFixed(1)}px) scale(${(1 + .14 * Math.sin(TAU * TR * 2 / D + i * 1.7)).toFixed(3)})`; });

    /* 1. "Meet your ..." : the play button becomes the icon pill, the line types, the word rolls */
    if (vis(el.lnA, t >= .2 && t < T.aOut + OUTD)) { typed(el.lnA, LN.A, t, .5); fx(el.lnA, t, null, T.aOut); }
    if (vis(el.slot, t >= T.slot[0] && t < T.aOut + OUTD)) { swap(SLOT.map((s, i) => el['sw' + i]), T.slot, null, t); fx(el.slot, t, null, T.aOut); }

    /* one shape: play button, icon pill, search field, then the small field above the wall */
    if (vis(el.mb, t < T.capOut + OUTD)) {
      const fm = E.SOFT(P(t, T.field, .5)), g = t < T.field ? mixB(DOT0, G0, E.SOFT(P(t, .02, .55))) : mixB(G0, G2, fm);
      const q = E.IN(P(t, T.capOut, OUTD)); g.y -= q * 34; box(el.mb, g, bob(0, t < T.field ? .6 : 0)); el.mb.style.opacity = (1 - q * q).toFixed(3); el.mb.style.filter = q > .03 ? `blur(${(9 * q).toFixed(1)}px)` : '';
      let si = 0; T.slot.forEach((a, i) => { if (t >= a + .3) si = i; });
      el.mb.style.background = `color-mix(in srgb,#F3EEE9 ${(fm * 100).toFixed(0)}%,${SLOT[si][3]})`; el.mb.style.boxShadow = fm > .5 ? 'inset 0 0 0 1.5px rgba(23,20,27,.06)' : '';
      el.mbor.style.opacity = (1 - E.SIO(P(t, .12, .3))).toFixed(3); el.mbpl.style.opacity = (1 - CL(P(t, .02, .12))).toFixed(3);
      SLOT.forEach((s, i) => { const tin = i ? T.slot[i] + .04 : .34, tout = i < 2 ? T.slot[i + 1] - .26 : T.aOut + .02; el['ic' + i].style.transform = `scale(${(E.OUT(P(t, tin, .45)) * (1 - E.IN(P(t, tout, .24)))).toFixed(3)})`; });
      el.mbs.style.opacity = (t < T.field ? 0 : E.SIO(P(t, T.field + .2, .3))).toFixed(3); el.mbs.style.transform = `scale(${(g.h / 88).toFixed(4)})`;
      let n = 0; while (n < LN.Q.ts.length && LN.Q.ts[n] <= t) n++; const sel = t >= T.sel && t < T.clr, said = t >= T.say, sp = E.OUT(P(t, T.say, .4));
      txt(el.mbq, said ? SAY : t >= T.clr ? '' : LN.Q.s.slice(0, n)); el.mbq.style.background = sel ? 'rgba(240,96,28,.22)' : '';
      el.mbq.style.opacity = said ? E.SIO(P(t, T.say, .2)).toFixed(3) : 1; el.mbq.style.filter = said && sp < .97 ? `blur(${(6 * (1 - sp)).toFixed(1)}px)` : '';
      el.mbcar.style.opacity = t >= T.field + .6 && t < T.mic && !sel && ((t >= T.key && t < LN.Q.end + .12) || Math.floor(t * 2.4) % 2 === 0) ? 1 : 0;
      const talk = E.SIO(P(t, T.mic, .22)) * (1 - E.SIO(P(t, T.micOff, .3))); el.mbmic.classList.toggle('on', talk > .5); el.mbmic.style.transform = `scale(${(1 + .08 * talk).toFixed(3)})`;
      for (let i = 0; i < 5; i++) el['wv' + i].style.transform = `scaleY(${(.22 + talk * .78 * (.5 + .5 * Math.sin(t * 13 + i * 1.9)) * (.6 + .4 * Math.sin(t * 5.3 + i))).toFixed(3)})`;
    }
    fx(el.capB, t, T.cap, T.capOut, { dy: 16 });

    /* 2. the wall of food from everywhere, and the one that gets picked */
    if (vis(el.wall, t >= T.wall && t < T.pick + .42)) {
      const ex = E.IN(P(t, T.pick + .02, .38)), press = 1 - .05 * Math.sin(Math.PI * P(t, T.pick - .1, .2));
      for (let k = 0; k < WALL.length; k++) { const r = Math.floor(k / 5), c = k % 5, e = el['w' + k], t0 = T.wall + r * .1 + c * .03, q = E.OUT(P(t, t0, .7)); let cx = tileX(r, c, t) + TILE / 2, cy = tileY(r) + TILE / 2 + (1 - q) * 120, s = mix(.86, 1, q);
        if (k === PICK) { if (!vis(e, t < T.pick)) continue; s *= press; } else if (ex > 0) { cx = PKX + (cx - PKX) * (1 + 1.5 * ex); cy = PKY + (cy - PKY) * (1 + 1.5 * ex); s *= 1 + .5 * ex; }
        e.style.transform = `translate3d(${(cx - TILE / 2).toFixed(1)}px,${(cy - TILE / 2).toFixed(1)}px,0) scale(${s.toFixed(3)})`; e.style.opacity = (E.SIO(P(t, t0, .2)) * (k === PICK ? 1 : 1 - ex * ex)).toFixed(3); e.style.filter = k !== PICK && ex > .02 ? `blur(${(10 * ex).toFixed(1)}px)` : ''; }
    }

    /* 3. the picked photo fills the view and gets scanned */
    if (vis(el.clip, t >= T.pick && t < T.cOut + OUTD)) {
      const a = E.SOFT(P(t, T.pick, .65)), q = E.IN(P(t, T.cOut, OUTD)), cx = mix(PKX, CLIP.x, a), cy = mix(PKY, CLIP.y, a) - q * 40, s = mix(TILE / 300, 1, a) * (1 + .05 * E.SIO(P(t, T.pick + .6, 3.4))) * (1 - .45 * q);
      el.clip.style.transform = `translate3d(${(cx - 150).toFixed(1)}px,${(cy - 150).toFixed(1)}px,0) scale(${s.toFixed(4)}) ${bob(1, a)}`; el.clip.style.borderRadius = mix(22 / (TILE / 300), 38, a).toFixed(1) + 'px';
      el.clip.style.opacity = (1 - q * q).toFixed(3); el.clip.style.filter = q > .03 ? `blur(${(10 * q).toFixed(1)}px)` : '';
      const vf = E.SIO(P(t, T.vf, .3)) * (1 - E.SIO(P(t, T.tag - .15, .25))); el.vf.style.opacity = vf.toFixed(3); el.vf.style.transform = `scale(${mix(1.08, 1, E.OUT(P(t, T.vf, .5))).toFixed(3)})`;
      const fp = P(t, T.shut, .45); el.flash.style.opacity = fp > 0 && fp < 1 ? ((1 - E.OUT(fp)) * .85).toFixed(3) : 0;
      const sp = P(t, T.shut + .12, .8), sv = sp > 0 && sp < 1; el.cscan.style.transform = `translate3d(0,${(E.SIO(sp) * 300).toFixed(1)}px,0)`; el.cscan.style.opacity = sv ? Math.sqrt(Math.sin(Math.PI * sp)).toFixed(3) : 0;
    }
    if (vis(el.sb, t >= T.vf && t < T.shut + .75)) { const a = E.OUT(P(t, T.vf, .5)), k = mix(.8, 1, a) * (1 - .1 * Math.sin(Math.PI * P(t, T.shut - .1, .2))), q = E.IN(P(t, T.shut + .5, .25)); el.sb.style.transform = `translate3d(157px,${(632 + (1 - a) * 20 - q * 16).toFixed(1)}px,0) scale(${k.toFixed(3)})`; el.sb.style.opacity = (E.SIO(P(t, T.vf, .2)) * (1 - q)).toFixed(3); }
    if (vis(el.lnC, t >= T.lnC - .3 && t < T.cOut + OUTD)) { typed(el.lnC, LN.C, t); fx(el.lnC, t, null, T.cOut); }
    fx(el.tg0, t, T.tag, T.cOut, { s0: .94, post: bob(2, .6) });

    /* 4. today: the number left, the watch, then the day's bars */
    if (fx(el.num, t, T.num, T.nOut, { pre: 'translate3d(-6px,0,0) ', d: .7 })) txt(el.numv, Math.round(mix(1600, 1233, E.SOFT(P(t, T.count, 1.2)))).toLocaleString('en-US'));
    if (vis(el.lnN, t >= T.count - .12 && t < T.nOut + OUTD)) { typed(el.lnN, LN.N, t, .5); fx(el.lnN, t, null, T.nOut); }
    swap([el.ch0, el.wm], T.chip, T.nOut, t);
    if (vis(el.lnB, t >= T.lnB - .12 && t < T.bOut + OUTD)) { typed(el.lnB, LN.B, t, .5); fx(el.lnB, t, null, T.bOut); }
    BARS.forEach((b, i) => { const t0 = T.bars + i * .1; if (!fx(el['b' + i], t, t0, T.bOut, { dy: 36 })) return; el['bf' + i].style.transform = `translate3d(${(-(1 - b[2] * E.SOFT(P(t, t0 + .3, .95))) * 100).toFixed(2)}%,0,0)`; });

    /* 5. check a food on the go */
    if (vis(el.lnE, t >= T.lnE - .12 && t < T.eOut + OUTD)) { typed(el.lnE, LN.E, t, .4); fx(el.lnE, t, null, T.eOut); }
    if (fx(el.bc, t, T.bc, T.bcOut, { dy: 0 })) { BCH.forEach(b => { el['bc' + b[2]].style.transform = `scaleY(${E.OUT(P(t, T.bc + Math.abs(b[2] - 12.5) * .014, .5)).toFixed(3)})`; }); const sp = P(t, T.scan, .75); el.bcs.style.transform = `translate3d(0,${(E.SIO(sp) * 130).toFixed(1)}px,0)`; el.bcs.style.opacity = sp > 0 && sp < 1 ? Math.sqrt(Math.sin(Math.PI * sp)).toFixed(3) : 0; }
    if (vis(el.lnP, t >= T.scan - .1 && t < T.bcOut + OUTD)) { typed(el.lnP, LN.P, t, .2); fx(el.lnP, t, null, T.bcOut); }
    if (fx(el.mc, t, T.card, T.rOut, { s0: .96, post: bob(4, .6) })) swap(ROWS.map((r, i) => el['fd' + i]), [T.card, ...T.rows], null, t);
    if (vis(el.lnR, t >= T.lnR - .12 && t < T.rOut + OUTD)) { typed(el.lnR, LN.R, t, .4); fx(el.lnR, t, null, T.rOut); }

    /* 6. lab results that change what the guide says */
    if (vis(el.lnF, t >= T.lnF - .12 && t < T.fOut + OUTD)) { typed(el.lnF, LN.F, t, .5); fx(el.lnF, t, null, T.fOut); }
    if (vis(el.lc, t >= T.lab && t < T.drop - .25)) {
      const a = E.OUT(P(t, T.lab, .6)), z = E.SOFT(P(t, T.zOut + .1, .34)), g = mixB(LC, DOT, z); g.y += (1 - a) * 28; box(el.lc, g, z > 0 ? '' : bob(5, .6));
      el.lc.style.opacity = E.SIO(P(t, T.lab, .22)).toFixed(3); el.lc.style.filter = a < .97 ? `blur(${((1 - a) * 8).toFixed(1)}px)` : '';
      swap([el.lb0, el.lb1], [T.lab, T.lt[0]], T.zOut, t);
      const tint = E.SIO(P(t, T.lt[0] - .2, .4)); el.lc.style.background = `color-mix(in srgb,#FFF1D6 ${(tint * 100).toFixed(0)}%,#fff)`; el.lcor.style.opacity = E.SIO(P(t, T.zOut + .1, .18)).toFixed(3); el.lc.classList.toggle('sh', t < T.zOut + .12);
      el.lm0.style.transform = `translate3d(${(mix(LAB[6], LAB[7], E.SOFT(P(t, T.lab + .45, .8))) * 290 - 11).toFixed(1)}px,0,0)`;
    }
    fx(el.lnZ, t, T.lab + .7, T.zOut, { dy: 16 });

    /* 7. it all folds into one dot, the dot floods the screen on the drop, and the name lands */
    if (vis(el.fill, t >= T.drop - .27 && t < T.drop + .1)) circ(el.fill, 195, 422, mix(13, 1100, E.IN(P(t, T.drop - .27, .29))));
    if (vis(el.gG, t >= T.drop - .02)) {
      WORDS.forEach((w, i) => { const e = el['wd' + i], t0 = T.words[i], t1 = (T.words[i + 1] || T.lock) - .25; if (!vis(e, t >= t0 && t < t1 + .22)) return; const p = E.BRAKE(P(t, t0, .32)), q = E.IN(P(t, t1, .22)); e.style.transform = `translate3d(0,${(-46 * q).toFixed(1)}px,0) scale(${mix(1.18, 1, p).toFixed(3)})`; e.style.filter = (1 - p) + q > .03 ? `blur(${(8 * (1 - p) + 9 * q).toFixed(1)}px)` : ''; e.style.opacity = (E.SIO(P(t, t0, .1)) * (1 - q * q)).toFixed(3); });
      const p = E.HERO(P(t, T.lock, 1.2)); el.mark.style.transform = `scale(${mix(.5, 1, p).toFixed(3)}) rotate(${((1 - Math.min(1, p)) * -18).toFixed(2)}deg) ${bob(2, 1)}`; el.mark.style.opacity = E.SIO(P(t, T.lock, .12)).toFixed(3);
      dash(el.mk1, E.SIO(P(t, T.lock + .15, .55))); dash(el.mk2, E.OUT(P(t, T.lock + .5, .5)));
      (el.name._l || (el.name._l = [...el.name.children])).forEach((s, i) => { const a = E.OUT(P(t, T.lock + .22 + i * .05, .55)); s.style.transform = `translateY(${((1 - a) * 105).toFixed(1)}%) rotateX(${((1 - a) * -60).toFixed(1)}deg)`; });
      (el.tg._w || (el.tg._w = [...el.tg.children])).forEach((w, i) => { const a = E.OUT(P(t, T.tag2 + i * .1, .55)); w.style.transform = `translateY(${((1 - a) * 18).toFixed(1)}px)`; w.style.opacity = E.SIO(P(t, T.tag2 + i * .1, .2)).toFixed(3); });
      SH.forEach(o => { const a = E.OUT(P(t, T.lock + .7 + o.i * .1, .8)); o.e.style.transform = `translate3d(${(6.5 * o.z * Math.sin(TAU * TR * 2 / D + o.i * 1.9)).toFixed(1)}px,${(9.4 * o.z * Math.sin(TAU * TR * 3 / D + o.i * 1.3)).toFixed(1)}px,0) rotate(${(12 * Math.sin(TAU * TR / D + o.i)).toFixed(2)}deg) scale(${mix(.4, 1, a).toFixed(3)})`; o.e.style.opacity = E.SIO(P(t, T.lock + .7 + o.i * .1, .25)).toFixed(3); });
    }
    const gb = P(t, T.go, .6); el.go.style.opacity = CL(gb * 3).toFixed(3); el.go.style.transform = `translate3d(0,${((1 - E.OUT(gb)) * 30).toFixed(1)}px,0)`; el.go.style.pointerEvents = gb > .5 ? 'auto' : 'none';

    /* the hand, and the ring where it presses */
    let cx = 0, cy = 0, co = 0, cp = 0, rx = 0, ry = 0, rp = -1; const tap = (t0, from, to, at) => { if (t >= at && t < at + .55) { rx = to[0]; ry = to[1]; rp = (t - at) / .55; } if (t < t0 || t > at + .45) return; const p = E.SOFT(P(t, t0, at - t0 - .08)), q = E.IN(P(t, at + .14, .3)); cx = mix(from[0], to[0] + 8, p) + 16 * Math.sin(Math.PI * p) + q * 40; cy = mix(from[1], to[1] + 12, p) + q * 70; co = E.SIO(P(t, t0, .18)) * (1 - q); cp = Math.sin(Math.PI * P(t, at - .08, .2)); };
    tap(T.pick - .7, [330, 720], [PKX, PKY], T.pick); tap(T.shut - .58, [320, 760], [195, 670], T.shut);
    if (vis(el.cur, co > .01)) { el.cur.style.opacity = co.toFixed(3); el.cur.style.transform = `translate3d(${cx.toFixed(1)}px,${cy.toFixed(1)}px,0) scale(${(1 - cp * .12).toFixed(3)})`; }
    if (vis(el.ring, rp >= 0)) { circ(el.ring, rx, ry, mix(14, 60, E.OUT(rp))); el.ring.style.opacity = (1 - rp).toFixed(3); }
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
