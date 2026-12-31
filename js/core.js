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
/* Icon set. One line weight, one colour: these replace emoji so every small picture matches the app. */
const GLY = {
  bowl: '<path d="M4 11h16a8 8 0 0 1-16 0z"/><path d="M9.500 7.500c0-1.200 1-1.300 1-2.500M14 7.500c0-1.200 1-1.300 1-2.500"/>',
  noodle: '<path d="M4 12h16a8 8 0 0 1-16 0z"/><path d="M8.500 12V8M11.500 12V7M14.500 12V8M6 5l13 2.500"/>',
  egg: '<path d="M12 3.500c3.300 0 6 4.800 6 9a6 6 0 0 1-12 0c0-4.200 2.700-9 6-9z"/>',
  poultry: '<circle cx="14.500" cy="9.500" r="5.500"/><path d="M10.600 13.400L6.500 17.500M4.200 17.200l2.300.3.3 2.300"/>',
  meat: '<path d="M4.500 13.500c0-5 4-8.500 8.500-8.500s6.500 2.500 6.500 6-3.500 8-9 8-6-2.500-6-5.500z"/><circle cx="13" cy="11" r="2"/>',
  fish: '<path d="M7 12c2-3.500 5-5 8-5 2.500 0 4.500 2 6 5-1.500 3-3.500 5-6 5-3 0-6-1.500-8-5z"/><path d="M7 12L3 8.500v7zM17 11h.01"/>',
  shell: '<path d="M12 19.500c-5 0-8-4-8-8 0-3.500 3.500-6.500 8-6.500s8 3 8 6.500c0 4-3 8-8 8z"/><path d="M12 19.500V5M12 19.500L6.500 7.300M12 19.500l5.500-12.200"/>',
  bread: '<path d="M5 10.500A3.200 3.200 0 0 1 8 6h8a3.200 3.200 0 0 1 3 4.500V18a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1z"/><path d="M9 10.500h6"/>',
  pizza: '<path d="M12 3.500l8 15.500a18 18 0 0 1-16 0z"/><path d="M10.500 12h.01M13.500 15.500h.01M10 17h.01"/>',
  dumpling: '<path d="M3 15a9 9 0 0 1 18 0c0 1.500-1 3-3 3H6c-2 0-3-1.500-3-3z"/><path d="M8 9.500l.9 2M12 8.300v2.200M16 9.500l-.9 2"/>',
  pot: '<path d="M5 10.500h14V16a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3zM3 10.500h18"/><path d="M9.500 7.500c0-1.200 1-1.300 1-2.500M14 7.500c0-1.200 1-1.300 1-2.500"/>',
  fruit: '<path d="M12 7.500c-2-2-7-1-7 4 0 4 3 8.500 5 8.500 1 0 1.400-.6 2-.6s1 .6 2 .6c2 0 5-4.500 5-8.500 0-5-5-6-7-4z"/><path d="M12 7.500c0-2 1-3.500 3-4"/>',
  banana: '<path d="M4.500 6.500c.5 7 6 12 15 11.500-5.500 3.500-14.500-1-15-11.500z"/><path d="M4.500 6.500l.8-2"/>',
  citrus: '<circle cx="12" cy="12" r="8"/><path d="M12 4v16M5.100 8l13.800 8M18.900 8L5.100 16"/>',
  carrot: '<path d="M4.500 19.500L10 9.500a3.300 3.300 0 1 1 4.500 4.500z"/><path d="M14.800 9.200L16 5M14.800 9.200L19 8M14.800 9.200l3.700-3.700M8.800 14.200l1.400 1.400M10.800 11.200l1.400 1.400"/>',
  leaf: '<path d="M5 19c0-9 6-14 15-14 0 9-5 15-14 15M5 19l7-7"/>',
  cup: '<path d="M7 8h10l-1.100 11a1 1 0 0 1-1 1H9.100a1 1 0 0 1-1-1zM5.500 8h13M13 8l1.500-4.500"/><path d="M10.500 16.500h.01M13.500 16.500h.01M12 14h.01"/>',
  soda: '<path d="M7 8h10l-1.100 11a1 1 0 0 1-1 1H9.100a1 1 0 0 1-1-1zM5.500 8h13M13 8l1.500-4.500M7.500 12.500h9"/>',
  mug: '<path d="M5 9.500h11V15a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4zM16 11.500h1.300a2.400 2.400 0 0 1 0 4.800H16"/><path d="M8.500 6c0-1.200 1-1.300 1-2.500M12.500 6c0-1.200 1-1.300 1-2.500"/>',
  glass: '<path d="M7 4h10c0 5-2 8.500-5 8.500S7 9 7 4zM12 12.500V19M8.500 19.500h7M7.500 8h9"/>',
  milk: '<path d="M9.500 3h5v3l2 3v10a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1V9l2-3zM7.500 13h9"/>',
  sweet: '<path d="M6 12h12l-1.500 7.500h-9zM6 12a6 6 0 0 1 12 0"/><path d="M12 6V4.500M12 4.500h.01"/>',
  snack: '<path d="M7 8.500l1 11.500h8l1-11.500zM5.500 8.500h13M9 8.500V6M12 8.500V4.500M15 8.500V6"/>',
  butter: '<path d="M4 11l4-3.500h12V14l-4 3.500H4zM4 11h12v6.500M16 11l4-3.500"/>',
  sugar: '<path d="M12 3.500l7.500 4.300v8.400L12 20.500l-7.500-4.300V7.800zM12 12l7.500-4.200M12 12v8.500M12 12L4.500 7.800"/>',
  salt: '<path d="M8 9.500h8l1 9.500a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1zM8 9.500a4 4 0 0 1 8 0"/><path d="M10.500 7h.01M13.500 7h.01M12 5.200h.01"/>',
  plate: '<path d="M7 3.500V10a2 2 0 0 0 4 0V3.500M9 3.500V20.500M17 3.500c-2 2-3 4.500-3 8h3zM17 11.500v9"/>',
  wheat: '<path d="M12 21V9M12 9c-1-2-1-4 0-6 1 2 1 4 0 6zM12 13c-2.200-.6-3.500-2.200-3.500-4.500 2.200.6 3.500 2.200 3.500 4.500zM12 13c2.200-.6 3.500-2.200 3.500-4.500-2.200.6-3.500 2.200-3.500 4.500zM12 17.500c-2.200-.6-3.500-2.200-3.500-4.500 2.200.6 3.500 2.200 3.500 4.500zM12 17.500c2.200-.6 3.500-2.200 3.500-4.500-2.200.6-3.500 2.200-3.500 4.500z"/>',
  protein: '<path d="M6.500 12h11M6.500 7.500v9M17.500 7.500v9M3.500 10v4M20.500 10v4"/>',
  heart: '<path d="M12 20s-7.500-4.600-7.500-10.200A4.200 4.200 0 0 1 12 7.500a4.200 4.200 0 0 1 7.500 2.300C19.500 15.400 12 20 12 20z"/>',
  drop: '<path d="M12 3.500c3 4 6 7 6 10.500a6 6 0 0 1-12 0c0-3.500 3-6.500 6-10.500z"/>',
  K: '<circle cx="12" cy="12" r="8.500"/><text x="12" y="15.800" text-anchor="middle">K</text>',
  Fe: '<circle cx="12" cy="12" r="8.500"/><text x="12" y="15.600" text-anchor="middle">Fe</text>',
  Ca: '<circle cx="12" cy="12" r="8.500"/><text x="12" y="15.600" text-anchor="middle">Ca</text>',
  sunrise: '<path d="M3.500 18h17M7 18a5 5 0 0 1 10 0M12 7.500V10M5.800 10.800l1.700 1.700M18.200 10.800l-1.700 1.700"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3.500v2M12 18.500v2M3.500 12h2M18.500 12h2M6 6l1.400 1.400M16.600 16.600L18 18M18 6l-1.400 1.400M7.400 16.600L6 18"/>',
  moon: '<path d="M19.500 14.500A8 8 0 1 1 9.500 4.500a6.500 6.500 0 0 0 10 10z"/>',
  target: '<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="4.500"/><path d="M12 12h.01"/>',
  pie: '<circle cx="12" cy="12" r="8.500"/><path d="M12 3.500V12l6.200 5.800"/>',
  rows: '<path d="M5 6.500h14M5 12h14M5 17.500h9"/>',
  gauge: '<path d="M4 16.500a8 8 0 0 1 16 0M12 16.500l4-5.500M12 16.500h.01"/>',
  ruler: '<path d="M4 15L15 4l5 5L9 20zM7.500 11.500l2 2M10.500 8.500l2 2M13.500 5.500l2 2"/>',
  scale: '<rect x="4" y="4" width="16" height="16" rx="4.500"/><path d="M8 10a5.500 5.500 0 0 1 8 0M12 10l1.500-2.500"/>',
  watch: '<rect x="7" y="6.500" width="10" height="11" rx="3"/><path d="M9.300 6.500l.5-3h4.400l.5 3M9.300 17.500l.5 3h4.400l.5-3M12 10v2.200l1.500 1"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.500"/>',
  timer: '<circle cx="12" cy="13.500" r="7"/><path d="M12 13.500V9.500M10 3.500h4"/>',
  save: '<path d="M12 4v10.500M8 10.500l4 4 4-4M5 19.500h14"/>',
  open: '<path d="M12 15V4.500M8 8.500l4-4 4 4M5 19.500h14"/>',
  file: '<path d="M7 3.500h7l4 4V20a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4.500a1 1 0 0 1 1-1zM14 3.500v4h4M9 13h6M9 17h4"/>',
  flask: '<path d="M9 3.500h6M10 3.500v6l-5 8.500a2 2 0 0 0 1.800 3h10.400a2 2 0 0 0 1.800-3L14 9.500v-6M7.800 15h8.400"/>',
  inbox: '<path d="M4 13l3-8h10l3 8v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM4 13h5a3 3 0 0 0 6 0h5"/>'
};
const gi = name => `<svg class="gi" viewBox="0 0 24 24" aria-hidden="true">${GLY[name] || GLY.plate}</svg>`;
const EMO = [[/rice|kanin|sinangag|lugaw|congee|arroz|goto|champorado|biryani|risotto|bibimbap|silog/, 'bowl'], [/noodle|pancit|ramen|pasta|spaghetti|mami|lomi|palabok|sotanghon|bihon|udon|pho|pad thai|mac/, 'noodle'], [/egg|itlog|balut|omelet|torta/, 'egg'], [/chicken|manok|turkey|poultry|duck|pitso/, 'poultry'], [/pork|baboy|bacon|ham|lechon|liempo|sisig|tocino|longgan|sausage|hotdog|luncheon/, 'meat'], [/beef|baka|steak|tapa|bulalo|kare|burger|lamb|goat|kambing|corned/, 'meat'], [/shrimp|hipon|prawn|crab|alimango|lobster/, 'shell'], [/squid|pusit|octopus|shell|tahong|clam|oyster|mussel/, 'shell'], [/fish|isda|bangus|tilapia|galunggong|tuna|salmon|sardin|tuyo|daing|tinapa|dilis|mackerel|seafood/, 'fish'], [/pandesal|bread|tinapay|toast|bun|bagel|monay|ensaymada|croissant|loaf/, 'bread'], [/pizza/, 'pizza'], [/sandwich|shawarma|wrap|taco|burrito/, 'bread'], [/lumpia|siomai|dumpling|gyoza|siopao|empanada|spring roll/, 'dumpling'], [/soup|sinigang|tinola|nilaga|sabaw|stew|broth|curry|adobo|kaldereta|menudo|afritada|mechado|ulam|ginisa|ginataan|paksiw|dinuguan|laing|pinakbet|chopsuey/, 'pot'], [/banana|saging|saba|turon/, 'banana'], [/mango|mangga/, 'fruit'], [/apple/, 'fruit'], [/orange|calamansi|dalandan|citrus|lemon|pomelo/, 'citrus'], [/pineapple|pinya/, 'fruit'], [/watermelon|pakwan|melon/, 'fruit'], [/grape|ubas/, 'fruit'], [/coconut|buko|niyog|gata/, 'fruit'], [/avocado/, 'fruit'], [/papaya|fruit|berr|guava|bayabas|lanzones|rambutan|durian|langka/, 'fruit'], [/kamote|potato|patatas|fries|cassava|gabi|ube/, 'carrot'], [/corn|mais/, 'carrot'], [/tomato|kamatis/, 'carrot'], [/carrot/, 'carrot'], [/eggplant|talong/, 'carrot'], [/sprout|togue|toge|kangkong|malunggay|pechay|spinach|lettuce|cabbage|repolyo|salad|sitaw|okra|ampalaya|sayote|kalabasa|squash|broccoli|vegetable|gulay|greens|bean|monggo|lentil|tofu|tokwa/, 'leaf'], [/milk tea|boba|shake|smoothie|frappe/, 'cup'], [/coffee|kape|espresso|latte/, 'mug'], [/tea\b|tsaa/, 'mug'], [/beer|wine|alcohol|gin|rum|whisk|vodka|tuba|soju|cocktail/, 'glass'], [/soda|cola|soft drink|juice|drink|gulaman|water|tubig|beverage/, 'soda'], [/milk|gatas|yogurt|yakult/, 'milk'], [/cheese|keso/, 'milk'], [/ice cream|sorbetes|halo/, 'sweet'], [/cake|bibingka|puto|kutsinta|biko|suman|kakanin|leche flan|flan|maja|cassava cake|pastry|donut|muffin|brownie|pie/, 'sweet'], [/cookie|biscuit|cracker|polvoron/, 'sweet'], [/chocolate|candy|sweet|yema|pastillas/, 'sweet'], [/peanut|mani|nut|almond|cashew|kasoy|seed/, 'snack'], [/chip|chicharon|snack|popcorn|kropek/, 'snack'], [/oil|butter|margarine|mayo/, 'butter'], [/sugar|honey|syrup|jam/, 'sugar'], [/sauce|toyo|patis|suka|vinegar|ketchup|bagoong|salt|spice|sawsawan|gravy/, 'salt'], [/cereal|oat|granola/, 'bowl']];
const MEAL_EMO = { breakfast: gi('sunrise'), lunch: gi('sun'), dinner: gi('moon'), snack: gi('fruit') };
const emoMemo = new Map();
function foodEmoji(n, grp) { const key = (n || '') + '|' + (grp || ''); let v = emoMemo.get(key); if (v) return v; const a = String(n || '').toLowerCase(), b = String(grp || '').toLowerCase(); v = 'plate'; for (const [rx, e] of EMO) if (rx.test(a)) { v = e; break; } if (v === 'plate') for (const [rx, e] of EMO) if (rx.test(b)) { v = e; break; } if (emoMemo.size > 4000) emoMemo.clear(); v = gi(v); emoMemo.set(key, v); return v; }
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
  const rows = [['date', 'meal', 'food', 'grams', 'kcal', 'protein_g', 'carbs_g', 'fat_g', 'fibre_g', 'sugar_g', 'sat_fat_g', 'sodium_mg', 'servings']];
  Object.keys(D.days).sort().forEach(k => D.days[k].e.forEach(e => { const t = entryTotals(e); rows.push([k, e.meal, e.n, e.unit ? '' : rnd(e.g, 1), rnd(t.k), rnd(t.p, 1), rnd(t.c, 1), rnd(t.f, 1), rnd(t.fb, 1), rnd(t.sg, 1), rnd(t.sf, 1), rnd(t.na), e.unit ? rnd(e.g / 100, 2) : '']); }));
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
  return { id: uid(), fid: food.id, n: food.n, grp: food.g || '', b: food.b || '', meal, g: grams, lab: label || '', q: qty || 1, per, pu: food.pu || null, gi: food.gi || null, src: food.src || '', est: !!food.est, unit: food.unit ? (typeof food.unit === 'string' ? food.unit : (food.s && food.s[0] && food.s[0][0]) || '1 serving') : undefined, t: Date.now() };
}
function logEntry(k, entry, food) {
  day(k).e.push(entry); saveDay(k);
  if (food && food.id) {
    D.recent = [slimFood(food)].concat(D.recent.filter(f => f.id !== food.id)).slice(0, 80); saveK('recent');
    D.freq[food.id] = (D.freq[food.id] || 0) + 1; saveK('freq');
    D.usual[food.id] = { g: entry.g, lab: entry.lab, q: entry.q }; saveK('usual');
  }
}
const slimFood = f => ({ id: f.id, n: f.n, b: f.b || '', g: f.g || '', per: f.per, s: f.s || [], pu: f.pu || null, gi: f.gi || null, src: f.src || '', est: !!f.est, loc: f.loc || '', unit: f.unit || undefined });
function removeEntry(k, id) { const d = D.days[k]; if (!d) return; d.e = d.e.filter(e => e.id !== id); saveDay(k); }
function streak() { let n = 0, k = today(); if (!(D.days[k] && D.days[k].e.length)) k = addDays(k, -1); while (D.days[k] && D.days[k].e.length) { n++; k = addDays(k, -1); } return n; }

/* ---------- toast, sheets ---------- */
let toastT = 0;
function toastUndo(msg, undo) { const t = $('#toast'); if (!t) return; t.textContent = ''; const s = document.createElement('span'); s.textContent = msg; const b = document.createElement('button'); b.className = 'toast-undo'; b.textContent = 'Undo'; b.onclick = () => { t.classList.remove('on'); undo(); }; t.append(s, b); t.classList.add('on', 'act'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on', 'act'), 5000); }
function toast(msg) { const tt = $('#toast'); if (tt) tt.classList.remove('act'); const t = $('#toast'); if (!t) return; t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2400); }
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
  host.innerHTML = `<div class="veil${keep && old ? ' still' : ''}" data-act="veil"><div class="sheet${s.full ? ' full' : ''}" data-sheet="${esc(s.id)}"><div class="grab"></div>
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
