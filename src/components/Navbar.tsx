/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Sparkles, ShieldCheck, Wallet, Terminal, Layers, Globe } from 'lucide-react';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  network: 'TESTNET' | 'MAINNET';
  setNetwork: (net: 'TESTNET' | 'MAINNET') => void;
  publicKey: string | null;
  onConnect: () => void;
  onDisconnect: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  network,
  setNetwork,
  publicKey,
  onConnect,
  onDisconnect,
}) => {
  return (
    <header className="flex items-center justify-between gap-8 px-6 py-4 border-b border-slate-800 bg-slate-950/80 backdrop-blur-md sticky top-0 z-50">
      {/* Zone 1: Brand Wordmark */}
      <div className="flex items-center gap-3 shrink-0 cursor-pointer" onClick={() => setActiveTab('dashboard')}>
        <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-emerald-500/20">
          <Sparkles className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-lg font-bold tracking-tight text-white flex items-center gap-2">
            Sweep
            <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 font-mono border border-emerald-500/20">
              Full Orbit
            </span>
          </h1>
          <p className="text-xs text-slate-400 hidden sm:block">Stellar Reserve & Trustline Optimizer</p>
        </div>
      </div>

      {/* Zone 2: Navigation Links */}
      <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-400">
        <button
          onClick={() => setActiveTab('dashboard')}
          className={`transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
            activeTab === 'dashboard' ? 'text-white font-semibold' : 'hover:text-slate-200'
          }`}
        >
          <Layers className="w-4 h-4 text-emerald-400" />
          Dashboard
        </button>
        <button
          onClick={() => setActiveTab('messy-wallet')}
          className={`transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
            activeTab === 'messy-wallet' ? 'text-white font-semibold' : 'hover:text-slate-200'
          }`}
        >
          <Terminal className="w-4 h-4 text-indigo-400" />
          Messy Wallet Generator
        </button>
        <button
          onClick={() => setActiveTab('safety-tests')}
          className={`transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
            activeTab === 'safety-tests' ? 'text-white font-semibold' : 'hover:text-slate-200'
          }`}
        >
          <ShieldCheck className="w-4 h-4 text-amber-400" />
          Safety Audits
        </button>
      </nav>

      {/* Zone 3: Network selector & Primary Wallet Action */}
      <div className="flex items-center gap-3 shrink-0">
        <button
          onClick={() => setNetwork(network === 'TESTNET' ? 'MAINNET' : 'TESTNET')}
          className={`px-3 py-1.5 text-xs font-mono rounded-lg border transition-all flex items-center gap-1.5 ${
            network === 'TESTNET'
              ? 'bg-amber-500/10 text-amber-300 border-amber-500/30 hover:bg-amber-500/20'
              : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/20'
          }`}
          title="Click to toggle Network. Mainnet is Read-Only for safety."
        >
          <Globe className="w-3.5 h-3.5" />
          {network} {network === 'MAINNET' && '(Read-Only)'}
        </button>

        {publicKey ? (
          <div className="flex items-center gap-2">
            <div className="px-3 py-1.5 bg-slate-900 border border-slate-800 rounded-lg text-xs font-mono text-slate-300 hidden lg:block">
              {publicKey.substring(0, 4)}...{publicKey.substring(publicKey.length - 4)}
            </div>
            <button
              onClick={onDisconnect}
              className="px-3 py-1.5 text-xs font-medium text-slate-300 bg-slate-900 border border-slate-800 rounded-lg hover:bg-slate-800 hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Disconnect
            </button>
          </div>
        ) : (
          <button
            onClick={onConnect}
            className="px-4 py-2 text-xs font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-500 transition-all shadow-lg shadow-emerald-600/20 flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <Wallet className="w-4 h-4" />
            Connect Wallet
          </button>
        )}
      </div>
    </header>
  );
};
