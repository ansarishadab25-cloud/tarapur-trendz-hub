import { useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  BadgeCheck,
  Briefcase,
  Building2,
  CheckCircle2,
  FileSearch,
  Home,
  IndianRupee,
  Landmark,
  MapPin,
  MessageCircle,
  Phone,
  Scale,
  Search,
  ShieldAlert,
  ShieldCheck,
  Star,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import { buildWhatsAppUrl } from '../data/catalog';
import {
  formatPricingRange,
  type AssistanceBootstrap,
  type AssistanceCategoryId,
  type AssistancePublicTrack,
} from '../data/assistanceCatalog';
import { NativeDialog } from './NativeDialog';
import { AssistanceRequestForm } from './AssistanceRequestForm';
import { AssistanceTracker } from './AssistanceTracker';
import type { Lang, SiteSettings } from '../data/types';

interface AssistanceSectionProps {
  lang: Lang;
  settings: SiteSettings;
  data: AssistanceBootstrap;
  onNavigateCustomer: () => void;
  onNavigateAgent: () => void;
}

const CAT_ICONS: Record<AssistanceCategoryId, typeof Landmark> = {
  anchal_co: Landmark,
  block_bdo: Users,
  subdivision_sdo: Scale,
  nagar_panchayat: Building2,
  property_field: Home,
  business_support: Briefcase,
  home_personal: UserCheck,
};

export function AssistanceSection({
  lang,
  settings,
  data,
  onNavigateCustomer,
  onNavigateAgent,
}: AssistanceSectionProps) {
  const isHi = lang !== 'en'; // Hindi default & Hinglish keeps clear Hindi labels for local customers

  const [selectedCat, setSelectedCat] = useState<'all' | AssistanceCategoryId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [requestOpen, setRequestOpen] = useState(false);
  const [prefillCat, setPrefillCat] = useState<AssistanceCategoryId>('anchal_co');
  const [prefillSvcId, setPrefillSvcId] = useState('');
  const [prefillHomeVisit, setPrefillHomeVisit] = useState(false);

  // Tracker state
  const [trackInput, setTrackInput] = useState('');
  const [trackBusy, setTrackBusy] = useState(false);
  const [trackError, setTrackError] = useState('');
  const [trackResult, setTrackResult] = useState<AssistancePublicTrack | null>(null);

  // Legal & Review & Data Deletion modals
  const [legalModal, setLegalModal] = useState<'privacy' | 'terms' | 'refund' | 'deletion' | null>(null);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewForm, setReviewForm] = useState({ customerDisplayName: '', area: 'Tarapur', requestId: '', rating: 5, comment: '' });
  const [reviewMsg, setReviewMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [delForm, setDelForm] = useState({ requestId: '', mobile: '', reason: '' });
  const [delMsg, setDelMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const phoneRaw = data.config.servicePhone || settings.phone;
  const telHref = `tel:${phoneRaw.replace(/[^\d+]/g, '')}`;
  const waHref = buildWhatsAppUrl(
    data.config.serviceWhatsapp || settings.whatsappNumber,
    'नमस्ते! मुझे जन समस्या समाधान एवं फील्ड सहायता सेवा के बारे में जानकारी चाहिए।'
  );

  const pricingMap = useMemo(
    () => new Map(data.pricing.map((p) => [p.id, p])),
    [data.pricing]
  );

  const filteredServices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return data.services.filter((s) => {
      if (selectedCat !== 'all' && s.category !== selectedCat) return false;
      if (!q) return true;
      return (
        s.titleHi.toLowerCase().includes(q) ||
        s.titleEn.toLowerCase().includes(q) ||
        s.govtFeeNoteHi.toLowerCase().includes(q) ||
        s.govtFeeNoteEn.toLowerCase().includes(q) ||
        (s.docsHi || []).some((d) => d.toLowerCase().includes(q)) ||
        (s.docsEn || []).some((d) => d.toLowerCase().includes(q))
      );
    });
  }, [data.services, selectedCat, searchQuery]);

  const openRequestModal = (cat: AssistanceCategoryId = 'anchal_co', svcId = '', homeVisit = false) => {
    setPrefillCat(cat);
    setPrefillSvcId(svcId);
    setPrefillHomeVisit(homeVisit);
    setRequestOpen(true);
  };

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleTrack = async (e: FormEvent) => {
    e.preventDefault();
    setTrackError('');
    setTrackResult(null);
    const ref = trackInput.trim().toUpperCase().replace(/^#/, '');
    if (!ref) {
      setTrackError(isHi ? 'कृपया अनुरोध संख्या दर्ज करें (जैसे TPS-2027-0001)।' : 'Please enter a Request ID (e.g., TPS-2027-0001).');
      return;
    }
    setTrackBusy(true);
    try {
      const resp = await fetch(`/api/assistance/track?ref=${encodeURIComponent(ref)}`);
      const json = await resp.json();
      if (!resp.ok) {
        setTrackError(json.error || (isHi ? 'अनुरोध नहीं मिला।' : 'Request not found.'));
        return;
      }
      setTrackResult(json);
    } catch {
      setTrackError(isHi ? 'नेटवर्क समस्या। कृपया पुनः प्रयास करें।' : 'Network error. Please try again.');
    } finally {
      setTrackBusy(false);
    }
  };

  const handleReviewSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setReviewMsg(null);
    try {
      const resp = await fetch('/api/assistance/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reviewForm),
      });
      const json = await resp.json();
      if (!resp.ok) {
        setReviewMsg({ ok: false, text: json.error || 'Could not submit feedback.' });
        return;
      }
      setReviewMsg({
        ok: true,
        text: isHi
          ? 'धन्यवाद! सत्यापन के बाद आपकी वास्तविक समीक्षा प्रकाशित की जाएगी।'
          : json.message || 'Thank you! Your genuine feedback awaits verification.',
      });
      setReviewForm({ customerDisplayName: '', area: 'Tarapur', requestId: '', rating: 5, comment: '' });
    } catch {
      setReviewMsg({ ok: false, text: 'Network error.' });
    }
  };

  const handleDeletionSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setDelMsg(null);
    try {
      const resp = await fetch('/api/assistance/data-deletion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(delForm),
      });
      const json = await resp.json();
      if (!resp.ok) {
        setDelMsg({ ok: false, text: json.error || 'Unable to log request.' });
        return;
      }
      setDelMsg({
        ok: true,
        text: isHi
          ? 'डेटा हटाने का अनुरोध दर्ज कर लिया गया है। सत्यापन के बाद एडमिन इसे पूर्ण करेंगे।'
          : json.message || 'Deletion request logged.',
      });
      setDelForm({ requestId: '', mobile: '', reason: '' });
    } catch {
      setDelMsg({ ok: false, text: 'Network error.' });
    }
  };

  return (
    <section
      id="jan-sahayata"
      aria-labelledby="jan-sahayata-heading"
      className="border-b border-slate-200 bg-white py-10 sm:py-14"
    >
      <div className="mx-auto max-w-6xl space-y-10 px-4 sm:px-6">
        {/* Hero Card for Jan Samasya Samadhan evam Field Sahayata Seva */}
        <div className="overflow-hidden rounded-3xl border border-blue-200 bg-gradient-to-br from-trust-950 via-trust-900 to-[#083c5d] p-6 text-white shadow-xl sm:p-10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-seva-700/80 px-3 py-1 text-xs font-bold text-white">
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{isHi ? 'स्वतंत्र निजी जन सहायता सेवा • तारापुर, मुंगेर' : 'Independent Private Assistance • Tarapur, Munger'}</span>
            </span>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onNavigateCustomer}
                className="min-h-[38px] rounded-xl border border-white/30 bg-white/10 px-3 text-xs font-bold text-white hover:bg-white/20 cursor-pointer"
              >
                {isHi ? 'ग्राहक डैशबोर्ड (OTP / Google)' : 'Customer Dashboard'}
              </button>
              <button
                type="button"
                onClick={onNavigateAgent}
                className="min-h-[38px] rounded-xl border border-emerald-300/40 bg-seva-700/60 px-3 text-xs font-bold text-white hover:bg-seva-700 cursor-pointer"
              >
                {isHi ? 'फील्ड एजेंट पोर्टल' : 'Field Agent Panel'}
              </button>
            </div>
          </div>

          <h2 id="jan-sahayata-heading" className="mt-4 text-2xl font-black leading-tight sm:text-4xl">
            {isHi ? data.config.heroTitleHi : data.config.heroTitleEn}
          </h2>
          <p className="mt-2.5 max-w-3xl text-sm text-blue-100 sm:text-base leading-relaxed">
            {isHi ? data.config.taglineHi : data.config.taglineEn}
          </p>

          {/* Mandatory 7 Action Buttons */}
          <div className="mt-6 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => openRequestModal('anchal_co', '', false)}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-seva-500 px-5 text-sm font-extrabold text-trust-950 shadow-md hover:bg-emerald-400 cursor-pointer"
            >
              <BadgeCheck className="h-5 w-5" aria-hidden="true" />
              <span>{isHi ? 'अपनी समस्या दर्ज करें' : 'Submit Request'}</span>
            </button>
            <button
              type="button"
              onClick={() => scrollTo('tps-tracker')}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-white px-4 text-sm font-extrabold text-trust-950 hover:bg-blue-50 cursor-pointer"
            >
              <FileSearch className="h-4 w-4 text-trust-700" aria-hidden="true" />
              <span>{isHi ? 'आवेदन ट्रैक करें' : 'Track Request'}</span>
            </button>
            <button
              type="button"
              onClick={() => openRequestModal('home_personal', 'hp-3', true)}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border-2 border-emerald-300 bg-trust-900/60 px-4 text-sm font-bold text-white hover:bg-seva-700/60 cursor-pointer"
            >
              <Home className="h-4 w-4 text-emerald-300" aria-hidden="true" />
              <span>{isHi ? 'घर पर प्रतिनिधि बुलाएं' : 'Book Home Visit'}</span>
            </button>
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-seva-600 px-4 text-sm font-extrabold text-white hover:bg-seva-700"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              <span>{isHi ? 'WhatsApp पर बात करें' : 'Chat on WhatsApp'}</span>
            </a>
            <button
              type="button"
              onClick={() => {
                setSelectedCat('all');
                setSearchQuery('');
                scrollTo('js-services');
              }}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-4 text-sm font-bold text-white hover:bg-white/20 cursor-pointer"
            >
              <span>{isHi ? 'सभी सेवाएं देखें' : 'View All Services'}</span>
            </button>
            <button
              type="button"
              onClick={() => scrollTo('js-pricing')}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-4 text-sm font-bold text-white hover:bg-white/20 cursor-pointer"
            >
              <IndianRupee className="h-4 w-4" aria-hidden="true" />
              <span>{isHi ? 'शुल्क की जानकारी' : 'Service Charges'}</span>
            </button>
            <a
              href={telHref}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-4 text-sm font-bold text-white hover:bg-white/20"
            >
              <Phone className="h-4 w-4 text-emerald-300" aria-hidden="true" />
              <span>{isHi ? 'कॉल करें' : 'Call Now'}</span>
            </a>
          </div>

          {/* Mandatory Non-Government Legal Disclaimer */}
          <div className="mt-6 flex items-start gap-2.5 rounded-2xl border border-amber-300/60 bg-amber-50 p-3.5 text-xs font-semibold text-amber-950 leading-relaxed">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-800" aria-hidden="true" />
            <p>{isHi ? data.config.disclaimerHi : data.config.disclaimerEn}</p>
          </div>
        </div>

        {/* Service Areas Strip */}
        <div id="js-areas" className="rounded-2xl border border-slate-200 bg-trust-50 p-5">
          <div className="flex flex-wrap items-center gap-2">
            <MapPin className="h-5 w-5 text-seva-600" aria-hidden="true" />
            <h3 className="text-base font-extrabold text-trust-950">
              {isHi ? 'हमारा सेवा क्षेत्र (Service Area)' : 'Service Area'}
            </h3>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {data.serviceAreas.map((area) => (
              <span
                key={area.id}
                className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-white px-3.5 py-1.5 text-xs font-bold text-trust-900 shadow-xs"
              >
                <CheckCircle2 className="h-3.5 w-3.5 text-seva-600" aria-hidden="true" />
                <span>{isHi ? area.nameHi : area.nameEn}</span>
              </span>
            ))}
          </div>
        </div>

        {/* Searchable Services Directory & 7 Category Cards */}
        <div id="js-services" className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h3 className="text-xl font-extrabold text-trust-950 sm:text-2xl">
                {isHi ? 'सभी जन सहायता एवं फील्ड सेवाएं' : 'All Public Assistance & Field Services'}
              </h3>
              <p className="mt-1 text-xs text-slate-600 sm:text-sm">
                {isHi
                  ? 'अंचल (CO), प्रखंड (BDO), अनुमंडल (SDO), नगर पंचायत, प्रॉपर्टी, बिजनेस और होम सहायता — एक ही स्थान पर।'
                  : 'Anchal (CO), Block (BDO), Sub-Division (SDO), Nagar Panchayat, Property, Business & Home Assistance.'}
              </p>
            </div>
            <search className="w-full sm:w-80">
              <label htmlFor="js-service-search" className="visually-hidden">
                {isHi ? 'सेवा खोजें' : 'Search services'}
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" aria-hidden="true" />
                <input
                  id="js-service-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={isHi ? 'सेवा खोजें (जैसे: दाखिल-खारिज, पेंशन, राशन)...' : 'Search (mutation, pension, ration, RTI)...'}
                  className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white pl-10 pr-3 text-sm"
                />
              </div>
            </search>
          </div>

          {/* 7 Category Cards */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <button
              type="button"
              onClick={() => setSelectedCat('all')}
              className={`rounded-2xl border p-4 text-left transition cursor-pointer ${
                selectedCat === 'all'
                  ? 'border-trust-900 bg-trust-900 text-white shadow-md'
                  : 'border-slate-200 bg-white text-trust-950 hover:border-trust-600'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wide opacity-80">ALL</span>
                <span className="rounded-full bg-seva-500/20 px-2 py-0.5 text-xs font-bold">
                  {data.services.length}
                </span>
              </div>
              <p className="mt-2 text-sm font-extrabold">{isHi ? 'सभी सेवाएं देखें' : 'All Services'}</p>
              <p className="mt-1 text-xs opacity-80">{isHi ? '7 विभाग / श्रेणियां' : '7 offices / categories'}</p>
            </button>

            {data.categories.map((cat) => {
              const Icon = CAT_ICONS[cat.id] || Landmark;
              const active = selectedCat === cat.id;
              const count = data.services.filter((s) => s.category === cat.id).length;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCat(cat.id)}
                  className={`rounded-2xl border p-4 text-left transition cursor-pointer ${
                    active
                      ? 'border-seva-600 bg-seva-50 text-trust-950 shadow-sm ring-2 ring-seva-500'
                      : 'border-slate-200 bg-white text-trust-950 hover:border-seva-500'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-trust-100 text-trust-900">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700">
                      {count}
                    </span>
                  </div>
                  <p className="mt-2.5 text-sm font-extrabold">{isHi ? cat.titleHi : cat.titleEn}</p>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-600">{isHi ? cat.descHi : cat.descEn}</p>
                </button>
              );
            })}
          </div>

          {/* Service Results Grid */}
          {filteredServices.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-600">
              {isHi
                ? 'इस खोज के लिए कोई सेवा नहीं मिली। नीचे "अपनी समस्या दर्ज करें" से कस्टम अनुरोध भेजें।'
                : 'No matching service found. Submit a custom request via "Submit Request".'}
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {filteredServices.map((svc) => {
                const plan = pricingMap.get(svc.pricingPlanId);
                const privLabel = isHi
                  ? svc.privateFeeLabelHi || formatPricingRange(plan, true)
                  : svc.privateFeeLabelEn || formatPricingRange(plan, false);
                return (
                  <article
                    key={svc.id}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-trust-600 hover:shadow-md"
                  >
                    <div>
                      <span className="inline-block rounded-full bg-trust-100 px-2.5 py-0.5 text-[10px] font-extrabold text-trust-900">
                        {data.categories.find((c) => c.id === svc.category)?.officeCode || 'SEVA'}
                      </span>
                      <h4 className="mt-2 text-sm font-extrabold text-trust-950">
                        {isHi ? svc.titleHi : svc.titleEn}
                      </h4>
                      <p className="mt-0.5 text-[11px] text-slate-600">
                        {isHi ? svc.titleEn : svc.titleHi}
                      </p>

                      {/* Separate Private vs Official Govt Fee display */}
                      <div className="mt-3 space-y-1.5 rounded-xl bg-slate-50 p-2.5 text-[11px]">
                        <p className="font-bold text-seva-700">
                          {isHi ? 'निजी सहायता शुल्क: ' : 'Private assistance fee: '}
                          <span className="text-trust-950">{privLabel}</span>
                        </p>
                        <p className="text-slate-700">
                          <span className="font-bold text-amber-900">{isHi ? 'सरकारी शुल्क: ' : 'Govt fee: '}</span>
                          {isHi ? svc.govtFeeNoteHi : svc.govtFeeNoteEn}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 flex gap-2">
                      <button
                        type="button"
                        onClick={() => openRequestModal(svc.category, svc.id, false)}
                        className="min-h-[42px] flex-1 rounded-xl bg-trust-900 px-3 text-xs font-bold text-white hover:bg-trust-800 cursor-pointer"
                      >
                        {isHi ? 'अनुरोध दर्ज करें' : 'Request Service'}
                      </button>
                      <a
                        href={buildWhatsAppUrl(
                          data.config.serviceWhatsapp || settings.whatsappNumber,
                          `नमस्ते! मुझे "${svc.titleHi}" (${svc.titleEn}) सेवा के लिए सहायता चाहिए।`
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${svc.titleEn} WhatsApp`}
                        className="inline-flex min-h-[42px] items-center justify-center rounded-xl border border-emerald-300 bg-seva-50 px-3 text-seva-700 hover:bg-seva-100"
                      >
                        <MessageCircle className="h-4 w-4" aria-hidden="true" />
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Service Pricing Table (Private vs Official Govt Fees clearly separated) */}
        <div id="js-pricing" className="rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xl font-extrabold text-trust-950">
                {isHi ? 'सेवा शुल्क की जानकारी (निजी सेवा बनाम सरकारी शुल्क)' : 'Service Pricing (Private vs Official Govt Fees)'}
              </h3>
              <p className="mt-1 text-xs text-slate-600">
                {isHi
                  ? 'निजी सहायता शुल्क एडमिन द्वारा संपादनीय है। सरकारी शुल्क/स्टाम्प/चालान वास्तविक रसीद पर अलग से देय होते हैं।'
                  : 'Indicative private assistance charges are editable via Admin. Official govt fees/challans are billed separately at actuals.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => openRequestModal('anchal_co', '', false)}
              className="min-h-[42px] rounded-xl bg-seva-600 px-4 text-xs font-extrabold text-white hover:bg-seva-700 cursor-pointer"
            >
              {isHi ? 'कस्टम कोटेशन पूछें' : 'Request Custom Quote'}
            </button>
          </div>

          <div className="admin-table-wrap mt-4 rounded-xl border border-slate-200 bg-white">
            <table className="admin-table text-left text-sm">
              <thead className="bg-trust-900 text-xs uppercase text-white">
                <tr>
                  <th className="px-4 py-3">{isHi ? 'सेवा / पैकेज' : 'Service / Package'}</th>
                  <th className="px-4 py-3">{isHi ? 'निजी सहायता शुल्क (Indicative)' : 'Private Service Charge'}</th>
                  <th className="px-4 py-3">{isHi ? 'सरकारी शुल्क / टिप्पणी' : 'Official Govt Fee Note'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs sm:text-sm">
                {data.pricing.map((plan) => (
                  <tr key={plan.id}>
                    <th scope="row" className="px-4 py-3 font-bold text-trust-950">
                      {isHi ? plan.titleHi : plan.titleEn}
                    </th>
                    <td data-label={isHi ? 'निजी शुल्क' : 'Private Fee'} className="px-4 py-3 font-extrabold text-seva-700">
                      {formatPricingRange(plan, isHi)}
                    </td>
                    <td data-label={isHi ? 'सरकारी शुल्क' : 'Govt Fee'} className="px-4 py-3 text-slate-700">
                      {isHi ? plan.govtFeeNoteHi : plan.govtFeeNoteEn}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Live Request Tracking (TPS-2027-0001) */}
        <div id="tps-tracker" className="rounded-2xl border border-blue-200 bg-trust-50 p-5 sm:p-6">
          <h3 className="text-xl font-extrabold text-trust-950">
            {isHi ? 'लाइव अनुरोध ट्रैकिंग (Request Tracking)' : 'Live Request Tracking'}
          </h3>
          <p className="mt-1 text-xs text-slate-600">
            {isHi
              ? 'अपनी TPS आईडी (उदाहरण: TPS-2027-0001) डालकर 12-चरण प्रगति और सरकारी विभागीय स्थिति अलग-अलग देखें।'
              : 'Enter your TPS ID (e.g., TPS-2027-0001) to view the 12-stage internal timeline separately from official govt status.'}
          </p>

          <form onSubmit={handleTrack} className="mt-4 flex flex-col gap-2.5 sm:flex-row">
            <label htmlFor="tps-track-input" className="visually-hidden">
              {isHi ? 'अनुरोध आईडी' : 'Request ID'}
            </label>
            <input
              id="tps-track-input"
              type="text"
              autoCorrect="off"
              autoCapitalize="characters"
              spellCheck={false}
              value={trackInput}
              onChange={(e) => setTrackInput(e.target.value)}
              placeholder="TPS-2027-0001"
              className="min-h-[48px] flex-1 rounded-xl border border-slate-300 bg-white px-4 font-mono text-sm uppercase"
            />
            <button
              type="submit"
              disabled={trackBusy}
              className="min-h-[48px] rounded-xl bg-trust-900 px-6 text-sm font-extrabold text-white hover:bg-trust-800 disabled:opacity-60 cursor-pointer"
            >
              {trackBusy ? (isHi ? 'खोज रहे हैं...' : 'Checking...') : isHi ? 'स्थिति देखें' : 'Check Status'}
            </button>
          </form>

          {trackError && (
            <div role="alert" className="mt-3 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-900">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{trackError}</span>
            </div>
          )}

          {trackResult && (
            <div className="mt-4 space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                <div>
                  <span className="font-mono text-sm font-black text-trust-900">{trackResult.requestId}</span>
                  <p className="text-xs font-bold text-slate-700">
                    {isHi ? trackResult.serviceTitleHi : trackResult.serviceTitleEn} • {trackResult.block}
                  </p>
                </div>
                <span className="text-[11px] text-slate-600">
                  {isHi ? 'अद्यतन: ' : 'Updated: '}
                  {new Date(trackResult.updatedAt).toLocaleDateString(isHi ? 'hi-IN' : 'en-IN')}
                </span>
              </div>
              <AssistanceTracker
                statuses={data.statuses}
                currentStatus={trackResult.status}
                officialStatusNote={trackResult.officialStatusNote}
                officialAppNumberMasked={trackResult.officialAppNumberMasked}
                nextFollowUpDate={trackResult.nextFollowUpDate}
                timeline={trackResult.timeline}
                isHi={isHi}
              />
            </div>
          )}
        </div>

        {/* Genuine Customer Reviews (ONLY verified/admin-approved — ZERO fake stats or counts!) */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-xl font-extrabold text-trust-950">
                {isHi ? 'सत्यापित ग्राहक अनुभव (Genuine Reviews)' : 'Verified Customer Reviews'}
              </h3>
              <p className="text-xs text-slate-600">
                {isHi
                  ? 'यहाँ केवल वास्तविक एवं सत्यापित ग्राहकों की प्रतिक्रियाएं प्रकाशित की जाती हैं।'
                  : 'Only genuine verified customer feedback is published here. No fake ratings or counts.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setReviewMsg(null);
                setReviewOpen(true);
              }}
              className="min-h-[42px] rounded-xl border border-trust-900 bg-white px-4 text-xs font-extrabold text-trust-950 hover:bg-trust-50 cursor-pointer"
            >
              {isHi ? 'अपना अनुभव साझा करें' : 'Submit Feedback'}
            </button>
          </div>

          {data.reviews.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-xs text-slate-600">
              {isHi
                ? 'अभी कोई सत्यापित समीक्षा प्रकाशित नहीं है। सेवा लेने वाले पहले ग्राहक बनकर अपना वास्तविक अनुभव साझा करें!'
                : 'No verified reviews published yet. After using our service, share your genuine feedback!'}
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {data.reviews.map((rev) => (
                <article key={rev.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                  <div className="flex items-center gap-0.5 text-amber-500" aria-label={`${rev.rating} out of 5 stars`}>
                    {Array.from({ length: rev.rating }).map((_, idx) => (
                      <Star key={idx} className="h-4 w-4 fill-amber-400 text-amber-500" aria-hidden="true" />
                    ))}
                  </div>
                  <p className="mt-2 text-xs text-slate-800 leading-relaxed">{rev.comment}</p>
                  <p className="mt-2 text-[11px] font-bold text-trust-900">
                    {rev.customerDisplayName} • <span className="font-normal text-slate-600">{rev.area}</span>
                  </p>
                </article>
              ))}
            </div>
          )}
        </div>

        {/* Public Assistance FAQs */}
        <div className="space-y-3">
          <h3 className="text-xl font-extrabold text-trust-950">
            {isHi ? 'जन सहायता सेवा से जुड़े सवाल (FAQ)' : 'Public Assistance FAQs'}
          </h3>
          <div className="faq-accordion space-y-2.5">
            {data.faqs.map((faq) => (
              <details key={faq.qEn} className="rounded-2xl border border-slate-200 bg-slate-50 open:border-blue-200 open:bg-white">
                <summary className="min-h-[52px] px-4 py-3 text-sm font-bold text-trust-950">
                  <span>{isHi ? faq.qHi : faq.qEn}</span>
                </summary>
                <div className="border-t border-slate-100 px-4 py-3 text-xs text-slate-700 sm:text-sm leading-relaxed">
                  {isHi ? faq.aHi : faq.aEn}
                </div>
              </details>
            ))}
          </div>
        </div>

        {/* Legal Compliance Links & Data Deletion */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs">
          <span className="font-bold text-slate-700">
            {isHi ? 'पारदर्शिता एवं कानूनी नीतियां:' : 'Transparency & Legal Policies:'}
          </span>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setLegalModal('privacy')} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-bold text-trust-900 hover:bg-trust-50 cursor-pointer">
              {isHi ? 'गोपनीयता नीति (Privacy)' : 'Privacy Policy'}
            </button>
            <button type="button" onClick={() => setLegalModal('terms')} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-bold text-trust-900 hover:bg-trust-50 cursor-pointer">
              {isHi ? 'नियम एवं शर्तें (Terms)' : 'Terms & Conditions'}
            </button>
            <button type="button" onClick={() => setLegalModal('refund')} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-bold text-trust-900 hover:bg-trust-50 cursor-pointer">
              {isHi ? 'रिफंड नीति (Refund)' : 'Refund Policy'}
            </button>
            <button type="button" onClick={() => { setDelMsg(null); setLegalModal('deletion'); }} className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 font-bold text-red-900 hover:bg-red-100 cursor-pointer">
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isHi ? 'डेटा हटाने का अनुरोध' : 'Data Deletion Request'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Request Submission Dialog */}
      <NativeDialog
        open={requestOpen}
        onClose={() => setRequestOpen(false)}
        titleId="js-request-modal-title"
        title={isHi ? 'अपनी समस्या दर्ज करें' : 'Submit Public Assistance Request'}
        wide
      >
        <AssistanceRequestForm
          categories={data.categories}
          services={data.services}
          disclaimerHi={data.config.disclaimerHi}
          disclaimerEn={data.config.disclaimerEn}
          isHi={isHi}
          initialCategory={prefillCat}
          initialServiceId={prefillSvcId}
          initialHomeVisit={prefillHomeVisit}
          onSuccess={(id) => setTrackInput(id)}
        />
      </NativeDialog>

      {/* Genuine Review Dialog */}
      <NativeDialog
        open={reviewOpen}
        onClose={() => setReviewOpen(false)}
        titleId="js-review-modal-title"
        title={isHi ? 'अपना वास्तविक अनुभव साझा करें' : 'Submit Genuine Feedback'}
      >
        <form onSubmit={handleReviewSubmit} className="space-y-3">
          {reviewMsg && (
            <div role="status" className={`rounded-xl p-3 text-xs font-semibold ${reviewMsg.ok ? 'bg-seva-50 text-seva-700' : 'bg-red-50 text-red-900'}`}>
              {reviewMsg.text}
            </div>
          )}
          <div>
            <label htmlFor="rev-name" className="mb-1 block text-xs font-bold">{isHi ? 'आपका नाम *' : 'Your Name *'}</label>
            <input id="rev-name" required minLength={2} maxLength={80} value={reviewForm.customerDisplayName} onChange={(e) => setReviewForm({ ...reviewForm, customerDisplayName: e.target.value })} className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="rev-area" className="mb-1 block text-xs font-bold">{isHi ? 'क्षेत्र / गांव' : 'Area / Village'}</label>
              <input id="rev-area" maxLength={60} value={reviewForm.area} onChange={(e) => setReviewForm({ ...reviewForm, area: e.target.value })} className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3" />
            </div>
            <div>
              <label htmlFor="rev-req" className="mb-1 block text-xs font-bold">{isHi ? 'TPS आईडी (वैकल्पिक)' : 'TPS ID (Optional)'}</label>
              <input id="rev-req" placeholder="TPS-2027-0001" maxLength={30} value={reviewForm.requestId} onChange={(e) => setReviewForm({ ...reviewForm, requestId: e.target.value })} className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 font-mono" />
            </div>
          </div>
          <div>
            <label htmlFor="rev-rating" className="mb-1 block text-xs font-bold">{isHi ? 'रेटिंग' : 'Rating'}</label>
            <select id="rev-rating" value={reviewForm.rating} onChange={(e) => setReviewForm({ ...reviewForm, rating: Number(e.target.value) })} className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3">
              <option value={5}>5 ★</option>
              <option value={4}>4 ★</option>
              <option value={3}>3 ★</option>
              <option value={2}>2 ★</option>
              <option value={1}>1 ★</option>
            </select>
          </div>
          <div>
            <label htmlFor="rev-comment" className="mb-1 block text-xs font-bold">{isHi ? 'आपका अनुभव *' : 'Your Feedback *'}</label>
            <textarea id="rev-comment" required minLength={10} maxLength={500} rows={3} value={reviewForm.comment} onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2" />
          </div>
          <button type="submit" className="min-h-[48px] w-full rounded-xl bg-seva-600 text-sm font-extrabold text-white hover:bg-seva-700 cursor-pointer">
            {isHi ? 'समीक्षा भेजें' : 'Submit Review'}
          </button>
        </form>
      </NativeDialog>

      {/* Legal Policy / Data Deletion Dialog */}
      <NativeDialog
        open={Boolean(legalModal)}
        onClose={() => setLegalModal(null)}
        titleId="js-legal-modal-title"
        title={
          legalModal === 'privacy'
            ? isHi ? 'गोपनीयता नीति (Privacy Policy)' : 'Privacy Policy'
            : legalModal === 'terms'
            ? isHi ? 'नियम एवं शर्तें (Terms & Conditions)' : 'Terms & Conditions'
            : legalModal === 'refund'
            ? isHi ? 'रिफंड नीति (Refund Policy)' : 'Refund Policy'
            : isHi ? 'डेटा हटाने का अनुरोध' : 'Data Deletion Request'
        }
      >
        {legalModal === 'deletion' ? (
          <form onSubmit={handleDeletionSubmit} className="space-y-3">
            {delMsg && (
              <div role="status" className={`rounded-xl p-3 text-xs font-semibold ${delMsg.ok ? 'bg-seva-50 text-seva-700' : 'bg-red-50 text-red-900'}`}>
                {delMsg.text}
              </div>
            )}
            <p className="text-xs text-slate-600">
              {isHi
                ? 'यदि आप अपने दस्तावेज या संपर्क विवरण हटवाना चाहते हैं, तो पंजीकृत मोबाइल नंबर व TPS आईडी दें।'
                : 'Enter your registered mobile number and optional TPS ID to request removal of your documents and data.'}
            </p>
            <div>
              <label htmlFor="del-mobile" className="mb-1 block text-xs font-bold">{isHi ? 'मोबाइल नंबर (10 अंक) *' : 'Mobile Number *'}</label>
              <input id="del-mobile" type="tel" required pattern="[6-9][0-9]{9}" maxLength={10} value={delForm.mobile} onChange={(e) => setDelForm({ ...delForm, mobile: e.target.value.replace(/\D/g, '').slice(0, 10) })} className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3" />
            </div>
            <div>
              <label htmlFor="del-req" className="mb-1 block text-xs font-bold">{isHi ? 'TPS अनुरोध आईडी (वैकल्पिक)' : 'TPS Request ID (Optional)'}</label>
              <input id="del-req" placeholder="TPS-2027-0001" value={delForm.requestId} onChange={(e) => setDelForm({ ...delForm, requestId: e.target.value })} className="min-h-[44px] w-full rounded-xl border border-slate-300 px-3 font-mono" />
            </div>
            <div>
              <label htmlFor="del-reason" className="mb-1 block text-xs font-bold">{isHi ? 'कारण' : 'Reason'}</label>
              <textarea id="del-reason" rows={2} maxLength={400} value={delForm.reason} onChange={(e) => setDelForm({ ...delForm, reason: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2" />
            </div>
            <button type="submit" className="min-h-[48px] w-full rounded-xl bg-red-700 text-sm font-extrabold text-white hover:bg-red-800 cursor-pointer">
              {isHi ? 'अनुरोध जमा करें' : 'Request Data Deletion'}
            </button>
          </form>
        ) : (
          <div className="space-y-3 text-sm text-slate-700 leading-relaxed">
            <p>
              {legalModal === 'privacy'
                ? isHi ? data.legal.privacyHi : data.legal.privacyEn
                : legalModal === 'terms'
                ? isHi ? data.legal.termsHi : data.legal.termsEn
                : isHi ? data.legal.refundHi : data.legal.refundEn}
            </p>
            <p className="rounded-xl bg-amber-50 p-3 text-xs font-semibold text-amber-950">
              {isHi ? data.config.disclaimerHi : data.config.disclaimerEn}
            </p>
          </div>
        )}
      </NativeDialog>
    </section>
  );
}
