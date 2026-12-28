'use strict';
/* The maths: what the body burns, the calorie target, macro goals, and what a given intake does to weight.
   Burn comes from the watch (Apple Health: active + resting energy) whenever we have it; the formula is the fallback. */
const KCAL_PER_KG = 7700;
const Calc = {};
Calc.age = () => { if (!S.profile.birth) return 30; const b = pdate(S.profile.birth), n = new Date(); let a = n.getFullYear() - b.getFullYear(); if (n < new Date(n.getFullYear(), b.getMonth(), b.getDate())) a--; return clamp(a, 13, 100); };
Calc.kg = k => { let b = null; for (const x of D.weights) if ((!k || x.d <= k) && (!b || x.d >= b.d)) b = x; return b ? b.kg : S.profile.kg; };
Calc.bmr = () => { const p = S.profile, kg = Calc.kg(); if (!kg || !p.cm) return null; return 10 * kg + 6.25 * p.cm - 5 * Calc.age() + (p.sex === 'M' ? 5 : -161); };
Calc.formulaBurn = () => { const b = Calc.bmr(); return b ? b * (S.profile.activity || 1.2) : null; };

/* Watch data for a day. A day still in progress has only part of its resting energy, so it is "partial". */
Calc.watch = k => { const b = D.burn[k]; if (!b || !(b.a > 0 || b.r > 0)) return null; return { a: b.a || 0, r: b.r || 0, total: (b.a || 0) + (b.r || 0), partial: k >= today() }; };
Calc.minRest = () => Math.max(600, 0.8 * (Calc.bmr() || 0));
Calc.full = (w, min) => !w.partial && w.r >= (min || Calc.minRest());
// Average full-day burn from the watch over the last `n` complete days (needs at least 3).
Calc.watchAvg = (n, endKey) => { const end = endKey || today(); const vals = [], min = Calc.minRest(); for (let i = 1; i <= (n || 14); i++) { const w = Calc.watch(addDays(end, -i)); if (w && Calc.full(w, min)) vals.push(w); } if (vals.length < 3) return null; const avg = f => vals.reduce((s, v) => s + f(v), 0) / vals.length; return { total: avg(v => v.total), a: avg(v => v.a), r: avg(v => v.r), days: vals.length }; };
/* Best estimate of total burn for a day.
   past day with watch data -> the measured total
   today with watch data    -> active so far + a full day's resting (from the average, else the formula)
   otherwise                -> watch average, else formula (+ exercise logged by hand, net of resting) */
Calc.burn = function (k) {
  const w = Calc.watch(k), avg = Calc.watchAvg(14, k > today() ? today() : k), form = Calc.formulaBurn(), bmr = Calc.bmr();
  const manual = ((D.days[k] || {}).x || []).reduce((s, x) => s + (x.kcal || 0), 0);
  if (w && Calc.full(w)) return { total: w.total, active: w.a, resting: w.r, src: 'watch' };
  if (w && !w.partial) { const rest = Math.max(avg ? avg.r : (bmr || 0), w.r); return { total: rest + w.a, active: w.a, resting: rest, src: 'watch-part' }; }
  if (w && w.partial) { const rest = avg ? avg.r : (bmr || w.r); const active = Math.max(w.a, 0); return { total: rest + active, active, resting: rest, src: 'watch-today', soFar: w.total, expected: avg ? avg.total : null }; }
  if (avg && k >= addDays(today(), -1)) return { total: avg.total, active: avg.a, resting: avg.r, src: 'watch-avg' };
  if (form) return { total: form + manual, active: form - (bmr || form) + manual, resting: bmr || form, src: 'formula' };
  return null;
};
// The burn we plan a normal day around (the target should not jump every time a workout lands).
Calc.usualBurn = () => { const a = Calc.watchAvg(14); if (a) return { total: a.total, src: 'watch', days: a.days }; const f = Calc.formulaBurn(); return f ? { total: f, src: 'formula' } : null; };

Calc.floor = () => S.profile.sex === 'M' ? 1500 : 1200;
Calc.delta = () => { const g = S.goal; return g.mode === 'lose' ? -g.rate * KCAL_PER_KG / 7 : g.mode === 'gain' ? g.rate * KCAL_PER_KG / 7 : 0; };
/* Why no weight-loss deficit applies to this person, or null. Screens read it as tg.guard. */
Calc.guard = function (active) {
  const list = active || Guide.active(), has = id => list.some(c => c.id === id);
  if (Calc.age() < 18) return 'minor';
  if (has('pregnancy')) return 'pregnancy';
  if (has('breastfeeding')) return 'breastfeeding';
  if (Calc.bmi() != null && Calc.bmi() < 18.5) return 'underweight';
  const c = list.find(x => x.no_deficit); return c ? c.id : null;
};
Calc.noLose = () => !!Calc.guard();
/* Is the chosen goal switched off by that guard? Losing: always. Gaining: too, except when underweight. */
Calc.held = guard => !!guard && (S.goal.mode === 'lose' || (S.goal.mode === 'gain' && guard !== 'underweight'));
/* Daily calorie target. Auto: usual burn plus or minus the pace chosen, never under the floor and never a deficit when guarded. */
Calc.target = function (k, base) {
  const g = S.goal, dow = k ? pdate(k).getDay() : new Date().getDay();
  const active = Guide.active(), guard = Calc.guard(active);
  if (!base && g.perDay && g.perDay[dow]) return { kcal: g.perDay[dow], src: 'day', guard };
  if (!g.auto && g.kcal) return { kcal: g.kcal, src: 'own', guard };
  const u = Calc.usualBurn(); if (!u) return { kcal: g.kcal || 2000, src: 'default', guard };
  let d = Calc.delta(), add = 0; if (guard) d = guard === 'underweight' ? Math.max(d, 0) : 0;
  for (const c of active) { if (!c.no_deficit) continue; d = Math.max(d, 0); const e = (c.limits || {}).energy_add_kcal; if (!e) continue; if (e.min != null) d = Math.max(d, e.min); else add = Math.max(add, e.add != null ? e.add : e['trimester_' + (S.profile.trimester || 2)] || 0); }
  const raw = u.total + d + add, fl = Calc.floor();
  return { kcal: Math.round(clamp(raw, fl, 6000) / 10) * 10, src: u.src, floored: raw < fl, burn: u.total, guard };
};
const MACRO_PRESETS = { balanced: [20, 50, 30, 'Balanced'], protein: [30, 40, 30, 'Higher protein'], lowcarb: [30, 25, 45, 'Lower carb'], pcos: [25, 40, 35, 'Steady energy'], custom: [0, 0, 0, 'My own'] };
Calc.macros = function (k) {
  const g = S.goal, kcal = Calc.target(k).kcal;
  if (g.macro === 'grams') { const b = MACRO_PRESETS.balanced; return { p: g.pG ?? Math.round(kcal * b[0] / 400), c: g.cG ?? Math.round(kcal * b[1] / 400), f: g.fG ?? Math.round(kcal * b[2] / 900) }; }
  const pr = g.macro === 'custom' ? [g.pPct, g.cPct, g.fPct] : (MACRO_PRESETS[g.macro] || MACRO_PRESETS.balanced);
  return { p: Math.round(kcal * pr[0] / 100 / 4), c: Math.round(kcal * pr[1] / 100 / 4), f: Math.round(kcal * pr[2] / 100 / 9) };
};
/* What eating `kcal` a day does, against the burn we expect. */
Calc.project = function (kcal, burn) {
  const b = burn != null ? burn : (Calc.usualBurn() || {}).total; if (!b) return null;
  const diff = kcal - b, perWeek = diff * 7 / KCAL_PER_KG;
  return { diff, perWeek, perMonth: perWeek * 30.44 / 7, state: Math.abs(diff) <= Math.max(75, b * 0.04) ? 'even' : diff < 0 ? 'deficit' : 'surplus' };
};
Calc.balance = function (k) {
  const eaten = dayTotals(k).k, b = Calc.burn(k); if (!b) return null;
  const diff = eaten - b.total; return { eaten, burn: b, diff, kg: diff / KCAL_PER_KG, state: Math.abs(diff) <= Math.max(75, b.total * 0.04) ? 'even' : diff < 0 ? 'deficit' : 'surplus' };
};
/* Averages over the last n days that have food logged (a day with under 600 kcal logged is treated as unfinished). */
Calc.avgIntake = function (n, endKey) { const end = endKey || today(); let s = 0, c = 0, bs = 0, bc = 0; for (let i = 1; i <= n; i++) { const k = addDays(end, -i), t = dayTotals(k); if (t.k >= 600) { s += t.k; c++; const b = Calc.burn(k); if (b) { bs += b.total; bc++; } } } return c ? { kcal: s / c, days: c, burn: bc ? bs / bc : null } : null; };
/* Weight trend by least squares over the last `n` days, kg per week. */
Calc.trend = function (n) {
  const from = addDays(today(), -(n || 28)); const w = D.weights.filter(x => x.d >= from).sort((a, b) => a.d < b.d ? -1 : 1);
  if (w.length < 4 || daysBetween(w[0].d, w[w.length - 1].d) < 10) return null;
  const xs = w.map(x => daysBetween(w[0].d, x.d)), ys = w.map(x => x.kg), mx = xs.reduce((a, b) => a + b) / xs.length, my = ys.reduce((a, b) => a + b) / ys.length;
  let sxy = 0, sxx = 0; xs.forEach((x, i) => { sxy += (x - mx) * (ys[i] - my); sxx += (x - mx) * (x - mx); });
  if (!sxx) return null; const slope = sxy / sxx;
  return { perWeek: slope * 7, n: w.length, span: xs[xs.length - 1] };
};
/* Burn worked back from the scale: if intake averaged X and weight moved by Y, burn was X - Y*7700/7. Needs 3+ weeks. */
Calc.learnedBurn = function () {
  const t = Calc.trend(28), a = Calc.avgIntake(28); if (!t || !a || a.days < 18 || t.span < 20) return null;
  const total = a.kcal - t.perWeek * KCAL_PER_KG / 7; if (total < 800 || total > 6000) return null;
  return { total, perWeek: t.perWeek, intake: a.kcal, days: a.days };
};
Calc.etaWeeks = function () { const g = S.goal, kg = Calc.kg(); if (!g.targetKg || !kg || g.mode === 'keep' || (g.mode === 'lose' && Calc.noLose())) return null; const left = g.mode === 'lose' ? kg - g.targetKg : g.targetKg - kg; if (left <= 0) return null; return g.rate > 0 ? left / g.rate : null; };
Calc.bmi = () => { const kg = Calc.kg(), cm = S.profile.cm; return kg && cm ? kg / Math.pow(cm / 100, 2) : null; };

/* Exercise, for people without a watch: net kcal = (MET - 1) x kg x hours, so resting burn is not counted twice. */
const MET = [['Walking, easy', 2.8], ['Walking, normal', 3.8], ['Walking, brisk', 4.8], ['Jogging', 7.5], ['Running 8 km/h', 8.5], ['Running 10 km/h', 9.3], ['Running 12 km/h', 11.5], ['Cycling, easy', 4.0], ['Cycling, moderate', 6.8], ['Cycling, fast', 10.0], ['Stationary bike', 6.8], ['Spin class', 9.0], ['Swimming, easy', 5.8], ['Swimming, hard', 9.8], ['Weights, general', 3.5], ['Weights, hard', 6.0], ['Bodyweight exercises', 3.0], ['Circuit training', 5.0], ['HIIT', 7.0], ['HIIT, all out', 11.0], ['Yoga', 2.3], ['Power yoga', 4.0], ['Pilates', 2.8], ['Stretching', 2.3], ['Elliptical', 5.0], ['Rowing machine', 5.0], ['Stair machine', 9.3], ['Jump rope', 11.0], ['Aerobics', 7.3], ['Zumba / dance fitness', 6.5], ['Dancing', 4.5], ['Badminton, casual', 5.5], ['Badminton, game', 7.0], ['Basketball, casual', 6.0], ['Basketball, game', 8.0], ['Volleyball, casual', 3.0], ['Volleyball, game', 6.0], ['Table tennis', 4.0], ['Tennis', 6.8], ['Football', 7.0], ['Boxing, bag', 5.8], ['Martial arts', 10.3], ['Hiking', 5.3], ['Climbing stairs', 6.8], ['House cleaning', 3.3], ['Laundry by hand', 4.0], ['Cooking', 3.5], ['Carrying groceries', 3.3], ['Child care, on your feet', 3.5]];
Calc.metKcal = (met, min) => Math.max(0, (met - 1) * (Calc.kg() || 60) * min / 60);

/* After activity: plain fluid and salt guidance from active energy. Sweat about 0.5 to 1 L an hour in our heat;
   we estimate from active kcal (roughly 1 mL per kcal of extra work) and say so as a range. */
Calc.replenish = function (k) {
  const b = Calc.burn(k); if (!b) return null; const recorded = b.src === 'watch' || b.src === 'watch-today' || b.src === 'watch-part'; const active = recorded ? b.active || 0 : ((D.days[k] || {}).x || []).reduce((s, x) => s + (x.kcal || 0), 0); if (!active) return null; const avg = Calc.watchAvg(14); const usual = avg ? avg.a : 300;
  const extra = active - usual; const hard = active >= 500 || extra >= 250;
  if (!hard) return null;
  const ml = Math.round(clamp(active * 1.0, 400, 1500) / 50) * 50;
  const kg = Calc.kg() || 60;
  return { active, extra, water: ml, sodium: active >= 700 ? [300, 600] : null, protein: [Math.round(kg * 0.25), Math.round(kg * 0.3)], carbs: active >= 700 ? Math.round(kg * 0.5) : null };
};
