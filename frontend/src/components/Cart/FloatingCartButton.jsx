// src/components/Cart/FloatingCartButton.jsx
// Always-visible cart shortcut (bottom-right) so buying is one tap away,
// especially on phones. Hidden where it would only be in the way: the cart
// itself, checkout, order confirmation and the admin area.
import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { ShoppingCart } from 'lucide-react';
import './FloatingCartButton.css';

const HIDDEN_PREFIXES = ['/cart', '/checkout', '/order-success', '/admin', '/login', '/register'];

export default function FloatingCartButton() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const count = useSelector((state) => state.cart?.totalItems) || 0;

  // Small "bump" animation whenever the count goes up.
  const prev = useRef(count);
  const [bump, setBump] = useState(false);
  useEffect(() => {
    if (count > prev.current) {
      setBump(true);
      const id = setTimeout(() => setBump(false), 500);
      prev.current = count;
      return () => clearTimeout(id);
    }
    prev.current = count;
  }, [count]);

  if (HIDDEN_PREFIXES.some((p) => pathname === p || pathname.startsWith(p + '/'))) return null;
  // Nothing in the cart → no need to cover page content.
  if (count <= 0) return null;

  return (
    <Link
      to="/cart"
      className={`floating-cart${bump ? ' is-bump' : ''}`}
      aria-label={`${t('cart') || 'Cart'} (${count})`}
    >
      <ShoppingCart size={24} />
      <span className="floating-cart-count">{count > 99 ? '99+' : count}</span>
    </Link>
  );
}
