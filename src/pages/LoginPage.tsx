import React, { useState } from 'react';
import { ShieldCheck, Facebook, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { MetaLoginModal } from '../components/MetaLoginModal';

interface LoginPageProps {
  onNavigate: (path: string) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onNavigate }) => {
  const { user } = useAuth();
  const [showModal, setShowModal] = useState(false);

  if (user) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 max-w-md w-full text-center space-y-4 shadow-2xl">
          <div className="w-12 h-12 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto font-bold text-lg">
            ✓
          </div>
          <h2 className="text-xl font-bold text-white">Authenticated as {user.facebookName}</h2>
          <p className="text-xs text-slate-400">Your Meta profile is verified and ready for voting.</p>
          <button
            onClick={() => onNavigate('/vote')}
            className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs shadow-md"
          >
            Go to Voting Portal
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 max-w-md w-full text-center space-y-6 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-blue-600 to-indigo-600"></div>

        <div className="w-14 h-14 rounded-2xl bg-blue-600/20 border border-blue-500/30 text-blue-400 flex items-center justify-center mx-auto">
          <Facebook className="w-8 h-8 fill-current" />
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl font-extrabold text-white">Voter Sign In</h1>
          <p className="text-xs text-slate-400">
            Sign in with your verified Facebook account to participate in the public choice contest.
          </p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="w-full py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold rounded-xl text-sm shadow-xl flex items-center justify-center gap-2 transition-all active:scale-95"
        >
          <Facebook className="w-4 h-4 fill-current" />
          <span>Authenticate with Meta</span>
          <ArrowRight className="w-4 h-4 ml-1" />
        </button>

        <p className="text-[11px] text-slate-500">
          Strict One Person = One Vote Rule. No spam or timeline posting.
        </p>
      </div>

      {showModal && <MetaLoginModal onClose={() => setShowModal(false)} onSuccess={() => onNavigate('/vote')} />}
    </div>
  );
};
