import { useEffect, useId, useState } from 'react';
import { cn } from '../../utils/cn';
import { SIZES, PRICE_RANGE } from '../../constants/shop';
import { useCategories } from '../../hooks/useCategories';
import { useDebounce } from '../../hooks/useDebounce';
import Input from '../ui/Input';

const parsePriceInput = (raw) => {
  if (raw === '' || raw === null || raw === undefined) return undefined;
  const num = Number(raw);
  if (Number.isNaN(num)) return undefined;
  return Math.max(PRICE_RANGE.min, num);
};

/**
 * Controlled filter panel for the shop. State lives in the Shop page; this
 * component only renders the current filters and calls back on every change.
 *
 * @param {object} props
 * @param {object} props.filters - { category, subcategories[], sizes[], minPrice, maxPrice, inStockOnly, search }
 * @param {(patch: object) => void} props.onChange - merges a partial filter patch
 * @param {() => void} props.onClearAll
 * @param {number} [props.resetSignal] - increments when all filters are cleared
 */
export default function FilterSidebar({
  filters,
  onChange,
  onClearAll,
  resetSignal = 0,
  availableColors = [],
  availableStyles = [],
  className,
}) {
  const inStockId = useId();
  const minId = useId();
  const maxId = useId();
  const { categories } = useCategories();

  // Subcategories for the currently selected category (none when "All").
  const activeCategory = categories.find((c) => c.slug === filters.category);
  const subcategories = activeCategory ? activeCategory.subcategories : [];

  const setCategory = (slug) => {
    // Changing category clears any subcategory selection that no longer applies.
    onChange({ category: slug || undefined, subcategories: [] });
  };

  const toggleSubcategory = (slug) => {
    const next = filters.subcategories.includes(slug)
      ? filters.subcategories.filter((s) => s !== slug)
      : [...filters.subcategories, slug];
    onChange({ subcategories: next });
  };

  const toggleSize = (size) => {
    const next = filters.sizes.includes(size)
      ? filters.sizes.filter((s) => s !== size)
      : [...filters.sizes, size];
    onChange({ sizes: next });
  };

  const [minDraft, setMinDraft] = useState(
    filters.minPrice != null ? String(filters.minPrice) : ''
  );
  const [maxDraft, setMaxDraft] = useState(
    filters.maxPrice != null ? String(filters.maxPrice) : ''
  );

  const debouncedMin = useDebounce(minDraft, 400);
  const debouncedMax = useDebounce(maxDraft, 400);

  useEffect(() => {
    setMinDraft(filters.minPrice != null ? String(filters.minPrice) : '');
  }, [filters.minPrice]);

  useEffect(() => {
    setMaxDraft(filters.maxPrice != null ? String(filters.maxPrice) : '');
  }, [filters.maxPrice]);

  useEffect(() => {
    if (!resetSignal) return;
    setMinDraft('');
    setMaxDraft('');
  }, [resetSignal]);

  const parsedMin = parsePriceInput(minDraft);
  const parsedMax = parsePriceInput(maxDraft);
  const hasInvalidPriceRange =
    parsedMin !== undefined && parsedMax !== undefined && parsedMin > parsedMax;

  useEffect(() => {
    if (debouncedMin !== minDraft || debouncedMax !== maxDraft) return;
    if (hasInvalidPriceRange) return;
    if (parsedMin === filters.minPrice && parsedMax === filters.maxPrice) return;
    onChange({ minPrice: parsedMin, maxPrice: parsedMax });
  }, [
    debouncedMin,
    debouncedMax,
    minDraft,
    maxDraft,
    parsedMin,
    parsedMax,
    hasInvalidPriceRange,
    filters.minPrice,
    filters.maxPrice,
    onChange,
  ]);

  const commitPriceImmediately = () => {
    if (hasInvalidPriceRange) return;
    if (parsedMin === filters.minPrice && parsedMax === filters.maxPrice) return;
    onChange({ minPrice: parsedMin, maxPrice: parsedMax });
  };

  const handlePriceKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      commitPriceImmediately();
    }
  };

  return (
    <div className={cn('space-y-8', className)}>
      <div className="flex items-center justify-between">
        <h3 className="font-heading text-lg text-ink">Filters</h3>
        <button
          type="button"
          onClick={onClearAll}
          className="font-accent text-sm text-gold-dark transition-colors hover:text-ink"
        >
          Clear all
        </button>
      </div>

      {/* Category — single select */}
      <fieldset className="space-y-3">
        <legend className="mb-1 font-accent text-sm font-semibold uppercase tracking-[0.12em] text-ink">
          Category
        </legend>
        <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-ink-soft">
          <input
            type="radio"
            name="shop-category"
            checked={!filters.category}
            onChange={() => setCategory('')}
            className="h-4 w-4 accent-gold"
          />
          <span>All</span>
        </label>
        {categories.map((cat) => (
          <label
            key={cat.slug}
            className="flex min-h-11 cursor-pointer items-center gap-2.5 text-ink-soft"
          >
            <input
              type="radio"
              name="shop-category"
              checked={filters.category === cat.slug}
              onChange={() => setCategory(cat.slug)}
              className="h-4 w-4 accent-gold"
            />
            <span>{cat.name}</span>
          </label>
        ))}
      </fieldset>

      {/* Subcategory — only for the selected category */}
      {subcategories.length > 0 && (
        <fieldset className="space-y-3">
          <legend className="mb-1 font-accent text-sm font-semibold uppercase tracking-[0.12em] text-ink">
            {activeCategory.name} Types
          </legend>
          {subcategories.map((sub) => (
            <label
              key={sub.slug}
              className="flex min-h-11 cursor-pointer items-center gap-2.5 text-ink-soft"
            >
              <input
                type="checkbox"
                checked={filters.subcategories.includes(sub.slug)}
                onChange={() => toggleSubcategory(sub.slug)}
                className="h-4 w-4 rounded accent-gold"
              />
              <span>{sub.name}</span>
            </label>
          ))}
        </fieldset>
      )}

      {/* Price range */}
      <div className="space-y-3">
        <h4 className="font-accent text-sm font-semibold uppercase tracking-[0.12em] text-ink">
          Price
        </h4>
        <div className="flex items-end gap-3">
          <Input
            id={minId}
            label="Min"
            type="number"
            min={PRICE_RANGE.min}
            max={PRICE_RANGE.max}
            step={PRICE_RANGE.step}
            placeholder={`${PRICE_RANGE.min}`}
            value={minDraft}
            onChange={(e) => setMinDraft(e.target.value)}
            onBlur={commitPriceImmediately}
            onKeyDown={handlePriceKeyDown}
            className="py-2.5"
          />
          <span className="pb-3 text-ink-mute" aria-hidden="true">
            –
          </span>
          <Input
            id={maxId}
            label="Max"
            type="number"
            min={PRICE_RANGE.min}
            step={PRICE_RANGE.step}
            placeholder={`${PRICE_RANGE.max}`}
            value={maxDraft}
            onChange={(e) => setMaxDraft(e.target.value)}
            onBlur={commitPriceImmediately}
            onKeyDown={handlePriceKeyDown}
            className="py-2.5"
          />
        </div>
        {hasInvalidPriceRange && (
          <p className="text-xs text-maroon" role="alert">
            Min price cannot exceed max price.
          </p>
        )}
      </div>

      {/* Size — toggle chips */}
      <fieldset className="space-y-3">
        <legend className="mb-1 font-accent text-sm font-semibold uppercase tracking-[0.12em] text-ink">
          Size
        </legend>
        <div className="flex flex-wrap gap-2">
          {SIZES.map((size) => {
            const active = filters.sizes.includes(size);
            return (
              <button
                key={size}
                type="button"
                aria-pressed={active}
                onClick={() => toggleSize(size)}
                className={cn(
                  'flex h-11 min-w-11 items-center justify-center rounded-btn border px-3.5',
                  'font-accent text-sm transition-colors',
                  active
                    ? 'border-gold bg-gold text-ink shadow-soft'
                    : 'border-sand bg-cream text-ink-soft hover:border-gold'
                )}
              >
                {size}
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Availability */}
      <div className="space-y-3">
        <h4 className="font-accent text-sm font-semibold uppercase tracking-[0.12em] text-ink">
          Availability
        </h4>
        <label
          htmlFor={inStockId}
          className="flex min-h-11 cursor-pointer items-center gap-2.5 text-ink-soft"
        >
          <input
            id={inStockId}
            type="checkbox"
            checked={Boolean(filters.inStockOnly)}
            onChange={(e) => onChange({ inStockOnly: e.target.checked })}
            className="h-4 w-4 rounded accent-gold"
          />
          <span>In stock only</span>
        </label>
      </div>

      {/* Minimum Rating */}
      <fieldset className="space-y-2.5">
        <legend className="mb-1 font-accent text-sm font-semibold uppercase tracking-[0.12em] text-ink">
          Customer Rating
        </legend>
        {[
          { value: undefined, label: 'Any rating' },
          { value: 4, label: '4★ & above' },
          { value: 3, label: '3★ & above' },
        ].map((option) => (
          <label
            key={option.label}
            className="flex min-h-9 cursor-pointer items-center gap-2.5 text-ink-soft"
          >
            <input
              type="radio"
              name="shop-rating"
              checked={
                option.value === undefined
                  ? filters.minRating == null
                  : Number(filters.minRating) === option.value
              }
              onChange={() => onChange({ minRating: option.value })}
              className="h-4 w-4 accent-gold"
            />
            <span className="text-sm">{option.label}</span>
          </label>
        ))}
      </fieldset>

      {/* Colour */}
      {(availableColors.length > 0 || filters.color) && (
        <fieldset className="space-y-2.5">
          <legend className="mb-1 font-accent text-sm font-semibold uppercase tracking-[0.12em] text-ink">
            Colour
          </legend>
          <div className="flex flex-wrap gap-2">
            {(availableColors.length > 0 ? availableColors : [filters.color]).map((colorName) => {
              const active = filters.color?.toLowerCase() === colorName.toLowerCase();
              return (
                <button
                  key={colorName}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onChange({ color: active ? undefined : colorName })}
                  className={cn(
                    'rounded-btn border px-3 py-1.5 font-accent text-xs transition-colors',
                    active
                      ? 'border-gold bg-gold text-ink shadow-soft'
                      : 'border-sand bg-cream text-ink-soft hover:border-gold'
                  )}
                >
                  {colorName}
                </button>
              );
            })}
          </div>
        </fieldset>
      )}

      {/* Style */}
      {(availableStyles.length > 0 || filters.style) && (
        <fieldset className="space-y-2.5">
          <legend className="mb-1 font-accent text-sm font-semibold uppercase tracking-[0.12em] text-ink">
            Style &amp; Occasion
          </legend>
          <div className="flex flex-wrap gap-2">
            {(availableStyles.length > 0 ? availableStyles : [filters.style]).map((styleName) => {
              const active = filters.style?.toLowerCase() === styleName.toLowerCase();
              return (
                <button
                  key={styleName}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onChange({ style: active ? undefined : styleName })}
                  className={cn(
                    'rounded-btn border px-3 py-1.5 font-accent text-xs transition-colors',
                    active
                      ? 'border-gold bg-gold text-ink shadow-soft'
                      : 'border-sand bg-cream text-ink-soft hover:border-gold'
                  )}
                >
                  {styleName}
                </button>
              );
            })}
          </div>
        </fieldset>
      )}
    </div>
  );
}
