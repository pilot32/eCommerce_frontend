import { useEffect, useMemo, useState } from 'react';
import { CATEGORIES } from '../constants/shop';
import { loadCategories } from '../services/catalog';

/**
 * Live storefront categories & subcategories backed by /api/customer/categories
 * and /api/customer/subcategories, with fallback to static constants when offline.
 */
export function useCategories() {
  const [categories, setCategories] = useState(CATEGORIES);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    loadCategories()
      .then((list) => {
        if (active && Array.isArray(list) && list.length > 0) {
          setCategories(list);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const subcategoryLookup = useMemo(() => {
    const map = {};
    categories.forEach((cat) => {
      (cat.subcategories || []).forEach((sub) => {
        map[sub.slug] = { name: sub.name, category: cat.slug };
      });
    });
    return map;
  }, [categories]);

  return { categories, subcategoryLookup, loading };
}
