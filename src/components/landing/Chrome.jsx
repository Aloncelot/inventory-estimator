// src/components/landing/Chrome.jsx
// The landing site's nav and footer, shared by / and the privacy and cookie
// pages, plus the wordmark. The footer opens with a band of drifting
// mountains and clouds (FooterRidge).
'use client';

import { useAuth } from '@/AuthContext';
import QuasarMark, { QUASAR_URL } from '@/components/QuasarMark';
import { openConsent } from './consent';
import NebulaMark from '@/components/NebulaMark';
import FooterRidge from './FooterRidge';

export function Wordmark() {
  return (
    <a className="lp-logo" href="/" aria-label="Nebula Estimator home">
      <NebulaMark className="lp-logo__mark" size={30} />
      <span>Nebula Estimator</span>
    </a>
  );
}

export function Nav({ home = true }) {
  const { user } = useAuth() || {};
  const at = (hash) => (home ? hash : `/${hash}`);
  return (
    <header className="lp-nav">
      <div className="lp-wrap lp-nav__in">
        <Wordmark />
        <nav aria-label="Page">
          <a href={at('#how')}>How it works</a>
          <a href={at('#features')}>Features</a>
          <a href={at('#pricing')}>Pricing</a>
          <a href={at('#faq')}>FAQ</a>
        </nav>
        <a className="lp-btn lp-btn--line lp-btn--sm" href="/app">{user ? 'Open Nebula Estimator' : 'Sign in'}</a>
      </div>
    </header>
  );
}

const FOOT_LINKS = [
  { title: 'Product', links: [['How it works', '/#how'], ['Features', '/#features'], ['Pricing', '/#pricing'], ['FAQ', '/#faq']] },
  { title: 'Legal', links: [['Privacy', '/privacy'], ['Cookies', '/cookies']] },
];

export function Footer() {
  const { user } = useAuth() || {};
  return (
    <footer className="lp-foot">
      <FooterRidge />
      <div className="lp-wrap lp-foot__grid">
        <div className="lp-foot__lead">
          <Wordmark />
          <p className="lp-foot__line">Framing takeoffs, quotes and purchasing from one set of plans.</p>
          <a className="lp-btn lp-btn--line lp-btn--sm lp-foot__cta" href="/app">{user ? 'Open Nebula Estimator' : 'Start the 14-day trial'}</a>
        </div>
        <nav className="lp-foot__cols" aria-label="Footer">
          {FOOT_LINKS.map((col) => (
            <div key={col.title} className="lp-foot__col">
              <h2 className="lp-foot__head">{col.title}</h2>
              <ul>
                {col.links.map(([label, href]) => <li key={href}><a className="lp-foot__a" href={href}>{label}</a></li>)}
                {col.title === 'Legal' ? <li><button type="button" className="lp-foot__a" onClick={openConsent}>Cookie settings</button></li> : null}
              </ul>
            </div>
          ))}
          <div className="lp-foot__col">
            <h2 className="lp-foot__head">Account</h2>
            <ul>
              <li><a className="lp-foot__a" href="/app">{user ? 'Open the estimator' : 'Sign in'}</a></li>
            </ul>
          </div>
        </nav>
        <div className="lp-foot__base">
          <span className="lp-foot__copy">© {new Date().getFullYear()} Nebula Estimator</span>
          <a className="lp-built" href={QUASAR_URL} target="_blank" rel="noopener noreferrer">
            <span>Built by</span>
            <QuasarMark style={{ height: 36 }} />
            <span className="quasar-word">QUASAR <b>DEVS</b></span>
          </a>
        </div>
      </div>
    </footer>
  );
}
