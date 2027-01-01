import { useState } from 'react';
import {
  BadgeCheck,
  Clock,
  Home,
  Landmark,
  Lock,
  MapPin,
  MessageCircle,
  Palette,
  Phone,
  ShieldCheck,
  ShoppingBag,
  UserCheck,
  Users,
} from 'lucide-react';
import { buildWhatsAppUrl, FAQS } from '../data/catalog';
import { tr } from '../data/translations';
import { StorefrontSection } from '../components/StorefrontSection';
import { CustomPrintSection } from '../components/CustomPrintSection';
import { FinanceSection } from '../components/FinanceSection';
import { AssistanceSection } from '../components/AssistanceSection';
import { CheckoutModal } from '../components/CheckoutModal';
import { BrandLogo } from '../components/BrandLogo';
import type { AssistanceBootstrap } from '../data/assistanceCatalog';
import type { Lang, PartnerLink, Product, SiteSettings } from '../data/types';

interface HomePageProps {
  lang: Lang;
  onChangeLang: (l: Lang) => void;
  settings: SiteSettings;
  products: Product[];
  partnerLinks: PartnerLink[];
  assistanceData: AssistanceBootstrap | null;
  onNavigateAdmin: () => void;
  onNavigateCustomer: () => void;
  onNavigateAgent: () => void;
}

type PillarView = 'all' | 'assistance' | 'finance' | 'shop' | 'custom';

export function HomePage({
  lang,
  onChangeLang,
  settings,
  products,
  partnerLinks,
  assistanceData,
  onNavigateAdmin,
  onNavigateCustomer,
  onNavigateAgent,
}: HomePageProps) {
  const copy = tr(lang);
  const isHi = lang !== 'en';
  const [pillar, setPillar] = useState<PillarView>('all');
  const [checkoutProduct, setCheckoutProduct] = useState<Product | null>(null);
  const [checkoutSize, setCheckoutSize] = useState('Free Size');

  const tagline = lang === 'hi' ? settings.taglineHi : lang === 'hinglish' ? settings.taglineHinglish : settings.taglineEn;
  const generalWa = buildWhatsAppUrl(
    settings.whatsappNumber,
    `Hi ${settings.brandName} (${settings.ownerName})! I need assistance with जन समस्या समाधान / Finance & CSC / Fashion / Custom Print services.`
  );
  const telHref = `tel:${settings.phone.replace(/[^\d+]/g, '')}`;

  const jumpToPillar = (target: PillarView) => {
    setPillar(target);
    window.scrollTo({ top: target === 'all' ? 0 : 120, behavior: 'smooth' });
  };

  return (
    <div className="min-h-dvh bg-[#f4f7fb] pb-20 lg:pb-0">
      {/* Top Announcement Bar */}
      <div className="bg-seva-700 px-3 py-2 text-center text-xs font-extrabold tracking-wide text-white sm:text-sm">
        {copy.announcement}
      </div>
      <div className="tricolor-bar w-full" aria-hidden="true" />

      {/* Sticky Brand Header with inline SVG logo (never breaks) */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-3 sm:h-[72px] sm:px-6">
          <button
            type="button"
            onClick={() => jumpToPillar('all')}
            className="flex min-w-0 items-center text-left cursor-pointer"
            aria-label={`${settings.brandName} — ${tagline}`}
          >
            <span className="hidden sm:inline-flex">
              <BrandLogo />
            </span>
            <span className="inline-flex sm:hidden">
              <BrandLogo compact />
            </span>
          </button>

          {/* Desktop Pillar Navigation */}
          <nav aria-label="Main sections" className="hidden items-center gap-1 rounded-xl bg-slate-100 p-1 lg:flex">
            {[
              { id: 'all' as const, label: copy.tabHome },
              { id: 'assistance' as const, label: isHi ? 'जन सहायता' : 'Assistance' },
              { id: 'finance' as const, label: copy.tabFinance },
              { id: 'shop' as const, label: copy.tabShop },
              { id: 'custom' as const, label: copy.tabCustom },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => jumpToPillar(item.id)}
                className={`min-h-[38px] rounded-lg px-3 text-xs font-bold transition cursor-pointer ${
                  pillar === item.id ? 'bg-trust-900 text-white shadow-xs' : 'text-slate-700 hover:text-trust-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {/* 3-Way Language Switcher: Hindi / Hinglish / English */}
            <div role="group" aria-label="Language switcher" className="flex rounded-xl border border-slate-300 bg-slate-100 p-0.5">
              {(
                [
                  { id: 'hi', label: 'हिंदी' },
                  { id: 'hinglish', label: 'Hing' },
                  { id: 'en', label: 'EN' },
                ] as const
              ).map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => onChangeLang(l.id)}
                  aria-pressed={lang === l.id}
                  className={`min-h-[34px] rounded-lg px-2 text-[11px] font-bold transition sm:px-2.5 sm:text-xs cursor-pointer ${
                    lang === l.id ? 'bg-trust-900 text-white shadow-xs' : 'text-slate-700 hover:text-trust-900'
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onNavigateAdmin}
              aria-label={copy.adminBtn}
              className="hidden min-h-[38px] items-center gap-1 rounded-xl border border-slate-300 bg-white px-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 sm:inline-flex cursor-pointer"
            >
              <Lock className="h-3.5 w-3.5 text-trust-700" aria-hidden="true" />
              <span>{copy.adminBtn}</span>
            </button>
          </div>
        </div>
      </header>

      <main>
        {/* Hero Banner */}
        {pillar === 'all' && (
          <section className="border-b border-slate-200 bg-gradient-to-br from-white via-trust-50 to-seva-50/40">
            <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-8 sm:px-6 sm:py-12 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <p className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-seva-50 px-3 py-1 text-xs font-bold text-seva-700">
                  <BadgeCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{copy.heroBadge}</span>
                </p>
                <h1 className="mt-3 text-3xl font-black leading-[1.18] tracking-tight text-trust-950 sm:text-4xl lg:text-[2.65rem]">
                  {copy.heroTitle}
                </h1>
                <p className="mt-3 max-w-xl text-sm text-slate-600 sm:text-base leading-relaxed">{copy.heroSub}</p>

                {/* Primary CTAs */}
                <div className="mt-6 flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => jumpToPillar('assistance')}
                    className="flex min-h-[52px] items-center gap-2 rounded-xl bg-trust-900 px-5 text-sm font-extrabold text-white shadow-md transition hover:bg-trust-800 cursor-pointer"
                  >
                    <Users className="h-5 w-5 text-emerald-300" aria-hidden="true" />
                    <span>{isHi ? 'जन समस्या समाधान सेवा' : 'Public Assistance'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => jumpToPillar('finance')}
                    className="flex min-h-[52px] items-center gap-2 rounded-xl bg-seva-600 px-5 text-sm font-extrabold text-white shadow-md transition hover:bg-seva-700 cursor-pointer"
                  >
                    <Landmark className="h-5 w-5" aria-hidden="true" />
                    <span>{isHi ? 'फाइनेंस व CSC सेवा' : 'Finance & CSC Seva'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => jumpToPillar('shop')}
                    className="flex min-h-[52px] items-center gap-2 rounded-xl bg-trust-700 px-4 text-sm font-extrabold text-white shadow-sm transition hover:bg-trust-800 cursor-pointer"
                  >
                    <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                    <span>{copy.ctaShop}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => jumpToPillar('custom')}
                    className="flex min-h-[52px] items-center gap-2 rounded-xl border-2 border-trust-900 bg-white px-4 text-sm font-extrabold text-trust-950 transition hover:bg-trust-50 cursor-pointer"
                  >
                    <Palette className="h-4 w-4 text-seva-600" aria-hidden="true" />
                    <span>{copy.ctaCustom}</span>
                  </button>
                </div>

                {/* Compact owner trust strip */}
                <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-200 pt-4 text-xs font-bold text-slate-700">
                  <span className="inline-flex items-center gap-1.5">
                    <UserCheck className="h-4 w-4 text-trust-700" aria-hidden="true" />
                    {copy.ownerLabel}: {settings.ownerName}
                  </span>
                  <a href={telHref} className="inline-flex items-center gap-1.5 text-trust-700 hover:underline">
                    <Phone className="h-4 w-4 text-seva-600" aria-hidden="true" />
                    {settings.phone}
                  </a>
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4 text-seva-600" aria-hidden="true" />
                    {isHi ? 'स्वतंत्र निजी सहायता सेवा' : 'Independent Private Assistance'}
                  </span>
                </div>
              </div>

              {/* Preview Photo Mosaic */}
              <div className="grid grid-cols-2 gap-3 lg:col-span-5">
                <button type="button" onClick={() => jumpToPillar('assistance')} className="group relative overflow-hidden rounded-2xl border-2 border-trust-700 bg-white shadow-sm cursor-pointer">
                  <img src="/images/hero-seva.jpg" alt="Public Assistance and Field Support" className="aspect-square w-full object-cover object-right transition group-hover:scale-105" />
                  <span className="absolute inset-x-2 bottom-2 rounded-lg bg-trust-950/90 px-2.5 py-1 text-center text-[11px] font-bold text-white">
                    {isHi ? 'जन समस्या समाधान सेवा' : 'Public Assistance'}
                  </span>
                </button>
                <button type="button" onClick={() => jumpToPillar('shop')} className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm cursor-pointer">
                  <img src="/images/products/cotton-suit.jpg" alt="Women's Ethnic Suits" className="aspect-square w-full object-cover transition group-hover:scale-105" />
                  <span className="absolute inset-x-2 bottom-2 rounded-lg bg-trust-950/85 px-2.5 py-1 text-center text-[11px] font-bold text-white">Ethnic &amp; Fashion</span>
                </button>
                <button type="button" onClick={() => jumpToPillar('custom')} className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm cursor-pointer">
                  <img src="/images/products/cricket-jersey.jpg" alt="Custom Jersey & T-Shirt Printing" className="aspect-square w-full object-cover transition group-hover:scale-105" />
                  <span className="absolute inset-x-2 bottom-2 rounded-lg bg-seva-700/90 px-2.5 py-1 text-center text-[11px] font-bold leading-tight text-white">Custom Jersey &amp; T-Shirt Printing</span>
                </button>
                <button type="button" onClick={() => jumpToPillar('shop')} className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm cursor-pointer">
                  <img src="/images/products/earbuds.jpg" alt="Daily Gadgets" className="aspect-square w-full object-cover transition group-hover:scale-105" />
                  <span className="absolute inset-x-2 bottom-2 rounded-lg bg-trust-950/85 px-2.5 py-1 text-center text-[11px] font-bold text-white">Gadgets &amp; Home</span>
                </button>
              </div>
            </div>
          </section>
        )}

        {/* Prominent New Module: जन समस्या समाधान एवं फील्ड सहायता सेवा */}
        {(pillar === 'all' || pillar === 'assistance') && assistanceData && (
          <AssistanceSection
            lang={lang}
            settings={settings}
            data={assistanceData}
            onNavigateCustomer={onNavigateCustomer}
            onNavigateAgent={onNavigateAgent}
          />
        )}

        {/* Existing Pillar: Finance, Insurance & Digital Seva Kendra */}
        {(pillar === 'all' || pillar === 'finance') && (
          <FinanceSection lang={lang} partnerLinks={partnerLinks} settings={settings} />
        )}

        {/* Existing Pillar: Fashion & Lifestyle Storefront */}
        {(pillar === 'all' || pillar === 'shop') && (
          <StorefrontSection
            lang={lang}
            products={products}
            settings={settings}
            onBuyProduct={(p, sz) => {
              setCheckoutProduct(p);
              setCheckoutSize(sz);
            }}
          />
        )}

        {/* Existing Pillar: Custom Print & Gift Studio */}
        {(pillar === 'all' || pillar === 'custom') && <CustomPrintSection lang={lang} settings={settings} />}

        {/* Existing FAQ Accordion */}
        {pillar === 'all' && (
          <section id="faq" aria-labelledby="faq-heading" className="border-t border-slate-200 bg-white py-12">
            <div className="mx-auto max-w-4xl px-4 sm:px-6">
              <h2 id="faq-heading" className="text-center text-2xl font-extrabold text-trust-950">
                {copy.faqHeading}
              </h2>
              <div className="faq-accordion mt-6 space-y-3">
                {FAQS.map((item) => (
                  <details key={item.q} className="rounded-2xl border border-slate-200 bg-slate-50 open:border-blue-200 open:bg-white">
                    <summary className="min-h-[54px] px-5 py-3.5 text-sm font-bold text-slate-900 sm:text-base">
                      <span>{item.q}</span>
                    </summary>
                    <div className="border-t border-slate-100 px-5 py-3.5 text-sm text-slate-600 leading-relaxed">
                      {item.a}
                    </div>
                  </details>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Branded Footer */}
      <footer className="bg-trust-950 text-blue-100">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <div className="grid gap-8 md:grid-cols-12">
            <div className="md:col-span-5">
              <p className="text-xl font-black tracking-tight text-white">{settings.brandName}</p>
              <p className="text-xs font-semibold text-emerald-300">{tagline}</p>
              <p className="mt-3 text-xs text-blue-200/90 leading-relaxed">
                {isHi
                  ? 'निजी जन समस्या समाधान एवं फील्ड सहायता, फाइनेंस/बीमा/CSC सहायता, फैशन सुपर-स्टोर और कस्टम प्रिंटिंग स्टूडियो — तारापुर, मुंगेर, बिहार।'
                  : 'Independent Public Assistance & Field Support, Finance/Insurance/CSC Desk, Fashion Super-Store, and Custom Printing Studio — Tarapur, Munger, Bihar.'}
              </p>
              <a
                href="/logo.png"
                download="tarapur-trendz-logo.png"
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300 hover:underline"
              >
                Download HD Brand Logo (PNG)
              </a>
            </div>
            <div className="space-y-2.5 text-sm md:col-span-4">
              <p className="font-bold text-white">{copy.ownerLabel}: {settings.ownerName}</p>
              <p className="flex items-start gap-2 text-xs sm:text-sm">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                <span>{settings.address}</span>
              </p>
              <p className="flex items-center gap-2 text-xs sm:text-sm">
                <Clock className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                <span>{lang === 'hi' ? settings.workingHoursHi : settings.workingHoursEn}</span>
              </p>
              <a href={telHref} className="flex items-center gap-2 text-sm font-bold text-white hover:text-emerald-300">
                <Phone className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                <span>{settings.phone}</span>
              </a>
            </div>
            <div className="flex flex-col gap-2 md:col-span-3 md:items-end">
              <a href={generalWa} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-seva-600 px-4 text-xs font-bold text-white hover:bg-seva-700">
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>WhatsApp</span>
              </a>
              <button type="button" onClick={onNavigateCustomer} className="text-xs font-semibold text-emerald-200 hover:text-white cursor-pointer">
                {isHi ? 'ग्राहक डैशबोर्ड (/customer)' : 'Customer Dashboard (/customer)'}
              </button>
              <button type="button" onClick={onNavigateAgent} className="text-xs font-semibold text-emerald-200 hover:text-white cursor-pointer">
                {isHi ? 'फील्ड एजेंट पोर्टल (/agent)' : 'Field Agent Panel (/agent)'}
              </button>
              <button type="button" onClick={onNavigateAdmin} className="inline-flex items-center gap-1 text-xs font-semibold text-blue-200 hover:text-white cursor-pointer">
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Owner Panel (/admin)</span>
              </button>
            </div>
          </div>
          <div className="mt-8 border-t border-white/15 pt-4 text-center text-xs text-blue-200/80 sm:text-left">
            © {new Date().getFullYear()} {settings.brandName} • {settings.ownerName}. All rights reserved.
          </div>
        </div>
      </footer>

      {/* Floating Click-to-Call + WhatsApp Buttons (Desktop + Tablet) */}
      <div className="fixed bottom-6 right-6 z-40 hidden flex-col items-end gap-2.5 lg:flex">
        <a
          href={telHref}
          aria-label={isHi ? 'कॉल करें' : 'Call support'}
          className="inline-flex h-12 items-center gap-2 rounded-full bg-trust-900 px-4 text-xs font-extrabold text-white shadow-xl transition hover:scale-105 hover:bg-trust-800"
        >
          <Phone className="h-5 w-5 text-emerald-300" aria-hidden="true" />
          <span>{isHi ? 'कॉल करें' : 'Call'}</span>
        </a>
        <a
          href={generalWa}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat with TARAPUR TRENDZ on WhatsApp"
          className="inline-flex h-14 items-center gap-2 rounded-full bg-seva-600 px-5 text-sm font-extrabold text-white shadow-xl transition hover:scale-105 hover:bg-seva-700"
        >
          <MessageCircle className="h-6 w-6" aria-hidden="true" />
          <span>{copy.waSupport}</span>
        </a>
      </div>

      {/* Sticky Bottom Mobile Navigation Bar */}
      <nav aria-label="Mobile navigation" className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 shadow-[0_-4px_16px_rgb(15_23_42/0.08)] backdrop-blur-md lg:hidden">
        <div className="mx-auto grid max-w-lg grid-cols-5">
          {[
            { id: 'all' as const, label: copy.navHome, icon: Home },
            { id: 'assistance' as const, label: isHi ? 'जन सहायता' : 'Help', icon: Users },
            { id: 'finance' as const, label: copy.navFinance, icon: Landmark },
            { id: 'shop' as const, label: copy.navShop, icon: ShoppingBag },
          ].map((item) => {
            const Icon = item.icon;
            const active = pillar === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => jumpToPillar(item.id)}
                className={`flex min-h-[58px] flex-col items-center justify-center gap-0.5 text-[10px] font-bold cursor-pointer ${
                  active ? 'text-seva-700' : 'text-slate-600'
                }`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
          <a
            href={generalWa}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-[58px] flex-col items-center justify-center gap-0.5 bg-seva-50 text-[10px] font-extrabold text-seva-700"
          >
            <MessageCircle className="h-5 w-5" aria-hidden="true" />
            <span>{copy.navWa}</span>
          </a>
        </div>
      </nav>

      {/* Dual Checkout Modal */}
      <CheckoutModal
        open={Boolean(checkoutProduct)}
        onClose={() => setCheckoutProduct(null)}
        product={checkoutProduct}
        selectedSize={checkoutSize}
        settings={settings}
      />
    </div>
  );
}
