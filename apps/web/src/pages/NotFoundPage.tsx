import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { Home } from 'lucide-react';

export default function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-surface-950 flex items-center justify-center p-4">
      <div className="text-center">
        <h1 className="text-8xl font-bold text-safetrack-500 mb-4">404</h1>
        <h2 className="text-2xl font-semibold text-white mb-2">Page Not Found</h2>
        <p className="text-surface-400 max-w-md mx-auto mb-8">
          The page you&apos;re looking for doesn&apos;t exist.
        </p>
        <Button variant="primary" size="lg" onClick={() => navigate('/dashboard')}>
          <Home className="w-4 h-4" />
          Back to Dashboard
        </Button>
      </div>
    </div>
  );
}
