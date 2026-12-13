import { productApi } from './productApi';
import { normalizeProduct } from '../utils/product';
import { SAMPLE_PRODUCTS } from '../constants/sampleData';

/**
 * Single source of truth for the product catalogue.
 *
 * Tries the real backend once and caches the promise (so navigating between
 * pages doesn't refetch). If the API is unreachable or returns nothing, it
 * falls back to the bundled sample catalogue so the storefront stays usable.
 */
const cache = new Map();

const cacheKey = (params) => JSON.stringify(params || {});

const hasActiveFilters = (params = {}) =>
  Boolean(
    params.search ||
      params.minPrice !== undefined ||
      params.maxPrice !== undefined ||
      params.inStock ||
      params.categoryId ||
      params.subcategoryId ||
      params.featured !== undefined
  );

export function loadCatalog({ force = false, params = {} } = {}) {
  const key = cacheKey(params);
  if (cache.has(key) && !force) return cache.get(key);

  const request = productApi
    .getCustomerAll({ limit: 100, ...params })
    .then((res) => {
      const raw = res.data?.products || res.data || [];
      const list = Array.isArray(raw) ? raw : [];
      return list.map(normalizeProduct).filter(Boolean);
    })
    .catch((err) => {
      // Only fall back to sample products when the API itself is unreachable
      // on an unfiltered catalogue load; never mask 0-result or invalid filters.
      if (!err?.response && !hasActiveFilters(params)) {
        return SAMPLE_PRODUCTS;
      }
      return [];
    });

  cache.set(key, request);
  return request;
}

export function clearCatalogCache() {
  cache.clear();
}
