import { useCallback, useEffect, useState } from 'react';
import { productApi } from '../services/productApi';
import { loadCatalog, clearCatalogCache } from '../services/catalog';
import { normalizeProduct } from '../utils/product';

/**
 * Loads a single product by id (or slug) plus a few related products.
 *
 * @param {string} id
 * @returns {{ product: object|null, related: object[], loading: boolean, error: Error|null, refreshProduct: () => Promise<void> }}
 */
export function useProduct(id) {
  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async ({ force = false } = {}) => {
    if (force) {
      clearCatalogCache();
    } else {
      setLoading(true);
      setError(null);
      setProduct(null);
    }

    const catalog = await loadCatalog({ force });
    let found = catalog.find((p) => p._id === id || p.slug === id);

    if (!found || force) {
      try {
        const res = await productApi.getCustomerById(found?._id || id);
        const raw = res.data?.product || res.data;
        if (raw && raw._id) found = normalizeProduct(raw);
      } catch {
        /* handled below */
      }
    }

    if (!found) {
      setError(new Error('not-found'));
      setLoading(false);
      return;
    }

    setProduct(found);

    const sameLine = catalog.filter(
      (p) =>
        p._id !== found._id &&
        (p.subcategory === found.subcategory || p.category === found.category)
    );
    const fallback = catalog.filter((p) => p._id !== found._id);
    setRelated((sameLine.length ? sameLine : fallback).slice(0, 4));
    setLoading(false);
  }, [id]);

  useEffect(() => {
    let active = true;
    load().catch((err) => {
      if (active) {
        setError(err);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [load]);

  const refreshProduct = useCallback(() => load({ force: true }), [load]);

  return { product, related, loading, error, refreshProduct };
}
