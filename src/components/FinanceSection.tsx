import { useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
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
  const [selectedCategory, setSelectedCategory] = useState<'all' | PartnerCategory>('all');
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

  // Live category count badges
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: activeLinks.length };
    for (const item of activeLinks) {
      counts[item.category] = (counts[item.category] || 0) + 1;
    }
    return counts;
  }, [activeLinks]);

  const filteredLinks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeLinks.filter((item) => {
      const catOk = selectedCategory === 'all' || item.category === selectedCategory;
      if (!catOk) return false;
      if (!q) return true;
      return (
        item.titleEn.toLowerCase().includes(q) ||
        item.titleHi.toLowerCase().includes(q) ||
        item.providerName.toLowerCase().includes(q) ||
        item.badgeEn.toLowerCase().includes(q) ||
        item.highlightEn.toLowerCase().includes(q) ||
        item.category.replace('_', ' ').includes(q)
      );
    });
  }, [activeLinks, selectedCategory, searchQuery]);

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

  return (
    <section id="finance" aria-labelledby="finance-heading" className="scroll-mt-24 py-10 sm:py-12">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-8">
        {/* Heading + Search Bar */}
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-seva-50 px-3 py-1 text-xs font-bold text-seva-700">
              <Banknote className="h-3.5 w-3.5" aria-hidden="true" />
              <span>68+ Financial Products • Insurance • RTPS Bihar CSC</span>
            </span>
            <h2 id="finance-heading" className="mt-2 text-2xl font-extrabold text-trust-950 sm:text-3xl">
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
              aria-label="Search financial products and CSC services"
              placeholder={
                lang === 'hi'
                  ? 'खोजें: IDFC, Kotak, KreditBee, FD, PAN...'
                  : 'Search: IDFC, Kotak, KreditBee, FD, PAN...'
              }
              className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white pl-10 pr-9 text-sm font-medium text-slate-900 shadow-xs"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Category Filter Tabs with Count Badges */}
        <div
          role="tablist"
          aria-label="Financial product categories"
          className="flex gap-2 overflow-x-auto pb-2"
        >
          {FINANCIAL_CATEGORIES.map((cat) => {
            const count = categoryCounts[cat.id] || 0;
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(cat.id)}
                className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border px-3.5 text-xs font-bold transition sm:text-sm cursor-pointer ${
                  active
                    ? 'border-seva-600 bg-seva-600 text-white shadow-sm'
                    : 'border-slate-300 bg-white text-slate-700 hover:border-trust-600 hover:bg-trust-50'
                }`}
              >
                <span>{lang === 'hi' ? cat.labelHi : cat.labelEn}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                    active ? 'bg-white/25 text-white' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Active Results Counter */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-slate-600">
          <span>
            Showing <strong className="text-trust-950">{filteredLinks.length}</strong> of{' '}
            <strong className="text-trust-950">{activeLinks.length}</strong> verified services
          </span>
          {(selectedCategory !== 'all' || searchQuery) && (
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('all');
                setSearchQuery('');
              }}
              className="font-bold text-trust-700 hover:underline cursor-pointer"
            >
              Reset filters
            </button>
          )}
        </div>

        {/* Product Grid */}
        {filteredLinks.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
            <p className="text-sm font-bold text-slate-700">No financial products match “{searchQuery}”.</p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('all');
              }}
              className="mt-3 min-h-[42px] rounded-xl bg-trust-700 px-5 text-xs font-bold text-white cursor-pointer"
            >
              View All {activeLinks.length} Services
            </button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredLinks.map((svc) => {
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

                    <h3 className="mt-3 text-base font-extrabold text-slate-900 leading-snug">{title}</h3>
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
            })}
          </div>
        )}

        {/* Extra CSC / AEPS Info Strip */}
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

        {/* Enhanced 5-Minute Insurance Desk (TurtlemintPro PoSP Workflow) */}
        <InsuranceDeskPro lang={lang} settings={settings} />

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
                className="min-h-[46px] flex-1 rounded-xl border border-slate-300 px-3 font-mono text-sm uppercase"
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
