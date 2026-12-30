'use strict';
/* Food database: USDA (public domain) + our Filipino and world layer + fast food chains + local-name aliases + the person's own foods.
   Every food: { id, n, b, g, per:{k,p,f,c,...} per 100 g, s:[[label, grams]], pu, gi, src, est, loc, _t } */
const DB = { foods: [], byId: {}, ready: false, guide: null, picks: null, countries: [], loading: null };
const normTxt = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['’`]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

DB.load = function () {
  if (DB.loading) return DB.loading;
  const get = (u, opt) => fetch(u).then(r => { if (!r.ok) throw new Error(u); return r.json(); }).catch(e => { if (opt) return null; throw e; });
  DB.loading = Promise.all([get('data/usda.json'), get('data/local.json', true), get('data/alias.json', true), get('data/guide.json', true), get('data/picks.json', true), get('data/countries.json', true), get('data/chains.json', true)]).then(([u, loc, al, guide, picks, countries, chains]) => {
    const foods = [], C = u.cols, ix = {}; C.forEach((c, i) => ix[c] = i);
    const byName = {};
    for (const r of u.foods) {
      const per = {}; for (const k of ['k', 'p', 'f', 'c', 'fb', 'sg', 'sf', 'na', 'po', 'ch', 'ca', 'fe', 'al', 'cf']) { const v = r[ix[k]]; if (v != null) per[k] = v; }
      const f = { id: 'u:' + r[ix.n], n: r[ix.n], g: r[ix.g], per, s: r[ix.s] || [], src: 'usda', _t: normTxt(r[ix.n]), _r: 0 };
      foods.push(f); byName[f.n] = f;
    }
    for (const a of (al || [])) {
      const words = (a.aka || []).map(normTxt).filter(Boolean).join(' ');
      (a.usda || []).forEach((nm, i) => { const f = byName[nm]; if (!f) return; f._t += ' ' + words; f._al = (f._al || []).concat((a.aka || []).map(normTxt)); f.loc = f.loc || a.label || ''; f._r = Math.max(f._r, 3 - Math.min(i, 2)); if (a.pu && !f.pu) f.pu = a.pu; if (a.gi && a.gi !== 'null' && !f.gi) f.gi = a.gi; });
    }
    for (const x of (loc || [])) {
      const per = {}; for (const k of NUT) if (x[k] != null) per[k] = x[k];
      if (per.k == null) continue;
      const al = (x.aka || []).map(normTxt), aka = al.join(' ');
      foods.push({ id: 'l:' + x.n, n: x.n, g: x.g || '', per, s: x.s || [], pu: x.pu || null, gi: x.gi || null, src: 'local', est: true, how: x.how || '', _t: normTxt(x.n) + ' ' + aka, _al: al, _r: 2 });
    }
    /* fast food and cafe chains: numbers per 100 g worked from the serving the chain sells; o = read from the chain's own published nutrition */
    for (const x of (chains || [])) {
      const per = {}; for (const k of NUT) if (x[k] != null) per[k] = x[k];
      if (per.k == null || !x.b) continue;
      const al = (x.aka || []).map(normTxt);
      foods.push({ id: 'c:' + x.b + '|' + x.n, n: x.n, b: x.b, g: x.g || 'Fast food', per, s: x.s || [], pu: x.pu || null, gi: x.gi || null, src: x.o ? 'chain' : 'chainest', est: !x.o, how: x.how || '', _t: normTxt(x.b + ' ' + x.n) + ' ' + al.join(' '), _al: al, _bt: normTxt(x.b), _r: 1 });
    }
    DB.foods = foods; DB.byId = {}; foods.forEach(f => DB.byId[f.id] = f);
    DB.guide = guide; DB.picks = picks; DB.countries = countries || []; DB.ready = true; DB.indexMine();
    return DB;
  });
  return DB.loading;
};
DB.indexMine = function () { DB.mine = D.mine.map(f => Object.assign({}, f, { _t: normTxt(f.n + ' ' + (f.b || '') + ' ' + (f.code || '')), _r: 4 })); DB.mine.forEach(f => DB.byId[f.id] = f); };
DB.get = id => DB.byId[id] || D.recent.find(f => f.id === id) || null;

/* Search: every typed word must match the start of some word in the food's text. Ranked so the plain,
   local and often-used foods come first ("egg" should not start with "Eggnog"). */
DB.search = function (q, limit) {
  const hit = DB.match(q, limit); if (hit.length) return hit;
  // nothing matched as typed: drop filler words and fix small typos against the words in the food list
  const words = normTxt(q).split(' ').filter(w => w && !/^(na|ng|sa|nga)$/.test(w)); if (!words.length) return hit;
  if (!DB.vocab || DB.vocabOf !== DB.foods) { DB.vocabOf = DB.foods; DB.vocab = new Set(); DB.foods.forEach(f => f._t.split(' ').forEach(w => w.length > 3 && DB.vocab.add(w))); }
  const fixed = words.map(w => {
    if (w.length < 5) return w;
    for (const v of DB.vocab) if (v.startsWith(w)) return w;
    let best = w, bd = w.length > 7 ? 3 : 2;
    for (const v of DB.vocab) { if (Math.abs(v.length - w.length) >= bd) continue; const d = editDist(w, v) + (v[0] === w[0] ? 0 : 0.5); if (d < bd) { bd = d; best = v; } }
    return best;
  });
  const r = DB.match(fixed.join(' '), limit); return r.length ? r : DB.loose(fixed.join(' '), limit);
};
/* Last try for a loose name: drop words that say nothing about the food ("matcha drink", "bowl of sinigang"),
   then drop one word at a time from the end, never down to a single short word. */
const FILLER = /^(drink|drinks|beverage|food|dish|meal|snack|bowl|plate|glass|cup|mug|serving|piece|pieces|slice|portion|iced|ice|hot|cold|warm|fresh|homemade|style|with|and|of|in|on|a|an|the|some|na|ng|sa|may)$/;
DB.loose = function (q, limit) {
  const all = normTxt(q).split(' ').filter(Boolean), words = all.filter(w => !FILLER.test(w)); if (!words.length) return [];
  if (words.length < all.length) { const r = DB.match(words.join(' '), limit); if (r.length) return r; }
  for (let n = words.length - 1; n >= 1; n--) { const part = words.slice(0, n); if (n === 1 && part[0].length < 5) break; const r = DB.match(part.join(' '), limit); if (r.length) return r; }
  return [];
};
const editDist = (a, b) => { let prev = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { const cur = [i]; for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; } return prev[b.length]; };
/* The search as typed, with no typo fixing. */
DB.match = function (q, limit) {
  const toks0 = normTxt(q).split(' ').filter(Boolean); if (!toks0.length) return [];
  const sing = toks0.map(t => t.length > 3 && t.endsWith('s') ? t.replace(/oes$/, 'o').replace(/s$/, '') : t), variants = sing.join(' ') === toks0.join(' ') ? [toks0] : [toks0, sing];
  const out = [], pool = (DB.mine || []).concat(DB.foods), seen = new Map();
  const typed = toks0.join(' '), known = variants.length > 1 && pool.some(f => f._al && f._al.includes(typed));
  for (const toks of variants) { const nq = toks.join(' ');
  for (const f of pool) {
    const t = f._t; let score = 0, ok = true;
    for (const tk of toks) {
      const i = t.indexOf(tk);
      if (i < 0) { ok = false; break; }
      let j = i, best = 0;
      while (j >= 0) { const startOfWord = j === 0 || t.charCodeAt(j - 1) === 32, endOfWord = j + tk.length === t.length || t.charCodeAt(j + tk.length) === 32; const s = startOfWord ? (endOfWord ? 10 : 6) : 1; if (s > best) best = s; if (best === 10) break; j = t.indexOf(tk, j + 1); }
      if (best === 1 && tk.length < 4) { ok = false; break; }
      score += best;
    }
    if (!ok) continue;
    const name = normTxt(f.n);
    if (name === nq) score += 40; else if (name.startsWith(nq + ' ')) score += 16; else if (name.startsWith(toks[0])) score += 8;
    if (f._al && f._al.includes(nq)) score += 30; // the whole query is one of this food's local names
    score += (f._r || 0) * 5;
    score += Math.min(12, (D.freq[f.id] || 0) * 3);
    if (f._bt) score += toks.some(tk => (' ' + f._bt).includes(' ' + tk)) ? 10 : -8; // chain items lead only when the chain is typed
    score -= Math.min(14, name.length / 7);
    if (/\b(raw|dry|dehydrated|powder|mix|uncooked|unprepared)\b/.test(name)) score -= 3;
    if (/\b(baby|infant|toddler)\b/.test(name)) score -= 8;
    if (known && toks !== toks0) score -= 20; // a real local name (gatas) outranks its plural-stripped guess (gata)
    if (!seen.has(f) || score > seen.get(f)) seen.set(f, score);
  }
  }
  seen.forEach((score, f) => out.push([score, f]));
  out.sort((a, b) => b[0] - a[0] || a[1].n.length - b[1].n.length);
  return out.slice(0, limit || 40).map(x => x[1]);
};

/* Portions shown for a food: the person's usual one first, the food's own household measures, then grams. */
DB.portions = function (f) {
  const list = [], seen = new Set();
  const push = (lab, g) => { const k = lab.toLowerCase(); if (!g || seen.has(k)) return; seen.add(k); list.push([lab, g]); };
  (f.s || []).forEach(p => push(String(p[0]), +p[1]));
  push('100 g', 100); push('1 g', 1);
  const liquid = /\b(juice|milk|coffee|tea|soup|broth|water|drink|beer|wine|soda|shake|smoothie|sabaw|gata)\b/.test(normTxt(f.n + ' ' + (f.g || '')));
  if (!list.some(p => /cup/i.test(p[0]))) push('1 cup', liquid ? 240 : 0);
  if (!list.some(p => /tbsp|tablespoon/i.test(p[0])) && /\b(oil|sauce|butter|sugar|jam|spread|mayonnaise|ketchup|patis|toyo|suka|bagoong|syrup|honey|dressing)\b/.test(normTxt(f.n))) push('1 tbsp', 15);
  return list;
};
DB.defaultPortion = function (f) { const u = D.usual[f.id]; if (u && u.g) return { g: u.g, lab: u.lab, q: u.q || 1 }; const p = DB.portions(f)[0]; return { g: p[1], lab: p[0], q: 1 }; };
DB.kcalFor = (f, g) => (f.per.k || 0) * g / 100;

/* ---------- Open Food Facts (packaged foods, by barcode or name). Open data, ODbL. ---------- */
const OFF = {};
OFF.toFood = function (p) {
  if (!p) return null; const n = p.nutriments || {};
  const v = k => { const x = n[k]; return x == null || x === '' || !isFinite(+x) || +x < 0 ? null : +x; };
  const per = { k: v('energy-kcal_100g'), p: v('proteins_100g'), f: v('fat_100g'), c: v('carbohydrates_100g'), fb: v('fiber_100g'), sg: v('sugars_100g'), sf: v('saturated-fat_100g') };
  if (per.k == null && v('energy_100g') != null) per.k = v('energy_100g') / 4.184;
  const na = v('sodium_100g'); if (na != null) per.na = na * 1000; else if (v('salt_100g') != null) per.na = v('salt_100g') * 400;
  const as = v('added-sugars_100g'); if (as != null) per.as = as;
  Object.keys(per).forEach(k => { if (per[k] == null || per[k] > (k === 'k' ? 950 : k === 'na' ? 100000 : 101)) delete per[k]; else per[k] = rnd(per[k], k === 'k' || k === 'na' ? 0 : 1); });
  if (per.k == null || (per.p == null && per.c == null && per.f == null)) return null;
  const macro = 4 * (per.p || 0) + 4 * (per.c || 0) + 9 * (per.f || 0);
  const odd = macro > 40 && (per.k < macro * 0.6 || per.k > macro * 1.6);
  let brand = Array.isArray(p.brands) ? p.brands[0] : (p.brands || ''); brand = String(brand || '').replace(/^[a-z]{2}:/, '').split(',')[0].trim();
  const name = String(p.product_name || p.product_name_en || '').trim(); if (!name) return null;
  const s = []; const sq = +p.serving_quantity; if (sq > 0 && sq < 5000) s.push([('1 serving (' + (p.serving_size || sq + ' g') + ')').slice(0, 38), sq]);
  return { id: 'o:' + p.code, code: String(p.code || ''), n: name, b: brand, g: 'Packaged', per, s, src: 'off', odd };
};
OFF.byCode = async function (code) {
  const r = await fetch('https://world.openfoodfacts.org/api/v2/product/' + encodeURIComponent(code) + '?fields=code,product_name,product_name_en,brands,quantity,serving_size,serving_quantity,nutriments');
  if (r.status === 404) return null; if (!r.ok) throw new Error('off ' + r.status);
  const d = await r.json(); return d && d.product ? OFF.toFood(Object.assign({ code }, d.product)) : null;
};
OFF.search = async function (q, signal) {
  const u = 'https://search.openfoodfacts.org/search?q=' + encodeURIComponent(q) + '&page_size=24&fields=code,product_name,brands,serving_size,serving_quantity,nutriments';
  const r = await fetch(u, { signal }); if (!r.ok) throw new Error('off ' + r.status);
  const d = await r.json(); return (d.hits || []).map(OFF.toFood).filter(f => f && !f.odd);
};
const validGTIN = c => { if (!/^\d{8}$|^\d{12,14}$/.test(c)) return false; const d = c.split('').map(Number), chk = d.pop(); let s = 0; d.reverse().forEach((x, i) => s += x * (i % 2 ? 1 : 3)); return (10 - s % 10) % 10 === chk; };
