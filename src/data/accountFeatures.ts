// Descriptive account features only. GroMo's listings are not issuer eligibility rules.
type AccountFeature = { en: string; hi: string; listing: string };
export const accountFeatures: Partial<Record<string, AccountFeature>> = {
  'sa-kotak-811-classic': {
    en: 'Visa Platinum debit card. The listed offer mentions a one-time ₹2,000 deposit, distinct from a minimum balance.',
    hi: 'वीज़ा प्लेटिनम डेबिट कार्ड। ऑफर में एक बार ₹2,000 जमा करने का उल्लेख है। यह न्यूनतम बैलेंस से अलग है।',
    listing: 'kotak-811-classic-account',
  },
  'sa-kotak-811-super': {
    en: 'Zero-balance account with a virtual debit card and online support.',
    hi: 'ज़ीरो बैलेंस खाता, वर्चुअल डेबिट कार्ड और ऑनलाइन सहायता।',
    listing: 'kotak-811-super-account',
  },
  'sa-kotak-811-classic-5k': {
    en: 'Virtual debit card and digital banking. The listing describes no account maintenance fee.',
    hi: 'वर्चुअल डेबिट कार्ड और डिजिटल बैंकिंग। लिस्टिंग के अनुसार खाता रखरखाव शुल्क नहीं है।',
    listing: 'kotak-811-classic-account-5k',
  },
  'sa-airtel-payments': {
    en: 'Cashless payments and round-the-clock payment service.',
    hi: 'कैशलेस भुगतान और चौबीसों घंटे भुगतान सेवा।',
    listing: 'airtel-payments-bank',
  },
  'sa-jio-payments': {
    en: 'Zero-balance digital savings account with a debit card for ATMs and retail payments.',
    hi: 'ज़ीरो बैलेंस डिजिटल बचत खाता और एटीएम व दुकानों पर इस्तेमाल के लिए डेबिट कार्ड।',
    listing: 'jio-payments-bank',
  },
  'sa-axis-saving': {
    en: 'Virtual debit card and online banking services.',
    hi: 'वर्चुअल डेबिट कार्ड और ऑनलाइन बैंकिंग सेवाएँ।',
    listing: 'axis-saving-account',
  },
  'sa-dbs-savings': {
    en: 'Debit card, passbook and withdrawals across banking channels.',
    hi: 'डेबिट कार्ड, पासबुक और अलग-अलग बैंकिंग माध्यमों से निकासी।',
    listing: 'dbs-savings-account',
  },
  'sa-equitas-selfe': {
    en: 'Virtual or physical debit card and round-the-clock online transfers.',
    hi: 'वर्चुअल या फिज़िकल डेबिट कार्ड और चौबीसों घंटे ऑनलाइन ट्रांसफ़र।',
    listing: 'equitas-selfe-savings-account',
  },
};
