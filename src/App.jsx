import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { WishlistProvider } from './context/WishlistContext';
import { ToastProvider } from './context/ToastContext';
import Toast from './components/Toast';
import ProtectedRoute from './components/ProtectedRoutes';
import PageLoader from './components/ui/PageLoader';

// Layouts (eager — small and always present)
import StoreLayout from './layout/StoreLayout';
import AdminLayout from './layout/AdminLayout';

// Pages are code-split so each route loads on demand.
const Home = lazy(() => import('./pages/Home'));
const Shop = lazy(() => import('./pages/Shop'));
const SaleCollection = lazy(() => import('./pages/SaleCollection'));
const ProductDetails = lazy(() => import('./pages/ProductDetails'));
const Cart = lazy(() => import('./pages/Cart'));
const Wishlist = lazy(() => import('./pages/Wishlist'));
const Profile = lazy(() => import('./pages/Profile'));
const Offers = lazy(() => import('./pages/Offers'));
const TrackOrder = lazy(() => import('./pages/TrackOrder'));
const OrderDetail = lazy(() => import('./pages/OrderDetail'));
const About = lazy(() => import('./pages/About'));
const Contact = lazy(() => import('./pages/Contact'));
const PolicyPage = lazy(() => import('./pages/PolicyPage'));
const NotFound = lazy(() => import('./pages/NotFound'));

const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const ServerError = lazy(() => import('./pages/ServerError'));
const Offline = lazy(() => import('./pages/Offline'));

const Dashboard = lazy(() => import('./pages/Dashboard'));
const Categories = lazy(() => import('./pages/Categories'));
const Subcategories = lazy(() => import('./pages/Subcategories'));
const Products = lazy(() => import('./pages/Products'));
const Sales = lazy(() => import('./pages/Sales'));
const Coupons = lazy(() => import('./pages/Coupons'));
const Customers = lazy(() => import('./pages/Customers'));
const Reviews = lazy(() => import('./pages/Reviews'));
const Inventory = lazy(() => import('./pages/Inventory'));
const AdminOrders = lazy(() => import('./pages/AdminOrders'));
const AdminOrderDetail = lazy(() => import('./pages/AdminOrderDetail'));
const Returns = lazy(() => import('./pages/Returns'));
const Inquiries = lazy(() => import('./pages/Inquiries'));
const AuditLogs = lazy(() => import('./pages/AuditLogs'));
const CategoryBanners = lazy(() => import('./pages/CategoryBanners'));
const HeroSlides = lazy(() => import('./pages/HeroSlides'));
const PromoBanners = lazy(() => import('./pages/PromoBanners'));
const AuthSlides = lazy(() => import('./pages/AuthSlides'));

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <WishlistProvider>
            <ToastProvider>
              <Toast />
              <Suspense fallback={<PageLoader fullScreen />}>
                <Routes>
                  {/* ---------- Storefront (shared header + footer) ---------- */}
                  <Route element={<StoreLayout />}>
                    <Route index element={<Home />} />
                    <Route path="shop" element={<Shop />} />
                    <Route path="sale" element={<SaleCollection />} />
                    <Route path="product/:id" element={<ProductDetails />} />
                    <Route path="cart" element={<Cart />} />
                    <Route path="wishlist" element={<Wishlist />} />
                    <Route
                      path="profile"
                      element={
                        <ProtectedRoute>
                          <Profile />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="orders/:id"
                      element={
                        <ProtectedRoute>
                          <OrderDetail />
                        </ProtectedRoute>
                      }
                    />
                    <Route path="offers" element={<Offers />} />
                    <Route path="track-order" element={<TrackOrder />} />
                    <Route path="about" element={<About />} />
                    <Route path="contact" element={<Contact />} />
                    <Route path="shipping-policy" element={<PolicyPage type="shipping" />} />
                    <Route path="shipping-returns" element={<PolicyPage type="shippingReturns" />} />
                    <Route path="size-guide" element={<PolicyPage type="sizeGuide" />} />
                    <Route path="return-policy" element={<PolicyPage type="returns" />} />
                    <Route path="privacy-policy" element={<PolicyPage type="privacy" />} />
                    <Route path="terms" element={<PolicyPage type="terms" />} />
                    <Route path="faq" element={<PolicyPage type="faq" />} />
                    <Route path="faqs" element={<PolicyPage type="faq" />} />
                    <Route path="*" element={<NotFound />} />
                  </Route>

                  {/* ---------- Standalone (full-screen) ---------- */}
                  <Route path="/login" element={<Login />} />
                  <Route path="/register" element={<Register />} />
                  <Route path="/500" element={<ServerError />} />
                  <Route path="/offline" element={<Offline />} />

                  {/* ---------- Admin (unchanged, protected) ---------- */}
                  <Route
                    path="/admin"
                    element={
                      <ProtectedRoute adminOnly>
                        <AdminLayout />
                      </ProtectedRoute>
                    }
                  >
                    <Route index element={<Dashboard />} />
                    <Route path="categories" element={<Categories />} />
                    <Route path="subcategories" element={<Subcategories />} />
                    <Route path="products" element={<Products />} />
                    <Route path="sales" element={<Sales />} />
                    <Route path="coupons" element={<Coupons />} />
                    <Route path="customers" element={<Customers />} />
                    <Route path="reviews" element={<Reviews />} />
                    <Route path="inventory" element={<Inventory />} />
                    <Route path="orders" element={<AdminOrders />} />
                    <Route path="orders/:id" element={<AdminOrderDetail />} />
                    <Route path="returns" element={<Returns />} />
                    <Route path="inquiries" element={<Inquiries />} />
                    <Route path="audit-logs" element={<AuditLogs />} />
                    <Route path="category-banners" element={<CategoryBanners />} />
                    <Route path="hero-slides" element={<HeroSlides />} />
                    <Route path="promo-banners" element={<PromoBanners />} />
                    <Route path="auth-slides" element={<AuthSlides />} />
                    <Route path="*" element={<Navigate to="/admin" replace />} />
                  </Route>
                </Routes>
              </Suspense>
            </ToastProvider>
          </WishlistProvider>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
