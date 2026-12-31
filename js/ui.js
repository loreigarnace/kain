'use strict';
/* Screens. render() rebuilds the current tab; sheets sit on top. Clicks route through data-act to A, typing through data-in to IN. */
const ring = (pct, size, stroke, color, inner, track) => { const r = (size - stroke) / 2, c = 2 * Math.PI * r, p = clamp(pct || 0, 0, 1); return `<div class="ring" style="width:${size}px;height:${size}px"><svg width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke="${track || 'rgba(120,95,70,.12)'}" stroke-width="${stroke}"/>${p > 0 ? `<circle class="v" style="--c:${c}" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke="${color}" stroke-width="${stroke}" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - p)}"/>` : ''}</svg><div class="in">${inner || ''}</div></div>`; };
const bar = (pct, color, thick) => `<div class="bar${thick ? ' thick' : ''}"><i style="width:${clamp(pct || 0, 0, 1) * 100}%;background:${color}"></i></div>`;
const LIM_ICON = { added_sugar_g: 'sugar', sodium_mg: 'salt', sat_fat_g: 'butter', fiber_g: 'wheat', protein_g: 'protein', cholesterol_mg: 'heart', carbs_g: 'bowl', alcohol_g: 'glass', caffeine_mg: 'mug', potassium_mg: 'K', iron_mg: 'Fe', calcium_mg: 'Ca' };
const stateColor = s => s === 'over' ? 'var(--bad)' : s === 'near' ? 'var(--warn)' : s === 'low' ? 'var(--ink3)' : 'var(--good)';
const kgTxt = v => (v > 0 ? '+' : v < 0 ? '−' : '') + wFmt(Math.abs(v), 2); // takes kg, shows the person's unit

function render() {
  document.body.classList.remove('sw-on');
  const app = $('#app'); if (!app) return;
  if (typeof Tour !== 'undefined' && Tour.wantInstall()) { app.innerHTML = Tour.installHtml(); return; }
  if (!S.onboarded) { const o = $('.ob', app), top = o && o.classList.contains(Onb.at) ? o.scrollTop : 0; app.innerHTML = Onb.html(); if (top) $('.ob', app).scrollTop = top; return; }
  const page = $('.page', app), st = page && page.dataset.tab === ui.tab ? page.scrollTop : 0;
  const body = ui.tab === 'today' ? pageToday() : ui.tab === 'progress' ? Progress.page() : ui.tab === 'guide' ? pageGuide() : ui.tab === 'check' ? Check.page() : pageMe();
  const enter = ui.shown !== ui.tab + '|' + (ui.tab === 'today' ? ui.day : ''); ui.shown = ui.tab + '|' + (ui.tab === 'today' ? ui.day : '');
  app.innerHTML = `<div class="page${enter ? ' enter' : ''}" data-tab="${ui.tab}">${body}</div><div class="here" data-act="top" aria-hidden="true"></div><button class="totop" data-act="top" aria-label="Back to top">${I_UP}</button>${tabsHtml()}`;
  if (st) $('.page', app).scrollTop = st;
  whereAmI();
  if (enter) countUp(app);
  if (ui.tab === 'progress' && Progress.after) Progress.after();
}
// numbers roll up once when a screen first appears
function countUp(root) {
  if (window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  root.querySelectorAll('[data-count]').forEach(el => { const to = +el.dataset.count; if (!isFinite(to) || Math.abs(to) < 2) return; const t0 = performance.now(), dur = 900; const tick = t => { if (!el.isConnected) return; const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 4); el.textContent = fmt(to * e); if (p < 1) requestAnimationFrame(tick); else el.textContent = fmt(to); }; el.textContent = '0'; requestAnimationFrame(tick); });
}
/* Scrolled down: a slim bar at the top keeps the name of the section you are in, and a button takes you back up. */
const I_UP = '<svg viewBox="0 0 24 24"><path d="M12 19V6M6 11.500l6-6 6 6"/></svg>';
const TAB_NAME = { today: 'Today', progress: 'Progress', check: 'Check', guide: 'Guide', me: 'Me' };
function whereAmI() {
  const page = $('#app>.page'), bar = $('#app>.here'), up = $('#app>.totop'); if (!page || !bar || !up) return;
  const y = page.scrollTop; up.classList.toggle('on', y > 700);
  if (y < 70) { bar.classList.remove('on'); return; }
  const line = bar.getBoundingClientRect().bottom + 6, above = el => el.getBoundingClientRect().top < line;
  let sect = null, fold = null, eye = null;
  page.querySelectorAll('.sect .h2,.mealhead .h2').forEach(el => { if (above(el)) sect = el; });
  page.querySelectorAll('details.fold[open]').forEach(el => { const r = el.getBoundingClientRect(); if (r.top < line && r.bottom > line) fold = el; });
  if (fold) fold.querySelectorAll('.fold-in>.eyebrow').forEach(el => { if (above(el)) eye = el; });
  const parts = [`<b>${TAB_NAME[ui.tab] || ''}</b>`];
  if (fold) { parts.push(`<span>${esc($('summary', fold).textContent.trim())}</span>`); if (eye) parts.push(`<span class="${eye.classList.contains('c-bad') ? 'c-bad' : eye.classList.contains('c-good') ? 'c-good' : ''}">${esc(eye.textContent.trim())}</span>`); }
  else if (sect) parts.push(`<span>${esc(sect.textContent.trim())}</span>`);
  const html = parts.join('<i></i>'); if (bar._h !== html) { bar._h = html; bar.innerHTML = html; }
  bar.classList.add('on');
}
let hereTick = 0;
document.addEventListener('scroll', ev => { const t = ev.target; if (!t.classList || !t.classList.contains('page') || hereTick) return; hereTick = requestAnimationFrame(() => { hereTick = 0; whereAmI(); }); }, true);
A.top = () => { const page = $('#app>.page'); if (page) page.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); };
// a food picture that fails on a weak signal is tried again twice before the icon is left in its place
function picRetry(img) { const n = +(img.dataset.n || 0); if (n >= 2) { img.remove(); return; } img.dataset.n = n + 1; const src = img.getAttribute('src'); img.removeAttribute('src'); setTimeout(() => { if (img.isConnected) img.setAttribute('src', src); }, 1500 * (n + 1)); }
const I_CHECK = '<svg viewBox="0 0 24 24"><path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3"/><path d="M8.500 12.500l2.500 2.500 4.500-5.500"/></svg>';
const tabsHtml = () => `<nav class="tabs">${[['today', 'Today', I.today], ['progress', 'Progress', I.chart], ['check', 'Check', I_CHECK], ['guide', 'Guide', I.leaf], ['me', 'Me', I.me]].map(tabBtn).join('')}${ui.tab === 'today' ? `<button class="fab" data-act="add" aria-label="Add food">${I.plus}</button>` : ''}</nav>`;
const tabBtn = t => `<button class="tab" data-act="tab" data-tab="${t[0]}" aria-current="${ui.tab === t[0]}">${t[2]}<span>${t[1]}</span></button>`;
A.tab = el => { ui.tab = el.dataset.tab; render(); $('.page').scrollTop = 0; };

/* ================= Today ================= */
function weekStrip() {
  const d = pdate(ui.day), start = addDays(ui.day, -d.getDay()), t = today();
  return `<div class="weekbar mt16"><div class="week">${[0, 1, 2, 3, 4, 5, 6].map(i => { const k = addDays(start, i), has = D.days[k] && D.days[k].e.length, tg = has ? Calc.target(k).kcal : 0, p = has && tg ? dayTotals(k).k / tg : 0, c = 2 * Math.PI * 16.5; return `<button data-act="day" data-day="${k}" class="${k === ui.day ? 'sel ' : ''}${k === t ? 'today ' : ''}${has ? 'has' : ''}"><span>${DOW[i][0]}</span><b><svg width="36" height="36"><circle cx="18" cy="18" r="16.5" stroke="rgba(120,95,70,.12)"/>${has ? `<circle cx="18" cy="18" r="16.5" stroke="${p > 1.05 ? 'var(--bad)' : 'var(--acc)'}" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - clamp(p, 0.04, 1))}"/>` : ''}</svg><span>${pdate(k).getDate()}</span></b></button>`; }).join('')}</div></div>`;
}
function pageToday() {
  const k = ui.day, tot = dayTotals(k), tg = Calc.target(k), mac = Calc.macros(k), left = tg.kcal - tot.k, bal = Calc.balance(k), st = streak();
  const over = left < 0;
  const pctDay = tg.kcal ? tot.k / tg.kcal : 0, hello = k === today() ? (new Date().getHours() < 11 ? 'Good morning' : new Date().getHours() < 18 ? 'Good afternoon' : 'Good evening') + (S.profile.name ? ', ' + esc(S.profile.name.split(' ')[0]) : '') : '';
  const hero = `<div class="hero${over ? ' over' : ''}"><div class="row between top"><div><div class="eyebrow">${over ? 'Over by' : 'Left to eat'}</div><div class="big mt8" data-count="${Math.abs(Math.round(left))}">${fmt(Math.abs(left))}</div><div class="sub mt8">${fmt(tot.k)} eaten of ${fmt(tg.kcal)} kcal</div></div>
    ${ring(pctDay, 104, 11, '#fff', `<span class="tiny">${Math.round(pctDay * 100)}%</span>`, 'rgba(255,255,255,.26)')}</div></div>
    <div class="mtiles">${[['Protein', tot.p, mac.p, 'var(--pro)'], [S.goal.netCarbs ? 'Net carbs' : 'Carbs', S.goal.netCarbs ? Math.max(0, tot.c - tot.fb) : tot.c, mac.c, 'var(--carb)'], ['Fat', tot.f, mac.f, 'var(--fat)']].map(m => `<div class="mtile" style="--c:${m[3]}">${ring(m[2] ? m[1] / m[2] : 0, 46, 5.5, m[3], '', `color-mix(in srgb, ${m[3]} 22%, #fff)`)}<b>${fmt(m[1])}<span class="tiny"> / ${fmt(m[2])} g</span></b><small><em></em>${m[0]}</small></div>`).join('')}</div>`;
  return `<div class="row between"><button data-act="calendar" style="text-align:left"><span class="tiny" style="display:block;font-weight:600;margin-bottom:1px">${hello}</span><span class="row" style="gap:6px"><span class="title">${nice(k)}</span>${I.chev}</span></button>
    <div class="row" style="gap:8px">${st ? `<span class="chip" style="background:var(--acc-soft);color:var(--acc-ink)">${st} day${st > 1 ? 's' : ''}</span>` : ''}</div></div>
    ${weekStrip()}<div class="mt16">${hero}</div>${balanceCard(k, bal)}${replenishCard(k)}${limitsCard(k)}
    ${MEALS.map(m => mealCard(k, m)).join('')}${waterCard(k)}${fastCard()}${exerciseCard(k)}`;
}
function balanceCard(k, bal) {
  if (!bal) return `<button class="card mt12 row" data-act="edit-profile" style="width:100%;text-align:left"><div class="grow"><b>Add your height and weight</b><div class="sub">So Kain can work out what you burn.</div></div>${I.chev}</button>`;
  const b = bal.burn, isT = k === today(), src = b.src.indexOf('watch') === 0;
  const word = bal.state === 'even' ? 'Kain' : bal.state === 'deficit' ? 'Deficit' : 'Surplus';
  const gm = S.goal.mode, want = gm === 'lose' ? 'deficit' : gm === 'gain' ? 'surplus' : 'even'; const col = bal.state === want ? 'var(--good)' : bal.state === 'even' || want === 'even' ? 'var(--fat)' : 'var(--bad)';
  const sub = isT ? (b.src === 'watch-today' ? `Watch so far ${fmt(b.soFar)} kcal. Full day expected ${fmt(b.total)}.` : src ? 'From your usual days on the watch.' : 'Estimated from your height, weight and age.') : (b.src === 'watch-part' ? 'Your watch sent only part of this day, so resting energy is estimated.' : src ? 'Measured by your watch.' : 'Estimated from your height, weight and age.');
  const note = bal.eaten < 300 ? 'Log your meals to see where the day lands.' : bal.state === 'even' ? 'Eating about what you burn. Weight holds.' : `${isT ? 'If the day ends here: about ' : 'About '}${kgTxt(bal.kg)} of body weight.`;
  return `<button class="card tone-e mt12" data-act="burn-info" style="width:100%;text-align:left"><div class="row between"><div class="eyebrow">Energy balance</div><span class="pill" style="background:color-mix(in srgb,${col} 14%,transparent);color:${col}">${word}${bal.state === 'even' ? '' : ' ' + fmt(Math.abs(bal.diff))}</span></div>
    <div class="row mt12" style="gap:0"><div class="grow en" style="--c:var(--eat)"><div class="mid">${fmt(bal.eaten)}</div><div class="tiny"><em></em>eaten</div></div><div class="grow en" style="--c:var(--burn)"><div class="mid">${fmt(b.total)}</div><div class="tiny"><em></em>burned${src ? ' · watch' : ''}</div></div><div class="grow en" style="--c:var(--act)"><div class="mid">${fmt(b.active)}</div><div class="tiny"><em></em>of it active</div></div></div>
    ${(() => { const mx = Math.max(b.total, bal.eaten, 1) * 1.08; return `<div class="track mt16"><i style="width:${clamp(bal.eaten / mx, 0, 1) * 100}%;background-color:var(--eat)"></i><u style="left:calc(${clamp(b.total / mx, 0, 1) * 100}% - 1.5px);background:var(--burn)"></u></div><div class="row between tiny mt8"><span class="en" style="--c:var(--eat)"><em></em>Eaten</span><span class="en" style="--c:var(--burn)"><em></em>The line is what you burn</span></div>`; })()}
    <div class="sub mt12">${note}</div><div class="tiny mt4">${sub}</div></button>`;
}
function replenishCard(k) {
  const r = Calc.replenish(k); if (!r || k !== today()) return '';
  const parts = [`Drink about <b>${fmt(r.water)} mL</b> more water over the next few hours`];
  if (r.sodium) parts.push(`add <b>${r.sodium[0]} to ${r.sodium[1]} mg sodium</b> (a pinch of salt in water, broth, or buko juice with a salty snack)`);
  parts.push(`have <b>${r.protein[0]} to ${r.protein[1]} g protein</b> at your next meal`);
  const hbp = Guide.active().some(c => c.id === 'hypertension' || c.id === 'ckd');
  return `<div class="note good mt12"><b>Active day: ${fmt(r.active)} kcal moved.</b> ${parts.join(', ')}.${r.sodium && hbp ? ' With your blood pressure or kidney note, skip the extra salt and just drink water unless your doctor says otherwise.' : ''}</div>`;
}
function limitsCard(k) {
  const st = Guide.status(k), order = ['added_sugar_g', 'sodium_mg', 'sat_fat_g', 'fiber_g', 'protein_g', 'cholesterol_mg', 'carbs_g', 'alcohol_g', 'caffeine_mg', 'potassium_mg'];
  const show = st.filter(s => s.kind === 'max' || s.id === 'fiber_g' || s.id === 'protein_g').sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id)).slice(0, 4);
  if (!show.length) return '';
  return `<div class="sect"><span class="h2">Your limits</span><button class="link" data-act="limits">See all</button></div><div class="card tone-l"><div class="stack">${show.map(limitRow).join('')}</div></div>`;
}
function limitRow(s) {
  const txt = s.kind === 'max' ? (s.left >= 0 ? `${fmt(s.left)} ${s.unit} left` : `${fmt(-s.left)} ${s.unit} over`) : (s.left > 0 ? `${fmt(s.left)} ${s.unit} to go` : 'reached');
  const em = gi(LIM_ICON[s.id] || 'gauge');
  return `<div class="lim"><span class="ico">${em}</span><div class="grow"><div class="row between"><span style="font-weight:600">${s.name}</span><span class="num" style="color:${s.state === 'over' || s.state === 'near' ? stateColor(s.state) : 'var(--ink2)'};font-weight:600;font-size:14px;white-space:nowrap">${txt}</span></div><div class="mt8">${bar(s.pct, stateColor(s.state))}</div></div></div>`;
}
function mealCard(k, m) {
  const list = (D.days[k] ? D.days[k].e : []).filter(e => e.meal === m[0]), t = sumEntries(list);
  const pct = S.goal.mealPct && S.goal.mealPct[m[0]] ? Math.round(Calc.target(k).kcal * S.goal.mealPct[m[0]] / 100) : null;
  return `<div class="mealhead"><span class="ico lg warm">${MEAL_EMO[m[0]] || gi('plate')}</span><span class="h2">${m[1]}</span><span class="sub num">${list.length ? fmt(t.k) + (pct ? ' / ' + fmt(pct) : '') + ' kcal' : (pct ? 'aim ' + fmt(pct) + ' kcal' : '')}</span></div>
    ${list.length ? `<div class="tiny num" style="margin:-4px 4px 10px 62px">Protein ${fmt(t.p)} g · ${S.goal.netCarbs ? 'Net carbs' : 'Carbs'} ${fmt(S.goal.netCarbs ? Math.max(0, t.c - t.fb) : t.c)} g · Fat ${fmt(t.f)} g</div>` : ''}
    <div class="list">${list.map(e => { const et = entryTotals(e); return `<div class="sw"><button class="sw-del" data-act="entry-rm" data-id="${e.id}" tabindex="-1" aria-label="Remove ${esc(e.n)}">Remove</button><button class="item" data-act="entry" data-id="${e.id}"><span class="ico">${foodEmoji(e.n, e.grp)}</span><div class="grow"><div class="nm ell">${esc(e.n)}</div><div class="ds ell">${esc(portionText(e))}${e.b ? ' · ' + esc(e.b) : ''}</div></div><span class="kc">${fmt(et.k)}</span></button></div>`; }).join('')}
    <div class="item" style="min-height:52px"><button class="grow row addrow" data-act="add" data-meal="${m[0]}"><span class="add">+</span>Add food</button>${list.length ? `<button class="link" data-act="meal-menu" data-meal="${m[0]}">More</button>` : (hasMeal(addDays(k, -1), m[0]) ? `<button class="link" data-act="copy-yday" data-meal="${m[0]}">Same as yesterday</button>` : '')}</div></div>`;
}
const hasMeal = (k, meal) => !!(D.days[k] && D.days[k].e.some(e => e.meal === meal));
const portionText = e => { if (e.src === 'import') return 'Whole meal'; if (e.unit) { const base = typeof e.unit === 'string' ? e.unit : '1 serving'; return e.g === 100 ? base : rnd(e.g / 100, 2) + ' × ' + base; } const q = e.q && e.q !== 1 ? rnd(e.q, 2) + ' × ' : ''; return e.lab && !/^1 g$|^100 g$/.test(e.lab) ? `${q}${e.lab} · ${fmt(e.g)} g` : `${fmt(e.g)} g`; };
function waterCard(k) {
  const w = (D.days[k] || {}).w || 0, goal = S.goal.waterMl || 2000;
  return `<div class="sect"><span class="h2">Water</span><span class="sub num">${fmt(w)} / ${fmt(goal)} mL</span></div><div class="card tone-w"><div>${bar(w / goal, 'var(--wat)', true)}</div><div class="row mt12" style="gap:8px">${[250, 350, 500].map(v => `<button class="btn ghost small grow" data-act="water" data-ml="${v}">+${v}</button>`).join('')}<button class="btn ghost small" data-act="water-edit">Edit</button></div></div>`;
}
function fastCard() {
  if (!S.fast.on) return ''; const f = S.fast;
  if (!f.start) return `<div class="sect"><span class="h2">Fasting</span></div><div class="card row"><div class="grow"><b>${f.hours}-hour fast</b><div class="sub">Not running</div></div><button class="btn small acc" data-act="fast-start">Start</button></div>`;
  const hrs = (Date.now() - f.start) / 36e5, left = f.hours - hrs;
  return `<div class="sect"><span class="h2">Fasting</span></div><div class="card"><div class="row between"><div><div class="mid">${Math.floor(hrs)}h ${pad(Math.floor(hrs % 1 * 60))}m</div><div class="sub">${left > 0 ? 'Eating window opens in ' + Math.floor(left) + 'h ' + pad(Math.floor(left % 1 * 60)) + 'm' : 'Goal reached. Eat when you are ready.'}</div></div><button class="btn small ghost" data-act="fast-stop">End</button></div><div class="mt12">${bar(hrs / f.hours, 'var(--sug)', true)}</div></div>`;
}
function exerciseCard(k) {
  const x = (D.days[k] || {}).x || [], w = Calc.watch(k);
  return `<div class="sect"><span class="h2">Movement</span>${S.health.on ? `<button class="link" data-act="health-sync">Refresh</button>` : ''}</div><div class="list">
    ${w ? `<div class="item"><div class="grow"><div class="nm">Apple Watch</div><div class="ds">Active ${fmt(w.a)} · Resting ${fmt(w.r)} kcal${w.partial ? ' so far' : ''}</div></div><span class="kc">${fmt(w.total)}</span></div>` : ''}
    <button class="item" data-act="steps"><div class="grow nm">Steps</div><span class="kc">${(D.days[k] || {}).st ? fmt(D.days[k].st) : 'Add'}</span></button>
    ${x.map(e => `<button class="item" data-act="x-del" data-id="${e.id}"><div class="grow"><div class="nm">${esc(e.n)}</div><div class="ds">${fmt(e.min)} min${w ? ' · already inside your watch total' : ''}</div></div><span class="kc">${fmt(e.kcal)}</span></button>`).join('')}
    <div class="item" style="min-height:52px"><button class="grow row c-acc" style="font-weight:650;gap:8px" data-act="x-add"><span class="add">+</span>Add exercise</button>${!S.health.on ? `<button class="link" data-act="health-setup">Connect watch</button>` : ''}</div></div>`;
}
A.day = el => { ui.day = el.dataset.day; render(); };
A.water = el => { const d = day(ui.day); d.w = Math.max(0, (d.w || 0) + (+el.dataset.ml)); saveDay(ui.day); render(); };
A['water-edit'] = () => openSheet({ id: 'water', title: 'Water', focus: '#w-in', body: () => `<label class="field"><span>Total today, mL</span><input id="w-in" class="input bigin" inputmode="decimal" value="${(D.days[ui.day] || {}).w || ''}"></label><label class="field mt16"><span>Daily goal, mL</span><input id="w-goal" class="input" inputmode="decimal" value="${S.goal.waterMl}"></label>`, foot: () => `<button class="btn" data-act="water-save">Save</button>` });
A['water-save'] = () => { const v = num($('#w-in').value), g = num($('#w-goal').value); day(ui.day).w = Math.max(0, v || 0); saveDay(ui.day); if (g > 0) { S.goal.waterMl = g; saveS(); } closeSheet(); };
A['fast-start'] = () => { S.fast.start = Date.now(); saveS(); render(); };
A['fast-stop'] = () => { S.fast.start = null; saveS(); render(); };
A.calendar = () => { let m = pdate(ui.day); m = new Date(m.getFullYear(), m.getMonth(), 1); const body = () => { const first = m.getDay(), n = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate(), cells = []; for (let i = 0; i < first; i++) cells.push('<span></span>'); for (let d = 1; d <= n; d++) { const k = dkey(new Date(m.getFullYear(), m.getMonth(), d)), has = D.days[k] && D.days[k].e.length; cells.push(`<button data-act="cal-pick" data-day="${k}" class="${k === ui.day ? 'sel ' : ''}${k === today() ? 'today ' : ''}${has ? 'has' : ''}"><b>${d}</b></button>`); } return `<div class="row between"><button class="icon-btn" data-act="cal-prev">${I.back}</button><b>${MON[m.getMonth()]} ${m.getFullYear()}</b><button class="icon-btn" data-act="cal-next" style="transform:rotate(180deg)">${I.back}</button></div><div class="week cal mt12" style="row-gap:6px">${DOW.map(d => `<span class="center tiny">${d[0]}</span>`).join('')}${cells.join('')}</div><button class="btn ghost mt20" data-act="cal-pick" data-day="${today()}">Go to today</button>`; }; A['cal-prev'] = () => { m = new Date(m.getFullYear(), m.getMonth() - 1, 1); renderSheets(); }; A['cal-next'] = () => { m = new Date(m.getFullYear(), m.getMonth() + 1, 1); renderSheets(); }; openSheet({ id: 'cal', title: 'Pick a day', body }); };
A['cal-pick'] = el => { ui.day = el.dataset.day; closeSheet(true); };
A['burn-info'] = () => {
  const k = ui.day, b = Calc.burn(k), u = Calc.usualBurn(), tg = Calc.target(k), lb = Calc.learnedBurn();
  openSheet({ id: 'burn', title: 'Energy balance', body: () => `<div class="card"><div class="eyebrow">How today's burn is worked out</div><p class="sub mt8">${b && b.src === 'watch' ? 'Your watch measured this day: active plus resting energy from Apple Health.' : b && b.src === 'watch-part' ? 'Your watch sent only part of this day. Kain keeps the active energy it recorded and estimates a full day of resting energy.' : b && b.src === 'watch-today' ? 'The day is still going. Kain takes the active energy your watch has recorded so far and adds a full day of resting energy from your recent average.' : b && b.src === 'watch-avg' ? 'No reading for this day yet, so this is the average of your last ' + (u.days || '') + ' days on the watch.' : 'No watch data yet, so this uses the Mifflin-St Jeor formula with your height, weight, age and activity level.'}</p></div>
    <div class="two mt12"><div class="stat"><b>${fmt(u ? u.total : 0)}</b><span>usual daily burn</span></div><div class="stat"><b>${fmt(tg.kcal)}</b><span>your target${tg.floored ? ' (kept at the safe minimum)' : ''}</span></div></div>
    ${lb ? `<div class="note info mt12">From your scale: over the last 4 weeks you ate about ${fmt(lb.intake)} kcal a day and your weight moved ${kgTxt(lb.perWeek)} a week. That works out to a real burn near <b>${fmt(lb.total)} kcal</b>${u ? (u.src === 'watch' ? ' (the watch says ' : ' (the formula says ') + fmt(u.total) + ')' : ''}.</div>` : `<div class="note info mt12">Weigh in a few times a week. After three weeks Kain checks the watch against your scale and tells you if they disagree.</div>`}
    <div class="note info mt12">One kilo of body weight is counted as 7,700 kcal. Real bodies hold and release water, so read these as estimates over weeks, not days.</div><button class="btn ghost mt16" data-act="whatif">What if I eat…</button>` });
};

/* ================= Add food ================= */
let addState = { q: '', tab: 'all', off: [], offQ: '', offBusy: false, logged: {} }, offTimer = 0, offCtl = null;
A.add = el => { ui.addMeal = (el && el.dataset.meal) || ui.addMeal0 || mealByClock(); addState = { q: '', tab: 'all', off: [], offQ: '', offBusy: false, logged: {} }; openSheet({ id: 'add', full: true, title: () => 'Add to ' + MEALS.find(m => m[0] === ui.addMeal)[1], body: addBody, focus: null }); };
function addBody() {
  return `<div class="chips scroll">${MEALS.map(m => `<button class="chip acc ${ui.addMeal === m[0] ? 'on' : ''}" data-act="add-meal" data-meal="${m[0]}">${m[1]}</button>`).join('')}</div>
    <div class="search mt12">${I.search}<input id="q" class="input" placeholder="Search food: togue, adobo, egg…" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search" data-in="q" value="${esc(addState.q)}"></div>
    <div id="addx" class="${addState.q.trim() ? 'gone' : ''}"><div class="tiles mt12"><button class="tile" data-act="scan">${I.barcode}Barcode</button><button class="tile" data-act="photo">${I.camera}Photo</button><button class="tile" data-act="quick">${I.bolt}Quick add</button><button class="tile" data-act="food-new">${I.pen}Create</button></div>
    <button class="btn ghost mt12" data-act="say">Type or say several foods</button></div>
    <div class="seg mt16">${[['all', 'All'], ['mine', 'My foods'], ['meals', 'Meals'], ['recipes', 'Recipes']].map(t => `<button class="${addState.tab === t[0] ? 'on' : ''}" data-act="add-tab" data-t="${t[0]}">${t[1]}</button>`).join('')}</div>
    <div id="results" class="mt12">${resultsHtml()}</div>`;
}
function foodRow(f, opts) {
  const dp = DB.defaultPortion(f), kc = DB.kcalFor(f, dp.g), w = DB.ready ? Guide.worst(f) : null, done = addState.logged[f.id];
  const name = f.loc && normTxt(f.loc) !== normTxt(f.n) ? f.loc : f.n;
  return `<div class="item"><button class="grow row" style="text-align:left;min-width:0" data-act="food" data-id="${esc(f.id)}"><span class="ico" style="position:relative">${foodEmoji(name, f.g)}${w ? `<span class="flagdot ${w}" style="position:absolute;right:-2px;top:-2px;box-shadow:0 0 0 2px var(--card)"></span>` : ''}</span><div class="grow"><div class="nm">${esc(name)}</div><div class="ds ell">${f.b ? esc(f.b) + ' · ' : ''}${fmt(kc)} kcal · ${esc(dp.q && dp.q !== 1 ? rnd(dp.q, 2) + ' × ' : '')}${esc(dp.lab)}${f.loc && name !== f.n ? ' · ' + esc(f.n) : ''}</div></div></button><button class="add ${done ? 'done' : ''}" data-act="food-quick" data-id="${esc(f.id)}" aria-label="Log">${done ? '✓' : '+'}</button></div>`;
}
const mealRow = m => `<div class="item"><button class="grow row" style="text-align:left;min-width:0" data-act="meal-log" data-id="${m.id}"><div class="grow"><div class="nm">${esc(m.n)}</div><div class="ds">${m.items.length} items · ${fmt(sumEntries(m.items).k)} kcal</div></div><span class="add">+</span></button><button class="link" data-act="meal-edit" data-id="${m.id}">Edit</button></div>`;
const recipeRow = r => `<button class="item" data-act="food" data-id="${esc('r:' + r.id)}"><div class="grow"><div class="nm">${esc(r.n)}</div><div class="ds">${r.servings} servings · ${fmt(recipeFood(r).per.k * recipeFood(r).s[0][1] / 100)} kcal each</div></div>${I.chev}</button>`;
const named = list => { const toks = normTxt(addState.q).split(' ').filter(Boolean); return toks.length ? list.filter(x => toks.every(t => normTxt(x.n).includes(t))) : list; };
function resultsHtml() {
  const q = addState.q.trim(), tab = addState.tab;
  if (tab === 'meals') { const l = named(D.meals); return l.length ? `<div class="list">${l.map(mealRow).join('')}</div>` : `<div class="empty">${q ? 'No saved meal by that name.' : 'No saved meals yet. Log a meal, then tap More on it and choose Save as a meal.'}</div>`; }
  if (tab === 'recipes') { const l = named(D.recipes); return `<button class="btn ghost" data-act="recipe-new">New recipe</button>` + (l.length ? `<div class="list mt12">${l.map(recipeRow).join('')}</div>` : `<div class="empty">${q ? 'No recipe by that name.' : 'Put in the ingredients of a dish you cook and Kain works out one serving.'}</div>`); }
  if (tab === 'mine') { const list = q ? (DB.mine || []).filter(f => f._t.includes(normTxt(q))) : (DB.mine || []); return list.length ? `<div class="list">${list.map(foodRow).join('')}</div>` : `<div class="empty">Foods you create or scan appear here.</div>`; }
  if (!DB.ready) return `<div class="empty">Loading the food list…</div>`;
  if (!q) {
    const rec = D.recent.slice(0, 25);
    const staples = ['l:Steamed white rice', 'u:Egg, whole, cooked, hard-boiled', 'u:Egg, whole, cooked, fried', 'u:Bananas, raw', 'u:Chicken, broilers or fryers, breast, meat only, cooked, roasted', 'u:Coffee, brewed', 'u:Bread, white, commercially prepared', 'u:Milk, whole'].map(DB.get).filter(Boolean);
    return rec.length ? `<div class="eyebrow" style="margin:6px 4px 8px">Recent</div><div class="list">${rec.map(foodRow).join('')}</div>` : `<div class="eyebrow" style="margin:6px 4px 8px">Common</div><div class="list">${(staples.length ? staples : DB.search('rice', 6)).map(foodRow).join('')}</div><div class="empty">Search in Filipino, Bisaya, English or any language.</div>`;
  }
  const res = DB.search(q, 40), off = addState.offQ === q ? addState.off : [];
  const saved = named(D.recipes).map(recipeRow).concat(named(D.meals).map(mealRow)).join('');
  return (saved ? `<div class="eyebrow" style="margin:6px 4px 8px">Saved</div><div class="list mt12">${saved}</div><div class="mt12"></div>` : '')
    + (res.length ? `<div class="list">${res.map(foodRow).join('')}</div>` : saved ? '' : `<div class="empty">Nothing by that name in the built-in list.</div>`)
    + `<div class="eyebrow" style="margin:22px 4px 8px">Packaged, branded and restaurants</div>` + (off.length ? `<div class="list">${off.map(foodRow).join('')}</div>${addState.offBusy ? '<div class="empty">Looking for more online…</div>' : ''}` : `<div class="empty">${addState.offBusy ? 'Looking online…' : addState.offErr ? 'Could not reach the online list. Check your connection.' : addState.offQ === q ? 'No packaged or restaurant match.' : q.length < 3 ? 'Type a bit more to look online.' : 'Looking online…'}</div>`)
    + `<button class="btn ghost mt16" data-act="food-new">Can't find it? Add it yourself</button>`;
}
const updResults = () => { const r = $('#results'); if (r) r.innerHTML = resultsHtml(); };
IN.q = el => { { const ax = $('#addx'); if (ax) ax.classList.toggle('gone', !!el.value.trim()); }
  addState.q = el.value; if (!['all', 'mine', 'meals', 'recipes'].includes(addState.tab)) { addState.tab = 'all'; $$('.seg button').forEach(b => b.classList.toggle('on', b.dataset.t === 'all')); }
  addState.offBusy = addState.offErr = false; updResults(); clearTimeout(offTimer); if (offCtl) offCtl.abort();
  const q = el.value.trim(); if (q.length < 3 || addState.tab !== 'all') return;
  offTimer = setTimeout(() => {
    // two sources side by side: our own big list (fast) and the online list (slow, retried); whichever lands first shows first
    addState.offBusy = true; addState.offErr = false; addState.off = []; addState.offQ = ''; offCtl = new AbortController(); const sig = offCtl.signal;
    const parts = { big: [], off: [] }; let left = 2, fails = 0;
    const land = (k, list) => { if (sig.aborted || addState.q.trim() !== q) return; if (list) { list.forEach(f => { if (!f._t) f._t = normTxt(f.n + ' ' + (f.b || '')); DB.byId[f.id] = f; }); parts[k] = list; } else fails++;
      left--; const seen = new Set(); addState.off = parts.big.concat(parts.off).filter(f => { const key = normTxt(f.n + ' ' + (f.b || '')) + '|' + Math.round(f.per.k / 10); if (seen.has(key)) return false; seen.add(key); return true; });
      addState.offQ = q; addState.offBusy = left > 0; addState.offErr = !left && fails === 2; updResults(); };
    Big.search(q, 24).then(l => land('big', l), () => land('big', null));
    OFF.search(q, sig).then(l => land('off', l), e => { if (e.name !== 'AbortError') land('off', null); });
  }, 450);
};
A['add-meal'] = el => { ui.addMeal = el.dataset.meal; renderSheets(true); };
A['add-tab'] = el => { addState.tab = el.dataset.t; renderSheets(true); };
function quickLog(f, g, lab, q) { const e = makeEntry(f, g, lab, q, ui.addMeal); logEntry(ui.day, e, f); addState.logged[f.id] = true; return e; }
A['food-quick'] = el => { const f = foodById(el.dataset.id); if (!f) return; const dp = DB.defaultPortion(f); const imp = Guide.impact(f, dp.g, ui.day).find(i => i.level === 'over'); quickLog(f, dp.g, dp.lab, dp.q); toast(imp ? `Logged. ${imp.name} is now over by ${fmt(imp.over)} ${imp.unit}.` : `Logged to ${MEALS.find(m => m[0] === ui.addMeal)[1].toLowerCase()}`); updResults(); };
const foodById = id => id.startsWith('r:') ? recipeFood(D.recipes.find(r => 'r:' + r.id === id)) : DB.get(id);

/* ----- one food: portion, amount, what it does to the day ----- */
let fs = null; // { food, pi (portion index), q, g, edit: entry|null }
A.food = el => openFood(foodById(el.dataset.id));
function openFood(food, entry, onLog) {
  if (!food) return; const ps = DB.portions(food);
  if (entry) { let pi = ps.findIndex(p => p[0] === entry.lab); if (pi >= 0 && Math.abs(ps[pi][1] * (entry.q || 1) - entry.g) > 0.5) pi = -1; if (pi < 0) { ps.unshift([entry.lab || fmt(entry.g) + ' g', entry.g / (entry.q || 1)]); pi = 0; } fs = { food, ps, pi, q: entry.q || 1, edit: entry, meal: entry.meal }; }
  else { const dp = DB.defaultPortion(food); let pi = ps.findIndex(p => p[0] === dp.lab), q = dp.q || 1; if (pi < 0 || Math.abs(ps[pi][1] * q - dp.g) > 0.5) { pi = ps.findIndex(p => p[1] === 1); if (pi < 0) pi = ps.push(['1 g', 1]) - 1; q = dp.g; } fs = { food, ps, pi, q, edit: null, meal: ui.addMeal || mealByClock(), onLog }; }
  openSheet({ id: 'food', title: entry ? 'Edit entry' : 'Add food', body: foodBody, foot: () => `<div class="row">${fs.edit ? `<button class="btn danger" style="width:auto" data-act="entry-del">Delete</button>` : ''}<button class="btn acc grow" data-act="food-log">${fs.edit ? 'Save' : 'Log it'}</button></div>` });
}
const fsGrams = () => Math.max(0, fs.ps[fs.pi][1] * (fs.q || 0));
function foodBody() {
  const f = fs.food, g = fsGrams(), per = f.per, v = k => per[k] != null ? per[k] * g / 100 : null, flags = Guide.flags(f);
  const imp = fs.edit ? [] : Guide.impact(f, g, ui.day), kc = v('k') || 0, tg = Calc.target(ui.day).kcal, eaten = dayTotals(ui.day).k;
  const rows = [['p', 'var(--pro)'], ['c', 'var(--carb)'], ['f', 'var(--fat)']].map(m => `<div class="macro"><b>${fmt(v(m[0]), 1)} g</b><small>${NUT_INFO[m[0]][0]}</small>${bar((v(m[0]) || 0) * (m[0] === 'f' ? 9 : 4) / Math.max(1, kc), m[1])}</div>`).join('');
  const more = ['fb', 'sg', 'as', 'sf', 'na', 'po', 'ch', 'ca', 'fe', 'al', 'cf'].filter(k => per[k] != null || k === 'as').map(k => { const val = k === 'as' ? Guide.addedSugar({ n: f.n, g: f.g, per }) * g / 100 : v(k); if (k === 'as' && !val && per.as == null) return ''; return `<div class="row between" style="padding:9px 0;border-top:1px solid var(--line)"><span class="sub">${NUT_INFO[k][0]}${k === 'as' && per.as == null ? ' (estimate)' : ''}</span><span class="num" style="font-weight:600">${fmt(val, NUT_INFO[k][2])} ${NUT_INFO[k][1]}</span></div>`; }).join('');
  return `<div class="card"><div class="h2">${esc(f.loc && normTxt(f.loc) !== normTxt(f.n) ? f.loc : f.n)}</div><div class="tiny mt4">${esc([f.b, f.loc && normTxt(f.loc) !== normTxt(f.n) ? f.n : '', f.src === 'usda' ? 'USDA' : f.src === 'off' ? 'Open Food Facts' : f.src === 'local' ? 'Kain estimate from a usual recipe' : f.src === 'chain' ? 'From the chain\'s published nutrition' : f.src === 'chainest' ? 'Kain estimate, the chain does not publish this' : f.src === 'usdab' ? 'USDA Branded Foods, from the label' : f.src === 'menustat' ? 'MenuStat 2018, from the restaurant\'s published nutrition. Menus change, so check if it looks off' : f.src === 'mine' ? 'Your food' : f.src === 'scan' ? 'From your photo' : ''].filter(Boolean).join(' · '))}</div>
    <div class="row between mt16"><div><span class="big" id="fs-k">${fmt(kc)}</span><span class="sub"> kcal</span></div><div class="tiny" style="text-align:right">${f.unit ? 'weight not published' : fmt(g) + ' g'}<br>${Math.round(kc / tg * 100)}% of your day</div></div>
    <div class="row mt16" style="gap:16px">${rows}</div></div>
    <div class="sect"><span class="h2">How much</span></div>
    <div class="chips">${fs.ps.map((p, i) => `<button class="chip ${i === fs.pi ? 'on' : ''}" data-act="fs-p" data-i="${i}">${esc(p[0])}</button>`).join('')}</div>
    <div class="stepper mt12"><button data-act="fs-step" data-d="-1">−</button><input id="fs-q" class="input" inputmode="decimal" data-in="fsq" value="${fs.qText != null ? esc(fs.qText) : rnd(fs.q, 2)}"><button data-act="fs-step" data-d="1">+</button></div>
    <div class="chips scroll mt12">${MEALS.map(m => `<button class="chip acc ${fs.meal === m[0] ? 'on' : ''}" data-act="fs-meal" data-meal="${m[0]}">${m[1]}</button>`).join('')}</div>
    ${flagNotes(flags)}
    ${impactHtml(imp)}
    ${!fs.edit && eaten + kc > tg && kc > 0 ? `<div class="note ok mt12">This takes the day ${fmt(eaten + kc - tg)} kcal past your target.</div>` : ''}
    ${more ? `<div class="sect"><span class="h2">Nutrition facts</span><span class="sub">for ${f.unit ? rnd(g / 100, 2) + ' serving' : fmt(g) + ' g'}</span></div><div class="card facts" style="padding:4px 18px">${more}</div>` : ''}
    ${f.how ? `<div class="tiny mt12" style="padding:0 4px">How this was worked out: ${esc(f.how)}</div>` : ''}${f.odd ? `<div class="note warn mt12">The numbers on this online entry look inconsistent. Check them against the label.</div>` : ''}
    ${!fs.edit && !fs.recipe && f.id.startsWith('r:') ? `<button class="btn ghost mt16" data-act="recipe-edit">Edit this recipe</button><button class="btn danger mt12" data-act="recipe-del">Delete recipe</button>` : f.src === 'mine' ? `<button class="btn ghost mt16" data-act="food-edit">Edit this food</button>${!fs.edit && !fs.recipe && f.id.startsWith('m:') ? `<button class="btn danger mt12" data-act="mine-del">Delete food</button>` : ''}` : `<button class="btn ghost mt16" data-act="food-fix">Numbers look wrong? Fix my copy</button>`}`;
}
/* one note per meaning: red = go easy, green = good for you (cautions are never yellow: red is the only "negative" colour) */
function flagNotes(flags) {
  const grp = (lv, cls, head) => { const l = flags.filter(f => f.level === lv); return l.length ? `<div class="note ${cls} mt12"><b>${head}.</b> ${l.map(f => esc(f.say)).join(' ')}</div>` : ''; };
  return grp('avoid', 'bad', 'Best to skip') + grp('limit', 'bad', 'In small amounts') + grp('good', 'good', 'Good for you');
}
function impactHtml(imp) {
  const u = i => fmt(i.add, i.unit === 'g' ? 1 : 0) + ' ' + i.unit;
  const already = imp.filter(i => i.level === 'over' && i.room <= 0), tips = imp.filter(i => i.level === 'over' && i.room > 0), big = imp.filter(i => i.level === 'big');
  return (already.length ? `<div class="note bad mt12"><b>Already over today:</b> ${already.map(i => `${i.name.toLowerCase()} (+${u(i)})`).join(', ')}.</div>` : '')
    + tips.slice(0, 2).map(i => `<div class="note bad mt12"><b>${i.name} goes over.</b> This adds ${u(i)}; you have ${fmt(i.room, i.unit === 'g' ? 1 : 0)} ${i.unit} left today.${i.maxGrams > 5 ? (fs && fs.food && fs.food.unit ? ` About ${rnd(i.maxGrams / 100, 1)} of a serving stays inside your limit.` : ` Up to about ${fmt(i.maxGrams)} g of this stays inside your limit.`) : ''}</div>`).join('')
    + big.slice(0, 2).map(i => `<div class="note ok mt12"><b>${Math.round(i.share * 100)}% of your ${i.name.toLowerCase()} limit.</b> ${fmt(i.room, i.unit === 'g' ? 1 : 0)} ${i.unit} left after this.</div>`).join('');
}
A['fs-p'] = el => { fs.qText = null; const old = fs.ps[fs.pi][1]; fs.pi = +el.dataset.i; const g = fs.ps[fs.pi][1]; if (fs.food.unit) fs.q = 1; else if (g === 1 || g === 100) { const gr = old * (fs.q || 0); fs.q = g === 1 ? Math.round(gr) : rnd(gr / 100, 2); } else if (old === 1 || old === 100) fs.q = 1; renderSheets(true); };
A['fs-step'] = el => { fs.qText = null; const step = fs.ps[fs.pi][1] === 1 ? 10 : fs.ps[fs.pi][1] === 100 ? 0.25 : 0.5; fs.q = Math.max(0, rnd((fs.q || 0) + step * (+el.dataset.d), 2)); renderSheets(true); };
IN.fsq = el => { fs.qText = el.value; const v = num(el.value); fs.q = v == null ? 0 : v; clearTimeout(IN._t); IN._t = setTimeout(() => renderSheets(true), 450); };
A['fs-meal'] = el => { fs.meal = el.dataset.meal; renderSheets(true); };
A['food-log'] = () => {
  const g = fsGrams(); if (!(g > 0)) return toast('Enter an amount');
  const lab = fs.ps[fs.pi][0];
  if (fs.edit) { const e = fs.edit; Object.assign(e, { g, lab, q: fs.q, meal: fs.meal }); saveDay(ui.day); D.usual[e.fid] = { g, lab, q: fs.q }; saveK('usual'); closeSheet(); toast('Saved'); return; }
  const prev = ui.addMeal; ui.addMeal = fs.meal; const e = quickLog(fs.food, g, lab, fs.q); ui.addMeal = prev || fs.meal;
  const cb = fs.onLog; closeSheet(); if (cb) cb(e); toast('Logged'); updResults();
};
A.entry = el => { const e = (D.days[ui.day] || { e: [] }).e.find(x => x.id === el.dataset.id); if (!e) return; const f = DB.get(e.fid) || { id: e.fid, n: e.n, b: e.b, g: e.grp, per: e.per, s: e.unit ? [[typeof e.unit === 'string' ? e.unit : '1 serving', 100]] : [], pu: e.pu, gi: e.gi, src: e.src, unit: !!e.unit }; openFood(Object.assign({}, f, { per: e.per, n: e.n }), e); };
A['entry-rm'] = el => { const k = ui.day, d = D.days[k], i = d ? d.e.findIndex(x => x.id === el.dataset.id) : -1; if (i < 0) return; const e = d.e[i]; removeEntry(k, e.id); render(); toastUndo('Removed ' + e.n, () => { const dd = day(k); dd.e.splice(Math.min(i, dd.e.length), 0, e); saveDay(k); render(); }); };
/* Swipe a diary row left to show Remove. Only a clearly sideways drag counts, so scrolling the page is never caught. */
(() => {
  const W = 92; let it = null, x0 = 0, y0 = 0, base = 0, dx = 0, mode = 0, open = null, block = 0;
  const set = (el, x, anim) => { el.style.transition = anim ? 'transform .26s cubic-bezier(.2,.8,.2,1)' : 'none'; el.style.transform = x ? 'translateX(' + x + 'px)' : ''; el.parentNode.classList.toggle('open', x < 0); document.body.classList.toggle('sw-on', x < 0); };
  const shut = () => { if (open && open.isConnected) set(open, 0, true); open = null; };
  document.addEventListener('touchstart', ev => { const el = ev.target.closest('.sw > .item'); if (open && open !== el) { const onDel = ev.target.closest('.sw-del'); if (!onDel) shut(); } it = el; if (!it) return; const t = ev.touches[0]; x0 = t.clientX; y0 = t.clientY; base = open === it ? -W : 0; dx = 0; mode = 0; }, { passive: true });
  document.addEventListener('touchmove', ev => { if (!it) return; const t = ev.touches[0], mx = t.clientX - x0, my = t.clientY - y0; if (!mode) { if (Math.abs(mx) < 8 && Math.abs(my) < 8) return; mode = Math.abs(mx) > Math.abs(my) * 1.3 ? 1 : 2; } if (mode !== 1) return; if (ev.cancelable) ev.preventDefault(); let x = base + mx; if (x > 0) x = 0; if (x < -W) x = -W - (-W - x) * 0.25; dx = x; set(it, x, false); }, { passive: false });
  const end = () => { if (!it) return; if (mode === 1) { block = performance.now(); if (dx < -W * 0.45) { set(it, -W, true); open = it; } else { set(it, 0, true); if (open === it) open = null; } } it = null; mode = 0; };
  document.addEventListener('touchend', end); document.addEventListener('touchcancel', end);
  // a tap on an open row closes it instead of opening the food; a tap right after a swipe does nothing
  document.addEventListener('click', ev => { const el = ev.target.closest('.sw > .item'); if (performance.now() - block < 350 && el) { ev.stopPropagation(); ev.preventDefault(); return; } if (open && el === open) { ev.stopPropagation(); ev.preventDefault(); shut(); } }, true);
})();
A['entry-del'] = () => { removeEntry(ui.day, fs.edit.id); closeSheet(); toast('Removed'); };

/* ----- quick add, own foods ----- */
const nutForm = (v, withName) => `${withName ? `<label class="field"><span>Name</span><input id="nf-n" class="input" value="${esc(v.n || '')}" placeholder="e.g. Lola's biko"></label><label class="field mt12"><span>Brand (optional)</span><input id="nf-b" class="input" value="${esc(v.b || '')}"></label>` : ''}
  <div class="two mt12"><label class="field"><span>Serving name</span><input id="nf-sl" class="input" value="${esc(v.sl || '1 serving')}"></label><label class="field"><span>Serving weight, g</span><input id="nf-w" class="input" inputmode="decimal" value="${v.w || ''}" placeholder="100"></label></div>
  <div class="eyebrow mt20" style="margin-left:4px">Per serving, from the label</div>
  <div class="two mt8">${[['k', 'Calories'], ['p', 'Protein g'], ['c', 'Carbs g'], ['f', 'Fat g'], ['fb', 'Fibre g'], ['sg', 'Sugar g'], ['as', 'Added sugar g'], ['sf', 'Saturated fat g'], ['na', 'Sodium mg'], ['ch', 'Cholesterol mg']].map(x => `<label class="field"><span>${x[1]}</span><input id="nf-${x[0]}" class="input" inputmode="decimal" value="${v[x[0]] != null ? v[x[0]] : ''}"></label>`).join('')}</div>`;
function readNutForm(needName) {
  const n = needName ? $('#nf-n').value.trim() : '', w = num($('#nf-w').value), sg = w > 0 ? w : 100, per = {};
  ['k', 'p', 'c', 'f', 'fb', 'sg', 'as', 'sf', 'na', 'ch'].forEach(k => { const x = num($('#nf-' + k).value); if (x != null && x >= 0) per[k] = rnd(x * 100 / sg, 2); });
  if (needName && !n) { toast('Give it a name'); return null; }
  if (per.k == null) { if (per.p != null || per.c != null || per.f != null) per.k = rnd(4 * (per.p || 0) + 4 * (per.c || 0) + 9 * (per.f || 0)); else { toast('Enter the calories'); return null; } }
  return { n, b: needName ? $('#nf-b').value.trim() : '', per, s: [[$('#nf-sl').value.trim() || '1 serving', sg]] };
}
A.quick = () => openSheet({ id: 'quick', title: 'Quick add', focus: '#qa-k', body: () => `<p class="sub">For when you only know the calories.</p><label class="field mt12"><span>Calories</span><input id="qa-k" class="input bigin" inputmode="decimal"></label><div class="three mt12">${[['p', 'Protein g'], ['c', 'Carbs g'], ['f', 'Fat g']].map(x => `<label class="field"><span>${x[1]}</span><input id="qa-${x[0]}" class="input" inputmode="decimal"></label>`).join('')}</div><label class="field mt12"><span>What was it (optional)</span><input id="qa-n" class="input" placeholder="Quick add"></label>`, foot: () => `<button class="btn acc" data-act="quick-save">Log it</button>` });
A['quick-save'] = () => { const k = num($('#qa-k').value); const [p, c, f] = ['p', 'c', 'f'].map(x => { const v = num($('#qa-' + x).value); return v >= 0 ? v : null; }); const kc = k != null ? k : (p || c || f ? 4 * (p || 0) + 4 * (c || 0) + 9 * (f || 0) : null); if (!(kc > 0)) return toast('Enter the calories'); const per = { k: kc }; if (p != null) per.p = p; if (c != null) per.c = c; if (f != null) per.f = f; const food = { id: '', n: $('#qa-n').value.trim() || 'Quick add', per, s: [['1 serving', 100]], src: 'quick' }; day(ui.day).e.push(makeEntry(food, 100, '1 serving', 1, ui.addMeal)); saveDay(ui.day); closeSheet(); toast('Logged'); };
let nfEdit = null;
function openFoodForm(v, title, onSave) { nfEdit = { v, onSave }; openSheet({ id: 'nf', title, body: () => nutForm(nfEdit.v, true), foot: () => `<button class="btn acc" data-act="food-save">Save</button>` }); }
A['food-new'] = () => openFoodForm({ n: addState.q.trim() }, 'New food', f => { openFood(f); });
A['food-save'] = () => { const noW = !(parseFloat(($('#nf-w') || {}).value) > 0); const r = readNutForm(true); if (!r) return; const v = nfEdit.v; ['po', 'ca', 'fe', 'al', 'cf'].forEach(k => { if (v.per0 && v.per0[k] != null) r.per[k] = v.per0[k]; }); const food = { id: v.id && v.id.startsWith('m:') ? v.id : 'm:' + uid(), n: r.n, b: r.b, g: 'My foods', per: r.per, s: r.s, src: 'mine', code: v.code || '', pu: v.pu || null, gi: v.gi || null }; if (v.unit && noW) food.unit = true; D.mine = D.mine.filter(f => f.id !== food.id); D.mine.unshift(food); saveK('mine'); DB.indexMine(); const cb = nfEdit.onSave; ui.sheets.pop(); if (topSheet() && topSheet().id === 'food') ui.sheets.pop(); renderSheets(); toast('Saved to My foods'); if (cb) cb(DB.byId[food.id]); };
const formFromFood = f => { const s = (f.s && f.s[0]) || ['1 serving', 100], o = { id: f.id, n: f.n, b: f.b, sl: s[0], w: f.unit ? '' : s[1], unit: !!f.unit, code: f.code, pu: f.pu, gi: f.gi, per0: f.per }; Object.keys(f.per).forEach(k => o[k] = rnd(f.per[k] * s[1] / 100, 1)); return o; };
A['food-edit'] = () => openFoodForm(formFromFood(fs.food), 'Edit food', afterFix());
A['food-fix'] = () => { const v = formFromFood(fs.food); v.id = ''; openFoodForm(v, 'Fix my copy', afterFix()); };

/* ----- several foods from one sentence ----- */
const SAY_N = { a: 1, an: 1, one: 1, isa: 1, isang: 1, usa: 1, two: 2, dalawa: 2, dalawang: 2, duha: 2, three: 3, tatlo: 3, tatlong: 3, tulo: 3, four: 4, apat: 4, upat: 4, five: 5, lima: 5, limang: 5, six: 6, anim: 6, seven: 7, pito: 7, eight: 8, walo: 8, nine: 9, siyam: 9, ten: 10, sampu: 10, half: 0.5, kalahati: 0.5, kalahating: 0.5 };
const SAY_UNIT = /^(kg|kilos?|ml|l|lit(?:er|re)s?|oz|ounces?|lbs?|pounds?|tsp|teaspoons?|g|grams?|cups?|tasa|tbsp|tablespoons?|pcs?|pieces?|piraso|slices?|bowls?|glass(?:es)?|baso|packs?|sachets?|cans?|bottles?|sticks?|cloves?|servings?|orders?)$/;
const SAY_STOP = /^(na|ng|sa|nga|may|of|the|my|some|po|ko|yung|ang|mga|for|din|rin|lang|then|also|i|had|ate|have|kumain|ako|um|uh|breakfast|lunch|dinner|snack|merienda|almusal|tanghalian|hapunan|today|kanina|this|morning)$/;
const SAY_PREP = /^(large|medium|small|fresh|freshly|chopped|minced|sliced|diced|grated|crushed|peeled|boneless|skinless|extra|to|taste|about|around|mga)$/;
const sayNum = w => { const f = /^(\d+)\/(\d+)$/.exec(w || ''); return f ? (+f[2] ? +f[1] / +f[2] : null) : /^\d[\d.,]*$/.test(w || '') ? num(w.replace(/,(?=\d{3})/g, '')) : SAY_N[w] != null ? SAY_N[w] : null; };
/* Speech has no commas. "scrambled egg one cup rice two bananas" is cut where a new amount starts;
   "rice one cup chicken two pieces" (it ends on an amount) is cut after each amount instead. */
function sayCut(w) {
  const L = w.length, isN = i => i >= 0 && i < L && sayNum(w[i]) != null && w[i] !== 'a' && w[i] !== 'an', pct = i => /^(percent|%)$/.test(w[i + 1] || ''), out = []; let cur = [];
  if (L > 1 && sayNum(w[0]) == null && (isN(L - 1) || (SAY_UNIT.test(w[L - 1]) && isN(L - 2)))) {
    for (let i = 0; i < L; i++) { if (isN(i) && cur.length && !/^(in|n)$/.test(w[i - 1]) && !pct(i)) { const seg = [w[i]]; if (SAY_UNIT.test(w[i + 1] || '')) seg.push(w[++i]); out.push(seg.concat(cur)); cur = []; } else cur.push(w[i]); }
    if (cur.length) out.push(cur); return out;
  }
  for (let i = 0; i < L; i++) {
    const t = w[i], prev = w[i - 1], next = w[i + 1], art = t === 'a' || t === 'an';
    if (cur.length && sayNum(t) != null && sayNum(prev) == null && !/^(in|n|kalahati)$/.test(prev) && next != null && !(art && next === 'la') && !pct(i)) { out.push(cur); cur = []; }
    cur.push(t);
  }
  if (cur.length) out.push(cur); return out;
}
const sayGrams = (food, q, unit) => { const ps = DB.portions(food), n = q == null ? 1 : q; unit = unit || ''; if (/^(g|grams?|ml)$/.test(unit)) return n; if (/^k/.test(unit)) return n * 1000; if (/^(l|lit)/.test(unit) && !/^lb/.test(unit)) return n * 1000; if (/^(oz|ounce)/.test(unit)) return n * 28.35; if (/^(lb|pound)/.test(unit)) return n * 453.6; if (/^(tsp|teaspoon)/.test(unit)) return n * 5;
  const rx = /^(cup|tasa)/.test(unit) ? /cup/i : /^(tbsp|table)/.test(unit) ? /tbsp|tablespoon/i : /^(pc|piece|piraso)/.test(unit) ? /piece|pc|medium|large|whole/i : /^slice/.test(unit) ? /slice/i : /^bowl/.test(unit) ? /bowl/i : /^(glass|baso)/.test(unit) ? /glass|cup/i : /^(pack|sachet)/.test(unit) ? /pack|sachet|pouch/i : /^can/.test(unit) ? /\bcan\b/i : /^bottle/.test(unit) ? /bottle/i : /^stick/.test(unit) ? /stick/i : /^clove/.test(unit) ? /clove/i : !unit && q != null ? /\b(large|medium|piece|pc)\b|^1 (egg|banana)\b/i : null;
  const hit = rx && ps.find(p => rx.test(p[0])); return n * (hit ? hit[1] : DB.defaultPortion(food).g); };
// a food that can be pulled out of a run of words: every word whole in its text, and a single word must be in its name
const sayHit = words => { const f = DB.match(words.join(' '), 1)[0]; if (!f) return null; const has = (t, x) => t.includes(' ' + x + ' ') || (x.length > 3 && x.endsWith('s') && t.includes(' ' + x.slice(0, -1) + ' ')) || t.includes(' ' + x + 's '); const t = ' ' + f._t + ' ', nm = ' ' + normTxt(f.n + ' ' + (f.loc || '')) + ' ';
  return words.every(x => has(t, x)) && (words.length > 1 || (words[0].length > 2 && has(nm, words[0]))) ? f : null; };
/* loose: spoken or typed in one breath (cut on amounts, pull foods out of a run of words). Without it, one part is one food. */
function parseFoods(text, loose) {
  const rows = [], row = (name, food, q, unit) => rows.push({ it: { name, measure: '' }, food, cands: food ? DB.match(name, 5) : [], g: food ? Math.round(sayGrams(food, q, unit)) : 0, on: !!food, q, unit });
  const find = name => DB.match(name, 1)[0] || null;
  const put = (w, q, unit) => {
    for (let guard = 0; guard < 80; guard++) {
      while (w.length && SAY_STOP.test(w[0])) w = w.slice(1);
      while (w.length > 1 && SAY_STOP.test(w[w.length - 1])) w = w.slice(0, -1);
      if (!w.length || w.every(x => sayNum(x) != null || !/[a-z\u00c0-\uffff]/.test(x))) return;
      const name = w.join(' '), lean = w.filter(x => !SAY_PREP.test(x)), whole = find(name) || (lean.length && lean.length < w.length ? find(lean.join(' ')) : null);
      if (!lean.length) return;
      if (whole) return row(name, whole, q, unit);
      if (!loose) { let f = null; for (let i = 1; i < lean.length && !f; i++) f = find(lean.slice(i).join(' ')); return row(name, f, q, unit); }  // "extra virgin olive oil" is olive oil
      if (lean.length < w.length) { w = lean; continue; }
      if (w.length === 1) return row(name, DB.search(name, 1)[0] || null, q, unit);
      let n = Math.min(w.length - 1, 6), f = null; for (; n >= 1; n--) if ((f = sayHit(w.slice(0, n)))) break;
      if (f) { row(w.slice(0, n).join(' '), f, q, unit); w = w.slice(n); }
      else { const last = rows[rows.length - 1]; if (last && last.miss) last.it.name += ' ' + w[0]; else { row(w[0], null, q, unit); rows[rows.length - 1].miss = true; } w = w.slice(1); }  // not a food: keep it as a not-found line and go on
      q = null; unit = '';
    }
  };
  const FR = { '½': '1/2', '¼': '1/4', '¾': '3/4', '⅓': '1/3', '⅔': '2/3' };
  String(text || '').slice(0, 3000).toLowerCase().replace(/[½¼¾⅓⅔]/g, c => ' ' + FR[c] + ' ').replace(/^[ \t]*(?:\d+[.)]|[-•*])[ \t]+/gm, '').replace(/(?:[\d.\/]+\s+)?[a-z]+\s*\((\d+(?:\.\d+)?)\s*(g|ml|grams?)\)/g, '$1 $2').replace(/\b\d+\s*(?:percent\b|%)\s*/g, '').replace(/[.!?](?=\s|$)/g, ',').replace(/\b(\d+|one|two|three|four|five|isa|dalawa|tatlo)\s+(?:and a half|at kalahati)\b/g, (m, x) => String(sayNum(x) + 0.5))
    .split(/\n|(?<!\d),|,(?!\d{3}(?!\d))|\+|;|\band\b|\bat\b|\bug\b|\bwith\b|\bthen\b|\btapos\b|\bsaka\b|\btsaka\b|\bpati\b|\bplus\b/).forEach(part => {
      const w0 = part.trim().replace(/^(\d+)\s+(\d+)\/(\d+)/, (m, a, b, c) => String(+a + b / c)).replace(/(\d)(kg|kilos?|g|grams?|ml|l|oz|lbs?|cups?|tbsp|tsp|pcs?)\b/g, '$1 $2').split(/\s+/).filter(Boolean);
      (loose ? sayCut(w0) : [w0]).forEach(w => {
        w = w.slice(); while (w.length > 1 && SAY_STOP.test(w[0])) w.shift();
        if (w.length === 1 && SAY_N[w[0]] != null) return;
        let q = null; if (sayNum(w[0]) != null && (w.length > 1 || /^\d/.test(w[0]))) q = sayNum(w.shift());
        if (q === 0.5 && w.length > 1 && w[0] === 'a') w.shift();                            // half a cup
        if (w.length > 1 && (w[0] === 'a' || w[0] === 'an' || (q != null && w[0] === 'ka'))) w.shift();
        let unit = ''; if (SAY_UNIT.test(w[0] || '') && (w.length > 1 || q != null)) unit = w.shift();
        if (!w.length) { const last = rows[rows.length - 1]; if (unit && last && last.food && last.q == null && !last.unit) { last.q = q; last.unit = unit; last.g = Math.round(sayGrams(last.food, q, unit)); } return; }  // "chicken breast, 200 g"
        put(w, q, unit);
      });
    });
  rows.forEach(r => delete r.miss); return rows;
}
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const SAY_LANGS = [['', 'Phone language'], ['en-US', 'English'], ['fil-PH', 'Filipino'], ['es-ES', 'Spanish'], ['id-ID', 'Indonesian'], ['ms-MY', 'Malay'], ['zh-CN', 'Chinese'], ['ja-JP', 'Japanese'], ['ko-KR', 'Korean'], ['hi-IN', 'Hindi'], ['ar-SA', 'Arabic'], ['fr-FR', 'French'], ['pt-BR', 'Portuguese']];
const Mic = { rec: null, on: false, base: '',
  stop() { Mic.on = false; try { Mic.rec && Mic.rec.stop(); } catch (e) { } Mic.paint(); },
  paint(msg) { const b = $('#say-mic'), n = $('#say-note'); if (b) { b.classList.toggle('live', Mic.on); b.querySelector('span').textContent = Mic.on ? 'Stop' : 'Speak'; } if (n && msg !== undefined) n.textContent = msg; },
  start() {
    const t = $('#say-t'); if (!t || !SR) return;
    const rec = Mic.rec = new SR(); const lang = S.sayLang || ''; if (lang) rec.lang = lang;
    rec.continuous = true; rec.interimResults = true; Mic.base = t.value.trim();
    rec.onresult = e => { let fin = '', mid = ''; for (let k = 0; k < e.results.length; k++) (e.results[k].isFinal ? (fin += e.results[k][0].transcript + ', ') : (mid += e.results[k][0].transcript)); const box = $('#say-t'); if (!box) return Mic.stop(); box.value = [Mic.base, (fin + mid).replace(/,\s*$/, '')].filter(Boolean).join(', '); };
    rec.onerror = e => { Mic.on = false; Mic.paint(e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'The microphone is blocked. Allow it for this site in Settings, or use the microphone on your keyboard.' : e.error === 'language-not-supported' ? 'This phone cannot listen in that language. Pick another one, or use the microphone on your keyboard.' : e.error === 'no-speech' ? 'Nothing heard. Tap Speak and try again.' : 'Listening stopped. Tap Speak to try again, or use the microphone on your keyboard.'); };
    rec.onend = () => { if (Mic.on) { Mic.on = false; Mic.paint('Stopped. Check the words, then tap Find these foods.'); } };
    try { rec.start(); Mic.on = true; Mic.paint('Listening. Say each food and how much, like "two eggs, one cup of rice".'); } catch (e) { Mic.on = false; Mic.paint('Could not start listening. Use the microphone on your keyboard.'); }
  } };
A.say = () => openSheet({ id: 'say', title: 'What did you eat?', focus: SR ? null : '#say-t', body: () => `<textarea id="say-t" class="input" rows="4" placeholder="2 eggs, 1 cup rice and a banana"></textarea>${SR ? `<div class="say-row mt8"><button class="btn small mic" id="say-mic" data-act="say-mic"><i></i><span>Speak</span></button><select class="input" data-in="say-lang" aria-label="Language you will speak">${SAY_LANGS.map(([v, n]) => `<option value="${v}"${(S.sayLang || '') === v ? ' selected' : ''}>${n}</option>`).join('')}</select></div><p class="tiny mt8" id="say-note">Tap Speak and say your meal. You check every item before it is logged.</p>` : `<p class="tiny mt8">Tap the microphone on your keyboard to say it. You check every item before it is logged.</p>`}`, foot: () => `<button class="btn acc" data-act="say-go">Find these foods</button>` });
A['say-mic'] = () => { Mic.on ? Mic.stop() : Mic.start(); };
IN['say-lang'] = el => { S.sayLang = el.value; saveS(); if (Mic.on) Mic.stop(); };
A['say-go'] = () => { if (Mic.on) Mic.stop(); const rows = parseFoods($('#say-t').value, true); if (!rows.length) return toast('Type at least one food'); Photo.state = { busy: false, rows, img: '', meal: ui.addMeal || mealByClock(), note: '', typed: true }; ui.sheets.pop(); Photo.review(); };

/* ----- meals: copy, save, repeat ----- */
A['copy-yday'] = el => { const m = el.dataset.meal, src = (D.days[addDays(ui.day, -1)] || { e: [] }).e.filter(e => e.meal === m); src.forEach(e => day(ui.day).e.push(Object.assign({}, e, { id: uid(), t: Date.now() }))); saveDay(ui.day); if (ui.sheets.length) closeSheet(); else render(); toast('Copied from yesterday'); };
A['meal-menu'] = el => { const m = el.dataset.meal, name = MEALS.find(x => x[0] === m)[1]; ui.menuMeal = m; openSheet({ id: 'mm', title: name, body: () => `<div class="list"><button class="item" data-act="meal-save"><div class="grow nm">Save as a meal</div>${I.chev}</button><button class="item" data-act="meal-copy-to"><div class="grow nm">Copy to another day</div>${I.chev}</button>${hasMeal(addDays(ui.day, -1), m) ? `<button class="item" data-act="copy-yday" data-meal="${m}"><div class="grow nm">Add yesterday's ${name.toLowerCase()} too</div>${I.chev}</button>` : ''}<button class="item" data-act="meal-clear"><div class="grow nm c-bad">Remove everything in ${name.toLowerCase()}</div></button></div>` }); };
A['meal-save'] = () => { const items = day(ui.day).e.filter(e => e.meal === ui.menuMeal); const n = prompt('Name this meal', items.map(e => e.n.split(',')[0]).slice(0, 3).join(', ')); if (!n || !n.trim()) return; D.meals.unshift({ id: uid(), n: n.trim(), items: items.map(e => Object.assign({}, e)) }); saveK('meals'); closeSheet(); toast('Meal saved'); };
A['meal-log'] = el => { const m = D.meals.find(x => x.id === el.dataset.id); if (!m) return; m.items.forEach(e => day(ui.day).e.push(Object.assign({}, e, { id: uid(), meal: ui.addMeal, t: Date.now() }))); saveDay(ui.day); closeSheet(true); toast(m.n + ' logged'); };
A['meal-copy-to'] = () => { const to = prompt('Copy to which date? (YYYY-MM-DD)', addDays(ui.day, 1)); if (!to) return; if (!/^\d{4}-\d\d-\d\d$/.test(to) || dkey(pdate(to)) !== to) return toast('Type the date as YYYY-MM-DD'); day(ui.day).e.filter(e => e.meal === ui.menuMeal).forEach(e => day(to).e.push(Object.assign({}, e, { id: uid(), t: Date.now() }))); saveDay(to); closeSheet(); toast('Copied to ' + nice(to)); };
A['meal-clear'] = () => { if (!confirm('Remove everything in this meal?')) return; const d = day(ui.day); d.e = d.e.filter(e => e.meal !== ui.menuMeal); saveDay(ui.day); closeSheet(); };

/* ----- recipes ----- */
function recipeFood(r) { if (!r) return null; const t = sumEntries(r.items), grams = r.g || r.items.reduce((s, e) => s + e.g, 0) || 1, per = {}; NUT.forEach(k => { if (t[k]) per[k] = rnd(t[k] * 100 / grams, 2); }); const pu = r.items.some(e => e.pu === 'vhigh') ? 'vhigh' : r.items.some(e => e.pu === 'high') ? 'high' : r.items.some(e => e.pu === 'mod') ? 'mod' : 'low'; return { id: 'r:' + r.id, n: r.n, g: 'My recipes', per, s: [['1 serving', rnd(grams / (r.servings || 1), 0)]], src: 'mine', pu }; }
let rc = null;
A['recipe-new'] = () => { rc = { id: uid(), n: '', servings: 4, items: [], g: null }; openRecipe(); };
function openRecipe() { openSheet({ id: 'recipe', title: 'Recipe', full: true, body: () => { const t = sumEntries(rc.items), raw = rc.items.reduce((s, e) => s + e.g, 0); return `<label class="field"><span>Name</span><input id="rc-n" class="input" data-in="rcn" value="${esc(rc.n)}" placeholder="e.g. Chicken tinola, our way"></label><div class="two mt12"><label class="field"><span>Servings it makes</span><input id="rc-s" class="input" inputmode="decimal" data-in="rcs" value="${rc.servings}"></label><label class="field"><span>Cooked weight, g (optional)</span><input id="rc-g" class="input" inputmode="decimal" data-in="rcg" value="${rc.g || ''}" placeholder="${fmt(raw)}"></label></div><div class="sect"><span class="h2">Ingredients</span><span class="sub">${fmt(t.k / (rc.servings || 1))} kcal a serving</span></div><div class="list">${rc.items.map((e, i) => `<button class="item" data-act="rc-del" data-i="${i}"><div class="grow"><div class="nm ell">${esc(e.n)}</div><div class="ds">${esc(portionText(e))}</div></div><span class="kc">${fmt(entryTotals(e).k)}</span></button>`).join('')}<button class="item c-acc" style="font-weight:650" data-act="rc-add"><span class="add">+</span>Add ingredient</button></div><button class="btn ghost mt12" data-act="rc-paste">Paste an ingredient list</button><div class="tiny mt12" style="padding:0 4px">Tap an ingredient to remove it. Weigh the pot after cooking for the most exact serving.</div>`; }, foot: () => `<button class="btn acc" data-act="rc-save">Save recipe</button>` }); }
IN.rcn = el => rc.n = el.value; IN.rcs = el => { const v = num(el.value); rc.servings = v > 0 ? v : 1; }; IN.rcg = el => { const v = num(el.value); rc.g = v > 0 ? v : null; };
A['rc-del'] = el => { rc.items.splice(+el.dataset.i, 1); renderSheets(true); };
A['rc-add'] = () => { const q0 = { q: '' }; openSheet({ id: 'rc-pick', title: 'Add ingredient', full: true, focus: '#rq', body: () => `<div class="search">${I.search}<input id="rq" class="input" placeholder="Search ingredient" autocomplete="off" data-in="rq" value="${esc(q0.q)}"></div><div id="rres" class="mt12"></div>` }); IN.rq = el => { q0.q = el.value; const res = DB.search(el.value, 30); $('#rres').innerHTML = res.length ? `<div class="list">${res.map(f => `<button class="item" data-act="rc-pick" data-id="${esc(f.id)}"><div class="grow"><div class="nm">${esc(f.loc || f.n)}</div><div class="ds">${fmt(f.per.k)} kcal per 100 g</div></div>${I.chev}</button>`).join('')}</div>` : ''; }; };
function rcAmount(f) { const ps = DB.portions(f); fs = { food: f, ps, pi: 0, q: 1, edit: null, meal: 'lunch', recipe: true }; openSheet({ id: 'food', title: 'How much goes in', body: foodBody, foot: () => `<button class="btn acc" data-act="rc-take">Add to recipe</button>` }); }
A['rc-pick'] = el => { const f = DB.get(el.dataset.id); ui.sheets.pop(); rcAmount(f); };
const afterFix = () => { const c = fs; return f => { if (c.recipe) return rcAmount(f); if (!c.edit) return openFood(f, null, c.onLog); const e = c.edit, per = {}; NUT.forEach(k => { if (f.per[k] != null) per[k] = f.per[k]; }); Object.assign(e, { fid: f.id, n: f.n, b: f.b || '', per, pu: f.pu || null, gi: f.gi || null, src: f.src || '', est: false }); if (e.unit && !f.unit && f.s && f.s[0]) { const n = e.g / 100; e.g = n * f.s[0][1]; e.lab = f.s[0][0]; e.q = n; } e.unit = f.unit ? (f.s && f.s[0] && f.s[0][0]) || '1 serving' : undefined; saveDay(ui.day); render(); openFood(f, e); }; };
A['rc-paste'] = () => openSheet({ id: 'rc-paste', title: 'Paste ingredients', focus: '#rc-list', body: () => `<textarea id="rc-list" class="input" rows="8" placeholder="500 g chicken breast&#10;1 cup rice&#10;2 eggs"></textarea><p class="tiny mt8">One ingredient per line. Check each match afterwards.</p>`, foot: () => `<button class="btn acc" data-act="rc-import">Add these</button>` });
A['rc-import'] = () => { const rows = parseFoods($('#rc-list').value); const ok = rows.filter(r => r.food && r.g > 0); if (!ok.length) return toast('No ingredients found'); ok.forEach(r => rc.items.push(makeEntry(r.food, r.g, '', 1, 'lunch'))); ui.sheets.pop(); renderSheets(); toast(ok.length + ' added' + (rows.length > ok.length ? ', ' + (rows.length - ok.length) + ' not found' : '') + '. Check each one.'); };
A['rc-take'] = () => { const g = fsGrams(); if (!(g > 0)) return; rc.items.push(makeEntry(fs.food, g, fs.ps[fs.pi][0], fs.q, 'lunch')); ui.sheets.pop(); renderSheets(); };
A['rc-save'] = () => { if (!rc.n.trim()) return toast('Give the recipe a name'); if (!rc.items.length) return toast('Add at least one ingredient'); D.recipes = D.recipes.filter(r => r.id !== rc.id); D.recipes.unshift(rc); saveK('recipes'); const id = 'r:' + rc.id; D.recent = D.recent.map(f => f.id === id ? slimFood(recipeFood(rc)) : f); saveK('recent'); delete D.usual[id]; saveK('usual'); closeSheet(); toast('Recipe saved'); };
const forgetFood = id => { D.recent = D.recent.filter(f => f.id !== id); saveK('recent'); delete D.usual[id]; saveK('usual'); delete DB.byId[id]; };
A['recipe-edit'] = () => { const r = D.recipes.find(x => 'r:' + x.id === fs.food.id); if (!r) return; rc = JSON.parse(JSON.stringify(r)); closeSheet(); openRecipe(); };
A['recipe-del'] = () => { const id = fs.food.id; if (!confirm('Delete this recipe? Days you already logged stay as they are.')) return; D.recipes = D.recipes.filter(r => 'r:' + r.id !== id); saveK('recipes'); forgetFood(id); closeSheet(); toast('Recipe deleted'); };
A['mine-del'] = () => { const id = fs.food.id; if (!confirm('Delete this food? Days you already logged stay as they are.')) return; D.mine = D.mine.filter(f => f.id !== id); saveK('mine'); forgetFood(id); DB.indexMine(); closeSheet(); toast('Food deleted'); };
A['meal-edit'] = el => { const m = D.meals.find(x => x.id === el.dataset.id); if (!m) return; A['meal-rename'] = () => { const n = $('#me-n').value.trim(); if (!n) return toast('Give it a name'); m.n = n; saveK('meals'); closeSheet(); }; A['meal-del'] = () => { if (!confirm('Delete this saved meal? Days you already logged stay as they are.')) return; D.meals = D.meals.filter(x => x.id !== m.id); saveK('meals'); closeSheet(); toast('Meal deleted'); }; openSheet({ id: 'meal-edit', title: 'Saved meal', body: () => `<label class="field"><span>Name</span><input id="me-n" class="input" value="${esc(m.n)}"></label><button class="btn danger mt16" data-act="meal-del">Delete meal</button>`, foot: () => `<button class="btn" data-act="meal-rename">Save</button>` }); };

/* ----- exercise by hand ----- */
A['x-add'] = () => { let pick = 2, min = 30; const body = () => `<label class="field"><span>Activity</span><select id="x-a" class="input" data-in="xa">${MET.map((m, i) => `<option value="${i}" ${i === pick ? 'selected' : ''}>${m[0]}</option>`).join('')}</select></label><label class="field mt12"><span>Minutes</span><input id="x-m" class="input bigin" inputmode="decimal" data-in="xm" value="${min}"></label><div class="note info mt12" id="x-k">About ${fmt(Calc.metKcal(MET[pick][1], min))} kcal on top of resting.</div>${recentExercise().length ? `<div class="eyebrow mt16">Do one again</div><div class="list mt8">${recentExercise().map((e, i) => `<button class="item" data-act="x-again" data-i="${i}"><div class="grow"><div class="nm">${esc(e.n)}</div><div class="ds">${fmt(e.min)} min</div></div><span class="add">+</span></button>`).join('')}</div>` : ''}${S.health.on ? `<div class="tiny mt12">Your watch already counts workouts in its active energy, so this is for your notes only and is not added twice.</div>` : ''}`; const upd = () => { const e = $('#x-k'); if (e) e.textContent = `About ${fmt(Calc.metKcal(MET[pick][1], min))} kcal on top of resting.`; }; IN.xa = el => { pick = +el.value; upd(); }; IN.xm = el => { min = num(el.value) || 0; upd(); }; A['x-save'] = () => { if (!(min > 0 && min <= 1440)) return toast('Enter the minutes'); day(ui.day).x.push({ id: uid(), n: MET[pick][0], min, kcal: Math.round(Calc.metKcal(MET[pick][1], min)) }); saveDay(ui.day); closeSheet(); }; openSheet({ id: 'x', title: 'Add exercise', body, foot: () => `<button class="btn acc" data-act="x-save">Save</button>` }); };
A.steps = () => { const v = prompt('Steps for ' + nice(ui.day).toLowerCase(), (D.days[ui.day] || {}).st || ''); if (v === null) return; const n = Math.round(num(String(v).replace(/,/g, '')) || 0); day(ui.day).st = n > 0 && n < 200000 ? n : 0; saveDay(ui.day); render(); };
function recentExercise() { const seen = new Set(), out = []; Object.keys(D.days).sort().reverse().forEach(k => (D.days[k].x || []).slice().reverse().forEach(e => { const key = e.n + '|' + e.min; if (!seen.has(key)) { seen.add(key); out.push(e); } })); return out.slice(0, 5); }
A['x-again'] = el => { const e = recentExercise()[+el.dataset.i]; if (!e) return; const m = MET.find(x => x[0] === e.n); day(ui.day).x.push({ id: uid(), n: e.n, min: e.min, kcal: m ? Math.round(Calc.metKcal(m[1], e.min)) : e.kcal }); saveDay(ui.day); closeSheet(); toast('Added'); };
A['x-del'] = el => { if (!confirm('Remove this exercise?')) return; const d = day(ui.day); d.x = d.x.filter(x => x.id !== el.dataset.id); saveDay(ui.day); render(); };

/* ================= Limits and what-if ================= */
A.limits = () => openSheet({ id: 'limits', title: 'Your limits', full: true, body: () => { const st = Guide.status(ui.day); return `<p class="sub">${nice(ui.day)}. Limits come from general health guidance and your conditions. Tap one to set your own or your doctor's number.</p><div class="stack mt16">${st.map(s => `<button class="card" style="width:100%;text-align:left" data-act="limit-edit" data-id="${s.id}">${limitRow(s)}<div class="tiny mt8">${s.kind === 'max' ? 'Stay under' : 'Aim for at least'} ${fmt(s.val)} ${s.unit} · ${esc(s.from)}${s.why ? ' · ' + esc(s.why) : ''}${s.src ? ' Source: ' + esc(Guide.srcName(s.src)) + '.' : ''}</div></button>`).join('')}</div><div class="tiny mt16" style="padding:0 4px">Added sugar is estimated where a label does not list it.</div><button class="btn small ghost mt12" data-act="sources">Where these numbers come from</button>${dayTotalsHtml(ui.day)}`; } });
function dayTotalsHtml(k) { const list = D.days[k] ? D.days[k].e : []; if (!list.length) return ''; const t = Guide.dayNutrients(k); let part = false; const rows = NUT.map(n => { const miss = list.filter(e => !(e.per && e.per[n] != null)).length, est = n === 'as' && miss > 0, none = !est && miss === list.length, low = !est && !none && miss > 0; if (low) part = true; return `<div class="row between" style="padding:9px 0;border-top:1px solid var(--line)"><span class="sub">${NUT_INFO[n][0]}${est ? ' (estimate)' : ''}</span><span class="num" style="font-weight:600">${none ? '–' : (low ? 'at least ' : '') + fmt(t[n], NUT_INFO[n][2]) + ' ' + NUT_INFO[n][1]}</span></div>`; }).join(''); return `<div class="sect"><span class="h2">Day totals</span></div><div class="card" style="padding:4px 18px">${rows}</div>${part ? `<div class="tiny mt8" style="padding:0 4px">"At least" means some foods you logged do not list it. A dash means none of them do.</div>` : ''}`; }
A['limit-edit'] = el => { const id = el.dataset.id, l = Guide.limits(ui.day)[id]; const v = prompt(`${l.name}: your own daily ${l.kind === 'max' ? 'limit' : 'target'} in ${l.unit}. Leave empty to go back to the guideline.`, S.limitsOwn[id] || ''); if (v === null) return; const n = num(v); if (!v.trim()) delete S.limitsOwn[id]; else if (n > 0) S.limitsOwn[id] = n; else return toast('Type a number above 0'); saveS(); renderSheets(true); };
const GUARD_SAY = {
  minor: 'You are under 18, so nothing is taken off for weight loss. Growing bodies need the food. A doctor can guide you.',
  pregnancy: 'While you are pregnant, nothing is taken off for weight loss. Please talk to your doctor or midwife before changing how you eat.',
  breastfeeding: 'While you are breastfeeding, nothing is taken off for weight loss. Your doctor can help you plan.',
  underweight: 'Your weight is on the low side for your height, so nothing is taken off for weight loss. A doctor can help you plan.'
};
const GAIN_SAY = {
  minor: 'You are under 18, so nothing extra is added for weight gain. A doctor can guide you.',
  pregnancy: 'While you are pregnant, nothing extra is added for weight gain beyond what pregnancy needs. Please talk to your doctor or midwife.',
  breastfeeding: 'While you are breastfeeding, nothing extra is added for weight gain beyond what feeding needs. Your doctor can help you plan.'
};
const guardSay = () => (S.goal.mode === 'gain' ? GAIN_SAY[Calc.guard()] : GUARD_SAY[Calc.guard()]) || 'Nothing is taken off for weight loss right now. Please ask your doctor first.';
const triPick = act => S.conditions.includes('pregnancy') ? `<div class="field mt16"><span>Trimester (calories assume the 2nd until you pick)</span><div class="seg">${[1, 2, 3].map(t => `<button class="${S.profile.trimester === t ? 'on' : ''}" data-act="${act}" data-t="${t}">${t}</button>`).join('')}</div></div>` : '';
A.tri = el => { S.profile.trimester = +el.dataset.t; saveS(); renderSheets(true); };
A['ob-tri'] = el => { S.profile.trimester = +el.dataset.t; saveS(); render(); };
A.whatif = () => { const u = Calc.usualBurn(); if (!u) return toast('Add your height and weight first'); let kcal = Math.round((Calc.avgIntake(7) || { kcal: Calc.target().kcal }).kcal / 50) * 50; const body = () => { const p = Calc.project(kcal), fl = Calc.floor(), kg = Calc.kg(); const rows = [1, 4, 12].map(w => `<div class="stat"><b>${kg ? fmt(wVal(kg + p.perWeek * w), 1) : kgTxt(p.perWeek * w)}</b><span>${kg ? wUnit() + ' ' : ''}in ${w} week${w > 1 ? 's' : ''}</span></div>`).join(''); return `<div class="card center"><div class="eyebrow">If I eat every day</div><div class="big mt12" id="wi-k">${fmt(kcal)}</div><div class="sub">kcal</div><input type="range" min="${Math.round(fl * 0.8 / 50) * 50}" max="${Math.round(u.total * 1.5 / 50) * 50}" step="50" value="${kcal}" data-in="wi" style="width:100%;margin-top:18px;accent-color:var(--acc)"></div><div id="wi-out"><div class="card mt12"><div class="row between"><span class="eyebrow">Against ${fmt(u.total)} burned</span><span class="pill ${p.state === 'even' ? 'good' : p.state === 'deficit' ? 'mute' : 'warn'}">${p.state === 'even' ? 'Sakto' : p.state === 'deficit' ? 'Deficit ' + fmt(-p.diff) : 'Surplus ' + fmt(p.diff)}</span></div><div class="mid mt12">${p.state === 'even' ? 'Weight holds' : kgTxt(p.perWeek) + ' a week'}</div><div class="sub mt4">${p.state === 'even' ? 'Within the margin of normal day-to-day swings.' : 'About ' + kgTxt(p.perMonth) + ' a month.'}</div></div><div class="three mt12">${rows}</div>${Calc.noLose() && p.state === 'deficit' ? `<div class="note bad mt12">Eating less than you burn is not advised for you right now. Please check with a doctor.</div>` : kcal < fl ? `<div class="note bad mt12">Under ${fmt(fl)} kcal a day is too low to cover what your body needs. Go slower.</div>` : p.perWeek < -1 ? `<div class="note warn mt12">Faster than ${wFmt(1)} a week is hard to keep and costs muscle. A steadier pace lasts.</div>` : ''}</div><div class="tiny mt12" style="padding:0 4px">Burn is from ${u.src === 'watch' ? 'your watch, last ' + u.days + ' days' : 'a formula; connect your watch for your real number'}. Bodies adapt, so real change is usually a little slower than this.</div>`; }; IN.wi = el => { kcal = +el.value; const sb = $('.sheet-body'), st = sb.scrollTop; const tmp = document.createElement('div'); tmp.innerHTML = body(); $('#wi-k').textContent = fmt(kcal); $('#wi-out').innerHTML = $('#wi-out', tmp).innerHTML; sb.scrollTop = st; }; openSheet({ id: 'whatif', title: 'What if', body }); };

/* ================= Guide tab ================= */
function pageGuide() {
  const cs = Guide.active().filter(c => c.id !== 'general'), links = Guide.labLinks(), latest = Guide.latestLabs(), ids = Object.keys(latest);
  const labRows = ids.slice(0, 6).map(id => { const L = Guide.labInfo(id), st = Guide.labStatus(id, latest[id]); if (!L) return ''; return `<div class="item"><div class="grow"><div class="nm">${esc(L.name)}</div><div class="ds ${st && st.urgent ? 'c-bad' : ''}">${st && st.urgent ? esc(st.urgent) : nice(latest[id].d)}</div></div><span class="kc">${fmt(latest[id].v, 2)} <span class="tiny">${esc(latest[id].u || '')}</span></span>${st && st.label ? `<span class="pill ${Guide.color(st.label)}">${esc(st.label)}</span>` : ''}</div>`; }).join('');
  const gen = Guide.cond('general');
  return `<div class="title">Guide</div><p class="sub mt4">How to eat for your body. A guide, not a diagnosis.</p>
    <button class="card scanlab mt16" data-act="tab" data-tab="check"><span class="ico">${I_CHECK}</span><div class="grow"><b>Check a food</b><div class="sub">Scan or type it before you eat it.</div></div>${I.chev}</button>
    <button class="card scanlab mt12" data-act="lab-add"><span class="ico">${I.camera}</span><div class="grow"><b>Add a lab result</b><div class="sub">Upload the PDF or take a photo. Your guide adjusts to it.</div></div>${I.chev}</button>
    ${ids.length ? `<div class="sect"><span class="h2">Your latest results</span><button class="link" data-act="labs">All results</button></div><div class="list tone-b">${labRows}</div>` : ''}
    ${links.map(l => { const c = l.condition && Guide.cond(l.condition), on = c && (S.conditions.includes(c.id) || (S.linkOk || []).includes(c.id)); return `<div class="note ${Guide.color(l.label) === 'bad' ? 'bad' : 'warn'} mt12"><b>${esc(l.name)} is ${esc(l.label)}.</b> ${esc(l.note || '')}${c && l.confirm && !on ? `<button class="btn small mt8" data-act="link-ok" data-id="${c.id}">Use the ${esc(c.name)} food guide</button>` : c && on ? `<div class="tiny mt4">The ${esc(c.name)} guide is on.</div>` : ''}</div>`; }).join('')}
    <div class="sect"><span class="h2">Eating for</span><button class="link" data-act="conditions">Change</button></div>
    ${cs.length ? cs.map((c, i) => condFold(c, i === 0)).join('') : `<button class="card row" style="width:100%;text-align:left" data-act="conditions"><div class="grow"><b>Tell Kain about your health</b><div class="sub">PCOS, blood sugar, blood pressure, uric acid and more. Limits and food flags adjust to match.</div></div>${I.chev}</button>`}
    ${gen ? `<div class="sect"><span class="h2">For everyone</span></div>${condFold(gen, !cs.length)}` : ''}
    <div class="tiny mt20" style="padding:0 4px">Every limit and flag comes from a published official guideline. Your doctor's or dietitian's advice comes first, and nothing here is a reason to change a medicine.</div><button class="btn small ghost mt12" data-act="sources">Where these numbers come from</button>`;
}
/* Food pictures for a condition, from the person's country group (the Philippines when a group has none). */
const regionId = () => { const c = DB.countries.find(x => x.code === S.profile.country); return c ? c.region : 'ph'; };
const condPicks = id => { const all = (DB.picks || {}).picks; if (!all) return null; return (all[regionId()] || {})[id] || (all.ph || {})[id] || null; };
const pickMeta = slug => ((DB.picks.local || {})[regionId()] || {})[slug] || DB.picks.foods[slug];
const pickMemo = { of: null, map: new Map() };
function pickFood(q) {
  if (!q || !DB.ready) return null;
  if (pickMemo.of !== DB.mine) { pickMemo.of = DB.mine; pickMemo.map.clear(); }
  if (!pickMemo.map.has(q)) pickMemo.map.set(q, DB.search(q, 1)[0] || null);
  return pickMemo.map.get(q);
}
/* A good pick is dropped when it clashes with anything else the person has: a flag on the food, or another
   condition's "go easy on" list (hypothyroid's list is about timing only). Under 3 left: filled from everyday picks. */
function goodPicks(id) {
  const avoid = new Set(); Guide.active().forEach(c => { if (c.id !== 'hypothyroid' || id === 'hypothyroid') ((condPicks(c.id) || {}).avoid || []).forEach(it => avoid.add(it[0])); });
  const out = [], seen = new Set();
  const add = (list, max) => { for (const it of list || []) { if (out.length >= max) break; const meta = pickMeta(it[0]); if (!meta || seen.has(it[0]) || avoid.has(it[0])) continue; const food = pickFood(meta.q); if (food && Guide.flags(food).some(x => x.level !== 'good')) continue; seen.add(it[0]); out.push(it); } };
  add((condPicks(id) || {}).eat, 9);
  if (out.length < 3 && id !== 'general') add((condPicks('general') || {}).eat, 3);
  if (out.length < 3) add((DB.picks.picks.ph[id] || {}).eat, 3); // a very long condition list: borrow from the Philippine set
  return out;
}
function pickTile(it, kind) {
  const meta = pickMeta(it[0]); if (!meta) return '';
  const food = pickFood(meta.q), tag = food ? 'button' : 'div';
  return `<${tag} class="pick ${kind}"${food ? ` data-act="food" data-id="${esc(food.id)}"` : ''}><span class="pic"><span>${foodEmoji(meta.n, '')}</span><img src="img/food/${encodeURIComponent(it[0])}.jpg" alt="" loading="lazy" decoding="async" onerror="picRetry(this)"></span><b>${esc(meta.n)}</b><small>${esc(it[1])}</small></${tag}>`;
}
function pickGrids(id) {
  const p = condPicks(id); if (!p) return '';
  const grid = (title, list, kind, color) => list.length ? `<div class="eyebrow mt16 ${color}">${title}</div><div class="picks">${list.map(it => pickTile(it, kind)).join('')}</div>` : '';
  return grid('Good picks', goodPicks(id), 'yes', 'c-good') + grid('Go easy on', (p.avoid || []).filter(it => DB.picks.foods[it[0]]).slice(0, 9), 'no', 'c-bad');
}
// which folds are open survives a redraw (closing a food sheet redraws the page)
ui.folds = {}; ui.gq = '';
document.addEventListener('toggle', ev => { const d = ev.target; if (d && d.dataset && d.dataset.fold) ui.folds[d.dataset.fold] = d.open; }, true);
const foldAttr = (key, open) => `data-fold="${esc(key)}"${(ui.folds[key] != null ? ui.folds[key] : open) ? ' open' : ''}`;
const condText = c => `<p class="sub mt12">${esc(c.what || '')}</p>${(c.more || []).length ? `<div class="eyebrow mt16 c-good">Eat more of</div><ul class="plain good">${c.more.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}${(c.easy || []).length ? `<div class="eyebrow mt12 c-bad">Go easy on</div><ul class="plain bad">${c.easy.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}${(c.tips || []).length ? `<div class="eyebrow mt12">Tips</div><ul class="plain">${c.tips.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}${(c.src || []).length ? `<div class="tiny mt12">Sources: ${c.src.slice(0, 3).map(u => { try { return esc(new URL(u).hostname.replace('www.', '')); } catch (e) { return ''; } }).filter(Boolean).join(', ')}</div>` : ''}`;
const condFold = (c, open) => { const grids = pickGrids(c.id); return `<details class="fold" ${foldAttr(c.id, open)}><summary><span>${esc(c.name)}</span></summary><div class="fold-in">${grids ? `${grids}<details class="more" ${foldAttr(c.id + ':more', false)}><summary>More detail</summary>${condText(c)}</details>` : condText(c)}</div></details>`; };
const gqHtml = q => { const res = q.trim() ? DB.search(q, 12) : []; return res.length ? `<div class="list">${res.map(f => { const fl = Guide.flags(f)[0]; return `<button class="item" data-act="food" data-id="${esc(f.id)}"><span class="flagdot ${fl ? fl.level : 'good'}" style="${fl ? '' : 'background:var(--line)'}"></span><div class="grow"><div class="nm">${esc(f.loc || f.n)}</div><div class="ds">${fl ? esc(fl.say) : 'No flags for your conditions'}</div></div>${I.chev}</button>`; }).join('')}</div>` : ''; };
IN.gq = el => { ui.gq = el.value; $('#gres').innerHTML = gqHtml(ui.gq); };

A.conditions = () => { const all = ((DB.guide || {}).conditions || []).filter(c => c.id !== 'general'); openSheet({ id: 'conds', title: 'Eating for', full: true, body: () => `<p class="sub">Pick any that apply. This changes your limits and which foods get flagged.</p><div class="mt16">${all.map(c => `<button class="opt ${S.conditions.includes(c.id) ? 'on' : ''}" data-act="cond-t" data-id="${c.id}"><div class="grow">${esc(c.name)}<small>${esc(c.what || '')}</small></div></button>`).join('') || '<div class="empty">The guide is still loading.</div>'}</div>${triPick('tri')}`, foot: () => `<button class="btn" data-act="sheet-close">Done</button>` }); };
A['cond-t'] = el => { const id = el.dataset.id, i = S.conditions.indexOf(id); if (i >= 0) S.conditions.splice(i, 1); else S.conditions.push(id); saveS(); renderSheets(true); };
A['link-ok'] = el => { S.linkOk = (S.linkOk || []).concat([el.dataset.id]); saveS(); render(); toast('Guide updated'); };
A.labs = () => Labs.list(); A['lab-add'] = () => Labs.open();

/* ================= Me ================= */
function pageMe() {
  const p = S.profile, kg = Calc.kg(), tg = Calc.target(), bmi = Calc.bmi(), mac = Calc.macros(), eta = Calc.etaWeeks();
  const RI = { 'edit-goal': 'target', 'edit-macros': 'pie', 'edit-meals': 'rows', limits: 'gauge', 'edit-profile': 'ruler', weigh: 'scale', 'health-setup': 'watch', 'photo-setup': 'camera', 'fast-setup': 'timer', backup: 'save', restore: 'open', csv: 'file', about: 'heart', howto: 'sunrise', 'intro-play': 'sun', conditions: 'leaf', labs: 'flask', 'lab-add': 'flask', imp: 'inbox', units: 'ruler' };
  const row = (act, name, ds, extra) => `<button class="item" data-act="${act}" ${extra || ''}>${RI[act] ? `<span class="ico">${gi(RI[act])}</span>` : ''}<div class="grow"><div class="nm">${name}</div>${ds ? `<div class="ds">${ds}</div>` : ''}</div>${I.chev}</button>`;
  const days = S.backupAt ? Math.floor((Date.now() - S.backupAt) / 864e5) : null;
  return `<div class="title">${esc(p.name || 'Me')}</div>
    <div class="three mt16"><div class="stat"><b>${kg ? fmt(wVal(kg), 1) : '–'}</b><span>${wUnit()} now</span></div><div class="stat"><b>${fmt(tg.kcal)}</b><span>kcal target</span></div><div class="stat"><b>${bmi ? fmt(bmi, 1) : '–'}</b><span>BMI</span></div></div>
    ${eta && !tg.guard ? `<div class="note info mt12">At ${wFmt(S.goal.rate, 2)} a week you reach ${wFmt(S.goal.targetKg)} in about ${Math.ceil(eta)} weeks.</div>` : ''}
    <div class="sect"><span class="h2">Plan</span></div><div class="list">
      ${row('edit-goal', 'Goal and calories', `${S.goal.mode === 'lose' ? 'Lose' : S.goal.mode === 'gain' ? 'Gain' : 'Keep'}${Calc.held(tg.guard) ? ' is off for now' : S.goal.mode !== 'keep' ? ' ' + wFmt(S.goal.rate, 2) + ' a week' : ' my weight'} · ${S.goal.auto ? 'set from what you burn' : 'my own number'}`)}
      ${row('edit-macros', 'Macros', `${mac.p} g protein · ${mac.c} g carbs · ${mac.f} g fat`)}
      ${row('edit-meals', 'Meal split and weekdays', S.goal.mealPct ? 'Goal for each meal is on' : 'One goal for the whole day')}
      ${row('limits', 'My limits', 'Sugar, sodium, saturated fat and more')}
      ${row('edit-profile', 'Body details', `${p.sex === 'M' ? 'Male' : 'Female'} · ${hTxt(p.cm)} · ${Calc.age()} years`)}
      ${row('weigh', 'Log weight', kg ? 'Last: ' + wFmt(kg) : '')}</div>
    <div class="sect"><span class="h2">Connections</span></div><div class="list">
      ${row('lab-add', 'Add a lab result', 'Upload the PDF or take a photo')}${row('health-setup', 'Apple Health and watch', S.health.on ? 'Connected' + (S.health.last ? ' · last update ' + new Date(S.health.last).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '') : 'Bring in active and resting energy')}
      ${row('photo-setup', 'Photo meal scan', Photo.ready() ? 'Automatic' : 'Through your AI app')}
      ${row('fast-setup', 'Fasting timer', S.fast.on ? S.fast.hours + '-hour fast' : 'Off')}</div>
    <div class="sect"><span class="h2">Your data</span></div><div class="list">
      ${row('backup', 'Save a backup file', days == null ? 'Never saved. Your entries live only on this phone.' : days === 0 ? 'Saved today' : 'Last saved ' + days + ' day' + (days > 1 ? 's' : '') + ' ago')}
      ${row('restore', 'Restore from a backup')}${row('imp', 'Bring in your old diary', 'Another tracker\'s export, or your weight history from Apple Health')}${row('csv', 'Export diary as a spreadsheet')}${row('intro-play', 'Watch the intro', 'What Kain does, in 27 seconds, with sound')}${row('howto', 'How to use Kain', 'A one-minute tour you tap through')}${row('about', 'About Kain', 'Where the numbers come from')}</div>`;
}
A.backup = () => doBackup().then(render); A.restore = () => $('#file-json').click(); A.imp = () => Imp.intro(); A['imp-pick'] = () => $('#file-imp').click(); A['imp-unit'] = el => { Imp.lb = el.dataset.v === '1'; renderSheets(); }; A['imp-go'] = () => Imp.go(); A.csv = () => csvExport();
A.sources = () => openSheet({ id: 'sources', title: 'Sources', full: true, body: () => { const all = Guide.sources(), by = {}; all.forEach(o => (by[o.body] = by[o.body] || []).push(o));
  return `<div class="card"><p class="sub">Kain does not make up health numbers. Each daily limit, food flag and lab range is taken from a guideline published by a health authority, listed here for your conditions. Open any of them to read the original.</p></div>${Object.keys(by).map(b => `<div class="sect"><span class="h2">${esc(b)}</span></div><div class="list">${by[b].map(o => `<a class="item" href="${esc(o.u)}" target="_blank" rel="noopener"><div class="grow" style="min-width:0"><div class="nm" style="white-space:normal">${esc(o.title || o.body)}</div><div class="ds ell">Used for: ${esc(o.for.join(', '))}</div></div>${I.chev}</a>`).join('')}</div>`).join('')}<div class="card mt16"><div class="eyebrow">What is Kain's own</div><p class="sub mt8">High and low per 100 g follow the UK government food-label criteria and EU nutrition-claim rules. In the Check tab, under 5% of a day's limit counts as low and 20% or more as high (US FDA), and over 30% in one serving gets "eat half" (UK label red line).</p><p class="sub mt8">A few rules have official advice but no official number, so Kain picked the cut-off: fast-sugar foods (high GI with 15 g carbs or more), cholesterol above 200 mg, potassium and protein cautions for kidney disease, very salty food above 1,500 mg sodium, and the good picks for gaining weight. Filipino food examples are matched by Kain to the food groups in these sources.</p></div><p class="tiny mt12" style="padding:0 4px">Every source was opened and checked on ${esc((DB.guide || {}).reviewed || '')}.</p>`; } });
A.about = () => openSheet({ id: 'about', title: 'About Kain', body: () => `<div class="card"><p class="sub">Kain is a free, personal food and energy tracker. Nothing you log leaves this phone unless you turn on a connection.</p></div><div class="sect"><span class="h2">Where the numbers come from</span></div><div class="card"><ul class="plain"><li>Generic foods: USDA FoodData Central (public domain).</li><li>Filipino dishes and other world dishes: worked out from usual recipes using those same ingredient values. They are marked as estimates.</li><li>Packaged foods and barcodes: Open Food Facts, an open database made by volunteers (Open Database License). Check odd-looking entries against the label.</li><li>Calories burned: your watch through Apple Health, or the Mifflin-St Jeor formula.</li><li>Limits and food guidance: WHO, Philippine FNRI and the condition guidelines named under each topic in Guide.</li><li>Food pictures: free-licence photos from Wikimedia Commons and Openverse, cropped square.</li></ul><button class="btn small mt16" data-act="credits"><span>Photo credits</span></button></div><div class="tiny mt16 center">Version ${VERSION}</div>` });
A.credits = () => {
  ui.credits = ui.credits || null;
  if (!ui.credits) fetch('data/credits.json').then(r => r.json()).then(c => { ui.credits = c; renderSheets(); }).catch(() => { ui.credits = []; renderSheets(); });
  openSheet({ id: 'credits', title: 'Photo credits', body: () => {
    const c = ui.credits, fd = (DB.picks && DB.picks.foods) || {};
    if (!c) return `<div class="card"><p class="sub">Loading the list.</p></div>`;
    if (!c.length) return `<div class="card"><p class="sub">No list yet. Open this again when you are online.</p></div>`;
    return `<div class="card"><p class="sub">Each picture was cropped to a square. Tap a row to see the original and its licence.</p></div><div class="card"><ul class="plain credits">${c.map(x => `<li><a href="${esc(x.u)}" target="_blank" rel="noopener"><b>${esc(((pickMeta(x.s) || fd[x.s] || {}).n) || x.s.replace(/-/g, ' '))}</b><span>${esc(x.a)} · ${esc(x.l)}</span></a></li>`).join('')}</ul></div>`;
  } });
};
A['fast-setup'] = () => openSheet({ id: 'fast', title: 'Fasting timer', body: () => `<div class="seg">${[['off', 'Off'], [12, '12 h'], [14, '14 h'], [16, '16 h'], [18, '18 h']].map(o => `<button class="${(o[0] === 'off' && !S.fast.on) || (S.fast.on && S.fast.hours === o[0]) ? 'on' : ''}" data-act="fast-set" data-h="${o[0]}">${o[1]}</button>`).join('')}</div><p class="sub mt16">A simple clock for the hours between your last and first meal. It shows on Today when on.</p>` });
A['fast-set'] = el => { const h = el.dataset.h; if (h === 'off') { S.fast.on = false; S.fast.start = null; } else { S.fast.on = true; S.fast.hours = +h; } saveS(); renderSheets(true); };
A.weigh = () => { const cur = D.weights.find(w => w.d === ui.day), cm = D.body.find(b => b.d === ui.day) || {}; openSheet({ id: 'weigh', title: 'Weight', focus: '#wg', body: () => `<label class="field"><span>${nice(ui.day)}, ${wUnit()}</span><input id="wg" class="input bigin" inputmode="decimal" value="${cur ? rnd(wVal(cur.kg), 1) : ''}" placeholder="${Calc.kg() ? rnd(wVal(Calc.kg()), 1) : ''}"></label><div class="two mt12"><label class="field"><span>Waist, cm (optional)</span><input id="wg-w" class="input" inputmode="decimal" value="${cm.waist || ''}"></label><label class="field"><span>Hips, cm (optional)</span><input id="wg-h" class="input" inputmode="decimal" value="${cm.hip || ''}"></label></div><p class="tiny mt12">Same time of day, same scale. Mornings are steadiest.</p>`, foot: () => `<button class="btn acc" data-act="weigh-save">Save</button>` }); };
A['weigh-save'] = () => { const cur = D.weights.find(w => w.d === ui.day), kg = readW($('#wg'), cur ? cur.kg : null); if (!(kg > 20 && kg < 400)) return toast('Enter your weight in ' + wUnit()); D.weights = D.weights.filter(w => w.d !== ui.day).concat([{ d: ui.day, kg }]).sort((a, b) => a.d < b.d ? -1 : 1); saveK('weights'); if (ui.day >= (D.weights[D.weights.length - 1] || {}).d) { S.profile.kg = kg; saveS(); } const w = num($('#wg-w').value), h = num($('#wg-h').value); if (w || h) { const old = D.body.find(b => b.d === ui.day) || {}; D.body = D.body.filter(b => b.d !== ui.day).concat([{ d: ui.day, waist: w ?? old.waist ?? null, hip: h ?? old.hip ?? null }]).sort((a, b) => a.d < b.d ? -1 : 1); saveK('body'); } closeSheet(); toast('Weight saved'); };
/* ----- body fields, shared by sign-up and Body details ----- */
const ACTIVITY = [[1.2, 'Mostly sitting', 'Desk work, driving'], [1.375, 'On my feet some of the day', 'Teaching, errands, light chores'], [1.55, 'On my feet most of the day', 'Selling, nursing, housework'], [1.725, 'Physical work', 'Farming, construction, delivery']];
const actOpts = act => ACTIVITY.map(a => `<button class="opt ${S.profile.activity === a[0] ? 'on' : ''}" data-act="${act}" data-a="${a[0]}"><div class="grow">${a[1]}<small>${a[2]}</small></div></button>`).join('');
function countryField(handler) {
  const cur = S.profile.country, list = (DB.countries.length ? DB.countries.slice() : [{ code: 'PH', name: 'Philippines' }]).sort((a, b) => (b.code === 'PH') - (a.code === 'PH') || a.name.localeCompare(b.name));
  if (!list.some(c => c.code === cur)) list.push({ code: cur, name: cur });
  return `<label class="field mt12"><span>Country, for food ideas</span><select id="pf-co" class="input" data-in="${handler}">${list.map(c => `<option value="${esc(c.code)}" ${c.code === cur ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>`;
}
const unitField = act => `<div class="field mt12"><span>Units</span><div class="seg"><button class="${US() ? '' : 'on'}" data-act="${act}" data-u="metric">cm, kg</button><button class="${US() ? 'on' : ''}" data-act="${act}" data-u="us">ft, lb</button></div></div>`;
function sizeFields(cm, kg) {
  const box = (id, label, v) => `<label class="field"><span>${label}</span><input id="${id}" class="input" inputmode="decimal" value="${v}"></label>`;
  const w = kg ? rnd(wVal(kg), 1) : '';
  return US() ? `<div class="three mt12">${box('pf-ft', 'Height, ft', cm ? ftIn(cm).ft : '')}${box('pf-in', 'Inches', cm ? ftIn(cm).in : '')}${box('pf-kg', 'Weight, lb', w)}</div>`
    : `<div class="two mt12">${box('pf-cm', 'Height, cm', cm ? rnd(cm, 1) : '')}${box('pf-kg', 'Weight, kg', w)}</div>`;
}
const heightAsk = () => 'Enter your height in ' + (US() ? 'feet and inches' : 'cm');
A['edit-profile'] = () => { const p = S.profile; openSheet({ id: 'prof', title: 'Body details', body: () => `<label class="field"><span>Name</span><input id="pf-n" class="input" value="${esc(p.name)}"></label><div class="field mt12"><span>Sex, for the energy formula</span><div class="seg"><button class="${p.sex === 'F' ? 'on' : ''}" data-act="pf-sex" data-s="F">Female</button><button class="${p.sex === 'M' ? 'on' : ''}" data-act="pf-sex" data-s="M">Male</button></div></div><label class="field mt12"><span>Birthday</span><input id="pf-b" class="input" type="date" value="${p.birth}"></label>${countryField('pfco')}${unitField('pf-unit')}${sizeFields(p.cm, Calc.kg())}<div class="field mt12"><span>Usual day, not counting workouts</span>${actOpts('pf-act')}<div class="tiny mt8">Only used until your watch data arrives.</div></div>`, foot: () => `<button class="btn" data-act="pf-save">Save</button>` }); };
const pfRead = () => { const p = S.profile; if ($('#pf-n')) { p.name = $('#pf-n').value.trim(); const cm = readCm(p.cm); if (cm > 90 && cm < 250) p.cm = cm; p.birth = $('#pf-b').value || p.birth; const kg = readW($('#pf-kg'), Calc.kg()); if (kg > 20 && kg < 400 && kg !== Calc.kg()) { p.kg = kg; D.weights = D.weights.filter(w => w.d !== today()).concat([{ d: today(), kg }]).sort((a, b) => a.d < b.d ? -1 : 1); saveK('weights'); } } };
A['pf-sex'] = el => { pfRead(); S.profile.sex = el.dataset.s; renderSheets(true); }; A['pf-act'] = el => { pfRead(); S.profile.activity = +el.dataset.a; renderSheets(true); };
A['pf-unit'] = el => { pfRead(); S.units.body = el.dataset.u; saveS(); renderSheets(true); };
IN.pfco = el => { S.profile.country = el.value; saveS(); };
A['pf-save'] = () => { const cm = readCm(S.profile.cm), kg = readW($('#pf-kg'), Calc.kg()); if (cm != null && !(cm > 90 && cm < 250)) return toast(heightAsk()); if (kg != null && !(kg > 20 && kg < 400)) return toast('Enter your weight in ' + wUnit()); pfRead(); saveS(); closeSheet(); };
/* A goal weight has to lie the way the goal points. */
const targetWrong = () => { const g = S.goal, kg = Calc.kg(); if (!g.targetKg || !kg || g.mode === 'keep') return ''; if (!(g.targetKg > 20 && g.targetKg < 400)) return 'Enter your goal weight in ' + wUnit(); if (g.mode === 'lose' && g.targetKg >= kg) return 'To lose weight, pick a goal below your weight now'; if (g.mode === 'gain' && g.targetKg <= kg) return 'To gain weight, pick a goal above your weight now'; return ''; };
const RATES = [0.25, 0.5, 0.75, 1];
const rateSeg = act => `<div class="field mt16"><span>Pace, ${wUnit()} a week</span><div class="seg">${RATES.map(r => `<button class="${S.goal.rate === r ? 'on' : ''}" data-act="${act}" data-r="${r}">${fmt(wVal(r), 2)}</button>`).join('')}</div></div>`;

A['edit-goal'] = () => { const g = S.goal; const body = () => { const u = Calc.usualBurn(), tg = Calc.target(null, true); return `<div class="seg">${[['lose', 'Lose'], ['keep', 'Keep'], ['gain', 'Gain']].map(m => `<button class="${g.mode === m[0] ? 'on' : ''}" data-act="g-mode" data-m="${m[0]}">${m[1]}</button>`).join('')}</div>${g.mode !== 'keep' ? `${rateSeg('g-rate')}<label class="field mt16"><span>Goal weight, ${wUnit()} (optional)</span><input id="g-t" class="input" inputmode="decimal" data-in="gt" value="${g.targetKg ? rnd(wVal(g.targetKg), 1) : ''}"></label>` : ''}<div class="card mt16"><div class="row between"><div><div class="eyebrow">Daily target</div><div class="mid mt8">${fmt(tg.kcal)} kcal</div></div><div class="seg" style="width:170px"><button class="${g.auto ? 'on' : ''}" data-act="g-auto" data-a="1">Auto</button><button class="${!g.auto ? 'on' : ''}" data-act="g-auto" data-a="0">My own</button></div></div>${g.auto ? `<p class="sub mt12">${u ? `You burn about ${fmt(u.total)} kcal a day (${u.src === 'watch' ? 'from your watch' : 'formula'}). ${Calc.held(tg.guard) ? guardSay() : g.mode === 'keep' ? 'Eating the same keeps your weight.' : `${g.mode === 'lose' ? 'Minus' : 'Plus'} ${fmt(Math.abs(Calc.delta()))} for ${wFmt(g.rate, 2)} a week.`}` : 'Add your height and weight to get a target.'}${tg.floored ? ` That would fall under ${fmt(Calc.floor())}, so the target stays at the safe minimum and the pace will be slower.` : ''}</p><p class="tiny mt8">It follows your watch, so it moves a little as your activity changes.</p>` : `<label class="field mt12"><span>Calories a day</span><input id="g-k" class="input" inputmode="decimal" data-in="gk" value="${g.kcal || tg.kcal}"></label>`}</div>`; }; let typed = false; IN.gt = el => { const v = readW(el, g.targetKg); g.targetKg = v > 0 ? v : null; typed = true; saveS(); }; A['goal-done'] = () => { const bad = typed && targetWrong(); if (bad) return toast(bad); closeSheet(); }; IN.gk = el => { const v = num(el.value); g.kcal = v > 0 ? v : null; saveS(); }; openSheet({ id: 'goal', title: 'Goal and calories', body, foot: () => `<button class="btn" data-act="goal-done">Done</button>`, onClose: () => { if (typed && targetWrong()) { g.targetKg = null; saveS(); } } }); };
A['g-mode'] = el => { S.goal.mode = el.dataset.m; saveS(); renderSheets(true); }; A['g-rate'] = el => { S.goal.rate = +el.dataset.r; saveS(); renderSheets(true); }; A['g-auto'] = el => { S.goal.auto = el.dataset.a === '1'; if (!S.goal.auto && !S.goal.kcal) S.goal.kcal = Calc.target(null, true).kcal; saveS(); renderSheets(true); };
A['edit-macros'] = () => { const g = S.goal; const body = () => { const m = Calc.macros(), kc = Calc.target().kcal; return `<div class="stack">${Object.keys(MACRO_PRESETS).filter(k => k !== 'custom').map(k => `<button class="opt ${g.macro === k ? 'on' : ''}" data-act="mc" data-k="${k}"><div class="grow">${MACRO_PRESETS[k][3]}<small>${MACRO_PRESETS[k][0]}% protein · ${MACRO_PRESETS[k][1]}% carbs · ${MACRO_PRESETS[k][2]}% fat</small></div></button>`).join('')}<button class="opt ${g.macro === 'grams' ? 'on' : ''}" data-act="mc" data-k="grams"><div class="grow">My own grams<small>Set each one yourself</small></div></button></div>${g.macro === 'grams' ? `<div class="three mt12">${[['pG', 'Protein g', m.p], ['cG', 'Carbs g', m.c], ['fG', 'Fat g', m.f]].map(x => `<label class="field"><span>${x[1]}</span><input class="input" inputmode="decimal" data-in="mg" data-k="${x[0]}" value="${g[x[0]] ?? x[2]}"></label>`).join('')}</div><div class="tiny mt8" id="mg-sum">These add up to ${fmt(4 * m.p + 4 * m.c + 9 * m.f)} kcal. Your target is ${fmt(kc)}.</div>` : `<div class="card mt12"><div class="sub">At ${fmt(kc)} kcal: <b>${m.p} g</b> protein, <b>${m.c} g</b> carbs, <b>${m.f} g</b> fat.</div></div>`}<button class="opt mt12 ${g.netCarbs ? 'on' : ''}" data-act="mc-net"><div class="grow">Show net carbs<small>Carbs minus fibre</small></div></button>`; }; IN.mg = el => { const v = num(el.value); g[el.dataset.k] = v >= 0 ? v : null; saveS(); const s = $('#mg-sum'); if (s) s.textContent = `These add up to ${fmt(4 * (g.pG || 0) + 4 * (g.cG || 0) + 9 * (g.fG || 0))} kcal. Your target is ${fmt(Calc.target().kcal)}.`; }; openSheet({ id: 'macros', title: 'Macros', body, foot: () => `<button class="btn" data-act="sheet-close">Done</button>` }); };
A.mc = el => { const g = S.goal, m = Calc.macros(); g.macro = el.dataset.k; if (g.macro === 'grams') { g.pG = g.pG ?? m.p; g.cG = g.cG ?? m.c; g.fG = g.fG ?? m.f; } saveS(); renderSheets(true); }; A['mc-net'] = () => { S.goal.netCarbs = !S.goal.netCarbs; saveS(); renderSheets(true); };
A['edit-meals'] = () => { const g = S.goal; const body = () => { const mp = g.mealPct, kc = Calc.target().kcal; return `<button class="opt ${mp ? 'on' : ''}" data-act="mp-t"><div class="grow">A goal for each meal<small>Split the day's calories across meals</small></div></button>${mp ? `<div class="two mt12">${MEALS.map(m => `<label class="field"><span>${m[1]}, % (${fmt(kc * (mp[m[0]] || 0) / 100)} kcal)</span><input class="input" inputmode="decimal" data-in="mp" data-k="${m[0]}" value="${mp[m[0]] || 0}"></label>`).join('')}</div>` : ''}<div class="sect"><span class="h2">Different days</span></div><p class="sub">Leave empty to use your usual target. Handy for a higher weekend or a rest day.</p><div class="two mt12">${DOW.map((d, i) => `<label class="field"><span>${d}</span><input class="input" inputmode="decimal" data-in="pd" data-i="${i}" value="${g.perDay[i] || ''}" placeholder="${fmt(Calc.target(null, true).kcal)}"></label>`).join('')}</div>`; }; IN.mp = el => { g.mealPct[el.dataset.k] = Math.max(0, num(el.value) || 0); saveS(); }; IN.pd = el => { const v = num(el.value); if (v > 0) g.perDay[el.dataset.i] = v; else delete g.perDay[el.dataset.i]; saveS(); }; openSheet({ id: 'meals-split', title: 'Meal split and weekdays', full: true, body, foot: () => `<button class="btn" data-act="sheet-close">Done</button>` }); };
A['mp-t'] = () => { S.goal.mealPct = S.goal.mealPct ? null : { breakfast: 25, lunch: 35, dinner: 30, snack: 10 }; saveS(); renderSheets(true); };

/* ================= First run ================= */
const Onb = { at: 'hi', unitsPicked: false, order: ['hi', 'goal', 'about', 'activity', 'health', 'target', 'plan'] };
// no activity question once a watch is connected; no goal weight or pace when keeping weight or when guarded
Onb.steps = () => Onb.order.filter(s => s === 'activity' ? !S.health.on : s === 'target' ? S.goal.mode !== 'keep' && !Calc.held(Calc.guard()) : true);
const obMacro = () => { S.goal.macro = ['pcos', 'insulin_resistance', 'prediabetes'].some(id => S.conditions.includes(id)) ? 'pcos' : 'balanced'; };
Onb.move = d => { const vis = Onb.steps(); let i = Onb.order.indexOf(Onb.at) + d; while (Onb.order[i] && !vis.includes(Onb.order[i])) i += d; if (Onb.order[i]) Onb.at = Onb.order[i]; if (Onb.at === 'plan') obMacro(); render(); };
function obPlan() {
  const p = S.profile, g = S.goal, tg = Calc.target(), m = Calc.macros(), u = Calc.usualBurn(), lim = Guide.limits(today());
  const pct = (grams, per) => Math.round(grams * per / tg.kcal * 100);
  const weeks = tg.guard ? null : Calc.etaWeeks(), by = weeks ? pdate(addDays(today(), Math.round(weeks * 7))) : null;
  const burn = u ? u.total : 0, top = Math.max(burn, tg.kcal) || 1, gap = Math.abs(burn - tg.kcal), wk = weeks ? Math.max(1, Math.round(weeks)) : 0;
  const tile = (em, name, value) => `<div class="ptile"><span class="ico">${em}</span><b>${value}</b><small>${name}</small></div>`;
  const limTile = (id, em) => { const l = lim[id]; return l ? tile(em, l.name, `${l.kind === 'max' ? '≤' : '≥'} ${fmt(l.val)} ${l.unit}`) : ''; };
  const mac = [['Protein', m.p, 4, 'var(--pro)'], ['Carbs', m.c, 4, 'var(--carb)'], ['Fat', m.f, 9, 'var(--fat)']];
  return `<h1>Your plan${p.name ? ', ' + esc(p.name) : ''}</h1><div class="ob-body"><div class="hero plain"><div class="eyebrow">Daily calories</div><div class="big mt12">${fmt(tg.kcal)}</div>
      ${burn ? `<div class="pbar mt16"><i style="width:${Math.round(Math.min(burn, tg.kcal) / top * 100)}%"></i></div><div class="row between mt8 psub"><span>${tg.kcal <= burn ? 'You eat ' + fmt(tg.kcal) : 'You burn ' + fmt(burn)}</span><span>${tg.kcal <= burn ? 'You burn ' + fmt(burn) : 'You eat ' + fmt(tg.kcal)}</span></div>
      <div class="sub mt12">${gap < 30 ? 'You eat about what you burn.' : `${fmt(gap)} ${tg.kcal < burn ? 'less' : 'more'} than you burn each day${tg.guard || g.mode === 'keep' ? '' : `, about ${wFmt(g.rate, 2)} a week`}.`}</div>` : ''}</div>
    <div class="card mt12"><div class="eyebrow">Where they come from</div><div class="split mt12">${mac.map(x => `<i style="flex:${Math.max(1, pct(x[1], x[2]))};background-color:${x[3]}"></i>`).join('')}</div>
      <div class="row mt12">${mac.map(x => `<div class="macro"><b>${x[1]} g</b><small><em style="background:${x[3]}"></em>${x[0]} ${pct(x[1], x[2])}%</small></div>`).join('')}</div></div>
    ${by ? `<div class="card mt12"><div class="eyebrow">Your path</div><div class="path mt12"><div><b>${wFmt(Calc.kg())}</b><small>Today</small></div><div class="path-line"><i></i><span>${wk} week${wk === 1 ? '' : 's'}</span></div><div class="r"><b>${wFmt(g.targetKg)}</b><small>${MON[by.getMonth()]} ${by.getDate()}, ${by.getFullYear()}</small></div></div>${tg.floored ? `<div class="tiny mt12">Could be later, since the safe minimum slows the pace.</div>` : ''}</div>` : ''}
    <div class="sect"><span class="h2">Daily limits</span></div><div class="ptiles">${limTile('added_sugar_g', gi('sugar'))}${limTile('sodium_mg', gi('salt'))}${limTile('fiber_g', gi('wheat'))}${limTile('sat_fat_g', gi('butter'))}${tile(gi('drop'), 'Water', fmt(g.waterMl) + ' ml')}</div>
    ${Calc.held(tg.guard) ? `<div class="note warn mt12">${guardSay()}</div>` : ''}${tg.floored ? `<div class="note warn mt12">That pace would take you under ${fmt(Calc.floor())} kcal, so the target stays at the safe minimum.</div>` : ''}
    ${S.health.on ? '' : `<div class="note info mt12">This starts from a formula. Connect your Apple Watch in Me and Kain switches to what you really burn each day.</div>`}</div><button class="btn acc" data-act="ob-done">Let's start</button>`;
}
Onb.html = function () {
  const s = Onb.at, p = S.profile, g = S.goal, vis = Onb.steps(), at = vis.indexOf(s);
  let h = '';
  if (s === 'hi') h = `<div class="ob-body" style="display:flex;flex-direction:column;justify-content:center"><div class="mark"><img src="logo-mark.svg" alt=""></div><h1 class="hi-word"><img src="logo-word.svg" alt="Kain"></h1><p class="lead">Eat just right for your body. Log food in Filipino, Bisaya, English or any language, see what you burn, and know what each choice does.</p><p class="tiny mt16">Free. No account. Everything stays on this phone.</p></div><button class="btn acc" data-act="ob-next">Start</button><button class="btn ghost mt8" data-act="restore">I have a backup file</button>`;
  if (s === 'goal') h = `<h1>What are you after?</h1><div class="ob-body">${[['lose', 'Lose weight', 'A steady deficit'], ['keep', 'Keep my weight', 'Eat about what I burn'], ['gain', 'Gain weight', 'A steady surplus']].map(m => `<button class="opt ${g.mode === m[0] ? 'on' : ''}" data-act="ob-mode" data-m="${m[0]}"><div class="grow">${m[1]}<small>${m[2]}</small></div></button>`).join('')}</div><button class="btn" data-act="ob-next">Continue</button>`;
  if (s === 'about') h = `<h1>About you</h1><p class="lead">Used to work out what your body burns.</p><div class="ob-body"><label class="field"><span>Name</span><input id="pf-n" class="input" value="${esc(p.name)}" autocomplete="given-name"></label><div class="field mt12"><span>Sex, for the energy formula</span><div class="seg"><button class="${p.sex === 'F' ? 'on' : ''}" data-act="ob-sex" data-s="F">Female</button><button class="${p.sex === 'M' ? 'on' : ''}" data-act="ob-sex" data-s="M">Male</button></div></div><label class="field mt12"><span>Birthday</span><input id="pf-b" class="input" type="date" value="${p.birth}"></label>${countryField('obco')}${unitField('ob-unit')}${sizeFields(p.cm, p.kg)}</div><button class="btn mt16" data-act="ob-about">Continue</button>`;
  if (s === 'activity') h = `<h1>How active is a usual day?</h1><p class="lead">Not counting workouts.</p><div class="ob-body">${actOpts('ob-act')}<p class="tiny mt12">This is a starting guess. An Apple Watch replaces it later.</p></div><button class="btn" data-act="ob-next">Continue</button>`;
  if (s === 'target') h = `<h1>Your goal weight and pace</h1><p class="lead">You can change both later.</p><div class="ob-body"><label class="field"><span>Goal weight, ${wUnit()} (optional)</span><input id="ob-t" class="input" inputmode="decimal" value="${g.targetKg ? rnd(wVal(g.targetKg), 1) : ''}"></label>${rateSeg('ob-rate')}<div class="tiny mt8">${fmt(wVal(0.5), 1)} ${wUnit()} a week is a pace most people can keep.</div></div><button class="btn" data-act="ob-target">Continue</button>`;
  if (s === 'health') { const all = ((DB.guide || {}).conditions || []).filter(c => c.id !== 'general'); h = `<h1>Any health conditions?</h1><p class="lead">Pick any that apply. Your limits and food flags adjust. You can change this later.</p><div class="ob-body">${all.map(c => `<button class="opt ${S.conditions.includes(c.id) ? 'on' : ''}" data-act="ob-cond" data-id="${c.id}"><div class="grow">${esc(c.name)}</div></button>`).join('') || '<div class="empty">Loading…</div>'}${triPick('ob-tri')}</div><button class="btn mt16" data-act="ob-next">${S.conditions.length ? 'Continue' : 'None of these'}</button>`; }
  if (s === 'plan') h = obPlan();
  return `<div class="ob ${s}">${s !== 'hi' ? `<div class="row"><button class="icon-btn" data-act="ob-back">${I.back}</button><div class="ob-prog grow"><i style="width:${at / (vis.length - 1) * 100}%"></i></div></div>` : ''}${h}</div>`;
};
A['ob-next'] = () => Onb.move(1); A['ob-back'] = () => { if (Onb.at === 'about') obRead(); if (Onb.at === 'target') obTarget(); Onb.move(-1); };
const obRead = () => { const p = S.profile; if ($('#pf-n')) { p.name = $('#pf-n').value.trim(); p.cm = readCm(p.cm); p.kg = readW($('#pf-kg'), p.kg); p.birth = $('#pf-b').value; } };
const obTarget = () => { const v = readW($('#ob-t'), S.goal.targetKg); S.goal.targetKg = v > 0 ? v : null; };
A['ob-sex'] = el => { obRead(); S.profile.sex = el.dataset.s; render(); };
A['ob-unit'] = el => { obRead(); S.units.body = el.dataset.u; Onb.unitsPicked = true; render(); };
// the United States starts on feet and pounds, everywhere else on cm and kg, until the person picks
IN.obco = el => { obRead(); S.profile.country = el.value; if (!Onb.unitsPicked) S.units.body = el.value === 'US' ? 'us' : 'metric'; render(); };
A['ob-about'] = () => { obRead(); const p = S.profile; if (!p.birth) return toast('Pick your birthday'); if (p.birth > today()) return toast('Check your birthday'); if (!(p.cm > 90 && p.cm < 250)) return toast(heightAsk()); if (!(p.kg > 20 && p.kg < 400)) return toast('Enter your weight in ' + wUnit()); saveS(); Onb.move(1); };
A['ob-mode'] = el => { S.goal.mode = el.dataset.m; render(); }; A['ob-rate'] = el => { obTarget(); S.goal.rate = +el.dataset.r; render(); };
A['ob-act'] = el => { S.profile.activity = +el.dataset.a; render(); };
A['ob-target'] = () => { obTarget(); const bad = targetWrong(); if (bad) return toast(bad); saveS(); Onb.move(1); };
A['ob-cond'] = el => { const id = el.dataset.id, i = S.conditions.indexOf(id); if (i >= 0) S.conditions.splice(i, 1); else S.conditions.push(id); render(); };
A['ob-done'] = () => { S.onboarded = true; obMacro(); if (targetWrong() || S.goal.mode === 'keep') S.goal.targetKg = null; if (S.profile.kg) { D.weights = D.weights.filter(w => w.d !== today()).concat([{ d: today(), kg: S.profile.kg }]); saveK('weights'); } saveS(); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { }); render(); Tour.maybe(); };

/* ================= wiring ================= */
A['sheet-close'] = () => closeSheet();
A.veil = (el, ev) => { if (ev.target === el) closeSheet(); };
document.addEventListener('click', ev => { const el = ev.target.closest('[data-act]'); if (!el) return; const fn = A[el.dataset.act]; if (fn) fn(el, ev); });
document.addEventListener('input', ev => { const el = ev.target.closest('[data-in]'); if (!el) return; const fn = IN[el.dataset.in]; if (fn) fn(el, ev); });
document.addEventListener('change', ev => { const t = ev.target; if (t.id === 'file-imp' && t.files.length) { Imp.pick([...t.files]); t.value = ''; return; } if (t.id === 'file-json' && t.files[0]) { doRestore(t.files[0]).then(() => { S.onboarded = S.onboarded || false; render(); }); t.value = ''; } });
document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible') return; if (ui.day !== today() && Date.now() - (ui.hid || 0) > 3 * 36e5) { if (ui.sheets.some(s => ['water', 'weigh', 'mm', 'x', 'burn', 'whatif'].includes(s.id) || (s.id === 'food' && fs && fs.edit))) closeSheet(true); ui.day = today(); } if (!ui.sheets.length && !/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '')) { Health.sync(true); render(); } });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') ui.hid = Date.now(); });
setInterval(() => { if (S.fast.on && S.fast.start && ui.tab === 'today' && !ui.sheets.length && document.visibilityState === 'visible' && !/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '')) render(); }, 60000);

(async function boot() {
  if (typeof Intro === 'undefined' && document.readyState !== 'complete') await new Promise(r => document.addEventListener('DOMContentLoaded', r, { once: true })); // the later scripts (tour, intro) must be in before boot uses them
  loadS(); await loadD(); render();
  // the intro film: once per person, in the installed app (or wherever the install guide is not showing)
  const film = Intro.want() && !Tour.wantInstall(); if (film) Intro.open();
  try { await DB.load(); } catch (e) { toast('Could not load the food list. Check your connection and reopen.'); }
  render(); if (topSheet()) renderSheets(true);
  if (!film) setTimeout(() => Tour.maybe(), 700);
  Health.sync(true);
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    const had = !!navigator.serviceWorker.controller; let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !reloaded && !ui.sheets.length) { reloaded = true; location.reload(); } });
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => { r.update().catch(() => { }); }).catch(() => { });
  }
})();
