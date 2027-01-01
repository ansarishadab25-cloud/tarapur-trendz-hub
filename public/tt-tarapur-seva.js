(() => {
  'use strict';

  const WA_NUMBER = '919768886886';

  const CATEGORIES = [
    { id: 'all', hi: 'सभी सेवाएं', hing: 'Sabhi Seva', en: 'All Services' },
    { id: 'land', hi: 'ज़मीन / बिहार भूमि', hing: 'Jameen / Bihar Bhumi', en: 'Land & Bhumi' },
    { id: 'id', hi: 'आधार, PAN, वोटर व पासपोर्ट', hing: 'ID, PAN, Voter & Passport', en: 'ID & Passport' },
    { id: 'utility', hi: 'बिजली, राशन व किसान', hing: 'Bijli, Ration & Kisan', en: 'Bills & Ration' },
    { id: 'edu', hi: 'शिक्षा, नौकरी व वाहन', hing: 'Shiksha, Jobs & Vahan', en: 'Edu, Jobs & Vahan' }
  ];

  // Curated verified official portals from ansarishadab25-cloud/tarapur-help-app
  const SERVICES = [
    // Land & Bihar Bhumi
    {
      cat: 'land', icon: '🗺️',
      title: { hi: 'बिहार भूमि (दाखिल-खारिज / Mutation)', hing: 'Bihar Bhumi (Dakhil-Kharij)', en: 'Bihar Bhumi (Mutation)' },
      desc: { hi: 'ऑनलाइन दाखिल-खारिज आवेदन, स्थिति जांच, आपत्ति और LPC सेवाएं।', hing: 'Online dakhil-kharij apply, status check, CO return aur LPC.', en: 'Online land mutation application, status tracking, and LPC services.' },
      url: 'https://biharbhumi.bihar.gov.in/Biharbhumi/',
      kw: 'jameen land mutation dakhil kharij lpc bihar bhumi co'
    },
    {
      cat: 'land', icon: '📜',
      title: { hi: 'जमाबंदी पंजी व भू-अभिलेख', hing: 'Jamabandi Panji & Bhu-Abhilekh', en: 'Jamabandi & Land Records' },
      desc: { hi: 'अपनी ज़मीन की जमाबंदी, खतियान और डिजिटल अभिलेख ऑनलाइन देखें।', hing: 'Apni jameen ki jamabandi, khatiyan aur record online dekhein.', en: 'View Jamabandi register, khatiyan, and digitized land records online.' },
      url: 'https://bhuabhilekh.bihar.gov.in/bhu-lekh/',
      kw: 'jamabandi khatiyan bhu abhilekh record register land'
    },
    {
      cat: 'land', icon: '🧾',
      title: { hi: 'ऑनलाइन भू-लगान (रसीद काटें)', hing: 'Online Bhu-Lagan Receipt', en: 'Online Land Tax Receipt' },
      desc: { hi: 'घर बैठे ज़मीन का ऑनलाइन लगान भरें और रसीद डाउनलोड करें।', hing: 'Ghar baithe jameen ka online lagan bharein aur rasid download karein.', en: 'Pay Bihar land rent online and download official lagan receipt.' },
      url: 'https://bhulagan.bihar.gov.in/',
      kw: 'lagan rasid receipt bhu lagan tax payment'
    },
    {
      cat: 'land', icon: '📍',
      title: { hi: 'भू-नक्शा बिहार (प्लॉट नक्शा)', hing: 'Bhu-Naksha Bihar (Plot Map)', en: 'Bhu-Naksha Plot Map' },
      desc: { hi: 'तारापुर / मुंगेर के किसी भी मौजा और खेसरा का नक्शा ऑनलाइन देखें।', hing: 'Tarapur / Munger ke mauja aur khesra ka naksha dekhein.', en: 'Check village mauja and khesra plot maps online for Bihar.' },
      url: 'https://bhunaksha.bihar.gov.in/',
      kw: 'naksha map khesra mauja bhu naksha'
    },
    {
      cat: 'land', icon: '✏️',
      title: { hi: 'परिमार्जन प्लस (जमाबंदी सुधार)', hing: 'Parimarjan Plus (Sudhar)', en: 'Parimarjan Plus (Correction)' },
      desc: { hi: 'जमाबंदी में नाम, खाता, खेसरा या रकबा की त्रुटि का ऑनलाइन सुधार।', hing: 'Jamabandi mein naam, khata, khesra ya rakba sudhar.', en: 'Online correction for errors in Jamabandi name, khata, or area.' },
      url: 'https://parimarjanplus.bihar.gov.in/',
      kw: 'parimarjan sudhar correction error jamabandi'
    },
    {
      cat: 'land', icon: '📐',
      title: { hi: 'बिहार विशेष भूमि सर्वे / RoR 2025', hing: 'Bihar Land Survey / RoR 2025', en: 'Bihar Land Survey Services' },
      desc: { hi: 'ज़मीन सर्वे, स्वघोषणा प्रपत्र, वंशावली और स्टेटस जांच।', hing: 'Jameen survey, svaghoshna, vanshavali aur status check.', en: 'Official Bihar land survey portal and self-declaration services.' },
      url: 'https://dlrs.bihar.gov.in/services',
      kw: 'survey dlrs ror 2025 vanshavali jameen'
    },

    // ID, PAN, Voter & Passport
    {
      cat: 'id', icon: '🆔',
      title: { hi: 'आधार सेवा (UIDAI पोर्टल)', hing: 'Aadhaar Seva (UIDAI)', en: 'Aadhaar Services (UIDAI)' },
      desc: { hi: 'e-Aadhaar डाउनलोड, PVC कार्ड ऑर्डर, पता अपडेट व स्थिति जांच।', hing: 'e-Aadhaar download, PVC card order, address update.', en: 'Download e-Aadhaar, order PVC card, update address & check status.' },
      url: 'https://uidai.gov.in/en',
      kw: 'aadhaar uidai pvc download address update 1947'
    },
    {
      cat: 'id', icon: '💳',
      title: { hi: 'फ्री Instant e-PAN (तुरंत पैन)', hing: 'Free Instant e-PAN', en: 'Free Instant e-PAN' },
      desc: { hi: 'आधार से कुछ मिनटों में बिल्कुल मुफ्त नया e-PAN कार्ड बनाएं।', hing: 'Aadhaar se kuch minute mein free naya e-PAN banayein.', en: 'Generate a free instant e-PAN online using your Aadhaar number.' },
      url: 'https://www.incometax.gov.in/iec/foportal/help/all-topics/e-filing-services/instant-e-pan',
      kw: 'pan epan instant free incometax'
    },
    {
      cat: 'id', icon: '🪪',
      title: { hi: 'PAN कार्ड सुधार / फिजिकल कार्ड', hing: 'PAN Card Correction (UTIITSL)', en: 'PAN Correction & Physical Card' },
      desc: { hi: 'नया फिजिकल PAN, नाम/DOB/फोटो सुधार और रिप्रिंट सेवा।', hing: 'Naya physical PAN, naam/DOB/photo sudhar aur reprint.', en: 'Apply for physical PAN card, correction, or reprint via UTIITSL.' },
      url: 'https://www.pan.utiitsl.com/',
      kw: 'pan utiitsl correction reprint physical card'
    },
    {
      cat: 'id', icon: '🗳️',
      title: { hi: 'वोटर ID कार्ड (Form 6 / 8)', hing: 'Voter ID Portal (Form 6 / 8)', en: 'Voter ID Services (Form 6/8)' },
      desc: { hi: 'नया वोटर कार्ड बनवाएं, सुधार करें या e-EPIC डाउनलोड करें।', hing: 'Naya voter card, sudhar ya e-EPIC download karein.', en: 'Apply for a new Voter ID, make corrections, or download e-EPIC.' },
      url: 'https://voters.eci.gov.in/',
      kw: 'voter eci epic form 6 form 8 election 1950'
    },
    {
      cat: 'id', icon: '🔎',
      title: { hi: 'वोटर लिस्ट में नाम खोजें', hing: 'Voter List Name Search', en: 'Electoral Roll Name Search' },
      desc: { hi: 'EPIC नंबर या नाम से अपना मतदान केंद्र और वोटर विवरण देखें।', hing: 'EPIC ya naam se booth aur voter details khojein.', en: 'Find your polling booth and voter details by EPIC or name.' },
      url: 'https://electoralsearch.eci.gov.in',
      kw: 'voter list search booth epic electoral'
    },
    {
      cat: 'id', icon: '🛂',
      title: { hi: 'पासपोर्ट सेवा (नया / रिन्यूअल)', hing: 'Passport Seva Apply', en: 'Passport Seva Online' },
      desc: { hi: 'नए पासपोर्ट, रिन्यूअल और मुंगेर/पटना अपॉइंटमेंट बुकिंग।', hing: 'Naya passport, renewal aur appointment booking.', en: 'Online application and appointment booking for Indian Passport.' },
      url: 'https://www.passportindia.gov.in/psp/Apply',
      kw: 'passport psk apply renewal appointment'
    },

    // Bills, Ration, Kisan & Utility
    {
      cat: 'utility', icon: '⚡',
      title: { hi: 'बिजली बिल भुगतान / स्मार्ट मीटर', hing: 'SBPDCL Bijli Bill & Smart Meter', en: 'SBPDCL Bill Pay & Smart Meter' },
      desc: { hi: 'CA नंबर से तुरंत बिजली बिल जमा करें या स्मार्ट मीटर रिचार्ज करें।', hing: 'CA number se turant bijli bill ya smart meter recharge karein.', en: 'Quick online electricity bill payment and smart meter recharge.' },
      url: 'https://sbpdcl.co.in/frmquickbillpaymentall.aspx',
      kw: 'bijli electricity sbpdcl smart meter recharge bill ca number'
    },
    {
      cat: 'utility', icon: '🛠️',
      title: { hi: 'ऑनलाइन बिजली शिकायत (SBPDCL)', hing: 'SBPDCL Bijli Complaint', en: 'SBPDCL Power Complaint' },
      desc: { hi: 'बिजली कटौती, ट्रांसफार्मर, तार या मीटर की शिकायत ऑनलाइन दर्ज करें।', hing: 'Bijli cut, transformer ya meter complaint online darj karein.', en: 'Register outage, transformer, or meter complaints with SBPDCL.' },
      url: 'https://www.sbpdcl.co.in/ComplaintFormLatest.aspx',
      kw: 'bijli complaint transformer meter outage 1912 sbpdcl'
    },
    {
      cat: 'utility', icon: '🍚',
      title: { hi: 'राशन कार्ड / ePDS बिहार', hing: 'Ration Card / ePDS Bihar', en: 'Ration Card & ePDS Bihar' },
      desc: { hi: 'राशन कार्ड सूची, नए सदस्य जोड़ने की जानकारी व वितरण विवरण।', hing: 'Ration card list, status aur ePDS details dekhein.', en: 'Check Bihar ration card list, status, and ePDS food supply info.' },
      url: 'https://epds.bihar.gov.in/',
      kw: 'ration card epds bihar pds anaj'
    },
    {
      cat: 'utility', icon: '🌾',
      title: { hi: 'DBT एग्रीकल्चर / किसान रजिस्ट्रेशन', hing: 'DBT Agriculture / Kisan Seva', en: 'Bihar DBT Agriculture (Kisan)' },
      desc: { hi: 'किसान पंजीकरण, PM-Kisan, डीजल अनुदान और बीज सब्सिडी।', hing: 'Kisan registration, PM-Kisan, diesel anudan aur subsidy.', en: 'Farmer registration, PM-Kisan, and Bihar agriculture subsidies.' },
      url: 'https://dbtagriculture.bihar.gov.in/',
      kw: 'kisan agriculture dbt pm kisan subsidy diesel anudan'
    },
    {
      cat: 'utility', icon: '📣',
      title: { hi: 'जानकारी पोर्टल (RTI बिहार)', hing: 'Jaankari Portal (RTI Bihar)', en: 'Bihar RTI (Jaankari Portal)' },
      desc: { hi: 'किसी भी सरकारी विभाग से ऑनलाइन सूचना का अधिकार (RTI) लगाएं।', hing: 'Kisi bhi sarkari vibhag se online RTI lagayein.', en: 'File and track Bihar Right to Information (RTI) applications online.' },
      url: 'https://jaankari.bihar.gov.in/',
      kw: 'rti jaankari complaint sarkari'
    },

    // Education, Jobs, Vahan & Banking Grievance
    {
      cat: 'edu', icon: '🎓',
      title: { hi: 'मुंगेर यूनिवर्सिटी रिजल्ट व नोटिस', hing: 'Munger University Result', en: 'Munger University Results' },
      desc: { hi: 'UG / PG सेमेस्टर और पार्ट वाइज परीक्षा परिणाम एवं नोटिस देखें।', hing: 'UG / PG semester aur part wise result aur notice dekhein.', en: 'Check Munger University UG/PG exam results and official notices.' },
      url: 'https://mungeruniversity.ac.in/page/Result',
      kw: 'munger university mu result ug pg exam notice'
    },
    {
      cat: 'edu', icon: '📄',
      title: { hi: 'MU DocSewa (डिग्री / CLC / माइग्रेशन)', hing: 'MU DocSewa (Degree / CLC)', en: 'MU DocSewa (Certificates)' },
      desc: { hi: 'डिग्री, प्रोविजनल, माइग्रेशन व CLC आवेदन एवं ट्रैकिंग।', hing: 'Degree, provisional, migration aur CLC online tracking.', en: 'Apply and track Munger University degree, provisional, or CLC.' },
      url: 'https://docsewa.mungeruniversity.ac.in/',
      kw: 'docsewa munger university degree clc migration provisional'
    },
    {
      cat: 'edu', icon: '💰',
      title: { hi: 'पोस्ट मैट्रिक स्कॉलरशिप (PMS Bihar)', hing: 'Bihar Post-Matric Scholarship', en: 'Bihar Post-Matric Scholarship' },
      desc: { hi: 'SC/ST/BC/EBC छात्रों के लिए बिहार छात्रवृत्ति ऑनलाइन आवेदन।', hing: 'SC/ST/BC/EBC students ke liye Bihar scholarship apply.', en: 'Apply online for Bihar Post-Matric Scholarship schemes.' },
      url: 'https://pmsonline.bihar.gov.in/',
      kw: 'scholarship pms chhatravriti student bihar'
    },
    {
      cat: 'edu', icon: '📚',
      title: { hi: 'मेधासॉफ्ट (मैट्रिक/इंटर प्रोत्साहन)', hing: 'Medhasoft Bihar Scholarship', en: 'Medhasoft Bihar Incentives' },
      desc: { hi: '10वीं/12वीं पास छात्र-छात्रा प्रोत्साहन राशि आवेदन व स्टेटस।', hing: '10th/12th pass protsahan rashi apply aur payment status.', en: 'Check status and apply for Bihar 10th/12th student incentives.' },
      url: 'https://medhasoft.bihar.gov.in/',
      kw: 'medhasoft matric inter kanya utthan scholarship'
    },
    {
      cat: 'edu', icon: '📝',
      title: { hi: 'BPSC / BSSC / बिहार पुलिस भर्ती', hing: 'BPSC / BSSC / Police Portal', en: 'BPSC Official Portal' },
      desc: { hi: 'सरकारी भर्ती विज्ञापन, एडमिट कार्ड, परीक्षा कैलेंडर व रिजल्ट।', hing: 'Sarkari bharti notice, admit card aur result.', en: 'Bihar Public Service Commission exams, admit cards, and results.' },
      url: 'https://bpsc.bihar.gov.in/',
      kw: 'bpsc bssc csbc police job bharti sarkari result admit card'
    },
    {
      cat: 'edu', icon: '🏭',
      title: { hi: 'बिहार उद्यमी योजना (स्वरोजगार लोन)', hing: 'Bihar Udyami Yojana', en: 'Bihar Udyami Yojana' },
      desc: { hi: 'SC/ST, EBC, महिला व युवा स्वरोजगार एवं उद्योग सहायता योजना।', hing: 'Svarojgar aur chhote udyog ke liye sarkari yojana.', en: 'Government self-employment and entrepreneurship support scheme.' },
      url: 'https://udyami.bihar.gov.in/',
      kw: 'udyami yojana loan business svarojgar'
    },
    {
      cat: 'edu', icon: '🚗',
      title: { hi: 'वाहन / mParivahan (RC व DL सेवा)', hing: 'Vahan / mParivahan (RC & DL)', en: 'Vahan RC & DL Services' },
      desc: { hi: 'बाइक/कार RC, फिटनेस, ट्रांसफर, ड्राइविंग लाइसेंस और डिजिटल कॉपी।', hing: 'Bike/car RC, driving license, fitness aur transfer.', en: 'Vehicle RC, driving license, fitness, and ownership transfer services.' },
      url: 'https://vahan.parivahan.gov.in/vahanservice/vahan/',
      kw: 'vahan parivahan rc dl license bike car'
    },
    {
      cat: 'edu', icon: '🚨',
      title: { hi: 'e-Challan जांच व चालान भुगतान', hing: 'e-Challan Status Check', en: 'Vehicle e-Challan Status' },
      desc: { hi: 'अपनी गाड़ी का ऑनलाइन चालान चेक करें या भुगतान करें।', hing: 'Gaadi number se online challan check karein.', en: 'Check and pay pending traffic e-Challans online.' },
      url: 'https://echallan.parivahan.gov.in/index/accused-challan',
      kw: 'challan echallan traffic fine bike car'
    },
    {
      cat: 'edu', icon: '🏦',
      title: { hi: 'RBI बैंक शिकायत (CMS पोर्टल)', hing: 'RBI Bank Complaint (CMS)', en: 'RBI Banking Complaint (CMS)' },
      desc: { hi: 'बैंक/UPI फ्रॉड या शिकायत समाधान न होने पर RBI में शिकायत करें।', hing: 'Bank/UPI complaint solve na ho to RBI mein complain karein.', en: 'File unresolved banking or UPI complaints with the RBI Ombudsman.' },
      url: 'https://cms.rbi.org.in',
      kw: 'rbi complaint bank fraud upi cms ombudsman'
    }
  ];

  const HELPLINES = [
    { num: '112', label: { hi: 'पुलिस / इमरजेंसी', hing: 'Emergency', en: 'Emergency' } },
    { num: '102', label: { hi: 'एम्बुलेंस', hing: 'Ambulance', en: 'Ambulance' } },
    { num: '104', label: { hi: 'स्वास्थ्य सहायता', hing: 'Health', en: 'Health' } },
    { num: '1912', label: { hi: 'बिजली शिकायत', hing: 'SBPDCL Bijli', en: 'Power (1912)' } },
    { num: '1930', label: { hi: 'साइबर क्राइम', hing: 'Cyber Crime', en: 'Cyber Crime' } },
    { num: '181', label: { hi: 'महिला हेल्पलाइन', hing: 'Women', en: 'Women' } },
    { num: '1098', label: { hi: 'चाइल्ड हेल्पलाइन', hing: 'Child', en: 'Child' } },
    { num: '1947', label: { hi: 'आधार UIDAI', hing: 'Aadhaar', en: 'Aadhaar' } },
    { num: '1950', label: { hi: 'वोटर हेल्पलाइन', hing: 'Voter ID', en: 'Voter ID' } }
  ];

  let activeCat = 'all';
  let searchQuery = '';

  function getLang() {
    const activeBtn = document.querySelector('header [aria-pressed="true"]');
    const txt = (activeBtn?.textContent || '').trim();
    if (txt.includes('हिंदी')) return 'hi';
    if (txt.toLowerCase().includes('hing')) return 'hing';
    const htmlLang = (document.documentElement.lang || '').toLowerCase();
    if (htmlLang.startsWith('hi')) return 'hi';
    return 'hing';
  }

  function waUrl(title) {
    const msg = `नमस्ते TARAPUR TRENDZ! मुझे "${title}" सेवा के लिए सहायता / ऑनलाइन आवेदन करवाना है। कृपया ज़रूरी डॉक्यूमेंट और शुल्क बताएं।`;
    return `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(msg)}`;
  }

  function copyText(lang) {
    if (lang === 'hi') {
      return {
        badge: 'तारापुर • मुंगेर • बिहार डिजिटल सेवा हब',
        heading: 'बिहार सरकारी सेवाएं व ज़रूरी पोर्टल',
        sub: 'ज़मीन, आधार, PAN, वोटर, पासपोर्ट, बिजली बिल, राशन, मुंगेर यूनिवर्सिटी और वाहन सेवाओं के आधिकारिक पोर्टल व हमारी WhatsApp सहायता।',
        searchPlaceholder: 'खोजें: जमाबंदी, बिजली, राशन, PAN, मुंगेर, चालान…',
        portalBtn: 'आधिकारिक पोर्टल',
        waBtn: 'WhatsApp सहायता',
        empty: 'कोई सेवा नहीं मिली। दूसरा शब्द खोजें।',
        helplineTitle: 'आपातकालीन व ज़रूरी हेल्पलाइन (1-Tap Call)'
      };
    }
    if (lang === 'en') {
      return {
        badge: 'Tarapur • Munger • Bihar Digital Seva Hub',
        heading: 'Bihar Govt Services & Useful Portals',
        sub: 'Direct official portals and instant WhatsApp assistance for Land Records, Aadhaar, PAN, Voter, Passport, Electricity, Ration, Munger University & Vahan.',
        searchPlaceholder: 'Search: Jamabandi, Bijli, Ration, PAN, Munger, Challan…',
        portalBtn: 'Official Portal',
        waBtn: 'WhatsApp Help',
        empty: 'No matching service found. Try another keyword.',
        helplineTitle: 'Emergency & Essential Helplines (1-Tap Call)'
      };
    }
    return {
      badge: 'Tarapur • Munger • Bihar Digital Seva Hub',
      heading: 'Bihar Sarkari Seva & Zaroori Portals',
      sub: 'Jameen, Aadhaar, PAN, Voter, Passport, Bijli Bill, Ration, Munger University aur Vahan ke official portals + hamari WhatsApp sahayata.',
      searchPlaceholder: 'Khojein: jamabandi, bijli, ration, PAN, munger, challan…',
      portalBtn: 'Official Portal',
      waBtn: 'WhatsApp Help',
      empty: 'Koi seva nahi mili. Doosra shabd khojein.',
      helplineTitle: 'Emergency & Zaroori Helplines (1-Tap Call)'
    };
  }

  function filteredServices() {
    const q = searchQuery.trim().toLowerCase();
    return SERVICES.filter((s) => {
      if (activeCat !== 'all' && s.cat !== activeCat) return false;
      if (!q) return true;
      const hay = `${s.title.hi} ${s.title.hing} ${s.title.en} ${s.desc.hi} ${s.desc.hing} ${s.desc.en} ${s.kw}`.toLowerCase();
      return hay.includes(q);
    });
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function renderCards(section) {
    const lang = getLang();
    const t = copyText(lang);
    const grid = section.querySelector('.tts-grid');
    if (!grid) return;
    const list = filteredServices();
    if (!list.length) {
      grid.innerHTML = `<div class="tts-empty">${escapeHtml(t.empty)}</div>`;
      return;
    }
    const catLabelMap = Object.fromEntries(CATEGORIES.map((c) => [c.id, c[lang]]));
    grid.innerHTML = list.map((s) => `
      <article class="tts-card">
        <div class="tts-card-top">
          <span class="tts-cat-tag" data-cat="${escapeHtml(s.cat)}">${escapeHtml(catLabelMap[s.cat] || s.cat)}</span>
          <span class="tts-icon" aria-hidden="true">${s.icon}</span>
        </div>
        <h3>${escapeHtml(s.title[lang])}</h3>
        <p>${escapeHtml(s.desc[lang])}</p>
        <div class="tts-actions">
          <a class="tts-btn tts-btn-portal" href="${escapeHtml(s.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(t.portalBtn)} ↗</a>
          <a class="tts-btn tts-btn-wa" href="${escapeHtml(waUrl(s.title.hi))}" target="_blank" rel="noopener noreferrer">${escapeHtml(t.waBtn)}</a>
        </div>
      </article>
    `).join('');
  }

  function renderSectionContent(section) {
    const lang = getLang();
    const t = copyText(lang);
    section.innerHTML = `
      <div class="tts-wrap">
        <div class="tts-head">
          <div>
            <span class="tts-badge">✓ ${escapeHtml(t.badge)}</span>
            <h2>${escapeHtml(t.heading)}</h2>
            <p>${escapeHtml(t.sub)}</p>
          </div>
        </div>
        <div class="tts-controls">
          <div class="tts-search-wrap">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="11" cy="11" r="8"></circle><path d="m21 21-4.3-4.3"></path>
            </svg>
            <input type="search" class="tts-search" placeholder="${escapeHtml(t.searchPlaceholder)}" value="${escapeHtml(searchQuery)}" aria-label="${escapeHtml(t.searchPlaceholder)}" />
          </div>
          <div class="tts-tabs" role="tablist" aria-label="Service categories">
            ${CATEGORIES.map((c) => {
              const count = c.id === 'all' ? SERVICES.length : SERVICES.filter((s) => s.cat === c.id).length;
              return `<button type="button" class="tts-tab" data-cat="${c.id}" aria-pressed="${activeCat === c.id}">${escapeHtml(c[lang])} <span class="tts-count">${count}</span></button>`;
            }).join('')}
          </div>
        </div>
        <div class="tts-grid"></div>
        <div class="tts-helpline-box">
          <p class="tts-helpline-title">📞 ${escapeHtml(t.helplineTitle)}</p>
          <div class="tts-helplines">
            ${HELPLINES.map((h) => `
              <a class="tts-dial" href="tel:${h.num}">
                <strong>${h.num}</strong>
                <span>${escapeHtml(h.label[lang])}</span>
              </a>
            `).join('')}
          </div>
        </div>
      </div>
    `;

    const input = section.querySelector('.tts-search');
    input.addEventListener('input', (e) => {
      searchQuery = e.target.value;
      renderCards(section);
    });
    section.querySelectorAll('.tts-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeCat = btn.getAttribute('data-cat') || 'all';
        section.querySelectorAll('.tts-tab').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        renderCards(section);
      });
    });
    renderCards(section);
  }

  let lastLang = '';
  let isRendering = false;
  function mountSevaSection() {
    if (isRendering) return;
    const existing = document.getElementById('tarapur-seva');
    const finance = document.getElementById('finance');
    const shop = document.getElementById('shop');
    const isFullHome = location.pathname === '/' && Boolean(finance) && Boolean(shop);

    // CRITICAL: Remove #tarapur-seva whenever user navigates to Help, Finance-only,
    // Shop-only, Custom Print-only, Customer Dashboard, or /admin so it NEVER stays stuck!
    if (!isFullHome) {
      if (existing) existing.remove();
      return;
    }

    const lang = getLang();
    // Mount outside <main> (right before <footer>) so React's <main> children are never disturbed
    const footer = document.querySelector('footer');
    const hostParent = footer?.parentElement || finance.parentElement;
    if (!hostParent) return;

    if (!existing) {
      isRendering = true;
      try {
        const section = document.createElement('section');
        section.id = 'tarapur-seva';
        section.setAttribute('aria-label', 'Tarapur & Bihar Sarkari Services Hub');
        if (footer && footer.parentElement === hostParent) {
          hostParent.insertBefore(section, footer);
        } else {
          finance.parentElement.insertBefore(section, finance.nextSibling);
        }
        lastLang = lang;
        renderSectionContent(section);
        if (location.hash === '#tarapur-seva') {
          section.scrollIntoView({ behavior: 'smooth' });
        }
      } finally {
        isRendering = false;
      }
    } else if (lastLang !== lang) {
      isRendering = true;
      try {
        lastLang = lang;
        renderSectionContent(existing);
      } finally {
        isRendering = false;
      }
    }
  }

  // Register Service Worker for installable PWA
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
    });
  }

  // PWA Install Prompt Banner (Android Chrome + iOS hint)
  let deferredPrompt = null;
  const isStandalone = window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true;
  const dismissedKey = 'tt_pwa_install_dismissed_v1';

  function showInstallBanner(isIos) {
    if (isStandalone || document.getElementById('tt-install-banner')) return;
    try {
      if (sessionStorage.getItem(dismissedKey) === '1') return;
    } catch {}

    const banner = document.createElement('div');
    banner.id = 'tt-install-banner';
    banner.setAttribute('role', 'region');
    banner.setAttribute('aria-label', 'Install Tarapur Trendz App');
    banner.innerHTML = `
      <img src="/icons/icon-192.png" alt="Tarapur Trendz" width="44" height="44" />
      <div class="tt-install-text">
        <strong>Tarapur Trendz App</strong>
        <span>${isIos ? 'Share → "Add to Home Screen" dabakar install karein' : 'Phone par 1-tap fast access ke liye install karein'}</span>
      </div>
      ${isIos ? '' : '<button type="button" class="tt-install-btn">Install</button>'}
      <button type="button" class="tt-install-close" aria-label="Close">×</button>
    `;
    document.body.appendChild(banner);

    const closeBtn = banner.querySelector('.tt-install-close');
    closeBtn.addEventListener('click', () => {
      try { sessionStorage.setItem(dismissedKey, '1'); } catch {}
      banner.remove();
    });

    const installBtn = banner.querySelector('.tt-install-btn');
    if (installBtn && deferredPrompt) {
      installBtn.addEventListener('click', async () => {
        installBtn.disabled = true;
        deferredPrompt.prompt();
        try { await deferredPrompt.userChoice; } catch {}
        deferredPrompt = null;
        banner.remove();
      });
    }
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    setTimeout(() => showInstallBanner(false), 1800);
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    document.getElementById('tt-install-banner')?.remove();
  });

  // Gentle iOS Safari hint after load
  const ua = navigator.userAgent || '';
  const isIosSafari = /iPad|iPhone|iPod/.test(ua) && /Safari/.test(ua) && !/CriOS|FxiOS/.test(ua);
  if (isIosSafari && !isStandalone) {
    setTimeout(() => showInstallBanner(true), 3500);
  }

  // Debounced observer that ignores mutations inside #tarapur-seva itself
  let mountTimer = null;
  function scheduleMount(delay = 120) {
    clearTimeout(mountTimer);
    mountTimer = setTimeout(mountSevaSection, delay);
  }

  const observer = new MutationObserver((mutations) => {
    if (isRendering) return;
    const sevaEl = document.getElementById('tarapur-seva');
    const relevant = mutations.some((m) => !sevaEl || !sevaEl.contains(m.target));
    if (relevant) scheduleMount(120);
  });
  observer.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-pressed', 'lang'] });

  document.addEventListener('click', (e) => {
    const sevaEl = document.getElementById('tarapur-seva');
    if (sevaEl && sevaEl.contains(e.target)) return;
    if (e.target.closest?.('button, a')) scheduleMount(60);
  }, true);

  window.addEventListener('popstate', () => scheduleMount(40));
  document.addEventListener('DOMContentLoaded', () => scheduleMount(80));
  window.addEventListener('load', () => scheduleMount(120));
  setTimeout(mountSevaSection, 700);
  setTimeout(mountSevaSection, 1800);
})();
