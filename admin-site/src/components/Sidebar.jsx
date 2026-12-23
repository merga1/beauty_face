import { BrandLogo } from '@shared/components';
import { MENU_ITEMS } from '../lib/schemas.js';

export function Sidebar({ section, openOrders, mobileOpen, onSelect, onCloseMobile }) {
  const handleSelect = (key) => {
    onSelect(key);
    onCloseMobile?.();
  };

  const navContent = (
    <>
      <div className="admin-sidebar-head">
        <BrandLogo inverse href="/" className="admin-sidebar-logo" />
        <button
          type="button"
          className="bf-btn bf-btn--icon admin-sidebar-close"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
        >
          ×
        </button>
      </div>
      <div className="workspace-label">PLATFORM WORKSPACE</div>
      <nav className="admin-menu" aria-label="Admin sections">
        {MENU_ITEMS.map(([key, label, icon]) => (
          <button
            type="button"
            key={key}
            className={section === key ? 'selected' : ''}
            onClick={() => handleSelect(key)}
          >
            <span className="menu-symbol" aria-hidden="true">{icon}</span>
            <span>{label}</span>
            {key === 'orders' && Number(openOrders) > 0 && <b>{openOrders}</b>}
          </button>
        ))}
      </nav>
      <div className="admin-sidebar-foot">
        <span className="secure-dot" aria-hidden="true" />
        <span>Admin access is logged</span>
      </div>
    </>
  );

  return (
    <>
      <aside className="admin-sidebar">{navContent}</aside>
      {mobileOpen && (
        <div className="admin-drawer-backdrop" onMouseDown={onCloseMobile}>
          <aside
            className="admin-sidebar admin-sidebar--mobile"
            onMouseDown={(event) => event.stopPropagation()}
          >
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
