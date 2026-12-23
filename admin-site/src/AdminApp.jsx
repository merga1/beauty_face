import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Button, SearchInput, TableSkeleton } from '@shared/components';
import { createApiClient } from '@shared/lib/api.js';
import { SINGULAR_LABELS } from './lib/schemas.js';
import { Sidebar } from './components/Sidebar.jsx';
import { Topbar } from './components/Topbar.jsx';
import { LoginScreen } from './components/LoginScreen.jsx';
import { RecordEditor } from './components/RecordEditor.jsx';
import { PasswordEditor } from './components/PasswordEditor.jsx';
import {
  AdministratorsPage,
  ArticlesPage,
  AuditPage,
  CustomersPage,
  DoctorsPage,
  OrdersPage,
  OverviewPage,
  ProductsPage,
  RequestsPage,
  RidersPage,
  SafetyReportsPage,
  SellersPage,
  SettingsPage,
} from './components/pages.jsx';

const apiClient = createApiClient(import.meta.env.VITE_API_BASE ?? '');
const API = apiClient.baseUrl;

export default function AdminApp() {
  const [admin, setAdmin] = useState(null);
  const [csrfToken, setCsrfToken] = useState('');
  const [checking, setChecking] = useState(true);
  const [section, setSection] = useState('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [data, setData] = useState({});
  const [doctors, setDoctors] = useState([]);
  const [sellers, setSellers] = useState([]);
  const [riders, setRiders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [pageError, setPageError] = useState('');
  const [notice, setNotice] = useState('');
  const [query, setQuery] = useState('');
  const [modal, setModal] = useState(null);

  const request = useCallback(async (path, options = {}) => {
    const headers = { ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...(options.headers || {}) };
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(options.method)) headers['X-CSRF-Token'] = csrfToken;
    return apiClient.requestJson(path, { ...options, headers, credentials: 'include' });
  }, [csrfToken]);

  useEffect(() => {
    apiClient.requestJson('/api/admin/auth/session', { credentials: 'include' })
      .then((result) => { setAdmin(result.admin); setCsrfToken(result.csrfToken); })
      .catch(() => {})
      .finally(() => setChecking(false));
  }, []);

  const loadSection = useCallback(async (target = section) => {
    if (!admin) return;
    setLoading(true);
    setPageError('');
    try {
      const result = await request(`/api/admin/${target}`);
      setData((current) => ({ ...current, [target]: result }));
      if (target === 'doctors') setDoctors(result.doctors || []);
      if (target === 'sellers') setSellers(result.sellers || []);
      if (target === 'products') {
        const sellerResult = await request('/api/admin/sellers');
        setSellers(sellerResult.sellers || []);
      }
      if (target === 'consultation-requests') {
        const doctorsResult = await request('/api/admin/doctors');
        setDoctors(doctorsResult.doctors || []);
      }
      if (target === 'riders') setRiders(result.riders || []);
      if (target === 'orders') {
        const ridersResult = await request('/api/admin/riders');
        setRiders(ridersResult.riders || []);
      }
    } catch (error) {
      setPageError(error.message);
    } finally {
      setLoading(false);
    }
  }, [admin, request, section]);

  useEffect(() => { if (admin) loadSection(section); }, [admin, section, loadSection]);

  useEffect(() => {
    document.body.classList.toggle('bf-scroll-lock', Boolean(modal || mobileMenuOpen));
    return () => document.body.classList.remove('bf-scroll-lock');
  }, [modal, mobileMenuOpen]);

  const listKey = {
    products: 'products',
    sellers: 'sellers',
    doctors: 'doctors',
    riders: 'riders',
    'safety-reports': 'reports',
    'consultation-requests': 'requests',
    orders: 'orders',
    customers: 'customers',
    articles: 'articles',
    administrators: 'administrators',
    audit: 'events',
  }[section];

  const rows = data[section]?.[listKey] || [];
  const filteredRows = useMemo(() => {
    const value = query.trim().toLowerCase();
    if (!value) return rows;
    return rows.filter((row) => JSON.stringify(row).toLowerCase().includes(value));
  }, [query, rows]);

  const login = async (email, password) => {
    const result = await apiClient.requestJson('/api/admin/auth/login', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    }, 'Sign-in failed.');
    setAdmin(result.admin);
    setCsrfToken(result.csrfToken);
  };

  const logout = async () => {
    try { await request('/api/admin/auth/logout', { method: 'POST', body: '{}' }); }
    finally { setAdmin(null); setCsrfToken(''); setData({}); }
  };

  const refresh = async () => {
    await loadSection(section);
    if (section !== 'overview') {
      try {
        const result = await request('/api/admin/overview');
        setData((current) => ({ ...current, overview: result }));
      } catch { /* active view displays errors */ }
    }
  };

  const saveRecord = async (form) => {
    const type = modal.type;
    const isEdit = Boolean(modal.item);
    const endpoint = type === 'administrators' ? '/api/admin/administrators' : `/api/admin/${type}`;
    const method = isEdit ? 'PATCH' : 'POST';
    const path = isEdit ? `${endpoint}/${modal.item.id}` : endpoint;
    const body = type === 'products'
      ? { ...form, priceEtb: Number(form.priceEtb), stockCount: Number(form.stockCount) }
      : type === 'sellers'
        ? { displayName: form.displayName, verificationStatus: form.verificationStatus }
        : { ...form };
    await request(path, { method, body: JSON.stringify(body) });
    setModal(null);
    setNotice(`${SINGULAR_LABELS[type][0].toUpperCase()}${SINGULAR_LABELS[type].slice(1)} ${isEdit ? 'updated' : 'created'}.`);
    await refresh();
  };

  const changeStatus = async (path, status, successMessage, extra = {}) => {
    try {
      await request(path, { method: 'PATCH', body: JSON.stringify({ status, ...extra }) });
      setNotice(successMessage);
      await refresh();
    } catch (error) { setPageError(error.message); }
  };

  const removeRecord = async (path, description, successMessage) => {
    if (!window.confirm(description)) return;
    try {
      await request(path, { method: 'DELETE' });
      setNotice(successMessage);
      await refresh();
    } catch (error) { setPageError(error.message); }
  };

  const toggleProductVisibility = async (item) => {
    const nextPublished = !item.published;
    try {
      await request(`/api/admin/products/${item.id}/visibility`, {
        method: 'PATCH',
        body: JSON.stringify({ published: nextPublished }),
      });
      setNotice(nextPublished ? 'Product published to the storefront.' : 'Product unpublished from the storefront.');
      await refresh();
    } catch (error) { setPageError(error.message); }
  };

  const toggleAdministrator = async (item, isActive) => {
    try {
      await request(`/api/admin/administrators/${item.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive }),
      });
      setNotice(isActive ? 'Administrator activated.' : 'Administrator deactivated.');
      await refresh();
    } catch (error) { setPageError(error.message); }
  };

  const assignRider = async (order, riderId) => {
    try {
      await request(`/api/admin/orders/${order.id}/assign-rider`, {
        method: 'POST',
        body: JSON.stringify({ riderId }),
      });
      setNotice('Delivery rider assigned. Order marked as dispatched.');
      await refresh();
    } catch (error) { setPageError(error.message); }
  };

  const saveSetting = async (path, value, message) => {
    await request(path, { method: 'PATCH', body: JSON.stringify(value) });
    setNotice(message);
    await refresh();
  };

  const changePassword = async (form) => {
    await request('/api/admin/auth/change-password', { method: 'POST', body: JSON.stringify(form) });
    setModal(null);
    setNotice('Password updated. Other active sessions were signed out.');
  };

  if (checking) return <div className="admin-loading"><span className="bf-btn-spinner" aria-hidden="true" /> Opening secure admin workspace…</div>;
  if (!admin) return <LoginScreen onLogin={login} />;

  const view = data[section] || {};
  const overview = data.overview?.overview || {};
  const openEditor = (type, item = null) => setModal({ type, item });
  const showTableSkeleton = loading && section !== 'overview' && section !== 'settings' && !data[section];

  return (
    <div className="admin-shell">
      <Sidebar
        section={section}
        openOrders={overview.open_orders}
        mobileOpen={mobileMenuOpen}
        onSelect={(key) => { setSection(key); setQuery(''); setNotice(''); }}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="admin-main">
        <Topbar
          section={section}
          query={query}
          onQueryChange={setQuery}
          admin={admin}
          onOpenMenu={() => setMobileMenuOpen(true)}
          onOpenPassword={() => setModal({ type: 'password' })}
          onLogout={logout}
        />

        <main className="admin-content">
          {section !== 'overview' && section !== 'settings' && (
            <div className="admin-mobile-search">
              <SearchInput value={query} onChange={setQuery} placeholder="Filter this page" label="Filter this page" />
            </div>
          )}

          {notice && (
            <Alert variant="success" onDismiss={() => setNotice('')} className="admin-banner-gap">
              {notice}
            </Alert>
          )}

          {pageError && (
            <Alert
              variant="error"
              title="Could not load this section"
              action={<Button variant="secondary" size="sm" onClick={() => loadSection(section)}>Try again</Button>}
              className="admin-banner-gap"
            >
              {pageError}
            </Alert>
          )}

          {showTableSkeleton && <TableSkeleton rows={5} columns={5} />}

          {!showTableSkeleton && (
            <>
              {section === 'overview' && <OverviewPage overview={overview} onNavigate={setSection} />}
              {section === 'products' && (
                <ProductsPage
                  apiBase={API}
                  rows={filteredRows}
                  onCreate={() => openEditor('products')}
                  onEdit={(item) => openEditor('products', item)}
                  onToggleVisibility={toggleProductVisibility}
                  onDelete={(item) => removeRecord(`/api/admin/products/${item.id}`, `Permanently delete ${item.name}? This cannot be undone.`, 'Product deleted permanently.')}
                />
              )}
              {section === 'sellers' && (
                <SellersPage
                  rows={filteredRows}
                  onCreate={() => openEditor('sellers')}
                  onEdit={(item) => openEditor('sellers', item)}
                  onDelete={(item) => removeRecord(`/api/admin/sellers/${item.id}`, `Suspend ${item.display_name}?`, 'Seller suspended.')}
                />
              )}
              {section === 'doctors' && (
                <DoctorsPage
                  rows={filteredRows}
                  onCreate={() => openEditor('doctors')}
                  onEdit={(item) => openEditor('doctors', item)}
                  onDelete={(item) => removeRecord(`/api/admin/doctors/${item.id}`, `Suspend ${item.display_name}?`, 'Clinician suspended.')}
                />
              )}
              {section === 'riders' && (
                <RidersPage
                  rows={filteredRows}
                  onCreate={() => openEditor('riders')}
                  onEdit={(item) => openEditor('riders', item)}
                  onDelete={(item) => removeRecord(`/api/admin/riders/${item.id}`, `Suspend ${item.displayName}?`, 'Delivery rider suspended.')}
                />
              )}
              {section === 'orders' && (
                <OrdersPage
                  rows={filteredRows}
                  riders={riders.filter((rider) => rider.status === 'active')}
                  onStatus={(item, status) => changeStatus(`/api/admin/orders/${item.id}/status`, status, 'Order status updated.')}
                  onAssign={assignRider}
                />
              )}
              {section === 'customers' && (
                <CustomersPage
                  rows={filteredRows}
                  onStatus={(item, status) => changeStatus(`/api/admin/customers/${item.id}`, status, 'Customer account updated.')}
                  onDelete={(item) => removeRecord(`/api/admin/customers/${item.id}`, `Erase ${item.name || 'this customer'} and their retained address/contact details? This is allowed only after open orders are resolved.`, 'Customer contact data erased.')}
                />
              )}
              {section === 'consultation-requests' && (
                <RequestsPage
                  rows={filteredRows}
                  doctors={doctors}
                  onUpdate={(item, status, doctorId) => changeStatus(`/api/admin/consultation-requests/${item.id}`, status, 'Callback request updated.', { doctorId: doctorId || null })}
                  onDelete={(item) => removeRecord(`/api/admin/consultation-requests/${item.id}`, 'Cancel this request and erase its contact details?', 'Callback request contact erased.')}
                />
              )}
              {section === 'safety-reports' && (
                <SafetyReportsPage
                  rows={filteredRows}
                  onUpdate={(item, status, resolutionNote) => changeStatus(`/api/admin/safety-reports/${item.id}`, status, 'Safety report updated.', { resolutionNote })}
                  onDelete={(item) => removeRecord(`/api/admin/safety-reports/${item.id}`, 'Erase the encrypted report details and resolve this report?', 'Safety report details erased.')}
                />
              )}
              {section === 'articles' && (
                <ArticlesPage
                  rows={filteredRows}
                  onCreate={() => openEditor('articles')}
                  onEdit={(item) => openEditor('articles', item)}
                  onDelete={(item) => removeRecord(`/api/admin/articles/${item.id}`, `Archive “${item.title}”?`, 'Article archived.')}
                />
              )}
              {section === 'administrators' && (
                <AdministratorsPage
                  rows={filteredRows}
                  currentAdmin={admin}
                  onCreate={() => openEditor('administrators')}
                  onToggle={toggleAdministrator}
                />
              )}
              {section === 'settings' && (
                <SettingsPage
                  settings={view.settings}
                  onSaveDelivery={(value) => saveSetting('/api/admin/settings/delivery', value, 'Delivery settings saved.')}
                  onSaveSite={(value) => saveSetting('/api/admin/settings/site', value, 'Website settings saved.')}
                />
              )}
              {section === 'audit' && <AuditPage rows={filteredRows} />}
            </>
          )}
        </main>
      </div>

      {modal?.type === 'password' ? (
        <PasswordEditor onSave={changePassword} onClose={() => setModal(null)} />
      ) : modal ? (
        <RecordEditor
          apiBase={API}
          type={modal.type}
          item={modal.item}
          sellers={sellers}
          onSave={saveRecord}
          onClose={() => setModal(null)}
        />
      ) : null}
    </div>
  );
}
