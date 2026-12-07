
// src/components/Header/HeaderBeforeLogin.js
import React, { useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useSelector } from 'react-redux';
import LanguageSwitcher from '../LanguageSwitcher';
import { ShoppingCartOutlined, SearchOutlined, MenuOutlined, UserOutlined } from '@ant-design/icons';
import { AutoComplete, Drawer, Dropdown } from 'antd';
import CategoryMenu from '../CategoryMenu/CategoryMenu';
import axios from 'axios';
import config from '../../config';
import { generateBookUrl } from '../../utils/seoUrl';
import './Header.css';
import CategoryMenuDrawer from '../CategoryMenu/CategoryMenuDrawer';

function HeaderBeforeLogin() {
  const { t } = useTranslation();
  const cartCount = useSelector(state => state.cart.totalItems);

  const navigate = useNavigate();
  const [term, setTerm] = useState('');
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(false);

  // ✅ Mobile drawer state (☰ categories)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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

  const fetchSuggestions = async (q) => {
    // cancel previous request if still in flight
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
    // debounce to avoid spamming backend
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

  // ✅ Mobile account dropdown menu (👤)
  const accountMenu = {
    items: [
      { key: 'login', label: <Link to="/login">{t('login')}</Link> },
      { key: 'register', label: <Link to="/register">{t('register')}</Link> }
    ]
  };

  return (
    <>
    <header className="header">
      <div className="header-container">

        {/* ✅ MOBILE ONLY: ☰ menu trigger */}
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

        {/* SEARCH BAR — AutoComplete styled to look like your input */}
        <div className="search-bar">
          <AutoComplete
            value={term}
            options={options}
            onSearch={onSearch}
            onChange={setTerm}
            onSelect={onSelect}
            placeholder={t('search')}
            style={{ width: '100%' }}              // respect container width
            popupMatchSelectWidth={false}          // dropdown wider than input when needed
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

          {/* Desktop Categories (hidden on mobile by CSS via wrapper class) */}
          {/*<div className="category-menu">
            <CategoryMenu />
          </div>*/}


          {/* DESKTOP: Categories (overlay anchor) */}
          <div className="category-anchor desktop-only" data-overlay-root>
            <CategoryMenu />
          </div>


          {/* Desktop Request Book button (hidden on mobile by CSS) */}
          <Link to="/request-book" className="request-book-btn">{t('request.button')}</Link>

          {/* Desktop auth buttons (hidden on mobile by CSS) */}
          <Link to="/login" className="auth-button">{t('login')}</Link>
          <Link to="/register" className="auth-button">{t('register')}</Link>

          {/* Language switcher (kept visible) */}
          <LanguageSwitcher />

          {/* ✅ MOBILE ONLY: 👤 account dropdown */}
          <Dropdown menu={accountMenu} placement="bottomRight" trigger={['click']}>
            <button
              type="button"
              className="mobile-only header-icon-btn"
              aria-label={t('profile') || 'Account'}
            >
              <UserOutlined />
            </button>
          </Dropdown>

          {/* Cart (kept visible) */}
          <Link to="/cart" className="cart-link" aria-label={t('header_cart') || 'Cart'}>
            <ShoppingCartOutlined />
            {cartCount > 0 && <span className="cart-count">{cartCount}</span>}
          </Link>

        </nav>

        {/* ✅ MOBILE DRAWER: Categories */}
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

    {/* Mobile FAB — rendered as a sibling of <header>, not a child.
        position:fixed was being trapped inside the header because
        .header has backdrop-filter, which creates a new CSS
        containing block for any fixed-position descendant. Moving
        it outside lets it float relative to the real viewport. */}
    <Link to="/request-book" className="request-book-fab" aria-label={t('request.button')}>+</Link>
    </>
  );
}

export default HeaderBeforeLogin;
