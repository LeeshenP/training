// One object store of sessions. Bump the version and migrate here if the shape changes.
const open = new Promise((ok, no) => {
  const q = indexedDB.open('training', 1);
  q.onupgradeneeded = () => q.result.createObjectStore('s', { keyPath: 'id' });
  q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error);
});
async function tx(mode, fn) {
  const t = (await open).transaction('s', mode), q = fn(t.objectStore('s'));
  return new Promise((ok, no) => { t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => no(t.error); });
}
const DB = {
  all: () => tx('readonly', s => s.getAll()),
  put: list => tx('readwrite', s => { list.forEach(x => s.put(x)); }),
  del: id => tx('readwrite', s => { s.delete(id); })
};
