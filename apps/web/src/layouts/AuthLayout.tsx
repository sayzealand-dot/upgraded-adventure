import { Outlet } from 'react-router-dom';
import { Shield } from 'lucide-react';

export default function AuthLayout() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-surface-950 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-safetrack-950/50 via-surface-950 to-surface-950" />
      <div className="absolute top-20 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-safetrack-500/10 rounded-full blur-3xl" />
      <div className="relative z-10 flex flex-col items-center mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-3 bg-safetrack-600/20 rounded-xl">
            <Shield className="w-8 h-8 text-safetrack-400" />
          </div>
          <h1 className="text-3xl font-bold text-white tracking-tight">
            SafeTrack<span className="text-safetrack-400">Enterprise</span>
          </h1>
        </div>
        <p className="text-surface-400 text-sm">Security Intelligence Platform</p>
      </div>
      <div className="relative z-10 w-full max-w-md">
        <Outlet />
      </div>
    </div>
  );
}
