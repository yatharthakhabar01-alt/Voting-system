import React, { useEffect, useState } from 'react';
import { Search, Vote, Download, Lock } from 'lucide-react';
import { Vote as VoteType } from '../../types';

export const AdminVotesPage: React.FC = () => {
  const [votes, setVotes] = useState<VoteType[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    async function fetchVotes() {
      try {
        const res = await fetch('/api/admin/votes');
        if (res.ok) {
          const data = await res.json();
          setVotes(data);
        }
      } catch (err) {
        console.error('Failed to fetch votes:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchVotes();
  }, []);

  const filteredVotes = votes.filter(
    (v) =>
      v.referenceCode.toLowerCase().includes(search.toLowerCase()) ||
      (v.contestantName && v.contestantName.toLowerCase().includes(search.toLowerCase())) ||
      (v.contestantNumber && v.contestantNumber.toString().includes(search))
  );

  const exportCSV = () => {
    const headers = ['Vote ID', 'Reference Code', 'Candidate Number', 'Candidate Name', 'Terms Version', 'Voted At'];
    const rows = filteredVotes.map((v) => [
      v.id,
      v.referenceCode,
      v.contestantNumber || '',
      v.contestantName || '',
      v.termsVersion,
      v.votedAt,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `votes_audit_export_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400 mb-1">
            <Lock className="w-4 h-4" />
            <span>Immutable Database Records</span>
          </div>
          <h1 className="text-2xl font-bold text-white">Recorded Votes Audit Trail</h1>
          <p className="text-xs text-slate-400">Total Recorded Submissions: {votes.length}</p>
        </div>

        <button
          onClick={exportCSV}
          className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold rounded-xl text-xs flex items-center gap-2 transition-all"
        >
          <Download className="w-4 h-4" /> Export CSV
        </button>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex items-center gap-3">
        <Search className="w-4 h-4 text-slate-400 shrink-0" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter by Reference Code, Candidate Name, Candidate Number..."
          className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
        />
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] border-b border-slate-800">
              <tr>
                <th className="p-3.5">Reference Code</th>
                <th className="p-3.5">Candidate Nominee</th>
                <th className="p-3.5">Terms Version</th>
                <th className="p-3.5 text-right">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {loading ? (
                <tr>
                  <td colSpan={4} className="p-8 text-center text-slate-500">
                    Loading recorded votes...
                  </td>
                </tr>
              ) : filteredVotes.length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-8 text-center text-slate-500">
                    No matching vote records found.
                  </td>
                </tr>
              ) : (
                filteredVotes.map((v) => (
                  <tr key={v.id} className="hover:bg-slate-950/40 font-mono">
                    <td className="p-3.5 text-emerald-400 font-bold">{v.referenceCode}</td>
                    <td className="p-3.5 font-sans font-semibold text-slate-200">
                      #{v.contestantNumber} {v.contestantName}
                    </td>
                    <td className="p-3.5 text-blue-400">{v.termsVersion}</td>
                    <td className="p-3.5 text-right text-slate-400 font-sans">{new Date(v.votedAt).toLocaleString()}</td>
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
