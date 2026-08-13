import React, { useEffect, useState } from 'react';
import { Settings, Play, Pause, XCircle, Save, CheckCircle2, ShieldCheck, Copy, Facebook, Key, Globe, ExternalLink } from 'lucide-react';
import { SystemSettings } from '../../types';

export const AdminSettingsPage: React.FC = () => {
  const [settings, setSettings] = useState<SystemSettings & { metaAppSecret?: string }>({
    votingStatus: 'OPEN',
    startDate: '',
    endDate: '',
    timezone: 'UTC',
    programTitle: 'National Contest 2026',
    programSubtitle: 'Public Voting Portal',
    metaAppId: '',
    metaAppSecret: '',
    metaAppSecretConfigured: false,
    requireFollowerVerification: true,
    allowSelfVerification: true,
    verificationWorkflow: 'META_OAUTH_DIRECT',
    maxVotesTotal: 0,
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const redirectUri = `${window.location.origin}/api/auth/facebook/callback`;

  useEffect(() => {
    async function fetchSettings() {
      try {
        const res = await fetch('/api/admin/settings');
        if (res.ok) {
          const data = await res.json();
          setSettings((prev) => ({ ...prev, ...data }));
        }
      } catch (err) {
        console.error('Failed to fetch settings:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchSettings();
  }, []);

  const handleCopyRedirectUri = () => {
    navigator.clipboard.writeText(redirectUri);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });

      if (res.ok) {
        setMessage('System settings and Meta configuration saved successfully.');
      } else {
        const data = await res.json();
        setMessage(data.error || 'Failed to save settings.');
      }
    } catch (err) {
      setMessage('Network error saving settings.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="h-64 bg-slate-900 rounded-2xl animate-pulse"></div>;
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-400 mb-1">
            <Settings className="w-4 h-4" />
            <span>Global Program Configuration</span>
          </div>
          <h1 className="text-2xl font-bold text-white">System Settings & Meta Integration</h1>
          <p className="text-xs text-slate-400">Manage voting windows, Meta / Facebook OAuth credentials, and security rules.</p>
        </div>
      </div>

      {message && (
        <div className="p-4 rounded-xl bg-blue-950/40 border border-blue-800 text-blue-300 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* Meta / Facebook Integration Panel */}
        <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 shadow-lg text-xs">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-base text-white flex items-center gap-2">
              <Facebook className="w-5 h-5 text-blue-500 fill-current" /> Meta / Facebook OAuth Configuration
            </h3>
            <a
              href="https://developers.facebook.com/apps"
              target="_blank"
              rel="noreferrer"
              className="text-[11px] text-blue-400 hover:text-blue-300 flex items-center gap-1 font-semibold"
            >
              Meta Developer Portal <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          <p className="text-slate-400 leading-relaxed">
            Configure your Meta Developer App details below to enable real Facebook Sign-In for voter identity verification.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-slate-300 mb-1 flex items-center gap-1.5">
                <Key className="w-3.5 h-3.5 text-blue-400" /> Meta App ID
              </label>
              <input
                type="text"
                value={settings.metaAppId || ''}
                onChange={(e) => setSettings({ ...settings, metaAppId: e.target.value })}
                placeholder="e.g. 123456789012345"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white font-mono"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-300 mb-1 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-indigo-400" /> Meta App Secret
              </label>
              <input
                type="password"
                value={settings.metaAppSecret || ''}
                onChange={(e) => setSettings({ ...settings, metaAppSecret: e.target.value })}
                placeholder={settings.metaAppSecretConfigured ? '••••••••••••••••••••' : 'Enter Meta App Secret'}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white font-mono"
              />
            </div>
          </div>

          {/* Redirect URI Box */}
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-slate-300 font-semibold text-[11px]">
              <span className="flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-blue-400" /> Valid OAuth Redirect URI (for Meta Console)
              </span>
              <button
                type="button"
                onClick={handleCopyRedirectUri}
                className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-colors"
              >
                <Copy className="w-3 h-3" />
                {copied ? 'Copied!' : 'Copy URI'}
              </button>
            </div>
            <code className="block p-2.5 bg-slate-900 border border-slate-800 rounded-lg text-blue-400 font-mono text-[11px] break-all select-all">
              {redirectUri}
            </code>
            <p className="text-[11px] text-slate-500">
              Copy this URI and add it to Meta Developer Portal &rarr; Facebook Login &rarr; Settings &rarr; <strong>Valid OAuth Redirect URIs</strong>.
            </p>
          </div>
        </div>

        {/* Voting Status State */}
        <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 shadow-lg">
          <h3 className="font-bold text-base text-white flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-blue-400" /> Voting Window & Status
          </h3>

          <div className="grid grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => setSettings({ ...settings, votingStatus: 'OPEN' })}
              className={`p-4 rounded-xl border flex flex-col items-center gap-2 transition-all ${
                settings.votingStatus === 'OPEN'
                  ? 'bg-emerald-950/40 border-emerald-500 text-emerald-400 shadow-lg shadow-emerald-500/10'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
              }`}
            >
              <Play className="w-6 h-6" />
              <span className="font-bold text-xs">OPEN</span>
              <span className="text-[10px] text-slate-500 text-center">Accepting votes from verified users</span>
            </button>

            <button
              type="button"
              onClick={() => setSettings({ ...settings, votingStatus: 'PAUSED' })}
              className={`p-4 rounded-xl border flex flex-col items-center gap-2 transition-all ${
                settings.votingStatus === 'PAUSED'
                  ? 'bg-amber-950/40 border-amber-500 text-amber-400 shadow-lg shadow-amber-500/10'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
              }`}
            >
              <Pause className="w-6 h-6" />
              <span className="font-bold text-xs">PAUSED</span>
              <span className="text-[10px] text-slate-500 text-center">Temporarily halted for maintenance</span>
            </button>

            <button
              type="button"
              onClick={() => setSettings({ ...settings, votingStatus: 'CLOSED' })}
              className={`p-4 rounded-xl border flex flex-col items-center gap-2 transition-all ${
                settings.votingStatus === 'CLOSED'
                  ? 'bg-red-950/40 border-red-500 text-red-400 shadow-lg shadow-red-500/10'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
              }`}
            >
              <XCircle className="w-6 h-6" />
              <span className="font-bold text-xs">CLOSED</span>
              <span className="text-[10px] text-slate-500 text-center">Voting permanently concluded</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-2">
            <div>
              <label className="block font-semibold text-slate-300 mb-1">Official Start Date & Time</label>
              <input
                type="datetime-local"
                value={settings.startDate ? settings.startDate.substring(0, 16) : ''}
                onChange={(e) => setSettings({ ...settings, startDate: new Date(e.target.value).toISOString() })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-300 mb-1">Official End Date & Time</label>
              <input
                type="datetime-local"
                value={settings.endDate ? settings.endDate.substring(0, 16) : ''}
                onChange={(e) => setSettings({ ...settings, endDate: new Date(e.target.value).toISOString() })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white"
              />
            </div>
          </div>
        </div>

        {/* Verification Requirements */}
        <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 shadow-lg text-xs">
          <h3 className="font-bold text-base text-white">Voter Verification Security</h3>

          <div className="space-y-3">
            <label className="flex items-start gap-3 p-3 rounded-xl bg-slate-950 border border-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.requireFollowerVerification}
                onChange={(e) => setSettings({ ...settings, requireFollowerVerification: e.target.checked })}
                className="mt-0.5 rounded bg-slate-900 border-slate-700 text-blue-600 w-4 h-4"
              />
              <div>
                <span className="font-bold text-slate-200 block">Require Meta Profile / Facebook Follower Verification</span>
                <span className="text-slate-400 text-[11px]">
                  Enforces authentication against active Facebook graph user tokens to prevent automated bots.
                </span>
              </div>
            </label>

            <label className="flex items-start gap-3 p-3 rounded-xl bg-slate-950 border border-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.allowSelfVerification}
                onChange={(e) => setSettings({ ...settings, allowSelfVerification: e.target.checked })}
                className="mt-0.5 rounded bg-slate-900 border-slate-700 text-blue-600 w-4 h-4"
              />
              <div>
                <span className="font-bold text-slate-200 block">Allow Instant OAuth Verification Flow</span>
                <span className="text-slate-400 text-[11px]">
                  Allows voters to immediately verify eligibility using Meta Login modal popup in the browser.
                </span>
              </div>
            </label>
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs rounded-xl shadow-lg flex items-center gap-2 transition-all active:scale-95 disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          <span>Save Changes</span>
        </button>
      </form>
    </div>
  );
};
