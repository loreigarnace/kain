'use strict';
/* Guidance: daily limits and food flags from the person's conditions and latest lab values.
   Rules are data (data/guide.json), each with its published source. A guide, never a diagnosis:
   a limit the person (or their doctor) sets in Me > My limits always wins. */
const Guide = {};
Guide.cond = id => ((DB.guide || {}).conditions || []).find(c => c.id === id);
Guide.active = function () {
  const ids = new Set(['general'].concat(S.conditions || []));
  // one lab result is not a diagnosis: a condition suggested by a result switches on only after the person agrees
  Guide.labLinks().forEach(l => { if (l.condition && (!l.confirm || (S.linkOk || []).includes(l.condition))) ids.add(l.condition); });
  return [...ids].map(Guide.cond).filter(Boolean);
};
/* latest value of every lab, in its standard unit */
Guide.labInfo = id => ((DB.guide || {}).labs || []).find(l => l.id === id);
Guide.latestLabs = function () {
  const out = {}; D.labs.slice().sort((a, b) => a.d < b.d ? -1 : 1).forEach(r => Object.keys(r.vals || {}).forEach(id => { out[id] = Object.assign({ d: r.d }, r.vals[id]); }));
  if (out.fbs && out.insulin && out.fbs.d === out.insulin.d && Guide.labInfo('homa_ir')) { const g = Guide.toStd('fbs', out.fbs), i = Guide.toStd('insulin', out.insulin); if (g != null && i != null && (!out.homa_ir || out.homa_ir.d < out.fbs.d)) out.homa_ir = { v: rnd(g * i / 405, 2), u: '', d: out.fbs.d, calc: true }; }
  return out;
};
Guide.toStd = function (id, val) { const L = Guide.labInfo(id); if (!L || !val || val.v == null) return null; if (val.f) return val.v * val.f; const nu = s => String(s || '').toLowerCase().replace(/[\s.]/g, '').replace('µ', 'u').replace('μ', 'u'); const u = (L.units || []).find(x => nu(x.u) === nu(val.u)); return +(val.v * (u ? u.to_std : 1) + (u && u.offset ? u.offset : 0)).toFixed(6); };
/* Reading of one value: { label, v (standard unit), std, urgent?, note? }. Ranges: min inclusive, max exclusive.
   No label is given when the usual ranges do not apply to the person (for example blood sugar in pregnancy). */
Guide.labStatus = function (id, val) {
  const L = Guide.labInfo(id), v = Guide.toStd(id, val); if (!L || v == null) return null;
  const sex = S.profile.sex, preg = (S.conditions || []).includes('pregnancy'), out = { label: null, v, std: L.std, note: L.note || '' };
  const sd = L.see_doctor_now; if (sd) { const below = preg && sd.pregnancy_below != null ? sd.pregnancy_below : sd.below; if ((below != null && v < below) || (sd.above != null && v >= sd.above)) out.urgent = sd.say; }
  if (preg && ((id === 'bp_systolic' && v >= 140) || (id === 'bp_diastolic' && v >= 90))) out.urgent = 'In pregnancy, 140/90 or more needs a call to your OB the same day.';
  if (id === 'egfr' && v <= 15) out.urgent = 'Very low kidney function. See a kidney doctor right away.';
  if ((L.not_for || []).some(c => (S.conditions || []).includes(c))) { out.skipped = true; return out; }
  let rs = L.ranges || [];
  if (preg && L.ranges_pregnancy) { const tri = L.ranges_pregnancy.filter(r => r.trimester === (S.profile.trimester || 1)); rs = tri.length ? tri : L.ranges_pregnancy; }
  rs = rs.filter(r => !r.sex || r.sex === 'any' || r.sex === sex);
  const hit = rs.find(r => (r.min == null || v >= r.min) && (r.max == null || v < r.max));
  if (hit) out.label = hit.label; if (preg && id === 'hemoglobin' && v >= 10.5 && v < 11) out.note = 'In the second trimester 10.5 or more counts as normal. ' + out.note; return out;
};
Guide.labLinks = function () {
  const out = [], latest = Guide.latestLabs();
  Object.keys(latest).forEach(id => { const L = Guide.labInfo(id), st = Guide.labStatus(id, latest[id]); if (!L || !st || !st.label) return; (L.links || []).forEach(l => { if (l.when === st.label || (Array.isArray(l.when) && l.when.includes(st.label))) out.push({ lab: id, name: L.name, label: st.label, condition: l.condition, confirm: !!l.confirm, note: l.note, disable_limits: l.disable_limits, v: latest[id].v, u: latest[id].u }); }); });
  return out;
};
const LVL_COLOR = { normal: 'good', optimal: 'good', desirable: 'good', borderline: 'warn', 'borderline high': 'warn', prediabetes: 'warn', elevated: 'warn', 'near optimal': 'warn', insufficient: 'warn', low: 'warn', high: 'bad', 'very high': 'bad', diabetes: 'bad', deficient: 'bad', 'very low': 'bad' };
Guide.color = label => LVL_COLOR[String(label || '').toLowerCase()] || 'mute';

/* Daily limits. Each: { key, name, unit, max?, min?, why, from } on the day's totals. The strictest rule wins. */
const LIMIT_DEFS = {
  added_sugar_g: ['as', 'Added sugar', 'g', 'max'], sugar_g: ['sg', 'Sugar', 'g', 'max'], fiber_g: ['fb', 'Fibre', 'g', 'min'], sat_fat_g: ['sf', 'Saturated fat', 'g', 'max'], sodium_mg: ['na', 'Sodium', 'mg', 'max'],
  cholesterol_mg: ['ch', 'Cholesterol', 'mg', 'max'], potassium_mg: ['po', 'Potassium', 'mg', 'min'], caffeine_mg: ['cf', 'Caffeine', 'mg', 'max'], alcohol_g: ['al', 'Alcohol', 'g', 'max'], protein_g: ['p', 'Protein', 'g', 'min'], carbs_g: ['c', 'Carbs', 'g', 'max'], iron_mg: ['fe', 'Iron', 'mg', 'min'], calcium_mg: ['ca', 'Calcium', 'mg', 'min']
};
Guide.limits = function (k) {
  const kcal = Calc.target(k).kcal, kg = Calc.kg() || 60, out = {};
  const put = (id, val, why, from, src) => { const d = LIMIT_DEFS[id]; if (!d || val == null || !isFinite(val)) return; const cur = out[id]; const stricter = !cur || (d[3] === 'max' ? val < cur.val : val > cur.val); if (stricter) out[id] = { id, key: d[0], name: d[1], unit: d[2], kind: d[3], val: rnd(val, d[2] === 'mg' ? 0 : 0), why: why || '', from: from || '', src: src || '' }; };
  const sex = S.profile.sex === 'M' ? 'm' : 'f', activeIds = Guide.active().map(c => c.id);
  for (const c of Guide.active()) {
    const L = c.limits || {};
    for (const key of Object.keys(L)) {
      const r = L[key] || {}; let id = key, val = null;
      if (r.doctor_only) continue;                                   // shown as a caution in the Guide, never as a number
      if ((r.off_if || []).some(x => activeIds.includes(x))) continue;
      const mx = r['max_' + sex] != null ? r['max_' + sex] : r.max; let mn = r['min_' + sex] != null ? r['min_' + sex] : r.min;
      if (key === 'iron_mg' && sex === 'f') mn = activeIds.includes('pregnancy') ? (r.min_pregnant != null ? r.min_pregnant : mn) : activeIds.includes('breastfeeding') ? (r.min_lactating != null ? r.min_lactating : mn) : Calc.age() >= 51 && r.min_f_51 != null ? r.min_f_51 : mn;
      if (key === 'sat_fat_pct') { id = 'sat_fat_g'; const pc = mx != null ? mx : r.pct_kcal; val = pc != null ? kcal * pc / 100 / 9 : null; }
      else if (key === 'carb_pct') { id = 'carbs_g'; val = mx != null && mx < 60 ? kcal * mx / 100 / 4 : null; }
      else if (key === 'protein_g_per_kg') { id = 'protein_g'; val = mn != null ? mn * kg : null; }
      else if (key === 'alcohol') { id = 'alcohol_g'; const dr = r['max_drinks_' + sex] != null ? r['max_drinks_' + sex] : r.max_drinks_f; val = dr != null ? dr * 14 : null; }
      else if (!LIMIT_DEFS[key]) continue;
      else if (LIMIT_DEFS[key][3] === 'max') { const a = r.pct_kcal != null ? kcal * r.pct_kcal / 100 / (key.indexOf('fat') >= 0 ? 9 : 4) : null; val = a != null && mx != null ? Math.min(a, mx) : a != null ? a : mx; }
      else val = mn;
      put(id, val, r.why, c.id === 'general' ? 'Healthy eating' : c.name, r.src);
    }
  }
  if (!out.fiber_g) put('fiber_g', 25, 'Keeps you full and steadies blood sugar.', 'General');
  if (!out.sodium_mg) put('sodium_mg', 2000, 'WHO and Philippine guidance.', 'General');
  if (!out.added_sugar_g) put('added_sugar_g', kcal * 0.10 / 4, 'Under 10% of your calories.', 'General');
  if (!out.sat_fat_g) put('sat_fat_g', kcal * 0.10 / 9, 'Under 10% of your calories.', 'General');
  Guide.labLinks().forEach(l => (l.disable_limits || []).forEach(id => delete out[id]));
  // the person's own numbers win over everything
  Object.keys(S.limitsOwn || {}).forEach(id => { const d = LIMIT_DEFS[id], v = S.limitsOwn[id]; if (d && v > 0) out[id] = { id, key: d[0], name: d[1], unit: d[2], kind: d[3], val: v, why: 'Set by you.', from: 'You', own: true }; });
  return out;
};
/* Added sugar is rarely on labels. Where a food has no added-sugar value we estimate: sweets, sweet drinks and
   desserts count their sugar as added; plain fruit, milk and vegetables count none. */
const SWEET_RX = /(candy|cake|cookie|pastr|donut|doughnut|ice cream|sorbet|soda|soft drink|cola|syrup|jam|jelly|chocolate|sweetened|dessert|pudding|pie|brownie|frosting|milk tea|frappe|juice drink|energy drink|sports drink|kakanin|halo|leche flan|turon|banana cue|biko|suman|bibingka|puto|yema|pastillas|polvoron|ensaymada|sugar|honey|condensed|iced tea|3 in 1|3-in-1|ketchup|sweet)/;
const NATURAL_RX = /(fruit|vegetable|milk|yogurt, plain|^banana|^mango|^apple|^orange|^papaya|^pineapple|^watermelon|raw$)/;
const NOT_SUGAR_RX = /\b(unsweetened|no sugar added|no added sugar|without added sugars?|sugar free|sweet potato(es)?|sweetpotato|sweet corn|corn sweet|sweet (red |green |yellow )?peppers?|peppers? sweet|sweet cherries|cherries sweet|sugar snap|sugar apples?|honeydew|honeycrisp)\b/g;
const MORE_SWEET_RX = /\bfruit drinks?\b|\bfruit flavored drink|\bpunch\b|\bnectar\b|\blemonade\b|\blimeade\b|\bfrosted\b|\bcereal bars?\b|\bgranola bars?\b|\byogurt (vanilla|fruit)\b|\b(vanilla|fruit) yogurt\b/;
Guide.addedSugar = function (e) { if (e.per && e.per.as != null) return e.per.as; const sg = e.per && e.per.sg; if (!sg) return 0; const t = normTxt(e.n + ' ' + (typeof e.g === 'string' ? e.g : e.grp || '')).replace(NOT_SUGAR_RX, ' '); if (SWEET_RX.test(t) || MORE_SWEET_RX.test(t)) return NATURAL_RX.test(t) && !/sweetened|syrup|juice drink|fruit drink|flavored drink|punch|\bnectar\b|lemonade|limeade|frosted|yogurt (vanilla|fruit)/.test(t) ? sg * 0.5 : sg; return 0; };
Guide.dayNutrients = function (k) { const d = D.days[k], list = d ? d.e : []; const t = sumEntries(list); t.as = list.reduce((s, e) => s + Guide.addedSugar(e) * (e.g || 0) / 100, 0); return t; };
Guide.status = function (k) {
  const lim = Guide.limits(k), t = Guide.dayNutrients(k);
  return Object.values(lim).map(l => { const have = t[l.key] || 0, pct = l.val > 0 ? have / l.val : have > 0 ? (l.kind === 'max' ? 2 : 1) : 0; return Object.assign({ have, pct, left: l.val - have, state: l.kind === 'max' ? (pct > 1 ? 'over' : pct > 0.8 ? 'near' : 'ok') : (pct >= 1 ? 'met' : pct >= 0.6 ? 'ok' : 'low') }, l); });
};
/* What logging `grams` of this food would do to today's limits. Returns the ones worth mentioning. */
Guide.impact = function (food, grams, k) {
  const lim = Guide.limits(k), t = Guide.dayNutrients(k), out = [];
  const fake = { n: food.n, g: food.g, per: food.per };
  Object.values(lim).forEach(l => { if (l.kind !== 'max') return; const per = l.key === 'as' ? Guide.addedSugar(fake) : (food.per[l.key] || 0); const add = per * grams / 100; if (add <= 0) return; const before = t[l.key] || 0, after = before + add, share = add / l.val; if (after > l.val) out.push(Object.assign({ add, after, over: after - l.val, share, level: 'over', room: Math.max(0, l.val - before), maxGrams: per > 0 ? Math.max(0, (l.val - before) / per * 100) : null }, l)); else if (share >= 0.2) out.push(Object.assign({ add, after, share, level: 'big', room: l.val - after }, l)); });
  return out.sort((a, b) => (b.level === 'over') - (a.level === 'over') || b.share - a.share);
};

/* Food flags. A rule's "when" is a small expression over the food's per-100 g values; only a fixed vocabulary is allowed. */
const SAFE_RX = /^[\s0-9.<>=!&|()+\-*/,'a-z_]+$/i, WORDS = new Set(['k', 'p', 'f', 'c', 'fb', 'sg', 'as', 'sf', 'na', 'po', 'ch', 'al', 'cf', 'pu', 'gi', 'name', 'contains', 'startsWith', 'null', 'true', 'false']);
const ruleCache = {};
function compileRule(expr) {
  if (ruleCache[expr] !== undefined) return ruleCache[expr];
  let fn = null;
  try {
    const bare = expr.replace(/'[^']*'/g, "''");
    // a missing value is NaN, so every comparison with it is false; only ==null / !=null test for missing
    const js = expr.replace(/\b(k|p|f|c|fb|sg|as|sf|na|po|ch|al|cf)\s*==\s*null/g, '($1!==$1)').replace(/\b(k|p|f|c|fb|sg|as|sf|na|po|ch|al|cf)\s*!=\s*null/g, '($1===$1)');
    if (SAFE_RX.test(expr) && (bare.match(/[a-z_]+/gi) || []).every(w => WORDS.has(w))) fn = new Function('k', 'p', 'f', 'c', 'fb', 'sg', 'as', 'sf', 'na', 'po', 'ch', 'al', 'cf', 'pu', 'gi', 'name', 'contains', 'startsWith', 'return (' + js + ');');
  } catch (e) { fn = null; }
  return (ruleCache[expr] = fn);
}
// Names are compared in their plain form (lowercase, no punctuation), so 'beverages, tea' matches 'Beverages, tea, black'.
const contains = (name, w) => { const n = normTxt(w); return !!n && (' ' + name + ' ').indexOf(n) >= 0; };
const startsWith = (name, w) => { const n = normTxt(w); return !!n && (name === n || name.indexOf(n + ' ') === 0); };
Guide.flags = function (food) {
  const p = food.unit ? {} : food.per || {}, name = normTxt(food.n + ' ' + (food.loc || '') + ' ' + (food.g || '')), out = [];
  const as = p.as != null ? p.as : NaN, v = x => x == null ? NaN : x;
  const ids = Guide.active().map(c => c.id); const noK = Guide.labLinks().some(l => (l.disable_limits || []).includes('potassium_mg'));
  const noGood = Guide.active().some(c => c.suppress_good_flags);
  for (const c of Guide.active()) for (const r of (c.flags || [])) {
    if (noGood && r.level === 'good') continue;
    const fn = compileRule(r.when); if (!fn) continue;
    if ((r.off_if || []).some(x => ids.includes(x))) continue;
    if (noK && r.level === 'good' && /\bpo\b/.test(r.when)) continue;
    try { if (fn(v(p.k), v(p.p), v(p.f), v(p.c), v(p.fb), v(p.sg), as, v(p.sf), v(p.na), v(p.po), v(p.ch), v(p.al), v(p.cf), food.pu || null, food.gi || null, name, contains, startsWith)) out.push({ level: r.level, say: r.say, from: c.id === 'general' ? '' : c.name, src: r.src || '' }); } catch (e) { }
  }
  const rank = { avoid: 0, limit: 1, good: 2 }; out.sort((a, b) => rank[a.level] - rank[b.level]);
  // one line per level and reason; a food flagged "avoid" should not also show "good"
  const seen = new Set(), res = []; const worst = out.length ? out[0].level : null;
  for (const f of out) { if (worst !== 'good' && f.level === 'good') continue; const key = f.say.split('.')[0].replace(/^very high/i, 'High'); if (seen.has(key)) continue; seen.add(key); res.push(f); }
  return res.slice(0, 3);
};
Guide.worst = food => { const f = Guide.flags(food); return f.length ? f[0].level : null; };

/* Who published a source, from its address. Shown beside every number so the person can see where it comes from. */
const SRC_BODY = [[/who\.int/, 'WHO'], [/fao\.org|codexalimentarius/, 'FAO / Codex'], [/cdc\.gov/, 'US CDC'], [/niddk\.nih\.gov/, 'US NIH (NIDDK)'], [/nhlbi\.nih\.gov/, 'US NIH (NHLBI)'], [/ods\.od\.nih\.gov/, 'US NIH (ODS)'], [/medlineplus\.gov/, 'US NIH (MedlinePlus)'], [/fda\.gov/, 'US FDA'], [/dietaryguidelines\.gov|usda\.gov/, 'US Dietary Guidelines'], [/nhs\.uk/, 'UK NHS'], [/gov\.uk|food\.gov\.uk/, 'UK Government'], [/nice\.org\.uk/, 'UK NICE'], [/doh\.gov\.ph/, 'Philippine DOH'], [/fnri\.dost\.gov\.ph|dost\.gov\.ph/, 'Philippine FNRI-DOST'], [/heart\.org/, 'American Heart Association'], [/diabetes\.org|diabetesjournals/, 'American Diabetes Association'], [/kidney\.org/, 'US National Kidney Foundation'], [/kdigo\.org/, 'KDIGO'], [/endocrine\.org/, 'Endocrine Society'], [/thyroid\.org/, 'American Thyroid Association'], [/acog\.org/, 'ACOG'], [/rheumatology\.org/, 'American College of Rheumatology'], [/aafp\.org/, 'American Academy of Family Physicians'], [/monash\.edu/, 'International PCOS Guideline'], [/escardio\.org/, 'European Society of Cardiology'], [/europa\.eu/, 'European Union'], [/academic\.oup\.com/, 'International PCOS Guideline'], [/pmc\.ncbi\.nlm\.nih\.gov\/articles\/PMC10563586/, 'American College of Rheumatology'], [/PMC8678709/, 'Philippine Society of Hypertension'], [/PMC11519095/, 'European liver, diabetes and obesity societies'], [/cfs\.gov\.hk/, 'Hong Kong Centre for Food Safety'], [/diabetes\.ca/, 'Diabetes Canada'], [/ukkidney\.org/, 'UK Kidney Association'], [/womenshealth\.gov/, 'US Office on Women\'s Health'], [/ngsp\.org/, 'NGSP (HbA1c standard)'], [/eur-lex|legislation\.gov\.uk\/eur/, 'European Union'], [/assets\.publishing\.service\.gov\.uk/, 'UK Department of Health'], [/ncbi\.nlm\.nih\.gov|pubmed/, 'Published study (NIH library)'], [/nih\.gov/, 'US NIH']];
Guide.srcName = u => { const s = String(Array.isArray(u) ? u[0] : u || ''); if (!s) return ''; for (const [rx, n] of SRC_BODY) if (rx.test(s)) return n; try { return new URL(s).hostname.replace(/^www\./, ''); } catch (e) { return ''; } };
Guide.sources = function () {
  const seen = new Map(), add = (u, what) => { (Array.isArray(u) ? u : [u]).forEach(x => { if (!x || !/^https:\/\//.test(x)) return; const o = seen.get(x) || { u: x, body: Guide.srcName(x), title: ((DB.guide || {}).src_titles || {})[x] || '', for: new Set() }; if (what) o.for.add(what); seen.set(x, o); }); };
  for (const c of Guide.active()) { const nm = c.id === 'general' ? 'Everyone' : c.name; Object.values(c.limits || {}).forEach(l => { add(l.src, nm); add(l.src2, nm); }); (c.flags || []).forEach(f => { add(f.src, nm); add(f.src2, nm); }); add(c.src, nm); }
  const have = Guide.latestLabs(); Object.keys(have).forEach(id => { const L = Guide.labInfo(id); if (L) { add(L.src, L.name); add(L.src2, L.name); } });
  ((DB.guide || {}).check_basis || []).forEach(b => add(b.src, 'Check tab'));
  return [...seen.values()].map(o => Object.assign(o, { for: [...o.for] })).sort((a, b) => a.body < b.body ? -1 : a.body > b.body ? 1 : 0);
};
