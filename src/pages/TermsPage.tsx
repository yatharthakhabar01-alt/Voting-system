import React, { useEffect, useState } from 'react';
import { ShieldCheck, FileText, Download, Printer, CheckCircle2 } from 'lucide-react';
import { Terms } from '../types';

export const TermsPage: React.FC = () => {
  const [terms, setTerms] = useState<Terms | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchTerms() {
      try {
        const res = await fetch('/api/public/terms');
        if (res.ok) {
          const data = await res.json();
          setTerms(data);
        }
      } catch (err) {
        console.error('Failed to load terms:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchTerms();
  }, []);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-semibold">
            <FileText className="w-3.5 h-3.5" />
            <span>Official Legal Rules</span>
          </div>
          <h1 className="text-3xl font-extrabold text-white">Terms & Conditions</h1>
          <p className="text-xs text-slate-400">
            Official regulations governing voting, account verification, and database security.
          </p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6 shadow-xl">
          {/* Header Info Bar */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-6 border-b border-slate-800 gap-4">
            <div>
              <span className="text-xs font-semibold text-blue-400 uppercase tracking-wider block">Active Version</span>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-xl font-bold text-slate-100">{terms?.version || 'v1.0'}</span>
                <span className="text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-full font-semibold">
                  Published & Active
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handlePrint}
                className="px-3.5 py-2 bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Document</span>
              </button>
            </div>
          </div>

          {/* Terms Text Content */}
          {loading ? (
            <div className="space-y-4 animate-pulse">
              <div className="h-4 bg-slate-800 rounded w-3/4"></div>
              <div className="h-4 bg-slate-800 rounded w-full"></div>
              <div className="h-4 bg-slate-800 rounded w-5/6"></div>
            </div>
          ) : (
            <div className="prose prose-invert max-w-none text-xs sm:text-sm text-slate-300 whitespace-pre-wrap leading-relaxed font-sans bg-slate-950 p-6 rounded-xl border border-slate-800/80">
              {terms?.content}
            </div>
          )}

          {/* Key Takeaways Highlights */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-800">
            <div className="p-4 rounded-xl bg-blue-950/20 border border-blue-900/30 text-xs space-y-1">
              <div className="font-bold text-blue-300 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-blue-400" /> Strictly 1 Vote Per Person
              </div>
              <p className="text-slate-400 text-[11px]">
                Enforced by database unique constraints and Meta profile authentication. Duplicate attempts are blocked.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-purple-950/20 border border-purple-900/30 text-xs space-y-1">
              <div className="font-bold text-purple-300 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-purple-400" /> Immutable Vote Submissions
              </div>
              <p className="text-slate-400 text-[11px]">
                Once a vote is recorded, it cannot be modified, edited, or transferred under any circumstances.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
