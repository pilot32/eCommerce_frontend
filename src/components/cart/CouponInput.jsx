import { useEffect, useState } from 'react';
import { Tag, Check, X } from 'lucide-react';
import Input from '../ui/Input';
import Button from '../ui/Button';
import { couponApi } from '../../services/couponApi';

/**
 * Coupon entry field. When a coupon is `applied` it shows the success
 * message and a Remove action; otherwise it fetches active coupons from the
 * backend and lets the customer enter or click one to apply.
 */
export default function CouponInput({ onApply, onRemove, applied }) {
  const [code, setCode] = useState('');
  const [availableCoupons, setAvailableCoupons] = useState([]);

  useEffect(() => {
    let active = true;
    couponApi
      .getAvailable()
      .then((res) => {
        const list = res.data?.coupons || res.data || [];
        if (active && Array.isArray(list)) {
          setAvailableCoupons(list);
        }
      })
      .catch(() => {
        if (active) setAvailableCoupons([]);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleApply = (value = code) => {
    const trimmed = String(value || '').trim().toUpperCase();
    if (!trimmed) return;
    onApply(trimmed);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleApply();
    }
  };

  if (applied?.code) {
    return (
      <div className="flex items-start justify-between gap-2 rounded-input border border-teal/40 bg-teal/5 px-3.5 py-3">
        <div className="flex items-start gap-2 min-w-0">
          <Check size={18} className="mt-0.5 shrink-0 text-teal" />
          <div className="min-w-0">
            <p className="font-accent text-sm font-semibold text-teal">
              {applied.code} applied
            </p>
            <p className="text-xs text-ink-soft">
              You saved on this order. Discount shown below.
            </p>
          </div>
        </div>
        {onRemove && (
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Remove coupon ${applied.code}`}
            className="inline-flex shrink-0 items-center gap-1 rounded px-2 py-1 font-accent text-xs font-medium text-maroon hover:bg-maroon/10"
          >
            <X size={14} /> Remove
          </button>
        )}
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-end gap-2">
        <div className="min-w-0 flex-1">
          <Input
            label="Have a coupon?"
            placeholder="Enter code"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            onKeyDown={handleKeyDown}
            leftIcon={<Tag size={16} />}
            className="py-2.5 pl-10 pr-3 text-sm uppercase placeholder:normal-case"
            aria-label="Coupon code"
          />
        </div>
        <Button variant="outline" onClick={() => handleApply()} className="h-[46px] shrink-0 px-4">
          Apply
        </Button>
      </div>
      {availableCoupons.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-ink-mute">
          <span>Available:</span>
          {availableCoupons.slice(0, 3).map((c) => (
            <button
              key={c.code}
              type="button"
              onClick={() => {
                setCode(c.code);
                handleApply(c.code);
              }}
              title={c.description || c.code}
              className="rounded-full border border-sand bg-ivory px-2.5 py-0.5 font-accent font-semibold text-gold-dark transition-colors hover:border-gold hover:bg-gold-glow"
            >
              {c.code}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
