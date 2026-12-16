// Generates the static, SEO-friendly website into dist/ (runs after `vite build`)
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url';
import { DEFAULT_CONTENT as C } from '../worker/content-default.js';
import { buildHomepage, HOME_FAQ } from './homepage.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist'); const SITE = 'https://rrr-sheets-2026.pages.dev'; const REPO = 'https://github.com/nomirajput280/rrr-sheets-2026';
const VER = C.manifest.version; const TODAY = new Date().toISOString().slice(0, 10);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const hash = (f) => crypto.createHash('sha1').update(fs.readFileSync(f)).digest('hex').slice(0, 8);
fs.mkdirSync(path.join(DIST, 'site'), { recursive: true });
for (const f of ['site.css', 'site.js']) fs.copyFileSync(path.join(ROOT, 'site', f), path.join(DIST, 'site', f));
const CSSV = hash(path.join(ROOT, 'site/site.css')), JSV = hash(path.join(ROOT, 'site/site.js'));
const KEYWORDS = 'MS Office alternative free, free Microsoft Office alternative, free Excel alternative Pakistan, free Word alternative, free PowerPoint alternative, offline office suite, free office software download, RRR Office, Nexora Tech, Pakistani office software, مفت آفس سافٹ ویئر, ایم ایس آفس کا متبادل, مفت ایکسل, اردو آفس';
const ORG = { '@type': 'Organization', '@id': SITE + '/#org', name: 'Nexora Tech', url: SITE + '/', logo: SITE + '/icons/icon-512.png', email: 'admin@aimarkaz.xyz', sameAs: [REPO] };

function layout({ path: p, title, desc, body, jsonld = [], h1 }) {
  const url = SITE + p; const ld = [{ '@context': 'https://schema.org', ...ORG }, ...jsonld.map((j) => ({ '@context': 'https://schema.org', ...j }))];
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<script>if(window.Capacitor||window.rrrDesktop||location.hash.indexOf('#/')===0)location.replace('/app.html'+location.hash)</script>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="keywords" content="${esc(KEYWORDS)}">
<link rel="canonical" href="${url}">
<link rel="alternate" hreflang="en" href="${url}"><link rel="alternate" hreflang="ur" href="${url}"><link rel="alternate" hreflang="x-default" href="${url}">
<meta name="robots" content="index, follow, max-image-preview:large">
<meta name="author" content="Nexora Tech">
<meta name="theme-color" content="#0b1430">
<meta property="og:type" content="website"><meta property="og:site_name" content="RRR Office 2026"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${SITE}/og-image.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="RRR Office 2026, free offline office suite by Nexora Tech"><meta property="og:locale" content="en_US"><meta property="og:locale:alternate" content="ur_PK">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${SITE}/og-image.png">
<link rel="icon" type="image/png" href="/favicon.png"><link rel="apple-touch-icon" href="/icons/icon-180.png"><link rel="manifest" href="/manifest.webmanifest">
<link rel="stylesheet" href="/site/site.css?v=${CSSV}">
<script type="application/ld+json">${JSON.stringify(ld.length === 1 ? ld[0] : ld)}</script>
</head>
<body>
<a class="skip-link" href="#main-content">Skip to content</a>
<header class="nav"><div class="wrap">
<a class="brand" href="/"><img src="/icons/icon-64.png" width="36" height="36" alt=""><span>RRR Office 2026<small>by Nexora Tech</small></span></a>
<button class="menu" type="button" aria-label="Menu" aria-controls="main-nav" aria-expanded="false">☰</button>
<nav id="main-nav" aria-label="Main"><a href="/#apps">Apps</a><a href="/#features">Features</a><a href="/app.html#/ai-office">Office AI</a><a href="/#compare">Compatibility</a><a href="/reference/">Shortcuts & formulas</a><a href="/download/">Download</a><a class="btn p sm" href="/app.html">Open web app</a></nav>
</div></header>
<main id="main-content" tabindex="-1">
${body}
</main>
<footer><div class="wrap">
<div class="cols">
<div><a class="brand" href="/"><img src="/icons/icon-64.png" width="34" height="34" alt=""><span>RRR Office 2026</span></a><p style="margin:14px 0 0;max-width:340px">A free, private, offline office suite for everyone: documents, spreadsheets, presentations, publishing, databases and more. Made in Pakistan 🇵🇰.</p></div>
<div><h4>Product</h4><a href="/app.html">Open web app</a><a href="/download/">Download</a><a href="/#apps">All apps</a><a href="/#faq">FAQ</a></div>
<div><h4>Company</h4><a href="/about/">About</a><a href="/branding/">Branding</a><a href="/blog/">Blog</a><a href="/contact/">Contact & feedback</a><a href="mailto:admin@aimarkaz.xyz">admin@aimarkaz.xyz</a></div>
<div><h4>Legal &amp; trust</h4><a href="/security/">Security</a><a href="/policies/">Policies &amp; licences</a><a href="/privacy/">Privacy Policy</a><a href="/terms/">Terms of Use</a></div>
</div>
<div class="powered"><span>© ${new Date().getFullYear()} RRR Tech Limited. All rights reserved except as granted under the applicable licences. Powered by <b>Nexora Tech</b>.</span><span class="small">Microsoft Office, Word, Excel and PowerPoint are trademarks of Microsoft. RRR Office is independent and not affiliated with Microsoft.<a href="/licenses/">Licences</a><a href="${REPO}" rel="noopener">Source</a></span></div>
</div></footer>
<script src="/site/site.js?v=${JSV}" defer></script>
</body>
</html>`;
}
const page = (rel, html) => { const out = path.join(DIST, rel); fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, html); };
const dlBtn = (p, label, cls = 'btn p', src = 'site') => `<a class="${cls}" href="/api/download?platform=${p}&amp;src=${src}" rel="nofollow">${label}</a>`;
const shot = (n, alt) => `<div class="shot reveal"><img src="/shots/${n}.webp" alt="${esc(alt)}" width="1400" height="860" loading="lazy" decoding="async"></div>`;

const SOFTWARE = { '@type': 'SoftwareApplication', name: 'RRR Office 2026', applicationCategory: 'BusinessApplication', applicationSubCategory: 'Office suite', operatingSystem: 'Windows 10, Windows 11, Linux, Android, macOS, iOS, Web', softwareVersion: VER, datePublished: '2026-11-29', downloadUrl: SITE + '/download/', installUrl: SITE + '/download/', url: SITE + '/', image: SITE + '/og-image.png', screenshot: [SITE + '/shots/sheets.webp', SITE + '/shots/docs.webp', SITE + '/shots/slides.webp'], description: 'Free offline office suite: word processor, spreadsheet with 400+ Excel-compatible formulas, presentations, desktop publishing, database, code editor, data comparison and AI hub.', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, publisher: { '@id': SITE + '/#org' }, license: 'https://www.gnu.org/licenses/gpl-3.0.html', inLanguage: ['en', 'ur'], featureList: C.features.map((f) => f.title).join(', ') };

// ---------- HOME ----------
const faqLD = { '@type': 'FAQPage', mainEntity: HOME_FAQ.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) };
const home = buildHomepage({ version: VER, esc, shot });
page('index.html', layout({ path: '/', title: 'RRR Office 2026: Free MS Office Alternative, Works Offline | Nexora Tech', desc: 'Free office suite for documents, spreadsheets, presentations, publishing and data tools. Download for Windows and Linux or use the web app. No account required.', body: home, jsonld: [SOFTWARE, faqLD, { '@type': 'WebSite', name: 'RRR Office 2026', url: SITE + '/', publisher: { '@id': SITE + '/#org' }, inLanguage: ['en', 'ur'] }] }));

// ---------- DOWNLOAD ----------
const steps = { windows: ['Download the installer.', 'Verify the SHA-256 checksum against the official GitHub release before opening the installer.', 'Follow the installer, then open RRR Office or an individual app from the RRR Tech Limited folder in Start.'], android: ['Open the web app in Chrome on your Android device.', 'Open Chrome’s menu and tap Install app or Add to Home screen.', 'Open RRR Office from your home screen.'], linux: ['Download the AppImage.', 'Make it executable: chmod +x RRR-Office-2026-linux-x86_64.AppImage', 'Double-click it or run it from a terminal.'], mac: ['Open the web app in Safari or Chrome.', 'Safari: File → Add to Dock. Chrome/Edge: click the install icon in the address bar.', 'Install as a web app when your browser offers the option. This is not a native macOS package.'], ios: ['Open the web app in Safari.', 'Tap Share → Add to Home Screen.', 'Open RRR Office from your home screen. Let it finish loading before working offline.'] };
const dlCard = (p, icon, title, btnLabel, kind) => `<div class="card reveal" data-plat="${p}"><div class="ic">${icon}</div><h3>${title}</h3><p data-label="${p}">${esc(C.manifest[p].label)}</p>${C.manifest[p].size ? `<span class="meta">${kind} · <span data-size="${p}">${esc(C.manifest[p].size)}</span></span>` : ''}<ol style="color:var(--muted);font-size:14.5px;padding-left:18px">${steps[p].map((s) => `<li>${esc(s)}</li>`).join('')}</ol>${dlBtn(p, btnLabel, 'btn p', 'download')}</div>`;
page('download/index.html', layout({ path: '/download/', title: 'Download RRR Office 2026 Free for Windows, Android, Linux, Mac & iPhone', desc: 'Download RRR Office 2026, the free offline MS Office alternative. Windows installer, Linux AppImage and an installable web app for Android, Mac, iPhone, iPad and Chromebook.', jsonld: [SOFTWARE], body: `
<div class="page-h"><div class="wrap"><h1>Download RRR Office 2026</h1><p>Free for everyone. Version <span data-ver>${VER}</span>. Editors work offline once installed. Office AI cloud requests require internet.</p></div></div>
<section><div class="wrap">
<div class="dl">${dlCard('windows', '🪟', 'Windows 10 / 11', '⬇ Download for Windows', 'Installer')}${dlCard('android', '🤖', 'Android', 'Open web app →', '')}${dlCard('linux', '🐧', 'Linux', '⬇ Download AppImage', 'AppImage')}${dlCard('mac', '🍎', 'macOS', 'Open web app →', '')}${dlCard('ios', '📱', 'iPhone & iPad', 'Open web app →', '')}
<div class="card reveal"><div class="ic">🌐</div><h3>Any browser</h3><p>Use RRR Office in a browser with nothing to install. Supported browsers can add the web app to your home screen or desktop.</p><a class="btn o" href="/app.html" style="justify-content:center;margin-top:auto">Open web app →</a><a class="btn p" href="/app.html" data-install hidden style="justify-content:center">Install web app</a></div>
</div>
<div class="note" style="margin-top:28px">🔐 <b>Safe downloads.</b> Installers are built automatically from the public source code on GitHub, and SHA-256 checksums are published with every <a href="${REPO}/releases" rel="noopener">release</a>. Windows may show a SmartScreen notice because the installer is not code-signed yet.</div>
</div></section>` }));

// ---------- ABOUT ----------
page('about/index.html', layout({ path: '/about/', title: 'About RRR Office 2026 & Nexora Tech: a Free Office Suite from Pakistan', desc: 'RRR Office 2026 is a free, private, offline office suite by Nexora Tech: a powerful alternative to Microsoft Office for students, businesses and families.', body: `
<div class="page-h"><div class="wrap"><h1>Office software that belongs to everyone</h1><p>RRR Office 2026 is presented by Nexora Tech with one goal: give every student, teacher, shopkeeper, freelancer and business a complete office suite that is free, private and works without internet.</p></div></div>
<section><div class="wrap">
<div class="split"><div class="reveal"><h3>Why we built it</h3><p>Office software is essential for school, work and business, but subscriptions are expensive and many people work where the internet is slow or unavailable. We wanted an office suite that you can download once and use anywhere, in English or Urdu, on a laptop or a phone, without ever paying.</p><p>RRR Office 2026 brings eleven tools together: a word processor, spreadsheet, presentations, desktop publishing, a local database, code editor, data comparison, AI hub, local notebooks, calendar, contacts, tasks and email composition.</p></div>${shot('portal', 'All RRR Sheets apps')}</div>
</div></section>
<section class="band"><div class="wrap"><div class="sec-h reveal"><span class="k">What makes it different</span><h2>Free, offline, private and familiar</h2></div>
<div class="apps">
<article class="card reveal"><div class="ic">💸</div><h3>Free, forever</h3><p>No subscription, no trial and no adverts. Every core feature is free.</p></article>
<article class="card reveal"><div class="ic">📴</div><h3>Works offline</h3><p>Install it once and keep working when the internet or electricity comes and goes.</p></article>
<article class="card reveal"><div class="ic">🔒</div><h3>Private</h3><p>Ordinary editing and local conversion stay on your device. Optional cloud AI sends your prompt and selected file excerpts when you use it.</p></article>
<article class="card reveal"><div class="ic">⌨️</div><h3>Familiar</h3><p>Menus and keyboard shortcuts work the way you know from Microsoft Office: Ctrl+S, Ctrl+B, F2, F5 and more.</p></article>
<article class="card reveal"><div class="ic">📂</div><h3>Compatible</h3><p>Open and save Word, Excel and PowerPoint files, plus CSV, ODS, PDF and SQLite.</p></article>
<article class="card reveal"><div class="ic">🇵🇰</div><h3>Made in Pakistan</h3><p>Designed with Urdu right-to-left support and local needs like PKR currency formats.</p></article>
<article class="card reveal"><div class="ic">🔑</div><h3>Your own product key</h3><p>Each installation activates itself automatically with a unique Free Edition key.</p></article>
<article class="card reveal"><div class="ic">🧩</div><h3>Open source</h3><p>Built on trusted open-source technology. Anyone can review the code.</p></article>
</div></div></section>
<section><div class="wrap"><div class="prose reveal"><h2>Start with one real task</h2><p>Draft a document, check an Excel workbook or prepare a presentation in the <a href="/app.html">web workspace</a>. If you prefer working with an installed app, see the <a href="/download/">Download Center</a>. For policies and safer setup, visit the <a href="/security/">Security Center</a> and the <a href="/policies/">policy directory</a>.</p><h2>About Nexora Tech</h2><p>Nexora Tech is a Pakistani technology brand building useful, accessible software and AI tools. RRR Office 2026 is our flagship productivity product.</p><h2>Our promise</h2><ul><li>RRR Office 2026 will stay free for personal, educational and business use.</li><li>We do not sell your data. Normal editing does not upload your documents.</li><li>We listen. Every feedback message is read by our team. <a href="/contact/">Send yours</a>.</li></ul><p style="color:var(--muted);font-size:14px">Microsoft, Word, Excel, PowerPoint, Publisher and Access are trademarks of Microsoft Corporation. RRR Office 2026 is an independent product and is not affiliated with, endorsed by or sponsored by Microsoft. AI service names belong to their owners.</p></div></div></section>` }));

// ---------- PRIVACY ----------
const prose = (p, title, desc, h1, sub, inner) => page(p.slice(1) + 'index.html', layout({ path: p, title, desc, body: `<div class="page-h"><div class="wrap"><h1>${h1}</h1><p>${sub}</p></div></div><section><div class="wrap"><div class="prose">${inner}</div></div></section>` }));
prose('/privacy/', 'Privacy Policy | RRR Office 2026', 'How RRR Office 2026 and RRR Tech Limited handle data: your documents stay on your device; downloads are counted anonymously.', 'Privacy Policy', `Last updated: ${TODAY}`, `
<h2>The short version</h2><p>Normal editing and local file conversion stay on your device. If you explicitly choose cloud Office AI, your prompt and relevant excerpts are sent to the AI service. We do not sell data. We count downloads anonymously so we know which platforms people use.</p>
<h2>1. Your documents</h2><p>Files you create or open in RRR Office 2026 (documents, spreadsheets, presentations, databases and others) are stored locally on your device: in your browser's storage for the web app, or in the app's storage on desktop and mobile. Regular editing does not send these files to RRR Tech Limited. If you choose cloud Office AI, the request sends your prompt and excerpts from the files you attach.</p>
<h2>2. Download statistics</h2><p>When you click a download button, our server records: the platform you chose (for example Windows or Android), the date and time, your general device type, operating system and browser (derived from your browser's user-agent), and your country (provided by our hosting provider, Cloudflare). We do <b>not</b> store your IP address, name or any identifier that could identify you. A temporary, salted hash of your IP address is used only to prevent abuse and changes every day.</p>
<h2>3. Feedback</h2><p>If you send feedback, we store your message, your rating, the app and platform you mention, the app version, your country, and your email address only if you choose to give it. We use it to improve RRR Office and, if you gave an email, to reply to you. You can ask us to delete your feedback at any time.</p>
<h2>4. Anonymous usage statistics (optional, off by default)</h2><p>In the app under Account you can turn on “Share anonymous usage statistics”. If you do, the app sends once a day: a random installation ID, the edition (Free/Pro), platform, app version and your country. Your product key, files and personal information are never sent. You can turn it off at any time.</p>
<h2>5. Product key</h2><p>Each installation generates a product key locally on your device. It is stored on your device and is not sent to us unless you activate a future Pro licence.</p>
<h2>6. AI Hub and third-party links</h2><p>AI Hub opens third-party services (such as ChatGPT, Gemini, Claude, Grok, DeepSeek, Meta AI, Notion and AI Markaz) in your browser. Their own privacy policies apply. Office AI extracts supported file text locally. On-device answers run locally. Choosing AI Markaz sends your prompt and included file excerpts to AI Markaz for hosted inference.</p>
<h2>7. Cookies</h2><p>The public website does not use advertising or tracking cookies. The app uses your browser's local storage to save your files and settings.</p>
<h2>8. Hosting</h2><p>The website is hosted on Cloudflare and installers are hosted on GitHub. These providers may process technical data (such as IP addresses) to deliver the service securely, under their own privacy policies.</p>
<h2>9. Children</h2><p>RRR Sheets can be used by students of all ages. We do not knowingly collect personal information from children.</p>
<h2>10. Your rights and contact</h2><p>To ask about or delete any data you sent us, email <a href="mailto:admin@aimarkaz.xyz">admin@aimarkaz.xyz</a> or use the <a href="/contact/">contact form</a>. We may update this policy; the date above shows the latest version.</p>`);
prose('/terms/', 'Terms of Use | RRR Office 2026', 'Terms of use for RRR Office 2026 by RRR Tech Limited.', 'Terms of Use', `Last updated: ${TODAY}`, `
<h2>1. Agreement</h2><p>By downloading or using RRR Office 2026 (“the Software”) or this website, you agree to these terms. The Software is provided by RRR Tech Limited.</p>
<h2>2. Free use</h2><p>You may use the Free Edition of the Software for personal, educational and commercial purposes at no cost. The Software is free software licensed under the GNU General Public License version 3 (GPL-3.0); see <a href="/licenses/">Licences</a>. Nothing in these terms limits your rights under that licence.</p>
<h2>3. Your content</h2><p>You own everything you create with the Software. Because your files are stored on your device, you are responsible for keeping backups.</p>
<h2>4. Third-party services</h2><p>AI Hub and other links open services run by third parties. Using them is subject to their terms. If you buy a paid plan from a third party, you pay that provider directly; RRR Tech Limited is not responsible for those services or payments.</p>
<h2>5. Acceptable use</h2><p>Do not use the website or feedback system to send spam, malware or unlawful content, or try to disrupt or gain unauthorised access to our systems.</p>
<h2>6. Trademarks</h2><p>“RRR Office”, “RRR Tech Limited” and their logos are trademarks of RRR Tech Limited. Microsoft Office, Word, Excel, PowerPoint, Publisher and Access are trademarks of Microsoft Corporation; RRR Office is not affiliated with Microsoft.</p>
<h2>7. No warranty</h2><p>The Software is provided “as is”, without warranty of any kind. File conversion between formats may not be perfect; always check important documents.</p>
<h2>8. Limitation of liability</h2><p>To the extent permitted by law, RRR Tech Limited is not liable for any loss of data, profits or other damages arising from use of the Software or website.</p>
<h2>9. Future paid editions</h2><p>We may offer optional paid features in the future. The Free Edition will remain available, and any paid features will be clearly described before purchase.</p>
<h2>10. Changes and contact</h2><p>We may update these terms; the date above shows the latest version. Questions: <a href="mailto:admin@aimarkaz.xyz">admin@aimarkaz.xyz</a>.</p>`);

// ---------- CONTACT ----------
page('contact/index.html', layout({ path: '/contact/', title: 'Contact & Feedback | RRR Office 2026', desc: 'Send feedback, report a problem or request a feature for RRR Office 2026. Contact Nexora Tech.', body: `
<div class="page-h"><div class="wrap"><h1>Contact & feedback</h1><p>Love something? Found a bug? Need a feature? Tell us. Every message is read by the Nexora Tech team.</p></div></div>
<section><div class="wrap"><div class="split" style="align-items:start">
<div class="prose" style="margin:0"><form class="fb" id="feedback-form">
<div><label>How would you rate RRR Sheets?</label><div class="rate">${[5, 4, 3, 2, 1].map((n) => `<input type="radio" name="rating" id="r${n}" value="${n}"><label for="r${n}" title="${n} star${n > 1 ? 's' : ''}">★</label>`).join('')}</div></div>
<div><label for="fb-app">About</label><select id="fb-app" name="app"><option value="general">General</option><option value="docs">Docs</option><option value="sheets">Sheets</option><option value="slides">Slides</option><option value="publisher">Publisher</option><option value="base">Base</option><option value="developer">Developer</option><option value="compare">Data Compare</option><option value="ai">AI Hub</option><option value="notes">OneNote</option><option value="outlook">Outlook</option><option value="settings">Workspace &amp; Backup</option><option value="website">Website</option><option value="download">Download / install</option></select></div>
<div><label for="fb-plat">Device</label><select id="fb-plat" name="platform"><option value="">Detect automatically</option><option>windows</option><option>android</option><option>linux</option><option>mac</option><option>ios</option><option>web</option></select></div>
<div><label for="fb-msg">Message</label><textarea id="fb-msg" name="message" required minlength="3" maxlength="4000" placeholder="Write in English or Urdu…"></textarea></div>
<div><label for="fb-email">Email (optional, if you'd like a reply)</label><input id="fb-email" type="email" name="email" placeholder="you@example.com"></div>
<input type="text" name="website" tabindex="-1" autocomplete="off" style="position:absolute;left:-5000px" aria-hidden="true">
<button class="btn p" type="submit" style="justify-content:center">Send feedback</button><p id="fb-status" role="status" style="margin:0;color:var(--muted)"></p>
<p style="margin:0;font-size:13px;color:var(--muted)">We store your message and rating to improve RRR Sheets. See our <a href="/privacy/">Privacy Policy</a>.</p>
</form></div>
<div><div class="card"><div class="ic">✉️</div><h3>Email</h3><p><a href="mailto:admin@aimarkaz.xyz">admin@aimarkaz.xyz</a></p></div><div class="card" style="margin-top:18px"><div class="ic">🏢</div><h3>Nexora Tech</h3><p>Pakistan 🇵🇰</p></div><div class="card" style="margin-top:18px"><div class="ic">🐞</div><h3>Report a bug in the app</h3><p>Inside RRR Sheets, open the 💬 Feedback button in the top bar. It includes your app version automatically.</p></div></div>
</div></div></section>` }));

// ---------- LICENCES ----------
const LIBS = [['HyperFormula', 'GPL-3.0', 'https://github.com/handsontable/hyperformula'], ['SheetJS Community Edition', 'Apache-2.0', 'https://git.sheetjs.com/sheetjs/sheetjs'], ['Chart.js', 'MIT', 'https://www.chartjs.org'], ['docx', 'MIT', 'https://github.com/dolanmiu/docx'], ['mammoth', 'BSD-2-Clause', 'https://github.com/mwilliamson/mammoth.js'], ['PptxGenJS', 'MIT', 'https://github.com/gitbrent/PptxGenJS'], ['jsPDF', 'MIT', 'https://github.com/parallax/jsPDF'], ['html2canvas', 'MIT', 'https://github.com/niklasvh/html2canvas'], ['sql.js / SQLite', 'MIT / Public domain', 'https://github.com/sql-js/sql.js'], ['CodeMirror 6', 'MIT', 'https://codemirror.net'], ['jsdiff', 'BSD-3-Clause', 'https://github.com/kpdecker/jsdiff'], ['idb-keyval', 'Apache-2.0', 'https://github.com/jakearchibald/idb-keyval'], ['Electron', 'MIT', 'https://www.electronjs.org'], ['Capacitor', 'MIT', 'https://capacitorjs.com'], ['Workbox', 'MIT', 'https://developer.chrome.com/docs/workbox']];
page('licenses/index.html', layout({ path: '/licenses/', title: 'Licences | RRR Office 2026', desc: 'Software licences and source code for RRR Office 2026.', body: `<div class="page-h"><div class="wrap"><h1>Licences</h1><p>RRR Office 2026 is free software by RRR Tech Limited.</p></div></div><section><div class="wrap"><div class="prose">
<h2>RRR Office 2026</h2><p>Copyright © ${new Date().getFullYear()} RRR Tech Limited. RRR Office 2026 is licensed under the <a href="https://www.gnu.org/licenses/gpl-3.0.html" rel="noopener">GNU General Public License v3.0 or later</a>. You can get the complete corresponding source code at <a href="${REPO}" rel="noopener">${REPO.replace('https://', '')}</a>.</p>
<h2>Third-party components</h2><table class="cmp" style="box-shadow:none"><thead><tr><th>Component</th><th>Licence</th></tr></thead><tbody>${LIBS.map(([n, l, u]) => `<tr><td><a href="${u}" rel="noopener nofollow">${n}</a></td><td>${l}</td></tr>`).join('')}</tbody></table>
<p style="color:var(--muted);font-size:14px;margin-top:16px">Full licence texts are included in the source repository and in the installed application's resources.</p></div></div></section>` }).replace('<meta name="robots" content="index, follow, max-image-preview:large">', '<meta name="robots" content="noindex, follow">'));

prose('/security/', 'Security Center | RRR Office 2026', "How to download RRR Office safely, protect local files and report a security issue.", "Security Center", "Secure downloads, local files and responsible reporting.", "<h2>Download from the official site</h2><p>Start at our <a href=\"/download/\">Download Center</a>. Compare the version with the release notes and keep your browser and operating system up to date. If your operating system warns about an installer, do not disable its protections; contact support if you cannot verify the file.</p><h2>Keep a copy of important work</h2><p>Export important files and keep a backup outside the browser. Clearing site data can remove files saved only in this browser. If you enable cloud Office AI, review what you are sending and remove sensitive information first.</p><h2>Report a security issue</h2><p>Use <a href=\"/contact/\">Contact &amp; feedback</a>. Give us the affected version, platform and a short description. Please do not include passwords, real customer files or API keys.</p><p><a href=\"/privacy/\">Read the Privacy Policy</a></p>");
prose('/policies/', 'Policies &amp; Licences | RRR Office 2026', "Find the privacy policy, terms of use, licences and security guidance for RRR Office 2026.", "Policies &amp; Licences", "Find the policy or licence that applies to your use of RRR Office.", "<h2><a href=\"/privacy/\">Privacy Policy</a></h2><p>Learn what stays on your device and what is shared when you use optional services.</p><h2><a href=\"/terms/\">Terms of Use</a></h2><p>Read the terms for using the website and software.</p><h2><a href=\"/licenses/\">Software licences</a></h2><p>Review the project's GPL-3.0 terms and third-party component licences.</p><h2><a href=\"/security/\">Security Center</a></h2><p>Get download and file-safety guidance or report a security concern.</p>");
prose('/branding/', 'Branding | RRR Office 2026', "Official RRR Office 2026 product name, logo and Nexora Tech publisher attribution.", "Branding", "Use the product name and publisher credit consistently.", "<h2>Product and publisher</h2><p><img src=\"/icons/icon-64.png\" width=\"64\" height=\"64\" alt=\"RRR Office 2026 icon\"></p><p>The product name is <strong>RRR Office 2026</strong>. The public publisher credit is <strong>Powered by Nexora Tech</strong>. Continue to use the original RRR Office icon when referring to this product.</p><h2>Legal notices</h2><p>Marketing attribution does not change the copyright notices or software licences. See <a href=\"/licenses/\">Licences</a> and <a href=\"/terms/\">Terms of Use</a>.</p><p><a href=\"/about/\">About RRR Office</a> · <a href=\"/contact/\">Contact &amp; feedback</a></p>");
prose('/blog/', 'Office Blog | RRR Office 2026', "Practical RRR Office 2026 guides for offline work, spreadsheet compatibility and safer Office AI use.", "Office Blog", "Short guides for getting more out of your documents, spreadsheets and presentations.", "<article><h2>Before working offline, make an export</h2><p>Open a sample file first, save it, close it and reopen it on the same device. Export a separate copy into a folder you can find later. A browser profile is not a backup: clearing site data can remove work saved only in that profile. Start in the <a href=\"/app.html\">web workspace</a>.</p></article><article><h2>Check an Excel workbook before sharing it</h2><p>Work on a copy. Check formulas, number formats and filtered rows after import, then reopen the exported file in the app your recipient uses. Keep the original if the workbook uses macros, external links or critical calculations. See <a href=\"/reference/\">shortcuts and formula reference</a>.</p></article><article><h2>Share less when using Office AI</h2><p>Start with a short sample that contains no private information. Review selected text and remove names, contact details, IDs or financial records before choosing a cloud service. Read the <a href=\"/privacy/\">Privacy Policy</a> for the difference between local editing and optional cloud AI.</p></article>");

// ---------- 404 ----------
page('404.html', layout({ path: '/404', title: 'Page not found | RRR Office 2026', desc: 'This page does not exist.', body: `<div class="page-h" style="text-align:center"><div class="wrap"><h1>Page not found</h1><p style="margin:0 auto">The page you are looking for doesn't exist.</p><p style="margin-top:24px"><a class="btn p" href="/">Go home</a> <a class="btn g" href="/app.html">Open web app</a></p></div></div>` }).replace('<meta name="robots" content="index, follow, max-image-preview:large">', '<meta name="robots" content="noindex">'));

// ---------- robots + sitemap ----------
fs.writeFileSync(path.join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${SITE}/sitemap.xml\n`);
const urls = [['/', '1.0', 'weekly'], ['/download/', '0.9', 'weekly'], ['/reference/', '0.85', 'weekly'], ['/about/', '0.7', 'monthly'], ['/contact/', '0.6', 'monthly'], ['/app.html', '0.8', 'weekly'], ['/privacy/', '0.3', 'yearly'], ['/terms/', '0.3', 'yearly'], ['/security/', '0.5', 'monthly'], ['/policies/', '0.5', 'monthly'], ['/branding/', '0.5', 'monthly'], ['/blog/', '0.5', 'monthly']];
fs.writeFileSync(path.join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(([u, p, f]) => `  <url><loc>${SITE}${u}</loc><lastmod>${TODAY}</lastmod><changefreq>${f}</changefreq><priority>${p}</priority></url>`).join('\n')}\n</urlset>\n`);
console.log('site built:', fs.readdirSync(DIST).join(' '));
