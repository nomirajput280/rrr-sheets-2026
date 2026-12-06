import { listFiles, loadFile, saveFile, uid } from './store.js';

export const BACKUP_FORMAT = 'rrr-office-backup';
export const BACKUP_VERSION = 1;
const MAX_FILES = 10000;
const MAX_BYTES = 100 * 1024 * 1024;

const allowedApps = new Set(['docs','sheets','slides','publisher','base','developer','compare','ai','notes','outlook']);

function encodeValue(_key, value) {
  if (value instanceof Uint8Array) return { __rrr_type: 'Uint8Array', data: Array.from(value) };
  if (value instanceof ArrayBuffer) return { __rrr_type: 'ArrayBuffer', data: Array.from(new Uint8Array(value)) };
  if (typeof Blob !== 'undefined' && value instanceof Blob) throw new Error('Blob attachments are not yet supported in portable backups. Export them separately first.');
  return value;
}
function decodeValue(_key, value) {
  if (!value || typeof value !== 'object' || !value.__rrr_type) return value;
  if (value.__rrr_type === 'Uint8Array' && Array.isArray(value.data)) return new Uint8Array(value.data);
  if (value.__rrr_type === 'ArrayBuffer' && Array.isArray(value.data)) return new Uint8Array(value.data).buffer;
  return value;
}
export function stringifyBackup(backup) {
  return JSON.stringify(backup, encodeValue, 0);
}
export function parseBackup(text) {
  if (typeof text !== 'string' || text.length > MAX_BYTES * 2) throw new Error('Backup is too large or invalid.');
  const data = JSON.parse(text, decodeValue);
  validateBackup(data);
  return data;
}
export function validateBackup(data) {
  if (!data || data.format !== BACKUP_FORMAT || data.version !== BACKUP_VERSION || !Array.isArray(data.files)) throw new Error('This is not a supported RRR Office backup.');
  if (data.files.length > MAX_FILES) throw new Error('Backup contains too many files.');
  let size = 0;
  const ids = new Set();
  for (const f of data.files) {
    if (!f || typeof f !== 'object' || typeof f.id !== 'string' || !allowedApps.has(f.app) || typeof f.name !== 'string' || !('data' in f)) throw new Error('Backup contains an invalid file record.');
    if (ids.has(f.id)) throw new Error('Backup contains duplicate file IDs.');
    ids.add(f.id);
    size += JSON.stringify(f, encodeValue).length;
    if (size > MAX_BYTES) throw new Error('Backup exceeds the 100 MB restore limit.');
  }
  return true;
}
export async function createBackup() {
  const meta = await listFiles();
  const files = [];
  for (const item of meta) {
    const f = await loadFile(item.id);
    if (f) files.push(f);
  }
  const backup = { format: BACKUP_FORMAT, version: BACKUP_VERSION, product: 'RRR Office 2026', createdAt: new Date().toISOString(), files };
  validateBackup(backup);
  return backup;
}
export async function restoreBackup(backup, { keepBoth = true } = {}) {
  validateBackup(backup);
  let restored = 0;
  for (const source of backup.files) {
    const existing = await loadFile(source.id);
    const record = { ...source, id: existing && keepBoth ? uid() : source.id };
    await saveFile(record);
    restored++;
  }
  return restored;
}
