import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../services/adminApi';
import { useToast } from '../context/ToastContext';
import { formatCurrency, formatDate } from '../utils/format';

const RETURN_STATUSES = [
  'all',
  'REQUESTED',
  'APPROVED',
  'PICKUP_SCHEDULED',
  'RECEIVED',
  'REFUNDED',
  'REJECTED',
];

const RETURN_TRANSITIONS = {
  REQUESTED: ['APPROVED', 'REJECTED'],
  APPROVED: ['PICKUP_SCHEDULED', 'RECEIVED', 'REFUNDED', 'REJECTED'],
  PICKUP_SCHEDULED: ['RECEIVED', 'REFUNDED'],
  RECEIVED: ['REFUNDED'],
  REFUNDED: [],
  REJECTED: [],
};

const formatStatus = (status) =>
  String(status || '')
    .toLowerCase()
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');

export default function Returns() {
  const { addToast } = useToast();
  const [returnsList, setReturnsList] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState({
    status: 'APPROVED',
    refundAmount: '',
    refundReference: '',
    adminNote: '',
  });
  const [saving, setSaving] = useState(false);

  const fetchReturns = useCallback(
    async (nextStatus = statusFilter, nextSearch = appliedSearch, nextPage = page) => {
      setLoading(true);
      try {
        const res = await adminApi.getReturns({
          status: nextStatus,
          search: nextSearch || undefined,
          page: nextPage,
          limit: 20,
        });
        const data = res.data?.data || res.data || {};
        setReturnsList(Array.isArray(data.returns) ? data.returns : []);
        setPagination(data.pagination || null);
      } catch (err) {
        addToast(err.response?.data?.message || 'Failed to load returns', 'error');
      } finally {
        setLoading(false);
      }
    },
    [statusFilter, appliedSearch, page, addToast]
  );

  useEffect(() => {
    fetchReturns(statusFilter, appliedSearch, page);
  }, [statusFilter, appliedSearch, page]);

  const openManageModal = (item) => {
    const allowed = RETURN_TRANSITIONS[item.status] || [];
    setSelected(item);
    setForm({
      status: allowed[0] || item.status,
      refundAmount: item.refundAmount != null ? String(item.refundAmount) : '',
      refundReference: item.refundReference || '',
      adminNote: item.adminNote || '',
    });
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!selected) return;

    setSaving(true);
    try {
      const payload = {
        status: form.status,
        adminNote: form.adminNote.trim(),
        refundReference: form.refundReference.trim(),
        ...(form.refundAmount !== '' ? { refundAmount: Number(form.refundAmount) } : {}),
      };
      await adminApi.updateReturnStatus(selected._id, payload);
      addToast(`Return for ${selected.orderNumber} updated`, 'success');
      setSelected(null);
      await fetchReturns(statusFilter, appliedSearch, page);
    } catch (err) {
      addToast(err.response?.data?.message || 'Could not update return status', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Returns &amp; Refunds</h1>
          <p className="mt-1 text-sm text-gray-500">Review customer return requests and manage refund tracking.</p>
        </div>
        <button
          type="button"
          onClick={() => fetchReturns(statusFilter, appliedSearch, page)}
          className="rounded-lg bg-gray-200 px-4 py-2 text-sm text-gray-700 hover:bg-gray-300"
        >
          Refresh
        </button>
      </div>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-lg bg-white p-4 shadow">
        <div className="flex flex-wrap gap-2">
          {RETURN_STATUSES.map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => {
                setPage(1);
                setStatusFilter(status);
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                statusFilter === status
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {status === 'all' ? 'All' : formatStatus(status)}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setAppliedSearch(search.trim());
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Order #, reason, refund ref..."
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            type="submit"
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700"
          >
            Search
          </button>
        </form>
      </div>

      {loading ? (
        <p className="text-gray-500">Loading return requests...</p>
      ) : (
        <div className="overflow-hidden rounded-lg bg-white shadow">
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Order #</th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Customer</th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Reason &amp; Resolution</th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Refund</th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Requested</th>
                  <th className="px-6 py-3 text-right text-xs font-medium uppercase text-gray-500">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {returnsList.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="py-8 text-center text-gray-500">
                      No return requests match this filter.
                    </td>
                  </tr>
                ) : (
                  returnsList.map((item) => (
                    <tr key={item._id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 text-sm font-medium text-blue-600">
                        <Link to={`/admin/orders/${item.orderId?._id || item.orderId}`} className="hover:underline">
                          {item.orderNumber}
                        </Link>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700">
                        <p className="font-medium text-gray-900">{item.userId?.name || 'Customer'}</p>
                        <p className="text-xs text-gray-500">{item.userId?.email || '-'}</p>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700">
                        <p className="font-medium">{item.reason}</p>
                        <p className="text-xs text-gray-500">
                          {item.preferredResolution || 'REFUND'}
                          {item.comments ? ` · ${item.comments}` : ''}
                        </p>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700">
                        <p className="font-medium">{formatCurrency(item.refundAmount || 0)}</p>
                        <p className="text-xs text-gray-500">{formatStatus(item.refundStatus)}</p>
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                            item.status === 'REFUNDED'
                              ? 'bg-green-100 text-green-700'
                              : item.status === 'REJECTED'
                                ? 'bg-red-100 text-red-700'
                                : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {formatStatus(item.status)}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-xs text-gray-500">{formatDate(item.createdAt)}</td>
                      <td className="px-6 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => openManageModal(item)}
                          className="text-sm font-medium text-blue-600 hover:text-blue-800"
                        >
                          Manage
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
          <span>Page {pagination.currentPage} of {pagination.totalPages}</span>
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

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900">
                Manage Return · {selected.orderNumber}
              </h2>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-md bg-gray-100 px-3 py-1 text-sm text-gray-600 hover:bg-gray-200"
              >
                Close
              </button>
            </div>
            <form onSubmit={handleUpdate} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Next Status</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm((prev) => ({ ...prev, status: e.target.value }))}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                >
                  {[selected.status, ...(RETURN_TRANSITIONS[selected.status] || [])].map((status) => (
                    <option key={status} value={status}>
                      {formatStatus(status)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">Refund Amount (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={form.refundAmount}
                    onChange={(e) => setForm((prev) => ({ ...prev, refundAmount: e.target.value }))}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">Refund Reference</label>
                  <input
                    type="text"
                    value={form.refundReference}
                    onChange={(e) => setForm((prev) => ({ ...prev, refundReference: e.target.value }))}
                    placeholder="UTR / Razorpay refund ID"
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Admin Note</label>
                <textarea
                  rows={3}
                  value={form.adminNote}
                  onChange={(e) => setForm((prev) => ({ ...prev, adminNote: e.target.value }))}
                  placeholder="Inspection outcome, pickup schedule or rejection reason..."
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="rounded-lg bg-gray-200 px-4 py-2 text-sm text-gray-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
