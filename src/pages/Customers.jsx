import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminApi } from '../services/adminApi';
import { useToast } from '../context/ToastContext';
import { formatCurrency, formatDate } from '../utils/format';

export default function Customers() {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const [customers, setCustomers] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);

  const fetchCustomers = useCallback(
    async (nextSearch = appliedSearch, nextStatus = status, nextPage = page) => {
      setLoading(true);
      setError('');
      try {
        const res = await adminApi.getCustomers({
          search: nextSearch || undefined,
          status: nextStatus,
          page: nextPage,
          limit: 20,
        });
        const data = res.data?.data || res.data || {};
        setCustomers(Array.isArray(data.customers) ? data.customers : []);
        setPagination(data.pagination || null);
      } catch (err) {
        const msg = err.response?.data?.message || 'Failed to fetch customers';
        setError(msg);
        addToast(msg, 'error');
      } finally {
        setLoading(false);
      }
    },
    [appliedSearch, status, page, addToast]
  );

  useEffect(() => {
    fetchCustomers(appliedSearch, status, page);
  }, [appliedSearch, status, page]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const trimmed = search.trim();
    if (trimmed === appliedSearch && page === 1) {
      fetchCustomers(trimmed, status, 1);
      return;
    }
    setPage(1);
    setAppliedSearch(trimmed);
  };

  const handleResetFilters = () => {
    setSearch('');
    setAppliedSearch('');
    setStatus('all');
    setPage(1);
  };

  const handleInspect = async (customerId) => {
    setDetailLoading(true);
    try {
      const res = await adminApi.getCustomerById(customerId);
      setSelected(res.data?.data || res.data);
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to load customer details', 'error');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleToggleBlock = async (customer) => {
    const nextBlocked = !customer.isBlocked;
    const actionLabel = nextBlocked ? 'suspend' : 'reactivate';
    if (!window.confirm(`Are you sure you want to ${actionLabel} ${customer.name}?`)) return;

    setUpdatingId(customer._id);
    try {
      await adminApi.updateCustomerStatus(customer._id, { isBlocked: nextBlocked });
      addToast(`Customer ${nextBlocked ? 'suspended' : 'reactivated'}`, 'success');
      await fetchCustomers(appliedSearch, status, page);
      if (selected?.customer?._id === customer._id) {
        await handleInspect(customer._id);
      }
    } catch (err) {
      addToast(err.response?.data?.message || 'Status update failed', 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Customers</h1>
          <p className="mt-1 text-sm text-gray-500">
            Inspect customer accounts, order activity, and account access.
          </p>
        </div>
        <button
          type="button"
          onClick={() => fetchCustomers(appliedSearch, status, page)}
          className="rounded-lg bg-gray-200 px-4 py-2 text-sm text-gray-700 hover:bg-gray-300"
        >
          Refresh
        </button>
      </div>

      <form onSubmit={handleSearchSubmit} className="mb-6 flex flex-wrap items-end gap-3 rounded-lg bg-white p-4 shadow">
        <div className="min-w-[220px] flex-1">
          <label className="mb-1 block text-sm font-medium text-gray-700">Search</label>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Name, email, or phone"
            className="w-full rounded-lg border border-gray-300 px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">Status</label>
          <select
            value={status}
            onChange={(e) => {
              setPage(1);
              setStatus(e.target.value);
            }}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All</option>
            <option value="active">Active</option>
            <option value="blocked">Suspended</option>
          </select>
        </div>
        <button
          type="submit"
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700"
        >
          Search
        </button>
        <button
          type="button"
          onClick={handleResetFilters}
          className="rounded-lg bg-gray-200 px-4 py-2 text-sm text-gray-700 hover:bg-gray-300"
        >
          Reset
        </button>
      </form>

      {error && <div className="mb-4 rounded bg-red-50 p-3 text-sm text-red-600">{error}</div>}

      {loading ? (
        <p className="text-gray-500">Loading customers...</p>
      ) : (
        <div className="overflow-hidden rounded-lg bg-white shadow">
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Customer</th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Phone</th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Orders</th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Total Spent</th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Status</th>
                  <th className="px-6 py-3 text-right text-xs font-medium uppercase text-gray-500">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {customers.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="py-8 text-center text-gray-500">
                      No customers found
                    </td>
                  </tr>
                ) : (
                  customers.map((customer) => (
                    <tr key={customer._id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <p className="text-sm font-medium text-gray-900">{customer.name}</p>
                        <p className="text-xs text-gray-500">{customer.email}</p>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">{customer.phone || '-'}</td>
                      <td className="px-6 py-4 text-sm text-gray-900">{customer.orderCount || 0}</td>
                      <td className="px-6 py-4 text-sm font-medium text-gray-900">
                        {formatCurrency(customer.totalSpent || 0)}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-medium ${
                            customer.isBlocked
                              ? 'bg-red-100 text-red-700'
                              : 'bg-green-100 text-green-700'
                          }`}
                        >
                          {customer.isBlocked ? 'Suspended' : 'Active'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right space-x-3 text-sm">
                        <button
                          type="button"
                          onClick={() => handleInspect(customer._id)}
                          className="font-medium text-blue-600 hover:text-blue-800"
                        >
                          Details
                        </button>
                        <button
                          type="button"
                          disabled={updatingId === customer._id}
                          onClick={() => handleToggleBlock(customer)}
                          className={`font-medium ${
                            customer.isBlocked
                              ? 'text-green-600 hover:text-green-800'
                              : 'text-red-600 hover:text-red-800'
                          } disabled:opacity-50`}
                        >
                          {customer.isBlocked ? 'Reactivate' : 'Suspend'}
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

      {(selected || detailLoading) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-lg bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b pb-3">
              <h2 className="text-lg font-semibold text-gray-900">
                {detailLoading ? 'Loading customer...' : selected.customer?.name}
              </h2>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded px-2 py-1 text-gray-500 hover:bg-gray-100"
              >
                Close
              </button>
            </div>
            {!detailLoading && selected && (
              <div className="space-y-5 text-sm">
                <div className="grid gap-2 sm:grid-cols-2">
                  <p><span className="text-gray-500">Email:</span> {selected.customer?.email}</p>
                  <p><span className="text-gray-500">Phone:</span> {selected.customer?.phone || '-'}</p>
                  <p><span className="text-gray-500">Joined:</span> {formatDate(selected.customer?.createdAt)}</p>
                  <p><span className="text-gray-500">Status:</span> {selected.customer?.isBlocked ? 'Suspended' : 'Active'}</p>
                </div>

                <div>
                  <h3 className="mb-2 font-semibold text-gray-900">
                    Saved Addresses ({selected.addresses?.length || 0})
                  </h3>
                  {selected.addresses?.length ? (
                    <div className="grid gap-3 sm:grid-cols-2">
                      {selected.addresses.map((addr) => (
                        <div key={addr._id} className="rounded border border-gray-200 p-3 text-xs">
                          <p className="font-medium text-gray-900">{addr.addressType || 'Home'} · {addr.fullName}</p>
                          <p className="text-gray-600">{addr.addressLine1}</p>
                          <p className="text-gray-600">{addr.city}, {addr.state} {addr.postalCode}</p>
                          <p className="text-gray-500">{addr.phone}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-500">No saved addresses.</p>
                  )}
                </div>

                <div>
                  <h3 className="mb-2 font-semibold text-gray-900">
                    Recent Orders ({selected.orders?.length || 0})
                  </h3>
                  {selected.orders?.length ? (
                    <div className="divide-y divide-gray-100 rounded border border-gray-200">
                      {selected.orders.map((order) => (
                        <button
                          key={order._id}
                          type="button"
                          onClick={() => navigate(`/admin/orders/${order._id}`)}
                          className="flex w-full items-center justify-between p-3 text-left text-xs hover:bg-gray-50"
                        >
                          <div>
                            <p className="font-medium text-blue-600 hover:underline">{order.orderNumber}</p>
                            <p className="text-gray-500">{formatDate(order.createdAt)} · {order.orderStatus}</p>
                          </div>
                          <p className="font-semibold text-gray-900">{formatCurrency(order.grandTotal)}</p>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-500">No orders placed yet.</p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
