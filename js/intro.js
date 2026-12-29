'use strict';
/* The intro film. Built in code, not a video file: every frame is a pure function of the time t, so it can be
   paused, sought and tested. One world, one camera. Scenes sit side by side in the world and the camera whips
   between them under blur; things turn into the next thing instead of cutting.
   Plays once (S.introSeen < Intro.V), then hands over to the tap-through tour. Bump Intro.V to show it again. */
const Intro = { V: 1, T: 23.4, t: 0, on: false, raf: 0 };
(() => {
  const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), P = (t, a, d) => cl((t - a) / d), mix = (a, b, p) => a + (b - a) * p;
  // cubic-bezier easing, solved by bisection so steep curves stay stable
  const bez = (x1, y1, x2, y2) => p => { if (p <= 0) return 0; if (p >= 1) return 1; let lo = 0, hi = 1, u = p; for (let i = 0; i < 16; i++) { u = (lo + hi) / 2; const x = 3 * (1 - u) * (1 - u) * u * x1 + 3 * (1 - u) * u * u * x2 + u * u * u; if (x < p) lo = u; else hi = u; } return 3 * (1 - u) * (1 - u) * u * y1 + 3 * (1 - u) * u * u * y2 + u * u * u; };
  const E = { whip: bez(.7, .12, 0, .9), brake: bez(.2, .12, .1, .9), acc: bez(.6, .1, .8, .3), io: bez(.6, .25, .35, .8), expo: p => p >= 1 ? 1 : 1 - Math.pow(2, -10 * p), pop: p => { if (p >= 1) return 1; const z = .5, w = 13; return 1 - Math.exp(-z * w * p) * Math.cos(w * Math.sqrt(1 - z * z) * p); } };
  const W = 390, H = 844;
  // where each scene sits in the world
  const AT = { a: [0, 0], b: [0, 0], c: [470, 0], d: [470, -940], e: [940, -940], f: [940, 0] };
  const el = {}; let host = null, reduce = false;
  const MARK = '<svg viewBox="0 0 48 48" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"><path class="mk1" pathLength="1" d="M38 14a17 17 0 1 0 4 10"/><path class="mk2" pathLength="1" d="M17 24l6 6 18-19"/></svg>';
  const ring = (c, id) => `<svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="17" fill="none" stroke="rgba(120,95,70,.13)" stroke-width="5"/><circle id="${id}" cx="22" cy="22" r="17" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1" transform="rotate(-90 22 22)"/></svg>`;
  const words = (s, cls) => s.split(' ').map(w => `<span class="in-w${cls && w.startsWith('*') ? ' ' + cls : ''}">${w.replace('*', '')}</span>`).join(' ');
  const html = () => `
<div class="in-bg"><i></i><i></i><i></i></div>
<div class="in-stage"><div class="in-world" id="in-world">
 <section style="left:${AT.a[0]}px;top:${AT.a[1]}px" id="in-a">
  <div class="in-h" id="a-h" style="left:32px;top:286px"></div>
  <div class="in-pill" id="a-pill" style="left:32px;top:362px"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></div>
  <div class="in-cyc" id="a-w0" style="left:104px;top:356px">food diary</div><div class="in-cyc" id="a-w1" style="left:104px;top:356px">meal scanner</div><div class="in-cyc" id="a-w2" style="left:104px;top:356px">health guide</div>
  <div class="in-eye" id="b-eye" style="left:26px;top:204px">${words('Type it in Tagalog, Bisaya or English')}</div>
  <div class="in-bar" id="b-bar" style="left:24px;top:244px"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/></svg><span id="b-q"></span></div>
  ${[['Sinigang na baboy', '1 bowl', 238], ['Sinigang na bangus', '1 bowl', 165], ['Sinigang na hipon', '1 bowl', 102]].map((r, i) => `<div class="in-rowc" id="b-r${i}" style="left:24px;top:${322 + i * 76}px"><div><b>${r[0]}</b><small>${r[1]}</small></div><em>${r[2]}<small> kcal</small></em></div>`).join('')}
  <div class="in-toast" id="b-ok" style="left:105px;top:400px"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>Logged</div>
 </section>
 <section style="left:${AT.c[0]}px;top:${AT.c[1]}px" id="in-c">
  <div class="in-h" id="c-h" style="left:32px;top:150px"></div>
  <div class="in-photo" id="c-ph" style="left:40px;top:262px"><img src="img/food/sinigang-na-bangus.jpg" alt=""><i class="in-scan" id="c-scan"></i><b class="in-flash" id="c-flash"></b><u></u></div>
  <div class="in-chip" id="c-c0" style="left:24px;top:508px"><b>Sinigang na bangus</b><small>350 g</small></div>
  <div class="in-chip" id="c-c1" style="left:214px;top:566px"><b>Kanin</b><small>155 g</small></div>
  <div class="in-eye" id="c-eye" style="left:0;top:640px;width:390px;text-align:center">${words('Read in about four seconds')}</div>
 </section>
 <section style="left:${AT.d[0]}px;top:${AT.d[1]}px" id="in-d">
  <div class="in-h" id="d-h" style="left:32px;top:120px;width:340px;white-space:normal">${words('See what is left *today', 'acc')}</div>
  <div class="in-hero" id="d-hero" style="left:24px;top:268px"><small>Calories left</small><b id="d-n">0</b><svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="26" fill="none" stroke="rgba(255,255,255,.28)" stroke-width="7"/><circle id="d-arc" cx="32" cy="32" r="26" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1" transform="rotate(-90 32 32)"/></svg></div>
  ${[['Protein', 'var(--pro)', 33, 61], ['Carbs', 'var(--carb)', 77, 180], ['Fat', 'var(--fat)', 38, 61]].map((m, i) => `<div class="in-mt" id="d-m${i}" style="left:${24 + i * 118}px;top:460px">${ring(m[1], 'd-g' + i)}<b><span id="d-v${i}">0</span><small> / ${m[3]} g</small></b><small style="color:${m[1]}">${m[0]}</small></div>`).join('')}
 </section>
 <section style="left:${AT.e[0]}px;top:${AT.e[1]}px" id="in-e">
  <div class="in-h" id="e-h" style="left:32px;top:120px;width:250px;white-space:normal"></div>
  <div class="in-bars" id="e-bars" style="left:75px;top:318px">${[5, 2, 3, 6, 2, 4, 2, 6, 3, 2, 5, 3, 2, 6, 4, 2].map(w => `<i style="width:${w}px"></i>`).join('')}<u id="e-scan"></u></div>
  <div class="in-verdict" id="e-v" style="left:67px;top:340px"><b>Have half</b><small>High in salt for today</small></div>
  ${[['PCOS', 44, 478], ['Gout', 160, 520], ['Prediabetes', 236, 470]].map((c, i) => `<div class="in-cond" id="e-c${i}" style="left:${c[1]}px;top:${c[2]}px">${c[0]}</div>`).join('')}
  <div class="in-eye" id="e-eye" style="left:0;top:590px;width:390px;text-align:center">${words('Answers fit your body and your day')}</div>
 </section>
 <section style="left:${AT.f[0]}px;top:${AT.f[1]}px" id="in-f">
  <div class="in-mark" id="f-mark" style="left:147px;top:262px">${MARK}</div>
  <div class="in-name" id="f-name" style="left:0;top:378px;width:390px">${'Kain'.split('').map(c => `<span>${c}</span>`).join('')}</div>
  <div class="in-tag" id="f-tag" style="left:0;top:452px;width:390px">${words('Free. Private. *Yours.', 'acc')}</div>
 </section>
</div><div class="in-dot" id="in-dot"><i></i></div></div>
<button class="in-go" id="in-go" data-act="intro-done">Show me around</button>
<button class="in-skip" data-act="intro-done">Skip</button>`;

  const tf = (e, o) => { // one place that writes styles
    const s = e.style, op = o.o == null ? 1 : o.o;
    if (op <= .001) { if (s.visibility !== 'hidden') s.visibility = 'hidden'; return; }
    if (s.visibility) s.visibility = '';
    s.opacity = op;
    s.transform = `translate3d(${(o.x || 0).toFixed(2)}px,${(o.y || 0).toFixed(2)}px,0)${o.rx ? ` perspective(900px) rotateX(${o.rx.toFixed(2)}deg)` : ''}${o.ry ? ` rotateY(${o.ry.toFixed(2)}deg)` : ''}${o.r ? ` rotate(${o.r.toFixed(2)}deg)` : ''} scale(${(o.s == null ? 1 : o.s).toFixed(4)}${o.sy != null ? ',' + o.sy.toFixed(4) : ''})`;
    const b = o.b || 0; s.filter = b > .25 ? `blur(${b.toFixed(1)}px)` : '';
  };
  const fl = (t, i, a = 3) => Math.sin(t * (.9 + i * .13) + i * 1.7) * a; // gentle float, different per element
  // typed line: text appears one character at a time with a caret
  const type = (e, full, p, accFrom, caret) => { const n = Math.round(cl(p) * full.length), k = e._n; if (k === n + (caret ? 'c' : '')) return; e._n = n + (caret ? 'c' : ''); const a = full.slice(0, n), cut = accFrom == null ? n : Math.min(n, accFrom); e.innerHTML = a.slice(0, cut) + (n > cut ? `<span class="acc">${a.slice(cut)}</span>` : '') + (caret ? '<i class="in-caret"></i>' : ''); };
  // words rise in one after another: blur clears on time, not on the curve
  const wordsIn = (e, t, t0, gap = .07, d = .5, out) => { const ws = e._w || (e._w = [...e.querySelectorAll('.in-w')]); ws.forEach((w, i) => { const p = P(t, t0 + i * gap, d), q = out == null ? 0 : P(t, out + i * .03, .26); tf(w, { y: (1 - E.expo(p)) * 22 - E.acc(q) * 18, o: Math.min(1, p * 4) * (1 - q), b: 9 * Math.pow(1 - P(t, t0 + i * gap, d * 1.15), 1.6) + q * 8 }); }); };
  const dash = (e, v) => { e.style.strokeDashoffset = (1 - cl(v)).toFixed(4); };
  const num = (e, v) => { const s = Math.round(v).toLocaleString('en-US'); if (e._s !== s) { e._s = s; e.textContent = s; } };

  // camera path: [time, scene, zoom]. Between stops the camera whips; while it rests it keeps drifting in.
  const CAM = [[0, 'a', 1], [7.15, 'c', 1], [11.35, 'd', 1], [15.2, 'e', 1], [19.45, 'f', 1]], WD = .62;
  const cam = t => { let i = 0; while (i < CAM.length - 1 && t >= CAM[i + 1][0] - WD) i++; const c = CAM[i], a = AT[c[1]]; let x = a[0], y = a[1], sp = 0;
    const land = c[0], drift = 1 + .04 * cl((t - land) / 4.2) * (i === CAM.length - 1 ? .5 : 1);
    if (i > 0 && t < land) { const p0 = AT[CAM[i - 1][1]], p = P(t, land - WD, WD), e = E.whip(p), e2 = E.whip(Math.min(1, p + .02)); x = mix(p0[0], a[0], e); y = mix(p0[1], a[1], e); sp = (e2 - e) / .02; return { x, y, z: 1.04 - .09 * Math.sin(p * Math.PI), sp, dx: a[0] - p0[0], dy: a[1] - p0[1] }; }
    return { x, y, z: drift, sp: 0, dx: 0, dy: 0 }; };

  Intro.frame = t => {
    t = cl(t, 0, Intro.T); Intro.t = t; if (!host) return;
    const c = cam(t), blur = Math.min(7, c.sp * 2.4);
    el.world.style.transform = `translate3d(${(W / 2).toFixed(1)}px,${(H / 2).toFixed(1)}px,0) scale(${c.z.toFixed(4)}) translate3d(${(-c.x - W / 2).toFixed(2)}px,${(-c.y - H / 2 + fl(t, 9, 2)).toFixed(2)}px,0)`;
    el.world.style.filter = blur > .4 ? `blur(${blur.toFixed(1)}px)` : '';
    const bg = el.bg.children; for (let i = 0; i < 3; i++) bg[i].style.transform = `translate3d(${(-c.x * (.05 + i * .03) + fl(t * .5, i, 26)).toFixed(1)}px,${(-c.y * (.05 + i * .03) + fl(t * .4, i + 4, 30)).toFixed(1)}px,0)`;
    const vis = (k, a, b) => { const on = t >= a && t <= b, s = el[k].style; if ((s.display === 'none') === on) s.display = on ? '' : 'none'; return on; };

    /* A. Meet your [+] ... then the plus becomes the search bar */
    if (vis('a', -1, 7.9)) {
      const out = P(t, 3.55, .34), o = 1 - out;
      type(el.aH, 'Meet your', P(t, .2, .55), null, t < 1.05 && (t * 2.2 % 1 < .6 || t < .8));
      tf(el.aH, { y: fl(t, 1) - E.acc(out) * 60, o, b: out * 10 });
      const pp = E.pop(P(t, .78, .55)), press = Math.sin(P(t, 3.28, .26) * Math.PI) * .12;
      tf(el.aPill, { y: fl(t, 2), s: Math.max(0, pp) * (1 - press), o: (t > .78 ? 1 : 0) * (1 - P(t, 3.5, .12)) });
      [[.95, 1.72], [1.72, 2.5], [2.5, 3.5]].forEach((w, i) => { const p = P(t, w[0], .34), q = P(t, w[1] - .02, .26); tf(el['aW' + i], { y: (1 - E.expo(p)) * 34 - E.acc(q) * 30 + fl(t, 3), o: Math.min(1, p * 3.5) * (1 - q), b: 12 * Math.pow(1 - P(t, w[0], .4), 1.6) + q * 10 }); });
      // B. search bar opens out of the plus
      const op = E.whip(P(t, 3.42, .62)), bx = mix(-0, 0, op), by = mix(118, 0, op);
      el.bBar.style.clipPath = `inset(0 ${(mix(288, 0, op)).toFixed(1)}px 0 0 round 29px)`;
      const leave = P(t, 6.6, .4);
      tf(el.bBar, { x: mix(8, 0, op), y: by + fl(t, 4, 2) - leave * 0, s: mix(.76, 1, op), o: (t > 3.42 ? 1 : 0) });
      el.bBar.classList.toggle('live', op > .5);
      type(el.bQ, 'sinigang', P(t, 4.05, .62), null, t > 3.95 && t < 5.9 && (t * 2.2 % 1 < .6 || t < 4.7));
      wordsIn(el.bEye, t, 3.9, .05, .45);
      const tap = P(t, 5.62, .3), logged = P(t, 5.86, .5);
      for (let i = 0; i < 3; i++) { const p = P(t, 4.72 + i * .09, .55), e = E.expo(p), pr = i === 0 ? Math.sin(tap * Math.PI) * .05 : 0, away = i === 0 ? 0 : E.acc(P(t, 5.8 + i * .04, .32));
        tf(el['bR' + i], { y: (1 - e) * 46 + fl(t, 5 + i, 2) + away * 40, s: (i === 0 ? mix(1, 1.035, E.expo(logged)) : mix(1, .94, away)) - pr, o: Math.min(1, p * 3) * (i === 0 ? 1 : mix(mix(1, .5, E.expo(P(t, 5.2, .4))), 0, away)), b: 8 * Math.pow(1 - P(t, 4.72 + i * .09, .6), 1.6) + away * 6 }); }
      el.bR0.classList.toggle('hot', t > 5.72);
      tf(el.bOk, { y: (1 - E.pop(logged)) * 26 + fl(t, 8, 2), s: mix(.7, 1, E.pop(logged)), o: Math.min(1, logged * 4) });
    }
    /* C. or just snap it */
    if (vis('c', 6.5, 11.5)) {
      type(el.cH, 'or just snap it', P(t, 7.05, .62), 8, t > 6.9 && t < 8.3 && (t * 2.2 % 1 < .6 || t < 7.7));
      tf(el.cH, { y: fl(t, 1) });
      const p = P(t, 7.5, .7), e = E.brake(p);
      tf(el.cPh, { y: (1 - e) * 120 + fl(t, 2, 4), s: mix(1.5, 1, e), rx: (1 - e) * 26 + fl(t, 6, 1.2), ry: fl(t, 7, 1.6), o: Math.min(1, p * 3), b: (1 - p) * 10 });
      const fpp = P(t, 8.16, .42); el.cFlash.style.opacity = (fpp > 0 && fpp < 1 ? (1 - E.expo(fpp)) * .85 : 0).toFixed(3);
      const sc = P(t, 8.3, 1.25), se = E.io(sc); el.cScan.style.transform = `translate3d(0,${(se * 300).toFixed(1)}px,0)`; el.cScan.style.opacity = (sc > 0 && sc < 1 ? Math.sin(sc * Math.PI) ** .5 : 0).toFixed(3);
      [[8.85, -14, 22], [9.2, 16, 26]].forEach((k, i) => { const q = P(t, k[0], .6), g = E.pop(q); tf(el['cC' + i], { x: (1 - Math.min(1, g)) * k[1], y: (1 - g) * k[2] + fl(t, 3 + i, 3.5), s: mix(.6, 1, g), o: Math.min(1, q * 4), b: 6 * Math.pow(1 - q, 1.6) }); });
      wordsIn(el.cEye, t, 9.55, .06, .45);
    }
    /* D. what is left today */
    if (vis('d', 10.7, 15.4)) {
      wordsIn(el.dH, t, 11.25, .075, .55);
      const p = P(t, 11.3, .8), e = E.brake(p);
      tf(el.dHero, { y: (1 - e) * 90 + fl(t, 2, 3.5), s: mix(1.22, 1, e), rx: (1 - e) * 34 + fl(t, 6, 1), ry: fl(t, 7, 1.4), o: Math.min(1, p * 3), b: (1 - p) * 9 });
      const cnt = E.expo(P(t, 11.75, 1.5)); num(el.dN, mix(1600, 516, cnt)); dash(el.dArc, cnt * .68);
      [33, 77, 38].forEach((v, i) => { const q = P(t, 12.25 + i * .13, .6), g = E.pop(q), f = E.expo(P(t, 12.5 + i * .13, 1.2)); tf(el['dM' + i], { y: (1 - g) * 40 + fl(t, 3 + i, 2), s: mix(.7, 1, g), o: Math.min(1, q * 4), b: 7 * Math.pow(1 - q, 1.6) }); num(el['dV' + i], v * f); dash(el['dG' + i], f * [.54, .43, .62][i]); });
    }
    /* E. should I eat this */
    if (vis('e', 14.6, 19.6)) {
      type(el.eH, 'Should I eat this?', P(t, 15.25, .7), 9, t > 15.1 && t < 16.4 && (t * 2.2 % 1 < .6 || t < 15.95));
      tf(el.eH, { y: fl(t, 1) });
      const bars = el.eBars._b || (el.eBars._b = [...el.eBars.querySelectorAll('i')]), fold = E.whip(P(t, 17.1, .5));
      bars.forEach((b, i) => { const q = E.pop(P(t, 15.95 + i * .028, .5)), wob = 1 + Math.sin(t * 7 + i * 1.3) * .06 * (1 - fold) * (t > 16.4 ? 1 : 0); b.style.transform = `scale(${mix(1, .2, fold).toFixed(3)},${(Math.max(.02, q) * wob * mix(1, .12, fold)).toFixed(3)})`; b.style.opacity = (Math.min(1, q * 3) * (1 - fold)).toFixed(3); });
      tf(el.eBars, { y: fl(t, 2, 3), s: mix(1, .7, fold), o: t > 15.9 ? 1 : 0 });
      const sc = P(t, 16.4, .7); el.eScan.style.transform = `translate3d(${(E.io(sc) * 244 - 2).toFixed(1)}px,0,0)`; el.eScan.style.opacity = (sc > 0 && sc < 1 ? 1 : 0);
      const v = P(t, 17.22, .6), g = E.pop(v); tf(el.eV, { y: (1 - g) * 18 + fl(t, 4, 3), s: mix(.5, 1, g), o: Math.min(1, v * 4), b: 8 * Math.pow(1 - v, 1.6) });
      [0, 1, 2].forEach(i => { const q = P(t, 17.6 + i * .12, .55), k = E.pop(q); tf(el['eC' + i], { y: (1 - k) * 30 + fl(t, 5 + i, 4.5), x: fl(t * .8, 9 + i, 3), s: mix(.6, 1, k), o: Math.min(1, q * 4), b: 6 * Math.pow(1 - q, 1.6) }); });
      wordsIn(el.eEye, t, 18.0, .05, .45);
    }
    /* F. the mark */
    if (vis('f', 18.8, 99)) {
      const p = P(t, 19.45, .7), g = E.pop(p);
      tf(el.fMark, { y: fl(t, 2, 3), s: mix(.12, 1, g), r: (1 - Math.min(1, g)) * -40, o: Math.min(1, P(t, 19.3, .2) * 2) });
      dash(el.mk1, E.io(P(t, 19.7, .6))); dash(el.mk2, E.expo(P(t, 20.15, .5)));
      const ls = el.fName._l || (el.fName._l = [...el.fName.children]); ls.forEach((l, i) => { const q = P(t, 20.2 + i * .07, .55), k = E.pop(q); tf(l, { y: (1 - k) * 30, o: Math.min(1, q * 4), b: 10 * Math.pow(1 - q, 1.6) }); });
      wordsIn(el.fTag, t, 20.85, .22, .5);
      const b = P(t, 21.9, .6), be = E.expo(b); el.go.style.opacity = Math.min(1, b * 3).toFixed(3); el.go.style.transform = `translate3d(0,${((1 - be) * 30).toFixed(1)}px,0)`; el.go.style.pointerEvents = b > .5 ? 'auto' : 'none';
    } else { el.go.style.opacity = 0; el.go.style.pointerEvents = 'none'; }

    /* the finger: a soft dot that flies in, presses, and leaves */
    const d = el.dot; let dx = 0, dy = 0, dop = 0, dpr = 0;
    const path = (t0, from, to, pressAt, leaveAt) => { if (t < t0 || t > leaveAt + .35) return; const p = E.whip(P(t, t0, .55)), q = E.acc(P(t, leaveAt, .35)); dx = mix(from[0], to[0], p) + q * 60; dy = mix(from[1], to[1], p) + q * 90; dop = Math.min(1, P(t, t0, .2)) * (1 - q); dpr = Math.sin(P(t, pressAt, .28) * Math.PI); };
    path(2.72, [330, 640], [59, 385], 3.26, 3.6); path(5.08, [320, 700], [300, 356], 5.6, 5.95);
    d.style.opacity = dop.toFixed(3); d.style.transform = `translate3d(${dx.toFixed(1)}px,${dy.toFixed(1)}px,0) scale(${(1 - dpr * .22).toFixed(3)})`; d.firstChild.style.transform = `scale(${(1 + dpr * 1.1).toFixed(3)})`; d.firstChild.style.opacity = (dpr * .5).toFixed(3);
  };

  const fit = () => { if (!host) return; const s = Math.min(innerWidth / W, innerHeight / H, 1.35); el.stage.style.transform = `translate(-50%,-50%) scale(${s.toFixed(4)})`; };
  Intro.open = () => {
    if (Intro.on) return; Intro.on = true; reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;
    host = document.createElement('div'); host.id = 'intro'; host.innerHTML = html(); document.body.appendChild(host);
    const g = id => host.querySelector('#' + id);
    Object.assign(el, { world: g('in-world'), stage: host.querySelector('.in-stage'), bg: host.querySelector('.in-bg'), dot: g('in-dot'), go: g('in-go'), a: g('in-a'), c: g('in-c'), d: g('in-d'), e: g('in-e'), f: g('in-f'), mk1: host.querySelector('.mk1'), mk2: host.querySelector('.mk2') });
    host.querySelectorAll('[id]').forEach(n => { const m = n.id.match(/^([a-f])-(.+)$/); if (m) el[m[1] + m[2][0].toUpperCase() + m[2].slice(1)] = n; });
    [el.mk1, el.mk2].forEach(p => { p.style.strokeDasharray = 1; });
    el.go.textContent = !S.onboarded ? 'Get started' : (S.tourSeen || 0) < Tour.V ? 'Show me around' : 'Done';
    fit(); addEventListener('resize', fit);
    if (reduce) { Intro.frame(Intro.T); return; } // no motion wanted: show the last frame and the button
    Intro.frame(0); let t0 = 0; const tick = now => { if (!Intro.on) return; if (!t0) t0 = now; if (!Intro.hold) Intro.frame((now - t0) / 1000); if (Intro.t < Intro.T) Intro.raf = requestAnimationFrame(tick); }; Intro.raf = requestAnimationFrame(tick);
  };
  Intro.close = () => { if (!Intro.on) return; Intro.on = false; Intro.hold = false; cancelAnimationFrame(Intro.raf); removeEventListener('resize', fit); const h = host; host = null; S.introSeen = Intro.V; saveS(); h.classList.add('bye'); setTimeout(() => h.remove(), 420); };
  // for checking a frame by hand: Intro.seek(8.4)
  Intro.seek = t => { if (!Intro.on) Intro.open(); Intro.hold = true; Intro.frame(t); };
  Intro.want = () => (S.introSeen || 0) < Intro.V;
  A['intro-done'] = () => { Intro.close(); setTimeout(() => { if (typeof Tour !== 'undefined') Tour.maybe(); }, 380); };
  A['intro-play'] = () => { closeSheet(true); Intro.hold = false; Intro.open(); };
})();
