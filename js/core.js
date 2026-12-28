'use strict';
/* Kain core: state, storage, dates, small helpers. Everything lives on the phone. */
const VERSION = 1;
const A = {}, IN = {}; // click and typing handlers, filled in by each module
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const dkey = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const pdate = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (k, n) => { const d = pdate(k); return dkey(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)); };
const today = () => dkey(new Date());
const daysBetween = (a, b) => Math.round((pdate(b) - pdate(a)) / 864e5);
const num = v => { const n = parseFloat(String(v == null ? '' : v).replace(/^\s*-?[1-9]\d{0,2}(,\d{3})+(?![\d,])/, x => x.replace(/,/g, '')).replace(',', '.')); return isFinite(n) ? n : null; };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const rnd = (v, d) => { if (v == null || !isFinite(v)) return 0; const p = Math.pow(10, d || 0); return Math.round(v * p) / p; };
const fmt = (v, d) => { if (v == null || !isFinite(v)) return '–'; return rnd(v, d || 0).toLocaleString('en-US', { maximumFractionDigits: d || 0 }); };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const nice = k => { const d = pdate(k), t = today(); if (k === t) return 'Today'; if (k === addDays(t, -1)) return 'Yesterday'; if (k === addDays(t, 1)) return 'Tomorrow'; return DOW[d.getDay()] + ', ' + MON[d.getMonth()] + ' ' + d.getDate(); };
// A small picture for each food, picked from its name and group. Decoration only.
const EMO = [[/rice|kanin|sinangag|lugaw|congee|arroz|goto|champorado|biryani|risotto|bibimbap|silog/, '🍚'], [/noodle|pancit|ramen|pasta|spaghetti|mami|lomi|palabok|sotanghon|bihon|udon|pho|pad thai|mac/, '🍜'], [/egg|itlog|balut|omelet|torta/, '🥚'], [/chicken|manok|turkey|poultry|duck|pitso/, '🍗'], [/pork|baboy|bacon|ham|lechon|liempo|sisig|tocino|longgan|sausage|hotdog|luncheon/, '🥓'], [/beef|baka|steak|tapa|bulalo|kare|burger|lamb|goat|kambing|corned/, '🥩'], [/shrimp|hipon|prawn|crab|alimango|lobster/, '🦐'], [/squid|pusit|octopus|shell|tahong|clam|oyster|mussel/, '🦑'], [/fish|isda|bangus|tilapia|galunggong|tuna|salmon|sardin|tuyo|daing|tinapa|dilis|mackerel|seafood/, '🐟'], [/pandesal|bread|tinapay|toast|bun|bagel|monay|ensaymada|croissant|loaf/, '🍞'], [/pizza/, '🍕'], [/sandwich|shawarma|wrap|taco|burrito/, '🥪'], [/lumpia|siomai|dumpling|gyoza|siopao|empanada|spring roll/, '🥟'], [/soup|sinigang|tinola|nilaga|sabaw|stew|broth|curry|adobo|kaldereta|menudo|afritada|mechado|ulam|ginisa|ginataan|paksiw|dinuguan|laing|pinakbet|chopsuey/, '🍲'], [/banana|saging|saba|turon/, '🍌'], [/mango|mangga/, '🥭'], [/apple/, '🍎'], [/orange|calamansi|dalandan|citrus|lemon|pomelo/, '🍊'], [/pineapple|pinya/, '🍍'], [/watermelon|pakwan|melon/, '🍉'], [/grape|ubas/, '🍇'], [/coconut|buko|niyog|gata/, '🥥'], [/avocado/, '🥑'], [/papaya|fruit|berr|guava|bayabas|lanzones|rambutan|durian|langka/, '🍑'], [/kamote|potato|patatas|fries|cassava|gabi|ube/, '🥔'], [/corn|mais/, '🌽'], [/tomato|kamatis/, '🍅'], [/carrot/, '🥕'], [/eggplant|talong/, '🍆'], [/sprout|togue|toge|kangkong|malunggay|pechay|spinach|lettuce|cabbage|repolyo|salad|sitaw|okra|ampalaya|sayote|kalabasa|squash|broccoli|vegetable|gulay|greens|bean|monggo|lentil|tofu|tokwa/, '🥬'], [/milk tea|boba|shake|smoothie|frappe/, '🧋'], [/coffee|kape|espresso|latte/, '☕'], [/tea\b|tsaa/, '🍵'], [/beer|wine|alcohol|gin|rum|whisk|vodka|tuba|soju|cocktail/, '🍺'], [/soda|cola|soft drink|juice|drink|gulaman|water|tubig|beverage/, '🥤'], [/milk|gatas|yogurt|yakult/, '🥛'], [/cheese|keso/, '🧀'], [/ice cream|sorbetes|halo/, '🍨'], [/cake|bibingka|puto|kutsinta|biko|suman|kakanin|leche flan|flan|maja|cassava cake|pastry|donut|muffin|brownie|pie/, '🍰'], [/cookie|biscuit|cracker|polvoron/, '🍪'], [/chocolate|candy|sweet|yema|pastillas/, '🍫'], [/peanut|mani|nut|almond|cashew|kasoy|seed/, '🥜'], [/chip|chicharon|snack|popcorn|kropek/, '🍿'], [/oil|butter|margarine|mayo/, '🧈'], [/sugar|honey|syrup|jam/, '🍯'], [/sauce|toyo|patis|suka|vinegar|ketchup|bagoong|salt|spice|sawsawan|gravy/, '🧂'], [/cereal|oat|granola/, '🥣']];
const MEAL_EMO = { breakfast: '🍳', lunch: '🍱', dinner: '🍲', snack: '🍌' };
const emoMemo = new Map();
function foodEmoji(n, grp) { const key = (n || '') + '|' + (grp || ''); let v = emoMemo.get(key); if (v) return v; const a = String(n || '').toLowerCase(), b = String(grp || '').toLowerCase(); v = '🍽️'; for (const [rx, e] of EMO) if (rx.test(a)) { v = e; break; } if (v === '🍽️') for (const [rx, e] of EMO) if (rx.test(b)) { v = e; break; } if (emoMemo.size > 4000) emoMemo.clear(); emoMemo.set(key, v); return v; }
const MEALS = [['breakfast', 'Breakfast'], ['lunch', 'Lunch'], ['dinner', 'Dinner'], ['snack', 'Snacks']];
const mealByClock = () => { const h = new Date().getHours(); return h < 10 ? 'breakfast' : h < 15 ? 'lunch' : h < 17 ? 'snack' : h < 22 ? 'dinner' : 'snack'; };
/* nutrient keys, all stored per 100 g on foods and entries */
const NUT = ['k', 'p', 'f', 'c', 'fb', 'sg', 'as', 'sf', 'na', 'po', 'ch', 'ca', 'fe', 'al', 'cf'];
const NUT_INFO = {
  k: ['Calories', 'kcal', 0], p: ['Protein', 'g', 1], f: ['Fat', 'g', 1], c: ['Carbs', 'g', 1], fb: ['Fibre', 'g', 1], sg: ['Sugar', 'g', 1], as: ['Added sugar', 'g', 1],
  sf: ['Saturated fat', 'g', 1], na: ['Sodium', 'mg', 0], po: ['Potassium', 'mg', 0], ch: ['Cholesterol', 'mg', 0], ca: ['Calcium', 'mg', 0], fe: ['Iron', 'mg', 1], al: ['Alcohol', 'g', 1], cf: ['Caffeine', 'mg', 0]
};

/* ---------- body units: cm and kg are what is stored; 'us' only changes what is typed and shown ---------- */
const LB = 2.2046226;
const US = () => S.units.body === 'us';
const wUnit = () => US() ? 'lb' : 'kg';
const wVal = kg => US() ? kg * LB : kg;
const wFmt = (kg, d) => fmt(wVal(kg), d == null ? 1 : d) + ' ' + wUnit();
const ftIn = cm => { const t = Math.round(cm / 2.54); return { ft: Math.floor(t / 12), in: t % 12 }; };
const hTxt = cm => !cm ? '– ' + (US() ? 'ft' : 'cm') : US() ? ftIn(cm).ft + ' ft ' + ftIn(cm).in + ' in' : fmt(cm, 1) + ' cm';
// a typed weight back to kg; the old value is kept when the field still shows it, so converting never drifts
const readW = (el, old) => { if (!el) return old; const v = num(el.value); if (v == null) return null; return old != null && v === rnd(wVal(old), 1) ? old : US() ? rnd(v / LB, 2) : v; };
const readCm = old => {
  if (!US()) { const el = $('#pf-cm'); if (!el) return old; const v = num(el.value); return v != null && old != null && v === rnd(old, 1) ? old : v; }
  const a = $('#pf-ft'), b = $('#pf-in'); if (!a || !b) return old;
  if (!a.value.trim() && !b.value.trim()) return null;
  const ft = num(a.value) || 0, inch = num(b.value) || 0, was = old ? ftIn(old) : null;
  return was && was.ft === ft && was.in === inch ? old : rnd((ft * 12 + inch) * 2.54, 1);
};

/* ---------- storage: a small settings blob in localStorage, days and lists in IndexedDB ---------- */
const KEY = 'sakto.v1';
const def = () => ({
  v: 1, onboarded: false,
  profile: { name: '', sex: 'F', birth: '', cm: null, kg: null, activity: 1.2, country: 'PH' },
  goal: { mode: 'lose', rate: 0.5, targetKg: null, kcal: null, auto: true, macro: 'balanced', pPct: 20, cPct: 50, fPct: 30, pG: null, cG: null, fG: null, perDay: {}, mealPct: null, waterMl: 2000, netCarbs: false },
  conditions: [], limitsOwn: {},
  units: { water: 'ml', body: 'metric' },
  health: { code: '', url: '', last: 0, on: false },
  scan: { url: '', on: false },
  fast: { on: false, start: null, hours: 16 },
  backupAt: 0, seenTips: {}
});
let S = def();
const ui = { tab: 'today', day: today(), sheets: [], addMeal: null, q: '', addTab: 'all', range: 'week' };
function loadS() {
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && typeof d === 'object') { const b = def(); S = Object.assign(b, d); for (const k of ['profile', 'goal', 'units', 'health', 'scan', 'fast']) S[k] = Object.assign(def()[k], d[k] || {}); } } catch (e) { S = def(); }
}
function saveS() { try { localStorage.setItem(KEY, JSON.stringify(S)); return true; } catch (e) { toast('Could not save. Storage is full.'); return false; } }

const IDB = (() => {
  let db = null; const STORES = ['days', 'kv'];
  const open = () => new Promise((res, rej) => {
    if (db) return res(db);
    const r = indexedDB.open('sakto', 1);
    r.onupgradeneeded = () => { STORES.forEach(s => { if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s); }); };
    r.onsuccess = () => { const d = db = r.result; d.onclose = d.onversionchange = () => { d.close(); if (db === d) db = null; }; res(d); }; r.onerror = () => rej(r.error);
  });
  const run = (fn, retry) => open().then(fn).catch(e => { if (retry !== false && e && (e.name === 'InvalidStateError' || e.name === 'UnknownError')) { db = null; return run(fn, false); } throw e; });
  const tx = (store, mode, fn) => run(d => new Promise((res, rej) => { const t = d.transaction(store, mode), s = t.objectStore(store); const out = fn(s); t.oncomplete = () => res(out && out.result !== undefined ? out.result : undefined); t.onerror = t.onabort = () => rej(t.error); }));
  return {
    reset: () => { try { if (db) db.close(); } catch (e) { } db = null; },
    replace: (days, kv) => open().then(d => new Promise((res, rej) => { const t = d.transaction(['days', 'kv'], 'readwrite'), a = t.objectStore('days'), b = t.objectStore('kv'); t.oncomplete = () => res(); t.onerror = t.onabort = () => rej(t.error); a.clear(); b.clear(); for (const k in days) a.put(days[k], k); for (const k in kv) b.put(kv[k], k); })),
    get: (store, key) => tx(store, 'readonly', s => s.get(key)),
    set: (store, key, val) => tx(store, 'readwrite', s => { s.put(val, key); }),
    del: (store, key) => tx(store, 'readwrite', s => { s.delete(key); }),
    all: store => run(d => new Promise((res, rej) => { const out = {}; const t = d.transaction(store, 'readonly'); t.onabort = () => rej(t.error); const c = t.objectStore(store).openCursor(); c.onsuccess = () => { const cur = c.result; if (cur) { out[cur.key] = cur.value; cur.continue(); } else res(out); }; c.onerror = () => rej(c.error); })),
    clear: store => tx(store, 'readwrite', s => { s.clear(); })
  };
})();

/* In-memory copies, written through on every change. */
const D = {
  days: {},       // 'YYYY-MM-DD' -> { e: [entries], w: ml water, x: [exercise], note }
  mine: [],       // foods the person created or saved from a barcode
  meals: [],      // saved meals: { id, n, items: [entry-like] }
  recipes: [],    // { id, n, servings, items, g (total cooked grams) }
  recent: [],     // most recent foods logged (food snapshots), newest first
  freq: {},       // food id -> times logged
  weights: [],    // { d, kg }
  body: [],       // { d, waist, hip, ... }
  labs: [],       // { id, d, vals: { lab_id: { v, u } }, src }
  burn: {},       // 'YYYY-MM-DD' -> { a: active kcal, r: resting kcal, t: time received }
  usual: {}       // food id -> { g, label } the person's usual portion
};
const KV_KEYS = ['mine', 'meals', 'recipes', 'recent', 'freq', 'weights', 'body', 'labs', 'burn', 'usual'];
let dbFailed = false;
async function loadD() {
  for (let i = 0; i < 3; i++) {
    try {
      const days = await IDB.all('days'), kv = await IDB.all('kv');
      D.days = days; KV_KEYS.forEach(k => { if (kv[k] != null) D[k] = kv[k]; }); return;
    } catch (e) { console.warn('storage', e); IDB.reset(); await new Promise(r => setTimeout(r, 300 * (i + 1))); }
  }
  dbFailed = true;
  document.body.insertAdjacentHTML('beforeend', '<div style="position:fixed;inset:0;z-index:999;display:flex;align-items:center;justify-content:center;padding:32px;text-align:center;background:Canvas;color:CanvasText">Could not open your diary. Close Kain and open it again. Nothing was changed.</div>');
}
const saveK = k => dbFailed ? Promise.resolve() : IDB.set('kv', k, D[k]).catch(() => toast('Could not save.'));
const day = k => D.days[k] || (D.days[k] = { e: [], w: 0, x: [] });
function saveDay(k) { const d = D.days[k]; if (!d || dbFailed) return; if (!d.e.length && !d.w && !d.x.length && !d.note && !d.st) { delete D.days[k]; return IDB.del('days', k).catch(() => { }); } return IDB.set('days', k, d).catch(() => toast('Could not save.')); }

/* ---------- backup ---------- */
function backupObject() { return { app: 'sakto', v: 1, at: new Date().toISOString(), S: Object.assign({}, S, { health: Object.assign({}, S.health, { code: '', url: '' }), scan: Object.assign({}, S.scan, { url: '' }) }), D }; }
async function doBackup() {
  const name = 'kain-backup-' + today() + '.json', blob = new Blob([JSON.stringify(backupObject())], { type: 'application/json' });
  const f = new File([blob], name, { type: 'application/json' });
  try {
    if (navigator.canShare && navigator.canShare({ files: [f] })) await navigator.share({ files: [f] });
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5e3); }
    S.backupAt = Date.now(); saveS();
  } catch (e) { if (e && e.name !== 'AbortError') toast('Could not make the backup file.'); }
}
/* A backup is a file from outside: keep only the shapes the app writes, so a damaged one cannot break a screen. */
function cleanBackup(D0, S0) {
  const isO = v => !!v && typeof v === 'object' && !Array.isArray(v);
  const obj = v => isO(v) ? v : {}, list = v => Array.isArray(v) ? v.filter(isO) : [];
  const str = v => typeof v === 'string' ? v : '', n = v => typeof v === 'number' && isFinite(v) && v >= 0 ? v : null;
  const id = v => typeof v === 'string' && /^[\w-]+$/.test(v) ? v : uid();
  const isDay = k => typeof k === 'string' && /^\d{4}-\d\d-\d\d$/.test(k);
  const map = (v, fn) => { const o = {}; for (const [k, x] of Object.entries(obj(v))) { const y = fn(x, k); if (y != null) o[k] = y; } return o; };
  const per = v => { const o = {}; NUT.forEach(k => { if (n(obj(v)[k]) != null) o[k] = v[k]; }); return o; };
  const texts = (o, keys) => { keys.forEach(k => { if (o[k] != null) o[k] = str(o[k]); }); return o; }; // optional text: cleaned only when present
  const entry = e => texts(Object.assign({}, e, { id: id(e.id), fid: str(e.fid), n: str(e.n), b: str(e.b), meal: MEALS.some(m => m[0] === e.meal) ? e.meal : 'snack', g: n(e.g) || 0, q: n(e.q) || 1, lab: str(e.lab), per: per(e.per) }), ['grp', 'pu', 'gi', 'src']);
  const food = f => texts(Object.assign({}, f, { id: str(f.id), n: str(f.n), b: str(f.b), per: per(f.per), s: (Array.isArray(f.s) ? f.s : []).filter(p => Array.isArray(p) && n(p[1]) != null).map(p => [str(p[0]), p[1]]) }), ['g', 'pu', 'gi', 'src', 'loc', 'code', 'how']);
  const dated = v => list(v).filter(x => isDay(x.d)).sort((a, b) => a.d < b.d ? -1 : 1);
  const days = {};
  for (const [k, v] of Object.entries(obj(D0.days))) if (isDay(k) && isO(v)) {
    const d = days[k] = texts(Object.assign({}, v, { e: list(v.e).map(entry), w: n(v.w) || 0, x: list(v.x).map(x => ({ id: id(x.id), n: str(x.n), min: n(x.min) || 0, kcal: n(x.kcal) || 0 })) }), ['note']);
    if (d.st != null) d.st = n(d.st) || 0;
  }
  const kv = {
    mine: list(D0.mine).filter(f => str(f.id)).map(food),
    meals: list(D0.meals).map(m => ({ id: id(m.id), n: str(m.n), items: list(m.items).map(entry) })),
    recipes: list(D0.recipes).map(r => ({ id: id(r.id), n: str(r.n), servings: n(r.servings) || 1, items: list(r.items).map(entry), g: n(r.g) || null })),
    recent: list(D0.recent).filter(f => str(f.id)).map(food),
    freq: map(D0.freq, n),
    weights: dated(D0.weights).filter(w => n(w.kg)),
    body: dated(D0.body).map(b => ({ d: b.d, waist: n(b.waist), hip: n(b.hip) })),
    labs: dated(D0.labs).map(r => ({ id: id(r.id), d: r.d, src: str(r.src), vals: map(r.vals, x => isO(x) && n(x.v) != null ? Object.assign({ v: x.v, u: str(x.u) }, n(x.f) ? { f: x.f } : {}) : null) })),
    burn: map(D0.burn, (b, k) => isDay(k) && isO(b) ? { a: n(b.a) || 0, r: n(b.r) || 0, t: n(b.t) || 0 } : null),
    usual: map(D0.usual, u => isO(u) && n(u.g) ? { g: u.g, lab: str(u.lab), q: n(u.q) || 1 } : null)
  };
  // settings: take a value only when it has the same type as the default
  const like = (d, v) => { const o = {}; for (const k in d) { const x = obj(v)[k]; o[k] = d[k] === null ? n(x) : typeof d[k] === 'number' ? (n(x) != null ? x : d[k]) : isO(d[k]) ? obj(x) : Array.isArray(d[k]) ? (Array.isArray(x) ? x.filter(y => typeof y === 'string') : []) : typeof x === typeof d[k] ? x : d[k]; } return o; };
  const S1 = like(def(), S0);
  for (const k of ['profile', 'goal', 'units', 'health', 'scan', 'fast']) S1[k] = like(def()[k], obj(S0)[k]);
  if (!isDay(S1.profile.birth)) S1.profile.birth = '';
  if (!/^[A-Z]{2}$/.test(S1.profile.country)) S1.profile.country = 'PH';
  if (S1.units.body !== 'us') S1.units.body = 'metric';
  S1.goal.mealPct = isO(obj(S0.goal).mealPct) ? map(S0.goal.mealPct, n) : null;
  S1.goal.perDay = map(S1.goal.perDay, n); S1.limitsOwn = map(S1.limitsOwn, n);
  if (Array.isArray(S0.linkOk)) S1.linkOk = S0.linkOk.filter(y => typeof y === 'string');
  if (n(obj(S0.profile).trimester)) S1.profile.trimester = S0.profile.trimester;
  if (n(obj(S0.health).got) != null) S1.health.got = S0.health.got;
  return { days, kv, S: S1 };
}
async function doRestore(file) {
  try {
    const d = JSON.parse(await file.text());
    if (!d || d.app !== 'sakto' || d.v > 1 || !d.D || !d.S || typeof d.S !== 'object') throw 0;
    const n = Object.keys(d.D.days || {}).length;
    if (!confirm('Replace everything on this phone with the backup (' + n + ' days of entries)?')) return;
    if (dbFailed) return;
    const c = cleanBackup(d.D, d.S), days = c.days, kv = c.kv;
    try { await IDB.replace(days, kv); } catch (e) { toast('Could not restore. Your diary was not changed.'); return; }
    D.days = days; Object.assign(D, kv);
    const keep = { health: S.health, scan: S.scan };
    S = c.S; S.health = Object.assign(def().health, c.S.health, keep.health.code ? keep.health : {}); S.scan = Object.assign(def().scan, c.S.scan, keep.scan.url ? keep.scan : {});
    if (!Health.validCode(S.health.code)) { S.health.on = false; S.health.last = 0; }
    saveS(); if (DB.ready) { Object.keys(DB.byId).forEach(id => { if (id.startsWith('m:')) delete DB.byId[id]; }); DB.indexMine(); }
    toast('Backup restored'); render();
  } catch (e) { toast('That file is not a Kain backup'); }
}
function csvExport() {
  const rows = [['date', 'meal', 'food', 'grams', 'kcal', 'protein_g', 'carbs_g', 'fat_g', 'fibre_g', 'sugar_g', 'sat_fat_g', 'sodium_mg']];
  Object.keys(D.days).sort().forEach(k => D.days[k].e.forEach(e => { const t = entryTotals(e); rows.push([k, e.meal, e.n, rnd(e.g, 1), rnd(t.k), rnd(t.p, 1), rnd(t.c, 1), rnd(t.f, 1), rnd(t.fb, 1), rnd(t.sg, 1), rnd(t.sf, 1), rnd(t.na)]); }));
  const csv = rows.map(r => r.map(c => { if (typeof c === 'string' && /^[=+\-@\t\r]/.test(c)) c = "'" + c; return /[",\n\r]/.test(String(c)) ? '"' + String(c).replace(/"/g, '""') + '"' : c; }).join(',')).join('\n');
  const name = 'kain-diary-' + today() + '.csv', f = new File([csv], name, { type: 'text/csv' });
  if (navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f] }).catch(() => { });
  else { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = name; a.click(); }
}

/* ---------- entries ---------- */
// An entry keeps its own copy of the food's values per 100 g, so later database changes never rewrite history.
function entryTotals(e) { const o = {}, m = (e.g || 0) / 100; for (const k of NUT) o[k] = e.per && e.per[k] != null ? e.per[k] * m : 0; return o; }
function sumEntries(list) { const o = {}; NUT.forEach(k => o[k] = 0); o.known = {}; for (const e of list) { const m = (e.g || 0) / 100; for (const k of NUT) if (e.per && e.per[k] != null) { o[k] += e.per[k] * m; } } return o; }
function dayTotals(k) { const d = D.days[k]; return sumEntries(d ? d.e : []); }
function makeEntry(food, grams, label, qty, meal) {
  const per = {}; NUT.forEach(k => { if (food.per[k] != null) per[k] = food.per[k]; });
  return { id: uid(), fid: food.id, n: food.n, grp: food.g || '', b: food.b || '', meal, g: grams, lab: label || '', q: qty || 1, per, pu: food.pu || null, gi: food.gi || null, src: food.src || '', est: !!food.est, t: Date.now() };
}
function logEntry(k, entry, food) {
  day(k).e.push(entry); saveDay(k);
  if (food && food.id) {
    D.recent = [slimFood(food)].concat(D.recent.filter(f => f.id !== food.id)).slice(0, 80); saveK('recent');
    D.freq[food.id] = (D.freq[food.id] || 0) + 1; saveK('freq');
    D.usual[food.id] = { g: entry.g, lab: entry.lab, q: entry.q }; saveK('usual');
  }
}
const slimFood = f => ({ id: f.id, n: f.n, b: f.b || '', g: f.g || '', per: f.per, s: f.s || [], pu: f.pu || null, gi: f.gi || null, src: f.src || '', est: !!f.est, loc: f.loc || '' });
function removeEntry(k, id) { const d = D.days[k]; if (!d) return; d.e = d.e.filter(e => e.id !== id); saveDay(k); }
function streak() { let n = 0, k = today(); if (!(D.days[k] && D.days[k].e.length)) k = addDays(k, -1); while (D.days[k] && D.days[k].e.length) { n++; k = addDays(k, -1); } return n; }

/* ---------- toast, sheets ---------- */
let toastT = 0;
function toast(msg) { const t = $('#toast'); if (!t) return; t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2400); }
const I = {
  x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
  today: '<svg viewBox="0 0 24 24"><path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z"/></svg>',
  chart: '<svg viewBox="0 0 24 24"><path d="M5 20V10M12 20V4M19 20v-7"/></svg>',
  leaf: '<svg viewBox="0 0 24 24"><path d="M5 19c0-9 6-14 15-14 0 9-5 15-14 15M5 19l7-7"/></svg>',
  me: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.500 2 8 6"/></svg>',
  barcode: '<svg viewBox="0 0 24 24"><path d="M4 6v12M8 6v12M11 6v12M15 6v12M18 6v12M20 6v12"/></svg>',
  camera: '<svg viewBox="0 0 24 24"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  bolt: '<svg viewBox="0 0 24 24"><path d="M13 3L5 14h6l-1 7 8-11h-6z"/></svg>',
  pen: '<svg viewBox="0 0 24 24"><path d="M4 20l4-1 11-11-3-3L5 16z"/></svg>',
  drop: '<svg viewBox="0 0 24 24"><path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z"/></svg>',
  scale: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M9 9a4 4 0 0 1 6 0M12 9v2"/></svg>',
  run: '<svg viewBox="0 0 24 24"><circle cx="14" cy="5" r="2"/><path d="M6 13l3-4 4 1 2 4 3 1M9 21l2-5 3 2v3M5 17l3 1"/></svg>',
  flask: '<svg viewBox="0 0 24 24"><path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3M7.500 15h9"/></svg>',
  heart: '<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.500-7-10a4 4 0 0 1 7-2.500A4 4 0 0 1 19 10c0 5.500-7 10-7 10z"/></svg>',
  copy: '<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>',
  cal: '<svg viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/></svg>',
  chev: '<svg viewBox="0 0 24 24" style="width:18px;height:18px;stroke:var(--ink3);fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round"><path d="M9 6l6 6-6 6"/></svg>',
  flame: '<svg viewBox="0 0 24 24"><path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z"/></svg>',
  clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/></svg>',
  book: '<svg viewBox="0 0 24 24"><path d="M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h10"/></svg>'
};
/* A sheet is { id, title, body: () => html, foot?: () => html, full?: bool, onClose? }. */
function openSheet(sh) { ui.sheets.push(sh); renderSheets(); }
function closeSheet(all) { const s = ui.sheets.pop(); if (s && s.onClose) s.onClose(); if (all) { while (ui.sheets.length) { const x = ui.sheets.pop(); if (x.onClose) x.onClose(); } } renderSheets(); render(); }
function topSheet() { return ui.sheets[ui.sheets.length - 1]; }
function renderSheets(keep) {
  const host = $('#sheets'), s = topSheet();
  if (!s) { host.innerHTML = ''; return; }
  const old = $('.sheet-body', host), st = keep && old ? old.scrollTop : 0;
  const act = document.activeElement, actId = act && act.id, sel = act && act.selectionStart;
  host.innerHTML = `<div class="veil" data-act="veil"><div class="sheet${s.full ? ' full' : ''}" data-sheet="${esc(s.id)}"><div class="grab"></div>
    <div class="sheet-head"><button class="icon-btn plain" data-act="sheet-close" aria-label="Close">${ui.sheets.length > 1 ? I.back : I.x}</button><div class="h2 ell">${esc(typeof s.title === 'function' ? s.title() : s.title || '')}</div>${s.action ? s.action() : '<span style="width:40px"></span>'}</div>
    <div class="sheet-body">${s.body()}</div>${s.foot ? `<div class="sheet-foot">${s.foot()}</div>` : ''}</div></div>`;
  fitSheet();
  if (st) $('.sheet-body', host).scrollTop = st;
  if (keep && actId) { const el = document.getElementById(actId); if (el) { el.focus(); try { if (sel != null) el.setSelectionRange(sel, sel); } catch (e) { } } }
  if (!keep && s.focus) { const el = $(s.focus, host); if (el) setTimeout(() => el.focus(), 60); }
}
// keep the open sheet above the iPhone keyboard
const fitSheet = () => { const v = $('.veil'), vv = window.visualViewport; if (!v || !vv) return; const up = innerHeight - vv.height > 120; v.style.height = up ? vv.height + 'px' : ''; v.style.top = up ? vv.offsetTop + 'px' : ''; v.style.bottom = up ? 'auto' : ''; };
if (window.visualViewport) { visualViewport.addEventListener('resize', fitSheet); visualViewport.addEventListener('scroll', fitSheet); }
const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const STANDALONE = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
function loadScript(src) { return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('load ' + src)); document.head.appendChild(s); }); }
const abs = p => new URL(p, location.href).href;
