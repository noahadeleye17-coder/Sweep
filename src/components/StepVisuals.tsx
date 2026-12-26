import React from "react";
import { Check, Lock, Search } from "lucide-react";
import { LogoMark } from "./Logo";

const Frame: React.FC<{ children: React.ReactNode; tone?: "light" | "sky" }> = ({
  children,
  tone = "light",
}) => (
  <div
    aria-hidden="true"
    className={`relative mb-5 flex h-44 w-full items-center justify-center overflow-hidden rounded-2xl border border-line ${
      tone === "sky" ? "bg-sky-wash" : "bg-mist"
    } px-4`}
  >
    {children}
  </div>
);

export const ScanVisual: React.FC = () => (
  <Frame tone="sky">
    <div className="w-full max-w-[280px]">
      <div className="relative overflow-hidden rounded-xl border border-line bg-white px-3 py-2.5 shadow-[0_8px_24px_-14px_rgba(12,27,42,0.35)]">
        <div className="flex items-center gap-2">
          <Search className="size-3.5 shrink-0 text-sky-deep" />
          <span className="truncate font-mono text-[11px] text-ink-soft">
            GDB3...K7QW
          </span>
        </div>
        <div className="scan-beam absolute inset-y-1 left-0 w-10 rounded-full bg-gradient-to-r from-transparent via-sky-light/80 to-transparent" />
      </div>

      <div className="mt-3 space-y-2">
        {[
          { w: "w-[78%]", dot: "bg-sky-light" },
          { w: "w-[64%]", dot: "bg-ink/70" },
          { w: "w-[84%]", dot: "bg-sun" },
        ].map((row, idx) => (
          <div
            key={idx}
            className="flex items-center gap-2 rounded-lg border border-line/80 bg-white/90 px-3 py-2"
          >
            <span className={`size-1.5 shrink-0 rounded-full ${row.dot}`} />
            <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
              <span className={`block h-full ${row.w} rounded-full bg-ink/15`} />
            </span>
          </div>
        ))}
      </div>
    </div>
  </Frame>
);

export const ReviewVisual: React.FC = () => (
  <Frame>
    <div className="w-full max-w-[280px] space-y-2">
      {[
        { name: "Empty trustline", tag: "Clear · +0.50", tone: "clear" },
        { name: "Open offer", tag: "Clear · +0.50", tone: "clear" },
        { name: "Funded trustline", tag: "Keep locked", tone: "keep" },
      ].map((row) => (
        <div
          key={row.name}
          className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 ${
            row.tone === "keep"
              ? "border-sun/50 bg-sun-soft"
              : "border-line bg-white shadow-[0_6px_18px_-14px_rgba(12,27,42,0.4)]"
          }`}
        >
          <span className="flex min-w-0 items-center gap-2">
            <span
              className={`flex size-4 shrink-0 items-center justify-center rounded-[5px] ${
                row.tone === "keep" ? "bg-sun text-ink" : "bg-sky-deep text-white"
              }`}
            >
              {row.tone === "keep" ? (
                <Lock className="size-2.5" />
              ) : (
                <Check className="size-3" />
              )}
            </span>
            <span className="truncate text-[12px] font-medium text-ink">
              {row.name}
            </span>
          </span>
          <span
            className={`shrink-0 text-[10px] font-medium ${
              row.tone === "keep" ? "text-warn" : "text-ink-soft"
            }`}
          >
            {row.tag}
          </span>
        </div>
      ))}
    </div>
  </Frame>
);

export const ApproveVisual: React.FC = () => (
  <Frame tone="sky">
    <div className="w-full max-w-[250px] rounded-2xl border border-white/10 bg-navy p-3.5 text-white shadow-[0_18px_36px_-20px_rgba(12,27,42,0.7)]">
      <div className="flex items-center gap-2">
        <span className="flex size-8 items-center justify-center rounded-xl bg-white/10">
          <LogoMark dark className="h-5 w-5" />
        </span>
        <span className="min-w-0">
          <span className="block truncate text-[12px] font-semibold">
            Varial (formerly Freighter)
          </span>
          <span className="block text-[10px] text-white/60">Testnet</span>
        </span>
      </div>

      <div className="mt-3 rounded-xl bg-white/8 px-3 py-2 text-[11px] text-white/80">
        <div className="flex items-center justify-between gap-2">
          <span>Operations</span>
          <span className="font-medium text-white">3</span>
        </div>
        <div className="mt-1 flex items-center justify-between gap-2">
          <span>Frees</span>
          <span className="font-medium text-sky-light">+1.50 XLM</span>
        </div>
      </div>

      <div className="mt-3 flex h-8 items-center justify-center rounded-full bg-white text-[11px] font-semibold text-ink">
        Approve transaction
      </div>
    </div>
  </Frame>
);

export const STEP_VISUALS = [ScanVisual, ReviewVisual, ApproveVisual];
