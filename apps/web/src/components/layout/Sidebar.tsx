import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  AlertTriangle,
  Map,
  Shield,
  Bell,
  FileText,
  BarChart3,
  Newspaper,
  Users,
  Radio,
  Cpu,
  Settings,
  HelpCircle,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Activity,
  User,
  PanelRight,
} from 'lucide-react';
import clsx from 'clsx';
import { useAuth } from '@/contexts/AuthContext';

interface NavItem {
  label: string;
  to: string;
  icon: React.ReactNode;
  admin?: boolean;
}

const mainNav: NavItem[] = [
  { label: 'Dashboard', to: '/dashboard', icon: <LayoutDashboard className="w-4.5 h-4.5" /> },
  { label: 'Live Incidents', to: '/incidents', icon: <Activity className="w-4.5 h-4.5" /> },
  { label: 'Alerts Centre', to: '/alerts', icon: <Bell className="w-4.5 h-4.5" /> },
  { label: 'Reports', to: '/reports', icon: <FileText className="w-4.5 h-4.5" /> },
  { label: 'Analytics', to: '/analytics', icon: <BarChart3 className="w-4.5 h-4.5" /> },
  { label: 'Blog', to: '/blog', icon: <Newspaper className="w-4.5 h-4.5" /> },
  { label: 'Users', to: '/users', icon: <Users className="w-4.5 h-4.5" /> },
  { label: 'Settings', to: '/settings', icon: <Settings className="w-4.5 h-4.5" /> },
];

const adminNav: NavItem[] = [
  { label: 'Sources', to: '/sources', icon: <Radio className="w-4.5 h-4.5" />, admin: true },
  { label: 'AI Queue', to: '/search', icon: <Cpu className="w-4.5 h-4.5" />, admin: true },
];

export default function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const { user, logout } = useAuth();
  const isAdmin = user?.role?.name === 'SUPER_ADMIN' || user?.role?.name === 'ADMIN';

  return (
    <aside
      className={clsx(
        'fixed left-0 top-0 h-screen flex flex-col transition-all duration-300 z-40 bg-surface-950/80 backdrop-blur-2xl border-r border-white/5',
        collapsed ? 'w-[68px]' : 'w-[240px]',
      )}
    >
      <div className={clsx('flex items-center gap-3 px-4 h-16 shrink-0 border-b border-white/5', collapsed && 'justify-center px-0')}>
        <div className="relative">
          <div className="p-2 bg-safetrack-500/10 rounded-xl">
            <Shield className={clsx('text-safetrack-400', collapsed ? 'w-5 h-5' : 'w-5 h-5')} />
          </div>
          <div className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-success rounded-full animate-pulse" />
        </div>
        {!collapsed && (
          <div className="flex flex-col">
            <span className="text-white font-semibold text-sm tracking-tight">SafeTrack</span>
            <span className="text-safetrack-400 text-[10px] font-medium tracking-wider uppercase">Enterprise</span>
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto py-3 px-2.5 space-y-0.5 scrollbar-hide">
        <div className="px-3 pb-2">
          {!collapsed && <p className="text-[10px] font-semibold uppercase tracking-widest text-white/20">Main Menu</p>}
        </div>
        {mainNav.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              clsx(
                'nav-link',
                isActive && 'nav-link-active',
                collapsed && 'justify-center px-0',
              )
            }
          >
            <div className={clsx('flex items-center justify-center', collapsed ? 'w-9 h-9' : '')}>
              {item.icon}
            </div>
            {!collapsed && <span>{item.label}</span>}
            {item.label === 'Alerts Centre' && (
              <div className={clsx('ml-auto w-5 h-5 rounded-md bg-critical/15 text-critical text-[10px] font-bold flex items-center justify-center', collapsed && 'hidden')}>
                3
              </div>
            )}
          </NavLink>
        ))}

        {isAdmin && adminNav.length > 0 && (
          <>
            <div className={clsx('pt-3 pb-2', collapsed && 'pt-4')}>
              {!collapsed && <p className="text-[10px] font-semibold uppercase tracking-widest text-white/20 px-3">Administration</p>}
            </div>
            {adminNav.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  clsx(
                    'nav-link',
                    isActive && 'nav-link-active',
                    collapsed && 'justify-center px-0',
                  )
                }
              >
                <div className={clsx('flex items-center justify-center', collapsed ? 'w-9 h-9' : '')}>
                  {item.icon}
                </div>
                {!collapsed && <span>{item.label}</span>}
              </NavLink>
            ))}
          </>
        )}
      </div>

      <div className="border-t border-white/5 p-2.5 space-y-1">
        <NavLink
          to="/search"
          className={({ isActive }) =>
            clsx(
              'nav-link',
              isActive && 'nav-link-active',
              collapsed && 'justify-center px-0',
            )
          }
        >
          <div className={clsx('flex items-center justify-center', collapsed ? 'w-9 h-9' : '')}>
            <PanelRight className="w-4.5 h-4.5" />
          </div>
          {!collapsed && <span>Search</span>}
          {!collapsed && (
            <span className="ml-auto text-[10px] px-1.5 py-0.5 rounded bg-white/5 text-white/30 font-mono">Ctrl+K</span>
          )}
        </NavLink>

        <button
          onClick={() => { logout(); }}
          className={clsx(
            'nav-link w-full',
            collapsed && 'justify-center px-0',
          )}
        >
          <div className={clsx('flex items-center justify-center', collapsed ? 'w-9 h-9' : '')}>
            <LogOut className="w-4.5 h-4.5" />
          </div>
          {!collapsed && <span>Logout</span>}
        </button>

        <button
          onClick={() => setCollapsed((prev) => !prev)}
          className={clsx(
            'nav-link w-full text-white/30 hover:text-white/50',
            collapsed && 'justify-center px-0',
          )}
        >
          <div className={clsx('flex items-center justify-center', collapsed ? 'w-9 h-9' : '')}>
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </div>
          {!collapsed && <span className="text-xs">Collapse</span>}
        </button>
      </div>
    </aside>
  );
}