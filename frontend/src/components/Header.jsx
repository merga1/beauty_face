import { useState } from 'react';
import { BrandLogo, Button, useScrollProgress } from '@shared/components';

export function Header({ count, savedCount, onBag, onSaved, onConsult, bagPulse }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const progress = useScrollProgress();

  const closeAnd = (callback) => {
    setMenuOpen(false);
    callback?.();
  };

  return (
    <>
      <header className="site-header">
        <div className="site-header-inner">
          <BrandLogo />

          <nav className="main-nav" aria-label="Main navigation">
            <a href="#shop">Shop</a>
            <a href="#our-approach">Our approach</a>
            <a href="#safety">Skin safety</a>
            <a href="#education">Guides</a>
          </nav>

          <div className="header-actions">
            <button type="button" className="text-link consult-link" onClick={onConsult}>
              Talk to a specialist <span aria-hidden="true">↗</span>
            </button>
            <button type="button" className="text-link saved-link" onClick={onSaved}>
              Saved <b>{savedCount}</b>
            </button>
            <button
              type="button"
              className="bag-button"
              onClick={onBag}
              aria-label={`Open bag, ${count} items`}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M5 8h14l1 13H4L5 8Z" />
                <path d="M9 9V6a3 3 0 0 1 6 0v3" />
              </svg>
              <span className="bag-label">Bag</span>
              <b key={bagPulse} className={bagPulse > 0 ? 'bf-badge-pop' : ''}>{count}</b>
            </button>
            <button
              type="button"
              className="mobile-menu-toggle"
              onClick={() => setMenuOpen((open) => !open)}
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={menuOpen}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                {menuOpen
                  ? <path d="M6 6l12 12M18 6 6 18" />
                  : <path d="M4 7h16M4 12h16M4 17h16" />}
              </svg>
            </button>
          </div>
        </div>
        <div
          className="scroll-progress-bar"
          aria-hidden="true"
          style={{ transform: `scaleX(${progress})` }}
        />
      </header>

      {menuOpen && (
        <div className="mobile-nav-backdrop" onMouseDown={() => setMenuOpen(false)}>
          <nav
            className="mobile-nav-drawer"
            aria-label="Mobile navigation"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="mobile-nav-head">
              <BrandLogo onClick={() => setMenuOpen(false)} />
              <button
                type="button"
                className="bf-btn bf-btn--icon"
                onClick={() => setMenuOpen(false)}
                aria-label="Close menu"
              >
                ×
              </button>
            </div>
            <div className="mobile-nav-links">
              <a href="#shop" onClick={() => setMenuOpen(false)}>Shop collection <span>→</span></a>
              <a href="#our-approach" onClick={() => setMenuOpen(false)}>Our approach <span>→</span></a>
              <a href="#safety" onClick={() => setMenuOpen(false)}>Skin safety <span>→</span></a>
              <a href="#education" onClick={() => setMenuOpen(false)}>Skincare guides <span>→</span></a>
            </div>
            <div className="mobile-nav-actions">
              <Button variant="primary" full arrow onClick={() => closeAnd(onConsult)}>
                Talk to a specialist
              </Button>
              <Button variant="secondary" full onClick={() => closeAnd(onSaved)}>
                Saved products ({savedCount})
              </Button>
            </div>
          </nav>
        </div>
      )}
    </>
  );
}
