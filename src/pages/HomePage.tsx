import React, { useEffect, useState } from 'react';
import { ShieldCheck, Vote, CheckCircle2, Lock, ArrowRight, Award, Users, AlertCircle, Sparkles, FileText } from 'lucide-react';
import { PublicStatusResponse, PublicContestant } from '../types';

interface HomePageProps {
  onNavigate: (path: string) => void;
}

export const HomePage: React.FC<HomePageProps> = ({ onNavigate }) => {
  const [status, setStatus] = useState<PublicStatusResponse | null>(null);
  const [contestants, setContestants] = useState<PublicContestant[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const [statusRes, contestantsRes] = await Promise.all([
          fetch('/api/public/status'),
          fetch('/api/public/contestants'),
        ]);

        if (statusRes.ok) {
          const s = await statusRes.json();
          setStatus(s);
        }
        if (contestantsRes.ok) {
          const c = await contestantsRes.json();
          setContestants(c);
        }
      } catch (err) {
        console.error('Failed to load home page data:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-12 pb-20 px-4 sm:px-6 lg:px-8 border-b border-slate-800/80 bg-gradient-to-b from-slate-900 via-slate-950 to-slate-950">
        {/* Glow backdrop */}
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-blue-600/15 blur-[120px] rounded-full pointer-events-none"></div>

        <div className="max-w-5xl mx-auto text-center relative z-10 space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-semibold">
            <Award className="w-4 h-4" />
            <span>{status?.programTitle || 'National Public Excellence Program 2026'}</span>
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-tight">
            Cast Your Vote for <br />
            <span className="bg-gradient-to-r from-blue-400 via-indigo-300 to-purple-400 bg-clip-text text-transparent">
              Public Excellence & Leadership
            </span>
          </h1>

          <p className="max-w-2xl mx-auto text-sm sm:text-base text-slate-400 leading-relaxed">
            {status?.programSubtitle || 'Honoring Outstanding Talent & Community Impact.'} <br className="hidden sm:block" />
            Authenticated through Meta/Facebook. Strict database-level <strong>One Person = One Vote</strong> guarantee.
          </p>

          {/* Action CTAs */}
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <button
              onClick={() => onNavigate('/vote')}
              className="px-6 py-3.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-sm shadow-xl flex items-center gap-2.5 transition-all active:scale-95 group"
            >
              <Vote className="w-5 h-5 text-blue-200" />
              <span>Vote Now in Public Contest</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>

            <button
              onClick={() => onNavigate('/contestants')}
              className="px-6 py-3.5 rounded-xl bg-slate-900 border border-slate-700 hover:border-slate-600 hover:bg-slate-800 text-slate-200 font-semibold text-sm transition-all"
            >
              View Active Contestants
            </button>
          </div>

          {/* Verification Badges */}
          <div className="pt-8 flex flex-wrap items-center justify-center gap-6 text-xs text-slate-400 border-t border-slate-900">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              Meta Account Verified
            </span>
            <span className="flex items-center gap-1.5">
              <Lock className="w-4 h-4 text-blue-400" />
              Atomic Database Isolation
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-purple-400" />
              Anonymous Public Privacy
            </span>
          </div>
        </div>
      </section>

      {/* How it Works Step Cards */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
        <div className="text-center mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-100 mb-2">Voting Process & Guidelines</h2>
          <p className="text-xs sm:text-sm text-slate-400 max-w-xl mx-auto">
            Simple, secure 3-step voting flow designed for absolute data integrity.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-slate-700 transition-all space-y-3 relative group">
            <div className="w-10 h-10 rounded-xl bg-blue-600/20 border border-blue-500/30 text-blue-400 flex items-center justify-center font-bold text-sm">
              01
            </div>
            <h3 className="font-bold text-base text-slate-200 group-hover:text-blue-400 transition-colors">
              1. Authenticate Account
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Sign in with your verified Meta/Facebook account or complete the follower verification step to prove eligibility.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-slate-700 transition-all space-y-3 relative group">
            <div className="w-10 h-10 rounded-xl bg-indigo-600/20 border border-indigo-500/30 text-indigo-400 flex items-center justify-center font-bold text-sm">
              02
            </div>
            <h3 className="font-bold text-base text-slate-200 group-hover:text-indigo-400 transition-colors">
              2. Select Contestant
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Browse candidate profiles and select exactly ONE nominee. Review their achievements and contributions.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-slate-700 transition-all space-y-3 relative group">
            <div className="w-10 h-10 rounded-xl bg-purple-600/20 border border-purple-500/30 text-purple-400 flex items-center justify-center font-bold text-sm">
              03
            </div>
            <h3 className="font-bold text-base text-slate-200 group-hover:text-purple-400 transition-colors">
              3. Submit Final Vote
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Accept the Terms & Conditions and submit. Receive an official immutable Vote Reference Code immediately.
            </p>
          </div>
        </div>
      </section>

      {/* Featured Active Contestants Section */}
      <section className="py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full border-t border-slate-900">
        <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between mb-8 gap-4">
          <div>
            <div className="text-xs font-semibold text-blue-400 uppercase tracking-wider mb-1">Official Nominees</div>
            <h2 className="text-2xl font-bold text-slate-100">Active Contestants ({contestants.length})</h2>
          </div>
          <button
            onClick={() => onNavigate('/contestants')}
            className="text-xs font-semibold text-blue-400 hover:text-blue-300 flex items-center gap-1"
          >
            Browse All Nominees <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-64 rounded-2xl bg-slate-900/60 animate-pulse border border-slate-800/60"></div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {contestants.slice(0, 3).map((c) => (
              <div
                key={c.id}
                className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-lg hover:border-slate-700 transition-all flex flex-col group"
              >
                <div className="relative h-48 overflow-hidden bg-slate-950">
                  <img
                    src={c.photo}
                    alt={c.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute top-3 left-3 bg-blue-600 text-white font-black text-xs px-2.5 py-1 rounded-lg shadow-md">
                    #{c.contestantNumber}
                  </div>
                  <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
                    <span className="text-[11px] font-semibold bg-slate-900/90 backdrop-blur-md text-blue-300 border border-slate-700/80 px-2.5 py-0.5 rounded-full">
                      {c.category}
                    </span>
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <h3 className="font-bold text-lg text-slate-100 group-hover:text-blue-400 transition-colors">
                      {c.name}
                    </h3>
                    <p className="text-xs text-slate-400 mt-1 line-clamp-2 leading-relaxed">{c.description}</p>
                  </div>

                  {/* PRIVACY REQUIREMENT: NO VOTE COUNTS SHOWING */}
                  <button
                    onClick={() => onNavigate('/vote')}
                    className="w-full py-2.5 bg-slate-800 hover:bg-blue-600 text-slate-200 hover:text-white font-bold rounded-xl text-xs transition-colors flex items-center justify-center gap-1.5"
                  >
                    <Vote className="w-3.5 h-3.5" />
                    Select & Vote
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Rules Notice Callout */}
      <section className="py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
        <div className="p-6 rounded-2xl bg-gradient-to-r from-blue-950/40 via-indigo-950/40 to-slate-900 border border-blue-900/40 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-1 text-center md:text-left">
            <h3 className="font-bold text-base text-slate-100 flex items-center justify-center md:justify-start gap-2">
              <FileText className="w-4 h-4 text-blue-400" />
              Review Official Terms & Rules
            </h3>
            <p className="text-xs text-slate-400 max-w-xl">
              Voting rules, eligibility standards, and immutable database record specifications are published in full compliance with program regulations.
            </p>
          </div>
          <button
            onClick={() => onNavigate('/terms')}
            className="px-5 py-2.5 bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/30 rounded-xl font-semibold text-xs transition-colors shrink-0"
          >
            Read Terms & Conditions
          </button>
        </div>
      </section>
    </div>
  );
};
