import { useEffect, useState } from 'react';
import { API } from '../lib/api.js';
import { ProductArt } from './ProductArt.jsx';

export function ProductMedia({ product, index = 0, className = '' }) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setFailed(false);
    setLoaded(false);
  }, [product?.image_url]);

  if (product?.image_url && !failed) {
    return (
      <div className={`product-photo-box ${className}`.trim()}>
        <img
          src={`${API}${product.image_url}`}
          alt={product.name}
          className={`product-photo ${loaded ? 'is-loaded' : ''}`}
          loading="lazy"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
        />
      </div>
    );
  }
  return <ProductArt category={product?.category} index={index} />;
}
