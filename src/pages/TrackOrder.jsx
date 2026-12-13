import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ExternalLink, Package, Search, Truck } from 'lucide-react';
import Container from '../components/ui/Container';
import Breadcrumb from '../components/ui/Breadcrumb';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import { orderApi } from '../services/orderApi';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency, formatDate } from '../utils/format';

const TRACKING_STEPS = ['PLACED', 'CONFIRMED', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED'];

const formatStatus = (status) =>
  String(status || 'Pending')
    .toLowerCase()
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');

/**
 * TrackOrder — Public order tracking page.
 * Allows customers (including signed-out shoppers) to look up shipment status
 * using their Order Number plus the email address or phone number on the order.
 */
export default function TrackOrder() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [orderNumber, setOrderNumber] = useState('');
  const [contact, setContact] = useState(user?.email || '');
  const [loading, setLoading] = useState(false);
  const [tracking, setTracking] = useState(null);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanOrderNumber = orderNumber.trim().toUpperCase();
    const cleanContact = contact.trim();

    if (cleanOrderNumber.length < 4) {
      setError('Please enter your Wornora order number (e.g., ORD-20261213-A1B2C3).');
      return;
    }
    if (cleanContact.length < 5) {
      setError('Please enter the email address or phone number used at checkout.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const res = await orderApi.track({
        orderNumber: cleanOrderNumber,
        contact: cleanContact,
      });
      setTracking(res.data?.tracking || res.data || null);
    } catch (err) {
      const msg = err.response?.data?.message || 'Order not found. Please check your details.';
      setTracking(null);
      setError(msg);
      addToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const activeStepIndex = tracking
    ? TRACKING_STEPS.indexOf(String(tracking.orderStatus || '').toUpperCase())
    : -1;
  const isTerminalAlternative =
    tracking && ['CANCELLED', 'RETURNED', 'PENDING'].includes(String(tracking.orderStatus).toUpperCase());

  return (
    <Container className="py-10 sm:py-14">
      <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Track Order' }]} className="mb-6" />

      <div className="mx-auto max-w-3xl space-y-8">
        <header className="text-center">
          <p className="font-accent text-xs uppercase tracking-[0.2em] text-gold-dark">
            Shipment Lookup
          </p>
          <h1 className="mt-2 font-heading text-3xl text-ink sm:text-4xl">
            Track Your Order
          </h1>
          <p className="mt-2 text-sm text-ink-soft sm:text-base">
            Enter your order number along with the email or phone number used when placing your order.
          </p>
        </header>

        <Card className="p-6 sm:p-8">
          <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Order Number"
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              placeholder="e.g. ORD-20261213-A1B2C3"
              required
            />
            <Input
              label="Email or Phone Number"
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="you@example.com or 9876543210"
              required
            />
            {error && (
              <p className="sm:col-span-2 text-sm text-maroon">{error}</p>
            )}
            <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3 pt-1">
              <Button
                type="submit"
                loading={loading}
                leftIcon={<Search size={16} />}
              >
                Track Order
              </Button>
              {user && (
                <Link
                  to="/profile?tab=orders"
                  className="font-accent text-xs font-semibold text-gold-dark hover:text-ink hover:underline"
                >
                  View all my orders &rarr;
                </Link>
              )}
            </div>
          </form>
        </Card>

        {tracking && (
          <Card className="space-y-6 p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-sand/70 pb-5">
              <div>
                <p className="font-accent text-xs uppercase tracking-[0.16em] text-ink-mute">
                  Order Number
                </p>
                <h2 className="mt-1 font-heading text-2xl text-ink">
                  {tracking.orderNumber}
                </h2>
                <p className="mt-1 text-sm text-ink-soft">
                  Placed on {formatDate(tracking.createdAt)}
                  {tracking.city || tracking.state
                    ? ` · Delivering to ${[tracking.city, tracking.state].filter(Boolean).join(', ')}`
                    : ''}
                </p>
              </div>
              <div className="text-right">
                <Badge variant={tracking.orderStatus === 'CANCELLED' ? 'sale' : 'gold'}>
                  {formatStatus(tracking.orderStatus)}
                </Badge>
                <p className="mt-2 font-heading text-lg text-ink">
                  {formatCurrency(tracking.grandTotal)}
                </p>
                <p className="text-xs uppercase tracking-wider text-ink-mute">
                  {tracking.paymentMethod} · {formatStatus(tracking.paymentStatus)}
                </p>
              </div>
            </div>

            {!isTerminalAlternative ? (
              <div>
                <p className="mb-4 font-accent text-xs uppercase tracking-[0.16em] text-ink-mute">
                  Delivery Progress
                </p>
                <ol className="grid grid-cols-1 gap-3 sm:grid-cols-5">
                  {TRACKING_STEPS.map((step, index) => {
                    const completed = activeStepIndex >= index;
                    return (
                      <li
                        key={step}
                        className={`rounded-input border p-3 text-xs transition-colors ${
                          completed
                            ? 'border-gold bg-gold-glow/40 text-ink'
                            : 'border-sand/70 bg-ivory text-ink-mute'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 font-accent font-semibold">
                          <CheckCircle2
                            size={14}
                            className={completed ? 'text-gold-dark' : 'text-sand'}
                          />
                          <span>{formatStatus(step)}</span>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </div>
            ) : (
              <div className="rounded-input border border-sand bg-ivory p-4 text-sm text-ink-soft">
                Current order status: <strong className="text-ink">{formatStatus(tracking.orderStatus)}</strong>.
              </div>
            )}

            {(tracking.courierName || tracking.trackingNumber || tracking.trackingUrl) && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-input border border-sand bg-ivory px-4 py-3 text-sm">
                <div className="flex items-center gap-2 text-ink-soft">
                  <Truck size={16} className="shrink-0 text-gold-dark" />
                  <span>
                    {tracking.courierName || 'Courier'}
                    {tracking.trackingNumber ? ` · AWB: ${tracking.trackingNumber}` : ''}
                    {tracking.estimatedDeliveryDays?.min
                      ? ` · Est. ${tracking.estimatedDeliveryDays.min}–${tracking.estimatedDeliveryDays.max} days`
                      : ''}
                  </span>
                </div>
                {tracking.trackingUrl && (
                  <a
                    href={tracking.trackingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-accent text-xs font-semibold text-gold-dark hover:text-ink hover:underline"
                  >
                    Courier Tracking <ExternalLink size={13} />
                  </a>
                )}
              </div>
            )}

            {Array.isArray(tracking.itemsSummary) && tracking.itemsSummary.length > 0 && (
              <div>
                <p className="mb-2 flex items-center gap-2 font-accent text-xs uppercase tracking-[0.16em] text-ink-mute">
                  <Package size={14} /> Items in this shipment ({tracking.itemCount})
                </p>
                <ul className="divide-y divide-sand/60 rounded-input border border-sand/70 bg-cream px-4">
                  {tracking.itemsSummary.map((item, idx) => (
                    <li key={idx} className="flex items-center justify-between py-2.5 text-sm">
                      <span className="text-ink">
                        {item.name}
                        {item.selectedSize ? ` · ${item.selectedSize}` : ''}
                        {item.selectedColor ? ` · ${item.selectedColor}` : ''}
                      </span>
                      <span className="text-ink-mute">Qty: {item.quantity}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Card>
        )}
      </div>
    </Container>
  );
}
