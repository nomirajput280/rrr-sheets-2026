const dict = {
  en: {
    home: 'Home', download: 'Download', about: 'About', new: 'New', open: 'Open', save: 'Save', saved: 'Saved',
    cancel: 'Cancel', delete: 'Delete', noFiles: 'No saved files yet.', recent: 'Recent files', apps: 'Apps',
    welcome: 'Good to see you', tagline: 'Free office suite. Works offline. Your files stay on your device.',
    docs: 'RRR Word', sheets: 'RRR Excel', slides: 'RRR PowerPoint', publisher: 'RRR Publisher', base: 'RRR Access',
    developer: 'RRR Developer', compare: 'RRR Data Compare', ai: 'RRR AI Hub', 'ai-office': 'RRR AI Office',
    clean: 'RRR Data Cleaning', converter: 'RRR File Converter',
    cleanD: 'Clean and export tabular data', converterD: 'Convert supported local files', workspaceApps: 'Switch application', workspaceCommands: 'Command categories',
    notes: 'RRR OneNote', outlook: 'RRR Outlook', settings: 'Workspace & Backup',
    docsD: 'Documents, letters, reports', sheetsD: 'Spreadsheets, formulas, charts', slidesD: 'Presentations and slideshows',
    publisherD: 'Flyers, posters, cards', baseD: 'Local database with SQL', developerD: 'Code editor, live preview, macros',
    compareD: 'Compare text, CSV and Excel files', aiD: 'Free AI tools in one place', 'ai-officeD': 'Office-aware AI, file conversations and conversion',
    notesD: 'Private notebooks, pages, tags and Markdown export', outlookD: 'Offline calendar, tasks, contacts and email compose',
    settingsD: 'Backup, restore, privacy and local storage',
    install: 'Install app', offlineReady: 'Ready to work offline', search: 'Search files…',
  },
  ur: {
    home: 'ہوم', download: 'ڈاؤن لوڈ', about: 'تعارف', new: 'نیا', open: 'کھولیں', save: 'محفوظ کریں', saved: 'محفوظ ہو گیا',
    cancel: 'منسوخ', delete: 'حذف کریں', noFiles: 'ابھی کوئی فائل محفوظ نہیں۔', recent: 'حالیہ فائلیں', apps: 'ایپس',
    welcome: 'خوش آمدید', tagline: 'مفت آفس سوٹ۔ آف لائن چلتا ہے۔ آپ کی فائلیں آپ کے ڈیوائس پر رہتی ہیں۔',
    docs: 'RRR ورڈ', sheets: 'RRR ایکسل', slides: 'RRR پاورپوائنٹ', publisher: 'RRR پبلشر', base: 'RRR ایکسس',
    developer: 'RRR ڈویلپر', compare: 'RRR ڈیٹا موازنہ', ai: 'RRR اے آئی ہب', 'ai-office': 'RRR اے آئی آفس',
    clean: 'RRR ڈیٹا کی صفائی', converter: 'RRR فائل کنورٹر',
    cleanD: 'جدولی ڈیٹا صاف اور ایکسپورٹ کریں', converterD: 'معاون لوکل فائلیں تبدیل کریں', workspaceApps: 'ایپ تبدیل کریں', workspaceCommands: 'کمانڈ کی قسمیں',
    notes: 'RRR ون نوٹ', outlook: 'RRR آؤٹ لک', settings: 'ورک اسپیس اور بیک اپ',
    docsD: 'دستاویزات، خطوط، رپورٹس', sheetsD: 'اسپریڈشیٹ، فارمولے، چارٹس', slidesD: 'پریزنٹیشنز اور سلائیڈ شو',
    publisherD: 'فلائر، پوسٹر، کارڈز', baseD: 'SQL کے ساتھ لوکل ڈیٹا بیس', developerD: 'کوڈ ایڈیٹر، لائیو پریویو، میکرو',
    compareD: 'ٹیکسٹ، CSV اور ایکسل کا موازنہ', aiD: 'مفت اے آئی ٹولز ایک جگہ', 'ai-officeD': 'آفس سے متعلق اے آئی، فائل گفتگو اور کنورژن',
    notesD: 'نجی نوٹس، صفحات، ٹیگز اور مارک ڈاؤن ایکسپورٹ', outlookD: 'آف لائن کیلنڈر، کام، رابطے اور ای میل',
    settingsD: 'بیک اپ، بحالی، پرائیویسی اور لوکل اسٹوریج',
    install: 'ایپ انسٹال کریں', offlineReady: 'آف لائن کام کے لیے تیار', search: 'فائلیں تلاش کریں…',
  },
};
export let lang = localStorage.getItem('rrr.lang') || 'en';
export function t(k) { return (dict[lang] && dict[lang][k]) || dict.en[k] || k; }
export function setLang(l) {
  lang = l; localStorage.setItem('rrr.lang', l);
  document.documentElement.lang = l;
  document.querySelectorAll('[data-i18n]').forEach((el) => (el.textContent = t(el.dataset.i18n)));
}
