/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Navbar } from './components/Navbar';
import { Dashboard } from './components/Dashboard';
import { MessyWalletView } from './components/MessyWalletView';
import { SafetyTestsView } from './components/SafetyTestsView';
import { connectFreighterWallet } from './lib/wallet';

export default function App() {
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [network, setNetwork] = useState<'TESTNET' | 'MAINNET'>('TESTNET');
  const [publicKey, setPublicKey] = useState<string | null>(null);

  const handleConnect = async () => {
    try {
      const pubKey = await connectFreighterWallet();
      if (pubKey) {
        setPublicKey(pubKey);
        setActiveTab('dashboard');
      }
    } catch (err: any) {
      alert(err.message || 'Failed to connect Freighter wallet.');
    }
  };

  const handleDisconnect = () => {
    setPublicKey(null);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col selection:bg-emerald-500 selection:text-white">
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        network={network}
        setNetwork={setNetwork}
        publicKey={publicKey}
        onConnect={handleConnect}
        onDisconnect={handleDisconnect}
      />

      <main className="flex-1">
        {activeTab === 'dashboard' && (
          <Dashboard
            network={network}
            publicKey={publicKey}
            onSetPublicKey={setPublicKey}
          />
        )}
        {activeTab === 'messy-wallet' && (
          <MessyWalletView
            onSelectKey={(pk) => {
              setPublicKey(pk);
              setActiveTab('dashboard');
            }}
          />
        )}
        {activeTab === 'safety-tests' && <SafetyTestsView />}
      </main>

      <footer className="py-8 border-t border-slate-900 text-center text-xs text-slate-500">
        Sweep — Built for Stellar Hacks: Full Orbit (Deadline 29 Dec 2026). Solo entry.
      </footer>
    </div>
  );
}
