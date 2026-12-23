import { useEffect, useState } from 'react';
import { Alert, Button, EmptyState, Modal, SkeletonBox } from '@shared/components';
import { formatCurrencyEtb } from '@shared/lib/format.js';
import { apiClient } from '../lib/api.js';
import { ProductMedia } from './ProductMedia.jsx';

export function SavedDialog({ savedIds, onClose, onRemove, onAdd, onDetails }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    apiClient.requestJson('/api/products', {}, 'Saved products are unavailable.')
      .then((result) => { if (active) setProducts(result.products || []); })
      .catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const rows = products.filter((product) => savedIds.includes(product.id));

  return (
    <Modal eyebrow="YOUR SAVED ITEMS" title={`Saved products (${savedIds.length})`} size="wide" onClose={onClose}>
      {loading && (
        <div style={{ display: 'grid', gap: 14 }}>
          <SkeletonBox height={96} />
          <SkeletonBox height={96} />
        </div>
      )}
      {error && <Alert variant="error">{error}</Alert>}
      {!loading && !error && rows.length === 0 && (
        <EmptyState
          icon="♡"
          title="No saved products yet"
          description="Save products from the shop and they will appear here on this browser."
          action={<Button variant="primary" arrow onClick={onClose}>Explore the shop</Button>}
        />
      )}
      {!loading && !error && rows.length > 0 && (
        <div className="cart-items saved-items">
          {rows.map((product, index) => (
            <div className="cart-row" key={product.id}>
              <ProductMedia product={product} index={index} className="cart-thumb" />
              <div className="cart-product">
                <span className="product-brand">{product.brand}</span>
                <button type="button" className="product-title" onClick={() => onDetails(product)}>
                  {product.name}
                </button>
                <span className="cart-line-price">{formatCurrencyEtb(product.price_cents)}</span>
                <div className="saved-actions">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={Number(product.stock_count) <= 0}
                    onClick={() => onAdd(product)}
                  >
                    {Number(product.stock_count) <= 0 ? 'Out of stock' : 'Add to bag'}
                  </Button>
                  <button type="button" className="remove-item" onClick={() => onRemove(product.id)}>
                    Remove
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </Modal>
  );
}
