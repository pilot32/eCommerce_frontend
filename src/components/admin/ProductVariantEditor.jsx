const inputClass = 'w-full min-w-20 rounded border border-gray-300 px-2 py-1.5';

export default function ProductVariantEditor({ sizes, colors, rows, onChange }) {
  const colorNames = [...new Set(colors.map(({ name }) => name.trim()).filter(Boolean))];
  const combinations = (sizes.length ? [...new Set(sizes)] : ['']).flatMap((size) =>
    (colorNames.length ? colorNames : ['']).map((color) => ({ size, color })));
  const optionCount = sizes.length + colorNames.length;
  const generate = () => {
    const next = [...rows];
    for (const option of combinations) {
      if (!next.some((row) => row.size === option.size && row.color === option.color)) {
        next.push({ ...option, sku: '', stock: 0, price: '', image: '' });
      }
    }
    onChange(next);
  };
  if (!optionCount && !rows.length) return null;

  return (
    <fieldset className="space-y-3 rounded-lg border border-gray-200 p-4">
      <legend className="px-1 font-semibold">Size and color variants</legend>
      <p className="text-sm text-gray-600">Enter stock for each combination. A blank price uses the product’s price. Set retired variants to zero stock.</p>
      <button type="button" onClick={generate} disabled={!optionCount || combinations.length > 200}
        className="rounded border px-3 py-2 text-sm disabled:opacity-50">Generate variant rows</button>
      {combinations.length > 200 && <p role="alert">Use no more than 200 size and color combinations.</p>}
      {rows.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr>{['Option', 'SKU', 'Stock', 'Price (₹)', 'Image URL', 'Actions'].map((label) => <th key={label} scope="col" className="p-2 text-left">{label}</th>)}</tr></thead>
            <tbody>
              {rows.map((row, index) => {
                const label = [row.size, row.color].filter(Boolean).join(' / ');
                function update(field, value) {
                  onChange(rows.map((item, i) => i === index ? { ...item, [field]: value } : item));
                }
                return (
                  <tr key={JSON.stringify([row.size, row.color])} className="border-t">
                    <th scope="row" className="p-2 text-left">{label}</th>
                    <td className="p-2"><input aria-label={`SKU for ${label}`} className={inputClass} required maxLength={80} value={row.sku} onChange={(e) => update('sku', e.target.value)} /></td>
                    <td className="p-2"><input aria-label={`Stock for ${label}`} className={inputClass} required type="number" min="0" max="1000000" step="1" value={row.stock} onChange={(e) => update('stock', e.target.value)} /></td>
                    <td className="p-2"><input aria-label={`Price for ${label}`} className={inputClass} type="number" min="0" step="0.01" value={row.price ?? ''} onChange={(e) => update('price', e.target.value)} /></td>
                    <td className="p-2"><input aria-label={`Image URL for ${label}`} className={inputClass} type="url" value={row.image ?? ''} onChange={(e) => update('image', e.target.value)} /></td>
                    <td className="p-2">{!row.persisted && <button type="button" aria-label={`Remove variant ${label}`}
                      className="text-red-700 underline" onClick={() => onChange(rows.filter((_, i) => i !== index))}>Remove</button>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </fieldset>
  );
}
