import { createContext, useContext, useState, useEffect } from 'react';
import { cartApi } from '../services/cartApi';
import { couponApi } from '../services/couponApi';
import { useAuth } from './AuthContext';
import { normalizeProduct, stockForSize, productForSelection } from '../utils/product';
import { getCartItemKey, mergeCartItem } from '../utils/cart';

const CartContext = createContext(null);
const GUEST_COUPON_KEY = 'wornora_guest_coupon';

const normalizeCartItem = (item) => {
  const product = item.productId && typeof item.productId === 'object'
    ? item.productId
    : item;
  const normalized = productForSelection(normalizeProduct(product), item.selectedSize, item.selectedColor);

  return {
    ...normalized,
    quantity: item.quantity || 1,
    priceAddition: item.priceAddition,
    selectedSize: item.selectedSize || '',
    selectedColor: item.selectedColor || '',
  };
};

const normalizeCartResponse = (data) => ({
  cart: (data?.cart?.items || []).map(normalizeCartItem),
  summary: data?.summary || { subtotal: 0, discount: 0, shipping: 0, grandTotal: 0 },
  appliedCoupon: data?.cart?.appliedCoupon
    ? {
        code: data.cart.appliedCoupon,
        discount: data?.summary?.discount || 0,
      }
    : null,
});

export function CartProvider({ children }) {
  const { token, loading: authLoading } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [cart, setCart] = useState(() => {
    if (localStorage.getItem('token')) return [];
    try {
      const saved = JSON.parse(localStorage.getItem('cart') || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch { return []; }
  });
  const [summary, setSummary] = useState({ subtotal: 0, discount: 0, shipping: 0, grandTotal: 0 });
  const [coupon, setCoupon] = useState(() => {
    if (localStorage.getItem('token')) return null;
    const savedCode = localStorage.getItem(GUEST_COUPON_KEY);
    return savedCode ? { code: savedCode, discount: 0, isPreview: true } : null;
  });
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem('token')));

  useEffect(() => {
    if (token || authLoading) return;
    const savedCart = localStorage.getItem('cart');
    try {
      const saved = savedCart ? JSON.parse(savedCart) : [];
      setCart(Array.isArray(saved) ? saved : []);
    } catch { setCart([]); }
    setSummary({ subtotal: 0, discount: 0, shipping: 0, grandTotal: 0 });
    const savedCode = localStorage.getItem(GUEST_COUPON_KEY);
    setCoupon(savedCode ? { code: savedCode, discount: 0, isPreview: true } : null);
    setLoading(false);
  }, [token, authLoading]);

  useEffect(() => {
    if (token || authLoading) return;
    localStorage.setItem('cart', JSON.stringify(cart));
  }, [cart, token, authLoading]);

  const applyBackendCart = (data) => {
    const normalized = normalizeCartResponse(data);
    setCart(normalized.cart);
    setSummary(normalized.summary);
    setCoupon(normalized.appliedCoupon);
    return normalized;
  };

  const refreshCart = async () => {
    if (!token) return null;
    setLoading(true);
    try {
      const response = await cartApi.get();
      return applyBackendCart(response.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!token || authLoading) return;
    let active = true;

    async function syncAndLoadCart() {
      setLoading(true);
      let guestItems = [];
      try {
        const saved = JSON.parse(localStorage.getItem('cart') || '[]');
        if (Array.isArray(saved) && saved.length > 0) {
          guestItems = saved;
        }
      } catch {
        guestItems = [];
      }
      const savedGuestCoupon = localStorage.getItem(GUEST_COUPON_KEY);

      if (guestItems.length > 0) {
        localStorage.removeItem('cart');
        for (const item of guestItems) {
          if (!item?._id) continue;
          try {
            await cartApi.add({
              productId: item._id,
              quantity: item.quantity || 1,
              selectedSize: item.selectedSize || '',
              selectedColor: item.selectedColor || '',
            });
          } catch {
            // Skip invalid/out-of-stock guest items rather than blocking cart load.
          }
        }
      }

      if (savedGuestCoupon) {
        localStorage.removeItem(GUEST_COUPON_KEY);
        await cartApi.applyCoupon({ code: savedGuestCoupon }).catch(() => {});
      }

      if (!active) return;
      await refreshCart();
    }

    syncAndLoadCart().catch(() => {
      if (!active) return;
      setCart([]);
      setSummary({ subtotal: 0, discount: 0, shipping: 0, grandTotal: 0 });
      setCoupon(null);
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [token, authLoading]);

  const addToCart = async (product, quantity = 1, selection = {}) => {
    if (token) {
      const response = await cartApi.add({ productId: product._id, quantity, ...selection });
      const result = applyBackendCart(response.data);
      setDrawerOpen(true);
      return result;
    }

    if (product?.stock != null) {
      if (Array.isArray(product.sizeStock) || product.variants?.length) {
        const sameSizeQuantity = cart.reduce((sum, item) =>
          sum + (item._id === product._id && item.selectedSize === selection.selectedSize && (!product.variants?.length || item.selectedColor === selection.selectedColor) ? item.quantity : 0), 0);
        if ((product.sizes?.length && !selection.selectedSize) || sameSizeQuantity + quantity > stockForSize(product, selection.selectedSize, selection.selectedColor)) {
          throw new Error('Insufficient stock for the selected size.');
        }
      }
      const currentProductQty = cart.reduce(
        (sum, item) => sum + (item._id === product._id ? item.quantity : 0),
        0
      );
      if (currentProductQty + quantity > product.stock) {
        throw new Error(`Only ${product.stock} item(s) of ${product.name} are in stock`);
      }
    }

    setCart((prev) => mergeCartItem(prev, product, quantity, selection));
    setDrawerOpen(true);
  };

  const removeFromCart = async (productId, selection = {}) => {
    if (token) {
      const response = await cartApi.remove(productId, { selectedSize: selection.selectedSize || '', selectedColor: selection.selectedColor || '' });
      return applyBackendCart(response.data);
    }

    const key = getCartItemKey({ _id: productId, selectedSize: selection.selectedSize, selectedColor: selection.selectedColor });
    setCart((prev) => prev.filter((item) => getCartItemKey(item) !== key));
  };

  const updateQuantity = async (productId, quantity, selection = {}) => {
    if (quantity <= 0) return removeFromCart(productId, selection);

    if (token) {
      const response = await cartApi.updateQuantity(productId, { quantity, selectedSize: selection.selectedSize || '', selectedColor: selection.selectedColor || '' });
      return applyBackendCart(response.data);
    }

    const key = getCartItemKey({ _id: productId, selectedSize: selection.selectedSize, selectedColor: selection.selectedColor });
    const item = cart.find((line) => getCartItemKey(line) === key);
    if (Array.isArray(item?.sizeStock) || item?.variants?.length) {
      const other = cart.reduce((sum, line) =>
        sum + (line !== item && line._id === productId && line.selectedSize === item.selectedSize && (!item.variants?.length || line.selectedColor === item.selectedColor) ? line.quantity : 0), 0);
      if (quantity + other > stockForSize(item, item.selectedSize, item.selectedColor)) throw new Error('Insufficient stock for the selected size.');
    }
    setCart((prev) =>
      prev.map((item) => getCartItemKey(item) === key ? { ...item, quantity } : item)
    );
  };

  const clearCart = async () => {
    if (token) {
      const response = await cartApi.clear();
      return applyBackendCart(response.data);
    }

    localStorage.removeItem(GUEST_COUPON_KEY);
    setCart([]);
    setCoupon(null);
    setSummary({ subtotal: 0, discount: 0, shipping: 0, grandTotal: 0 });
  };

  const applyCoupon = async (code) => {
    if (!token) {
      if (cart.length === 0) {
        throw new Error('Add items to your cart before applying a coupon');
      }
      const response = await couponApi.validate({ code, subtotal: localTotal });
      const data = response.data || {};
      const applied = {
        code: data.code || String(code).trim().toUpperCase(),
        discount: data.discount || 0,
        isPreview: true,
      };
      localStorage.setItem(GUEST_COUPON_KEY, applied.code);
      setCoupon(applied);
      setSummary((prev) => ({
        ...prev,
        subtotal: localTotal,
        discount: applied.discount,
        grandTotal: Math.max(localTotal - applied.discount, 0),
      }));
      return applied;
    }

    const response = await cartApi.applyCoupon({ code });
    const normalized = applyBackendCart(response.data);
    const applied = response.data.coupon || normalized.appliedCoupon;
    setCoupon(applied);
    return applied;
  };

  const removeCoupon = async () => {
    if (!token) {
      localStorage.removeItem(GUEST_COUPON_KEY);
      setCoupon(null);
      setSummary((prev) => ({ ...prev, discount: 0, grandTotal: localTotal }));
      return null;
    }
    const response = await cartApi.removeCoupon();
    return applyBackendCart(response.data);
  };

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const localTotal = cart.reduce(
    (sum, item) => sum + (item.discountedPrice || item.price) * item.quantity, 0
  );
  const cartTotal = token ? summary.subtotal : localTotal;

  useEffect(() => {
    if (token || authLoading || !coupon?.code) return;
    if (cart.length === 0) {
      localStorage.removeItem(GUEST_COUPON_KEY);
      setCoupon(null);
      setSummary({ subtotal: 0, discount: 0, shipping: 0, grandTotal: 0 });
      return;
    }
    let active = true;
    couponApi
      .validate({ code: coupon.code, subtotal: localTotal })
      .then((res) => {
        if (!active) return;
        const discount = res.data?.discount || 0;
        setCoupon((prev) => (prev ? { ...prev, discount } : prev));
        setSummary((prev) => ({
          ...prev,
          subtotal: localTotal,
          discount,
          grandTotal: Math.max(localTotal - discount, 0),
        }));
      })
      .catch(() => {
        if (active) {
          localStorage.removeItem(GUEST_COUPON_KEY);
          setCoupon(null);
          setSummary((prev) => ({ ...prev, subtotal: localTotal, discount: 0, grandTotal: localTotal }));
        }
      });
    return () => {
      active = false;
    };
  }, [token, authLoading, localTotal, cart.length, coupon?.code]);

  return (
    <CartContext.Provider
      value={{
        cart,
        summary,
        coupon,
        loading,
        refreshCart,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        applyCoupon,
        removeCoupon,
        cartCount,
        cartTotal,
        drawerOpen,
        setDrawerOpen,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used within CartProvider');
  return context;
}

export default CartContext;
