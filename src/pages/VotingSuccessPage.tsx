import React from 'react';
import { CheckCircle2, ShieldCheck, Lock, Award, Share2, ArrowRight } from 'lucide-react';

interface VotingSuccessPageProps {
  referenceCode?: string;
  votedAt?: string;
  contestantName?: string;
  contestantNumber?: number;
  onNavigate: (path: string) => void;
}

export const VotingSuccessPage: React.FC<VotingSuccessPageProps> = ({
  referenceCode,
  votedAt,
  contestantName,
  contestantNumber,
  onNavigate,
}) => {
  const refCode = referenceCode || `VOTE-2026-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
  const timestamp = votedAt ? new Date(votedAt).toLocaleString() : new Date().toLocaleString();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4 py-16">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-xl w-full p-8 text-center space-y-6 shadow-2xl relative overflow-hidden">
        {/* Glow header */}
        <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-emerald-500 via-teal-500 to-blue-500"></div>

        {/* Animated Checkmark Icon */}
        <div className="w-20 h-20 rounded-full bg-emerald-500/20 border-2 border-emerald-500/40 text-emerald-400 flex items-center justify-center mx-auto shadow-lg animate-in zoom-in-50 duration-300">
          <CheckCircle2 className="w-10 h-10" />
        </div>

        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Vote Recorded in Database</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">Your vote has been successfully recorded.</h1>
          <p className="text-xs sm:text-sm text-slate-400 max-w-md mx-auto">
            Thank you for participating in the official 2026 Public Choice Contest.
          </p>
        </div>

        {/* Official Reference Receipt Card */}
        <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800 text-left space-y-3 font-mono text-xs shadow-inner">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <span className="text-slate-400 font-sans text-[11px] font-semibold uppercase">Official Vote Reference</span>
            <span className="text-emerald-400 font-bold tracking-wider text-sm">{refCode}</span>
          </div>

          <div className="grid grid-cols-2 gap-3 text-[11px]">
            <div>
              <span className="text-slate-500 block font-sans">Timestamp</span>
              <span className="text-slate-200">{timestamp}</span>
            </div>

            <div>
              <span className="text-slate-500 block font-sans">Security Standard</span>
              <span className="text-blue-400 font-semibold font-sans">1 Account = 1 Vote</span>
            </div>

            {contestantName && (
              <div className="col-span-2 pt-2 border-t border-slate-900">
                <span className="text-slate-500 block font-sans">Candidate Selected</span>
                <span className="text-slate-100 font-bold font-sans text-sm">
                  #{contestantNumber} {contestantName}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Immutable Notice */}
        <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 text-slate-400 text-xs flex items-center justify-center gap-2">
          <Lock className="w-4 h-4 text-blue-400 shrink-0" />
          <span>Your vote is final and cannot be changed or edited.</span>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <button
            onClick={() => onNavigate('/contestants')}
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs transition-colors"
          >
            Explore All Nominees
          </button>

          <button
            onClick={() => onNavigate('/')}
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-md transition-all flex items-center justify-center gap-1.5"
          >
            Return to Homepage <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
