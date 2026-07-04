import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Mail, ArrowLeft } from 'lucide-react';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    // Simulate API call
    await new Promise((r) => setTimeout(r, 1000));
    setLoading(false);
    setSent(true);
  }

  return (
    <Card className="w-full">
      <div className="text-center mb-6">
        <CardTitle className="text-2xl">Reset Password</CardTitle>
        <p className="text-surface-400 text-sm mt-1">
          {sent ? 'Check your email for reset instructions' : "Enter your email and we'll send you reset instructions"}
        </p>
      </div>

      {sent ? (
        <div className="text-center py-4">
          <div className="p-3 bg-safetrack-500/10 rounded-full w-fit mx-auto mb-4">
            <Mail className="w-6 h-6 text-safetrack-400" />
          </div>
          <p className="text-surface-300 text-sm mb-6">
            If an account exists with that email, you will receive password reset instructions.
          </p>
          <Link to="/login" className="text-safetrack-400 hover:text-safetrack-300 text-sm font-medium inline-flex items-center gap-1">
            <ArrowLeft className="w-4 h-4" /> Back to Login
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-surface-300 mb-1.5">Email</label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-500" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input pl-10 w-full"
                placeholder="you@company.com"
                required
              />
            </div>
          </div>
          <Button type="submit" isLoading={loading} className="w-full">
            Send Reset Instructions
          </Button>
        </form>
      )}

      <p className="text-center text-surface-400 text-sm mt-6">
        <Link to="/login" className="text-safetrack-400 hover:text-safetrack-300 font-medium inline-flex items-center gap-1">
          <ArrowLeft className="w-4 h-4" /> Back to Login
        </Link>
      </p>
    </Card>
  );
}
