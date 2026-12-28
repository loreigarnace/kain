'use strict';
/* Apple Health bridge. A web app cannot read Apple Health itself, so an iPhone Shortcut reads active and resting
   energy and posts it, under the person's private code, to a small shared relay. Kain pulls its own lines from there.
   Same relay and Shortcut as the Himbing sleep app, so one setup serves both. Line: start|end|"active 512 kcal". */
const Health = { HUB: 'https://script.google.com/macros/s/AKfycbwEzOepmRLYhUaTqsZImK4xY8gAEWnBIFFk721x6DnSs6iUK-Dutg2oT_zLZjfz_eQc/exec', SHORTCUT_PAGE: 'https://loreigarnace.github.io/himbing/get.html', busy: false };
Health.newCode = () => { const a = new Uint8Array(18); crypto.getRandomValues(a); return [...a].map(b => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join('') + 'sk' + Date.now().toString(36).slice(-4); };
Health.validCode = c => /^[a-z0-9]{20,40}$/.test(c || '');
Health.parse = function (lines) {
  const days = {};
  for (const l of lines || []) {
    const p = String(l).split('|'); if (p.length < 3) continue;
    const m = /^(active|resting)\s+([\d.,]+)\s*(\S*)/i.exec(p.slice(2).join('|').trim()); if (!m) continue;
    const t = new Date(p[0]); if (isNaN(t)) continue;
    let v = parseFloat(m[2].replace(/,(\d{3})\b/g, '$1').replace(',', '.')); if (!isFinite(v) || v < 0) continue;
    if (/^kj$/i.test(m[3])) v = v / 4.184;
    if (v > 8000) continue;               // no real day reaches this: corrupt Shortcut data
    const k = /^\d{4}-\d\d-\d\d/.test(p[0].trim()) ? p[0].trim().slice(0, 10) : dkey(t), kind = m[1].toLowerCase()[0];
    if (k > addDays(today(), 1)) continue; // future-dated line (one day of slack for time zones)
    const d = days[k] || (days[k] = {});
    // several lines for one day and kind: the largest is the fullest total for that day
    d[kind] = Math.max(d[kind] || 0, Math.round(v));
  }
  return days;
};
Health.sync = async function (quiet) {
  if (!S.health.on || !Health.validCode(S.health.code) || Health.busy) return false;
  if (quiet && Date.now() - (S.health.last || 0) < 10 * 60e3) return false;
  Health.busy = true;
  try {
    const r = await fetch(Health.HUB + '?k=' + S.health.code, { cache: 'no-store', redirect: 'follow' });
    const d = await r.json(); if (!d || !d.ok) throw new Error('hub');
    const days = Health.parse(d.lines); let n = 0;
    Object.keys(days).forEach(k => { const cur = D.burn[k] || {}, x = days[k]; const a = x.a != null ? x.a : cur.a, rr = x.r != null ? x.r : cur.r; if (a !== cur.a || rr !== cur.r) { D.burn[k] = { a: a || 0, r: rr || 0, t: Date.now() }; n++; } });
    if (n) saveK('burn'); S.health.last = Date.now(); S.health.got = Object.keys(D.burn).length; saveS();
    if (!quiet) toast(n ? 'Watch data updated' : Object.keys(days).length ? 'Already up to date' : 'Nothing from your phone yet');
    if (n && !ui.sheets.length) render(); else if (topSheet() && topSheet().id === 'health') renderSheets(true);
    return true;
  } catch (e) { if (!quiet) toast('Could not reach the relay. Try again in a moment.'); return false; }
  finally { Health.busy = false; }
};
A['health-sync'] = () => Health.sync(false);
A['health-setup'] = () => openSheet({
  id: 'health', title: 'Apple Health', full: true, body: () => {
    const h = S.health, n = Object.keys(D.burn).length, last = Object.keys(D.burn).sort().pop();
    if (h.on) return `<div class="card"><div class="row between"><div><div class="eyebrow">Connected</div><div class="mid mt8">${n} day${n === 1 ? '' : 's'}</div><div class="sub">of energy from your watch${last ? ', latest ' + nice(last) : ''}</div></div><button class="btn small acc" data-act="health-sync">Refresh</button></div></div>
      ${!n ? `<div class="note warn mt12">Nothing has arrived yet. Run the Himbing shortcut once on your iPhone (Shortcuts app, tap Himbing), then tap Refresh.</div>` : ''}
      <div class="note info mt12">Your phone sends the numbers whenever the shortcut runs. To make it automatic, add an automation in the Shortcuts app that runs Himbing when you open Kain or when your Health app closes.</div>
      <details class="fold mt12"><summary>My code</summary><div class="fold-in"><p style="word-break:break-all;font-family:ui-monospace,monospace;font-size:13px;-webkit-user-select:text;user-select:text">${esc(h.code)}</p><button class="btn small ghost mt8" data-act="health-copy">Copy</button></div></details>
      <button class="btn danger mt16" data-act="health-off">Disconnect</button>`;
    return `<p class="sub">Kain uses the active and resting energy your Apple Watch records, so your surplus or deficit is measured, not guessed.</p>
      <div class="sect"><span class="h2">I already use Himbing</span></div><div class="card"><p class="sub">Open Himbing, go to Me, then Apple Health, and tap Copy my code. Paste it here. Nothing else to set up.</p><input id="h-code" class="input mt12" placeholder="Paste your code" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="btn mt12" data-act="health-use">Connect</button></div>
      <div class="sect"><span class="h2">I'm new</span></div><div class="card"><ul class="plain"><li>Tap the button below to get your code. It is copied for you.</li><li>Add the shortcut on your iPhone and paste the code when it asks.</li><li>Allow it to read Health the first time it runs, then come back and tap Refresh.</li></ul><button class="btn ghost mt12" data-act="health-new">Make my code and get the shortcut</button></div>`;
  }
});
A['health-use'] = () => { const c = ($('#h-code').value || '').trim().toLowerCase().replace(/[^a-z0-9]/g, ''); if (!Health.validCode(c)) return toast('That does not look like a code'); S.health.code = c; S.health.on = true; S.health.last = 0; saveS(); renderSheets(); Health.sync(false); };
A['health-new'] = () => { const c = Health.newCode(); S.health.code = c; S.health.on = true; S.health.last = 0; saveS(); try { navigator.clipboard.writeText(c); toast('Code copied'); } catch (e) { } renderSheets(); setTimeout(() => window.open(Health.SHORTCUT_PAGE, '_blank'), 500); };
A['health-copy'] = () => { try { navigator.clipboard.writeText(S.health.code); toast('Copied'); } catch (e) { toast('Press and hold the code to copy it'); } };
A['health-off'] = () => { if (!confirm('Disconnect? The days already received stay on this phone.')) return; S.health.on = false; saveS(); renderSheets(true); };
