import { useState } from 'react';
import { CheckCircle2, MapPin, MessageCircle, ShoppingBag, Star, Truck } from 'lucide-react';
import { buildWhatsAppUrl, estimateDelivery } from '../data/catalog';
import { tr } from '../data/translations';
import type { Lang, Product, ProductCategory, SiteSettings } from '../data/types';

interface StorefrontSectionProps {
  lang: Lang;
  products: Product[];
  settings: SiteSettings;
  onBuyProduct: (product: Product, size: string) => void;
}

export function StorefrontSection({ lang, products, settings, onBuyProduct }: StorefrontSectionProps) {
  const copy = tr(lang);
  const [activeCategory, setActiveCategory] = useState<'all' | ProductCategory>('all');
  const [selectedSizes, setSelectedSizes] = useState<Record<string, string>>({});
  const [pinInput, setPinInput] = useState('');
  const [checkedPin, setCheckedPin] = useState<string | null>(null);

  const categories: { id: 'all' | ProductCategory; label: string }[] = [
    { id: 'all', label: copy.allCategories },
    { id: 'women', label: copy.catWomen },
    { id: 'men', label: copy.catMen },
    { id: 'kids', label: copy.catKids },
    { id: 'home_gadgets', label: copy.catHome },
  ];

  const visibleProducts = products.filter(
    (p) => p.isActive && (activeCategory === 'all' || p.category === activeCategory)
  );
  const pinResult = checkedPin ? estimateDelivery(checkedPin) : null;

  return (
    <section id="shop" aria-labelledby="shop-heading" className="scroll-mt-24 py-10 sm:py-12">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-trust-100 px-3 py-1 text-xs font-bold text-trust-900">
              <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Fashion & Lifestyle Store</span>
            </span>
            <h2 id="shop-heading" className="mt-2 text-2xl font-extrabold text-trust-950 sm:text-3xl">
              Trending Collection • Pan-India COD
            </h2>
          </div>

          {/* Inline Pincode Delivery Checker */}
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <div className="relative">
                <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-trust-700" aria-hidden="true" />
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={6}
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder={copy.pincodePlaceholder}
                  aria-label="Delivery pincode"
                  className="min-h-[44px] w-44 rounded-xl border border-slate-300 bg-white pl-9 pr-3 font-mono text-sm"
                />
              </div>
              <button
                type="button"
                onClick={() => setCheckedPin(pinInput)}
                className="min-h-[44px] rounded-xl bg-trust-900 px-4 text-xs font-bold text-white hover:bg-trust-700 cursor-pointer"
              >
                {copy.checkPincode}
              </button>
            </div>
            {pinResult && (
              <p className={`text-xs font-semibold ${pinResult.valid ? 'text-seva-700' : 'text-red-600'}`}>
                {pinResult.valid ? (
                  <span className="inline-flex items-center gap-1">
                    <Truck className="h-3.5 w-3.5" aria-hidden="true" />
                    {pinResult.eta}
                  </span>
                ) : (
                  'Enter valid 6-digit Indian pincode.'
                )}
              </p>
            )}
          </div>
        </div>

        {/* Category filter pills */}
        <div className="mt-6 flex gap-2 overflow-x-auto pb-1">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategory(cat.id)}
              className={`min-h-[44px] shrink-0 whitespace-nowrap rounded-xl border px-4 text-sm font-bold transition cursor-pointer ${
                activeCategory === cat.id
                  ? 'border-trust-700 bg-trust-700 text-white shadow-sm'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-trust-50'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Product Grid */}
        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {visibleProducts.map((p) => {
            const discountPct = p.mrp > p.sellingPrice ? Math.round(((p.mrp - p.sellingPrice) / p.mrp) * 100) : 0;
            const currentSize = selectedSizes[p.id] || p.sizes[0] || 'Free Size';
            const title = lang === 'hi' ? p.titleHi : p.title;
            const waText = `Hi ${settings.brandName}! I want to order:\n• Product: ${p.title}\n• Price: ₹${p.sellingPrice} (MRP ₹${p.mrp})\n• Selected Size: ${currentSize}\n• Payment: COD / UPI (₹50 OFF on UPI)\nPlease share delivery details.`;

            return (
              <article
                key={p.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition hover:border-trust-600 hover:shadow-md"
              >
                <div className="relative aspect-square overflow-hidden bg-slate-100">
                  <img
                    src={p.images[0]}
                    alt={title}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-300 hover:scale-105"
                  />
                  {discountPct > 0 && (
                    <span className="absolute left-2.5 top-2.5 rounded-lg bg-seva-600 px-2 py-1 text-xs font-extrabold text-white shadow-sm">
                      {discountPct}% OFF
                    </span>
                  )}
                  {p.badge && (
                    <span className="absolute right-2.5 top-2.5 rounded-lg bg-trust-950/85 px-2 py-1 text-[11px] font-bold text-white">
                      {p.badge}
                    </span>
                  )}
                  {!p.inStock && (
                    <div className="absolute inset-0 flex items-center justify-center bg-slate-900/55">
                      <span className="rounded-xl bg-white px-3 py-1.5 text-xs font-extrabold text-red-700">
                        {copy.outOfStock}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-1.5 py-0.5 font-bold text-amber-700">
                      <Star className="h-3 w-3 fill-amber-500 text-amber-500" aria-hidden="true" />
                      {p.rating.toFixed(1)} ({p.reviewCount})
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-seva-700">
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      COD
                    </span>
                  </div>

                  <h3 className="mt-2 line-clamp-2 text-sm font-bold text-slate-900 leading-snug">{title}</h3>

                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="text-xl font-extrabold text-trust-950">₹{p.sellingPrice}</span>
                    <span className="text-xs font-medium text-slate-400 line-through">₹{p.mrp}</span>
                    <span className="ml-auto text-[11px] font-bold text-seva-700">₹{p.sellingPrice - 50} UPI</span>
                  </div>

                  {/* Size selector */}
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {p.sizes.map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setSelectedSizes((prev) => ({ ...prev, [p.id]: sz }))}
                        className={`min-h-[32px] rounded-lg border px-2 text-[11px] font-bold transition cursor-pointer ${
                          currentSize === sz
                            ? 'border-trust-700 bg-trust-900 text-white'
                            : 'border-slate-300 bg-slate-50 text-slate-700 hover:border-trust-600'
                        }`}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>

                  <div className="mt-4 flex flex-col gap-2 pt-1">
                    <button
                      type="button"
                      disabled={!p.inStock}
                      onClick={() => onBuyProduct(p, currentSize)}
                      className="flex min-h-[44px] w-full items-center justify-center rounded-xl bg-trust-700 px-3 text-xs font-extrabold text-white transition hover:bg-trust-800 disabled:bg-slate-300 cursor-pointer"
                    >
                      {copy.buyCodUpi}
                    </button>
                    <a
                      href={buildWhatsAppUrl(settings.whatsappNumber, waText)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl border border-seva-600 bg-seva-50 px-3 text-xs font-bold text-seva-700 transition hover:bg-seva-100"
                    >
                      <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{copy.orderWa}</span>
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
