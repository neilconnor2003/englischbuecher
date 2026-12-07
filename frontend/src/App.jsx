// frontend/src/App.jsx
import React, { useContext, useEffect } from 'react';
import { useDispatch } from 'react-redux';
import './App.css';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, AuthContext } from './context/AuthContext';
import ScrollToTop from './ScrollToTop';
import { loadStripe } from '@stripe/stripe-js';
import { fetchWishlist } from './features/wishlist/wishlistSlice';
import { trackPageView } from './utils/Analytics';
import CookieConsent, { initConsentOnLoad } from './components/CookieConsent/CookieConsent';

import HeaderBeforeLogin from './components/Header/HeaderBeforeLogin';
import HeaderAfterLogin from './components/Header/HeaderAfterLogin';
import Footer from './components/Footer/Footer';
import Home from './pages/Home/Home';
import BookDetails from './pages/BookDetails/BookDetails';
import RequestBookPage from './pages/RequestBook/RequestBookPage';
import Login from './pages/Auth/Login';
import Register from './pages/Auth/Register';
import AdminApp from './admin/App';
import CartPage from './pages/Cart/CartPage';
import CheckoutWrapper from './pages/Checkout/CheckoutWrapper';
import OrderSuccessPage from './pages/Checkout/OrderSuccessPage';
import OrderReturn from './pages/Checkout/OrderReturn';
import VerifyEmail from './pages/VerifyEmail';
import ForgotPassword from './pages/Auth/ForgotPassword';
import ResetPassword from './pages/Auth/ResetPassword';
import MyOrdersPage from './pages/MyOrders/MyOrdersPage';
import ProfilePage from './pages/Profile/ProfilePage';
import ResendVerification from './pages/Auth/ResendVerification';
import Wishlist from './pages/Wishlist/Wishlist';
import MyGiftLists from './pages/GiftLists/MyGiftLists';
import GiftListManage from './pages/GiftLists/GiftListManage';
import SharedGiftList from './pages/GiftLists/SharedGiftList';
import GivenGiftLists from './pages/GiftLists/GivenGiftLists';
import AuthComplete from './pages/AuthComplete/AuthComplete';

// Footer pages
import Imprint from './pages/FooterPages/imprint';
import Privacy from './pages/FooterPages/privacy';
import Terms from './pages/FooterPages/terms';
import Revocation from './pages/FooterPages/revocation';
import Shipping from './pages/FooterPages/shipping';
import About from './pages/FooterPages/About';
import Contact from './pages/FooterPages/Contact';
import FAQ from './pages/FooterPages/faq';
import Returns from './pages/FooterPages/returns';
import NotFound from './pages/FooterPages/notfound';
import Books from './pages/Books/Books';
import AuthorDetails from './pages/AuthorDetails/AuthorDetails';
import Series from './pages/Series/Series';
import FloatingCartButton from './components/Cart/FloatingCartButton';

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY);

const AppContent = () => {
  const dispatch = useDispatch();
  const { user, loading } = useContext(AuthContext);
  const location = useLocation();

  // Track GA4 page views on every route change
  useEffect(() => {
    trackPageView(location.pathname + location.search);
  }, [location]);

  // Re-apply previously saved cookie consent (loads GA4/Clarity if accepted)
  useEffect(() => {
    initConsentOnLoad();
  }, []);

  // Load wishlist when user logs in
  useEffect(() => {
    if (user) {
      dispatch(fetchWishlist());
    }
  }, [user, dispatch]);

  return (
    <>
      <ScrollToTop />
      {loading ? (
        <div style={{ padding: '100px 20px', textAlign: 'center' }}>Loading...</div>
      ) : user ? (
        <HeaderAfterLogin />
      ) : (
        <HeaderBeforeLogin />
      )}

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/book/:slug/:isbn?/:id?" element={<BookDetails />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/cart" element={<CartPage />} />
        <Route path="/checkout" element={<CheckoutWrapper />} />
        <Route path="/order-success" element={<OrderReturn />} />
        <Route path="/order-success/:orderId" element={<OrderSuccessPage />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password/:token" element={<ResetPassword />} />
        <Route path="/my-orders" element={<MyOrdersPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/resend-verification" element={<ResendVerification />} />
        <Route path="/wishlist" element={<Wishlist />} />
        <Route path="/lists" element={<MyGiftLists />} />
        <Route path="/lists/given" element={<GivenGiftLists />} />
        <Route path="/lists/:id/manage" element={<GiftListManage />} />
        <Route path="/g/:slug" element={<SharedGiftList />} />
        <Route path="/books" element={<Books />} />
        <Route path="/request-book" element={<RequestBookPage />} />
        <Route path="/author/:slug" element={<AuthorDetails />} />
        <Route path="/series/:series_slug" element={<Series />} />
        <Route path="/auth/complete" element={<AuthComplete />} />

        <Route
          path="/admin/*"
          element={user?.role === 'admin' ? <AdminApp /> : <Navigate to="/login" replace />}
        />

        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/faq" element={<FAQ />} />
        <Route path="/returns" element={<Returns />} />
        <Route path="/imprint" element={<Imprint />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/revocation" element={<Revocation />} />
        <Route path="/shipping" element={<Shipping />} />
        <Route path="*" element={<NotFound />} />
      </Routes>

      <Footer
        className={window.location.pathname.startsWith('/admin') ? 'admin-active' : ''}
      />

      <CookieConsent />
      <FloatingCartButton />
    </>
  );
};

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
