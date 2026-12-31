'use strict';
/* Progress: weight trend, eaten against burned, nutrients, and a plain weekly report. Charts are small inline SVG. */
const Progress = {};
const rangeDays = () => ui.range === 'week' ? 7 : ui.range === 'month' ? 30 : 90;
function svgBars(days, w, h) {
  // one column per day: burn as a soft bar behind, eaten in front; coloured by which side it landed on
  const vals = days.map(k => ({ k, eat: dayTotals(k).k, burn: (Calc.burn(k) || {}).total || 0, tg: Calc.target(k).kcal }));
  const max = Math.max(1, ...vals.map(v => Math.max(v.eat, v.burn, v.tg))) * 1.08, n = vals.length, gap = n > 31 ? 1 : n > 10 ? 3 : 8, bw = (w - gap * (n - 1)) / n, y = v => h - 18 - (h - 26) * v / max;
  let out = '';
  vals.forEach((v, i) => {
    const x = i * (bw + gap), logged = v.eat >= 1;
    if (v.burn) out += `<rect x="${x}" y="${y(v.burn)}" width="${bw}" height="${h - 18 - y(v.burn)}" rx="${Math.min(5, bw / 2)}" fill="var(--soft)"/>`;
    if (logged) out += `<rect x="${x + bw * 0.18}" y="${y(v.eat)}" width="${bw * 0.64}" height="${h - 18 - y(v.eat)}" rx="${Math.min(4, bw / 3)}" fill="${v.burn && v.eat > v.burn * 1.04 ? 'var(--warn)' : 'var(--eat)'}"/>`;
    if (n <= 10) out += `<text x="${x + bw / 2}" y="${h - 4}" text-anchor="middle">${DOW[pdate(v.k).getDay()][0]}</text>`;
    else if (i % Math.ceil(n / 6) === 0) out += `<text x="${x}" y="${h - 4}">${MON[pdate(v.k).getMonth()]} ${pdate(v.k).getDate()}</text>`;
  });
  const d = vals.map((v, i) => `M${i * (bw + gap)} ${y(v.tg)}H${i * (bw + gap) + bw + (i < n - 1 ? gap : 0)}`).join(''); out += `<path d="${d}" fill="none" stroke="var(--ink3)" stroke-width="1" stroke-dasharray="3 4"/>`;
  return `<svg class="chart" viewBox="0 0 ${w} ${h}" height="${h}" preserveAspectRatio="none"><defs><linearGradient id="ga" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FF8E42"/><stop offset="1" stop-color="#EA5216"/></linearGradient><linearGradient id="gw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E0A23A"/><stop offset="1" stop-color="#C77700"/></linearGradient></defs>${out}</svg>`;
}
function svgLine(points, w, h, color, goal) {
  if (points.length < 2) return '';
  const xs = points.map(p => p[0]), ys = points.map(p => p[1]).concat(goal != null ? [goal] : []), x0 = Math.min(...xs), x1 = Math.max(...xs) || 1, lo = Math.min(...ys), hi = Math.max(...ys), padY = Math.max(0.5, (hi - lo) * 0.2), a = lo - padY, b = hi + padY;
  const X = x => 6 + (w - 12) * (x - x0) / Math.max(1, x1 - x0), Y = y => 10 + (h - 30) * (1 - (y - a) / (b - a));
  const d = points.map((p, i) => (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join(' ');
  // a 7-point moving average shows the trend under the daily wobble
  const avg = points.map((p, i) => { const sl = points.slice(Math.max(0, i - 3), i + 4); return [p[0], sl.reduce((s, q) => s + q[1], 0) / sl.length]; });
  const d2 = avg.map((p, i) => (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join(' ');
  return `<svg class="chart" viewBox="0 0 ${w} ${h}" height="${h}">${goal != null ? `<line x1="0" x2="${w}" y1="${Y(goal)}" y2="${Y(goal)}" stroke="var(--good)" stroke-width="1.2" stroke-dasharray="3 4"/><text x="${w - 4}" y="${Y(goal) - 5}" text-anchor="end">goal ${fmt(goal, 1)}</text>` : ''}<path d="${d}" fill="none" stroke="${color}" stroke-opacity=".28" stroke-width="1.5"/>${points.length >= 5 ? `<path d="${d2}" fill="none" stroke="${color}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>` : ''}${points.map(p => `<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="${points.length > 40 ? 1.6 : 3}" fill="${color}"/>`).join('')}<text x="6" y="${h - 4}">${MON[pdate(points[0][2]).getMonth()]} ${pdate(points[0][2]).getDate()}</text><text x="${w - 6}" y="${h - 4}" text-anchor="end">${MON[pdate(points[points.length - 1][2]).getMonth()]} ${pdate(points[points.length - 1][2]).getDate()}</text></svg>`;
}
Progress.stats = function (n) {
  const t = today(), days = []; for (let i = n - 1; i >= 0; i--) days.push(addDays(t, -i));
  const logged = days.filter(k => dayTotals(k).k >= 600 && k !== t || (k === t && dayTotals(k).k >= 600 && new Date().getHours() >= 20));
  const sum = {}; NUT.forEach(k => sum[k] = 0); let burn = 0, bn = 0, as = 0, onT = 0;
  logged.forEach(k => { const d = Guide.dayNutrients(k); NUT.forEach(x => sum[x] += d[x] || 0); as += d.as || 0; const b = Calc.burn(k); if (b) { burn += b.total; bn++; } const tg = Calc.target(k).kcal; if (Math.abs(d.k - tg) <= tg * 0.1) onT++; });
  const c = logged.length || 1, avg = {}; NUT.forEach(k => avg[k] = sum[k] / c); avg.as = as / c;
  return { days, logged: logged.length, avg, burn: bn ? burn / bn : null, onTarget: onT };
};
Progress.page = function () {
  const n = rangeDays(), st = Progress.stats(n), W = 340, tgt = Calc.target().kcal, u = Calc.usualBurn();
  const ws = D.weights.filter(w => w.d >= addDays(today(), -Math.max(n, 30))), base = ws.length ? ws[0].d : today();
  const pts = ws.map(w => [daysBetween(base, w.d), wVal(w.kg), w.d]), tr = Calc.trend(Math.max(28, n)), lb = Calc.learnedBurn();
  const first = D.weights[0], kg = Calc.kg(), diff = st.burn != null ? st.avg.k - st.burn : null, proj = diff != null ? diff * 7 / KCAL_PER_KG : null;
  const lim = Guide.limits(today());
  const nutRow = (id, key, color) => { const l = lim[id]; if (!l) return ''; const v = key === 'as' ? st.avg.as : st.avg[key], pct = v / l.val, bad = l.kind === 'max' ? pct > 1 : pct < 0.7; return `<div><div class="row between"><span style="font-weight:600">${l.name}</span><span class="sub num">${fmt(v)} / ${fmt(l.val)} ${l.unit} <span class="pill ${bad ? 'bad' : 'good'}" style="margin-left:4px">${l.kind === 'max' ? (pct > 1 ? 'over' : 'inside') : (pct >= 1 ? 'reached' : pct >= 0.7 ? 'close' : 'low')}</span></span></div><div class="mt8">${bar(pct, bad ? 'var(--bad)' : color)}</div></div>`; };
  const macroK = 4 * st.avg.p + 4 * st.avg.c + 9 * st.avg.f || 1;
  return `<div class="row between"><div class="title">Progress</div><button class="icon-btn" data-act="share" aria-label="Share my progress" style="margin-left:auto;margin-right:8px"><svg viewBox="0 0 24 24"><path d="M12 15V4"/><path d="M8 8l4-4 4 4"/><path d="M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/></svg></button><button class="btn small ghost" data-act="weigh">${I.scale}<span>Weigh in</span></button></div>
    <div class="seg mt16">${[['week', 'Week'], ['month', 'Month'], ['q', '3 months']].map(r => `<button class="${ui.range === r[0] ? 'on' : ''}" data-act="range" data-r="${r[0]}">${r[1]}</button>`).join('')}</div>
    <div class="card tone-e mt12"><div class="eyebrow">Eaten against burned, daily average</div>
      ${st.logged ? `<div class="row mt12" style="gap:0"><div class="grow"><div class="mid">${fmt(st.avg.k)}</div><div class="tiny">eaten</div></div><div class="grow"><div class="mid">${st.burn ? fmt(st.burn) : '–'}</div><div class="tiny">burned</div></div><div class="grow"><div class="mid ${diff == null ? '' : Math.abs(diff) < 75 ? 'c-good' : ''}">${diff == null ? '–' : (diff > 0 ? '+' : '−') + fmt(Math.abs(diff))}</div><div class="tiny">${diff == null ? '' : Math.abs(diff) < 75 ? 'sakto' : diff < 0 ? 'deficit' : 'surplus'}</div></div></div>` : `<div class="empty">Log a few full days to see this.</div>`}
      <div class="mt16">${svgBars(st.days, W, 150)}</div><div class="legend mt8"><span><i class="dot" style="background:var(--eat)"></i>Eaten</span><span><i class="dot" style="background:var(--warn)"></i>Over burn</span><span><i class="dot" style="background:var(--line)"></i>Burned</span><span>- - Target</span></div>
      ${proj != null && st.logged >= 3 ? `<div class="note info mt16">Keep eating like this and you ${Math.abs(proj) < 0.05 ? 'hold your weight' : (proj < 0 ? 'lose' : 'gain') + ' about <b>' + wFmt(Math.abs(proj), 2) + ' a week</b>, ' + wFmt(Math.abs(proj) * 4.35) + ' a month'}. ${st.logged} of ${n} days counted.</div>${proj < -0.05 && Calc.guard() ? `<div class="note warn mt12">${guardSay()} You are eating less than you burn.</div>` : ''}` : ''}
      <button class="btn soft mt12" data-act="whatif">What if I eat…</button></div>
    <div class="sect"><span class="h2">Weight</span><span class="sub">${kg ? wFmt(kg) : ''}</span></div>
    <div class="card tone-b">${pts.length >= 2 ? svgLine(pts, W, 170, 'var(--navy)', S.goal.targetKg ? wVal(S.goal.targetKg) : S.goal.targetKg) + `<div class="three mt12"><div><div class="tiny">Start</div><b class="num">${fmt(wVal(first.kg), 1)}</b></div><div><div class="tiny">Change</div><b class="num">${kgTxt(kg - first.kg)}</b></div><div><div class="tiny">Trend</div><b class="num">${tr ? kgTxt(tr.perWeek) + '/wk' : '–'}</b></div></div>` : `<div class="empty">Weigh in on a few different days to see your trend.</div>`}
      ${lb ? `<div class="note info mt16">Scale check: your weight trend says you really burn about <b>${fmt(lb.total)} kcal</b> a day${u ? '; ' + (u.src === 'watch' ? 'the watch says ' : 'the formula says ') + fmt(u.total) : ''}. ${u && Math.abs(lb.total - u.total) > 200 ? 'They disagree by more than 200, which usually means some food is going unlogged or portions are off.' : 'They agree closely.'}</div>` : ''}</div>
    ${bodyCards()}
    <div class="sect"><span class="h2">Where calories come from</span></div>
    <div class="card tone-m">${st.logged ? `<div class="bar thick" style="display:flex;height:12px"><i style="width:${st.avg.p * 4 / macroK * 100}%;background:var(--pro);border-radius:6px 0 0 6px"></i><i style="width:${st.avg.c * 4 / macroK * 100}%;background:var(--carb);border-radius:0"></i><i style="width:${st.avg.f * 9 / macroK * 100}%;background:var(--fat);border-radius:0 6px 6px 0"></i></div><div class="row mt12" style="gap:16px">${[['Protein', st.avg.p, 4, 'var(--pro)'], ['Carbs', st.avg.c, 4, 'var(--carb)'], ['Fat', st.avg.f, 9, 'var(--fat)']].map(m => `<div class="macro"><b>${fmt(m[1])} g</b><small><i class="dot" style="background:${m[3]}"></i> ${m[0]} ${Math.round(m[1] * m[2] / macroK * 100)}%</small></div>`).join('')}</div>${meals(st.days)}` : `<div class="empty">Nothing logged in this period.</div>`}</div>
    <div class="sect"><span class="h2">Limits, daily average</span></div>
    <div class="card tone-l"><div class="stack">${st.logged ? [['added_sugar_g', 'as', 'var(--sug)'], ['sodium_mg', 'na', 'var(--sod)'], ['sat_fat_g', 'sf', 'var(--fat)'], ['fiber_g', 'fb', 'var(--fib)'], ['protein_g', 'p', 'var(--pro)'], ['cholesterol_mg', 'ch', 'var(--carb)']].map(x => nutRow(x[0], x[1], x[2])).join('') : '<div class="empty">Nothing logged in this period.</div>'}</div></div>
    ${report(st, n)}`;
};
function bodyCards() {
  const row = (l, r) => `<div class="row between" style="padding:8px 0;border-top:1px solid var(--line)"><span class="sub">${l}</span>${r}</div>`;
  const ms = [['waist', 'Waist'], ['hip', 'Hips']].map(m => { const v = D.body.filter(b => b[m[0]] != null).sort((a, b) => a.d < b.d ? -1 : 1); if (!v.length) return ''; const last = v[v.length - 1], d = last[m[0]] - v[0][m[0]]; return row(m[1] + ' · ' + nice(last.d), `<span class="num" style="font-weight:600">${fmt(last[m[0]], 1)} cm${v.length > 1 ? ' (' + (d > 0 ? '+' : d < 0 ? '−' : '') + fmt(Math.abs(d), 1) + ')' : ''}</span>`); }).join('');
  const ws = D.weights.slice().sort((a, b) => a.d < b.d ? 1 : -1).slice(0, 14).map(w => row(nice(w.d) + ' · ' + wFmt(w.kg), `<button class="link" data-act="weight-del" data-d="${w.d}">Delete</button>`)).join('');
  return (ms ? `<div class="sect"><span class="h2">Measurements</span></div><div class="card">${ms}</div>` : '') + (ws ? `<details class="fold mt12"><summary><span>Past weigh-ins</span></summary><div class="fold-in">${ws}</div></details>` : '');
}
A['weight-del'] = el => { if (!confirm('Delete this weigh-in?')) return; D.weights = D.weights.filter(w => w.d !== el.dataset.d); saveK('weights'); if (D.weights.length) { S.profile.kg = D.weights.slice().sort((a, b) => a.d < b.d ? -1 : 1).pop().kg; saveS(); } render(); };
function meals(days) { const rows = MEALS.map(m => { let s = 0, c = 0; days.forEach(k => { const l = (D.days[k] || { e: [] }).e.filter(e => e.meal === m[0]); if (l.length) { s += sumEntries(l).k; c++; } }); return [m[1], c ? s / c : 0]; }); return `<div class="mt16">${rows.map(r => `<div class="row between" style="padding:8px 0;border-top:1px solid var(--line)"><span class="sub">${r[0]}</span><span class="num" style="font-weight:600">${r[1] ? fmt(r[1]) + ' avg' : '–'}</span></div>`).join('')}</div>`; }
function report(st, n) {
  if (st.logged < 3) return '';
  const lines = [], good = [], lim = Guide.limits(today());
  good.push(`${st.logged} of ${n} days logged in full.`);
  if (st.onTarget) good.push(`${st.onTarget} day${st.onTarget > 1 ? 's' : ''} within 10% of your calorie target.`);
  const chk = (id, key, over, under) => { const l = lim[id]; if (!l) return; const v = key === 'as' ? st.avg.as : st.avg[key]; if (l.kind === 'max' && v > l.val * 1.05) lines.push(over(v, l)); if (l.kind === 'min' && v < l.val * 0.8) lines.push(under(v, l)); };
  chk('added_sugar_g', 'as', (v, l) => `Added sugar averages ${fmt(v)} g against a limit of ${fmt(l.val)} g. Sweet drinks are usually the quickest cut.`);
  chk('sodium_mg', 'na', (v, l) => `Sodium averages ${fmt(v)} mg against ${fmt(l.val)}. Sawsawan, instant noodles and processed meats add up fast.`);
  chk('sat_fat_g', 'sf', (v, l) => `Saturated fat averages ${fmt(v)} g against ${fmt(l.val)} g. Fatty pork cuts, chicken skin and gata are the usual sources.`);
  chk('fiber_g', 'fb', null, (v, l) => `Fibre averages ${fmt(v)} g; aim for ${fmt(l.val)}. Add a serving of gulay or a fruit to two meals.`);
  chk('protein_g', 'p', null, (v, l) => `Protein averages ${fmt(v)} g; aim for ${fmt(l.val)}. Egg, fish, tokwa or chicken at each meal closes the gap.`);
  // the foods that contributed most
  const by = {}; st.days.forEach(k => (D.days[k] || { e: [] }).e.forEach(e => { by[e.n] = (by[e.n] || 0) + entryTotals(e).k; }));
  const top = Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 5);
  return `<div class="sect"><span class="h2">${n === 7 ? 'This week' : 'This period'} in short</span></div><div class="card"><ul class="plain good">${good.map(x => `<li>${x}</li>`).join('')}</ul>${lines.length ? `<ul class="plain bad">${lines.map(x => `<li>${x}</li>`).join('')}</ul>` : `<p class="sub mt8">All your limits held on average.</p>`}${top.length ? `<div class="eyebrow mt16">Most of your calories came from</div>${top.map(t => `<div class="row between" style="padding:8px 0;border-top:1px solid var(--line)"><span class="sub ell grow">${esc(t[0])}</span><span class="num" style="font-weight:600">${fmt(t[1])}</span></div>`).join('')}` : ''}</div>`;
}
A.share = async () => { const n = rangeDays(), st = Progress.stats(n), from = addDays(today(), 1 - n), ws = D.weights.filter(w => w.d >= from); if (!st.logged && ws.length < 2) return toast('Log a few days first'); const text = [`Kain, last ${n} days`, st.logged ? `${st.logged} days logged, about ${fmt(st.avg.k)} kcal a day` : '', ws.length > 1 ? 'Weight ' + kgTxt(ws[ws.length - 1].kg - ws[0].kg) : ''].filter(Boolean).join('\n'); try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); toast('Copied'); } } catch (e) { if (e && e.name !== 'AbortError') toast('Could not share'); } };
A.range = el => { ui.range = el.dataset.r; render(); };
