import { Link } from 'react-router-dom';
import { Shield, Target, Eye, Heart } from 'lucide-react';

export default function AboutPage() {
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
          <h1 className="text-4xl font-bold text-white mb-6">About SafeTrack Enterprise</h1>
          <p className="text-surface-400 text-lg mb-12">
            We are on a mission to empower security teams with the tools they need to protect their organizations from emerging threats.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-16">
            <div className="bg-surface-900 border border-surface-800 rounded-xl p-6">
              <Target className="w-8 h-8 text-safetrack-400 mb-4" />
              <h3 className="text-xl font-semibold text-white mb-2">Our Mission</h3>
              <p className="text-surface-400">To provide enterprise-grade security intelligence that makes threat detection and response accessible to organizations of all sizes.</p>
            </div>
            <div className="bg-surface-900 border border-surface-800 rounded-xl p-6">
              <Eye className="w-8 h-8 text-safetrack-400 mb-4" />
              <h3 className="text-xl font-semibold text-white mb-2">Our Vision</h3>
              <p className="text-surface-400">A world where every organization has the visibility and tools needed to stay ahead of security threats.</p>
            </div>
          </div>

          <div className="bg-surface-900 border border-surface-800 rounded-xl p-8">
            <h2 className="text-2xl font-bold text-white mb-4">Our Story</h2>
            <p className="text-surface-400 leading-relaxed mb-4">
              Founded by security professionals who experienced firsthand the challenges of managing security incidents at scale, SafeTrack Enterprise was built to solve real-world problems.
            </p>
            <p className="text-surface-400 leading-relaxed">
              Today, our platform helps security teams worldwide detect, analyze, and respond to threats more efficiently, reducing response times and improving security posture.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
