// Saves live in the browser's IndexedDB, with export and import as a file.
import type { World } from '../sim/types';
import type { PersonRef } from '../sim/viewtypes';
import { edition } from '../edition/ui';

// read when it is needed: an edition's screens are still being loaded when this file is
const DB = () => edition.db;
const STORE = 'saves';

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    try {
      const req = indexedDB.open(DB(), 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    } catch (e) { reject(e); }
  });
}

export interface SaveMeta { slot: string; house: string; name: string; date: string; day: number; savedAt: number; /** His picture, for the title page. */ who?: PersonRef }

export async function saveWorld(slot: string, world: World, meta: Omit<SaveMeta, 'slot' | 'savedAt'>): Promise<boolean> {
  try {
    const db = await open();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put({ world, meta: { ...meta, slot, savedAt: Date.now() } }, slot);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    return true;
  } catch { return false; }
}

export async function loadWorld(slot: string): Promise<World | undefined> {
  try {
    const db = await open();
    return await new Promise((resolve, reject) => {
      const req = db.transaction(STORE, 'readonly').objectStore(STORE).get(slot);
      req.onsuccess = () => resolve(req.result?.world);
      req.onerror = () => reject(req.error);
    });
  } catch { return undefined; }
}

export async function listSaves(): Promise<SaveMeta[]> {
  try {
    const db = await open();
    return await new Promise((resolve, reject) => {
      const out: SaveMeta[] = [];
      const req = db.transaction(STORE, 'readonly').objectStore(STORE).openCursor();
      req.onsuccess = () => {
        const cur = req.result;
        if (cur) { out.push(cur.value.meta); cur.continue(); } else resolve(out.sort((a, b) => b.savedAt - a.savedAt));
      };
      req.onerror = () => reject(req.error);
    });
  } catch { return []; }
}

export async function deleteSave(slot: string): Promise<void> {
  try {
    const db = await open();
    db.transaction(STORE, 'readwrite').objectStore(STORE).delete(slot);
  } catch { /* nothing to do */ }
}

// When the game runs as a published page, files go out through the host's download capability; the namespace
// resolves late (or never), so it is asked for once at start-up and used if it has arrived by the time of a click.
interface HostDownloads { save(r: { filename: string; data: string | Blob }): Promise<{ status: string }> }
let hostDownloads: HostDownloads | null | undefined;
try {
  const host = (globalThis as { claude?: { use?: (n: string) => Promise<unknown> } }).claude;
  if (host && typeof host.use === 'function') {
    Promise.resolve(host.use('downloads')).then((d) => { hostDownloads = (d as HostDownloads | null) ?? null; }, () => { hostDownloads = null; });
  } else hostDownloads = null;
} catch { hostDownloads = null; }

export type ExportResult = 'download' | 'copied' | 'declined' | 'failed';

/** Download a save as a file; where downloads are blocked, copy it instead. */
export async function exportWorld(world: World, name: string): Promise<ExportResult> {
  const text = JSON.stringify(world);
  const filename = `${name.replace(/[^a-z0-9-]+/gi, '-').toLowerCase()}.longtable.json`;
  if (hostDownloads) {
    try {
      await hostDownloads.save({ filename, data: new Blob([text], { type: 'application/json' }) });
      return 'download';
    } catch (e) {
      const code = (e as { code?: string })?.code;
      if (code === 'declined' || code === 'rate_limited') return 'declined';
      // any other refusal: fall through to the ordinary routes
    }
  }
  try {
    const blob = new Blob([text], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    return 'download';
  } catch {
    try { await navigator.clipboard.writeText(text); return 'copied'; } catch { return 'failed'; }
  }
}

export async function copyWorld(world: World): Promise<boolean> {
  try { await navigator.clipboard.writeText(JSON.stringify(world)); return true; } catch { return false; }
}
