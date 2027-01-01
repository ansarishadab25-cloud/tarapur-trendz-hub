import { useEffect, useState } from 'react';
import { DEFAULT_SETTINGS, INITIAL_PARTNER_LINKS, INITIAL_PRODUCTS } from './data/catalog';
import { HomePage } from './pages/HomePage';
import { AdminPage } from './pages/AdminPage';
import { CustomerPortalPage } from './pages/CustomerPortalPage';
import { AgentPortalPage } from './pages/AgentPortalPage';
import type { AssistanceBootstrap } from './data/assistanceCatalog';
import type { Lang, PartnerLink, Product, SiteSettings } from './data/types';

type AppRoute = 'home' | 'admin' | 'customer' | 'agent';

function getRoute(): AppRoute {
  const p = window.location.pathname;
  if (p.startsWith('/admin')) return 'admin';
  if (p.startsWith('/customer')) return 'customer';
  if (p.startsWith('/agent')) return 'agent';
  return 'home';
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(getRoute);
  // Default to Hindi for local Tarapur/Munger customers unless they chose another language
  const [lang, setLang] = useState<Lang>(() => {
    try {
      const saved = window.localStorage.getItem('tt_lang_v2');
      return saved === 'hi' || saved === 'hinglish' || saved === 'en' ? saved : 'hi';
    } catch {
      return 'hi';
    }
  });
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [partnerLinks, setPartnerLinks] = useState<PartnerLink[]>(INITIAL_PARTNER_LINKS);
  const [assistanceData, setAssistanceData] = useState<AssistanceBootstrap | null>(null);

  useEffect(() => {
    document.documentElement.lang = lang === 'hi' ? 'hi' : 'en';
    try {
      window.localStorage.setItem('tt_lang_v2', lang);
    } catch {
      // ignore storage errors
    }
  }, [lang]);

  useEffect(() => {
    const onPop = () => setRoute(getRoute());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    fetch('/api/public/settings')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && d.brandName && setSettings(d))
      .catch(() => {});

    fetch('/api/public/products')
      .then((r) => (r.ok ? r.json() : null))
      .then((rows) => Array.isArray(rows) && rows.length > 0 && setProducts(rows))
      .catch(() => {});

    fetch('/api/public/partner-links')
      .then((r) => (r.ok ? r.json() : null))
      .then((rows) => Array.isArray(rows) && rows.length > 0 && setPartnerLinks(rows))
      .catch(() => {});

    fetch('/api/assistance/public/bootstrap')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && Array.isArray(d.services) && setAssistanceData(d))
      .catch(() => {});
  }, []);

  const navigate = (next: AppRoute) => {
    const target = next === 'home' ? '/' : `/${next}`;
    if (window.location.pathname !== target) window.history.pushState({}, '', target);
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  if (route === 'admin') {
    return <AdminPage settings={settings} assistanceData={assistanceData} onBackHome={() => navigate('home')} />;
  }

  if (route === 'customer') {
    return assistanceData ? (
      <CustomerPortalPage
        lang={lang}
        settings={settings}
        data={assistanceData}
        onBackHome={() => navigate('home')}
      />
    ) : (
      <div className="flex min-h-dvh items-center justify-center bg-[#f4f7fb] p-6 text-sm font-bold text-trust-900">
        {lang === 'en' ? 'Loading Customer Dashboard...' : 'ग्राहक डैशबोर्ड लोड हो रहा है...'}
      </div>
    );
  }

  if (route === 'agent') {
    return assistanceData ? (
      <AgentPortalPage
        lang={lang}
        data={assistanceData}
        onBackHome={() => navigate('home')}
      />
    ) : (
      <div className="flex min-h-dvh items-center justify-center bg-[#f4f7fb] p-6 text-sm font-bold text-trust-900">
        {lang === 'en' ? 'Loading Field Agent Panel...' : 'फील्ड एजेंट पोर्टल लोड हो रहा है...'}
      </div>
    );
  }

  return (
    <HomePage
      lang={lang}
      onChangeLang={setLang}
      settings={settings}
      products={products}
      partnerLinks={partnerLinks}
      assistanceData={assistanceData}
      onNavigateAdmin={() => navigate('admin')}
      onNavigateCustomer={() => navigate('customer')}
      onNavigateAgent={() => navigate('agent')}
    />
  );
}
