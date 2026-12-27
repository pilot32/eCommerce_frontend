import { useCallback, useEffect, useState } from 'react';
import { adminApi } from '../services/adminApi';
import { useToast } from '../context/ToastContext';
import { formatDate } from '../utils/format';

export default function Reviews() {
  const { addToast } = useToast();
  const [reviews, setReviews] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [ratingFilter, setRatingFilter] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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
        const res = await adminApi.getReviews(params);
        const data = res.data?.data || res.data || {};
        setReviews(Array.isArray(data.reviews) ? data.reviews : []);
        setPagination(data.pagination || null);
      } catch (err) {
        const msg = err.response?.data?.message || 'Failed to fetch reviews';
        setError(msg);
        addToast(msg, 'error');
      } finally {
        setLoading(false);
      }
    },
    [page, appliedSearch, statusFilter, ratingFilter, addToast]
  );

  useEffect(() => {
    fetchReviews(page, appliedSearch);
  }, [page, appliedSearch, statusFilter, ratingFilter]);

  const handleToggleStatus = async (review) => {
    try {
      await adminApi.updateReviewStatus(review._id, { isActive: !review.isActive });
      addToast(`Review ${review.isActive ? 'hidden' : 'restored'}`, 'success');
      fetchReviews(page);
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to update review', 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Permanently delete this review?')) return;
    try {
      await adminApi.deleteReview(id);
      addToast('Review deleted', 'success');
      fetchReviews(page);
    } catch (err) {
      addToast(err.response?.data?.message || 'Delete failed', 'error');
    }
  };

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Reviews</h1>
          <p className="mt-1 text-sm text-gray-500">Moderate verified customer product reviews.</p>
        </div>
        <button
          type="button"
          onClick={() => fetchReviews(page)}
          className="rounded-lg bg-gray-200 px-4 py-2 text-sm text-gray-700 hover:bg-gray-300"
        >
          Refresh
        </button>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          const trimmed = search.trim();
          if (trimmed === appliedSearch && page === 1) {
            fetchReviews(1, trimmed);
            return;
          }
          setPage(1);
          setAppliedSearch(trimmed);
        }}
        className="mb-6 grid grid-cols-1 gap-4 rounded-lg bg-white p-4 shadow md:grid-cols-4"
      >
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">Search</label>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Product, customer, or text"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">Visibility</label>
          <select
            value={statusFilter}
            onChange={(e) => {
              setPage(1);
              setStatusFilter(e.target.value);
            }}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">All</option>
            <option value="true">Visible</option>
            <option value="false">Hidden</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">Rating</label>
          <select
            value={ratingFilter}
            onChange={(e) => {
              setPage(1);
              setRatingFilter(e.target.value);
            }}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">All ratings</option>
            {[5, 4, 3, 2, 1].map((r) => (
              <option key={r} value={r}>
                {r} Star{r > 1 ? 's' : ''}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-end gap-2">
          <button type="submit" className="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700">
            Apply
          </button>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setAppliedSearch('');
              setStatusFilter('');
              setRatingFilter('');
              setPage(1);
            }}
            className="rounded-lg bg-gray-200 px-4 py-2 text-sm text-gray-700 hover:bg-gray-300"
          >
            Reset
          </button>
        </div>
      </form>

      {error && <div className="mb-4 rounded bg-red-50 p-3 text-sm text-red-600">{error}</div>}

      {loading ? (
        <p className="text-gray-500">Loading reviews...</p>
      ) : (
        <div className="overflow-hidden rounded-lg bg-white shadow">
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Product</th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Customer</th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Rating &amp; Review</th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Status</th>
                  <th className="px-6 py-3 text-right text-xs font-medium uppercase text-gray-500">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {reviews.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="py-8 text-center text-gray-500">
                      No reviews found
                    </td>
                  </tr>
                ) : (
                  reviews.map((review) => (
                    <tr key={review._id} className="align-top hover:bg-gray-50">
                      <td className="px-6 py-4 text-sm font-medium text-gray-900">
                        {review.productId?.name || 'Product'}
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-sm font-medium text-gray-900">{review.userId?.name || 'Customer'}</p>
                        <p className="text-xs text-gray-500">{review.userId?.email || '-'}</p>
                        {review.isVerifiedPurchase && (
                          <span className="mt-1 inline-block rounded bg-teal-50 px-2 py-0.5 text-xs text-teal-700">
                            Verified Purchase
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm">
                        <p className="font-semibold text-amber-600">{'★'.repeat(review.rating)} ({review.rating}/5)</p>
                        {review.title && <p className="mt-1 font-medium text-gray-900">{review.title}</p>}
                        {review.comment && <p className="mt-1 max-w-md text-gray-600">{review.comment}</p>}
                        <p className="mt-1 text-xs text-gray-400">{formatDate(review.createdAt)}</p>
                      </td>
                      <td className="px-6 py-4">
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(review)}
                          className={`rounded-full px-3 py-1 text-xs font-medium ${
                            review.isActive
                              ? 'bg-green-100 text-green-700'
                              : 'bg-gray-100 text-gray-600'
                          }`}
                        >
                          {review.isActive ? 'Visible' : 'Hidden'}
                        </button>
                      </td>
                      <td className="px-6 py-4 text-right text-sm space-x-3">
                        <button
                          type="button"
                          onClick={() => handleDelete(review._id)}
                          className="font-medium text-red-600 hover:text-red-800"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {pagination && pagination.totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm text-gray-600">
          <span>
            Page {pagination.currentPage} of {pagination.totalPages}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={!pagination.hasPrevPage}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={!pagination.hasNextPage}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
