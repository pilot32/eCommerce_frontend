import { useCatalog } from '../hooks/useCatalog';
import { ProductGridSkeleton } from '../components/ui/Skeleton';
import Section from '../components/ui/Section';
import ProductGrid from '../components/product/ProductGrid';
import HeroCarousel from '../components/home/HeroCarousel';
import CategoryShowcase from '../components/home/CategoryShowcase';
import EditorialFeature from '../components/home/EditorialFeature';
import PromoBanners from '../components/home/PromoBanners';
import WhyShopWithUs from '../components/home/WhyShopWithUs';
import EmptyState from '../components/ui/EmptyState';

/**
 * Storefront home with a hero, new arrivals and category discovery.
 */
export default function Home() {
  const { products, loading, error } = useCatalog();

  // Prefer flagged products; fall back to the first 8 so rails stay populated.
  const newArrivals = [...products.filter((p) => p.isNew), ...products.filter((p) => !p.isNew)].slice(0, 8);
  const arrivalIds = new Set(newArrivals.map(({ _id }) => _id));
  const remaining = products.filter(({ _id }) => !arrivalIds.has(_id));
  const featuredCollection = [...remaining.filter((p) => p.featured), ...remaining.filter((p) => !p.featured)];

  return (
    <>
      <HeroCarousel />

      <Section eyebrow="Just In" title="New Arrivals" viewAllTo="/shop?filter=new" className="bg-ivory">
        {loading ? (
          <ProductGridSkeleton count={4} />
        ) : error ? (
          <div role="alert">
            <EmptyState icon="RefreshCw" title="Unable to load products"
              description="Our collection is temporarily unavailable. Please try again."
              actionLabel="Try Again" onAction={() => window.location.reload()} />
          </div>
        ) : (
          <ProductGrid products={newArrivals} />
        )}
      </Section>

      <CategoryShowcase />

      {!loading && <EditorialFeature products={featuredCollection.slice(0, 3)} />}

      <PromoBanners />

      <WhyShopWithUs />
    </>
  );
}
