import { useCallback, useEffect, useState } from 'react';
import { adminApi } from '../services/adminApi';
import { useToast } from '../context/ToastContext';
import { formatDate } from '../utils/format';

export default function Inventory() {
  const { addToast } = useToast();
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [summary, setSummary] = useState({ outOfStockCount: 0, lowStockCount: 0 });
  const [threshold, setThreshold] = useState(5);
  const [filter, setFilter] = useState('low');
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [draftStock, setDraftStock] = useState({});
  const [draftReason, setDraftReason] = useState({});
  const [savingId, setSavingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [historyModal, setHistoryModal] = useState({ open: false, productName: '', loading: false, items: [] });

  const fetchInventory = useCallback(
    async (nextFilter = filter, nextSearch = appliedSearch, nextPage = page) => {
      setLoading(true);
      try {
        const res = await adminApi.getLowStock({
          filter: nextFilter,
          search: nextSearch || undefined,
          page: nextPage,
          limit: 25,
        });
        const data = res.data?.data || res.data || {};
        const list = Array.isArray(data.products) ? data.products : [];
        setProducts(list);
        setPagination(data.pagination || null);
        setSummary(data.summary || { outOfStockCount: 0, lowStockCount: 0 });
        if (data.threshold != null) setThreshold(data.threshold);
        setDraftStock(
          list.reduce((acc, p) => ({ ...acc, [p._id]: String(p.stock ?? 0) }), {})
        );
      } catch (err) {
        addToast(err.response?.data?.message || 'Failed to load inventory', 'error');
      } finally {
        setLoading(false);
      }
    },
    [filter, appliedSearch, page, addToast]
  );

  useEffect(() => {
    fetchInventory(filter, appliedSearch, page);
  }, [filter, appliedSearch, page]);

  const handleSaveStock = async (product) => {
    const nextValue = Number.parseInt(draftStock[product._id], 10);
    if (!Number.isInteger(nextValue) || nextValue < 0) {
      addToast('Enter a valid stock quantity (0 or more)', 'error');
      return;
    }

    setSavingId(product._id);
    try {
      const reason = (draftReason[product._id] || '').trim() || 'Manual adjustment';
      await adminApi.updateInventoryStock(product._id, { stock: nextValue, reason });
      addToast(`Updated stock for ${product.name}`, 'success');
      setDraftReason((prev) => ({ ...prev, [product._id]: '' }));
      await fetchInventory(filter, appliedSearch, page);
    } catch (err) {
      addToast(err.response?.data?.message || 'Stock update failed', 'error');
    } finally {
      setSavingId(null);
    }
  };

  const handleOpenHistory = async (product) => {
    setHistoryModal({ open: true, productName: product.name, loading: true, items: [] });
    try {
      const res = await adminApi.getInventoryHistory(product._id);
      const history = res.data?.history || res.data?.data?.history || [];
      setHistoryModal({ open: true, productName: product.name, loading: false, items: history });
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to load stock history', 'error');
      setHistoryModal((prev) => ({ ...prev, loading: false }));
    }
  };

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Inventory</h1>
          <p className="mt-1 text-sm text-gray-500">
            {summary.outOfStockCount} out of stock · {summary.lowStockCount} low stock (≤ {threshold})
          </p>
        </div>
        <button
          type="button"
          onClick={() => fetchInventory(filter, appliedSearch, page)}
          className="rounded-lg bg-gray-200 px-4 py-2 text-sm text-gray-700 hover:bg-gray-300"
        >
          Refresh
        </button>
      </div>

      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 rounded-lg bg-white p-4 shadow">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'low', label: `Low Stock (≤ ${threshold})` },
            { id: 'out', label: 'Out of Stock' },
            { id: 'all', label: 'All Products' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setPage(1);
                setFilter(tab.id);
              }}
              className={`rounded-lg px-4 py-2 text-sm font-medium ${
                filter === tab.id
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            const trimmed = search.trim();
            if (trimmed === appliedSearch && page === 1) {
              fetchInventory(filter, trimmed, 1);
              return;
            }
            setPage(1);
            setAppliedSearch(trimmed);
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products"
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            type="submit"
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700"
          >
            Search
          </button>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setAppliedSearch('');
              setPage(1);
            }}
            className="rounded-lg bg-gray-200 px-4 py-2 text-sm text-gray-700 hover:bg-gray-300"
          >
            Reset
          </button>
        </form>
      </div>

      {loading ? (
        <p className="text-gray-500">Loading inventory...</p>
      ) : (
        <div className="overflow-hidden rounded-lg bg-white shadow">
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Product</th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Category</th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Current Stock</th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Update Stock</th>
                  <th className="px-6 py-3 text-right text-xs font-medium uppercase text-gray-500">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {products.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="py-8 text-center text-gray-500">
                      No products match this stock view.
                    </td>
                  </tr>
                ) : (
                  products.map((product) => (
                    <tr key={product._id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          {product.images?.[0] && (
                            <img src={product.images[0]} alt="" className="h-10 w-10 rounded object-cover" />
                          )}
                          <div>
                            <p className="text-sm font-medium text-gray-900">{product.name}</p>
                            <p className="text-xs text-gray-500">
                              {product.isActive ? 'Active' : 'Inactive'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {product.categoryId?.name || '-'}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                            product.stock === 0
                              ? 'bg-red-100 text-red-700'
                              : product.stock <= threshold
                                ? 'bg-amber-100 text-amber-700'
                                : 'bg-green-100 text-green-700'
                          }`}
                        >
                          {product.stock}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            type="number"
                            min="0"
                            value={draftStock[product._id] ?? '0'}
                            onChange={(e) =>
                              setDraftStock((prev) => ({ ...prev, [product._id]: e.target.value }))
                            }
                            className="w-24 rounded-lg border border-gray-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                          <input
                            type="text"
                            value={draftReason[product._id] ?? ''}
                            onChange={(e) =>
                              setDraftReason((prev) => ({ ...prev, [product._id]: e.target.value }))
                            }
                            placeholder="Reason (optional)"
                            maxLength={120}
                            className="w-40 rounded-lg border border-gray-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right space-x-3">
                        <button
                          type="button"
                          onClick={() => handleOpenHistory(product)}
                          className="text-sm font-medium text-gray-600 hover:text-gray-900"
                        >
                          History
                        </button>
                        <button
                          type="button"
                          disabled={
                            savingId === product._id ||
                            Number(draftStock[product._id]) === Number(product.stock)
                          }
                          onClick={() => handleSaveStock(product)}
                          className="text-sm font-medium text-blue-600 hover:text-blue-800 disabled:cursor-not-allowed disabled:text-gray-400"
                        >
                          {savingId === product._id ? 'Saving...' : 'Save'}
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

      {historyModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-gray-900">Stock Adjustment History</h2>
                <p className="text-sm text-gray-500">{historyModal.productName}</p>
              </div>
              <button
                type="button"
                onClick={() => setHistoryModal({ open: false, productName: '', loading: false, items: [] })}
                className="rounded-md bg-gray-100 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-200"
              >
                Close
              </button>
            </div>
            {historyModal.loading ? (
              <p className="py-6 text-sm text-gray-500">Loading history...</p>
            ) : historyModal.items.length === 0 ? (
              <p className="py-6 text-sm text-gray-500">No stock adjustment records yet.</p>
            ) : (
              <div className="divide-y divide-gray-200">
                {historyModal.items.map((entry) => (
                  <div key={entry._id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                    <div>
                      <p className="font-medium text-gray-900">
                        {entry.previousStock} &rarr; {entry.newStock}{' '}
                        <span className={entry.delta >= 0 ? 'text-green-600' : 'text-red-600'}>
                          ({entry.delta >= 0 ? `+${entry.delta}` : entry.delta})
                        </span>
                      </p>
                      <p className="text-xs text-gray-500">
                        {entry.reason || 'Manual adjustment'} · {entry.adminEmail || 'Admin'}
                      </p>
                    </div>
                    <span className="text-xs text-gray-500">{formatDate(entry.createdAt)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
