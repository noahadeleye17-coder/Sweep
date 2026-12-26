/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { Dashboard } from './components/Dashboard';
import { MessyWalletView } from './components/MessyWalletView';
import { SafetyTestsView } from './components/SafetyTestsView';
import { connectFreighterWallet } from './lib/wallet';
import { friendlyWalletMessage } from './lib/format';

export default function App() {
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [network, setNetwork] = useState<'TESTNET' | 'MAINNET'>('TESTNET');
  const [publicKey, setPublicKey] = useState<string | null>(null);

  const handleConnect = async () => {
    try {
      const pubKey = await connectFreighterWallet();
      if (pubKey) {
        setPublicKey(pubKey);
        handleTabChange('dashboard');
      }
    } catch (err: any) {
      alert(friendlyWalletMessage(err.message || 'Could not connect to wallet.'));
    }
  };

  const handleDisconnect = () => {
    setPublicKey(null);
  };

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    window.scrollTo(0, 0);
  };

  return (
    <div className="flex min-h-screen flex-col bg-white text-ink">
      <Navbar
        activeTab={activeTab}
        setActiveTab={handleTabChange}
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
              handleTabChange('dashboard');
            }}
          />
        )}
        {activeTab === 'safety-tests' && <SafetyTestsView />}
      </main>

      <Footer onNavigate={handleTabChange} />
    </div>
  );
}
