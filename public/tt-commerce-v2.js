(() => {
  'use strict';

  const WA_NUMBER = '919768886886';
  const CART_KEY = 'tt_cart_v1';
  const SUPPLIERS = ['Amazon', 'Flipkart', 'Meesho', 'Shopsy', 'Qikink', 'Wholesale Supplier', 'Local Stock'];

  let publicProducts = [];
  let publicLoaded = false;
  let selectedPrintMode = 'jersey'; // 'jersey' | 'tshirt'

  function getLang() {
    const activeBtn = document.querySelector('header [aria-pressed="true"]');
    const txt = (activeBtn?.textContent || '').trim();
    if (txt.includes('हिंदी')) return 'hi';
    if (txt.toLowerCase().includes('hing')) return 'hing';
    const hl = (document.documentElement.lang || '').toLowerCase();
    if (hl.startsWith('hi')) return 'hi';
    return 'hing';
  }

  function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function readCart() {
    try {
      const raw = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
      return Array.isArray(raw) ? raw : [];
    } catch { return []; }
  }

  function writeCart(items) {
    try { localStorage.setItem(CART_KEY, JSON.stringify(items)); } catch {}
    renderCartFab();
  }

  function addToCart(prod, size) {
    if (!prod || prod.businessModel === 'affiliate') return;
    const cart = readCart();
    const resolvedSize = size || (Array.isArray(prod.sizes) && prod.sizes[0]) || 'Free Size';
    const existing = cart.find((i) => i.id === prod.id && i.size === resolvedSize);
    if (existing) existing.qty = Math.min(20, (existing.qty || 1) + 1);
    else cart.push({
      id: prod.id,
      title: prod.title,
      price: Number(prod.sellingPrice) || 0,
      mrp: Number(prod.mrp) || 0,
      image: (prod.images && prod.images[0]) || '',
      size: resolvedSize,
      model: prod.businessModel || 'reselling',
      qty: 1
    });
    writeCart(cart);
    toast(getLang() === 'hi' ? `"${prod.title}" कार्ट में जुड़ गया!` : `Added "${prod.title}" to Cart!`);
  }

  function toast(msg) {
    let el = document.getElementById('ttc-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'ttc-toast';
      el.style.cssText = 'position:fixed;top:76px;left:50%;transform:translateX(-50%);z-index:100;background:#0f172a;color:#fff;padding:10px 16px;border-radius:999px;font-size:12px;font-weight:700;box-shadow:0 8px 24px rgba(0,0,0,0.22);border:1px solid #10b981;max-width:92vw;text-align:center;';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.style.display = 'block';
    clearTimeout(toast._t);
    toast._t = setTimeout(() => { el.style.display = 'none'; }, 2400);
  }

  function renderCartFab() {
    const cart = readCart();
    const totalQty = cart.reduce((s, i) => s + (i.qty || 1), 0);
    let fab = document.getElementById('ttc-cart-fab');
    if (location.pathname.startsWith('/admin') || totalQty === 0) {
      fab?.remove();
      return;
    }
    if (!fab) {
      fab = document.createElement('button');
      fab.id = 'ttc-cart-fab';
      fab.type = 'button';
      fab.setAttribute('aria-label', 'Open shopping cart');
      fab.addEventListener('click', openCartModal);
      document.body.appendChild(fab);
    }
    const label = getLang() === 'hi' ? 'कार्ट' : 'Cart';
    fab.innerHTML = `🛒 ${label} <span class="ttc-fab-count">${totalQty}</span>`;
  }

  function openCartModal() {
    document.getElementById('ttc-cart-modal')?.remove();
    const cart = readCart();
    const lang = getLang();
    const subtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
    const upiDiscount = subtotal >= 150 ? 50 : 0;
    const upiTotal = Math.max(0, subtotal - upiDiscount);

    const waLines = [
      `नमस्ते TARAPUR TRENDZ! मुझे यह Cart ऑर्डर करना है:`,
      ...cart.map((i, idx) => `${idx + 1}. ${i.title} | Size: ${i.size} | Qty: ${i.qty} | ₹${i.price * i.qty}`),
      `Subtotal: ₹${subtotal}`,
      upiDiscount ? `UPI Prepaid (-₹50 OFF): ₹${upiTotal}` : '',
      `कृपया COD / UPI पेमेंट कन्फर्म करें।`
    ].filter(Boolean).join('\n');
    const waHref = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(waLines)}`;

    const modal = document.createElement('div');
    modal.id = 'ttc-cart-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Shopping Cart');
    modal.innerHTML = `
      <div class="ttc-cart-sheet">
        <div class="ttc-cart-head">
          <h3>🛒 ${lang === 'hi' ? 'आपका कार्ट' : 'Your Cart'} (${cart.reduce((s, i) => s + i.qty, 0)})</h3>
          <button type="button" class="ttc-cart-close" aria-label="Close">×</button>
        </div>
        ${cart.length === 0 ? `<p style="text-align:center;color:#64748b;padding:24px 0;">${lang === 'hi' ? 'कार्ट खाली है।' : 'Cart is empty.'}</p>` : `
          <div class="ttc-cart-items">
            ${cart.map((item, idx) => `
              <div class="ttc-cart-item" data-idx="${idx}">
                ${item.image ? `<img src="${esc(item.image)}" alt="${esc(item.title)}" />` : ''}
                <div class="ttc-cart-info">
                  <strong>${esc(item.title)}</strong>
                  <span>Size: ${esc(item.size)} • ₹${item.price}</span>
                </div>
                <div class="ttc-qty-ctrl">
                  <button type="button" data-act="dec">−</button>
                  <span>${item.qty}</span>
                  <button type="button" data-act="inc">+</button>
                  <button type="button" data-act="rm" title="Remove" style="color:#b91c1c;">×</button>
                </div>
              </div>
            `).join('')}
          </div>
          <div class="ttc-cart-summary">
            <div><span>${lang === 'hi' ? 'कुल (COD)' : 'Subtotal (COD)'}</span><strong>₹${subtotal}</strong></div>
            ${upiDiscount ? `<div style="color:#047857;"><span>UPI Prepaid Instant OFF</span><strong>−₹${upiDiscount}</strong></div>` : ''}
            <div style="border-top:1px solid #e2e8f0;padding-top:6px;margin-top:6px;">
              <span><strong>${lang === 'hi' ? 'UPI प्रीपेड कुल' : 'UPI Prepaid Total'}</strong></span>
              <strong style="color:#1e3a8a;font-size:15px;">₹${upiTotal}</strong>
            </div>
          </div>
          <a class="ttc-cart-wa-btn" href="${esc(waHref)}" target="_blank" rel="noopener noreferrer">
            💬 ${lang === 'hi' ? 'WhatsApp पर पूरा कार्ट ऑर्डर करें' : 'Order Full Cart on WhatsApp'}
          </a>
        `}
      </div>
    `;
    document.body.appendChild(modal);
    modal.addEventListener('click', (e) => { if (e.target === modal) modal.remove(); });
    modal.querySelector('.ttc-cart-close').addEventListener('click', () => modal.remove());
    modal.querySelectorAll('.ttc-cart-item').forEach((row) => {
      const idx = Number(row.getAttribute('data-idx'));
      row.querySelectorAll('[data-act]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const act = btn.getAttribute('data-act');
          const next = readCart();
          if (!next[idx]) return;
          if (act === 'inc') next[idx].qty = Math.min(20, next[idx].qty + 1);
          else if (act === 'dec') {
            next[idx].qty -= 1;
            if (next[idx].qty <= 0) next.splice(idx, 1);
          } else if (act === 'rm') next.splice(idx, 1);
          writeCart(next);
          openCartModal();
        });
      });
    });
  }

  // 1. Rename Hero "Custom Jerseys" card -> "Custom Jersey & T-Shirt Printing"
  function renameCustomJerseyCard() {
    document.querySelectorAll('span, button').forEach((el) => {
      if (el.children.length === 0 && el.textContent.trim() === 'Custom Jerseys') {
        el.textContent = 'Custom Jersey & T-Shirt Printing';
        el.style.fontSize = '10.5px';
        el.style.lineHeight = '1.2';
      }
    });
  }

  // 2. Add 2-option selector inside #custom-print (Jersey vs T-Shirt + Stopover App notice)
  function selectPrintTemplate(mode) {
    selectedPrintMode = mode;
    const section = document.getElementById('custom-print');
    if (!section) return;
    section.querySelectorAll('.ttc-print-opt').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-mode') === mode));
    });
    const kw = mode === 'jersey' ? 'jersey' : 't-shirt';
    const buttons = Array.from(section.querySelectorAll('button')).filter((b) => !b.classList.contains('ttc-print-opt'));
    const match = buttons.find((b) => {
      const t = (b.textContent || '').toLowerCase();
      return mode === 'jersey' ? t.includes('jersey') : (t.includes('t-shirt') || t.includes('photo tee') || t.includes('tee'));
    });
    if (match) match.click();
  }

  function enhanceCustomPrint() {
    const section = document.getElementById('custom-print');
    if (!section || document.getElementById('ttc-print-switcher')) return;
    const lang = getLang();
    const wrap = document.createElement('div');
    wrap.id = 'ttc-print-switcher';
    wrap.className = 'ttc-print-switcher';
    wrap.innerHTML = `
      <div class="ttc-print-grid" role="group" aria-label="Custom printing options">
        <button type="button" class="ttc-print-opt" data-mode="jersey" aria-pressed="${selectedPrintMode === 'jersey'}">
          <span class="ttc-po-icon" aria-hidden="true">🏏</span>
          <div>
            <strong>Custom Jersey Printing</strong>
            <span>${lang === 'hi' ? 'क्रिकेट टीम, स्कूल, कोचिंग व स्पोर्ट्स जर्सी' : 'Cricket teams, schools, coaching & sports jerseys'}</span>
          </div>
        </button>
        <button type="button" class="ttc-print-opt" data-mode="tshirt" aria-pressed="${selectedPrintMode === 'tshirt'}">
          <span class="ttc-po-icon" aria-hidden="true">👕</span>
          <div>
            <strong>Custom T-Shirt Printing</strong>
            <span>${lang === 'hi' ? 'नाम, फोटो, लोगो व इवेंट टी-शर्ट प्रिंटिंग' : 'Personalized name, photo, logo & event T-shirts'}</span>
          </div>
        </button>
      </div>
      <div class="ttc-stopover-note">
        <span>ℹ️</span>
        <span>${lang === 'hi'
          ? 'Custom Jersey & T-Shirt Printing के ऑर्डर वेबसाइट मालिक द्वारा Stopover App से मैन्युअली मैनेज किए जाते हैं। डिज़ाइन अपलोड करें, साइज़/रंग/क्वांटिटी चुनें और WhatsApp पर ऑर्डर एन्क्वायरी भेजें।'
          : 'Custom Jersey & T-Shirt Printing orders are manually managed by the owner using the Stopover App. Submit requirements, upload your design, pick size/colour/quantity & send enquiries via WhatsApp.'
        }</span>
      </div>
    `;
    const anchor = section.querySelector('h2')?.parentElement?.nextElementSibling || section.firstElementChild?.firstElementChild;
    if (anchor && anchor.parentElement) {
      anchor.parentElement.insertBefore(wrap, anchor);
    } else {
      section.prepend(wrap);
    }
    wrap.querySelectorAll('.ttc-print-opt').forEach((btn) => {
      btn.addEventListener('click', () => selectPrintTemplate(btn.getAttribute('data-mode')));
    });
  }

  // 3. Load public products & enhance #shop cards with 3 models + Cart + Affiliate Disclosure
  async function loadPublicProducts() {
    if (publicLoaded) return;
    publicLoaded = true;
    try {
      const res = await fetch('/api/public/products');
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) publicProducts = data;
      }
    } catch {}
    enhanceShop();
  }

  function matchProductForCard(article) {
    const imgSrc = (article.querySelector('img')?.getAttribute('src') || '').trim();
    const titleText = (article.querySelector('h3')?.textContent || '').trim().toLowerCase();
    return publicProducts.find((p) => {
      const pImg = (p.images && p.images[0]) || '';
      if (pImg && imgSrc && imgSrc.includes(pImg)) return true;
      if (p.title && titleText && titleText.includes(p.title.toLowerCase().slice(0, 18))) return true;
      return false;
    });
  }

  function enhanceShop() {
    const shop = document.getElementById('shop');
    if (!shop) return;
    const lang = getLang();

    if (!shop.querySelector('.ttc-disclosure-box')) {
      const box = document.createElement('div');
      box.className = 'ttc-disclosure-box';
      box.textContent = lang === 'hi'
        ? 'Affiliate Disclosure: कुछ उत्पाद Amazon, Flipkart, Meesho या Shopsy affiliate links के माध्यम से सूचीबद्ध हैं। इन लिंक से खरीदारी करने पर बिना अतिरिक्त शुल्क के हमें छोटा कमीशन मिल सकता है। Dropshipping & Reselling उत्पादों पर Add to Cart, Buy Now और WhatsApp ऑर्डर उपलब्ध हैं।'
        : 'Affiliate Disclosure: Selected Ethnic & Fashion and Gadgets & Home products are linked via Amazon, Flipkart, Meesho, or Shopsy affiliate links. Purchases through these links may earn us a small commission at no extra cost to you. Dropshipping & Reselling items support Add to Cart, Buy Now, and WhatsApp orders.';
      shop.appendChild(box);
    }

    if (!publicProducts.length) return;
    shop.querySelectorAll('article').forEach((card) => {
      if (card.dataset.ttcEnhanced === '1') return;
      const prod = matchProductForCard(card);
      if (!prod) return;
      card.dataset.ttcEnhanced = '1';

      const model = ['affiliate', 'dropshipping', 'reselling'].includes(prod.businessModel) ? prod.businessModel : 'reselling';
      const titleEl = card.querySelector('h3');
      if (titleEl && !card.querySelector('.ttc-model-badge')) {
        const badge = document.createElement('span');
        badge.className = 'ttc-model-badge';
        badge.setAttribute('data-model', model);
        if (model === 'affiliate') badge.textContent = `${prod.affiliatePlatform || 'Partner'} Affiliate`;
        else if (model === 'dropshipping') badge.textContent = 'Dropshipping';
        else badge.textContent = 'Reselling';
        titleEl.parentElement.insertBefore(badge, titleEl);
      }

      if (model === 'affiliate' && prod.affiliateUrl) {
        // Hide direct COD/UPI checkout button on affiliate products & show Affiliate Redirect + Disclosure
        card.querySelectorAll('button').forEach((btn) => {
          const t = (btn.textContent || '').toLowerCase();
          if (t.includes('buy now') || t.includes('order') || t.includes('खरीदें')) btn.style.display = 'none';
        });
        card.querySelectorAll('a[href*="wa.me"]').forEach((a) => { a.style.display = 'none'; });

        const affLink = document.createElement('a');
        affLink.className = 'ttc-aff-btn';
        affLink.href = prod.affiliateUrl;
        affLink.target = '_blank';
        affLink.rel = 'sponsored noopener noreferrer';
        affLink.textContent = `Buy on ${prod.affiliatePlatform || 'Partner'} ↗`;

        const disc = document.createElement('p');
        disc.className = 'ttc-aff-disc';
        disc.textContent = lang === 'hi' ? 'Affiliate लिंक — अतिरिक्त शुल्क नहीं।' : 'Affiliate link — commission may apply at no extra cost.';

        card.appendChild(affLink);
        card.appendChild(disc);
      } else {
        // Dropshipping / Reselling: add "Add to Cart" button alongside Buy Now & WhatsApp
        const cartBtn = document.createElement('button');
        cartBtn.type = 'button';
        cartBtn.className = 'ttc-cart-add';
        cartBtn.textContent = lang === 'hi' ? '🛒 कार्ट में जोड़ें (Add to Cart)' : '🛒 Add to Cart';
        cartBtn.addEventListener('click', () => {
          const activeSizeBtn = card.querySelector('button[aria-pressed="true"]');
          const size = activeSizeBtn ? activeSizeBtn.textContent.trim() : (prod.sizes?.[0] || 'Free Size');
          addToCart(prod, size);
        });
        card.appendChild(cartBtn);
      }
    });
  }

  // 4. Admin Panel Enhancement (/admin) — Secure 3-Model Commerce Manager + Authorized URL Parser + Profit Margin Calc
  async function getFirebaseIdToken() {
    return new Promise((resolve) => {
      try {
        const req = indexedDB.open('firebaseLocalStorageDb');
        req.onerror = () => resolve(null);
        req.onsuccess = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains('firebaseLocalStorage')) return resolve(null);
          const tx = db.transaction('firebaseLocalStorage', 'readonly');
          const store = tx.objectStore('firebaseLocalStorage');
          const getAll = store.getAll();
          getAll.onerror = () => resolve(null);
          getAll.onsuccess = () => {
            const rec = (getAll.result || []).find((r) => r?.value?.stsTokenManager?.accessToken);
            const mgr = rec?.value?.stsTokenManager;
            if (!mgr?.accessToken) return resolve(null);
            // Skip stale/expired token so Firebase SDK refreshes it first on reload
            if (typeof mgr.expirationTime === 'number' && mgr.expirationTime - Date.now() < 60_000) {
              return resolve(null);
            }
            resolve(mgr.accessToken);
          };
        };
      } catch { resolve(null); }
    });
  }

  let adminProducts = [];
  let adminFilter = 'all';
  let adminEditingId = null;

  async function mountAdminPanel() {
    if (!location.pathname.startsWith('/admin')) return;
    if (document.getElementById('ttc-admin-panel')) return;
    const token = await getFirebaseIdToken();
    if (!token) return; // Wait until owner signs in with Firebase Google Sign-In

    try {
      const vRes = await fetch('/api/admin/verify', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!vRes.ok) return;
    } catch { return; }

    let activeMainTab = 'products';
    let customSuppliers = [];
    let apiProviders = [];
    let storeSettings = { hideOutOfStock: false, defaultMarkupPercent: 25, autoSyncEnabled: false, customSupplierName: '', customSupplierApiUrl: '' };

    const panel = document.createElement('section');
    panel.id = 'ttc-admin-panel';
    panel.setAttribute('aria-label', 'Products & Supplier Management');
    panel.innerHTML = `
      <div class="ttc-adm-card">
        <div class="ttc-adm-head">
          <h3>📦 Products &amp; Supplier Management</h3>
          <button type="button" class="ttc-adm-btn slate" id="ttc-adm-refresh">↻ Refresh All</button>
        </div>
        <div class="ttc-adm-stopover">
          <strong>Scope:</strong> Applies ONLY to <strong>Ethnic &amp; Fashion</strong> and <strong>Gadgets &amp; Home</strong>. Public Assistance, Finance, Custom Jersey, T-Shirt Printing &amp; Stopover App fulfillment remain unchanged.
        </div>

        <div class="ttc-main-tabs" role="tablist" aria-label="Products & Supplier tabs">
          <button type="button" class="ttc-main-tab" data-mt="products" aria-selected="true">1. Products</button>
          <button type="button" class="ttc-main-tab" data-mt="suppliers" aria-selected="false">2. Suppliers</button>
          <button type="button" class="ttc-main-tab" data-mt="import" aria-selected="false">3. Bulk Import &amp; Sync</button>
          <button type="button" class="ttc-main-tab" data-mt="api" aria-selected="false">4. API Settings</button>
        </div>
        <div id="ttc-adm-msg" class="ttc-adm-msg" style="display:none;"></div>

        <!-- TAB 1: PRODUCTS -->
        <div id="ttc-pane-products">
          <div class="ttc-import-bar">
            <input type="url" id="ttc-url-input" placeholder="Paste Amazon / Flipkart / Meesho / Shopsy HTTPS product URL..." />
            <button type="button" class="ttc-adm-btn" id="ttc-url-import">Import URL</button>
          </div>
          <form class="ttc-adm-form" id="ttc-adm-form">
            <label class="span2">Product Title (English)
              <input type="text" id="ttc-f-title" required placeholder="e.g. Festive Cotton Kurti Set" />
            </label>
            <label class="span2">Hindi Title
              <input type="text" id="ttc-f-titleHi" placeholder="हिंदी नाम (optional)" />
            </label>
            <label>Category
              <select id="ttc-f-cat">
                <option value="women">Women's Ethnic &amp; Fashion</option>
                <option value="men">Men's Fashion</option>
                <option value="kids">Kids Wear</option>
                <option value="home_gadgets">Gadgets &amp; Home</option>
              </select>
            </label>
            <label>Business Model
              <select id="ttc-f-model">
                <option value="reselling">Reselling (Direct Orders)</option>
                <option value="dropshipping">Dropshipping (Direct Orders)</option>
                <option value="affiliate">Affiliate Marketing (Redirect)</option>
              </select>
            </label>
            <label>Supplier / Platform
              <select id="ttc-f-supplier">
                ${SUPPLIERS.map((s) => `<option value="${s}">${s}</option>`).join('')}
              </select>
            </label>
            <label>Supplier Code / SKU
              <input type="text" id="ttc-f-supcode" placeholder="SKU / ASIN / Ref" />
            </label>
            <label>MRP (₹)
              <input type="number" id="ttc-f-mrp" min="1" required value="999" />
            </label>
            <label>Selling Price (₹)
              <input type="number" id="ttc-f-sell" min="1" required value="599" />
            </label>
            <label id="ttc-wrap-cost">Purchase Price (₹)
              <input type="number" id="ttc-f-cost" min="0" value="350" />
            </label>
            <label id="ttc-wrap-ship">Shipping Cost (₹)
              <input type="number" id="ttc-f-ship" min="0" value="60" />
            </label>
            <label class="span2" id="ttc-wrap-aff" style="display:none;">Affiliate URL (HTTPS required)
              <input type="url" id="ttc-f-affurl" placeholder="https://www.amazon.in/dp/..." />
            </label>
            <label id="ttc-wrap-comm" style="display:none;">Commission (%)
              <input type="number" id="ttc-f-comm" min="0" max="100" step="0.5" value="8" />
            </label>
            <label>Sizes (comma-separated)
              <input type="text" id="ttc-f-sizes" value="S,M,L,XL,XXL" />
            </label>
            <label>Colours (comma-separated)
              <input type="text" id="ttc-f-colors" placeholder="Blue,Red,Black" />
            </label>
            <label>Stock Qty
              <input type="number" id="ttc-f-stockqty" min="0" value="10" />
            </label>
            <label>Badge (optional)
              <input type="text" id="ttc-f-badge" placeholder="Trending / Hot" />
            </label>
            <label class="span2">Multiple Images (1 HTTPS URL or /images/... path per line, max 8)
              <textarea id="ttc-f-imgs" rows="2" required>/images/products/embroidered-kurti.jpg</textarea>
            </label>
            <div class="span2" style="display:flex;align-items:flex-end;gap:8px;">
              <button type="button" class="ttc-adm-btn slate" id="ttc-apply-markup">Apply Default Markup %</button>
            </div>
            <div class="ttc-margin-box" id="ttc-margin-calc">
              <span>Automatic Profit Calculation</span>
              <span id="ttc-margin-text">Net Profit: ₹189 (31.6%)</span>
            </div>
            <div class="span2" style="display:flex;gap:12px;align-items:center;">
              <label style="flex-direction:row;align-items:center;gap:5px;"><input type="checkbox" id="ttc-f-stock" checked style="height:auto;"/> In Stock</label>
              <label style="flex-direction:row;align-items:center;gap:5px;"><input type="checkbox" id="ttc-f-active" checked style="height:auto;"/> Active</label>
            </div>
            <div class="span2" style="display:flex;gap:8px;justify-content:flex-end;">
              <button type="button" class="ttc-adm-btn slate" id="ttc-f-reset">Clear</button>
              <button type="submit" class="ttc-adm-btn green" id="ttc-f-save">Save Product</button>
            </div>
          </form>

          <div class="ttc-adm-tabs">
            <button type="button" class="ttc-adm-tab" data-f="all" aria-pressed="true">All</button>
            <button type="button" class="ttc-adm-tab" data-f="affiliate" aria-pressed="false">Affiliate</button>
            <button type="button" class="ttc-adm-tab" data-f="dropshipping" aria-pressed="false">Dropshipping</button>
            <button type="button" class="ttc-adm-tab" data-f="reselling" aria-pressed="false">Reselling</button>
          </div>
          <div class="ttc-adm-table-wrap">
            <table class="ttc-adm-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Model</th>
                  <th>Supplier</th>
                  <th>Stock</th>
                  <th>Purchase</th>
                  <th>Sell</th>
                  <th>Profit &amp; Margin</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody id="ttc-adm-tbody">
                <tr><td colspan="8" style="text-align:center;color:#64748b;">Loading products...</td></tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- TAB 2: SUPPLIERS -->
        <div id="ttc-pane-suppliers" style="display:none;">
          <form class="ttc-adm-form" id="ttc-sup-form">
            <label>Supplier ID (slug)
              <input type="text" id="ttc-s-id" required placeholder="e.g. surat-textile" />
            </label>
            <label>Supplier Name
              <input type="text" id="ttc-s-name" required placeholder="e.g. Surat Wholesale Hub" />
            </label>
            <label>Business Model
              <select id="ttc-s-model">
                <option value="reselling">Reselling</option>
                <option value="dropshipping">Dropshipping</option>
                <option value="affiliate">Affiliate</option>
              </select>
            </label>
            <label>Fulfillment Mode
              <select id="ttc-s-mode">
                <option value="manual">Manual / CSV</option>
                <option value="authorized_api">Authorized API</option>
              </select>
            </label>
            <label class="span2">Portal URL (HTTPS optional)
              <input type="url" id="ttc-s-url" placeholder="https://supplier.example.com" />
            </label>
            <label class="span2">Contact / Notes (confidential)
              <input type="text" id="ttc-s-contact" placeholder="Phone / MOQ / Shipping notes" />
            </label>
            <div class="span2" style="display:flex;align-items:center;font-size:12px;color:#475569;">
              Built-in platforms: <strong>Amazon, Flipkart, Meesho, Shopsy</strong> + your custom wholesale suppliers.
            </div>
            <div class="span2" style="display:flex;gap:8px;justify-content:flex-end;">
              <button type="submit" class="ttc-adm-btn green">Save Supplier</button>
            </div>
          </form>
          <div class="ttc-adm-table-wrap">
            <table class="ttc-adm-table">
              <thead>
                <tr><th>ID</th><th>Name</th><th>Model</th><th>Mode</th><th>Contact / Notes</th><th>Action</th></tr>
              </thead>
              <tbody id="ttc-sup-tbody">
                <tr><td colspan="6" style="text-align:center;color:#64748b;">No custom suppliers added yet.</td></tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- TAB 3: BULK IMPORT & SYNC -->
        <div id="ttc-pane-import" style="display:none;">
          <form class="ttc-adm-form" id="ttc-settings-form">
            <label>Default Profit Markup (%)
              <input type="number" id="ttc-set-markup" min="0" max="500" step="0.5" value="25" />
            </label>
            <label>Sync Frequency
              <select id="ttc-set-freq">
                <option value="60">Every 1 Hour</option>
                <option value="360" selected>Every 6 Hours</option>
                <option value="720">Every 12 Hours</option>
                <option value="1440">Daily (24 Hours)</option>
              </select>
            </label>
            <label style="flex-direction:row;align-items:center;gap:6px;align-self:end;padding-bottom:8px;">
              <input type="checkbox" id="ttc-set-hide-oos" style="height:auto;" /> Hide Out-of-Stock Products
            </label>
            <label style="flex-direction:row;align-items:center;gap:6px;align-self:end;padding-bottom:8px;">
              <input type="checkbox" id="ttc-set-autosync" style="height:auto;" /> Auto Sync ON
            </label>
            <div class="span2" style="display:flex;align-items:center;font-size:12px;color:#475569;" id="ttc-last-sync-info">
              Last Sync: Never
            </div>
            <div class="span2" style="display:flex;align-items:end;justify-content:flex-end;">
              <button type="submit" class="ttc-adm-btn green">Save Settings</button>
            </div>
          </form>

          <div class="ttc-adm-card" style="background:#f8fafc;margin-bottom:14px;">
            <div class="ttc-adm-head">
              <h4 style="margin:0;color:#1e3a8a;">📄 CSV Bulk Product Upload (Meesho / Shopsy / Wholesale)</h4>
              <button type="button" class="ttc-adm-btn slate" id="ttc-csv-sample">↓ Sample CSV</button>
            </div>
            <p style="font-size:12px;color:#475569;margin:0 0 8px;">Columns: <code>title,category,business_model,supplier,purchase_price,shipping_cost,selling_price,mrp,stock,sizes,colors,images,affiliate_url,commission_percent</code> (max 200 rows; multiple images/sizes/colors separated by <code>|</code>).</p>
            <input type="file" id="ttc-csv-file" accept=".csv,text/csv" style="margin-bottom:8px;font-size:12px;" />
            <textarea id="ttc-csv-text" rows="5" style="width:100%;border:1px solid #cbd5e1;border-radius:8px;padding:8px;font-size:12px;font-family:monospace;" placeholder="Paste CSV rows here..."></textarea>
            <div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="ttc-adm-btn" id="ttc-csv-upload">Upload &amp; Import CSV</button>
            </div>
          </div>

          <div class="ttc-adm-card" style="background:#f8fafc;margin-bottom:14px;">
            <h4 style="margin:0 0 8px;color:#1e3a8a;">🔄 Sync Now — Authorised Catalogue, Price &amp; Stock Sync</h4>
            <p style="font-size:12px;color:#475569;margin:0 0 10px;">Sync runs ONLY when real authorized API credentials are configured on the server. No mock/fake data is ever generated.</p>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="ttc-adm-btn" data-sync="amazon">Sync Now: Amazon</button>
              <button type="button" class="ttc-adm-btn" data-sync="flipkart">Sync Now: Flipkart</button>
              <button type="button" class="ttc-adm-btn" data-sync="custom">Sync Now: Custom Supplier</button>
            </div>
          </div>

          <div class="ttc-adm-card" style="background:#ffffff;">
            <div class="ttc-adm-head">
              <h4 style="margin:0;color:#1e3a8a;">🕒 Sync History &amp; Error Logs</h4>
              <button type="button" class="ttc-adm-btn slate" id="ttc-logs-refresh">↻ Refresh Logs</button>
            </div>
            <div class="ttc-adm-table-wrap">
              <table class="ttc-adm-table">
                <thead>
                  <tr><th>Time</th><th>Supplier</th><th>Action</th><th>Status</th><th>Updated / Added</th><th>Details / Error</th></tr>
                </thead>
                <tbody id="ttc-logs-tbody">
                  <tr><td colspan="6" style="text-align:center;color:#64748b;">No sync history yet.</td></tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- TAB 4: API SETTINGS -->
        <div id="ttc-pane-api" style="display:none;">
          <p style="font-size:12px;color:#475569;margin:0 0 12px;">
            API secrets are stored <strong>securely on the server</strong> (Google Cloud Run env vars / secrets) — never saved in browser code or Firestore client collections. Connections are NEVER simulated.
          </p>
          <div class="ttc-api-grid" id="ttc-api-grid">
            <p style="font-size:12px;color:#64748b;">Loading API status...</p>
          </div>
        </div>
      </div>
    `;

    const main = document.querySelector('main') || document.getElementById('root');
    if (main) main.appendChild(panel);
    else document.body.appendChild(panel);

    const $ = (id) => panel.querySelector('#' + id);
    const showMsg = (txt) => {
      const m = $('ttc-adm-msg');
      m.textContent = txt;
      m.style.display = 'block';
    };

    // Main tab switching
    panel.querySelectorAll('.ttc-main-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeMainTab = btn.getAttribute('data-mt');
        panel.querySelectorAll('.ttc-main-tab').forEach((b) => b.setAttribute('aria-selected', String(b === btn)));
        ['products', 'suppliers', 'import', 'api'].forEach((k) => {
          $('ttc-pane-' + k).style.display = k === activeMainTab ? '' : 'none';
        });
      });
    });

    function updateModelUI() {
      const isAff = $('ttc-f-model').value === 'affiliate';
      $('ttc-wrap-aff').style.display = isAff ? '' : 'none';
      $('ttc-wrap-comm').style.display = isAff ? '' : 'none';
      $('ttc-wrap-cost').style.display = isAff ? 'none' : '';
      $('ttc-wrap-ship').style.display = isAff ? 'none' : '';
      updateMarginCalc();
    }

    function updateMarginCalc() {
      const model = $('ttc-f-model').value;
      const sell = Number($('ttc-f-sell').value) || 0;
      const cost = Number($('ttc-f-cost').value) || 0;
      const ship = Number($('ttc-f-ship').value) || 0;
      const comm = Number($('ttc-f-comm').value) || 0;
      const profit = model === 'affiliate' ? Math.round((sell * comm) / 100) : sell - cost - ship;
      const margin = sell > 0 ? Math.round((profit / sell) * 1000) / 10 : 0;
      const box = $('ttc-margin-calc');
      box.classList.toggle('loss', profit < 0);
      $('ttc-margin-text').textContent = model === 'affiliate'
        ? `Est. Commission: ₹${profit} (${margin}%)`
        : `Net Profit: ₹${profit} (${margin}% margin) • Total Cost: ₹${cost + ship}`;
    }

    ['ttc-f-model', 'ttc-f-sell', 'ttc-f-cost', 'ttc-f-ship', 'ttc-f-comm'].forEach((id) => {
      $(id).addEventListener('input', updateModelUI);
      $(id).addEventListener('change', updateModelUI);
    });

    $('ttc-apply-markup').addEventListener('click', () => {
      const cost = Number($('ttc-f-cost').value) || 0;
      const ship = Number($('ttc-f-ship').value) || 0;
      const markup = Number(storeSettings.defaultMarkupPercent) || 25;
      const sell = Math.round((cost + ship) * (1 + markup / 100));
      if (sell > 0) {
        $('ttc-f-sell').value = String(sell);
        updateMarginCalc();
        showMsg(`Applied ${markup}% markup → Selling Price set to ₹${sell}.`);
      }
    });

    function resetForm() {
      adminEditingId = null;
      $('ttc-adm-form').reset();
      $('ttc-f-mrp').value = '999';
      $('ttc-f-sell').value = '599';
      $('ttc-f-cost').value = '350';
      $('ttc-f-ship').value = '60';
      $('ttc-f-comm').value = '8';
      $('ttc-f-stockqty').value = '10';
      $('ttc-f-imgs').value = '/images/products/embroidered-kurti.jpg';
      $('ttc-f-sizes').value = 'S,M,L,XL,XXL';
      $('ttc-f-colors').value = '';
      $('ttc-f-stock').checked = true;
      $('ttc-f-active').checked = true;
      $('ttc-f-save').textContent = 'Save Product';
      updateModelUI();
    }

    function refreshSupplierDropdown() {
      const sel = $('ttc-f-supplier');
      const cur = sel.value;
      const names = [...SUPPLIERS, ...customSuppliers.map((s) => s.name).filter((n) => !SUPPLIERS.includes(n))];
      sel.innerHTML = names.map((s) => `<option value="${esc(s)}">${esc(s)}</option>`).join('');
      if (names.includes(cur)) sel.value = cur;
    }

    function renderAdminTable() {
      const tbody = $('ttc-adm-tbody');
      const list = adminProducts.filter((p) => adminFilter === 'all' || (p.businessModel || 'reselling') === adminFilter);
      if (!list.length) {
        tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;color:#64748b;">No products in this filter.</td></tr>';
        return;
      }
      tbody.innerHTML = list.map((p) => {
        const m = p.businessModel || 'reselling';
        const profit = Number(p.netProfit) || 0;
        const margin = p.sellingPrice > 0 ? Math.round((profit / p.sellingPrice) * 1000) / 10 : 0;
        const stockText = p.inStock ? (p.stockQty ?? 'In Stock') : 'Out';
        return `
          <tr data-id="${esc(p.id)}">
            <td><strong>${esc(p.title)}</strong><br/><span style="color:#64748b;font-size:11px;">${esc(p.category)} • ${(p.images || []).length} img</span></td>
            <td><span class="ttc-model-badge" data-model="${esc(m)}">${esc(m)}</span></td>
            <td>${esc(p.supplierSource || '-')}</td>
            <td>${esc(stockText)}</td>
            <td>${m === 'affiliate' ? `${esc(p.commissionPercent || 0)}%` : `₹${esc(p.baseCost || 0)} + ₹${esc(p.shippingCost || 0)}`}</td>
            <td><strong>₹${esc(p.sellingPrice)}</strong><br/><del style="color:#94a3b8;font-size:10px;">₹${esc(p.mrp)}</del></td>
            <td style="color:${profit >= 0 ? '#047857' : '#b91c1c'};font-weight:800;">₹${profit} (${margin}%)</td>
            <td>
              <button type="button" class="ttc-adm-btn slate" data-edit="${esc(p.id)}" style="height:28px;padding:0 8px;">Edit</button>
              <button type="button" class="ttc-adm-btn red" data-del="${esc(p.id)}" style="height:28px;padding:0 8px;">Del</button>
            </td>
          </tr>
        `;
      }).join('');

      tbody.querySelectorAll('[data-edit]').forEach((b) => {
        b.addEventListener('click', () => {
          const p = adminProducts.find((x) => x.id === b.getAttribute('data-edit'));
          if (!p) return;
          adminEditingId = p.id;
          $('ttc-f-title').value = p.title || '';
          $('ttc-f-titleHi').value = p.titleHi || '';
          $('ttc-f-cat').value = p.category || 'women';
          $('ttc-f-model').value = p.businessModel || 'reselling';
          $('ttc-f-supplier').value = p.supplierSource || 'Meesho';
          $('ttc-f-supcode').value = p.supplierCode || '';
          $('ttc-f-mrp').value = String(p.mrp || 999);
          $('ttc-f-sell').value = String(p.sellingPrice || 599);
          $('ttc-f-cost').value = String(p.baseCost || 0);
          $('ttc-f-ship').value = String(p.shippingCost || 0);
          $('ttc-f-affurl').value = p.affiliateUrl || '';
          $('ttc-f-comm').value = String(p.commissionPercent || 0);
          $('ttc-f-imgs').value = Array.isArray(p.images) ? p.images.join('\n') : '/images/products/embroidered-kurti.jpg';
          $('ttc-f-sizes').value = Array.isArray(p.sizes) ? p.sizes.join(',') : 'Free Size';
          $('ttc-f-colors').value = Array.isArray(p.colors) ? p.colors.join(',') : '';
          $('ttc-f-stockqty').value = String(p.stockQty ?? (p.inStock ? 10 : 0));
          $('ttc-f-badge').value = p.badge || '';
          $('ttc-f-stock').checked = Boolean(p.inStock);
          $('ttc-f-active').checked = Boolean(p.isActive);
          $('ttc-f-save').textContent = 'Update Product';
          updateModelUI();
          $('ttc-adm-form').scrollIntoView({ behavior: 'smooth', block: 'center' });
        });
      });

      tbody.querySelectorAll('[data-del]').forEach((b) => {
        b.addEventListener('click', async () => {
          if (!confirm('Delete this product?')) return;
          const t = await getFirebaseIdToken();
          const res = await fetch(`/api/admin/products/${encodeURIComponent(b.getAttribute('data-del'))}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${t}` }
          });
          if (res.ok) { showMsg('Product deleted.'); fetchAll(); }
          else showMsg('Failed to delete product.');
        });
      });
    }

    function renderSuppliers() {
      const tbody = $('ttc-sup-tbody');
      if (!customSuppliers.length) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:#64748b;">No custom suppliers added yet.</td></tr>';
        return;
      }
      tbody.innerHTML = customSuppliers.map((s) => `
        <tr>
          <td><code>${esc(s.id)}</code></td>
          <td><strong>${esc(s.name)}</strong></td>
          <td><span class="ttc-model-badge" data-model="${esc(s.businessModel || 'reselling')}">${esc(s.businessModel || 'reselling')}</span></td>
          <td>${esc(s.fulfillmentMode || 'manual')}</td>
          <td>${esc(s.contactInfo || s.portalUrl || '-')}</td>
          <td><button type="button" class="ttc-adm-btn red" data-del-sup="${esc(s.id)}" style="height:28px;padding:0 8px;">Del</button></td>
        </tr>
      `).join('');
      tbody.querySelectorAll('[data-del-sup]').forEach((b) => {
        b.addEventListener('click', async () => {
          if (!confirm('Delete this supplier?')) return;
          const t = await getFirebaseIdToken();
          const res = await fetch(`/api/ecommerce/suppliers/${encodeURIComponent(b.getAttribute('data-del-sup'))}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${t}` }
          });
          if (res.ok) { showMsg('Supplier deleted.'); fetchAll(); }
        });
      });
    }

    function renderApiSettings() {
      const grid = $('ttc-api-grid');
      if (!apiProviders.length) {
        grid.innerHTML = '<p style="font-size:12px;color:#64748b;">No API providers returned.</p>';
        return;
      }
      grid.innerHTML = apiProviders.map((p) => {
        const cls = p.configured ? 'connected' : 'pending';
        return `
          <div class="ttc-api-card">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
              <h4>${esc(p.name)}</h4>
              <span class="ttc-status-pill ${cls}">${esc(p.status)}</span>
            </div>
            <p>${esc(p.note)}</p>
            <div class="ttc-env-list">${(p.requiredEnvVars || []).map(esc).join('\n')}</div>
            <button type="button" class="ttc-adm-btn" data-test-api="${esc(p.id)}">Test Connection</button>
          </div>
        `;
      }).join('');

      grid.querySelectorAll('[data-test-api]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const prov = btn.getAttribute('data-test-api');
          btn.disabled = true;
          btn.textContent = 'Testing...';
          try {
            const t = await getFirebaseIdToken();
            const res = await fetch(`/api/ecommerce/api-settings/test/${encodeURIComponent(prov)}`, {
              method: 'POST',
              headers: { Authorization: `Bearer ${t}` }
            });
            const data = await res.json();
            showMsg(`[${data.status || 'Pending'}] ${data.message || 'Check completed.'}`);
          } catch {
            showMsg('Connection test failed due to network error.');
          } finally {
            btn.disabled = false;
            btn.textContent = 'Test Connection';
          }
        });
      });
    }

    async function fetchAll() {
      const t = await getFirebaseIdToken();
      if (!t) return;
      const headers = { Authorization: `Bearer ${t}` };
      try {
        const [pRes, sRes, aRes, setRes] = await Promise.all([
          fetch('/api/admin/products', { headers }),
          fetch('/api/ecommerce/suppliers', { headers }),
          fetch('/api/ecommerce/api-settings', { headers }),
          fetch('/api/ecommerce/settings', { headers })
        ]);
        if (pRes.ok) { const d = await pRes.json(); adminProducts = d.products || []; renderAdminTable(); }
        if (sRes.ok) { const d = await sRes.json(); customSuppliers = d.suppliers || []; renderSuppliers(); refreshSupplierDropdown(); }
        if (aRes.ok) { const d = await aRes.json(); apiProviders = d.providers || []; renderApiSettings(); }
        if (setRes.ok) {
          const d = await setRes.json();
          if (d.settings) {
            storeSettings = d.settings;
            $('ttc-set-markup').value = String(storeSettings.defaultMarkupPercent ?? 25);
            $('ttc-set-freq').value = String(storeSettings.syncFrequencyMinutes ?? 360);
            $('ttc-set-hide-oos').checked = Boolean(storeSettings.hideOutOfStock);
            $('ttc-set-autosync').checked = Boolean(storeSettings.autoSyncEnabled);
            $('ttc-last-sync-info').textContent = storeSettings.lastSyncAt
              ? `Last Sync: ${new Date(storeSettings.lastSyncAt).toLocaleString()} (${storeSettings.lastSyncStatus})`
              : 'Last Sync: Never';
          }
        }
        await fetchSyncLogs();
      } catch {}
    }

    async function fetchSyncLogs() {
      const t = await getFirebaseIdToken();
      if (!t) return;
      const tbody = $('ttc-logs-tbody');
      if (!tbody) return;
      try {
        const res = await fetch('/api/ecommerce/sync-logs', { headers: { Authorization: `Bearer ${t}` } });
        if (!res.ok) return;
        const data = await res.json();
        const logs = data.logs || [];
        if (!logs.length) {
          tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:#64748b;">No sync history yet.</td></tr>';
          return;
        }
        tbody.innerHTML = logs.map((l) => {
          const st = l.status || 'unknown';
          const cls = st === 'success' || st === 'connected' ? 'connected' : (st === 'error' ? 'pending' : 'manual');
          const dt = l.createdAt ? new Date(l.createdAt).toLocaleString() : '-';
          return `
            <tr>
              <td style="font-size:11px;">${esc(dt)}</td>
              <td>${esc(l.supplierName || l.supplierId || '-')}</td>
              <td>${esc(l.action || '-')}</td>
              <td><span class="ttc-status-pill ${cls}">${esc(st)}</span></td>
              <td>${esc(l.updatedCount ?? 0)} / ${esc(l.createdCount ?? 0)}</td>
              <td style="max-width:260px;white-space:normal;font-size:11px;color:#475569;">${esc(l.errorMessage || 'OK')}</td>
            </tr>
          `;
        }).join('');
      } catch {}
    }

    // URL import
    $('ttc-url-import').addEventListener('click', async () => {
      const rawUrl = $('ttc-url-input').value.trim();
      if (!rawUrl) return showMsg('Please paste an Amazon, Flipkart, Meesho, or Shopsy HTTPS URL.');
      const t = await getFirebaseIdToken();
      const res = await fetch('/api/admin/import-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${t}` },
        body: JSON.stringify({ url: rawUrl })
      });
      const data = await res.json();
      if (!res.ok) return showMsg(data.error || 'URL import failed.');
      $('ttc-f-supplier').value = data.platform;
      if (data.productCode) $('ttc-f-supcode').value = data.productCode;
      if (data.suggestedTitle && !$('ttc-f-title').value.trim()) $('ttc-f-title').value = data.suggestedTitle;
      if ($('ttc-f-model').value === 'affiliate') $('ttc-f-affurl').value = data.cleanUrl;
      showMsg(data.message);
    });

    // Save product
    $('ttc-adm-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const t = await getFirebaseIdToken();
      const images = $('ttc-f-imgs').value.split(/[\n,]/).map((s) => s.trim()).filter(Boolean);
      const stockQty = Number($('ttc-f-stockqty').value || 0);
      const payload = {
        title: $('ttc-f-title').value.trim(),
        titleHi: $('ttc-f-titleHi').value.trim(),
        category: $('ttc-f-cat').value,
        businessModel: $('ttc-f-model').value,
        supplierSource: $('ttc-f-supplier').value,
        supplierCode: $('ttc-f-supcode').value.trim(),
        mrp: Number($('ttc-f-mrp').value),
        sellingPrice: Number($('ttc-f-sell').value),
        baseCost: Number($('ttc-f-cost').value || 0),
        shippingCost: Number($('ttc-f-ship').value || 0),
        affiliateUrl: $('ttc-f-affurl').value.trim(),
        commissionPercent: Number($('ttc-f-comm').value || 0),
        images,
        sizes: $('ttc-f-sizes').value.split(',').map((s) => s.trim()).filter(Boolean),
        colors: $('ttc-f-colors').value.split(',').map((s) => s.trim()).filter(Boolean),
        stockQty,
        badge: $('ttc-f-badge').value.trim(),
        inStock: stockQty > 0 && $('ttc-f-stock').checked,
        isActive: $('ttc-f-active').checked
      };
      const url = adminEditingId ? `/api/admin/products/${encodeURIComponent(adminEditingId)}` : '/api/admin/products';
      const method = adminEditingId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${t}` },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) return showMsg(data.error || 'Could not save product.');
      showMsg(adminEditingId ? 'Product updated successfully!' : 'New product added successfully!');
      resetForm();
      fetchAll();
    });

    // Save custom supplier
    $('ttc-sup-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const t = await getFirebaseIdToken();
      const id = $('ttc-s-id').value.trim().toLowerCase();
      const res = await fetch(`/api/ecommerce/suppliers/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${t}` },
        body: JSON.stringify({
          name: $('ttc-s-name').value.trim(),
          businessModel: $('ttc-s-model').value,
          fulfillmentMode: $('ttc-s-mode').value,
          portalUrl: $('ttc-s-url').value.trim(),
          contactInfo: $('ttc-s-contact').value.trim()
        })
      });
      const data = await res.json();
      if (!res.ok) return showMsg(data.error || 'Could not save supplier.');
      showMsg(`Supplier "${data.supplier.name}" saved.`);
      $('ttc-sup-form').reset();
      fetchAll();
    });

    // Save settings (markup % + sync frequency + auto-sync + hide out-of-stock)
    $('ttc-settings-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const t = await getFirebaseIdToken();
      const res = await fetch('/api/ecommerce/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${t}` },
        body: JSON.stringify({
          defaultMarkupPercent: Number($('ttc-set-markup').value || 0),
          syncFrequencyMinutes: Number($('ttc-set-freq').value || 360),
          hideOutOfStock: $('ttc-set-hide-oos').checked,
          autoSyncEnabled: $('ttc-set-autosync').checked
        })
      });
      const data = await res.json();
      if (!res.ok) return showMsg(data.error || 'Could not save settings.');
      storeSettings = data.settings;
      showMsg('Settings saved! Markup, sync frequency, auto-sync & out-of-stock filter updated.');
    });

    // CSV Sample + File reader + Upload
    $('ttc-csv-sample').addEventListener('click', () => {
      const sample = 'title,category,business_model,supplier,purchase_price,shipping_cost,selling_price,mrp,stock,sizes,colors,images,affiliate_url,commission_percent\nSample Kurti,women,reselling,Meesho,320,50,549,999,15,M|L|XL,Blue|Maroon,/images/products/embroidered-kurti.jpg,,0';
      const blob = new Blob([sample], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'tarapur-trendz-sample.csv';
      a.click();
    });

    $('ttc-csv-file').addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => { $('ttc-csv-text').value = String(reader.result || ''); };
      reader.readAsText(file);
    });

    $('ttc-csv-upload').addEventListener('click', async () => {
      const csvText = $('ttc-csv-text').value.trim();
      if (!csvText) return showMsg('Select a CSV file or paste CSV rows first.');
      const t = await getFirebaseIdToken();
      const res = await fetch('/api/ecommerce/import-csv', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${t}` },
        body: JSON.stringify({ csvText, defaultMarkupPercent: Number($('ttc-set-markup').value || 25) })
      });
      const data = await res.json();
      if (!res.ok) return showMsg(data.error || 'CSV import failed.');
      showMsg(`CSV Import complete: ${data.created} created, ${data.failed} failed (markup ${data.markupApplied}%).${data.errors?.length ? ' First error: ' + data.errors[0] : ''}`);
      fetchAll();
    });

    // Sync Now buttons (immediately refresh logs!)
    panel.querySelectorAll('[data-sync]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const prov = btn.getAttribute('data-sync');
        const origLabel = btn.textContent;
        btn.disabled = true;
        btn.textContent = 'Syncing...';
        try {
          const t = await getFirebaseIdToken();
          const res = await fetch(`/api/ecommerce/integrations/sync/${encodeURIComponent(prov)}`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${t}` }
          });
          const data = await res.json();
          showMsg(`[${data.status || 'Pending'}] ${data.message}`);
          await fetchAll();
        } catch {
          showMsg('Sync request failed due to network error.');
        } finally {
          btn.disabled = false;
          btn.textContent = origLabel;
        }
      });
    });

    $('ttc-logs-refresh').addEventListener('click', fetchSyncLogs);

    panel.querySelectorAll('.ttc-adm-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        adminFilter = tab.getAttribute('data-f') || 'all';
        panel.querySelectorAll('.ttc-adm-tab').forEach((b) => b.setAttribute('aria-pressed', String(b === tab)));
        renderAdminTable();
      });
    });
    $('ttc-f-reset').addEventListener('click', resetForm);
    $('ttc-adm-refresh').addEventListener('click', fetchAll);

    updateModelUI();
    fetchAll();
  }

  function tick() {
    renameCustomJerseyCard();
    enhanceCustomPrint();
    loadPublicProducts();
    enhanceShop();
    renderCartFab();
    mountAdminPanel();
  }

  const obs = new MutationObserver(() => {
    clearTimeout(obs._t);
    obs._t = setTimeout(tick, 180);
  });
  obs.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-pressed'] });
  document.addEventListener('DOMContentLoaded', tick);
  window.addEventListener('load', tick);
  setTimeout(tick, 700);
  setTimeout(tick, 2000);
})();
