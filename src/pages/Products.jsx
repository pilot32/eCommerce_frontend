import { exportProductCsv, readProductCsv } from '../utils/productCsv';
import ProductDescription from '../components/product/ProductDescription';
import Drawer from '../components/ui/Drawer';
import ProductVariantEditor from '../components/admin/ProductVariantEditor';
import { useState, useEffect, useRef, useCallback } from 'react';
import { productApi} from '../services/productApi';
import { categoryApi } from '../services/categoryApi';
import { subcategoryApi } from '../services/subcategoryApi';
import { clearCatalogCache } from '../services/catalog';
import { useToast } from '../context/ToastContext';
import { uploadImages } from '../services/productApi';

const metadataFields = ['sku','barcode','slug','metaTitle','metaDescription','imageAlt','hsnCode','gstRate'];
const toLocalDateTime = (value) => {
  if (!value) return '';
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
const emptyForm = {
  ...Object.fromEntries(metadataFields.map((field) => [field, ''])),
  variants: [], variantsChanged: false, publishAt: '',
  inventoryVersion: '', unallocatedReturnStock: 0,

  name: '', description: '', categoryId: '', subcategoryId: '',
  price: '', discountedPrice: '', stock: '', images: [],
  style: '', material: '', colors: [], sizes: '', tags: '', careInstructions: '',
  sizeStock: null,
  sizeStockChanged: false,
  shippingDimensions: { weightKg: '', lengthCm: '', widthCm: '', heightCm: '' },
  isActive: false, featured: false, newArrival: false,
};

const toCsv = (value) => Array.isArray(value) ? value.join(', ') : value || '';

const fromCsv = (value) => (value || '')
  .split(',')
  .map((item) => item.trim())
  .filter(Boolean);

const normalizeColors = (colors) => Array.isArray(colors)
  ? colors.map((color) => ({
      name: color.name || '',
      hex: color.hex || '',
    }))
  : [];

const getId = (value) => value && typeof value === 'object' ? value._id : value;

export default function Products() {
  const [submitting, setSubmitting] = useState(false);
  const { addToast } = useToast();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [subcategories, setSubcategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterActive, setFilterActive] = useState('');
  const [filterSubcategory, setFilterSubcategory] = useState('');
  const [filterSubcategories, setFilterSubcategories] = useState([]);
  const [sort, setSort] = useState({ by: 'createdAt', order: 'desc' });
  const [selected, setSelected] = useState([]);
  const [batchBusy, setBatchBusy] = useState(false);
  const [batchReport, setBatchReport] = useState([]);
  const descriptionRef = useRef(null);
  const listRequest = useRef(0);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);
  //file uploading state and function
  const [uploading,setUploading]=useState(false);
  const fileInputRef = useRef(null);
  const subcategoryRequest = useRef(0);
  const [loadingSubcategories, setLoadingSubcategories] = useState(false);
  const [savedSubcategory, setSavedSubcategory] = useState(null);
  const editorTitle = editingId ? 'Edit product' : 'Add product';

  const fetchProducts = useCallback(async (nextPage = page, nextSearch = appliedSearch, nextCategory = filterCategory, nextActive = filterActive) => {
    const request = ++listRequest.current;
    setLoading(true);
    try {
      const params = {
        page: nextPage,
        limit: 20,
        sortBy: sort.by, sortOrder: sort.order,
        ...(filterSubcategory ? { subcategoryId: filterSubcategory } : {}),
        ...(nextSearch ? { search: nextSearch } : {}),
        ...(nextCategory ? { categoryId: nextCategory } : {}),
        ...(nextActive !== '' ? { isActive: nextActive } : {}),
      };
      const res = await productApi.getAll(params);
      const data = res.data.products || res.data || [];
      if (request !== listRequest.current) return;
      setProducts(Array.isArray(data) ? data : []);
      setPagination(res.data.pagination || null);
    } catch (err) {
      if (request !== listRequest.current) return;
      setError('Failed to fetch products');
      addToast('Failed to fetch products', 'error');
    } finally {
      if (request === listRequest.current) setLoading(false);
    }
  }, [addToast, appliedSearch, filterActive, filterCategory, filterSubcategory, page, sort]);

  const fetchCategories = async () => {
    try {
      const res = await categoryApi.getAll();
      const data = res.data.categories || res.data || [];
      setCategories(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to fetch categories:', err);
    }
  };

  const fetchSubcategories = async (categoryId) => {
    const request = ++subcategoryRequest.current;
    setSubcategories([]);
    setLoadingSubcategories(Boolean(categoryId));
    if (!categoryId) return;
    try {
      const res = await subcategoryApi.getAll({ categoryId, limit: 100 });
      const data = res.data.subcategories || res.data || [];
      if (request === subcategoryRequest.current) setSubcategories(Array.isArray(data) ? data : []);
    } catch {
      if (request === subcategoryRequest.current) setError('Could not load subcategories. Try reselecting the category.');
    } finally {
      if (request === subcategoryRequest.current) setLoadingSubcategories(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    void fetchProducts();
  }, [fetchProducts]);

  useEffect(() => {
    let current = true;
    subcategoryApi.getAll({ ...(filterCategory ? { categoryId: filterCategory } : {}), limit: 100 })
      .then(({ data }) => { if (current) setFilterSubcategories(Array.isArray(data?.subcategories ?? data) ? (data?.subcategories ?? data) : []); })
      .catch(() => { if (current) setFilterSubcategories([]); });
    return () => { current = false; };
  }, [filterCategory]);

  const toggleSort = (by) => {
    setPage(1);
    setSort((previous) => ({ by, order: previous.by === by && previous.order === 'asc' ? 'desc' : 'asc' }));
  };

  const handleBatchStatus = async (isActive) => {
    setBatchBusy(true);
    setBatchReport([]);
    try {
      const results = await Promise.allSettled(selected.map((id) => productApi.updateStatus(id, { isActive })));
      const issues = results.flatMap((result, index) => result.status === 'rejected'
        ? [`${selected[index]}: ${result.reason?.response?.data?.message || 'Update failed'}`] : []);
      setBatchReport([`Updated ${results.length - issues.length} of ${results.length} products.`, ...issues]);
      setSelected([]);
      clearCatalogCache();
      await fetchProducts();
    } finally { setBatchBusy(false); }
  };

  const handleImport = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setBatchBusy(true);
    setBatchReport([]);
    try {
      if (file.size > 1024 * 1024) throw new Error('CSV must be under 1 MB.');
      const drafts = readProductCsv(await file.text());
      const issues = [];
      for (const [index, draft] of drafts.entries()) {
        try { await productApi.create(draft); }
        catch (err) { issues.push(`Row ${index + 2}: ${err.response?.data?.error || err.response?.data?.message || 'Import failed'}`); }
      }
      setBatchReport([`Created ${drafts.length - issues.length} of ${drafts.length} drafts.`, ...issues]);
      setPage(1);
      await fetchProducts(1);
    } catch (err) { setBatchReport([err.message]); }
    finally { setBatchBusy(false); }
  };

  const handleExport = async () => {
    setBatchBusy(true);
    try {
      const rows = [];
      let totalPages = 1;
      for (let current = 1; current <= totalPages; current += 1) {
        const { data } = await productApi.getAll({
          page: current, limit: 100, sortBy: sort.by, sortOrder: sort.order,
          search: appliedSearch || undefined, categoryId: filterCategory || undefined,
          subcategoryId: filterSubcategory || undefined, isActive: filterActive || undefined,
        });
        rows.push(...(data.products || []));
        totalPages = data.pagination?.totalPages ?? 1;
      }
      exportProductCsv(rows);
    } catch { setBatchReport(['Could not export products. Try again.']); }
    finally { setBatchBusy(false); }
  };

  const formatDescription = (kind) => {
    const input = descriptionRef.current;
    if (!input) return;
    const { selectionStart, selectionEnd } = input;
    const selection = form.description.slice(selectionStart, selectionEnd);
    const replacement = kind === 'bold' ? `**${selection || 'Bold text'}**`
      : (selection || 'List item').split('\n').map((line) => '- ' + line).join('\n');
    setForm({ ...form, description: form.description.slice(0, selectionStart) + replacement + form.description.slice(selectionEnd) });
    input.focus();
  };

  const resetForm = useCallback(() => {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(false);
    setError('');
    subcategoryRequest.current += 1;
    setLoadingSubcategories(false);
    setSavedSubcategory(null);
    setSubcategories([]);
  }, []);
  const closeEditor = useCallback(() => {
    if (!submitting && !uploading) resetForm();
  }, [resetForm, submitting, uploading]);
  //hadler to manage the file upload function
const handleFileSelect = (e) => {
    const files = e.target.files;
    //console.log('Raw e.target.files:', files);
    //console.log('File count:', files.length);
    if (!files || files.length === 0) return;
    
    const fileArray = [];
    for (let i = 0; i < files.length; i++) {
      fileArray.push(files[i]);
    }
    //console.log('File array:', fileArray.map(f => ({ name: f.name, size: f.size, type: f.type })));
    uploadFiles(fileArray);
};

const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const files = e.dataTransfer.files;
    if (!files || files.length === 0) return;
    
    const fileArray = [];
    for (let i = 0; i < files.length; i++) {
      if (files[i].type.startsWith('image/')) {
        fileArray.push(files[i]);
      }
    }
    //console.log('Dropped files:', fileArray.map(f => ({ name: f.name, size: f.size, type: f.type })));
    uploadFiles(fileArray);
};

const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
};

const uploadFiles = async (files) => {
    if (uploading) return;
    if (files.length + form.images.length > 10 || files.some((file) =>
      file.size > 5 * 1024 * 1024 || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type))) {
      setError('Use JPG, PNG or WebP files up to 5 MB each. A product can have up to 10 photos.');
      return;
    }
    //console.log('uploadFiles received:', files);
    if (!Array.isArray(files) || files.length === 0) return;

    setUploading(true);

    try {
      let urls = [];

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
       // console.log('Uploading file:', file.name, file.size, file.type);
        const res = await uploadImages(file);
        const secureUrl = res.data?.result?.secure_url || res.data?.result?.url;
        if (secureUrl) {
          urls.push(secureUrl);
        }
      }

      //console.log('Extracted URLs:', urls);

      if (urls.length > 0) {
        setForm((prev) => {
          const updated = { ...prev, images: [...prev.images, ...urls] };
          //console.log('Updated form.images:', updated.images);
          return updated;
        });
        addToast(`${urls.length} image(s) uploaded!`, 'success');
      } else {
        addToast('Upload succeeded but no URLs found', 'warning');
      }
    } catch (err) {
      //console.log('UPLOAD ERROR:', err.message);
      //console.log('ERROR DATA:', err.response?.data);
      addToast('Image upload failed', 'error');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };
  const removeImage = (index) => {
    setForm((prev) => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index),
    }));
  };

  const addColor = () => {
    setForm((prev) => ({
      ...prev,
      colors: [...prev.colors, { name: '', hex: '' }],
    }));
  };

  const updateColor = (index, field, value) => {
    setForm((prev) => ({
      ...prev,
      colors: prev.colors.map((color, i) => (
        i === index ? { ...color, [field]: value } : color
      )),
    }));
  };

  const removeColor = (index) => {
    setForm((prev) => ({
      ...prev,
      colors: prev.colors.filter((_, i) => i !== index),
    }));
  };

  //handles to submit final
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    const shippingDimensionValues = Object.values(form.shippingDimensions);
    const hasShippingDimensions = shippingDimensionValues.some((value) => value !== '');

    if ((form.isActive || form.publishAt) && (!form.images[0]?.trim() || !form.colors.some((color) => color.name.trim()))) {
      const message = 'Add a primary image and at least one named color before publishing.';
      setError(message);
      addToast(message, 'error');
      setSubmitting(false);
      return;
    }

    if (hasShippingDimensions && shippingDimensionValues.some((value) => value === '')) {
      const message = 'Enter weight, length, width, and height together for shipping calculations.';
      setError(message);
      addToast(message, 'error');
      setSubmitting(false);
      return;
    }

    const hasStock = form.stock !== '' && form.stock !== null && form.stock !== undefined;
    const hasDiscountedPrice = form.discountedPrice !== '' && form.discountedPrice !== null && form.discountedPrice !== undefined;
    const hasVariants = form.variants.length > 0;
    const updateVariants = hasVariants && form.variantsChanged;
    const payload = {
      ...form,
      slug: form.slug.trim() || undefined,
      gstRate: form.gstRate === '' ? null : Number(form.gstRate),
      publishAt: form.publishAt ? new Date(form.publishAt).toISOString() : null,
      variantsChanged: undefined,
      inventoryVersion: updateVariants && form.inventoryVersion ? form.inventoryVersion : undefined,
      unallocatedReturnStock: undefined,
      variants: updateVariants ? form.variants.map((row) => ({
        size: row.size, color: row.color, sku: row.sku, image: row.image,
        stock: Number(row.stock), price: row.price === '' || row.price == null ? null : Number(row.price),
      })) : undefined,
      name: form.name.trim(),
      description: form.description.trim(),
      price: Number(form.price),
      stock: !hasVariants && !form.sizeStock && hasStock ? Number(form.stock) : undefined,
      sizeStock: !hasVariants && form.sizeStock && form.sizeStockChanged
        ? fromCsv(form.sizes).map((size) => ({ size, quantity: Number(form.sizeStock[size] ?? 0) }))
        : undefined,
      sizeStockChanged: undefined,
      discountedPrice: hasDiscountedPrice
        ? Number(form.discountedPrice)
        : (editingId ? null : undefined),
      images: form.images,
      categoryId: form.categoryId || undefined,
      subcategoryId: form.subcategoryId || undefined,
      style: form.style.trim(),
      material: form.material.trim(),
      colors: hasVariants && !updateVariants ? undefined : form.colors
        .map((color) => ({
          name: color.name.trim(),
          hex: color.hex.trim(),
        }))
        .filter((color) => color.name),
      sizes: (hasVariants && !updateVariants) || (!hasVariants && form.sizeStock && !form.sizeStockChanged) ? undefined : fromCsv(form.sizes),
      tags: fromCsv(form.tags),
      careInstructions: form.careInstructions.trim(),
      shippingDimensions: hasShippingDimensions
        ? {
            weightKg: Number(form.shippingDimensions.weightKg),
            lengthCm: Number(form.shippingDimensions.lengthCm),
            widthCm: Number(form.shippingDimensions.widthCm),
            heightCm: Number(form.shippingDimensions.heightCm),
          }
        : undefined,
    };
    try {
      if (editingId) {
        await productApi.update(editingId, payload);
        addToast('Product updated successfully!', 'success');
      } else {
        await productApi.create(payload);
        addToast('Product created successfully!', 'success');
      }
      clearCatalogCache();
      resetForm();
      fetchProducts();
    } catch (err) {
      const msg = err.response?.data?.message || 'Operation failed';
      setError(msg);
      addToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (product) => {
    setSavedSubcategory(product.subcategoryId);
    setForm({
      ...Object.fromEntries(metadataFields.map((field) => [field, product[field] ?? ''])),
      variants: (product.variants || []).map((row) => ({ ...row, persisted: true })), variantsChanged: false,
      inventoryVersion: product.updatedAt || '',
      unallocatedReturnStock: product.unallocatedReturnStock ?? 0,
      publishAt: toLocalDateTime(product.publishAt),
      name: product.name || '', description: product.description || '',
      categoryId: getId(product.categoryId) || '', subcategoryId: getId(product.subcategoryId) || '',
      price: product.price ?? '', discountedPrice: product.discountedPrice ?? '',
      stock: product.stock ?? '',

      images: Array.isArray(product.images)
        ? [...product.images]
        : typeof product.images === 'string'
          ? product.images.split(',').map(u => u.trim()).filter(Boolean)
          : [],
      style: product.style || '',
      material: product.material || '',
      colors: normalizeColors(product.colors),
      sizes: toCsv(product.sizes),
      sizeStock: Array.isArray(product.sizeStock)
        ? Object.fromEntries(product.sizeStock.map(({ size, quantity }) => [size, quantity]))
        : null,
      sizeStockChanged: false,
      tags: toCsv(product.tags),
      careInstructions: product.careInstructions || '',
      shippingDimensions: {
        weightKg: product.shippingDimensions?.weightKg ?? '',
        lengthCm: product.shippingDimensions?.lengthCm ?? '',
        widthCm: product.shippingDimensions?.widthCm ?? '',
        heightCm: product.shippingDimensions?.heightCm ?? '',
      },
      isActive: product.isActive ?? true, featured: product.featured || false, newArrival: Boolean(product.newArrival),
    });
    setEditingId(product._id);
    setShowForm(true);
    if (getId(product.categoryId)) fetchSubcategories(getId(product.categoryId));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this product?')) return;
    try {
      await productApi.delete(id);
      clearCatalogCache();
      addToast('Product deleted successfully!', 'success');
      fetchProducts();
    } catch (err) {
      const msg = err.response?.data?.message || 'Delete failed';
      setError(msg);
      addToast(msg, 'error');
    }
  };

  const handleToggleStatus = async (product) => {
    try {
      await productApi.updateStatus(product._id, { isActive: !product.isActive });
      clearCatalogCache();
      addToast(`Product marked as ${product.isActive ? 'inactive' : 'active'}`, 'success');
      fetchProducts();
    } catch (err) {
      const msg = err.response?.data?.message || 'Status update failed';
      setError(msg);
      addToast(msg, 'error');
    }
  };

  const handleToggleFeatured = async (product) => {
    try {
      await productApi.updateFeatured(product._id, { featured: !product.featured });
      clearCatalogCache();
      addToast(`Product ${product.featured ? 'removed from featured' : 'marked as featured'}`, 'success');
      fetchProducts();
    } catch (err) {
      const msg = err.response?.data?.message || 'Featured update failed';
      addToast(msg, 'error');
    }
  };

  const getCategoryName = (catId) => {
    const id = getId(catId);
    const cat = categories.find((c) => c._id === id);
    return cat ? cat.name : '-';
  };



return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Products</h1>
        <button
          onClick={() => { resetForm(); setShowForm(true); }}
          disabled={showForm}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
        >
          Add Product
        </button>
      </div>

      {error && <div className="bg-red-50 text-red-600 p-3 rounded mb-4 text-sm">{error}</div>}

      <Drawer open={showForm} onClose={closeEditor} title={editorTitle} panelClassName="w-full! max-w-4xl! bg-white">
        <div className="p-6">
          {error && <p role="alert" className="mb-4 rounded bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Product Name *</label>
                <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Category *</label>
                <select value={form.categoryId} onChange={(e) => { setSavedSubcategory(null); setForm({ ...form, categoryId: e.target.value, subcategoryId: '' }); fetchSubcategories(e.target.value); }} required className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500">
                  <option value="">Select Category</option>
                  {categories.map((cat) => <option key={cat._id} value={cat._id}>{cat.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Subcategory *</label>
                <select value={form.subcategoryId} disabled={loadingSubcategories || !form.categoryId} onChange={(e) => setForm({ ...form, subcategoryId: e.target.value })} required className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500">
                  <option value="">{loadingSubcategories ? 'Loading subcategories…' : 'Select Subcategory'}</option>
                  {savedSubcategory?._id && !subcategories.some((item) => item._id === savedSubcategory._id) && (
                    <option value={savedSubcategory._id}>{savedSubcategory.name}</option>
                  )}
                  {subcategories.map((sub) => <option key={sub._id} value={sub._id}>{sub.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Price *</label>
                <input type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required min="0.01" step="0.01" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Discounted Price</label>
                <input type="number" value={form.discountedPrice} onChange={(e) => setForm({ ...form, discountedPrice: e.target.value })} min="0" step="0.01" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Stock</label>
                <input type="number" value={form.variants.length ? form.variants.reduce((sum, row) => sum + Number(row.stock), 0) : form.sizeStock ? fromCsv(form.sizes).reduce((sum, size) => sum + Number(form.sizeStock[size] ?? 0), 0) : form.stock} readOnly={Boolean(form.sizeStock || form.variants.length)} required={!form.sizeStock && !form.variants.length && Boolean(form.isActive || form.publishAt)} onChange={(e) => setForm({ ...form, stock: e.target.value })} min="0" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Description *</label>
                <div className="mb-2 flex gap-2">
                  <button type="button" onClick={() => formatDescription('bold')} className="rounded border px-2 py-1 text-sm font-bold">Bold</button>
                  <button type="button" onClick={() => formatDescription('list')} className="rounded border px-2 py-1 text-sm">Bullets</button>
                </div>
                <textarea aria-label="Description" ref={descriptionRef} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required minLength={10} maxLength={2000} rows="3" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
                {form.description && <ProductDescription text={form.description} className="mt-2 space-y-2 rounded border p-3 text-sm text-gray-700" />}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Style / Type</label>
                <input type="text" value={form.style} onChange={(e) => setForm({ ...form, style: e.target.value })} placeholder="Kurti, Top, Earrings" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Material / Fabric</label>
                <input type="text" value={form.material} onChange={(e) => setForm({ ...form, material: e.target.value })} placeholder="Cotton, Silk, Alloy" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Sizes</label>
                <input type="text" value={form.sizes} onChange={(e) => setForm({ ...form, sizes: e.target.value, sizeStockChanged: Boolean(form.sizeStock), variantsChanged: Boolean(form.variants.length) })} placeholder="S, M, L, XL" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
                {fromCsv(form.sizes).length > 0 && !form.variants.length && (
                  <fieldset className="mt-3 space-y-2">
                    <legend className="text-sm font-medium text-gray-700">Stock by size</legend>
                    {form.sizeStock ? fromCsv(form.sizes).map((size) => (
                      <label key={size} className="flex items-center gap-2 text-sm">
                        <span className="min-w-16">{size}</span>
                        <input type="number" min="0" max="1000000" step="1" required
                          value={form.sizeStock[size] ?? ''}
                          className="w-28 rounded border border-gray-300 px-2 py-1"
                          onChange={(e) => setForm({ ...form, sizeStockChanged: true, sizeStock: { ...form.sizeStock, [size]: e.target.value } })} />
                      </label>
                    )) : (
                      <button type="button" className="text-sm text-blue-700 underline" onClick={() => setForm({ ...form, sizeStock: {}, sizeStockChanged: true })}>
                        Allocate existing stock by size
                      </button>
                    )}
                  </fieldset>
                )}
                <p className="text-xs text-gray-400 mt-1">Use comma separated values.</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tags</label>
                <input type="text" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} placeholder="festive, casual, summer" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
                <p className="text-xs text-gray-400 mt-1">Use comma separated values.</p>
              </div>
              <div className="md:col-span-2">
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-sm font-medium text-gray-700">Colors</label>
                  <button type="button" onClick={addColor} className="text-sm font-medium text-blue-600 hover:text-blue-800">Add Color</button>
                </div>
                {form.colors.length === 0 ? (
                  <p className="text-sm text-gray-400 border border-dashed border-gray-300 rounded-lg p-3">No colors added yet.</p>
                ) : (
                  <div className="space-y-3">
                    {form.colors.map((color, index) => (
                      <div key={index} className="grid grid-cols-1 md:grid-cols-[1fr_130px_auto_auto] gap-3 items-center">
                        <input type="text" value={color.name} onChange={(e) => updateColor(index, 'name', e.target.value)} placeholder="Color name, e.g. Red" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
                        <input type="text" aria-label="Color hex code" value={color.hex} onChange={(e) => updateColor(index, 'hex', e.target.value)} placeholder="#B11226" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
                        <input type="color" aria-label={`Pick color ${color.name || index + 1}`} value={/^#[0-9a-f]{6}$/i.test(color.hex) ? color.hex : '#b11226'} onChange={(e) => updateColor(index, 'hex', e.target.value)} className="h-10 w-12 cursor-pointer" />
                        <button type="button" onClick={() => removeColor(index)} className="text-sm font-medium text-red-600 hover:text-red-800">Remove</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Care Instructions</label>
                <textarea value={form.careInstructions} onChange={(e) => setForm({ ...form, careInstructions: e.target.value })} rows="2" placeholder="Hand wash separately, dry in shade..." className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>

              <div className="md:col-span-2 rounded-lg border border-gray-200 p-4">
                <div className="mb-3">
                  <label className="block text-sm font-medium text-gray-700">Shipping Package Details</label>
                  <p className="mt-1 text-xs text-gray-400">Enter the packed product weight and dimensions. These are used to calculate delivery charges.</p>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                  {[
                    ['weightKg', 'Weight (kg)', '0.25', '0.01'],
                    ['lengthCm', 'Length (cm)', '20', '0.1'],
                    ['widthCm', 'Width (cm)', '15', '0.1'],
                    ['heightCm', 'Height (cm)', '5', '0.1'],
                  ].map(([field, label, placeholder, step]) => (
                    <div key={field}>
                      <label className="block text-xs font-medium text-gray-600 mb-1">{label}</label>
                      <input
                        type="number"
                        min={step}
                        step={step}
                        value={form.shippingDimensions[field]}
                        onChange={(e) => setForm({
                          ...form,
                          shippingDimensions: { ...form.shippingDimensions, [field]: e.target.value },
                        })}
                        placeholder={placeholder}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* IMAGE UPLOAD SECTION */}
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Product Images</label>

                {/* Drop zone */}
                <div
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center cursor-pointer hover:border-blue-400 transition-colors"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                  {uploading ? (
                    <p className="text-blue-500 text-sm">Uploading...</p>
                  ) : (
                    <>
                      <p className="text-gray-500 text-sm">Click or drag images here to upload</p>
                      <p className="text-xs text-gray-600">Primary image required to publish. Use 4:5 photos, ideally 1200 × 1500 px. Up to 10 JPG, PNG or WebP files, 5 MB each.</p>
                      <p className="text-gray-400 text-xs mt-1">PNG, JPG, WEBP up to 5MB</p>
                    </>
                  )}
                </div>

                {/* Image Previews */}
                {form.images.length > 0 && (
                  <div className="flex flex-wrap gap-3 mt-3">
                    {form.images.map((url, index) => (
                      <div key={index} className="relative group">
                        <img src={url} alt={`Product ${index + 1}`} className="w-24 h-24 object-cover rounded-lg border" />
                        <button
                          type="button"
                          onClick={() => removeImage(index)}
                          aria-label={`Remove image ${index + 1}`}
                          className="absolute -top-2 -right-2 bg-red-500 text-white w-5 h-5 rounded-full text-xs flex items-center justify-center opacity-90 group-hover:opacity-100 transition-opacity"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex gap-6">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked, publishAt: '' })} className="w-4 h-4 text-blue-600 rounded" />
                  <span className="text-sm font-medium text-gray-700">Publish now</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked })} className="w-4 h-4 text-blue-600 rounded" />
                  <span className="text-sm font-medium text-gray-700">Featured</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={form.newArrival} onChange={(e) => setForm({ ...form, newArrival: e.target.checked })} className="w-4 h-4 text-blue-600 rounded" />
                  <span className="text-sm font-medium text-gray-700">New Arrival</span>
                </label>
              </div>
            </div>
            <ProductVariantEditor sizes={fromCsv(form.sizes)} colors={form.colors} rows={form.variants}
              onChange={(variants) => setForm({ ...form, variants, variantsChanged: true })} />
            {form.unallocatedReturnStock > 0 && <p className="text-sm text-amber-800">{form.unallocatedReturnStock} returned units could not be matched to a variant and are excluded from sellable stock.</p>}
            <fieldset className="grid gap-3 rounded-lg border p-4 sm:grid-cols-2">
              <legend className="px-1 font-semibold">Identifiers, SEO and tax metadata</legend>
              {[
                ['sku', 'Product SKU', 80], ['barcode', 'Barcode', 80], ['slug', 'URL slug', 120],
                ['metaTitle', 'Meta title', 70], ['metaDescription', 'Meta description', 160],
                ['imageAlt', 'Primary image alt text', 160], ['hsnCode', 'HSN code', 8], ['gstRate', 'GST rate (%)', 0],
              ].map(([field, label, max]) => (
                <label key={field} className="space-y-1 text-sm">
                  <span className="block">{label}</span>
                  <input className="w-full rounded border border-gray-300 px-3 py-2"
                    type={field === 'gstRate' ? 'number' : 'text'} maxLength={max || undefined}
                    min="0" max="100" step="0.01" value={form[field]}
                    onChange={(e) => setForm({ ...form, [field]: e.target.value })} />
                </label>
              ))}
              <p className="sm:col-span-2 text-xs text-gray-600">GST and HSN are stored as catalogue metadata.</p>
            </fieldset>
            <label className="block text-sm">
              <span className="block">Schedule publication (local time)</span>
              <input type="datetime-local" className="rounded border px-3 py-2" value={form.publishAt}
                onChange={(e) => setForm({ ...form, publishAt: e.target.value, isActive: false })} />
            </label>
            <div className="flex gap-3">
              <button type="submit" disabled={submitting || uploading || loadingSubcategories} className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed transition-colors">
                {submitting ? 'Saving...' : form.isActive ? 'Save and publish' : form.publishAt ? 'Save scheduled product' : 'Save draft'}
              </button>
              <button type="button" onClick={resetForm} disabled={submitting} className="bg-gray-200 text-gray-700 px-6 py-2 rounded-lg hover:bg-gray-300 disabled:cursor-not-allowed transition-colors">
                Cancel
              </button>
            </div>
          </form>
        </div>
      </Drawer>

      {/* Filters */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const trimmed = search.trim();
          if (trimmed === appliedSearch && page === 1) {
            fetchProducts(1, trimmed, filterCategory, filterActive);
            return;
          }
          setPage(1);
          setAppliedSearch(trimmed);
        }}
        className="mb-6 grid grid-cols-1 gap-3 rounded-lg bg-white p-4 shadow md:grid-cols-4"
      >
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search products" placeholder="Search name, SKU, barcode or material"
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <select
          value={filterCategory}
          onChange={(e) => { setPage(1); setFilterCategory(e.target.value); setFilterSubcategory(''); setSelected([]); }}
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">All Categories</option>
          {categories.map((cat) => (
            <option key={cat._id} value={cat._id}>{cat.name}</option>
          ))}
        </select>
        <select aria-label="Filter by subcategory" value={filterSubcategory} onChange={(e) => { setFilterSubcategory(e.target.value); setPage(1); setSelected([]); }} className="rounded-lg border px-3 py-2 text-sm">
          <option value="">All Subcategories</option>
          {filterSubcategories.map((sub) => <option key={sub._id} value={sub._id}>{sub.name}</option>)}
        </select>
        <select
          value={filterActive}
          onChange={(e) => { setPage(1); setFilterActive(e.target.value); }}
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">All Statuses</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
        <div className="flex gap-2">
          <button type="submit" className="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700">
            Search
          </button>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setAppliedSearch('');
              setFilterCategory('');
              setFilterSubcategory('');
              setSelected([]);
              setFilterActive('');
              setPage(1);
            }}
            className="rounded-lg bg-gray-200 px-4 py-2 text-sm text-gray-700 hover:bg-gray-300"
          >
            Reset
          </button>
        </div>
      </form>

      <div className="mb-4 flex flex-wrap items-center gap-3 text-sm">
        <p role="status" className="mr-auto">{loading ? 'Loading products…' : `${pagination?.totalItems ?? products.length} products`}</p>
        {selected.length > 0 && <>
          <button type="button" disabled={batchBusy} onClick={() => handleBatchStatus(true)} className="rounded border px-3 py-2">Publish selected ({selected.length})</button>
          <button type="button" disabled={batchBusy} onClick={() => handleBatchStatus(false)} className="rounded border px-3 py-2">Move selected to draft</button>
        </>}
        <label className="cursor-pointer rounded border px-3 py-2 focus-within:ring">
          Import CSV as drafts
          <input type="file" accept=".csv,text/csv" onChange={handleImport} disabled={batchBusy} className="sr-only" />
        </label>
        <button type="button" disabled={batchBusy} onClick={handleExport} className="rounded border px-3 py-2">Export results</button>
      </div>
      {batchReport.length > 0 && <ul role="status" className="mb-4 space-y-1 rounded border bg-white p-3 text-sm">{batchReport.map((line) => <li key={line}>{line}</li>)}</ul>}

      {/* Products Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="p-3"><input type="checkbox" aria-label="Select all products on this page" checked={products.length > 0 && products.every(({ _id }) => selected.includes(_id))}
                  onChange={(e) => setSelected(e.target.checked ? [...new Set([...selected, ...products.map(({ _id }) => _id)])] : selected.filter((id) => !products.some(({ _id }) => _id === id)))} /></th>
                {['name', 'sku'].map((key) => <th key={key} scope="col" aria-sort={sort.by === key ? (sort.order === 'asc' ? 'ascending' : 'descending') : 'none'} className="px-6 py-3 text-left text-xs uppercase text-gray-500"><button type="button" onClick={() => toggleSort(key)}>{key === 'name' ? 'Product' : 'SKU'}</button></th>)}
                <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Category</th>
                <th scope="col" className="px-6 py-3 text-left text-xs uppercase text-gray-500">Subcategory</th>
                {['price', 'stock'].map((key) => <th key={key} scope="col" aria-sort={sort.by === key ? (sort.order === 'asc' ? 'ascending' : 'descending') : 'none'} className="px-6 py-3 text-left text-xs uppercase text-gray-500"><button type="button" onClick={() => toggleSort(key)}>{key}</button></th>)}
                <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Status</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Featured</th>
                <th className="text-right px-6 py-3 text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {products.length === 0 ? (
                <tr><td colSpan="10" className="text-center py-8 text-gray-500">No products found</td></tr>
              ) : (
                products.map((product) => (
                  <tr
                    key={product._id}
                    onClick={() => handleEdit(product)}
                    className="hover:bg-gray-50 cursor-pointer"
                  >
                    <td className="p-3" onClick={(e) => e.stopPropagation()}><input type="checkbox" aria-label={`Select ${product.name}`} checked={selected.includes(product._id)} onChange={(e) => setSelected(e.target.checked ? [...selected, product._id] : selected.filter((id) => id !== product._id))} /></td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        {product.images?.[0] ? (
                          <img src={product.images[0]} alt={product.name} className="w-10 h-10 object-cover rounded" />
                        ) : (
                          <div className="w-10 h-10 bg-gray-200 rounded flex items-center justify-center text-gray-400 text-xs">No img</div>
                        )}
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="text-sm font-medium text-gray-900">{product.name}</p>
                            {product.newArrival && (
                              <span className="rounded bg-teal-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-teal-700">
                                New
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-gray-500 truncate max-w-48">{product.style || product.description}</p>
                          {product.colors?.length > 0 && (
                            <p className="text-xs text-gray-400 truncate max-w-48">Colors: {product.colors.map((color) => color.name).join(', ')}</p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">{product.sku || '—'}</td>
                    <td className="px-6 py-4 text-sm text-gray-500">{getCategoryName(product.categoryId)}</td>
                    <td className="px-6 py-4 text-sm text-gray-500">{product.subcategoryId?.name || '—'}</td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {product.discountedPrice != null && product.discountedPrice > 0 && product.discountedPrice < product.price ? (
                        <>
                          <span className="font-semibold">₹{product.discountedPrice}</span>
                          <del className="ml-2 text-xs text-gray-600">₹{product.price}</del>
                        </>
                      ) : (
                        <span className="font-medium">₹{product.price}</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">{product.stock ?? '-'}</td>
                    <td className="px-6 py-4">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleStatus(product);
                        }}
                        className={`px-3 py-1 rounded-full text-xs font-medium ${product.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}
                      >
                        {product.isActive ? 'Active' : product.publishAt ? 'Scheduled' : 'Draft'}
                      </button>
                    </td>
                    <td className="px-6 py-4">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleFeatured(product);
                        }}
                        className={`px-2.5 py-1 rounded text-xs font-medium ${
                          product.featured
                            ? 'bg-yellow-100 text-yellow-700 hover:bg-yellow-200'
                            : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                        }`}
                      >
                        {product.featured ? 'Featured' : 'Standard'}
                      </button>
                    </td>
                    <td className="px-6 py-4 text-right space-x-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleEdit(product);
                        }}
                        className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                      >
                        Edit
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(product._id);
                        }}
                        className="text-red-600 hover:text-red-800 text-sm font-medium"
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

      {pagination && pagination.totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm text-gray-600">
          <span>
            Page {pagination.currentPage} of {pagination.totalPages} ({pagination.totalItems} products)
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



