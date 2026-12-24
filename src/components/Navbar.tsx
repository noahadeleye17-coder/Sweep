/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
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
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <header className={`flex items-center justify-between gap-6 px-6 lg:px-12 py-4 transition-all duration-300 sticky top-0 z-50 ${
      scrolled 
        ? 'bg-slate-950/90 backdrop-blur-xl border-b border-slate-800/80 shadow-lg shadow-slate-950/50' 
        : 'bg-slate-950/60 backdrop-blur-md border-b border-slate-800/30'
    }`}>
      {/* Brand */}
      <div className="flex items-center gap-3 shrink-0 cursor-pointer group" onClick={() => setActiveTab('dashboard')}>
        <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-sky-400 via-emerald-400 to-indigo-500 flex items-center justify-center shadow-md shadow-sky-500/20 group-hover:scale-105 transition-transform">
          <Sparkles className="w-4 h-4 text-slate-950 font-bold" />
        </div>
        <div>
          <h1 className="text-base font-bold tracking-tight text-white flex items-center gap-2">
            Sweep
            <span className="text-[10px] uppercase px-2 py-0.5 rounded-md bg-sky-500/10 text-sky-300 font-mono border border-sky-500/20">
              Stellar Agent
            </span>
          </h1>
        </div>
      </div>

      {/* Nav Links */}
      <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-400">
        <button
          onClick={() => setActiveTab('dashboard')}
          className={`transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 py-1 px-3 rounded-lg ${
            activeTab === 'dashboard' ? 'text-white font-semibold bg-slate-900 border border-slate-800' : 'hover:text-slate-200'
          }`}
        >
          <Layers className="w-4 h-4 text-sky-400" />
          Dashboard
        </button>
        <button
          onClick={() => setActiveTab('messy-wallet')}
          className={`transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 py-1 px-3 rounded-lg ${
            activeTab === 'messy-wallet' ? 'text-white font-semibold bg-slate-900 border border-slate-800' : 'hover:text-slate-200'
          }`}
        >
          <Terminal className="w-4 h-4 text-indigo-400" />
          Demo Wallet Generator
        </button>
        <button
          onClick={() => setActiveTab('safety-tests')}
          className={`transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 py-1 px-3 rounded-lg ${
            activeTab === 'safety-tests' ? 'text-white font-semibold bg-slate-900 border border-slate-800' : 'hover:text-slate-200'
          }`}
        >
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          Safety Audits
        </button>
      </nav>

      {/* Right Controls: Network & Wallet */}
      <div className="flex items-center gap-3 shrink-0">
        <button
          onClick={() => setNetwork(network === 'TESTNET' ? 'MAINNET' : 'TESTNET')}
          className={`px-3 py-1.5 text-xs font-mono rounded-lg border transition-all flex items-center gap-1.5 ${
            network === 'TESTNET'
              ? 'bg-amber-500/10 text-amber-300 border-amber-500/30 hover:bg-amber-500/20'
              : 'bg-sky-500/10 text-sky-300 border-sky-500/30 hover:bg-sky-500/20'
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
              className="px-3 py-1.5 text-xs font-medium text-slate-300 bg-slate-900 border border-slate-800 rounded-lg hover:bg-slate-800 hover:text-white transition-colors"
            >
              Disconnect
            </button>
          </div>
        ) : (
          <button
            onClick={onConnect}
            className="px-4 py-2 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-500 transition-all rounded-lg shadow-md shadow-sky-600/20 flex items-center gap-2"
          >
            <Wallet className="w-4 h-4" />
            Connect Wallet
          </button>
        )}
      </div>
    </header>
  );
};
