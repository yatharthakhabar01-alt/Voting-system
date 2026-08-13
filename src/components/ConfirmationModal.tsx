import React, { useState } from 'react';
import { ShieldAlert, CheckCircle2, Lock, X, AlertTriangle } from 'lucide-react';
import { PublicContestant } from '../types';

interface ConfirmationModalProps {
  contestant: PublicContestant;
  termsVersion: string;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}

export const ConfirmationModal: React.FC<ConfirmationModalProps> = ({
  contestant,
  termsVersion,
  onClose,
  onConfirm,
}) => {
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    if (!termsAccepted) {
      setError('You must accept the Terms & Conditions before confirming your vote.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      await onConfirm();
    } catch (err: any) {
      setError(err.message || 'Failed to submit vote. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 text-white shadow-2xl relative overflow-hidden">
        {/* Glow accent */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600"></div>

        <button
          onClick={onClose}
          disabled={loading}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-200 p-1.5 rounded-lg hover:bg-slate-800 transition-colors disabled:opacity-50"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-lg text-slate-100">Confirm Your Final Vote</h3>
            <p className="text-xs text-slate-400">Strict One Person = One Vote Rule</p>
          </div>
        </div>

        {/* Contestant summary card */}
        <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 mb-4 flex items-center gap-4">
          <img
            src={contestant.photo}
            alt={contestant.name}
            className="w-16 h-16 rounded-xl object-cover border border-slate-700 shadow-md shrink-0"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-blue-600 text-white">
                #{contestant.contestantNumber}
              </span>
              <span className="text-xs font-semibold text-blue-400 truncate">{contestant.category}</span>
            </div>
            <h4 className="font-bold text-base text-slate-100 truncate">{contestant.name}</h4>
            <p className="text-xs text-slate-400 line-clamp-1">{contestant.description}</p>
          </div>
        </div>

        {/* Warning Badge */}
        <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs flex items-start gap-2.5 mb-4">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <strong className="block font-semibold text-amber-200">IMMUTABLE VOTE NOTICE</strong>
            Your vote is final and cannot be changed, transferred, or revoked once submitted. You will not be able to vote again with this account.
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs">
            {error}
          </div>
        )}

        {/* Terms acceptance checkbox */}
        <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 mb-5 flex items-start gap-3">
          <input
            type="checkbox"
            id="modalTerms"
            checked={termsAccepted}
            onChange={(e) => setTermsAccepted(e.target.checked)}
            disabled={loading}
            className="mt-0.5 rounded bg-slate-900 border-slate-700 text-blue-600 focus:ring-blue-500 cursor-pointer"
          />
          <label htmlFor="modalTerms" className="text-xs text-slate-300 leading-relaxed cursor-pointer select-none">
            I accept the <strong>Official Terms & Conditions ({termsVersion})</strong> and confirm that this is my sole vote.
          </label>
        </div>

        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2.5 rounded-xl border border-slate-700 hover:bg-slate-800 text-slate-300 text-xs font-semibold transition-colors disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleSubmit}
            disabled={loading || !termsAccepted}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-bold shadow-lg flex items-center gap-2 transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                <span>Securing Vote...</span>
              </>
            ) : (
              <>
                <Lock className="w-4 h-4" />
                <span>Confirm & Submit Vote</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
