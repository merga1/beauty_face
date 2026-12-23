import { useEffect, useMemo, useState } from 'react';
import { Alert, Button, EmptyState, ProductGridSkeleton, Reveal, SearchInput } from '@shared/components';
import { apiClient } from './lib/api.js';
import { Header } from './components/Header.jsx';
import { Hero } from './components/Hero.jsx';
import { ProductCard } from './components/ProductCard.jsx';
import { CartDrawer } from './components/CartDrawer.jsx';
import { SavedDialog } from './components/SavedDialog.jsx';
import { CheckoutDialog, clearCheckoutIdempotencyKey } from './components/CheckoutDialog.jsx';
import { ConsultationDialog } from './components/ConsultationDialog.jsx';
import { ProductDialog } from './components/ProductDialog.jsx';
import { ArticleDialog } from './components/ArticleDialog.jsx';
import { SafetyReportDialog } from './components/SafetyReportDialog.jsx';
import { PaymentReturn } from './components/PaymentReturn.jsx';
import { Footer } from './components/Footer.jsx';

const categories = [
  { name: 'Skincare', icon: '✿', color: 'lilac', caption: 'Gentle, everyday care' },
  { name: 'Sun care', icon: '☼', color: 'butter', caption: 'A little daily protection' },
  { name: 'Hair care', icon: '〰', color: 'sage', caption: 'Care from root to tip' },
  { name: 'Body care', icon: '♡', color: 'rose', caption: 'Comfort for every day' },
];

const fallbackArticles = [
  { id: 'f1', no: '01 — LABELS', icon: 'Aa', color: 'lilac', title: 'How to read a product label', excerpt: 'Start with ingredients, directions, and what the package actually says.' },
  { id: 'f2', no: '02 — INGREDIENTS', icon: '✳', color: 'sun', title: 'Get to know your ingredients', excerpt: 'A calm, plain-language guide to the words on your skincare shelf.' },
  { id: 'f3', no: '03 — WHEN TO ASK', icon: '♡', color: 'green', title: 'When a professional can help', excerpt: 'Some concerns are best discussed with a licensed skin specialist.' },
];

export default function App() {
  const [products, setProducts] = useState([]);
  const [articles, setArticles] = useState([]);
  const [guideLanguage, setGuideLanguage] = useState('en');
  const [deliveryCities, setDeliveryCities] = useState(['Addis Ababa', 'Adama']);
  const [deliveryFees, setDeliveryFees] = useState({ 'Addis Ababa': 50000, Adama: 70000 });
  const [siteSettings, setSiteSettings] = useState({ announcement: 'Skin-first beauty, made clearer', supportPhone: '' });
  const [loading, setLoading] = useState(true);
  const [catalogError, setCatalogError] = useState('');
  const [catalogRetryCount, setCatalogRetryCount] = useState(0);
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('');
  const [skinType, setSkinType] = useState('');
  const [concern, setConcern] = useState('');
  const [concernOptions, setConcernOptions] = useState([]);
  const [bagPulse, setBagPulse] = useState(0);

  const [cart, setCart] = useState(() => {
    try {
      const value = JSON.parse(localStorage.getItem('beauty-face-cart') || '[]');
      return Array.isArray(value)
        ? value.filter((item) => item?.product?.id && Number.isInteger(item.quantity) && item.quantity > 0)
        : [];
    } catch { return []; }
  });
  const [saved, setSaved] = useState(() => {
    try {
      const value = JSON.parse(localStorage.getItem('beauty-face-saved') || '[]');
      return Array.isArray(value) ? value : [];
    } catch { return []; }
  });

  const [dialog, setDialog] = useState('');
  const [savedOpen, setSavedOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [selectedArticle, setSelectedArticle] = useState(null);
  const [safetyReportOpen, setSafetyReportOpen] = useState(false);
  const [orderId, setOrderId] = useState(new URLSearchParams(window.location.search).get('order'));
  const [returnToken, setReturnToken] = useState(new URLSearchParams(window.location.search).get('token'));

  useEffect(() => {
    apiClient.requestJson('/api/config/public')
      .then((config) => {
        if (Array.isArray(config.deliveryCities) && config.deliveryCities.length) setDeliveryCities(config.deliveryCities);
        if (config.deliveryFeesCents && typeof config.deliveryFeesCents === 'object') setDeliveryFees(config.deliveryFeesCents);
        if (config.site && typeof config.site === 'object') setSiteSettings(config.site);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const params = new URLSearchParams({ q: query, category: activeCategory, skinType, concern });
    setLoading(true);
    apiClient.requestJson(`/api/products?${params}`, {}, 'Catalog is unavailable.')
      .then((body) => {
        const rows = body.products || [];
        setProducts(rows);
        setCatalogError('');
        if (!query && !activeCategory && !skinType && !concern) {
          const allConcerns = [...new Set(rows.flatMap((row) => row.concerns || []).filter(Boolean))].sort();
          if (allConcerns.length) setConcernOptions(allConcerns);
        }
      })
      .catch((error) => {
        setCatalogError(
          error.status >= 500
            ? 'The catalog API cannot reach PostgreSQL. Check the server DATABASE_URL, then retry.'
            : error instanceof TypeError
              ? 'The catalog API could not be reached. Check that the API is running, then retry.'
              : error.message,
        );
        setProducts([]);
      })
      .finally(() => setLoading(false));
  }, [query, activeCategory, skinType, concern, catalogRetryCount]);

  useEffect(() => {
    const params = new URLSearchParams({ language: guideLanguage });
    apiClient.requestJson(`/api/articles?${params}`)
      .then((result) => setArticles(result.articles || []))
      .catch(() => setArticles([]));
  }, [guideLanguage]);

  useEffect(() => { localStorage.setItem('beauty-face-cart', JSON.stringify(cart)); }, [cart]);
  useEffect(() => { localStorage.setItem('beauty-face-saved', JSON.stringify(saved)); }, [saved]);

  useEffect(() => {
    const locked = Boolean(dialog || selectedProduct || selectedArticle || safetyReportOpen || savedOpen || orderId);
    document.body.classList.toggle('bf-scroll-lock', locked);
    return () => document.body.classList.remove('bf-scroll-lock');
  }, [dialog, selectedProduct, selectedArticle, safetyReportOpen, savedOpen, orderId]);

  const cartCount = useMemo(() => cart.reduce((total, item) => total + item.quantity, 0), [cart]);

  const addToCart = (product) => {
    if (Number(product.stock_count) <= 0) return;
    const maxQty = Math.max(1, Math.min(20, Number(product.stock_count) || 20));
    setCart((items) => {
      const existing = items.find((item) => item.product.id === product.id);
      if (existing) {
        return items.map((item) => (
          item.product.id === product.id
            ? { ...item, quantity: Math.min(maxQty, item.quantity + 1) }
            : item
        ));
      }
      return [...items, { product, quantity: 1 }];
    });
    setBagPulse((value) => value + 1);
  };

  const toggleSaved = (id) => {
    setSaved((items) => (items.includes(id) ? items.filter((item) => item !== id) : [...items, id]));
  };

  const beginPayment = (result) => {
    setDialog('');
    clearCheckoutIdempotencyKey();
    window.location.assign(result.checkoutUrl);
  };

  const resetReturn = () => {
    setOrderId(null);
    setReturnToken(null);
    window.history.pushState({}, '', '/');
  };

  const finishPayment = () => {
    setCart([]);
    resetReturn();
  };

  if (orderId) {
    return <PaymentReturn orderId={orderId} returnToken={returnToken} onPaid={finishPayment} onExit={resetReturn} />;
  }

  return (
    <>
      <div className="announcement">
        <span className="announcement-sparkle" aria-hidden="true">✦</span>
        <span>{siteSettings.announcement}</span>
        <span className="announcement-divider" aria-hidden="true">·</span>
        <span>Made for Ethiopia</span>
        <a href="#our-approach">Discover our approach <span aria-hidden="true">→</span></a>
      </div>

      <Header
        count={cartCount}
        savedCount={saved.length}
        bagPulse={bagPulse}
        onBag={() => setDialog('cart')}
        onSaved={() => setSavedOpen(true)}
        onConsult={() => setDialog('consult')}
      />

      <main id="top">
        <Hero />

        <section className="benefit-strip" id="our-approach">
          <div className="benefit-inner content-width">
            <Reveal delay={0} className="benefit-item">
              <span className="benefit-icon" aria-hidden="true">✿</span>
              <div>
                <strong>Details you can understand</strong>
                <small>Ingredients and directions, made clear</small>
              </div>
            </Reveal>
            <Reveal delay={90} className="benefit-item">
              <span className="benefit-icon" aria-hidden="true">◈</span>
              <div>
                <strong>Safety comes first</strong>
                <small>Supplier status shown honestly</small>
              </div>
            </Reveal>
            <Reveal delay={180} className="benefit-item">
              <span className="benefit-icon" aria-hidden="true">⌖</span>
              <div>
                <strong>Made for local care</strong>
                <small>Delivery pilot in {deliveryCities.join(' and ')}</small>
              </div>
            </Reveal>
          </div>
        </section>

        <section className="category-section content-width">
          <Reveal className="section-heading">
            <div>
              <span className="bf-eyebrow">FIND YOUR KIND OF CARE</span>
              <h2>A good place to begin</h2>
            </div>
            <a href="#shop" className="quiet-link">View all products <span aria-hidden="true">→</span></a>
          </Reveal>

          <div className="category-grid">
            {categories.map((category, index) => (
              <Reveal key={category.name} delay={index * 70}>
                <button
                  type="button"
                  className={`category-card ${category.color}`}
                  onClick={() => {
                    setActiveCategory(category.name);
                    document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                >
                  <span className="category-icon" aria-hidden="true">{category.icon}</span>
                  <span className="category-text">
                    <strong>{category.name}</strong>
                    <small>{category.caption}</small>
                  </span>
                  <span className="category-arrow" aria-hidden="true">↗</span>
                </button>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="shop-section" id="shop">
          <div className="content-width">
            <Reveal className="section-heading shop-heading">
              <div>
                <span className="bf-eyebrow">THE BEAUTY FACE EDIT</span>
                <h2>A little care goes a long way</h2>
                <p>Thoughtful essentials for your everyday routine.</p>
              </div>
              <a href="#safety" className="quiet-link">Our product standards <span aria-hidden="true">→</span></a>
            </Reveal>

            <div className="shop-controls">
              <div className="category-tabs" role="tablist" aria-label="Filter by category">
                <button
                  type="button"
                  className={!activeCategory ? 'active' : ''}
                  onClick={() => setActiveCategory('')}
                >
                  All care
                </button>
                {categories.map((category) => (
                  <button
                    type="button"
                    key={category.name}
                    className={activeCategory === category.name ? 'active' : ''}
                    onClick={() => setActiveCategory(activeCategory === category.name ? '' : category.name)}
                  >
                    {category.name}
                  </button>
                ))}
              </div>

              <div className="search-filter">
                <SearchInput
                  value={query}
                  onChange={setQuery}
                  placeholder="Search products"
                  label="Search products"
                  className="shop-search"
                />
                <select
                  className="filter-select"
                  aria-label="Filter by skin type"
                  value={skinType}
                  onChange={(event) => setSkinType(event.target.value)}
                >
                  <option value="">All skin types</option>
                  <option value="dry">Dry</option>
                  <option value="oily">Oily</option>
                  <option value="combination">Combination</option>
                  <option value="sensitive">Sensitive</option>
                </select>
                {concernOptions.length > 0 && (
                  <select
                    className="filter-select"
                    aria-label="Filter by concern"
                    value={concern}
                    onChange={(event) => setConcern(event.target.value)}
                  >
                    <option value="">All concerns</option>
                    {concernOptions.map((item) => <option key={item} value={item}>{item}</option>)}
                  </select>
                )}
              </div>
            </div>

            {catalogError && (
              <Alert
                variant="error"
                title="We couldn't reach the catalog"
                action={(
                  <Button
                    variant="secondary"
                    size="sm"
                    loading={loading}
                    onClick={() => setCatalogRetryCount((count) => count + 1)}
                  >
                    Try again
                  </Button>
                )}
              >
                {catalogError}
              </Alert>
            )}

            {loading && !catalogError && <ProductGridSkeleton count={4} />}

            {!loading && !catalogError && products.length === 0 && (
              <EmptyState
                icon="♡"
                title="No matching products"
                description="Try a different search term or reset your active filters."
                action={(query || activeCategory || skinType || concern) && (
                  <Button
                    variant="secondary"
                    onClick={() => { setQuery(''); setActiveCategory(''); setSkinType(''); setConcern(''); }}
                  >
                    Clear filters
                  </Button>
                )}
              />
            )}

            {!loading && !catalogError && products.length > 0 && (
              <div className="product-grid">
                {products.map((product, index) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    index={index}
                    onAdd={addToCart}
                    onDetails={setSelectedProduct}
                    saved={saved.includes(product.id)}
                    onSave={toggleSaved}
                  />
                ))}
              </div>
            )}

            <Alert variant="info" className="catalog-disclaimer">
              Sample listings are for demonstration. Supplier verification and product claims are pending review; no sample listing is endorsed or approved for sale.
            </Alert>
          </div>
        </section>

        <section className="safety-section content-width" id="safety">
          <Reveal variant="scale" className="safety-art" aria-hidden="true">
            <div className="safety-circle"><span>✳</span></div>
            <div className="safety-label label-one">Take a closer look <span>↘</span></div>
            <div className="safety-label label-two">Your skin deserves care <span>✦</span></div>
          </Reveal>
          <Reveal variant="right" className="safety-copy">
            <span className="bf-eyebrow">A MORE THOUGHTFUL ROUTINE</span>
            <h2>Good skincare starts with good information.</h2>
            <p>
              Learn what is on your label, how to use a product, and when it may be time to ask a
              professional. Your skin is personal. The advice should be, too.
            </p>
            <a className="text-link" href="#education">Explore the skin-safety guide <span aria-hidden="true">→</span></a>
            <p className="safety-note">
              Beauty Face does not diagnose skin conditions. Camera-based screening is not available in this early release.
            </p>
            <button type="button" className="text-link safety-report-link" onClick={() => setSafetyReportOpen(true)}>
              Report a product-safety concern <span aria-hidden="true">→</span>
            </button>
          </Reveal>
        </section>

        <section className="content-width">
          <Reveal variant="scale" className="consult-banner">
            <div className="consult-copy">
              <span className="bf-eyebrow">HUMAN CARE, WHEN YOU NEED IT</span>
              <h2>Have a skin question?</h2>
              <p>
                We're preparing a network of licensed specialists. Join the pilot callback list while we build it carefully.
              </p>
              <Button variant="light" arrow onClick={() => setDialog('consult')}>
                Request a pilot callback
              </Button>
            </div>
            <div className="consult-illustration" aria-hidden="true">
              <span className="consult-ring ring-one" />
              <span className="consult-ring ring-two" />
              <span className="face-line">⌣</span>
              <span className="face-spark">✦</span>
              <span className="face-small-spark">✿</span>
            </div>
          </Reveal>
        </section>

        <section className="education-section content-width" id="education">
          <Reveal className="section-heading">
            <div>
              <span className="bf-eyebrow">A LITTLE KNOWLEDGE, EVERY DAY</span>
              <h2>Skincare, made simpler</h2>
            </div>
            {articles.length === 0 && <span className="quiet-link">Coming soon <span aria-hidden="true">✦</span></span>}
          </Reveal>

          <div className="education-grid">
            {articles.length ? articles.slice(0, 3).map((article, index) => (
              <Reveal key={article.id} delay={index * 90}>
                <button
                  type="button"
                  className={`education-card education-${['lilac', 'sun', 'green'][index]}`}
                  onClick={() => setSelectedArticle(article)}
                >
                  <span className="education-no">{article.language.toUpperCase()} — GUIDE</span>
                  <div className="education-doodle" aria-hidden="true">{['Aa', '✳', '♡'][index]}</div>
                  <h3>{article.title}</h3>
                  <p>{article.excerpt}</p>
                  <span className="read-more">Read guide ↗</span>
                </button>
              </Reveal>
            )) : fallbackArticles.map((article, index) => (
              <Reveal key={article.id} delay={index * 90}>
                <article className={`education-card education-${article.color}`}>
                  <span className="education-no">{article.no}</span>
                  <div className="education-doodle" aria-hidden="true">{article.icon}</div>
                  <h3>{article.title}</h3>
                  <p>{article.excerpt}</p>
                  <span className="read-more">Coming soon ↗</span>
                </article>
              </Reveal>
            ))}
          </div>
        </section>
      </main>

      <Footer
        supportPhone={siteSettings.supportPhone}
        guideLanguage={guideLanguage}
        onLanguageChange={setGuideLanguage}
      />

      {dialog === 'cart' && (
        <CartDrawer
          cart={cart}
          setCart={setCart}
          onClose={() => setDialog('')}
          onCheckout={() => setDialog('checkout')}
        />
      )}
      {dialog === 'checkout' && (
        <CheckoutDialog
          cart={cart}
          cities={deliveryCities}
          fees={deliveryFees}
          onClose={() => setDialog('')}
          onOrder={beginPayment}
        />
      )}
      {dialog === 'consult' && (
        <ConsultationDialog cities={deliveryCities} onClose={() => setDialog('')} />
      )}
      {selectedProduct && (
        <ProductDialog
          product={selectedProduct}
          onClose={() => setSelectedProduct(null)}
          onAdd={addToCart}
        />
      )}
      {selectedArticle && (
        <ArticleDialog article={selectedArticle} onClose={() => setSelectedArticle(null)} />
      )}
      {safetyReportOpen && (
        <SafetyReportDialog products={products} onClose={() => setSafetyReportOpen(false)} />
      )}
      {savedOpen && (
        <SavedDialog
          savedIds={saved}
          onClose={() => setSavedOpen(false)}
          onRemove={toggleSaved}
          onAdd={addToCart}
          onDetails={(product) => { setSavedOpen(false); setSelectedProduct(product); }}
        />
      )}
    </>
  );
}
