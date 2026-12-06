export const HOME_FAQ = [
  { q:'Do I need to pay or sign in?', a:'No account or payment is required for the free RRR Office core editors. Optional external services may have their own accounts and terms.' },
  { q:'Can I install RRR Office on my device?', a:'Windows has a suite installer and Linux has an AppImage. Android, iPhone, iPad, macOS and Chromebook can use the web app. Check the Download page for installation options.' },
  { q:'Can I work offline?', a:'The desktop editors work offline. On web, open the app and let it finish downloading before working offline. Online AI and external services need a connection.' },
  { q:'Will all Microsoft Office and LibreOffice files look the same?', a:'RRR Docs supports DOCX, RRR Sheets supports formats including XLSX and ODS, and RRR Slides exports PPTX. Test important files before switching: complex layouts, macros and advanced features are not guaranteed to carry over.' },
  { q:'Where does my work go?', a:'Regular editing and local conversion run on your device. If you choose cloud Office AI, your prompt and relevant file excerpts are sent to the service. Export backups before clearing browser data.' },
];
const APPS = [
  ['docs','D','doc','RRR Docs','Documents','Write letters, reports and CVs. Open and save DOCX, or export to PDF.','create'],
  ['sheets','S','sheet','RRR Sheets','Spreadsheets','Build workbooks with formulas, charts and pivot tables. Import and export XLSX, ODS and CSV.','create data'],
  ['slides','P','slide','RRR Slides','Presentations','Build and present decks with themes and speaker notes. Export to PPTX or PDF.','create'],
  ['publisher','Pb','publish','RRR Publisher','Publishing','Design flyers, cards and certificates from templates, then export your work.','create'],
  ['base','B','base','RRR Base','Databases','Work with local SQLite tables, forms, saved views and queries.','data'],
  ['compare','≠','compare','Data Compare','Compare files','Inspect differences between text or spreadsheet files and download a report.','data'],
  ['clean','✓','sheet','Data Cleaning','Prepare tables','Preview and clean spreadsheet data before exporting a new copy.','data'],
  ['converter','⇄','publish','File Converter','Convert files','Convert supported documents, text and spreadsheets on your device.','data'],
  ['developer','&lt;/&gt;','dev','RRR Developer','Code workspace','Edit HTML, CSS and JavaScript and see the result in a live preview.','utilities'],
  ['notes','N','publish','RRR Notes','Notebooks','Keep personal notes organized in local notebooks.','utilities'],
  ['outlook','O','doc','RRR Outlook','Personal organizer','Manage local contacts, calendar entries and drafts. Not an email hosting service.','utilities'],
  ['ai-office','✦','base','Office AI','Office assistant','Get help with formulas, drafts, outlines and supported files. Cloud mode needs internet.','utilities'],
  ['ai','AI','dev','AI Hub','AI services','Find external AI tools. Each provider sets its own accounts, limits and pricing.','utilities'],
];
const workspace = id => '/app.html#/' + id;
const icon = ([, mark, tone]) => `<span class="suite-icon tone-${tone}" aria-hidden="true">${mark}</span>`;
const card = (app) => {
  const [id,,, title, label, desc, tags] = app;
  return `<article class="catalog-card" data-catalog-tags="${tags}"><div class="catalog-meta">${icon(app)}<span>${label}</span></div><h3>${title}</h3><p>${desc}</p><a href="${workspace(id)}" aria-label="Open ${title}">Open app <span aria-hidden="true">↗</span></a></article>`;
};
const FEATURES = [
  ['docs','Write','Make your next draft a document','Use headings, tables, images and right-to-left editing for English and Urdu documents.','Docs'],
  ['sheets','Analyze','Turn rows into answers','Calculate with familiar formulas, summarize with pivot tables and chart what matters.','Sheets'],
  ['slides','Present','Give your ideas room to breathe','Make a deck with themes and speaker notes, then present it full screen.','Slides'],
];
export function buildHomepage({ version, esc, shot }) {
  return `
<section class="suite-hero" aria-labelledby="site-title"><div class="wrap suite-hero-grid">
  <div class="suite-intro">
    <p class="suite-tag"><span aria-hidden="true">✦</span> RRR OFFICE 2026 <span class="tag-separator"></span> <span data-ver>${esc(version)}</span></p>
    <h1 id="site-title">Your work.<br><span>Your workspace.</span></h1>
    <p class="suite-lead">Write documents, work with data and create presentations in one free office suite. Start in your browser or install RRR Office on your computer.</p>
    <div class="cta"><a class="btn p" href="/app.html">Open web app <span aria-hidden="true">↗</span></a><a id="rec-dl" class="btn o" href="/download/"><span>Download Office</span> <span aria-hidden="true">↓</span></a></div>
    <ul class="suite-points" aria-label="What’s included"><li>Free core apps</li><li>No account required</li><li>Offline editors</li></ul>
  </div>
  <figure class="suite-showcase">
    <div class="suite-window"><div class="window-label"><span class="window-dots" aria-hidden="true"><i></i><i></i><i></i></span><span>RRR Sheets</span><span aria-hidden="true">✦</span></div>
      <img src="/shots/sheets.webp" alt="RRR Sheets workspace with a workbook and chart" width="1400" height="860" fetchpriority="high" decoding="async"></div>
    <div class="showcase-modules" aria-hidden="true">${APPS.slice(0,5).map(icon).join('')}</div>
  </figure>
</div></section>
<nav class="suite-jump" aria-label="On this page"><div class="wrap">
  <a href="#apps">All apps</a><a href="#features">What you can do</a><a href="#compare">Compatibility</a><a href="#download">Get started</a><a href="#faq">FAQ</a>
</div></nav>
<section class="suite-section" id="apps"><div class="wrap">
  <div class="suite-section-head"><p class="suite-kicker">App catalog</p><h2>Pick the right tool for the job</h2><p>Jump into a single app or open the whole workspace.</p></div>
  <div class="catalog-controls" role="group" aria-label="Filter apps" hidden><button type="button" data-catalog-filter="all" aria-pressed="true">All apps</button><button type="button" data-catalog-filter="create" aria-pressed="false">Create</button><button type="button" data-catalog-filter="data" aria-pressed="false">Work with data</button><button type="button" data-catalog-filter="utilities" aria-pressed="false">Office tools &amp; AI</button></div><p class="sr-only" id="catalog-count" role="status"></p>
  <div class="catalog-grid">${APPS.map(card).join('')}</div>
</div></section>
<section class="suite-section suite-tint" id="features"><div class="wrap">
  <div class="suite-section-head"><p class="suite-kicker">Everyday work</p><h2>From first draft to finished work</h2><p>Real views from the RRR Office editors.</p></div>
  <div class="suite-feature-grid">${FEATURES.map(([id, label, title, desc, app]) => `<article class="suite-feature">${shot(id, 'Screenshot of the RRR ' + app + ' editor')}<div><p class="suite-kicker">${label}</p><h3>${title}</h3><p>${desc}</p><a href="${workspace(id)}">Open RRR ${app} ↗</a></div></article>`).join('')}</div>
  <aside class="suite-ai"><span class="suite-icon tone-base" aria-hidden="true">✦</span><div><h3>Stuck on a formula or a first draft?</h3><p>Get help with formulas, outlines and supported files. Choose on-device help or an online AI service.</p></div><a class="btn o" href="${workspace('ai-office')}">Try Office AI ↗</a></aside>
</div></section>
<section class="suite-section" id="compare"><div class="wrap">
  <div class="suite-section-head"><p class="suite-kicker">File compatibility</p><h2>Keep working with familiar files</h2><p>RRR Office is independent from Microsoft and LibreOffice. Check how an important file looks and works before switching.</p></div>
  <div class="format-cards">
    <article><p class="suite-kicker">Word documents</p><h3>DOCX</h3><p>Open and save Word documents. Export PDFs from RRR Docs.</p></article>
    <article><p class="suite-kicker">Excel &amp; Calc workbooks</p><h3>XLSX · ODS · CSV</h3><p>Open, edit and export common spreadsheet formats in RRR Sheets.</p></article>
    <article><p class="suite-kicker">PowerPoint presentations</p><h3>PPTX export</h3><p>Build a deck in RRR Slides and export it as PPTX or PDF.</p></article>
  </div><p class="suite-compat-note">Exact formatting, macro execution and advanced features are not guaranteed.</p>
</div></section>
<section class="suite-section" id="download"><div class="wrap"><div class="suite-install">
  <div><p class="suite-kicker">Free edition</p><h2>Start on the device you have</h2><p>Install the desktop suite on Windows or Linux. Use the web app on Android, iPhone, iPad, Mac or Chromebook.</p></div>
  <div class="cta"><a class="btn p" href="/download/">View install options ↓</a><a class="btn o" href="/app.html">Open web app ↗</a><a class="btn o" href="/app.html" data-install hidden>Install web app</a></div>
</div></div></section>
<section class="suite-section suite-tint" id="faq"><div class="wrap">
  <div class="suite-section-head"><p class="suite-kicker">Help &amp; resources</p><h2>Frequently asked questions</h2></div>
  <div class="faq">${HOME_FAQ.map(f => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}</div>
  <div class="suite-help-links"><a href="/reference/">Keyboard shortcuts &amp; formulas ↗</a><a href="/contact/">Contact &amp; feedback ↗</a></div>
</div></section>`;
}
