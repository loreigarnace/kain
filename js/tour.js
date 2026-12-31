/* How to use Kain: an install guide for the browser, then a tap-through tour on the real screens.
   Shown once to everyone (new people after setup, people already using Kain on their next open), and any time from Me. */
const Tour = { V: 1, at: -1, n: 0, hole: null };

/* ---------- part 1: putting Kain on the Home Screen ---------- */
Tour.env = () => { const u = navigator.userAgent || ''; return { inapp: /FBAN|FBAV|FB_IAB|Instagram|Messenger|Line\/|TikTok|MicroMessenger/i.test(u), ios: /iPhone|iPad|iPod/i.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1), android: /Android/i.test(u), other: /CriOS|FxiOS|EdgiOS/i.test(u), chrome: /CriOS/i.test(u) }; };
Tour.wantInstall = () => !STANDALONE && !S.onboarded && !S.skipInstall && (Tour.env().ios || Tour.env().android);
window.addEventListener('beforeinstallprompt', ev => { ev.preventDefault(); Tour.prompt = ev; if (Tour.wantInstall()) render(); });
const T_SHARE = '<svg viewBox="0 0 24 24"><path d="M12 15V3.500M8 7l4-4 4 4M7 11H6a1.500 1.500 0 0 0-1.500 1.500v6A1.500 1.500 0 0 0 6 20h12a1.500 1.500 0 0 0 1.500-1.500v-6A1.500 1.500 0 0 0 18 11h-1"/></svg>';
const T_PLUS = '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.500v7M8.500 12h7"/></svg>';
const T_DOTS = '<svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="1.300"/><circle cx="12" cy="12" r="1.300"/><circle cx="12" cy="19" r="1.300"/></svg>';
const T_MORE = '<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.300"/><circle cx="12" cy="12" r="1.300"/><circle cx="19" cy="12" r="1.300"/></svg>';
Tour.installSteps = () => {
  const e = Tour.env();
  const safariBar = `<div class="ti-bar"><i></i><i></i><b class="hot">${T_SHARE}</b><i></i><i></i></div>`;
  const row = (ic, tx, hot) => `<div class="ti-row${hot ? ' hot' : ''}"><span>${tx}</span>${ic}</div>`;
  if (e.inapp) return [
    { t: 'Open this in your browser first', s: `You are inside another app's own browser, which cannot put Kain on your Home Screen.`, pic: `<div class="ti-top"><span>kain</span><b class="hot">${T_MORE}</b></div><div class="ti-menu">${row('', e.ios ? 'Open in Safari' : 'Open in Chrome', true)}${row('', 'Copy link')}</div>` },
    { t: 'Then come back to this page', s: `Tap the three dots, then "${e.ios ? 'Open in Safari' : 'Open in Chrome'}" or "Open in browser". This guide continues there.`, pic: '' }];
  if (e.android) return [
    { t: 'Open the browser menu', s: 'Tap the three dots at the top right of Chrome.', pic: `<div class="ti-top"><span>loreigarnace.github.io/kain</span><b class="hot">${T_DOTS}</b></div>` },
    { t: 'Tap "Add to Home screen"', s: 'It may say "Install app" instead. Both do the same thing.', pic: `<div class="ti-menu">${row('', 'New tab')}${row(T_PLUS, 'Add to Home screen', true)}${row('', 'Settings')}</div>` },
    { t: 'Open Kain from your Home Screen', s: 'Close this tab and tap the Kain icon. Set up there, so your food diary is saved in the app.', pic: `<div class="ti-home"><i></i><i></i><b class="hot"><em></em>Kain</b><i></i></div>` }];
  return [
    { t: 'Tap the Share button', s: e.chrome ? 'It is the square with an arrow, at the top left, just before the address.' : e.other ? 'It is the square with an arrow, next to the address. If you do not see it, open the menu first.' : 'It is the square with an arrow, at the bottom of Safari. If you do not see it, tap the menu button beside the address (three dots or lines), then Share.', pic: e.chrome ? `<div class="ti-top ti-left"><b class="hot">${T_SHARE}</b><span>loreigarnace.github.io/kain</span></div>` : e.other ? `<div class="ti-top"><span>loreigarnace.github.io/kain</span><b class="hot">${T_SHARE}</b></div>` : safariBar },
    { t: 'Tap "Add to Home Screen"', s: 'Scroll down the list a little to find it. If it is not there, tap "View More" first.', pic: `<div class="ti-menu">${row('', 'Copy')}${row('', 'Add Bookmark')}${row(T_PLUS, 'Add to Home Screen', true)}</div>` },
    { t: 'Tap "Add"', s: 'It is at the top right. Kain now sits with your other apps.', pic: `<div class="ti-top"><span>Add to Home Screen</span><b class="hot txt">Add</b></div>` },
    { t: 'Open Kain from your Home Screen', s: (e.other ? 'Close this tab' : 'Close Safari') + ' and tap the Kain icon. Set up there, so your food diary is saved in the app.', pic: `<div class="ti-home"><i></i><i></i><b class="hot"><em></em>Kain</b><i></i></div>` }];
};
Tour.installHtml = () => {
  const st = Tour.installSteps(), i = Math.min(Tour.n, st.length - 1), s = st[i], last = i === st.length - 1, e = Tour.env();
  return `<div class="ob ti"><div class="row"><div class="eyebrow grow">Step ${i + 1} of ${st.length}</div><div class="ti-dots">${st.map((x, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div></div>
    <h1>${i === 0 && !e.inapp ? 'First, put Kain on your Home Screen' : s.t}</h1>${i === 0 && !e.inapp ? `<p class="lead">${s.t}. ${s.s}</p>` : `<p class="lead">${s.s}</p>`}
    <div class="ob-body ti-stage">${s.pic}</div>
    ${Tour.prompt && !last ? `<button class="btn acc" data-act="ti-prompt">Install Kain now</button>` : ''}
    ${last ? '' : `<button class="btn${Tour.prompt ? ' ghost mt8' : ' acc'}" data-act="ti-next">${Tour.prompt ? 'Show me the steps' : 'Done, next step'}</button>`}
    ${i > 0 ? `<button class="btn ghost mt8" data-act="ti-back">Back</button>` : ''}
    <button class="btn line mt8" data-act="ti-skip">${last ? 'Continue here instead' : 'Skip, use it in the browser'}</button></div>`;
};
A['ti-next'] = () => { Tour.n++; render(); }; A['ti-back'] = () => { Tour.n = Math.max(0, Tour.n - 1); render(); };
A['ti-skip'] = () => { S.skipInstall = true; saveS(); Tour.n = 0; render(); };
A['ti-prompt'] = () => { const p = Tour.prompt; if (!p) return; p.prompt(); (p.userChoice || Promise.resolve({})).then(r => { Tour.prompt = null; if (r && r.outcome === 'accepted') Tour.n = Tour.installSteps().length - 1; render(); }).catch(() => { }); };

/* ---------- part 2: the tour on the real screens ---------- */
/* tab: screen to be on. sel: what to light up (first match). tap: the person taps the lit thing itself to move on. */
Tour.steps = () => [
  { tab: 'today', t: S.tourSeen ? 'Kain has new things' : 'A quick look around', s: 'One minute, and you tap along on the real app. You can replay this any time from Me.', go: 'Show me' },
  { tab: 'today', sel: '.card.cal', t: 'Your day at a glance', s: 'How much you can still eat today. It moves as you log food and as you burn energy.' },
  { tab: 'today', sel: '.card.macros', t: 'Each number has its own colour', s: 'Protein is pink, carbs are amber, fat is blue. The colour is in the small bar under each number.' },
  { tab: 'today', sel: '.pillbtn', t: 'Add what you ate', s: 'Search in Filipino, Bisaya, English or any language, scan a barcode, take a photo of the meal, or just say it out loud.' },
  { tab: 'today', sel: '.tab[data-tab="check"]', tap: 1, t: 'Now tap Check', s: 'This tab is new. It answers "should I eat this?" before you eat it.' },
  { tab: 'check', sel: '.stack,.search', t: 'Scan it before you eat it', s: 'Scan the barcode or the nutrition label, or type the food. Kain says eat it, have half, or skip it, using your conditions and what you have had today.' },
  { tab: 'check', sel: '.tab[data-tab="guide"]', tap: 1, t: 'Now tap Guide', s: 'How to eat for your body.' },
  { tab: 'guide', sel: '[data-act="lab-add"]', t: 'Add your lab results', s: 'Upload the PDF or take a photo of the paper. Your limits and food flags adjust to the numbers.' },
  { tab: 'guide', sel: 'details.fold', t: 'Food pictures for your conditions', s: 'Good picks and foods to go easy on. Tap any picture for its numbers. Every limit names the official source it comes from.', open: 1 },
  { tab: 'guide', sel: '.tab[data-tab="progress"]', tap: 1, t: 'Now tap Progress', s: 'Your weight and your weeks.' },
  { tab: 'progress', sel: '.title', t: 'See where you are heading', s: 'Weight, calories and trends over time. Log your weight here or from Me.' },
  { tab: 'progress', sel: '.tab[data-tab="me"]', tap: 1, t: 'Last one, tap Me', s: 'Your plan, your connections and your data.' },
  { tab: 'me', sel: '[data-act="health-setup"]', t: 'Connect your Apple Watch', s: 'Brings in what you burn each day, so the calories left are real and not a guess.' },
  { tab: 'me', sel: '[data-act="backup"]', t: 'Save a backup now and then', s: 'Your diary lives only on this phone. A backup file keeps it safe if you change phones.' },
  { tab: 'me', sel: '[data-act="howto"]', t: 'That is it', s: 'This tour stays here if you want it again. Enjoy your food.', go: 'Finish' }];
Tour.start = () => { if (!S.onboarded) return; closeSheet(true); Tour.list = Tour.steps(); Tour.at = 0; Tour.show(); };
Tour.end = () => { Tour.at = -1; S.tourSeen = Tour.V; saveS(); const h = $('#tour'); if (h) h.remove(); ui.tab = 'today'; render(); $('.page').scrollTop = 0; };
Tour.maybe = () => { if (S.onboarded && (S.tourSeen || 0) < Tour.V && Tour.at < 0 && !ui.sheets.length && !(typeof Intro !== 'undefined' && Intro.on)) Tour.start(); };
Tour.show = () => {
  const s = Tour.list[Tour.at]; if (!s) return Tour.end();
  if (ui.tab !== s.tab) { ui.tab = s.tab; render(); $('.page').scrollTop = 0; }
  let host = $('#tour'); if (!host) { host = document.createElement('div'); host.id = 'tour'; document.body.appendChild(host); }
  let el = s.sel ? $(s.sel, $('#app')) : null;
  if (el && s.open && el.tagName === 'DETAILS') el = $('summary', el) || el;
  if (el && !el.closest('.tabs')) el.scrollIntoView({ block: 'center' });
  clearTimeout(Tour.t1); clearTimeout(Tour.t2); clearTimeout(Tour.t3); Tour.el = el; Tour.key = '';
  requestAnimationFrame(() => Tour.draw(false));
  // the page can still be settling its scroll on a phone: measure again and move the light if it shifted
  Tour.t1 = setTimeout(() => Tour.draw(true), 160); Tour.t2 = setTimeout(() => Tour.draw(true), 450); Tour.t3 = setTimeout(() => Tour.draw(true), 900);
};
Tour.draw = still => {
  if (Tour.at < 0) return; const s = Tour.list[Tour.at], host = $('#tour'), el = Tour.el; if (!s || !host) return;
  if (el && !el.isConnected) return;
  const vh = innerHeight, vw = innerWidth; let hole = '', pos = 'top:50%;translate:0 -50%', key = 'none';
  if (el) { const r = el.getBoundingClientRect(), pad = 5, edge = 9, x = Math.max(edge, r.left - pad), y = Math.max(edge, r.top - pad), w = Math.min(vw - edge, r.right + pad) - x, h = Math.min(vh * .5, r.height + pad * 2), rad = el.classList.contains('fab') ? '50%' : Math.min(28, parseFloat(getComputedStyle(el).borderRadius) + pad || 18) + 'px';
    key = [x, y, w, h].map(Math.round).join(','); if (still && key === Tour.key) return;
    Tour.hole = { x, y, w, h, el }; const rr = rad === '50%' ? Math.min(w, h) / 2 : Math.min(parseFloat(rad), w / 2, h / 2);
    hole = `<svg class="tr-dim" width="${vw}" height="${vh}"><path fill-rule="evenodd" d="M0 0H${vw}V${vh}H0Z M${x + rr} ${y}H${x + w - rr}A${rr} ${rr} 0 0 1 ${x + w} ${y + rr}V${y + h - rr}A${rr} ${rr} 0 0 1 ${x + w - rr} ${y + h}H${x + rr}A${rr} ${rr} 0 0 1 ${x} ${y + h - rr}V${y + rr}A${rr} ${rr} 0 0 1 ${x + rr} ${y}Z"/></svg><div class="tr-hole${s.tap ? ' tap' : ''}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;border-radius:${rr}px"></div>`;
    pos = y + h / 2 > vh / 2 ? `bottom:${Math.round(vh - y + 16)}px` : `top:${Math.round(y + h + 16)}px`; }
  else { if (still) return; Tour.hole = null; }
  Tour.key = key; const n = Tour.list.length;
  host.innerHTML = `<div class="tr-catch${el ? '' : ' dim'}" data-act="tour-hit"></div>${hole}<div class="tr-card${still ? ' still' : ''}" style="${pos}" role="dialog" aria-label="How to use Kain"><div class="row between"><span class="eyebrow">${Tour.at + 1} of ${n}</span><button class="link" data-act="tour-end">${Tour.at === n - 1 ? '' : 'Skip'}</button></div><b>${s.t}</b><p>${s.s}</p><div class="row mt12" style="gap:8px">${Tour.at > 0 ? `<button class="btn small ghost" data-act="tour-back">Back</button>` : ''}<span class="grow"></span>${s.tap ? `<span class="tr-hint">Tap the glowing button</span>` : `<button class="btn small acc" data-act="tour-next">${s.go || 'Next'}</button>`}</div></div>`;
};
document.addEventListener('scroll', () => { if (Tour.at >= 0) Tour.draw(true); }, true);
A['tour-next'] = () => { Tour.at++; Tour.show(); }; A['tour-back'] = () => { Tour.at = Math.max(0, Tour.at - 1); Tour.show(); };
A['tour-end'] = () => Tour.end();
A['tour-hit'] = (el, ev) => { const h = Tour.hole, s = Tour.list[Tour.at]; if (!h || !s || !s.tap) return; if (ev.clientX >= h.x && ev.clientX <= h.x + h.w && ev.clientY >= h.y && ev.clientY <= h.y + h.h) { Tour.at++; Tour.show(); } };
A.howto = () => Tour.start();
window.addEventListener('resize', () => { if (Tour.at >= 0) Tour.show(); });
