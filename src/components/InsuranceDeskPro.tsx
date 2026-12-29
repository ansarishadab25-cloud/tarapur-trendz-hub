import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  BellRing,
  Bike,
  Car,
  CheckCircle2,
  FileCheck2,
  HeartPulse,
  MessageCircle,
  Shield,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { buildWhatsAppUrl } from '../data/catalog';
import { NativeDialog } from './NativeDialog';
import type { Lang, SiteSettings } from '../data/types';

interface InsuranceDeskProProps {
  lang: Lang;
  settings: SiteSettings;
}

interface InsurancePlanCard {
  id: 'bike' | 'car_commercial' | 'health' | 'life';
  titleEn: string;
  titleHi: string;
  subtitleEn: string;
  subtitleHi: string;
  badgeEn: string;
  badgeHi: string;
  needsVehicle: boolean;
  needsAge: boolean;
  fieldHint: string;
  policyLabel: string;
  tone: string;
  icon: typeof Bike;
}

const INSURANCE_CARDS: InsurancePlanCard[] = [
  {
    id: 'bike',
    titleEn: 'Two-Wheeler (Bike/Scooter) Insurance',
    titleHi: 'टू-व्हीलर (बाइक / स्कूटी) बीमा',
    subtitleEn: 'Third-Party & Comprehensive plans starting at ₹538/yr* with instant PDF.',
    subtitleHi: 'थर्ड-पार्टी और कॉम्प्रिहेंसिव प्लान ₹538/वर्ष* से, तुरंत PDF।',
    badgeEn: '5-Min PDF',
    badgeHi: '5 मिनट में PDF',
    needsVehicle: true,
    needsAge: false,
    fieldHint: 'e.g. BR08 AB 1234',
    policyLabel: 'Two-Wheeler (Bike/Scooter)',
    tone: 'bg-seva-600 text-white',
    icon: Bike,
  },
  {
    id: 'car_commercial',
    titleEn: 'Private Car & Commercial Vehicle',
    titleHi: 'प्राइवेट कार और कमर्शियल वाहन बीमा',
    subtitleEn: 'Car, Auto, Tractor & Pickup insurance with Zero-Dep & NCB transfer.',
    subtitleHi: 'कार, ऑटो, ट्रैक्टर व पिकअप बीमा — ज़ीरो-डेप और NCB ट्रांसफर।',
    badgeEn: 'Auto/Tractor/Pickup',
    badgeHi: 'ऑटो/ट्रैक्टर/पिकअप',
    needsVehicle: true,
    needsAge: false,
    fieldHint: 'e.g. BR08 C 4567',
    policyLabel: 'Private Car / Commercial Vehicle',
    tone: 'bg-trust-700 text-white',
    icon: Car,
  },
  {
    id: 'health',
    titleEn: 'Family Health & Medical Insurance',
    titleHi: 'फैमिली हेल्थ व मेडिकल बीमा',
    subtitleEn: 'Cashless hospitalization cover from ₹5 Lakh to ₹1 Crore for your family.',
    subtitleHi: 'पूरे परिवार के लिए ₹5 लाख से ₹1 करोड़ तक कैशलेस अस्पताल कवर।',
    badgeEn: 'Tax Saver 80D',
    badgeHi: 'कैशलेस इलाज',
    needsVehicle: false,
    needsAge: true,
    fieldHint: 'e.g. 32 Years (Eldest member)',
    policyLabel: 'Family Health & Medical',
    tone: 'bg-emerald-700 text-white',
    icon: HeartPulse,
  },
  {
    id: 'life',
    titleEn: 'Term & Life Insurance Plans',
    titleHi: 'टर्म और जीवन बीमा प्लान',
    subtitleEn: 'Secure your family’s future with high claim-settlement term & savings plans.',
    subtitleHi: 'परिवार की सुरक्षा के लिए उच्च क्लेम सेटलमेंट वाले टर्म व जीवन बीमा।',
    badgeEn: 'High Claim Ratio',
    badgeHi: 'परिवार सुरक्षा',
    needsVehicle: false,
    needsAge: true,
    fieldHint: 'e.g. 29 Years',
    policyLabel: 'Term & Life Insurance',
    tone: 'bg-trust-900 text-white',
    icon: Shield,
  },
];

const TRUST_BADGES = [
  { labelEn: 'Instant Policy PDF on WhatsApp', labelHi: 'WhatsApp पर तुरंत पॉलिसी PDF', icon: FileCheck2 },
  { labelEn: '45+ Insurers Comparison', labelHi: '45+ बीमा कंपनियों की तुलना', icon: ShieldCheck },
  { labelEn: 'Cashless Garage Support', labelHi: 'कैशलेस गैराज सहायता', icon: Wrench },
  { labelEn: 'Free Renewal Reminder', labelHi: 'मुफ़्त रिन्यूअल रिमाइंडर', icon: BellRing },
];

export function InsuranceDeskPro({ lang, settings }: InsuranceDeskProProps) {
  const [selectedCard, setSelectedCard] = useState<InsurancePlanCard | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [vehicleOrAge, setVehicleOrAge] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [savedRef, setSavedRef] = useState<string | null>(null);

  const openQuoteModal = (card: InsurancePlanCard) => {
    setSelectedCard(card);
    setName('');
    setPhone('');
    setVehicleOrAge('');
    setError('');
    setSavedRef(null);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedCard) return;
    setError('');
    setBusy(true);
    try {
      const cleanedVehicle = selectedCard.needsVehicle ? vehicleOrAge.trim().toUpperCase() : '';
      const notes = selectedCard.needsAge ? `Age: ${vehicleOrAge.trim()}` : '';
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.replace(/\D/g, ''),
          category: 'insurance',
          serviceName: `${selectedCard.policyLabel} Insurance`,
          vehicleNumber: cleanedVehicle,
          policyType: selectedCard.id,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save quote request.');
      setSavedRef(data.refCode);

      // Build encoded Hindi WhatsApp message and open automatically after save
      const waText = `नमस्ते ${settings.brandName}! मुझे 5-मिनट में "${selectedCard.titleHi}" का सबसे अच्छा कोटेशन चाहिए।\nRef ID: ${data.refCode}\nनाम: ${name.trim()}\nमोबाइल: ${phone.trim()}${
        cleanedVehicle ? `\nगाड़ी नंबर: ${cleanedVehicle}` : ''
      }${selectedCard.needsAge && vehicleOrAge.trim() ? `\nउम्र: ${vehicleOrAge.trim()}` : ''}\nकृपया 45+ कंपनियों की तुलना करके WhatsApp पर कोट भेजें।`;
      window.open(buildWhatsAppUrl(settings.whatsappNumber, waText), '_blank', 'noopener,noreferrer');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save quote right now.');
    } finally {
      setBusy(false);
    }
  };

  const modalWaUrl = selectedCard
    ? buildWhatsAppUrl(
        settings.whatsappNumber,
        `नमस्ते ${settings.brandName}! मुझे "${selectedCard.titleHi}" का कोटेशन चाहिए।${
          savedRef ? `\nRef ID: ${savedRef}` : ''
        }\nनाम: ${name || '-'}\nमोबाइल: ${phone || '-'}${
          selectedCard.needsVehicle && vehicleOrAge ? `\nगाड़ी नंबर: ${vehicleOrAge.toUpperCase()}` : ''
        }${selectedCard.needsAge && vehicleOrAge ? `\nउम्र: ${vehicleOrAge}` : ''}`
      )
    : '#';

  return (
    <div className="overflow-hidden rounded-3xl border border-blue-200/80 bg-gradient-to-br from-trust-950 via-trust-900 to-trust-800 p-5 text-white shadow-lg sm:p-7">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-seva-600 px-3 py-1 text-xs font-extrabold text-white">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>TurtlemintPro PoSP • 5-Minute Insurance Desk</span>
          </span>
          <h3 className="mt-2.5 text-xl font-black sm:text-2xl">
            {lang === 'hi'
              ? 'बाइक, कार/कमर्शियल, हेल्थ और जीवन बीमा कोटेशन'
              : 'Get Instant 5-Minute Insurance Quotes'}
          </h3>
          <p className="mt-1 text-xs text-blue-100 sm:text-sm">
            {lang === 'hi'
              ? 'किसी भी कार्ड पर क्लिक करें — लीड सुरक्षित होगी और WhatsApp पर तुरंत तुलना मिलेगी।'
              : 'Tap any plan below for an instant quote — saves directly to our desk & opens WhatsApp.'}
          </p>
        </div>
      </div>

      {/* 4 Dedicated Insurance Cards */}
      <div className="mt-5 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {INSURANCE_CARDS.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.id}
              className="flex flex-col justify-between rounded-2xl bg-white p-4 text-slate-900 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${card.tone}`}>
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="rounded-full border border-emerald-200 bg-seva-50 px-2 py-0.5 text-[10px] font-bold text-seva-700">
                    {lang === 'hi' ? card.badgeHi : card.badgeEn}
                  </span>
                </div>
                <h4 className="mt-3 text-sm font-extrabold text-trust-950 leading-snug">
                  {lang === 'hi' ? card.titleHi : card.titleEn}
                </h4>
                <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                  {lang === 'hi' ? card.subtitleHi : card.subtitleEn}
                </p>
              </div>
              <button
                type="button"
                onClick={() => openQuoteModal(card)}
                className="mt-4 flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl bg-seva-600 px-3 text-xs font-extrabold text-white transition hover:bg-seva-700 cursor-pointer"
              >
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{lang === 'hi' ? '5-मिनट कोट पाएं' : 'Get Instant Quote'}</span>
              </button>
            </div>
          );
        })}
      </div>

      {/* 4 Trust Badges Strip */}
      <div className="mt-5 grid grid-cols-1 gap-2.5 border-t border-white/15 pt-4 sm:grid-cols-2 lg:grid-cols-4">
        {TRUST_BADGES.map((badge) => {
          const Icon = badge.icon;
          return (
            <div key={badge.labelEn} className="flex items-center gap-2 text-xs font-bold text-emerald-200">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/10 text-emerald-300">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="text-white">{lang === 'hi' ? badge.labelHi : badge.labelEn}</span>
            </div>
          );
        })}
      </div>

      {/* Instant Quote Modal */}
      <NativeDialog
        open={Boolean(selectedCard)}
        onClose={() => setSelectedCard(null)}
        titleId="ins-pro-modal-title"
        title={
          savedRef
            ? `Quote Saved! (${savedRef})`
            : selectedCard
              ? lang === 'hi'
                ? selectedCard.titleHi
                : selectedCard.titleEn
              : ''
        }
        subtitle={
          selectedCard
            ? lang === 'hi'
              ? '45+ बीमा कंपनियों से तुलना — WhatsApp पर तुरंत PDF पाएं।'
              : '45+ Insurers Comparison • Instant Policy PDF on WhatsApp'
            : ''
        }
      >
        {selectedCard &&
          (savedRef ? (
            <div className="space-y-4 text-center" role="status">
              <CheckCircle2 className="mx-auto h-12 w-12 text-seva-600" aria-hidden="true" />
              <p className="text-sm text-slate-700">
                Your quote request has been saved to our desk with Reference ID{' '}
                <strong className="font-mono text-trust-900">{savedRef}</strong>.
              </p>
              <a
                href={modalWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-seva-600 px-5 text-sm font-bold text-white hover:bg-seva-700"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>Send Details on WhatsApp ({settings.phone})</span>
              </a>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              {error && (
                <div
                  role="alert"
                  className="flex items-center gap-2 rounded-xl bg-red-50 p-3 text-xs font-semibold text-red-700"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}
              <div>
                <label htmlFor="ins-pro-name" className="block text-xs font-bold text-slate-700">
                  Full Name *
                </label>
                <input
                  id="ins-pro-name"
                  required
                  minLength={2}
                  maxLength={100}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Customer Name"
                  className="mt-1 min-h-[46px] w-full rounded-xl border border-slate-300 px-3.5"
                />
              </div>
              <div>
                <label htmlFor="ins-pro-phone" className="block text-xs font-bold text-slate-700">
                  10-Digit Mobile / WhatsApp Number *
                </label>
                <input
                  id="ins-pro-phone"
                  type="tel"
                  inputMode="numeric"
                  required
                  pattern="[6-9][0-9]{9}"
                  maxLength={10}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="9876543210"
                  className="mt-1 min-h-[46px] w-full rounded-xl border border-slate-300 px-3.5"
                />
              </div>
              <div>
                <label htmlFor="ins-pro-extra" className="block text-xs font-bold text-slate-700">
                  {selectedCard.needsVehicle ? 'Vehicle Registration Number *' : 'Age of Primary Member *'}
                </label>
                <input
                  id="ins-pro-extra"
                  required
                  maxLength={24}
                  value={vehicleOrAge}
                  onChange={(e) =>
                    setVehicleOrAge(selectedCard.needsVehicle ? e.target.value.toUpperCase() : e.target.value)
                  }
                  placeholder={selectedCard.fieldHint}
                  className={`mt-1 min-h-[46px] w-full rounded-xl border border-slate-300 px-3.5 ${
                    selectedCard.needsVehicle ? 'font-mono uppercase' : ''
                  }`}
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-seva-600 px-5 text-sm font-extrabold text-white hover:bg-seva-700 disabled:opacity-70 cursor-pointer"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>{busy ? 'Saving...' : 'Save Quote & Open WhatsApp'}</span>
              </button>
            </form>
          ))}
      </NativeDialog>
    </div>
  );
}
