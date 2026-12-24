/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { ShieldCheck, CheckCircle2, XCircle, RefreshCw, Lock, Play } from 'lucide-react';
import { runSafetyTests, SafetyTestResult } from '../lib/safetyTests';

export const SafetyTestsView: React.FC = () => {
  const [running, setRunning] = useState(false);
  const [results, setResults] = useState<SafetyTestResult[] | null>(null);

  const handleRunTests = async () => {
    setRunning(true);
    const res = await runSafetyTests();
    setResults(res);
    setRunning(false);
  };

  return (
    <div className="max-w-4xl mx-auto px-6 py-16 space-y-8 animate-fade-in">
      <div className="space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-mono">
          <ShieldCheck className="w-3.5 h-3.5" /> Security & Invariants
        </div>
        <h2 className="text-3xl font-bold tracking-tight text-white">Safety Rule Verification Suite</h2>
        <p className="text-slate-400 text-sm leading-relaxed">
          Verify non-negotiable safety rules: zero-balance trustline protection, secret key non-storage, and deterministic operation boundaries.
        </p>
      </div>

      <div className="p-8 bg-slate-900/60 backdrop-blur-xl border border-slate-800 rounded-3xl space-y-6 shadow-2xl">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h3 className="text-lg font-bold text-white">Automated Safety Test Runner</h3>
            <p className="text-xs text-slate-400">Run unit validations against core protocol safety constraints.</p>
          </div>
          <button
            onClick={handleRunTests}
            disabled={running}
            className="px-6 py-3 bg-sky-600 hover:bg-sky-500 text-white font-semibold rounded-xl transition-all shadow-lg shadow-sky-600/25 flex items-center gap-2 disabled:opacity-50"
          >
            {running ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
            Run Safety Audits
          </button>
        </div>

        {results && (
          <div className="space-y-4 pt-4 border-t border-slate-800 animate-fade-in">
            {results.map((r, idx) => (
              <div key={idx} className="p-5 bg-slate-950/80 border border-slate-800 rounded-2xl flex items-start gap-4">
                <div className="pt-0.5">
                  {r.passed ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                  ) : (
                    <XCircle className="w-5 h-5 text-red-400" />
                  )}
                </div>
                <div className="space-y-1">
                  <h4 className="text-sm font-semibold text-white flex items-center gap-2">
                    {r.testName}
                    <span className={`text-[11px] px-2 py-0.5 rounded font-mono ${r.passed ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'}`}>
                      {r.passed ? 'PASSED' : 'FAILED'}
                    </span>
                  </h4>
                  <p className="text-xs text-slate-400">{r.message}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
