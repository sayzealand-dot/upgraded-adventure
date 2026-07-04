import { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Bell,
  Search,
  Moon,
  Sun,
  ChevronDown,
  LogOut,
  User,
  Settings,
  Command,
  Clock,
  RefreshCw,
  Plus,
  AlertTriangle,
  FileText,
} from 'lucide-react';
import clsx from 'clsx';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';

export default function Header() {
  const { user, logout, socket } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();

  const [notifCount, setNotifCount] = useState(0);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [time, setTime] = useState(new Date());
  const [quickActionsOpen, setQuickActionsOpen] = useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const quickActionsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!socket) return;
    const handleNotif = () => setNotifCount(prev => prev + 1);
    socket.on('notification', handleNotif);
    return () => { socket.off('notification', handleNotif); };
  }, [socket]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setDropdownOpen(false);
        setNotifOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (searchOpen && searchRef.current) {
      searchRef.current.focus();
    }
  }, [searchOpen]);

  const handleClickOutside = useCallback((e: MouseEvent, ref: React.RefObject<HTMLDivElement | null>, setter: (v: boolean) => void) => {
    if (ref.current && !ref.current.contains(e.target as Node)) {
      setter(false);
    }
  }, []);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      handleClickOutside(e, dropdownRef, setDropdownOpen);
      handleClickOutside(e, notifRef, setNotifOpen);
      handleClickOutside(e, quickActionsRef, setQuickActionsOpen);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [handleClickOutside]);

  const userInitials = user
    ? `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase()
    : '??';

  const getGreeting = () => {
    const h = time.getHours();
    if (h < 12) return 'Good morning';
    if (h < 18) return 'Good afternoon';
    return 'Good evening';
  };

  const formatTime = () => {
    return time.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };

  return (
    <>
      <header className="h-16 flex items-center justify-between px-5 shrink-0 border-b border-white/5 bg-surface-950/40 backdrop-blur-2xl">
        <div className="flex items-center gap-4">
          <button
            onClick={() => setSearchOpen(true)}
            className="flex items-center gap-3 px-4 py-2 rounded-xl bg-white/5 border border-white/5 text-surface-400 hover:text-white hover:bg-white/[0.07] hover:border-white/10 transition-all w-72 text-sm"
          >
            <Search className="w-4 h-4 shrink-0" />
            <span className="text-surface-500">Search incidents, reports...</span>
            <div className="ml-auto flex items-center gap-1 text-[10px] font-mono text-white/20">
              <Command className="w-3 h-3" />
              <span>K</span>
            </div>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/[0.03] border border-white/5">
            <Clock className="w-3.5 h-3.5 text-safetrack-400" />
            <span className="text-xs font-mono text-white/60 tabular-nums">{formatTime()}</span>
          </div>

          <button
            onClick={toggleTheme}
            className="p-2 rounded-xl text-white/40 hover:text-white hover:bg-white/5 transition-all"
          >
            {theme === 'dark' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          </button>

          <div className="relative" ref={quickActionsRef}>
            <button
              onClick={() => setQuickActionsOpen(prev => !prev)}
              className="p-2 rounded-xl text-white/40 hover:text-white hover:bg-white/5 transition-all"
            >
              <Plus className="w-4 h-4" />
            </button>
            {quickActionsOpen && (
              <div className="absolute right-0 top-full mt-2 w-48 bg-surface-850 border border-white/10 rounded-2xl shadow-2xl shadow-black/40 overflow-hidden backdrop-blur-2xl">
                <div className="px-4 py-2.5 border-b border-white/5">
                  <p className="text-xs font-semibold text-white/40 uppercase tracking-wider">Quick Actions</p>
                </div>
                <div className="py-1">
                  <Link to="/incidents/new" onClick={() => setQuickActionsOpen(false)} className="flex items-center gap-3 px-4 py-2.5 text-sm text-white/70 hover:text-white hover:bg-white/5 transition-all">
                    <AlertTriangle className="w-4 h-4 text-orange-400" />
                    New Incident
                  </Link>
                  <button onClick={() => { setQuickActionsOpen(false); }} className="flex items-center gap-3 w-full px-4 py-2.5 text-sm text-white/70 hover:text-white hover:bg-white/5 transition-all">
                    <FileText className="w-4 h-4 text-safetrack-400" />
                    Generate Report
                  </button>
                  <button onClick={() => { setQuickActionsOpen(false); }} className="flex items-center gap-3 w-full px-4 py-2.5 text-sm text-white/70 hover:text-white hover:bg-white/5 transition-all">
                    <RefreshCw className="w-4 h-4 text-green-400" />
                    Sync Sources
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="relative" ref={notifRef}>
            <button
              onClick={() => setNotifOpen(prev => !prev)}
              className="relative p-2 rounded-xl text-white/40 hover:text-white hover:bg-white/5 transition-all"
            >
              <Bell className="w-4.5 h-4.5" />
              {notifCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 flex items-center justify-center w-4.5 h-4.5 text-[10px] font-bold text-white bg-critical rounded-full ring-2 ring-surface-950">
                  {notifCount > 9 ? '9+' : notifCount}
                </span>
              )}
            </button>
            {notifOpen && (
              <div className="absolute right-0 top-full mt-2 w-80 bg-surface-850 border border-white/10 rounded-2xl shadow-2xl shadow-black/40 overflow-hidden backdrop-blur-2xl">
                <div className="px-4 py-3 border-b border-white/5 flex items-center justify-between">
                  <p className="text-sm font-semibold text-white">Notifications</p>
                  <button
                    onClick={() => setNotifCount(0)}
                    className="text-xs text-safetrack-400 hover:text-safetrack-300 font-medium"
                  >
                    Mark all read
                  </button>
                </div>
                <div className="max-h-80 overflow-y-auto">
                  {notifCount === 0 ? (
                    <div className="px-4 py-8 text-center">
                      <Bell className="w-8 h-8 text-white/10 mx-auto mb-2" />
                      <p className="text-sm text-white/30">No new notifications</p>
                    </div>
                  ) : (
                    Array.from({ length: notifCount }).map((_, i) => (
                      <div key={i} className="px-4 py-3 hover:bg-white/[0.02] border-b border-white/5 transition-colors">
                        <p className="text-sm text-white/80 font-medium">New alert #{i + 1}</p>
                        <p className="text-xs text-white/40 mt-0.5">Critical incident reported</p>
                        <p className="text-[10px] text-white/20 mt-1">Just now</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="w-px h-6 bg-white/5 mx-1" />

          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setDropdownOpen(prev => !prev)}
              className="flex items-center gap-2.5 p-1.5 pr-3 rounded-xl hover:bg-white/5 transition-all"
            >
              <div className="w-7 h-7 rounded-lg bg-safetrack-500/15 flex items-center justify-center text-xs font-semibold text-safetart-400">
                {user?.avatarUrl ? (
                  <img src={user.avatarUrl} alt="" className="w-7 h-7 rounded-lg object-cover" />
                ) : (
                  <span className="text-safetrack-400 text-[11px]">{userInitials}</span>
                )}
              </div>
              <div className="text-left hidden sm:block">
                <p className="text-xs font-medium text-white leading-tight">{user?.firstName} {user?.lastName}</p>
                <p className="text-[10px] text-white/30 leading-tight">{user?.role?.name?.replace(/_/g, ' ')}</p>
              </div>
              <ChevronDown className="w-3 h-3 text-white/30" />
            </button>

            {dropdownOpen && (
              <div className="absolute right-0 top-full mt-2 w-56 bg-surface-850 border border-white/10 rounded-2xl shadow-2xl shadow-black/40 overflow-hidden backdrop-blur-2xl">
                <div className="px-4 py-3 border-b border-white/5">
                  <p className="text-sm font-medium text-white truncate">
                    {user?.firstName} {user?.lastName}
                  </p>
                  <p className="text-xs text-white/40 truncate">{user?.email}</p>
                </div>
                <div className="py-1">
                  <Link to="/users" onClick={() => setDropdownOpen(false)} className="flex items-center gap-3 px-4 py-2.5 text-sm text-white/70 hover:text-white hover:bg-white/5 transition-all">
                    <User className="w-4 h-4" />
                    Profile
                  </Link>
                  <Link to="/settings" onClick={() => setDropdownOpen(false)} className="flex items-center gap-3 px-4 py-2.5 text-sm text-white/70 hover:text-white hover:bg-white/5 transition-all">
                    <Settings className="w-4 h-4" />
                    Settings
                  </Link>
                </div>
                <div className="border-t border-white/5 py-1">
                  <button
                    onClick={() => { setDropdownOpen(false); logout(); }}
                    className="flex items-center gap-3 w-full px-4 py-2.5 text-sm text-white/50 hover:text-critical hover:bg-white/5 transition-all"
                  >
                    <LogOut className="w-4 h-4" />
                    Logout
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {searchOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh]" onClick={() => setSearchOpen(false)}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
          <div
            className="relative w-full max-w-2xl bg-surface-850 border border-white/10 rounded-2xl shadow-2xl shadow-black/50 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 px-4 py-3 border-b border-white/5">
              <Search className="w-5 h-5 text-white/30 shrink-0" />
              <input
                ref={searchRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search incidents, reports, users..."
                className="flex-1 bg-transparent text-white text-sm placeholder:text-white/30 outline-none"
              />
              <div className="flex items-center gap-1 text-[10px] text-white/20">
                <Command className="w-3 h-3" />
                <span>K</span>
              </div>
            </div>
            {searchQuery && (
              <div className="max-h-72 overflow-y-auto p-2">
                <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-white/5 cursor-pointer transition-all">
                  <AlertTriangle className="w-4 h-4 text-orange-400" />
                  <div>
                    <p className="text-sm text-white/80">Security breach at Mogadishu port</p>
                    <p className="text-xs text-white/30">Incident · Just now</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-white/5 cursor-pointer transition-all">
                  <FileText className="w-4 h-4 text-safetrack-400" />
                  <div>
                    <p className="text-sm text-white/80">Weekly Security Report</p>
                    <p className="text-xs text-white/30">Report · 2 hours ago</p>
                  </div>
                </div>
              </div>
            )}
            {!searchQuery && (
              <div className="p-4 text-center">
                <p className="text-sm text-white/20">Type to search across all data</p>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}