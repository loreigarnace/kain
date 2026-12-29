'use strict';
/* Barcode scanning. The camera frames are decoded on the phone (zxing, vendored); the product is then looked up
   in the person's own foods first, then Open Food Facts. A code that is not found can be typed in once and kept. */
const Scan = { det: null, stream: null, raf: 0, on: false, last: '', hits: 0 };
Scan.detector = async function () {
  if (Scan.det) return Scan.det;
  if (!window.BarcodeDetectionAPI) await loadScript('vendor/barcode-ponyfill.js');
  const API = window.BarcodeDetectionAPI;
  API.prepareZXingModule({ overrides: { locateFile: (path, prefix) => path.endsWith('.wasm') ? abs('vendor/zxing_reader.wasm') : prefix + path } });
  Scan.det = new API.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] });
  return Scan.det;
};
// UPC-E is the short code on small packs; expand it to the 12 digits databases use.
Scan.expandUpcE = function (c) {
  if (!/^\d{8}$/.test(c) || (c[0] !== '0' && c[0] !== '1')) return null;
  const s = c[0], d = c.slice(1, 7), chk = c[7]; let m;
  if ('012'.includes(d[5])) m = d.slice(0, 2) + d[5] + '0000' + d.slice(2, 5);
  else if (d[5] === '3') m = d.slice(0, 3) + '00000' + d.slice(3, 5);
  else if (d[5] === '4') m = d.slice(0, 4) + '00000' + d[4];
  else m = d.slice(0, 5) + '0000' + d[5];
  return s + m + chk;
};
Scan.clean = function (raw, format) {
  let c = String(raw || '').replace(/\D/g, '');
  if (format === 'upc_e' && c.length === 6) return null;
  if (format === 'upc_e' && c.length === 8) { const x = Scan.expandUpcE(c); return x && validGTIN(x) ? x : null; }
  return validGTIN(c) ? c : null;
};
Scan.open = async function () {
  const el = document.createElement('div'); el.className = 'cam'; el.id = 'cam';
  el.innerHTML = `<video playsinline muted autoplay></video><div class="frame"></div><div class="cam-top"><button data-act="scan-close" aria-label="Close">✕</button><button data-act="scan-torch" id="torch" class="hide" aria-label="Light">${gi('sun')}</button></div>
    <div class="cam-bot"><div id="cam-msg">Point at the barcode</div><button class="btn" data-act="scan-type">Type the number instead</button></div>`;
  document.body.appendChild(el); Scan.on = true; Scan.last = ''; Scan.hits = 0;
  const msg = t => { const m = $('#cam-msg'); if (m) m.textContent = t; };
  const gen = Scan.gen = (Scan.gen || 0) + 1; let failed = false; const stale = () => failed || gen !== Scan.gen || !Scan.on;
  try {
    const cam = navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } }).then(s => { if (stale()) { s.getTracks().forEach(t => t.stop()); return null; } return Scan.stream = s; });
    const [det, stream] = await Promise.all([Scan.detector(), cam]);
    if (!stream || stale()) return;
    Scan.stream = stream; const v = $('video', el); v.srcObject = stream; await v.play().catch(() => { });
    const track = stream.getVideoTracks()[0], caps = track.getCapabilities ? track.getCapabilities() : {};
    if (caps.torch) $('#torch').classList.remove('hide');
    if (caps.focusMode && caps.focusMode.includes('continuous')) track.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(() => { });
    let busy = false, lastT = 0;
    const tick = async now => {
      if (!Scan.on) return; Scan.raf = requestAnimationFrame(tick);
      if (busy || now - lastT < 140 || v.readyState < 2) return; busy = true; lastT = now;
      try {
        const found = await det.detect(v);
        for (const b of found) { const code = Scan.clean(b.rawValue, b.format); if (!code) continue; if (code === Scan.last) Scan.hits++; else { Scan.last = code; Scan.hits = 1; } if (Scan.hits >= 2) { Scan.close(); Scan.lookup(code); return; } }
      } catch (e) { } finally { busy = false; }
    };
    if (stale()) return; Scan.raf = requestAnimationFrame(tick);
  } catch (e) { if (stale()) return; failed = true; if (Scan.stream) { Scan.stream.getTracks().forEach(t => t.stop()); Scan.stream = null; } msg(e && e.name === 'NotAllowedError' ? 'Camera is off for Kain. Allow it in Settings, or type the number.' : 'Could not start the camera. Type the number instead.'); }
};
Scan.close = function () { Scan.on = false; cancelAnimationFrame(Scan.raf); if (Scan.stream) { Scan.stream.getTracks().forEach(t => t.stop()); Scan.stream = null; } const el = $('#cam'); if (el) el.remove(); };
Scan.lookup = async function (code) {
  // where this result goes is fixed when the lookup starts, so a slow lookup cannot land in a later scan's place
  const cb = Scan.then; Scan.then = null; const done = f => cb ? cb(f) : openFood(f);
  const gt = c => c && c.length === 12 ? '0' + c : c; const own = D.mine.find(f => f.code && gt(f.code) === gt(code)); if (own) return done(DB.byId[own.id] || own);
  toast('Looking up ' + code + '…');
  try {
    let f = await OFF.byCode(code);
    if (!f && code.length === 12) f = await OFF.byCode('0' + code);
    if (f) { f._t = normTxt(f.n + ' ' + f.b); DB.byId[f.id] = f; return done(f); }
    Scan.nfCb = cb; Scan.notFound(code, false);
  } catch (e) { Scan.nfCb = cb; Scan.notFound(code, true); }
};
Scan.notFound = function (code, offline) {
  openSheet({ id: 'nf404', title: offline ? 'No connection' : 'Not in the list yet', body: () => `<div class="card"><p class="sub">${offline ? 'Barcode lookups need the internet. You can still add this product from its label.' : 'This product is not in the open database. Type its label once and Kain remembers it for every scan after.'}</p><p class="tiny mt8">Barcode ${esc(code)}</p></div>`, foot: () => `<button class="btn acc" data-act="scan-create" data-code="${esc(code)}">Add from the label</button>` });
};
A.scan = () => { Scan.then = null; Scan.open(); };
A['scan-close'] = () => Scan.close();
A['scan-torch'] = () => { const t = Scan.stream && Scan.stream.getVideoTracks()[0]; if (!t) return; Scan.torch = !Scan.torch; t.applyConstraints({ advanced: [{ torch: Scan.torch }] }).catch(() => { }); };
A['scan-type'] = () => { Scan.close(); let c = (prompt('Type the numbers under the barcode') || '').replace(/\D/g, ''); if (!c) return; if (!validGTIN(c)) { const x = Scan.expandUpcE(c); if (!x || !validGTIN(x)) return toast('That number does not look complete'); c = x; } Scan.lookup(c); };
A['scan-create'] = el => { const code = el.dataset.code; ui.sheets.pop(); const cb = Scan.nfCb; Scan.nfCb = null; openFoodForm({ code }, 'New product', f => cb ? cb(f) : openFood(f)); };
