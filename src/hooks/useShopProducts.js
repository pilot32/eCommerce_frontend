import { useState, useEffect, useMemo, useCallback } from 'react';
import { loadCatalogResult } from '../services/catalog';
import { filterProducts, sortProducts } from '../utils/product';
import { PRODUCTS_PER_PAGE } from '../constants/shop';

const sortToBackendParams = (sort) => {
  switch (sort) {
    case 'newest':
      return { sortBy: 'newest', sortOrder: 'desc' };
    case 'price-asc':
      return { sortBy: 'price', sortOrder: 'asc' };
    case 'price-desc':
      return { sortBy: 'price', sortOrder: 'desc' };
    case 'rating':
      return { sortBy: 'averageRating', sortOrder: 'desc' };
    case 'discount':
      return { sortBy: 'discount', sortOrder: 'desc' };
    case 'featured':
    default:
      return { sortBy: 'featured', sortOrder: 'desc' };
  }
};

const buildBackendParams = (filters, sort, limit, page = 1) => ({
  page,
  limit,
  category: filters.category || undefined,
  subcategory: filters.subcategories?.length === 1 ? filters.subcategories[0] : undefined,
  size: filters.sizes?.length === 1 ? filters.sizes[0] : undefined,
  onSale: filters.saleOnly || undefined,
  search: filters.search || undefined,
  minPrice: filters.minPrice,
  maxPrice: filters.maxPrice,
  color: filters.color || undefined,
  style: filters.style || undefined,
  material: filters.material || undefined,
  minRating: filters.minRating != null ? Number(filters.minRating) : undefined,
  inStock: filters.inStockOnly || undefined,
  ...sortToBackendParams(sort),
});

/**
 * Catalogue + filtering, sorting and pagination (including fetching additional
 * backend pages when the catalog exceeds 100 items).
 */
export function useShopProducts({ filters, sort = 'featured', pageSize = PRODUCTS_PER_PAGE }) {
  const singleSubcategory = filters.subcategories?.length === 1 ? filters.subcategories[0] : undefined;
  const singleSize = filters.sizes?.length === 1 ? filters.sizes[0] : undefined;
  const baseParams = useMemo(
    () => buildBackendParams(filters, sort, 100, 1),
    [
      filters.category,
      singleSubcategory,
      singleSize,
      filters.saleOnly,
      filters.search,
      filters.minPrice,
      filters.maxPrice,
      filters.color,
      filters.style,
      filters.material,
      filters.minRating,
      filters.inStockOnly,
      sort,
    ]
  );
  const paramsKey = JSON.stringify(baseParams);

  const [all, setAll] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loadedPage, setLoadedPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [visibleCount, setVisibleCount] = useState(pageSize);
  const [loadingMore, setLoadingMore] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const retry = useCallback(() => setRetryCount((count) => count + 1), []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setVisibleCount(pageSize);

    loadCatalogResult({ params: baseParams })
      .then((result) => {
        if (!active) return;
        setAll(result.products || []);
        setPagination(result.pagination || null);
        setLoadedPage(1);
        setError(null);
      })
      .catch((err) => {
        if (active) {
          setAll([]);
          setPagination(null);
          setError(err);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [paramsKey, pageSize, retryCount]);

  const filtered = useMemo(() => {
    const result = filterProducts(all, filters);
    return sortProducts(result, sort);
  }, [all, filters, sort]);

  useEffect(() => {
    setVisibleCount(pageSize);
  }, [filters, sort, pageSize]);

  const products = useMemo(
    () => filtered.slice(0, visibleCount),
    [filtered, visibleCount]
  );

  const availableColors = useMemo(() => {
    const set = new Set();
    all.forEach((product) => {
      (product.colors || []).forEach((color) => {
        if (color?.name) set.add(color.name);
      });
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [all]);

  const availableStyles = useMemo(() => {
    const set = new Set();
    all.forEach((product) => {
      if (product?.style) set.add(product.style);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [all]);

  const hasMoreServerPages = Boolean(
    pagination?.totalPages && loadedPage < pagination.totalPages
  );
  const hasMore = visibleCount < filtered.length || hasMoreServerPages;

  const loadMore = useCallback(async () => {
    if (!hasMore || loadingMore) return;
    setLoadingMore(true);

    try {
      if (visibleCount >= filtered.length && hasMoreServerPages) {
        const nextPage = loadedPage + 1;
        const result = await loadCatalogResult({
          params: { ...baseParams, page: nextPage },
        });
        setAll((prev) => {
          const seen = new Set(prev.map((item) => item._id));
          const extra = (result.products || []).filter((item) => !seen.has(item._id));
          return [...prev, ...extra];
        });
        setPagination(result.pagination || pagination);
        setLoadedPage(nextPage);
      }
      setVisibleCount((count) => count + pageSize);
    } catch (err) {
      setError(err);
    } finally {
      setLoadingMore(false);
    }
  }, [hasMore, loadingMore, visibleCount, filtered.length, hasMoreServerPages, loadedPage, baseParams, pagination, pageSize]);

  const totalCount =
    pagination?.total != null && (filters.sizes?.length || 0) <= 1 && (filters.subcategories?.length || 0) <= 1
      ? Math.max(pagination.total, filtered.length)
      : filtered.length;

  return {
    products,
    total: totalCount,
    availableColors,
    availableStyles,
    loading,
    error,
    retry,
    hasMore,
    loadMore,
    loadingMore,
  };
}
