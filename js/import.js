/* Bring in a diary export from another tracker (the zip of CSV files it emails you). Adds to the diary; never replaces it. */
const Imp = { data: null, dt: k => new Date(k + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
  csv(text) { const rows = []; let row = [], cur = '', q = false; text = text.replace(/^\uFEFF/, '');
    for (let i = 0; i < text.length; i++) { const ch = text[i];
      if (q) { if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
      else if (ch === '"') q = true; else if (ch === ',') { row.push(cur); cur = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cur); cur = ''; if (row.length > 1 || row[0] !== '') rows.push(row); row = []; }
      else cur += ch; }
    if (cur !== '' || row.length) { row.push(cur); rows.push(row); } return rows; },
  async unzip(buf) { const v = new DataView(buf), u = new Uint8Array(buf), out = []; let e = -1;
    for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 66000); i--) if (v.getUint32(i, true) === 0x06054b50) { e = i; break; }
    if (e < 0) throw new Error('zip');
    const n = v.getUint16(e + 10, true); let p = v.getUint32(e + 16, true);
    for (let k = 0; k < n && k < 50; k++) { if (v.getUint32(p, true) !== 0x02014b50) break;
      const method = v.getUint16(p + 10, true), csize = v.getUint32(p + 20, true), usize = v.getUint32(p + 24, true), nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), lo = v.getUint32(p + 42, true);
      const name = new TextDecoder().decode(u.subarray(p + 46, p + 46 + nl)); p += 46 + nl + xl + cl;
      if (!/\.csv$/i.test(name) || usize > 20e6) continue;
      const ds = lo + 30 + v.getUint16(lo + 26, true) + v.getUint16(lo + 28, true), raw = u.subarray(ds, ds + csize);
      let bytes; if (method === 0) bytes = raw; else if (method === 8 && window.DecompressionStream) bytes = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); else throw new Error('method');
      out.push(new TextDecoder().decode(bytes)); }
    return out; },
  async read(files) { const texts = [];
    for (const f of files) { if (/\.zip$/i.test(f.name) || f.type === 'application/zip') texts.push(...await Imp.unzip(await f.arrayBuffer())); else texts.push(await f.text()); }
    const d = { meals: [], weights: [], moves: [] }, isDay = s => /^\d{4}-\d\d-\d\d$/.test(s), nn = s => { const x = parseFloat(s); return isFinite(x) && x >= 0 ? x : null; };
    const MEAL = { breakfast: 'breakfast', lunch: 'lunch', dinner: 'dinner', snacks: 'snack', snack: 'snack' };
    const COL = { k: /^calories/, f: /^fat/, sf: /^saturated/, ch: /^cholesterol/, na: /^sodium/, po: /^potassium/, c: /^carbohydrates/, fb: /^fib/, sg: /^sugar/, p: /^protein/ };
    for (const t of texts) { const rows = Imp.csv(t); if (rows.length < 2) continue; const h = rows[0].map(x => x.trim().toLowerCase()), ix = re => h.findIndex(x => re.test(x));
      if (h[0] === 'date' && h[1] === 'meal' && ix(/^calories/) > 0) { const map = {}; for (const k in COL) map[k] = ix(COL[k]);
        rows.slice(1).forEach(r => { if (!isDay(r[0])) return; const per = {}; for (const k in map) if (map[k] > 0) { const x = nn(r[map[k]]); if (x != null) per[k] = x; } if (!(per.k > 0) || per.k > 20000) return; d.meals.push({ d: r[0], meal: MEAL[(r[1] || '').trim().toLowerCase()] || 'snack', label: (r[1] || 'Meal').trim().slice(0, 30), per }); }); }
      else if (h[0] === 'date' && h[1] === 'weight') rows.slice(1).forEach(r => { const w = nn(r[1]); if (isDay(r[0]) && w > 0) d.weights.push({ d: r[0], v: w }); });
      else if (h[0] === 'date' && h[1] === 'exercise') { const ck = ix(/^exercise calories/), cm = ix(/^exercise minutes/);
        rows.slice(1).forEach(r => { if (!isDay(r[0]) || /calorie adjustment/i.test(r[1] || '')) return; const kcal = nn(r[ck]); if (!(kcal > 0) || kcal > 10000) return; d.moves.push({ d: r[0], n: (r[1] || 'Exercise').trim().slice(0, 60), min: Math.min(nn(r[cm]) || 0, 1440), kcal: Math.round(kcal) }); }); } }
    const t = today(); ['meals', 'weights', 'moves'].forEach(k => d[k] = d[k].filter(x => x.d <= t));
    return d; },
  guessLb(ws) { if (!ws.length) return false; const mx = Math.max(...ws.map(w => w.v)), cm = S.profile.cm; if (cm > 90) return mx / Math.pow(cm / 100, 2) > 45; return mx > 140; },
  async pick(files) { let d; try { d = await Imp.read(files); } catch (e) { return toast(e && e.message === 'method' ? 'This phone cannot open that zip. Unzip it in Files and pick the CSV files.' : 'Could not read that file'); }
    if (!d.meals.length && !d.weights.length && !d.moves.length) return toast('No diary found in that file');
    Imp.data = d; Imp.lb = Imp.guessLb(d.weights); Imp.sheet(); },
  sheet() { openSheet({ id: 'imp', title: 'Bring in your old diary', body: () => { const d = Imp.data, days = new Set(d.meals.map(m => m.d)), all = d.meals.concat(d.weights, d.moves).map(x => x.d).sort();
      const row = (n, a, b) => n ? `<div class="item"><div class="grow"><div class="nm">${a}</div><div class="ds">${b}</div></div><span class="kc">${fmt(n)}</span></div>` : '';
      return `<div class="card"><p class="sub">Found ${Imp.dt(all[0])} to ${Imp.dt(all[all.length - 1])}. This adds to your diary. Nothing you logged in Kain is changed.</p></div>
      <div class="card list mt12">${row(days.size, 'Days of meals', 'Each meal comes in as one total. The file does not list the single foods.')}${row(d.weights.length, 'Weigh-ins', 'Skipped on dates you already weighed in')}${row(d.moves.length, 'Workouts', 'Step adjustments are left out')}</div>
      ${d.weights.length ? `<div class="sect"><span class="h2">The weights in the file are in</span></div><div class="seg">${[[1, 'lb'], [0, 'kg']].map(x => `<button class="${(Imp.lb ? 1 : 0) === x[0] ? 'on' : ''}" data-act="imp-unit" data-v="${x[0]}">${x[1]}</button>`).join('')}</div>` : ''}`; },
    foot: () => `<button class="btn acc" data-act="imp-go">Add to my diary</button>` }); },
  go() { const d = Imp.data; if (!d || dbFailed) return; const touched = new Set();
    const dates = new Set(d.meals.map(m => m.d).concat(d.moves.map(m => m.d)));
    dates.forEach(k => { const dd = day(k); dd.e = dd.e.filter(e => e.src !== 'import'); dd.x = dd.x.filter(x => !/^imp-/.test(x.id)); touched.add(k); });
    const seen = {};
    d.meals.forEach(m => { const key = m.d + m.meal; seen[key] = (seen[key] || 0) + 1; day(m.d).e.push({ id: 'imp-' + m.d + '-' + m.meal + '-' + seen[key], fid: '', n: m.label + ', imported total', grp: '', b: '', meal: m.meal, g: 100, lab: '', q: 1, per: m.per, pu: null, gi: null, src: 'import', est: false, t: Date.parse(m.d + 'T12:00:00') }); });
    d.moves.forEach((m, i) => day(m.d).x.push({ id: 'imp-' + m.d + '-' + i, n: m.n, min: m.min, kcal: m.kcal }));
    touched.forEach(k => saveDay(k));
    let w = 0; d.weights.forEach(x => { const kg = Math.round((Imp.lb ? x.v * 0.45359237 : x.v) * 10) / 10; if (!(kg > 20 && kg < 400) || D.weights.some(y => y.d === x.d)) return; D.weights.push({ d: x.d, kg }); w++; });
    if (w) { D.weights.sort((a, b) => a.d < b.d ? -1 : 1); saveK('weights'); }
    Imp.data = null; closeSheet(); toast('Added ' + new Set(d.meals.map(m => m.d)).size + ' days to your diary'); render(); } };
