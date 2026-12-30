import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Check, Copy, Sparkles, Tag } from 'lucide-react';
import Container from '../components/ui/Container';
import Section from '../components/ui/Section';
import Breadcrumb from '../components/ui/Breadcrumb';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import { Skeleton } from '../components/ui/Skeleton';
import { couponApi } from '../services/couponApi';
import { useToast } from '../context/ToastContext';
import { formatCurrency, formatDate } from '../utils/format';

/**
 * Offers — Customer offers & active coupon codes showcase page.
 * Lists currently eligible storefront promotions with instant copy-to-clipboard.
 */
export default function Offers() {
  const { saleLabel } = useOutletContext() ?? {};
  const { addToast } = useToast();
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copiedCode, setCopiedCode] = useState('');

  useEffect(() => {
    let active = true;
    const loadCoupons = async () => {
      setLoading(true);
      try {
        const res = await couponApi.getAvailable();
        const list = res.data?.coupons || res.data || [];
        if (active) setCoupons(Array.isArray(list) ? list : []);
      } catch {
        if (active) setCoupons([]);
      } finally {
        if (active) setLoading(false);
      }
    };
    loadCoupons();
    return () => {
      active = false;
    };
  }, []);

  const handleCopy = async (code) => {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(code);
      }
      setCopiedCode(code);
      addToast(`Coupon ${code} copied to clipboard`, 'success');
      setTimeout(() => setCopiedCode((prev) => (prev === code ? '' : prev)), 2500);
    } catch {
      addToast(`Use code ${code} at checkout`, 'info');
    }
  };

  return (
    <Container className="py-10 sm:py-14">
      <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Offers & Coupons' }]} className="mb-6" />

      <Section spacing="none" className="mb-10">
        <div className="rounded-card border border-gold/30 bg-heritage p-6 sm:p-10 shadow-soft">
          <div className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-cream/90 px-3 py-1 font-accent text-[11px] uppercase tracking-[0.2em] text-gold-dark">
            <Sparkles size={13} />
            Curated Privileges
          </div>
          <h1 className="mt-4 font-heading text-3xl text-ink sm:text-4xl">
            Offers &amp; Exclusive Coupons
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-soft sm:text-base">
            Complimentary shipping on orders above ₹1,999, plus seasonal savings you can apply directly in your shopping bag.
          </p>
        </div>
      </Section>

      {loading ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <Skeleton key={idx} className="h-52 w-full rounded-card" />
          ))}
        </div>
      ) : coupons.length === 0 ? (
        <EmptyState
          icon="Tag"
          title="No active promo codes right now"
          description="Browse the collection and enjoy complimentary shipping above ₹1,999."
          actionLabel={saleLabel ? 'Shop Sale Pieces' : 'Browse Shop'}
          actionTo={saleLabel ? '/sale' : '/shop'}
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {coupons.map((coupon) => {
            const isPercent = String(coupon.discountType || '').toLowerCase() === 'percentage';
            const headline = isPercent
              ? `${coupon.discountValue}% OFF`
              : `${formatCurrency(coupon.discountValue)} OFF`;
            const isCopied = copiedCode === coupon.code;

            return (
              <Card
                key={coupon._id || coupon.code}
                className="flex flex-col justify-between border border-gold/30 bg-cream p-6"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <Badge variant="gold">{headline}</Badge>
                    {coupon.expiryDate && (
                      <span className="font-accent text-xs text-ink-mute">
                        Valid till {formatDate(coupon.expiryDate)}
                      </span>
                    )}
                  </div>

                  <h2 className="mt-4 font-heading text-2xl tracking-wider text-ink">
                    {coupon.code}
                  </h2>

                  <p className="mt-2 text-sm text-ink-soft">
                    {coupon.description ||
                      (isPercent
                        ? `Save ${coupon.discountValue}% on your curated Wornora order.`
                        : `Enjoy flat ${formatCurrency(coupon.discountValue)} off on your order.`)}
                  </p>

                  <ul className="mt-4 space-y-1 text-xs text-ink-mute">
                    {Number(coupon.minimumCartValue) > 0 ? (
                      <li>Minimum order value: {formatCurrency(coupon.minimumCartValue)}</li>
                    ) : (
                      <li>No minimum cart requirement</li>
                    )}
                    {isPercent && Number(coupon.maximumDiscountAmount) > 0 && (
                      <li>Maximum savings up to {formatCurrency(coupon.maximumDiscountAmount)}</li>
                    )}
                    {Number(coupon.perUserLimit) > 0 && (
                      <li>Usable up to {coupon.perUserLimit} time{coupon.perUserLimit > 1 ? 's' : ''} per customer</li>
                    )}
                  </ul>
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-sand/70 pt-4">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    leftIcon={isCopied ? <Check size={14} /> : <Copy size={14} />}
                    onClick={() => handleCopy(coupon.code)}
                    className="flex-1"
                  >
                    {isCopied ? 'Copied' : 'Copy Code'}
                  </Button>
                  <Button
                    to="/shop"
                    variant="ghost"
                    size="sm"
                    leftIcon={<Tag size={14} />}
                  >
                    Shop Now
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </Container>
  );
}
