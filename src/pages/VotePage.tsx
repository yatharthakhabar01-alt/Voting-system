import React, { useEffect, useState } from 'react';
import { Vote, ShieldCheck, CheckCircle2, Lock, AlertCircle, ArrowRight, UserCheck, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { PublicContestant, PublicStatusResponse } from '../types';
import { MetaLoginModal } from '../components/MetaLoginModal';
import { ConfirmationModal } from '../components/ConfirmationModal';

interface VotePageProps {
  preselectedContestantId?: string;
  onNavigate: (path: string, params?: Record<string, any>) => void;
}

export const VotePage: React.FC<VotePageProps> = ({ preselectedContestantId, onNavigate }) => {
  const { user, refreshUser } = useAuth();
  const [contestants, setContestants] = useState<PublicContestant[]>([]);
  const [status, setStatus] = useState<PublicStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const [selectedContestantId, setSelectedContestantId] = useState<string | null>(
    preselectedContestantId || null
  );

  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadVoteData() {
      try {
        const [contestantsRes, statusRes] = await Promise.all([
          fetch('/api/public/contestants'),
          fetch('/api/public/status'),
        ]);

        if (contestantsRes.ok) {
          const c = await contestantsRes.json();
          setContestants(c);
          if (!selectedContestantId && c.length > 0) {
            if (preselectedContestantId) {
              const matched = c.find((item: PublicContestant) => item.id === preselectedContestantId);
              if (matched) setSelectedContestantId(matched.id);
            }
          }
        }

        if (statusRes.ok) {
          const s = await statusRes.json();
          setStatus(s);
        }
      } catch (err) {
        console.error('Failed to load vote page data:', err);
      } finally {
        setLoading(false);
      }
    }
    loadVoteData();
  }, [preselectedContestantId]);

  const selectedContestant = contestants.find((c) => c.id === selectedContestantId);

  const handleVoteSubmit = async () => {
    if (!selectedContestantId) {
      setError('Please select a contestant before submitting.');
      return;
    }

    const activeVersion = status?.activeTermsVersion || 'v1.0';

    const res = await fetch('/api/vote', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contestantId: selectedContestantId,
        termsVersion: activeVersion,
        termsAccepted: true,
      }),
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.error || 'Failed to submit vote.');
    }

    // Refresh voter status & navigate to success page
    await refreshUser();
    onNavigate('/voting-success', {
      referenceCode: data.referenceCode,
      votedAt: data.votedAt,
      contestantName: data.contestantName,
      contestantNumber: data.contestantNumber,
    });
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Title */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-semibold">
            <Vote className="w-3.5 h-3.5" />
            <span>Secure Online Voting Portal</span>
          </div>
          <h1 className="text-3xl font-extrabold text-white">Cast Your Official Vote</h1>
          <p className="text-xs text-slate-400">
            One Person = One Vote. Authenticated & Encrypted Submission.
          </p>
        </div>

        {/* Voting Status Banner */}
        {status && status.votingStatus !== 'OPEN' && (
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-amber-400 shrink-0" />
            <div>
              <strong className="block font-semibold">Voting Closed or Paused</strong>
              Current voting status is set to <strong>{status.votingStatus}</strong>. Submissions are temporarily restricted.
            </div>
          </div>
        )}

        {/* Check if Voter Already Voted */}
        {user && user.hasVoted && (
          <div className="p-6 rounded-2xl bg-emerald-950/40 border border-emerald-800/60 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h2 className="text-xl font-bold text-white">Your Vote Has Been Recorded</h2>
            <p className="text-xs text-slate-300 max-w-md mx-auto leading-relaxed">
              Your account (<strong>{user.facebookName}</strong>) has already participated in this voting program. Each authenticated account is allowed exactly one immutable vote.
            </p>
            <button
              onClick={() => onNavigate('/voting-success')}
              className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs transition-colors shadow-md"
            >
              View Vote Confirmation Record <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* 3 Step Wizard Bar */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 grid grid-cols-3 gap-2 text-center text-xs">
          <div className={`p-2.5 rounded-xl border flex items-center justify-center gap-2 font-semibold ${
            user ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-blue-600/20 text-blue-400 border-blue-500/30'
          }`}>
            {user ? <CheckCircle2 className="w-4 h-4" /> : <ShieldCheck className="w-4 h-4" />}
            <span>1. Authenticate</span>
          </div>

          <div className={`p-2.5 rounded-xl border flex items-center justify-center gap-2 font-semibold ${
            selectedContestantId ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-slate-950 text-slate-400 border-slate-800'
          }`}>
            <UserCheck className="w-4 h-4" />
            <span>2. Select Nominee</span>
          </div>

          <div className="p-2.5 rounded-xl border bg-slate-950 text-slate-400 border-slate-800 flex items-center justify-center gap-2 font-semibold">
            <Lock className="w-4 h-4" />
            <span>3. Finalize</span>
          </div>
        </div>

        {/* Step 1: Authentication Box */}
        {!user ? (
          <div className="p-8 rounded-2xl bg-slate-900 border border-slate-800 text-center space-y-4 shadow-xl">
            <div className="w-14 h-14 rounded-2xl bg-blue-600/20 border border-blue-500/30 text-blue-400 flex items-center justify-center mx-auto">
              <ShieldCheck className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <h2 className="text-xl font-bold text-slate-100">Meta/Facebook Sign In Required</h2>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                To prevent duplicate voting and guarantee One Person = One Vote, please sign in with your Meta/Facebook account before selecting a contestant.
              </p>
            </div>
            <button
              onClick={() => setShowLoginModal(true)}
              className="px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold rounded-xl text-xs shadow-lg transition-all active:scale-95 inline-flex items-center gap-2"
            >
              <ShieldCheck className="w-4 h-4" />
              Sign In to Authenticate
            </button>
          </div>
        ) : (
          /* Voter authenticated card */
          <div className="p-4 rounded-xl bg-blue-950/30 border border-blue-800/40 flex items-center justify-between text-xs">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center">
                {user.facebookName.charAt(0)}
              </div>
              <div>
                <span className="font-bold text-slate-200">{user.facebookName}</span>
                <span className="text-slate-400 block text-[11px]">
                  Verified Status: <strong className="text-emerald-400">{user.eligibilityStatus}</strong> ({user.verificationMethod})
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1 text-emerald-400 font-semibold bg-emerald-500/10 px-2.5 py-1 rounded-lg border border-emerald-500/20">
              <CheckCircle2 className="w-3.5 h-3.5" /> Ready to Vote
            </div>
          </div>
        )}

        {/* Contestant Selection List */}
        {(!user || !user.hasVoted) && (
          <div className="space-y-4">
            <h3 className="font-bold text-base text-slate-200 flex items-center justify-between">
              <span>Select Your Contestant (Only 1 Allowed)</span>
              {selectedContestant && (
                <span className="text-xs text-blue-400 font-semibold">
                  Selected: #{selectedContestant.contestantNumber} {selectedContestant.name}
                </span>
              )}
            </h3>

            {error && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs">
                {error}
              </div>
            )}

            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-24 rounded-2xl bg-slate-900 animate-pulse"></div>
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                {contestants.map((c) => {
                  const isSelected = selectedContestantId === c.id;
                  return (
                    <div
                      key={c.id}
                      onClick={() => {
                        setSelectedContestantId(c.id);
                        setError(null);
                      }}
                      className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-4 ${
                        isSelected
                          ? 'bg-blue-950/40 border-blue-500 shadow-lg shadow-blue-500/10 ring-1 ring-blue-500'
                          : 'bg-slate-900 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        <img
                          src={c.photo}
                          alt={c.name}
                          className="w-16 h-16 rounded-xl object-cover border border-slate-700 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 mb-0.5">
                            <span className="text-[11px] font-extrabold px-2 py-0.5 rounded bg-blue-600 text-white">
                              #{c.contestantNumber}
                            </span>
                            <span className="text-xs font-semibold text-blue-400 truncate">{c.category}</span>
                          </div>
                          <h4 className="font-bold text-base text-slate-100 truncate">{c.name}</h4>
                          <p className="text-xs text-slate-400 line-clamp-1">{c.description}</p>
                        </div>
                      </div>

                      {/* Custom Radio Button */}
                      <div className="shrink-0 pl-2">
                        <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${
                          isSelected ? 'border-blue-500 bg-blue-600 text-white' : 'border-slate-700 bg-slate-950'
                        }`}>
                          {isSelected && <CheckCircle2 className="w-4 h-4" />}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Bottom Proceed Button */}
            <div className="pt-4 flex items-center justify-end">
              <button
                type="button"
                onClick={() => {
                  if (!user) {
                    setShowLoginModal(true);
                  } else if (!selectedContestantId) {
                    setError('Please select a contestant first.');
                  } else {
                    setShowConfirmModal(true);
                  }
                }}
                disabled={!selectedContestantId || (status !== null && status.votingStatus !== 'OPEN')}
                className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-sm shadow-xl flex items-center justify-center gap-2 transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Vote className="w-4 h-4" />
                <span>Review & Submit Vote</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {showLoginModal && <MetaLoginModal onClose={() => setShowLoginModal(false)} />}

      {showConfirmModal && selectedContestant && (
        <ConfirmationModal
          contestant={selectedContestant}
          termsVersion={status?.activeTermsVersion || 'v1.0'}
          onClose={() => setShowConfirmModal(false)}
          onConfirm={handleVoteSubmit}
        />
      )}
    </div>
  );
};
