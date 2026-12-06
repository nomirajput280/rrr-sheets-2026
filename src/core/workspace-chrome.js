import { h } from './ui.js';

// Categorize existing wired commands. No editor buttons are recreated or rebound.
const GROUPS = {
  docs: { File: ['File'], Home: ['Edit', 'Styles', 'Font', 'Paragraph'], Insert: ['Insert'], Layout: ['Layout'], Review: ['Review'] },
  sheets: { File: ['File', 'Compatibility'], Home: ['Edit', 'Font', 'Align', 'Number', 'Styles', 'Cells'], Insert: ['Insert'], Formulas: ['Formulas'], Data: ['Data'], View: ['View'] },
  slides: { File: ['File'], Home: ['Edit', 'Slide'], Insert: ['Insert'], Design: ['Layout', 'Design'], Animations: ['Animate'] },
  publisher: { File: ['File'], Home: ['Edit', 'Page'], Insert: ['Insert'], Design: ['Design'] },
  base: { File: ['Database'], Create: ['Create'] },
  developer: { Home: ['Mode'], Run: ['Run'], Project: ['Project'] },
  compare: { Compare: ['Mode'], Report: ['Report'] },
};
const UR = { All: 'تمام', File: 'فائل', Home: 'ہوم', Insert: 'شامل کریں', Layout: 'لے آؤٹ', Review: 'جائزہ', Formulas: 'فارمولے', Data: 'ڈیٹا', View: 'دیکھیں', Design: 'ڈیزائن', Animations: 'اینیمیشن', Create: 'بنائیں', Run: 'چلائیں', Project: 'پروجیکٹ', Compare: 'موازنہ', Report: 'رپورٹ' };
const INSTALLABLE = new Set([...Object.keys(GROUPS), 'clean', 'converter']);
const rtl = () => document.documentElement.lang === 'ur';

export function installWorkspaceChrome(view, app, apps, t) {
  if (!INSTALLABLE.has(app.id)) return;
  view.style.setProperty('--workspace-accent', app.color);
  view.classList.add('has-workspace-chrome');
  const ribbon = view.querySelector(':scope > .ribbon');
  const currentGroups = ribbon ? [...ribbon.querySelectorAll(':scope > .tb-group')].map(node =>
    ({ node, label: node.querySelector('.tb-label')?.textContent.trim() })) : [];
  const tools = h('div', { class: 'workspace-chrome' });
  const picker = h('select', { class: 'workspace-app-picker', 'aria-label': t('workspaceApps'), title: t('workspaceApps') },
    ...apps.filter(a => INSTALLABLE.has(a.id)).map(a => h('option', { value: a.id, selected: a.id === app.id }, t(a.id))));
  picker.addEventListener('change', () => { location.hash = '/' + picker.value; });

  if (currentGroups.length && GROUPS[app.id]) {
    const categories = new Map([['All', null]]);
    for (const [category, labels] of Object.entries(GROUPS[app.id])) {
      if (currentGroups.some(({ label }) => labels.includes(label))) categories.set(category, labels);
    }
    const bar = h('div', { class: 'workspace-commands', role: 'group', 'aria-label': t('workspaceCommands') });
    ribbon.id = 'workspace-ribbon';
    ribbon.classList.add('workspace-ribbon');
    const name = category => (rtl() && UR[category]) || category;
    const buttons = [];
    const compact = h('select', {
      class: 'workspace-command-picker', 'aria-label': t('workspaceCommands'), 'aria-controls': ribbon.id,
    }, [...categories.keys()].map(category => h('option', { value: category }, name(category))));
    function choose(category) {
      const labels = categories.get(category);
      for (const item of buttons) item.setAttribute('aria-pressed', String(item.dataset.commandCategory === category));
      for (const { node, label } of currentGroups) node.hidden = labels !== null && !labels.includes(label);
      ribbon.scrollLeft = 0;
      compact.value = category;
    }
    compact.addEventListener('change', () => choose(compact.value));
    for (const category of categories.keys()) {
      const button = h('button', {
        type: 'button', class: 'workspace-command', 'aria-controls': ribbon.id,
        'data-command-category': category, 'aria-pressed': String(category === 'All'),
        onclick: () => choose(category),
      }, name(category));
      buttons.push(button);
      bar.append(button);
    }
    tools.append(bar, compact, picker);
    ribbon.before(tools);
  } else {
    tools.append(h('span', { class: 'workspace-tool-label' }, t(app.id)), picker);
    view.prepend(tools);
  }
}

