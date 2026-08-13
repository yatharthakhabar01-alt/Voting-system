import React, { useState } from 'react';
import { Vote, CheckCircle2, ShieldCheck, UserCheck, LogOut, Lock, Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { MetaLoginModal } from './MetaLoginModal';

interface HeaderProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  statusText?: string;
}

export const Header: React.FC<HeaderProps> = ({ currentPath, onNavigate, statusText = 'OPEN' }) => {
  const { user, logout } = useAuth();
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { path: '/', label: 'Overview' },
    { path: '/contestants', label: 'Contestants' },
    { path: '/vote', label: 'Vote Portal' },
    { path: '/terms', label: 'Terms & Rules' },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 bg-slate-900/95 backdrop-blur-md border-b border-slate-800 text-white shadow-xl">
        {/* Top Announcement Bar */}
        <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-purple-700 py-1 px-4 text-xs font-medium text-center text-white/95 flex items-center justify-center gap-2">
          <ShieldCheck className="w-3.5 h-3.5 text-blue-200" />
          <span>Official Public Voting Portal — Strict 1 Person = 1 Vote Security Enforced</span>
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse ml-1"></span>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {/* Logo & Title */}
          <div
            onClick={() => onNavigate('/')}
            className="flex items-center gap-3 cursor-pointer group select-none"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center shadow-md group-hover:scale-105 transition-transform">
              <Vote className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="font-bold text-lg text-slate-100 tracking-tight group-hover:text-blue-400 transition-colors flex items-center gap-2">
                Excellence Awards 2026
                <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                  statusText === 'OPEN'
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                    : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                }`}>
                  {statusText}
                </span>
              </span>
              <p className="text-[11px] text-slate-400 -mt-1 hidden sm:block">Public Choice Voting System</p>
            </div>
          </div>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => {
              const active = currentPath === item.path;
              return (
                <button
                  key={item.path}
                  onClick={() => onNavigate(item.path)}
                  className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-all ${
                    active
                      ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Right Action / Voter Status */}
          <div className="hidden sm:flex items-center gap-3">
            {user ? (
              <div className="flex items-center gap-2.5 bg-slate-800/80 border border-slate-700/80 rounded-xl px-3 py-1.5">
                <div className="w-7 h-7 rounded-full bg-blue-600/30 border border-blue-500/40 flex items-center justify-center text-blue-400 text-xs font-bold">
                  {user.facebookName.charAt(0)}
                </div>
                <div className="text-left">
                  <p className="text-xs font-semibold text-slate-200 leading-tight max-w-[120px] truncate">
                    {user.facebookName}
                  </p>
                  <div className="flex items-center gap-1">
                    {user.hasVoted ? (
                      <span className="text-[10px] font-medium text-emerald-400 flex items-center gap-0.5">
                        <CheckCircle2 className="w-2.5 h-2.5" /> Voted
                      </span>
                    ) : (
                      <span className="text-[10px] font-medium text-blue-400 flex items-center gap-0.5">
                        <UserCheck className="w-2.5 h-2.5" /> Eligible
                      </span>
                    )}
                  </div>
                </div>
                <button
                  onClick={logout}
                  title="Logout"
                  className="ml-1 p-1 text-slate-400 hover:text-red-400 hover:bg-slate-700/50 rounded-lg transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setShowLoginModal(true)}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:from-blue-500 hover:to-indigo-500 shadow-md transition-all active:scale-95"
              >
                <ShieldCheck className="w-4 h-4" />
                Meta Sign In
              </button>
            )}

          </div>

          {/* Mobile menu trigger */}
          <div className="flex sm:hidden items-center gap-2">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-slate-300 hover:bg-slate-800 rounded-lg"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown */}
        {mobileMenuOpen && (
          <div className="sm:hidden border-t border-slate-800 bg-slate-900 px-4 pt-2 pb-4 space-y-2">
            {navItems.map((item) => (
              <button
                key={item.path}
                onClick={() => {
                  onNavigate(item.path);
                  setMobileMenuOpen(false);
                }}
                className={`block w-full text-left px-3 py-2 rounded-lg text-sm font-medium ${
                  currentPath === item.path ? 'bg-blue-600/20 text-blue-400' : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                {item.label}
              </button>
            ))}

            <div className="pt-2 border-t border-slate-800 flex items-center justify-between">
              {user ? (
                <div className="flex items-center justify-between w-full">
                  <span className="text-xs text-slate-300 font-medium truncate">{user.facebookName}</span>
                  <button onClick={logout} className="text-xs text-red-400 font-semibold px-2 py-1 bg-red-950/30 rounded">
                    Sign Out
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => {
                    setShowLoginModal(true);
                    setMobileMenuOpen(false);
                  }}
                  className="w-full py-2 bg-blue-600 text-white rounded-lg text-xs font-semibold"
                >
                  Sign In with Meta
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      {showLoginModal && <MetaLoginModal onClose={() => setShowLoginModal(false)} />}
    </>
  );
};
