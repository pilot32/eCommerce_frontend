import { useEffect, useState } from 'react';
import { adminApi } from '../../services/adminApi';

export default function SaleProductPicker({ scope, categoryIds, selectedIds, onChange }) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [response, setResponse] = useState(null);
  const excluding = scope !== 'PRODUCTS';
  const request = JSON.stringify({ scope, categoryIds, selectedIds, search: search.trim(), page });
  const result = response?.request === request && response?.attempt === attempt ? response : null;

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const { data } = await adminApi.getSaleProductOptions(JSON.parse(request), controller.signal);
        if (!controller.signal.aborted) setResponse({ request, attempt, data });
      } catch {
        if (!controller.signal.aborted) setResponse({ request, attempt, error: true });
      }
    }, 200);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [request, attempt]);

  function select(id) {
    onChange([...selectedIds, id]);
    setPage(1);
  }

  function remove(id) {
    onChange(selectedIds.filter((selectedId) => selectedId !== id));
    setPage(1);
  }

  const data = result?.data;
  return (
    <fieldset className="space-y-3 rounded-lg border border-gray-200 p-4">
      <legend className="px-1 text-sm font-semibold text-gray-900">
        {excluding ? 'Excluded products' : 'Included products'}
      </legend>
      <label className="block max-w-md text-sm font-medium text-gray-800">
        Search by product name
        <input
          type="search"
          value={search}
          maxLength={120}
          placeholder="e.g. Ruby Drop Earrings"
          className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2"
          onChange={(event) => { setSearch(event.target.value); setPage(1); }}
          onKeyDown={(event) => { if (event.key === 'Enter') event.preventDefault(); }}
        />
      </label>
      {data?.selected.length > 0 && (
        <ul aria-label={excluding ? 'Excluded selection' : 'Included selection'} className="flex flex-wrap gap-2">
          {data.selected.map((product) => (
            <li key={product._id}>
              <button
                type="button"
                aria-label={`Remove ${product.name}`}
                onClick={() => remove(product._id)}
                className="rounded-full border border-gray-200 bg-gray-50 px-3 py-1 text-sm text-gray-900 hover:bg-gray-100"
              >
                {product.name} <span aria-hidden="true">×</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {!result && <p role="status" className="text-sm text-gray-600">Loading products…</p>}
      {result?.error && (
        <p role="alert" className="text-sm text-red-800">
          Could not load products.{' '}
          <button type="button" onClick={() => setAttempt((value) => value + 1)} className="font-semibold underline">Try again</button>
        </p>
      )}
      {data && (data.products.length ? (
        <ul className="max-h-52 divide-y divide-gray-100 overflow-y-auto rounded-lg border border-gray-100">
          {data.products.map((product) => (
            <li key={product._id} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
              <span>{product.name}</span>
              <button
                type="button"
                aria-label={`${excluding ? 'Exclude' : 'Include'} ${product.name}`}
                className="rounded px-2 py-1 font-semibold text-blue-700 hover:bg-blue-50"
                onClick={() => select(product._id)}
              >
                {excluding ? 'Exclude' : 'Include'}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p role="status" className="text-sm text-gray-600">
          {search.trim() ? 'No products match that name.' : 'No more products to choose from.'}
        </p>
      ))}
      {data && (data.totalPages > 1 || page > 1) && (
        <nav aria-label="Product search pages" className="flex flex-wrap items-center gap-3 text-sm">
          <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className="text-blue-700 disabled:text-gray-500">Previous</button>
          <span>Page {page} of {data.totalPages || 1}</span>
          <button type="button" disabled={page >= data.totalPages} onClick={() => setPage(page + 1)} className="text-blue-700 disabled:text-gray-500">Next</button>
        </nav>
      )}
    </fieldset>
  );
}
