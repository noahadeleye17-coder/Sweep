/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  RefreshCw,
} from 'lucide-react';
import { createAndPopulateMessyWallet, MessyWalletSetupResult } from '../lib/testWallet';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { PageHero } from './PageHero';
import { WaveTransition, Clouds } from './Decor';

interface MessyWalletViewProps {
  onSelectKey: (publicKey: string) => void;
}

const DEMO_CONTENTS = [
  'Two empty trustlines',
  'One funded trustline',
  'One open sell offer',
  'Two data entries',
];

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
    <div className="bg-white text-ink">
      <PageHero
        title="Demo wallet"
        description="Creates a Testnet account with two empty trustlines, one funded trustline, an open sell offer, and two data entries. Funded through Friendbot."
      />

      <WaveTransition from="#7CC4F0" to="#E3F2FC" />

      <section className="relative overflow-hidden bg-sky-pale">
        <Clouds variant="light" className="opacity-70" />
        <div className="relative mx-auto max-w-3xl px-5 py-12 sm:px-8 sm:py-16">
          <div className="rounded-[2rem] bg-white p-5 shadow-[0_24px_60px_-40px_rgba(11,79,138,0.4)] sm:p-8 lg:p-10">
            {!wallet || !wallet.success ? (
              <div className="space-y-7">
                <div>
                  <h2 className="text-xl font-medium tracking-tight sm:text-2xl">
                    A wallet built to be swept
                  </h2>
                  <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">
                    A fresh Testnet account with a mix of entries, so you can see what Sweep
                    finds and what it leaves alone.
                  </p>
                  <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                    {DEMO_CONTENTS.map((item) => (
                      <li
                        key={item}
                        className="flex items-center gap-2.5 rounded-xl border border-line bg-mist px-3.5 py-2.5 text-sm text-ink"
                      >
                        <span
                          aria-hidden="true"
                          className="size-1.5 shrink-0 rounded-full bg-sky-light"
                        />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="border-t border-line pt-6">
                  <Button
                    type="button"
                    size="lg"
                    onClick={handleGenerate}
                    disabled={generating}
                    className="max-sm:w-full"
                  >
                    {generating ? (
                      <>
                        <RefreshCw className="size-4 animate-spin" />
                        Creating wallet…
                      </>
                    ) : (
                      'Create demo wallet'
                    )}
                  </Button>

                  {generating && (
                    <div
                      className="mt-5 rounded-2xl border border-sky-light/50 bg-sky-wash p-4"
                      role="status"
                    >
                      <p className="flex items-center gap-2 text-sm font-medium text-sky-deep">
                        <RefreshCw className="size-4 animate-spin" />
                        {progressMsg || 'Creating wallet…'}
                      </p>
                      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white">
                        <div className="progress-slide h-full w-1/3 rounded-full bg-sky-deep" />
                      </div>
                      <p className="mt-3 text-xs leading-relaxed text-ink-soft">
                        This can take a few seconds while Friendbot funds the account and each
                        setup transaction is confirmed.
                      </p>
                    </div>
                  )}

                  {wallet && wallet.error && (
                    <div
                      role="alert"
                      className="mt-5 flex items-start gap-3 rounded-2xl border border-warn/25 bg-sun-soft p-4 text-sm text-warn"
                    >
                      <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                      <div className="min-w-0 space-y-1">
                        <p className="font-medium">
                          Failed step: {wallet.failedStep || 'Unknown step'}
                          {wallet.horizonStatus ? ` (HTTP ${wallet.horizonStatus})` : ''}
                        </p>
                        <p className="leading-relaxed">{wallet.error}</p>
                        {wallet.resultCodes && (
                          <div className="space-y-1 pt-1 font-mono text-xs break-all">
                            <p>
                              result_codes.transaction:{' '}
                              {wallet.resultCodes.transaction ?? 'n/a'}
                            </p>
                            <p>
                              result_codes.operations: [
                              {wallet.resultCodes.operations?.join(', ') ?? ''}]
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-8">
                <div
                  role="status"
                  className="flex items-start gap-3 rounded-2xl border border-good/20 bg-[#eefaf4] p-4 sm:p-5"
                >
                  <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-good" aria-hidden="true" />
                  <div>
                    <p className="text-base font-medium text-ink">Wallet ready</p>
                    <p className="mt-1 text-sm leading-relaxed text-ink-soft">
                      Two empty trustlines, one funded trustline, one open offer, and two data
                      entries. Scan it to see what Sweep offers to clear.
                    </p>
                  </div>
                </div>

                <div className="grid gap-3 border-b border-line pb-6 sm:grid-cols-[9rem_minmax(0,1fr)] sm:items-start sm:gap-6">
                  <label htmlFor="demo-public-key" className="text-sm text-ink-soft sm:pt-3">
                    Public key
                  </label>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Input
                      id="demo-public-key"
                      type="text"
                      readOnly
                      value={wallet.publicKey}
                      className="border-line bg-mist font-mono text-xs"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => handleCopy(wallet.publicKey)}
                      className="shrink-0"
                    >
                      {copied ? (
                        <Check className="size-4 text-good" />
                      ) : (
                        <Copy className="size-4" />
                      )}
                      {copied ? 'Copied' : 'Copy'}
                    </Button>
                  </div>
                </div>

                <div className="grid gap-3 border-b border-line pb-6 sm:grid-cols-[9rem_minmax(0,1fr)] sm:items-start sm:gap-6">
                  <label htmlFor="demo-secret-key" className="text-sm text-ink-soft sm:pt-3">
                    Secret key
                  </label>
                  <div>
                    <Input
                      id="demo-secret-key"
                      type="text"
                      readOnly
                      value={wallet.secretKey}
                      className="border-sun/50 bg-sun-soft font-mono text-xs text-warn"
                    />
                    <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                      Shown once. Never stored on a server, and never use it on Mainnet.
                    </p>
                  </div>
                </div>

                {wallet.setupTxHashes && wallet.setupTxHashes.length > 0 && (
                  <div className="grid gap-3 border-b border-line pb-6 sm:grid-cols-[9rem_minmax(0,1fr)] sm:items-start sm:gap-6">
                    <span className="text-sm text-ink-soft">Setup transactions</span>
                    <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line">
                      {wallet.setupTxHashes.map((hash, idx) => (
                        <li
                          key={idx}
                          className="flex flex-col gap-1 bg-mist/60 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                        >
                          <span className="text-sm text-ink">
                            Transaction {idx + 1}{' '}
                            <span className="font-mono text-xs text-ink-soft">
                              {hash.substring(0, 16)}…
                            </span>
                          </span>
                          <a
                            href={`https://stellar.expert/explorer/testnet/tx/${hash}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex shrink-0 items-center gap-1.5 text-sm text-sky-deep underline-offset-4 hover:underline"
                          >
                            Explorer
                            <ExternalLink className="size-3.5" aria-hidden="true" />
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm leading-relaxed text-ink-soft">
                    Ready when you are. The next step is a read-only scan.
                  </p>
                  <Button
                    type="button"
                    onClick={() => onSelectKey(wallet.publicKey)}
                    className="shrink-0 max-sm:w-full"
                  >
                    Scan this wallet
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
