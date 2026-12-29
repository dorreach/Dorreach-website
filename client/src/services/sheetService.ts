import { Product, EnquiryData } from '../types';
import { INITIAL_PRODUCTS } from '../data/products';
import { DORREACH_EMAIL } from '../utils/whatsapp';

const PRODUCTS_STORAGE_KEY = 'dorreach_products_v1';
const SHEET_CONFIG_KEY = 'dorreach_sheet_config_v1';
const ENQUIRIES_STORAGE_KEY = 'dorreach_enquiries_v1';

export interface SheetConfig {
  productsSheetUrl: string;
  enquiriesWebhookUrl: string;
  lastSyncedAt: string | null;
  autoSync: boolean;
}

const DEFAULT_CONFIG: SheetConfig = {
  productsSheetUrl: '',
  enquiriesWebhookUrl: '',
  lastSyncedAt: null,
  autoSync: false,
};

// Initial enquiries sample for testing/demonstration
const INITIAL_SAMPLE_ENQUIRIES: EnquiryData[] = [
  {
    id: 'enq-101',
    date: '2026-09-04',
    time: '14:22:10',
    name: 'Rajesh Sharma',
    mobile: '+91 98234 56789',
    whatsapp: '+91 98234 56789',
    email: 'rajesh.sharma@example.com',
    city: 'Hyderabad',
    state: 'Telangana',
    pincode: '500081',
    leadType: 'Company',
    enquiryType: 'Bulk Supply',
    product: 'Turmeric Powder',
    quantity: '250',
    unit: 'Kg',
    requirementSize: 'Bulk Quantity',
    message: 'Need grade A turmeric powder for organic food packaging brand. Please share commercial quote and COA.',
    source: 'Website - Turmeric Detail',
    status: 'In Review',
    remarks: 'Sent product specs via WhatsApp. Awaiting client purchase order.'
  },
  {
    id: 'enq-102',
    date: '2026-09-05',
    time: '10:15:45',
    name: 'Anita Verma',
    mobile: '+91 94120 33451',
    whatsapp: '+91 94120 33451',
    email: 'anita.v@example.com',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560034',
    leadType: 'Customer',
    enquiryType: 'Agricultural Products',
    product: 'Desi Cow Ghee',
    quantity: '2',
    unit: 'Kg',
    requirementSize: 'Small Quantity',
    message: 'Looking for authentic Bilona cow ghee for household consumption. Please confirm delivery timeline.',
    source: 'Website - Products Grid',
    status: 'New',
    remarks: 'Initial enquiry from website.'
  }
];

export function getStoredProducts(): Product[] {
  return INITIAL_PRODUCTS;
}

export function saveStoredProducts(products: Product[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(products));
  } catch (err) {
    console.error('Failed to save products:', err);
  }
}

export function getSheetConfig(): SheetConfig {
  if (typeof window === 'undefined') return DEFAULT_CONFIG;
  try {
    const raw = localStorage.getItem(SHEET_CONFIG_KEY);
    if (raw) return { ...DEFAULT_CONFIG, ...JSON.parse(raw) };
  } catch (err) {
    console.error('Failed to load sheet config:', err);
  }
  return DEFAULT_CONFIG;
}

export function saveSheetConfig(config: SheetConfig): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(SHEET_CONFIG_KEY, JSON.stringify(config));
  } catch (err) {
    console.error('Failed to save sheet config:', err);
  }
}

export function getStoredEnquiries(): EnquiryData[] {
  if (typeof window === 'undefined') return INITIAL_SAMPLE_ENQUIRIES;
  try {
    const raw = localStorage.getItem(ENQUIRIES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (err) {
    console.error('Failed to load enquiries:', err);
  }
  return INITIAL_SAMPLE_ENQUIRIES;
}

export async function submitEnquiry(enquiry: Omit<EnquiryData, 'id' | 'date' | 'time' | 'status' | 'remarks'>): Promise<{ success: boolean; id: string; sheetSynced: boolean }> {
  const now = new Date();
  const dateStr = now.toISOString().split('T')[0];
  const timeStr = now.toTimeString().split(' ')[0];
  const id = 'enq-' + Date.now().toString(36);

  const fullEnquiry: EnquiryData = {
    ...enquiry,
    id,
    date: dateStr,
    time: timeStr,
    status: 'New',
    remarks: 'Auto-captured from DorReach website',
    whatsapp: enquiry.whatsapp || enquiry.mobile,
  };

  // 1. Save to local storage
  const current = getStoredEnquiries();
  const updated = [fullEnquiry, ...current];
  if (typeof window !== 'undefined') {
    localStorage.setItem(ENQUIRIES_STORAGE_KEY, JSON.stringify(updated));
  }

  // 2. Optional: Forward to Google Apps Script Webhook if configured
  const config = getSheetConfig();
  let sheetSynced = false;

  if (config.enquiriesWebhookUrl) {
    try {
      await fetch(config.enquiriesWebhookUrl, {
        method: 'POST',
        mode: 'no-cors', // Google Apps Script Web Apps often redirect; no-cors allows safe submission
        headers: { 'Content-Type': 'application/json' },
        // The webhook can use this recipient field to notify the official desk.
        // No other email address is included in the delivery payload.
        body: JSON.stringify({ ...fullEnquiry, notificationEmail: DORREACH_EMAIL }),
      });
      sheetSynced = true;
    } catch (error) {
      console.warn('Webhook sync error (stored locally):', error);
    }
  }

  return { success: true, id, sheetSynced };
}

// Parse standard Google Sheet CSV
export function parseGoogleSheetCsv(csvText: string): Product[] {
  const lines = csvText.trim().split(/\r?\n/);
  if (lines.length < 2) return [];

  // Parse header line
  const headers = parseCsvLine(lines[0]).map(h => h.trim().toLowerCase());
  
  const nameIdx = headers.findIndex(h => h.includes('product name') || h === 'product' || h === 'name');
  const catIdx = headers.findIndex(h => h.includes('category'));
  const packIdx = headers.findIndex(h => h.includes('pack size') || h.includes('pack'));
  const priceIdx = headers.findIndex(h => h.includes('price'));
  const availIdx = headers.findIndex(h => h.includes('availability'));
  const statusIdx = headers.findIndex(h => h.includes('status'));
  const descIdx = headers.findIndex(h => h.includes('description') || h.includes('desc'));
  const imgIdx = headers.findIndex(h => h.includes('image') || h.includes('photo'));

  const parsedProducts: Product[] = [];

  for (let i = 1; i < lines.length; i++) {
    const row = parseCsvLine(lines[i]);
    if (!row || row.length === 0 || !row[0]?.trim()) continue;

    const name = (nameIdx >= 0 ? row[nameIdx] : row[0]) || '';
    if (!name.trim()) continue;

    const category = (catIdx >= 0 ? row[catIdx] : '') || 'Agricultural Products';
    const packSize = (packIdx >= 0 ? row[packIdx] : '') || '—';
    const priceStr = (priceIdx >= 0 ? row[priceIdx] : '') || 'Price on Request';
    const statusVal = (statusIdx >= 0 ? row[statusIdx] : (availIdx >= 0 ? row[availIdx] : 'Available')) || 'Available';
    const desc = (descIdx >= 0 ? row[descIdx] : '') || 'Fresh agricultural produce sourced directly from quality farm origins.';
    const img = (imgIdx >= 0 ? row[imgIdx] : '') || 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=80';

    let numericPrice: number | null = null;
    const cleanNum = priceStr.replace(/[^0-9.]/g, '');
    if (cleanNum && !isNaN(parseFloat(cleanNum))) {
      numericPrice = parseFloat(cleanNum);
    }

    // Normalise status
    let status: Product['status'] = 'Available';
    const lowerStatus = statusVal.toLowerCase();
    if (lowerStatus.includes('out of stock')) status = 'Out of Stock';
    else if (lowerStatus.includes('coming soon')) status = 'Coming Soon';
    else if (lowerStatus.includes('request') || lowerStatus.includes('por')) status = 'Price on Request';

    const id = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

    parsedProducts.push({
      id: id || `prod-${i}`,
      name: name.trim(),
      category: category.trim(),
      packSize: packSize.trim(),
      price: priceStr.trim(),
      numericPrice,
      availability: status,
      status,
      description: desc.trim(),
      details: [
        'Naturally processed and carefully graded',
        'Strict batch quality and purity standards',
        'Hygienic sealed packaging for optimal shelf-life'
      ],
      qualityInfo: 'Factual quality control. Cleaned, destoned, and moisture-controlled according to standard food safety norms.',
      image: img.trim(),
      pricingOptions: [],
    });
  }

  return parsedProducts;
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let insideQuote = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (insideQuote && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        insideQuote = !insideQuote;
      }
    } else if (char === ',' && !insideQuote) {
      result.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current);
  return result;
}

// Generate CSV string for Google Sheet export
export function generateProductsCsv(products: Product[]): string {
  const headers = ['Product Name', 'Category', 'Pack Size', 'Price', 'Availability', 'Status', 'Description', 'Image'];
  const rows = products.map(p => [
    `"${p.name.replace(/"/g, '""')}"`,
    `"${p.category.replace(/"/g, '""')}"`,
    `"${p.packSize.replace(/"/g, '""')}"`,
    `"${p.price.replace(/"/g, '""')}"`,
    `"${p.availability.replace(/"/g, '""')}"`,
    `"${p.status.replace(/"/g, '""')}"`,
    `"${p.description.replace(/"/g, '""')}"`,
    `"${p.image.replace(/"/g, '""')}"`,
  ].join(','));

  return [headers.join(','), ...rows].join('\n');
}

export function generateEnquiriesCsv(enquiries: EnquiryData[]): string {
  const headers = [
    'Date', 'Time', 'Name', 'Mobile', 'WhatsApp', 'Email', 'City', 'State', 'Pincode',
    'Lead Type', 'Enquiry Type', 'Product', 'Quantity', 'Unit', 'Requirement Size',
    'Message', 'Source', 'Status', 'Remarks'
  ];

  const rows = enquiries.map(e => [
    `"${e.date}"`,
    `"${e.time}"`,
    `"${e.name.replace(/"/g, '""')}"`,
    `"${e.mobile.replace(/"/g, '""')}"`,
    `"${(e.whatsapp || e.mobile).replace(/"/g, '""')}"`,
    `"${(e.email || '').replace(/"/g, '""')}"`,
    `"${(e.city || '').replace(/"/g, '""')}"`,
    `"${(e.state || '').replace(/"/g, '""')}"`,
    `"${(e.pincode || '').replace(/"/g, '""')}"`,
    `"${e.leadType}"`,
    `"${e.enquiryType}"`,
    `"${e.product.replace(/"/g, '""')}"`,
    `"${e.quantity}"`,
    `"${e.unit}"`,
    `"${e.requirementSize}"`,
    `"${(e.message || '').replace(/"/g, '""')}"`,
    `"${e.source}"`,
    `"${e.status}"`,
    `"${(e.remarks || '').replace(/"/g, '""')}"`
  ].join(','));

  return [headers.join(','), ...rows].join('\n');
}
