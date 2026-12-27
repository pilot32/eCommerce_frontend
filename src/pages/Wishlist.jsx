import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import Container from '../components/ui/Container';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import ProductGrid from '../components/product/ProductGrid';
import { useWishlist } from '../context/WishlistContext';
import { useToast } from '../context/ToastContext';
import { pluralize } from '../utils/format';

/**
 * Wishlist page — the customer's saved pieces. Items can be removed via the
 * heart toggle on each ProductCard or cleared at once. Shows a friendly empty state when bare.
 */
export default function Wishlist() {
  const { items, wishlistCount, loading, clearWishlist } = useWishlist();
  const { addToast } = useToast();
  const [clearing, setClearing] = useState(false);

  const handleClearWishlist = async () => {
    setClearing(true);
    try {
      await clearWishlist();
      addToast('Wishlist cleared', 'info');
    } catch {
      addToast('Could not clear wishlist', 'error');
    } finally {
      setClearing(false);
    }
  };

  return (
    <Container className="py-10 sm:py-14">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-accent text-xs uppercase tracking-[0.2em] text-gold-dark">
            Saved For Later
          </p>
          <h1 className="mt-2 font-heading text-3xl text-ink sm:text-4xl">My Wishlist</h1>
          {wishlistCount > 0 && (
            <p className="mt-2 text-ink-soft">{pluralize(wishlistCount, 'saved item')}</p>
          )}
        </div>

        {wishlistCount > 0 && (
          <Button
            variant="ghost"
            size="sm"
            leftIcon={<Trash2 size={15} />}
            loading={clearing}
            onClick={handleClearWishlist}
            className="text-ink-mute hover:text-maroon"
          >
            Clear Wishlist
          </Button>
        )}
      </header>

      {loading ? (
        <p className="text-ink-soft">Loading wishlist...</p>
      ) : wishlistCount === 0 ? (
        <EmptyState
          icon="Heart"
          title="Your wishlist is empty"
          description="Save your favourite pieces to find them here later."
          actionLabel="Explore Collection"
          actionTo="/shop"
        />
      ) : (
        <ProductGrid products={items} />
      )}
    </Container>
  );
}
