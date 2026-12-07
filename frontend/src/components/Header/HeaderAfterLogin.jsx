
// src/components/Header/HeaderAfterLogin.jsx
import React, { useContext, useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AuthContext } from '../../context/AuthContext';
import LanguageSwitcher from '../LanguageSwitcher';
import {
  ShoppingCartOutlined,
  SearchOutlined,
  LogoutOutlined,
  HeartOutlined,
  UserOutlined,
  SettingOutlined,
  MenuOutlined,
  GiftOutlined
} from '@ant-design/icons';
import { useSelector } from 'react-redux';
import { AutoComplete, Avatar, Dropdown, Drawer } from 'antd';
import CategoryMenu from '../CategoryMenu/CategoryMenu';
import axios from 'axios';
import config from '../../config';
import { generateBookUrl } from '../../utils/seoUrl';
import './Header.css';
import CategoryMenuDrawer from '../CategoryMenu/CategoryMenuDrawer';

function HeaderAfterLogin() {
  const { t } = useTranslation();
  const { user, logout } = useContext(AuthContext);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const cartCount = useSelector(state => state.cart.totalItems);
  const wishlistCount = useSelector(state => state.wishlist?.items?.length || 0);

  const navigate = useNavigate();

  // ✅ Mobile drawer state (☰ categories)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // --- Autocomplete state ---
  const [term, setTerm] = useState('');
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(false);
  const debounceRef = useRef(null);
  const cancelRef = useRef(null);
  const mountedRef = useRef(true);

  React.useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (debounceRef.current) clearTimeout(debounceRef.current);
      if (cancelRef.current) cancelRef.current.cancel('Component unmounted');
    };
  }, []);

  const [isMobile, setIsMobile] = useState(false);

  React.useEffect(() => {
    const mq = window.matchMedia('(max-width: 768px)');
    const apply = () => setIsMobile(mq.matches);
    apply();
    mq.addEventListener?.('change', apply);
    return () => mq.removeEventListener?.('change', apply);
  }, []);

  const fetchSuggestions = async (q) => {
    if (cancelRef.current) cancelRef.current.cancel('New query');
    cancelRef.current = axios.CancelToken.source();

    setLoading(true);
    try {
      const res = await axios.get(`${config.API_URL}/api/books/listing`, {
        params: { q, sort: 'relevance' },
        cancelToken: cancelRef.current.token
      });

      const list = Array.isArray(res.data) ? res.data.slice(0, 5) : [];
      const qLooksLikeIsbn = /^[\d\-\s]{6,}$/.test(q);
      const opts = list.map(b => {
        const title = b.title_en || b.title_de || '';
        const author = b.author || '';
        const isbn = b.isbn13 || b.isbn10 || '';
        // The value is what ends up in the search box when a suggestion is
        // picked, so it must be the title — never the ISBN. The ISBN is only
        // shown inside the suggestion when the visitor is typing a number.
        return {
          key: String(b.id ?? (isbn || title)),
          value: title || author || isbn || q,
          book: b,
          label: (
            <div className="suggest-item">
              <span className="suggest-title">{title}</span>
              {author && <span className="suggest-author"> · {author}</span>}
              {isbn && qLooksLikeIsbn && <span className="suggest-isbn"> · {isbn}</span>}
            </div>
          )
        };
      });
      if (mountedRef.current) setOptions(opts);
    } catch (e) {
      if (!axios.isCancel(e)) {
        console.error('header suggestions failed:', e?.message);
        if (mountedRef.current) setOptions([]);
      }
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  };

  const onSearch = (value) => {
    setTerm(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    const q = value.trim();
    if (!q || q.length < 2) {
      setOptions([]);
      return;
    }
    debounceRef.current = setTimeout(() => fetchSuggestions(q), 250);
  };

  const doSearch = () => {
    const q = term.trim();
    if (!q) return;
    navigate(`/books?q=${encodeURIComponent(q)}`);
  };

  const onSelect = (val, option) => {
    // A suggestion carries its book → go straight to that book's page.
    // Falls back to a normal search if for any reason it has no book.
    if (option && option.book) {
      setTerm(val);
      setOptions([]);
      navigate(generateBookUrl(option.book));
      return;
    }
    navigate(`/books?q=${encodeURIComponent(val)}`);
  };

  // --- Logout handler ---
  const handleLogout = async () => {
    setIsLoggingOut(true);
    try { await logout(); } finally { setIsLoggingOut(false); }
  };

  const initials = (user?.displayName || user?.first_name || 'U')
    .trim()
    .split(/\s+/)
    .filter(s => s.length > 0)
    .map(s => s[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || '?';

  // ✅ Account dropdown items (used by desktop avatar AND mobile 👤)
  const profileMenuItems = [
    {
      key: 'profile',
      icon: <UserOutlined />,
      label: <Link to="/profile">{t('profile')}</Link>
    },

    {
      key: 'gift-lists',
      icon: <GiftOutlined />,
      label: <Link to="/lists">{t('my_gift_lists') || 'My Gift Lists'}</Link>
    },

    ...(isMobile ? [{
      key: 'wishlist',
      icon: <HeartOutlined style={{ color: '#e91e63' }} />,
      label: <Link to="/wishlist">{t('header_wishlist')}</Link>
    }] : []),

    {
      key: 'orders',
      icon: <ShoppingCartOutlined />,
      label: <Link to="/profile#orders">{t('orders') || 'Orders'}</Link>
    },

    ...(user?.role === 'admin'
      ? [{
        key: 'admin',
        icon: <SettingOutlined />,
        label: <Link to="/admin">{t('header_admin')}</Link>
      }]
      : []),

    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: <span>{isLoggingOut ? t('logging_out') : t('header_logout')}</span>
    }
  ];

  const onProfileMenuClick = ({ key }) => {
    if (key === 'logout') handleLogout();
  };

  return (
    <>
    <header className="header">
      <div className="header-container">

        {/* ✅ MOBILE ONLY: ☰ menu trigger (hidden on desktop by CSS .mobile-only) */}
        <button
          type="button"
          className="mobile-only header-icon-btn"
          aria-label={t('categories') || 'Menu'}
          onClick={() => setMobileMenuOpen(true)}
        >
          <MenuOutlined />
        </button>

        {/* LOGO */}
        <div className="logo">
          <Link to="/">
            <img src="/assets/logo.png" alt="Bookstore Logo" className="logo-img" />
          </Link>
        </div>

        {/* SEARCH BAR */}
        <div className="search-bar">
          <AutoComplete
            value={term}
            options={options}
            onSearch={onSearch}
            onChange={setTerm}
            onSelect={onSelect}
            placeholder={t('search')}
            style={{ width: '100%' }}
            popupMatchSelectWidth={false}
            loading={loading}
            virtual={false}
            onKeyDown={(e) => { if (e.key === 'Enter') doSearch(); }}
          />
          <SearchOutlined
            className="search-icon"
            onClick={doSearch}
            role="button"
            aria-label={t('search')}
          />
        </div>

        {/* RIGHT NAV */}
        <nav className="auth-links">

          {/* ✅ Desktop ONLY categories (your CSS hides .category-menu on mobile) */}
          {/*<div className="category-menu">
            <CategoryMenu />
          </div>*/}


          {/* DESKTOP: Categories (overlay anchor) */}
          <div className="category-anchor desktop-only" data-overlay-root>
            <CategoryMenu />
          </div>


          {/* Desktop welcome text (hidden on mobile in your CSS) */}
          <span className="welcome-text">
            {t('header_welcome', { name: user?.displayName || 'User' })}
          </span>

          {/* Language switcher (visible desktop + mobile) */}
          <LanguageSwitcher />

          {/* Desktop Request Book (hidden on mobile in your CSS; FAB is used) */}
          <Link to="/request-book" className="request-book-btn">{t('request.button')}</Link>

          {/* Desktop wishlist/cart + avatar (hide on mobile using desktop-only) */}
          <Link to="/wishlist" className="desktop-only cart-link">
            <div className="wishlist-link">
              <HeartOutlined style={{ color: '#e91e63' }} />
              <span>{t('header_wishlist')} ({wishlistCount})</span>
            </div>
          </Link>

          <Link to="/cart" className="desktop-only cart-link">
            <div className="cart-link">
              <ShoppingCartOutlined />
              <span>{t('header_cart')} ({cartCount})</span>
            </div>
          </Link>

          <Dropdown
            menu={{ items: profileMenuItems, onClick: onProfileMenuClick }}
            placement="bottomRight"
            overlayClassName="profile-dropdown"
          >
            <Avatar
              src={user?.photoURL}
              className="desktop-only profile-avatar"
              alt="Profile"
              style={{ cursor: 'pointer' }}
            >
              {!user?.photoURL && initials}
            </Avatar>
          </Dropdown>

          {/* ✅ MOBILE ONLY: 👤 account dropdown trigger */}
          <Dropdown
            menu={{ items: profileMenuItems, onClick: onProfileMenuClick }}
            placement="bottomRight"
            overlayClassName="profile-dropdown"
            trigger={['click']}
          >
            <button
              type="button"
              className="mobile-only header-icon-btn"
              aria-label={t('profile') || 'Account'}
              style={{ padding: 0 }}
            >
              <Avatar
                src={user?.photoURL || null}
                style={{
                  width: 28,
                  height: 28,
                  background: '#fff',
                  color: '#8A2BE2',
                  fontWeight: 700
                }}
              >
                {!user?.photoURL && initials}
              </Avatar>

            </button>
          </Dropdown>

          {/* ✅ MOBILE ONLY: 🛒 icon cart with badge */}
          <Link to="/cart" className="mobile-only cart-link" aria-label={t('header_cart') || 'Cart'}>
            <ShoppingCartOutlined />
            {cartCount > 0 && <span className="cart-count">{cartCount}</span>}
          </Link>

        </nav>

        {/* ✅ MOBILE Drawer shows categories */}
        <Drawer
          title={t('categories') || 'Categories'}
          placement="left"
          open={mobileMenuOpen}
          onClose={() => setMobileMenuOpen(false)}
          bodyStyle={{ padding: 12 }}
        >
          {/*<CategoryMenu />*/}
          <CategoryMenuDrawer onNavigate={() => setMobileMenuOpen(false)} />
        </Drawer>

      </div>
    </header>

    {/* Mobile FAB — sibling of <header>, not a child. See note in
        HeaderBeforeLogin.jsx for why: backdrop-filter on .header
        traps position:fixed descendants inside it. */}
    <Link to="/request-book" className="request-book-fab" aria-label={t('request.button')}>+</Link>
    </>
  );
}

export default HeaderAfterLogin;
