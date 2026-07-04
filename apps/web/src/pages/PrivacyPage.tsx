import { Link } from 'react-router-dom';
import { Shield } from 'lucide-react';

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-surface-950">
      <nav className="border-b border-surface-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link to="/" className="flex items-center gap-3">
              <div className="p-2 bg-safetrack-600/20 rounded-lg">
                <Shield className="w-6 h-6 text-safetrack-400" />
              </div>
              <span className="text-xl font-bold text-white">
                SafeTrack<span className="text-safetrack-400">Enterprise</span>
              </span>
            </Link>
            <Link to="/" className="text-surface-400 hover:text-white text-sm font-medium">Back to Home</Link>
          </div>
        </div>
      </nav>
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-4xl font-bold text-white mb-6">Privacy Policy</h1>
          <div className="prose prose-invert max-w-none text-surface-400 space-y-6">
            <p>Last updated: {new Date().getFullYear()}</p>
            <h2 className="text-white text-xl font-semibold">1. Information We Collect</h2>
            <p>We collect information you provide directly to us, including name, email address, and organization details when you create an account or contact us.</p>
            <h2 className="text-white text-xl font-semibold">2. How We Use Your Information</h2>
            <p>We use the information we collect to provide, maintain, and improve our services, to communicate with you, and to protect our platform.</p>
            <h2 className="text-white text-xl font-semibold">3. Data Security</h2>
            <p>We implement appropriate technical and organizational measures to protect your personal information against unauthorized access, alteration, disclosure, or destruction.</p>
            <h2 className="text-white text-xl font-semibold">4. Contact Us</h2>
            <p>If you have any questions about this Privacy Policy, please contact us at privacy@safetrack.io.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
