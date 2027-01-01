import { registerOffice } from './office.js';
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { initializeApp, applicationDefault, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { SEED_FINANCIAL_CATALOG } from './financialSeed.js';
import { createAssistanceRouter } from './assistanceRoutes.js';
import { createEcommerceRouter } from './ecommerceRoutes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const configPath = path.join(__dirname, 'firebase-applet-config.json');
const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf-8'));

const adminApp = getApps().length
  ? getApps()[0]
  : initializeApp({
      credential: applicationDefault(),
      projectId: firebaseConfig.projectId,
    });

const adminAuth = getAuth(adminApp);
const db = getFirestore(adminApp, firebaseConfig.firestoreDatabaseId);

const app = express();
app.disable('x-powered-by');
// Cloud Run sits behind 1 trusted HTTPS proxy hop so req.ip reflects caller IP
app.set('trust proxy', 1);
// Larger JSON limit only for authenticated/validated assistance document uploads (<= 4 files * 600KB base64)
app.use('/api/assistance', express.json({
  limit: '4mb',
  verify: (req, _res, buf) => {
    if (req.originalUrl && req.originalUrl.includes('/webhooks/razorpay')) {
      req.rawBody = buf;
    }
  },
}));
app.use(express.json({ limit: '1mb' }));

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Single bootstrapped owner email aligned with firestore.rules
const EXPECTED_ADMIN_EMAIL = 'ansarishadab25@gmail.com';
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || EXPECTED_ADMIN_EMAIL).trim().toLowerCase();
if (ADMIN_EMAIL !== EXPECTED_ADMIN_EMAIL) {
  console.warn(`ADMIN_EMAIL (${ADMIN_EMAIL}) differs from compiled firestore.rules email (${EXPECTED_ADMIN_EMAIL})`);
}

// Bounded per-IP sliding window rate limiter refreshing insertion order even on blocked hits
function createRateLimiter({ windowMs, maxRequests, maxBuckets = 5000 }) {
  const buckets = new Map();
  return function checkLimit(ip) {
    const key = String(ip || 'unknown').slice(0, 80);
    const now = Date.now();
    const recent = (buckets.get(key) || []).filter((ts) => now - ts < windowMs);
    if (buckets.has(key)) buckets.delete(key);

    if (recent.length >= maxRequests) {
      buckets.set(key, recent);
      return true;
    }
    recent.push(now);
    buckets.set(key, recent);
    if (buckets.size > maxBuckets) {
      for (const [bKey, list] of buckets) {
        if (list.every((ts) => now - ts >= windowMs)) buckets.delete(bKey);
      }
      while (buckets.size > maxBuckets) {
        const oldestKey = buckets.keys().next().value;
        if (oldestKey === undefined) break;
        buckets.delete(oldestKey);
      }
    }
    return false;
  };
}

const isOrderLimited = createRateLimiter({ windowMs: 10 * 60 * 1000, maxRequests: 15 });
const isCustomOrderLimited = createRateLimiter({ windowMs: 10 * 60 * 1000, maxRequests: 5 });
const isLeadLimited = createRateLimiter({ windowMs: 10 * 60 * 1000, maxRequests: 10 });
const isStatusLimited = createRateLimiter({ windowMs: 10 * 60 * 1000, maxRequests: 25 });

// Seed Defaults for TARAPUR TRENDZ
const DEFAULT_SETTINGS = {
  brandName: 'TARAPUR TRENDZ',
  taglineHi: 'फैशन, फाइनेंस और डिजिटल सेवा हब',
  taglineHinglish: 'Fashion, Finance & Digital Seva Hub',
  taglineEn: 'Fashion, Finance & Digital Seva Hub',
  ownerName: 'Md Shadab Ansari',
  phone: '+91 9768886886',
  whatsappNumber: '919768886886',
  address: 'Ghazipur, Tarapur, Munger, Bihar - 813221, India',
  workingHoursHi: 'सोमवार – रविवार: सुबह 9:00 से रात 8:30 बजे तक',
  workingHoursEn: 'Mon – Sun: 9:00 AM to 8:30 PM',
  announcement: '🚚 Pan-India Cash on Delivery Available | Extra ₹50 Instant OFF on UPI Prepaid Orders!',
  updatedAt: new Date().toISOString(),
};

const SEED_PRODUCTS = [
  {
    id: 'fancy-cotton-suit',
    publicData: {
      title: 'Fancy Cotton Embroidered Suit Set with Dupatta',
      titleHi: 'फैंसी कॉटन कढ़ाई वाला सूट सेट (दुपट्टा सहित)',
      category: 'women',
      mrp: 1299,
      sellingPrice: 699,
      sizes: ['S', 'M', 'L', 'XL', 'XXL'],
      images: ['/images/products/cotton-suit.jpg'],
      rating: 0,
      reviewCount: 0,
      inStock: true,
      isActive: true,
      badge: 'Bestseller',
      description: 'Breathable pure cotton festive suit with zari neckline embroidery and soft matching chiffon dupatta.',
      sortOrder: 1,
    },
    costData: { supplierSource: 'Meesho', supplierCode: 'MSH-SUIT-8841', baseCost: 390, shippingCost: 65 },
  },
  {
    id: 'embroidered-kurti',
    publicData: {
      title: 'Emerald Chikankari Embroidered Rayon Kurti',
      titleHi: 'एमराल्ड चिकनकारी कढ़ाईदार रेयान कुर्ती',
      category: 'women',
      mrp: 999,
      sellingPrice: 449,
      sizes: ['S', 'M', 'L', 'XL', 'XXL'],
      images: ['/images/products/embroidered-kurti.jpg'],
      rating: 0,
      reviewCount: 0,
      inStock: true,
      isActive: true,
      badge: 'Trending',
      description: 'Soft summer-friendly straight rayon kurti with fine ivory chikankari thread work for daily & office wear.',
      sortOrder: 2,
    },
    costData: { supplierSource: 'Meesho', supplierCode: 'MSH-KRT-2190', baseCost: 230, shippingCost: 55 },
  },
  {
    id: 'festive-sharara-set',
    publicData: {
      title: 'Festive Georgette Sharara Suit Set (Peach Gold)',
      titleHi: 'फेस्टिव जॉर्जेट शरारा सूट सेट (पीच गोल्ड)',
      category: 'women',
      mrp: 1899,
      sellingPrice: 999,
      sizes: ['M', 'L', 'XL', 'XXL'],
      images: ['/images/products/sharara-set.jpg'],
      rating: 0,
      reviewCount: 0,
      inStock: true,
      isActive: true,
      badge: 'Wedding Hit',
      description: 'Premium flared georgette sharara with antique gold sequin border and inner lining for weddings & Eid.',
      sortOrder: 3,
    },
    costData: { supplierSource: 'Wholesale Supplier', supplierCode: 'WHL-SHR-504', baseCost: 560, shippingCost: 75 },
  },
  {
    id: 'winter-cardigan',
    publicData: {
      title: 'Cozy Knitted Wool Women’s Winter Cardigan',
      titleHi: 'सर्दियों का निटेड वूलेन कार्डिगन स्वेटर',
      category: 'women',
      mrp: 1499,
      sellingPrice: 649,
      sizes: ['Free Size', 'L', 'XL'],
      images: ['/images/products/winter-cardigan.jpg'],
      rating: 0,
      reviewCount: 0,
      inStock: true,
      isActive: true,
      badge: 'Winter Special',
      description: 'Warm maroon & cream patterned button-up knit cardigan with soft wool blend.',
      sortOrder: 4,
    },
    costData: { supplierSource: 'Meesho', supplierCode: 'MSH-CDG-1129', baseCost: 340, shippingCost: 70 },
  },
  {
    id: 'mens-mandarin-shirt',
    publicData: {
      title: 'Men’s Slim-Fit Linen Mandarin Collar Shirt',
      titleHi: 'मेन्स स्लिम-फिट लिनेन मंदारिन कॉलर शर्ट',
      category: 'men',
      mrp: 1199,
      sellingPrice: 549,
      sizes: ['M', 'L', 'XL', 'XXL'],
      images: ['/images/products/mens-shirt.jpg'],
      rating: 0,
      reviewCount: 0,
      inStock: true,
      isActive: true,
      badge: 'New Arrival',
      description: 'Smart navy blue cotton-linen shirt perfect for festive occasions, interviews, and casual outings.',
      sortOrder: 5,
    },
    costData: { supplierSource: 'Meesho', supplierCode: 'MSH-SHRT-3318', baseCost: 270, shippingCost: 60 },
  },
  {
    id: 'kids-sweatshirt-set',
    publicData: {
      title: 'Kids Fleece Sweatshirt & Jogger Co-ord Set',
      titleHi: 'किड्स फ्लीस स्वेटशर्ट और जॉगर सेट',
      category: 'kids',
      mrp: 999,
      sellingPrice: 499,
      sizes: ['S', 'M', 'L', 'XL'],
      images: ['/images/products/kids-sweatshirt.jpg'],
      rating: 0,
      reviewCount: 0,
      inStock: true,
      isActive: true,
      badge: 'Super Soft',
      description: 'Cheerful royal blue and yellow color-block warm fleece set designed for playful comfort.',
      sortOrder: 6,
    },
    costData: { supplierSource: 'Wholesale Supplier', supplierCode: 'WHL-KID-778', baseCost: 255, shippingCost: 55 },
  },
  {
    id: 'wireless-earbuds',
    publicData: {
      title: 'Pro Bass Wireless Bluetooth Earbuds (40H Play)',
      titleHi: 'प्रो बास वायरलेस ब्लूटूथ ईयरबड्स (40 घंटे बैटरी)',
      category: 'home_gadgets',
      mrp: 1999,
      sellingPrice: 599,
      sizes: ['Free Size'],
      images: ['/images/products/earbuds.jpg'],
      rating: 0,
      reviewCount: 0,
      inStock: true,
      isActive: true,
      badge: '70% OFF',
      description: 'ENC clear calling, fast Type-C charging, deep bass sound, and splash-resistant ergonomic buds.',
      sortOrder: 7,
    },
    costData: { supplierSource: 'Local Stock', supplierCode: 'LOC-EAR-09', baseCost: 290, shippingCost: 60 },
  },
  {
    id: 'kitchen-organizer',
    publicData: {
      title: '2-Tier Stainless Steel Kitchen Spice Organizer',
      titleHi: '2-टियर स्टेनलेस स्टील किचन स्पाइस ऑर्गनाइज़र रैक',
      category: 'home_gadgets',
      mrp: 1399,
      sellingPrice: 679,
      sizes: ['Free Size'],
      images: ['/images/products/kitchen-organizer.jpg'],
      rating: 0,
      reviewCount: 0,
      inStock: true,
      isActive: true,
      badge: 'Home Pick',
      description: 'Space-saving rust-resistant countertop shelf for masala jars, oil bottles, and daily kitchen essentials.',
      sortOrder: 8,
    },
    costData: { supplierSource: 'Meesho', supplierCode: 'MSH-KIT-904', baseCost: 345, shippingCost: 85 },
  },
];

const SEED_PARTNER_LINKS = [
  {
    id: 'bike-car-insurance',
    titleHi: 'बाइक / कार / हेल्थ बीमा (5-मिनट कोट)',
    titleEn: 'Bike / Car / Health Insurance',
    category: 'insurance',
    providerName: 'TurtlemintPro / Top Insurers',
    url: '',
    badgeHi: '5 मिनट में PDF',
    badgeEn: 'Instant PDF',
    descriptionHi: 'थर्ड-पार्टी, ज़ीरो-डेप कार व फैमिली हेल्थ बीमा — सभी बड़ी कंपनियों से सबसे सस्ता रेट।',
    descriptionEn: 'Third-party, Zero-Dep car, bike & family health plans from top IRDAI insurers.',
    highlightHi: 'क्लेम सहायता उपलब्ध',
    highlightEn: 'Local Claim Support',
    eligibilityHi: ['वाहन RC / नंबर प्लेट', 'पुरानी पॉलिसी (यदि हो)', 'आधार / पैन कार्ड'],
    eligibilityEn: ['Vehicle RC / Number', 'Previous Policy (for NCB)', 'Aadhaar / PAN Card'],
    isActive: true,
    sortOrder: 1,
  },
  {
    id: 'savings-zero-balance',
    titleHi: 'ज़ीरो-बैलेंस बचत खाता',
    titleEn: 'Zero-Balance Savings Account',
    category: 'savings',
    providerName: 'GroMo / BankSathi Partner Banks',
    url: '',
    badgeHi: '₹0 न्यूनतम बैलेंस',
    badgeEn: '₹0 Min Balance',
    descriptionHi: 'घर बैठे 5 मिनट में वीडियो KYC से बचत खाता खोलें — मुफ़्त UPI व डेबिट कार्ड के साथ।',
    descriptionEn: 'Open paperless digital savings accounts via 5-minute Video KYC with instant UPI.',
    highlightHi: 'ब्याज दर 7% तक*',
    highlightEn: 'Up to 7% Interest*',
    eligibilityHi: ['आधार कार्ड (मोबाइल लिंक)', 'मूल पैन कार्ड', 'आयु 18+ वर्ष'],
    eligibilityEn: ['Aadhaar (Mobile Linked)', 'Original PAN Card', 'Age 18+ Years'],
    isActive: true,
    sortOrder: 2,
  },
  {
    id: 'instant-credit-card',
    titleHi: 'इंस्टेंट क्रेडिट कार्ड व लोन तुलना',
    titleEn: 'Instant Credit Card & Loans',
    category: 'credit_card',
    providerName: 'Leading Banks & RBI NBFCs',
    url: '',
    badgeHi: 'इंस्टेंट पात्रता',
    badgeEn: 'Quick Approval',
    descriptionHi: 'लाइफ़टाइम फ्री RuPay क्रेडिट कार्ड, पर्सनल लोन व दुकानदार बिजनेस लोन की आसान तुलना।',
    descriptionEn: 'Compare Lifetime Free RuPay credit cards, instant personal loans & MSME shopkeeper loans.',
    highlightHi: '₹0 वार्षिक शुल्क*',
    highlightEn: '₹0 Annual Fee*',
    eligibilityHi: ['आयु 21–60 वर्ष', 'आधार + पैन कार्ड', 'CIBIL 700+ / नियमित आय'],
    eligibilityEn: ['Age 21–60 Years', 'Aadhaar + PAN Card', 'CIBIL 700+ / Regular Income'],
    isActive: true,
    sortOrder: 3,
  },
  {
    id: 'demat-account',
    titleHi: 'डीमैट और ट्रेडिंग खाता',
    titleEn: 'Demat & Trading Account',
    category: 'demat',
    providerName: 'SEBI Registered Brokers',
    url: '',
    badgeHi: '₹0 ओपनिंग शुल्क',
    badgeEn: '₹0 Opening Fee',
    descriptionHi: 'शेयर, SIP और म्यूचुअल फंड निवेश शुरू करें — तेज़ e-Sign और आसान मोबाइल ऐप के साथ।',
    descriptionEn: 'Start shares, SIPs & mutual funds easily with paperless e-Sign onboarding.',
    highlightHi: 'मुफ़्त पहले वर्ष AMC*',
    highlightEn: 'Free 1st Yr AMC*',
    eligibilityHi: ['आधार + पैन कार्ड', 'बैंक पासबुक / कैंसल चेक', 'मोबाइल व ईमेल'],
    eligibilityEn: ['Aadhaar + PAN Card', 'Bank Proof / Cheque', 'Active Mobile & Email'],
    isActive: true,
    sortOrder: 4,
  },
  {
    id: 'pan-card-seva',
    titleHi: 'पैन कार्ड सेवा (नया / सुधार)',
    titleEn: 'PAN Card Seva (New / Correction)',
    category: 'csc',
    providerName: 'Authorized CSC / NSDL / UTI Desk',
    url: '',
    badgeHi: '2–3 दिन में e-PAN',
    badgeEn: 'e-PAN in 2–3 Days',
    descriptionHi: 'नया पैन कार्ड बनवाएं या नाम/जन्मतिथि/फोटो सुधार कराएं — तेज़ और सटीक आवेदन।',
    descriptionEn: 'Apply for new PAN card or correct name/DOB/photo with physical card delivery by post.',
    highlightHi: '₹107 सरकारी शुल्क*',
    highlightEn: '₹107 Govt Fee*',
    eligibilityHi: ['आधार कार्ड (सही नाम व जन्मतिथि)', '2 पासपोर्ट साइज़ रंगीन फोटो', 'सक्रिय मोबाइल नंबर', 'सुधार हेतु पुराना पैन कॉपी'],
    eligibilityEn: ['Aadhaar Card (matching Name & DOB)', '2 Passport Color Photos', 'Active Mobile Number', 'Old PAN Copy (for correction)'],
    isActive: true,
    sortOrder: 5,
  },
  {
    id: 'rtps-bihar-cert',
    titleHi: 'बिहार RTPS जाति / आय / निवास प्रमाण पत्र',
    titleEn: 'Bihar RTPS Caste / Income / Residence Cert',
    category: 'csc',
    providerName: 'CSC & RTPS Bihar Digital Seva',
    url: '',
    badgeHi: '7–12 कार्य दिवस',
    badgeEn: '7–12 Working Days',
    descriptionHi: 'तारापुर व मुंगेर सहित पूरे बिहार के लिए जाति, आय, निवास, आयुष्मान कार्ड, बिजली बिल व AEPS बैंकिंग।',
    descriptionEn: 'Official filing for Bihar RTPS Caste, Income, Residence certificates, Ayushman Card, Bills & AEPS.',
    highlightHi: '₹30–₹50 पारदर्शी शुल्क*',
    highlightEn: '₹30–₹50 Nominal Fee*',
    eligibilityHi: [
      'आवेदक का आधार कार्ड',
      'राशन कार्ड / बिजली बिल (पता प्रमाण)',
      'स्व-प्रमाणित घोषणा पत्र (केंद्र पर उपलब्ध)',
      'पुराना जाति प्रमाण / खतौनी (जाति हेतु)',
      'पासपोर्ट फोटो व चालू मोबाइल नंबर',
    ],
    eligibilityEn: [
      'Applicant Aadhaar Card',
      'Ration Card / Electricity Bill',
      'Self-declaration form (provided at desk)',
      'Parent old caste cert / land record (for Caste)',
      'Passport photo & active mobile number',
    ],
    isActive: true,
    sortOrder: 6,
  },
];

const CUSTOM_PRINT_BASE_PRICES = new Map([
  ['Custom Photo / Name T-Shirt', { base: 349, bulk: 249 }],
  ['Cricket Team Sublimation Jersey', { base: 399, bulk: 299 }],
  ['Birthday / Anniversary Magic Photo Mug', { base: 299, bulk: 199 }],
  ['Coaching / School / Shop Logo Polo', { base: 399, bulk: 279 }],
]);

let seedPromise = null;
async function ensureSeedData() {
  if (!seedPromise) {
    seedPromise = (async () => {
      try {
        const now = new Date().toISOString();
        // Settings migration/seed for TARAPUR TRENDZ
        const settingsRef = db.collection('site_settings').doc('default');
        const settingsSnap = await settingsRef.get();
        if (!settingsSnap.exists || !settingsSnap.data()?.brandName) {
          await settingsRef.set({ ...DEFAULT_SETTINGS, updatedAt: now });
        }

        // Seed 8 fashion & lifestyle products (public + private cost split!)
        const prodSnap = await db.collection('products').limit(1).get();
        if (prodSnap.empty) {
          const batch = db.batch();
          for (const item of SEED_PRODUCTS) {
            batch.set(db.collection('products').doc(item.id), { ...item.publicData, updatedAt: now });
            batch.set(db.collection('product_costs').doc(item.id), { ...item.costData, updatedAt: now });
          }
          await batch.commit();
        }

        // Seed all 68 financial products + core Insurance/RTPS/CSC cards (never overwrite saved admin URLs)
        const existingLinksSnap = await db.collection('partner_links').select().get();
        const existingIds = new Set(existingLinksSnap.docs.map((d) => d.id));
        const missingItems = SEED_FINANCIAL_CATALOG.filter((item) => !existingIds.has(item.id));
        if (missingItems.length > 0) {
          const batch = db.batch();
          for (const item of missingItems) {
            const { id, ...rest } = item;
            batch.set(db.collection('partner_links').doc(id), { ...rest, updatedAt: now });
          }
          await batch.commit();
          console.log(`Seeded ${missingItems.length} financial catalog items into Firestore.`);
        }
      } catch (err) {
        console.error('Seed notice:', err?.message || err);
        seedPromise = null;
      }
    })();
  }
  return seedPromise;
}

// Validation helpers
function sanitizeText(value, maxLen) {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}

function isValidDocId(id) {
  return typeof id === 'string' && /^[a-zA-Z0-9_-]{1,100}$/.test(id) && !/^__.*__$/.test(id);
}

function isValidHttpsUrl(url) {
  if (!url || typeof url !== 'string' || !url.trim()) return false;
  try {
    const u = new URL(url.trim());
    return u.protocol === 'https:' && Boolean(u.hostname);
  } catch {
    return false;
  }
}

function normalizePhone(raw) {
  if (typeof raw !== 'string') return '';
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  return digits;
}

function sanitizeArray(arr, maxItems = 8, maxLen = 120) {
  if (!Array.isArray(arr)) return [];
  return arr
    .map((x) => (typeof x === 'string' ? sanitizeText(x, maxLen) : ''))
    .filter(Boolean)
    .slice(0, maxItems);
}

const REF_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function randomCode(len) {
  let code = '';
  for (let i = 0; i < len; i += 1) {
    code += REF_ALPHABET[crypto.randomInt(0, REF_ALPHABET.length)];
  }
  return code;
}

function generateOrderCode(prefix = 'TTO') {
  return `${prefix}-${randomCode(6)}`;
}

function generateRefCode() {
  return `DSH-${randomCode(8)}`;
}

function validateImageDataUrl(dataUrl) {
  if (typeof dataUrl !== 'string' || dataUrl.length === 0) return { ok: true, value: '', ext: 'png' };
  if (dataUrl.length > 600000) {
    return { ok: false, error: 'Uploaded image must be under 450 KB.' };
  }
  const match = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!match) {
    return { ok: false, error: 'Uploaded image must be PNG, JPG, or WebP.' };
  }
  const mime = match[1];
  const headerBytes = Buffer.from(match[2].slice(0, 24), 'base64');
  const isPng = headerBytes.length >= 8 && headerBytes[0] === 0x89 && headerBytes[1] === 0x50 && headerBytes[2] === 0x4e && headerBytes[3] === 0x47;
  const isJpeg = headerBytes.length >= 3 && headerBytes[0] === 0xff && headerBytes[1] === 0xd8 && headerBytes[2] === 0xff;
  const isWebp = headerBytes.length >= 12 && headerBytes.toString('ascii', 0, 4) === 'RIFF' && headerBytes.toString('ascii', 8, 12) === 'WEBP';
  if ((mime === 'png' && !isPng) || (mime === 'jpeg' && !isJpeg) || (mime === 'webp' && !isWebp)) {
    return { ok: false, error: 'Uploaded file contents do not match a valid image.' };
  }
  return { ok: true, value: dataUrl, ext: mime === 'jpeg' ? 'jpg' : mime };
}

function sanitizeDesignFileName(raw, fallbackExt = 'png') {
  if (typeof raw !== 'string') return `design.${fallbackExt}`;
  const base = raw.replace(/^.*[\\/]/, '').replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 60);
  const stem = base.replace(/\.[^.]+$/, '') || 'design';
  return `${stem}.${fallbackExt}`;
}

// Admin authentication middleware (separates 401 token errors from 500 DB errors)
async function requireAdmin(req, res, next) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication token required.' });
  }
  const idToken = authHeader.slice(7).trim();
  if (!idToken) return res.status(401).json({ error: 'Empty token.' });

  let decoded;
  try {
    // Cryptographically verifies RS256 signature, issuer, audience & expiry using Google public keys.
    // checkRevoked=false avoids Identity Toolkit accounts:lookup IAM errors on Cloud Run Starter Tier;
    // admin revocation is still enforced via the Firestore admins/{uid}.role check below.
    decoded = await adminAuth.verifyIdToken(idToken, false);
  } catch (err) {
    console.error('Token verify error:', err?.code || 'unknown', err?.message || err);
    return res.status(401).json({ error: 'Invalid or expired session. Please sign in again.' });
  }

  if (decoded.firebase?.sign_in_provider !== 'google.com') {
    return res.status(403).json({ error: 'Google Sign-In is required.' });
  }
  if (!decoded.email || !decoded.email_verified) {
    return res.status(403).json({ error: 'A verified Google email is required.' });
  }
  const emailLower = decoded.email.toLowerCase();
  if (emailLower !== ADMIN_EMAIL) {
    return res.status(403).json({ error: 'Unauthorized account.', email: emailLower });
  }

  try {
    const adminRef = db.collection('admins').doc(decoded.uid);
    const adminSnap = await adminRef.get();
    if (!adminSnap.exists) {
      await adminRef.set({
        email: emailLower,
        displayName: sanitizeText(decoded.name || emailLower, 120),
        role: 'admin',
        createdAt: new Date().toISOString(),
      });
    } else if (adminSnap.data()?.role !== 'admin') {
      return res.status(403).json({ error: 'Admin role has been revoked for this account.' });
    }
    req.adminUser = { uid: decoded.uid, email: emailLower, name: decoded.name || emailLower };
    return next();
  } catch (err) {
    console.error('Admin DB check error:', err?.message || err);
    return res.status(500).json({ error: 'Unable to verify admin record right now.' });
  }
}

// --- PUBLIC ENDPOINTS ---

app.get('/api/health', (_req, res) => res.json({ ok: true, brand: 'TARAPUR TRENDZ' }));

app.get('/api/public/settings', async (_req, res) => {
  try {
    await ensureSeedData();
    const snap = await db.collection('site_settings').doc('default').get();
    res.json(snap.exists ? snap.data() : DEFAULT_SETTINGS);
  } catch (err) {
    console.error('GET /api/public/settings error:', err?.message || err);
    res.json(DEFAULT_SETTINGS);
  }
});

// Public products ONLY (ZERO supplier costs, codes, or margins exposed!)
app.get('/api/public/products', async (_req, res) => {
  try {
    await ensureSeedData();
    const [snap, settingsSnap] = await Promise.all([
      db.collection('products').where('isActive', '==', true).get(),
      db.collection('ecommerce_settings').doc('default').get(),
    ]);
    const hideOutOfStock = settingsSnap.exists && settingsSnap.data()?.hideOutOfStock === true;
    const items = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .filter((p) => !hideOutOfStock || p.inStock !== false)
      .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
    res.json(items.length ? items : SEED_PRODUCTS.map((s) => ({ id: s.id, ...s.publicData })));
  } catch (err) {
    console.error('GET /api/public/products error:', err?.message || err);
    res.json(SEED_PRODUCTS.map((s) => ({ id: s.id, ...s.publicData })));
  }
});

app.get('/api/public/partner-links', async (_req, res) => {
  try {
    await ensureSeedData();
    const snap = await db.collection('partner_links').where('isActive', '==', true).get();
    const items = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
    res.json(items.length ? items : SEED_FINANCIAL_CATALOG.filter((l) => l.isActive));
  } catch (err) {
    console.error('GET /api/public/partner-links error:', err?.message || err);
    res.json(SEED_FINANCIAL_CATALOG.filter((l) => l.isActive));
  }
});

// Dual Checkout Order Submission (COD / UPI Prepaid with ₹50 OFF computed server-side)
app.post('/api/orders', async (req, res) => {
  if (isOrderLimited(req.ip)) {
    return res.status(429).json({ error: 'Too many orders submitted recently. Please confirm on WhatsApp.' });
  }
  const b = req.body || {};
  if (typeof b.website === 'string' && b.website.trim().length > 0) {
    return res.status(200).json({ ok: true, orderCode: 'TT0000' });
  }

  const productId = sanitizeText(b.productId, 100);
  const size = sanitizeText(b.size, 24);
  const quantity = typeof b.quantity === 'number' && Number.isInteger(b.quantity) ? Math.max(1, Math.min(20, b.quantity)) : 1;
  const paymentMethod = b.paymentMethod === 'upi' ? 'upi' : b.paymentMethod === 'cod' ? 'cod' : null;
  const customerName = sanitizeText(b.customerName, 100);
  const customerPhone = normalizePhone(b.customerPhone);
  const addressLine = sanitizeText(b.addressLine, 260);
  const pincode = typeof b.pincode === 'string' ? b.pincode.replace(/\D/g, '').slice(0, 6) : '';
  const city = sanitizeText(b.city, 80);
  const state = sanitizeText(b.state, 80);

  if (!isValidDocId(productId)) return res.status(400).json({ error: 'Invalid product.' });
  if (!paymentMethod) return res.status(400).json({ error: 'Select COD or UPI Prepaid.' });
  if (customerName.length < 2) return res.status(400).json({ error: 'Enter full name.' });
  if (!/^[6-9]\d{9}$/.test(customerPhone)) return res.status(400).json({ error: 'Enter valid 10-digit mobile number.' });
  if (addressLine.length < 5) return res.status(400).json({ error: 'Enter complete village/street/landmark address.' });
  if (!/^[1-9]\d{5}$/.test(pincode)) return res.status(400).json({ error: 'Enter valid 6-digit Indian pincode.' });

  try {
    const prodSnap = await db.collection('products').doc(productId).get();
    if (!prodSnap.exists || prodSnap.data()?.isActive !== true) {
      return res.status(404).json({ error: 'Product unavailable.' });
    }
    const prod = prodSnap.data();
    if (!prod.inStock) return res.status(409).json({ error: 'This product is currently out of stock.' });
    if (prod.businessModel === 'affiliate') {
      return res.status(400).json({ error: 'This is an affiliate product. Please order via the official affiliate link.' });
    }
    const allowedSizes = Array.isArray(prod.sizes) && prod.sizes.length ? prod.sizes : ['Free Size'];
    const resolvedSize = size ? (allowedSizes.includes(size) ? size : null) : allowedSizes[0];
    if (!resolvedSize) return res.status(400).json({ error: 'Selected size is not available for this product.' });

    const costSnap = await db.collection('product_costs').doc(productId).get();
    const cost = costSnap.exists ? costSnap.data() : { baseCost: 0, shippingCost: 0 };

    const unitPrice = Number(prod.sellingPrice) || 0;
    const subtotal = unitPrice * quantity;
    const upiDiscount = paymentMethod === 'upi' && subtotal >= 150 ? 50 : 0;
    const totalAmount = Math.max(1, subtotal - upiDiscount);
    const unitBaseCost = Number(cost.baseCost) || 0;
    const unitShippingCost = Number(cost.shippingCost) || 0;
    const netProfit = totalAmount - (unitBaseCost * quantity + unitShippingCost);
    const now = new Date().toISOString();

    const created = await db.runTransaction(async (tx) => {
      for (let i = 0; i < 6; i += 1) {
        const orderCode = generateOrderCode('TTO');
        const dup = await tx.get(db.collection('orders').where('orderCode', '==', orderCode).limit(1));
        if (dup.empty) {
          const ref = db.collection('orders').doc();
          const record = {
            orderCode,
            productId,
            productTitle: prod.title,
            size: resolvedSize,
            quantity,
            unitPrice,
            upiDiscount,
            totalAmount,
            unitBaseCost,
            unitShippingCost,
            netProfit,
            paymentMethod,
            customerName,
            customerPhone,
            addressLine,
            pincode,
            city,
            state,
            status: 'pending_confirmation',
            trackingNote: '',
            createdAt: now,
            updatedAt: now,
          };
          tx.set(ref, record);
          return {
            id: ref.id,
            orderCode,
            productTitle: record.productTitle,
            size: record.size,
            quantity,
            unitPrice,
            upiDiscount,
            totalAmount,
            paymentMethod,
            createdAt: now,
          };
        }
      }
      throw new Error('Order ID collision');
    });

    return res.status(201).json({ ok: true, order: created });
  } catch (err) {
    console.error('POST /api/orders error:', err?.message || err);
    return res.status(500).json({ error: 'Could not place order right now. Please order via WhatsApp.' });
  }
});

// Custom Print Order Submission (ANTI-LOSS RULE: Strictly NO COD!)
app.post('/api/custom-orders', async (req, res) => {
  if (isCustomOrderLimited(req.ip)) {
    return res.status(429).json({ error: 'Too many custom design uploads. Please wait a few minutes or send on WhatsApp.' });
  }
  const b = req.body || {};
  if (typeof b.website === 'string' && b.website.trim().length > 0) {
    return res.status(200).json({ ok: true, orderCode: 'TTC-000000' });
  }

  // Strictly block COD for custom print orders
  if (b.paymentMethod !== 'upi_full' && b.paymentMethod !== 'advance_100') {
    return res.status(400).json({
      error: 'Cash on Delivery (COD) is disabled for custom name/photo orders. Choose Full UPI Prepaid or ₹100 Advance Booking.',
    });
  }

  const productType = sanitizeText(b.productType, 100);
  const tier = CUSTOM_PRINT_BASE_PRICES.get(productType);
  if (!tier) {
    return res.status(400).json({ error: 'Please select a valid custom print product type.' });
  }

  const color = sanitizeText(b.color, 40);
  const size = sanitizeText(b.size, 24);
  const quantity = typeof b.quantity === 'number' && Number.isInteger(b.quantity) ? Math.max(1, Math.min(500, b.quantity)) : 1;
  const customText = sanitizeText(b.customText, 80);
  const customerName = sanitizeText(b.customerName, 100);
  const customerPhone = normalizePhone(b.customerPhone);
  const notes = sanitizeText(b.notes, 300);

  if (!color) return res.status(400).json({ error: 'Select product color.' });
  if (customerName.length < 2) return res.status(400).json({ error: 'Enter full name.' });
  if (!/^[6-9]\d{9}$/.test(customerPhone)) return res.status(400).json({ error: 'Enter valid 10-digit mobile number.' });

  const imgCheck = validateImageDataUrl(b.designDataUrl);
  if (!imgCheck.ok) {
    return res.status(400).json({ error: imgCheck.error });
  }
  const designDataUrl = imgCheck.value;
  const designFileName = designDataUrl ? sanitizeDesignFileName(b.designFileName, imgCheck.ext) : '';

  const unitPrice = quantity >= 10 ? tier.bulk : tier.base;
  const estimatedTotal = unitPrice * quantity;
  const advanceAmount = b.paymentMethod === 'advance_100' ? Math.min(estimatedTotal, 100) : estimatedTotal;
  const now = new Date().toISOString();

  try {
    const created = await db.runTransaction(async (tx) => {
      for (let i = 0; i < 6; i += 1) {
        const orderCode = generateOrderCode('TTC');
        const dup = await tx.get(db.collection('custom_orders').where('orderCode', '==', orderCode).limit(1));
        if (dup.empty) {
          const ref = db.collection('custom_orders').doc();
          tx.set(ref, {
            orderCode,
            productType,
            color,
            size: size || 'L',
            quantity,
            customText,
            designDataUrl,
            designFileName,
            paymentMethod: b.paymentMethod,
            paymentVerified: false,
            estimatedTotal,
            advanceAmount,
            customerName,
            customerPhone,
            notes,
            status: 'awaiting_advance',
            createdAt: now,
            updatedAt: now,
          });
          return { id: ref.id, orderCode, unitPrice, estimatedTotal, advanceAmount, paymentMethod: b.paymentMethod };
        }
      }
      throw new Error('Custom Order ID collision');
    });

    return res.status(201).json({ ok: true, order: created });
  } catch (err) {
    console.error('POST /api/custom-orders error:', err?.message || err);
    return res.status(500).json({ error: 'Could not save custom order. Please send design on WhatsApp.' });
  }
});

// Public Finance/Insurance/CSC Lead Submission
const ALLOWED_LEAD_CATEGORIES = new Set(['banking', 'loan', 'credit_card', 'insurance', 'csc', 'general']);
app.post('/api/leads', async (req, res) => {
  if (isLeadLimited(req.ip)) {
    return res.status(429).json({ error: 'Too many requests. Please wait a few minutes or message on WhatsApp.' });
  }
  const b = req.body || {};
  if (typeof b.website === 'string' && b.website.trim().length > 0) {
    return res.status(200).json({ ok: true, refCode: 'DSH-00000000' });
  }
  const name = sanitizeText(b.name, 100);
  const phone = normalizePhone(b.phone);
  const category = ALLOWED_LEAD_CATEGORIES.has(b.category) ? b.category : 'general';
  const serviceName = sanitizeText(b.serviceName, 140);
  const vehicleNumber = typeof b.vehicleNumber === 'string' ? sanitizeText(b.vehicleNumber.toUpperCase(), 24) : '';
  const policyType = sanitizeText(b.policyType, 60);
  const notes = sanitizeText(b.notes, 500);

  if (name.length < 2) return res.status(400).json({ error: 'Enter full name.' });
  if (!/^[6-9]\d{9}$/.test(phone)) return res.status(400).json({ error: 'Enter valid 10-digit Indian mobile number.' });
  if (!serviceName) return res.status(400).json({ error: 'Select a service.' });

  const now = new Date().toISOString();
  try {
    const result = await db.runTransaction(async (tx) => {
      for (let i = 0; i < 5; i += 1) {
        const refCode = generateRefCode();
        const dup = await tx.get(db.collection('leads').where('refCode', '==', refCode).limit(1));
        if (dup.empty) {
          const ref = db.collection('leads').doc();
          tx.set(ref, {
            refCode,
            name,
            phone,
            category,
            serviceName,
            vehicleNumber,
            policyType,
            notes,
            status: 'new',
            commissionEarned: 0,
            createdAt: now,
            updatedAt: now,
          });
          return { id: ref.id, refCode };
        }
      }
      throw new Error('RefCode collision');
    });
    return res.status(201).json({ ok: true, ...result, createdAt: now });
  } catch (err) {
    console.error('POST /api/leads error:', err?.message || err);
    return res.status(500).json({ error: 'Could not save inquiry right now.' });
  }
});

// Public non-PII Status Tracker (supports both #TT1051 order codes and DSH-XXXXXXXX service refs)
app.get('/api/track', async (req, res) => {
  if (isStatusLimited(req.ip)) {
    return res.status(429).json({ error: 'Too many status checks. Please wait a minute.' });
  }
  const raw = typeof req.query.ref === 'string' ? req.query.ref.trim().toUpperCase().replace(/^#/, '') : '';
  if (!raw) return res.status(400).json({ error: 'Enter Order ID (e.g., TTO-A7K2M9) or Service Ref (e.g., DSH-A7K2M9P4).' });

  try {
    if (/^TTO-[A-Z0-9]{6}$/.test(raw) || /^TT\d{4,6}$/.test(raw)) {
      const oSnap = await db.collection('orders').where('orderCode', '==', raw).limit(1).get();
      if (!oSnap.empty) {
        const d = oSnap.docs[0].data();
        return res.json({ type: 'order', refCode: d.orderCode, title: d.productTitle, status: d.status, updatedAt: d.updatedAt });
      }
      if (/^TTO-/.test(raw)) {
        return res.status(404).json({ error: 'No order found with this Order ID.' });
      }
    }

    if (/^TTC-[A-Z0-9]{6}$/.test(raw) || /^TT\d{4,6}$/.test(raw)) {
      const cSnap = await db.collection('custom_orders').where('orderCode', '==', raw).limit(1).get();
      if (!cSnap.empty) {
        const d = cSnap.docs[0].data();
        return res.json({ type: 'custom_order', refCode: d.orderCode, title: `${d.productType} (${d.quantity} pcs)`, status: d.status, updatedAt: d.updatedAt });
      }
      return res.status(404).json({ error: 'No custom print order found with this Order ID.' });
    }

    if (/^DSH-[A-Z0-9]{6,10}$/.test(raw)) {
      const lSnap = await db.collection('leads').where('refCode', '==', raw).limit(1).get();
      if (!lSnap.empty) {
        const d = lSnap.docs[0].data();
        return res.json({ type: 'lead', refCode: d.refCode, title: d.serviceName, status: d.status, updatedAt: d.updatedAt });
      }
      return res.status(404).json({ error: 'No service request found with this Reference ID.' });
    }

    if (/^TPS-\d{4}-\d{4,6}$/.test(raw)) {
      const aSnap = await db.collection('assistance_requests').where('requestId', '==', raw).limit(1).get();
      if (!aSnap.empty) {
        const d = aSnap.docs[0].data();
        const deptNote = d.officialStatusNote
          ? 'विभागीय अपडेट दर्ज है — विवरण हेतु ग्राहक डैशबोर्ड में लॉगिन करें।'
          : '';
        return res.json({ type: 'assistance', refCode: d.requestId, title: d.serviceTitleHi || d.serviceTitleEn, status: d.status, officialStatusNote: deptNote, updatedAt: d.updatedAt });
      }
      return res.status(404).json({ error: 'No public assistance request found with this ID.' });
    }

    return res.status(400).json({ error: 'Invalid code format. Use TPS-2027-0001, TTO-XXXXXX, TTC-XXXXXX, or DSH-XXXXXXXX.' });
  } catch (err) {
    console.error('GET /api/track error:', err?.message || err);
    return res.status(500).json({ error: 'Unable to check status right now.' });
  }
});

// --- PROTECTED ADMIN ENDPOINTS (Md Shadab Ansari) ---

app.post('/api/admin/verify', requireAdmin, async (req, res) => {
  await ensureSeedData();
  res.json({ ok: true, admin: req.adminUser });
});

// 1. Dropshipping Product Manager (joins public + private cost fields!)
app.get('/api/admin/products', requireAdmin, async (_req, res) => {
  try {
    await ensureSeedData();
    const [pSnap, cSnap] = await Promise.all([
      db.collection('products').get(),
      db.collection('product_costs').get(),
    ]);
    const costMap = new Map();
    for (const d of cSnap.docs) costMap.set(d.id, d.data());

    const items = pSnap.docs
      .map((d) => {
        const pub = d.data();
        const cost = costMap.get(d.id) || { supplierSource: 'Meesho', supplierCode: '', baseCost: 0, shippingCost: 0, commissionPercent: 0 };
        const sellingPrice = Number(pub.sellingPrice) || 0;
        const baseCost = Number(cost.baseCost) || 0;
        const shippingCost = Number(cost.shippingCost) || 0;
        const commissionPercent = Number(cost.commissionPercent) || 0;
        const businessModel = ['affiliate', 'dropshipping', 'reselling'].includes(pub.businessModel) ? pub.businessModel : 'reselling';
        const netProfit = businessModel === 'affiliate'
          ? Math.round((sellingPrice * commissionPercent) / 100)
          : sellingPrice - baseCost - shippingCost;
        const profitMarginPercent = sellingPrice > 0 ? Math.round((netProfit / sellingPrice) * 1000) / 10 : 0;
        return {
          id: d.id,
          ...pub,
          businessModel,
          affiliateUrl: pub.affiliateUrl || '',
          affiliatePlatform: pub.affiliatePlatform || '',
          supplierSource: cost.supplierSource || 'Meesho',
          supplierCode: cost.supplierCode || '',
          baseCost,
          shippingCost,
          commissionPercent,
          netProfit,
          profitMarginPercent,
        };
      })
      .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
    res.json({ ok: true, products: items });
  } catch (err) {
    console.error('GET /api/admin/products error:', err?.message || err);
    res.status(500).json({ error: 'Failed to load products.' });
  }
});

const ALLOWED_PROD_CATS = new Set(['women', 'men', 'kids', 'home_gadgets']);
const ALLOWED_BUSINESS_MODELS = new Set(['affiliate', 'dropshipping', 'reselling']);
const ALLOWED_SUPPLIERS = new Set(['Amazon', 'Flipkart', 'Meesho', 'Shopsy', 'Qikink', 'Wholesale Supplier', 'Local Stock']);

function detectPlatformFromUrl(rawUrl) {
  try {
    const u = new URL(rawUrl);
    if (u.protocol !== 'https:') return { error: 'Only HTTPS product URLs are supported.' };
    const host = u.hostname.toLowerCase();
    let platform = '';
    if (
      host === 'amazon.in' ||
      host.endsWith('.amazon.in') ||
      host === 'amazon.com' ||
      host.endsWith('.amazon.com') ||
      host === 'amzn.to' ||
      host === 'amzn.in'
    ) {
      platform = 'Amazon';
    } else if (host === 'flipkart.com' || host.endsWith('.flipkart.com') || host === 'fkrt.it') {
      platform = 'Flipkart';
    } else if (host === 'meesho.com' || host.endsWith('.meesho.com')) {
      platform = 'Meesho';
    } else if (host === 'shopsy.in' || host.endsWith('.shopsy.in')) {
      platform = 'Shopsy';
    } else {
      return { error: 'Supported platforms: Amazon, Flipkart, Meesho, Shopsy.' };
    }

    // Extract product code / ASIN / slug from URL path cleanly (no unauthorized scraping!)
    let productCode = '';
    let suggestedTitle = '';
    const pathParts = u.pathname.split('/').filter(Boolean);
    if (platform === 'Amazon') {
      const m = u.pathname.match(/\/(?:dp|gp\/product)\/([A-Z0-9]{10})/i);
      if (m) productCode = m[1].toUpperCase();
      const slug = pathParts[0] && !['dp', 'gp', 'product'].includes(pathParts[0].toLowerCase()) ? pathParts[0] : '';
      if (slug) suggestedTitle = slug.replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim();
    } else if (platform === 'Flipkart') {
      productCode = u.searchParams.get('pid') || '';
      const slug = pathParts[0] && pathParts[0] !== 'p' ? pathParts[0] : '';
      if (slug) suggestedTitle = slug.replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim();
    } else if (platform === 'Meesho' || platform === 'Shopsy') {
      const pIdx = pathParts.findIndex((p) => p.toLowerCase() === 'p');
      if (pIdx >= 0 && pathParts[pIdx + 1]) productCode = pathParts[pIdx + 1];
      const slug = pIdx > 0 ? pathParts[pIdx - 1] : (pathParts[0] || '');
      if (slug && slug.toLowerCase() !== 'p') suggestedTitle = slug.replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim();
    }

    if (suggestedTitle) {
      suggestedTitle = suggestedTitle
        .split(' ')
        .slice(0, 10)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');
    }

    return {
      ok: true,
      platform,
      productCode: sanitizeText(productCode, 100),
      suggestedTitle: sanitizeText(suggestedTitle, 120),
      cleanUrl: sanitizeText(u.toString(), 400),
      apiConfigured: false,
      mode: 'url_parsed_only',
      message: `${platform} URL parsed safely (no unauthorized scraping). Authorized ${platform} API credentials are not configured, so please verify Title, Price & Image before saving.`,
    };
  } catch {
    return { error: 'Enter a valid HTTPS product URL.' };
  }
}

// Authorized URL import helper (no unauthorized scraping or third-party bypass)
app.post('/api/admin/import-url', requireAdmin, (req, res) => {
  const rawUrl = sanitizeText(req.body?.url, 500);
  if (!rawUrl) return res.status(400).json({ error: 'Product URL is required.' });
  const parsed = detectPlatformFromUrl(rawUrl);
  if (parsed.error) return res.status(400).json({ error: parsed.error });
  return res.json(parsed);
});

function validateProductPayload(b) {
  const title = sanitizeText(b.title, 140);
  const category = ALLOWED_PROD_CATS.has(b.category) ? b.category : null;
  const businessModel = ALLOWED_BUSINESS_MODELS.has(b.businessModel) ? b.businessModel : 'reselling';
  const mrp = Number(b.mrp);
  const sellingPrice = Number(b.sellingPrice);
  const baseCost = Number(b.baseCost ?? 0);
  const shippingCost = Number(b.shippingCost ?? 0);
  const commissionPercent = Number(b.commissionPercent ?? 0);
  if (!title || !category) return { error: 'Title and valid category are required.' };
  if (!Number.isFinite(mrp) || mrp <= 0 || !Number.isFinite(sellingPrice) || sellingPrice <= 0) {
    return { error: 'MRP and Selling Price must be positive numbers.' };
  }
  if (!Number.isFinite(baseCost) || baseCost < 0 || !Number.isFinite(shippingCost) || shippingCost < 0) {
    return { error: 'Purchase Cost and Shipping Cost must be non-negative numbers.' };
  }
  if (!Number.isFinite(commissionPercent) || commissionPercent < 0 || commissionPercent > 100) {
    return { error: 'Commission % must be between 0 and 100.' };
  }
  if (typeof b.inStock !== 'boolean' || typeof b.isActive !== 'boolean') {
    return { error: 'Stock and active flags must be boolean.' };
  }
  let affiliateUrl = '';
  let affiliatePlatform = '';
  if (businessModel === 'affiliate') {
    const rawAff = sanitizeText(b.affiliateUrl, 500);
    if (!isValidHttpsUrl(rawAff)) {
      return { error: 'Affiliate products require a valid HTTPS affiliate URL.' };
    }
    affiliateUrl = rawAff;
    const detected = detectPlatformFromUrl(rawAff);
    affiliatePlatform = detected.ok ? detected.platform : sanitizeText(b.supplierSource || 'Partner', 40);
  }
  const sizes = sanitizeArray(b.sizes, 12, 24);
  const colors = sanitizeArray(b.colors, 12, 32);
  const images = sanitizeArray(b.images, 8, 400).filter(
    (u) => (u.startsWith('/') && !u.startsWith('//')) || isValidHttpsUrl(u)
  );
  if (!images.length) return { error: 'At least one valid image path or HTTPS URL is required.' };

  const stockQty = b.stockQty !== undefined && b.stockQty !== '' && Number.isFinite(Number(b.stockQty))
    ? Math.max(0, Math.min(1000000, Math.round(Number(b.stockQty))))
    : (b.inStock ? 10 : 0);
  const inStock = stockQty === 0 ? false : b.inStock;

  const rawSupplier = sanitizeText(b.supplierSource || 'Meesho', 80);
  const supplierSource = ALLOWED_SUPPLIERS.has(rawSupplier) ? rawSupplier : rawSupplier;
  const reviewCount = typeof b.reviewCount === 'number' && Number.isInteger(b.reviewCount) ? Math.max(0, Math.min(100000, b.reviewCount)) : 0;
  const sortOrder = typeof b.sortOrder === 'number' && Number.isInteger(b.sortOrder) ? Math.max(0, Math.min(999, b.sortOrder)) : 10;

  const now = new Date().toISOString();
  return {
    publicData: {
      title,
      titleHi: sanitizeText(b.titleHi || title, 140),
      category,
      businessModel,
      affiliateUrl,
      affiliatePlatform,
      mrp: Math.round(mrp),
      sellingPrice: Math.round(sellingPrice),
      sizes: sizes.length ? sizes : ['Free Size'],
      colors,
      images,
      stockQty,
      rating: typeof b.rating === 'number' && Number.isFinite(b.rating) ? Math.max(1, Math.min(5, b.rating)) : (reviewCount === 0 ? 0 : 4.5),
      reviewCount,
      inStock,
      isActive: b.isActive,
      badge: sanitizeText(b.badge, 40),
      description: sanitizeText(b.description, 500),
      sortOrder,
      updatedAt: now,
    },
    costData: {
      supplierSource,
      supplierCode: sanitizeText(b.supplierCode, 400),
      baseCost: Math.round(baseCost),
      shippingCost: Math.round(shippingCost),
      commissionPercent: Math.round(commissionPercent * 10) / 10,
      updatedAt: now,
    },
  };
}

app.post('/api/admin/products', requireAdmin, async (req, res) => {
  const v = validateProductPayload(req.body || {});
  if (v.error) return res.status(400).json({ error: v.error });
  try {
    const ref = db.collection('products').doc();
    const batch = db.batch();
    batch.set(ref, v.publicData);
    batch.set(db.collection('product_costs').doc(ref.id), v.costData);
    await batch.commit();
    res.status(201).json({ ok: true, id: ref.id });
  } catch (err) {
    console.error('POST /api/admin/products error:', err?.message || err);
    res.status(500).json({ error: 'Failed to add product.' });
  }
});

app.put('/api/admin/products/:id', requireAdmin, async (req, res) => {
  const id = sanitizeText(req.params.id, 100);
  if (!isValidDocId(id)) return res.status(400).json({ error: 'Invalid product ID.' });
  const v = validateProductPayload(req.body || {});
  if (v.error) return res.status(400).json({ error: v.error });
  try {
    const batch = db.batch();
    batch.set(db.collection('products').doc(id), v.publicData, { merge: false });
    batch.set(db.collection('product_costs').doc(id), v.costData, { merge: false });
    await batch.commit();
    res.json({ ok: true, id });
  } catch (err) {
    console.error('PUT /api/admin/products error:', err?.message || err);
    res.status(500).json({ error: 'Failed to update product.' });
  }
});

app.delete('/api/admin/products/:id', requireAdmin, async (req, res) => {
  const id = sanitizeText(req.params.id, 100);
  if (!isValidDocId(id)) return res.status(400).json({ error: 'Invalid product ID.' });
  try {
    const batch = db.batch();
    batch.delete(db.collection('products').doc(id));
    batch.delete(db.collection('product_costs').doc(id));
    await batch.commit();
    res.json({ ok: true, id });
  } catch (err) {
    console.error('DELETE /api/admin/products error:', err?.message || err);
    res.status(500).json({ error: 'Failed to delete product.' });
  }
});

// 2. Order & Anti-RTO Tracker
const ALLOWED_ORDER_STATUS = new Set(['pending_confirmation', 'ordered_from_supplier', 'shipped', 'delivered', 'returned_rto']);
app.get('/api/admin/orders', requireAdmin, async (_req, res) => {
  try {
    const snap = await db.collection('orders').orderBy('createdAt', 'desc').get();
    res.json({ ok: true, orders: snap.docs.map((d) => ({ id: d.id, ...d.data() })) });
  } catch (err) {
    console.error('GET /api/admin/orders error:', err?.message || err);
    res.status(500).json({ error: 'Failed to load orders.' });
  }
});

app.patch('/api/admin/orders/:id', requireAdmin, async (req, res) => {
  const id = sanitizeText(req.params.id, 100);
  if (!isValidDocId(id)) return res.status(400).json({ error: 'Invalid order ID.' });
  const status = req.body?.status;
  if (!ALLOWED_ORDER_STATUS.has(status)) return res.status(400).json({ error: 'Invalid order status.' });
  const update = { status, updatedAt: new Date().toISOString() };
  if (typeof req.body?.trackingNote === 'string') {
    update.trackingNote = sanitizeText(req.body.trackingNote, 200);
  }
  try {
    await db.collection('orders').doc(id).update(update);
    res.json({ ok: true, id, status });
  } catch (err) {
    console.error('PATCH /api/admin/orders error:', err?.message || err);
    res.status(500).json({ error: 'Failed to update order.' });
  }
});

// 3. Custom Print Order Desk
const ALLOWED_CUSTOM_STATUS = new Set(['awaiting_advance', 'in_printing', 'dispatched', 'completed']);
app.get('/api/admin/custom-orders', requireAdmin, async (_req, res) => {
  try {
    const snap = await db.collection('custom_orders').orderBy('createdAt', 'desc').get();
    res.json({ ok: true, orders: snap.docs.map((d) => ({ id: d.id, ...d.data() })) });
  } catch (err) {
    console.error('GET /api/admin/custom-orders error:', err?.message || err);
    res.status(500).json({ error: 'Failed to load custom print orders.' });
  }
});

app.patch('/api/admin/custom-orders/:id', requireAdmin, async (req, res) => {
  const id = sanitizeText(req.params.id, 100);
  if (!isValidDocId(id)) return res.status(400).json({ error: 'Invalid custom order ID.' });
  const update = { updatedAt: new Date().toISOString() };
  let hasChange = false;
  if (req.body?.status !== undefined) {
    if (!ALLOWED_CUSTOM_STATUS.has(req.body.status)) {
      return res.status(400).json({ error: 'Invalid custom order status.' });
    }
    update.status = req.body.status;
    hasChange = true;
  }
  if (req.body?.paymentVerified !== undefined) {
    if (typeof req.body.paymentVerified !== 'boolean') {
      return res.status(400).json({ error: 'paymentVerified must be boolean.' });
    }
    update.paymentVerified = req.body.paymentVerified;
    hasChange = true;
  }
  if (!hasChange) return res.status(400).json({ error: 'No valid update fields provided.' });
  try {
    await db.collection('custom_orders').doc(id).update(update);
    res.json({ ok: true, id, ...update });
  } catch (err) {
    console.error('PATCH /api/admin/custom-orders error:', err?.message || err);
    res.status(500).json({ error: 'Failed to update custom order.' });
  }
});

// 4. Finance & CSC Links + Lead Manager (with commission tracking!)
const ALLOWED_LINK_CATS = new Set(['savings', 'demat', 'personal_loan', 'business_loan', 'credit_card', 'credit_line', 'investment', 'insurance', 'csc']);
app.get('/api/admin/links', requireAdmin, async (_req, res) => {
  try {
    const snap = await db.collection('partner_links').get();
    const items = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
    res.json({ ok: true, links: items });
  } catch (err) {
    console.error('GET /api/admin/links error:', err?.message || err);
    res.status(500).json({ error: 'Failed to load partner links.' });
  }
});

app.put('/api/admin/links/:id', requireAdmin, async (req, res) => {
  const id = sanitizeText(req.params.id, 100);
  if (!isValidDocId(id)) return res.status(400).json({ error: 'Invalid link ID.' });
  const b = req.body || {};
  const url = sanitizeText(b.url || '', 500);
  if (url && !isValidHttpsUrl(url)) return res.status(400).json({ error: 'URL must start with https:// or be blank.' });
  if (!ALLOWED_LINK_CATS.has(b.category)) return res.status(400).json({ error: 'Invalid category.' });
  if (typeof b.isActive !== 'boolean') return res.status(400).json({ error: 'isActive must be boolean.' });
  const sortOrder = typeof b.sortOrder === 'number' && Number.isInteger(b.sortOrder) ? Math.max(0, Math.min(999, b.sortOrder)) : 10;
  try {
    const data = {
      titleHi: sanitizeText(b.titleHi, 120),
      titleEn: sanitizeText(b.titleEn, 120),
      category: b.category,
      providerName: sanitizeText(b.providerName, 80),
      url,
      badgeHi: sanitizeText(b.badgeHi, 60),
      badgeEn: sanitizeText(b.badgeEn, 60),
      descriptionHi: sanitizeText(b.descriptionHi, 260),
      descriptionEn: sanitizeText(b.descriptionEn, 260),
      highlightHi: sanitizeText(b.highlightHi, 80),
      highlightEn: sanitizeText(b.highlightEn, 80),
      eligibilityHi: sanitizeArray(b.eligibilityHi),
      eligibilityEn: sanitizeArray(b.eligibilityEn),
      isActive: b.isActive,
      sortOrder,
      updatedAt: new Date().toISOString(),
    };
    await db.collection('partner_links').doc(id).set(data, { merge: false });
    res.json({ ok: true, id });
  } catch (err) {
    console.error('PUT /api/admin/links error:', err?.message || err);
    res.status(500).json({ error: 'Failed to save link.' });
  }
});

app.get('/api/admin/leads', requireAdmin, async (_req, res) => {
  try {
    const snap = await db.collection('leads').orderBy('createdAt', 'desc').get();
    res.json({ ok: true, leads: snap.docs.map((d) => ({ id: d.id, ...d.data() })) });
  } catch (err) {
    console.error('GET /api/admin/leads error:', err?.message || err);
    res.status(500).json({ error: 'Failed to load leads.' });
  }
});

const ALLOWED_LEAD_STATUS = new Set(['new', 'in_progress', 'completed', 'pending']);
app.patch('/api/admin/leads/:id', requireAdmin, async (req, res) => {
  const id = sanitizeText(req.params.id, 100);
  if (!isValidDocId(id)) return res.status(400).json({ error: 'Invalid lead ID.' });
  const update = { updatedAt: new Date().toISOString() };
  let hasChange = false;
  if (req.body?.status !== undefined) {
    if (!ALLOWED_LEAD_STATUS.has(req.body.status)) {
      return res.status(400).json({ error: 'Invalid lead status.' });
    }
    update.status = req.body.status;
    hasChange = true;
  }
  if (req.body?.commissionEarned !== undefined) {
    if (
      typeof req.body.commissionEarned !== 'number' ||
      !Number.isFinite(req.body.commissionEarned) ||
      req.body.commissionEarned < 0 ||
      req.body.commissionEarned > 500000
    ) {
      return res.status(400).json({ error: 'commissionEarned must be a number between 0 and 500000.' });
    }
    update.commissionEarned = Math.round(req.body.commissionEarned);
    hasChange = true;
  }
  if (!hasChange) return res.status(400).json({ error: 'No valid update fields provided.' });
  try {
    await db.collection('leads').doc(id).update(update);
    res.json({ ok: true, id, ...update });
  } catch (err) {
    console.error('PATCH /api/admin/leads error:', err?.message || err);
    res.status(500).json({ error: 'Failed to update lead.' });
  }
});

app.delete('/api/admin/leads/:id', requireAdmin, async (req, res) => {
  const id = sanitizeText(req.params.id, 100);
  if (!isValidDocId(id)) return res.status(400).json({ error: 'Invalid lead ID.' });
  try {
    await db.collection('leads').doc(id).delete();
    res.json({ ok: true, id });
  } catch (err) {
    console.error('DELETE /api/admin/leads error:', err?.message || err);
    res.status(500).json({ error: 'Failed to delete lead.' });
  }
});

// Mount Jan Samasya Samadhan evam Field Sahayata Seva API router
const assistanceModule = createAssistanceRouter({
  db,
  adminAuth,
  adminEmail: ADMIN_EMAIL,
  requireAdmin,
});
app.use('/api/assistance', assistanceModule.router);

// Mount strictly admin-only E-Commerce system router (categories, suppliers, inventory, customers, profit margins, authorized API status)
registerOffice(app, db, requireAdmin);
const ecommerceModule = createEcommerceRouter({ db, requireAdmin });
app.use('/api/ecommerce', ecommerceModule.router);

// Serve built SPA
const distDir = path.join(__dirname, 'dist');
app.use(express.static(distDir, {
  maxAge: '1h',
  index: false,
  setHeaders: (res, filePath) => {
    if (filePath.endsWith('sw.js')) {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Service-Worker-Allowed', '/');
    } else if (filePath.endsWith('.webmanifest')) {
      res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache');
    }
  }
}));

app.get('/{*splat}', (_req, res) => {
  const indexPath = path.join(distDir, 'index.html');
  if (fs.existsSync(indexPath)) {
    res.sendFile(indexPath);
  } else {
    res.status(503).send('Build missing. Run npm run build first.');
  }
});

const port = Number(process.env.PORT || 8080);
const host = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';
app.listen(port, host, () => {
  console.log(`TARAPUR TRENDZ listening on http://localhost:${port}`);
  ensureSeedData();
  assistanceModule.ensureAssistanceSeedData();
});
