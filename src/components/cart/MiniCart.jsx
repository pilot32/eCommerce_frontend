import { useCallback, useEffect, useState } from 'react';
import Button from '../ui/Button';
import Drawer from '../ui/Drawer';
import CartItem from './CartItem';
import FreeShippingProgress from './FreeShippingProgress';
import { useCart } from '../../context/CartContext';
import { shippingApi } from '../../services/shippingApi';
import { getCartItemKey } from '../../utils/cart';
import { formatCurrency } from '../../utils/format';

export default function MiniCart() {
  const { cart, cartTotal, coupon, loading, drawerOpen, setDrawerOpen } = useCart();
  const close = useCallback(() => setDrawerOpen(false), [setDrawerOpen]);
  const [threshold, setThreshold] = useState(undefined);

  useEffect(() => {
    if (!drawerOpen || threshold !== undefined) return;
    let active = true;
    shippingApi.getPolicy().then(({ data }) => {
      if (active) setThreshold(data.freeShippingThreshold);
    }).catch(() => {});
    return () => { active = false; };
  }, [drawerOpen, threshold]);

  const footer = cart.length > 0 && (
    <>
      <p className="flex justify-between font-semibold">
        <span>Subtotal</span><span>{formatCurrency(cartTotal)}</span>
      </p>
      <FreeShippingProgress subtotal={Math.max(cartTotal - (coupon?.discount ?? 0), 0)} threshold={threshold} />
      <div className="mt-4 grid grid-cols-2 gap-2">
        <Button to="/cart" variant="outline" onClick={close} className="px-2">View Cart</Button>
        <Button to="/cart?step=checkout" onClick={close} className="px-2">Checkout</Button>
      </div>
    </>
  );

  return (
    <Drawer open={drawerOpen} onClose={close} title="Your cart" footer={footer}>
      {loading ? <p className="p-5" role="status">Loading cart…</p> : cart.length === 0 ? (
        <div className="space-y-4 p-5">
          <p>Your cart is empty.</p>
          <Button to="/shop" onClick={close}>Browse the shop</Button>
        </div>
      ) : (
        <ul className="space-y-3 p-4">
          {cart.map((item) => (
            <li key={getCartItemKey(item)}><CartItem item={item} compact onProductClick={close} /></li>
          ))}
        </ul>
      )}
    </Drawer>
  );
}
