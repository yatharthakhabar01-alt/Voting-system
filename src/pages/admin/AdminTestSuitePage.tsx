import React, { useState } from 'react';
import { TestTube2, CheckCircle2, XCircle, Play, ShieldCheck, Clock, RefreshCw } from 'lucide-react';
import { TestResult } from '../../types';

export const AdminTestSuitePage: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [testResults, setTestResults] = useState<TestResult[] | null>(null);
  const [allPassed, setAllPassed] = useState<boolean | null>(null);
  const [timestamp, setTimestamp] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const runTestSuite = async () => {
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/admin/test/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to run security test suite.');
      }

      setTestResults(data.testResults);
      setAllPassed(data.allPassed);
      setTimestamp(data.timestamp);
    } catch (err: any) {
      setError(err.message || 'Error running test suite.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-indigo-400 mb-1">
            <TestTube2 className="w-4 h-4" />
            <span>Automated Verification Environment</span>
          </div>
          <h1 className="text-2xl font-bold text-white">Automated Security & Race-Condition Suite</h1>
          <p className="text-xs text-slate-400">
            Execute real-time database stress tests verifying duplicate vote locks, atomic transaction isolation, and privacy exposure.
          </p>
        </div>

        <button
          onClick={runTestSuite}
          disabled={loading}
          className="px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs rounded-xl shadow-lg flex items-center gap-2 transition-all active:scale-95 disabled:opacity-50"
        >
          {loading ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              <span>Executing Test Suite...</span>
            </>
          ) : (
            <>
              <Play className="w-4 h-4" />
              <span>Execute Automated Security Suite</span>
            </>
          )}
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs">
          {error}
        </div>
      )}

      {testResults && (
        <div className="space-y-6">
          {/* Summary Status Banner */}
          <div
            className={`p-6 rounded-2xl border flex items-center justify-between gap-4 shadow-xl ${
              allPassed
                ? 'bg-emerald-950/30 border-emerald-500/50 text-emerald-300'
                : 'bg-red-950/30 border-red-500/50 text-red-300'
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`w-12 h-12 rounded-xl flex items-center justify-center font-bold text-xl ${
                  allPassed ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'
                }`}
              >
                {allPassed ? <CheckCircle2 className="w-7 h-7" /> : <XCircle className="w-7 h-7" />}
              </div>
              <div>
                <h2 className="font-extrabold text-lg text-white">
                  {allPassed ? 'ALL SECURITY & INTEGRITY TESTS PASSED' : 'SECURITY SUITE DETECTED ANOMALIES'}
                </h2>
                <p className="text-xs text-slate-300">
                  Executed at {timestamp ? new Date(timestamp).toLocaleString() : ''}
                </p>
              </div>
            </div>
            <div className="font-mono text-xs font-bold px-3 py-1 bg-slate-900 rounded-lg border border-slate-800">
              {testResults.filter((t) => t.passed).length} / {testResults.length} Passed
            </div>
          </div>

          {/* Test Case Breakdown */}
          <div className="space-y-4">
            {testResults.map((t, index) => (
              <div
                key={index}
                className={`p-5 rounded-2xl border space-y-2 transition-all ${
                  t.passed ? 'bg-slate-900 border-slate-800' : 'bg-red-950/20 border-red-800'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    {t.passed ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                    ) : (
                      <XCircle className="w-5 h-5 text-red-400 shrink-0" />
                    )}
                    <span className="font-bold text-sm text-slate-100">{t.testName}</span>
                  </div>
                  <span className="text-[11px] font-mono text-slate-500 flex items-center gap-1">
                    <Clock className="w-3 h-3" /> {t.durationMs}ms
                  </span>
                </div>

                <p className="text-xs text-slate-300 font-mono bg-slate-950 p-3 rounded-xl border border-slate-800/80 leading-relaxed">
                  {t.message}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
