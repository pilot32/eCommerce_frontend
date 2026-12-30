import { useCallback, useEffect, useState } from 'react';
import { adminApi } from '../services/adminApi';
import { categoryApi } from '../services/categoryApi';
import { productApi } from '../services/productApi';
import { formatCurrency } from '../utils/format';

const initial = {
  name: '', scope: 'SHOP', categoryIds: [], productIds: [], excludedProductIds: [],
  discountType: 'PERCENT', discountValue: '', allowCoupons: false, startsAt: '', endsAt: '',
};
const actions = {
  DRAFT: ['publish'], SCHEDULED: ['end'], LIVE: ['pause', 'end'], PAUSED: ['resume', 'end'],
};
const fieldClass = 'w-full rounded-lg border border-gray-300 bg-white px-3 py-2';
const buttonClass = 'rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-800 hover:bg-gray-50 disabled:opacity-50';
const primaryClass = 'rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50';
const dateLabel = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' });
const dateInput = (value) => value ? new Date(Date.parse(value) + 330 * 60_000).toISOString().slice(0, 16) : '';
const datePayload = (value) => value ? `${value}:00+05:30` : null;
const errorMessage = (error) => error.response?.data?.error || error.response?.data?.message || 'Something went wrong. Try again.';

function SaleTargets({ legend, entries, selected, onChange }) {
  return (
    <fieldset className="rounded-lg border border-gray-200 p-3">
      <legend className="px-1 text-sm font-medium text-gray-800">{legend}</legend>
      <div className="max-h-44 space-y-2 overflow-y-auto">
        {entries.length === 0 && <p className="text-sm text-gray-500">No matches.</p>}
        {entries.map(({ _id, name }) => (
          <label key={_id} className="flex items-center gap-2 text-sm text-gray-800">
            <input type="checkbox" checked={selected.includes(_id)} onChange={(e) => onChange(
              e.target.checked ? [...selected, _id] : selected.filter((id) => id !== _id)
            )} />
            {name}
          </label>
        ))}
      </div>
      <p className="mt-2 text-xs text-gray-500">{selected.length} selected</p>
    </fieldset>
  );
}

export default function Sales() {
  const [sales, setSales] = useState([]);
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [knownProducts, setKnownProducts] = useState({});
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [productPage, setProductPage] = useState(1);
  const [productPages, setProductPages] = useState(1);
  const [form, setForm] = useState(null);
  const [editing, setEditing] = useState(null);
  const [preview, setPreview] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadSales = useCallback(async () => {
    const { data } = await adminApi.getSales();
    setSales(data.sales || []);
  }, []);

  useEffect(() => {
    loadSales().catch((err) => setError(errorMessage(err))).finally(() => setLoading(false));
    const timer = setInterval(() => loadSales().catch(() => {}), 30_000);
    categoryApi.getCustomerAll()
      .then(({ data }) => setCategories(data.categories || []))
      .catch((err) => setError(errorMessage(err)));
    return () => clearInterval(timer);
  }, [loadSales]);

  const formOpen = Boolean(form);
  useEffect(() => {
    if (!formOpen) return;
    let active = true;
    productApi.getCustomerAll({ search: query, limit: 20, page: productPage }).then(({ data }) => {
      if (!active) return;
      const rows = data.products || [];
      setProducts(rows);
      setProductPages(data.totalPages || 1);
      setKnownProducts((previous) => ({ ...previous, ...Object.fromEntries(rows.map((row) => [row._id, row.name])) }));
    }).catch((err) => { if (active) setError(errorMessage(err)); });
    return () => { active = false; };
  }, [formOpen, query, productPage]);

  function openForm(sale) {
    setEditing(sale?._id || null);
    setForm(sale ? {
      ...Object.fromEntries(Object.keys(initial).map((key) => [key, sale[key] ?? initial[key]])),
      startsAt: dateInput(sale.startsAt), endsAt: dateInput(sale.endsAt),
    } : initial);
    setPreview(null);
    setError('');
    setMessage('');
  }

  function update(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
    setPreview(null);
  }

  function payload() {
    return {
      ...form,
      categoryIds: form.scope === 'CATEGORIES' ? form.categoryIds : [],
      productIds: form.scope === 'PRODUCTS' ? form.productIds : [],
      discountValue: Number(form.discountValue),
      startsAt: datePayload(form.startsAt),
      endsAt: datePayload(form.endsAt),
    };
  }

  async function run(task) {
    setBusy(true);
    setError('');
    setMessage('');
    try { await task(); }
    catch (err) { setError(errorMessage(err)); }
    finally { setBusy(false); }
  }

  async function submit(event) {
    event.preventDefault();
    const intent = event.nativeEvent.submitter?.value;
    await run(async () => {
      if (intent === 'preview') {
        const { data } = await adminApi.previewSale(payload(), editing);
        setPreview(data.rows);
        return;
      }
      const { data } = await adminApi.saveSale(payload(), editing);
      setEditing(data.sale._id);
      setMessage(editing ? 'Sale updated.' : 'Draft saved. Publish it when you’re ready.');
      await loadSales();
    });
  }

  const productEntries = (selected) => [
    ...selected.filter((id) => !products.some((product) => product._id === id))
      .map((id) => ({ _id: id, name: knownProducts[id] || `Product ${id}` })),
    ...products,
  ];

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-gray-900">Sales</h1>
        <button type="button" className={primaryClass} disabled={busy} onClick={() => openForm(null)}>Create sale</button>
      </header>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">{error}</p>}
      {message && <p role="status" className="rounded-lg bg-green-50 p-3 text-green-800">{message}</p>}

      {form && (
        <section className="space-y-4 rounded-lg border border-gray-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">{editing ? 'Edit sale' : 'New sale'}</h2>
            <button type="button" className={buttonClass} disabled={busy} onClick={() => setForm(null)}>Close editor</button>
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <label className="text-sm">Find products
              <input className={fieldClass} value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => {
                if (e.key === 'Enter') { setProductPage(1); setQuery(search.trim()); }
              }} />
            </label>
            <button type="button" className={buttonClass} onClick={() => { setProductPage(1); setQuery(search.trim()); }}>Search</button>
            {productPages > 1 && <>
              <button type="button" className={buttonClass} disabled={productPage <= 1} onClick={() => setProductPage(productPage - 1)}>Previous products</button>
              <button type="button" className={buttonClass} disabled={productPage >= productPages} onClick={() => setProductPage(productPage + 1)}>Next products</button>
            </>}
          </div>
          <form onSubmit={submit} className="space-y-4">
            <fieldset disabled={busy} className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm">Sale name
                <input className={fieldClass} required maxLength={100} value={form.name} onChange={(e) => update('name', e.target.value)} />
              </label>
              <label className="text-sm">Applies to
                <select className={fieldClass} value={form.scope} onChange={(e) => update('scope', e.target.value)}>
                  <option value="SHOP">Whole shop</option><option value="CATEGORIES">Selected categories</option><option value="PRODUCTS">Selected products</option>
                </select>
              </label>
              {form.scope === 'CATEGORIES' && <SaleTargets legend="Included categories" entries={categories} selected={form.categoryIds} onChange={(ids) => update('categoryIds', ids)} />}
              {form.scope === 'PRODUCTS' && <SaleTargets legend="Included products" entries={productEntries(form.productIds)} selected={form.productIds} onChange={(ids) => update('productIds', ids)} />}
              <SaleTargets legend="Excluded products" entries={productEntries(form.excludedProductIds)} selected={form.excludedProductIds} onChange={(ids) => update('excludedProductIds', ids)} />
              <div className="grid grid-cols-2 gap-3">
                <label className="text-sm">Discount type
                  <select className={fieldClass} value={form.discountType} onChange={(e) => update('discountType', e.target.value)}>
                    <option value="PERCENT">Percentage off</option><option value="FIXED">Rupees off</option>
                  </select>
                </label>
                <label className="text-sm">Discount amount
                  <input className={fieldClass} type="number" required min="0.01" step="0.01"
                    max={form.discountType === 'PERCENT' ? '99.99' : '10000000'} value={form.discountValue} onChange={(e) => update('discountValue', e.target.value)} />
                </label>
              </div>
              <label className="text-sm">Starts in India time (optional)
                <input className={fieldClass} type="datetime-local" value={form.startsAt} onChange={(e) => update('startsAt', e.target.value)} />
                <span className="text-gray-500">Leave blank to start when published.</span>
              </label>
              <label className="text-sm">Ends in India time (optional)
                <input className={fieldClass} type="datetime-local" value={form.endsAt} onChange={(e) => update('endsAt', e.target.value)} />
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={form.allowCoupons} onChange={(e) => update('allowCoupons', e.target.checked)} />
                Allow coupons on items discounted by this sale
              </label>
            </fieldset>
            <div className="flex flex-wrap gap-2">
              <button className={primaryClass} type="submit" value="save" disabled={busy}>{editing ? 'Save changes' : 'Save draft'}</button>
              <button className={buttonClass} type="submit" value="preview" disabled={busy}>Preview prices</button>
            </div>
          </form>
          {preview && (
            <section className="max-h-80 overflow-auto rounded-lg border border-gray-200 p-3" aria-label="Sale preview">
              <h3 className="mb-2 font-semibold">Price preview</h3>
              {preview.length === 0 ? <p>No active products match this sale.</p> : (
                <table className="w-full text-left text-sm">
                  <thead><tr><th scope="col">Product</th><th scope="col">Regular</th><th scope="col">Without this sale</th><th scope="col">With sale</th></tr></thead>
                  <tbody>{preview.map((row) => (
                    <tr key={`${row.productId}-${row.sku || ''}`} className="border-t border-gray-100">
                      <th scope="row" className="py-2 pr-3 font-medium">
                        {[row.name, row.size, row.color, row.sku].filter(Boolean).join(' · ')}
                        {row.warning && <span className="block text-xs text-amber-800">{row.warning}</span>}
                      </th>
                      <td className="pr-3">{formatCurrency(row.originalPrice)}</td>
                      <td className="pr-3">{formatCurrency(row.currentPrice)}</td>
                      <td>{formatCurrency(row.salePrice)}</td>
                    </tr>
                  ))}</tbody>
                </table>
              )}
            </section>
          )}
        </section>
      )}
      {loading ? <p>Loading sales…</p> : sales.length === 0 ? <p className="text-gray-600">No sales yet.</p> : (
        <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50"><tr>{['Sale', 'Discount', 'Schedule (IST)', 'Status', 'Actions'].map((label) => <th className="px-4 py-3" scope="col" key={label}>{label}</th>)}</tr></thead>
            <tbody>{sales.map((sale) => (
              <tr key={sale._id} className="border-t border-gray-200">
                <th scope="row" className="px-4 py-3">{sale.name}</th>
                <td className="px-4 py-3">{sale.discountType === 'PERCENT' ? `${sale.discountValue}%` : formatCurrency(sale.discountValue)} off</td>
                <td className="px-4 py-3">
                  <div>{sale.startsAt ? dateLabel.format(new Date(sale.startsAt)) : 'At publication'}</div>
                  <div>{sale.endsAt ? dateLabel.format(new Date(sale.endsAt)) : 'Until ended'}</div>
                </td>
                <td className="px-4 py-3">{sale.status.charAt(0) + sale.status.slice(1).toLowerCase()}</td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-2">
                    {actions[sale.status] && <button type="button" className={buttonClass} disabled={busy} onClick={() => openForm(sale)}>Edit</button>}
                    {(actions[sale.status] || []).map((action) => (
                      <button key={action} type="button" className={buttonClass} disabled={busy} onClick={() => run(async () => {
                        await adminApi.changeSaleState(sale._id, action);
                        if (action === 'end' && editing === sale._id) setForm(null);
                        setMessage('Sale status updated.');
                        await loadSales();
                      })}>{action.charAt(0).toUpperCase() + action.slice(1)}</button>
                    ))}
                  </div>
                </td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </div>
  );
}
