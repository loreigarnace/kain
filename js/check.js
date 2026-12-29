'use strict';
/* Check tab. Scan a barcode or a nutrition label (or type a food) before eating it. The answer weighs the food against
   the person's conditions and what they have already had today: eat it, eat half, only a little, or skip it today.
   A guide from the app's own limits, never a diagnosis. */
const Check = { st: null, q: '' };

/* v: yes | some | half | bit | skip.  eat: grams suggested.  why: [{ t, tone }] */
Check.verdict = function (food, g) {
  const k = today(), per = food.per || {}, flags = Guide.flags(food), tg = Calc.target().kcal || 0, eaten = Guide.dayNutrients(k).k || 0;
  const gain = S.goal.mode === 'gain', left = tg - eaten, room = left > 0 ? left + tg * 0.08 : tg * 0.03, kc = x => (per.k || 0) * x / 100;
  const cal = !gain && tg > 0 && per.k != null, calOk = x => !cal || kc(x) <= room;
  // a limit only counts against a food that adds a real share of it at this amount (a banana is not a sodium problem on
  // a salty day); once it counts, a smaller amount has to stay under that same limit
  const at = Guide.impact(food, g, k), hot = at.filter(i => i.level === 'over' && i.share >= 0.05), hotIds = hot.map(i => i.id);
  const overs = x => Guide.impact(food, x, k).filter(i => i.level === 'over' && hotIds.includes(i.id));
  // one food taking half or more of a whole day's limit is too much in one go, even with room left
  const heavy = at.some(i => i.level === 'big' && i.share > 0.3);
  const fits = x => !overs(x).length && calOk(x);
  const avoid = flags.filter(f => f.level === 'avoid'), limit = flags.filter(f => f.level === 'limit'), good = flags.filter(f => f.level === 'good');
  let max = Infinity; hot.forEach(o => { if (o.maxGrams != null) max = Math.min(max, o.maxGrams); });
  if (cal && per.k > 0 && !calOk(g)) max = Math.min(max, room / per.k * 100);
  let v, eat = g;
  if (avoid.length) { v = 'skip'; eat = 0; }
  else if (fits(g) && !heavy) v = limit.length || (cal && left <= 0) ? 'some' : 'yes';
  else if (fits(g / 2)) { v = 'half'; eat = g / 2; }
  else if (fits(g)) v = 'some';
  else if (isFinite(max) && max >= g * 0.2 && max >= 10 && max < g && fits(max * 0.98)) { v = 'bit'; eat = max * 0.98; }
  else { v = 'skip'; eat = 0; }
  // numbers the answer leans on that this food does not have
  const lims = Object.values(Guide.limits(k)).filter(l => l.kind === 'max').map(l => l.key), miss = [];
  if (lims.includes('na') && per.na == null) miss.push('salt'); if (lims.includes('as') && per.as == null && per.sg == null) miss.push('sugar'); if (lims.includes('sf') && per.sf == null) miss.push('saturated fat');
  const partial = miss.length > 0 && (v === 'yes' || v === 'some' || v === 'half');
  const why = [], seen = new Set(), RANK = { miss: 0, bad: 1, warn: 2, ok: 3, good: 4 }, add = (t, tone, src) => { if (t && !seen.has(t)) { seen.add(t); why.push({ t, tone, r: RANK[tone], src: Guide.srcName(src) }); } };
  if (miss.length) add(`No ${miss.join(', ').replace(/, ([^,]*)$/, ' or $1')} number for this food, so that part was not checked.`, 'miss');
  avoid.forEach(f => add(f.say + (f.from ? ' (' + f.from + ')' : ''), 'bad', f.src));
  limit.forEach(f => add(f.say + (f.from ? ' (' + f.from + ')' : ''), 'warn', f.src));
  at.forEach(i => { if (i.level === 'over' && i.share >= 0.05) add(i.room <= 0 ? `You are already at today's ${i.name.toLowerCase()} limit, and this adds ${fmt(i.add)} ${i.unit}.` : i.over < 0.5 ? `This much takes you right to today's ${i.name.toLowerCase()} limit.` : `This much takes you ${fmt(i.over)} ${i.unit} over today's ${i.name.toLowerCase()} limit.`, 'bad', i.src); else if (i.level === 'big') add(`Uses ${Math.round(i.share * 100)}% of a day's ${i.name.toLowerCase()} in one go.`, 'warn', i.src); });
  if (tg && per.k != null) { const c = kc(g); if (gain) add(`${fmt(c)} kcal toward today's ${fmt(tg)}.`, 'ok'); else if (!calOk(g)) add(left <= 0 ? `${fmt(c)} kcal, and you have reached today's calories.` : `${fmt(c)} kcal, but you have ${fmt(left)} left today.`, 'bad'); else if (left <= 0) add(`${fmt(c)} kcal is small, but you have reached today's calories.`, 'warn'); else if (c > left) add(`${fmt(c)} kcal, a little over the ${fmt(left)} you have left today.`, 'warn'); else add(`${fmt(c)} kcal. You have ${fmt(left)} left today.`, 'ok'); }
  if (v === 'yes') good.forEach(f => add(f.say + (f.from ? ' (' + f.from + ')' : ''), 'good', f.src));
  why.sort((a, b) => a.r - b.r);
  return { v, eat: Math.round(eat), g: Math.round(g), why: why.slice(0, 5), avoid: avoid.length > 0, partial, miss };
};
Check.TITLE = { yes: 'Good to eat', some: 'Okay, in this amount', half: 'Eat half', bit: 'Only a little', skip: 'Skip it today' };

/* Nutrition facts from the words a photo of the label gave. Values are per serving as printed, or per 100 g when the
   label only has that. chk lists the fields worth a second look. */
Check.readLabel = function (text) {
  const fix = s => s.replace(/[|\[\]{}~_]/g, ' ').replace(/(\d),(\d{3})(?!\d)/g, '$1$2').replace(/(\d)\s?,\s?(\d{1,2})(?!\d)/g, '$1.$2')
    .replace(/(\d)[oO]+(?=\d|\s?m?g\b|\s|$)/g, (m, d) => d + '0'.repeat(m.length - 1)).replace(/(^|[\s(])[oO](?=\s?m?g\b)/g, '$10')
    .replace(/([a-z])([A-Z][a-z])/g, '$1 $2').replace(/([A-Za-z])(\d)/g, '$1 $2').replace(/\d+(?:\.\d+)?\s*%/g, ' ').replace(/[<>≤]/g, ' ');
  const L = String(text || '').split(/\n+/).map(l => fix(l).trim()).filter(l => l && !/calorie\s+diet|daily\s+values?\s+(are|may)|2000\s+calorie/i.test(l)), out = { chk: [] };
  const all = L.join('\n'), i100 = all.search(/per\s*100\s*(g|ml)/i), iS = all.search(/per\s*(serving|pack|portion|sachet|piece)|kada\s+serving/i), dual = i100 >= 0 && iS >= 0 && L.some(l => /per\s*100\s*(g|ml)/i.test(l) && /per\s*(serving|pack|portion|sachet|piece)/i.test(l));
  // serving weight
  for (const rx of [/serving\s*size|laki ng serving|sukat ng serving/i, /per\s*(?:serving|pack|portion)\s*\(?\s*(?=\d)/i]) { for (const l of L) { const m = rx.exec(l); if (!m) continue; const rest = l.slice(m.index + m[0].length), w = /(\d+(?:\.\d+)?)\s*(g|ml)\b/i.exec(rest); if (w && +w[1] > 0) { out.w = +w[1]; out.ml = /ml/i.test(w[2]); out.sl = rest.replace(/per\s*100.*$/i, '').replace(/^[\s:.\-]+/, '').trim().slice(0, 30).replace(/^([^(]*)\)/, '$1').trim() || '1 serving'; break; } } if (out.w) break; }
  // two columns: use the per-serving one when the serving weight is known, else the per-100 g one
  let col = 0; if (dual) { const servFirst = iS < i100; if (out.w) col = servFirst ? 0 : 1; else { col = servFirst ? 1 : 0; out.w = 100; out.sl = '100 g'; } }
  else if (!out.w && i100 >= 0) { out.w = 100; out.sl = '100 g'; }
  const amounts = (s, units) => { const res = [], rx = new RegExp('(\\d+(?:\\.\\d+)?)\\s*(' + units + ')?(?![a-z\\d.])', 'gi'); let m; while ((m = rx.exec(s))) res.push({ v: +m[1], u: (m[2] || '').toLowerCase() }); const u = res.filter(a => a.u); return u.length ? u : res; };
  const find = (rx, units, skip) => { for (const l of L) { const m = rx.exec(l); if (!m || (skip && skip.test(l))) continue; const a = amounts(l.slice(m.index + m[0].length), units), x = a.length >= 2 && dual ? a[Math.min(col, a.length - 1)] : a[0]; if (x && x.v < 100000) return x; } return null; };
  const NAMES = { k: 'Calories', f: 'Fat', sf: 'Saturated fat', ch: 'Cholesterol', na: 'Sodium', c: 'Carbs', fb: 'Fibre', sg: 'Sugar', as: 'Added sugar', p: 'Protein' };
  // grams always carry a "g": a bare number ending in 9 is that g misread ("6 g" as 69)
  const grams = (k, a) => { if (!a) return; let v = a.v; if (!a.u && v >= 10 && /9$/.test(String(a.v))) { v = Math.floor(v / 10); out.chk.push(NAMES[k]); } out[k] = rnd(v, 1); };
  // energy: a kcal figure anywhere wins over a bare number, and kJ is converted
  const pickN = list => list.length >= 2 && dual ? list[Math.min(col, list.length - 1)] : list[0];
  for (const l of L) { const pair = /kj\s*\/\s*kcal\)?\D{0,6}(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/i.exec(l); if (pair) { out.k = Math.round(+pair[2]); break; } const a = [...l.matchAll(/(\d+(?:\.\d+)?)\s*kcal/gi)].map(m => +m[1]), b = /kcal\)?\s*[:\-]?\s*(\d+(?:\.\d+)?)/i.exec(l); if (a.length) { out.k = Math.round(pickN(a)); break; } if (b && !/kj/i.test(l.slice(b.index))) { out.k = Math.round(+b[1]); break; } }
  if (out.k == null) for (let i = 0; i < L.length; i++) { const l = L[i].replace(/calories\s+from\s+fat\s*\d*(?:\.\d+)?/i, ' '), m = /calories?\b/i.exec(l); if (!m) continue; const n = /(\d+(?:\.\d+)?)/.exec(l.slice(m.index)), nx = /^(\d+(?:\.\d+)?)$/.exec((L[i + 1] || '').trim()); if (n) { out.k = Math.round(+n[1]); break; } if (nx) { out.k = Math.round(+nx[1]); break; } }
  if (out.k == null) for (const l of L) { if (!/energy|enerhiya/i.test(l)) continue; const kj = /(\d+(?:\.\d+)?)\s*kj/i.exec(l) || (/kj/i.test(l) ? /(\d+(?:\.\d+)?)/.exec(l.replace(/^.*?kj\)?/i, '')) : null), n = /(\d+(?:\.\d+)?)/.exec(l.replace(/^.*?(energy|enerhiya)/i, '')); if (kj) { out.k = Math.round(+kj[1] / 4.184); break; } if (n) { out.k = Math.round(+n[1]); break; } }
  if (out.k != null && out.k > 5000) delete out.k;
  grams('f', find(/total\s*fat|\bfat\b|\btaba\b/i, 'g', /saturat|trans|from\s+fat|calorie|unsaturat/i));
  grams('sf', find(/saturat(?:ed|es)?(?:\s*fat(?:ty\s+acids)?)?/i, 'g', /unsaturat/i));
  const ch = find(/cholester(?:ol)?/i, 'mg'); if (ch) out.ch = rnd(ch.v, 1);
  const na = find(/sodium/i, 'mg|g'); if (na) out.na = Math.round(na.u === 'g' ? na.v * 1000 : na.v); else { const salt = find(/\bsalt\b/i, 'g|mg'); if (salt) out.na = Math.round((salt.u === 'mg' ? salt.v / 1000 : salt.v) * 400); }
  grams('c', find(/(total\s*)?carbohydrates?|\bcarbs?\b/i, 'g'));
  grams('fb', find(/(dietary\s*)?fib(?:er|re)/i, 'g'));
  grams('sg', find(/(total\s*)?sugars?/i, 'g', /added|alcohol/i));
  for (const l of L) { const m = /(\d+(?:\.\d+)?)\s*g\s+added\s+sugar/i.exec(l) || /added\s+sugars?[^\d]{0,12}(\d+(?:\.\d+)?)/i.exec(l); if (m) { out.as = +m[1]; break; } }
  grams('p', find(/protein/i, 'g'));
  // a part cannot be more than its whole: a doubled digit ("4 g" as 44) is cut back and marked for a second look
  const cap = (k, top) => { if (out[k] != null && top != null && out[k] > top && out[k] >= 10 && Math.floor(out[k] / 10) <= top) { out[k] = Math.floor(out[k] / 10); out.chk.push(NAMES[k]); } };
  cap('sf', out.f); cap('sg', out.c); cap('fb', out.c); cap('as', out.sg);
  out.missing = ['k', 'f', 'sf', 'na', 'c', 'sg', 'p'].filter(k => out[k] == null).map(k => NAMES[k]); out.found = 7 - out.missing.length; out.chk = [...new Set(out.chk)];
  return out;
};
Check.take = async function (file) {
  const id = Check.seq = (Check.seq || 0) + 1; Check.st = { busy: true }; Check.pending = null; render();
  let v = { n: '', found: 0, missing: [], chk: [] };
  try { v = Object.assign({ n: '' }, Check.readLabel(await Labs.readImage(file))); } catch (e) { v.err = true; }
  if (id !== Check.seq) return;
  const here = ui.tab === 'check' && !ui.sheets.length; if (Check.st && Check.st.busy) Check.st = null;
  if (here) { render(); Check.form(v); } else { Check.pending = v; if (!ui.sheets.length) render(); toast('Label read. Open Check to see it.'); }  // never drop a sheet on top of something else
};
Check.form = function (v) {
  nfEdit = { v };
  const say = v.err ? 'The photo could not be read. Type the numbers from the label.' : v.found < 2 ? 'Almost nothing could be read. Type the numbers from the label, or retake the photo closer and flat.' : 'Read from your photo. Check every number against the label before you tap Check it.' + (v.missing && v.missing.length ? ' Not read: ' + v.missing.join(', ') + '.' : '') + (v.chk && v.chk.length ? ' Look twice at: ' + v.chk.join(', ') + '.' : '');
  openSheet({ id: 'chk-form', title: 'Check the numbers', full: true, body: () => `<div class="note ${!v.err && v.found >= 5 && !(v.chk || []).length ? 'info' : 'warn'}">${esc(say)}</div><div class="mt12">${nutForm(v, true)}</div>`, foot: () => `<button class="btn acc" data-act="chk-form-go">Check it</button>` });
};
Check.show = function (food) { Check.st = { food, m: 1 }; Check.q = ''; ui.tab = 'check'; render(); const p = $('.page'); if (p) p.scrollTop = 0; };
// the serving of the thing in their hand, not the person's usual portion
Check.base = food => { const own = food.s && food.s[0] && food.s[0][1] > 0 ? food.s[0][1] : 0; if (food.src === 'label' && own) return own;
  const ps = DB.portions(food).filter(p => p[1] >= 1 && !/^(100|1) g$/.test(p[0])), pick = rx => ps.find(p => rx.test(p[0]));
  const p = pick(/serving|pack|sachet|\bbar\b|\bcan\b|bottle|\bitem\b|order/i) || pick(/\bmedium\b/i) || pick(/\blarge\b|piece|\bpc\b|whole/i) || pick(/cup|bowl|glass|plate/i) || ps.find(p => p[1] >= 20) || pick(/slice|stick|scoop|tbsp|tablespoon/i) || (own && !/^(100|1) g$/.test(food.s[0][0]) ? [0, own] : null) || ps[0];
  return Math.max(1, (p && p[1]) || own || 100); };

Check.page = function () {
  const st = Check.st, head = `<div class="title">Check</div><p class="sub mt4">Scan it before you eat it. The answer uses your health conditions and what you have had today.</p>`;
  if (st && st.busy) return head + `<div class="card center mt16"><div class="boot-mark" style="margin:18px auto"></div><div class="sub">Reading the label…</div></div>`;
  if (st && st.food) {
    const f = st.food, base = Check.base(f), g = base * st.m, r = Check.verdict(f, g), tone = r.v === 'skip' ? 'bad' : r.v === 'yes' && !r.partial ? 'good' : 'warn', title = r.avoid ? 'Best to avoid' : r.partial && (r.v === 'yes' || r.v === 'some') ? 'Probably okay' : Check.TITLE[r.v];
    const sub = r.avoid ? 'Not a good pick with your conditions' : r.partial && r.v !== 'half' ? `No ${r.miss[0]} number to check` : r.v === 'half' ? `About ${fmt(r.eat)} g, half of this amount` : r.v === 'bit' ? `Up to about ${fmt(r.eat)} g today` : r.v === 'skip' ? 'It does not fit today' : `${fmt(g)} g fits today`;
    const dot = { bad: 'var(--bad)', warn: 'var(--warn)', miss: 'var(--warn)', good: 'var(--good)', ok: 'var(--ink3)' };
    return head + `<div class="verdict ${tone} mt16"><div class="eyebrow">${esc(f.loc || f.n)}${f.b ? ' · ' + esc(f.b) : ''}</div><div class="vt">${title}</div><div class="vs">${sub}</div></div>
      <div class="sect"><span class="h2">If you have</span><span class="sub num">${fmt((f.per.k || 0) * g / 100)} kcal</span></div><div class="seg">${[[0.5, 'Half'], [1, fmt(base) + ' g'], [2, 'Double']].map(x => `<button class="${st.m === x[0] ? 'on' : ''}" data-act="chk-m" data-m="${x[0]}">${x[1]}</button>`).join('')}</div>
      <div class="sect"><span class="h2">Why</span></div><div class="card"><ul class="why">${r.why.map(w => `<li><i style="background:${dot[w.tone] || dot.ok}"></i><span>${esc(w.t)}${w.src ? `<small>${esc(w.src)}</small>` : ''}</span></li>`).join('') || '<li><span>It fits what you have left today.</span></li>'}</ul></div>
      <div class="stack mt16">${r.eat > 0 ? `<button class="btn acc" data-act="chk-log" data-g="${r.eat}">Log ${fmt(r.eat)} g</button>` : `<button class="btn ghost" data-act="chk-log" data-g="${Math.round(g)}">Log it anyway</button>`}<button class="btn ${r.eat > 0 ? 'ghost' : ''}" data-act="chk-clear">Check another</button></div>
      <p class="tiny mt16" style="padding:0 4px">A guide built on published official limits. Your doctor's or dietitian's advice comes first.</p><button class="btn small ghost mt12" data-act="sources">Where these numbers come from</button>`;
  }
  const lim = Guide.status(today()).filter(l => l.kind === 'max').slice(0, 3), tg = Calc.target().kcal || 0, left = tg - (Guide.dayNutrients(today()).k || 0);
  return head + `${Check.pending ? `<button class="card miss mt16" data-act="chk-pending"><div class="grow"><div class="nm">Your label is read</div><div class="tiny">Tap to check the numbers.</div></div>${I.chev}</button>` : ''}<div class="stack mt16"><button class="card scanlab" data-act="chk-scan"><span class="ico">${I.barcode}</span><div class="grow"><b>Scan a barcode</b><div class="sub">Packaged food and drinks</div></div>${I.chev}</button>
      <button class="card scanlab" data-act="chk-label"><span class="ico">${I.camera}</span><div class="grow"><b>Scan the nutrition facts</b><div class="sub">Take a photo of the label on the pack</div></div>${I.chev}</button></div>
    <div class="sect"><span class="h2">Or type a food</span></div><div class="search">${I.search}<input class="input" placeholder="Is this okay for me?" autocomplete="off" data-in="cq" value="${esc(Check.q)}"></div><div id="cres" class="mt12">${Check.results(Check.q)}</div>
    <div class="sect"><span class="h2">Left today</span></div><div class="ptiles"><div class="ptile"><b>${fmt(Math.max(0, left))}</b><small>kcal</small></div>${lim.slice(0, 2).map(l => `<div class="ptile"><b>${fmt(Math.max(0, l.left))} ${l.unit}</b><small>${esc(l.name)}</small></div>`).join('')}</div>`;
};
Check.results = q => { const res = q.trim() ? DB.search(q, 10) : []; return res.length ? `<div class="list">${res.map(f => { const fl = Guide.flags(f)[0]; return `<button class="item" data-act="chk-pick" data-id="${esc(f.id)}"><span class="flagdot ${fl ? fl.level : 'good'}" style="${fl ? '' : 'background:var(--line)'}"></span><div class="grow"><div class="nm">${esc(f.loc || f.n)}</div><div class="ds ell">${fmt(f.per.k)} kcal per 100 g</div></div>${I.chev}</button>`; }).join('')}</div>` : q.trim() ? `<div class="empty">Nothing found. Scan its label instead.</div>` : ''; };

IN.cq = el => { Check.q = el.value; const box = $('#cres'); if (box) box.innerHTML = Check.results(Check.q); };
A['chk-pick'] = el => { const f = DB.get(el.dataset.id); if (f) Check.show(f); };
A['chk-scan'] = () => { Scan.then = f => Check.show(f); Scan.open(); };
A['chk-label'] = () => $('#file-label').click();
A['chk-m'] = el => { if (Check.st) { Check.st.m = +el.dataset.m; render(); } };
A['chk-clear'] = () => { Check.st = null; render(); };
A['chk-pending'] = () => { const v = Check.pending; Check.pending = null; render(); if (v) Check.form(v); };
A['chk-form-go'] = () => { if (!(num($('#nf-w').value) > 0)) return toast('Enter the serving weight in grams, from the label'); const r = readNutForm(false); if (!r) return; const n = ($('#nf-n').value || '').trim() || 'Scanned label', b = ($('#nf-b').value || '').trim(); closeSheet(true); Check.show({ id: '', n, b, per: r.per, s: r.s, src: 'label' }); };
A['chk-log'] = el => { const st = Check.st, g = +el.dataset.g; if (!st || !st.food || !(g > 0)) return; const f = st.food, e = makeEntry(f, g, '', 1, mealByClock()); logEntry(today(), e, f.id ? f : null); Check.st = null; ui.tab = 'today'; ui.day = today(); render(); toast('Logged ' + fmt(g) + ' g'); };
document.addEventListener('change', ev => { const t = ev.target; if (t.id === 'file-label' && t.files[0]) { Check.take(t.files[0]); t.value = ''; } });
