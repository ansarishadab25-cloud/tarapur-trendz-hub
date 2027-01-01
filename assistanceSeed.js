// Seed data for Jan Samasya Samadhan evam Field Sahayata Seva
// (Local Public Assistance, Documentation & Field Support — Tarapur, Munger, Bihar)

export const ASSISTANCE_DISCLAIMER_HI =
  'यह एक निजी जन सहायता एवं दस्तावेज सेवा है। इसका किसी सरकारी विभाग से आधिकारिक संबंध नहीं है। शुल्क केवल निजी सहायता, दस्तावेज तैयारी, यात्रा एवं फॉलोअप सेवाओं के लिए लिया जाता है। सरकारी निर्णय एवं स्वीकृति संबंधित विभाग के अधिकार क्षेत्र में हैं।';

export const ASSISTANCE_DISCLAIMER_EN =
  'This is an independent private public assistance and documentation service. It has no official affiliation with any government department. Fees are charged solely for private assistance, document preparation, travel, and follow-up support. Government decisions and approvals rest solely with the concerned departments.';

export const ASSISTANCE_STATUSES = [
  { id: 'request_received', labelHi: 'अनुरोध प्राप्त हुआ', labelEn: 'Request Received', step: 1, tone: 'blue' },
  { id: 'document_check', labelHi: 'दस्तावेज जांच जारी', labelEn: 'Document Check in Progress', step: 2, tone: 'blue' },
  { id: 'additional_docs_required', labelHi: 'अतिरिक्त दस्तावेज आवश्यक', labelEn: 'Additional Documents Required', step: 3, tone: 'amber' },
  { id: 'fee_approval_pending', labelHi: 'शुल्क स्वीकृति लंबित', labelEn: 'Fee Approval Pending', step: 4, tone: 'amber' },
  { id: 'agent_assigned', labelHi: 'प्रतिनिधि नियुक्त', labelEn: 'Representative Assigned', step: 5, tone: 'blue' },
  { id: 'field_visit_scheduled', labelHi: 'फील्ड विजिट निर्धारित', labelEn: 'Field Visit Scheduled', step: 6, tone: 'blue' },
  { id: 'submitted_to_office', labelHi: 'कार्यालय में आवेदन जमा', labelEn: 'Application Submitted to Office', step: 7, tone: 'blue' },
  { id: 'awaiting_department', labelHi: 'विभागीय जवाब की प्रतीक्षा', labelEn: 'Awaiting Department Response', step: 8, tone: 'amber' },
  { id: 'followup_in_progress', labelHi: 'फॉलोअप जारी', labelEn: 'Follow-up in Progress', step: 9, tone: 'blue' },
  { id: 'completed', labelHi: 'सेवा पूर्ण', labelEn: 'Service Completed', step: 10, tone: 'green' },
  { id: 'unresolved', labelHi: 'समस्या अनसुलझी', labelEn: 'Issue Unresolved', step: 11, tone: 'red' },
  { id: 'closed', labelHi: 'अनुरोध बंद', labelEn: 'Request Closed', step: 12, tone: 'slate' },
];

export const ASSISTANCE_SERVICE_AREAS = [
  { id: 'tarapur', nameHi: 'तारापुर', nameEn: 'Tarapur', type: 'Block & Town' },
  { id: 'asarganj', nameHi: 'असरगंज', nameEn: 'Asarganj', type: 'Block' },
  { id: 'sangrampur', nameHi: 'संग्रामपुर', nameEn: 'Sangrampur', type: 'Block' },
  { id: 'tarapur_np', nameHi: 'तारापुर नगर पंचायत', nameEn: 'Tarapur Nagar Panchayat', type: 'Nagar Panchayat' },
  { id: 'nearby_villages', nameHi: 'आसपास के गांव एवं पंचायतें (मुंगेर जिला)', nameEn: 'Nearby Villages & Panchayats (Munger District)', type: 'Surrounding Area' },
];

export const ASSISTANCE_CATEGORIES = [
  {
    id: 'anchal_co',
    titleHi: 'अंचल कार्यालय (CO) सेवाएं',
    titleEn: 'Anchal Office (CO) Services',
    officeCode: 'CO',
    descHi: 'दाखिल-खारिज, जमाबंदी, परिमार्जन, जमीन मापी, रसीद, LPC एवं राजस्व फॉलोअप सहायता।',
    descEn: 'Mutation follow-up, jamabandi correction, parimarjan, land measurement, receipts, LPC & revenue support.',
  },
  {
    id: 'block_bdo',
    titleHi: 'प्रखंड कार्यालय (BDO) सेवाएं',
    titleEn: 'Block Office (BDO) Services',
    officeCode: 'BDO',
    descHi: 'पेंशन, आवास योजना, पारिवारिक लाभ योजना एवं पंचायत स्तरीय जनसमस्या फॉलोअप।',
    descEn: 'Pension, housing scheme, family benefit scheme & panchayat-level grievance follow-up.',
  },
  {
    id: 'subdivision_sdo',
    titleHi: 'अनुमंडल कार्यालय (SDO) सेवाएं',
    titleEn: 'Sub-Division Office (SDO) Services',
    officeCode: 'SDO',
    descHi: 'राशन कार्ड शिकायत, लोक शिकायत निवारण, RTI आवेदन एवं अनुमंडल स्तरीय पत्राचार।',
    descEn: 'Ration card issues, public grievance redressal, RTI drafting & sub-divisional correspondence.',
  },
  {
    id: 'nagar_panchayat',
    titleHi: 'नगर पंचायत सेवाएं',
    titleEn: 'Nagar Panchayat Services',
    officeCode: 'NP',
    descHi: 'होल्डिंग टैक्स, जन्म/मृत्यु रिकॉर्ड सुधार, ट्रेड लाइसेंस, नक्शा एवं नागरिक शिकायत सहायता।',
    descEn: 'Holding tax, birth/death record correction, trade license, building plan & civic complaints.',
  },
  {
    id: 'property_field',
    titleHi: 'प्रॉपर्टी एवं फील्ड सेवाएं',
    titleEn: 'Property & Field Services',
    officeCode: 'FIELD',
    descHi: 'संपत्ति निरीक्षण, फोटो/वीडियो रिपोर्ट, खरीद-बिक्री/किराया मध्यस्थता एवं प्रॉपर्टी केयर।',
    descEn: 'Site visits, photo/video inspection reports, buy/rent mediation & NRI/outstation property care.',
  },
  {
    id: 'business_support',
    titleHi: 'बिजनेस सपोर्ट सेवाएं',
    titleEn: 'Business Support Services',
    officeCode: 'BIZ',
    descHi: 'स्थानीय दुकानों, निजी स्कूलों, अस्पतालों व क्लीनिकों हेतु दस्तावेज और लाइसेंस सहायता।',
    descEn: 'Administrative, licensing & documentation support for shops, schools, hospitals & clinics.',
  },
  {
    id: 'home_personal',
    titleHi: 'होम एवं पर्सनल सहायता',
    titleEn: 'Home & Personal Assistance',
    officeCode: 'HOME',
    descHi: 'बुजुर्गों और बाहर रहने वाले परिवारों के लिए घर से दस्तावेज पिकअप, डिलीवरी व फील्ड प्रतिनिधि।',
    descEn: 'Home document collection, delivery & authorized local representative support for seniors and outstation families.',
  },
];

export const DEFAULT_PRICING_PLANS = [
  {
    id: 'doc_review',
    titleHi: 'समस्या एवं दस्तावेज समीक्षा',
    titleEn: 'Issue & Document Review',
    minFee: 100,
    maxFee: 200,
    unitHi: 'प्रति मामला',
    unitEn: 'Per case',
    isCustomQuote: false,
    govtFeeNoteHi: 'सरकारी शुल्क लागू नहीं (निजी समीक्षा सेवा)',
    govtFeeNoteEn: 'No govt fee (private review service)',
    sortOrder: 1,
    isActive: true,
  },
  {
    id: 'drafting',
    titleHi: 'आवेदन एवं शिकायत लेखन',
    titleEn: 'Application & Complaint Drafting',
    minFee: 200,
    maxFee: 300,
    unitHi: 'प्रति आवेदन',
    unitEn: 'Per application',
    isCustomQuote: false,
    govtFeeNoteHi: 'सरकारी पोर्टल/स्टाम्प शुल्क (यदि लागू हो) अलग से देय',
    govtFeeNoteEn: 'Applicable official portal/stamp fees billed separately',
    sortOrder: 2,
    isActive: true,
  },
  {
    id: 'office_visit',
    titleHi: 'कार्यालय फील्ड विजिट',
    titleEn: 'Office Field Visit',
    minFee: 200,
    maxFee: 400,
    unitHi: 'प्रति विजिट',
    unitEn: 'Per visit',
    isCustomQuote: false,
    govtFeeNoteHi: 'स्वयं सरकारी कार्यालय जाकर निःशुल्क आवेदन का विकल्प उपलब्ध है',
    govtFeeNoteEn: 'You may also visit the government office directly free of charge',
    sortOrder: 3,
    isActive: true,
  },
  {
    id: 'doc_collection',
    titleHi: 'दस्तावेज एकत्र करना',
    titleEn: 'Document Collection & Retrieval',
    minFee: 300,
    maxFee: 700,
    unitHi: 'प्रति केस',
    unitEn: 'Per case',
    isCustomQuote: false,
    govtFeeNoteHi: 'नकल/सर्टिफाइड कॉपी की आधिकारिक रसीद शुल्क अलग से देय',
    govtFeeNoteEn: 'Official certified-copy/receipt fees charged separately at actuals',
    sortOrder: 4,
    isActive: true,
  },
  {
    id: 'multi_followup',
    titleHi: 'Multiple Visit Follow-up',
    titleEn: 'Multiple Visit Follow-up',
    minFee: 500,
    maxFee: 1000,
    unitHi: 'पैकेज',
    unitEn: 'Package',
    isCustomQuote: false,
    govtFeeNoteHi: 'सरकारी निर्णय/अप्रूवल विभाग के अधीन; कोई गारंटी नहीं',
    govtFeeNoteEn: 'Approval rests solely with the govt department; no guarantees',
    sortOrder: 5,
    isActive: true,
  },
  {
    id: 'property_care',
    titleHi: 'प्रॉपर्टी केयर सर्विस',
    titleEn: 'Property Care Service',
    minFee: 1000,
    maxFee: 3000,
    unitHi: 'प्रति माह',
    unitEn: 'Per month',
    isCustomQuote: false,
    govtFeeNoteHi: 'होल्डिंग टैक्स / जमीन रसीद का सरकारी शुल्क वास्तविक रसीद पर अलग से',
    govtFeeNoteEn: 'Holding tax / land revenue receipts billed separately at actuals',
    sortOrder: 6,
    isActive: true,
  },
  {
    id: 'business_support_pkg',
    titleHi: 'बिजनेस सपोर्ट पैकेज',
    titleEn: 'Business Support Package',
    minFee: 0,
    maxFee: 0,
    unitHi: 'कस्टम कोटेशन',
    unitEn: 'Custom quotation',
    isCustomQuote: true,
    govtFeeNoteHi: 'सरकारी लाइसेंस/पंजीकरण शुल्क वास्तविक रसीद के अनुसार अलग',
    govtFeeNoteEn: 'Official license/registration fees payable separately at actuals',
    sortOrder: 7,
    isActive: true,
  },
  {
    id: 'property_brokerage',
    titleHi: 'प्रॉपर्टी ब्रोकरेज / मध्यस्थता',
    titleEn: 'Property Brokerage / Mediation',
    minFee: 0,
    maxFee: 0,
    unitHi: 'आपसी सहमति से शुल्क',
    unitEn: 'Mutually agreed charges',
    isCustomQuote: true,
    govtFeeNoteHi: 'रजिस्ट्री व स्टाम्प ड्यूटी शुल्क सरकार को सीधे देय',
    govtFeeNoteEn: 'Registry & stamp duty payable directly to the government',
    sortOrder: 8,
    isActive: true,
  },
];

const mkService = (id, category, titleHi, titleEn, pricingPlanId, govtFeeHi, govtFeeEn, sortOrder, docsHi = [], docsEn = []) => ({
  id,
  category,
  titleHi,
  titleEn,
  pricingPlanId,
  privateFeeLabelHi: pricingPlanId === 'property_brokerage' ? 'आपसी सहमति से' : pricingPlanId === 'business_support_pkg' ? 'कस्टम कोटेशन' : '',
  privateFeeLabelEn: pricingPlanId === 'property_brokerage' ? 'Mutually agreed' : pricingPlanId === 'business_support_pkg' ? 'Custom quotation' : '',
  govtFeeNoteHi: govtFeeHi,
  govtFeeNoteEn: govtFeeEn,
  docsHi,
  docsEn,
  isActive: true,
  sortOrder,
});

export const DEFAULT_ASSISTANCE_SERVICES = [
  // 1. ANCHAL OFFICE (CO) — 11 services
  mkService('co-1', 'anchal_co', 'लंबित दाखिल-खारिज फॉलोअप', 'Pending Mutation (Dakhil-Kharij) Follow-up', 'multi_followup', 'सरकारी पोर्टल पर दाखिल-खारिज आवेदन निःशुल्क/नियमानुसार', 'Mutation filing as per Bihar Bhumi official rules', 1, ['आवेदन/केस नंबर', 'केवाला/डीड प्रति', 'लगान रसीद'], ['Case/Application number', 'Sale deed copy', 'Land receipt']),
  mkService('co-2', 'anchal_co', 'जमाबंदी सुधार सहायता', 'Jamabandi Correction Assistance', 'drafting', 'सरकारी शुल्क लागू नहीं / ऑनलाइन पोर्टल निःशुल्क', 'No official fee / free online portal option available', 2, ['वर्तमान जमाबंदी प्रति', 'सुधार साक्ष्य'], ['Current jamabandi copy', 'Correction proof']),
  mkService('co-3', 'anchal_co', 'परिमार्जन सहायता', 'Parimarjan Plus Assistance', 'drafting', 'परिमार्जन पोर्टल पर स्वयं आवेदन निःशुल्क', 'Self-filing on Parimarjan portal is free', 3, ['पुराना खतियान/रसीद', 'मालिकाना दस्तावेज'], ['Old khatian/receipt', 'Ownership documents']),
  mkService('co-4', 'anchal_co', 'जमीन मापी आवेदन एवं फॉलोअप', 'Land Measurement (Mapi) Application & Follow-up', 'office_visit', 'अमीन मापी की आधिकारिक सरकारी चालान राशि अलग', 'Official Amin measurement challan paid separately', 4, ['खेसरा/खाता विवरण', 'लगान रसीद', 'आवेदन प्रति'], ['Khesra/khata details', 'Land receipt', 'Application copy']),
  mkService('co-5', 'anchal_co', 'पुराने जमीन रिकॉर्ड जुटाना', 'Old Land Record Retrieval', 'doc_collection', 'नकलखाना/सर्टिफाइड कॉपी शुल्क वास्तविक रसीद पर अलग', 'Official certified copy fee paid separately', 5, ['मौजा/थाना/खाता नंबर', 'अनुमानित वर्ष'], ['Mauza/Thana/Khata number', 'Approximate year']),
  mkService('co-6', 'anchal_co', 'जमीन की रसीद संबंधित समस्या', 'Land Revenue Receipt Issue', 'doc_review', 'बकाया लगान राशि आधिकारिक पोर्टल पर सीधे देय', 'Due land revenue tax paid directly on portal', 6, ['पिछली लगान रसीद', 'जमाबंदी संख्या'], ['Previous receipt', 'Jamabandi number']),
  mkService('co-7', 'anchal_co', 'LPC संबंधित सहायता', 'Land Possession Certificate (LPC) Support', 'office_visit', 'ऑनलाइन LPC सरकारी शुल्क नियमानुसार', 'Official LPC fee as per Bihar Bhumi rules', 7, ['अद्यतन लगान रसीद', 'जमीन का कागज'], ['Updated land receipt', 'Ownership record']),
  mkService('co-8', 'anchal_co', 'जमीन विवाद में शिकायत एवं दस्तावेज सहायता', 'Land Dispute Complaint & Document Support', 'drafting', 'जनता दरबार / CO शिकायत निःशुल्क', 'Official complaint filing is free', 8, ['दस्तावेज प्रतियां', 'विवाद का संक्षिप्त विवरण'], ['Document copies', 'Brief summary of dispute']),
  mkService('co-9', 'anchal_co', 'अतिक्रमण शिकायत सहायता', 'Encroachment Complaint Assistance', 'drafting', 'अंचल कार्यालय में शिकायत निःशुल्क', 'Complaint submission at CO office is free', 9, ['स्थल विवरण / नक्शा', 'शिकायत विवरण'], ['Site details/map', 'Complaint summary']),
  mkService('co-10', 'anchal_co', 'जमीन की भौतिक स्थिति की जानकारी', 'Physical Land Status Check', 'office_visit', 'निजी फील्ड निरीक्षण सेवा (सरकारी शुल्क नहीं)', 'Private field verification service (no govt fee)', 10, ['खेसरा नंबर / लोकेशन', 'ग्राहक प्राधिकरण'], ['Khesra number/location', 'Customer authorization']),
  mkService('co-11', 'anchal_co', 'राजस्व संबंधित लंबित आवेदन', 'Pending Revenue Applications', 'multi_followup', 'विभागीय निर्णय सरकारी नियमों के अधीन', 'Departmental decision governed by official rules', 11, ['लंबित आवेदन संख्या', 'रसीद प्रति'], ['Pending application ID', 'Acknowledgement copy']),

  // 2. BLOCK OFFICE (BDO) — 10 services
  mkService('bdo-1', 'block_bdo', 'बंद पेंशन संबंधित सहायता', 'Stopped Pension Issue Support', 'office_visit', 'सामाजिक सुरक्षा पेंशन शिकायत निःशुल्क', 'Social security pension grievance is free', 12, ['पेंशनधारक विवरण', 'पासबुक प्रति (मास्क्ड/आवश्यक)'], ['Pensioner details', 'Passbook copy (necessary info only)']),
  mkService('bdo-2', 'block_bdo', 'वृद्धा पेंशन', 'Old Age Pension Assistance', 'drafting', 'सरकारी पोर्टल/ब्लॉक में आवेदन निःशुल्क', 'Official application is free at block/portal', 13, ['आयु प्रमाण', 'बैंक खाता विवरण'], ['Age proof', 'Bank account details']),
  mkService('bdo-3', 'block_bdo', 'विधवा पेंशन', 'Widow Pension Assistance', 'drafting', 'सरकारी योजना आवेदन निःशुल्क', 'Official scheme application is free', 14, ['मृत्यु प्रमाण पत्र प्रति', 'बैंक पासबुक'], ['Death certificate copy', 'Bank passbook']),
  mkService('bdo-4', 'block_bdo', 'दिव्यांग पेंशन', 'Disability Pension Assistance', 'drafting', 'सरकारी योजना आवेदन निःशुल्क', 'Official scheme application is free', 15, ['दिव्यांगता प्रमाण पत्र', 'बैंक खाता'], ['Disability certificate', 'Bank account']),
  mkService('bdo-5', 'block_bdo', 'प्रधानमंत्री आवास योजना संबंधित शिकायत', 'PM Awas Yojana Complaint Support', 'drafting', 'आवास शिकायत पोर्टल निःशुल्क', 'Awas grievance portal is free', 16, ['पंजीकरण संख्या', 'शिकायत विवरण'], ['Registration number', 'Complaint summary']),
  mkService('bdo-6', 'block_bdo', 'आवास योजना की लंबित किस्त', 'Awas Yojana Pending Installment Follow-up', 'multi_followup', 'सरकारी किस्त सीधे DBT से; कोई गारंटी नहीं', 'Installment released by dept via DBT; no guarantee', 17, ['आवास आईडी', 'निर्माणाधीन फोटो (यदि हो)'], ['Awas ID', 'Construction photo if available']),
  mkService('bdo-7', 'block_bdo', 'पारिवारिक लाभ योजना', 'Family Benefit Scheme Assistance', 'office_visit', 'सरकारी आवेदन निःशुल्क', 'Official application is free', 18, ['मृत्यु प्रमाण पत्र', 'आश्रित प्रमाण'], ['Death certificate', 'Dependent proof']),
  mkService('bdo-8', 'block_bdo', 'सरकारी योजनाओं से संबंधित शिकायत', 'Government Scheme Grievance Support', 'drafting', 'शिकायत दर्ज कराना निःशुल्क', 'Filing grievance with govt is free', 19, ['योजना का नाम', 'आवेदन संख्या'], ['Scheme name', 'Application number']),
  mkService('bdo-9', 'block_bdo', 'पंचायत स्तर की जनसमस्याएं', 'Panchayat-Level Public Grievances', 'office_visit', 'शिकायत/ज्ञापन निःशुल्क', 'Official petition submission is free', 20, ['वार्ड/पंचायत नाम', 'समस्या विवरण'], ['Ward/Panchayat name', 'Issue summary']),
  mkService('bdo-10', 'block_bdo', 'लंबित आवेदन फॉलोअप', 'Pending Block Application Follow-up', 'multi_followup', 'विभागीय निष्पादन समय विभाग के अधीन', 'Resolution timeline depends on department', 21, ['आवेदन रसीद', 'प्रखंड विवरण'], ['Application receipt', 'Block details']),

  // 3. SUB-DIVISION OFFICE (SDO) — 9 services
  mkService('sdo-1', 'subdivision_sdo', 'राशन कार्ड संबंधित समस्या', 'Ration Card Issue Support', 'drafting', 'EPDS पोर्टल पर आवेदन/शिकायत निःशुल्क', 'Official EPDS filing is free', 22, ['राशन कार्ड संख्या', 'परिवार विवरण'], ['Ration card number', 'Family details']),
  mkService('sdo-2', 'subdivision_sdo', 'राशन कार्ड निरस्तीकरण शिकायत', 'Ration Card Cancellation Grievance', 'office_visit', 'SDO शिकायत निःशुल्क', 'SDO grievance submission is free', 23, ['पुराना कार्ड विवरण', 'निरस्तीकरण सूचना'], ['Previous card details', 'Cancellation notice']),
  mkService('sdo-3', 'subdivision_sdo', 'राशन डीलर संबंधित शिकायत', 'Ration Dealer Complaint Assistance', 'drafting', 'खाद्य विभाग शिकायत निःशुल्क', 'Official food dept complaint is free', 24, ['डीलर नाम/लाइसेंस', 'शिकायत विवरण'], ['Dealer name/license', 'Issue description']),
  mkService('sdo-4', 'subdivision_sdo', 'लोक शिकायत निवारण सहायता', 'Public Grievance Redressal (RTPS/BPGRA)', 'multi_followup', 'लोक शिकायत निवारण आवेदन निःशुल्क', 'Filing under Bihar PGRA is free', 25, ['पूर्व आवेदन/शिकायत प्रति'], ['Prior application/complaint copy']),
  mkService('sdo-5', 'subdivision_sdo', 'अनुमंडल स्तरीय प्रमाणपत्र सहायता', 'Sub-Division Level Certificate Support', 'office_visit', 'RTPS प्रमाणपत्र पोर्टल निःशुल्क', 'RTPS Bihar certificates are free online', 26, ['CO स्तर का प्रमाणपत्र प्रति'], ['CO-level certificate copy']),
  mkService('sdo-6', 'subdivision_sdo', 'लंबित सरकारी आवेदन', 'Pending Government Applications (SDO)', 'multi_followup', 'सरकारी स्वीकृति विभाग के अधिकार में', 'Approval rests with the department', 27, ['आवेदन/रसीद संख्या'], ['Application/receipt number']),
  mkService('sdo-7', 'subdivision_sdo', 'RTI आवेदन सहायता', 'RTI Application Drafting & Filing Support', 'drafting', '₹10 आधिकारिक RTI शुल्क अलग से देय', 'Official ₹10 RTI fee payable separately', 28, ['विभाग का नाम', 'जानकारी के बिंदु'], ['Department name', 'Points of information requested']),
  mkService('sdo-8', 'subdivision_sdo', 'प्रशासनिक शिकायत एवं पत्राचार', 'Administrative Complaint & Correspondence', 'drafting', 'डाक/रजिस्टर्ड पोस्ट खर्च वास्तविक पर अलग', 'Official postal charges billed at actuals', 29, ['संबंधित पत्राचार प्रति'], ['Relevant correspondence copies']),
  mkService('sdo-9', 'subdivision_sdo', 'संबंधित विभाग की पहचान एवं संपर्क सहायता', 'Department Routing & Contact Guidance', 'doc_review', 'निजी मार्गदर्शन सेवा', 'Private guidance service', 30, ['समस्या विवरण'], ['Issue summary']),

  // 4. NAGAR PANCHAYAT — 13 services
  mkService('np-1', 'nagar_panchayat', 'होल्डिंग टैक्स सुधार सहायता', 'Holding Tax Correction Assistance', 'office_visit', 'नगर पंचायत टैक्स राशि वास्तविक रसीद पर देय', 'Municipal tax payable directly to office', 31, ['होल्डिंग नंबर', 'पिछली टैक्स रसीद'], ['Holding number', 'Previous tax receipt']),
  mkService('np-2', 'nagar_panchayat', 'जन्म प्रमाणपत्र रिकॉर्ड सुधार', 'Birth Certificate Record Correction', 'drafting', 'सरकारी सुधार/विलंब शुल्क नियमानुसार अलग', 'Official correction/late fee billed separately', 32, ['पुरानी रसीद/रिकॉर्ड', 'सुधार साक्ष्य'], ['Old receipt/record', 'Correction proof']),
  mkService('np-3', 'nagar_panchayat', 'मृत्यु प्रमाणपत्र रिकॉर्ड सुधार', 'Death Certificate Record Correction', 'drafting', 'सरकारी शुल्क नियमानुसार अलग', 'Official fee payable separately', 33, ['अस्पताल/वार्ड रिकॉर्ड', 'आवेदन प्रति'], ['Hospital/ward record', 'Application copy']),
  mkService('np-4', 'nagar_panchayat', 'ट्रेड लाइसेंस संबंधित सहायता', 'Trade License Assistance', 'office_visit', 'नगर पंचायत लाइसेंस शुल्क अलग से देय', 'Official municipal license fee paid separately', 34, ['दुकान पता/किरायानामा', 'व्यवसाय विवरण'], ['Shop address/rent agreement', 'Business details']),
  mkService('np-5', 'nagar_panchayat', 'मकान नक्शा आवेदन फॉलोअप', 'Building Plan Application Follow-up', 'multi_followup', 'आधिकारिक नक्शा पास शुल्क अलग से देय', 'Official building permit fee paid separately', 35, ['नक्शा फाइल संख्या', 'स्वामित्व दस्तावेज'], ['Plan file number', 'Ownership documents']),
  mkService('np-6', 'nagar_panchayat', 'सड़क मरम्मत शिकायत', 'Road Repair Complaint Assistance', 'drafting', 'नगर शिकायत निःशुल्क', 'Civic complaint filing is free', 36, ['वार्ड नंबर', 'स्थान फोटो (ऐच्छिक)'], ['Ward number', 'Site photo (optional)']),
  mkService('np-7', 'nagar_panchayat', 'नाली एवं जलजमाव शिकायत', 'Drainage & Waterlogging Complaint', 'drafting', 'नगर शिकायत निःशुल्क', 'Civic complaint filing is free', 37, ['वार्ड नंबर', 'स्थल विवरण'], ['Ward number', 'Location details']),
  mkService('np-8', 'nagar_panchayat', 'स्ट्रीट लाइट शिकायत', 'Street Light Complaint Assistance', 'drafting', 'नगर शिकायत निःशुल्क', 'Civic complaint filing is free', 38, ['पोल/गली पहचान', 'वार्ड नंबर'], ['Pole/lane marker', 'Ward number']),
  mkService('np-9', 'nagar_panchayat', 'साफ-सफाई शिकायत', 'Sanitation & Garbage Complaint', 'drafting', 'नगर शिकायत निःशुल्क', 'Civic complaint filing is free', 39, ['वार्ड नंबर', 'स्थान विवरण'], ['Ward number', 'Location details']),
  mkService('np-10', 'nagar_panchayat', 'पेयजल संबंधित शिकायत', 'Drinking Water Supply Complaint', 'drafting', 'नगर शिकायत निःशुल्क', 'Civic complaint filing is free', 40, ['नल/कनेक्शन विवरण', 'वार्ड नंबर'], ['Tap/connection detail', 'Ward number']),
  mkService('np-11', 'nagar_panchayat', 'शहरी आवास योजना सहायता', 'Urban Housing Scheme (PMAY-U) Support', 'office_visit', 'सरकारी आवास आवेदन निःशुल्क', 'Official PMAY-U application is free', 41, ['आवेदन संख्या', 'भूमि/निवास दस्तावेज'], ['Application ID', 'Residence/land record']),
  mkService('np-12', 'nagar_panchayat', 'पीएम स्वनिधि योजना सहायता', 'PM SVANidhi Scheme Assistance', 'drafting', 'ऑनलाइन स्वनिधि आवेदन निःशुल्क', 'Official SVANidhi application is free', 42, ['वेंडर विवरण', 'पहचान दस्तावेज'], ['Vendor details', 'Identity proof']),
  mkService('np-13', 'nagar_panchayat', 'दुकान एवं व्यापार संबंधी प्रशासनिक सहायता', 'Shop & Commercial Admin Support', 'doc_review', 'सरकारी शुल्क लागू होने पर अलग से', 'Any official fees payable separately', 43, ['व्यवसाय विवरण'], ['Business summary']),

  // 5. PROPERTY & FIELD — 10 services
  mkService('pf-1', 'property_field', 'जमीन खरीद-बिक्री में मध्यस्थता', 'Land Buy-Sell Mediation', 'property_brokerage', 'स्टाम्प ड्यूटी/रजिस्ट्री शुल्क सरकार को सीधे देय', 'Stamp duty/registry payable directly to govt', 44, ['प्रॉपर्टी लोकेशन', 'दस्तावेज सारांश'], ['Property location', 'Document summary']),
  mkService('pf-2', 'property_field', 'मकान किराये पर दिलाना', 'House Rental Assistance', 'property_brokerage', 'किरायानामा स्टाम्प शुल्क वास्तविक पर अलग', 'Agreement stamp cost billed at actuals', 45, ['मकान विवरण/बजट'], ['Property details/budget']),
  mkService('pf-3', 'property_field', 'दुकान एवं गोदाम किराये पर दिलाना', 'Shop & Warehouse Rental Assistance', 'property_brokerage', 'स्टाम्प/एग्रीमेंट खर्च अलग', 'Stamp/agreement cost billed separately', 46, ['स्थान/साइज/बजट'], ['Location/size/budget']),
  mkService('pf-4', 'property_field', 'जमीन की फील्ड विजिट', 'Land Field Visit', 'office_visit', 'निजी यात्रा एवं विजिट सेवा', 'Private travel & site visit service', 47, ['खेसरा/लोकेशन पिन', 'स्वामी सहमति'], ['Khesra/location pin', 'Owner consent']),
  mkService('pf-5', 'property_field', 'अधिकृत संपत्ति निरीक्षण', 'Authorized Property Inspection', 'office_visit', 'निजी निरीक्षण सेवा (प्राधिकरण पत्र अनिवार्य)', 'Private inspection (authorization required)', 48, ['सहमति पत्र / प्राधिकरण'], ['Consent / authorization note']),
  mkService('pf-6', 'property_field', 'जमीन एवं मकान की देखरेख', 'Land & House Caretaking', 'property_care', 'कर/उपयोगिता बिल वास्तविक रसीद पर अलग', 'Taxes/utility bills payable separately', 49, ['संपत्ति विवरण', 'संपर्क नियम'], ['Property details', 'Contact instructions']),
  mkService('pf-7', 'property_field', 'बाहर रहने वाले परिवारों की संपत्ति प्रबंधन सेवा', 'Outstation / NRI Property Management', 'property_care', 'टैक्स/मरम्मत लागत वास्तविक रसीद पर अलग', 'Tax/repair actuals billed separately', 50, ['स्वामी प्राधिकरण पत्र'], ['Owner authorization letter']),
  mkService('pf-8', 'property_field', 'प्रॉपर्टी की फोटो एवं वीडियो रिपोर्ट', 'Property Photo & Video Report', 'doc_collection', 'निजी फील्ड रिपोर्ट सेवा', 'Private field reporting service', 51, ['स्थल लोकेशन', 'सहमति'], ['Site location', 'Consent']),
  mkService('pf-9', 'property_field', 'दस्तावेज एकत्र करने की सुविधा', 'Property Document Collection', 'doc_collection', 'आधिकारिक प्रमाणित प्रति शुल्क अलग', 'Official certified copy fee separate', 52, ['दस्तावेज सूची'], ['Document checklist']),
  mkService('pf-10', 'property_field', 'मासिक प्रॉपर्टी केयर सर्विस', 'Monthly Property Care Service', 'property_care', 'सरकारी शुल्क/बिल अलग से देय', 'Official taxes/bills separate', 53, ['मासिक चेकलिस्ट'], ['Monthly checklist']),

  // 6. BUSINESS SUPPORT — 6 services
  mkService('biz-1', 'business_support', 'स्थानीय व्यापारियों की प्रशासनिक सहायता', 'Local Trader Admin Assistance', 'business_support_pkg', 'सरकारी चालान वास्तविक पर अलग', 'Official challans separate at actuals', 54, ['फर्म का नाम/आवश्यकता'], ['Firm name/requirement']),
  mkService('biz-2', 'business_support', 'लाइसेंस दस्तावेज प्रबंधन', 'License Document Management', 'business_support_pkg', 'सरकारी लाइसेंस शुल्क अलग', 'Official license fees separate', 55, ['मौजूदा लाइसेंस प्रति'], ['Existing license copies']),
  mkService('biz-3', 'business_support', 'निजी स्कूल प्रशासनिक सहायता', 'Private School Admin Support', 'business_support_pkg', 'विभागीय शुल्क वास्तविक पर अलग', 'Departmental fees billed at actuals', 56, ['स्कूल विवरण/प्राधिकरण'], ['School details/authorization']),
  mkService('biz-4', 'business_support', 'अस्पताल एवं क्लीनिक दस्तावेज सहायता', 'Hospital & Clinic Documentation Support', 'business_support_pkg', 'पंजीकरण शुल्क अलग से देय', 'Registration fees separate', 57, ['संस्थान विवरण'], ['Institution details']),
  mkService('biz-5', 'business_support', 'व्यावसायिक आवेदन फॉलोअप', 'Commercial Application Follow-up', 'multi_followup', 'स्वीकृति संबंधित विभाग के अधिकार में', 'Approval rests with concerned authority', 58, ['आवेदन संख्या/प्रति'], ['Application ID/copy']),
  mkService('biz-6', 'business_support', 'मासिक बिजनेस सपोर्ट पैकेज', 'Monthly Business Support Package', 'business_support_pkg', 'सरकारी टैक्स/फीस अलग', 'Govt taxes/fees separate', 59, ['व्यवसाय की कार्यसूची'], ['Monthly scope of work']),

  // 7. HOME & PERSONAL — 6 services
  mkService('hp-1', 'home_personal', 'बुजुर्गों के लिए फील्ड सहायता', 'Senior Citizen Field Assistance', 'office_visit', 'निजी सहायक एवं यात्रा सेवा', 'Private escort & travel assistance', 60, ['पिकअप पता/समय'], ['Pickup address/time']),
  mkService('hp-2', 'home_personal', 'बाहर रहने वाले लोगों के स्थानीय काम', 'Outstation Residents Local Errands', 'doc_collection', 'सरकारी शुल्क/रसीद वास्तविक पर अलग', 'Official fees/receipts at actuals', 61, ['लिखित प्राधिकरण'], ['Written authorization']),
  mkService('hp-3', 'home_personal', 'घर से दस्तावेज कलेक्शन', 'Home Document Collection', 'doc_collection', 'निजी पिकअप सुविधा', 'Private doorstep pickup', 62, ['संपर्क समय एवं पता'], ['Preferred slot & address']),
  mkService('hp-4', 'home_personal', 'दस्तावेज होम डिलीवरी', 'Document Home Delivery', 'doc_review', 'कूरियर/डाक खर्च (दूरस्थ) अलग', 'Courier/post charges if outstation', 63, ['प्राप्ति पता'], ['Delivery address']),
  mkService('hp-5', 'home_personal', 'व्यक्तिगत फील्ड प्रतिनिधि सेवा', 'Personal Field Representative Service', 'office_visit', 'केवल अधिकृत निजी प्रतिनिधित्व', 'Authorized private representation only', 64, ['हस्ताक्षरित सहमति'], ['Signed consent/authorization']),
  mkService('hp-6', 'home_personal', 'अधिकृत कार्यालय फॉलोअप', 'Authorized Office Follow-up', 'multi_followup', 'किसी सरकारी अधिकारी से प्रभाव का दावा नहीं', 'No influence/unofficial service offered', 65, ['आवेदन प्रति एवं सहमति'], ['Application copy & consent']),
];

export const ASSISTANCE_FAQS = [
  {
    qHi: 'क्या यह कोई सरकारी वेबसाइट या सरकारी कार्यालय है?',
    qEn: 'Is this a government website or government office?',
    aHi: 'नहीं। यह पूरी तरह से एक स्वतंत्र निजी जन सहायता एवं दस्तावेज सेवा है। इसका किसी सरकारी विभाग से आधिकारिक संबंध नहीं है। आप सभी सरकारी पोर्टल या कार्यालयों में सीधे भी निःशुल्क/नियमानुसार आवेदन कर सकते हैं।',
    aEn: 'No. This is strictly an independent private assistance and documentation service with no official government affiliation. You may always apply directly through government portals or offices at official/free rates.',
  },
  {
    qHi: 'क्या आप सरकारी काम या पेंशन/दाखिल-खारिज मंजूर कराने की गारंटी देते हैं?',
    qEn: 'Do you guarantee government approval for pension, mutation, or certificates?',
    aHi: 'बिल्कुल नहीं। हमारा कार्य केवल दस्तावेज तैयार करना, सही आवेदन लिखना, अधिकृत फील्ड विजिट करना और फॉलोअप स्थिति की जानकारी जुटाना है। अंतिम निर्णय पूरी तरह संबंधित सरकारी विभाग के अधिकार क्षेत्र में है।',
    aEn: 'No. We strictly assist with drafting, document preparation, authorized visits, and follow-up tracking. Final decisions rest solely with the concerned government department.',
  },
  {
    qHi: 'निजी सेवा शुल्क और सरकारी शुल्क में क्या अंतर है?',
    qEn: 'How are private service charges different from government fees?',
    aHi: 'हर सेवा के लिए निजी सहायता शुल्क (ड्राफ्टिंग, यात्रा, फॉलोअप) अलग से दिखाया जाता है और कोई भी सरकारी रसीद/स्टाम्प/चालान शुल्क वास्तविक रसीद पर अलग से जोड़ा जाता है। बिना आपकी स्वीकृति के अतिरिक्त शुल्क नहीं लिया जाता।',
    aEn: 'Private assistance fees (drafting, travel, follow-up) are itemized separately from actual official government fees/challans. No extra charge is billed without your quotation approval.',
  },
  {
    qHi: 'मेरे अपलोड किए गए दस्तावेज कितने सुरक्षित हैं?',
    qEn: 'How are my uploaded documents protected?',
    aHi: 'सभी दस्तावेज केवल प्राइवेट प्रमाणित स्टोरेज में सुरक्षित रखे जाते हैं और सार्वजनिक लिंक नहीं बनाए जाते। इन्हें केवल आप (सत्यापित लॉगिन), आपका नियुक्त प्रतिनिधि और अधिकृत एडमिन ही देख सकते हैं। आप कभी भी डेटा डिलीट करने का अनुरोध कर सकते हैं।',
    aEn: 'Uploaded documents are stored privately without public URLs and can only be accessed via authenticated role-checked endpoints by you, your assigned field agent, or the admin. You can also request data deletion at any time.',
  },
  {
    qHi: 'आवेदन संख्या TPS-2027-XXXX को कैसे ट्रैक करें?',
    qEn: 'How do I track my TPS-2027-XXXX request ID?',
    aHi: 'अनुरोध जमा करते ही आपको एक यूनिक आईडी (जैसे TPS-2027-0001) मिलेगी। होमपेज पर "आवेदन ट्रैक करें" में आईडी डालकर आप आंतरिक सेवा प्रगति (12 चरण) और अलग से सरकारी आवेदन स्थिति देख सकते हैं।',
    aEn: 'After submitting a request, you receive a unique ID (e.g., TPS-2027-0001). Enter it in "Track Request" to view the 12-stage internal service timeline separately from the official government status.',
  },
];

export const LEGAL_CONTENT = {
  privacyHi:
    'हम केवल आवश्यक जानकारी (नाम, संपर्क, पता व संबंधित आवेदन दस्तावेज) सेवा देने हेतु एकत्र करते हैं। आधार/पैन नंबर जहाँ तक हो मास्क्ड रखे जाते हैं और सार्वजनिक ट्रैकिंग में कोई निजी जानकारी नहीं दिखती। आप "डेटा हटाने का अनुरोध" फॉर्म द्वारा अपना रिकॉर्ड हटाने का अनुरोध कर सकते हैं।',
  privacyEn:
    'We collect only necessary details (name, phone, address, and relevant documents) strictly to perform your authorized service. Sensitive ID numbers are masked where applicable, and public tracking never reveals PII. You may request record deletion anytime via the Data Deletion form.',
  termsHi:
    'यह सेवा केवल वैध आवेदन तैयारी, दस्तावेज संग्रह, अधिकृत प्रतिनिधित्व एवं फील्ड फॉलोअप के लिए है। कोई अनौपचारिक भुगतान, रिश्वत या प्रभाव-आधारित कार्य स्वीकार नहीं किया जाता। सरकारी अस्वीकृति या देरी की स्थिति में निर्णय संबंधित विभाग का होता है।',
  termsEn:
    'Services are strictly limited to lawful application drafting, document handling, authorized representation, and follow-up. No unofficial payments, bribes, or influence-based work are accepted. Official approvals and delays rest with the respective department.',
  refundHi:
    'काम शुरू होने से पहले रद्द करने पर अग्रिम शुल्क पूर्ण वापस किया जा सकता है। फील्ड विजिट या ड्राफ्टिंग कार्य पूरा हो जाने के बाद संबंधित सेवा लागत काटकर शेष राशि लौटाई जाएगी। सरकारी चालान/रसीद की भुगतान की गई राशि वापस योग्य नहीं होती।',
  refundEn:
    'Advance payments may be refunded in full if canceled before work begins. Once drafting or field visits have been performed, proportionate completed-service costs are deducted before refunding the balance. Paid official government fees/challans are non-refundable.',
};

export const DEFAULT_ASSISTANCE_CONFIG = {
  heroTitleHi: 'जन समस्या समाधान एवं फील्ड सहायता सेवा',
  heroTitleEn: 'Public Assistance, Documentation & Field Support',
  taglineHi: 'आपकी समस्या, हमारी सहायता – घर बैठे पाएं आवेदन, दस्तावेज और फील्ड फॉलोअप की सुविधा।',
  taglineEn: 'Your issue, our support – get application drafting, documentation, and field follow-up from home.',
  disclaimerHi: ASSISTANCE_DISCLAIMER_HI,
  disclaimerEn: ASSISTANCE_DISCLAIMER_EN,
  upiId: '',
  upiMerchantName: 'TARAPUR TRENDZ Jan Sahayata',
  servicePhone: '+91 9768886886',
  serviceWhatsapp: '919768886886',
  workingHoursHi: 'सोमवार – रविवार: सुबह 9:00 से शाम 7:00 बजे तक',
  workingHoursEn: 'Mon – Sun: 9:00 AM to 7:00 PM',
  enableNewRequests: true,
  updatedAt: new Date().toISOString(),
};
