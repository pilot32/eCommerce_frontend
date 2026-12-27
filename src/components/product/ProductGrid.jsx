import { PRODUCT_GRID_CLASSES } from '../../constants/shop';
import { cn } from '../../utils/cn';
import ProductCard from './ProductCard';

/**
 * Responsive retail grid — compact two-up scanning on mobile and progressively
 * wider density as space becomes available.
 */
export default function ProductGrid({ products = [], className }) {
  return (
    <div className={cn(PRODUCT_GRID_CLASSES, className)}>
      {products.map((product, i) => (
        <div
          key={product._id}
          className="animate-fade-up"
          style={{ animationDelay: `${Math.min(i, 8) * 55}ms` }}
        >
          <ProductCard product={product} />
        </div>
      ))}
    </div>
  );
}
