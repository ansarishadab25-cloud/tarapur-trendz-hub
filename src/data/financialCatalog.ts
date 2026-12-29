import type { PartnerCategory, PartnerLink } from './types';

export const FINANCIAL_CATEGORIES: {
  id: 'all' | PartnerCategory;
  labelEn: string;
  labelHi: string;
}[] = [
  { id: 'all', labelEn: 'All Services', labelHi: 'सभी सेवाएं' },
  { id: 'credit_card', labelEn: 'Credit Card', labelHi: 'क्रेडिट कार्ड' },
  { id: 'personal_loan', labelEn: 'Personal Loan', labelHi: 'पर्सनल लोन' },
  { id: 'savings', labelEn: 'Savings A/c', labelHi: 'बचत खाता' },
  { id: 'demat', labelEn: 'Demat A/c', labelHi: 'डीमैट खाता' },
  { id: 'business_loan', labelEn: 'Business Loan', labelHi: 'बिजनेस लोन' },
  { id: 'credit_line', labelEn: 'Credit Line', labelHi: 'क्रेडिट लाइन' },
  { id: 'investment', labelEn: 'Investment', labelHi: 'निवेश (FD/SIP/Gold)' },
  { id: 'insurance', labelEn: 'Insurance', labelHi: 'बीमा' },
  { id: 'csc', labelEn: 'RTPS / CSC', labelHi: 'RTPS / CSC सेवाएं' },
];

export function getCategoryLabelHi(category: PartnerCategory): string {
  return FINANCIAL_CATEGORIES.find((c) => c.id === category)?.labelHi || 'वित्तीय सेवा';
}

export function buildServiceInquiryWaUrl(
  whatsappNumber: string,
  brandName: string,
  productTitle: string,
  category: PartnerCategory
): string {
  const digits = whatsappNumber.replace(/\D/g, '') || '919768886886';
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  const catHi = getCategoryLabelHi(category);
  const message = `नमस्ते ${brandName}! मुझे "${catHi}" के तहत "${productTitle}" के लिए आवेदन करना है। कृपया पात्रता और आवेदन लिंक भेजें।`;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

// Helper to keep the 68-product catalog crisp, typed, and exact
function mk(
  id: string,
  category: PartnerCategory,
  titleEn: string,
  providerName: string,
  badgeEn: string,
  highlightEn: string,
  descriptionEn: string,
  eligibilityEn: string[],
  sortOrder: number
): PartnerLink {
  const catHi = getCategoryLabelHi(category);
  return {
    id,
    titleHi: titleEn,
    titleEn,
    category,
    providerName,
    url: '',
    badgeHi: badgeEn,
    badgeEn,
    descriptionHi: `${catHi} — ${descriptionEn}`,
    descriptionEn,
    highlightHi: highlightEn,
    highlightEn,
    eligibilityHi: ['आधार कार्ड (मोबाइल लिंक)', 'पैन कार्ड', 'आयु 18–65 वर्ष (नियमानुसार)'],
    eligibilityEn,
    isActive: true,
    sortOrder,
  };
}

/**
 * Complete 68 Financial Products Catalog + Core Insurance & Bihar RTPS/CSC Services (71 total).
 * Exact names & fees as specified by owner Md Shadab Ansari.
 */
export const FULL_FINANCIAL_CATALOG: PartnerLink[] = [
  // --- CREDIT CARDS (16) ---
  mk('cc-sbm-novio', 'credit_card', 'SBM Novio Credit Card', 'SBM Bank', 'Joining: ZERO', 'Annual Fee: ZERO', 'Zero joining & zero annual fee secured credit card with easy digital approval.', ['Aadhaar + PAN Card', 'Age 18+ Years', 'FD-backed instant approval'], 1),
  mk('cc-idfc-hello-cashback', 'credit_card', 'IDFC Hello Cashback Credit Card', 'IDFC FIRST Bank', 'NIL 1st Yr', 'Cashback Card', 'High cashback rewards on everyday shopping, dining & online spends.', ['Aadhaar + PAN Card', 'Age 21+ Years', 'Good credit profile'], 2),
  mk('cc-hdfc-secured', 'credit_card', 'HDFC Secured Credit Card', 'HDFC Bank', '₹500 + GST', 'FD-Backed Card', 'Build or improve CIBIL score easily with an HDFC FD-backed credit card.', ['HDFC FD eligibility', 'Aadhaar + PAN Card', 'Age 18+ Years'], 3),
  mk('cc-axis-myzone-visa', 'credit_card', 'Axis Bank MY Zone Visa Credit Card', 'Axis Bank', 'NIL', 'Movie & Swiggy Perks', 'Popular lifestyle card with movie, OTT & food delivery offers.', ['Aadhaar + PAN Card', 'Age 21+ Years', 'Regular income proof'], 4),
  mk('cc-idfc-first-earn', 'credit_card', 'IDFC FIRST EARN Credit Card', 'IDFC FIRST Bank', '₹499 + GST', 'UPI Rewards', 'Earn assured cashback on UPI & everyday merchant transactions.', ['Aadhaar + PAN Card', 'Age 18+ Years', 'Instant digital KYC'], 5),
  mk('cc-idfc-wow-black', 'credit_card', 'IDFC WOW! BLACK Credit Card', 'IDFC FIRST Bank', '₹750 + GST', 'Waived on ₹1.5L spend', 'Premium metal-style card with zero forex markup & strong travel rewards.', ['Aadhaar + PAN Card', 'Age 18+ Years', 'FD / eligibility check'], 6),
  mk('cc-axis-indianoil-visa', 'credit_card', 'Axis Bank Indian Oil Visa Credit Card', 'Axis Bank', 'NIL', 'Fuel Cashback', 'Save big on petrol/diesel refills at IndianOil pumps plus reward points.', ['Aadhaar + PAN Card', 'Age 21+ Years', 'Income / CIBIL check'], 7),
  mk('cc-axis-neo', 'credit_card', 'Axis Bank Neo Credit Card', 'Axis Bank', 'Nil', 'Daily Discounts', 'Instant discounts on Zomato, Blinkit, utility bills & online shopping.', ['Aadhaar + PAN Card', 'Age 21+ Years', 'Regular income'], 8),
  mk('cc-roarbank-upi', 'credit_card', 'Roarbank UPI Credit Card', 'Roarbank', 'ZERO', 'UPI Credit Card', 'Zero-fee UPI credit card with cashback categories & quick onboarding.', ['Aadhaar + PAN Card', 'Age 21+ Years', 'Active smartphone UPI'], 9),
  mk('cc-indusind-platinum-rupay', 'credit_card', 'IndusInd Platinum RuPay Credit Card', 'IndusInd Bank', 'NIL', 'Lifetime Free RuPay', 'Link directly to UPI apps and earn rewards on scan-and-pay spends.', ['Aadhaar + PAN Card', 'Age 21+ Years', 'CIBIL 700+ preferred'], 10),
  mk('cc-uni-goldx', 'credit_card', 'Uni GoldX Credit Card', 'Uni Cards', 'NIL', 'Gold Rewards', 'Earn real 24K digital gold rewards on card spends with zero forex.', ['Aadhaar + PAN Card', 'Age 21+ Years', 'Credit score check'], 11),
  mk('cc-hdfc-pixel-play', 'credit_card', 'HDFC Bank Pixel Play Credit Card', 'HDFC Bank', '₹0', 'Customizable Card', 'Choose your favorite cashback categories & manage everything in PayZapp.', ['Aadhaar + PAN Card', 'Age 21+ Years', 'Digital KYC'], 12),
  mk('cc-sbi-card', 'credit_card', 'SBI Credit Card', 'SBI Card', 'From ₹499', 'India’s Trusted Card', 'Wide range of SBI cashback, shopping, fuel & travel credit cards.', ['Aadhaar + PAN Card', 'Age 21+ Years', 'Salaried / self-employed'], 13),
  mk('cc-scapia-federal', 'credit_card', 'Scapia Federal Bank Credit Card', 'Federal Bank', 'NIL', 'Zero Forex Travel', 'Lifetime free travel credit card with airport lounge benefits & coins.', ['Aadhaar + PAN Card', 'Age 21+ Years', 'CIBIL 720+ preferred'], 14),
  mk('cc-bob-ltf', 'credit_card', 'Bank of Baroda Credit Card', 'Bank of Baroda', 'Lifetime Free', 'Zero Annual Fee', 'Reliable lifetime free credit card with strong utility & dining rewards.', ['Aadhaar + PAN Card', 'Age 21+ Years', 'Income proof / CIBIL'], 15),
  mk('cc-salaryse-levelup', 'credit_card', 'SalarySe Level UP Credit Card', 'SalarySe', 'Virtual Free', 'Physical ₹500', 'UPI credit card designed for salaried employees with salary-linked perks.', ['Salaried bank account', 'Aadhaar + PAN Card', 'Active UPI'], 16),

  // --- PERSONAL LOANS (22) ---
  mk('pl-idfc-first', 'personal_loan', 'IDFC First Bank', 'IDFC FIRST Bank', 'From 9.99%', 'Upto ₹10L', 'Fast low-interest bank personal loan up to ₹10 Lakh with paperless KYC.', ['Age 21–60 Years', 'PAN + Aadhaar', 'Income / Bank statement'], 17),
  mk('pl-lt-finance', 'personal_loan', 'L&T Finance', 'L&T Finance', 'From 12%', 'Upto ₹15L', 'Instant personal loan up to ₹15 Lakh with flexible repayment tenure.', ['Age 23–58 Years', 'PAN + Aadhaar', '3-mo bank statement'], 18),
  mk('pl-freo', 'personal_loan', 'Freo', 'Freo', '12% p.a.', 'Upto ₹5L', 'Flexible instant credit & personal loan up to ₹5 Lakh directly to bank.', ['Age 21+ Years', 'PAN + Aadhaar', 'Regular income'], 19),
  mk('pl-incred', 'personal_loan', 'InCred', 'InCred Finance', 'From 14%', 'Upto ₹15L', 'Quick unsecured personal loans up to ₹15 Lakh for salaried & self-employed.', ['Age 21–55 Years', 'PAN + Aadhaar', 'Income proof'], 20),
  mk('pl-kissht', 'personal_loan', 'Kissht', 'Kissht', 'From 14%', 'Upto ₹5L', 'Digital instant personal loan up to ₹5 Lakh with quick disbursal.', ['Age 21+ Years', 'PAN + Aadhaar', 'Active bank account'], 21),
  mk('pl-poonawalla-fincorp', 'personal_loan', 'Poonawalla Fincorp', 'Poonawalla Fincorp', 'From 16% p.a.', 'Upto ₹5L', 'Zero hidden charges instant personal loan up to ₹5 Lakh.', ['Age 22–58 Years', 'PAN + Aadhaar', 'Salary / bank statement'], 22),
  mk('pl-moneyview', 'personal_loan', 'Moneyview', 'Moneyview', 'Min 16%', 'Upto ₹5L', 'Popular 100% digital personal loan app with approval in minutes.', ['Age 21–57 Years', 'PAN + Aadhaar', 'Min income ₹13,500'], 23),
  mk('pl-unity-sfb', 'personal_loan', 'Unity SFB', 'Unity Small Finance Bank', 'From 16%', 'Upto ₹5L', 'Fast personal loan up to ₹5 Lakh from Unity Small Finance Bank.', ['Age 21+ Years', 'PAN + Aadhaar', 'Bank statement'], 24),
  mk('pl-kreditbee', 'personal_loan', 'KreditBee', 'KreditBee', 'Min 16%', 'Upto ₹5L', 'Quick personal loans for young professionals & salaried users up to ₹5L.', ['Age 21+ Years', 'PAN + Aadhaar', 'Active bank account'], 25),
  mk('pl-zype', 'personal_loan', 'Zype', 'Zype', 'Min 18%', 'Upto ₹5L', 'Instant credit approval & cash transfer up to ₹5 Lakh via mobile.', ['Salaried employee', 'PAN + Aadhaar', 'Age 21+ Years'], 26),
  mk('pl-hero-instant', 'personal_loan', 'Hero Instant', 'Hero FinCorp', 'From 18% p.a.', 'Upto ₹5L', 'Trusted Hero FinCorp instant digital personal loan up to ₹5 Lakh.', ['Age 21–58 Years', 'PAN + Aadhaar', 'Income proof'], 27),
  mk('pl-bharatpe', 'personal_loan', 'BharatPe', 'BharatPe', 'From 20% p.a.', 'Upto ₹5L', 'Quick personal loan access up to ₹5 Lakh with simple digital steps.', ['Age 21+ Years', 'PAN + Aadhaar', 'Active bank account'], 28),
  mk('pl-tez-credit', 'personal_loan', 'Tez Credit', 'Tez Credit', 'From 24% p.a.', 'Upto ₹2.5L', 'Short-term fast approval personal loan up to ₹2.5 Lakh.', ['Age 21+ Years', 'PAN + Aadhaar', 'Bank proof'], 29),
  mk('pl-myflot', 'personal_loan', 'MyFlot', 'MyFlot', 'From 24% p.a.', 'Upto ₹1L', 'Emergency micro personal loan up to ₹1 Lakh with quick KYC.', ['Age 21+ Years', 'PAN + Aadhaar', 'Bank statement'], 30),
  mk('pl-lendingplate', 'personal_loan', 'Lendingplate', 'Lendingplate', 'From 24% p.a.', 'Upto ₹2.5L', 'Same-day digital personal loan up to ₹2.5 Lakh for urgent needs.', ['Age 21+ Years', 'PAN + Aadhaar', 'Monthly income'], 31),
  mk('pl-mpokket', 'personal_loan', 'mPokket', 'mPokket', 'From 24% p.a.', 'Upto ₹35,000', 'Small-ticket instant loans for students & young earners up to ₹35,000.', ['Age 18+ Years', 'Aadhaar + PAN / College ID', 'Bank account'], 32),
  mk('pl-fatakpay', 'personal_loan', 'FatakPay', 'FatakPay', 'Up to 36%', 'Upto ₹5L', 'Fast personal loan & salary advance solution up to ₹5 Lakh.', ['Age 21+ Years', 'PAN + Aadhaar', 'Income proof'], 33),
  mk('pl-ram-fincorp', 'personal_loan', 'Ram Fincorp', 'Ram Fincorp', 'From 36% p.a.', 'Upto ₹2L', 'Quick urgent cash loan up to ₹2 Lakh with minimal paperwork.', ['Age 21+ Years', 'PAN + Aadhaar', 'Salary / bank proof'], 34),
  mk('pl-brightloans', 'personal_loan', 'Brightloans', 'Brightloans', 'From 36% p.a.', 'Upto ₹1L', 'Instant personal loan up to ₹1 Lakh directly to your bank account.', ['Age 21+ Years', 'PAN + Aadhaar', 'Bank statement'], 35),
  mk('pl-paisa-boxx', 'personal_loan', 'Paisa Boxx', 'Paisa Boxx', 'From 36%', 'Upto ₹35,000', 'Quick small-ticket urgent loan up to ₹35,000 with easy online form.', ['Age 21+ Years', 'PAN + Aadhaar', 'Active mobile'], 36),
  mk('pl-credme', 'personal_loan', 'CredMe', 'CredMe', 'From 1% p.m.', 'Upto ₹1.5L', 'Instant digital loan up to ₹1.5 Lakh starting from 1% per month.', ['Age 21+ Years', 'PAN + Aadhaar', 'Bank proof'], 37),
  mk('pl-truebalance', 'personal_loan', 'Truebalance', 'TrueBalance', 'From 2.4% p.m.', 'Upto ₹2L', 'RBI-NBFC partnered fast cash loan up to ₹2 Lakh with simple KYC.', ['Age 21+ Years', 'PAN + Aadhaar', 'Active bank account'], 38),

  // --- SAVINGS ACCOUNTS (8) ---
  mk('sa-kotak-811-classic', 'savings', 'Kotak 811 Classic Account (Zero Balance)', 'Kotak Mahindra Bank', 'Zero Balance', 'Video KYC Open', 'Instant zero-balance digital savings account with virtual debit card & UPI.', ['Aadhaar (mobile linked)', 'Original PAN Card', 'Age 18+ Years'], 39),
  mk('sa-kotak-811-super', 'savings', 'Kotak 811 Super Account', 'Kotak Mahindra Bank', 'Super Perks', 'Debit Cashback', 'Upgraded Kotak 811 account with debit card cashback & priority features.', ['Aadhaar + PAN Card', 'Video KYC', 'Age 18+ Years'], 40),
  mk('sa-kotak-811-classic-5k', 'savings', 'Kotak 811 Classic Account (5K)', 'Kotak Mahindra Bank', '5K Variant', 'Fast Activation', 'Kotak 811 Classic savings variant with instant digital banking setup.', ['Aadhaar + PAN Card', 'Initial ₹5,000 deposit', 'Age 18+ Years'], 41),
  mk('sa-airtel-payments', 'savings', 'Airtel Payments Bank', 'Airtel Payments Bank', 'Zero Paperwork', 'Instant UPI', 'Easy digital bank account with safe payments, recharge cashback & sweeps.', ['Aadhaar + PAN Card', 'Active mobile number', 'Age 18+ Years'], 42),
  mk('sa-jio-payments', 'savings', 'Jio Payments Bank', 'Jio Payments Bank', 'Zero Balance', 'Fast Setup', 'Simple zero-balance savings account managed easily via JioFinance.', ['Aadhaar + PAN Card', 'Active mobile number', 'Age 18+ Years'], 43),
  mk('sa-axis-saving', 'savings', 'Axis Saving Account', 'Axis Bank', 'Trusted Bank', 'Full Banking', 'Full-service Axis Bank digital savings account with wide ATM & branch access.', ['Aadhaar + PAN Card', 'Video KYC', 'Age 18+ Years'], 44),
  mk('sa-dbs-savings', 'savings', 'DBS Savings Account', 'DBS Bank', 'High Interest', 'Digital Banking', 'Smart digital banking account with strong safety & international network.', ['Aadhaar + PAN Card', 'Video KYC', 'Age 18+ Years'], 45),
  mk('sa-equitas-selfe', 'savings', 'Equitas Selfe Savings Account', 'Equitas SFB', 'Up to 7%*', 'Online Selfe A/c', 'High-interest digital savings account opened from your phone in minutes.', ['Aadhaar + PAN Card', 'Video KYC', 'Age 18+ Years'], 46),

  // --- DEMAT ACCOUNTS (8) ---
  mk('dm-angelone', 'demat', 'AngelOne Demat Account', 'AngelOne', '₹0 Opening', 'Top Broker App', 'Start stock market, SIP & mutual fund investing with trusted AngelOne.', ['Aadhaar + PAN Card', 'Bank proof', 'Active mobile & email'], 47),
  mk('dm-upstox', 'demat', 'Upstox Demat Account', 'Upstox', '₹0 Opening', 'Fast Paperless', 'Modern trading & investing platform for stocks, ETFs, IPOs & mutual funds.', ['Aadhaar + PAN Card', 'Bank proof', 'e-Sign OTP'], 48),
  mk('dm-paytm-money', 'demat', 'Paytm Money Demat Account', 'Paytm Money', 'Easy SIP', 'Direct Mutual Funds', 'Simple investing in direct mutual funds, stocks, NPS & F&O.', ['Aadhaar + PAN Card', 'Bank account', 'Age 18+ Years'], 49),
  mk('dm-hdfc-sky', 'demat', 'HDFC Sky Demat Account', 'HDFC Securities', 'HDFC Trust', 'Flat Fee Trading', 'All-in-one discount broking app backed by trusted HDFC Securities.', ['Aadhaar + PAN Card', 'Bank account', 'Video KYC'], 50),
  mk('dm-kotak-securities', 'demat', 'Kotak Securities Demat Account', 'Kotak Securities', 'Trusted Brand', 'Zero Brokerage Plans', 'Secure Kotak demat & trading account for long-term wealth & active trades.', ['Aadhaar + PAN Card', 'Bank proof', 'Age 18+ Years'], 51),
  mk('dm-bajaj-securities', 'demat', 'Bajaj Securities Demat Account', 'Bajaj Broking', 'Low Charges', 'Fast Onboarding', 'Trade stocks, IPOs & ETFs with reliable Bajaj Broking support.', ['Aadhaar + PAN Card', 'Bank proof', 'e-Sign OTP'], 52),
  mk('dm-stocko-incred', 'demat', 'STOCKO by InCred Money', 'InCred Money', 'Low Brokerage', 'Pro Trading', 'High-speed trading & investment account backed by InCred Money.', ['Aadhaar + PAN Card', 'Bank proof', 'Age 18+ Years'], 53),
  mk('dm-lemonn', 'demat', 'Lemonn Demat Account', 'Lemonn', 'Beginner Friendly', 'Quick e-Sign', 'Clean, easy-to-use stock & mutual fund investing app for new investors.', ['Aadhaar + PAN Card', 'Bank account', 'Age 18+ Years'], 54),

  // --- BUSINESS LOANS (2) ---
  mk('bl-clickpe-muthoot', 'business_loan', 'ClickPe Business Loan Muthoot', 'Muthoot / ClickPe', 'From 18%', 'Upto ₹3L', 'Quick working capital loan for shops & small businesses up to ₹3 Lakh.', ['1+ yr business', 'PAN + Aadhaar', 'Bank statement'], 55),
  mk('bl-instavyapaar', 'business_loan', 'InstaVyapaar Business Loan', 'InstaVyapaar', 'From 18%', 'Upto ₹2.5L', 'Fast unsecured vyapaar loan up to ₹2.5 Lakh for daily business growth.', ['Active shop/business', 'PAN + Aadhaar', '6-mo bank statement'], 56),

  // --- CREDIT LINES (4) ---
  mk('cl-hdfc-smart-emi', 'credit_line', 'HDFC Smart EMI', 'HDFC Bank', 'From 12%', 'Upto ₹10L', 'Convert big purchases into affordable fixed monthly EMIs up to ₹10 Lakh.', ['HDFC eligibility', 'PAN + Aadhaar', 'Income profile'], 57),
  mk('cl-bharatpe-upi', 'credit_line', 'BharatPe Credit Line on UPI', 'BharatPe', 'From 2.5% p.m.', 'Upto ₹1L', 'Pre-approved instant credit line usable right on your UPI scans.', ['Active UPI usage', 'PAN + Aadhaar', 'Age 21+ Years'], 58),
  mk('cl-volt-money-mf', 'credit_line', 'Volt Money Loan on Mutual Fund', 'Volt Money', 'From 10.5%', 'Upto ₹5Cr', 'Unlock low-interest cash instantly against your mutual funds without selling.', ['Active Mutual Fund portfolio', 'PAN + Aadhaar', 'Digital lien'], 59),
  mk('cl-fatakpay', 'credit_line', 'FatakPay Credit Line', 'FatakPay', '36% p.a.', 'Upto ₹20,000', 'Revolving instant credit line up to ₹20,000 for daily emergencies.', ['Age 21+ Years', 'PAN + Aadhaar', 'Active mobile'], 60),

  // --- INVESTMENTS (8) ---
  mk('inv-bharatpe-fd', 'investment', 'BharatPe Fixed Deposit', 'BharatPe', 'High-Return FD', 'Online FD', 'Earn high fixed-deposit returns online safely with RBI-insured banks.', ['Aadhaar + PAN Card', 'Bank account', 'No branch visit'], 61),
  mk('inv-bharatpe-gold', 'investment', 'BharatPe Digital Gold', 'BharatPe', '24K Pure Gold', 'Start Small', 'Buy, hold & sell 24K pure digital gold anytime from your phone.', ['Active mobile', 'PAN (for larger buys)', 'UPI payment'], 62),
  mk('inv-equitas-fd', 'investment', 'Equitas FD', 'Equitas SFB', 'High Interest FD', 'No Bank A/c Needed', 'Open a high-interest Equitas fixed deposit without opening a savings account.', ['Aadhaar + PAN Card', 'Any bank UPI', 'Age 18+ Years'], 63),
  mk('inv-axis-mf', 'investment', 'Axis Mutual Funds (SIP)', 'Axis Mutual Fund', 'SIP Available', 'Wealth Builder', 'Start disciplined monthly SIP or lump-sum investments in top Axis schemes.', ['KYC (PAN + Aadhaar)', 'Bank mandate', 'Age 18+ Years'], 64),
  mk('inv-axis-micro', 'investment', 'Axis Micro Investment', 'Axis Mutual Fund', 'Small Ticket SIP', 'Easy Start', 'Begin your mutual fund journey with small affordable SIP amounts.', ['PAN + Aadhaar', 'Active UPI / bank', 'Age 18+ Years'], 65),
  mk('inv-uti-mf', 'investment', 'UTI Mutual Fund', 'UTI Mutual Fund', 'Trusted AMC', 'Long-Term SIP', 'Invest in India’s iconic mutual fund house across equity, hybrid & debt.', ['PAN + Aadhaar', 'Bank account', 'KYC verified'], 66),
  mk('inv-jiraaf-bonds', 'investment', 'Jiraaf: Bond Investment', 'Jiraaf', 'Fixed Income', 'Corporate Bonds', 'Access curated high-yield corporate bonds & fixed-income opportunities.', ['PAN + Aadhaar', 'Demat account', 'Bank account'], 67),
  mk('inv-sbm-novio-fd-card', 'investment', 'SBM Novio FD Card', 'SBM Bank', 'FD + Credit', 'Growth Card', 'Earn FD interest while enjoying a zero-fee credit card to build CIBIL.', ['Aadhaar + PAN Card', 'Min FD deposit', 'Age 18+ Years'], 68),

  // --- CORE INSURANCE & BIHAR RTPS / CSC SERVICES (3) ---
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
    sortOrder: 69,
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
    sortOrder: 70,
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
    sortOrder: 71,
  },
];
