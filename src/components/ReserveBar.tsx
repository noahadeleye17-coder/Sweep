import React from "react";
import { formatXlm } from "../lib/format";

interface ReserveBarProps {
  balanceXlm: number;
  lockedXlm: number;
  unlockingXlm?: number;
  label?: string;
  note?: string;
  className?: string;
}

export const ReserveBar: React.FC<ReserveBarProps> = ({
  balanceXlm,
  lockedXlm,
  unlockingXlm = 0,
  label = "Reserve",
  note,
  className = "",
}) => {
  const balance = Number.isFinite(balanceXlm) ? Math.max(balanceXlm, 0) : 0;
  const lockedNow = Number.isFinite(lockedXlm) ? Math.max(lockedXlm, 0) : 0;
  const unlocking = Math.min(
    Math.max(Number.isFinite(unlockingXlm) ? unlockingXlm : 0, 0),
    lockedNow
  );

  const total = Math.max(balance, lockedNow, 0.0001);
  const lockedAfter = Math.max(lockedNow - unlocking, 0);
  const spendableNow = Math.max(total - lockedNow, 0);
  const spendableAfter = Math.max(total - lockedAfter, 0);

  const segments = [
    { key: "locked", value: lockedAfter, className: "bg-ink" },
    { key: "unlocking", value: unlocking, className: "bg-sky-light" },
    { key: "spendable", value: spendableNow, className: "bg-[#e3edf4]" },
  ].filter((segment) => segment.value > 0);

  const ariaLabel = `Reserve bar: ${formatXlm(lockedAfter)} XLM locked, ${formatXlm(
    spendableAfter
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
              {formatXlm(lockedAfter)} XLM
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
              {formatXlm(spendableAfter)} XLM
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
