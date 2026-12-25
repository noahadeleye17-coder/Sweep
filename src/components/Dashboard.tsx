/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { 
  Search, Shield, AlertTriangle, CheckCircle, ArrowRight, Sparkles, 
  Trash2, Lock, RefreshCw, ExternalLink, HelpCircle, Check, X, Zap, ArrowDown, Cpu, Key, Eye 
} from 'lucide-react';
import { AccountScanResult, SweepItem, scanStellarAccount, buildSweepXdr } from '../lib/stellar';
import { classifySubentriesWithAI, AIClassificationResult } from '../lib/aiAgent';
import { connectFreighterWallet, signWithFreighter } from '../lib/wallet';

interface DashboardProps {
  network: 'TESTNET' | 'MAINNET';
  publicKey: string | null;
  onSetPublicKey: (pk: string) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ network, publicKey, onSetPublicKey }) => {
  const [inputKey, setInputKey] = useState(publicKey || '');
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState<AccountScanResult | null>(null);
  const [aiClassifications, setAiClassifications] = useState<Map<string, AIClassificationResult>>(new Map());
  const [selectedItemIds, setSelectedItemIds] = useState<Set<string>>(new Set());
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [txXdr, setTxXdr] = useState<string | null>(null);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [signing, setSigning] = useState(false);
  const [hasScannedOnce, setHasScannedOnce] = useState(false);
  const resultsRef = useRef<HTMLDivElement>(null);

  // Interactive demo state for the signature visual
  const [demoCleaned, setDemoCleaned] = useState(false);

  useEffect(() => {
    if (scanResult && !scanning && resultsRef.current) {
      resultsRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [scanResult, scanning]);

  const handleScan = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const targetKey = inputKey.trim();
    if (!targetKey) {
      setErrorMsg('Please enter a valid Stellar public key (G...).');
      return;
    }

    setScanning(true);
    setHasScannedOnce(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    setScanResult(null);
    setAiClassifications(new Map());
    setSelectedItemIds(new Set());

    try {
      const result = await scanStellarAccount(targetKey, network);
      onSetPublicKey(targetKey);

      const defaultSelected = new Set<string>();
      result.items.forEach(item => {
        if (item.isEligible && (item.type === 'TRUSTLINE' || item.type === 'OFFER' || item.type === 'DATA_ENTRY')) {
          defaultSelected.add(item.id);
        }
      });
      setSelectedItemIds(defaultSelected);

      const classifications = await classifySubentriesWithAI(result.items);
      setAiClassifications(classifications);
      setScanResult(result);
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
      const signedXdr = await signWithFreighter(txXdr, network);
      const server = new (await import('@stellar/stellar-sdk')).Horizon.Server(
        network === 'TESTNET' ? 'https://horizon-testnet.stellar.org' : 'https://horizon.stellar.org'
      );
      const tx = new (await import('@stellar/stellar-sdk')).Transaction(signedXdr, network === 'TESTNET' ? (await import('@stellar/stellar-sdk')).Networks.TESTNET : (await import('@stellar/stellar-sdk')).Networks.PUBLIC);
      const response = await server.submitTransaction(tx);

      setSuccessMsg(`Successfully recovered XLM! Transaction hash: ${response.hash.substring(0, 12)}...`);
      setShowReviewModal(false);
      setTxXdr(null);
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
    <div className="space-y-24 pb-20">
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden pt-16 lg:pt-24 px-6 lg:px-12 max-w-7xl mx-auto text-center space-y-8">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-sky-900/20 via-slate-950/40 to-slate-950 pointer-events-none" />
        
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-sky-500/10 border border-sky-500/20 text-sky-300 text-xs font-mono shadow-sm">
          <Sparkles className="w-3.5 h-3.5" /> Stellar Wallet Cleanup Agent
        </div>

        <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white max-w-4xl mx-auto leading-[1.1]">
          Reclaim Locked Lumens <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-400 via-teal-300 to-emerald-400">
            Without Risk or Complexity
          </span>
        </h1>

        <p className="text-slate-400 text-lg sm:text-xl max-w-2xl mx-auto font-normal leading-relaxed">
          Scan your Stellar account through Horizon, let Gemini AI explain reclaimable subentries, and batch-sign cleanups securely in Freighter.
        </p>

        {/* Address Input & Scan Button */}
        <form onSubmit={handleScan} className="max-w-xl mx-auto flex flex-col sm:flex-row items-center gap-3 pt-4">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
            <input
              type="text"
              value={inputKey}
              onChange={(e) => setInputKey(e.target.value)}
              placeholder="Enter Stellar Public Key (G...)"
              className="w-full pl-12 pr-4 py-4 bg-slate-900/90 backdrop-blur-md border border-slate-800 rounded-2xl text-white placeholder-slate-500 focus:outline-none focus:border-sky-500 transition-all font-mono text-sm shadow-xl"
            />
          </div>
          <button
            type="submit"
            disabled={scanning}
            className="w-full sm:w-auto px-8 py-4 bg-sky-600 hover:bg-sky-500 text-white font-semibold rounded-2xl transition-all shadow-lg shadow-sky-600/25 flex items-center justify-center gap-2 whitespace-nowrap disabled:opacity-50"
          >
            {scanning ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            Scan Account
          </button>
        </form>

        {errorMsg && (
          <div className="max-w-xl mx-auto p-4 bg-red-500/10 border border-red-500/20 rounded-2xl text-red-400 text-sm flex items-center gap-2 justify-center shadow-lg">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            {errorMsg}
          </div>
        )}

        {successMsg && (
          <div className="max-w-xl mx-auto p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl text-emerald-400 text-sm flex items-center gap-2 justify-center shadow-lg">
            <CheckCircle className="w-4 h-4 shrink-0" />
            {successMsg}
          </div>
        )}

        {scanning && (
          <div className="max-w-3xl mx-auto p-5 bg-sky-500/10 border border-sky-500/20 rounded-2xl text-sky-300 text-sm flex items-center justify-center gap-2">
            <RefreshCw className="w-4 h-4 animate-spin shrink-0" />
            Scanning account on Horizon and analyzing subentries...
          </div>
        )}

        {scanResult && !scanning && (
          <div ref={resultsRef} className="max-w-4xl mx-auto pt-2 space-y-4 text-left scroll-mt-24 animate-fade-in">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-6 bg-slate-900/80 backdrop-blur-md border border-slate-800 rounded-3xl">
              <p className="text-sm text-slate-300">
                <span className="font-semibold text-white">{scanResult.items.length} {scanResult.items.length === 1 ? 'item' : 'items'} found</span>
                <span className="mx-2 text-slate-600">·</span>
                <span className="font-mono text-sky-400">+{totalRecoverableXlm.toFixed(2)} XLM recoverable</span>
              </p>
              <button
                onClick={handlePrepareSweep}
                disabled={selectedItemIds.size === 0}
                className="px-8 py-4 bg-sky-600 hover:bg-sky-500 text-white font-semibold rounded-2xl transition-all shadow-lg shadow-sky-600/25 flex items-center gap-2 disabled:opacity-50 whitespace-nowrap"
              >
                Sweep Selected Items ({selectedItemIds.size})
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {scanResult.items.length === 0 ? (
              <div className="p-6 bg-slate-900/60 border border-slate-800 rounded-3xl text-sm text-slate-300 text-center">
                No trustlines, offers, data entries, or claimable balances were found for this account. Nothing to sweep.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4">
                {scanResult.items.map((item) => {
                  const ai = aiClassifications.get(item.id);
                  const isSelected = selectedItemIds.has(item.id);

                  return (
                    <div
                      key={item.id}
                      onClick={() => item.isEligible && toggleSelectItem(item.id)}
                      className={`p-6 rounded-3xl border transition-all flex flex-col md:flex-row items-start md:items-center justify-between gap-6 backdrop-blur-md ${
                        !item.isEligible
                          ? 'bg-slate-900/30 border-slate-800/40 opacity-50 cursor-not-allowed'
                          : isSelected
                          ? 'bg-slate-900/90 border-sky-500/50 shadow-xl'
                          : 'bg-slate-900/70 border-slate-800 hover:border-slate-700 cursor-pointer'
                      }`}
                    >
                      <div className="flex items-start gap-4">
                        <div className="pt-1">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            disabled={!item.isEligible}
                            onChange={() => {}}
                            className="w-5 h-5 rounded-lg border-slate-700 bg-slate-800 text-sky-500 focus:ring-sky-500 cursor-pointer"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-3 flex-wrap">
                            <span className="font-bold text-white text-base">{item.title}</span>
                            <span className="text-[11px] px-2.5 py-0.5 rounded-md bg-slate-800 font-mono text-slate-300 border border-slate-700">
                              {item.type}
                            </span>
                            {ai && (
                              <span className={`text-[11px] px-2.5 py-0.5 rounded-md font-mono font-semibold ${
                                ai.source === 'GEMINI'
                                  ? ai.recommendation === 'REMOVE'
                                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                    : ai.recommendation === 'KEEP'
                                    ? 'bg-sky-500/10 text-sky-400 border border-sky-500/20'
                                    : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                                  : 'bg-slate-800 text-slate-300 border border-slate-700'
                              }`}>
                                {ai.source === 'GEMINI' ? 'Gemini AI' : 'Rule-based fallback'}: {ai.recommendation}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-400 font-mono">{item.subtitle}</p>
                          {ai && (
                            <p className="text-xs text-slate-300 italic pt-1">
                              "{ai.reason}"
                              {ai.source === 'FALLBACK' && ai.fallbackReason && (
                                <span className="not-italic text-slate-500"> — fallback reason: {ai.fallbackReason}</span>
                              )}
                            </p>
                          )}
                          {!item.isEligible && (
                            <p className="text-xs text-red-400 font-medium pt-1 flex items-center gap-1">
                              <AlertTriangle className="w-3.5 h-3.5" /> {item.ineligibilityReason}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="text-base font-bold font-mono text-amber-400 tabular-nums">
                          +{item.xlmLocked} XLM
                        </div>
                        <span className="text-[11px] text-slate-500">Reserved</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Signature Visual: Locked XLM blocks that lift and clear */}
        {!hasScannedOnce && (
        <div className="pt-12 max-w-3xl mx-auto">
          <div className="p-6 bg-slate-900/60 backdrop-blur-xl border border-slate-800 rounded-3xl space-y-4 shadow-2xl">
            <div className="flex items-center justify-between text-xs text-slate-400 font-mono">
              <span>EXAMPLE: RESERVED SUBENTRY BLOCKS (0.5 XLM EACH)</span>
              <span className="text-emerald-400">{demoCleaned ? '1.5 XLM Recovered' : '1.5 XLM Locked'}</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className={`p-4 rounded-2xl border transition-all duration-500 flex flex-col items-center justify-center gap-1 font-mono text-xs ${
                demoCleaned ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300 -translate-y-2 opacity-80' : 'bg-slate-950 border-slate-800 text-slate-300'
              }`}>
                <Lock className="w-4 h-4 text-amber-400" />
                <span>0.5 XLM</span>
                <span className="text-[10px] text-slate-500">AQUA Trust</span>
              </div>
              <div className={`p-4 rounded-2xl border transition-all duration-500 flex flex-col items-center justify-center gap-1 font-mono text-xs ${
                demoCleaned ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300 -translate-y-2 opacity-80' : 'bg-slate-950 border-slate-800 text-slate-300'
              }`}>
                <Lock className="w-4 h-4 text-amber-400" />
                <span>0.5 XLM</span>
                <span className="text-[10px] text-slate-500">USDC Trust</span>
              </div>
              <div className={`p-4 rounded-2xl border transition-all duration-500 flex flex-col items-center justify-center gap-1 font-mono text-xs ${
                demoCleaned ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300 -translate-y-2 opacity-80' : 'bg-slate-950 border-slate-800 text-slate-300'
              }`}>
                <Lock className="w-4 h-4 text-amber-400" />
                <span>0.5 XLM</span>
                <span className="text-[10px] text-slate-500">Stale Offer</span>
              </div>
              <div className="p-4 rounded-2xl border bg-slate-950/50 border-slate-900 text-slate-500 flex flex-col items-center justify-center gap-1 font-mono text-xs opacity-50">
                <span>Base (1 XLM)</span>
                <span className="text-[10px]">Required</span>
              </div>
            </div>
            <div className="text-center pt-2">
              <button
                onClick={() => setDemoCleaned(!demoCleaned)}
                className="text-xs font-medium text-sky-400 hover:text-sky-300 transition-colors underline underline-offset-4"
              >
                {demoCleaned ? 'Reset Signature Demo' : 'Click to see blocks lift and clear →'}
              </button>
            </div>
          </div>
        </div>
        )}
      </section>


      <section className="max-w-7xl mx-auto px-6 lg:px-12">
        <div className="p-8 lg:p-12 bg-slate-900/40 backdrop-blur-xl border border-slate-800 rounded-3xl space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 text-amber-400 text-xs font-mono border border-amber-500/20">
            Example Cleanup (Demo)
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
            <div className="space-y-4">
              <h3 className="text-2xl font-bold text-white">Before & After XLM Recovery</h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                Over time, abandoned trustlines (permissions to hold tokens) and stale DEX offers accumulate, locking hundreds of lumens in reserve. Sweep identifies these inactive subentries instantly.
              </p>
              <div className="flex items-center gap-6 pt-2">
                <div>
                  <span className="text-xs text-slate-500 uppercase tracking-wider">Before Sweep</span>
                  <div className="text-2xl font-bold font-mono text-amber-400 tabular-nums">14.5 XLM Locked</div>
                </div>
                <ArrowRight className="w-6 h-6 text-slate-600" />
                <div>
                  <span className="text-xs text-slate-500 uppercase tracking-wider">After Sweep</span>
                  <div className="text-2xl font-bold font-mono text-emerald-400 tabular-nums">1.0 XLM Min</div>
                </div>
              </div>
            </div>
            <div className="p-6 bg-slate-950/80 border border-slate-800/80 rounded-2xl font-mono text-xs space-y-3 text-slate-300 shadow-inner">
              <div className="flex items-center justify-between text-slate-500 pb-2 border-b border-slate-900">
                <span>DEMO ACCOUNT ID</span>
                <span className="text-sky-400">GDUX...SAMPLE</span>
              </div>
              <div className="flex justify-between">
                <span>Unused Trustline (USDC)</span>
                <span className="text-emerald-400">+0.5 XLM Recovered</span>
              </div>
              <div className="flex justify-between">
                <span>Stale DEX Offer (#4921)</span>
                <span className="text-emerald-400">+0.5 XLM Recovered</span>
              </div>
              <div className="flex justify-between">
                <span>Abandoned Data Entry</span>
                <span className="text-emerald-400">+0.5 XLM Recovered</span>
              </div>
              <div className="pt-2 border-t border-slate-900 flex justify-between font-bold text-white">
                <span>Total Lumens Unlocked</span>
                <span className="text-emerald-400">1.5 XLM</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. HOW IT WORKS */}
      <section className="max-w-7xl mx-auto px-6 lg:px-12 space-y-12">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <h2 className="text-3xl font-bold text-white">How Sweep Works</h2>
          <p className="text-slate-400 text-sm">Three straightforward steps to clean your Stellar wallet.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="p-8 bg-slate-900/60 backdrop-blur-md border border-slate-800 rounded-3xl space-y-4 shadow-xl">
            <div className="w-12 h-12 rounded-2xl bg-sky-500/10 border border-sky-500/20 text-sky-400 flex items-center justify-center font-bold font-mono">
              01
            </div>
            <h3 className="text-lg font-bold text-white">Scan</h3>
            <p className="text-slate-400 text-sm leading-relaxed">
              Enter any Stellar public key. Sweep queries Horizon to inspect account balances, subentries, trustlines, and open orders.
            </p>
          </div>

          <div className="p-8 bg-slate-900/60 backdrop-blur-md border border-slate-800 rounded-3xl space-y-4 shadow-xl">
            <div className="w-12 h-12 rounded-2xl bg-teal-500/10 border border-teal-500/20 text-teal-400 flex items-center justify-center font-bold font-mono">
              02
            </div>
            <h3 className="text-lg font-bold text-white">Review</h3>
            <p className="text-slate-400 text-sm leading-relaxed">
              Gemini AI analyzes each item and provides plain-English reasons for whether to remove or keep it, ranked by value.
            </p>
          </div>

          <div className="p-8 bg-slate-900/60 backdrop-blur-md border border-slate-800 rounded-3xl space-y-4 shadow-xl">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold font-mono">
              03
            </div>
            <h3 className="text-lg font-bold text-white">Sign</h3>
            <p className="text-slate-400 text-sm leading-relaxed">
              Sweep builds one atomic transaction. You review the XDR and approve it securely inside your Freighter wallet.
            </p>
          </div>
        </div>
      </section>

      {/* 4. SAFETY GUARANTEES */}
      <section className="max-w-7xl mx-auto px-6 lg:px-12">
        <div className="p-8 lg:p-12 bg-gradient-to-br from-slate-900/80 to-slate-950 border border-slate-800 rounded-3xl space-y-8 shadow-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 text-xs font-mono border border-emerald-500/20">
            <Shield className="w-3.5 h-3.5" /> Non-Negotiable Safety
          </div>
          <div className="space-y-3">
            <h2 className="text-3xl font-bold text-white">Built for Maximum Ledger Safety</h2>
            <p className="text-slate-400 text-sm max-w-2xl">
              Sweep adheres to strict cryptographic and architectural guardrails to ensure your funds remain secure at all times.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 bg-slate-950/60 border border-slate-800 rounded-2xl space-y-3">
              <Shield className="w-6 h-6 text-emerald-400" />
              <h4 className="text-base font-bold text-white">Zero-Balance Protection</h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                Deterministic code strictly blocks the removal of any trustline with a non-zero balance or open liability. You can never accidentally drop active tokens.
              </p>
            </div>

            <div className="p-6 bg-slate-950/60 border border-slate-800 rounded-2xl space-y-3">
              <Key className="w-6 h-6 text-sky-400" />
              <h4 className="text-base font-bold text-white">No Secret Key Storage</h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                Sweep never asks for, stores, or logs secret keys or seed phrases. All transaction signing happens exclusively inside your local browser extension (Freighter).
              </p>
            </div>

            <div className="p-6 bg-slate-950/60 border border-slate-800 rounded-2xl space-y-3">
              <Eye className="w-6 h-6 text-indigo-400" />
              <h4 className="text-base font-bold text-white">Testnet & Mainnet Read-Only</h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                All transaction signing is restricted to Testnet by default. Mainnet scanning operates strictly as a read-only portfolio audit tool.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 5. SHORT FAQ & FOOTER */}
      <section className="max-w-4xl mx-auto px-6 lg:px-12 space-y-12">
        <div className="text-center space-y-3">
          <h2 className="text-3xl font-bold text-white">Frequently Asked Questions</h2>
          <p className="text-slate-400 text-sm">Everything you need to know about Stellar reserves and account cleanup.</p>
        </div>

        <div className="space-y-4">
          <div className="p-6 bg-slate-900/60 border border-slate-800 rounded-2xl space-y-2">
            <h4 className="text-base font-bold text-white">What is a Stellar reserve?</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              To prevent ledger spam, Stellar requires accounts to maintain a minimum balance of native XLM (0.5 XLM base reserve per subentry, such as trustlines and open offers).
            </p>
          </div>

          <div className="p-6 bg-slate-900/60 border border-slate-800 rounded-2xl space-y-2">
            <h4 className="text-base font-bold text-white">What is a trustline?</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              A trustline is an explicit permission set on your account allowing you to hold a specific non-native asset (like USDC or custom tokens). Each trustline locks 0.5 XLM in reserve.
            </p>
          </div>

          <div className="p-6 bg-slate-900/60 border border-slate-800 rounded-2xl space-y-2">
            <h4 className="text-base font-bold text-white">What is an offer?</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              An open DEX trade offer on the Stellar decentralized exchange. Each open order acts as a subentry locking 0.5 XLM until executed or cancelled.
            </p>
          </div>
        </div>
      </section>

      {/* Review Modal */}
      {showReviewModal && txXdr && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-xl flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-xl w-full p-8 space-y-6 shadow-2xl">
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
                You are about to submit a transaction containing <span className="font-bold text-white">{selectedItemIds.size}</span> operations to unlock approximately <span className="font-bold text-sky-400">{totalRecoverableXlm.toFixed(2)} XLM</span>.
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
                className="px-5 py-3 text-xs font-medium text-slate-300 bg-slate-800 rounded-xl hover:bg-slate-700 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSignAndSubmit}
                disabled={signing}
                className="px-7 py-3 bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold rounded-xl transition-all shadow-lg shadow-sky-600/25 flex items-center gap-2 disabled:opacity-50"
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
