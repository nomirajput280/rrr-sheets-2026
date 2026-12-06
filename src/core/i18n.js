const dict = {
  en: {
    home: 'Home', download: 'Download', about: 'About', new: 'New', open: 'Open', save: 'Save', saved: 'Saved',
    cancel: 'Cancel', delete: 'Delete', noFiles: 'No saved files yet.', recent: 'Recent files', apps: 'Apps',
    welcome: 'Good to see you', tagline: 'Free office suite. Works offline. Your files stay on your device.',
    docs: 'RRR Word', sheets: 'RRR Excel', slides: 'RRR PowerPoint', publisher: 'RRR Publisher', base: 'RRR Access',
    developer: 'RRR Developer', compare: 'RRR Data Compare', ai: 'RRR AI Hub',
    docsD: 'Documents, letters, reports', sheetsD: 'Spreadsheets, formulas, charts', slidesD: 'Presentations and slideshows',
    publisherD: 'Flyers, posters, cards', baseD: 'Local database with SQL', developerD: 'Code editor, live preview, macros',
    compareD: 'Compare text, CSV and Excel files', aiD: 'Free AI tools in one place',
    install: 'Install app', offlineReady: 'Ready to work offline', search: 'Search files…',
  },
  ur: {
    home: 'ہوم', download: 'ڈاؤن لوڈ', about: 'تعارف', new: 'نیا', open: 'کھولیں', save: 'محفوظ کریں', saved: 'محفوظ ہو گیا',
    cancel: 'منسوخ', delete: 'حذف کریں', noFiles: 'ابھی کوئی فائل محفوظ نہیں۔', recent: 'حالیہ فائلیں', apps: 'ایپس',
    welcome: 'خوش آمدید', tagline: 'مفت آفس سوٹ۔ آف لائن چلتا ہے۔ آپ کی فائلیں آپ کے ڈیوائس پر رہتی ہیں۔',
    docs: 'RRR ورڈ', sheets: 'RRR ایکسل', slides: 'RRR پاورپوائنٹ', publisher: 'RRR پبلشر', base: 'RRR ایکسس',
    developer: 'RRR ڈویلپر', compare: 'RRR ڈیٹا موازنہ', ai: 'RRR اے آئی ہب',
    docsD: 'دستاویزات، خطوط، رپورٹس', sheetsD: 'اسپریڈشیٹ، فارمولے، چارٹس', slidesD: 'پریزنٹیشنز اور سلائیڈ شو',
    publisherD: 'فلائر، پوسٹر، کارڈز', baseD: 'SQL کے ساتھ لوکل ڈیٹا بیس', developerD: 'کوڈ ایڈیٹر، لائیو پریویو، میکرو',
    compareD: 'ٹیکسٹ، CSV اور ایکسل کا موازنہ', aiD: 'مفت اے آئی ٹولز ایک جگہ',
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
