import { Link, NavLink, useNavigate } from 'react-router-dom';
import { X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import dashboardIcon from '../assets/icons/dashboard.svg';
import categoriesIcon from '../assets/icons/categories.svg';
import productsIcon from '../assets/icons/products.svg';
import couponIcon from '../assets/icons/coupon.svg';

const navItems = [
  { path: '/admin', label: 'Dashboard', icon: dashboardIcon },
  { path: '/admin/categories', label: 'Categories', icon: categoriesIcon },
  { path: '/admin/subcategories', label: 'Subcategories', icon: categoriesIcon },
  { path: '/admin/products', label: 'Products', icon: productsIcon },
  { path: '/admin/sales', label: 'Sales', icon: couponIcon },
  { path: '/admin/orders', label: 'Orders', icon: productsIcon },
  { path: '/admin/returns', label: 'Returns & Refunds', icon: productsIcon },
  { path: '/admin/inventory', label: 'Inventory', icon: productsIcon },
  { path: '/admin/coupons', label: 'Coupons', icon: couponIcon },
  { path: '/admin/customers', label: 'Customers', icon: dashboardIcon },
  { path: '/admin/reviews', label: 'Reviews', icon: categoriesIcon },
  { path: '/admin/inquiries', label: 'Support & Newsletter', icon: dashboardIcon },
  { path: '/admin/audit-logs', label: 'Audit Logs', icon: dashboardIcon },
  
];

const homeContentItems = [
  { path: '/admin/category-banners', label: 'Category Banners', icon: categoriesIcon },
  { path: '/admin/hero-slides', label: 'Hero Slides', icon: productsIcon },
  { path: '/admin/promo-banners', label: 'Promo Banners', icon: productsIcon },
  { path: '/admin/auth-slides', label: 'Login Page Banners', icon: productsIcon },
];


export default function Sidebar({ open = false, onClose }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    onClose?.();
    navigate('/login');
  };

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}
      <aside
        className={`fixed left-0 top-0 z-50 flex h-screen w-64 flex-col bg-gray-900 text-white transition-transform duration-200 lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-gray-700 p-6">
          <div>
            <h1 className="text-xl font-bold">Wornora</h1>
            <p className="text-gray-400 text-sm mt-1">Admin Panel</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close admin menu"
            className="rounded-lg p-1 text-gray-400 hover:bg-gray-800 hover:text-white lg:hidden"
          >
            <X size={20} />
          </button>
        </div>

      <nav className="flex-1 p-4 overflow-y-auto">
        <ul className="space-y-2">
          {navItems.map((item) => (
            <li key={item.path}>
              <NavLink
                to={item.path}
                end={item.path === '/admin'}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                    isActive
                      ? 'bg-maroon text-cream'
                      : 'text-gray-300 hover:bg-gray-800 hover:text-white'
                  }`
                }
              >
                <img src={item.icon} alt={item.label} className="w-5 h-5 invert opacity-80" />
                <span>{item.label}</span>
              </NavLink>
            </li>
          ))}
        </ul>

        {/* ── Home Content ── */}
        <div className="mt-6 mb-2 px-4">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-widest">
            Home Content
          </p>
        </div>
        <ul className="space-y-2">
          {homeContentItems.map((item) => (
            <li key={item.path}>
              <NavLink
                to={item.path}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                    isActive
                      ? 'bg-maroon text-cream'
                      : 'text-gray-300 hover:bg-gray-800 hover:text-white'
                  }`
                }
              >
                <img src={item.icon} alt={item.label} className="w-5 h-5 invert opacity-80" />
                <span>{item.label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>


      <div className="p-4 border-t border-gray-700 space-y-2">
        <div className="px-4">
          <p className="text-sm font-medium truncate">{user?.name || 'Admin User'}</p>
          <p className="text-xs text-gray-400 truncate">{user?.email || ''}</p>
        </div>
        <Link
          to="/"
          onClick={onClose}
          className="block w-full px-4 py-2 text-center text-sm text-gray-200 bg-gray-800 hover:bg-gray-700 rounded-lg transition-colors"
        >
          View Storefront
        </Link>
        <button
          onClick={handleLogout}
          className="w-full px-4 py-2 text-sm text-gray-300 hover:bg-gray-800 hover:text-white rounded-lg transition-colors"
        >
          Logout
        </button>
      </div>
    </aside>
    </>
  );
}
