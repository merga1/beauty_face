import { useEffect, useState } from 'react';
import { Alert, Button, DataTable, FormField, StatusPill } from '@shared/components';
import { formatCurrencyEtb, formatDateTime } from '@shared/lib/format.js';
import { MetricCard } from './MetricCard.jsx';
import { PageTitle } from './PageTitle.jsx';

export function OverviewPage({ overview, onNavigate }) {
  return (
    <div className="bf-section-enter">
      <section className="admin-welcome">
        <div>
          <span className="bf-eyebrow">YOUR WORKSPACE, AT A GLANCE</span>
          <h2>Good work starts with a clear view.</h2>
          <p>Review your catalog, orders, verification queues, and the people keeping the platform running.</p>
        </div>
        <Button variant="primary" arrow onClick={() => onNavigate('products')}>Manage catalog</Button>
      </section>

      <section className="metric-grid">
        <MetricCard label="Published products" value={overview.published_products} note={`${overview.products || 0} total listings`} accent="metric-plum" delay={40} />
        <MetricCard label="Open orders" value={overview.open_orders} note={`${overview.orders || 0} orders recorded`} accent="metric-sage" delay={100} />
        <MetricCard label="Active customers" value={overview.customers} note="Customer records linked to orders" accent="metric-peach" delay={160} />
        <MetricCard
          label="Verification queue"
          value={Number(overview.pending_sellers || 0) + Number(overview.pending_doctors || 0)}
          note={`${overview.pending_sellers || 0} sellers · ${overview.pending_doctors || 0} clinicians`}
          accent="metric-yellow"
          delay={220}
        />
      </section>

      <section className="overview-lower">
        <div className="admin-card">
          <div className="admin-card-heading">
            <div>
              <span className="bf-eyebrow">NEEDS ATTENTION</span>
              <h3>Review queues</h3>
            </div>
            <span className="heading-mark" aria-hidden="true">✦</span>
          </div>
          <button type="button" className="queue-row" onClick={() => onNavigate('sellers')}>
            <span className="queue-icon seller-icon" aria-hidden="true">◈</span>
            <span><strong>Seller verification</strong><small>Check supplier details and sourcing</small></span>
            <b>{overview.pending_sellers || 0}</b>
            <i aria-hidden="true">→</i>
          </button>
          <button type="button" className="queue-row" onClick={() => onNavigate('doctors')}>
            <span className="queue-icon doctor-icon" aria-hidden="true">✚</span>
            <span><strong>Clinician licenses</strong><small>Review provider credentials</small></span>
            <b>{overview.pending_doctors || 0}</b>
            <i aria-hidden="true">→</i>
          </button>
          <button type="button" className="queue-row" onClick={() => onNavigate('consultation-requests')}>
            <span className="queue-icon request-icon" aria-hidden="true">◷</span>
            <span><strong>Pilot callback requests</strong><small>Contact requests awaiting review</small></span>
            <b>{overview.callback_requests || 0}</b>
            <i aria-hidden="true">→</i>
          </button>
          <button type="button" className="queue-row" onClick={() => onNavigate('safety-reports')}>
            <span className="queue-icon request-icon" aria-hidden="true">⚑</span>
            <span><strong>Product-safety reports</strong><small>New, escalated, or in-review</small></span>
            <b>{overview.safety_reports || 0}</b>
            <i aria-hidden="true">→</i>
          </button>
        </div>

        <div className="admin-card quick-card">
          <div className="admin-card-heading">
            <div>
              <span className="bf-eyebrow">QUICK ACTIONS</span>
              <h3>What would you like to do?</h3>
            </div>
          </div>
          <button type="button" className="quick-action" onClick={() => onNavigate('products')}>
            <span aria-hidden="true">＋</span>
            <div><strong>Add a product</strong><small>Create or update a catalog listing</small></div>
            <i aria-hidden="true">→</i>
          </button>
          <button type="button" className="quick-action" onClick={() => onNavigate('articles')}>
            <span aria-hidden="true">▤</span>
            <div><strong>Publish an article</strong><small>Update the public education section</small></div>
            <i aria-hidden="true">→</i>
          </button>
          <button type="button" className="quick-action" onClick={() => onNavigate('administrators')}>
            <span aria-hidden="true">♜</span>
            <div><strong>Invite an administrator</strong><small>Grant platform management access</small></div>
            <i aria-hidden="true">→</i>
          </button>
        </div>
      </section>

      <Alert variant="info" className="admin-footnote">
        Demo products remain marked as unverified until you review the real supplier and label evidence. Chapa payments are confirmed through server verification.
      </Alert>
    </div>
  );
}

export function ProductsPage({ apiBase, rows, onCreate, onEdit, onToggleVisibility, onDelete }) {
  const columns = [
    {
      key: 'image',
      label: 'Image',
      render: (item) => (
        <div className="product-thumb-wrap">
          {item.image_url
            ? <img src={`${apiBase}${item.image_url}`} alt={item.name} className="product-thumb" />
            : <span className="product-thumb-placeholder" aria-hidden="true">🖼</span>}
        </div>
      ),
    },
    {
      key: 'product',
      label: 'Product',
      render: (item) => (
        <>
          <strong>{item.name}</strong>
          <small>{item.brand} · {item.slug}{item.sample_listing ? ' · demo' : ''}</small>
        </>
      ),
    },
    { key: 'category', label: 'Category', render: (item) => item.category },
    { key: 'price', label: 'Price', render: (item) => formatCurrencyEtb(item.price_cents) },
    { key: 'stock', label: 'Stock', render: (item) => item.stock_count },
    { key: 'supplier', label: 'Supplier', render: (item) => <StatusPill status={item.supplier_verification} /> },
    { key: 'visibility', label: 'Visibility', render: (item) => <StatusPill status={item.published ? 'published' : 'draft'} /> },
    {
      key: 'actions',
      label: '',
      className: 'row-actions',
      render: (item) => (
        <div className="row-actions-group">
          <button type="button" onClick={() => onEdit(item)}>Edit</button>
          <button type="button" onClick={() => onToggleVisibility(item)}>{item.published ? 'Unpublish' : 'Publish'}</button>
          <button type="button" className="danger-link" onClick={() => onDelete(item)}>Delete</button>
        </div>
      ),
    },
  ];

  return (
    <div className="bf-section-enter">
      <PageTitle
        kicker="CATALOG MANAGEMENT"
        title="Products"
        subtitle="Control product information, stock, verification, and storefront visibility."
        action={<Button variant="primary" onClick={onCreate}>＋ Add product</Button>}
      />
      <DataTable columns={columns} rows={rows} emptyIcon="▦" emptyTitle="No products yet" />
    </div>
  );
}

export function SellersPage({ rows, onCreate, onEdit, onDelete }) {
  const columns = [
    {
      key: 'seller',
      label: 'Seller',
      render: (item) => (
        <>
          <strong>{item.display_name}</strong>
          <small>{item.is_demo ? 'Demo catalog' : item.id}</small>
        </>
      ),
    },
    { key: 'status', label: 'Verification', render: (item) => <StatusPill status={item.verification_status} /> },
    { key: 'products', label: 'Products', render: (item) => item.product_count },
    { key: 'added', label: 'Added', render: (item) => formatDateTime(item.created_at) },
    {
      key: 'actions',
      label: '',
      className: 'row-actions',
      render: (item) => (
        <div className="row-actions-group">
          <button type="button" onClick={() => onEdit(item)}>Edit</button>
          <button type="button" className="danger-link" onClick={() => onDelete(item)}>Suspend</button>
        </div>
      ),
    },
  ];

  return (
    <div className="bf-section-enter">
      <PageTitle
        kicker="PARTNER MANAGEMENT"
        title="Sellers"
        subtitle="Review supplier status and the listings connected to each seller."
        action={<Button variant="primary" onClick={onCreate}>＋ Add seller</Button>}
      />
      <DataTable columns={columns} rows={rows} emptyIcon="◈" emptyTitle="No sellers yet" />
    </div>
  );
}

export function DoctorsPage({ rows, onCreate, onEdit, onDelete }) {
  const columns = [
    {
      key: 'doctor',
      label: 'Clinician',
      render: (item) => (
        <>
          <strong>{item.display_name}</strong>
          <small>{formatDateTime(item.created_at)}</small>
        </>
      ),
    },
    { key: 'license', label: 'License ref', render: (item) => item.licenseMasked || 'Not available' },
    { key: 'specialties', label: 'Specialties', render: (item) => (item.specialties || []).join(', ') || '—' },
    { key: 'languages', label: 'Languages', render: (item) => (item.languages || []).join(', ') || '—' },
    { key: 'status', label: 'License status', render: (item) => <StatusPill status={item.license_status} /> },
    {
      key: 'actions',
      label: '',
      className: 'row-actions',
      render: (item) => (
        <div className="row-actions-group">
          <button type="button" onClick={() => onEdit(item)}>Edit</button>
          <button type="button" className="danger-link" onClick={() => onDelete(item)}>Suspend</button>
        </div>
      ),
    },
  ];

  return (
    <div className="bf-section-enter">
      <PageTitle
        kicker="CLINICAL PARTNERS"
        title="Clinicians"
        subtitle="Track license review. A verified profile does not create appointment availability by itself."
        action={<Button variant="primary" onClick={onCreate}>＋ Add clinician</Button>}
      />
      <DataTable columns={columns} rows={rows} emptyIcon="✚" emptyTitle="No clinicians yet" />
    </div>
  );
}

function RiderAssignment({ item, riders, onAssign }) {
  const [riderId, setRiderId] = useState(item.riderId || '');
  useEffect(() => { setRiderId(item.riderId || ''); }, [item.id, item.riderId]);
  return (
    <div className="rider-assignment">
      <select className="inline-select" aria-label="Choose delivery rider" value={riderId} onChange={(event) => setRiderId(event.target.value)}>
        <option value="">Assign rider…</option>
        {riders.map((rider) => <option key={rider.id} value={rider.id}>{rider.displayName}</option>)}
      </select>
      <button type="button" disabled={!riderId} onClick={() => onAssign(item, riderId)}>
        {item.riderId ? 'Reassign' : 'Assign'}
      </button>
    </div>
  );
}

export function OrdersPage({ rows, riders, onStatus, onAssign }) {
  const nextStatus = { paid: ['preparing'], preparing: ['dispatched'], dispatched: ['delivered'] };

  const columns = [
    {
      key: 'order',
      label: 'Order',
      render: (item) => (
        <>
          <strong>#{item.id.slice(0, 8).toUpperCase()}</strong>
          <small>{item.items?.map((line) => `${line.quantity} × ${line.name}`).join(', ') || 'No line items'}</small>
        </>
      ),
    },
    {
      key: 'customer',
      label: 'Customer / delivery',
      render: (item) => (
        <>
          <strong>{item.customerName}</strong>
          <small>{item.customerPhone || 'Contact erased'}</small>
          <small>{item.delivery ? `${item.delivery.city}, ${item.delivery.subcity}, Woreda ${item.delivery.woreda} · ${item.delivery.landmark}` : 'Delivery details erased'}</small>
        </>
      ),
    },
    { key: 'total', label: 'Total', render: (item) => formatCurrencyEtb(item.totalCents) },
    {
      key: 'payment',
      label: 'Payment',
      render: (item) => (
        <>
          <StatusPill status={item.paymentStatus || 'unknown'} />
          <small className="table-subline">{item.merchantReference || '—'}</small>
        </>
      ),
    },
    {
      key: 'fulfillment',
      label: 'Fulfillment',
      render: (item) => (
        <>
          <StatusPill status={item.status} />
          <small>{item.riderName ? `Rider: ${item.riderName} · ${item.deliveryStatus}` : 'No rider assigned'}</small>
        </>
      ),
    },
    { key: 'placed', label: 'Placed', render: (item) => formatDateTime(item.createdAt) },
    {
      key: 'actions',
      label: 'Actions',
      render: (item) => (
        <div className="stacked-actions">
          {nextStatus[item.status]?.length ? (
            <select
              className="inline-select"
              value=""
              aria-label="Update fulfillment status"
              onChange={(event) => event.target.value && onStatus(item, event.target.value)}
            >
              <option value="">Update status…</option>
              {nextStatus[item.status].map((status) => <option key={status}>{status}</option>)}
            </select>
          ) : null}
          {(item.status === 'preparing' || (item.status === 'dispatched' && (!item.deliveryStatus || item.deliveryStatus === 'assigned'))) && riders.length > 0 && (
            <RiderAssignment item={item} riders={riders} onAssign={onAssign} />
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="bf-section-enter">
      <PageTitle
        kicker="FULFILLMENT & RECONCILIATION"
        title="Orders and payments"
        subtitle="Payment state is read-only here and comes from Chapa verification. Move paid orders through fulfillment."
      />
      <DataTable columns={columns} rows={rows} emptyIcon="▣" emptyTitle="No orders yet" emptyDescription="Orders placed through checkout will appear here." />
      <Alert variant="info" className="admin-footnote">
        Payment status can only be changed by verified Chapa events. Refund controls are withheld until a verified refund flow is connected.
      </Alert>
    </div>
  );
}

export function RidersPage({ rows, onCreate, onEdit, onDelete }) {
  const columns = [
    {
      key: 'rider',
      label: 'Rider',
      render: (item) => (
        <>
          <strong>{item.displayName}</strong>
          <small>{item.id}</small>
        </>
      ),
    },
    { key: 'phone', label: 'Phone', render: (item) => item.phone },
    { key: 'vehicle', label: 'Vehicle', render: (item) => item.vehicleType },
    { key: 'status', label: 'Status', render: (item) => <StatusPill status={item.status} /> },
    { key: 'added', label: 'Added', render: (item) => formatDateTime(item.createdAt) },
    {
      key: 'actions',
      label: '',
      className: 'row-actions',
      render: (item) => (
        <div className="row-actions-group">
          <button type="button" onClick={() => onEdit(item)}>Edit</button>
          <button type="button" className="danger-link" onClick={() => onDelete(item)}>Suspend</button>
        </div>
      ),
    },
  ];

  return (
    <div className="bf-section-enter">
      <PageTitle
        kicker="FULFILLMENT TEAM"
        title="Delivery riders"
        subtitle="Add and manage rider records. Only active riders can be assigned to prepared orders."
        action={<Button variant="primary" onClick={onCreate}>＋ Add rider</Button>}
      />
      <DataTable columns={columns} rows={rows} emptyIcon="⌖" emptyTitle="No delivery riders yet" />
    </div>
  );
}

function SafetyReportActions({ item, onUpdate }) {
  const [status, setStatus] = useState(item.status);
  const [resolutionNote, setResolutionNote] = useState(item.resolutionNote || '');
  useEffect(() => {
    setStatus(item.status);
    setResolutionNote(item.resolutionNote || '');
  }, [item.id, item.status, item.resolutionNote]);

  return (
    <div className="stacked-actions">
      <select className="inline-select" value={status} onChange={(event) => setStatus(event.target.value)}>
        <option value="new">New</option>
        <option value="in_review">In review</option>
        <option value="escalated">Escalated</option>
        <option value="resolved">Resolved</option>
      </select>
      <input
        className="inline-input"
        aria-label="Resolution note"
        placeholder="Resolution note"
        maxLength={2000}
        value={resolutionNote}
        onChange={(event) => setResolutionNote(event.target.value)}
      />
      <button type="button" onClick={() => onUpdate(item, status, resolutionNote)}>Save review</button>
    </div>
  );
}

export function SafetyReportsPage({ rows, onUpdate, onDelete }) {
  const columns = [
    { key: 'received', label: 'Received', render: (item) => formatDateTime(item.createdAt) },
    { key: 'type', label: 'Report', render: (item) => <StatusPill status={item.reportType} /> },
    {
      key: 'target',
      label: 'Product / order',
      render: (item) => (
        <>
          <strong>{item.productName || 'No product selected'}</strong>
          <small>{item.orderId ? `Order ${item.orderId.slice(0, 8)}` : 'No order reference'}</small>
        </>
      ),
    },
    {
      key: 'details',
      label: 'Details & contact',
      render: (item) => (
        <div className="report-detail">
          <strong>{item.details || 'Details erased'}</strong>
          <small>{item.name || item.phone ? `${item.name || ''} ${item.phone || ''}`.trim() : 'No contact provided'}</small>
        </div>
      ),
    },
    { key: 'review', label: 'Review', render: (item) => <SafetyReportActions item={item} onUpdate={onUpdate} /> },
    {
      key: 'actions',
      label: '',
      className: 'row-actions',
      render: (item) => (
        <div className="row-actions-group">
          <button type="button" className="danger-link" onClick={() => onDelete(item)}>Erase details</button>
        </div>
      ),
    },
  ];

  return (
    <div className="bf-section-enter">
      <PageTitle
        kicker="PRODUCT SAFETY"
        title="Safety reports"
        subtitle="Review product quality, labeling, counterfeit, and reaction concerns. Keep investigation notes factual."
      />
      <DataTable columns={columns} rows={rows} emptyIcon="⚑" emptyTitle="No safety reports" emptyDescription="Submitted product-safety concerns will appear here." />
    </div>
  );
}

export function CustomersPage({ rows, onStatus, onDelete }) {
  const columns = [
    {
      key: 'customer',
      label: 'Customer',
      render: (item) => (
        <>
          <strong>{item.name || 'Deleted customer'}</strong>
          <small>{formatDateTime(item.createdAt)}</small>
        </>
      ),
    },
    { key: 'phone', label: 'Contact', render: (item) => item.phone || 'Erased' },
    { key: 'orders', label: 'Orders', render: (item) => item.orderCount },
    { key: 'last', label: 'Last order', render: (item) => formatDateTime(item.latestOrderAt) },
    { key: 'status', label: 'Account status', render: (item) => <StatusPill status={item.status} /> },
    {
      key: 'actions',
      label: '',
      className: 'row-actions',
      render: (item) => item.status !== 'deleted' ? (
        <div className="row-actions-group">
          <button type="button" onClick={() => onStatus(item, item.status === 'active' ? 'suspended' : 'active')}>
            {item.status === 'active' ? 'Suspend' : 'Reactivate'}
          </button>
          <button type="button" className="danger-link" onClick={() => onDelete(item)}>Erase</button>
        </div>
      ) : null,
    },
  ];

  return (
    <div className="bf-section-enter">
      <PageTitle
        kicker="CUSTOMER RECORDS"
        title="Customers"
        subtitle="Guest checkout creates encrypted customer records. Account erasure is blocked while an order is active."
      />
      <DataTable columns={columns} rows={rows} emptyIcon="♙" emptyTitle="No customers yet" emptyDescription="Customer records are created when guests place orders." />
    </div>
  );
}

function RequestActions({ item, doctors, onUpdate, onDelete }) {
  const [status, setStatus] = useState(item.status);
  const [doctorId, setDoctorId] = useState(item.doctor_id || '');
  useEffect(() => {
    setStatus(item.status);
    setDoctorId(item.doctor_id || '');
  }, [item.id, item.status, item.doctor_id]);

  return (
    <div className="stacked-actions">
      <select className="inline-select" value={status} onChange={(event) => setStatus(event.target.value)}>
        <option value="pilot_waitlist">Waitlist</option>
        <option value="requested">Requested</option>
        <option value="scheduled">Scheduled</option>
        <option value="completed">Completed</option>
        <option value="cancelled">Cancelled</option>
      </select>
      {doctors.length > 0 && (
        <select className="inline-select" value={doctorId} onChange={(event) => setDoctorId(event.target.value)}>
          <option value="">Unassigned</option>
          {doctors.map((doctor) => <option key={doctor.id} value={doctor.id}>{doctor.display_name}</option>)}
        </select>
      )}
      <div className="row-actions-group">
        <button type="button" onClick={() => onUpdate(item, status, doctorId)}>Save</button>
        <button type="button" className="danger-link" onClick={() => onDelete(item)}>Erase</button>
      </div>
    </div>
  );
}

export function RequestsPage({ rows, doctors, onUpdate, onDelete }) {
  const columns = [
    {
      key: 'contact',
      label: 'Contact',
      render: (item) => (
        <>
          <strong>{item.name || 'Contact erased'}</strong>
          <small>{item.phone || '—'}</small>
        </>
      ),
    },
    { key: 'city', label: 'City', render: (item) => item.city },
    { key: 'pref', label: 'Preference', render: (item) => item.preferred_mode },
    { key: 'doctor', label: 'Assigned clinician', render: (item) => item.doctor_name || '—' },
    { key: 'status', label: 'Status', render: (item) => <StatusPill status={item.status} /> },
    { key: 'received', label: 'Received', render: (item) => formatDateTime(item.created_at) },
    {
      key: 'actions',
      label: '',
      className: 'row-actions',
      render: (item) => <RequestActions item={item} doctors={doctors} onUpdate={onUpdate} onDelete={onDelete} />,
    },
  ];

  return (
    <div className="bf-section-enter">
      <PageTitle
        kicker="CLINICAL PILOT"
        title="Callback requests"
        subtitle="These are waitlist callbacks, not confirmed appointments. Do not collect clinical notes here."
      />
      <DataTable columns={columns} rows={rows} emptyIcon="◷" emptyTitle="No callback requests yet" />
    </div>
  );
}

export function ArticlesPage({ rows, onCreate, onEdit, onDelete }) {
  const columns = [
    {
      key: 'article',
      label: 'Article',
      render: (item) => (
        <>
          <strong>{item.title}</strong>
          <small>/{item.slug} · {item.excerpt}</small>
        </>
      ),
    },
    { key: 'language', label: 'Language', render: (item) => item.language.toUpperCase() },
    { key: 'status', label: 'Status', render: (item) => <StatusPill status={item.status} /> },
    { key: 'updated', label: 'Updated', render: (item) => formatDateTime(item.updated_at) },
    {
      key: 'actions',
      label: '',
      className: 'row-actions',
      render: (item) => (
        <div className="row-actions-group">
          <button type="button" onClick={() => onEdit(item)}>Edit</button>
          <button type="button" className="danger-link" onClick={() => onDelete(item)}>Archive</button>
        </div>
      ),
    },
  ];

  return (
    <div className="bf-section-enter">
      <PageTitle
        kicker="PUBLIC WEBSITE CONTENT"
        title="Education articles"
        subtitle="Draft, edit, translate, publish, and archive the public skin-safety content."
        action={<Button variant="primary" onClick={onCreate}>＋ Write article</Button>}
      />
      <DataTable columns={columns} rows={rows} emptyIcon="▤" emptyTitle="No articles yet" />
    </div>
  );
}

export function AdministratorsPage({ rows, currentAdmin, onCreate, onToggle }) {
  const columns = [
    {
      key: 'admin',
      label: 'Administrator',
      render: (item) => (
        <>
          <strong>{item.full_name}{item.id === currentAdmin.id ? ' · You' : ''}</strong>
          <small>{item.email}</small>
        </>
      ),
    },
    { key: 'login', label: 'Last sign-in', render: (item) => formatDateTime(item.last_login_at) },
    { key: 'created', label: 'Created', render: (item) => formatDateTime(item.created_at) },
    { key: 'access', label: 'Access', render: (item) => <StatusPill status={item.is_active ? 'active' : 'suspended'} /> },
    {
      key: 'actions',
      label: '',
      className: 'row-actions',
      render: (item) => item.id !== currentAdmin.id ? (
        <div className="row-actions-group">
          <button type="button" onClick={() => onToggle(item, !item.is_active)}>
            {item.is_active ? 'Deactivate' : 'Activate'}
          </button>
        </div>
      ) : null,
    },
  ];

  return (
    <div className="bf-section-enter">
      <PageTitle
        kicker="ACCESS CONTROL"
        title="Administrators"
        subtitle="Every active administrator has full platform access. Deactivated accounts lose all active sessions."
        action={<Button variant="primary" onClick={onCreate}>＋ Add administrator</Button>}
      />
      <DataTable columns={columns} rows={rows} emptyIcon="♜" emptyTitle="No administrators found" />
    </div>
  );
}

export function AuditPage({ rows }) {
  const columns = [
    { key: 'time', label: 'Time', render: (item) => formatDateTime(item.created_at) },
    {
      key: 'admin',
      label: 'Administrator',
      render: (item) => (
        <>
          <strong>{item.admin_name || 'Removed admin'}</strong>
          <small>{item.admin_email || '—'}</small>
        </>
      ),
    },
    { key: 'action', label: 'Action', render: (item) => <StatusPill status={item.action} /> },
    {
      key: 'record',
      label: 'Record',
      render: (item) => (
        <>
          {item.resource_type}
          <small>{item.resource_id || '—'}</small>
        </>
      ),
    },
    {
      key: 'details',
      label: 'Details',
      render: (item) => <span className="audit-details">{JSON.stringify(item.details)}</span>,
    },
  ];

  return (
    <div className="bf-section-enter">
      <PageTitle
        kicker="ACCOUNTABILITY"
        title="Audit log"
        subtitle="Recent administrator actions. Contact information and passwords are excluded from event details."
      />
      <DataTable columns={columns} rows={rows} emptyIcon="≋" emptyTitle="No audit events yet" />
    </div>
  );
}

export function SettingsPage({ settings, onSaveDelivery, onSaveSite }) {
  const delivery = settings?.delivery || {};
  const site = settings?.site || {};
  const [cities, setCities] = useState((delivery.deliveryCities || []).join(', '));
  const [fees, setFees] = useState(() => Object.entries(delivery.deliveryFeesCents || {}).map(([city, cents]) => `${city}: ${Number(cents) / 100}`).join('\n'));
  const [announcement, setAnnouncement] = useState(site.announcement || '');
  const [supportPhone, setSupportPhone] = useState(site.supportPhone || '');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!settings) return;
    setCities((delivery.deliveryCities || []).join(', '));
    setFees(Object.entries(delivery.deliveryFeesCents || {}).map(([city, cents]) => `${city}: ${Number(cents) / 100}`).join('\n'));
    setAnnouncement(site.announcement || '');
    setSupportPhone(site.supportPhone || '');
  }, [settings]);

  const saveDelivery = async (event) => {
    event.preventDefault();
    setError('');
    const deliveryCities = cities.split(',').map((city) => city.trim()).filter(Boolean);
    const deliveryFeesCents = {};
    for (const line of fees.split('\n').filter((entry) => entry.trim())) {
      const separator = line.lastIndexOf(':');
      if (separator < 1) { setError('Enter one fee per line as City: amount in ETB.'); return; }
      const city = line.slice(0, separator).trim();
      const fee = Number(line.slice(separator + 1).trim());
      if (!Number.isFinite(fee) || fee < 0) { setError(`Enter a valid fee for ${city}.`); return; }
      deliveryFeesCents[city] = Math.round(fee * 100);
    }
    if (deliveryCities.some((city) => deliveryFeesCents[city] === undefined)) {
      setError('Add a delivery fee for every city.');
      return;
    }
    try { await onSaveDelivery({ deliveryCities, deliveryFeesCents }); } catch (requestError) { setError(requestError.message); }
  };

  const saveSite = async (event) => {
    event.preventDefault();
    setError('');
    try { await onSaveSite({ announcement, supportPhone }); } catch (requestError) { setError(requestError.message); }
  };

  return (
    <div className="bf-section-enter">
      <PageTitle
        kicker="STOREFRONT CONFIGURATION"
        title="Site settings"
        subtitle="Manage the announcement, support contact, delivery cities, and fee estimates shown at checkout."
      />
      {!settings && (
        <Alert variant="info">Settings are loading. If they do not appear, use Try again.</Alert>
      )}
      {settings && (
        <div className="settings-grid">
          <form className="admin-card settings-form" onSubmit={saveDelivery}>
            <div className="admin-card-heading">
              <div><span className="bf-eyebrow">CHECKOUT</span><h3>Delivery areas and fees</h3></div>
            </div>
            <FormField label="Delivery cities" value={cities} onChange={(event) => setCities(event.target.value)} placeholder="Addis Ababa, Adama" hint="Comma-separated city names. Customers can select only these cities." />
            <FormField label="Fees (ETB, one per line)" type="textarea" rows={5} value={fees} onChange={(event) => setFees(event.target.value)} placeholder={'Addis Ababa: 500\nAdama: 700'} hint="Include every city using the exact same spelling. Amounts are saved in cents." />
            <Button type="submit" variant="primary">Save delivery settings</Button>
          </form>

          <form className="admin-card settings-form" onSubmit={saveSite}>
            <div className="admin-card-heading">
              <div><span className="bf-eyebrow">PUBLIC WEBSITE</span><h3>Announcement and support</h3></div>
            </div>
            <FormField label="Announcement banner" maxLength={180} value={announcement} onChange={(event) => setAnnouncement(event.target.value)} required />
            <FormField label="Support phone (optional)" type="tel" maxLength={40} value={supportPhone} onChange={(event) => setSupportPhone(event.target.value)} placeholder="+251 …" />
            <Button type="submit" variant="primary">Save website settings</Button>
          </form>
        </div>
      )}
      {error && <Alert variant="error" className="settings-error">{error}</Alert>}
      <Alert variant="info" className="admin-footnote">
        Delivery charges are estimates. Keep fees and supported areas current with your actual fulfillment arrangements.
      </Alert>
    </div>
  );
}
