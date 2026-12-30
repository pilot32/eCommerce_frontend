import { useEffect, useState } from 'react';
import { loadCatalogResult } from '../services/catalog';

export function useStockedCollections() {
  const [inventory, setInventory] = useState({ collections: [], sizes: [], materials: [], colorHex: {} });

  useEffect(() => {
    let active = true;
    async function load() {
      const stocked = new Map();
      const sizes = new Set();
      const materials = new Set();
      const colors = new Map();
      let page = 1;
      let pages;
      do {
        const { products, pagination } = await loadCatalogResult({ params: { inStock: true, page } });
        for (const product of products) {
          if (!product.isActive || product.stock <= 0 || !product.category) continue;
          product.sizes.forEach((size) => {
            if (product.variants?.length
              ? product.variants.some((row) => row.size === size && row.stock > 0)
              : !product.sizeStock || product.sizeStock.some((entry) => entry.size === size && entry.quantity > 0)) sizes.add(size);
          });
          if (product.material) materials.add(product.material);
          product.colors.forEach(({ name, hex }) => colors.set(name, hex));
          const params = new URLSearchParams({ category: product.category, inStock: 'true' });
          const hasSubcategory = product.subcategory && product.subcategoryName;
          if (hasSubcategory) params.set('subcategory', product.subcategory);
          const to = `/shop?${params}`;
          const existing = stocked.get(to);
          stocked.set(to, { to, label: hasSubcategory ? product.subcategoryName : product.categoryName, count: (existing?.count ?? 0) + 1 });
        }
        pages = pagination?.totalPages ?? 1;
        page += 1;
      } while (active && page <= pages);
      if (active) setInventory({
        collections: [...stocked.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label)),
        sizes: [...sizes],
        materials: [...materials].sort(),
        colorHex: Object.fromEntries(colors),
      });
    }
    load().catch(() => {});
    return () => { active = false; };
  }, []);

  return inventory;
}
