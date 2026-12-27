import { useState, useEffect } from 'react';
import { subcategoryApi } from '../services/subcategoryApi';
import { categoryApi } from '../services/categoryApi';
import { uploadImages } from '../services/productApi';
import { clearCategoriesCache } from '../services/catalog';
import { useToast } from '../context/ToastContext';
import ContentImageInput from '../components/admin/ContentImageInput';

const getId = (value) => (value && typeof value === 'object' ? value._id : value);

export default function Subcategories() {
  const { addToast } = useToast();
  const [subcategories, setSubcategories] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [filterCategory, setFilterCategory] = useState('');
  const [search, setSearch] = useState('');
  const [form, setForm] = useState({ name: '', categoryId: '', image: '', isActive: true });
  const [imageFile, setImageFile] = useState(null);

  const fetchSubcategories = async () => {
    setLoading(true);
    try {
      const params = filterCategory ? { categoryId: filterCategory } : {};
      const res = await subcategoryApi.getAll(params);
      const data = res.data.subcategories || res.data || [];
      setSubcategories(Array.isArray(data) ? data : []);
    } catch (err) {
      setError('Failed to fetch subcategories');
      addToast('Failed to fetch subcategories', 'error');
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await categoryApi.getAll();
      const data = res.data.categories || res.data || [];
      setCategories(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to fetch categories:', err);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    fetchSubcategories();
  }, [filterCategory]);

  const resetForm = () => {
    setForm({ name: '', categoryId: '', image: '', isActive: true });
    setImageFile(null);
    setEditingId(null);
    setShowForm(false);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      let imageUrl = form.image.trim();
      if (imageFile) {
        const uploadRes = await uploadImages(imageFile);
        const uploadedUrl = uploadRes.data?.result?.secure_url;
        if (!uploadedUrl) throw new Error('Image upload failed. Please try again.');
        imageUrl = uploadedUrl;
      }
      const payload = {
        name: form.name.trim(),
        categoryId: getId(form.categoryId) || '',
        image: imageUrl,
        isActive: form.isActive,
      };
      if (editingId) {
        await subcategoryApi.update(editingId, payload);
        addToast('Subcategory updated successfully!', 'success');
      } else {
        await subcategoryApi.create(payload);
        addToast('Subcategory created successfully!', 'success');
      }
      resetForm();
      clearCategoriesCache();
      fetchSubcategories();
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Operation failed';
      setError(msg);
      addToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (sub) => {
    setForm({
      name: sub.name || '',
      categoryId: getId(sub.categoryId) || '',
      image: sub.image || '',
      isActive: sub.isActive ?? true,
    });
    setImageFile(null);
    setEditingId(sub._id);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this subcategory?')) return;
    try {
      await subcategoryApi.delete(id);
      clearCategoriesCache();
      addToast('Subcategory deleted successfully!', 'success');
      fetchSubcategories();
    } catch (err) {
      const msg = err.response?.data?.message || 'Delete failed';
      setError(msg);
      addToast(msg, 'error');
    }
  };

  const handleToggleStatus = async (sub) => {
    try {
      await subcategoryApi.updateStatus(sub._id, { isActive: !sub.isActive });
      clearCategoriesCache();
      addToast(`Subcategory marked as ${sub.isActive ? 'inactive' : 'active'}`, 'success');
      fetchSubcategories();
    } catch (err) {
      const msg = err.response?.data?.message || 'Status update failed';
      setError(msg);
      addToast(msg, 'error');
    }
  };

  const getCategoryName = (catId) => {
    const id = getId(catId);
    const cat = categories.find((c) => c._id === id);
    return cat ? cat.name : '-';
  };

  const filteredSubcategories = subcategories.filter((sub) => {
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return `${sub.name || ''} ${getCategoryName(sub.categoryId)}`.toLowerCase().includes(q);
  });

  if (loading) {
    return <p className="text-gray-500">Loading subcategories...</p>;
  }

  return (
    <div>
      <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Subcategories</h1>
        <button
          onClick={() => { resetForm(); setShowForm(true); }}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
        >
          Add Subcategory
        </button>
      </div>

      {/* Category & Search Filter */}
      <div className="mb-4 flex flex-wrap gap-3">
        <select
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">All Categories</option>
          {categories.map((cat) => (
            <option key={cat._id} value={cat._id}>{cat.name}</option>
          ))}
        </select>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search subcategories..."
          className="px-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {error && (
        <div className="bg-red-50 text-red-600 p-3 rounded mb-4 text-sm">{error}</div>
      )}

      {showForm && (
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h2 className="text-lg font-semibold mb-4">
            {editingId ? 'Edit Subcategory' : 'Add New Subcategory'}
          </h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Subcategory Name *</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Category *</label>
                <select
                  value={form.categoryId}
                  onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select Category</option>
                  {categories.map((cat) => (
                    <option key={cat._id} value={cat._id}>{cat.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Image URL (optional if uploading)</label>
                <input
                  type="url"
                  value={form.image}
                  onChange={(e) => setForm({ ...form, image: e.target.value })}
                  placeholder="https://..."
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="flex items-end">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                    className="w-4 h-4 text-blue-600 rounded"
                  />
                  <span className="text-sm font-medium text-gray-700">Active</span>
                </label>
              </div>
              <div className="md:col-span-2">
                <ContentImageInput
                  image={form.image}
                  file={imageFile}
                  onChange={setImageFile}
                  disabled={submitting}
                  category
                />
              </div>
            </div>
            <div className="flex gap-3">
              <button
                type="submit"
                disabled={submitting}
                className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed transition-colors"
              >
                {submitting ? 'Saving...' : editingId ? 'Update' : 'Create'}
              </button>
              <button
                type="button"
                onClick={resetForm}
                disabled={submitting}
                className="bg-gray-200 text-gray-700 px-6 py-2 rounded-lg hover:bg-gray-300 disabled:cursor-not-allowed transition-colors"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="min-w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Name</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Category</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Status</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Image</th>
              <th className="text-right px-6 py-3 text-xs font-medium text-gray-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {filteredSubcategories.length === 0 ? (
              <tr>
                <td colSpan="5" className="text-center py-8 text-gray-500">
                  No subcategories found
                </td>
              </tr>
            ) : (
              filteredSubcategories.map((sub) => (
                <tr key={sub._id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">{sub.name}</td>
                  <td className="px-6 py-4 text-sm text-gray-500">{getCategoryName(sub.categoryId)}</td>
                  <td className="px-6 py-4">
                    <button
                      onClick={() => handleToggleStatus(sub)}
                      className={`px-3 py-1 rounded-full text-xs font-medium ${
                        sub.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                      }`}
                    >
                      {sub.isActive ? 'Active' : 'Inactive'}
                    </button>
                  </td>
                  <td className="px-6 py-4">
                    {sub.image ? (
                      <img src={sub.image} alt={sub.name} className="w-12 h-12 object-cover rounded" />
                    ) : (
                      <span className="text-gray-400 text-sm">No image</span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-right space-x-2">
                    <button onClick={() => handleEdit(sub)} className="text-blue-600 hover:text-blue-800 text-sm font-medium">Edit</button>
                    <button onClick={() => handleDelete(sub._id)} className="text-red-600 hover:text-red-800 text-sm font-medium">Delete</button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}