import React, { useState } from 'react';
import {
  BarChart3,
  Users,
  Vote,
  UserCheck,
  ShieldAlert,
  FileText,
  Settings,
  History,
  TestTube2,
  LogOut,
  Lock,
  Menu,
  X,
  ShieldCheck,
} from 'lucide-react';
import { useAdminAuth } from '../../context/AdminAuthContext';

interface AdminLayoutProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  children: React.ReactNode;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({ currentPath, onNavigate, children }) => {
  const { admin, logoutAdmin } = useAdminAuth();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const menuItems = [
    { path: '/admin/dashboard', label: 'Dashboard', icon: BarChart3 },
    { path: '/admin/contestants', label: 'Contestants', icon: Users },
    { path: '/admin/votes', label: 'Recorded Votes', icon: Vote },
    { path: '/admin/voters', label: 'Registered Voters', icon: UserCheck },
    { path: '/admin/terms', label: 'Terms & Conditions', icon: FileText },
    { path: '/admin/settings', label: 'System Settings', icon: Settings },
    { path: '/admin/audit-logs', label: 'Security Audit Logs', icon: History },
    { path: '/admin/test-runner', label: 'Security Test Suite', icon: TestTube2 },
  ];

  // Restricted to SUPER_ADMIN
  if (admin?.role === 'SUPER_ADMIN') {
    menuItems.splice(4, 0, { path: '/admin/moderators', label: 'Moderators & Roles', icon: ShieldAlert });
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col md:flex-row">
      {/* Mobile Top Nav */}
      <div className="md:hidden bg-slate-900 border-b border-slate-800 p-4 flex items-center justify-between sticky top-0 z-40">
        <div className="flex items-center gap-2 font-bold text-sm text-white">
          <ShieldCheck className="w-5 h-5 text-blue-500" />
          <span>Admin Portal</span>
        </div>
        <button
          onClick={() => setMobileSidebarOpen(!mobileSidebarOpen)}
          className="p-2 text-slate-400 hover:text-white"
        >
          {mobileSidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Sidebar Navigation */}
      <aside
        className={`fixed md:sticky top-0 left-0 bottom-0 z-30 w-64 bg-slate-900 border-r border-slate-800/80 flex flex-col justify-between transition-transform duration-200 ${
          mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <div>
          {/* Logo */}
          <div className="p-5 border-b border-slate-800/80 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400 font-bold">
                <Lock className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-bold text-sm text-white leading-tight">Voting Admin</h2>
                <p className="text-[11px] text-slate-400">Security Control Panel</p>
              </div>
            </div>
          </div>

          {/* Nav Menu */}
          <nav className="p-3 space-y-1">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const active = currentPath === item.path;
              return (
                <button
                  key={item.path}
                  onClick={() => {
                    onNavigate(item.path);
                    setMobileSidebarOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                    active
                      ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Footer Admin Profile */}
        <div className="p-4 border-t border-slate-800/80 bg-slate-950/60 space-y-3">
          <div className="flex items-center justify-between">
            <div className="min-w-0">
              <span className="font-bold text-xs text-white block truncate">{admin?.name}</span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20 inline-block uppercase mt-0.5">
                {admin?.role}
              </span>
            </div>
            <button
              onClick={logoutAdmin}
              className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded-lg transition-colors"
              title="Sign Out Admin"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>

          <button
            onClick={() => onNavigate('/')}
            className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-[11px] font-semibold transition-colors flex items-center justify-center gap-1.5"
          >
            ← Public Website
          </button>
        </div>
      </aside>

      {/* Main Admin Page Content */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 min-w-0 overflow-y-auto">{children}</main>
    </div>
  );
};
