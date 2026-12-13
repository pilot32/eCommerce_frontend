import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
  const [defaultAddress, setDefaultAddress] = useState(null);
  const [addressLoading, setAddressLoading] = useState(false);
  const [shippingQuote, setShippingQuote] = useState(null);
  const [shippingLoading, setShippingLoading] = useState(false);
  const [shippingError, setShippingError] = useState('');
  const [placingOrder, setPlacingOrder] = useState(false);
  const checkoutAttemptRef = useRef(null);
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const defaultAddressId = defaultAddress?._id;
  const cartQuoteKey = cart.map((item) => `${item._id}:${item.quantity}:${item.priceAddition || item.price}`).join('|');

  useEffect(() => {
    if (!token || cart.length === 0) {
      setDefaultAddress(null);
      return;
    }

    let active = true;
    const loadDefaultAddress = async () => {
      setAddressLoading(true);
      try {
        const response = await addressApi.getDefault();
        if (active) setDefaultAddress(response.data.address || response.data || null);
      } catch (err) {
        if (active) setDefaultAddress(null);
      } finally {
        if (active) setAddressLoading(false);
      }
    };

    loadDefaultAddress();
    return () => { active = false; };
  }, [token, cart.length]);

  useEffect(() => {
    if (!token || !defaultAddressId || !cartQuoteKey) {
      setShippingQuote(null);
      setShippingError('');
      return;
    }

    let active = true;
    const loadShippingQuote = async () => {
      setShippingLoading(true);
      setShippingError('');
      try {
        const response = await shippingApi.getQuote({
          shippingAddressId: defaultAddressId,
          paymentMethod,
        });
        if (active) setShippingQuote(response.data);
      } catch (err) {
        if (active) {
          setShippingQuote(null);
          setShippingError(err.response?.data?.message || 'Delivery charges could not be calculated');
        }
      } finally {
        if (active) setShippingLoading(false);
      }
    };

    loadShippingQuote();
    return () => { active = false; };
  }, [token, defaultAddressId, cartQuoteKey, coupon?.code, coupon?.discount, paymentMethod]);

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
      navigate('/login', { state: { from: '/cart' } });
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

    if (!defaultAddress?._id) {
      addToast('Add a default delivery address before checkout', 'error');
      navigate('/profile?tab=addresses');
      return;
    }

    const checkoutRequestId = crypto.randomUUID();
    checkoutAttemptRef.current = checkoutRequestId;
    setPlacingOrder(true);
    let pendingRazorpayOrderId = null;
    try {
      let order;

      if (paymentMethod === 'COD') {
        const response = await orderApi.create(
          {
            shippingAddressId: defaultAddress._id,
            paymentMethod: 'COD',
          },
          checkoutRequestId,
        );
        order = response.data.order || response.data;
      } else {
        await loadRazorpayCheckout();
        const paymentOrderResponse = await paymentApi.createRazorpayOrder(
          { shippingAddressId: defaultAddress._id },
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
      navigate('/profile?tab=orders');
    } catch (err) {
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
          <h1 className="mt-1 font-heading text-3xl text-ink sm:text-4xl">Your Cart</h1>
          <p className="mt-1 text-ink-soft">{pluralize(cartCount, 'item')} in your cart</p>
        </div>
      </header>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Items */}
        <section className="lg:col-span-2" aria-label="Cart items">
          <ul className="space-y-4">
            {cart.map((item) => (
              <li key={getCartItemKey(item)}>
                <CartItem item={item} />
              </li>
            ))}
          </ul>

          {/* Cart actions */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="inline-flex h-11 items-center gap-2 font-accent text-sm font-semibold text-ink transition-colors hover:text-gold-dark"
            >
              <ArrowLeft size={16} />
              Continue shopping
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
            <div className="mb-4 rounded-card border border-sand bg-white p-4 shadow-soft">
              <p className="font-accent text-xs uppercase tracking-[0.18em] text-gold-dark">
                Delivery Address
              </p>
              {!token ? (
                <div className="mt-2">
                  <p className="text-sm text-ink-soft">
                    Sign in to use saved addresses and place a COD order.
                  </p>
                  <Button to="/login" className="mt-3">Sign In</Button>
                </div>
              ) : addressLoading ? (
                <p className="mt-2 text-sm text-ink-soft">Loading address...</p>
              ) : defaultAddress ? (
                <div className="mt-2 text-sm text-ink-soft">
                  <p className="font-medium text-ink">{defaultAddress.fullName}</p>
                  <p>{defaultAddress.addressLine1}</p>
                  {defaultAddress.addressLine2 && <p>{defaultAddress.addressLine2}</p>}
                  <p>
                    {defaultAddress.city}, {defaultAddress.state} {defaultAddress.postalCode}
                  </p>
                  <p className="mt-1 text-ink-mute">{defaultAddress.phone}</p>
                  {shippingLoading && <p className="mt-3 text-xs text-ink-mute">Calculating delivery charges...</p>}
                  {shippingError && <p className="mt-3 text-xs text-maroon">{shippingError}</p>}
                  {shippingQuote?.recommendedCourier && (
                    <p className="mt-3 text-xs text-teal">
                      {shippingQuote.recommendedCourier.courierName} · estimated delivery in{' '}
                      {shippingQuote.recommendedCourier.estimatedDeliveryDays.min}–{shippingQuote.recommendedCourier.estimatedDeliveryDays.max} days
                    </p>
                  )}
                </div>
              ) : (
                <div className="mt-2">
                  <p className="text-sm text-ink-soft">
                    Add a default address before placing your COD order.
                  </p>
                  <button
                    type="button"
                    onClick={() => navigate('/profile?tab=addresses')}
                    className="mt-2 font-accent text-sm font-semibold text-gold-dark hover:text-ink"
                  >
                    Manage addresses
                  </button>
                </div>
              )}
            </div>
            <OrderSummary
              subtotal={cartTotal}
              coupon={coupon}
              shippingQuote={shippingQuote}
              shippingLoading={shippingLoading}
              paymentMethod={paymentMethod}
              onPaymentMethodChange={setPaymentMethod}
              onApplyCoupon={handleApplyCoupon}
              onRemoveCoupon={handleRemoveCoupon}
              onCheckout={handleCheckout}
              checkoutLabel={placingOrder ? 'Processing Order...' : paymentMethod === 'COD' ? 'Place COD Order' : 'Pay Online (Test)'}
              checkoutDisabled={placingOrder || addressLoading || shippingLoading || Boolean(token && defaultAddress && !shippingQuote)}
            />
          </div>
        </aside>
      </div>
    </Container>
  );
}
