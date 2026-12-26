import React, { useCallback, useEffect, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import { Button } from "./ui/button";
import { formatXlm } from "../lib/format";

const BLOCKS = 6;
const BASE_BALANCE = 12;
const BASE_LOCKED = 4;
const FINAL_LOCKED = 1;

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export const ReserveBarDemo: React.FC = () => {
  const [progress, setProgress] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const startedRef = useRef(false);
  const rafRef = useRef<number | null>(null);

  const stop = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const run = useCallback(
    (immediate = false) => {
      stop();
      const reduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      if (immediate || reduced) {
        setProgress(1);
        return;
      }

      setProgress(0);
      const duration = 3200;
      const start = performance.now();

      const tick = (now: number) => {
        const p = clamp01((now - start) / duration);
        setProgress(p);
        if (p < 1) {
          rafRef.current = requestAnimationFrame(tick);
        } else {
          rafRef.current = null;
        }
      };
      rafRef.current = requestAnimationFrame(tick);
    },
    [stop]
  );

  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;

    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setProgress(1);
      startedRef.current = true;
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !startedRef.current) {
            startedRef.current = true;
            run(false);
          }
        });
      },
      { threshold: 0.35 }
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
      stop();
    };
  }, [run, stop]);

  const lifts = Array.from({ length: BLOCKS }, (_, i) => {
    const start = 0.06 + i * 0.09;
    return easeOut(clamp01((progress - start) / 0.36));
  });

  const avgLift =
    lifts.reduce((acc, lift) => acc + lift, 0) / lifts.length;
  const unlocked = (BASE_LOCKED - FINAL_LOCKED) * avgLift;
  const lockedNow = BASE_LOCKED - unlocked;
  const spendableNow = BASE_BALANCE - lockedNow;
  const done = progress >= 1;

  return (
    <div ref={containerRef} className="rounded-[1.75rem] bg-white p-5 shadow-[0_24px_60px_-36px_rgba(11,79,138,0.45)] sm:p-8">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <span className="text-sm text-ink-soft">Example</span>
        <span className="text-sm text-ink-soft tabular-nums">
          Balance {formatXlm(BASE_BALANCE)} XLM
        </span>
      </div>

      <div className="mt-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div>
          <p className="text-xs font-medium tracking-wide text-ink-faint uppercase">
            Spendable
          </p>
          <p className="mt-1 text-4xl font-semibold tracking-[-0.03em] text-ink tabular-nums sm:text-5xl">
            {formatXlm(spendableNow)}{" "}
            <span className="text-lg font-medium text-ink-soft sm:text-xl">XLM</span>
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs font-medium tracking-wide text-ink-faint uppercase">
            Freed
          </p>
          <p
            className={`mt-1 text-2xl font-semibold tabular-nums transition-colors duration-500 sm:text-3xl ${
              done ? "text-good" : "text-ink-soft"
            }`}
          >
            +{formatXlm(unlocked)}
          </p>
        </div>
      </div>

      <div className="relative mt-2 pt-14">
        <div className="flex h-11 w-full gap-[3px] sm:h-12">
          <div
            aria-hidden="true"
            className="h-full rounded-l-full bg-[#e3edf4] ring-1 ring-line ring-inset transition-[flex-grow] duration-100 ease-linear"
            style={{ flexGrow: BASE_BALANCE - BASE_LOCKED + unlocked, flexBasis: 0 }}
          />
          <div
            aria-hidden="true"
            className="h-full bg-ink transition-[flex-grow] duration-100 ease-linear"
            style={{ flexGrow: 1, flexBasis: 0, minWidth: 12 }}
          />
          {lifts.map((lift, i) => (
            <div
              key={i}
              aria-hidden="true"
              className="relative h-full rounded-[10px] bg-sky-light ring-1 ring-sky-deep/15 will-change-transform"
              style={{
                flexGrow: 0.5 * (1 - lift),
                flexBasis: 0,
                minWidth: 0,
                transform: `translateY(${-lift * 46}px) rotate(${lift * (i % 2 === 0 ? -7 : 7)}deg) scale(${1 - lift * 0.18})`,
                opacity: lift >= 1 ? 0 : 1 - Math.pow(lift, 3) * 0.9,
              }}
            />
          ))}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-baseline gap-x-5 gap-y-2 text-sm text-ink-soft">
        <span className="inline-flex items-baseline gap-2">
          <span
            aria-hidden="true"
            className="inline-block size-2.5 translate-y-[-1px] rounded-full bg-ink"
          />
          Locked{" "}
          <span className="font-medium text-ink tabular-nums">
            {formatXlm(lockedNow)} XLM
          </span>
        </span>
        <span className="inline-flex items-baseline gap-2">
          <span
            aria-hidden="true"
            className="inline-block size-2.5 translate-y-[-1px] rounded-full bg-sky-light"
          />
          Six 0.5 XLM entries
        </span>
        <span className="inline-flex items-baseline gap-2">
          <span
            aria-hidden="true"
            className="inline-block size-2.5 translate-y-[-1px] rounded-full bg-[#e3edf4] ring-1 ring-line"
          />
          Spendable
        </span>
      </div>

      <div className="mt-5 flex flex-col gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm leading-relaxed text-ink-soft">
          An account with 12 XLM and 4 XLM reserved. Sweeping six empty entries frees 3 XLM,
          and the 1 XLM base reserve stays locked.
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => {
            run(false);
          }}
          className="shrink-0 self-start sm:self-auto"
        >
          <RotateCcw className="size-3.5" />
          Replay
        </Button>
      </div>
    </div>
  );
};
