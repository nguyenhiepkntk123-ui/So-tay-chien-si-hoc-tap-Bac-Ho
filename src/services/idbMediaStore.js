// Bộ lưu trữ IndexedDB cho hình ảnh tải lên & sao lưu dữ liệu Sổ Tay (hoạt động hoàn toàn Offline)

const IDB_NAME = 'so_tay_chien_si_idb_v1';
const IDB_VERSION = 1;
const STORE_MEDIA = 'media';
const STORE_STATE = 'state';

const memoryMediaCache = new Map();
let dbPromise = null;

function openIdb() {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, IDB_VERSION);
      req.onupgradeneeded = (event) => {
        const db = event.target.result;
        if (!db.objectStoreNames.contains(STORE_MEDIA)) {
          db.createObjectStore(STORE_MEDIA);
        }
        if (!db.objectStoreNames.contains(STORE_STATE)) {
          db.createObjectStore(STORE_STATE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });

  return dbPromise;
}

export async function saveMediaDataUrl(mediaId, dataUrl) {
  memoryMediaCache.set(mediaId, dataUrl);
  const db = await openIdb();
  if (!db) return `idb://media/${mediaId}`;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_MEDIA, 'readwrite');
      tx.objectStore(STORE_MEDIA).put(dataUrl, mediaId);
      tx.oncomplete = () => resolve(`idb://media/${mediaId}`);
      tx.onerror = () => resolve(dataUrl);
    } catch {
      resolve(dataUrl);
    }
  });
}

export async function getMediaDataUrl(mediaId) {
  if (memoryMediaCache.has(mediaId)) {
    return memoryMediaCache.get(mediaId);
  }
  const db = await openIdb();
  if (!db) return null;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_MEDIA, 'readonly');
      const req = tx.objectStore(STORE_MEDIA).get(mediaId);
      req.onsuccess = () => {
        const val = req.result || null;
        if (val) memoryMediaCache.set(mediaId, val);
        resolve(val);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function deleteMediaDataUrl(src) {
  const prefix = 'idb://media/';
  if (!src || !String(src).startsWith(prefix)) return;
  const mediaId = String(src).slice(prefix.length);
  memoryMediaCache.delete(mediaId);
  const db = await openIdb();
  if (!db) return;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_MEDIA, 'readwrite');
      tx.objectStore(STORE_MEDIA).delete(mediaId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function resolveMediaSrc(src) {
  const prefix = 'idb://media/';
  if (!src || !String(src).startsWith(prefix)) return src;
  const mediaId = String(src).slice(prefix.length);
  const dataUrl = await getMediaDataUrl(mediaId);
  return dataUrl || src;
}

export async function saveStateSnapshotIdb(key, value) {
  const db = await openIdb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_STATE, 'readwrite');
      tx.objectStore(STORE_STATE).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function loadStateSnapshotIdb(key) {
  const db = await openIdb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_STATE, 'readonly');
      const req = tx.objectStore(STORE_STATE).get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}
