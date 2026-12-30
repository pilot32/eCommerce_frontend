import { stockForSize, productForSelection, findProductVariant } from '../../utils/product';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Heart, RefreshCw, ShieldCheck, ShoppingBag, Truck } from 'lucide-react';
import { cn } from '../../utils/cn';
import Button from '../ui/Button';
import Rating from '../ui/Rating';
import PriceTag from '../ui/PriceTag';
import QuantityStepper from '../ui/QuantityStepper';
import Badge from '../ui/Badge';
import SizeGuideModal from './SizeGuideModal';
import { isInStock } from '../../utils/product';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { useToast } from '../../context/ToastContext';

const REASSURANCE = [
  { icon: Truck, text: 'Delivery estimate confirmed at checkout' },
  { icon: RefreshCw, text: '7-day easy returns & exchange' },
  { icon: ShieldCheck, text: '100% secure payments' },
];

/**
 * Right-hand column on the product page: eyebrow, title, rating, price,
 * description, colour & size selectors, quantity, the add-to-cart / buy-now /
 * wishlist actions, and a reassurance block. Receives the product and owns
 * only the local buying-intent state (selected colour/size/quantity).
 */
export default function ProductInfo({ product, onViewReviews, className }) {
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { addToast } = useToast();

  const colors = product.colors || [];
  const sizes = product.sizes || [];
  const isJewellery = product.category === 'jewellery';

  const [selectedColor, setSelectedColor] = useState(colors[0]?.name || '');
  // Jewellery is one-size, so pre-select it; clothing must be chosen explicitly.
  const [selectedSize, setSelectedSize] = useState(isJewellery ? sizes[0] || '' : '');
  const [quantity, setQuantity] = useState(1);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);

  const selectedVariant = findProductVariant(product, selectedSize, selectedColor);
  const hasVariants = Boolean(product.variants?.length);
  const needsSize = sizes.length > 0 && !selectedSize;
  const pricedProduct = productForSelection(product, selectedSize, selectedColor);
  const available = needsSize ? product.stock : stockForSize(product, selectedSize, hasVariants ? selectedColor : undefined);
  const inStock = isInStock(product) && available > 0;
  const maxQty = Math.max(1, Math.min(available, 10));
  const sizeNote = selectedSize && (Array.isArray(product.sizeStock) || hasVariants) ? ` in ${selectedSize}` : '';

  const wished = isWishlisted(product._id);

  /** Validate, then add to cart. Returns true when the item was added. */
  const tryAddToCart = async () => {
    if (!inStock) {
      addToast('This piece is currently out of stock', 'warning');
      return false;
    }
    if (!isJewellery && sizes.length > 0 && !selectedSize) {
      addToast('Please select a size', 'warning');
      return false;
    }
    try {
      await addToCart(pricedProduct, Math.min(quantity, maxQty), { selectedSize, selectedColor });
      return true;
    } catch (err) {
      addToast(err.response?.data?.message || 'Could not add item to cart', 'error');
      return false;
    }
  };

  const handleAddToCart = async () => {
    if (await tryAddToCart()) {
      addToast(`${product.name} added to cart`, 'success');
    }
  };

  const handleBuyNow = async () => {
    if (await tryAddToCart()) navigate('/cart');
  };

  const handleWishlist = async () => {
    try {
      const added = await toggleWishlist(product);
      addToast(added ? 'Added to wishlist' : 'Removed from wishlist', added ? 'success' : 'info');
    } catch (err) {
      addToast(err.response?.data?.message || 'Could not update wishlist', 'error');
    }
  };

  return (
    <div className={cn('flex flex-col', className)}>
      {/* Eyebrow */}
      <p className="font-accent text-xs uppercase tracking-[0.2em] text-gold-dark">
        {product.style || product.material || product.subcategoryName || product.categoryName}
      </p>

      {/* Title */}
      <h1 className="mt-2 font-heading text-3xl text-ink lg:text-4xl">{product.name}</h1>

      {/* Rating */}
      <div className="mt-3">
        {onViewReviews ? (
          <button
            type="button"
            onClick={onViewReviews}
            className="inline-flex items-center gap-2 rounded-btn text-left transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-dark"
          >
            <Rating value={product.rating} count={product.reviewCount} size={16} />
            <span className="font-accent text-xs font-medium text-gold-dark underline-offset-2 hover:underline">
              {product.reviewCount > 0 ? 'Read reviews' : 'Reviews'}
            </span>
          </button>
        ) : (
          <Rating value={product.rating} count={product.reviewCount} size={16} />
        )}
      </div>

      {/* Price */}
      <div className="mt-4">
        {pricedProduct.storefrontPricing?.sale && <span className="mb-1 inline-block text-sm font-semibold text-maroon">Sale</span>}
        <PriceTag product={pricedProduct} size="lg" />
      </div>

      {/* Description */}
      {product.description && (
        <ProductDescription text={product.description} className="mt-5 max-w-prose space-y-2 leading-relaxed text-ink-soft" />
      )}

      {(product.material || product.tags?.length > 0) && (
        <div className="mt-4 flex flex-wrap gap-2">
          {product.material && <Badge variant="soft">{product.material}</Badge>}
          {product.tags?.map((tag) => (
            <Badge key={tag} variant="soft">{tag}</Badge>
          ))}
        </div>
      )}

      <div className="rule-gold my-7 w-full" />

      {/* Colour selector */}
      {colors.length > 0 && (
        <div className="mb-6">
          <p className="mb-3 font-accent text-sm font-semibold text-ink">
            Colour: <span className="font-normal text-ink-soft">{selectedColor}</span>
          </p>
          <ul className="flex flex-wrap gap-3" aria-label="Select a colour">
            {colors.map((color) => {
              const isSelected = color.name === selectedColor;
              return (
                <li key={color.name}>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedColor(color.name);
                      if (hasVariants && !needsSize) {
                        setQuantity((value) => Math.min(value, Math.max(1, stockForSize(product, selectedSize, color.name))));
                      }
                    }}
                    aria-label={`Colour ${color.name}`}
                    aria-pressed={isSelected}
                    title={color.name}
                    className={cn(
                      'relative flex h-11 w-11 items-center justify-center rounded-full border transition-all duration-200',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-dark focus-visible:ring-offset-2 focus-visible:ring-offset-ivory',
                      isSelected
                        ? 'border-gold ring-2 ring-gold ring-offset-2 ring-offset-ivory'
                        : 'border-sand hover:border-gold-dark'
                    )}
                  >
                    <span
                      className="h-7 w-7 rounded-full border border-ink/15"
                      style={{ backgroundColor: color.hex || '#d8cfc2' }}
                    />
                    {isSelected && (
                      <Check
                        size={16}
                        strokeWidth={3}
                        className="absolute text-cream drop-shadow"
                      />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <div className="mb-3" role="status">
        <Badge variant={inStock ? 'soft' : 'outOfStock'}>
          {hasVariants && needsSize ? 'Choose a size to check availability' : !inStock ? `Out of Stock${sizeNote}` : available <= 5 ? `Only ${available} left${sizeNote}` : `In Stock${sizeNote}`}
        </Badge>
      </div>

      {/* Size selector */}
      {sizes.length > 0 && (
        <div className="mb-6">
          <div className="mb-3 flex items-center justify-between gap-3">
            <p className="font-accent text-sm font-semibold text-ink">
              {isJewellery ? 'Size' : 'Select Size'}
            </p>
            {!isJewellery && (
              <button
                type="button"
                onClick={() => setSizeGuideOpen(true)}
                className="font-accent text-xs font-medium text-gold-dark underline-offset-2 transition-colors hover:text-ink hover:underline"
              >
                Size guide
              </button>
            )}
          </div>
          <ul className="flex flex-wrap gap-2.5" aria-label="Select a size">
            {sizes.map((size) => {
              const isSelected = size === selectedSize;
              return (
                <li key={size}>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSize(size);
                      setQuantity((value) => Math.min(value, Math.max(1, stockForSize(product, size, hasVariants ? selectedColor : undefined))));
                    }}
                    aria-pressed={isSelected}
                    className={cn(
                      'inline-flex h-11 min-w-[2.75rem] items-center justify-center rounded-btn border px-4 font-accent text-sm font-semibold transition-all duration-200',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-dark focus-visible:ring-offset-2 focus-visible:ring-offset-ivory',
                      isSelected
                        ? 'border-gold bg-gold text-ink shadow-soft'
                        : 'border-sand bg-cream text-ink hover:border-gold-dark'
                    )}
                  >
                    {size}{stockForSize(product, size) === 0 ? ' · Sold out' : ''}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {selectedVariant?.image && (
        <img src={selectedVariant.image} alt={product.imageAlt || `${product.name} in ${selectedColor || selectedSize}`} className="mb-4 size-24 rounded-image object-cover" />
      )}
      {/* Quantity + stock note */}
      <div className="mb-7 flex flex-wrap items-center gap-4">
        <div>
          <p className="mb-3 font-accent text-sm font-semibold text-ink">Quantity</p>
          <QuantityStepper value={quantity} onChange={setQuantity} min={1} max={maxQty} />
        </div>
      </div>

      {/* Action row */}
      <div className="sticky bottom-0 z-20 -mx-4 border-t border-sand/70 bg-ivory/95 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-card backdrop-blur sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none">
        <div className="flex flex-row items-center gap-2 sm:gap-3">
        <Button
          size="md"
          className="h-11 flex-1 px-3 text-sm sm:h-12 sm:px-6 sm:text-base"
          disabled={!inStock || (hasVariants && needsSize)}
          leftIcon={<ShoppingBag size={18} />}
          onClick={handleAddToCart}
        >
          Add to Cart
        </Button>
        <Button
          size="md"
          variant="secondary"
          className="h-11 flex-1 px-3 text-sm sm:h-12 sm:px-6 sm:text-base"
          disabled={!inStock || (hasVariants && needsSize)}
          onClick={handleBuyNow}
        >
          Buy Now
        </Button>
        <Button
          size="md"
          variant="outline"
          aria-label={wished ? 'Remove from wishlist' : 'Add to wishlist'}
          aria-pressed={wished}
          className="h-11 w-11 flex-none px-0 sm:h-12 sm:w-12"
          onClick={handleWishlist}
          leftIcon={<Heart size={18} className={cn(wished && 'fill-maroon text-maroon')} />}
        />
        </div>
      </div>

      {/* Reassurance block */}
      <ul className="mt-8 space-y-3 rounded-card border border-sand/60 bg-cream p-5">
        {REASSURANCE.map(({ icon: Icon, text }) => (
          <li key={text} className="flex items-center gap-3">
            <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-gold-glow text-gold-dark">
              <Icon size={18} strokeWidth={1.75} />
            </span>
            <span className="font-accent text-sm text-ink-soft">{text}</span>
          </li>
        ))}
      </ul>

      <SizeGuideModal
        open={sizeGuideOpen}
        onClose={() => setSizeGuideOpen(false)}
        productName={product.name}
        style={product.style}
      />
    </div>
  );
}
import ProductDescription from './ProductDescription';
