import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  MapPin,
  MessageCircle,
  Printer,
  ShieldCheck,
  Sparkles,
  Truck,
} from 'lucide-react';
import { NativeDialog } from './NativeDialog';
import { BrandBadge } from './BrandLogo';
import { buildWhatsAppUrl, estimateDelivery } from '../data/catalog';
import type { Product, SiteSettings } from '../data/types';

interface CheckoutModalProps {
  open: boolean;
  onClose: () => void;
  product: Product | null;
  selectedSize: string;
  settings: SiteSettings;
}

interface PlacedOrder {
  id: string;
  orderCode: string;
  productTitle: string;
  size: string;
  quantity: number;
  unitPrice: number;
  upiDiscount: number;
  totalAmount: number;
  paymentMethod: 'cod' | 'upi';
  createdAt: string;
}

export function CheckoutModal({ open, onClose, product, selectedSize, settings }: CheckoutModalProps) {
  const [size, setSize] = useState(selectedSize);
  const [quantity, setQuantity] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'upi'>('upi');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [addressLine, setAddressLine] = useState('');
  const [pincode, setPincode] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('Bihar');
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [placed, setPlaced] = useState<PlacedOrder | null>(null);

  useEffect(() => {
    if (open && product) {
      setSize(selectedSize || product.sizes[0] || 'Free Size');
      setQuantity(1);
      setPaymentMethod('upi');
      setError('');
      setPlaced(null);
    }
  }, [open, product, selectedSize]);

  if (!product) return null;

  const pinInfo = estimateDelivery(pincode);
  const subtotal = product.sellingPrice * quantity;
  const upiDiscount = paymentMethod === 'upi' ? 50 : 0;
  const payable = Math.max(0, subtotal - upiDiscount);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    if (!e.currentTarget.checkValidity()) {
      e.currentTarget.reportValidity();
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: product.id,
          size,
          quantity,
          paymentMethod,
          customerName: customerName.trim(),
          customerPhone: customerPhone.replace(/\D/g, ''),
          addressLine: addressLine.trim(),
          pincode: pincode.replace(/\D/g, ''),
          city: city.trim(),
          state: state.trim(),
          website: honeypot,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not place order.');
        return;
      }
      setPlaced(data.order);
    } catch {
      setError('Network error. Please confirm your order on WhatsApp.');
    } finally {
      setSubmitting(false);
    }
  };

  const confirmWaText = placed
    ? `Hi ${settings.brandName}! Please confirm my order:\nOrder ID: #${placed.orderCode}\nItem: ${placed.productTitle}\nSize: ${placed.size} | Qty: ${placed.quantity}\nPayment: ${placed.paymentMethod === 'upi' ? 'UPI Prepaid (₹50 OFF)' : 'Cash on Delivery (COD)'}\nTotal: ₹${placed.totalAmount}\nName: ${customerName}\nMobile: ${customerPhone}\nAddress: ${addressLine}, ${city}, ${state} - ${pincode}`
    : '';

  return (
    <NativeDialog
      open={open}
      onClose={onClose}
      titleId="checkout-title"
      title={placed ? `Order Confirmed (#${placed.orderCode})` : 'Fast 1-Step Checkout'}
      subtitle={placed ? 'Tap WhatsApp below for 1-click order confirmation (no fake RTO delays).' : product.title}
      wide={Boolean(placed)}
    >
      {placed ? (
        <div className="space-y-5">
          {/* Printable Invoice Card */}
          <div className="printable-invoice rounded-2xl border border-slate-200 bg-slate-50 p-5 text-left text-sm">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-3">
              <div className="flex items-start gap-2.5">
                <BrandBadge className="h-12 w-12 shrink-0" />
                <div>
                  <p className="text-lg font-extrabold text-trust-900">{settings.brandName}</p>
                  <p className="text-xs text-slate-600">{settings.taglineEn}</p>
                  <p className="mt-1 text-xs text-slate-600">Owner: {settings.ownerName}</p>
                  <p className="text-xs text-slate-600">{settings.address}</p>
                  <p className="text-xs font-semibold text-trust-700">{settings.phone}</p>
                </div>
              </div>
              <div className="text-left sm:text-right">
                <p className="inline-flex items-center gap-1 rounded-full bg-seva-100 px-3 py-1 text-xs font-bold text-seva-700">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  RETAIL INVOICE
                </p>
                <p className="mt-1.5 font-mono text-base font-extrabold text-trust-900">#{placed.orderCode}</p>
                <p className="text-xs text-slate-500">
                  {new Date(placed.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                </p>
              </div>
            </div>

            <div className="mt-3 grid gap-3 sm:grid-cols-2 border-b border-slate-200 pb-3">
              <div>
                <p className="text-[11px] font-bold uppercase text-slate-500">Deliver To</p>
                <p className="font-bold text-slate-900">{customerName}</p>
                <p className="text-xs text-slate-700">+91 {customerPhone}</p>
                <p className="text-xs text-slate-600">
                  {addressLine}, {city}, {state} - {pincode}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase text-slate-500">Payment Mode</p>
                <p className="font-bold text-slate-900">
                  {placed.paymentMethod === 'upi' ? 'UPI Prepaid (Extra ₹50 OFF)' : 'Cash on Delivery (COD)'}
                </p>
                {pinInfo.valid && <p className="mt-1 text-xs text-seva-700">{pinInfo.eta}</p>}
              </div>
            </div>

            <div className="mt-3 space-y-1.5">
              <div className="flex justify-between gap-2">
                <span className="font-medium text-slate-800">
                  {placed.productTitle} ({placed.size} × {placed.quantity})
                </span>
                <span className="font-bold">₹{placed.unitPrice * placed.quantity}</span>
              </div>
              {placed.upiDiscount > 0 && (
                <div className="flex justify-between gap-2 text-seva-700">
                  <span>UPI Prepaid Instant Discount</span>
                  <span className="font-bold">−₹{placed.upiDiscount}</span>
                </div>
              )}
              <div className="flex justify-between gap-2 border-t border-slate-300 pt-2 text-base font-extrabold text-trust-900">
                <span>Total Payable</span>
                <span>₹{placed.totalAmount}</span>
              </div>
            </div>
          </div>

          <div className="no-print flex flex-col gap-2.5 sm:flex-row">
            <a
              href={buildWhatsAppUrl(settings.whatsappNumber, confirmWaText)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-xl bg-seva-600 px-5 text-sm font-bold text-white shadow-sm hover:bg-seva-700"
            >
              <MessageCircle className="h-5 w-5" aria-hidden="true" />
              <span>Confirm Order on WhatsApp</span>
            </a>
            <button
              type="button"
              onClick={() => window.print()}
              className="flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 text-sm font-bold text-slate-800 hover:bg-slate-50 cursor-pointer"
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              <span>Print Invoice</span>
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="visually-hidden" aria-hidden="true">
            <input type="text" tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
          </div>

          {error && (
            <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {/* Product mini summary */}
          <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-trust-50 p-3">
            <img src={product.images[0]} alt={product.title} className="h-16 w-16 rounded-xl object-cover border border-slate-200 bg-white" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-extrabold text-slate-900">{product.title}</p>
              <p className="text-xs font-semibold text-trust-700">₹{product.sellingPrice} each • MRP <s className="text-slate-400">₹{product.mrp}</s></p>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <select
                  aria-label="Size"
                  value={size}
                  onChange={(e) => setSize(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-bold"
                >
                  {product.sizes.map((s) => (
                    <option key={s} value={s}>Size: {s}</option>
                  ))}
                </select>
                <div className="inline-flex items-center rounded-lg border border-slate-300 bg-white">
                  <button type="button" onClick={() => setQuantity(Math.max(1, quantity - 1))} className="px-2.5 py-1 text-xs font-bold cursor-pointer">−</button>
                  <span className="px-2 text-xs font-extrabold">{quantity}</span>
                  <button type="button" onClick={() => setQuantity(Math.min(20, quantity + 1))} className="px-2.5 py-1 text-xs font-bold cursor-pointer">+</button>
                </div>
              </div>
            </div>
          </div>

          {/* Dual Payment Choice */}
          <fieldset>
            <legend className="text-sm font-bold text-slate-800">Select Payment Method</legend>
            <div className="mt-2 grid gap-2.5 sm:grid-cols-2">
              <label className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 transition ${paymentMethod === 'upi' ? 'border-seva-600 bg-seva-50 ring-1 ring-seva-600' : 'border-slate-300 bg-white'}`}>
                <input type="radio" name="pay" checked={paymentMethod === 'upi'} onChange={() => setPaymentMethod('upi')} className="mt-1 accent-emerald-600" />
                <div>
                  <span className="inline-flex items-center gap-1 text-sm font-extrabold text-seva-700">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    UPI Prepaid
                  </span>
                  <span className="block text-xs font-semibold text-emerald-800">Extra ₹50 Instant OFF!</span>
                </div>
              </label>
              <label className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 transition ${paymentMethod === 'cod' ? 'border-trust-700 bg-trust-50 ring-1 ring-trust-700' : 'border-slate-300 bg-white'}`}>
                <input type="radio" name="pay" checked={paymentMethod === 'cod'} onChange={() => setPaymentMethod('cod')} className="mt-1 accent-blue-700" />
                <div>
                  <span className="inline-flex items-center gap-1 text-sm font-extrabold text-trust-900">
                    <Truck className="h-3.5 w-3.5" aria-hidden="true" />
                    Cash on Delivery
                  </span>
                  <span className="block text-xs text-slate-600">Pay cash when delivered</span>
                </div>
              </label>
            </div>
          </fieldset>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="co-name" className="block text-xs font-bold text-slate-700">Full Name *</label>
              <input id="co-name" required minLength={2} maxLength={100} value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Your Name" className="field-input mt-1 min-h-[46px] w-full rounded-xl border border-slate-300 px-3" />
            </div>
            <div>
              <label htmlFor="co-phone" className="block text-xs font-bold text-slate-700">10-Digit Mobile *</label>
              <input id="co-phone" type="tel" inputMode="numeric" required pattern="[6-9][0-9]{9}" maxLength={10} value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value.replace(/\D/g, '').slice(0, 10))} placeholder="9876543210" className="field-input mt-1 min-h-[46px] w-full rounded-xl border border-slate-300 px-3" />
            </div>
          </div>

          <div>
            <label htmlFor="co-addr" className="block text-xs font-bold text-slate-700">Village / Street / House / Landmark *</label>
            <input id="co-addr" required minLength={5} maxLength={260} value={addressLine} onChange={(e) => setAddressLine(e.target.value)} placeholder="Near Gandhi Chowk, Ghazipur" className="field-input mt-1 min-h-[46px] w-full rounded-xl border border-slate-300 px-3" />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="co-pin" className="block text-xs font-bold text-slate-700">Pincode *</label>
              <input id="co-pin" type="tel" inputMode="numeric" required pattern="[1-9][0-9]{5}" maxLength={6} value={pincode} onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="813221" className="field-input mt-1 min-h-[46px] w-full rounded-xl border border-slate-300 px-3 font-mono" />
            </div>
            <div>
              <label htmlFor="co-city" className="block text-xs font-bold text-slate-700">City / Town *</label>
              <input id="co-city" required maxLength={80} value={city} onChange={(e) => setCity(e.target.value)} placeholder="Tarapur" className="field-input mt-1 min-h-[46px] w-full rounded-xl border border-slate-300 px-3" />
            </div>
            <div>
              <label htmlFor="co-state" className="block text-xs font-bold text-slate-700">State *</label>
              <input id="co-state" required maxLength={80} value={state} onChange={(e) => setState(e.target.value)} placeholder="Bihar" className="field-input mt-1 min-h-[46px] w-full rounded-xl border border-slate-300 px-3" />
            </div>
          </div>

          {pinInfo.valid && (
            <p className="flex items-center gap-1.5 rounded-lg bg-seva-50 px-3 py-2 text-xs font-semibold text-seva-700">
              <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{pinInfo.eta}</span>
            </p>
          )}

          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Item Total ({quantity})</span>
              <span>₹{subtotal}</span>
            </div>
            {upiDiscount > 0 && (
              <div className="flex justify-between font-semibold text-seva-700">
                <span>UPI Prepaid Discount</span>
                <span>−₹{upiDiscount}</span>
              </div>
            )}
            <div className="mt-1 flex justify-between border-t border-slate-200 pt-1.5 text-base font-extrabold text-trust-900">
              <span>Total Payable</span>
              <span>₹{payable}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-trust-700 px-5 text-base font-bold text-white shadow-sm hover:bg-trust-800 disabled:opacity-70 cursor-pointer"
          >
            {submitting ? 'Placing Order...' : `Place Order — ₹${payable}`}
          </button>

          <p className="flex items-center justify-center gap-1.5 text-xs text-slate-500">
            <ShieldCheck className="h-4 w-4 text-seva-600" aria-hidden="true" />
            <span>Safe delivery & 1-click WhatsApp confirmation from {settings.brandName}.</span>
          </p>
        </form>
      )}
    </NativeDialog>
  );
}
