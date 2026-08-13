import React, { useEffect, useState } from 'react';
import {
  Vote,
  Users,
  CheckCircle2,
  Clock,
  Play,
  Pause,
  XCircle,
  TrendingUp,
  RefreshCw,
  ShieldCheck,
  BarChart2,
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { DashboardMetrics, VotingPeriodStatus } from '../../types';

export const AdminDashboardPage: React.FC = () => {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const fetchDashboard = async () => {
    try {
      const res = await fetch('/api/admin/dashboard');
      if (res.ok) {
        const data = await res.json();
        setMetrics(data);
      }
    } catch (err) {
      console.error('Failed to load admin dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
    const interval = setInterval(fetchDashboard, 10000); // Poll every 10s
    return () => clearInterval(interval);
  }, []);

  const handleUpdateStatus = async (newStatus: VotingPeriodStatus) => {
    setUpdatingStatus(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ votingStatus: newStatus }),
      });
      if (res.ok) {
        await fetchDashboard();
      }
    } catch (err) {
      console.error('Failed to update status:', err);
    } finally {
      setUpdatingStatus(false);
    }
  };

  if (loading || !metrics) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-20 bg-slate-900 rounded-2xl"></div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div className="h-32 bg-slate-900 rounded-2xl"></div>
          <div className="h-32 bg-slate-900 rounded-2xl"></div>
          <div className="h-32 bg-slate-900 rounded-2xl"></div>
        </div>
      </div>
    );
  }

  const chartColors = ['#3b82f6', '#6366f1', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981'];

  const chartData = metrics.contestants.map((c) => ({
    name: `#${c.contestantNumber} ${c.name.split(' ')[0]}`,
    votes: c.voteCount,
    percentage: c.percentage,
  }));

  return (
    <div className="space-y-8">
      {/* Header & Quick Status Controller */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-400 mb-1">
            <ShieldCheck className="w-4 h-4" />
            <span>Private Real-Time Analytics</span>
          </div>
          <h1 className="text-2xl font-bold text-white">Voting Command Center</h1>
          <p className="text-xs text-slate-400">
            System Status: <strong className="text-emerald-400">{metrics.votingStatus}</strong> • Auto-refreshing
          </p>
        </div>

        {/* Status Override Controls */}
        <div className="flex items-center gap-2 bg-slate-950 p-1.5 rounded-xl border border-slate-800 shrink-0">
          <button
            onClick={() => handleUpdateStatus('OPEN')}
            disabled={updatingStatus || metrics.votingStatus === 'OPEN'}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
              metrics.votingStatus === 'OPEN'
                ? 'bg-emerald-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
          >
            <Play className="w-3.5 h-3.5" /> Open
          </button>

          <button
            onClick={() => handleUpdateStatus('PAUSED')}
            disabled={updatingStatus || metrics.votingStatus === 'PAUSED'}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
              metrics.votingStatus === 'PAUSED'
                ? 'bg-amber-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
          >
            <Pause className="w-3.5 h-3.5" /> Pause
          </button>

          <button
            onClick={() => handleUpdateStatus('CLOSED')}
            disabled={updatingStatus || metrics.votingStatus === 'CLOSED'}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
              metrics.votingStatus === 'CLOSED'
                ? 'bg-red-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
          >
            <XCircle className="w-3.5 h-3.5" /> Close
          </button>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-2 shadow-lg">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-semibold">Total Verified Votes</span>
            <Vote className="w-5 h-5 text-blue-400" />
          </div>
          <div className="text-3xl font-extrabold text-white">{metrics.totalVotes.toLocaleString()}</div>
          <p className="text-[11px] text-slate-400">Recorded with unique voter transaction lock</p>
        </div>

        <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-2 shadow-lg">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-semibold">Registered Eligible Voters</span>
            <Users className="w-5 h-5 text-indigo-400" />
          </div>
          <div className="text-3xl font-extrabold text-white">{metrics.totalEligibleVoters.toLocaleString()}</div>
          <p className="text-[11px] text-slate-400">Verified Meta & Page follow accounts</p>
        </div>

        <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-2 shadow-lg">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-semibold">Voter Participation Rate</span>
            <TrendingUp className="w-5 h-5 text-purple-400" />
          </div>
          <div className="text-3xl font-extrabold text-white">
            {metrics.totalEligibleVoters > 0
              ? `${((metrics.totalVotes / metrics.totalEligibleVoters) * 100).toFixed(1)}%`
              : '0%'}
          </div>
          <p className="text-[11px] text-slate-400">Single-vote conversion efficiency</p>
        </div>
      </div>

      {/* Chart & Standings Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recharts Bar Chart */}
        <div className="lg:col-span-2 p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 shadow-xl">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-base text-white flex items-center gap-2">
              <BarChart2 className="w-5 h-5 text-blue-400" /> Vote Distribution per Candidate
            </h3>
            <span className="text-xs text-slate-400">Live Breakdown</span>
          </div>

          <div className="h-72 w-full pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                <XAxis dataKey="name" stroke="#64748b" fontSize={11} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={11} tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }}
                  itemStyle={{ color: '#60a5fa' }}
                />
                <Bar dataKey="votes" radius={[8, 8, 0, 0]}>
                  {chartData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={chartColors[index % chartColors.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Candidate Leaderboard Cards */}
        <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 shadow-xl flex flex-col justify-between">
          <h3 className="font-bold text-base text-white">Candidate Standings</h3>

          <div className="space-y-3 overflow-y-auto max-h-72 pr-1">
            {metrics.contestants.map((c, i) => (
              <div key={c.id} className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-200 truncate">
                    #{c.contestantNumber} {c.name}
                  </span>
                  <span className="font-extrabold text-blue-400">{c.voteCount} votes</span>
                </div>

                {/* Progress bar */}
                <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-blue-500 to-indigo-500 rounded-full transition-all duration-500"
                    style={{ width: `${c.percentage}%` }}
                  ></div>
                </div>

                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span>{c.category}</span>
                  <span className="font-semibold">{c.percentage}%</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Real-Time Security Audit Log Feed */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4 shadow-xl">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-base text-white">Recent Security Audit Logs</h3>
          <button onClick={fetchDashboard} className="p-1.5 text-slate-400 hover:text-white rounded-lg">
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950 text-slate-400 uppercase text-[10px]">
              <tr>
                <th className="p-3">Actor</th>
                <th className="p-3">Action</th>
                <th className="p-3">Details</th>
                <th className="p-3 text-right">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {metrics.recentAuditLogs.slice(0, 5).map((log) => (
                <tr key={log.id} className="hover:bg-slate-950/40">
                  <td className="p-3 font-semibold text-slate-200">
                    {log.actorName} <span className="text-[10px] text-slate-500">({log.actorType})</span>
                  </td>
                  <td className="p-3 font-mono text-blue-400">{log.action}</td>
                  <td className="p-3 text-slate-400 max-w-xs truncate">{log.details}</td>
                  <td className="p-3 text-right text-slate-500">{new Date(log.timestamp).toLocaleTimeString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
