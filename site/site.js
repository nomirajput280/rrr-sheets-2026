// RRR Sheets 2026 website: live content from the admin panel, reveal animations, PWA install, feedback form
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // native shells and installed PWA go straight to the suite
  if (window.Capacitor || window.rrrDesktop) { location.replace('/app.html' + location.hash); return; }
  if (/^#\/[a-z]/.test(location.hash)) { location.replace('/app.html' + location.hash); return; }
  const menu = $('.menu'), nav = $('#main-nav');
  const setMenu = (open) => { nav?.classList.toggle('open', open); menu?.setAttribute('aria-expanded', String(open)); };
  menu?.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
  nav?.addEventListener('click', (event) => { if (event.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menu?.getAttribute('aria-expanded') === 'true') { setMenu(false); menu.focus(); }
  });
  const filters = $$('[data-catalog-filter]'), catalog = $$('[data-catalog-tags]');
  const controls = $('.catalog-controls'), resultCount = $('#catalog-count');
  if (controls && resultCount && catalog.length) {
    controls.hidden = false;
    for (const button of filters) button.addEventListener('click', () => {
      const filter = button.dataset.catalogFilter;
      for (const item of filters) item.setAttribute('aria-pressed', String(item === button));
      for (const card of catalog) card.hidden = filter !== 'all' && !card.dataset.catalogTags.split(' ').includes(filter);
      const count = catalog.filter(card => !card.hidden).length;
      resultCount.textContent = count + (count === 1 ? ' app shown' : ' apps shown');
    });
  }
  const io = 'IntersectionObserver' in window ? new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.12 }) : null;
  $$('.reveal').forEach((el) => (io ? io.observe(el) : el.classList.add('in')));
  // live content
  fetch('/api/content').then((r) => (r.ok ? r.json() : null)).then((c) => {
    if (!c) return;
    if (c.banner?.enabled && c.banner.text) { const b = document.createElement('div'); b.className = 'banner ' + (c.banner.tone || ''); b.innerHTML = esc(c.banner.text) + (c.banner.link ? ` <a href="${esc(c.banner.link)}">${esc(c.banner.linkText || 'Learn more')} →</a>` : ''); document.body.prepend(b); }

    const fq = $('#faq-list'); if (fq && Array.isArray(c.faq) && c.faq.length) fq.innerHTML = c.faq.map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('');
    const m = c.manifest || {};
    $$('[data-size]').forEach((el) => { const p = m[el.dataset.size]; if (p?.size) el.textContent = p.size; });
    $$('[data-label]').forEach((el) => { const p = m[el.dataset.label]; if (p?.label) el.textContent = p.label; });
    if (c.downloadsTotal != null) $$('[data-dlcount]').forEach((el) => { el.textContent = Number(c.downloadsTotal).toLocaleString(); el.closest('[hidden]')?.removeAttribute('hidden'); });
  }).catch(() => {});
  // PWA install
  let deferred = null; addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; $$('[data-install]').forEach((b) => (b.hidden = false)); });
  $$('[data-install]').forEach((b) => b.addEventListener('click', async (e) => { if (!deferred) return; e.preventDefault(); deferred.prompt(); const r = await deferred.userChoice; deferred = null; if (r.outcome === 'accepted') fetch('/api/download?platform=pwa&src=site-install', { method: 'POST' }).catch(() => {}); }));
  addEventListener('appinstalled', () => fetch('/api/download?platform=pwa&src=appinstalled', { method: 'POST' }).catch(() => {}));
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('/sw.js').catch(() => {});
  // recommended download for this device
  const ua = navigator.userAgent; const plat = /android/i.test(ua) ? 'android' : /iphone|ipad/i.test(ua) ? 'ios' : /mac/i.test(ua) ? 'mac' : /linux/i.test(ua) && !/cros/i.test(ua) ? 'linux' : /windows/i.test(ua) ? 'windows' : null;
  const rec = $('#rec-dl'); const names = { windows: 'Download for Windows', linux: 'Download for Linux', android: 'Install on Android', mac: 'Open on Mac', ios: 'Open on iPhone' };
  if (rec && plat) { rec.href = plat === 'android' ? '/download/' : plat === 'mac' || plat === 'ios' ? '/app.html' : `/api/download?platform=${plat}&src=hero`; rec.querySelector('span').textContent = names[plat]; }
  $$(`.dl [data-plat="${plat}"]`).forEach((c) => c.classList.add('mine'));
  // feedback form
  const f = $('#feedback-form');
  if (f) f.addEventListener('submit', async (e) => {
    e.preventDefault(); const st = $('#fb-status'); const btn = f.querySelector('button[type=submit]'); btn.disabled = true; st.textContent = 'Sending…';
    const d = Object.fromEntries(new FormData(f)); d.platform = d.platform || (plat || 'web'); d.app = d.app || 'website';
    try { const r = await fetch('/api/feedback', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(d) }); const j = await r.json(); if (!r.ok) throw new Error(j.error || 'Error'); f.reset(); st.textContent = '✅ Thank you! Your feedback reached the RRR Tech team.'; }
    catch (x) { st.textContent = '⚠ ' + x.message; } finally { btn.disabled = false; }
  });
})();
