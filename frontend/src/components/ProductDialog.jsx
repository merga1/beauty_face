import { Button, Modal, StatusPill } from '@shared/components';
import { formatCurrencyEtb } from '@shared/lib/format.js';
import { ProductMedia } from './ProductMedia.jsx';

export function ProductDialog({ product, onClose, onAdd }) {
  const outOfStock = Number(product.stock_count) <= 0;
  const verificationText = product.sample_listing
    ? 'Supplier verification is pending. This placeholder listing is for interface demonstration only and is not approved for sale.'
    : product.supplier_verification === 'verified'
      ? 'Supplier reviewed and verified. Always review package directions and patch test new products.'
      : 'Supplier verification is pending review.';

  return (
    <Modal size="wide" hideHeader onClose={onClose}>
      <div className="detail-layout">
        <ProductMedia product={product} index={product.name.length} className="detail-photo" />
        <div className="detail-copy">
          <div className="detail-top-row">
            <span className="bf-eyebrow">
              {product.category}
              {product.sample_listing ? ' · SAMPLE LISTING' : ''}
            </span>
            <button type="button" className="bf-btn bf-btn--icon" onClick={onClose} aria-label="Close">×</button>
          </div>
          <span className="product-brand">{product.brand}</span>
          <h2>{product.name}</h2>
          <div className="detail-price-row">
            <strong className="detail-price">{formatCurrencyEtb(product.price_cents)}</strong>
            <StatusPill status={product.supplier_verification}>
              {product.supplier_verification === 'verified' ? 'Verified supplier' : product.supplier_verification}
            </StatusPill>
          </div>
          <p className="detail-description">{product.description}</p>
          <div className="verification-note">
            <span>{product.supplier_verification === 'verified' && !product.sample_listing ? '✓' : '!'}</span>
            <p>{verificationText}</p>
          </div>
          <div className="detail-section">
            <h3>Ingredients</h3>
            <p>{product.ingredients?.join(' · ') || 'Check the package label.'}</p>
          </div>
          <div className="detail-section">
            <h3>How to use</h3>
            <p>{product.how_to_use || 'Follow the verified package label.'}</p>
          </div>
          <div className="detail-section">
            <h3>Lot and expiry</h3>
            <p>{product.expiry_information || 'Expiry details not provided.'}</p>
          </div>
          {product.warnings?.length > 0 && (
            <div className="detail-section">
              <h3>Safety notes</h3>
              <ul>{product.warnings.map((warning) => <li key={warning}>{warning}</li>)}</ul>
            </div>
          )}
          <Button
            variant="primary"
            full
            arrow={!outOfStock}
            disabled={outOfStock}
            onClick={() => { onAdd(product); onClose(); }}
          >
            {outOfStock ? 'Out of stock' : 'Add to bag'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
