// Local file storage (IndexedDB). Nothing leaves the device.
import { get, set, del, keys, createStore } from 'idb-keyval';
const fileStore = createStore('rrr-sheets-2026', 'files');

export function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }

export async function saveFile(file) {
  file.id = file.id || uid();
  file.updated = Date.now();
  await set(file.id, file, fileStore);
  return file;
}
export const loadFile = (id) => get(id, fileStore);
export const deleteFile = (id) => del(id, fileStore);
export async function listFiles(app) {
  const ks = await keys(fileStore);
  const out = [];
  for (const k of ks) {
    const f = await get(k, fileStore);
    if (f && (!app || f.app === app)) out.push({ id: f.id, app: f.app, name: f.name, updated: f.updated });
  }
  return out.sort((a, b) => b.updated - a.updated);
}

export const prefs = {
  get(k, d) { try { const v = localStorage.getItem('rrr.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { localStorage.setItem('rrr.' + k, JSON.stringify(v)); },
};
