// Shared TypeScript interfaces & client helpers for Jan Samasya Samadhan evam Field Sahayata Seva

export type AssistanceCategoryId =
  | 'anchal_co'
  | 'block_bdo'
  | 'subdivision_sdo'
  | 'nagar_panchayat'
  | 'property_field'
  | 'business_support'
  | 'home_personal';

export type AssistanceStatusId =
  | 'request_received'
  | 'document_check'
  | 'additional_docs_required'
  | 'fee_approval_pending'
  | 'agent_assigned'
  | 'field_visit_scheduled'
  | 'submitted_to_office'
  | 'awaiting_department'
  | 'followup_in_progress'
  | 'completed'
  | 'unresolved'
  | 'closed';

export interface AssistanceStatusDef {
  id: AssistanceStatusId;
  labelHi: string;
  labelEn: string;
  step: number;
  tone: 'blue' | 'amber' | 'green' | 'red' | 'slate';
}

export interface AssistanceCategoryDef {
  id: AssistanceCategoryId;
  titleHi: string;
  titleEn: string;
  officeCode: string;
  descHi: string;
  descEn: string;
}

export interface AssistanceAreaDef {
  id: string;
  nameHi: string;
  nameEn: string;
  type: string;
}

export interface AssistancePricingPlan {
  id: string;
  titleHi: string;
  titleEn: string;
  minFee: number;
  maxFee: number;
  unitHi: string;
  unitEn: string;
  isCustomQuote: boolean;
  govtFeeNoteHi: string;
  govtFeeNoteEn: string;
  isActive: boolean;
  sortOrder: number;
}

export interface AssistanceServiceItem {
  id: string;
  category: AssistanceCategoryId;
  titleHi: string;
  titleEn: string;
  pricingPlanId: string;
  privateFeeLabelHi?: string;
  privateFeeLabelEn?: string;
  govtFeeNoteHi: string;
  govtFeeNoteEn: string;
  docsHi?: string[];
  docsEn?: string[];
  isActive: boolean;
  sortOrder: number;
}

export interface AssistanceConfig {
  heroTitleHi: string;
  heroTitleEn: string;
  taglineHi: string;
  taglineEn: string;
  disclaimerHi: string;
  disclaimerEn: string;
  upiId: string;
  upiMerchantName: string;
  servicePhone: string;
  serviceWhatsapp: string;
  workingHoursHi: string;
  workingHoursEn: string;
  enableNewRequests: boolean;
  updatedAt?: string;
}

export interface AssistanceDocMeta {
  id: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  kind: string;
  uploadedByRole: string;
  uploadedAt: string;
}

export interface AssistanceTimelineEntry {
  status: AssistanceStatusId;
  note: string;
  actorRole?: string;
  at: string;
}

export interface AssistanceTotals {
  totalQuoted: number;
  netPaid: number;
  balanceDue: number;
}

export interface AssistanceRequestRecord {
  id: string;
  requestId: string;
  ownerUid?: string | null;
  fullName: string;
  mobile: string;
  whatsapp: string;
  village: string;
  wardNumber: string;
  panchayat: string;
  block: string;
  officeCategory: AssistanceCategoryId;
  serviceId?: string;
  serviceTitleHi: string;
  serviceTitleEn: string;
  description: string;
  applicationNumber?: string;
  pendingSince?: string;
  homeVisitNeeded: boolean;
  preferredTime?: string;
  consentAccepted: boolean;
  status: AssistanceStatusId;
  officialStatusNote?: string;
  assignedAgentId?: string | null;
  assignedAgentName?: string;
  assignedAgentPhone?: string;
  nextFollowUpDate?: string;
  visitScheduledAt?: string;
  quotedPrivateFee: number;
  quotedGovtFee: number;
  quotationNote?: string;
  quotationStatus: 'none' | 'pending' | 'approved' | 'rejected';
  paidAmount: number;
  refundedAmount: number;
  totals?: AssistanceTotals;
  documentsMeta: AssistanceDocMeta[];
  internalNotes?: { note: string; author: string; at: string }[];
  timeline: AssistanceTimelineEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface AssistancePublicTrack {
  requestId: string;
  officeCategory: AssistanceCategoryId;
  serviceTitleHi: string;
  serviceTitleEn: string;
  block: string;
  status: AssistanceStatusId;
  officialStatusNote: string;
  officialAppNumberMasked: string;
  nextFollowUpDate: string;
  timeline: AssistanceTimelineEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface AssistanceVisitReport {
  id: string;
  requestDocId: string;
  requestId: string;
  agentId?: string;
  agentName: string;
  summary: string;
  docsCollected: boolean;
  nextFollowUpDate?: string;
  travelExpense?: number;
  photosMeta: AssistanceDocMeta[];
  createdAt: string;
}

export interface AssistancePaymentRecord {
  id: string;
  invoiceNo: string;
  requestDocId: string;
  requestId: string;
  customerName: string;
  amount: number;
  method: 'cash' | 'upi' | 'qr' | 'razorpay' | 'bank_transfer';
  kind: 'payment' | 'refund';
  reference?: string;
  verified: boolean;
  recordedBy: string;
  note?: string;
  createdAt: string;
}

export interface AssistanceStaffRecord {
  id: string;
  name: string;
  phone: string;
  email: string;
  area: string;
  role: 'agent' | 'admin';
  isActive: boolean;
  createdAt?: string;
}

export interface AssistanceReviewPublic {
  id: string;
  customerDisplayName: string;
  area: string;
  rating: number;
  comment: string;
  createdAt: string;
  isApproved?: boolean;
  verifiedCase?: boolean;
  requestId?: string;
}

export interface AssistanceFaq {
  qHi: string;
  qEn: string;
  aHi: string;
  aEn: string;
}

export interface AssistanceBootstrap {
  config: AssistanceConfig;
  categories: AssistanceCategoryDef[];
  serviceAreas: AssistanceAreaDef[];
  statuses: AssistanceStatusDef[];
  pricing: AssistancePricingPlan[];
  services: AssistanceServiceItem[];
  faqs: AssistanceFaq[];
  legal: {
    privacyHi: string;
    privacyEn: string;
    termsHi: string;
    termsEn: string;
    refundHi: string;
    refundEn: string;
  };
  reviews: AssistanceReviewPublic[];
  integrations: {
    razorpay: boolean;
    razorpayKeyId: string;
    upiConfigured: boolean;
  };
}

export function formatPricingRange(plan: AssistancePricingPlan | undefined, isHi: boolean): string {
  if (!plan) return isHi ? 'परामर्श के अनुसार' : 'As quoted';
  if (plan.isCustomQuote || (plan.minFee === 0 && plan.maxFee === 0)) {
    return isHi ? plan.unitHi : plan.unitEn;
  }
  const fmt = (n: number) => `₹${n.toLocaleString('en-IN')}`;
  if (plan.minFee === plan.maxFee) return `${fmt(plan.minFee)} (${isHi ? plan.unitHi : plan.unitEn})`;
  return `${fmt(plan.minFee)}–${fmt(plan.maxFee)} (${isHi ? plan.unitHi : plan.unitEn})`;
}

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.readAsDataURL(file);
  });
}

export function buildUpiLink(upiId: string, merchantName: string, amount: number, note: string): string {
  const params = new URLSearchParams({
    pa: upiId,
    pn: merchantName,
    cu: 'INR',
    tn: note.slice(0, 60),
  });
  if (amount > 0) params.set('am', String(Math.round(amount)));
  return `upi://pay?${params.toString()}`;
}

export const ASSISTANCE_STATUS_BADGE: Record<string, string> = {
  blue: 'bg-trust-100 text-trust-900 border-trust-100',
  amber: 'bg-amber-100 text-amber-950 border-amber-200',
  green: 'bg-seva-100 text-seva-700 border-emerald-200',
  red: 'bg-red-100 text-red-900 border-red-200',
  slate: 'bg-slate-200 text-slate-800 border-slate-300',
};
