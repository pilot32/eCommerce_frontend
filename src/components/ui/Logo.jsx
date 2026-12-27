import { Link } from 'react-router-dom';
import { cn } from '../../utils/cn';
import { BRAND } from '../../constants/brand';

const SIZES = {
  sm: 'text-lg sm:text-xl',
  md: 'text-2xl',
  lg: 'text-3xl sm:text-4xl',
};

/**
 * Golden Wornora wordmark with the "by keerti" sub-label.
 */
export default function Logo({ size = 'md', to = '/', className, onDark = false }) {
  return (
    <Link
      to={to}
      className={cn('group inline-flex flex-col leading-none', className)}
      aria-label={`${BRAND.name} — home`}
    >
      <span className={cn('font-heading font-semibold tracking-wide', onDark ? 'text-gold-light' : 'text-maroon', SIZES[size])}>
        {BRAND.name}
      </span>
      <span className={cn('mt-0.5 self-end font-accent text-[10px] uppercase tracking-[0.3em]', onDark ? 'text-cream' : 'text-ink')}>
        {BRAND.tagline}
      </span>
    </Link>
  );
}
