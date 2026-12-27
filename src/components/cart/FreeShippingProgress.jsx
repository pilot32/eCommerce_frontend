import { formatCurrency } from '../../utils/format';
import { FREE_DELIVERY_THRESHOLD } from '../../constants/sampleData';

export default function FreeShippingProgress({ subtotal, threshold = FREE_DELIVERY_THRESHOLD }) {
  const remaining = Math.max(Math.round((threshold - subtotal) * 100) / 100, 0);
  return (
    <div className="mt-3 rounded-input bg-gold-glow px-3 py-2">
      <p className="text-xs font-medium text-ink" aria-live="polite">
        {remaining > 0
          ? `Add ${formatCurrency(Math.ceil(remaining))} more for free shipping`
          : 'You’ve unlocked free shipping!'}
      </p>
      <progress
        className="mt-2 block h-2 w-full overflow-hidden rounded-full bg-white [&::-webkit-progress-bar]:bg-white [&::-webkit-progress-value]:bg-gold-dark [&::-moz-progress-bar]:bg-gold-dark"
        aria-label="Progress toward free standard shipping"
        max={threshold || 1}
        value={threshold > 0 ? Math.min(subtotal, threshold) : 1}
      />
      <p className="mt-2 text-xs text-ink-soft">
        Free standard shipping from {formatCurrency(threshold)} after discounts. COD fees are separate.
      </p>
    </div>
  );
}
