import { useEffect, useState } from 'react';
import { DEFAULT_SETTINGS, INITIAL_PARTNER_LINKS, INITIAL_PRODUCTS } from './data/catalog';
import { HomePage } from './pages/HomePage';
import { AdminPage } from './pages/AdminPage';
import type { Lang, PartnerLink, Product, SiteSettings } from './data/types';

function getRoute(): 'home' | 'admin' {
  return window.location.pathname.startsWith('/admin') ? 'admin' : 'home';
}

export default function App() {
  const [route, setRoute] = useState<'home' | 'admin'>(getRoute);
  const [lang, setLang] = useState<Lang>(() => {
    try {
      const saved = window.localStorage.getItem('tt_lang');
      return saved === 'hi' || saved === 'hinglish' || saved === 'en' ? saved : 'en';
    } catch {
      return 'en';
    }
  });
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [partnerLinks, setPartnerLinks] = useState<PartnerLink[]>(INITIAL_PARTNER_LINKS);

  useEffect(() => {
    document.documentElement.lang = lang === 'hi' ? 'hi' : 'en';
    try {
      window.localStorage.setItem('tt_lang', lang);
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
  }, []);

  const navigate = (next: 'home' | 'admin') => {
    const target = next === 'admin' ? '/admin' : '/';
    if (window.location.pathname !== target) window.history.pushState({}, '', target);
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  if (route === 'admin') {
    return <AdminPage settings={settings} onBackHome={() => navigate('home')} />;
  }

  return (
    <HomePage
      lang={lang}
      onChangeLang={setLang}
      settings={settings}
      products={products}
      partnerLinks={partnerLinks}
      onNavigateAdmin={() => navigate('admin')}
    />
  );
}
