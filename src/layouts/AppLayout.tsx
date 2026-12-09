import { useState } from 'react';
import { NavLink, Outlet, useNavigate, Link } from 'react-router-dom';
import {
  ScanLine,
  LayoutDashboard,
  FileText,
  Target,
  TrendingUp,
  Map,
  MessagesSquare,
  History,
  Briefcase,
  BarChart3,
  User,
  Settings,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/resume', icon: FileText, label: 'Resume Analyzer' },
  { to: '/resume/history', icon: History, label: 'Resume History' },
  { to: '/job-matching', icon: Target, label: 'Job Matching' },
  { to: '/skills', icon: TrendingUp, label: 'Skill Gap Analysis' },
  { to: '/roadmap', icon: Map, label: 'Learning Roadmap' },
  { to: '/interview', icon: MessagesSquare, label: 'Interview Prep' },
  { to: '/interview/history', icon: History, label: 'Interview History' },
  { to: '/applications', icon: Briefcase, label: 'Applications' },
  { to: '/analytics', icon: BarChart3, label: 'Career Analytics' },
];

const footerNav = [
  { to: '/profile', icon: User, label: 'Profile' },
  { to: '/settings', icon: Settings, label: 'Settings' },
];

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-2.5 px-5 h-16 shrink-0">
        <div className="h-8 w-8 rounded-lg bg-electric-600 flex items-center justify-center">
          <ScanLine className="h-4 w-4 h-5 w-5 text-white" />
        </div>
        <Link to="/dashboard" className="font-display text-lg font-bold text-slate-900 dark:text-white" onClick={onNavigate}>
          CareerLens
        </Link>
      </div>
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/resume' || item.to === '/interview'}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                isActive
                  ? 'bg-electric-50 text-electric-700 dark:bg-electric-500/10 dark:text-electric-300'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-navy-800/60'
              }`
            }
          >
            <item.icon className="h-4.5 w-4.5 h-5 w-5 shrink-0" />
            {item.label}
          </NavLink>
        ))}
        <div className="pt-4 mt-4 border-t border-slate-200 dark:border-navy-800 space-y-0.5">
          {footerNav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onNavigate}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-electric-50 text-electric-700 dark:bg-electric-500/10 dark:text-electric-300'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-navy-800/60'
                }`
              }
            >
              <item.icon className="h-5 w-5 shrink-0" />
              {item.label}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}

export default function AppLayout() {
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const initials = (profile?.full_name || user?.email || 'U')
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-navy-950">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex fixed inset-y-0 left-0 w-64 bg-white dark:bg-navy-900/50 border-r border-slate-200 dark:border-navy-800 z-40">
        <SidebarContent />
      </aside>

      {/* Mobile sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 bg-white dark:bg-navy-900 shadow-xl">
            <button
              className="absolute top-4 right-4 p-1 text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
              onClick={() => setMobileOpen(false)}
              aria-label="Close menu"
            >
              <X className="h-5 w-5" />
            </button>
            <SidebarContent onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}

      <div className="lg:pl-64 flex flex-col min-h-screen">
        {/* Top bar */}
        <header className="sticky top-0 z-30 h-16 bg-white/90 dark:bg-navy-950/90 backdrop-blur border-b border-slate-200 dark:border-navy-800 flex items-center justify-between px-4 sm:px-6">
          <button
            className="lg:hidden p-2 text-slate-600 dark:text-slate-300"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="hidden lg:block" />
          <div className="flex items-center gap-3">
            <div className="relative group">
              <button className="flex items-center gap-2.5 rounded-xl px-2 py-1.5 hover:bg-slate-100 dark:hover:bg-navy-800/60 transition">
                <div className="h-8 w-8 rounded-full bg-electric-600 text-white text-xs font-bold flex items-center justify-center">
                  {initials}
                </div>
                <span className="hidden sm:block text-sm font-medium text-slate-700 dark:text-slate-200 max-w-[160px] truncate">
                  {profile?.full_name || user?.email}
                </span>
              </button>
              <div className="absolute right-0 top-full mt-1 w-52 card p-1.5 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50">
                <Link to="/profile" className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-navy-800/60">
                  <User className="h-4 w-4" /> Profile
                </Link>
                <Link to="/settings" className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-navy-800/60">
                  <Settings className="h-4 w-4" /> Settings
                </Link>
                <button
                  onClick={handleSignOut}
                  className="w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10"
                >
                  <LogOut className="h-4 w-4" /> Sign out
                </button>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 animate-fade-in">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
