import React from "react";
import { formatXlm } from "../lib/format";

interface ReserveBarProps {
  balanceXlm: number;
  lockedXlm: number;
  spendableXlm?: number;
  unlockingXlm?: number;
  label?: string;
  note?: string;
  className?: string;
}

export const ReserveBar: React.FC<ReserveBarProps> = ({
  balanceXlm,
  lockedXlm,
  spendableXlm,
  unlockingXlm = 0,
  label = "Reserve",
  note,
  className = "",
}) => {
  const balance = Number.isFinite(balanceXlm) ? Math.max(balanceXlm, 0) : 0;
  const lockedNow = Number.isFinite(lockedXlm) ? Math.max(lockedXlm, 0) : 0;
  const unlocking = Math.max(Number.isFinite(unlockingXlm) ? unlockingXlm : 0, 0);

  const total = Math.max(balance, lockedNow, 0.0001);
  const unlockingInBar = Math.min(unlocking, lockedNow);
  const lockedRemaining = Math.max(lockedNow - unlockingInBar, 0);
  const spendableNow =
    spendableXlm !== undefined && Number.isFinite(spendableXlm)
      ? Math.max(spendableXlm, 0)
      : Math.max(total - lockedNow, 0);

  const segments = [
    { key: "locked", value: lockedRemaining, className: "bg-ink" },
    { key: "unlocking", value: unlockingInBar, className: "bg-sky-light" },
    { key: "spendable", value: spendableNow, className: "bg-[#e3edf4]" },
  ].filter((segment) => segment.value > 0);

  const ariaLabel = `Reserve bar: ${formatXlm(lockedNow)} XLM locked, ${formatXlm(
    spendableNow
  )} XLM spendable${
    unlocking > 0 ? `, ${formatXlm(unlocking)} XLM unlocking with the current selection` : ""
  }.`;

  return (
    <div className={className}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <span className="text-sm text-ink-soft">{label}</span>
        <span className="text-sm text-ink-soft tabular-nums">
          Balance {formatXlm(total)} XLM
        </span>
      </div>

      <div className="mt-3 flex flex-wrap items-baseline gap-x-6 gap-y-2 text-sm text-ink-soft">
        <span className="inline-flex items-baseline gap-2">
          <span
            aria-hidden="true"
            className="inline-block size-2.5 translate-y-[-1px] rounded-full bg-ink"
          />
          <span>
            Locked{" "}
            <span className="font-medium text-ink tabular-nums">
              {formatXlm(lockedNow)} XLM
            </span>
          </span>
        </span>

        <span className="inline-flex items-baseline gap-2">
          <span
            aria-hidden="true"
            className="inline-block size-2.5 translate-y-[-1px] rounded-full bg-[#e3edf4] ring-1 ring-line"
          />
          <span>
            Spendable{" "}
            <span className="font-medium text-ink tabular-nums">
              {formatXlm(spendableNow)} XLM
            </span>
          </span>
        </span>

        {unlocking > 0 && (
          <span className="inline-flex items-baseline gap-2">
            <span
              aria-hidden="true"
              className="inline-block size-2.5 translate-y-[-1px] rounded-full bg-sky-light"
            />
            <span>
              Unlocks{" "}
              <span className="font-medium text-ink tabular-nums">
                +{formatXlm(unlocking)} XLM
              </span>
            </span>
          </span>
        )}
      </div>

      <div
        role="img"
        aria-label={ariaLabel}
        className="mt-3 flex h-4 w-full gap-[2px] overflow-hidden rounded-full"
      >
        {segments.map((segment) => (
          <div
            key={segment.key}
            className={`h-full rounded-full transition-[flex-grow] duration-500 ease-out ${segment.className}`}
            style={{
              flexGrow: segment.value,
              flexBasis: 0,
              minWidth: 10,
            }}
          />
        ))}
      </div>

      {note && <p className="mt-3 text-sm text-ink-soft">{note}</p>}
    </div>
  );
};
