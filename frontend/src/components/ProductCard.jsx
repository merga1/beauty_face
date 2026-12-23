import { useState } from 'react';
import { formatCurrencyEtb } from '@shared/lib/format.js';
import { ProductMedia } from './ProductMedia.jsx';

function verificationBadge(product) {
  if (product.supplier_verification === 'verified') {
    return { symbol: '✓', title: 'Supplier verified', className: 'verified-dot is-verified' };
  }
  if (product.supplier_verification === 'rejected') {
    return { symbol: '×', title: 'Supplier verification rejected', className: 'verified-dot is-rejected' };
  }
  return { symbol: '!', title: 'Supplier verification pending', className: 'verified-dot' };
}

export function ProductCard({ product, index, onAdd, onDetails, saved, onSave }) {
  const badge = verificationBadge(product);
  const outOfStock = Number(product.stock_count) <= 0;
  const [justAdded, setJustAdded] = useState(false);
  const [heartPop, setHeartPop] = useState(0);

  const handleAdd = () => {
    if (outOfStock) return;
    onAdd(product);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 900);
  };

  const handleSave = () => {
    onSave(product.id);
    setHeartPop((value) => value + 1);
  };

  return (
    <article
      className="product-card"
      style={{ '--stagger-delay': `${Math.min(index, 7) * 55}ms` }}
    >
      <div className="product-image-wrap">
        <button
          type="button"
          className="product-image-trigger"
          onClick={() => onDetails(product)}
          aria-label={`View details for ${product.name}`}
        >
          <ProductMedia product={product} index={index} />
        </button>
        {product.sample_listing && <span className="sample-tag">Sample listing</span>}
        <button
          type="button"
          className={`save-button ${saved ? 'is-saved' : ''}`}
          onClick={handleSave}
          aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
        >
          <svg
            key={heartPop}
            className={heartPop > 0 ? 'bf-badge-pop' : ''}
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path d="M20.8 8.8c0 5.1-8.8 10.4-8.8 10.4S3.2 13.9 3.2 8.8A4.6 4.6 0 0 1 12 6.3a4.6 4.6 0 0 1 8.8 2.5Z" />
          </svg>
        </button>
      </div>

      <div className="product-info">
        <div className="product-brand-row">
          <span className="product-brand">{product.brand}</span>
          <span className={badge.className} title={badge.title}>{badge.symbol}</span>
        </div>
        <button type="button" className="product-title" onClick={() => onDetails(product)}>
          {product.name}
        </button>
        <p className="product-subtitle">
          {product.category} · {product.skin_types?.slice(0, 2).join(', ') || 'all skin types'}
        </p>
        <div className="product-bottom">
          <strong className="product-price">{formatCurrencyEtb(product.price_cents)}</strong>
          <button
            type="button"
            className={`add-button ${justAdded ? 'is-added' : ''}`}
            disabled={outOfStock}
            onClick={handleAdd}
          >
            {outOfStock ? 'Out of stock' : justAdded ? <>Added <span>✓</span></> : <>Add <span>+</span></>}
          </button>
        </div>
      </div>
    </article>
  );
}
