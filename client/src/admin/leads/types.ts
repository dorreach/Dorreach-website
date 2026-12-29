export type LeadStatus = 'NEW' | 'CONTACTED' | 'IN_PROGRESS' | 'CONVERTED' | 'CLOSED';
export type ProduceStatus = 'SUBMITTED' | 'UNDER_VERIFICATION' | 'APPROVED' | 'REJECTED';
export type EnquirySource = 'catalog' | 'direct';

export interface LeadNoteEntry {
  note: string;
  author_id: string | null;
  author_name: string | null;
  timestamp: string | null;
}

export interface LeadStatusHistoryEntry {
  status: string;
  actor_id: string | null;
  actor_name: string | null;
  actor_role: string | null;
  note: string | null;
  timestamp: string | null;
}

export interface AdminEnquiry {
  id: string;
  reference_number: string;
  source: EnquirySource;
  listing_code: string | null;
  user_id: string | null;
  user_name: string | null;
  buyer_name: string;
  business_name: string;
  buyer_type: string;
  phone: string;
  delivery_city: string;
  pin_code: string;
  required_products: string;
  required_quantity: string;
  delivery_timeline: string;
  additional_requirements: string;
  status: LeadStatus;
  follow_up_date: string | null;
  internal_notes: LeadNoteEntry[];
  status_history: LeadStatusHistoryEntry[];
  created_at: string | null;
  updated_at: string | null;
}

export interface AdminContactMessage {
  id: string;
  reference_number: string;
  user_id: string | null;
  user_name: string | null;
  category: string;
  name: string;
  phone: string;
  email: string;
  city: string;
  message: string;
  status: LeadStatus;
  follow_up_date: string | null;
  internal_notes: LeadNoteEntry[];
  status_history: LeadStatusHistoryEntry[];
  created_at: string | null;
  updated_at: string | null;
}

export interface AdminProducePhoto {
  slot: 1 | 2;
  file_id: string;
  mime_type: string;
  size_bytes: number;
  url: string;
}

export interface AdminProduceListing {
  id: string;
  reference_number: string;
  user_id: string | null;
  user_name: string | null;
  supplier_type: string;
  supplier_name: string;
  contact_person: string;
  phone: string;
  state: string;
  district: string;
  mandal: string;
  village: string;
  crop: string;
  variety: string;
  stock_status: string;
  availability_date: string;
  quantity: string;
  bag_size: string;
  moq: string;
  moisture: string;
  broken_or_kernel: string;
  processing_details: string;
  photos: AdminProducePhoto[];
  status: ProduceStatus;
  rejection_reason: string | null;
  linked_catalog_code: string | null;
  follow_up_date: string | null;
  internal_notes: LeadNoteEntry[];
  status_history: LeadStatusHistoryEntry[];
  created_at: string | null;
  updated_at: string | null;
}

export interface UpdateLeadPayload {
  status?: LeadStatus;
  follow_up_date?: string | null;
  internal_note?: string;
  status_note?: string;
}

export interface UpdateProducePayload {
  status?: ProduceStatus;
  rejection_reason?: string;
  follow_up_date?: string | null;
  internal_note?: string;
  status_note?: string;
}

export interface LeadBadgeCounts {
  catalog_enquiries_new: number;
  buyer_enquiries_new: number;
  produce_listings_new: number;
  contact_messages_new: number;
}

export const LEAD_STATUS_OPTIONS: LeadStatus[] = [
  'NEW',
  'CONTACTED',
  'IN_PROGRESS',
  'CONVERTED',
  'CLOSED',
];

export const LEAD_ALLOWED_TRANSITIONS: Record<LeadStatus, LeadStatus[]> = {
  NEW: ['CONTACTED', 'IN_PROGRESS', 'CONVERTED', 'CLOSED'],
  CONTACTED: ['IN_PROGRESS', 'CONVERTED', 'CLOSED'],
  IN_PROGRESS: ['CONVERTED', 'CLOSED'],
  CONVERTED: [],
  CLOSED: [],
};

export const PRODUCE_STATUS_OPTIONS: ProduceStatus[] = [
  'SUBMITTED',
  'UNDER_VERIFICATION',
  'APPROVED',
  'REJECTED',
];

export const PRODUCE_ALLOWED_TRANSITIONS: Record<ProduceStatus, ProduceStatus[]> = {
  SUBMITTED: ['UNDER_VERIFICATION', 'APPROVED', 'REJECTED'],
  UNDER_VERIFICATION: ['APPROVED', 'REJECTED'],
  APPROVED: [],
  REJECTED: [],
};

export const SUPPLIER_TYPE_OPTIONS = [
  'Individual Farmer',
  'FPO / FPC',
  'Village Aggregator',
  'Primary Mill',
  'Sortex Unit',
  'Regional Wholesaler',
  'Contract Farming / Seed Co.',
  "Women's SHG",
] as const;

export const CONTACT_CATEGORY_TABS = [
  'All',
  'General Enquiries',
  'Farmer Support',
  'Bulk Buyer Enquiries',
  'Own Product Enquiries',
] as const;

export function notifyLeadsUpdated(): void {
  window.dispatchEvent(new CustomEvent('dorreach:leads-updated'));
}
