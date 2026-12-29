/* Bring in a diary export from another tracker (the zip of CSV files it emails you), or the weigh-ins from an Apple Health export. Adds to the diary; never replaces it. */
const Imp = { data: null, dt: k => new Date(k + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
  csv(text) { const rows = []; let row = [], cur = '', q = false; text = text.replace(/^\uFEFF/, '');
    for (let i = 0; i < text.length; i++) { const ch = text[i];
      if (q) { if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
      else if (ch === '"') q = true; else if (ch === ',') { row.push(cur); cur = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cur); cur = ''; if (row.length > 1 || row[0] !== '') rows.push(row); row = []; }
      else cur += ch; }
    if (cur !== '' || row.length) { row.push(cur); rows.push(row); } return rows; },
  /* Reads the zip from the file in slices, so a very large Apple Health export never has to fit in memory. */
  async zipList(f) { const tail = Math.min(f.size, 66000), tb = await f.slice(f.size - tail).arrayBuffer(), tv = new DataView(tb); let e = -1;
    for (let i = tb.byteLength - 22; i >= 0; i--) if (tv.getUint32(i, true) === 0x06054b50) { e = i; break; }
    if (e < 0) throw new Error('zip');
    let n = tv.getUint16(e + 10, true), size = tv.getUint32(e + 12, true), off = tv.getUint32(e + 16, true);
    if (off === 0xFFFFFFFF || n === 0xFFFF || size === 0xFFFFFFFF) { if (e < 20 || tv.getUint32(e - 20, true) !== 0x07064b50) throw new Error('zip'); const at = Number(tv.getBigUint64(e - 12, true)), z = new DataView(await f.slice(at, at + 56).arrayBuffer()); if (z.getUint32(0, true) !== 0x06064b50) throw new Error('zip'); n = Number(z.getBigUint64(32, true)); size = Number(z.getBigUint64(40, true)); off = Number(z.getBigUint64(48, true)); }
    if (size > 8e6) throw new Error('zip');
    const cb = await f.slice(off, off + size).arrayBuffer(), v = new DataView(cb), u = new Uint8Array(cb), out = []; let p = 0;
    for (let k = 0; k < n && p + 46 <= cb.byteLength; k++) { if (v.getUint32(p, true) !== 0x02014b50) break;
      const method = v.getUint16(p + 10, true), nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true); let csize = v.getUint32(p + 20, true), usize = v.getUint32(p + 24, true), lo = v.getUint32(p + 42, true);
      const name = new TextDecoder().decode(u.subarray(p + 46, p + 46 + nl));
      for (let x = p + 46 + nl, end = x + xl; x + 4 <= end;) { const id = v.getUint16(x, true), len = v.getUint16(x + 2, true); if (id === 1) { let q = x + 4; if (usize === 0xFFFFFFFF) { usize = Number(v.getBigUint64(q, true)); q += 8; } if (csize === 0xFFFFFFFF) { csize = Number(v.getBigUint64(q, true)); q += 8; } if (lo === 0xFFFFFFFF) lo = Number(v.getBigUint64(q, true)); } x += 4 + len; }
      p += 46 + nl + xl + cl; out.push({ name, method, csize, usize, lo }); }
    return out; },
  async zipStream(f, en) { const h = new DataView(await f.slice(en.lo, en.lo + 30).arrayBuffer()); if (h.getUint32(0, true) !== 0x04034b50) throw new Error('zip');
    const ds = en.lo + 30 + h.getUint16(26, true) + h.getUint16(28, true), raw = f.slice(ds, ds + en.csize).stream();
    if (en.method === 0) return raw; if (en.method === 8 && window.DecompressionStream) return raw.pipeThrough(new DecompressionStream('deflate-raw')); throw new Error('method'); },
  /* Apple Health "Export All Health Data": only the weigh-ins are read, the last one of each day. */
  async health(stream, usize, into) { const rd = stream.pipeThrough(new TextDecoderStream()).getReader(), byDay = {}; let carry = '', seen = 0, shown = 0;
    const rx = /<Record\b[^>]*\btype="HKQuantityTypeIdentifierBodyMass"[^>]*>/g, at = (t, k) => { const m = new RegExp('\\b' + k + '="([^"]*)"').exec(t); return m ? m[1] : ''; };
    for (;;) { const { done, value } = await rd.read(); if (done) break; seen += value.length;
      const buf = carry + value, cut = buf.lastIndexOf('<'), body = cut > 0 ? buf.slice(0, cut) : ''; carry = cut > 0 ? buf.slice(cut) : buf.length > 20000 ? '' : buf;
      if (body.includes('IdentifierBodyMass"')) { let m; rx.lastIndex = 0; while ((m = rx.exec(body))) { const t = m[0], when = at(t, 'startDate'), d = when.slice(0, 10), unit = at(t, 'unit').toLowerCase(); let val = parseFloat(at(t, 'value')); if (!/^\d{4}-\d\d-\d\d$/.test(d) || !(val > 0)) continue; if (unit === 'lb' || unit === 'lbs') val *= 0.45359237; else if (unit === 'st') val *= 6.35029318; else if (unit === 'g') val /= 1000; else if (unit !== 'kg') continue; if (!byDay[d] || when >= byDay[d].t) byDay[d] = { t: when, v: val }; } }
      if (seen - shown > 40e6) { shown = seen; Imp.busy(Math.min(99, Math.round(seen / (usize || seen) * 100))); await new Promise(r => setTimeout(r)); } }
    Object.keys(byDay).forEach(d => into.push({ d, v: byDay[d].v, kg: true })); },
  busy(pct) { const el = $('#imp-busy'); if (el) el.textContent = pct == null ? 'Opening the file…' : 'Reading Apple Health, ' + pct + '%'; },
  async read(files) { const texts = [], hw = [];
    for (const f of files) { if (/\.zip$/i.test(f.name) || /zip/.test(f.type)) { for (const en of await Imp.zipList(f)) {
          if (/(^|\/)export\.xml$/i.test(en.name)) await Imp.health(await Imp.zipStream(f, en), en.usize, hw);
          else if (/\.csv$/i.test(en.name) && en.usize <= 20e6 && texts.length < 50) texts.push(await new Response(await Imp.zipStream(f, en)).text()); } }
      else if (/\.xml$/i.test(f.name)) await Imp.health(f.stream(), f.size, hw); else texts.push(await f.text()); }
    const d = { meals: [], weights: [], moves: [] }, isDay = s => /^\d{4}-\d\d-\d\d$/.test(s), nn = s => { const x = parseFloat(s); return isFinite(x) && x >= 0 ? x : null; };
    const MEAL = { breakfast: 'breakfast', lunch: 'lunch', dinner: 'dinner', snacks: 'snack', snack: 'snack' };
    const COL = { k: /^calories/, f: /^fat/, sf: /^saturated/, ch: /^cholesterol/, na: /^sodium/, po: /^potassium/, c: /^carbohydrates/, fb: /^fib/, sg: /^sugar/, p: /^protein/ };
    for (const t of texts) { const rows = Imp.csv(t); if (rows.length < 2) continue; const h = rows[0].map(x => x.trim().toLowerCase()), ix = re => h.findIndex(x => re.test(x));
      if (h[0] === 'date' && h[1] === 'meal' && ix(/^calories/) > 0) { const map = {}; for (const k in COL) map[k] = ix(COL[k]);
        rows.slice(1).forEach(r => { if (!isDay(r[0])) return; const per = {}; for (const k in map) if (map[k] > 0) { const x = nn(r[map[k]]); if (x != null) per[k] = x; } if (!(per.k > 0) || per.k > 20000) return; d.meals.push({ d: r[0], meal: MEAL[(r[1] || '').trim().toLowerCase()] || 'snack', label: (r[1] || 'Meal').trim().slice(0, 30), per }); }); }
      else if (h[0] === 'date' && h[1] === 'weight') rows.slice(1).forEach(r => { const w = nn(r[1]); if (isDay(r[0]) && w > 0) d.weights.push({ d: r[0], v: w }); });
      else if (h[0] === 'date' && h[1] === 'exercise') { const ck = ix(/^exercise calories/), cm = ix(/^exercise minutes/);
        rows.slice(1).forEach(r => { if (!isDay(r[0]) || /calorie adjustment/i.test(r[1] || '')) return; const kcal = nn(r[ck]); if (!(kcal > 0) || kcal > 10000) return; d.moves.push({ d: r[0], n: (r[1] || 'Exercise').trim().slice(0, 60), min: Math.min(nn(r[cm]) || 0, 1440), kcal: Math.round(kcal) }); }); } }
    const have = new Set(d.weights.map(w => w.d)); hw.forEach(w => { if (!have.has(w.d)) d.weights.push(w); });
    const t = today(); ['meals', 'weights', 'moves'].forEach(k => d[k] = d[k].filter(x => x.d <= t));
    return d; },
  guessLb(ws) { ws = ws.filter(w => !w.kg); if (!ws.length) return false; const mx = Math.max(...ws.map(w => w.v)), cm = S.profile.cm; if (cm > 90) return mx / Math.pow(cm / 100, 2) > 45; return mx > 140; },
  async pick(files) { let d; Imp.busy(); try { d = await Imp.read(files); } catch (e) { const b = $('#imp-busy'); if (b) b.textContent = ''; return toast(e && e.message === 'method' ? 'This phone cannot open that zip. Unzip it in Files and pick the CSV files.' : 'Could not read that file'); }
    if (!d.meals.length && !d.weights.length && !d.moves.length) { const b = $('#imp-busy'); if (b) b.textContent = ''; return toast('No diary or weigh-ins found in that file'); }
    if (topSheet() && topSheet().id === 'imp-intro') ui.sheets.pop();
    Imp.data = d; Imp.lb = Imp.guessLb(d.weights); Imp.sheet(); },
  intro() { openSheet({ id: 'imp-intro', title: 'Bring in your old diary', body: () => `<div class="card"><p class="sub">Pick the export file from your old tracker, or your Apple Health export. You see what was found before anything is added.</p></div>
      <details class="fold mt12"><summary><span>Meals and workouts from another tracker</span></summary><div class="fold-in"><ul class="plain"><li>In the old app or its website, ask for a data export. It arrives as a zip file by email.</li><li>Save the zip to Files, then pick it here.</li></ul></div></details>
      <details class="fold mt12"><summary><span>Every weigh-in from Apple Health</span></summary><div class="fold-in"><ul class="plain"><li>Open the Health app and tap your picture, top right.</li><li>Scroll down and tap Export All Health Data. It can take a few minutes.</li><li>Choose Save to Files, then pick export.zip here.</li></ul><p class="tiny mt8">Only your weigh-ins are read, on this phone. Nothing is uploaded.</p></div></details>
      <p class="tiny mt12 center" id="imp-busy"></p>`, foot: () => `<button class="btn acc" data-act="imp-pick">Choose the file</button>` }); },
  sheet() { openSheet({ id: 'imp', title: 'Bring in your old diary', body: () => { const d = Imp.data, days = new Set(d.meals.map(m => m.d)), all = d.meals.concat(d.weights, d.moves).map(x => x.d).sort();
      const row = (n, a, b) => n ? `<div class="item"><div class="grow"><div class="nm">${a}</div><div class="ds">${b}</div></div><span class="kc">${fmt(n)}</span></div>` : '';
      return `<div class="card"><p class="sub">Found ${Imp.dt(all[0])} to ${Imp.dt(all[all.length - 1])}. This adds to your diary. Nothing you logged in Kain is changed.</p></div>
      <div class="card list mt12">${row(days.size, 'Days of meals', 'Each meal comes in as one total. The file does not list the single foods.')}${row(d.weights.length, 'Weigh-ins', 'Skipped on dates you already weighed in')}${row(d.moves.length, 'Workouts', 'Step adjustments are left out')}</div>
      ${d.weights.some(w => !w.kg) ? `<div class="sect"><span class="h2">The weights in the tracker file are in</span></div><div class="seg">${[[1, 'lb'], [0, 'kg']].map(x => `<button class="${(Imp.lb ? 1 : 0) === x[0] ? 'on' : ''}" data-act="imp-unit" data-v="${x[0]}">${x[1]}</button>`).join('')}</div>` : ''}`; },
    foot: () => `<button class="btn acc" data-act="imp-go">Add to my diary</button>` }); },
  go() { const d = Imp.data; if (!d || dbFailed) return; const touched = new Set();
    const dates = new Set(d.meals.map(m => m.d).concat(d.moves.map(m => m.d)));
    dates.forEach(k => { const dd = day(k); dd.e = dd.e.filter(e => e.src !== 'import'); dd.x = dd.x.filter(x => !/^imp-/.test(x.id)); touched.add(k); });
    const seen = {};
    d.meals.forEach(m => { const key = m.d + m.meal; seen[key] = (seen[key] || 0) + 1; day(m.d).e.push({ id: 'imp-' + m.d + '-' + m.meal + '-' + seen[key], fid: '', n: m.label + ', imported total', grp: '', b: '', meal: m.meal, g: 100, lab: '', q: 1, per: m.per, pu: null, gi: null, src: 'import', est: false, t: Date.parse(m.d + 'T12:00:00') }); });
    d.moves.forEach((m, i) => day(m.d).x.push({ id: 'imp-' + m.d + '-' + i, n: m.n, min: m.min, kcal: m.kcal }));
    touched.forEach(k => saveDay(k));
    let w = 0; d.weights.forEach(x => { const kg = Math.round((Imp.lb && !x.kg ? x.v * 0.45359237 : x.v) * 10) / 10; if (!(kg > 20 && kg < 400) || D.weights.some(y => y.d === x.d)) return; D.weights.push({ d: x.d, kg }); w++; });
    if (w) { D.weights.sort((a, b) => a.d < b.d ? -1 : 1); saveK('weights'); }
    Imp.data = null; closeSheet(); const nd = new Set(d.meals.map(m => m.d)).size; toast(nd ? 'Added ' + nd + ' days to your diary' : w ? 'Added ' + w + ' weigh-ins' : d.moves.length ? 'Added ' + d.moves.length + ' workouts' : 'Nothing new to add'); render(); } };
