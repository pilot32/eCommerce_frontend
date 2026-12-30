import Papa from 'papaparse';

const fields = ['name', 'slug', 'sku', 'barcode', 'description', 'categoryId', 'subcategoryId', 'price',
  'discountedPrice', 'stock', 'style', 'material', 'sizes', 'colors', 'tags', 'careInstructions',
  'images', 'sizeStock', 'variants', 'shippingDimensions', 'metaTitle', 'metaDescription', 'imageAlt', 'hsnCode', 'gstRate'];
const structured = new Set(['sizes', 'colors', 'tags', 'images', 'sizeStock', 'variants', 'shippingDimensions']);
const numeric = new Set(['price', 'discountedPrice', 'stock', 'gstRate']);

export function exportProductCsv(products) {
  const data = products.map((product) => Object.fromEntries(fields.map((field) => {
    const value = product[field];
    if (structured.has(field)) return [field, value == null ? '' : JSON.stringify(value)];
    return [field, value?._id ?? value ?? ''];
  })));
  const blob = new Blob([Papa.unparse(data, { columns: fields, escapeFormulae: true })], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const download = document.createElement('a');
  download.href = url;
  download.download = 'wornora-products.csv';
  download.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function readProductCsv(text) {
  const result = Papa.parse(text, { header: true, skipEmptyLines: 'greedy', transformHeader: (header) => header.trim() });
  if (result.errors.length) throw new Error(`CSV format error: ${result.errors[0].message}`);
  if (!result.data.length || result.data.length > 100) throw new Error('Import 1–100 products per file.');
  return result.data.map((row, index) => {
    try {
      for (const field of ['name', 'description', 'categoryId', 'subcategoryId', 'price']) {
        if (!row[field]?.trim()) throw new Error(`${field} is required`);
      }
      const draft = { isActive: false };
      for (const field of fields) {
        const value = row[field]?.trim();
        if (!value) continue;
        if (numeric.has(field) && !Number.isFinite(Number(value))) throw new Error(`${field} must be a number`);
        draft[field] = structured.has(field) ? JSON.parse(value) : numeric.has(field) ? Number(value) : value;
      }
      if (draft.variants?.length) delete draft.sizeStock;
      return draft;
    } catch (error) {
      throw new Error(`Row ${index + 2}: ${error.message}`, { cause: error });
    }
  });
}
