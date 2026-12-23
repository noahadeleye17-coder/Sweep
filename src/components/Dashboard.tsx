/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  Search, Shield, AlertTriangle, CheckCircle, ArrowRight, Sparkles, 
  Trash2, Lock, RefreshCw, ExternalLink, HelpCircle, Check, X 
} from 'lucide-react';
import { AccountScanResult, SweepItem, scanStellarAccount, buildSweepXdr } from '../lib/stellar';
import { classifySubentriesWithAI } from '../lib/aiAgent';
import { connectFreighterWallet, signWithFreighter } from '../lib/wallet';

interface DashboardProps {
  network: 'TESTNET' | 'MAINNET';
  publicKey: string | null;
  onSetPublicKey: (pk: string) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ network, publicKey, onSetPublicKey }) => {
  const [inputKey, setInputKey] = useState(publicKey || '');
  const [loading, setLoading] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState<AccountScanResult | null>(null);
  const [aiClassifications, setAiClassifications] = useState<Map<string, { recommendation: 'REMOVE' | 'KEEP' | 'ASK_ME'; confidence: number; reason: string }>>(new Map());
  const [selectedItemIds, setSelectedItemIds] = useState<Set<string>>(new Set());
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [txXdr, setTxXdr] = useState<string | null>(null);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [signing, setSigning] = useState(false);

  const handleScan = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const targetKey = inputKey.trim();
    if (!targetKey) {
      setErrorMsg('Please enter a valid Stellar public key (G...).');
      return;
    }

    setScanning(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const result = await scanStellarAccount(targetKey, network);
      setScanResult(result);
      onSetPublicKey(targetKey);

      // Auto-select eligible remove items
      const defaultSelected = new Set<string>();
      result.items.forEach(item => {
        if (item.isEligible && (item.type === 'TRUSTLINE' || item.type === 'OFFER' || item.type === 'DATA_ENTRY')) {
          defaultSelected.add(item.id);
        }
      });
      setSelectedItemIds(defaultSelected);

      // Run AI Classification
      const classifications = await classifySubentriesWithAI(result.items);
      setAiClassifications(classifications);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to scan Stellar account.');
      setScanResult(null);
    } finally {
      setScanning(false);
    }
  };

  const toggleSelectItem = (id: string) => {
    const next = new Set(selectedItemIds);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    setSelectedItemIds(next);
  };

  const handlePrepareSweep = async () => {
    if (!scanResult || selectedItemIds.size === 0) {
      setErrorMsg('Please select at least one item to sweep.');
      return;
    }

    if (network === 'MAINNET') {
      setErrorMsg('Mainnet mode is read-only for safety. Switch to Testnet to sign transactions.');
      return;
    }

    try {
      setErrorMsg(null);
      const selectedItems = scanResult.items.filter(i => selectedItemIds.has(i.id));
      const xdr = await buildSweepXdr(scanResult.publicKey, selectedItems, network);
      setTxXdr(xdr);
      setShowReviewModal(true);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to build transaction XDR.');
    }
  };

  const handleSignAndSubmit = async () => {
    if (!txXdr || !scanResult) return;

    setSigning(true);
    setErrorMsg(null);

    try {
      // Connect Freighter or use Freighter API to sign
      const signedXdr = await signWithFreighter(txXdr, network);
      
      // Submit to Horizon
      const server = new (await import('@stellar/stellar-sdk')).Horizon.Server(
        network === 'TESTNET' ? 'https://horizon-testnet.stellar.org' : 'https://horizon.stellar.org'
      );
      
      const tx = new (await import('@stellar/stellar-sdk')).Transaction(signedXdr, network === 'TESTNET' ? (await import('@stellar/stellar-sdk')).Networks.TESTNET : (await import('@stellar/stellar-sdk')).Networks.PUBLIC);
      const response = await server.submitTransaction(tx);

      setSuccessMsg(`Successfully recovered XLM! Transaction hash: ${response.hash.substring(0, 12)}...`);
      setShowReviewModal(false);
      setTxXdr(null);

      // Re-scan account
      await handleScan();
    } catch (err: any) {
      setErrorMsg(err.message || 'Transaction submission failed.');
    } finally {
      setSigning(false);
    }
  };

  const totalRecoverableXlm = scanResult 
    ? scanResult.items
        .filter(i => selectedItemIds.has(i.id))
        .reduce((acc, i) => acc + i.xlmLocked, 0)
    : 0;

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 space-y-10">
      {/* Hero Section */}
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-mono">
          <Sparkles className="w-3.5 h-3.5" /> Stellar Hacks: Full Orbit Submission
        </div>
        <h2 className="text-4xl lg:text-5xl font-extrabold tracking-tight text-white">
          Reclaim Locked XLM from Unused Trustlines & Offers
        </h2>
        <p className="text-slate-400 text-base leading-relaxed">
          Scan any Stellar account, let Gemini AI explain and rank reclaimable subentries, and batch-sign cleanups securely in Freighter.
        </p>

        {/* Scan Bar */}
        <form onSubmit={handleScan} className="flex flex-col sm:flex-row items-center gap-3 pt-4">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
            <input
              type="text"
              value={inputKey}
              onChange={(e) => setInputKey(e.target.value)}
              placeholder="Enter Stellar Public Key (G...)"
              className="w-full pl-12 pr-4 py-3.5 bg-slate-900 border border-slate-800 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-all font-mono text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={scanning}
            className="w-full sm:w-auto px-6 py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl transition-all shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2 whitespace-nowrap disabled:opacity-50"
          >
            {scanning ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            Scan Account
          </button>
        </form>

        {errorMsg && (
          <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-sm flex items-center gap-2 justify-center">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            {errorMsg}
          </div>
        )}

        {successMsg && (
          <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400 text-sm flex items-center gap-2 justify-center">
            <CheckCircle className="w-4 h-4 shrink-0" />
            {successMsg}
          </div>
        )}
      </div>

      {/* Results Section */}
      {scanResult && (
        <div className="space-y-8 animate-fade-in">
          {/* Metrics Grid */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="p-6 bg-slate-900 border border-slate-800 rounded-2xl space-y-2">
              <span className="text-xs text-slate-400 font-medium">Native Balance</span>
              <div className="text-2xl font-bold font-mono text-white tabular-nums">
                {parseFloat(scanResult.nativeBalance).toFixed(2)} <span className="text-sm font-normal text-emerald-400">XLM</span>
              </div>
            </div>
            <div className="p-6 bg-slate-900 border border-slate-800 rounded-2xl space-y-2">
              <span className="text-xs text-slate-400 font-medium">Active Subentries</span>
              <div className="text-2xl font-bold font-mono text-white tabular-nums">
                {scanResult.subentryCount} <span className="text-xs font-normal text-slate-400">/ 1,000 max</span>
              </div>
            </div>
            <div className="p-6 bg-slate-900 border border-slate-800 rounded-2xl space-y-2">
              <span className="text-xs text-slate-400 font-medium">Locked Reserves</span>
              <div className="text-2xl font-bold font-mono text-amber-400 tabular-nums">
                {scanResult.totalLockedBySubentries.toFixed(2)} <span className="text-sm font-normal text-slate-400">XLM</span>
              </div>
            </div>
            <div className="p-6 bg-slate-900 border border-emerald-500/30 rounded-2xl space-y-2 bg-gradient-to-br from-slate-900 to-emerald-950/20">
              <span className="text-xs text-emerald-400 font-medium">Selected Recoverable</span>
              <div className="text-2xl font-bold font-mono text-emerald-400 tabular-nums">
                +{totalRecoverableXlm.toFixed(2)} <span className="text-sm font-normal text-slate-300">XLM</span>
              </div>
            </div>
          </div>

          {/* Action Bar */}
          <div className="flex items-center justify-between bg-slate-900 border border-slate-800 p-6 rounded-2xl">
            <div>
              <h3 className="text-lg font-bold text-white">Scan Items ({scanResult.items.length} found)</h3>
              <p className="text-xs text-slate-400">Select items to prune in a single atomic transaction.</p>
            </div>
            <button
              onClick={handlePrepareSweep}
              disabled={selectedItemIds.size === 0}
              className="px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl transition-all shadow-lg shadow-emerald-600/20 flex items-center gap-2 disabled:opacity-50"
            >
              Sweep Selected Items ({selectedItemIds.size})
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* Items List */}
          <div className="grid grid-cols-1 gap-4">
            {scanResult.items.map((item) => {
              const ai = aiClassifications.get(item.id);
              const isSelected = selectedItemIds.has(item.id);

              return (
                <div
                  key={item.id}
                  onClick={() => item.isEligible && toggleSelectItem(item.id)}
                  className={`p-5 rounded-2xl border transition-all flex flex-col md:flex-row items-start md:items-center justify-between gap-4 ${
                    !item.isEligible
                      ? 'bg-slate-900/40 border-slate-800/60 opacity-60 cursor-not-allowed'
                      : isSelected
                      ? 'bg-slate-900 border-emerald-500/50 shadow-lg shadow-emerald-500/5'
                      : 'bg-slate-900 border-slate-800 hover:border-slate-700 cursor-pointer'
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <div className="pt-1">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        disabled={!item.isEligible}
                        onChange={() => {}}
                        className="w-5 h-5 rounded border-slate-700 bg-slate-800 text-emerald-500 focus:ring-emerald-500 cursor-pointer"
                      />
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-white text-base">{item.title}</span>
                        <span className="text-xs px-2 py-0.5 rounded bg-slate-800 font-mono text-slate-300 border border-slate-700">
                          {item.type}
                        </span>
                        {ai && (
                          <span className={`text-xs px-2 py-0.5 rounded font-mono font-medium ${
                            ai.recommendation === 'REMOVE' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                            ai.recommendation === 'KEEP' ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' :
                            'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                          }`}>
                            AI: {ai.recommendation}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400">{item.subtitle}</p>
                      {ai && <p className="text-xs text-slate-300 italic pt-1">"{ai.reason}"</p>}
                      {!item.isEligible && (
                        <p className="text-xs text-red-400 font-medium pt-1 flex items-center gap-1">
                          <AlertTriangle className="w-3.5 h-3.5" /> {item.ineligibilityReason}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-4 self-end md:self-center">
                    <div className="text-right">
                      <div className="text-sm font-bold font-mono text-amber-400 tabular-nums">
                        +{item.xlmLocked} XLM
                      </div>
                      <span className="text-xs text-slate-500">Reserved</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Review Modal */}
      {showReviewModal && txXdr && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-xl w-full p-8 space-y-6 shadow-2xl animate-fade-in">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold text-white flex items-center gap-2">
                <Shield className="w-5 h-5 text-emerald-400" /> Review Batch Transaction
              </h3>
              <button onClick={() => setShowReviewModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-sm text-slate-300">
              <p>
                You are about to submit a transaction containing <span className="font-bold text-white">{selectedItemIds.size}</span> operations to unlock approximately <span className="font-bold text-emerald-400">{totalRecoverableXlm.toFixed(2)} XLM</span>.
              </p>

              <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl space-y-2">
                <span className="text-xs text-slate-400 font-medium">Transaction XDR (Testnet)</span>
                <div className="text-xs font-mono text-slate-400 bg-slate-900 p-3 rounded-xl overflow-x-auto max-h-32">
                  {txXdr}
                </div>
              </div>

              <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-2xl text-amber-300 text-xs flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Safety Guarantee: Signing happens strictly inside your Freighter wallet. Sweep never asks for, stores, or logs secret keys.
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setShowReviewModal(false)}
                className="px-4 py-2.5 text-xs font-medium text-slate-300 bg-slate-800 rounded-xl hover:bg-slate-700 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSignAndSubmit}
                disabled={signing}
                className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-xl transition-all shadow-lg shadow-emerald-600/20 flex items-center gap-2 disabled:opacity-50"
              >
                {signing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                Sign & Submit in Freighter
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
