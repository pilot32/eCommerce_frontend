import { useCallback, useEffect, useState } from 'react';
import ContentImageInput from '../components/admin/ContentImageInput';
import FieldHelp from '../components/admin/FieldHelp';
import { useToast } from '../context/ToastContext';
import { authSlidesApi } from '../services/homeContentApi';
import { uploadImages } from '../services/productApi';

const EMPTY_FORM = {
  eyebrow: '',
  title: '',
  subtitle: '',
  cta: { label: '', to: '' },
  image: '',
  isActive: true,
  order: 0,
};

const inputClass =
  'w-full rounded-input border border-sand bg-cream px-4 py-2 text-sm text-ink focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/30';
const labelClass = 'mb-1 block text-sm font-medium text-ink';

export default function AuthSlides() {
  const { addToast } = useToast();
  const [slides, setSlides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [imageFile, setImageFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const fetchSlides = useCallback(async () => {
    try {
      const response = await authSlidesApi.getAll(false);
      const data = response.data?.data || response.data || [];
      setSlides(Array.isArray(data) ? data : []);
    } catch (fetchError) {
      addToast(fetchError.response?.data?.message || 'Failed to load login page banners', 'error');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    fetchSlides();
  }, [fetchSlides]);

  const setField = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const setCtaField = (key, value) => setForm((current) => ({
    ...current,
    cta: { ...current.cta, [key]: value },
  }));

  const resetForm = () => {
    setForm({ ...EMPTY_FORM, cta: { ...EMPTY_FORM.cta } });
    setImageFile(null);
    setEditingId(null);
    setShowForm(false);
    setError('');
  };

  const handleEdit = (slide) => {
    setForm({
      eyebrow: slide.eyebrow || '',
      title: slide.title || '',
      subtitle: slide.subtitle || '',
      cta: { label: slide.cta?.label || '', to: slide.cta?.to || '' },
      image: slide.image || '',
      isActive: slide.isActive ?? true,
      order: slide.order ?? 0,
    });
    setImageFile(null);
    setEditingId(slide._id);
    setShowForm(true);
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (!form.image && !imageFile) {
      setError('Choose an image before saving.');
      return;
    }

    const ctaLabel = form.cta.label.trim();
    const ctaTo = form.cta.to.trim();
    if (Boolean(ctaLabel) !== Boolean(ctaTo)) {
      setError('Enter both button text and destination, or leave both blank.');
      return;
    }
    if (ctaTo && (!ctaTo.startsWith('/') || ctaTo.startsWith('//'))) {
      setError('Use an internal destination such as /shop.');
      return;
    }

    setSubmitting(true);
    const payload = {
      ...form,
      cta: ctaLabel ? { label: ctaLabel, to: ctaTo } : null,
      order: Number(form.order),
    };

    try {
      if (imageFile) {
        const uploadResponse = await uploadImages(imageFile);
        const imageUrl = uploadResponse.data?.result?.secure_url;
        if (!imageUrl) throw new Error('Image upload failed. Please try again.');
        payload.image = imageUrl;
      }

      if (editingId) {
        await authSlidesApi.update(editingId, payload);
        addToast('Login page banner updated', 'success');
      } else {
        await authSlidesApi.create(payload);
        addToast('Login page banner created', 'success');
      }

      resetForm();
      await fetchSlides();
    } catch (submitError) {
      const message = submitError.response?.data?.message || submitError.message || 'Could not save banner';
      setError(message);
      addToast(message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (slide) => {
    try {
      await authSlidesApi.updateStatus(slide._id, { isActive: !slide.isActive });
      addToast(`Banner marked ${slide.isActive ? 'inactive' : 'active'}`, 'success');
      await fetchSlides();
    } catch (statusError) {
      addToast(statusError.response?.data?.message || 'Could not update banner status', 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this login page banner?')) return;
    try {
      await authSlidesApi.delete(id);
      addToast('Login page banner deleted', 'success');
      await fetchSlides();
    } catch (deleteError) {
      addToast(deleteError.response?.data?.message || 'Could not delete banner', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl text-ink">Login Page Banners</h1>
          <p className="mt-1 text-sm text-ink-soft">
            These slides appear in the same order on both Login and Sign Up pages.
          </p>
        </div>
        <button
          type="button"
          disabled={submitting}
          onClick={() => { resetForm(); setShowForm(true); }}
          className="rounded-btn bg-gold px-4 py-2 text-sm font-semibold text-ink shadow-gold transition-colors hover:bg-gold-dark hover:text-cream disabled:opacity-50"
        >
          Add slide
        </button>
      </header>

      {showForm && (
        <section className="rounded-card border border-sand/70 bg-cream p-5 shadow-soft sm:p-7">
          <h2 className="font-heading text-xl text-ink">
            {editingId ? 'Edit slide' : 'Add a slide'}
          </h2>
          <p className="mt-1 text-sm text-ink-soft">
            Keep the headline and description optional. Slides without active status stay out of both pages.
          </p>

          {error && (
            <div role="alert" className="mt-4 rounded-input border border-maroon/30 bg-maroon/5 px-4 py-3 text-sm text-maroon">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-5">
            <fieldset disabled={submitting} className="space-y-5">
              <ContentImageInput
                key={editingId || 'new-auth-slide'}
                image={form.image}
                file={imageFile}
                onChange={setImageFile}
                disabled={submitting}
                category
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="auth-slide-eyebrow" className={labelClass}>Small heading (optional)</label>
                  <input
                    id="auth-slide-eyebrow"
                    value={form.eyebrow}
                    onChange={(event) => setField('eyebrow', event.target.value)}
                    maxLength={40}
                    className={inputClass}
                    placeholder="e.g. The Wornora edit"
                  />
                </div>
                <div>
                  <label htmlFor="auth-slide-title" className={labelClass}>Headline (optional)</label>
                  <input
                    id="auth-slide-title"
                    value={form.title}
                    onChange={(event) => setField('title', event.target.value)}
                    maxLength={120}
                    className={inputClass}
                    placeholder="e.g. Handcrafted elegance, woven for you"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="auth-slide-subtitle" className={labelClass}>Description (optional)</label>
                <textarea
                  id="auth-slide-subtitle"
                  value={form.subtitle}
                  onChange={(event) => setField('subtitle', event.target.value)}
                  maxLength={280}
                  rows={3}
                  className={inputClass}
                  placeholder="A short message to welcome shoppers."
                />
              </div>

              <div>
                <p className={labelClass}>
                  Button (optional)
                  <FieldHelp label="Button">Both button text and destination are required. Use a storefront path such as /shop.</FieldHelp>
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <input
                    aria-label="Button text"
                    value={form.cta.label}
                    onChange={(event) => setCtaField('label', event.target.value)}
                    maxLength={40}
                    className={inputClass}
                    placeholder="Button text"
                  />
                  <input
                    aria-label="Button destination"
                    value={form.cta.to}
                    onChange={(event) => setCtaField('to', event.target.value)}
                    maxLength={500}
                    className={inputClass}
                    placeholder="/shop"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-6">
                <div className="flex items-center gap-2">
                  <label htmlFor="auth-slide-order" className={labelClass}>Display order</label>
                  <input
                    id="auth-slide-order"
                    type="number"
                    min="0"
                    value={form.order}
                    onChange={(event) => setField('order', event.target.value)}
                    className="w-24 rounded-input border border-sand bg-cream px-3 py-2 text-sm text-ink focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/30"
                  />
                  <FieldHelp label="Display order">Smaller numbers appear first on both pages.</FieldHelp>
                </div>
                <label className="flex items-center gap-2 text-sm text-ink">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(event) => setField('isActive', event.target.checked)}
                    className="size-4 accent-teal"
                  />
                  Active on Login and Sign Up
                </label>
              </div>
            </fieldset>

            <div className="flex gap-3">
              <button
                type="submit"
                disabled={submitting}
                className="rounded-btn bg-maroon px-5 py-2 text-sm font-semibold text-cream transition-colors hover:bg-[#731515] disabled:opacity-50"
              >
                {submitting ? 'Saving…' : editingId ? 'Save changes' : 'Create slide'}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={resetForm}
                className="rounded-btn border border-sand bg-ivory px-5 py-2 text-sm font-semibold text-ink-soft transition-colors hover:bg-beige disabled:opacity-50"
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="overflow-x-auto rounded-card border border-sand/70 bg-cream shadow-soft">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-sand bg-ivory text-xs uppercase tracking-wide text-ink-soft">
            <tr>
              <th className="px-4 py-3">Order</th>
              <th className="px-4 py-3">Image</th>
              <th className="px-4 py-3">Slide content</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sand/70">
            {loading ? (
              <tr><td colSpan="5" className="px-4 py-10 text-center text-ink-soft">Loading slides…</td></tr>
            ) : slides.length === 0 ? (
              <tr><td colSpan="5" className="px-4 py-10 text-center text-ink-soft">No slides yet. The Login photo is used as the shared fallback until you add an active slide.</td></tr>
            ) : slides.map((slide) => (
              <tr key={slide._id} className="align-middle">
                <td className="px-4 py-4 text-ink-soft">{slide.order}</td>
                <td className="px-4 py-4">
                  <img src={slide.image} alt={slide.title || 'Auth page slide'} className="h-16 w-12 rounded-input border border-sand object-cover" />
                </td>
                <td className="max-w-sm px-4 py-4">
                  <p className="font-semibold text-ink">{slide.title || slide.eyebrow || 'Image-only slide'}</p>
                  {slide.subtitle && <p className="mt-1 line-clamp-2 text-xs text-ink-soft">{slide.subtitle}</p>}
                  {slide.cta?.label && <p className="mt-1 text-xs text-gold-dark">{slide.cta.label} · {slide.cta.to}</p>}
                </td>
                <td className="px-4 py-4">
                  <button
                    type="button"
                    onClick={() => handleToggleStatus(slide)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${slide.isActive ? 'bg-teal/10 text-teal' : 'bg-sand/50 text-ink-soft'}`}
                  >
                    {slide.isActive ? 'Active' : 'Inactive'}
                  </button>
                </td>
                <td className="space-x-3 px-4 py-4 text-right">
                  <button type="button" disabled={submitting} onClick={() => handleEdit(slide)} className="font-semibold text-gold-dark hover:underline">
                    Edit
                  </button>
                  <button type="button" disabled={submitting} onClick={() => handleDelete(slide._id)} className="font-semibold text-maroon hover:underline">
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
