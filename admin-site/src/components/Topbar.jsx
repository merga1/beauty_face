import { Button, SearchInput } from '@shared/components';
import { PAGE_TITLES } from '../lib/schemas.js';

export function Topbar({ section, query, onQueryChange, admin, onOpenMenu, onOpenPassword, onLogout }) {
  const initials = admin.fullName
    .split(' ')
    .map((piece) => piece[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <header className="admin-topbar">
      <div className="admin-topbar-left">
        <button
          type="button"
          className="admin-menu-toggle"
          onClick={onOpenMenu}
          aria-label="Open navigation menu"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
        </button>
        <div>
          <span className="bf-eyebrow">BEAUTY FACE · ADMIN</span>
          <h1>{PAGE_TITLES[section]}</h1>
        </div>
      </div>

      <div className="admin-top-actions">
        <SearchInput
          value={query}
          onChange={onQueryChange}
          placeholder="Filter this page"
          label="Filter this page"
          className="admin-search"
        />
        <Button variant="secondary" size="sm" onClick={onOpenPassword}>
          Change password
        </Button>
        <div className="admin-profile">
          <span className="admin-avatar" aria-hidden="true">{initials}</span>
          <div className="admin-profile-copy">
            <strong>{admin.fullName}</strong>
            <small>Administrator</small>
          </div>
          <button
            type="button"
            className="bf-btn bf-btn--icon"
            onClick={onLogout}
            title="Sign out"
            aria-label="Sign out"
          >
            ↪
          </button>
        </div>
      </div>
    </header>
  );
}
