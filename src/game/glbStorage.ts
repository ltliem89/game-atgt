const DB_NAME = 'congTruong3dModels';
const STORE_NAME = 'models';
const MAP2_KEY = 'map2_glb_v1';

export interface SavedGlbRecord {
  name: string;
  size: number;
  updatedAt: number;
  buffer: ArrayBuffer;
}

function openModelsDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB'));
  });
}

export async function saveMap2GlbRecord(file: File): Promise<SavedGlbRecord> {
  const buffer = await file.arrayBuffer();
  const record: SavedGlbRecord = {
    name: file.name,
    size: file.size,
    updatedAt: Date.now(),
    buffer,
  };
  const db = await openModelsDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(record, MAP2_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed to save GLB in IndexedDB'));
    });
  } finally {
    db.close();
  }
  return record;
}

export async function loadMap2GlbRecord(): Promise<SavedGlbRecord | null> {
  const db = await openModelsDb();
  try {
    return await new Promise<SavedGlbRecord | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(MAP2_KEY);
      req.onsuccess = () => resolve((req.result as SavedGlbRecord | undefined) ?? null);
      req.onerror = () => reject(req.error ?? new Error('Failed to read GLB from IndexedDB'));
    });
  } finally {
    db.close();
  }
}

export async function deleteMap2GlbRecord(): Promise<void> {
  const db = await openModelsDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(MAP2_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed to delete GLB from IndexedDB'));
    });
  } finally {
    db.close();
  }
}
