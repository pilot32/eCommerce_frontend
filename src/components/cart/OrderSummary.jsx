import { ShoppingBag, ShieldCheck, RefreshCcw } from 'lucide-react';
import Card from '../ui/Card';
import Button from '../ui/Button';
import CouponInput from './CouponInput';
import FreeShippingProgress from './FreeShippingProgress';
import { formatCurrency } from '../../utils/format';
import { FREE_DELIVERY_THRESHOLD } from '../../constants/sampleData';

/**
 * Sticky order summary card — totals breakdown, coupon entry,
 * a free-delivery nudge, the checkout CTA and trust badges.
 * Presentational: all cart logic is owned by the Cart page.
 */
export default function OrderSummary({
  subtotal,
  coupon,
  shippingQuote,
  shippingPolicy,
  isCheckout = false,
  shippingLoading = false,
  paymentMethod = 'COD',
  onPaymentMethodChange,
  onApplyCoupon,
  onRemoveCoupon,
  onCheckout,
  checkoutLabel = 'Proceed to Checkout',
  checkoutDisabled = false,
}) {
  const discount = coupon?.discount || 0;
  const subtotalAfterDiscount = Math.max(subtotal - discount, 0);
  const deliveryFee = shippingQuote?.deliveryCharge;
  const shippingFee = shippingQuote?.recommendedCourier?.shippingFee;
  const codFee = shippingQuote?.recommendedCourier?.codFee || 0;
  const freeShippingThreshold = shippingQuote?.freeShippingThreshold ?? shippingPolicy?.freeShippingThreshold ?? FREE_DELIVERY_THRESHOLD;
  const remainingForFreeShipping = Math.max(Math.round((freeShippingThreshold - subtotalAfterDiscount) * 100) / 100, 0);
  const baseFees = shippingPolicy ? Object.values(shippingPolicy.standardBaseFees) : [45, 115];
  const baseFeeRange = `${formatCurrency(Math.min(...baseFees))}–${formatCurrency(Math.max(...baseFees))}`;
  const grandTotal = shippingQuote?.grandTotal ?? subtotalAfterDiscount + (deliveryFee || 0);

  return (
    <Card className="p-5 sm:p-6">
      <h2 className="font-heading text-xl text-ink">Order Summary</h2>
      <div className="mt-2 rule-gold" />

      {/* Totals breakdown */}
      <dl className="mt-5 space-y-3 font-accent text-sm">
        <div className="flex items-center justify-between">
          <dt className="text-ink-soft">Subtotal</dt>
          <dd className="font-semibold text-ink">{formatCurrency(subtotal)}</dd>
        </div>

        {discount > 0 && (
          <div className="flex items-center justify-between text-maroon">
            <dt>Discount {coupon?.code ? `(${coupon.code})` : ''}</dt>
            <dd className="font-semibold">-{formatCurrency(discount)}</dd>
          </div>
        )}

        <div className="flex items-center justify-between">
          <dt className="text-ink-soft">
            {codFee > 0 ? 'Shipping Fee' : 'Delivery Fee'}
          </dt>
          <dd className="font-semibold">
            {shippingLoading ? (
              <span className="text-ink-soft">Calculating...</span>
            ) : deliveryFee === undefined ? (
              remainingForFreeShipping > 0
                ? <span className="text-ink-soft">{baseFeeRange} base</span>
                : <span className="text-teal">FREE</span>
            ) : (shippingFee ?? deliveryFee) === 0 ? (
              <span className="text-teal">FREE</span>
            ) : (
              <span className="text-ink">{formatCurrency(shippingFee ?? deliveryFee)}</span>
            )}
          </dd>
        </div>

        {codFee > 0 && (
          <div className="flex items-center justify-between">
            <dt className="text-ink-soft">Cash on Delivery Fee</dt>
            <dd className="font-semibold text-ink">{formatCurrency(codFee)}</dd>
          </div>
        )}
      </dl>

      <FreeShippingProgress subtotal={subtotalAfterDiscount} threshold={freeShippingThreshold} />

      {deliveryFee === undefined && remainingForFreeShipping > 0 && (
        <p className="mt-3 text-xs text-ink-soft">
          Base rate depends on your pincode. Add {formatCurrency(shippingPolicy?.extraHalfKgFee ?? 20)} per extra 500 g above 500 g.
        </p>
      )}

      {shippingQuote?.isEstimated && (
        <p className="mt-3 rounded-input bg-gold-glow px-3 py-2 text-xs text-ink-soft">
          Delivery is estimated from your selected pincode and package details. The final charge is confirmed when the order is placed.
        </p>
      )}

      <div className="my-5 border-t border-sand" />

      {/* Grand total */}
      <div className="flex items-baseline justify-between">
        <span className="font-heading text-lg text-ink">{deliveryFee === undefined ? 'Subtotal after discounts' : 'Grand Total'}</span>
        <span className="font-accent text-xl font-semibold text-ink">
          {formatCurrency(grandTotal)}
        </span>
      </div>

      {isCheckout && <fieldset className="mt-5">
        <legend className="font-accent text-sm font-semibold text-ink">Payment Method</legend>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onPaymentMethodChange?.('COD')}
            className={`rounded-input border px-3 py-2 text-sm font-semibold transition-colors ${paymentMethod === 'COD' ? 'border-maroon bg-rose-50 text-maroon' : 'border-sand text-ink-soft hover:border-gold'}`}
          >
            Cash on Delivery
          </button>
          <button
            type="button"
            onClick={() => onPaymentMethodChange?.('RAZORPAY')}
            className={`rounded-input border px-3 py-2 text-sm font-semibold transition-colors ${paymentMethod === 'RAZORPAY' ? 'border-maroon bg-rose-50 text-maroon' : 'border-sand text-ink-soft hover:border-gold'}`}
          >
            Pay Online
          </button>
        </div>
        {paymentMethod === 'RAZORPAY' && (
          <p className="mt-2 text-xs text-ink-mute">Razorpay Test Mode: no real money is charged.</p>
        )}
      </fieldset>}

      {/* Coupon */}
      <div className="mt-5">
        <CouponInput onApply={onApplyCoupon} onRemove={onRemoveCoupon} applied={coupon} />
      </div>

      {/* Checkout */}
      <Button
        fullWidth
        size="lg"
        className="mt-5"
        leftIcon={<ShoppingBag size={18} />}
        onClick={onCheckout}
        disabled={checkoutDisabled}
      >
        {checkoutLabel}
      </Button>

      {/* Trust badges */}
      <ul className="mt-5 grid grid-cols-2 gap-3 font-accent text-xs text-ink-mute">
        <li className="flex items-center gap-2">
          <ShieldCheck size={16} className="shrink-0 text-gold-dark" />
          Secure payment
        </li>
        <li className="flex items-center gap-2">
          <RefreshCcw size={16} className="shrink-0 text-gold-dark" />
          Easy 7-day returns
        </li>
      </ul>
    </Card>
  );
}
