import { PRODUCTS_PER_PAGE } from '../constants/shop';
import { useMemo, useState, useCallback } from 'react';
import { Link, useOutletContext, useSearchParams } from 'react-router-dom';
import { SlidersHorizontal } from 'lucide-react';

import Container from '../components/ui/Container';
import Breadcrumb from '../components/ui/Breadcrumb';
import Button from '../components/ui/Button';
import Spinner from '../components/ui/Spinner';
import EmptyState from '../components/ui/EmptyState';
import { ProductGridSkeleton } from '../components/ui/Skeleton';
import ProductGrid from '../components/product/ProductGrid';

import FilterSidebar from '../components/shop/FilterSidebar';
import MobileFilterSheet from '../components/shop/MobileFilterSheet';
import SortDropdown from '../components/shop/SortDropdown';
import ActiveFilters from '../components/shop/ActiveFilters';

import { useShopProducts } from '../hooks/useShopProducts';
import { useInfiniteScroll } from '../hooks/useInfiniteScroll';
import { useCategories } from '../hooks/useCategories';
import { pluralize } from '../utils/format';

/**
 * Shop — the product listing page. Reads the URL for category / subcategory /
 * filter / search / sort, keeps the meaningful params in sync as the shopper
 * adjusts things (so links stay shareable), and drives the catalogue hook with
 * a single centralised filter object. Infinite scroll loads more on demand.
 */
export default function Shop() {
  const { collections = [], sizes = [] } = useOutletContext() ?? {};
  const [searchParams, setSearchParams] = useSearchParams();
  const [sheetOpen, setSheetOpen] = useState(false);
  const { categories, subcategoryLookup } = useCategories();
  const [filterResetCount, setFilterResetCount] = useState(0);

  // --- Read the URL into working values ----------------------------------
  const urlCategory = searchParams.get('category') || '';
  const urlSubcategory = searchParams.get('subcategory') || '';
  const urlFilter = searchParams.get('filter') || ''; // "new" | "sale"
  const urlSearch = searchParams.get('search') || '';
  const urlSort = searchParams.get('sort') || '';
  const urlSizesRaw = searchParams.get('sizes') || '';
  const urlMinPriceRaw = searchParams.get('minPrice');
  const urlMaxPriceRaw = searchParams.get('maxPrice');
  const urlInStock = searchParams.get('inStock') === 'true';
  const urlColor = searchParams.get('color') || '';
  const urlStyle = searchParams.get('style') || '';
  const material = searchParams.get('material') || undefined;
  const urlDiscount = searchParams.get('discount') === 'true';
  const urlMinRatingRaw = searchParams.get('minRating');

  // filter=new implies the "newest" sort unless the user picked another sort.
  const sort = urlSort || (urlFilter === 'new' ? 'newest' : 'featured');
  const saleOnly = urlFilter === 'sale' || urlDiscount;

  const parsedSizes = useMemo(
    () => (urlSizesRaw ? urlSizesRaw.split(',').filter(Boolean) : []),
    [urlSizesRaw]
  );
  const parsedMinPrice =
    urlMinPriceRaw != null && urlMinPriceRaw !== '' && !Number.isNaN(Number(urlMinPriceRaw))
      ? Number(urlMinPriceRaw)
      : undefined;
  const parsedMaxPrice =
    urlMaxPriceRaw != null && urlMaxPriceRaw !== '' && !Number.isNaN(Number(urlMaxPriceRaw))
      ? Number(urlMaxPriceRaw)
      : undefined;
  const parsedMinRating =
    urlMinRatingRaw != null && urlMinRatingRaw !== '' && !Number.isNaN(Number(urlMinRatingRaw))
      ? Number(urlMinRatingRaw)
      : undefined;

  const filters = useMemo(
    () => ({
      category: urlCategory || undefined,
      subcategories: urlSubcategory ? [urlSubcategory] : [],
      sizes: parsedSizes,
      minPrice: parsedMinPrice,
      maxPrice: parsedMaxPrice,
      inStockOnly: urlInStock,
      color: urlColor || undefined,
      style: urlStyle || undefined,
      material,
      minRating: parsedMinRating,
      saleOnly,
      search: urlSearch,
    }),
    [
      urlCategory,
      urlSubcategory,
      parsedSizes,
      parsedMinPrice,
      parsedMaxPrice,
      urlInStock,
      urlColor,
      urlStyle,
      material,
      parsedMinRating,
      saleOnly,
      urlSearch,
    ]
  );

  const {
    products,
    total,
    availableColors,
    availableStyles,
    loading,
    error,
    retry,
    hasMore,
    loadMore,
    loadingMore,
  } = useShopProducts({
    filters,
    sort,
  });

  const visibleProducts = products;
  const resultCount = total;

  // --- URL writers (keep all filters shareable across refresh) ---------
  const writeParams = useCallback(
    (patch) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          Object.entries(patch).forEach(([key, value]) => {
            if (value === undefined || value === null || value === '') {
              next.delete(key);
            } else {
              next.set(key, String(value));
            }
          });
          return next;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  const handleFilterChange = useCallback(
    (changePatch) => {
      const paramPatch = {};

      if ('category' in changePatch) {
        paramPatch.category = changePatch.category || undefined;
        paramPatch.subcategory = undefined;
      }
      if ('subcategories' in changePatch) {
        const list = changePatch.subcategories;
        paramPatch.subcategory = list && list.length ? list[list.length - 1] : undefined;
      }
      if ('search' in changePatch) {
        paramPatch.search = changePatch.search || undefined;
      }
      if ('sizes' in changePatch) {
        paramPatch.sizes = changePatch.sizes?.length ? changePatch.sizes.join(',') : undefined;
      }
      if ('minPrice' in changePatch) {
        paramPatch.minPrice = changePatch.minPrice != null ? changePatch.minPrice : undefined;
      }
      if ('maxPrice' in changePatch) {
        paramPatch.maxPrice = changePatch.maxPrice != null ? changePatch.maxPrice : undefined;
      }
      if ('inStockOnly' in changePatch) {
        paramPatch.inStock = changePatch.inStockOnly ? 'true' : undefined;
      }
      if ('color' in changePatch) {
        paramPatch.color = changePatch.color || undefined;
      }
      if ('style' in changePatch) {
        paramPatch.style = changePatch.style || undefined;
      }
      if ('material' in changePatch) paramPatch.material = changePatch.material || undefined;
      if ('saleOnly' in changePatch) {
        paramPatch.discount = changePatch.saleOnly ? 'true' : undefined;
        if (!changePatch.saleOnly && urlFilter === 'sale') paramPatch.filter = undefined;
      }
      if ('minRating' in changePatch) {
        paramPatch.minRating = changePatch.minRating != null ? changePatch.minRating : undefined;
      }

      if (Object.keys(paramPatch).length) writeParams(paramPatch);
    },
    [writeParams, urlFilter]
  );

  const handleSortChange = useCallback(
    (value) => writeParams({ sort: value }),
    [writeParams]
  );

  const clearAll = useCallback(() => {
    setFilterResetCount((c) => c + 1);
    writeParams({
      category: undefined,
      subcategory: undefined,
      filter: undefined,
      sort: undefined,
      search: undefined,
      sizes: undefined,
      minPrice: undefined,
      maxPrice: undefined,
      inStock: undefined,
      color: undefined,
      style: undefined,
      material: undefined,
      discount: undefined,
      minRating: undefined,
    });
  }, [writeParams]);

  // --- Infinite scroll sentinel -----------------------------------------
  const sentinelRef = useInfiniteScroll(loadMore, { enabled: hasMore && !error && !loading });

  // --- Heading + breadcrumb derived from context -------------------------
  const categoryName = urlCategory
    ? categories.find((c) => c.slug === urlCategory)?.name
    : null;
  const subcategoryName = urlSubcategory ? subcategoryLookup[urlSubcategory]?.name : null;

  let title = 'Shop All';
  if (urlFilter === 'new') title = 'New Arrivals';
  else if (urlFilter === 'sale') title = 'On Sale';
  else if (urlSearch) title = `Results for “${urlSearch}”`;
  else if (subcategoryName) title = subcategoryName;
  else if (categoryName) title = categoryName;

  const breadcrumbs = [{ label: 'Home', to: '/' }, { label: 'Shop', to: '/shop' }];
  if (categoryName) {
    breadcrumbs.push({
      label: categoryName,
      to: subcategoryName ? `/shop?category=${urlCategory}` : undefined,
    });
  }
  if (subcategoryName) breadcrumbs.push({ label: subcategoryName });

  return (
    <Container className="py-8 sm:py-12">
      <Breadcrumb items={breadcrumbs} />

      {/* Page header */}
      <header className="mt-5 animate-fade-up">
        <h1 className="font-heading text-3xl text-ink sm:text-4xl">{title}</h1>
        {error && <p className="mt-2 text-ink-soft">Our collection is temporarily unavailable.</p>}
      </header>

      {/* Toolbar */}
      <div className="mt-6 flex items-center justify-between gap-4 border-y border-sand/70 py-3">
        <p className="font-accent text-sm text-ink-mute">
          {loading || error ? '—' : pluralize(resultCount, 'result')}
        </p>
        <div className="flex items-center gap-3">
          <SortDropdown value={sort} onChange={handleSortChange} />
          <Button
            variant="outline"
            leftIcon={<SlidersHorizontal size={18} />}
            onClick={() => setSheetOpen(true)}
            className="lg:hidden"
          >
            Filters
          </Button>
        </div>
      </div>

      {/* Active filter chips */}
      <ActiveFilters
        filters={filters}
        onChange={handleFilterChange}
        className="mt-4"
      />

      {/* Body: sticky sidebar + results */}
      <div className="mt-8 flex gap-10">
        <aside className="hidden w-64 shrink-0 lg:block">
          <div className="sticky top-24">
            <FilterSidebar
              filters={filters}
              onChange={handleFilterChange}
              onClearAll={clearAll}
              resetSignal={filterResetCount}
              availableColors={availableColors}
              availableStyles={availableStyles}
              availableSizes={sizes}
            />
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          {loading ? (
            <ProductGridSkeleton count={PRODUCTS_PER_PAGE} />
          ) : error ? (
            <div role="alert">
              <EmptyState
                icon="RefreshCw"
                title="Unable to load products"
                description="We couldn’t reach our collection. Please try again."
                actionLabel="Try Again"
                onAction={retry}
              />
            </div>
          ) : visibleProducts.length === 0 ? (
            <EmptyState
              icon="SearchX"
              title="No products found"
              description={urlSearch ? 'Try a different search or explore an in-stock collection.' : 'Try adjusting your filters.'}
              actionLabel="Clear Filters"
              onAction={clearAll}
              secondary={urlSearch && collections.length > 0 && (
                <nav aria-label="In-stock collections" className="flex flex-wrap justify-center gap-3">
                  {collections.slice(0, 4).map(({ label, to }) => (
                    <Link key={to} to={to} className="rounded-btn border border-sand px-3 py-2 text-sm text-ink hover:border-gold">{label}</Link>
                  ))}
                </nav>
              )}
            />
          ) : (
            <>
              <ProductGrid products={visibleProducts} />

              {/* Infinite scroll sentinel + feedback */}
              <div ref={sentinelRef} aria-hidden="true" className="h-px" />

              {loadingMore && (
                <div className="flex items-center justify-center gap-3 py-10 text-ink-mute">
                  <Spinner size={20} className="text-gold-dark" />
                  <span className="font-accent text-sm">Loading more…</span>
                </div>
              )}

              {!hasMore && visibleProducts.length > 0 && (
                <p className="py-10 text-center font-accent text-sm text-ink-mute">
                  You have reached the end
                </p>
              )}
            </>
          )}
        </div>
      </div>

      {/* Mobile filters */}
      <MobileFilterSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        filters={filters}
        onChange={handleFilterChange}
        onClearAll={clearAll}
        resetSignal={filterResetCount}
        availableColors={availableColors}
        availableStyles={availableStyles}
        availableSizes={sizes}
      />
    </Container>
  );
}
