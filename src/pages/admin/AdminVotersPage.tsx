import React, { useEffect, useState } from 'react';
import { Search, UserCheck, ShieldAlert, CheckCircle2, Ban } from 'lucide-react';
import { User } from '../../types';

export const AdminVotersPage: React.FC = () => {
  const [voters, setVoters] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const fetchVoters = async () => {
    try {
      const res = await fetch('/api/admin/voters');
      if (res.ok) {
        const data = await res.json();
        setVoters(data);
      }
    } catch (err) {
      console.error('Failed to fetch voters:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVoters();
  }, []);

  const handleBlockToggle = async (voterId: string, currentBlocked: boolean) => {
    try {
      const res = await fetch(`/api/admin/voters/${voterId}/block`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ blocked: !currentBlocked }),
      });
      if (res.ok) {
        await fetchVoters();
      }
    } catch (err) {
      console.error('Block toggle failed:', err);
    }
  };

  const filteredVoters = voters.filter(
    (v) =>
      v.facebookName.toLowerCase().includes(search.toLowerCase()) ||
      v.metaFacebookId.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl">
        <div>
          <h1 className="text-2xl font-bold text-white">Registered Voters Directory</h1>
          <p className="text-xs text-slate-400">Manage voter accounts, check participation status, and handle policy suspensions.</p>
        </div>
        <div className="text-xs font-semibold text-slate-300 bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-800">
          Total Accounts: {voters.length}
        </div>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex items-center gap-3">
        <Search className="w-4 h-4 text-slate-400 shrink-0" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by Facebook Display Name, Meta ID..."
          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
        />
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] border-b border-slate-800">
              <tr>
                <th className="p-3.5">Facebook Profile</th>
                <th className="p-3.5">Verification Method</th>
                <th className="p-3.5">Eligibility</th>
                <th className="p-3.5">Voted Status</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {loading ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-500">
                    Loading voters list...
                  </td>
                </tr>
              ) : filteredVoters.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-500">
                    No registered voters found.
                  </td>
                </tr>
              ) : (
                filteredVoters.map((v) => (
                  <tr key={v.id} className="hover:bg-slate-950/40">
                    <td className="p-3.5">
                      <span className="font-bold text-slate-200 block">{v.facebookName}</span>
                      <span className="text-[10px] font-mono text-slate-500">{v.metaFacebookId}</span>
                    </td>
                    <td className="p-3.5 font-semibold text-blue-400">{v.verificationMethod || 'META_OAUTH'}</td>
                    <td className="p-3.5">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                        {v.eligibilityStatus}
                      </span>
                    </td>
                    <td className="p-3.5">
                      {v.hasVoted ? (
                        <span className="text-emerald-400 font-bold flex items-center gap-1 text-[11px]">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Voted
                        </span>
                      ) : (
                        <span className="text-slate-500 font-medium">Not Voted Yet</span>
                      )}
                    </td>
                    <td className="p-3.5 text-right">
                      <button
                        onClick={() => handleBlockToggle(v.id, v.blockedStatus)}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                          v.blockedStatus
                            ? 'bg-emerald-600/20 text-emerald-400 hover:bg-emerald-600/30'
                            : 'bg-red-600/20 text-red-400 hover:bg-red-600/30'
                        }`}
                      >
                        {v.blockedStatus ? 'Unblock' : 'Suspend Account'}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
