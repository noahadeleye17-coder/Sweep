/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Terminal, Sparkles, Copy, Check, ArrowRight, RefreshCw, ShieldCheck, ExternalLink, AlertTriangle } from 'lucide-react';
import { createAndPopulateMessyWallet, MessyWalletSetupResult } from '../lib/testWallet';

interface MessyWalletViewProps {
  onSelectKey: (publicKey: string) => void;
}

export const MessyWalletView: React.FC<MessyWalletViewProps> = ({ onSelectKey }) => {
  const [wallet, setWallet] = useState<MessyWalletSetupResult | null>(null);
  const [generating, setGenerating] = useState(false);
  const [progressMsg, setProgressMsg] = useState<string>('');
  const [copied, setCopied] = useState(false);

  const handleGenerate = async () => {
    setGenerating(true);
    setProgressMsg('Initializing Friendbot funding...');
    setWallet(null);

    const result = await createAndPopulateMessyWallet((msg) => {
      setProgressMsg(msg);
    });

    setWallet(result);
    setGenerating(false);
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="max-w-4xl mx-auto px-6 py-16 space-y-8 animate-fade-in">
      <div className="space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-mono">
          <Terminal className="w-3.5 h-3.5" /> Testnet Demo Utility
        </div>
        <h2 className="text-3xl font-bold tracking-tight text-white">Demo Wallet Generator</h2>
        <p className="text-slate-400 text-sm leading-relaxed">
          Fund a testnet account via Friendbot and submit real setup transactions to populate 2 empty trustlines, 1 protected non-zero balance trustline, 1 open sell offer, and 2 data entries.
        </p>
      </div>

      <div className="p-8 bg-slate-900/60 backdrop-blur-xl border border-slate-800 rounded-3xl space-y-6 shadow-2xl">
        {!wallet || !wallet.success ? (
          <div className="text-center py-10 space-y-4">
            <button
              onClick={handleGenerate}
              disabled={generating}
              className="px-8 py-4 bg-sky-600 hover:bg-sky-500 text-white font-semibold rounded-2xl transition-all shadow-lg shadow-sky-600/25 flex items-center gap-2 mx-auto disabled:opacity-50"
            >
              {generating ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5" />}
              {generating ? 'Populating Testnet Account...' : 'Generate & Populate Messy Testnet Wallet'}
            </button>

            {generating && (
              <p className="text-xs font-mono text-sky-400 animate-pulse pt-2">{progressMsg}</p>
            )}

            {wallet && wallet.error && (
              <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-2xl text-red-400 text-xs text-left space-y-2">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <div className="font-semibold">
                      Failed step: {wallet.failedStep || 'Unknown step'}
                      {wallet.horizonStatus ? ` (HTTP ${wallet.horizonStatus})` : ''}
                    </div>
                    <div>{wallet.error}</div>
                    {wallet.resultCodes && (
                      <div className="font-mono text-red-300 pt-1 space-y-0.5 break-all">
                        <div>result_codes.transaction: {wallet.resultCodes.transaction ?? 'n/a'}</div>
                        <div>
                          result_codes.operations: [{wallet.resultCodes.operations?.join(', ') ?? ''}]
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-6 animate-fade-in">
            <div className="space-y-2">
              <label className="text-xs text-slate-400 font-medium">Public Key (Address)</label>
              <div className="flex items-center gap-3">
                <input
                  type="text"
                  readOnly
                  value={wallet.publicKey}
                  className="w-full px-4 py-3.5 bg-slate-950 border border-slate-800 rounded-xl font-mono text-xs text-slate-200"
                />
                <button
                  onClick={() => handleCopy(wallet.publicKey)}
                  className="px-4 py-3.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl transition-colors text-xs font-medium flex items-center gap-1.5 shrink-0"
                >
                  {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  Copy
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs text-slate-400 font-medium flex items-center gap-1.5">
                Secret Key (Seed) <span className="text-amber-400 font-normal">— Never stored on servers</span>
              </label>
              <input
                type="text"
                readOnly
                value={wallet.secretKey}
                className="w-full px-4 py-3.5 bg-slate-950 border border-slate-800 rounded-xl font-mono text-xs text-amber-300/80"
              />
            </div>

            {wallet.setupTxHashes && wallet.setupTxHashes.length > 0 && (
              <div className="space-y-2">
                <label className="text-xs text-slate-400 font-medium">Setup Transaction Hashes (Testnet Confirmed)</label>
                <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-1 font-mono text-xs text-slate-400">
                  {wallet.setupTxHashes.map((hash, idx) => (
                    <div key={idx} className="flex items-center justify-between">
                      <span>Tx {idx + 1}: {hash.substring(0, 16)}...</span>
                      <a
                        href={`https://stellar.expert/explorer/testnet/tx/${hash}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-sky-400 hover:text-sky-300 flex items-center gap-1"
                      >
                        Explorer <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="p-5 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl flex items-center justify-between">
              <div className="flex items-center gap-3">
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
                <div>
                  <h4 className="text-sm font-semibold text-white">Wallet Populated Successfully</h4>
                  <p className="text-xs text-slate-400">
                    Account contains 2 empty trustlines, 1 protected balance, 1 open offer, and 2 data entries.
                  </p>
                </div>
              </div>
              <button
                onClick={() => onSelectKey(wallet.publicKey)}
                className="px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-xl transition-all shadow-lg shadow-emerald-600/20 flex items-center gap-2 whitespace-nowrap"
              >
                Scan in Dashboard
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
