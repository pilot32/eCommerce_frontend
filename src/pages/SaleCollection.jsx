import { useEffect, useState } from 'react';
import Breadcrumb from '../components/ui/Breadcrumb';
import Button from '../components/ui/Button';
import Container from '../components/ui/Container';
import { ProductGridSkeleton } from '../components/ui/Skeleton';
import ProductGrid from '../components/product/ProductGrid';
import { PRODUCTS_PER_PAGE } from '../constants/shop';
import { loadCatalogResult } from '../services/catalog';

export default function SaleCollection() {
  const [page, setPage] = useState(1);
  const [retry, setRetry] = useState(0);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const data = await loadCatalogResult({
          force: true,
          params: { campaignOnly: true, limit: PRODUCTS_PER_PAGE, page, inStock: true },
        });
        if (!active) return;
        const lastPage = data.pagination?.totalPages || 1;
        if (page > lastPage) setPage(lastPage);
        else setResult({ ...data, products: data.products.filter((product) => product.storefrontPricing?.onCampaign) });
        setError(false);
      } catch {
        if (active) setError(true);
      }
    }
    load();
    const timer = setInterval(load, 30_000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [page, retry]);

  return (
    <Container className="py-8 sm:py-12">
      <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Sale' }]} />
      <h1 className="mb-6 mt-5 font-heading text-4xl text-ink">Sale</h1>
      {error ? (
        <div role="alert">
          <p className="mb-3 text-ink-soft">Sale items could not be loaded.</p>
          <Button type="button" onClick={() => setRetry((value) => value + 1)}>Try again</Button>
        </div>
      ) : !result ? <ProductGridSkeleton count={PRODUCTS_PER_PAGE} /> : result.products.length ? (
        <>
          <ProductGrid products={result.products} />
          {result.pagination?.totalPages > 1 && (
            <nav aria-label="Sale pages" className="mt-8 flex items-center justify-center gap-4">
              <Button variant="outline" type="button" disabled={page === 1} onClick={() => { setResult(null); setPage(page - 1); }}>Previous</Button>
              <span>Page {page} of {result.pagination.totalPages}</span>
              <Button variant="outline" type="button" disabled={page >= result.pagination.totalPages} onClick={() => { setResult(null); setPage(page + 1); }}>Next</Button>
            </nav>
          )}
        </>
      ) : (
        <div className="border-y border-sand py-10">
          <p className="mb-4 text-ink-soft">There are no active sale items right now.</p>
          <Button to="/shop" variant="outline">Browse the shop</Button>
        </div>
      )}
    </Container>
  );
}
