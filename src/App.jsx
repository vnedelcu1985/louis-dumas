import React, { useState, useEffect } from 'react';
import Home from './templates/Home/Home';
import RegisterPage from './templates/Home/RegisterPage';
import PrivacyProtocol from './components/common/PrivacyProtocol';

function parseRoute() {
  if (typeof window === 'undefined') {
    return { isRegister: false, slug: null };
  }
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(window.location.search);
  const queryEvent = params.get('event');

  if (path === '/register' || path.startsWith('/register/')) {
    const parts = path.split('/').filter(Boolean);
    const slug = parts[1] || queryEvent || null;
    return { isRegister: true, slug };
  }
  return { isRegister: false, slug: null };
}

export default function App() {
  const [route, setRoute] = useState(parseRoute);
  const [lang, setLang] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('ld_lang') || 'en';
    }
    return 'en';
  });

  const handleSetLang = (newLang) => {
    setLang(newLang);
    if (typeof window !== 'undefined') {
      localStorage.setItem('ld_lang', newLang);
      document.documentElement.lang = newLang;
    }
  };

  useEffect(() => {
    const handlePopState = () => {
      setRoute(parseRoute());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const handleNavigateRegister = (event) => {
    const slug = event?.slug || null;
    const targetUrl = slug ? `/register/${slug}` : '/register';
    window.history.pushState({ slug }, '', targetUrl);
    setRoute({ isRegister: true, slug });
    window.scrollTo(0, 0);
  };

  const handleNavigateHome = (hash = '') => {
    const targetUrl = hash ? `/${hash}` : '/';
    window.history.pushState({}, '', targetUrl);
    setRoute({ isRegister: false, slug: null });
    if (hash) {
      setTimeout(() => {
        const id = hash.replace(/^#/, '');
        const el = document.getElementById(id);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        }
      }, 100);
    } else {
      window.scrollTo(0, 0);
    }
  };

  return (
    <div className="relative min-h-screen notranslate" translate="no">
      {route.isRegister ? (
        <RegisterPage
          lang={lang}
          onSetLang={handleSetLang}
          initialSlug={route.slug}
          onNavigateHome={handleNavigateHome}
        />
      ) : (
        <Home
          lang={lang}
          onSetLang={handleSetLang}
          onNavigateRegister={handleNavigateRegister}
        />
      )}

      {/* Global Privacy & Security Protocol Modal (accessible on-demand via footer) */}
      <PrivacyProtocol />
    </div>
  );
}
