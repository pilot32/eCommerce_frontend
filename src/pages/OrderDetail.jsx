import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, ExternalLink, Printer, RotateCcw, Truck } from 'lucide-react';
import Container from '../components/ui/Container';
import Breadcrumb from '../components/ui/Breadcrumb';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import SmartImage from '../components/ui/SmartImage';
import EmptyState from '../components/ui/EmptyState';
import { Skeleton } from '../components/ui/Skeleton';
import { orderApi } from '../services/orderApi';
import { useToast } from '../context/ToastContext';
import { formatCurrency, formatDate } from '../utils/format';

const STEPS = ['PLACED', 'CONFIRMED', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED'];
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

/**
 * OrderDetail — Customer order receipt, itemized breakdown, shipment tracking,
 * printable summary, and post-purchase actions (Cancel / Request Return).
 */
export default function OrderDetail() {
  const { id } = useParams();
  const { addToast } = useToast();
  const [order, setOrder] = useState(null);
  const [myReturns, setMyReturns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelling, setCancelling] = useState(false);
  const [showReturnForm, setShowReturnForm] = useState(false);
  const [returnReason, setReturnReason] = useState(RETURN_REASONS[0]);
  const [preferredResolution, setPreferredResolution] = useState('REFUND');
  const [returnComments, setReturnComments] = useState('');
  const [submittingReturn, setSubmittingReturn] = useState(false);
  const [nowMs] = useState(() => Date.now());

  const loadOrder = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [orderRes, returnsRes] = await Promise.all([
        orderApi.getById(id),
        orderApi.getMyReturns().catch(() => ({ data: { returns: [] } })),
      ]);
      setOrder(orderRes.data?.order || orderRes.data || null);
      setMyReturns(returnsRes.data?.returns || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load order details');
      setOrder(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  if (loading) {
    return (
      <Container className="py-10 sm:py-14">
        <Skeleton className="h-8 w-56 rounded-input" />
        <Skeleton className="mt-6 h-80 w-full rounded-card" />
      </Container>
    );
  }

  if (error || !order) {
    return (
      <Container className="py-14">
        <EmptyState
          icon="Package"
          title="Order unavailable"
          description={error || 'We could not find that order in your account.'}
          actionLabel="Back to Orders"
          actionTo="/profile?tab=orders"
        />
      </Container>
    );
  }

  const normalizedStatus = String(order.orderStatus || '').toUpperCase();
  const paymentStatus = order.payment?.status || 'PENDING';
  const activeStep = STEPS.indexOf(normalizedStatus);
  const matchingReturn = myReturns.find(
    (ret) => String(ret.orderId?._id || ret.orderId || '') === String(order._id)
  );
  const deliveryReference = order.deliveryDate || order.updatedAt || order.createdAt;
  const elapsedDays = deliveryReference
    ? (nowMs - new Date(deliveryReference).getTime()) / (1000 * 60 * 60 * 24)
    : 999;

  const canCancel =
    ['PLACED', 'CONFIRMED'].includes(normalizedStatus) && paymentStatus !== 'PAID';
  const canRequestReturn =
    normalizedStatus === 'DELIVERED' &&
    elapsedDays <= 7 &&
    (!matchingReturn || matchingReturn.status === 'REJECTED');

  const handleCancelOrder = async () => {
    setCancelling(true);
    try {
      await orderApi.cancel(order._id, { cancellationReason: 'Cancelled from receipt page' });
      addToast(`Order ${order.orderNumber} cancelled`, 'info');
      await loadOrder();
    } catch (err) {
      addToast(err.response?.data?.message || 'Could not cancel order', 'error');
    } finally {
      setCancelling(false);
    }
  };

  const handleReturnSubmit = async (e) => {
    e.preventDefault();
    setSubmittingReturn(true);
    try {
      await orderApi.requestReturn(order._id, {
        reason: returnReason,
        preferredResolution,
        comments: returnComments.trim(),
      });
      addToast('Return request submitted successfully', 'success');
      setShowReturnForm(false);
      setReturnComments('');
      await loadOrder();
    } catch (err) {
      addToast(err.response?.data?.message || 'Could not submit return request', 'error');
    } finally {
      setSubmittingReturn(false);
    }
  };

  const shippingFee = order.shippingQuote?.shippingFee;
  const codFee = order.shippingQuote?.codFee;

  return (
    <Container className="py-10 sm:py-14">
      <Breadcrumb
        items={[
          { label: 'Home', to: '/' },
          { label: 'My Orders', to: '/profile?tab=orders' },
          { label: order.orderNumber || 'Order Receipt' },
        ]}
        className="mb-6 print:hidden"
      />

      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            to="/profile?tab=orders"
            className="mb-2 inline-flex items-center gap-1.5 font-accent text-xs font-semibold text-ink-soft hover:text-gold-dark print:hidden"
          >
            <ArrowLeft size={14} /> Back to My Orders
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-heading text-2xl text-ink sm:text-3xl">
              Order {order.orderNumber}
            </h1>
            <Badge variant={normalizedStatus === 'CANCELLED' ? 'sale' : 'gold'}>
              {formatStatus(order.orderStatus)}
            </Badge>
            {matchingReturn && (
              <Badge variant={matchingReturn.status === 'REJECTED' ? 'sale' : 'new'}>
                Return: {formatStatus(matchingReturn.status)}
              </Badge>
            )}
          </div>
          <p className="mt-1 text-sm text-ink-mute">
            Placed on {formatDate(order.createdAt)} · Tax-inclusive pricing
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            leftIcon={<Printer size={15} />}
            onClick={() => window.print()}
          >
            Print Receipt
          </Button>
          {canCancel && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              loading={cancelling}
              onClick={handleCancelOrder}
              className="text-maroon hover:bg-maroon/10"
            >
              Cancel Order
            </Button>
          )}
          {canRequestReturn && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              leftIcon={<RotateCcw size={15} />}
              onClick={() => setShowReturnForm((prev) => !prev)}
            >
              Request Return
            </Button>
          )}
        </div>
      </div>

      {showReturnForm && canRequestReturn && (
        <Card className="mb-6 border border-gold/40 bg-ivory p-5 print:hidden">
          <form onSubmit={handleReturnSubmit} className="space-y-4">
            <h2 className="font-heading text-lg text-ink">Request Return or Exchange</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-ink-soft">Reason</label>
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
                <label className="mb-1 block text-xs font-medium text-ink-soft">Preferred Resolution</label>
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
              <label className="mb-1 block text-xs font-medium text-ink-soft">Comments (optional)</label>
              <textarea
                rows={2}
                maxLength={800}
                value={returnComments}
                onChange={(e) => setReturnComments(e.target.value)}
                placeholder="Any extra context for our support team..."
                className="w-full rounded-input border border-sand bg-cream px-3 py-2 text-sm text-ink placeholder:text-ink-mute focus:border-gold focus:outline-none"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" size="sm" loading={submittingReturn}>
                Submit Return Request
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setShowReturnForm(false)}
              >
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      )}

      {!['CANCELLED', 'RETURNED', 'PENDING'].includes(normalizedStatus) && (
        <Card className="mb-6 p-5">
          <p className="mb-3 font-accent text-xs uppercase tracking-[0.16em] text-ink-mute">
            Order Journey
          </p>
          <ol className="grid grid-cols-1 gap-2.5 sm:grid-cols-5">
            {STEPS.map((step, index) => {
              const completed = activeStep >= index;
              return (
                <li
                  key={step}
                  className={`flex items-center gap-2 rounded-input border px-3 py-2.5 text-xs ${
                    completed
                      ? 'border-gold bg-gold-glow/40 font-semibold text-ink'
                      : 'border-sand/70 bg-ivory text-ink-mute'
                  }`}
                >
                  <CheckCircle2 size={14} className={completed ? 'text-gold-dark' : 'text-sand'} />
                  {formatStatus(step)}
                </li>
              );
            })}
          </ol>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card className="p-6">
            <h2 className="font-heading text-xl text-ink">Items Ordered</h2>
            <ul className="mt-4 divide-y divide-sand/70">
              {(order.orderItems || []).map((item, idx) => {
                const productId = item.productId?._id || item.productId || '';
                const variants = [item.selectedSize, item.selectedColor].filter(Boolean).join(' · ');
                return (
                  <li key={`${productId}-${idx}`} className="flex items-center gap-4 py-4">
                    <Link to={productId ? `/product/${productId}` : '/shop'} className="shrink-0">
                      <SmartImage
                        src={item.image}
                        alt={item.name}
                        className="h-20 w-16 rounded-image"
                      />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <Link
                        to={productId ? `/product/${productId}` : '/shop'}
                        className="font-medium text-ink hover:text-gold-dark hover:underline"
                      >
                        {item.name}
                      </Link>
                      {variants && <p className="mt-0.5 text-sm text-ink-mute">{variants}</p>}
                      <p className="mt-1 text-xs text-ink-soft">
                        Qty: {item.quantity} &times; {formatCurrency(item.unitPrice)}
                      </p>
                      {normalizedStatus === 'DELIVERED' && productId && (
                        <Link
                          to={`/product/${productId}#reviews`}
                          className="mt-1 inline-block font-accent text-xs font-semibold text-gold-dark hover:underline print:hidden"
                        >
                          Write a Review
                        </Link>
                      )}
                    </div>
                    <p className="font-heading text-base text-ink">
                      {formatCurrency(item.totalPrice ?? item.lineTotal ?? item.unitPrice * item.quantity)}
                    </p>
                  </li>
                );
              })}
            </ul>
          </Card>

          {(order.trackingNumber || order.trackingUrl || order.shippingQuote?.courierName) && (
            <Card className="flex flex-wrap items-center justify-between gap-3 p-5 text-sm">
              <div className="flex items-center gap-2 text-ink-soft">
                <Truck size={16} className="text-gold-dark" />
                <span>
                  {order.shippingQuote?.courierName || 'Courier'}
                  {order.trackingNumber ? ` · Tracking #: ${order.trackingNumber}` : ''}
                </span>
              </div>
              {order.trackingUrl && (
                <a
                  href={order.trackingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-accent text-xs font-semibold text-gold-dark hover:underline print:hidden"
                >
                  Track Package <ExternalLink size={13} />
                </a>
              )}
            </Card>
          )}
        </div>

        <div className="space-y-6">
          <Card className="p-6">
            <h2 className="font-heading text-xl text-ink">Payment Summary</h2>
            <dl className="mt-4 space-y-2.5 text-sm">
              <div className="flex justify-between text-ink-soft">
                <dt>Payment Method</dt>
                <dd className="font-medium text-ink">{order.paymentMethod || order.payment?.method}</dd>
              </div>
              <div className="flex justify-between text-ink-soft">
                <dt>Payment Status</dt>
                <dd className="font-medium text-ink">{formatStatus(paymentStatus)}</dd>
              </div>
              <div className="flex justify-between border-t border-sand/60 pt-2.5 text-ink-soft">
                <dt>Subtotal</dt>
                <dd>{formatCurrency(order.subTotal)}</dd>
              </div>
              {order.discountAmount > 0 && (
                <div className="flex justify-between text-maroon">
                  <dt>
                    Discount{order.appliedCoupon?.code ? ` (${order.appliedCoupon.code})` : ''}
                  </dt>
                  <dd>-{formatCurrency(order.discountAmount)}</dd>
                </div>
              )}
              {shippingFee != null ? (
                <>
                  <div className="flex justify-between text-ink-soft">
                    <dt>Shipping</dt>
                    <dd>{shippingFee > 0 ? formatCurrency(shippingFee) : 'FREE'}</dd>
                  </div>
                  {codFee > 0 && (
                    <div className="flex justify-between text-ink-soft">
                      <dt>COD Handling Fee</dt>
                      <dd>{formatCurrency(codFee)}</dd>
                    </div>
                  )}
                </>
              ) : (
                <div className="flex justify-between text-ink-soft">
                  <dt>Delivery Charges</dt>
                  <dd>{order.deliveryCharges > 0 ? formatCurrency(order.deliveryCharges) : 'FREE'}</dd>
                </div>
              )}
              <div className="flex justify-between border-t border-sand pt-3 font-heading text-lg text-ink">
                <dt>Grand Total</dt>
                <dd>{formatCurrency(order.grandTotal)}</dd>
              </div>
            </dl>
          </Card>

          {matchingReturn && (
            <Card className="p-6 text-sm">
              <p className="font-accent text-xs uppercase tracking-[0.16em] text-ink-mute">
                Return &amp; Refund Status
              </p>
              <dl className="mt-3 space-y-2">
                <div className="flex justify-between text-ink-soft">
                  <dt>Request Status</dt>
                  <dd className="font-medium text-ink">{formatStatus(matchingReturn.status)}</dd>
                </div>
                <div className="flex justify-between text-ink-soft">
                  <dt>Resolution</dt>
                  <dd className="font-medium text-ink">{formatStatus(matchingReturn.preferredResolution || 'REFUND')}</dd>
                </div>
                {matchingReturn.refundStatus && matchingReturn.refundStatus !== 'NOT_APPLICABLE' && (
                  <>
                    <div className="flex justify-between text-ink-soft">
                      <dt>Refund Status</dt>
                      <dd className="font-medium text-ink">{formatStatus(matchingReturn.refundStatus)}</dd>
                    </div>
                    <div className="flex justify-between text-ink-soft">
                      <dt>Refund Amount</dt>
                      <dd className="font-medium text-ink">{formatCurrency(matchingReturn.refundAmount || 0)}</dd>
                    </div>
                  </>
                )}
                {matchingReturn.refundReference && (
                  <div className="flex justify-between text-ink-soft">
                    <dt>Refund Reference</dt>
                    <dd className="font-mono text-xs text-ink">{matchingReturn.refundReference}</dd>
                  </div>
                )}
                {matchingReturn.processedAt && (
                  <div className="flex justify-between text-ink-soft">
                    <dt>Processed On</dt>
                    <dd className="text-ink">{formatDate(matchingReturn.processedAt)}</dd>
                  </div>
                )}
              </dl>
              {matchingReturn.reason && (
                <p className="mt-3 border-t border-sand/60 pt-2.5 text-xs text-ink-soft">
                  Reason: {matchingReturn.reason}
                </p>
              )}
            </Card>
          )}

          {order.shippingAddress && (
            <Card className="p-6 text-sm">
              <p className="font-accent text-xs uppercase tracking-[0.16em] text-ink-mute">
                Delivery Address
              </p>
              <p className="mt-2 font-medium text-ink">{order.shippingAddress.fullName}</p>
              <p className="text-ink-soft">{order.shippingAddress.addressLine1}</p>
              {order.shippingAddress.addressLine2 && (
                <p className="text-ink-soft">{order.shippingAddress.addressLine2}</p>
              )}
              <p className="text-ink-soft">
                {[order.shippingAddress.city, order.shippingAddress.state, order.shippingAddress.postalCode]
                  .filter(Boolean)
                  .join(', ')}
              </p>
              {order.shippingAddress.phone && (
                <p className="mt-1 text-ink-mute">{order.shippingAddress.phone}</p>
              )}

              {order.billingAddress && (
                <div className="mt-4 border-t border-sand/60 pt-4">
                  <p className="font-accent text-xs uppercase tracking-[0.16em] text-ink-mute">
                    Billing Address
                  </p>
                  <p className="mt-1 font-medium text-ink">{order.billingAddress.fullName}</p>
                  <p className="text-ink-soft">{order.billingAddress.addressLine1}</p>
                  <p className="text-ink-soft">
                    {[order.billingAddress.city, order.billingAddress.state, order.billingAddress.postalCode]
                      .filter(Boolean)
                      .join(', ')}
                  </p>
                </div>
              )}

              {order.deliveryNotes && (
                <div className="mt-4 border-t border-sand/60 pt-4">
                  <p className="font-accent text-xs uppercase tracking-[0.16em] text-ink-mute">
                    Delivery Notes
                  </p>
                  <p className="mt-1 text-ink-soft">{order.deliveryNotes}</p>
                </div>
              )}
            </Card>
          )}
        </div>
      </div>
    </Container>
  );
}
