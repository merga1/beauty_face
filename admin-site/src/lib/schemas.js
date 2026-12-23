export const MENU_ITEMS = [
  ['overview', 'Overview', '⌂'],
  ['products', 'Products', '▦'],
  ['orders', 'Orders & payments', '▣'],
  ['customers', 'Customers', '♙'],
  ['sellers', 'Sellers', '◈'],
  ['doctors', 'Clinicians', '✚'],
  ['riders', 'Delivery riders', '⌖'],
  ['consultation-requests', 'Callback requests', '◷'],
  ['safety-reports', 'Safety reports', '⚑'],
  ['articles', 'Website content', '▤'],
  ['administrators', 'Administrators', '♜'],
  ['settings', 'Site settings', '⚙'],
  ['audit', 'Audit log', '≋'],
];

export const PAGE_TITLES = Object.fromEntries(MENU_ITEMS.map(([key, label]) => [key, label]));

export const SINGULAR_LABELS = {
  products: 'product',
  sellers: 'seller',
  doctors: 'doctor',
  riders: 'rider',
  articles: 'article',
  administrators: 'administrator',
};

export function getFields(type, item, sellers = []) {
  if (type === 'products') return [
    { key: 'name', label: 'Product name', required: true },
    { key: 'slug', label: 'URL slug', required: true, hint: 'Lowercase words joined by hyphens.' },
    { key: 'brand', label: 'Brand', required: true },
    { key: 'category', label: 'Category', required: true },
    { key: 'description', label: 'Description', type: 'textarea', required: true },
    { key: 'priceEtb', label: 'Price (ETB)', type: 'number', min: '0', step: '0.01', required: true },
    { key: 'stockCount', label: 'Stock count', type: 'number', min: '0', step: '1', required: true },
    {
      key: 'sellerId',
      label: 'Seller',
      type: 'select',
      options: [['', 'No seller assigned'], ...sellers.map((seller) => [seller.id, seller.display_name])],
    },
    { key: 'skinTypes', label: 'Skin types', hint: 'Comma-separated.' },
    { key: 'concerns', label: 'Concerns', hint: 'Comma-separated.' },
    { key: 'ingredients', label: 'Ingredients', type: 'textarea', hint: 'Comma-separated; preserve label wording.' },
    { key: 'howToUse', label: 'How to use', type: 'textarea' },
    { key: 'warnings', label: 'Warnings', type: 'textarea', hint: 'Comma-separated.' },
    { key: 'expiryInformation', label: 'Lot and expiry information', type: 'textarea' },
    {
      key: 'supplierVerification',
      label: 'Supplier verification',
      type: 'select',
      options: [['pending', 'Pending'], ['verified', 'Verified'], ['rejected', 'Rejected']],
    },
    { key: 'sampleListing', label: 'Sample listing (demo only)', type: 'checkbox' },
    { key: 'published', label: 'Published to storefront', type: 'checkbox' },
  ];

  if (type === 'sellers') return [
    { key: 'displayName', label: 'Seller name', required: true },
    {
      key: 'verificationStatus',
      label: 'Verification status',
      type: 'select',
      options: [['pending', 'Pending'], ['verified', 'Verified'], ['rejected', 'Rejected'], ['suspended', 'Suspended']],
    },
  ];

  if (type === 'doctors') return [
    { key: 'displayName', label: 'Clinician name', required: true },
    {
      key: 'licenseNumber',
      label: 'License number',
      hint: item ? 'Leave blank to keep the stored value.' : 'Encrypted before storage.',
      required: !item,
    },
    { key: 'specialties', label: 'Specialties', hint: 'Comma-separated.' },
    { key: 'languages', label: 'Languages', hint: 'Comma-separated.' },
    {
      key: 'licenseStatus',
      label: 'License status',
      type: 'select',
      options: [['pending', 'Pending'], ['verified', 'Verified'], ['rejected', 'Rejected'], ['suspended', 'Suspended']],
    },
  ];

  if (type === 'riders') return [
    { key: 'displayName', label: 'Rider name', required: true },
    { key: 'phone', label: 'Phone number', type: 'tel', required: true },
    { key: 'vehicleType', label: 'Vehicle type', required: true },
    {
      key: 'status',
      label: 'Status',
      type: 'select',
      options: [['pending', 'Pending'], ['active', 'Active'], ['suspended', 'Suspended']],
    },
  ];

  if (type === 'articles') return [
    { key: 'title', label: 'Title', required: true },
    { key: 'slug', label: 'URL slug', required: true },
    { key: 'excerpt', label: 'Short description', type: 'textarea' },
    { key: 'body', label: 'Article body', type: 'textarea', required: false },
    {
      key: 'language',
      label: 'Language',
      type: 'select',
      options: [['en', 'English'], ['am', 'Amharic'], ['om', 'Afaan Oromoo'], ['ti', 'Tigrinya']],
    },
    {
      key: 'status',
      label: 'Status',
      type: 'select',
      options: [['draft', 'Draft'], ['published', 'Published'], ['archived', 'Archived']],
    },
  ];

  if (type === 'administrators') return [
    { key: 'fullName', label: 'Full name', required: true },
    { key: 'email', label: 'Email', type: 'email', required: true },
    {
      key: 'password',
      label: 'Temporary password',
      type: 'password',
      required: true,
      hint: 'At least 14 characters. Share it securely and ask the new admin to change it after sign-in.',
    },
  ];

  return [];
}

export function toInitial(type, item) {
  if (!item) {
    if (type === 'products') return { category: 'Skincare', supplierVerification: 'pending', skinTypes: '', concerns: '', ingredients: '', warnings: '', stockCount: 0, priceEtb: 0, expiryInformation: 'Expiry details not provided.' };
    if (type === 'sellers') return { verificationStatus: 'pending' };
    if (type === 'doctors') return { licenseStatus: 'pending', specialties: '', languages: 'English' };
    if (type === 'riders') return { vehicleType: 'motorcycle', status: 'pending' };
    if (type === 'articles') return { language: 'en', status: 'draft' };
    return {};
  }
  if (type === 'products') return {
    ...item,
    skinTypes: (item.skin_types || []).join(', '),
    concerns: (item.concerns || []).join(', '),
    ingredients: (item.ingredients || []).join(', '),
    warnings: (item.warnings || []).join(', '),
    howToUse: item.how_to_use,
    expiryInformation: item.expiry_information,
    supplierVerification: item.supplier_verification,
    sampleListing: item.sample_listing,
    published: item.published,
    stockCount: item.stock_count,
  };
  if (type === 'sellers') return { displayName: item.display_name, verificationStatus: item.verification_status };
  if (type === 'doctors') return { displayName: item.display_name, licenseStatus: item.license_status, specialties: (item.specialties || []).join(', '), languages: (item.languages || []).join(', ') };
  if (type === 'riders') return { displayName: item.displayName, phone: item.phone, vehicleType: item.vehicleType, status: item.status };
  if (type === 'articles') return { title: item.title, slug: item.slug, excerpt: item.excerpt, body: item.body, language: item.language, status: item.status };
  return item;
}
