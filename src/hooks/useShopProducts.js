import { useState, useEffect, useMemo, useCallback } from 'react';
import { useCatalog } from './useCatalog';
import { filterProducts, sortProducts } from '../utils/product';
import { PRODUCTS_PER_PAGE } from '../constants/shop';

const sortToBackendParams = (sort) => {
  switch (sort) {
    case 'newest':
      return { sortBy: 'createdAt', sortOrder: 'desc' };
    case 'price-asc':
      return { sortBy: 'price', sortOrder: 'asc' };
    case 'price-desc':
      return { sortBy: 'price', sortOrder: 'desc' };
    case 'rating':
      return { sortBy: 'averageRating', sortOrder: 'desc' };
    default:
      return { sortBy: 'createdAt', sortOrder: 'desc' };
  }
};

const buildBackendParams = (filters, sort, limit) => ({
  limit,
  category: filters.category || undefined,
  subcategory: filters.subcategories?.length === 1 ? filters.subcategories[0] : undefined,
  search: filters.search || undefined,
  minPrice: filters.minPrice,
  maxPrice: filters.maxPrice,
  inStock: filters.inStockOnly || undefined,
  ...sortToBackendParams(sort),
});

/**
 * Catalogue + client-side filtering, sorting and infinite-scroll pagination.
 * The Shop page drives this with its filter/sort state.
 *
 * @param {object} options
 * @param {object} options.filters - see filterProducts()
 * @param {string} options.sort    - a SORT_OPTIONS value
 * @param {number} [options.pageSize]
 */
export function useShopProducts({ filters, sort = 'featured', pageSize = PRODUCTS_PER_PAGE }) {
  const singleSubcategory = filters.subcategories?.length === 1 ? filters.subcategories[0] : undefined;
  const backendParams = useMemo(
    () => buildBackendParams(filters, sort, 100),
    [filters.category, singleSubcategory, filters.search, filters.minPrice, filters.maxPrice, filters.inStockOnly, sort]
  );
  const { products: all, loading, error } = useCatalog({ params: backendParams });
  const [visibleCount, setVisibleCount] = useState(pageSize);
  const [loadingMore, setLoadingMore] = useState(false);

  const filtered = useMemo(() => {
    const result = filterProducts(all, filters);
    return sortProducts(result, sort);
  }, [all, filters, sort]);

  // Reset pagination whenever the result set changes (new filters/sort).
  useEffect(() => {
    setVisibleCount(pageSize);
  }, [filtered, pageSize]);

  const products = useMemo(
    () => filtered.slice(0, visibleCount),
    [filtered, visibleCount]
  );

  const hasMore = visibleCount < filtered.length;

  const loadMore = useCallback(() => {
    if (!hasMore || loadingMore) return;
    setLoadingMore(true);
    // Brief delay so the skeleton loader is visible — feels like a real fetch.
    setTimeout(() => {
      setVisibleCount((count) => count + pageSize);
      setLoadingMore(false);
    }, 450);
  }, [hasMore, loadingMore, pageSize]);

  return {
    products,
    total: filtered.length,
    loading,
    error,
    hasMore,
    loadMore,
    loadingMore,
  };
}
