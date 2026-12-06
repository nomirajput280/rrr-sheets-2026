const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

(async () => {
  const root = path.resolve(__dirname, '..');
  const read = p => fs.readFileSync(path.join(root, p), 'utf8');
  const { parseICS, buildICS } = await import('../src/core/calendar.js');
  const { BACKUP_FORMAT, BACKUP_VERSION, stringifyBackup, parseBackup, validateBackup, encryptBackup, decryptBackup } = await import('../src/core/backup.js');

  const events = parseICS([
    'BEGIN:VCALENDAR','VERSION:2.0','BEGIN:VEVENT',
    'UID:event-1@rrr-office','DTSTART:20261206T100000Z','DTEND:20261206T110000Z',
    'SUMMARY:Planning\\, review','LOCATION:Office\\; Room 2','DESCRIPTION:Line one\\nLine two',
    'END:VEVENT','END:VCALENDAR'
  ].join('\r\n'));
  assert.equal(events.length, 1);
  assert.equal(events[0].title, 'Planning, review');
  assert.equal(events[0].location, 'Office; Room 2');
  assert.equal(events[0].notes, 'Line one\nLine two');
  assert.equal(events[0].start, '2026-12-06T10:00:00.000Z');
  const roundTrip = parseICS(buildICS(events, 'Test calendar'));
  assert.equal(roundTrip.length, 1);
  assert.equal(roundTrip[0].title, events[0].title);

  const backup = { format: BACKUP_FORMAT, version: BACKUP_VERSION, product: 'RRR Office 2026', createdAt: new Date().toISOString(), files: [
    { id: 'file-1', app: 'docs', name: 'Sample', updated: Date.now(), data: { html: '<p>hello</p>', bytes: new Uint8Array([1,2,255]) } }
  ] };
  validateBackup(backup);
  const restored = parseBackup(stringifyBackup(backup));
  assert.deepEqual(Array.from(restored.files[0].data.bytes), [1,2,255]);
  const encrypted = await encryptBackup(backup, 'correct horse battery staple');
  const decrypted = await decryptBackup(encrypted, 'correct horse battery staple');
  assert.deepEqual(Array.from(decrypted.files[0].data.bytes), [1,2,255]);
  await assert.rejects(() => decryptBackup(encrypted, 'wrong password'), /Incorrect password/);
  assert.throws(() => validateBackup({ ...backup, files: [{ ...backup.files[0], app: 'unknown' }] }), /invalid file record/i);
  assert.throws(() => parseBackup('{"format":"wrong"}'), /supported RRR Office backup/i);

  const main = read('src/main.js');
  for (const id of ['notes','outlook','settings','clean','converter']) assert.match(main, new RegExp("id: '" + id + "'"));
  const pwa = read('vite.config.js');
  assert.match(pwa, /app\.html#\/notes/);
  assert.match(pwa, /app\.html#\/outlook/);
  const electron = read('electron/main.cjs');
  assert.match(electron, /'notes': \{ name: 'RRR OneNote', route: 'notes' \}/);
  require('node:child_process').execFileSync(process.execPath, ['--test', 'electron/launchers.test.cjs', 'test/unit/clean-data.test.js'], {
    cwd: require('node:path').join(__dirname, '..'), stdio: 'inherit',
  });
  assert.match(electron, /mailto:/i);
  const sheets = read('src/apps/sheets.js');
  assert.match(sheets, /Excel 2016 mode/);
  assert.match(sheets, /MODERN_FN/);
  assert.match(sheets, /compatibilityReport/);
  const notes = read('src/apps/notes.js');
  assert.match(notes, /Export notebook/);
  const outlook = read('src/apps/outlook.js');
  assert.match(outlook, /buildICS/);
  assert.match(outlook, /mailto:/);
  const developer = read('src/apps/developer.js');
  assert.match(developer, /connect-src/);
  assert.match(developer, /sandbox.*allow-scripts/);
  assert.equal(developer.includes('new Worker('), false);
  const backupUi = read('src/apps/settings.js');
  assert.match(backupUi, /Export full backup/);
  assert.match(backupUi, /Export encrypted backup/);
  assert.match(backupUi, /Restore from backup/);
  console.log('Enterprise smoke tests passed: ICS import/export, typed-array backup round-trip, invalid backup rejection, app routing and PWA/desktop registration.');
})().catch(e => { console.error(e); process.exit(1); });
