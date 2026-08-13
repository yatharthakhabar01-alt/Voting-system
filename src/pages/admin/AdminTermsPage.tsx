import React, { useEffect, useState } from 'react';
import { FileText, Plus, CheckCircle2, ShieldCheck, History } from 'lucide-react';
import { Terms } from '../../types';

export const AdminTermsPage: React.FC = () => {
  const [termsList, setTermsList] = useState<Terms[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [version, setVersion] = useState('');
  const [content, setContent] = useState('');
  const [makeActive, setMakeActive] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTerms = async () => {
    try {
      const res = await fetch('/api/admin/terms');
      if (res.ok) {
        const data = await res.json();
        setTermsList(data);
      }
    } catch (err) {
      console.error('Failed to fetch terms:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTerms();
  }, []);

  const openNewTermsModal = () => {
    const nextVer = `v1.${termsList.length + 1}`;
    setVersion(nextVer);
    setContent(
      termsList.length > 0
        ? termsList[0].content
        : 'Official Contest Rules & Terms of Participation:\n1. Strict 1 Person = 1 Vote rule enforced by Meta authentication.\n2. Voting choices are final and immutable.\n3. Abuse, bot manipulation, or fake account usage will result in disqualification.'
    );
    setMakeActive(true);
    setError(null);
    setShowModal(true);
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    try {
      const res = await fetch('/api/admin/terms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ version, content, makeActive }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to publish terms version.');

      setShowModal(false);
      await fetchTerms();
    } catch (err: any) {
      setError(err.message || 'Publishing failed.');
    }
  };

  const handleActivate = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/terms/${id}/activate`, { method: 'PUT' });
      if (res.ok) {
        await fetchTerms();
      }
    } catch (err) {
      console.error('Activate failed:', err);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-400 mb-1">
            <FileText className="w-4 h-4" />
            <span>Legal Version Control</span>
          </div>
          <h1 className="text-2xl font-bold text-white">Terms & Conditions Management</h1>
          <p className="text-xs text-slate-400">Publish new versions of legal rules and activate binding terms for voters.</p>
        </div>

        <button
          onClick={openNewTermsModal}
          className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs shadow-md flex items-center gap-2 transition-all"
        >
          <Plus className="w-4 h-4" /> Publish New Terms Version
        </button>
      </div>

      {loading ? (
        <div className="h-48 bg-slate-900 rounded-2xl animate-pulse"></div>
      ) : (
        <div className="grid grid-cols-1 gap-6">
          {termsList.map((t) => (
            <div
              key={t.id}
              className={`p-6 rounded-2xl border transition-all ${
                t.activeStatus
                  ? 'bg-slate-900 border-emerald-500/50 ring-1 ring-emerald-500/30'
                  : 'bg-slate-900/60 border-slate-800'
              }`}
            >
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-4 border-b border-slate-800 gap-2 mb-4">
                <div className="flex items-center gap-3">
                  <span className="font-extrabold text-lg text-white font-mono">{t.version}</span>
                  {t.activeStatus ? (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> Currently Active Legal Version
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 text-slate-400 border border-slate-700">
                      Archived / Inactive
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3 text-xs text-slate-400">
                  <span className="flex items-center gap-1">
                    <History className="w-3.5 h-3.5" /> Published: {new Date(t.createdAt).toLocaleDateString()}
                  </span>
                  {!t.activeStatus && (
                    <button
                      onClick={() => handleActivate(t.id)}
                      className="px-3 py-1 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 font-bold rounded-lg border border-emerald-500/30 transition-colors"
                    >
                      Set as Active
                    </button>
                  )}
                </div>
              </div>

              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 text-xs text-slate-300 whitespace-pre-wrap font-sans max-h-48 overflow-y-auto">
                {t.content}
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-xl w-full p-6 text-white shadow-2xl relative space-y-4">
            <h3 className="font-bold text-lg">Publish New Terms Version</h3>

            {error && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs">
                {error}
              </div>
            )}

            <form onSubmit={handlePublish} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-300 mb-1">Version String (e.g. v1.1, v2.0)</label>
                <input
                  type="text"
                  required
                  value={version}
                  onChange={(e) => setVersion(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">Legal Document Content</label>
                <textarea
                  required
                  rows={8}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-sans"
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="makeActive"
                  checked={makeActive}
                  onChange={(e) => setMakeActive(e.target.checked)}
                  className="rounded bg-slate-950 border-slate-800 text-blue-600 focus:ring-0 w-4 h-4"
                />
                <label htmlFor="makeActive" className="font-semibold text-slate-300">
                  Set this new version as active immediately upon publishing
                </label>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl font-semibold"
                >
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2 bg-blue-600 text-white rounded-xl font-bold shadow-md">
                  Publish Terms
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
