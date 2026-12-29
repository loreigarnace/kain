'use strict';
/* Lab results. A photo or PDF is read on the phone (tesseract for photos, pdf.js for PDFs); nothing is uploaded.
   Kain finds the tests it knows, the person confirms every number, and the Guide adjusts. */
const Labs = { draft: null };
const UNIT_RX = /(mIU\s*\/\s*m[lL]|[uµμ]kat\s*\/\s*[lL]|[uµμ]g\s*\/\s*[lL]|ng\s*\/\s*[lL]|mmol\s*\/\s*mol|[lL]\s*\/\s*[lL]|mg\s*\/\s*d[lL]|mmol\s*\/\s*[lL]|[uµμ]mol\s*\/\s*[lL]|[uµμ]IU\s*\/\s*m[lL]|mIU\s*\/\s*[lL]|pmol\s*\/\s*[lL]|ng\s*\/\s*m[lL]|ng\s*\/\s*d[lL]|pg\s*\/\s*m[lL]|nmol\s*\/\s*[lL]|g\s*\/\s*d[lL]|g\s*\/\s*[lL]|[uU]\s*\/\s*[lL]|IU\s*\/\s*[lL]|mEq\s*\/\s*[lL]|mL\s*\/\s*min[^\s]*|mmHg|%)/;
const normUnit = u => String(u || '').replace(/\s+/g, '').replace(/[µμ]/g, 'u').replace(/dl$/i, 'dL').replace(/\/l$/i, '/L').replace(/ml$/i, 'mL');
// numbers that are never a result: reference ranges, dates, times, ids, ages, durations, temperatures
Labs.noise = s => s.replace(/([<>])\s+(?=\d)/g, '$1').replace(/\b\d{1,4}[\/-]\d{1,2}[\/-]\d{1,4}\b/g, ' ').replace(/\b\d{1,2} (?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]* \d{4}\b/gi, ' ').replace(/\b\d{1,2}:\d{2}\b/g, ' ').replace(/\b(?:ref|reference|accession|lab|case|specimen|patient|id)\s*(?:no\b\.?|number\b|#)\s*:?\s*[\w-]+/gi, ' ').replace(/\bage\s*:?\s*\d+|\b\d+\s*(?:-\s*)?(?:yrs?|years?|hours?|hrs?|months?|weeks?|days?)\b|\b\d+\s*°?C\b/gi, ' ').replace(/(?<![\d.,])\d+(?:[.,]\d+)?\s*(?:-|–|—|\bto\b)\s*\d+(?:[.,]\d+)?/g, ' ');
// repair common OCR slips and tidy a line before matching
Labs.clean = function (l, ogtt) {
  l = l.replace(/mmo1/gi, 'mmol').replace(/(?<![A-Za-z0-9])[0-9O][0-9O.,]*(?![A-Za-z])/g, t => /\d/.test(t) ? t.replace(/O/g, '0') : t)
    .replace(/ch[ao]lest[ea]?ro[l1]|cholestrol/gi, 'Cholesterol').replace(/hba[l1i]c/gi, 'HbA1c').replace(/tr[il1]g[il1]ycer[il1]de/gi, 'Triglyceride').replace(/creat[il1]n[il1]ne/gi, 'Creatinine')
    .replace(/\b(F B S|S G P T|S G O T|H D L|L D L)\b/g, x => x.replace(/ /g, '')).replace(/(\d) \.(\d)/g, '$1.$2').replace(/(?<![\d.])(\d) (\d) (\d)(?=\s*(?:%|[A-Za-zµμ]+\s*\/))/g, '$1$2$3')
    .replace(/\.{2,}|…|-{2,}|\|/g, ' ').replace(/\s+/g, ' ').trim();
  if (/^\W*K\+?\s/.test(l) && /mmol\s*\/\s*l|meq\s*\/\s*l/i.test(l)) l = l.replace(/K\+?/, 'Potassium');
  if ((ogtt && /^\W*2(nd)?[\s-]*(h|hr|hrs|hour|hours)\b/i.test(l)) || /\b2(nd)?[\s-]*(hr|hrs|hours?)\b.*\b75\s*g\b/i.test(l)) l = 'OGTT 2 hours ' + l.replace(/\b2(nd)?[\s-]*(h|hr|hrs|hour|hours)\b/i, ' ');
  return l;
};
Labs.findValues = function (text) {
  const labs = (DB.guide || {}).labs || [], ogtt = /ogtt|glucose tolerance/i.test(text || ''), lines = String(text || '').split(/\n+/).map(l => Labs.clean(l.replace(/\s+/g, ' ').trim(), ogtt)).filter(Boolean), out = {};
  // longest names first so "HDL Cholesterol" is not taken as "Cholesterol"
  const names = []; labs.forEach(L => [L.name].concat(L.aka || []).forEach(a => { const n = normTxt(a); if (n.length >= 2) names.push([n, L]); })); names.sort((a, b) => b[0].length - a[0].length);
  let urine = false;
  lines.forEach((line, li) => {
    if (/^\W*(urinalysis|urine (analysis|chemistry|test|exam\w*|microscopy))\b[^0-9]*$/i.test(line)) urine = true; else if (/chemistry|ha?ematology|serology|immunology|lipid|electrolyte|blood chem|\b(kidney|renal|liver|thyroid) (function|profile|panel|test)/i.test(line)) urine = false;
    const nl = ' ' + normTxt(line) + ' '; let hit = null;
    for (const [n, L] of names) { if (nl.includes(' ' + n + ' ')) { hit = L; break; } }
    if (!hit || out[hit.id]) return;
    if (/\burin[ea]\w*/i.test(line) && !/\b(blood|serum)\s*(and|&|\/)\s*urine\b/i.test(line)) return;
    if (/\bclearance\b|\bmean\b|\bcorpuscular\b|^\W*(note|interpretation|reference|normal values?|guide|remarks?)\b|^\W*(pre-?)?diabet\w*|\bintake\b/i.test(line)) return;
    if (urine && /^(creatinine|sodium|potassium|uric_acid|bun|rbs)$/.test(hit.id)) return;
    if (hit.id === 'ogtt_2h' && /\bfasting\b|\bbaseline\b|\b1(st)?[\s-]*(h|hr|hour)\b/i.test(line) && !/\b2(nd)?[\s-]*(h|hr|hrs|hour|hours)\b/i.test(line)) return;
    if (/\bratio\b|\bnon[\s-]*hdl\b|\bvldl\b|\b(chol\w*|hdl|ldl|tc|trig\w*)\s*\/\s*(hdl|ldl)\b/i.test(line)) return;
    // very short names (K, Na, TG, Hb) are only trusted when a number with a unit sits on the same line
    if (normTxt(hit.name).length <= 2 || !names.some(x => x[1] === hit && x[0].length > 2 && nl.includes(' ' + x[0] + ' '))) { if (!new RegExp('\\d\\s*' + UNIT_RX.source).test(line)) return; }
    // the result is the first number after the test name; SI and conventional may both be printed
    const nm = names.find(x => x[1] === hit && nl.includes(' ' + x[0] + ' '))[0];
    const tail = Labs.noise(line.replace(new RegExp(nm.split(' ').join('[^a-z0-9]*'), 'i'), ' ').replace(/(?<![\d.,])\b\d+\s*g\b(?!\s*[\/%])/gi, ' '));
    let j = li + 1; while (j < li + 3 && /^\W*(ref(erence)?\b|normal\b|[<>]?\s*\d+(\.\d+)?\s*[-–]\s*\d)/i.test(lines[j] || '')) j++;
    const nx = Labs.noise(lines[j] || '').trim(), nxn = ' ' + normTxt(nx) + ' ';
    const borrow = !/(^|[\s:=(])[<>]?\d/.test(tail) && /^(?:result\s*:?\s*)?(?:[HL*]\s+)?[<>]?\s*\d+(?:[.,]\d+)*(?![a-z0-9])/i.test(nx) && !/^(19|20)\d\d$/.test(nx) && !names.some(x => x[0].length > 2 && nxn.includes(' ' + x[0] + ' '));
    const rest = tail + ' ' + (borrow ? nx : '');
    const cands = []; const rx = new RegExp('(?:^|[\\s:=(|])([<>]?(?:[1-9]\\d{0,2}(?:,\\d{3})+(?!\\d)(?:\\.\\d+)?|\\d{1,4}(?!\\d)(?:[.,]\\d{1,3}(?!\\d))?))(?![.,]\\d)(?!\\s*(?:mg|mcg|g|kcal)\\b(?!\\s*(?:\\/|%|per\\b)))(?:\\s*(?:HH|LL|H|L|\\*|HIGH|LOW)(?![a-z0-9\\/]))?\\s*' + UNIT_RX.source + '?', 'g'); let m;
    while ((m = rx.exec(rest))) { const v = parseFloat(m[1].replace(/[<>]/, '').replace(/^([1-9]\d{0,2}(?:,\d{3})+)/, x => x.replace(/,/g, '')).replace(',', '.')); if (isFinite(v)) cands.push({ v, u: normUnit(m[2] || ''), at: m.index, cmp: /^[<>]/.test(m[1]) }); }
    if (!cands.length) return;
    const units = (hit.units || []).map(x => normUnit(x.u).toLowerCase());
    const plain = cands.filter(c => !c.cmp && !(!c.u && Number.isInteger(c.v) && c.v >= 1900 && c.v < 2100)), pool = plain.length ? plain : cands; const pick = pool.find(c => c.u && units.includes(c.u.toLowerCase())) || pool[0];
    let u = pick.u || normUnit((UNIT_RX.exec(line) || [])[1]); if (!u || !units.includes(u.toLowerCase())) u = Labs.guessUnit(hit, pick.v);
    out[hit.id] = { v: pick.v, u, line };
    // a test printed under another name can need its own conversion (Urea in mg/dL is not BUN)
    (hit.name_factor || []).forEach(nf => { const low = line.toLowerCase(); if (nf.names.some(n => nl.includes(' ' + normTxt(n) + ' ')) && !(nf.not_if_contains || []).some(x => low.includes(String(x).toLowerCase())) && normUnit(nf.u).toLowerCase() === normUnit(u).toLowerCase()) out[hit.id].f = nf.to_std; });
  });
  // blood pressure written as 120/80
  const bp = /\b(\d{2,3})\s*\/\s*(\d{2,3})\s*(?:mm\s*hg)?/i.exec(text || '');
  if (bp && /bp|blood pressure|mm\s*hg/i.test(text) && +bp[1] > 70 && +bp[1] < 260 && +bp[2] > 30 && +bp[2] < 160) { if (Guide.labInfo('bp_systolic')) out.bp_systolic = { v: +bp[1], u: 'mmHg' }; if (Guide.labInfo('bp_diastolic')) out.bp_diastolic = { v: +bp[2], u: 'mmHg' }; }
  return out;
};
// No unit printed: choose the unit under which the value sits nearest the middle of the normal range.
Labs.guessUnit = function (L, v) {
  const us = L.units || []; if (!us.length) return ''; if (us.length === 1) return us[0].u;
  const rs = (L.ranges || []).filter(r => r.min != null || r.max != null); const lo = Math.min(...rs.map(r => r.min != null ? r.min : Infinity)), hi = Math.max(...rs.map(r => r.max != null ? r.max : -Infinity));
  const mid = isFinite(lo) && isFinite(hi) ? (lo + hi) / 2 : isFinite(hi) ? hi : lo; if (!isFinite(mid) || mid <= 0) return us[0].u;
  let best = us[0], bd = Infinity; us.forEach(u => { const d = Math.abs(Math.log((v * u.to_std) / mid)); if (d < bd) { bd = d; best = u; } });
  return best.u;
};
Labs.readPdf = async function (file) {
  const pdfjs = await import(abs('vendor/pdfjs/pdf.min.mjs')); pdfjs.GlobalWorkerOptions.workerSrc = abs('vendor/pdfjs/pdf.worker.min.mjs');
  const doc = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise; let text = '', pages = [];
  for (let i = 1; i <= Math.min(doc.numPages, 8); i++) {
    const page = await doc.getPage(i), tc = await page.getTextContent(), rows = {};
    tc.items.forEach(it => { const y = Math.round(it.transform[5] / 3) * 3; (rows[y] = rows[y] || []).push([it.transform[4], it.str]); });
    const t = Object.keys(rows).sort((a, b) => b - a).map(y => rows[y].sort((a, b) => a[0] - b[0]).map(x => x[1]).join(' ')).join('\n'); text += t + '\n'; pages.push(page);
  }
  if (text.replace(/\s/g, '').length > 40) return text;
  // a scanned PDF has no text layer: draw each page and read it like a photo
  let out = ''; for (const page of pages.slice(0, 4)) { const vp = page.getViewport({ scale: 2 }), c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height; await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise; out += await Labs.ocr(c) + '\n'; }
  return out;
};
Labs.ocr = async function (src) {
  if (!window.Tesseract) await loadScript('vendor/tesseract/tesseract.min.js');
  const T = 'vendor/tesseract/';
  const w = await Tesseract.createWorker('eng', 1, { workerPath: abs(T + 'worker.min.js'), corePath: abs(T), langPath: abs(T), gzip: true, workerBlobURL: false, cacheMethod: 'none' });
  try { await w.setParameters({ preserve_interword_spaces: '1' }); const r = await w.recognize(src); return r.data.text || ''; } finally { await w.terminate(); }
};
Labs.readImage = async function (file) {
  const img = await createImageBitmap(file).catch(() => null); if (!img) throw new Error('image');
  const max = 2200, sc = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc);
  const x = c.getContext('2d'); x.filter = 'grayscale(1) contrast(1.35)'; x.drawImage(img, 0, 0, c.width, c.height);
  return Labs.ocr(c);
};
Labs.open = function () {
  openSheet({ id: 'lab-new', title: 'Add a lab result', body: () => `<div class="card"><p class="sub">Upload the PDF your clinic sent, or take a photo of the printed result. It is read on this phone and never sent anywhere. You check every number before it is saved.</p></div><div class="stack mt16"><button class="btn acc" data-act="lab-pdf">Upload a PDF</button><button class="btn" data-act="lab-file">${I.camera}<span>Take or choose a photo</span></button><button class="btn ghost" data-act="lab-type">Type the numbers</button></div><p class="tiny mt16">For a sharp photo: lay the paper flat, good light, fill the frame, no shadow.</p>` });
};
A['lab-file'] = () => $('#file-lab').click(); A['lab-pdf'] = () => $('#file-lab-pdf').click();
A['lab-type'] = () => { Labs.draft = { d: today(), vals: {}, src: 'typed', text: '' }; ui.sheets.pop(); Labs.review(); };
Labs.take = async function (file) {
  Labs.draft = { d: today(), vals: {}, src: file.type === 'application/pdf' || /\.pdf$/i.test(file.name) ? 'pdf' : 'photo', text: '', busy: true };
  ui.sheets = ui.sheets.filter(s => s.id !== 'lab-new'); Labs.review();
  try {
    const text = Labs.draft.src === 'pdf' ? await Labs.readPdf(file) : await Labs.readImage(file);
    Labs.draft.text = text; const found = Labs.findValues(text); Object.keys(found).forEach(id => { Labs.draft.vals[id] = { v: found[id].v, u: found[id].u }; if (found[id].f) Labs.draft.vals[id].f = found[id].f; });
    const dm = /(\d{1,2})[\/\-. ](\d{1,2}|[A-Za-z]{3,9})[\/\-. ,]+(\d{4})/.exec(text); if (dm) { const mon = isNaN(dm[2]) ? MON.findIndex(m => dm[2].toLowerCase().startsWith(m.toLowerCase())) : null; let d = null; if (mon != null && mon >= 0) d = new Date(+dm[3], mon, +dm[1]); else if (!isNaN(dm[2])) d = +dm[1] > 12 ? new Date(+dm[3], +dm[2] - 1, +dm[1]) : new Date(+dm[3], +dm[1] - 1, +dm[2]); if (d && !isNaN(d) && d <= new Date() && d.getFullYear() > 2000) Labs.draft.d = dkey(d); }
    Labs.draft.busy = false; Labs.draft.none = !Object.keys(found).length;
  } catch (e) { Labs.draft.busy = false; Labs.draft.err = true; }
  if (topSheet() && topSheet().id === 'lab-review') renderSheets();
};
Labs.review = function () {
  const all = (DB.guide || {}).labs || [];
  openSheet({
    id: 'lab-review', title: 'Check the numbers', full: true, body: () => {
      const dr = Labs.draft; if (dr.busy) return `<div class="empty"><div class="boot-mark" style="margin:30px auto"></div>Reading the result on your phone. A photo takes up to a minute the first time.</div>`;
      const have = Object.keys(dr.vals), rest = all.filter(L => !have.includes(L.id));
      const row = L => { const val = dr.vals[L.id] || { v: '', u: (L.units[0] || {}).u || '' }, st = val.v !== '' && val.v != null ? Guide.labStatus(L.id, val) : null; return `<div class="card" style="padding:14px"><div class="row between"><b>${esc(L.name)}</b>${st && st.label ? `<span class="pill ${Guide.color(st.label)}">${esc(st.label)}</span>` : ''}</div><div class="row mt8"><input class="input grow" inputmode="decimal" data-in="labv" data-id="${L.id}" id="lv-${L.id}" value="${val.v === '' || val.v == null ? '' : val.v}" placeholder="value">${(L.units || []).length > 1 ? `<div class="seg" style="flex:none">${L.units.map(u => `<button class="${normUnit(u.u).toLowerCase() === normUnit(val.u).toLowerCase() ? 'on' : ''}" style="padding:0 10px" data-act="lab-unit" data-id="${L.id}" data-u="${esc(u.u)}">${esc(u.u)}</button>`).join('')}</div>` : `<span class="sub">${esc(val.u || '')}</span>`}</div></div>`; };
      return `${dr.err ? `<div class="note bad">That file could not be read. Type the numbers below.</div>` : dr.none ? `<div class="note warn">No test names were recognised. Try a sharper photo, or type the numbers below.</div>` : dr.src !== 'typed' ? `<div class="note info">Found ${have.length} result${have.length === 1 ? '' : 's'}. Compare each with the paper and fix any that were misread.</div>` : ''}
        <label class="field mt12"><span>Date of the test</span><input class="input" type="date" data-in="labd" value="${dr.d}"></label>
        ${have.length ? `<div class="stack mt16">${have.map(id => Guide.labInfo(id)).filter(Boolean).map(row).join('')}</div>` : ''}
        <details class="fold mt16" ${have.length ? '' : 'open'}><summary>Add another test</summary><div class="fold-in"><div class="stack">${rest.map(row).join('')}</div></div></details>`;
    }, foot: () => Labs.draft.busy ? '' : `<button class="btn acc" data-act="lab-save">Save result</button>`
  });
};
IN.labv = el => { const id = el.dataset.id, v = num(el.value), L = Guide.labInfo(id), cur = Labs.draft.vals[id] || { u: (L.units[0] || {}).u || '' }; if (v == null || v < 0) delete Labs.draft.vals[id]; else Labs.draft.vals[id] = Object.assign({}, cur, { v }); const head = el.closest('.card').firstElementChild, old = $('.pill', head); if (old) old.remove(); const st = v == null || v < 0 ? null : Guide.labStatus(id, Labs.draft.vals[id]); if (st && st.label) head.insertAdjacentHTML('beforeend', `<span class="pill ${Guide.color(st.label)}">${esc(st.label)}</span>`); };
IN.labd = el => { if (el.value && el.value <= today()) Labs.draft.d = el.value; else if (el.value) { el.value = Labs.draft.d; toast('That date has not happened yet'); } };
A['lab-unit'] = el => { const id = el.dataset.id, cur = Labs.draft.vals[id] || { v: num(($('#lv-' + id) || {}).value) }; Labs.draft.vals[id] = { v: cur.v, u: el.dataset.u }; if (cur.v == null) delete Labs.draft.vals[id], Labs.draft.vals[id] = { v: null, u: el.dataset.u }; renderSheets(true); };
A['lab-save'] = () => {
  const vals = {}; Object.keys(Labs.draft.vals).forEach(id => { const x = Labs.draft.vals[id]; if (x && x.v != null && isFinite(x.v) && x.v >= 0) { vals[id] = { v: x.v, u: x.u }; if (x.f) vals[id].f = x.f; } });
  if (!Object.keys(vals).length) return toast('Enter at least one number');
  D.labs.push({ id: uid(), d: Labs.draft.d, vals, src: Labs.draft.src }); saveK('labs'); Labs.draft = null;
  const links = Guide.labLinks(); closeSheet(true); ui.tab = 'guide'; render(); toast(links.length ? 'Saved. Your guide has been updated.' : 'Saved');
};
Labs.list = function () {
  openSheet({ id: 'labs', title: 'Lab results', full: true, body: () => { const rs = D.labs.slice().sort((a, b) => a.d < b.d ? 1 : -1); return rs.length ? rs.map(r => `<div class="sect"><span class="h2">${nice(r.d)}${pdate(r.d).getFullYear() !== new Date().getFullYear() ? ' ' + pdate(r.d).getFullYear() : ''}</span><button class="link" data-act="lab-del" data-id="${r.id}">Remove</button></div><div class="list">${Object.keys(r.vals).map(id => { const L = Guide.labInfo(id), st = Guide.labStatus(id, r.vals[id]); return L ? `<div class="item"><div class="grow"><div class="nm">${esc(L.name)}</div>${st && st.urgent ? `<div class="ds c-bad">${esc(st.urgent)}</div>` : st && (st.skipped || L.info_only) && st.note ? `<div class="ds">${esc(st.note)}</div>` : ''}</div><span class="kc">${fmt(r.vals[id].v, 2)} <span class="tiny">${esc(r.vals[id].u || '')}</span></span>${st && st.label && !L.info_only ? `<span class="pill ${Guide.color(st.label)}">${esc(st.label)}</span>` : ''}</div>` : ''; }).join('')}</div>`).join('') + `<p class="tiny mt16" style="padding:0 4px">Ranges are the usual adult reference ranges. Your lab's own printed range and your doctor's reading come first.</p>` : `<div class="empty">No results yet.</div>`; }, foot: () => `<button class="btn acc" data-act="lab-add">Add a result</button>` });
};
A['lab-del'] = el => { if (!confirm('Remove this result?')) return; D.labs = D.labs.filter(r => r.id !== el.dataset.id); saveK('labs'); renderSheets(true); };
document.addEventListener('change', ev => { const t = ev.target; if ((t.id === 'file-lab' || t.id === 'file-lab-pdf') && t.files[0]) { Labs.take(t.files[0]); t.value = ''; } });
