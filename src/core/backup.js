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


const ENCRYPTED_FORMAT = 'rrr-office-encrypted-backup';
const KDF_ITERATIONS = 310000;
const bytesToBase64 = bytes => {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
};
const base64ToBytes = value => Uint8Array.from(atob(value), c => c.charCodeAt(0));
async function deriveBackupKey(passphrase, salt, iterations) {
  const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(passphrase), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations, hash: 'SHA-256' }, material, { name: 'AES-GCM', length: 256 }, false, ['encrypt','decrypt']);
}
export async function encryptBackup(backup, passphrase) {
  validateBackup(backup);
  if (typeof passphrase !== 'string' || passphrase.length < 10) throw new Error('Use a backup password with at least 10 characters.');
  if (!globalThis.crypto?.subtle) throw new Error('Secure encryption is unavailable in this browser or app runtime.');
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveBackupKey(passphrase, salt, KDF_ITERATIONS);
  const plaintext = new TextEncoder().encode(stringifyBackup(backup));
  const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plaintext);
  return {
    format: ENCRYPTED_FORMAT, version: 1, cipher: 'AES-GCM-256', kdf: 'PBKDF2-SHA256',
    iterations: KDF_ITERATIONS, salt: bytesToBase64(salt), iv: bytesToBase64(iv),
    ciphertext: bytesToBase64(new Uint8Array(ciphertext)), createdAt: new Date().toISOString()
  };
}
export async function decryptBackup(envelope, passphrase) {
  if (!envelope || envelope.format !== ENCRYPTED_FORMAT || envelope.version !== 1 || envelope.cipher !== 'AES-GCM-256' || envelope.kdf !== 'PBKDF2-SHA256') throw new Error('Unsupported encrypted RRR Office backup.');
  if (typeof passphrase !== 'string' || !passphrase) throw new Error('Enter the backup password.');
  if (!Number.isInteger(envelope.iterations) || envelope.iterations < 100000 || envelope.iterations > 500000) throw new Error('Invalid backup encryption parameters.');
  if (typeof envelope.salt !== 'string' || typeof envelope.iv !== 'string' || typeof envelope.ciphertext !== 'string' || envelope.ciphertext.length > MAX_BYTES * 2) throw new Error('Encrypted backup is invalid or too large.');
  try {
    const salt = base64ToBytes(envelope.salt), iv = base64ToBytes(envelope.iv), ciphertext = base64ToBytes(envelope.ciphertext);
    if (salt.length !== 16 || iv.length !== 12) throw new Error('Invalid encryption metadata.');
    const key = await deriveBackupKey(passphrase, salt, envelope.iterations);
    const plaintext = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ciphertext);
    return parseBackup(new TextDecoder().decode(plaintext));
  } catch {
    throw new Error('Incorrect password or corrupted encrypted backup.');
  }
}
