import { useCallback, useEffect, useState } from 'react';
import { adminApi } from '../services/adminApi';
import { useToast } from '../context/ToastContext';
import { formatDate } from '../utils/format';

const ENTITY_TYPES = ['all', 'Order', 'Product', 'User', 'Review', 'ReturnRequest', 'ContactInquiry'];

export default function AuditLogs() {
  const { addToast } = useToast();
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [entityType, setEntityType] = useState('all');
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.getAuditLogs({
        entityType: entityType === 'all' ? undefined : entityType,
        search: appliedSearch || undefined,
        page,
        limit: 25,
      });
      const data = res.data?.data || res.data || {};
      setLogs(Array.isArray(data.logs) ? data.logs : []);
      setPagination(data.pagination || null);
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to load audit logs', 'error');
    } finally {
      setLoading(false);
    }
  }, [entityType, appliedSearch, page, addToast]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Admin Audit Logs</h1>
          <p className="mt-1 text-sm text-gray-500">
            Traceable operational history for order updates, stock changes, returns, and moderation.
          </p>
        </div>
        <button
          type="button"
          onClick={fetchLogs}
          className="rounded-lg bg-gray-200 px-4 py-2 text-sm text-gray-700 hover:bg-gray-300"
        >
          Refresh
        </button>
      </div>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-lg bg-white p-4 shadow">
        <div className="flex flex-wrap gap-2">
          {ENTITY_TYPES.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => {
                setPage(1);
                setEntityType(type);
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                entityType === type
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {type === 'all' ? 'All Entities' : type}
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
            placeholder="Action, actor email, summary..."
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
          <button type="submit" className="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white">
            Search
          </button>
        </form>
      </div>

      {loading ? (
        <p className="text-gray-500">Loading audit logs...</p>
      ) : (
        <div className="overflow-hidden rounded-lg bg-white shadow">
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Timestamp</th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Actor</th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Action</th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Entity</th>
                  <th className="px-6 py-3 text-left text-xs font-medium uppercase text-gray-500">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {logs.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="py-8 text-center text-gray-500">
                      No audit logs found.
                    </td>
                  </tr>
                ) : (
                  logs.map((log) => (
                    <tr key={log._id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 text-xs text-gray-500 whitespace-nowrap">
                        {formatDate(log.createdAt)}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700">
                        {log.actorEmail || 'System'}
                      </td>
                      <td className="px-6 py-4 text-xs font-mono text-gray-800">{log.action}</td>
                      <td className="px-6 py-4 text-xs text-gray-600">
                        {log.entityType}
                        {log.entityId ? ` · ${log.entityId}` : ''}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700">{log.summary}</td>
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
    </div>
  );
}
