import { h, btn, toast } from '../core/ui.js';
import { prefs } from '../core/store.js';

export const AI_LINKS = [
  { name: 'AI Markaz', url: 'https://aimarkaz.xyz', color: '#0ea5a4', icon: 'AM', desc: 'Free AI tools hub: writing, images, productivity utilities and more.', tag: 'Free tools' },
  { name: 'ChatGPT', url: 'https://chatgpt.com', color: '#10a37f', icon: 'GPT', desc: 'Chat assistant for writing, ideas, summaries and code. Free tier available.', tag: 'Free tier' },
  { name: 'Grok', url: 'https://grok.com', color: '#111827', icon: 'G', desc: 'AI assistant for questions, research, writing and images. Free tier available.', tag: 'Free tier' },
  { name: 'Gemini', url: 'https://gemini.google.com', color: '#4285f4', icon: 'Ge', desc: 'AI assistant that works well with Docs, Gmail and Drive. Free with a Google account.', tag: 'Free tier' },
  { name: 'DeepSeek', url: 'https://chat.deepseek.com', color: '#4d6bfe', icon: 'DS', desc: 'Free chat assistant, strong at reasoning, maths and code.', tag: 'Free' },
  { name: 'Meta AI', url: 'https://www.meta.ai', color: '#0866ff', icon: 'M', desc: 'AI assistant for chat and image generation. Free.', tag: 'Free' },
  { name: 'Claude', url: 'https://claude.ai', color: '#d97757', icon: 'C', desc: 'AI assistant for long documents, writing and analysis. Free tier available.', tag: 'Free tier' },
  { name: 'Notion', url: 'https://www.notion.so', color: '#000000', icon: 'N', desc: 'Notes, wikis, task boards and templates. Free personal plan.', tag: 'Free plan' },
];
const PROVIDERS = {
  openai: { label: 'OpenAI (ChatGPT API)', url: 'https://api.openai.com/v1/chat/completions', model: 'gpt-4o-mini', keyUrl: 'https://platform.openai.com/api-keys' },
  xai: { label: 'xAI (Grok API)', url: 'https://api.x.ai/v1/chat/completions', model: 'grok-3-mini', keyUrl: 'https://console.x.ai' },
  gemini: { label: 'Google Gemini API', url: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions', model: 'gemini-2.0-flash', keyUrl: 'https://aistudio.google.com/apikey' },
  deepseek: { label: 'DeepSeek API', url: 'https://api.deepseek.com/chat/completions', model: 'deepseek-chat', keyUrl: 'https://platform.deepseek.com/api_keys' },
  anthropic: { label: 'Anthropic (Claude API)', url: 'https://api.anthropic.com/v1/messages', model: 'claude-3-5-haiku-latest', keyUrl: 'https://console.anthropic.com/settings/keys' },
};

async function ask(pid, key, model, prompt) {
  const p = PROVIDERS[pid];
  if (pid === 'anthropic') {
    const r = await fetch(p.url, { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' }, body: JSON.stringify({ model, max_tokens: 1024, messages: [{ role: 'user', content: prompt }] }) });
    const j = await r.json(); if (!r.ok) throw new Error(j.error?.message || r.status); return j.content?.map((c) => c.text).join('') || '';
  }
  const r = await fetch(p.url, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + key }, body: JSON.stringify({ model, messages: [{ role: 'user', content: prompt }] }) });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error?.message || j[0]?.error?.message || 'HTTP ' + r.status); return j.choices?.[0]?.message?.content || '';
}

export async function mount(view) {
  const page = h('div', { class: 'page', style: 'overflow:auto;max-width:1180px' });
  const wrap = h('div', { style: 'flex:1;overflow:auto' }, page);
  page.append(h('h1', { style: 'margin:0 0 4px' }, 'RRR AI Hub'), h('p', { class: 'muted', style: 'margin:0 0 12px' }, 'Free AI resources in one place. Click a card to open the service in your browser.'),
    h('div', { class: 'notice' }, h('b', {}, 'Important: '), 'These are third-party services, not owned by RRR Tech Limited. Most offer a free plan. If you choose a paid plan, you pay that provider directly. RRR Tech Limited charges nothing and never sees your payment details. Internet is needed for these services.',
      h('div', { dir: 'rtl', style: 'margin-top:6px' }, 'یہ بیرونی سروسز ہیں۔ اگر آپ کوئی پیڈ پلان لیتے ہیں تو ادائیگی آپ خود اسی کمپنی کو کریں گے۔ RRR Tech Limited کوئی فیس نہیں لیتی۔')));
  const grid = h('div', { class: 'ai-grid' });
  for (const a of AI_LINKS) grid.append(h('div', { class: 'ai-card' }, h('div', { class: 'top' }, h('span', { class: 'appicon', style: { background: a.color, width: '42px', height: '42px', fontSize: '14px' } }, a.icon), h('div', {}, h('b', {}, a.name), h('div', {}, h('small', { class: 'pill' }, a.tag)))), h('p', {}, a.desc), h('a', { class: 'button primary', href: a.url, target: '_blank', rel: 'noopener noreferrer', style: 'text-align:center' }, 'Open ' + a.name + ' ↗')));
  page.append(grid);

  // BYOK
  const stored = prefs.get('ai.byok', { provider: 'openai', models: {} });
  const cfg = { provider: stored.provider || 'openai', models: stored.models || {} };
  const SESSION_KEYS = 'rrr.ai.byok.keys';
  let sessionKeys = {};
  try { sessionKeys = JSON.parse(sessionStorage.getItem(SESSION_KEYS) || '{}') || {}; } catch {}
  // Migrate any previously saved browser keys into this tab's session, then remove them from persistent storage.
  if (stored.keys && Object.keys(stored.keys).length) {
    sessionKeys = { ...stored.keys, ...sessionKeys };
    try { sessionStorage.setItem(SESSION_KEYS, JSON.stringify(sessionKeys)); } catch {}
    prefs.set('ai.byok', cfg);
  }
  const persistSessionKeys = () => { try { sessionStorage.setItem(SESSION_KEYS, JSON.stringify(sessionKeys)); } catch {} };
  const pSel = h('select', {}, ...Object.entries(PROVIDERS).map(([k, p]) => h('option', { value: k }, p.label))); pSel.value = cfg.provider;
  const keyIn = h('input', { type: 'password', placeholder: 'Paste your API key (this tab only)', autocomplete: 'off', style: 'flex:1;min-width:220px' });
  const modelIn = h('input', { style: 'width:220px' });
  const keyLink = h('a', { target: '_blank', rel: 'noopener' }, 'Get a key ↗');
  const sync = () => { const p = PROVIDERS[pSel.value]; keyIn.value = sessionKeys[pSel.value] || ''; modelIn.value = cfg.models[pSel.value] || p.model; keyLink.href = p.keyUrl; };
  pSel.onchange = sync; sync();
  const save = () => { cfg.provider = pSel.value; if (keyIn.value.trim()) sessionKeys[pSel.value] = keyIn.value.trim(); else delete sessionKeys[pSel.value]; cfg.models[pSel.value] = modelIn.value.trim(); persistSessionKeys(); prefs.set('ai.byok', cfg); toast('Provider settings saved; API key stays in this tab only'); };
  const promptIn = h('textarea', { rows: 3, style: 'width:100%', placeholder: 'Ask something… e.g. "Write a formula to sum column B where column A is Lahore"' });
  const log = h('div', { class: 'chatlog' }, h('span', { class: 'muted' }, 'Answers appear here.'));
  const fallback = h('input', { type: 'checkbox' });
  const send = async () => {
    const primary = pSel.value;
    const key = keyIn.value.trim() || sessionKeys[primary];
    if (!key) return toast('Add your API key first');
    if (!navigator.onLine) return toast('You are offline');
    const q = promptIn.value.trim(); if (!q) return;
    if (log.querySelector('.muted')) log.innerHTML = '';
    log.append(h('div', { class: 'u' }, 'You: ' + q));
    const answer = h('div', {}, 'Working…'); log.append(answer); promptIn.value = '';
    const candidates = [primary];
    if (fallback.checked) for (const id of Object.keys(PROVIDERS)) if (id !== primary && sessionKeys[id]) candidates.push(id);
    const errors = [];
    for (const id of candidates) {
      const candidateKey = id === primary ? key : sessionKeys[id];
      try {
        const result = await ask(id, candidateKey, cfg.models[id] || (id === primary ? modelIn.value.trim() : '') || PROVIDERS[id].model, q);
        answer.textContent = (id === primary ? '' : 'Fallback provider: ' + PROVIDERS[id].label + '\\n\\n') + result;
        log.scrollTop = 1e9; return;
      } catch (e) { errors.push(PROVIDERS[id].label + ': ' + e.message); }
    }
    answer.textContent = 'No configured provider completed the request. ' + errors.join(' | ');
    answer.style.color = 'var(--danger)'; log.scrollTop = 1e9;
  };
  promptIn.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) send(); });
  page.append(h('div', { class: 'card' }, h('h2', { style: 'margin-top:0' }, 'Bring your own API key (optional)'),
    h("p", { class: "muted" }, "Advanced: use your own API key to chat right here. Your key stays in this tab’s session storage and is cleared when the tab session ends. It is sent directly to the provider you pick. RRR Tech Limited does not receive it. API usage is billed by the provider to your account."),
    h('div', { class: 'row' }, pSel, keyIn, h('label', {}, 'Model ', modelIn), btn('💾 Save', save), btn('🗑 Forget key', () => { delete sessionKeys[pSel.value]; persistSessionKeys(); keyIn.value = ''; toast('Key removed from this tab'); }), keyLink),
    h('div', { class: 'row', style: 'margin-top:8px' }, h('label', {}, fallback, ' Allow fallback to other configured providers (may incur provider charges; off by default).')),\n    h('div', { style: 'margin-top:10px' }, promptIn, h('div', { class: 'row', style: 'margin:6px 0' }, h('button', { class: 'primary', onclick: send }, 'Send (Ctrl+Enter)')), log)));
  view.append(wrap);
}
