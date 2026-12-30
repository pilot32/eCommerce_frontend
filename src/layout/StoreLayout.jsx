import { useEffect, useState, Suspense } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { ArrowUp } from 'lucide-react';
import StoreHeader from '../components/layout/StoreHeader';
import StoreFooter from '../components/layout/StoreFooter';
import PageLoader from '../components/ui/PageLoader';
import Container from '../components/ui/Container';
import MiniCart from '../components/cart/MiniCart';
import { useStockedCollections } from '../hooks/useStockedCollections';
import { productApi } from '../services/productApi';

/**
 * Storefront shell: sticky header + page (Outlet) + footer.
 * Scrolls to top and fades content in on every route change, and shows a
 * back-to-top button once the user scrolls down.
 */
export default function StoreLayout() {
  const { pathname, hash } = useLocation();
  const [showTop, setShowTop] = useState(false);
  const [saleLabel, setSaleLabel] = useState(null);
  const inventory = useStockedCollections();
  const { collections } = inventory;

  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > window.innerHeight);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let timer;
    async function refreshSale() {
      try {
        const { data } = await productApi.getSaleNavigation(controller.signal);
        if (!controller.signal.aborted) setSaleLabel(data.active ? data.name || 'Sale' : null);
      } catch {
        if (!controller.signal.aborted) setSaleLabel(null);
      } finally {
        if (!controller.signal.aborted) timer = setTimeout(refreshSale, 30_000);
      }
    }
    refreshSale();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-ivory">
      <StoreHeader collections={collections} saleLabel={saleLabel} />
      <main className="flex-1">
        <div key={pathname} className="animate-fade-in">
          <Suspense fallback={<PageLoader />}>
            <Outlet context={{ ...inventory, saleLabel }} />
          </Suspense>
        </div>
      </main>
      <Container className="flex h-14 items-center justify-end">
        {showTop && (
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })}
            className="inline-flex h-11 items-center gap-2 rounded-btn px-4 text-sm font-semibold text-ink hover:bg-beige"
          >
            <ArrowUp size={18} aria-hidden="true" /> Back to top
          </button>
        )}
      </Container>
      <StoreFooter collections={collections} />
      <MiniCart />
    </div>
  );
}
