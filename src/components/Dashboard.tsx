/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle,
  ChevronDown,
  Lock,
  RefreshCw,
  Shield,
  Sparkles,
} from 'lucide-react';
import { AccountScanResult, SweepItem, scanStellarAccount, buildSweepXdr } from '../lib/stellar';
import { classifySubentriesWithAI, AIClassificationResult } from '../lib/aiAgent';
import { signWithFreighter } from '../lib/wallet';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Checkbox } from './ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './ui/dialog';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from './ui/collapsible';
import { ReserveBar } from './ReserveBar';
import { ReserveBarDemo } from './ReserveBarDemo';
import { Clouds, WaveTransition } from './Decor';
import { HERO_BLUE } from './PageHero';
import { STEP_VISUALS } from './StepVisuals';
import { formatXlm, friendlyWalletMessage, shortKey } from '../lib/format';

interface DashboardProps {
  network: 'TESTNET' | 'MAINNET';
  publicKey: string | null;
  onSetPublicKey: (pk: string) => void;
}

const STEPS = [
  {
    title: 'Scan',
    body: 'Paste any Stellar public key. Sweep checks Horizon for balances, trustlines, offers, and data entries.',
  },
  {
    title: 'Review',
    body: 'Each item gets a plain note on whether it is safe to remove and how much XLM that frees.',
  },
  {
    title: 'Sign',
    body: 'Pick what to clear, review the transaction, and approve it in Varial (formerly Freighter).',
  },
];

const SAFETY_POINTS = [
  {
    title: 'Funded trustlines stay put',
    body: 'A trustline that still holds a balance is never removed. Sweep only offers items that are safe to clear.',
  },
  {
    title: 'Sweep never asks for your wallet\'s secret key',
    body: 'Your secret key stays inside Varial (formerly Freighter). Sweep only builds the transaction for you to approve.',
  },
  {
    title: 'Mainnet is read-only',
    body: 'You can scan Mainnet freely. Transactions are only built and signed on Testnet.',
  },
];

const FAQ_ITEMS = [
  {
    q: 'What is a Stellar reserve?',
    a: 'Stellar asks every account to keep a minimum balance of XLM. The base is 1 XLM, and each extra entry — a trustline, offer, or data entry — adds 0.50 XLM you cannot spend while it exists.',
  },
  {
    q: 'What is a trustline?',
    a: 'A trustline is permission for your account to hold a specific token, like USDC. Each trustline locks 0.50 XLM in reserve.',
  },
  {
    q: 'What is an offer?',
    a: 'An offer is an open trade order on the Stellar exchange. It locks 0.50 XLM until it is filled or cancelled.',
  },
];

const TYPE_LABELS: Record<SweepItem['type'], string> = {
  TRUSTLINE: 'Trustline',
  OFFER: 'Offer',
  DATA_ENTRY: 'Data entry',
  SIGNER: 'Signer',
  CLAIMABLE_BALANCE: 'Claimable balance',
};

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
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scanResult && !scanning && resultsRef.current) {
      resultsRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [scanResult, scanning]);

  const handleScan = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const targetKey = inputKey.trim();
    if (!targetKey) {
      setErrorMsg('Enter a Stellar public key (starts with G).');
      return;
    }

    setScanning(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    setScanResult(null);
    setAiClassifications(new Map());
    setSelectedItemIds(new Set());

    try {
      const result = await scanStellarAccount(targetKey, network);
      onSetPublicKey(targetKey);

      const classifications = await classifySubentriesWithAI(result.items);
      const defaultSelected = new Set<string>();
      result.items.forEach(item => {
        if (!item.isEligible) return;
        if (item.type !== 'TRUSTLINE' && item.type !== 'OFFER') return;
        defaultSelected.add(item.id);
      });
      setSelectedItemIds(defaultSelected);
      setAiClassifications(classifications);
      setScanResult(result);
    } catch (err: any) {
      setErrorMsg(err.message || 'Could not scan this Stellar account.');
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
      setErrorMsg('Select at least one item to sweep.');
      return;
    }

    if (network === 'MAINNET') {
      setErrorMsg('Mainnet is read-only. Switch to Testnet to sign transactions.');
      return;
    }

    try {
      setErrorMsg(null);
      const selectedItems = scanResult.items.filter(i => selectedItemIds.has(i.id));
      const xdr = await buildSweepXdr(scanResult.publicKey, selectedItems, network);
      setTxXdr(xdr);
      setShowReviewModal(true);
    } catch (err: any) {
      setErrorMsg(err.message || 'Could not build the transaction.');
    }
  };

  const handleSignAndSubmit = async () => {
    if (!txXdr || !scanResult) return;

    setSigning(true);
    setErrorMsg(null);

    try {
      const signedXdr = await signWithFreighter(txXdr, network, scanResult.publicKey);
      const server = new (await import('@stellar/stellar-sdk')).Horizon.Server(
        network === 'TESTNET' ? 'https://horizon-testnet.stellar.org' : 'https://horizon.stellar.org'
      );
      const tx = new (await import('@stellar/stellar-sdk')).Transaction(signedXdr, network === 'TESTNET' ? (await import('@stellar/stellar-sdk')).Networks.TESTNET : (await import('@stellar/stellar-sdk')).Networks.PUBLIC);
      const response = await server.submitTransaction(tx);

      setSuccessMsg(`XLM recovered. Transaction hash: ${response.hash.substring(0, 12)}...`);
      setShowReviewModal(false);
      setTxXdr(null);
      await handleScan();
    } catch (err: any) {
      const message =
        typeof err?.message === 'string' && err.message.trim()
          ? err.message
          : typeof err === 'string' && err.trim()
            ? err
            : 'Transaction submission failed.';
      setErrorMsg(friendlyWalletMessage(message));
    } finally {
      setSigning(false);
    }
  };

  const totalRecoverableXlm = scanResult
    ? scanResult.items
        .filter(
          i =>
            i.isEligible &&
            selectedItemIds.has(i.id) &&
            (i.type === 'TRUSTLINE' || i.type === 'OFFER' || i.type === 'DATA_ENTRY')
        )
        .reduce((acc, i) => acc + i.xlmLocked, 0)
    : 0;

  const spendableXlm = scanResult
    ? Math.max(
        parseFloat(scanResult.nativeBalance) - scanResult.reserveXlm - scanResult.sellingLiabilities,
        0
      )
    : 0;

  const errorBlock = errorMsg ? (
    <div
      role="alert"
      className="flex items-start gap-2.5 rounded-xl border border-warn/25 bg-white px-4 py-3 text-sm text-warn"
    >
      <AlertTriangle className="mt-0.5 size-4 shrink-0" />
      <span>{errorMsg}</span>
    </div>
  ) : null;

  const successBlock = successMsg ? (
    <div
      role="status"
      className="flex items-start gap-2.5 rounded-xl border border-good/25 bg-white px-4 py-3 text-sm text-good"
    >
      <CheckCircle className="mt-0.5 size-4 shrink-0" />
      <span>{successMsg}</span>
    </div>
  ) : null;

  const renderItem = (item: SweepItem) => {
    const ai = aiClassifications.get(item.id);
    const isSelected = selectedItemIds.has(item.id);

    const recommendation = ai
      ? ai.recommendation === 'REMOVE'
        ? 'suggests removing'
        : ai.recommendation === 'KEEP'
          ? 'suggests keeping'
          : 'is unsure, check first'
      : null;
    const sourceLabel = ai ? (ai.source === 'GEMINI' ? 'Gemini' : 'Rule-based check') : null;
    const typeLabel = TYPE_LABELS[item.type];
    const showTypeLabel = !item.title.toLowerCase().startsWith(typeLabel.toLowerCase());

    return (
      <li key={item.id}>
        <label
          className={`flex items-start gap-4 py-5 ${
            item.isEligible ? 'cursor-pointer' : 'cursor-default'
          }`}
        >
          <span className="pt-0.5">
            <Checkbox
              checked={isSelected}
              disabled={!item.isEligible}
              onCheckedChange={() => toggleSelectItem(item.id)}
              aria-label={`Select ${item.title}`}
            />
          </span>

          <span
            className={`flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-6 ${
              item.isEligible ? '' : 'opacity-75'
            }`}
          >
            <span className="min-w-0">
              <span className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                <span className="text-[15px] font-medium text-ink sm:text-base">
                  {item.title}
                </span>
                {showTypeLabel && <span className="text-xs text-ink-faint">{typeLabel}</span>}
              </span>

              <span className="mt-1 block font-mono text-xs break-all text-ink-soft">
                {item.subtitle}
              </span>

              {ai && (
                <span className="mt-2 block text-sm leading-relaxed text-ink-soft">
                  <span className="font-medium text-ink">
                    {sourceLabel} {recommendation}.
                  </span>{' '}
                  {ai.reason}
                  {ai.source === 'FALLBACK' && ai.fallbackReason && (
                    <span className="text-ink-faint"> ({ai.fallbackReason})</span>
                  )}
                </span>
              )}

              {!item.isEligible && (
                <span className="mt-2 flex items-start gap-1.5 text-sm text-warn">
                  <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
                  <span>{item.ineligibilityReason}</span>
                </span>
              )}
            </span>

            <span className="flex shrink-0 flex-row items-baseline gap-2 sm:flex-col sm:items-end sm:gap-0.5">
              <span className="text-sm font-medium text-ink tabular-nums">
                {item.xlmLocked > 0
                  ? `${item.isEligible ? '+' : ''}${formatXlm(item.xlmLocked)} XLM`
                  : 'No reserve'}
              </span>
              <span className="text-xs text-ink-faint">
                {item.isEligible ? (isSelected ? 'Will unlock' : 'In reserve') : 'Kept'}
              </span>
            </span>
          </span>
        </label>
      </li>
    );
  };

  return (
    <div className="bg-white text-ink">
      {/* Hero */}
      <section
        className="relative overflow-hidden text-white"
        style={{ backgroundImage: HERO_BLUE }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-[-8%] size-[460px] rounded-full bg-[radial-gradient(circle_at_center,rgba(244,184,96,0.38),rgba(244,184,96,0)_64%)]"
        />
        <Clouds variant="hero" />
        <div className="relative mx-auto max-w-[1120px] px-5 pt-28 pb-20 sm:px-8 sm:pt-36 sm:pb-28 lg:pt-40 lg:pb-32">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-medium text-white/90 backdrop-blur-sm">
            <Sparkles className="size-3.5 text-sun" aria-hidden="true" />
            Stellar reserve cleanup
          </span>
          <h1 className="mt-5 max-w-3xl text-[2.75rem] leading-[1.05] font-semibold tracking-[-0.03em] sm:text-6xl lg:text-[4.75rem]">
            Give your wallet room to breathe.
          </h1>
          <p className="mt-6 max-w-xl text-base leading-relaxed text-white/85 sm:text-lg">
            Sweep finds empty trustlines and open offers that lock XLM in your Stellar account, then clears them in one signed transaction.
          </p>

          <form onSubmit={handleScan} className="mt-9 flex max-w-2xl flex-col gap-3 sm:flex-row">
            <label htmlFor="public-key" className="sr-only">
              Stellar public key
            </label>
            <Input
              id="public-key"
              type="text"
              value={inputKey}
              onChange={(e) => setInputKey(e.target.value)}
              placeholder="Paste a Stellar public key (G...)"
              autoComplete="off"
              spellCheck={false}
              className="h-14 flex-1 rounded-full border-transparent bg-white px-6 font-mono text-sm text-ink placeholder:font-sans placeholder:text-ink-faint focus-visible:border-white focus-visible:ring-white/50"
            />
            <Button
              type="submit"
              size="lg"
              variant="inverse"
              disabled={scanning}
              className="h-14 px-7 text-base max-sm:w-full"
            >
              {scanning ? (
                <>
                  <RefreshCw className="size-4 animate-spin" />
                  Scanning…
                </>
              ) : (
                'Scan wallet'
              )}
            </Button>
          </form>

          <p className="mt-4 text-sm text-white/75">
            Any Stellar public key works. Mainnet is read-only. Signing happens on Testnet.
          </p>

          {(errorBlock || successBlock || scanning) && (
            <div className="mt-6 max-w-2xl space-y-3">
              {!scanResult && errorBlock}
              {!scanResult && successBlock}
              {scanning && (
                <div className="max-w-md rounded-2xl border border-white/20 bg-white/10 px-4 py-3 backdrop-blur-sm">
                  <p className="flex items-center gap-2 text-sm text-white/90">
                    <RefreshCw className="size-4 animate-spin" />
                    Scanning the account and reviewing each entry…
                  </p>
                  <div className="mt-2.5 h-1 w-full overflow-hidden rounded-full bg-white/20">
                    <div className="progress-slide h-full w-1/3 rounded-full bg-white" />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      <WaveTransition from="#7CC4F0" to="#E3F2FC" />

      {/* Scan results, or the example reserve bar before the first scan */}
      {scanResult && !scanning ? (
        <section ref={resultsRef} className="scroll-mt-16 bg-sky-pale">
          <div className="mx-auto max-w-[1120px] px-5 py-12 sm:px-8 sm:py-16">
            <div className="rounded-[2rem] bg-white p-5 shadow-[0_24px_60px_-40px_rgba(11,79,138,0.4)] sm:p-8 lg:p-10">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
                    Scan results
                  </h2>
                  <p className="mt-2 text-sm text-ink-soft">
                    <span className="font-mono text-xs text-ink">
                      {shortKey(scanResult.publicKey)}
                    </span>
                    <span className="mx-2">·</span>
                    {scanResult.items.length}{' '}
                    {scanResult.items.length === 1 ? 'item' : 'items'}
                    <span className="mx-2">·</span>
                    {network === 'TESTNET' ? 'Testnet' : 'Mainnet'}
                  </p>
                </div>
                <Button
                  type="button"
                  onClick={handlePrepareSweep}
                  disabled={selectedItemIds.size === 0}
                  className="w-full sm:w-auto"
                >
                  {selectedItemIds.size === 0
                    ? 'Select an item to sweep'
                    : `Sweep ${selectedItemIds.size} ${selectedItemIds.size === 1 ? 'item' : 'items'}`}
                </Button>
              </div>

              {errorMsg && <div className="mt-6">{errorBlock}</div>}
              {successBlock && <div className="mt-6">{successBlock}</div>}

              <div className="mt-8 rounded-2xl border border-line bg-mist p-5 sm:p-6">
                <ReserveBar
                  balanceXlm={parseFloat(scanResult.nativeBalance)}
                  lockedXlm={scanResult.reserveXlm}
                  spendableXlm={spendableXlm}
                  unlockingXlm={totalRecoverableXlm}
                  note={
                    network === 'MAINNET'
                      ? 'Mainnet is read-only. Switch to Testnet to sign.'
                      : undefined
                  }
                />
              </div>

              {scanResult.items.length === 0 ? (
                <p className="py-10 text-sm text-ink-soft">
                  No trustlines, offers, data entries, or claimable balances were found for
                  this account. Nothing to sweep.
                </p>
              ) : (
                <ul className="mt-4 divide-y divide-line">
                  {scanResult.items.map(renderItem)}
                </ul>
              )}
            </div>
          </div>
        </section>
      ) : (
        <section className="relative overflow-hidden bg-sky-pale">
          <Clouds variant="light" className="opacity-70" />
          <div className="relative mx-auto grid max-w-[1120px] gap-10 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:items-center lg:gap-14">
            <div>
              <span className="text-xs font-medium tracking-wide text-sky-deep uppercase">
                What's at stake
              </span>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                Small entries, real XLM.
              </h2>
              <p className="mt-4 max-w-md text-base leading-relaxed text-ink-soft">
                Every empty trustline, open offer, and data entry holds 0.50 XLM in reserve.
                Sweep shows which ones are safe to clear and how much that frees.
              </p>
              <ul className="mt-7 space-y-3 text-[15px] text-ink-soft">
                {[
                  '1 XLM base reserve always stays locked.',
                  'Each extra entry adds 0.50 XLM to the reserve.',
                  'Funded trustlines are never offered for removal.',
                ].map((line) => (
                  <li key={line} className="flex items-start gap-2.5">
                    <span
                      aria-hidden="true"
                      className="mt-2 size-1.5 shrink-0 rounded-full bg-sky-deep"
                    />
                    {line}
                  </li>
                ))}
              </ul>
            </div>
            <ReserveBarDemo />
          </div>
        </section>
      )}

      {/* How it works */}
      <section className="relative overflow-hidden bg-white">
        <div className="mx-auto max-w-[1120px] px-5 py-14 sm:px-8 sm:py-20">
          <span className="text-xs font-medium tracking-wide text-sky-deep uppercase">
            Three steps
          </span>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
            How it works
          </h2>
          <div className="mt-10 grid gap-10 md:grid-cols-3 md:gap-8">
            {STEPS.map((step, idx) => {
              const Visual = STEP_VISUALS[idx];
              return (
                <div key={step.title}>
                  <Visual />
                  <span className="inline-flex items-center gap-2 text-xs font-medium tracking-wide text-ink-faint uppercase">
                    Step {idx + 1}
                  </span>
                  <h3 className="mt-2 text-xl font-medium tracking-tight">{step.title}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">
                    {step.body}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <WaveTransition from="#FFFFFF" to="#0C1B2A" />

      {/* Safety */}
      <section className="relative overflow-hidden bg-navy text-white">
        <Clouds variant="navy" />
        <div className="relative mx-auto max-w-[1120px] px-5 py-16 sm:px-8 sm:py-20">
          <div className="grid gap-12 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:items-center lg:gap-16">
            <div>
              <span className="text-xs font-medium tracking-wide text-sky-light uppercase">
                Guardrails
              </span>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                Safe by default
              </h2>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-white/70">
                The same rules run on every scan and every transaction.
              </p>
              <ul className="mt-8 space-y-3">
                {SAFETY_POINTS.map((point) => (
                  <li
                    key={point.title}
                    className="rounded-2xl border border-white/10 bg-white/[0.04] p-5"
                  >
                    <h3 className="text-base font-medium tracking-tight text-white">
                      {point.title}
                    </h3>
                    <p className="mt-1.5 text-[15px] leading-relaxed text-white/70">
                      {point.body}
                    </p>
                  </li>
                ))}
              </ul>
            </div>

            <div
              aria-hidden="true"
              className="rounded-[1.75rem] border border-white/10 bg-white/[0.05] p-5 backdrop-blur-sm sm:p-6"
            >
              <p className="text-xs font-medium tracking-wide text-white/50 uppercase">
                What Sweep will not touch
              </p>

              <div className="mt-4 rounded-2xl border border-white/10 bg-navy/70 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-white">USDC trustline</p>
                    <p className="mt-0.5 text-xs text-white/55">Holds 25.00 USDC</p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-sun/35 bg-sun/15 px-2.5 py-1 text-xs font-medium text-sun">
                    <Lock className="size-3" />
                    Funded · stays locked
                  </span>
                </div>

                <div className="mt-5 flex h-10 gap-[3px]">
                  <div className="h-full flex-[1.5] rounded-l-full bg-white/15" />
                  <div className="h-full flex-[3] bg-sun" />
                  <div className="h-full flex-[1] rounded-r-full bg-white/25" />
                </div>
                <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-xs text-white/60">
                  <span className="inline-flex items-baseline gap-1.5">
                    <span className="inline-block size-2 rounded-full bg-sun" />
                    Held in reserve{' '}
                    <span className="font-medium text-white tabular-nums">0.50 XLM</span>
                  </span>
                  <span>Not selectable</span>
                </div>
              </div>

              <div className="mt-3 flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-sky-light/15 text-sky-light">
                  <Lock className="size-4" />
                </span>
                <p className="text-sm leading-relaxed text-white/70">
                  A trustline with a balance stays locked. Sweep never offers to remove it,
                  and the base reserve is never touched.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <WaveTransition from="#0C1B2A" to="#E3F2FC" flip />

      {/* FAQ */}
      <section className="bg-sky-pale">
        <div className="mx-auto max-w-[1120px] px-5 py-14 sm:px-8 sm:py-20">
          <div className="grid gap-8 rounded-[2rem] bg-white p-5 shadow-[0_24px_60px_-40px_rgba(11,79,138,0.4)] sm:p-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16 lg:p-10">
            <div>
              <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Questions</h2>
              <p className="mt-3 text-base leading-relaxed text-ink-soft">
                Short answers about Stellar reserves.
              </p>
            </div>
            <div className="border-t border-line">
              {FAQ_ITEMS.map((item, idx) => (
                <Collapsible
                  key={item.q}
                  open={openFaq === idx}
                  onOpenChange={(open) => setOpenFaq(open ? idx : null)}
                  className="border-b border-line"
                >
                  <CollapsibleTrigger asChild>
                    <button
                      type="button"
                      className="flex w-full items-center justify-between gap-4 rounded-md py-5 text-left text-base font-medium text-ink outline-none transition-colors hover:text-sky-deep focus-visible:ring-2 focus-visible:ring-sky-deep/30"
                    >
                      {item.q}
                      <ChevronDown
                        aria-hidden="true"
                        className={`size-4 shrink-0 text-ink-faint transition-transform duration-200 ${
                          openFaq === idx ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <p className="pb-5 text-[15px] leading-relaxed text-ink-soft">
                      {item.a}
                    </p>
                  </CollapsibleContent>
                </Collapsible>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Review dialog */}
      <Dialog
        open={showReviewModal}
        onOpenChange={(open) => {
          if (!signing) setShowReviewModal(open);
        }}
      >
        <DialogContent className="max-w-xl overflow-hidden">
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-sky-deep via-sky-light to-sun"
          />
          <DialogHeader>
            <DialogTitle>Review transaction</DialogTitle>
            <DialogDescription>
              This batch has {selectedItemIds.size}{' '}
              {selectedItemIds.size === 1 ? 'operation' : 'operations'} and frees about{' '}
              {formatXlm(totalRecoverableXlm)} XLM once confirmed.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {errorMsg && <div>{errorBlock}</div>}
            <div>
              <p className="text-sm font-medium text-ink">Transaction XDR (Testnet)</p>
              <div className="mt-2 max-h-32 overflow-auto rounded-xl border border-line bg-mist p-3 font-mono text-xs leading-relaxed break-all text-ink-soft">
                {txXdr}
              </div>
            </div>
            <p className="flex items-start gap-2 text-sm leading-relaxed text-ink-soft">
              <Shield className="mt-0.5 size-4 shrink-0 text-sky-deep" aria-hidden="true" />
              <span>
                Signing happens inside Varial (formerly Freighter). Sweep never asks for, stores, or logs your secret key.
              </span>
            </p>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowReviewModal(false)}
              disabled={signing}
              className="w-full sm:w-auto"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleSignAndSubmit}
              disabled={signing}
              className="w-full sm:w-auto"
            >
              {signing ? (
                <>
                  <RefreshCw className="size-4 animate-spin" />
                  Signing…
                </>
              ) : (
                'Sign in Varial'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
