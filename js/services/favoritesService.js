/**
 * Almacén seguro de productos favoritos en localStorage con respaldo en memoria.
 * Aislado por tenantId/businessId para futura operación multi-negocio.
 */

function resolveDefaultStorage() {
  try {
    if (typeof globalThis.localStorage !== 'undefined') {
      return globalThis.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function createFavoritesStore(tenantId = 'jg-flores', storageImpl = resolveDefaultStorage()) {
  const safeTenant = String(tenantId || 'jg-flores').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '-');
  const storageKey = `jg-favorites:${safeTenant}`;
  const memorySet = new Set();

  function readIds() {
    if (!storageImpl) {
      return new Set(memorySet);
    }
    try {
      const raw = storageImpl.getItem(storageKey);
      if (!raw) return new Set();
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return new Set();
      return new Set(parsed.filter((item) => typeof item === 'string' && item.trim().length > 0));
    } catch {
      return new Set(memorySet);
    }
  }

  function writeIds(nextSet) {
    const clean = [...nextSet].filter((item) => typeof item === 'string' && item.trim().length > 0);
    memorySet.clear();
    clean.forEach((id) => memorySet.add(id));
    if (!storageImpl) return;
    try {
      storageImpl.setItem(storageKey, JSON.stringify(clean));
    } catch {
      // Fallback silencioso a memoria si el navegador bloquea localStorage (modo privado/cuota).
    }
  }

  return {
    storageKey,
    getAll() {
      return [...readIds()];
    },
    has(productId) {
      if (!productId) return false;
      return readIds().has(productId);
    },
    toggle(productId) {
      if (!productId || typeof productId !== 'string') return false;
      const current = readIds();
      let isFavorite;
      if (current.has(productId)) {
        current.delete(productId);
        isFavorite = false;
      } else {
        current.add(productId);
        isFavorite = true;
      }
      writeIds(current);
      return isFavorite;
    },
    clear() {
      writeIds(new Set());
    },
    count() {
      return readIds().size;
    },
  };
}
