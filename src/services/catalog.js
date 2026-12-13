import { productApi } from './productApi';
import { categoryApi } from './categoryApi';
import { subcategoryApi } from './subcategoryApi';
import { normalizeProduct } from '../utils/product';
import { SAMPLE_PRODUCTS } from '../constants/sampleData';
import { CATEGORIES } from '../constants/shop';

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
      params.category ||
      params.subcategory ||
      params.minPrice !== undefined ||
      params.maxPrice !== undefined ||
      params.inStock ||
      params.color ||
      params.style ||
      params.size ||
      params.minRating !== undefined ||
      params.categoryId ||
      params.subcategoryId ||
      params.featured !== undefined ||
      params.newArrival !== undefined ||
      params.onSale
  );

export function loadCatalogResult({ force = false, params = {} } = {}) {
  const key = cacheKey(params);
  if (cache.has(key) && !force) return cache.get(key);

  const request = productApi
    .getCustomerAll({ limit: 100, ...params })
    .then((res) => {
      const raw = res.data?.products || res.data || [];
      const list = Array.isArray(raw) ? raw : [];
      const products = list.map(normalizeProduct).filter(Boolean);
      const pagination = res.data?.pagination || (
        res.data?.total !== undefined
          ? {
              page: res.data.page ?? 1,
              limit: res.data.limit ?? 100,
              total: res.data.total,
              totalPages: res.data.totalPages ?? Math.ceil((res.data.total || 0) / (res.data.limit || 100)),
            }
          : null
      );
      return { products, pagination };
    })
    .catch((err) => {
      // Only fall back to sample products when the API itself is unreachable
      // on an unfiltered catalogue load; never mask 0-result or invalid filters.
      if (!err?.response && !hasActiveFilters(params)) {
        return { products: SAMPLE_PRODUCTS, pagination: null };
      }
      return { products: [], pagination: null };
    });

  cache.set(key, request);
  return request;
}

export function loadCatalog({ force = false, params = {} } = {}) {
  return loadCatalogResult({ force, params }).then((result) => result.products);
}

export function clearCatalogCache() {
  cache.clear();
}

let categoriesPromise = null;

export function loadCategories({ force = false } = {}) {
  if (categoriesPromise && !force) return categoriesPromise;

  categoriesPromise = Promise.all([
    categoryApi.getCustomerAll(),
    subcategoryApi.getCustomerAll(),
  ])
    .then(([catRes, subRes]) => {
      const rawCats = catRes.data?.categories || catRes.data || [];
      const rawSubs = subRes.data?.subcategories || subRes.data || [];
      const cats = Array.isArray(rawCats) ? rawCats : [];
      const subs = Array.isArray(rawSubs) ? rawSubs : [];

      if (cats.length === 0) return CATEGORIES;

      return cats.map((cat) => {
        const catId = String(cat._id || cat.id || '');
        const catSlug = String(cat.slug || '').toLowerCase();
        const children = subs
          .filter((sub) => {
            const parentId =
              sub.categoryId && typeof sub.categoryId === 'object'
                ? sub.categoryId._id
                : sub.categoryId;
            return String(parentId || '') === catId;
          })
          .map((sub) => ({
            _id: sub._id,
            slug: String(sub.slug || '').toLowerCase(),
            name: sub.name,
          }));

        return {
          _id: cat._id,
          slug: catSlug,
          name: cat.name,
          subcategories: children,
        };
      });
    })
    .catch(() => CATEGORIES);

  return categoriesPromise;
}

export function clearCategoriesCache() {
  categoriesPromise = null;
}
