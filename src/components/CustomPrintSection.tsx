import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ImagePlus,
  MessageCircle,
  Palette,
  ShieldAlert,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { buildWhatsAppUrl, CUSTOM_PRINT_TEMPLATES } from '../data/catalog';
import { tr } from '../data/translations';
import type { Lang, SiteSettings } from '../data/types';

interface CustomPrintSectionProps {
  lang: Lang;
  settings: SiteSettings;
}

// Client-side resize & compress so photo/logo stays crisp & comfortably under 450 KB in Firestore
function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 720;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Canvas unavailable'));
        ctx.drawImage(img, 0, 0, width, height);
        const out = file.type === 'image/png' ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', 0.8);
        if (out.length > 560000) {
          resolve(canvas.toDataURL('image/jpeg', 0.65));
        } else {
          resolve(out);
        }
      };
      img.onerror = () => reject(new Error('Invalid image file'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.readAsDataURL(file);
  });
}

export function CustomPrintSection({ lang, settings }: CustomPrintSectionProps) {
  const copy = tr(lang);
  const [selectedId, setSelectedId] = useState(CUSTOM_PRINT_TEMPLATES[0].id);
  const template = CUSTOM_PRINT_TEMPLATES.find((c) => c.id === selectedId) || CUSTOM_PRINT_TEMPLATES[0];

  const [colorName, setColorName] = useState(template.colors[0].name);
  const [size, setSize] = useState(template.sizes[0]);
  const [quantity, setQuantity] = useState(1);
  const [customText, setCustomText] = useState('TARAPUR XI');
  const [designDataUrl, setDesignDataUrl] = useState('');
  const [designFileName, setDesignFileName] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'advance_100' | 'upi_full'>('advance_100');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [savedOrderCode, setSavedOrderCode] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const activeColor = template.colors.find((c) => c.name === colorName) || template.colors[0];
  const isBulk = quantity >= template.minBulkQty;
  const unitPrice = isBulk ? template.bulkPrice : template.basePrice;
  const estimatedTotal = unitPrice * quantity;
  const advanceDue = paymentMethod === 'advance_100' ? Math.min(100, estimatedTotal) : estimatedTotal;

  const handleSelectTemplate = (id: string) => {
    const next = CUSTOM_PRINT_TEMPLATES.find((c) => c.id === id);
    if (!next) return;
    setSelectedId(id);
    setColorName(next.colors[0].name);
    setSize(next.sizes[0]);
    setSavedOrderCode(null);
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    setError('');
    const file = e.target.files?.[0];
    if (!file) return;
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) {
      setError('Please upload a PNG, JPG, or WebP image file.');
      return;
    }
    try {
      const compressed = await compressImageToDataUrl(file);
      setDesignDataUrl(compressed);
      setDesignFileName(file.name.slice(0, 100));
    } catch {
      setError('Could not process this image. Please try another photo or send it on WhatsApp.');
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    if (!e.currentTarget.checkValidity()) {
      e.currentTarget.reportValidity();
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/custom-orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productType: template.title,
          color: activeColor.name,
          size,
          quantity,
          customText: customText.trim(),
          designDataUrl,
          designFileName,
          paymentMethod,
          customerName: customerName.trim(),
          customerPhone: customerPhone.replace(/\D/g, ''),
          notes: notes.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not save custom print order.');
        return;
      }
      setSavedOrderCode(data.order.orderCode);
    } catch {
      setError('Network error. Send your design straight to WhatsApp (+91 9768886886).');
    } finally {
      setSubmitting(false);
    }
  };

  const waSummary = `Hi ${settings.brandName}! Custom Print Order Request${savedOrderCode ? ` (#${savedOrderCode})` : ''}:\n• Item: ${template.title}\n• Color: ${activeColor.name} | Size: ${size}\n• Quantity: ${quantity} pcs${isBulk ? ' (BULK WHOLESALE RATE)' : ''}\n• Custom Text: ${customText || '(None)'}\n• Photo/Logo: ${designFileName ? `Uploaded (${designFileName})` : 'Will send here'}\n• Payment: ${paymentMethod === 'advance_100' ? '₹100 Advance Booking' : 'Full UPI Prepaid'} (Est. ₹${estimatedTotal})\n• Name: ${customerName || '-'}\n• Mobile: ${customerPhone || '-'}${notes ? `\n• Notes: ${notes}` : ''}\nPlease confirm advance payment UPI ID!`;

  return (
    <section id="custom-print" aria-labelledby="custom-heading" className="scroll-mt-24 border-y border-slate-200 bg-white py-12">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-seva-50 px-3 py-1 text-xs font-bold text-seva-700 border border-emerald-200">
            <Palette className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Custom Print & Gift Zone • Zero-Loss POD</span>
          </span>
          <h2 id="custom-heading" className="mt-2 text-2xl font-extrabold text-trust-950 sm:text-3xl">
            {copy.customTitle}
          </h2>
          <p className="mt-2 text-sm text-slate-600 sm:text-base">{copy.customSub}</p>
        </div>

        {/* 4 Custom Template Selector Cards */}
        <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {CUSTOM_PRINT_TEMPLATES.map((tpl) => {
            const active = tpl.id === selectedId;
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => handleSelectTemplate(tpl.id)}
                className={`overflow-hidden rounded-2xl border p-2.5 text-left transition cursor-pointer ${
                  active ? 'border-trust-700 bg-trust-50 ring-2 ring-trust-700/30 shadow-sm' : 'border-slate-200 bg-white hover:border-trust-600'
                }`}
              >
                <img src={tpl.image} alt={tpl.title} className="aspect-square w-full rounded-xl object-cover bg-slate-100" />
                <p className="mt-2 text-xs font-extrabold text-slate-900 sm:text-sm leading-tight">
                  {lang === 'hi' ? tpl.titleHi : tpl.title}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">{tpl.subtitle}</p>
                <p className="mt-1 text-xs font-extrabold text-seva-700">
                  ₹{tpl.basePrice} <span className="font-semibold text-slate-500">({tpl.minBulkQty}+ ₹{tpl.bulkPrice})</span>
                </p>
              </button>
            );
          })}
        </div>

        {/* Live 2D Customizer Studio */}
        <div className="mt-8 grid gap-6 rounded-3xl border border-slate-200 bg-slate-50 p-5 sm:p-7 lg:grid-cols-12">
          {/* Live Preview Canvas */}
          <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5">
            <span className="mb-3 rounded-full bg-trust-100 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-trust-900">
              Live 2D Preview • {activeColor.name}
            </span>

            {/* Styled garment / mug preview surface */}
            <div
              className="relative flex aspect-square w-full max-w-[280px] flex-col items-center justify-center rounded-3xl border-4 border-slate-200 p-6 shadow-inner transition-colors duration-200"
              style={{ backgroundColor: activeColor.hex, color: activeColor.textHex }}
            >
              {template.id === 'photo-magic-mug' ? (
                <div className="absolute right-[-18px] top-1/2 h-24 w-7 -translate-y-1/2 rounded-r-full border-[6px] border-l-0" style={{ borderColor: activeColor.hex === '#FFFFFF' ? '#CBD5E1' : '#334155' }} />
              ) : (
                <div className="absolute top-3 h-4 w-20 rounded-b-full border-2 border-t-0 opacity-40" style={{ borderColor: activeColor.textHex }} />
              )}

              <div className="flex flex-col items-center justify-center gap-3 text-center">
                {designDataUrl ? (
                  <img
                    src={designDataUrl}
                    alt="Uploaded custom preview"
                    className="h-28 w-28 rounded-xl border-2 border-white/60 object-contain bg-white/10 p-1 shadow-sm"
                  />
                ) : (
                  <div className="flex h-24 w-24 items-center justify-center rounded-2xl border-2 border-dashed opacity-55" style={{ borderColor: activeColor.textHex }}>
                    <ImagePlus className="h-8 w-8" aria-hidden="true" />
                  </div>
                )}
                <p className="max-w-[210px] break-words text-lg font-extrabold tracking-wide uppercase leading-tight">
                  {customText || 'YOUR NAME'}
                </p>
                <span className="text-[10px] font-bold opacity-70">
                  {template.id === 'cricket-team-jersey' ? 'TARAPUR PREMIER EDITION' : settings.brandName}
                </span>
              </div>
            </div>

            {isBulk && (
              <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-seva-600 px-3.5 py-1.5 text-xs font-extrabold text-white">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Wholesale Discount Applied! (₹{unitPrice}/pc)
              </div>
            )}

            <p className="mt-3 text-center text-xs text-slate-500">
              Preview is indicative. Our designer shares the final HD mockup on WhatsApp before printing.
            </p>
          </div>

          {/* Customizer Form */}
          <div className="lg:col-span-7">
            {savedOrderCode ? (
              <div className="flex h-full flex-col items-center justify-center space-y-4 rounded-2xl bg-white p-6 text-center shadow-sm" role="status" aria-live="polite">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-seva-100 text-seva-700">
                  <CheckCircle2 className="h-9 w-9" aria-hidden="true" />
                </div>
                <h3 className="text-xl font-extrabold text-trust-950">Design Saved! Order #{savedOrderCode}</h3>
                <p className="max-w-md text-sm text-slate-600">
                  Your custom print specifications{designFileName ? ' and uploaded photo/logo' : ''} are safely saved for Md Shadab Ansari’s Print Desk. Confirm your{' '}
                  <strong>₹{advanceDue}</strong> {paymentMethod === 'advance_100' ? 'Advance Booking' : 'Full UPI Prepaid'} on WhatsApp now!
                </p>
                <a
                  href={buildWhatsAppUrl(settings.whatsappNumber, waSummary)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-[54px] w-full max-w-md items-center justify-center gap-2 rounded-xl bg-seva-600 px-6 text-base font-bold text-white hover:bg-seva-700"
                >
                  <MessageCircle className="h-5 w-5" aria-hidden="true" />
                  <span>{copy.sendDesignWa}</span>
                </a>
                <button
                  type="button"
                  onClick={() => setSavedOrderCode(null)}
                  className="text-sm font-bold text-trust-700 hover:underline cursor-pointer"
                >
                  Create Another Custom Design
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl bg-white p-5 shadow-sm">
                {/* Smart Anti-Loss Banner */}
                <div className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-amber-950">
                  <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" aria-hidden="true" />
                  <div className="text-xs sm:text-sm">
                    <p className="font-extrabold">{copy.antiLossTitle}</p>
                    <p className="mt-0.5 text-amber-900">{copy.antiLossSub}</p>
                  </div>
                </div>

                {error && (
                  <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
                    <span>{error}</span>
                  </div>
                )}

                {/* Color swatches */}
                <div>
                  <span className="block text-xs font-bold uppercase tracking-wide text-slate-600">Select Color: {activeColor.name}</span>
                  <div className="mt-2 flex flex-wrap gap-2.5">
                    {template.colors.map((c) => (
                      <button
                        key={c.name}
                        type="button"
                        onClick={() => setColorName(c.name)}
                        aria-label={`Select color ${c.name}`}
                        aria-pressed={activeColor.name === c.name}
                        className={`flex h-10 items-center gap-2 rounded-xl border-2 px-3 text-xs font-bold cursor-pointer ${
                          activeColor.name === c.name ? 'border-trust-700 ring-2 ring-trust-700/20' : 'border-slate-200'
                        }`}
                      >
                        <span className="h-5 w-5 rounded-full border border-slate-300" style={{ backgroundColor: c.hex }} />
                        <span>{c.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label htmlFor="cp-size" className="block text-xs font-bold text-slate-700">Size</label>
                    <select id="cp-size" value={size} onChange={(e) => setSize(e.target.value)} className="mt-1 min-h-[46px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-bold">
                      {template.sizes.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="cp-qty" className="block text-xs font-bold text-slate-700">Quantity (10+ Bulk Discount)</label>
                    <input
                      id="cp-qty"
                      type="number"
                      min={1}
                      max={500}
                      value={quantity}
                      onChange={(e) => setQuantity(Math.max(1, Math.min(500, Number(e.target.value) || 1)))}
                      className="mt-1 min-h-[46px] w-full rounded-xl border border-slate-300 px-3 font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700">Est. Total</label>
                    <div className="mt-1 flex min-h-[46px] items-center justify-between rounded-xl bg-trust-50 px-3 font-extrabold text-trust-900">
                      <span>₹{estimatedTotal}</span>
                      <span className="text-[11px] font-semibold text-seva-700">₹{unitPrice}/pc</span>
                    </div>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="cp-text" className="block text-xs font-bold text-slate-700">Custom Name / Quote / Team Name</label>
                    <input
                      id="cp-text"
                      type="text"
                      maxLength={80}
                      value={customText}
                      onChange={(e) => setCustomText(e.target.value)}
                      placeholder="e.g. SHADAB 07 / Happy Birthday"
                      className="mt-1 min-h-[46px] w-full rounded-xl border border-slate-300 px-3"
                    />
                  </div>
                  <div>
                    <label htmlFor="cp-file" className="block text-xs font-bold text-slate-700">Upload Photo / Team Logo (PNG/JPG)</label>
                    <div className="mt-1 flex items-center gap-2">
                      <input ref={fileRef} id="cp-file" type="file" accept="image/png,image/jpeg,image/webp" onChange={handleFileChange} className="w-full text-xs file:mr-2 file:rounded-lg file:border-0 file:bg-trust-100 file:px-3 file:py-2 file:text-xs file:font-bold file:text-trust-900 cursor-pointer" />
                      {designDataUrl && (
                        <button type="button" onClick={() => { setDesignDataUrl(''); setDesignFileName(''); if (fileRef.current) fileRef.current.value = ''; }} aria-label="Remove image" className="p-2 text-red-600 cursor-pointer">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Payment Method (NO COD Option!) */}
                <fieldset>
                  <legend className="text-xs font-bold text-slate-700">Booking Payment (COD Disabled for Custom Print)</legend>
                  <div className="mt-1.5 grid gap-2 sm:grid-cols-2">
                    <label className={`flex cursor-pointer items-center gap-2 rounded-xl border p-3 text-xs font-bold ${paymentMethod === 'advance_100' ? 'border-seva-600 bg-seva-50 text-seva-700 ring-1 ring-seva-600' : 'border-slate-300 bg-white text-slate-700'}`}>
                      <input type="radio" name="cpPay" checked={paymentMethod === 'advance_100'} onChange={() => setPaymentMethod('advance_100')} className="accent-emerald-600" />
                      <span>₹100 Advance Booking (Balance on Delivery)</span>
                    </label>
                    <label className={`flex cursor-pointer items-center gap-2 rounded-xl border p-3 text-xs font-bold ${paymentMethod === 'upi_full' ? 'border-trust-700 bg-trust-50 text-trust-900 ring-1 ring-trust-700' : 'border-slate-300 bg-white text-slate-700'}`}>
                      <input type="radio" name="cpPay" checked={paymentMethod === 'upi_full'} onChange={() => setPaymentMethod('upi_full')} className="accent-blue-700" />
                      <span>Full UPI Prepaid (₹{estimatedTotal})</span>
                    </label>
                  </div>
                </fieldset>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="cp-name" className="block text-xs font-bold text-slate-700">Your Name *</label>
                    <input id="cp-name" required minLength={2} maxLength={100} value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Customer Name" className="field-input mt-1 min-h-[46px] w-full rounded-xl border border-slate-300 px-3" />
                  </div>
                  <div>
                    <label htmlFor="cp-phone" className="block text-xs font-bold text-slate-700">WhatsApp Number *</label>
                    <input id="cp-phone" type="tel" inputMode="numeric" required pattern="[6-9][0-9]{9}" maxLength={10} value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value.replace(/\D/g, '').slice(0, 10))} placeholder="9876543210" className="field-input mt-1 min-h-[46px] w-full rounded-xl border border-slate-300 px-3" />
                  </div>
                </div>

                <div>
                  <label htmlFor="cp-notes" className="block text-xs font-bold text-slate-700">Team Players List / Special Instructions (Optional)</label>
                  <input id="cp-notes" maxLength={300} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. Sizes: 4 M, 4 L, 3 XL with numbers 1–11" className="mt-1 min-h-[46px] w-full rounded-xl border border-slate-300 px-3" />
                </div>

                <div className="flex flex-col gap-2.5 sm:flex-row">
                  <button type="submit" disabled={submitting} className="flex min-h-[50px] flex-1 items-center justify-center rounded-xl bg-trust-700 px-5 text-sm font-extrabold text-white hover:bg-trust-800 disabled:opacity-70 cursor-pointer">
                    {submitting ? 'Saving Design...' : `Save Order (₹${advanceDue} ${paymentMethod === 'advance_100' ? 'Advance' : 'UPI'})`}
                  </button>
                  <a
                    href={buildWhatsAppUrl(settings.whatsappNumber, waSummary)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-h-[50px] items-center justify-center gap-2 rounded-xl bg-seva-600 px-5 text-sm font-bold text-white hover:bg-seva-700"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    <span>Quick WhatsApp</span>
                  </a>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
