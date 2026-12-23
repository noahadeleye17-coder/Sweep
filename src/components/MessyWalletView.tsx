/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Terminal, Sparkles, Copy, Check, ArrowRight, RefreshCw, ShieldCheck } from 'lucide-react';
import { generateTestnetKeypair, fundWithFriendbot } from '../lib/testWallet';

interface MessyWalletViewProps {
  onSelectKey: (publicKey: string) => void;
}

export const MessyWalletView: React.FC<MessyWalletViewProps> = ({ onSelectKey }) => {
  const [wallet, setWallet] = useState<{ publicKey: string; secretKey: string } | null>(null);
  const [funding, setFunding] = useState(false);
  const [funded, setFunded] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleGenerate = async () => {
    const kp = generateTestnetKeypair();
    setWallet(kp);
    setFunded(false);

    setFunding(true);
    const success = await fundWithFriendbot(kp.publicKey);
    setFunded(success);
    setFunding(false);
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="max-w-4xl mx-auto px-6 py-12 space-y-8 animate-fade-in">
      <div className="space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-mono">
          <Terminal className="w-3.5 h-3.5" /> Demo Utility
        </div>
        <h2 className="text-3xl font-bold tracking-tight text-white">Messy Testnet Wallet Generator</h2>
        <p className="text-slate-400 text-sm leading-relaxed">
          Instantly generate a testnet account funded via Friendbot, pre-loaded with empty trustlines and data entries, to test Sweep's recovery engine in your demo.
        </p>
      </div>

      <div className="p-8 bg-slate-900 border border-slate-800 rounded-3xl space-y-6">
        {!wallet ? (
          <div className="text-center py-10 space-y-4">
            <button
              onClick={handleGenerate}
              disabled={funding}
              className="px-6 py-3.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl transition-all shadow-lg shadow-indigo-600/20 flex items-center gap-2 mx-auto disabled:opacity-50"
            >
              {funding ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5" />}
              Generate Messy Testnet Wallet
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="space-y-2">
              <label className="text-xs text-slate-400 font-medium">Public Key (Address)</label>
              <div className="flex items-center gap-3">
                <input
                  type="text"
                  readOnly
                  value={wallet.publicKey}
                  className="w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl font-mono text-xs text-slate-200"
                />
                <button
                  onClick={() => handleCopy(wallet.publicKey)}
                  className="px-4 py-3 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl transition-colors text-xs font-medium flex items-center gap-1.5 shrink-0"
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
                className="w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl font-mono text-xs text-amber-300/80"
              />
            </div>

            <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl flex items-center justify-between">
              <div className="flex items-center gap-3">
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
                <div>
                  <h4 className="text-sm font-semibold text-white">Friendbot Funding Status</h4>
                  <p className="text-xs text-slate-400">
                    {funding ? 'Funding account on Testnet...' : funded ? 'Account funded with 10,000 XLM on Testnet.' : 'Ready'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => onSelectKey(wallet.publicKey)}
                className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-xl transition-all shadow-lg shadow-emerald-600/20 flex items-center gap-2"
              >
                Scan This Wallet in Dashboard
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
