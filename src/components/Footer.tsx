import React from 'react';
import { ShieldCheck, Lock, EyeOff, Award } from 'lucide-react';

interface FooterProps {
  onNavigate: (path: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  return (
    <footer className="bg-slate-950 text-slate-400 border-t border-slate-800/80 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
        {/* Col 1 */}
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-slate-100 font-bold text-base">
            <Award className="w-5 h-5 text-blue-500" />
            <span>Excellence Awards 2026</span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Official public voting platform. Built with database-level atomic transaction locking, Meta account verification, and strict one-person one-vote security.
          </p>
        </div>

        {/* Col 2 */}
        <div className="space-y-2">
          <h4 className="text-xs font-semibold text-slate-200 uppercase tracking-wider">Public Navigation</h4>
          <ul className="space-y-1.5 text-xs">
            <li>
              <button onClick={() => onNavigate('/')} className="hover:text-blue-400 transition-colors">
                Overview & Guidelines
              </button>
            </li>
            <li>
              <button onClick={() => onNavigate('/contestants')} className="hover:text-blue-400 transition-colors">
                Active Contestants
              </button>
            </li>
            <li>
              <button onClick={() => onNavigate('/vote')} className="hover:text-blue-400 transition-colors">
                Vote Portal
              </button>
            </li>
            <li>
              <button onClick={() => onNavigate('/terms')} className="hover:text-blue-400 transition-colors">
                Terms & Conditions
              </button>
            </li>
          </ul>
        </div>

        {/* Col 3 */}
        <div className="space-y-2">
          <h4 className="text-xs font-semibold text-slate-200 uppercase tracking-wider">System Privacy & Rules</h4>
          <div className="space-y-2 text-xs text-slate-400">
            <div className="flex items-start gap-2">
              <EyeOff className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>
                <strong>Anonymous Choices:</strong> Individual votes and voter lists are never displayed on the public portal.
              </span>
            </div>
            <div className="flex items-start gap-2">
              <Lock className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
              <span>
                <strong>Immutable Submissions:</strong> Votes cannot be modified once recorded in the database.
              </span>
            </div>
          </div>
        </div>

        {/* Col 4 */}
        <div className="space-y-2">
          <h4 className="text-xs font-semibold text-slate-200 uppercase tracking-wider">Integrity & Standards</h4>
          <p className="text-xs text-slate-400 leading-relaxed">
            All voting activities undergo real-time transaction logging, automated audit checks, and single-vote verification to ensure complete transparency.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto pt-6 border-t border-slate-900 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
        <p>© 2026 National Public Excellence Program. All rights reserved.</p>
        <div className="flex items-center gap-4">
          <button
            onClick={() => onNavigate('/organizer')}
            className="text-slate-500 hover:text-slate-300 transition-colors text-xs flex items-center gap-1.5"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-blue-500/80" />
            <span>Organizer Portal</span>
          </button>
          <span className="text-slate-800">•</span>
          <span className="flex items-center gap-1.5 text-emerald-400 font-mono text-[11px]">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            Database Protected & Encrypted
          </span>
        </div>
      </div>
    </footer>
  );
};
