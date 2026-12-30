import { useCallback, useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  MessageSquareText,
  RefreshCw,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import { adminApi } from '../services/adminApi';
import { useToast } from '../context/ToastContext';
import { formatDate } from '../utils/format';

const EMPTY_SUMMARY = {
  totalReviews: 0,
  visibleReviews: 0,
  hiddenReviews: 0,
  averageRating: 0,
};

const statStyles = {
  gold: 'bg-gold-glow text-gold-dark',
  teal: 'bg-teal/10 text-teal',
  sand: 'bg-sand/60 text-ink-soft',
};

function SummaryCard({ label, value, note, icon: Icon, tone }) {
  return (
    <article className="rounded-card border border-sand/70 bg-cream p-4 shadow-soft sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-ink-soft">{label}</p>
          <p className="mt-2 font-heading text-3xl text-ink">{value}</p>
          <p className="mt-1 text-xs text-ink-mute">{note}</p>
        </div>
        <span className={`grid size-10 shrink-0 place-items-center rounded-full ${statStyles[tone]}`}>
          <Icon size={18} aria-hidden="true" />
        </span>
      </div>
    </article>
  );
}

function ReviewRating({ rating }) {
  const score = Math.max(0, Math.min(5, Number(rating) || 0));

  return (
    <div className="flex items-center gap-2">
      <span className="inline-flex items-center gap-0.5" aria-hidden="true">
        {Array.from({ length: 5 }, (_, index) => (
          <Star
            key={index}
            size={16}
            className={index < score ? 'fill-gold text-gold-dark' : 'text-sand'}
          />
        ))}
      </span>
      <span className="text-sm font-semibold text-ink">{score}/5</span>
      <span className="sr-only">{score} out of 5 stars</span>
    </div>
  );
}

export default function Reviews() {
  const { addToast } = useToast();
  const [reviews, setReviews] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [summary, setSummary] = useState(EMPTY_SUMMARY);
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [ratingFilter, setRatingFilter] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actioningId, setActioningId] = useState(null);

  const fetchReviews = useCallback(
    async (nextPage = page, nextSearch = appliedSearch) => {
      setLoading(true);
      setError('');
      try {
        const params = {
          page: nextPage,
          limit: 20,
          ...(nextSearch ? { search: nextSearch } : {}),
          ...(statusFilter !== '' ? { isActive: statusFilter } : {}),
          ...(ratingFilter ? { rating: ratingFilter } : {}),
        };
        const response = await adminApi.getReviews(params);
        const data = response.data?.data || response.data || {};
        setReviews(Array.isArray(data.reviews) ? data.reviews : []);
        setPagination(data.pagination || null);
        setSummary(data.summary || EMPTY_SUMMARY);
      } catch (fetchError) {
        const message = fetchError.response?.data?.message || 'Failed to fetch reviews';
        setError(message);
        addToast(message, 'error');
      } finally {
        setLoading(false);
      }
    },
    [page, appliedSearch, statusFilter, ratingFilter, addToast]
  );

  useEffect(() => {
    fetchReviews(page, appliedSearch);
  }, [fetchReviews, page, appliedSearch]);

  const handleToggleStatus = async (review) => {
    setActioningId(review._id);
    try {
      await adminApi.updateReviewStatus(review._id, { isActive: !review.isActive });
      addToast(`Review ${review.isActive ? 'hidden' : 'restored'}`, 'success');
      await fetchReviews(page);
    } catch (statusError) {
      addToast(statusError.response?.data?.message || 'Failed to update review', 'error');
    } finally {
      setActioningId(null);
    }
  };

  const handleDelete = async (review) => {
    if (!window.confirm(`Permanently delete this review for ${review.productId?.name || 'this product'}? This cannot be undone.`)) {
      return;
    }

    setActioningId(review._id);
    try {
      await adminApi.deleteReview(review._id);
      addToast('Review deleted', 'success');
      await fetchReviews(page);
    } catch (deleteError) {
      addToast(deleteError.response?.data?.message || 'Delete failed', 'error');
    } finally {
      setActioningId(null);
    }
  };

  const clearFilters = () => {
    setSearch('');
    setAppliedSearch('');
    setStatusFilter('');
    setRatingFilter('');
    setPage(1);
  };

  const submitSearch = (event) => {
    event.preventDefault();
    const trimmedSearch = search.trim();
    if (trimmedSearch === appliedSearch && page === 1) {
      fetchReviews(1, trimmedSearch);
      return;
    }
    setPage(1);
    setAppliedSearch(trimmedSearch);
  };

  const totalItems = pagination?.totalItems ?? reviews.length;
  const currentPage = pagination?.currentPage ?? page;
  const pageLimit = pagination?.limit ?? 20;
  const firstItem = totalItems ? (currentPage - 1) * pageLimit + 1 : 0;
  const lastItem = Math.min(currentPage * pageLimit, totalItems);
  const hasFilters = Boolean(appliedSearch || statusFilter || ratingFilter);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-accent text-xs uppercase tracking-[0.18em] text-gold-dark">Customer feedback</p>
          <h1 className="mt-1 font-heading text-3xl text-ink">Review moderation</h1>
          <p className="mt-1 text-sm text-ink-soft">Review verified purchases and manage what shoppers see.</p>
        </div>
        <button
          type="button"
          onClick={() => fetchReviews(page)}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-btn border border-sand bg-cream px-4 py-2 text-sm font-semibold text-ink-soft shadow-soft transition-colors hover:border-gold hover:text-gold-dark disabled:cursor-wait disabled:opacity-60"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} aria-hidden="true" />
          Refresh
        </button>
      </header>

      <section aria-label="Review summary" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          label="Total reviews"
          value={loading ? '—' : summary.totalReviews}
          note="All customer feedback"
          icon={MessageSquareText}
          tone="gold"
        />
        <SummaryCard
          label="Visible"
          value={loading ? '—' : summary.visibleReviews}
          note="Shown to shoppers"
          icon={Eye}
          tone="teal"
        />
        <SummaryCard
          label="Hidden"
          value={loading ? '—' : summary.hiddenReviews}
          note="Not shown on product pages"
          icon={EyeOff}
          tone="sand"
        />
        <SummaryCard
          label="Average visible rating"
          value={loading ? '—' : summary.visibleReviews ? `${Number(summary.averageRating).toFixed(1)} / 5` : '—'}
          note="Visible reviews only"
          icon={Star}
          tone="gold"
        />
      </section>

      <form
        onSubmit={submitSearch}
        className="grid gap-4 rounded-card border border-sand/70 bg-cream p-4 shadow-soft lg:grid-cols-[minmax(240px,1.4fr)_minmax(160px,.8fr)_minmax(160px,.8fr)_auto] lg:items-end"
      >
        <div>
          <label htmlFor="review-search" className="mb-1.5 block text-sm font-medium text-ink">Search reviews</label>
          <div className="relative">
            <Search size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-mute" aria-hidden="true" />
            <input
              id="review-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Product, customer, or review text"
              className="w-full rounded-input border border-sand bg-ivory py-2.5 pl-10 pr-3 text-sm text-ink placeholder:text-ink-mute focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/30"
            />
          </div>
        </div>
        <div>
          <label htmlFor="review-visibility" className="mb-1.5 block text-sm font-medium text-ink">Visibility</label>
          <select
            id="review-visibility"
            value={statusFilter}
            onChange={(event) => {
              setPage(1);
              setStatusFilter(event.target.value);
            }}
            className="w-full rounded-input border border-sand bg-ivory px-3 py-2.5 text-sm text-ink focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/30"
          >
            <option value="">All reviews</option>
            <option value="true">Visible</option>
            <option value="false">Hidden</option>
          </select>
        </div>
        <div>
          <label htmlFor="review-rating" className="mb-1.5 block text-sm font-medium text-ink">Rating</label>
          <select
            id="review-rating"
            value={ratingFilter}
            onChange={(event) => {
              setPage(1);
              setRatingFilter(event.target.value);
            }}
            className="w-full rounded-input border border-sand bg-ivory px-3 py-2.5 text-sm text-ink focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/30"
          >
            <option value="">All ratings</option>
            {[5, 4, 3, 2, 1].map((rating) => (
              <option key={rating} value={rating}>{rating} stars</option>
            ))}
          </select>
        </div>
        <div className="flex gap-2">
          <button
            type="submit"
            disabled={loading}
            className="rounded-btn bg-maroon px-4 py-2.5 text-sm font-semibold text-cream transition-colors hover:bg-[#731515] disabled:opacity-50"
          >
            Apply
          </button>
          <button
            type="button"
            onClick={clearFilters}
            className="rounded-btn border border-sand bg-ivory px-4 py-2.5 text-sm font-semibold text-ink-soft transition-colors hover:bg-beige"
          >
            Reset
          </button>
        </div>
      </form>

      {error && (
        <div role="alert" className="rounded-input border border-maroon/30 bg-maroon/5 px-4 py-3 text-sm text-maroon">
          {error}
        </div>
      )}

      <section aria-label="Customer reviews" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-heading text-xl text-ink">Customer reviews</h2>
          <p className="text-sm text-ink-soft">
            {loading ? 'Loading…' : `${totalItems} ${totalItems === 1 ? 'review' : 'reviews'} match`}
          </p>
        </div>

        {loading ? (
          <div className="rounded-card border border-sand/70 bg-cream p-8 text-center text-sm text-ink-soft shadow-soft">
            Loading reviews…
          </div>
        ) : reviews.length === 0 ? (
          <div className="rounded-card border border-sand/70 bg-cream px-6 py-12 text-center shadow-soft">
            <MessageSquareText size={28} className="mx-auto text-gold-dark" aria-hidden="true" />
            <h3 className="mt-3 font-heading text-lg text-ink">
              {hasFilters ? 'No reviews match these filters' : 'No reviews yet'}
            </h3>
            <p className="mt-1 text-sm text-ink-soft">
              {hasFilters ? 'Try another search or clear the current filters.' : 'Customer reviews will appear here.'}
            </p>
            {hasFilters && (
              <button type="button" onClick={clearFilters} className="mt-4 font-semibold text-gold-dark hover:underline">
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {reviews.map((review) => {
              const product = review.productId;
              const customer = review.userId;
              const busy = actioningId === review._id;

              return (
                <article key={review._id} className="rounded-card border border-sand/70 bg-cream p-4 shadow-soft transition-shadow hover:shadow-card sm:p-5">
                  <div className="grid gap-4 lg:grid-cols-[minmax(180px,.8fr)_minmax(0,2fr)_auto] lg:items-start">
                    <div className="flex min-w-0 items-center gap-3">
                      {product?.images?.[0] ? (
                        <img
                          src={product.images[0]}
                          alt=""
                          className="size-14 shrink-0 rounded-input border border-sand object-cover"
                        />
                      ) : (
                        <span className="grid size-14 shrink-0 place-items-center rounded-input bg-ivory text-gold-dark" aria-hidden="true">
                          <MessageSquareText size={20} />
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className="font-semibold text-ink">{product?.name || 'Product'}</p>
                        <p className="mt-1 text-xs text-ink-soft">{customer?.name || 'Customer'}</p>
                        {customer?.email && <p className="break-all text-xs text-ink-mute">{customer.email}</p>}
                        {review.isVerifiedPurchase && (
                          <span className="mt-2 inline-flex rounded-full bg-teal/10 px-2.5 py-1 text-xs font-medium text-teal">
                            Verified purchase
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <ReviewRating rating={review.rating} />
                        <time dateTime={review.createdAt} className="text-xs text-ink-mute">
                          {formatDate(review.createdAt)}
                        </time>
                      </div>
                      {review.title && <h3 className="mt-2 font-semibold text-ink">{review.title}</h3>}
                      {review.comment && <p className="mt-1 whitespace-pre-line break-words text-sm leading-relaxed text-ink-soft">{review.comment}</p>}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 border-t border-sand/70 pt-3 lg:w-44 lg:flex-col lg:items-stretch lg:border-t-0 lg:pt-0">
                      <span className={`inline-flex w-fit rounded-full px-3 py-1 text-xs font-semibold ${review.isActive ? 'bg-teal/10 text-teal' : 'bg-sand/60 text-ink-soft'}`}>
                        {review.isActive ? 'Visible' : 'Hidden'}
                      </span>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleToggleStatus(review)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-btn border border-sand px-3 py-2 text-xs font-semibold text-ink-soft transition-colors hover:border-gold hover:text-gold-dark disabled:cursor-wait disabled:opacity-50"
                      >
                        {review.isActive ? <EyeOff size={14} aria-hidden="true" /> : <Eye size={14} aria-hidden="true" />}
                        {review.isActive ? 'Hide review' : 'Restore review'}
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleDelete(review)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-btn border border-maroon/25 px-3 py-2 text-xs font-semibold text-maroon transition-colors hover:bg-maroon/5 disabled:cursor-wait disabled:opacity-50"
                      >
                        <Trash2 size={14} aria-hidden="true" />
                        Delete
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {pagination && pagination.totalPages > 1 && (
        <nav aria-label="Review pagination" className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-sand/70 bg-cream px-4 py-3 text-sm shadow-soft">
          <span className="text-ink-soft">
            Showing {firstItem}–{lastItem} of {totalItems} reviews
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!pagination.hasPrevPage || loading}
              onClick={() => setPage((currentPageValue) => Math.max(1, currentPageValue - 1))}
              className="inline-flex items-center gap-1 rounded-btn border border-sand px-3 py-2 font-medium text-ink-soft transition-colors hover:bg-ivory disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ChevronLeft size={16} aria-hidden="true" />
              Previous
            </button>
            <span className="px-2 text-ink-soft">
              {pagination.currentPage} / {pagination.totalPages}
            </span>
            <button
              type="button"
              disabled={!pagination.hasNextPage || loading}
              onClick={() => setPage((currentPageValue) => currentPageValue + 1)}
              className="inline-flex items-center gap-1 rounded-btn border border-sand px-3 py-2 font-medium text-ink-soft transition-colors hover:bg-ivory disabled:cursor-not-allowed disabled:opacity-50"
            >
              Next
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          </div>
        </nav>
      )}
    </div>
  );
}
