import { SITE } from './site-config.js';

// Only the original site opts into adopting its old, unprefixed keys.
// Migration removes each source after a successful copy: clearing progress
// cannot resurrect an old value on the next visit.
export function createStorage(namespace, migrateLegacy = false, backend = () => globalThis.localStorage) {
  if (!namespace || typeof namespace !== 'string') throw new Error('A site storage namespace is required');
  const key = (name) => `${namespace}:${name}`;
  return {
    key,
    getItem(name) {
      try {
        const store = backend();
        const value = store.getItem(key(name));
        if (value !== null || !migrateLegacy) return value;
        const legacy = store.getItem(name);
        if (legacy !== null) {
          store.setItem(key(name), legacy);
          store.removeItem(name);
        }
        return legacy;
      } catch { return null; }
    },
    setItem(name, value) {
      try {
        backend().setItem(key(name), value);
        if (migrateLegacy) backend().removeItem(name);
        return true;
      } catch { return false; }
    },
    removeItem(name) {
      try {
        backend().removeItem(key(name));
        if (migrateLegacy) backend().removeItem(name);
      } catch {}
    },
  };
}

export const storage = createStorage(SITE.storageNamespace, SITE.migrateLegacyStorage);
