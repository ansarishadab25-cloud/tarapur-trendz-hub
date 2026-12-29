import type { CustomProductTemplate, PartnerLink, Product, SiteSettings } from './types';

export const DEFAULT_SETTINGS: SiteSettings = {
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
};

export const INITIAL_PRODUCTS: Product[] = [
  {
    id: 'fancy-cotton-suit',
    title: 'Fancy Cotton Embroidered Suit Set with Dupatta',
    titleHi: 'फैंसी कॉटन कढ़ाई वाला सूट सेट (दुपट्टा सहित)',
    category: 'women',
    mrp: 1299,
    sellingPrice: 699,
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    images: ['/images/products/cotton-suit.jpg'],
    rating: 4.6,
    reviewCount: 318,
    inStock: true,
    isActive: true,
    badge: 'Bestseller',
    description: 'Breathable pure cotton festive suit with zari neckline embroidery and soft matching chiffon dupatta.',
    sortOrder: 1,
  },
  {
    id: 'embroidered-kurti',
    title: 'Emerald Chikankari Embroidered Rayon Kurti',
    titleHi: 'एमराल्ड चिकनकारी कढ़ाईदार रेयान कुर्ती',
    category: 'women',
    mrp: 999,
    sellingPrice: 449,
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    images: ['/images/products/embroidered-kurti.jpg'],
    rating: 4.5,
    reviewCount: 412,
    inStock: true,
    isActive: true,
    badge: 'Trending',
    description: 'Soft summer-friendly straight rayon kurti with fine ivory chikankari thread work for daily & office wear.',
    sortOrder: 2,
  },
  {
    id: 'festive-sharara-set',
    title: 'Festive Georgette Sharara Suit Set (Peach Gold)',
    titleHi: 'फेस्टिव जॉर्जेट शरारा सूट सेट (पीच गोल्ड)',
    category: 'women',
    mrp: 1899,
    sellingPrice: 999,
    sizes: ['M', 'L', 'XL', 'XXL'],
    images: ['/images/products/sharara-set.jpg'],
    rating: 4.8,
    reviewCount: 194,
    inStock: true,
    isActive: true,
    badge: 'Wedding Hit',
    description: 'Premium flared georgette sharara with antique gold sequin border and inner lining for weddings & Eid.',
    sortOrder: 3,
  },
  {
    id: 'winter-cardigan',
    title: 'Cozy Knitted Wool Women’s Winter Cardigan',
    titleHi: 'सर्दियों का निटेड वूलेन कार्डिगन स्वेटर',
    category: 'women',
    mrp: 1499,
    sellingPrice: 649,
    sizes: ['Free Size', 'L', 'XL'],
    images: ['/images/products/winter-cardigan.jpg'],
    rating: 4.4,
    reviewCount: 156,
    inStock: true,
    isActive: true,
    badge: 'Winter Special',
    description: 'Warm maroon & cream patterned button-up knit cardigan with soft wool blend.',
    sortOrder: 4,
  },
  {
    id: 'mens-mandarin-shirt',
    title: 'Men’s Slim-Fit Linen Mandarin Collar Shirt',
    titleHi: 'मेन्स स्लिम-फिट लिनेन मंदारिन कॉलर शर्ट',
    category: 'men',
    mrp: 1199,
    sellingPrice: 549,
    sizes: ['M', 'L', 'XL', 'XXL'],
    images: ['/images/products/mens-shirt.jpg'],
    rating: 4.5,
    reviewCount: 229,
    inStock: true,
    isActive: true,
    badge: 'New Arrival',
    description: 'Smart navy blue cotton-linen shirt perfect for festive occasions, interviews, and casual outings.',
    sortOrder: 5,
  },
  {
    id: 'kids-sweatshirt-set',
    title: 'Kids Fleece Sweatshirt & Jogger Co-ord Set',
    titleHi: 'किड्स फ्लीस स्वेटशर्ट और जॉगर सेट',
    category: 'kids',
    mrp: 999,
    sellingPrice: 499,
    sizes: ['S', 'M', 'L', 'XL'],
    images: ['/images/products/kids-sweatshirt.jpg'],
    rating: 4.7,
    reviewCount: 271,
    inStock: true,
    isActive: true,
    badge: 'Super Soft',
    description: 'Cheerful royal blue and yellow color-block warm fleece set designed for playful comfort.',
    sortOrder: 6,
  },
  {
    id: 'wireless-earbuds',
    title: 'Pro Bass Wireless Bluetooth Earbuds (40H Play)',
    titleHi: 'प्रो बास वायरलेस ब्लूटूथ ईयरबड्स (40 घंटे बैटरी)',
    category: 'home_gadgets',
    mrp: 1999,
    sellingPrice: 599,
    sizes: ['Free Size'],
    images: ['/images/products/earbuds.jpg'],
    rating: 4.3,
    reviewCount: 512,
    inStock: true,
    isActive: true,
    badge: '70% OFF',
    description: 'ENC clear calling, fast Type-C charging, deep bass sound, and splash-resistant ergonomic buds.',
    sortOrder: 7,
  },
  {
    id: 'kitchen-organizer',
    title: '2-Tier Stainless Steel Kitchen Spice Organizer',
    titleHi: '2-टियर स्टेनलेस स्टील किचन स्पाइस ऑर्गनाइज़र रैक',
    category: 'home_gadgets',
    mrp: 1399,
    sellingPrice: 679,
    sizes: ['Free Size'],
    images: ['/images/products/kitchen-organizer.jpg'],
    rating: 4.6,
    reviewCount: 184,
    inStock: true,
    isActive: true,
    badge: 'Home Pick',
    description: 'Space-saving rust-resistant countertop shelf for masala jars, oil bottles, and daily kitchen essentials.',
    sortOrder: 8,
  },
];

export const CUSTOM_PRINT_TEMPLATES: CustomProductTemplate[] = [
  {
    id: 'custom-photo-tee',
    title: 'Custom Photo / Name T-Shirt',
    titleHi: 'कस्टम फोटो / नाम टी-शर्ट',
    subtitle: '180 GSM Pure Cotton • HD DTF Print',
    basePrice: 349,
    bulkPrice: 249,
    mrp: 599,
    image: '/images/products/custom-tee.jpg',
    colors: [
      { name: 'White', hex: '#FFFFFF', textHex: '#0F172A' },
      { name: 'Black', hex: '#111827', textHex: '#FFFFFF' },
      { name: 'Navy', hex: '#0A326D', textHex: '#FFFFFF' },
      { name: 'Red', hex: '#DC2626', textHex: '#FFFFFF' },
      { name: 'Yellow', hex: '#FACC15', textHex: '#0F172A' },
    ],
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    isBulkFriendly: true,
    minBulkQty: 10,
  },
  {
    id: 'cricket-team-jersey',
    title: 'Cricket Team Sublimation Jersey',
    titleHi: 'क्रिकेट टीम सब्लीमेशन जर्सी',
    subtitle: 'Dry-Fit Sports Fabric • Name & Number',
    basePrice: 399,
    bulkPrice: 299,
    mrp: 699,
    image: '/images/products/cricket-jersey.jpg',
    colors: [
      { name: 'Navy', hex: '#0A326D', textHex: '#FFFFFF' },
      { name: 'Black', hex: '#111827', textHex: '#FFFFFF' },
      { name: 'White', hex: '#FFFFFF', textHex: '#0F172A' },
      { name: 'Red', hex: '#DC2626', textHex: '#FFFFFF' },
      { name: 'Yellow', hex: '#FACC15', textHex: '#0F172A' },
    ],
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    isBulkFriendly: true,
    minBulkQty: 10,
  },
  {
    id: 'photo-magic-mug',
    title: 'Birthday / Anniversary Magic Photo Mug',
    titleHi: 'बर्थडे / एनिवर्सरी मैजिक फोटो मग',
    subtitle: 'Heat-Reveal Ceramic • Gift Box Ready',
    basePrice: 299,
    bulkPrice: 199,
    mrp: 499,
    image: '/images/products/photo-mug.jpg',
    colors: [
      { name: 'Black', hex: '#111827', textHex: '#FFFFFF' },
      { name: 'White', hex: '#FFFFFF', textHex: '#0F172A' },
    ],
    sizes: ['Free Size'],
    isBulkFriendly: true,
    minBulkQty: 10,
  },
  {
    id: 'coaching-logo-polo',
    title: 'Coaching / School / Shop Logo Polo',
    titleHi: 'कोचिंग / स्कूल / दुकान लोगो पोलो टी-शर्ट',
    subtitle: 'Matty Pique Collar • Bulk Uniform Print',
    basePrice: 399,
    bulkPrice: 279,
    mrp: 699,
    image: '/images/products/coaching-polo.jpg',
    colors: [
      { name: 'Navy', hex: '#0A326D', textHex: '#FFFFFF' },
      { name: 'Black', hex: '#111827', textHex: '#FFFFFF' },
      { name: 'White', hex: '#FFFFFF', textHex: '#0F172A' },
      { name: 'Red', hex: '#DC2626', textHex: '#FFFFFF' },
      { name: 'Yellow', hex: '#FACC15', textHex: '#0F172A' },
    ],
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    isBulkFriendly: true,
    minBulkQty: 10,
  },
];

export { FULL_FINANCIAL_CATALOG as INITIAL_PARTNER_LINKS } from './financialCatalog';

export const EXTRA_CSC_INFO = [
  {
    titleHi: 'आयुष्मान भारत कार्ड',
    titleEn: 'Ayushman Bharat Card (₹5 Lakh Cover)',
    time: 'Same Day (e-KYC)',
    fee: 'Free / ₹30 Print',
    docs: ['Aadhaar Card (Biometric/OTP)', 'Ration Card / PM-JAY List', 'Family Mobile Number'],
  },
  {
    titleHi: 'बिजली बिल व Utility भुगतान',
    titleEn: 'Electricity / Gas / FASTag Bill Pay',
    time: 'Instant Receipt',
    fee: '₹0–₹10 Service Fee',
    docs: ['Consumer ID / Previous Bill', 'Vehicle No (for FASTag)', 'Cash or UPI'],
  },
  {
    titleHi: 'AEPS आधार नकद निकासी व बैंकिंग',
    titleEn: 'AEPS Cash Withdrawal & CSP Banking',
    time: 'Instant Biometric',
    fee: 'Balance Check Free',
    docs: ['Aadhaar Linked with Bank', 'Bank Name', 'Account Holder Thumbprint'],
  },
];

export function estimateDelivery(pincode: string): { valid: boolean; eta: string; cod: boolean } {
  const clean = pincode.replace(/\D/g, '');
  if (!/^[1-9]\d{5}$/.test(clean)) {
    return { valid: false, eta: '', cod: false };
  }
  if (clean.startsWith('813') || clean.startsWith('812') || clean.startsWith('811')) {
    return { valid: true, eta: 'Same / Next Day Local Pickup & Delivery (Tarapur/Munger)', cod: true };
  }
  if (clean.startsWith('80') || clean.startsWith('81') || clean.startsWith('82') || clean.startsWith('84') || clean.startsWith('85')) {
    return { valid: true, eta: '3–4 Days Express Bihar Delivery', cod: true };
  }
  return { valid: true, eta: '5–7 Days Pan-India Courier Delivery', cod: true };
}

export function buildWhatsAppUrl(whatsappNumber: string, message: string): string {
  const digits = whatsappNumber.replace(/\D/g, '') || '919768886886';
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

export const FAQS = [
  {
    q: 'Does TARAPUR TRENDZ offer Cash on Delivery (COD) across India?',
    a: 'Yes! All standard fashion, kids wear, and home/gadget items support Pan-India COD. Plus, UPI Prepaid orders get an instant ₹50 extra discount.',
  },
  {
    q: 'Why is COD disabled for Custom Name/Photo T-shirts and Mugs?',
    a: 'Personalized items printed with your name, photo, or cricket team logo cannot be resold if refused at delivery. Therefore we require Full UPI Prepaid or just ₹100 Advance Booking via WhatsApp (+91 9768886886).',
  },
  {
    q: 'Do you offer bulk discounts for Cricket Teams, Schools & Coaching Institutes?',
    a: 'Yes! Ordering 10 or more custom jerseys, polo uniforms, or gift mugs unlocks instant wholesale pricing right inside our Custom Print studio.',
  },
  {
    q: 'How long do Bihar RTPS Caste, Income & Residence certificates take?',
    a: 'Standard RTPS Bihar filing typically takes 7–12 working days after tehsil verification. Tap any service card to check the exact required document list and send photos on WhatsApp.',
  },
];
