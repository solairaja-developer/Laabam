// Seed data & lookup options for the Products module screens.

export const GST_RATES = [
  { value: '0', label: '0% (Exempt / Nil)' },
  { value: '5', label: '5% GST' },
  { value: '12', label: '12% GST' },
  { value: '18', label: '18% GST' },
  { value: '28', label: '28% GST' },
]

export const HSN_CODES = [
  { code: '1101', label: '1101 — Wheat or meslin flour' },
  { code: '1006', label: '1006 — Rice' },
  { code: '3401', label: '3401 — Soap & organic surface-active products' },
  { code: '3923', label: '3923 — Articles for conveyance or packing of goods' },
  { code: '8471', label: '8471 — Automatic data processing machines' },
  { code: '8517', label: '8517 — Telephone sets & communication apparatus' },
]

export const SAC_CODES = [
  { code: '998314', label: '998314 — IT design & development services' },
  { code: '998311', label: '998311 — Management consulting services' },
  { code: '998719', label: '998719 — Maintenance & repair services' },
  { code: '999293', label: '999293 — Commercial training & coaching services' },
]

export const VENDORS = [
  { id: 'v1', name: 'Walk-in Vendor' },
  { id: 'v2', name: 'Sri Murugan Agro Traders' },
  { id: 'v3', name: 'Kaveri Wholesale Supplies' },
  { id: 'v4', name: 'Apex Industrial Distributors' },
]

export const COMMISSION_RULES = [
  'No commission',
  'Percentage of the line',
  'Fixed amount per line',
]

export const STOCK_IN_REASONS = [
  'Purchase / Receipt',
  'Opening Stock',
  'Customer Return',
  'Transfer In',
  'Physical Count',
  'Other',
]

export const STOCK_OUT_REASONS = [
  'Consumption / Kitchen Use',
  'Wastage / Spoilage',
  'Damage',
  'Transfer Out',
  'Physical Count',
  'Other',
]

export const ADJUSTMENT_REASONS = [
  ...new Set([...STOCK_IN_REASONS, ...STOCK_OUT_REASONS]),
]

export const WAREHOUSE_TYPES = ['Main Warehouse', 'Branch', 'Transit', 'Cold Storage']
export const LOCATION_TYPES = ['Rack', 'Shelf', 'Bin', 'Zone']
export const TEMPERATURE_ZONES = ['Ambient (Normal)', 'Cool (15-20°C)', 'Chilled (2-8°C)', 'Frozen (-18°C)']
export const INDIAN_STATES = ['Tamil Nadu', 'Karnataka', 'Kerala', 'Maharashtra', 'Delhi', 'Gujarat', 'Telangana', 'Andhra Pradesh']

export const INITIAL_CATEGORIES = [
  { id: 'cat-1', name: 'Groceries & Grains', parentId: '', description: 'Staples, flours, rice and pulses', displayOrder: 1, active: true },
  { id: 'cat-2', name: 'Agricultural Products', parentId: '', description: 'Farm inputs and produce', displayOrder: 2, active: true },
  { id: 'cat-3', name: 'Chemicals', parentId: '', description: 'Industrial & cleaning chemicals', displayOrder: 3, active: true },
  { id: 'cat-4', name: 'IT & Consulting Services', parentId: '', description: 'Software, training and support packages', displayOrder: 4, active: true },
]

export const INITIAL_BRANDS = [
  { id: 'brd-1', name: 'Laabam Fresh', description: 'In-house staple & grocery brand', active: true },
  { id: 'brd-2', name: 'Aashirvaad', description: 'Packaged wheat flour & spices', active: true },
  { id: 'brd-3', name: 'Kaveri', description: 'Regional agro & grain brand', active: true },
]

export const INITIAL_UNITS = [
  { id: 'unt-1', name: 'Kilogram', shortName: 'kg', type: 'Product', decimalPlaces: 3, active: true },
  { id: 'unt-2', name: 'Dozen', shortName: 'doz', type: 'Product', decimalPlaces: 0, active: true },
  { id: 'unt-3', name: 'Piece', shortName: 'pcs', type: 'Both', decimalPlaces: 0, active: true },
  { id: 'unt-4', name: 'Hour', shortName: 'hr', type: 'Service', decimalPlaces: 2, active: true },
  { id: 'unt-5', name: 'Session', shortName: 'sess', type: 'Service', decimalPlaces: 0, active: true },
]

export const INITIAL_MANUFACTURERS = [
  {
    id: 'mfg-1',
    name: 'Madurai Grain Mills Pvt Ltd',
    code: 'MFG-001',
    contactPerson: 'Senthil Kumar',
    email: 'orders@maduraigrains.in',
    phone: '0452-2410900',
    mobile: '+91 98765 43210',
    address: '42 Industrial Estate, Kappalur',
    city: 'Madurai',
    state: 'Tamil Nadu',
    pincode: '625008',
    gstin: '33AABCM1234F1Z5',
    pan: 'AABCM1234F',
    website: 'https://maduraigrains.in',
    notes: 'Primary flour & grain supplier',
    active: true,
  },
  {
    id: 'mfg-2',
    name: 'Coimbatore Packaging Co',
    code: 'MFG-002',
    contactPerson: 'Priya Nair',
    email: 'sales@cbe-pack.com',
    phone: '0422-2548800',
    mobile: '+91 98422 11223',
    address: '18 Avinashi Road',
    city: 'Coimbatore',
    state: 'Tamil Nadu',
    pincode: '641018',
    gstin: '33AABCC9876K1Z2',
    pan: 'AABCC9876K',
    website: 'https://cbe-pack.com',
    notes: 'Bulk corrugated & pouch packaging',
    active: true,
  },
]

export const INITIAL_ATTRIBUTES = [
  { id: 'attr-1', name: 'Size', slug: 'size', displayType: 'Dropdown', sortOrder: 1, active: true },
  { id: 'attr-2', name: 'Color', slug: 'color', displayType: 'Swatch', sortOrder: 2, active: true },
  { id: 'attr-3', name: 'Material', slug: 'material', displayType: 'Button', sortOrder: 3, active: true },
]

export const INITIAL_WAREHOUSES = [
  {
    id: 'wh-1',
    name: 'Main Warehouse',
    code: 'WH-001',
    type: 'Main Warehouse',
    state: 'Tamil Nadu',
    city: 'Madurai',
    area: 'KK Nagar',
    pincode: '625020',
    streetAddress: '120 Lake View Road',
    capacitySqft: 5000,
    managerName: 'John Doe',
    managerEmail: 'manager@example.com',
    managerPhone: '+91 98765 43210',
    notes: 'Central dispatch hub',
    isPrimary: true,
    active: true,
  },
  {
    id: 'wh-2',
    name: 'Chennai Branch Store',
    code: 'WH-002',
    type: 'Branch',
    state: 'Tamil Nadu',
    city: 'Chennai',
    area: 'Guindy',
    pincode: '600032',
    streetAddress: '45 SIDCO Industrial Estate',
    capacitySqft: 2400,
    managerName: 'Aravind Raj',
    managerEmail: 'chennai.wh@example.com',
    managerPhone: '+91 98401 22334',
    notes: 'North TN fulfillment',
    isPrimary: false,
    active: true,
  },
]

export const INITIAL_STOCK_LOCATIONS = [
  {
    id: 'loc-1',
    warehouseId: 'wh-1',
    name: 'Rack A1',
    code: 'LOC-001',
    type: 'Rack',
    temperatureZone: 'Ambient (Normal)',
    aisle: 'A',
    row: '1',
    level: '1',
    barcode: 'LOC123456789',
    capacity: 100,
    description: 'Dry grains & flour section',
    active: true,
  },
  {
    id: 'loc-2',
    warehouseId: 'wh-1',
    name: 'Bin B2',
    code: 'LOC-002',
    type: 'Bin',
    temperatureZone: 'Cool (15-20°C)',
    aisle: 'B',
    row: '2',
    level: '1',
    barcode: 'LOC987654321',
    capacity: 250,
    description: 'Small packaged SKUs',
    active: true,
  },
]

export const INITIAL_PRODUCTS = [
  {
    id: 'prd-1',
    type: 'Product',
    name: 'Atta (Whole Wheat Flour)',
    invoiceName: 'Atta (Whole Wheat Flour)',
    sku: 'ATTA-1KG',
    barcode: '8834921523335',
    categoryId: 'cat-1',
    brandId: 'brd-2',
    manufacturerId: 'mfg-1',
    unitId: 'unt-1',
    active: true,
    description: 'Stone-ground chakki fresh whole wheat flour.',
    images: [],
    forSelling: true,
    forBuying: true,
    allowPrioritySales: true,
    allowSecondarySales: false,
    purchasePrice: 42,
    mrpEnabled: true,
    mrp: 58,
    sellingPrice: 52,
    discountValue: 0,
    discountType: '%',
    vendors: [
      { id: 'vp-1', vendorId: 'v2', preferred: true, price: 42, currency: 'INR (₹)', vendorSku: 'SMA-ATTA', leadTime: 2, moq: 25, notes: 'Bulk 25kg sacks' },
    ],
    cessPercent: 0,
    hsnSacCode: '1101',
    gstRate: '5',
    taxMode: 'Exclude Tax',
    commissionType: 'No commission',
    trackInventory: true,
    trackImei: false,
    warehouseId: 'wh-1',
    locationId: 'loc-1',
    openingStock: 120,
    openingStockValue: 5040,
    currentStock: 120,
    minStock: 40,
    maxStock: 500,
    lowStockAlert: 50,
    showInOnlineStore: true,
    minAppQty: '1',
    stepAppQty: '1',
    lastMovementDays: 4,
  },
  {
    id: 'prd-2',
    type: 'Product',
    name: 'Ponni Raw Rice (25kg)',
    invoiceName: 'Ponni Raw Rice 25kg Bag',
    sku: 'RICE-PN25',
    barcode: '8834921523342',
    categoryId: 'cat-1',
    brandId: 'brd-3',
    manufacturerId: 'mfg-1',
    unitId: 'unt-1',
    active: true,
    description: 'Aged Thanjavur Ponni raw rice.',
    images: [],
    forSelling: true,
    forBuying: true,
    allowPrioritySales: false,
    allowSecondarySales: true,
    purchasePrice: 58,
    mrpEnabled: true,
    mrp: 75,
    sellingPrice: 68,
    discountValue: 2,
    discountType: '%',
    vendors: [],
    cessPercent: 0,
    hsnSacCode: '1006',
    gstRate: '5',
    taxMode: 'Include Tax',
    commissionType: 'No commission',
    trackInventory: true,
    trackImei: false,
    warehouseId: 'wh-1',
    locationId: 'loc-1',
    openingStock: 18,
    openingStockValue: 1044,
    currentStock: 18,
    minStock: 30,
    maxStock: 300,
    lowStockAlert: 30,
    showInOnlineStore: true,
    minAppQty: '',
    stepAppQty: '',
    lastMovementDays: 12,
  },
  {
    id: 'prd-3',
    type: 'Product',
    name: 'Industrial Degreaser 5L',
    invoiceName: 'Industrial Degreaser 5L Can',
    sku: 'CHEM-DG05',
    barcode: '8834921523359',
    categoryId: 'cat-3',
    brandId: 'brd-1',
    manufacturerId: 'mfg-2',
    unitId: 'unt-3',
    active: true,
    description: 'Heavy-duty workshop cleaner.',
    images: [],
    forSelling: true,
    forBuying: true,
    allowPrioritySales: false,
    allowSecondarySales: false,
    purchasePrice: 420,
    mrpEnabled: false,
    mrp: 0,
    sellingPrice: 560,
    discountValue: 0,
    discountType: '₹',
    vendors: [],
    cessPercent: 0,
    hsnSacCode: '3401',
    gstRate: '18',
    taxMode: 'Exclude Tax',
    commissionType: 'Flat 2% on sales',
    trackInventory: true,
    trackImei: false,
    warehouseId: 'wh-2',
    locationId: 'loc-2',
    openingStock: 0,
    openingStockValue: 0,
    currentStock: 0,
    minStock: 10,
    maxStock: 100,
    lowStockAlert: 10,
    showInOnlineStore: false,
    minAppQty: '',
    stepAppQty: '',
    lastMovementDays: 110,
  },
  {
    id: 'prd-4',
    type: 'Service',
    name: 'ERP Onboarding & Training',
    invoiceName: 'ERP Onboarding & Staff Training',
    sku: 'SRV-ONB01',
    barcode: '8834921523366',
    categoryId: 'cat-4',
    brandId: '',
    manufacturerId: '',
    unitId: 'unt-5',
    active: true,
    description: 'Guided setup and team training session.',
    images: [],
    forSelling: true,
    forBuying: false,
    allowPrioritySales: false,
    allowSecondarySales: false,
    purchasePrice: 500,
    mrpEnabled: false,
    mrp: 0,
    sellingPrice: 1500,
    discountValue: 0,
    discountType: '%',
    vendors: [],
    cessPercent: 0,
    hsnSacCode: '999293',
    gstRate: '18',
    taxMode: 'Exclude Tax',
    commissionType: 'Flat 5% on sales',
    trackInventory: false,
    trackImei: false,
    warehouseId: '',
    locationId: '',
    openingStock: 0,
    openingStockValue: 0,
    currentStock: 0,
    minStock: 0,
    maxStock: 0,
    lowStockAlert: 0,
    showInOnlineStore: true,
    minAppQty: '1',
    stepAppQty: '1',
    lastMovementDays: 2,
  },
  {
    id: 'prd-5',
    type: 'Bundle',
    name: 'Starter Kitchen & Training Pack',
    invoiceName: 'Starter Kitchen & Training Pack',
    sku: 'BND-START1',
    barcode: '8842629778761',
    categoryId: 'cat-1',
    brandId: '',
    manufacturerId: '',
    unitId: 'unt-3',
    active: true,
    description: 'Bundle of Atta, Rice, and 2 Onboarding sessions.',
    images: [],
    forSelling: true,
    forBuying: false,
    allowPrioritySales: false,
    allowSecondarySales: false,
    purchasePrice: 1100,
    mrpEnabled: true,
    mrp: 3500,
    sellingPrice: 2999,
    discountValue: 0,
    discountType: '%',
    vendors: [],
    cessPercent: 0,
    hsnSacCode: '',
    gstRate: '5',
    taxMode: 'Exclude Tax',
    commissionType: 'No commission',
    trackInventory: false,
    trackImei: false,
    sessionsGranted: 5,
    minutesPerSession: 60,
    validityDays: 90,
    components: [
      { productId: 'prd-1', quantity: 5 },
      { productId: 'prd-2', quantity: 2 },
      { productId: 'prd-4', quantity: 1 },
    ],
    showInOnlineStore: true,
    minAppQty: '1',
    stepAppQty: '1',
    lastMovementDays: 7,
  },
]

export const INITIAL_ADJUSTMENTS = [
  {
    id: 'adj-1',
    date: '10-12-2026',
    productId: 'prd-1',
    type: 'Increase',
    reason: 'Opening Stock',
    quantity: 120,
    adjustedBy: 'Admin',
    notes: 'Initial warehouse opening balance',
  },
  {
    id: 'adj-2',
    date: '12-12-2026',
    productId: 'prd-2',
    type: 'Decrease',
    reason: 'Damaged / Expired',
    quantity: 4,
    adjustedBy: 'Aravind Raj',
    notes: 'Damaged bags during transit',
  },
]

export const INITIAL_PRICE_GROUPS = [
  { id: 'pg-1', name: 'Wholesale', code: 'WSL', sortOrder: 1, basis: '% off base', value: 10, isDefault: false, active: true },
  { id: 'pg-2', name: 'Retailer', code: 'RTL', sortOrder: 2, basis: '% off base', value: 5, isDefault: true, active: true },
  { id: 'pg-3', name: 'Dealer', code: 'DLR', sortOrder: 3, basis: '₹ off base', value: 15, isDefault: false, active: true },
  { id: 'pg-4', name: 'VIP Fixed', code: 'VIP', sortOrder: 4, basis: 'Fixed price', value: 0, isDefault: false, active: false },
]

export const INITIAL_RATE_HISTORY = [
  {
    id: 'rh-1',
    when: '10-12-2026 14:22',
    productId: 'prd-1',
    priceGroupId: 'pg-1',
    oldPrice: 48.0,
    newPrice: 46.8,
    source: 'Matrix edit',
    by: 'Admin',
  },
  {
    id: 'rh-2',
    when: '11-12-2026 09:45',
    productId: 'prd-2',
    priceGroupId: 'pg-2',
    oldPrice: 68.0,
    newPrice: 64.6,
    source: 'Bulk fill',
    by: 'Admin',
  },
]

export function generateBarcode() {
  const digits = Array.from({ length: 12 }, () => Math.floor(Math.random() * 10)).join('')
  return `8${digits}`
}

export function computeGroupPrice(basePrice, group) {
  const base = Number(basePrice) || 0
  const val = Number(group?.value) || 0
  switch (group?.basis) {
    case '% off base':
      return Math.max(0, Number((base * (1 - val / 100)).toFixed(2)))
    case '₹ off base':
      return Math.max(0, Number((base - val).toFixed(2)))
    case '% above base':
      return Number((base * (1 + val / 100)).toFixed(2))
    case '₹ above base':
      return Number((base + val).toFixed(2))
    case 'Fixed price':
      return val > 0 ? Number(val.toFixed(2)) : base
    default:
      return base
  }
}
