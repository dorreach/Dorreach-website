export interface Product {
  id: string;
  name: string;
  category: string;
  packSize: string;
  price: string;
  numericPrice?: number | null;
  availability: 'Available' | 'Out of Stock' | 'Coming Soon' | 'Price on Request';
  status: 'Available' | 'Out of Stock' | 'Coming Soon' | 'Price on Request';
  description: string;
  details: string[];
  qualityInfo: string;
  image: string;
  badge?: string;
  pricingOptions: ProductPriceOption[];
}

export interface ProductPriceOption {
  size: '250 g' | '500 g' | '1 kg' | '2 kg';
  price: string;
  numericPrice: number;
}

export type LeadType = 'Customer' | 'Company' | 'Trader' | 'Other';

export type EnquiryType =
  | 'Agricultural Products'
  | 'Bulk Supply'
  | 'Export / Trade'
  | 'Agribusiness Consultancy'
  | 'Other';

export type UnitType = 'Gram' | 'Kg' | 'Quintal' | 'Metric Ton' | 'Litre' | 'Other';

export type RequirementSize = 'Small Quantity' | 'Bulk Quantity';

export interface EnquiryData {
  id?: string;
  date: string;
  time: string;
  name: string;
  mobile: string;
  whatsapp?: string;
  email: string;
  city: string;
  state: string;
  pincode: string;
  leadType: LeadType;
  enquiryType: EnquiryType;
  product: string;
  quantity: string;
  unit: UnitType;
  requirementSize: RequirementSize;
  message: string;
  source: string;
  status: 'New' | 'In Review' | 'Contacted' | 'Payment Shared' | 'Closed';
  remarks: string;
}

export interface SmartFormParams {
  product?: string;
  enquiryType?: EnquiryType;
  source?: string;
  requirementSize?: RequirementSize;
  unit?: UnitType;
}

export type PageSection = 'home' | 'what-we-do' | 'products' | 'about' | 'quality' | 'contact';
