// Tiny localStorage wrapper with per-game namespaces.
const P = 'kd.';

export const store = {
  get(key, fallback) {
    try {
      const v = localStorage.getItem(P + key);
      return v == null ? fallback : JSON.parse(v);
    } catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(P + key, JSON.stringify(value)); } catch { /* private mode etc. */ }
  },
  ns(prefix) {
    return {
      get: (k, d) => store.get(`${prefix}.${k}`, d),
      set: (k, v) => store.set(`${prefix}.${k}`, v),
    };
  },
};
