import { Link } from 'react-router-dom';
import { Shield, Mail, Phone, MapPin, Send } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useState, type FormEvent } from 'react';

export default function ContactPage() {
  const [submitted, setSubmitted] = useState(false);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitted(true);
  }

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
          <h1 className="text-4xl font-bold text-white mb-4">Contact Us</h1>
          <p className="text-surface-400 text-lg mb-12">Have questions? We'd love to hear from you.</p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
            <div className="bg-surface-900 border border-surface-800 rounded-xl p-6 text-center">
              <Mail className="w-6 h-6 text-safetrack-400 mx-auto mb-3" />
              <h3 className="text-white font-medium mb-1">Email</h3>
              <p className="text-surface-400 text-sm">contact@safetrack.io</p>
            </div>
            <div className="bg-surface-900 border border-surface-800 rounded-xl p-6 text-center">
              <Phone className="w-6 h-6 text-safetrack-400 mx-auto mb-3" />
              <h3 className="text-white font-medium mb-1">Phone</h3>
              <p className="text-surface-400 text-sm">+1 (555) 123-4567</p>
            </div>
            <div className="bg-surface-900 border border-surface-800 rounded-xl p-6 text-center">
              <MapPin className="w-6 h-6 text-safetrack-400 mx-auto mb-3" />
              <h3 className="text-white font-medium mb-1">Location</h3>
              <p className="text-surface-400 text-sm">San Francisco, CA</p>
            </div>
          </div>

          <Card className="max-w-2xl mx-auto">
            <h2 className="text-xl font-semibold text-white mb-6">Send us a Message</h2>
            {submitted ? (
              <div className="text-center py-8">
                <Send className="w-12 h-12 text-safetrack-400 mx-auto mb-4" />
                <h3 className="text-white text-lg font-medium mb-2">Message Sent!</h3>
                <p className="text-surface-400">We'll get back to you as soon as possible.</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-surface-300 mb-1.5">Name</label>
                    <input className="input w-full" placeholder="Your name" required />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-surface-300 mb-1.5">Email</label>
                    <input type="email" className="input w-full" placeholder="you@company.com" required />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-surface-300 mb-1.5">Subject</label>
                  <input className="input w-full" placeholder="How can we help?" required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-surface-300 mb-1.5">Message</label>
                  <textarea className="input w-full h-32 resize-none" placeholder="Tell us more..." required />
                </div>
                <Button type="submit" className="w-full">Send Message</Button>
              </form>
            )}
          </Card>
        </div>
      </section>
    </div>
  );
}
