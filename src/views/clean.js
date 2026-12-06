import { LIMITS, readDelimited, cleanRows, writeCsv } from '../core/clean-data.js';

export const cleanView = () => `
<section aria-labelledby="clean-title" style="max-width:1000px;margin:24px auto;padding:0 16px">
  <header><p class="muted">RRR OFFICE · DATA TOOLS</p><h1 id="clean-title">Data Cleaning</h1>
    <p>Trim extra spaces, remove empty rows and deduplicate tabular data. Processing stays on this device.</p></header>
  <form data-clean-form>
    <p><label>Choose a CSV, TSV, XLSX or ODS file (up to 5 MiB)<br><input type="file" name="source" accept=".csv,.tsv,.xlsx,.ods"></label></p>
    <p><label>Or paste delimited data<br><textarea name="input" rows="5" style="width:100%;max-width:70ch" placeholder="Name,Department"></textarea></label></p>
    <fieldset>
      <legend>Cleanup options</legend>
      <label>Text separator <select name="separator"><option value="auto">Automatic (comma; tab for TSV)</option><option value="comma">Comma</option><option value="tab">Tab</option><option value="semicolon">Semicolon</option></select></label>
      <p><label><input type="checkbox" name="headers" checked> First row is a header</label></p>
      <p><label><input type="checkbox" name="trim" checked> Trim cell edges</label></p>
      <p><label><input type="checkbox" name="blank" checked> Remove empty rows</label></p>
      <p><label><input type="checkbox" name="duplicates"> Remove exact duplicate rows</label></p>
    </fieldset>
    <p><button type="submit" class="primary">Clean and preview</button>
       <button type="button" class="tb" data-clean-download disabled>Download cleaned CSV</button></p>
  </form>
  <p role="status" data-clean-status></p>
  <p class="muted">Workbook imports use the first sheet and its displayed values. CSV export does not preserve formulas, formatting or additional sheets.</p>
  <div data-clean-preview style="overflow:auto;max-width:100%"></div>
</section>`;

export function mountClean(container) {
  if (!container.querySelector('[data-clean-form]')) container.innerHTML = cleanView();
  const form = container.querySelector('[data-clean-form]');
  const { elements } = form;
  const status = container.querySelector('[data-clean-status]');
  const preview = container.querySelector('[data-clean-preview]');
  const save = container.querySelector('[data-clean-download]');
  let result, name = 'data', revision = 0;
  const reset = () => {
    revision++; result = null; status.textContent = ''; preview.replaceChildren(); save.disabled = true;
  };
  form.addEventListener('input', reset);
  elements.source.addEventListener('change', () => { if (elements.source.files.length) elements.input.value = ''; });
  elements.input.addEventListener('input', () => { if (elements.input.value) elements.source.value = ''; });
  const submit = form.querySelector('[type=submit]');
  form.addEventListener('submit', async (event) => {
    event.preventDefault(); reset();
    const id = revision;
    submit.disabled = true;
    status.textContent = 'Processing…';
    try {
      const file = elements.source.files[0];
      name = file?.name.replace(/\.[^.]*$/, '') || 'data';
      const ext = file?.name.split('.').pop().toLowerCase();
      if (file && !['csv', 'tsv', 'xlsx', 'ods'].includes(ext)) throw new Error('Choose CSV, TSV, XLSX or ODS.');
      if ((file ? file.size : new Blob([elements.input.value]).size) > LIMITS.bytes) throw new Error('Choose data under 5 MiB.');
      const headers = elements.headers.checked;
      const options = { headers, trim: elements.trim.checked, blank: elements.blank.checked, duplicates: elements.duplicates.checked };
      let rows;
      if (ext === 'xlsx' || ext === 'ods') {
        const xlsx = await import('xlsx');
        const book = xlsx.read(await file.arrayBuffer(), { type: 'array', sheetRows: LIMITS.rows + 1, sheets: 0 });
        const sheet = book.Sheets[book.SheetNames[0]];
        if (!sheet || !sheet['!ref']) throw new Error('The workbook does not contain a readable first sheet.');
        const range = xlsx.utils.decode_range(sheet['!fullref'] || sheet['!ref']);
        const height = range.e.r - range.s.r + 1, width = range.e.c - range.s.c + 1;
        if (height > LIMITS.rows || width > LIMITS.columns || height * width > LIMITS.cells) throw new Error('This worksheet is too large to clean here.');
        rows = xlsx.utils.sheet_to_json(sheet, { header: 1, raw: false, defval: '', blankrows: true });
      } else {
        const delimiter = { comma: ',', tab: '\t', semicolon: ';' }[elements.separator.value] || (ext === 'tsv' ? '\t' : ',');
        rows = readDelimited(file ? await file.text() : elements.input.value, delimiter);
      }
      if (revision !== id || !form.isConnected) return;
      if (!rows.length) throw new Error('Choose a file or paste data first.');
      const cleaned = cleanRows(rows, options);
      const { stats } = cleaned;
      status.textContent = `${stats.output} of ${stats.input} data rows kept · ${stats.blank} empty · ${stats.duplicates} duplicate · ${stats.trimmed} cells trimmed. Showing up to 25 rows and 25 columns.`;
      const table = document.createElement('table');
      table.className = 'table';
      const body = table.createTBody();
      cleaned.rows.slice(0, 25).forEach((row, i) => {
        const tr = body.insertRow();
        for (const value of row.slice(0, 25)) {
          const td = document.createElement(headers && i === 0 ? 'th' : 'td');
          if (td.tagName === 'TH') td.scope = 'col';
          td.textContent = value;
          tr.append(td);
        }
      });
      preview.append(table);
      result = cleaned.rows;
      save.disabled = !result.length;
    } catch (e) {
      if (revision === id) status.textContent = e.message || 'Could not process this file.';
    } finally {
      submit.disabled = false;
    }
  });
  save.addEventListener('click', () => {
    if (!result) return;
    const url = URL.createObjectURL(new Blob(['\uFEFF', writeCsv(result)], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url; link.download = name + '-cleaned.csv'; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  });
}
