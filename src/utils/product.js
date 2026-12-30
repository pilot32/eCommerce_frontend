import { slugify } from './format';

/**
 * Product helpers — keep all catalogue logic (normalising, pricing,
 * filtering, sorting) in one pure module so hooks and components stay thin.
 *
 * Storefront product shape (normalised):
 * {
 *   _id, name, slug, description,
 *   category: 'clothing' | 'jewellery', categoryName,
 *   subcategory, subcategoryName,
 *   price, discountedPrice (number|null),
 *   images: string[],
 *   rating, reviewCount,
 *   sizes: string[], colors: {name,hex}[],
 *   stock, featured, isNew, material, tags: string[]
 * }
 */

/** Price the customer actually pays. */
export function getEffectivePrice(product) {
  if (!product) return 0;
  if (product.storefrontPricing) return product.storefrontPricing.price;
  return product.discountedPrice != null && product.discountedPrice > 0
    ? product.discountedPrice
    : product.price;
}

/** Discount percentage for a product (0 when none). */
export function getDiscountPercent(product) {
  if (!product) return 0;
  const regular = getRegularPrice(product);
  const effective = getEffectivePrice(product);
  if (effective <= 0 || effective >= regular) return 0;
  return Math.round(((regular - effective) / regular) * 100);
}

export const getRegularPrice = (product) => product.storefrontPricing?.originalPrice ?? product.price;

export function isInStock(product) {
  return product?.stock == null ? true : product.stock > 0;
}

const getCareInstructions = (raw) => (
  raw.careInstructions ||
  raw.careInstruction ||
  raw.machineCare ||
  raw.washCare ||
  raw.washingInstructions ||
  raw.care ||
  ''
);

const isRecentProduct = (createdAt, days = 14) => {
  if (!createdAt) return false;
  const timestamp = new Date(createdAt).getTime();
  if (Number.isNaN(timestamp)) return false;
  const ageMs = Date.now() - timestamp;
  return ageMs >= 0 && ageMs <= days * 24 * 60 * 60 * 1000;
};

/**
 * Normalise a raw API product (or partial sample) into the storefront shape,
 * filling sensible defaults so the UI never has to null-check.
 */
export function normalizeProduct(raw) {
  if (!raw) return null;
  const name = raw.name || 'Untitled';
  const rawCategory = raw.categoryId || raw.category;
  const rawSubcategory = raw.subcategoryId || raw.subcategory;
  const categoryName =
    raw.categoryName ||
    (rawCategory && typeof rawCategory === 'object' ? rawCategory.name : '');
  const subcategoryName =
    raw.subcategoryName ||
    (rawSubcategory && typeof rawSubcategory === 'object' ? rawSubcategory.name : '');
  const category =
    raw.category ||
    (rawCategory && typeof rawCategory === 'object' ? rawCategory.slug : '') ||
    (typeof raw.categoryName === 'string'
      ? slugify(raw.categoryName)
      : 'clothing');
  const normalizedCategory = category === 'jewelry' ? 'jewellery' : category;
  const isJewellery = normalizedCategory === 'jewellery';

  const images = Array.isArray(raw.images)
    ? raw.images.filter(Boolean)
    : typeof raw.images === 'string'
      ? raw.images.split(',').map((u) => u.trim()).filter(Boolean)
      : [];

  return {
    _id: String(raw._id ?? raw.id ?? slugify(name)),
    name,
    slug: raw.slug || slugify(name),
    description: raw.description || '',
    category: normalizedCategory,
    categoryName: categoryName || (isJewellery ? 'Jewellery' : 'Clothing'),
    subcategory:
      raw.subcategory ||
      (rawSubcategory && typeof rawSubcategory === 'object' ? rawSubcategory.slug : '') ||
      '',
    subcategoryName,
    categoryId:
      rawCategory && typeof rawCategory === 'object' ? rawCategory._id : raw.categoryId,
    subcategoryId:
      rawSubcategory && typeof rawSubcategory === 'object' ? rawSubcategory._id : raw.subcategoryId,
    price: Number(raw.price) || 0,
    discountedPrice:
      raw.discountedPrice != null && Number(raw.discountedPrice) > 0
        ? Number(raw.discountedPrice)
        : null,
    images: images.length ? images : [],
    rating: Number(raw.reviewCount) > 0 ? Number(raw.averageRating) || 0 : 0,
    reviewCount: Math.max(0, Number(raw.reviewCount) || 0),
    variants: raw.variants || [],
    storefrontPricing: raw.storefrontPricing,
    imageAlt: raw.imageAlt || "",
    metaTitle: raw.metaTitle || "",
    metaDescription: raw.metaDescription || "",
    sizeStock: Array.isArray(raw.sizeStock) ? raw.sizeStock : undefined,
    sizes: Array.isArray(raw.sizes) ? raw.sizes.filter(Boolean) : [],
    colors: Array.isArray(raw.colors)
      ? raw.colors
          .filter((color) => color?.name)
          .map((color) => ({ name: color.name, hex: color.hex || '' }))
      : [],
    stock: raw.stock ?? 12,
    isActive: raw.isActive !== undefined ? Boolean(raw.isActive) : true,
    featured: Boolean(raw.featured),
    newArrival: Boolean(raw.newArrival ?? raw.isNew),
    isNew: Boolean(raw.newArrival ?? raw.isNew) || isRecentProduct(raw.createdAt, 14),
    createdAt: raw.createdAt || null,
    style: raw.style || '',
    material: raw.material || '',
    careInstructions: getCareInstructions(raw),
    tags: Array.isArray(raw.tags) ? raw.tags : [],
  };
}

/**
 * Apply storefront filters to a product list (client-side).
 * @param {object[]} products
 * @param {object} filters - { category, subcategories[], sizes[], minPrice, maxPrice, inStockOnly, search }
 */
export function findProductVariant(product, size, color) {
  return product.variants?.find((row) => (row.size || '') === (size || '') && (row.color || '') === (color || ''));
}

export function productForSelection(product, size, color) {
  const variant = findProductVariant(product, size, color);
  if (!variant) return product;
  const pricing = product.storefrontPricing?.selections?.find(
    (row) => row.size === (size || '') && row.color === (color || '')
  );
  return {
    ...product,
    ...(pricing ? { storefrontPricing: { ...product.storefrontPricing, ...pricing, onCampaign: Boolean(pricing.sale) } } : {}),
    ...(variant.price != null ? { price: variant.price, discountedPrice: null } : {}),
    ...(variant.image ? { images: [variant.image, ...product.images.filter((url) => url !== variant.image)] } : {}),
  };
}

export function stockForSize(product, size, color) {
  if (product.variants?.length) {
    if (color !== undefined) return findProductVariant(product, size, color)?.stock ?? 0;
    return product.variants.filter((row) => !size || row.size === size).reduce((sum, row) => sum + row.stock, 0);
  }
  return size && Array.isArray(product.sizeStock)
    ? product.sizeStock.find((entry) => entry.size === size)?.quantity ?? 0
    : product.stock;
}

export function filterProducts(products, filters = {}) {
  const {
    category,
    subcategories = [],
    sizes = [],
    minPrice,
    maxPrice,
    inStockOnly,
    saleOnly,
    color,
    style,
    minRating,
    search,
  } = filters;

  const query = search ? search.trim().toLowerCase() : '';
  const colorTarget = color ? color.trim().toLowerCase() : '';
  const styleTarget = style ? style.trim().toLowerCase() : '';

  return products.filter((p) => {
    if (category && p.category !== category) return false;
    if (subcategories.length && !subcategories.includes(p.subcategory)) return false;
    if (sizes.length && !sizes.some((s) => p.sizes.includes(s) && (!inStockOnly || stockForSize(p, s) > 0))) return false;
    if (inStockOnly && !isInStock(p)) return false;
    if (saleOnly && getDiscountPercent(p) <= 0 && !p.storefrontPricing?.onCampaign) return false;
    if (colorTarget && !(p.colors || []).some((c) => c.name?.toLowerCase().includes(colorTarget))) {
      return false;
    }
    if (styleTarget && !(p.style || '').toLowerCase().includes(styleTarget)) {
      return false;
    }
    if (minRating != null && (p.rating || 0) < Number(minRating)) {
      return false;
    }

    const effective = getEffectivePrice(p);
    if (minPrice != null && effective < minPrice) return false;
    if (maxPrice != null && effective > maxPrice) return false;

    if (query) {
      const haystack = `${p.name} ${p.description} ${p.style} ${p.material} ${p.subcategoryName} ${p.categoryName} ${p.tags.join(' ')} ${p.colors.map((c) => c.name).join(' ')}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });
}

/**
 * Sort a product list by a known sort key (returns a new array).
 */
export function sortProducts(products, sortKey = 'featured') {
  const list = [...products];
  switch (sortKey) {
    case 'price-asc':
      return list.sort((a, b) => getEffectivePrice(a) - getEffectivePrice(b));
    case 'price-desc':
      return list.sort((a, b) => getEffectivePrice(b) - getEffectivePrice(a));
    case 'rating':
      return list.sort((a, b) => b.rating - a.rating);
    case 'discount':
      return list.sort((a, b) => getDiscountPercent(b) - getDiscountPercent(a));
    case 'newest':
      return list.sort((a, b) => (
        (Number(Boolean(b.newArrival)) - Number(Boolean(a.newArrival))) ||
        ((new Date(b.createdAt || 0).getTime() || 0) - (new Date(a.createdAt || 0).getTime() || 0)) ||
        (Number(b.isNew) - Number(a.isNew))
      ));
    case 'featured':
    default:
      return list.sort((a, b) => (
        (Number(b.featured) - Number(a.featured)) ||
        ((new Date(b.createdAt || 0).getTime() || 0) - (new Date(a.createdAt || 0).getTime() || 0))
      ));
  }
}
