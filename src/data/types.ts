export type Lang = 'hi' | 'hinglish' | 'en';

export type ProductCategory = 'women' | 'men' | 'kids' | 'home_gadgets';

export type OrderStatus =
  | 'pending_confirmation'
  | 'ordered_from_supplier'
  | 'shipped'
  | 'delivered'
  | 'returned_rto';

export type CustomOrderStatus = 'awaiting_advance' | 'in_printing' | 'dispatched' | 'completed';

export type LeadStatus = 'new' | 'in_progress' | 'completed' | 'pending';

export type PartnerCategory =
  | 'credit_card'
  | 'personal_loan'
  | 'savings'
  | 'demat'
  | 'business_loan'
  | 'credit_line'
  | 'investment'
  | 'insurance'
  | 'csc';

export interface SiteSettings {
  brandName: string;
  taglineHi: string;
  taglineHinglish: string;
  taglineEn: string;
  ownerName: string;
  phone: string;
  whatsappNumber: string;
  address: string;
  workingHoursHi: string;
  workingHoursEn: string;
  announcement: string;
  updatedAt?: string;
}

export type BusinessModel = 'affiliate' | 'dropshipping' | 'reselling';

export interface Product {
  id: string;
  title: string;
  titleHi: string;
  category: ProductCategory;
  businessModel?: BusinessModel;
  affiliateUrl?: string;
  affiliatePlatform?: string;
  mrp: number;
  sellingPrice: number;
  sizes: string[];
  images: string[];
  rating: number;
  reviewCount: number;
  inStock: boolean;
  isActive: boolean;
  badge: string;
  description: string;
  sortOrder: number;
  updatedAt?: string;
}

export interface ProductAdmin extends Product {
  supplierSource: string;
  supplierCode: string;
  baseCost: number;
  shippingCost: number;
  commissionPercent?: number;
  netProfit: number;
  profitMarginPercent?: number;
}

export interface CustomProductTemplate {
  id: string;
  title: string;
  titleHi: string;
  subtitle: string;
  basePrice: number;
  bulkPrice: number;
  mrp: number;
  image: string;
  colors: { name: string; hex: string; textHex: string }[];
  sizes: string[];
  isBulkFriendly: boolean;
  minBulkQty: number;
}

export interface OrderRecord {
  id: string;
  orderCode: string;
  productId: string;
  productTitle: string;
  size: string;
  quantity: number;
  unitPrice: number;
  upiDiscount: number;
  totalAmount: number;
  unitBaseCost: number;
  unitShippingCost: number;
  netProfit: number;
  paymentMethod: 'cod' | 'upi';
  customerName: string;
  customerPhone: string;
  addressLine: string;
  pincode: string;
  city: string;
  state: string;
  status: OrderStatus;
  trackingNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CustomOrderRecord {
  id: string;
  orderCode: string;
  productType: string;
  color: string;
  size: string;
  quantity: number;
  customText: string;
  designDataUrl?: string;
  designFileName?: string;
  paymentMethod: 'upi_full' | 'advance_100';
  paymentVerified: boolean;
  estimatedTotal: number;
  advanceAmount: number;
  customerName: string;
  customerPhone: string;
  notes?: string;
  status: CustomOrderStatus;
  createdAt: string;
  updatedAt: string;
}

export interface PartnerLink {
  id: string;
  titleHi: string;
  titleEn: string;
  category: PartnerCategory;
  providerName: string;
  url: string;
  badgeHi: string;
  badgeEn: string;
  descriptionHi: string;
  descriptionEn: string;
  highlightHi: string;
  highlightEn: string;
  eligibilityHi: string[];
  eligibilityEn: string[];
  isActive: boolean;
  sortOrder: number;
  updatedAt?: string;
}

export interface LeadRecord {
  id: string;
  refCode: string;
  name: string;
  phone: string;
  category: 'banking' | 'loan' | 'credit_card' | 'insurance' | 'csc' | 'general';
  serviceName: string;
  vehicleNumber?: string;
  policyType?: string;
  notes?: string;
  status: LeadStatus;
  commissionEarned: number;
  createdAt: string;
  updatedAt: string;
}
