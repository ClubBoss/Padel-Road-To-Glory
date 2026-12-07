const DATABASE = 'padel-career-write-locks';
const STORE = 'career-keys';

/** A read-write IndexedDB transaction serializes even when Web Locks are unavailable.
 * The save is still committed synchronously in the original localStorage envelope. */
export function withEquipmentWriteLock(key: string, write: () => void): Promise<void> {
  return new Promise((resolve,reject) => {
    const open = indexedDB.open(DATABASE,1);
    open.onupgradeneeded = () => open.result.createObjectStore(STORE);
    open.onerror = () => reject(open.error);
    open.onblocked = () => reject(new Error('Career write lock is blocked.'));
    open.onsuccess = () => {
      const db = open.result;
      const transaction = db.transaction(STORE,'readwrite');
      const turn = transaction.objectStore(STORE).get(key);
      transaction.oncomplete = () => { db.close(); resolve(); };
      transaction.onabort = () => { db.close(); reject(transaction.error); };
      turn.onsuccess = () => {
        try {
          write();
        } catch (error) {
          transaction.abort();
          reject(error);
        }
      };
    };
  });
}
