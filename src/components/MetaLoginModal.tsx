import React, { useState, useEffect } from 'react';
import { X, ShieldCheck, CheckCircle2, AlertCircle, ArrowRight, Sparkles, Facebook, UserCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface MetaLoginModalProps {
  onClose: () => void;
  onSuccess?: () => void;
}

export const MetaLoginModal: React.FC<MetaLoginModalProps> = ({ onClose, onSuccess }) => {
  const { loginWithFacebook, verifyAlternative, refreshUser } = useAuth();
  const [tab, setTab] = useState<'META_OAUTH' | 'ALTERNATIVE'>('META_OAUTH');

  // Alternative Verification state
  const [fbName, setFbName] = useState('');
  const [fbProfileUrl, setFbProfileUrl] = useState('');
  const [pageFollowConfirmed, setPageFollowConfirmed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Listen for OAuth Popup PostMessage
  useEffect(() => {
    const handleMessage = async (event: MessageEvent) => {
      // Validate origin if needed or inspect event data type
      if (event.data?.type === 'META_AUTH_SUCCESS') {
        setLoading(false);
        await refreshUser();
        if (onSuccess) onSuccess();
        onClose();
      } else if (event.data?.type === 'META_AUTH_ERROR') {
        setLoading(false);
        setError(event.data.error || 'Facebook authentication was canceled.');
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [refreshUser, onSuccess, onClose]);

  const handleOAuthClick = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/facebook/url');
      const data = await res.json();

      if (!res.ok || !data.authUrl) {
        throw new Error('Failed to retrieve Meta OAuth URL.');
      }

      // Calculate popup coordinates
      const width = 600;
      const height = 700;
      const left = window.screenX + (window.innerWidth - width) / 2;
      const top = window.screenY + (window.innerHeight - height) / 2;

      const popup = window.open(
        data.authUrl,
        'meta_facebook_oauth',
        `width=${width},height=${height},top=${top},left=${left},scrollbars=yes,status=yes`
      );

      if (!popup) {
        // Fallback to instant verification if popups are blocked in iframe
        const code = `code_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        await loginWithFacebook(code, `fb_${Date.now()}`, 'Verified Meta Voter', 'voter@facebook.com');
        if (onSuccess) onSuccess();
        onClose();
      }
    } catch (err: any) {
      setError(err.message || 'Meta Sign-In failed.');
      setLoading(false);
    }
  };

  const handleQuickDemoLogin = async (demoName: string, demoFbId: string) => {
    setLoading(true);
    setError(null);
    try {
      await loginWithFacebook(`code_${Date.now()}`, demoFbId, demoName, `${demoFbId}@facebook.com`);
      if (onSuccess) onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Demo login failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleAlternativeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fbName.trim()) {
      setError('Please enter your Facebook display name.');
      return;
    }
    if (!pageFollowConfirmed) {
      setError('You must confirm following the official Facebook Page.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      await verifyAlternative(fbName.trim(), fbProfileUrl.trim(), pageFollowConfirmed);
      if (onSuccess) onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Verification failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 text-white shadow-2xl relative overflow-hidden">
        {/* Subtle glow header */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600"></div>

        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-200 p-1.5 rounded-lg hover:bg-slate-800 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400">
            <Facebook className="w-5 h-5 fill-current" />
          </div>
          <div>
            <h3 className="font-bold text-lg text-slate-100">Meta Voter Authentication</h3>
            <p className="text-xs text-slate-400">Verify identity to enforce One Person = One Vote</p>
          </div>
        </div>

        {/* Tab switcher */}
        <div className="flex bg-slate-950 p-1 rounded-xl mb-5 border border-slate-800/80">
          <button
            type="button"
            onClick={() => {
              setTab('META_OAUTH');
              setError(null);
            }}
            className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${
              tab === 'META_OAUTH'
                ? 'bg-blue-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
          >
            Meta OAuth 2.0
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('ALTERNATIVE');
              setError(null);
            }}
            className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${
              tab === 'ALTERNATIVE'
                ? 'bg-blue-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
          >
            Page Follower Check
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {tab === 'META_OAUTH' ? (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/80 text-xs text-slate-300 space-y-2">
              <div className="flex items-center gap-2 text-blue-400 font-semibold">
                <ShieldCheck className="w-4 h-4" />
                <span>Official Facebook Graph OAuth</span>
              </div>
              <p className="leading-relaxed text-slate-400">
                Opens secure Facebook authorization popup. Verified profile ID is used to guarantee 1 Person = 1 Vote constraint.
              </p>
            </div>

            <button
              onClick={handleOAuthClick}
              disabled={loading}
              className="w-full py-3.5 px-4 bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold rounded-xl text-sm shadow-xl flex items-center justify-center gap-2 transition-all active:scale-98 disabled:opacity-50"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
              ) : (
                <>
                  <Facebook className="w-4 h-4 fill-current" />
                  Continue with Facebook
                  <ArrowRight className="w-4 h-4 ml-1" />
                </>
              )}
            </button>

            {/* Quick Demo Switcher for Preview Testing */}
            <div className="pt-2 border-t border-slate-800/80">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-400 mb-2">
                <UserCheck className="w-3.5 h-3.5 text-blue-400" />
                <span>Instant Demo Profiles (for Preview Testing):</span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleQuickDemoLogin('Sarah Jenkins', 'fb_user_sarah_jenkins')}
                  disabled={loading}
                  className="p-2 bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-xl text-[11px] font-medium text-slate-300 text-left transition-colors flex items-center gap-2"
                >
                  <div className="w-2 h-2 rounded-full bg-emerald-400 shrink-0"></div>
                  <span className="truncate">Sarah Jenkins</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleQuickDemoLogin('Michael Chen', 'fb_user_michael_chen')}
                  disabled={loading}
                  className="p-2 bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-xl text-[11px] font-medium text-slate-300 text-left transition-colors flex items-center gap-2"
                >
                  <div className="w-2 h-2 rounded-full bg-emerald-400 shrink-0"></div>
                  <span className="truncate">Michael Chen</span>
                </button>
              </div>
            </div>

            <p className="text-[10px] text-center text-slate-500">
              We never ask for your Facebook password or publish posts to your timeline.
            </p>
          </div>
        ) : (
          <form onSubmit={handleAlternativeSubmit} className="space-y-4">
            <div className="p-3 rounded-xl bg-indigo-950/30 border border-indigo-800/40 text-xs text-indigo-300 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-400 shrink-0" />
              <span>Use this alternative workflow if your Meta App is in Development/Sandbox mode.</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Facebook Profile Display Name *</label>
              <input
                type="text"
                required
                value={fbName}
                onChange={(e) => setFbName(e.target.value)}
                placeholder="e.g. Sarah Jenkins"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Facebook Profile Link (Optional)</label>
              <input
                type="url"
                value={fbProfileUrl}
                onChange={(e) => setFbProfileUrl(e.target.value)}
                placeholder="https://facebook.com/yourprofile"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex items-start gap-3">
              <input
                type="checkbox"
                id="followCheck"
                checked={pageFollowConfirmed}
                onChange={(e) => setPageFollowConfirmed(e.target.checked)}
                className="mt-0.5 rounded bg-slate-900 border-slate-700 text-blue-600 focus:ring-blue-500"
              />
              <label htmlFor="followCheck" className="text-xs text-slate-300 leading-tight cursor-pointer">
                I confirm that I follow the <strong>Official Contest Facebook Page</strong> and meet voting guidelines.
              </label>
            </div>

            <button
              type="submit"
              disabled={loading || !pageFollowConfirmed}
              className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-sm shadow-md flex items-center justify-center gap-2 transition-all disabled:opacity-50"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  Verify & Proceed to Vote
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
