import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Trash2 } from 'lucide-react';
import Container from '../components/ui/Container';
import Breadcrumb from '../components/ui/Breadcrumb';
import EmptyState from '../components/ui/EmptyState';
import Button from '../components/ui/Button';
import { Skeleton } from '../components/ui/Skeleton';
import CartItem from '../components/cart/CartItem';
import OrderSummary from '../components/cart/OrderSummary';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { addressApi } from '../services/addressApi';
import { orderApi } from '../services/orderApi';
import { shippingApi } from '../services/shippingApi';
import { paymentApi } from '../services/paymentApi';
import { pluralize } from '../utils/format';
import { loadRazorpayCheckout, openRazorpayCheckout } from '../utils/razorpay';
import { getCartItemKey } from '../utils/cart';

/**
 * Cart page — lists the customer's selected items with a sticky order
 * summary. Owns the applied-coupon state and the (mock) checkout flow.
 */
export default function Cart() {
  const { cart, loading: cartLoading, clearCart, refreshCart, cartCount, cartTotal, coupon, applyCoupon, removeCoupon } = useCart();
  const { token, loading: authLoading } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const isCheckout = searchParams.get('step') === 'checkout';
  const checkoutHeading = useRef(null);
  const [shippingPolicy, setShippingPolicy] = useState(null);
  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [useSeparateBilling, setUseSeparateBilling] = useState(false);
  const [billingAddressId, setBillingAddressId] = useState('');
  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [addressLoading, setAddressLoading] = useState(false);
  const [quotedShipping, setQuotedShipping] = useState(null);
  const [shippingLoading, setShippingLoading] = useState(false);
  const [shippingError, setShippingError] = useState('');
  const [quoteRevision, setQuoteRevision] = useState(0);
  const [priceNotice, setPriceNotice] = useState('');
  const [placingOrder, setPlacingOrder] = useState(false);
  const checkoutAttemptRef = useRef(null);
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const selectedAddress = addresses.find((addr) => addr._id === selectedAddressId) || null;
  const activeAddressId = selectedAddress?._id || '';
  const quoteKey = JSON.stringify([activeAddressId, paymentMethod, coupon?.code, coupon?.discount, cartTotal, quoteRevision,
    cart.map((item) => [getCartItemKey(item), item.quantity])]);
  const shippingQuote = isCheckout && quotedShipping?.key === quoteKey ? quotedShipping.quote : null;
  const quotedItems = new Map((shippingQuote?.itemPrices || []).map((item) => [getCartItemKey(item), item]));

  useEffect(() => {
    let active = true;
    shippingApi.getPolicy().then(({ data }) => {
      if (active) setShippingPolicy(data);
    }).catch(() => {});
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (isCheckout && !authLoading && !cartLoading && cart.length > 0) checkoutHeading.current?.focus();
  }, [isCheckout, authLoading, cartLoading, cart.length]);

  useEffect(() => {
    if (!isCheckout || !token || cart.length === 0) {
      setAddresses([]);
      setSelectedAddressId('');
      setBillingAddressId('');
      return;
    }

    let active = true;
    const loadAddresses = async () => {
      setAddressLoading(true);
      try {
        const response = await addressApi.getAll();
        const list = response.data?.addresses || response.data || [];
        const normalizedList = Array.isArray(list) ? list : [];
        if (!active) return;
        setAddresses(normalizedList);
        const preferred = normalizedList.find((addr) => addr.isDefault) || normalizedList[0] || null;
        setSelectedAddressId((prev) =>
          normalizedList.some((addr) => addr._id === prev) ? prev : preferred?._id || ''
        );
        setBillingAddressId((prev) =>
          normalizedList.some((addr) => addr._id === prev) ? prev : preferred?._id || ''
        );
      } catch {
        if (active) {
          setAddresses([]);
          setSelectedAddressId('');
        }
      } finally {
        if (active) setAddressLoading(false);
      }
    };

    loadAddresses();
    return () => { active = false; };
  }, [isCheckout, token, cart.length]);

  useEffect(() => {
    if (!isCheckout || !token || !activeAddressId || cart.length === 0) {
      setQuotedShipping(null);
      setShippingError('');
      setShippingLoading(false);
      return;
    }

    let active = true;
    const loadShippingQuote = async () => {
      setShippingLoading(true);
      setShippingError('');
      try {
        const response = await shippingApi.getQuote({
          shippingAddressId: activeAddressId,
          paymentMethod,
        });
        if (active) setQuotedShipping({ key: quoteKey, quote: response.data });
      } catch (err) {
        if (active) {
          setQuotedShipping(null);
          setShippingError(err.response?.data?.message || 'Delivery charges could not be calculated');
        }
      } finally {
        if (active) setShippingLoading(false);
      }
    };

    loadShippingQuote();
    return () => { active = false; };
  }, [isCheckout, token, activeAddressId, quoteKey, paymentMethod, cart.length]);

  const handleApplyCoupon = async (code) => {
    try {
      const result = await applyCoupon(code);
      addToast(`${result.code} applied`, 'success');
    } catch (err) {
      addToast(err.response?.data?.message || err.message || 'Invalid coupon code', 'error');
    }
  };

  const handleRemoveCoupon = async () => {
    try {
      await removeCoupon();
      addToast('Coupon removed', 'info');
    } catch (err) {
      addToast(err.response?.data?.message || 'Could not remove coupon', 'error');
    }
  };

  const handleClearCart = async () => {
    await clearCart();
    addToast('Cart cleared', 'info');
  };

  const handleCheckout = async () => {
    if (checkoutAttemptRef.current) {
      return;
    }

    if (!token) {
      addToast('Please sign in to place your order', 'error');
      navigate('/login', { state: { from: '/cart?step=checkout' } });
      return;
    }

    const invalidItem = cart.find(
      (item) =>
        item.isActive === false ||
        item.stock === 0 ||
        (item.stock != null && item.quantity > item.stock) ||
        (item.sizes?.length > 0 && !item.selectedSize)
    );
    if (invalidItem) {
      addToast(`Please resolve the availability or size issue for ${invalidItem.name} before checkout`, 'error');
      return;
    }

    if (!selectedAddress?._id) {
      addToast('Add a delivery address before checkout', 'error');
      navigate('/profile?tab=addresses');
      return;
    }

    if (!shippingQuote || shippingLoading) return;
    setPriceNotice('');

    const checkoutRequestId = typeof crypto?.randomUUID === 'function'
      ? crypto.randomUUID()
      : `chk-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    checkoutAttemptRef.current = checkoutRequestId;
    setPlacingOrder(true);
    let pendingRazorpayOrderId = null;
    const cleanNotes = deliveryNotes.trim();
    const orderPayload = {
      shippingAddressId: selectedAddress._id,
      ...(shippingQuote.pricingKey ? { expectedPricingKey: shippingQuote.pricingKey } : {}),
      ...(useSeparateBilling && billingAddressId && billingAddressId !== selectedAddress._id
        ? { billingAddressId }
        : {}),
      ...(cleanNotes ? { deliveryNotes: cleanNotes } : {}),
    };
    try {
      let order;

      if (paymentMethod === 'COD') {
        const response = await orderApi.create(
          {
            ...orderPayload,
            paymentMethod: 'COD',
          },
          checkoutRequestId,
        );
        order = response.data.order || response.data;
      } else {
        await loadRazorpayCheckout();
        const paymentOrderResponse = await paymentApi.createRazorpayOrder(
          orderPayload,
          checkoutRequestId,
        );
        const paymentOrder = paymentOrderResponse.data;
        pendingRazorpayOrderId = paymentOrder.orderId;
        const paymentResult = await openRazorpayCheckout({
          key: paymentOrder.keyId,
          amount: paymentOrder.amount,
          currency: paymentOrder.currency,
          name: 'Wornora',
          description: `Order ${paymentOrder.orderNumber}`,
          order_id: paymentOrder.razorpayOrderId,
          prefill: {
            name: paymentOrder.customer?.name,
            email: paymentOrder.customer?.email,
            contact: paymentOrder.customer?.contact,
          },
          theme: { color: '#9b1c1c' },
        });
        const verificationResponse = await paymentApi.verifyRazorpayPayment({
          orderId: paymentOrder.orderId,
          razorpayOrderId: paymentResult.razorpay_order_id,
          razorpayPaymentId: paymentResult.razorpay_payment_id,
          razorpaySignature: paymentResult.razorpay_signature,
        });
        order = verificationResponse.data.order || verificationResponse.data;
      }

      await refreshCart();
      addToast(`Order ${order.orderNumber || ''} placed successfully`, 'success');
      navigate(order?._id ? `/orders/${order._id}` : '/profile?tab=orders');
    } catch (err) {
      if (err.response?.status === 409 && err.response?.data?.message?.startsWith('Prices or discounts changed')) {
        setPriceNotice(err.response.data.message);
        setQuoteRevision((value) => value + 1);
        await refreshCart().catch(() => {});
        return;
      }
      if (err?.isRazorpayAborted && pendingRazorpayOrderId) {
        await paymentApi.cancelRazorpayOrder({
          orderId: pendingRazorpayOrderId,
          reason: err.message,
        }).catch(() => {});
      }
      addToast(err.response?.data?.message || err.message || 'Could not place order', 'error');
    } finally {
      checkoutAttemptRef.current = null;
      setPlacingOrder(false);
    }
  };

  // ---- Loading state (prevent empty-cart flash on reload) ----
  if (authLoading || (token && cartLoading)) {
    return (
      <Container className="py-10 sm:py-14">
        <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Cart' }]} className="mb-6" />
        <h1 className="font-heading text-3xl text-ink sm:text-4xl">Your Cart</h1>
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-3" aria-busy="true" aria-label="Loading cart">
          <div className="space-y-4 lg:col-span-2">
            <Skeleton className="h-32 w-full rounded-card" />
            <Skeleton className="h-32 w-full rounded-card" />
          </div>
          <div className="lg:col-span-1">
            <Skeleton className="h-80 w-full rounded-card" />
          </div>
        </div>
      </Container>
    );
  }

  // ---- Empty state ----
  if (cart.length === 0) {
    return (
      <Container className="py-14 sm:py-20">
        <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Cart' }]} className="mb-6" />
        <h1 className="font-heading text-3xl text-ink sm:text-4xl">Your Cart</h1>
        <div className="mt-8">
          <EmptyState
            icon="ShoppingBag"
            title="Your cart is empty"
            description="Explore our handcrafted collection and add your favourites."
            actionLabel="Start Shopping"
            actionTo="/shop"
          />
        </div>
      </Container>
    );
  }

  // ---- Happy path ----
  return (
    <Container className="py-10 sm:py-14">
      <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Cart' }]} className="mb-6" />

      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-accent text-xs uppercase tracking-[0.2em] text-gold-dark">
            Shopping Bag
          </p>
          <h1 ref={checkoutHeading} tabIndex={-1} className="mt-1 font-heading text-3xl text-ink sm:text-4xl">
            {isCheckout ? 'Checkout' : 'Your Cart'}
          </h1>
          <p className="mt-1 text-ink-soft">{pluralize(cartCount, 'item')} in your cart</p>
        </div>
      </header>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Items */}
        <section className="lg:col-span-2" aria-label="Cart items">
          <ul className="space-y-4">
            {cart.map((item) => {
              const key = getCartItemKey(item);
              const quoted = quotedItems.get(key);
              const displayItem = quoted?.quantity === item.quantity && quoted.originalPrice !== undefined
                ? { ...item, storefrontPricing: quoted }
                : item;
              return <li key={key}><CartItem item={displayItem} /></li>;
            })}
          </ul>

          {/* Cart actions */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => isCheckout ? setSearchParams({}) : navigate('/shop')}
              className="inline-flex h-11 items-center gap-2 font-accent text-sm font-semibold text-ink transition-colors hover:text-gold-dark"
            >
              <ArrowLeft size={16} />
              {isCheckout ? 'Back to cart' : 'Continue shopping'}
            </button>

            <button
              type="button"
              onClick={handleClearCart}
              className="inline-flex h-11 items-center gap-2 font-accent text-sm font-semibold text-ink-mute transition-colors hover:text-maroon"
            >
              <Trash2 size={16} />
              Clear cart
            </button>
          </div>
        </section>

        {/* Summary */}
        <aside className="lg:col-span-1">
          <div className="lg:sticky lg:top-28">
            {isCheckout && <div className="mb-4 rounded-card border border-sand bg-white p-4 shadow-soft">
              <div className="flex items-center justify-between gap-2">
                <p className="font-accent text-xs uppercase tracking-[0.18em] text-gold-dark">
                  Delivery Address
                </p>
                {token && (
                  <button
                    type="button"
                    onClick={() => navigate('/profile?tab=addresses')}
                    className="font-accent text-xs font-semibold text-gold-dark hover:text-ink"
                  >
                    Manage
                  </button>
                )}
              </div>
              {!token ? (
                <div className="mt-2">
                  <p className="text-sm text-ink-soft">
                    Sign in to use saved addresses and place your order.
                  </p>
                  <Button to="/login" state={{ from: '/cart?step=checkout' }} className="mt-3">Sign In</Button>
                </div>
              ) : addressLoading ? (
                <p className="mt-2 text-sm text-ink-soft">Loading addresses...</p>
              ) : selectedAddress ? (
                <div className="mt-2 space-y-2 text-sm text-ink-soft">
                  {addresses.length > 1 && (
                    <select
                      aria-label="Select delivery address"
                      value={selectedAddressId}
                      onChange={(e) => setSelectedAddressId(e.target.value)}
                      className="w-full rounded-input border border-sand bg-cream px-3 py-2 text-sm text-ink focus:border-gold focus:outline-none"
                    >
                      {addresses.map((addr) => (
                        <option key={addr._id} value={addr._id}>
                          {addr.fullName} — {addr.addressLine1}, {addr.city} ({addr.postalCode})
                          {addr.isDefault ? ' [Default]' : ''}
                        </option>
                      ))}
                    </select>
                  )}

                  <div>
                    <p className="font-medium text-ink">{selectedAddress.fullName}</p>
                    <p>{selectedAddress.addressLine1}</p>
                    {selectedAddress.addressLine2 && <p>{selectedAddress.addressLine2}</p>}
                    <p>
                      {selectedAddress.city}, {selectedAddress.state} {selectedAddress.postalCode}
                    </p>
                    <p className="mt-1 text-ink-mute">{selectedAddress.phone}</p>
                  </div>

                  {addresses.length > 1 && (
                    <div className="border-t border-sand/60 pt-2">
                      <label className="flex items-center gap-2 text-xs text-ink-soft cursor-pointer">
                        <input
                          type="checkbox"
                          checked={useSeparateBilling}
                          onChange={(e) => setUseSeparateBilling(e.target.checked)}
                          className="accent-gold-dark"
                        />
                        Use a different billing address
                      </label>
                      {useSeparateBilling && (
                        <select
                          aria-label="Select billing address"
                          value={billingAddressId}
                          onChange={(e) => setBillingAddressId(e.target.value)}
                          className="mt-2 w-full rounded-input border border-sand bg-cream px-3 py-2 text-sm text-ink focus:border-gold focus:outline-none"
                        >
                          {addresses.map((addr) => (
                            <option key={addr._id} value={addr._id}>
                              {addr.fullName} — {addr.addressLine1}, {addr.city}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  )}

                  <div className="border-t border-sand/60 pt-2">
                    <label htmlFor="delivery-notes" className="block text-xs text-ink-mute mb-1">
                      Delivery instructions (optional)
                    </label>
                    <textarea
                      id="delivery-notes"
                      rows={2}
                      maxLength={500}
                      value={deliveryNotes}
                      onChange={(e) => setDeliveryNotes(e.target.value)}
                      placeholder="Landmark, call before arrival, or gift note..."
                      className="w-full rounded-input border border-sand bg-cream px-3 py-2 text-xs text-ink placeholder:text-ink-mute focus:border-gold focus:outline-none"
                    />
                  </div>

                  {shippingLoading && <p className="pt-1 text-xs text-ink-mute">Calculating delivery charges...</p>}
                  {shippingError && <p className="pt-1 text-xs text-maroon">{shippingError}</p>}
                  {shippingQuote?.recommendedCourier && (
                    <p className="pt-1 text-xs text-teal">
                      {shippingQuote.recommendedCourier.courierName} · estimated delivery in{' '}
                      {shippingQuote.recommendedCourier.estimatedDeliveryDays.min}–{shippingQuote.recommendedCourier.estimatedDeliveryDays.max} days
                    </p>
                  )}
                </div>
              ) : (
                <div className="mt-2">
                  <p className="text-sm text-ink-soft">
                    Add a delivery address before placing your order.
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate('/profile?tab=addresses')}
                    className="mt-2 font-accent text-sm font-semibold text-gold-dark hover:text-ink"
                  >
                    Add address
                  </button>
                </div>
              )}
            </div>}
            {isCheckout && priceNotice && <p role="status" className="mb-3 rounded-input border border-maroon/30 p-3 text-sm text-maroon">{priceNotice}</p>}
            <OrderSummary
              subtotal={shippingQuote?.subtotal ?? cartTotal}
              coupon={coupon && { ...coupon, discount: shippingQuote?.discount ?? coupon.discount }}
              shippingQuote={shippingQuote}
              shippingPolicy={shippingPolicy}
              isCheckout={isCheckout}
              shippingLoading={shippingLoading}
              paymentMethod={paymentMethod}
              onPaymentMethodChange={setPaymentMethod}
              onApplyCoupon={handleApplyCoupon}
              onRemoveCoupon={handleRemoveCoupon}
              onCheckout={isCheckout ? handleCheckout : () => setSearchParams({ step: 'checkout' })}
              checkoutLabel={isCheckout ? (placingOrder ? 'Processing Order…' : 'Place Order') : 'Proceed to Checkout'}
              checkoutDisabled={isCheckout && (placingOrder || addressLoading || shippingLoading || !token || !shippingQuote)}
            />
          </div>
        </aside>
      </div>
    </Container>
  );
}
