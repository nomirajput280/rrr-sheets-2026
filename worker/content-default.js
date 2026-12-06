// Default site content. The admin panel can override any key (stored in D1, no redeploy needed).
import packageInfo from '../package.json' with { type: 'json' };
const { version } = packageInfo;
const GH = 'https://github.com/nomirajput280/rrr-sheets-2026/releases/download/v' + version + '/';
export const DEFAULT_CONTENT = {
  banner: { enabled: false, text: '🎉 RRR Office 2026 v3.0.0 is here: pivot tables, conditional formatting, 400+ formulas and more.', link: '/download/', linkText: 'Download free', tone: 'info' },
  manifest: {
    version,
    released: '2026-12-06',
    windows: { url: GH + 'RRR-Office-2026-Setup.exe', size: '≈ 95 MB', label: 'Windows 10 / 11 (64-bit)' },
    linux: { url: GH + 'RRR-Office-2026-linux-x86_64.AppImage', size: '≈ 120 MB', label: 'Linux AppImage (64-bit)' },
    android: { url: '/app.html', size: '', label: 'Android: install the web app' },
    mac: { url: '/app.html', size: '', label: 'macOS: install the web app (native .dmg coming soon)' },
    ios: { url: '/app.html', size: '', label: 'iPhone / iPad: Safari → Share → Add to Home Screen' },
    pwa: { url: '/app.html', size: '', label: 'Web app (any device)' },
    source: { url: 'https://github.com/nomirajput280/rrr-sheets-2026', size: '', label: 'Source code (GPL-3.0)' },
  },
  features: [
    { icon: '📝', title: 'RRR Word', text: 'Write letters, CVs, reports and books. Styles, tables, images, headers and footers, table of contents, page numbers, comments, word count. Opens and saves Word .docx and exports PDF.' },
    { icon: '📊', title: 'RRR Excel', text: '400+ Excel-compatible formulas including XLOOKUP, FILTER, SORT, UNIQUE and LET. Pivot tables, charts, conditional formatting, data validation, freeze panes and merged cells. Opens and saves .xlsx.' },
    { icon: '🎞️', title: 'RRR PowerPoint', text: 'Presentations with themes, transitions, speaker notes, a slide sorter and full-screen presenting. Exports PowerPoint .pptx, PDF and images.' },
    { icon: '🖼️', title: 'RRR Publisher', text: 'Flyers, posters, business cards, invitations, certificates and social posts from ready-made templates. Print-ready PDF, PNG and JPG.' },
    { icon: '🗄️', title: 'RRR Access', text: 'A real SQLite database like Access: tables, forms, SQL queries and saved views. Import and export CSV and .sqlite.' },
    { icon: '💻', title: 'RRR Developer', text: 'A code editor with live HTML/CSS/JS preview, console and spreadsheet macros.' },
    { icon: '⇄', title: 'Data Compare', text: 'Find every difference between two texts or two spreadsheets, highlighted, with a downloadable report.' },
    { icon: '🤖', title: 'AI Hub', text: 'One place for AI Markaz, ChatGPT, Grok, Gemini, DeepSeek, Meta AI, Claude and Notion. Free plans open directly; any paid plan is paid by you to that provider.' },
  ],
  faq: [
    { q: 'Is RRR Excel 2026 really free?', a: 'Yes. Every app is free to use, with no account, no trial period and no adverts.' },
    { q: 'Does it work without internet?', a: 'Yes. The desktop and Android apps work fully offline. The web app also works offline after your first visit.' },
    { q: 'Can I open my Microsoft Word, Excel and PowerPoint files?', a: 'Yes. RRR Word opens and saves .docx, RRR Excel opens and saves .xlsx, .xls, .ods and .csv, and RRR PowerPoint saves .pptx. Very complex layouts and macros may not look exactly the same.' },
    { q: 'Where are my files stored?', a: 'On your own device. Your documents are not uploaded to our servers.' },
    { q: 'Which devices are supported?', a: 'Windows 10/11, Linux, Android 7+, and any modern browser on macOS, iPhone, iPad and Chromebook (as an installable web app).' },
    { q: 'Windows shows a SmartScreen warning. Is it safe?', a: 'Windows can warn when an installer has an unfamiliar publisher or file reputation. Download from the official release and check its SHA-256 checksum. If your security software blocks the file, contact RRR Tech support.' },
    { q: 'What is the product key for?', a: 'Every installation gets its own free product key automatically. It activates the Free Edition and will be used for future Pro features. You never need to type it.' },
    { q: 'Do the AI tools cost money?', a: 'AI Hub links to each provider\'s own website. Their free plans are free; if you choose a paid plan, you pay that provider directly. RRR Tech Limited never charges you.' },
  ],
  stats: { showDownloadCount: false },
  seo: { googleMeta: '', googleFile: '', bingMeta: '', indexNowKey: '2471937e739df8acbff41237c4df789a' },
};
