/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, RefreshCw, ShieldCheck, XCircle } from 'lucide-react';
import { runSafetyTests, SafetyTestResult } from '../lib/safetyTests';
import { Button } from './ui/button';
import { PageHero } from './PageHero';
import { WaveTransition, Clouds } from './Decor';

const COVERS = [
  'Balance protection',
  'Key handling',
  'Removal rules',
];

export const SafetyTestsView: React.FC = () => {
  const [running, setRunning] = useState(false);
  const [results, setResults] = useState<SafetyTestResult[] | null>(null);

  const handleRunTests = async () => {
    setRunning(true);
    const res = await runSafetyTests();
    setResults(res);
    setRunning(false);
  };

  const passedCount = results?.filter((r) => r.passed).length ?? 0;
  const allPassed = !!results && passedCount === results.length;

  return (
    <div className="bg-white text-ink">
      <PageHero
        title="Safety checks"
        description="Run the built-in checks for balance protection, key handling, and removal rules."
      />

      <WaveTransition from="#7CC4F0" to="#E3F2FC" />

      <section className="relative overflow-hidden bg-sky-pale">
        <Clouds variant="light" className="opacity-70" />
        <div className="relative mx-auto max-w-3xl px-5 py-12 sm:px-8 sm:py-16">
          <div className="rounded-[2rem] bg-white p-5 shadow-[0_24px_60px_-40px_rgba(11,79,138,0.4)] sm:p-8 lg:p-10">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-xl font-medium tracking-tight sm:text-2xl">
                  Automated checks
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                  Each check runs against the safety rules in the app.
                </p>
              </div>
              <Button
                type="button"
                onClick={handleRunTests}
                disabled={running}
                className="max-sm:w-full"
              >
                {running ? (
                  <>
                    <RefreshCw className="size-4 animate-spin" />
                    Running…
                  </>
                ) : results ? (
                  'Run checks again'
                ) : (
                  'Run checks'
                )}
              </Button>
            </div>

            {!results && !running && (
              <div className="mt-7 rounded-2xl border border-line bg-mist p-5 sm:p-6">
                <span className="flex size-10 items-center justify-center rounded-full bg-sky-wash text-sky-deep">
                  <ShieldCheck className="size-5" aria-hidden="true" />
                </span>
                <p className="mt-4 text-[15px] leading-relaxed text-ink-soft">
                  Nothing has run yet. The checks cover:
                </p>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {COVERS.map((item) => (
                    <li
                      key={item}
                      className="rounded-full border border-line bg-white px-3 py-1.5 text-sm text-ink"
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {running && (
              <div
                className="mt-7 rounded-2xl border border-sky-light/50 bg-sky-wash p-4 sm:p-5"
                role="status"
              >
                <p className="flex items-center gap-2 text-sm font-medium text-sky-deep">
                  <RefreshCw className="size-4 animate-spin" />
                  Running the safety checks…
                </p>
                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white">
                  <div className="progress-slide h-full w-1/3 rounded-full bg-sky-deep" />
                </div>
              </div>
            )}

            {results && !running && (
              <div className="mt-7">
                <div
                  role="status"
                  className={`flex items-start gap-3 rounded-2xl border p-4 sm:p-5 ${
                    allPassed
                      ? 'border-good/20 bg-[#eefaf4]'
                      : 'border-warn/25 bg-sun-soft'
                  }`}
                >
                  {allPassed ? (
                    <CheckCircle2
                      className="mt-0.5 size-5 shrink-0 text-good"
                      aria-hidden="true"
                    />
                  ) : (
                    <AlertTriangle
                      className="mt-0.5 size-5 shrink-0 text-warn"
                      aria-hidden="true"
                    />
                  )}
                  <div>
                    <p className="text-base font-medium text-ink">
                      {allPassed
                        ? `${passedCount} of ${results.length} checks passed`
                        : `${passedCount} of ${results.length} checks passed — review the failed checks`}
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-ink-soft">
                      {allPassed
                        ? 'The core safety rules held: funded entries stay, secret keys stay out, and removal stays scoped.'
                        : 'A failed check means a rule did not hold in this run. Read the note below before sweeping.'}
                    </p>
                  </div>
                </div>

                <ul className="mt-5 space-y-2.5">
                  {results.map((r, idx) => (
                    <li
                      key={idx}
                      className={`flex items-start gap-3 rounded-2xl border p-4 sm:p-5 ${
                        r.passed
                          ? 'border-line bg-mist/60'
                          : 'border-warn/25 bg-sun-soft'
                      }`}
                    >
                      {r.passed ? (
                        <CheckCircle2
                          className="mt-0.5 size-5 shrink-0 text-good"
                          aria-hidden="true"
                        />
                      ) : (
                        <XCircle
                          className="mt-0.5 size-5 shrink-0 text-warn"
                          aria-hidden="true"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="text-[15px] font-medium text-ink">
                          {r.testName}{' '}
                          <span
                            className={`text-sm font-normal ${
                              r.passed ? 'text-good' : 'text-warn'
                            }`}
                          >
                            {r.passed ? 'Passed' : 'Failed'}
                          </span>
                        </p>
                        <p className="mt-1 text-sm leading-relaxed text-ink-soft">
                          {r.message}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
