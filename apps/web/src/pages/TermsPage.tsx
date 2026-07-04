import { Link } from 'react-router-dom';
import { Shield } from 'lucide-react';

export default function TermsPage() {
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
          <h1 className="text-4xl font-bold text-white mb-6">Terms of Service</h1>
          <div className="prose prose-invert max-w-none text-surface-400 space-y-6">
            <p>Last updated: {new Date().getFullYear()}</p>
            <h2 className="text-white text-xl font-semibold">1. Acceptance of Terms</h2>
            <p>By accessing or using SafeTrack Enterprise, you agree to be bound by these Terms of Service.</p>
            <h2 className="text-white text-xl font-semibold">2. Description of Service</h2>
            <p>SafeTrack Enterprise provides a security intelligence platform for threat detection, incident management, and analytics.</p>
            <h2 className="text-white text-xl font-semibold">3. User Responsibilities</h2>
            <p>You are responsible for maintaining the confidentiality of your account credentials and for all activities under your account.</p>
            <h2 className="text-white text-xl font-semibold">4. Limitations of Liability</h2>
            <p>SafeTrack Enterprise shall not be liable for any indirect, incidental, special, or consequential damages arising from your use of the service.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
