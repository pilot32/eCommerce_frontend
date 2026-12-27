import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { CheckCircle2, Pencil, Star, Trash2 } from 'lucide-react';
import { cn } from '../../utils/cn';
import { formatCurrency, formatDate } from '../../utils/format';
import { isInStock } from '../../utils/product';
import { FREE_DELIVERY_THRESHOLD } from '../../constants/sampleData';
import { reviewApi } from '../../services/reviewApi';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Rating from '../ui/Rating';

const OBJECT_ID_PATTERN = /^[0-9a-fA-F]{24}$/;

/** A labelled spec row inside the Description panel. */
function Spec({ label, value }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-sand/60 py-2.5 last:border-0">
      <dt className="font-accent text-sm text-ink-mute">{label}</dt>
      <dd className="text-sm font-medium text-ink">{value}</dd>
    </div>
  );
}

/** A simple bulleted point used in Delivery & Returns panels. */
function Point({ children }) {
  return (
    <li className="flex gap-2.5">
      <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 flex-none rounded-full bg-gold" />
      <span className="text-ink-soft">{children}</span>
    </li>
  );
}

function AttributeValue({ children }) {
  return children || 'Not specified';
}

function StarPicker({ value, onChange }) {
  return (
    <div className="flex items-center gap-1.5" role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((star) => {
        const active = star <= value;
        return (
          <button
            key={star}
            type="button"
            role="radio"
            aria-checked={value === star}
            aria-label={`${star} star${star > 1 ? 's' : ''}`}
            onClick={() => onChange(star)}
            className="rounded p-1 transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-dark"
          >
            <Star
              size={22}
              className={active ? 'fill-gold text-gold' : 'fill-sand text-sand'}
            />
          </button>
        );
      })}
      <span className="ml-2 font-accent text-sm text-ink-soft">{value} / 5</span>
    </div>
  );
}

/**
 * Tabbed detail panel beneath the product columns — Description, Reviews
 * (backed by /api/reviews), Delivery, and Returns.
 */
export default function ProductTabs({
  product,
  activeTab: controlledTab,
  onTabChange,
  onReviewsChanged,
  className,
}) {
  const { token, user } = useAuth();
  const { addToast } = useToast();
  const location = useLocation();
  const [internalTab, setInternalTab] = useState('description');
  const active = controlledTab ?? internalTab;
  const setActive = onTabChange ?? setInternalTab;

  const [reviews, setReviews] = useState([]);
  const [reviewTotal, setReviewTotal] = useState(null);
  const [ratingDistribution, setRatingDistribution] = useState(null);
  const [reviewPage, setReviewPage] = useState(1);
  const [loadingMoreReviews, setLoadingMoreReviews] = useState(false);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [eligibility, setEligibility] = useState(null);
  const [editingReview, setEditingReview] = useState(null);
  const [form, setForm] = useState({ rating: 5, title: '', comment: '' });
  const [submitting, setSubmitting] = useState(false);

  const inStock = isInStock(product);
  const isBackendProduct = OBJECT_ID_PATTERN.test(String(product._id || ''));

  const loadReviews = useCallback(async () => {
    if (!isBackendProduct) {
      setReviews([]);
      setReviewTotal(0);
      return;
    }

    setReviewsLoading(true);
    setRatingDistribution(null);
    try {
      const requests = [reviewApi.getProductReviews(product._id, { page: 1, limit: 20 })];
      if (token) {
        requests.push(reviewApi.getEligibility(product._id).catch(() => null));
      }
      const [listRes, eligRes] = await Promise.all(requests);
      const list = listRes?.data?.reviews || listRes?.data?.data?.reviews || [];
      const pagination = listRes?.data?.pagination || listRes?.data?.data?.pagination;
      setRatingDistribution(listRes?.data?.distribution ?? listRes?.data?.data?.distribution ?? null);
      setReviews(Array.isArray(list) ? list : []);
      setReviewPage(1);
      setReviewTotal(pagination?.totalItems ?? (Array.isArray(list) ? list.length : 0));
      if (eligRes) {
        setEligibility(eligRes.data?.data || eligRes.data);
      } else {
        setEligibility(null);
      }
    } catch {
      setReviews([]);
      setReviewTotal(null);
    } finally {
      setReviewsLoading(false);
    }
  }, [isBackendProduct, product._id, token]);

  const handleLoadMoreReviews = async () => {
    if (!isBackendProduct || loadingMoreReviews) return;
    const nextPage = reviewPage + 1;
    setLoadingMoreReviews(true);
    try {
      const listRes = await reviewApi.getProductReviews(product._id, { page: nextPage, limit: 20 });
      const more = listRes?.data?.reviews || listRes?.data?.data?.reviews || [];
      const pagination = listRes?.data?.pagination || listRes?.data?.data?.pagination;
      if (Array.isArray(more) && more.length > 0) {
        setReviews((prev) => {
          const seen = new Set(prev.map((r) => r._id));
          return [...prev, ...more.filter((r) => !seen.has(r._id))];
        });
        setReviewPage(nextPage);
      }
      if (pagination?.totalItems !== undefined) {
        setReviewTotal(pagination.totalItems);
      }
    } catch {
      addToast('Could not load more reviews', 'error');
    } finally {
      setLoadingMoreReviews(false);
    }
  };

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!isBackendProduct) return;

    setSubmitting(true);
    try {
      if (editingReview) {
        await reviewApi.update(editingReview._id, {
          rating: form.rating,
          title: form.title.trim(),
          comment: form.comment.trim(),
        });
        addToast('Review updated', 'success');
      } else {
        await reviewApi.create({
          productId: product._id,
          rating: form.rating,
          title: form.title.trim(),
          comment: form.comment.trim(),
        });
        addToast('Review submitted — thank you!', 'success');
      }
      setEditingReview(null);
      setForm({ rating: 5, title: '', comment: '' });
      await loadReviews();
      await onReviewsChanged?.();
    } catch (err) {
      addToast(err.response?.data?.message || 'Could not save review', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStartEdit = (review) => {
    setEditingReview(review);
    setForm({
      rating: review.rating || 5,
      title: review.title || '',
      comment: review.comment || '',
    });
  };

  const handleDeleteReview = async (reviewId) => {
    try {
      await reviewApi.remove(reviewId);
      addToast('Review deleted', 'info');
      if (editingReview?._id === reviewId) {
        setEditingReview(null);
        setForm({ rating: 5, title: '', comment: '' });
      }
      await loadReviews();
      await onReviewsChanged?.();
    } catch (err) {
      addToast(err.response?.data?.message || 'Could not delete review', 'error');
    }
  };

  const reviewCountDisplay = reviewTotal ?? product.reviewCount ?? reviews.length;

  const tabs = [
    { id: 'description', label: 'Description' },
    { id: 'reviews', label: `Reviews (${reviewCountDisplay})` },
    { id: 'delivery', label: 'Delivery' },
    { id: 'returns', label: 'Returns' },
  ];

  const canShowForm = Boolean(token && isBackendProduct && (eligibility?.eligible || editingReview));

  return (
    <div className={cn('rounded-card border border-sand/60 bg-cream', className)}>
      {/* Tab list */}
      <div role="tablist" aria-label="Product details" className="flex overflow-x-auto border-b border-sand/60 no-scrollbar">
        {tabs.map((tab) => {
          const isActive = tab.id === active;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`tab-${tab.id}`}
              aria-selected={isActive}
              aria-controls={`panel-${tab.id}`}
              onClick={() => setActive(tab.id)}
              className={cn(
                'relative h-12 shrink-0 px-5 font-accent text-sm font-semibold transition-colors sm:px-7',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-dark focus-visible:ring-inset',
                isActive ? 'text-ink' : 'text-ink-mute hover:text-ink'
              )}
            >
              {tab.label}
              {isActive && (
                <span aria-hidden="true" className="absolute inset-x-3 -bottom-px h-0.5 bg-gold" />
              )}
            </button>
          );
        })}
      </div>

      {/* Panels */}
      <div className="p-6 sm:p-8">
        {active === 'description' && (
          <div
            role="tabpanel"
            id="panel-description"
            aria-labelledby="tab-description"
            className="animate-fade-in"
          >
            <p className="max-w-prose leading-relaxed text-ink-soft">
              {product.description ||
                'A thoughtfully crafted piece from the Wornora collection, made to celebrate timeless Indian elegance.'}
            </p>
            <dl className="mt-6 max-w-md">
              <Spec label="Material" value={<AttributeValue>{product.material}</AttributeValue>} />
              <Spec label="Category" value={product.categoryName} />
              {product.subcategoryName && <Spec label="Subcategory" value={product.subcategoryName} />}
              <Spec label="Style" value={<AttributeValue>{product.style}</AttributeValue>} />
              <Spec label="Colors" value={<AttributeValue>{product.colors?.map((color) => color.name).join(', ')}</AttributeValue>} />
              <Spec label="Sizes" value={<AttributeValue>{product.sizes?.join(', ')}</AttributeValue>} />
              <Spec label="Tags" value={<AttributeValue>{product.tags?.join(', ')}</AttributeValue>} />
              <Spec label="Availability" value={inStock ? 'In stock' : 'Out of stock'} />
            </dl>
            <div className="mt-6 max-w-prose rounded-card border border-sand/60 bg-ivory p-4">
              <p className="font-accent text-sm font-semibold text-ink">Care Instructions</p>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                {product.careInstructions || 'Not specified'}
              </p>
            </div>
          </div>
        )}

        {active === 'reviews' && (
          <div
            role="tabpanel"
            id="panel-reviews"
            aria-labelledby="tab-reviews"
            className="animate-fade-in space-y-8"
          >
            {/* Summary */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-sand/60 pb-6">
              <div>
                <p className="font-accent text-xs uppercase tracking-[0.18em] text-gold-dark">
                  Customer Reviews
                </p>
                <div className="mt-2">
                  <Rating value={product.rating} count={reviewCountDisplay} size={18} />
                </div>
              </div>
              {!token ? (
                <p className="text-sm text-ink-soft">
                  <Link to="/login" state={{ from: `${location.pathname}${location.search}` }} className="font-accent font-semibold text-gold-dark underline">
                    Sign in
                  </Link>{' '}
                  after receiving your order to leave a verified review.
                </p>
              ) : isBackendProduct && eligibility && !eligibility.hasDeliveredPurchase ? (
                <p className="text-sm text-ink-mute">
                  Verified customers can leave a review after order delivery.
                </p>
              ) : null}
            </div>

            {ratingDistribution && reviewCountDisplay > 0 && (
              <ul aria-label="Rating distribution" className="max-w-sm space-y-2">
                {[5, 4, 3, 2, 1].map((rating) => {
                  const count = ratingDistribution[rating] ?? 0;
                  return (
                    <li key={rating} className="flex items-center gap-3 text-sm">
                      <span className="w-14">{rating} {rating === 1 ? 'star' : 'stars'}</span>
                      <meter className="flex-1" min={0} max={reviewCountDisplay} value={count} aria-label={`${rating}-star ratings`} />
                      <span className="w-8 text-right">{count}</span>
                    </li>
                  );
                })}
              </ul>
            )}

            {/* Write / Edit Review Form */}
            {canShowForm && (
              <form
                onSubmit={handleSubmitReview}
                className="rounded-card border border-sand/70 bg-ivory p-5 space-y-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-heading text-lg text-ink">
                    {editingReview ? 'Edit Your Review' : 'Write a Review'}
                  </h3>
                  {editingReview && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingReview(null);
                        setForm({ rating: 5, title: '', comment: '' });
                      }}
                      className="font-accent text-xs text-ink-mute hover:text-ink"
                    >
                      Cancel edit
                    </button>
                  )}
                </div>

                <div>
                  <p className="mb-1.5 font-accent text-sm font-medium text-ink-soft">Rating</p>
                  <StarPicker
                    value={form.rating}
                    onChange={(rating) => setForm((prev) => ({ ...prev, rating }))}
                  />
                </div>

                <Input
                  label="Review title"
                  value={form.title}
                  onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                  placeholder="Summarise your experience (optional)"
                  maxLength={100}
                />

                <div>
                  <label
                    htmlFor="review-comment"
                    className="mb-1.5 block font-accent text-sm font-medium text-ink-soft"
                  >
                    Review
                  </label>
                  <textarea
                    id="review-comment"
                    rows={3}
                    maxLength={1000}
                    value={form.comment}
                    onChange={(e) => setForm((prev) => ({ ...prev, comment: e.target.value }))}
                    placeholder="Share how the fabric, fit or finish felt..."
                    className="w-full rounded-input border border-sand bg-cream px-4 py-3 text-ink placeholder:text-ink-mute transition-colors duration-200 focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/40"
                  />
                </div>

                <Button type="submit" loading={submitting}>
                  {editingReview ? 'Update Review' : 'Submit Review'}
                </Button>
              </form>
            )}

            {/* Reviews List */}
            {reviewsLoading ? (
              <p className="text-sm text-ink-soft">Loading reviews…</p>
            ) : reviews.length === 0 ? (
              <p className="text-sm text-ink-soft">
                No reviews yet for this piece. Be the first verified buyer to share your thoughts.
              </p>
            ) : (
              <ul className="divide-y divide-sand/60">
                {reviews.map((review) => {
                  const authorId =
                    review.userId && typeof review.userId === 'object'
                      ? review.userId._id
                      : review.userId;
                  const authorName =
                    (review.userId && typeof review.userId === 'object' && review.userId.name) ||
                    'Verified Customer';
                  const isOwnReview = Boolean(
                    user && authorId && String(authorId) === String(user._id || user.userId)
                  );

                  return (
                    <li key={review._id} className="py-5 first:pt-0 last:pb-0">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <Rating value={review.rating} showValue={false} size={15} />
                            {review.isVerifiedPurchase && (
                              <span className="inline-flex items-center gap-1 font-accent text-xs font-medium text-teal">
                                <CheckCircle2 size={13} /> Verified Purchase
                              </span>
                            )}
                          </div>
                          {review.title && (
                            <h4 className="mt-2 font-heading text-base text-ink">{review.title}</h4>
                          )}
                        </div>

                        {isOwnReview && (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleStartEdit(review)}
                              className="inline-flex items-center gap-1 rounded px-2 py-1 font-accent text-xs text-ink-soft hover:bg-beige hover:text-ink"
                            >
                              <Pencil size={13} /> Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteReview(review._id)}
                              className="inline-flex items-center gap-1 rounded px-2 py-1 font-accent text-xs text-maroon hover:bg-maroon/10"
                            >
                              <Trash2 size={13} /> Delete
                            </button>
                          </div>
                        )}
                      </div>

                      {review.comment && (
                        <p className="mt-2 max-w-prose text-sm leading-relaxed text-ink-soft">
                          {review.comment}
                        </p>
                      )}

                      <p className="mt-2 font-accent text-xs text-ink-mute">
                        {authorName} · {formatDate(review.createdAt)}
                      </p>
                    </li>
                  );
                })}
              </ul>
            )}

            {reviewTotal != null && reviews.length < reviewTotal && (
              <div className="pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  loading={loadingMoreReviews}
                  onClick={handleLoadMoreReviews}
                >
                  Load more reviews ({reviewTotal - reviews.length} remaining)
                </Button>
              </div>
            )}
          </div>
        )}

        {active === 'delivery' && (
          <div
            role="tabpanel"
            id="panel-delivery"
            aria-labelledby="tab-delivery"
            className="animate-fade-in"
          >
            <ul className="max-w-prose space-y-3">
              <Point>
                Free delivery on orders above {formatCurrency(FREE_DELIVERY_THRESHOLD)}.
              </Point>
              <Point>Dispatched within 1–2 business days of placing your order.</Point>
              <Point>Estimated delivery in 3–5 business days across India.</Point>
              <Point>Cash on delivery available on eligible pin codes.</Point>
            </ul>
          </div>
        )}

        {active === 'returns' && (
          <div
            role="tabpanel"
            id="panel-returns"
            aria-labelledby="tab-returns"
            className="animate-fade-in"
          >
            <ul className="max-w-prose space-y-3">
              <Point>7-day easy returns &amp; exchange from the date of delivery.</Point>
              <Point>
                Items must be unworn, unwashed and returned with original tags and packaging.
              </Point>
              <Point>
                Refunds are processed to the original payment method within 5–7 business days.
              </Point>
              <Point>For hygiene reasons, jewellery returns are accepted only if unopened.</Point>
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
