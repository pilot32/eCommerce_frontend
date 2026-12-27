import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, ChevronUp, ExternalLink, RotateCcw, Truck } from 'lucide-react';
import Card from '../ui/Card';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import SmartImage from '../ui/SmartImage';
import EmptyState from '../ui/EmptyState';
import { orderApi } from '../../services/orderApi';
import { useToast } from '../../context/ToastContext';
import { formatCurrency, formatDate, pluralize } from '../../utils/format';

/** Map an order status to a Badge variant. */
const STATUS_VARIANT = {
  Delivered: 'new',
  Shipped: 'gold',
  Processing: 'soft',
  Pending: 'neutral',
  DELIVERED: 'new',
  SHIPPED: 'gold',
  OUT_FOR_DELIVERY: 'gold',
  CONFIRMED: 'soft',
  PLACED: 'neutral',
  CANCELLED: 'sale',
  RETURNED: 'neutral',
};

const CANCELLABLE_STATUSES = ['PLACED', 'CONFIRMED'];
const RETURN_REASONS = [
  'Size or fit issue',
  'Received wrong item',
  'Item damaged or defective',
  'Colour / style mismatch',
  'Quality did not match expectation',
  'Other',
];

const formatStatus = (status) =>
  String(status || 'Pending')
    .toLowerCase()
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');

const normalizeOrderItem = (item) => {
  const variantParts = [item.selectedSize, item.selectedColor].filter(Boolean);
  const rawProductId = item.productId?._id || item.productId || '';
  return {
    _id: `${item._id || rawProductId || item.name}-${item.selectedSize || ''}-${item.selectedColor || ''}`,
    productId: rawProductId ? String(rawProductId) : '',
    name: item.name || item.productName || item.productId?.name || 'Product',
    image: item.image || item.productImage || item.productId?.images?.[0] || '',
    variant: item.variant || variantParts.join(' · '),
    qty: item.qty || item.quantity || 1,
    price: item.price || item.unitPrice || item.discountedPrice || 0,
  };
};

const normalizeOrder = (order) => ({
  _id: order._id,
  id: order.orderNumber || order.id || order._id,
  status: order.orderStatus || order.status || 'Pending',
  date: order.createdAt || order.date,
  deliveryDate: order.deliveryDate || order.updatedAt || order.createdAt,
  subTotal: order.subTotal,
  discountAmount: order.discountAmount || 0,
  deliveryCharges: order.deliveryCharges || 0,
  total: order.grandTotal || order.total || 0,
  items: (order.orderItems || order.items || []).map(normalizeOrderItem),
  paymentMethod: order.paymentMethod || order.payment?.method,
  paymentStatus: order.payment?.status,
  trackingNumber: order.trackingNumber || '',
  trackingUrl: order.trackingUrl || '',
  courierName: order.shippingQuote?.courierName || '',
  shippingAddress: order.shippingAddress || null,
  appliedCoupon: order.appliedCoupon || null,
});

/** A single expandable order card. */
function OrderRow({ order, returnRequest, nowMs, onOrderUpdated, onReturnCreated }) {
  const { addToast } = useToast();
  const [expanded, setExpanded] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [showReturnForm, setShowReturnForm] = useState(false);
  const [returnReason, setReturnReason] = useState(RETURN_REASONS[0]);
  const [preferredResolution, setPreferredResolution] = useState('REFUND');
  const [returnComments, setReturnComments] = useState('');
  const [submittingReturn, setSubmittingReturn] = useState(false);

  const viewOrder = normalizeOrder(order);
  const itemCount = viewOrder.items.reduce((sum, item) => sum + item.qty, 0);
  const normalizedStatus = String(viewOrder.status).toUpperCase();
  const canCancel =
    Boolean(viewOrder._id) &&
    CANCELLABLE_STATUSES.includes(normalizedStatus) &&
    viewOrder.paymentStatus !== 'PAID';

  const daysSinceDelivery = viewOrder.deliveryDate
    ? (nowMs - new Date(viewOrder.deliveryDate).getTime()) / (1000 * 60 * 60 * 24)
    : 999;
  const hasActiveReturn = Boolean(returnRequest && returnRequest.status !== 'REJECTED');
  const canRequestReturn =
    Boolean(viewOrder._id) &&
    normalizedStatus === 'DELIVERED' &&
    daysSinceDelivery <= 7 &&
    !hasActiveReturn;

  const handleCancelOrder = async () => {
    setCancelling(true);
    try {
      await orderApi.cancel(viewOrder._id, {
        cancellationReason: cancelReason.trim(),
      });
      addToast(`Order ${viewOrder.id} cancelled`, 'info');
      setConfirmCancel(false);
      await onOrderUpdated?.();
    } catch (err) {
      addToast(err.response?.data?.message || 'Could not cancel order', 'error');
    } finally {
      setCancelling(false);
    }
  };

  const handleRequestReturn = async (e) => {
    e.preventDefault();
    setSubmittingReturn(true);
    try {
      await orderApi.requestReturn(viewOrder._id, {
        reason: returnReason,
        preferredResolution,
        comments: returnComments.trim(),
      });
      addToast(`Return request submitted for ${viewOrder.id}`, 'success');
      setShowReturnForm(false);
      setReturnComments('');
      await onReturnCreated?.();
      await onOrderUpdated?.();
    } catch (err) {
      addToast(err.response?.data?.message || 'Could not submit return request', 'error');
    } finally {
      setSubmittingReturn(false);
    }
  };

  return (
    <Card className="overflow-hidden p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            {viewOrder._id ? (
              <Link
                to={`/orders/${viewOrder._id}`}
                className="break-all font-heading text-lg text-ink hover:text-gold-dark hover:underline"
              >
                {viewOrder.id}
              </Link>
            ) : (
              <h3 className="break-all font-heading text-lg text-ink">{viewOrder.id}</h3>
            )}
            <Badge variant={STATUS_VARIANT[viewOrder.status] || 'neutral'}>
              {formatStatus(viewOrder.status)}
            </Badge>
            {returnRequest && (
              <Badge variant={returnRequest.status === 'REJECTED' ? 'sale' : 'gold'}>
                Return: {formatStatus(returnRequest.status)}
              </Badge>
            )}
          </div>
          <p className="mt-1 text-sm text-ink-mute">{formatDate(viewOrder.date)}</p>
          {viewOrder.paymentMethod && (
            <p className="mt-1 text-xs uppercase tracking-[0.16em] text-ink-mute">
              {viewOrder.paymentMethod}
              {viewOrder.paymentStatus ? ` · ${formatStatus(viewOrder.paymentStatus)}` : ''}
            </p>
          )}
        </div>

        <div className="text-right">
          <p className="font-heading text-lg text-ink">{formatCurrency(viewOrder.total)}</p>
          <p className="text-sm text-ink-mute">{pluralize(itemCount, 'item')}</p>
        </div>
      </div>

      {(viewOrder.trackingNumber || viewOrder.trackingUrl || viewOrder.courierName) && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-input border border-sand/70 bg-ivory px-3.5 py-2.5 text-sm">
          <div className="flex items-center gap-2 text-ink-soft">
            <Truck size={16} className="shrink-0 text-gold-dark" />
            <span>
              {viewOrder.courierName ? `${viewOrder.courierName}` : 'Shipment'}
              {viewOrder.trackingNumber ? ` · Tracking: ${viewOrder.trackingNumber}` : ''}
            </span>
          </div>
          {viewOrder.trackingUrl && (
            <a
              href={viewOrder.trackingUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-accent text-xs font-semibold text-gold-dark hover:text-ink hover:underline"
            >
              Track Shipment <ExternalLink size={13} />
            </a>
          )}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-3">
        {viewOrder.items.map((item) => (
          <SmartImage
            key={item._id}
            src={item.image}
            alt={item.name}
            className="h-14 w-14 shrink-0 rounded-image"
          />
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {canCancel && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setConfirmCancel((prev) => !prev)}
              className="text-maroon hover:bg-maroon/10"
            >
              Cancel Order
            </Button>
          )}
          {canRequestReturn && (
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<RotateCcw size={14} />}
              onClick={() => setShowReturnForm((prev) => !prev)}
              className="text-gold-dark hover:bg-gold-glow/60"
            >
              Request Return
            </Button>
          )}
          {viewOrder._id && (
            <Button
              variant="ghost"
              size="sm"
              to={`/orders/${viewOrder._id}`}
            >
              View Receipt
            </Button>
          )}
        </div>

        <Button
          variant="ghost"
          size="sm"
          rightIcon={expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
        >
          {expanded ? 'Hide Details' : 'View Details'}
        </Button>
      </div>

      {showReturnForm && canRequestReturn && (
        <form onSubmit={handleRequestReturn} className="mt-3 space-y-3 rounded-input border border-gold/40 bg-ivory p-4">
          <p className="font-accent text-sm font-semibold text-ink">
            Request Return / Exchange for {viewOrder.id}
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-ink-soft mb-1">Reason</label>
              <select
                value={returnReason}
                onChange={(e) => setReturnReason(e.target.value)}
                className="w-full rounded-input border border-sand bg-cream px-3 py-2 text-sm text-ink focus:border-gold focus:outline-none"
              >
                {RETURN_REASONS.map((reason) => (
                  <option key={reason} value={reason}>
                    {reason}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-soft mb-1">Preferred Resolution</label>
              <select
                value={preferredResolution}
                onChange={(e) => setPreferredResolution(e.target.value)}
                className="w-full rounded-input border border-sand bg-cream px-3 py-2 text-sm text-ink focus:border-gold focus:outline-none"
              >
                <option value="REFUND">Refund</option>
                <option value="EXCHANGE">Size / Product Exchange</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-ink-soft mb-1">Additional notes (optional)</label>
            <textarea
              rows={2}
              value={returnComments}
              onChange={(e) => setReturnComments(e.target.value)}
              maxLength={800}
              placeholder="Share details so our team can review quickly..."
              className="w-full rounded-input border border-sand bg-cream px-3 py-2 text-sm text-ink placeholder:text-ink-mute focus:border-gold focus:outline-none"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" size="sm" loading={submittingReturn}>
              Submit Return Request
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={submittingReturn}
              onClick={() => setShowReturnForm(false)}
            >
              Close
            </Button>
          </div>
        </form>
      )}

      {confirmCancel && canCancel && (
        <div className="mt-3 rounded-input border border-maroon/25 bg-maroon/5 p-4 space-y-3">
          <p className="font-accent text-sm font-semibold text-ink">
            Cancel order {viewOrder.id}?
          </p>
          <input
            type="text"
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            placeholder="Reason for cancellation (optional)"
            maxLength={300}
            className="w-full rounded-input border border-sand bg-cream px-3 py-2 text-sm text-ink placeholder:text-ink-mute focus:border-gold focus:outline-none"
          />
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="secondary"
              loading={cancelling}
              onClick={handleCancelOrder}
            >
              Confirm Cancellation
            </Button>
            <Button
              size="sm"
              variant="ghost"
              disabled={cancelling}
              onClick={() => setConfirmCancel(false)}
            >
              Keep Order
            </Button>
          </div>
        </div>
      )}

      {expanded && (
        <div className="mt-3 space-y-4 border-t border-sand/70 pt-3">
          <ul className="divide-y divide-sand/70">
            {viewOrder.items.map((item) => (
              <li key={item._id} className="flex items-center gap-4 py-3">
                <Link
                  to={item.productId ? `/product/${item.productId}` : '/shop'}
                  className="shrink-0"
                >
                  <SmartImage
                    src={item.image}
                    alt={item.name}
                    className="h-16 w-16 shrink-0 rounded-image"
                  />
                </Link>
                <div className="min-w-0 flex-1">
                  <Link
                    to={item.productId ? `/product/${item.productId}` : '/shop'}
                    className="block truncate font-medium text-ink hover:text-gold-dark hover:underline"
                  >
                    {item.name}
                  </Link>
                  {item.variant && (
                    <p className="text-sm text-ink-mute">{item.variant}</p>
                  )}
                  {normalizedStatus === 'DELIVERED' && item.productId && (
                    <Link
                      to={`/product/${item.productId}#reviews`}
                      className="mt-1 inline-block font-accent text-xs font-semibold text-gold-dark hover:text-ink hover:underline"
                    >
                      Write a Review
                    </Link>
                  )}
                </div>
                <p className="shrink-0 text-sm text-ink-soft">
                  {item.qty} &times; {formatCurrency(item.price)}
                </p>
              </li>
            ))}
          </ul>

          <div className="grid gap-4 border-t border-sand/70 pt-3 sm:grid-cols-2 text-sm">
            {viewOrder.shippingAddress && (
              <div>
                <p className="font-accent text-xs uppercase tracking-[0.14em] text-ink-mute">
                  Delivery Address
                </p>
                <p className="mt-1 font-medium text-ink">{viewOrder.shippingAddress.fullName}</p>
                <p className="text-ink-soft">
                  {viewOrder.shippingAddress.addressLine1}
                  {viewOrder.shippingAddress.addressLine2 ? `, ${viewOrder.shippingAddress.addressLine2}` : ''}
                </p>
                <p className="text-ink-soft">
                  {[
                    viewOrder.shippingAddress.city,
                    viewOrder.shippingAddress.state,
                    viewOrder.shippingAddress.postalCode,
                  ].filter(Boolean).join(', ')}
                </p>
                {viewOrder.shippingAddress.phone && (
                  <p className="text-ink-mute">{viewOrder.shippingAddress.phone}</p>
                )}
              </div>
            )}

            <div className="space-y-1 sm:text-right">
              {viewOrder.subTotal != null && (
                <p className="text-ink-soft">Subtotal: {formatCurrency(viewOrder.subTotal)}</p>
              )}
              {viewOrder.discountAmount > 0 && (
                <p className="text-maroon">
                  Discount{viewOrder.appliedCoupon?.code ? ` (${viewOrder.appliedCoupon.code})` : ''}: -
                  {formatCurrency(viewOrder.discountAmount)}
                </p>
              )}
              <p className="text-ink-soft">
                Delivery: {viewOrder.deliveryCharges > 0 ? formatCurrency(viewOrder.deliveryCharges) : 'FREE'}
              </p>
              <p className="font-heading text-base text-ink">
                Total: {formatCurrency(viewOrder.total)}
              </p>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}

/**
 * Customer order history — a list of expandable order cards,
 * or a friendly empty state when there are no orders.
 */
export default function OrderHistory({ orders = [], loading = false, signedIn = true, onOrderUpdated }) {
  const [statusTab, setStatusTab] = useState('ALL');
  const [returns, setReturns] = useState([]);
  const [nowMs] = useState(() => Date.now());

  const fetchReturns = async () => {
    if (!signedIn) return;
    try {
      const res = await orderApi.getMyReturns();
      setReturns(res.data?.returns || []);
    } catch {
      // Non-blocking fallback
    }
  };

  useEffect(() => {
    let active = true;
    if (!signedIn) return;
    orderApi
      .getMyReturns()
      .then((res) => {
        if (active) setReturns(res.data?.returns || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [signedIn]);

  if (!signedIn) {
    return (
      <EmptyState
        icon="Package"
        title="Sign in to view orders"
        description="Your orders are saved to your account."
        actionLabel="Sign In"
        actionTo="/login"
      />
    );
  }

  if (loading) {
    return <p className="text-ink-soft">Loading orders...</p>;
  }

  if (orders.length === 0) {
    return (
      <EmptyState
        icon="Package"
        title="No orders yet"
        description="When you place an order, it will appear here for easy tracking."
        actionLabel="Start Shopping"
        actionTo="/shop"
      />
    );
  }

  const returnByOrderId = {};
  for (const ret of returns) {
    const key = String(ret.orderId?._id || ret.orderId || '');
    if (key && !returnByOrderId[key]) {
      returnByOrderId[key] = ret;
    }
  }

  const filteredOrders = orders.filter((order) => {
    const status = String(order.orderStatus || order.status || '').toUpperCase();
    if (statusTab === 'ACTIVE') {
      return ['PENDING', 'PLACED', 'CONFIRMED', 'SHIPPED', 'OUT_FOR_DELIVERY'].includes(status);
    }
    if (statusTab === 'DELIVERED') {
      return status === 'DELIVERED';
    }
    if (statusTab === 'CLOSED') {
      return ['CANCELLED', 'RETURNED'].includes(status);
    }
    return true;
  });

  const tabs = [
    { id: 'ALL', label: `All (${orders.length})` },
    { id: 'ACTIVE', label: 'Active' },
    { id: 'DELIVERED', label: 'Delivered' },
    { id: 'CLOSED', label: 'Cancelled / Returned' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setStatusTab(tab.id)}
            className={`rounded-full px-3.5 py-1.5 font-accent text-xs font-semibold transition-colors ${
              statusTab === tab.id
                ? 'bg-ink text-cream'
                : 'border border-sand bg-white text-ink-soft hover:border-gold hover:text-ink'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {filteredOrders.length === 0 ? (
        <Card className="p-6 text-center text-sm text-ink-soft">
          No orders in this category.
        </Card>
      ) : (
        filteredOrders.map((order) => (
          <OrderRow
            key={order.orderNumber || order.id || order._id}
            order={order}
            returnRequest={returnByOrderId[String(order._id || '')] || null}
            nowMs={nowMs}
            onOrderUpdated={onOrderUpdated}
            onReturnCreated={fetchReturns}
          />
        ))
      )}
    </div>
  );
}
