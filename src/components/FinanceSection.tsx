import { useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ChevronRight,
  Banknote,
  Building2,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  FileCheck2,
  Landmark,
  LineChart,
  MessageCircle,
  Search,
  ShieldCheck,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react';
import { buildWhatsAppUrl, EXTRA_CSC_INFO } from '../data/catalog';
import { buildServiceInquiryWaUrl, FINANCIAL_CATEGORIES } from '../data/financialCatalog';
import { tr } from '../data/translations';
import { NativeDialog } from './NativeDialog';
import { InsuranceDeskPro } from './InsuranceDeskPro';
import type { Lang, PartnerCategory, PartnerLink, SiteSettings } from '../data/types';

interface FinanceSectionProps {
  lang: Lang;
  partnerLinks: PartnerLink[];
  settings: SiteSettings;
}

export function FinanceSection({ lang, partnerLinks, settings }: FinanceSectionProps) {
  const copy = tr(lang);
  const [selectedCategory, setSelectedCategory] = useState<PartnerCategory | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeDoc, setActiveDoc] = useState<PartnerLink | null>(null);
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const [inquiryService, setInquiryService] = useState('');
  const [inquiryCategory, setInquiryCategory] = useState('banking');

  // Generic modal inquiry state
  const [leadName, setLeadName] = useState('');
  const [leadPhone, setLeadPhone] = useState('');
  const [leadNotes, setLeadNotes] = useState('');
  const [leadDone, setLeadDone] = useState<string | null>(null);
  const [leadBusy, setLeadBusy] = useState(false);
  const [err, setErr] = useState('');

  // Unified Tracker (TTO-, TTC-, DSH-)
  const [trackCode, setTrackCode] = useState('');
  const [trackBusy, setTrackBusy] = useState(false);
  const [trackErr, setTrackErr] = useState('');
  const [trackResult, setTrackResult] = useState<{ type: string; refCode: string; title: string; status: string } | null>(null);

  const activeLinks = useMemo(
    () => partnerLinks.filter((l) => l.isActive).sort((a, b) => a.sortOrder - b.sortOrder),
    [partnerLinks]
  );

  const query = searchQuery.trim().toLowerCase();
  const showDirectory = !selectedCategory && !query;
  const hindi = lang === 'hi';
  const categories = useMemo(() => FINANCIAL_CATEGORIES.flatMap(({ id, labelHi, labelEn }) => {
    if (id === 'all') return [];
    const links = activeLinks.filter((item) => item.category === id);
    if (!links.length && id !== 'insurance' && id !== 'csc') return [];
    return [{ id, labelHi, labelEn, links }];
  }), [activeLinks]);

  const groups = showDirectory ? [] : categories.flatMap((category) => {
    if (selectedCategory && category.id !== selectedCategory) return [];
    if (!query) return [category];
    const links = category.links.filter((item) =>
      [item.titleEn, item.titleHi, item.providerName, item.badgeEn, item.badgeHi,
        item.highlightEn, item.highlightHi, category.labelEn, category.labelHi,
        category.id.replace('_', ' ')].some((field) => field?.toLowerCase().includes(query))
    );
    return links.length ? [{ ...category, links }] : [];
  });

  const changeCategory = (next: PartnerCategory | null) => {
    setSearchQuery('');
    setSelectedCategory(next);
    requestAnimationFrame(() => {
      const heading = document.getElementById('finance-heading');
      heading?.focus({ preventScroll: true });
      heading?.scrollIntoView({ block: 'start' });
    });
  };

  const handleLeadSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLeadBusy(true);
    setErr('');
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: leadName.trim(),
          phone: leadPhone.replace(/\D/g, ''),
          category: inquiryCategory,
          serviceName: inquiryService,
          notes: leadNotes.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save request');
      setLeadDone(data.refCode);
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Error saving request');
    } finally {
      setLeadBusy(false);
    }
  };

  const handleTrack = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setTrackErr('');
    setTrackResult(null);
    setTrackBusy(true);
    try {
      const res = await fetch(`/api/track?ref=${encodeURIComponent(trackCode.trim())}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Not found');
      setTrackResult(data);
    } catch (e2) {
      setTrackErr(e2 instanceof Error ? e2.message : 'Lookup failed');
    } finally {
      setTrackBusy(false);
    }
  };

  const getIcon = (cat: PartnerCategory) => {
    switch (cat) {
      case 'savings':
        return <Landmark className="h-5 w-5" aria-hidden="true" />;
      case 'demat':
        return <TrendingUp className="h-5 w-5" aria-hidden="true" />;
      case 'credit_card':
        return <CreditCard className="h-5 w-5" aria-hidden="true" />;
      case 'personal_loan':
        return <Banknote className="h-5 w-5" aria-hidden="true" />;
      case 'business_loan':
        return <Building2 className="h-5 w-5" aria-hidden="true" />;
      case 'credit_line':
        return <Wallet className="h-5 w-5" aria-hidden="true" />;
      case 'investment':
        return <LineChart className="h-5 w-5" aria-hidden="true" />;
      case 'insurance':
        return <ShieldCheck className="h-5 w-5" aria-hidden="true" />;
      default:
        return <FileCheck2 className="h-5 w-5" aria-hidden="true" />;
    }
  };

  const getIconTone = (cat: PartnerCategory) => {
    if (cat === 'savings' || cat === 'investment' || cat === 'insurance') {
      return 'bg-seva-600 text-white';
    }
    if (cat === 'credit_line' || cat === 'business_loan') {
      return 'bg-trust-700 text-white';
    }
    return 'bg-trust-900 text-white';
  };

  const renderService = (svc: PartnerLink) => {
    const title = lang === 'hi' ? svc.titleHi : svc.titleEn;
    const desc = lang === 'hi' ? svc.descriptionHi : svc.descriptionEn;
    const badge = lang === 'hi' ? svc.badgeHi : svc.badgeEn;
    const highlight = lang === 'hi' ? svc.highlightHi : svc.highlightEn;
    const hasReferralUrl = Boolean(svc.url && /^https:\/\/.+/.test(svc.url.trim()));
    const applyHref = hasReferralUrl
      ? svc.url.trim()
      : buildServiceInquiryWaUrl(
          settings.whatsappNumber,
          settings.brandName,
          svc.titleEn,
          svc.category
        );

    return (
      <article
        key={svc.id}
        className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-seva-500 hover:shadow-md"
      >
        <div>
          <div className="flex items-start justify-between gap-2">
            <span
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${getIconTone(
                svc.category
              )}`}
            >
              {getIcon(svc.category)}
            </span>
            <div className="flex flex-wrap justify-end gap-1">
              {badge && (
                <span className="rounded-full border border-emerald-200 bg-seva-50 px-2.5 py-0.5 text-[11px] font-bold text-seva-700">
                  {badge}
                </span>
              )}
            </div>
          </div>

          <h4 className="mt-3 text-base font-extrabold text-slate-900 leading-snug">{title}</h4>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
            <span className="font-semibold text-trust-700">{svc.providerName}</span>
            {highlight && (
              <span className="font-bold text-slate-500">• {highlight}</span>
            )}
          </div>
          <p className="mt-1.5 line-clamp-2 text-xs text-slate-600 leading-relaxed">{desc}</p>
        </div>

        <div className="mt-4 flex gap-2">
          <a
            href={applyHref}
            target="_blank"
            rel="noopener noreferrer"
            className={`flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-extrabold text-white transition ${
              hasReferralUrl
                ? 'bg-trust-700 hover:bg-trust-800'
                : 'bg-seva-600 hover:bg-seva-700'
            }`}
          >
            {hasReferralUrl ? (
              <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <MessageCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
            <span>{lang === 'hi' ? 'आवेदन करें' : 'Apply Now'}</span>
          </a>
          <button
            type="button"
            onClick={() => setActiveDoc(svc)}
            className="flex min-h-[42px] items-center justify-center gap-1 rounded-xl border border-slate-300 bg-slate-50 px-3 text-xs font-bold text-slate-700 hover:bg-trust-50 cursor-pointer"
            aria-label={`Required documents for ${title}`}
          >
            <FileCheck2 className="h-3.5 w-3.5 text-trust-700" aria-hidden="true" />
            <span>Docs</span>
          </button>
        </div>
      </article>
    );
  };

  return (
    <section id="finance" aria-labelledby="finance-heading" className="scroll-mt-24 py-10 sm:py-12">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-8">
        {/* Heading + Search Bar */}
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <span className="mb-2 inline-flex items-center gap-2 rounded-full bg-seva-50 px-3 py-1 text-xs font-bold text-seva-700">
              <Banknote className="h-4 w-4" aria-hidden="true" />
              {activeLinks.length} {hindi ? 'सेवाएँ' : 'services'}
            </span>
            <h2 id="finance-heading" tabIndex={-1} className="scroll-mt-24 text-2xl font-extrabold text-trust-950 sm:text-3xl">
              {copy.financeTitle}
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm text-slate-600 sm:text-base">{copy.financeSub}</p>
          </div>

          {/* Fast Search Bar */}
          <div className="relative w-full md:w-80 shrink-0">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label={hindi ? 'सेवाएँ खोजें' : 'Search services'}
              placeholder={selectedCategory
                ? (hindi ? 'इस श्रेणी में खोजें' : 'Search this category')
                : (hindi ? 'सेवा या प्रदाता खोजें' : 'Search services or providers')}
              className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white pl-10 pr-11 text-base font-medium text-slate-900 shadow-xs"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label={hindi ? 'खोज हटाएँ' : 'Clear search'}
                className="absolute right-0 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {showDirectory ? (
          <div>
            <h3 className="mb-4 font-bold text-slate-700">
              {hindi ? 'श्रेणी चुनें' : lang === 'hinglish' ? 'Category chunein' : 'Choose a category'}
            </h3>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4">
              {categories.map(({ id, labelHi, labelEn, links }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => changeCategory(id)}
                  className="group flex min-w-0 cursor-pointer flex-col items-start gap-3 rounded-2xl border border-slate-200 bg-white p-3 text-left shadow-xs transition hover:border-seva-600 hover:shadow-md sm:p-5"
                >
                  <span className="flex w-full items-center justify-between">
                    <span className={`grid h-10 w-10 place-items-center rounded-xl ${getIconTone(id)}`}>
                      {getIcon(id)}
                    </span>
                    <ChevronRight className="h-5 w-5 text-slate-400 group-hover:text-seva-700" aria-hidden="true" />
                  </span>
                  <span className="flex w-full flex-wrap items-center justify-between gap-1 text-sm font-extrabold text-trust-950 sm:text-base">
                    <span>{hindi ? labelHi : labelEn}</span>
                    {links.length > 0 && (
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-600">{links.length}</span>
                    )}
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <button
              type="button"
              onClick={() => changeCategory(null)}
              className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-2 text-sm font-bold text-trust-900 hover:bg-trust-50"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              {hindi ? 'सभी श्रेणियाँ' : lang === 'hinglish' ? 'Sabhi categories' : 'All categories'}
            </button>
            {groups.length === 0 && (
              <p role="status" className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center text-sm font-bold text-slate-700 [overflow-wrap:anywhere]">
                {hindi ? `“${searchQuery}” से जुड़ी कोई सेवा नहीं मिली।` : `No services match “${searchQuery}”.`}
              </p>
            )}
            {groups.map(({ id, labelHi, labelEn, links }) => (
              <section key={id} aria-labelledby={`finance-${id}`} className="space-y-4">
                <h3 id={`finance-${id}`} className="flex items-center gap-2 text-xl font-extrabold text-trust-950">
                  {getIcon(id)}
                  {hindi ? labelHi : labelEn}
                  {links.length > 0 && <span className="text-sm text-slate-600">({links.length})</span>}
                </h3>
                {links.length > 0 && (
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {links.map(renderService)}
                  </div>
                )}
                {!query && id === 'csc' && (
                  <div className="grid gap-4 md:grid-cols-3">
                    {EXTRA_CSC_INFO.map((item) => (
                      <div key={item.titleEn} className="rounded-2xl border border-blue-100 bg-trust-50/70 p-4">
                        <p className="text-sm font-extrabold text-trust-900">
                          {lang === 'hi' ? item.titleHi : item.titleEn}
                        </p>
                        <p className="mt-1 text-xs font-semibold text-seva-700">
                          {item.time} • {item.fee}
                        </p>
                        <p className="mt-2 text-xs text-slate-600">Docs: {item.docs.join(', ')}</p>
                      </div>
                    ))}
                  </div>
                )}
                {!query && id === 'insurance' && <InsuranceDeskPro lang={lang} settings={settings} />}
              </section>
            ))}
          </div>
        )}

        {/* Unified Order / Service Status Tracker */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h3 className="text-lg font-extrabold text-trust-950">{copy.trackOrderTitle}</h3>
              <p className="mt-0.5 text-xs text-slate-600">
                Enter Order ID (e.g., <code>TTO-A7K2M9</code>, <code>TTC-...</code>) or Service Ref (
                <code>DSH-A7K2M9P4</code>).
              </p>
            </div>
            <form onSubmit={handleTrack} className="flex w-full gap-2 md:max-w-md">
              <input
                required
                value={trackCode}
                onChange={(e) => setTrackCode(e.target.value.toUpperCase())}
                placeholder="TTO- / TTC- / DSH-"
                className="min-h-[46px] min-w-0 flex-1 rounded-xl border border-slate-300 px-3 font-mono text-sm uppercase"
              />
              <button
                disabled={trackBusy}
                type="submit"
                className="flex min-h-[46px] items-center gap-1.5 rounded-xl bg-trust-900 px-5 text-xs font-bold text-white cursor-pointer"
              >
                <Search className="h-4 w-4" aria-hidden="true" />
                <span>Track</span>
              </button>
            </form>
          </div>
          {trackErr && <p className="mt-3 text-xs font-semibold text-red-700">{trackErr}</p>}
          {trackResult && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-seva-50 p-3.5 text-sm">
              <div>
                <p className="font-mono text-xs font-extrabold text-trust-900">{trackResult.refCode}</p>
                <p className="font-bold text-slate-900">{trackResult.title}</p>
              </div>
              <p className="inline-block rounded-full border border-emerald-200 bg-white px-3 py-1 text-xs font-bold uppercase text-seva-700">
                {trackResult.status.replace(/_/g, ' ')}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Required Documents Modal */}
      <NativeDialog
        open={Boolean(activeDoc)}
        onClose={() => setActiveDoc(null)}
        titleId="doc-modal-title"
        title={activeDoc ? (lang === 'hi' ? activeDoc.titleHi : activeDoc.titleEn) : ''}
        subtitle={
          activeDoc ? `${activeDoc.providerName} • ${activeDoc.badgeEn} • ${activeDoc.highlightEn}` : ''
        }
      >
        {activeDoc && (
          <div className="space-y-4">
            <ul className="space-y-2.5">
              {(lang === 'hi' ? activeDoc.eligibilityHi : activeDoc.eligibilityEn).map((docText) => (
                <li
                  key={docText}
                  className="flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-800"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-seva-600" aria-hidden="true" />
                  <span>{docText}</span>
                </li>
              ))}
            </ul>
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <a
                href={
                  activeDoc.url && /^https:\/\/.+/.test(activeDoc.url.trim())
                    ? activeDoc.url.trim()
                    : buildServiceInquiryWaUrl(
                        settings.whatsappNumber,
                        settings.brandName,
                        activeDoc.titleEn,
                        activeDoc.category
                      )
                }
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[50px] flex-1 items-center justify-center gap-2 rounded-xl bg-seva-600 px-5 text-sm font-bold text-white hover:bg-seva-700"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>
                  {activeDoc.url && /^https:\/\/.+/.test(activeDoc.url.trim())
                    ? 'Open Referral Link'
                    : 'Send Docs / Apply on WhatsApp'}
                </span>
              </a>
              <button
                type="button"
                onClick={() => {
                  const chosen = activeDoc;
                  setActiveDoc(null);
                  setInquiryService(chosen.titleEn);
                  setInquiryCategory(chosen.category);
                  setLeadDone(null);
                  setErr('');
                  setInquiryOpen(true);
                }}
                className="flex min-h-[50px] items-center justify-center rounded-xl border border-trust-700 bg-white px-5 text-sm font-bold text-trust-900 hover:bg-trust-50 cursor-pointer"
              >
                Callback Form
              </button>
            </div>
          </div>
        )}
      </NativeDialog>

      {/* Callback Inquiry Modal */}
      <NativeDialog
        open={inquiryOpen}
        onClose={() => setInquiryOpen(false)}
        titleId="inq-modal-title"
        title={leadDone ? `Request Saved (${leadDone})` : `Apply: ${inquiryService}`}
      >
        {leadDone ? (
          <div className="space-y-4 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-seva-600" />
            <p className="text-sm text-slate-700">
              Your inquiry ID is <strong className="font-mono text-trust-900">{leadDone}</strong>.
            </p>
            <a
              href={buildWhatsAppUrl(
                settings.whatsappNumber,
                `Hi ${settings.brandName}! New service inquiry (${leadDone}):\nService: ${inquiryService}\nName: ${leadName}\nMobile: ${leadPhone}${leadNotes ? `\nNotes: ${leadNotes}` : ''}`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[50px] items-center justify-center gap-2 rounded-xl bg-seva-600 px-5 text-sm font-bold text-white"
            >
              <MessageCircle className="h-4 w-4" /> Send on WhatsApp
            </a>
          </div>
        ) : (
          <form onSubmit={handleLeadSubmit} className="space-y-3.5">
            {err && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-xl bg-red-50 p-3 text-xs font-semibold text-red-700"
              >
                <AlertCircle className="h-4 w-4" /> {err}
              </div>
            )}
            <input
              required
              minLength={2}
              placeholder="Your Full Name"
              value={leadName}
              onChange={(e) => setLeadName(e.target.value)}
              className="min-h-[48px] w-full rounded-xl border border-slate-300 px-3.5"
            />
            <input
              required
              type="tel"
              inputMode="numeric"
              pattern="[6-9][0-9]{9}"
              maxLength={10}
              placeholder="10-Digit Mobile Number"
              value={leadPhone}
              onChange={(e) => setLeadPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
              className="min-h-[48px] w-full rounded-xl border border-slate-300 px-3.5"
            />
            <textarea
              rows={2}
              placeholder="Optional notes / preferred time"
              value={leadNotes}
              onChange={(e) => setLeadNotes(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5"
            />
            <button
              disabled={leadBusy}
              type="submit"
              className="min-h-[50px] w-full rounded-xl bg-trust-700 px-5 text-sm font-bold text-white cursor-pointer"
            >
              {leadBusy ? 'Saving...' : 'Request Instant Callback'}
            </button>
          </form>
        )}
      </NativeDialog>
    </section>
  );
}
