import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Shield, Mail, MapPin, ArrowRight, Check } from 'lucide-react';
import { Button } from '@/components/ui/Button';

function scrollToSection(id: string) {
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

const footerLinks = {
  Platform: [
    { label: 'Features', href: '#features', section: true },
    { label: 'Pricing', href: '#pricing', section: true },
    { label: 'Coverage', href: '#coverage', section: true },
    { label: 'Dashboard', href: '#features', section: true },
    { label: 'Reports', href: '#capabilities', section: true },
  ],
  Resources: [
    { label: 'Blog', href: '/blog', section: false },
    { label: 'Documentation', href: '/contact', section: false },
    { label: 'API Reference', href: '/contact', section: false },
    { label: 'Help Center', href: '/contact', section: false },
    { label: 'System Status', href: '/contact', section: false },
  ],
  Company: [
    { label: 'About Us', href: '/about', section: false },
    { label: 'Contact', href: '/contact', section: false },
    { label: 'Privacy Policy', href: '/privacy', section: false },
    { label: 'Terms of Service', href: '/terms', section: false },
  ],
};

const socialLinks = [
  { label: 'X (Twitter)', href: 'https://twitter.com/safetrack', icon: null },
  { label: 'LinkedIn', href: 'https://linkedin.com/company/safetrack', icon: null },
  { label: 'Facebook', href: 'https://facebook.com/safetrack', icon: null },
  { label: 'Telegram', href: 'https://t.me/safetrack', icon: null },
];

export default function Footer() {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  function handleSubscribe(e: React.FormEvent) {
    e.preventDefault();
    if (email) {
      setSubscribed(true);
      setEmail('');
    }
  }

  return (
    <footer className="bg-gray-900 dark:bg-surface-950 border-t border-gray-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-8 lg:gap-12">
          <div className="col-span-2 lg:col-span-2">
            <Link to="/" className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-safetrack-600/20 rounded-lg">
                <Shield className="w-6 h-6 text-safetrack-400" />
              </div>
              <div>
                <span className="text-xl font-bold text-white">SafeTrack</span>
                <span className="text-xl font-bold text-safetrack-400">.so</span>
              </div>
            </Link>
            <p className="text-gray-400 text-sm mb-6 max-w-sm leading-relaxed">
              Security Monitoring Intelligence System for Somalia. Real-time monitoring, verified incidents, and actionable reports for organizations operating across Somalia.
            </p>
            <div className="space-y-3">
              <div className="flex items-center gap-3 text-gray-400 text-sm">
                <MapPin className="w-4 h-4 text-safetrack-400 flex-shrink-0" />
                <span>Mogadishu, Somalia</span>
              </div>
              <div className="flex items-center gap-3 text-gray-400 text-sm">
                <Mail className="w-4 h-4 text-safetrack-400 flex-shrink-0" />
                <a href="mailto:contact@safetrack.so" className="hover:text-safetrack-400 transition-colors">contact@safetrack.so</a>
              </div>
            </div>

            {/* Social Links */}
            <div className="flex items-center gap-3 mt-6">
              {socialLinks.map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 bg-gray-800 hover:bg-safetrack-600/20 rounded-lg text-gray-400 hover:text-safetrack-400 transition-all duration-200"
                  aria-label={s.label}
                >
                  <span className="text-xs font-bold">{s.label.charAt(0)}</span>
                </a>
              ))}
            </div>
          </div>

          {Object.entries(footerLinks).map(([title, links]) => (
            <div key={title}>
              <h4 className="text-white font-semibold text-sm mb-4">{title}</h4>
              <ul className="space-y-2.5">
                {links.map((link) => (
                  <li key={link.label}>
                    {link.section ? (
                      <button
                        onClick={() => scrollToSection(link.href.replace('#', ''))}
                        className="text-gray-400 hover:text-safetrack-400 text-sm transition-colors text-left"
                      >
                        {link.label}
                      </button>
                    ) : (
                      <Link
                        to={link.href}
                        className="text-gray-400 hover:text-safetrack-400 text-sm transition-colors"
                      >
                        {link.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Newsletter */}
        <div className="mt-12 pt-8 border-t border-gray-800">
          <div className="max-w-md mx-auto text-center">
            <h4 className="text-white text-sm font-semibold mb-2">Stay Informed</h4>
            <p className="text-gray-500 text-xs mb-4">Subscribe to receive security briefings and platform updates.</p>
            {subscribed ? (
              <div className="flex items-center justify-center gap-2 text-emerald-400 text-sm">
                <Check className="w-4 h-4" /> Subscribed successfully
              </div>
            ) : (
              <form onSubmit={handleSubscribe} className="flex gap-2">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your@email.com"
                  required
                  className="flex-1 px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-safetrack-500/50 focus:border-safetrack-500"
                />
                <Button type="submit" size="sm" className="flex-shrink-0">
                  Subscribe <ArrowRight className="w-3 h-3" />
                </Button>
              </form>
            )}
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-gray-800 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-gray-500 text-xs text-center sm:text-left">
            &copy; {new Date().getFullYear()} SafeTrack. All rights reserved. | Mogadishu, Somalia
          </p>
          <p className="text-gray-600 text-xs text-center">
            Real-time intelligence. Verified incidents. Actionable reports.
          </p>
        </div>
      </div>
    </footer>
  );
}
