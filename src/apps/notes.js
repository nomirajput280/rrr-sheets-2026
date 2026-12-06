import { h, btn, fileBar, download, pickFile, toast, prompt } from '../core/ui.js';

const newPage = (title = 'New page') => ({ id: crypto.randomUUID?.() || String(Date.now()) + Math.random(), title, body: '', tags: [], updated: Date.now() });
const fresh = () => ({ schema: 1, pages: [{ ...newPage('Welcome'), body: 'Welcome to RRR OneNote. Create pages, add tags, and keep your notes on this device.' }] });

export async function mount(view, params) {
  let name = 'My notebook';
  let book = fresh();
  let active = book.pages[0].id;
  let timer = null;
  const shell = h('div', { class: 'notes-shell' });
  const sidebar = h('aside', { class: 'notes-sidebar' });
  const main = h('section', { class: 'notes-main' });
  const list = h('div', { class: 'notes-list' });
  const title = h('input', { class: 'notes-title', placeholder: 'Page title', 'aria-label': 'Page title' });
  const tags = h('input', { class: 'notes-tags', placeholder: 'Tags, separated by commas', 'aria-label': 'Tags' });
  const body = h('textarea', { class: 'notes-body', placeholder: 'Start writing your notes…', spellcheck: 'true' });
  const status = h('small', { class: 'muted', role: 'status' }, 'Saved locally on this device');
  const current = () => book.pages.find(p => p.id === active) || book.pages[0];
  const persist = async () => {
    clearTimeout(timer);
    try { await fb.save(true); status.textContent = 'Saved locally · ' + new Date().toLocaleTimeString(); }
    catch (e) { status.textContent = 'Save failed: ' + e.message; }
  };
  const schedule = () => { status.textContent = 'Saving…'; clearTimeout(timer); timer = setTimeout(persist, 650); };
  function renderList() {
    list.innerHTML = '';
    for (const p of book.pages) {
      list.append(h('button', { class: 'notes-page' + (p.id === active ? ' on' : ''), type: 'button', onclick: () => { flush(); active = p.id; renderEditor(); renderList(); } },
        h('b', {}, p.title || 'Untitled page'),
        h('small', {}, (p.tags || []).join(' · ') || (p.body || '').slice(0, 60) || 'Empty page')));
    }
  }
  function renderEditor() {
    const p = current(); if (!p) return;
    title.value = p.title || ''; tags.value = (p.tags || []).join(', '); body.value = p.body || '';
    status.textContent = 'Saved locally on this device';
  }
  function flush() {
    const p = current(); if (!p) return;
    p.title = title.value.trim() || 'Untitled page';
    p.tags = tags.value.split(',').map(x => x.trim()).filter(Boolean).slice(0, 20);
    p.body = body.value; p.updated = Date.now();
  }
  for (const el of [title, tags, body]) el.addEventListener('input', () => { flush(); renderList(); schedule(); });
  const fb = fileBar('notes', {
    getName: () => name, setName: n => { name = n; },
    serialize: () => { flush(); return structuredClone(book); },
    deserialize: d => { book = d?.schema === 1 && Array.isArray(d.pages) ? d : fresh(); active = book.pages[0]?.id; renderList(); renderEditor(); },
    newDoc: () => { book = fresh(); active = book.pages[0].id; renderList(); renderEditor(); },
  });
  sidebar.append(h('div', { class: 'notes-side-head' }, h('b', {}, 'Notebook pages'), btn('+ Page', async () => {
    flush(); const p = newPage('New page'); book.pages.push(p); active = p.id; renderList(); renderEditor(); await persist(); title.focus();
  })), list,
  h('div', { class: 'notes-side-actions' },
    btn('Import .md/.txt', async () => { const f = await pickFile('.md,.markdown,.txt','text'); if (!f) return; const p = newPage(f.name.replace(/\.[^.]+$/,'')); p.body = f.data; book.pages.push(p); active = p.id; renderList(); renderEditor(); await persist(); }),
    btn('Export notebook', () => { flush(); const md = book.pages.map(p => '# ' + p.title + '\n\n' + (p.tags?.length ? p.tags.map(t => '#' + t).join(' ') + '\n\n' : '') + p.body).join('\n\n---\n\n'); download((name || 'notebook') + '.md', md, 'text/markdown'); }),
    btn('Delete page', async () => { if (book.pages.length < 2) return toast('Keep at least one page in a notebook'); if (!confirm('Delete this page permanently?')) return; book.pages = book.pages.filter(p => p.id !== active); active = book.pages[0].id; renderList(); renderEditor(); await persist(); }, 'Delete selected page', 'danger')));
  main.append(h('div', { class: 'notes-toolbar' }, h('div', {}, h('h2', {}, 'RRR OneNote'), h('small', { class: 'muted' }, 'Private, local-first notebook')), status),
    h('div', { class: 'notes-editor' }, title, tags, body));
  shell.append(sidebar, main); view.append(fb.bar, shell);
  renderList(); renderEditor();
  if (params.get('id')) await fb.openId(params.get('id'));
  return () => { flush(); clearTimeout(timer); fb.save(true).catch(() => {}); fb.bar._cleanup(); };
}
