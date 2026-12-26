import React from "react";
import { LogoMark } from "./Logo";
import { WaveTransition, Clouds } from "./Decor";

interface FooterProps {
  onNavigate: (tab: string) => void;
}

const LINKS = [
  { id: "dashboard", label: "Scan" },
  { id: "messy-wallet", label: "Demo wallet" },
  { id: "safety-tests", label: "Safety checks" },
];

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => (
  <footer className="relative">
    <WaveTransition from="#E3F2FC" to="#0C1B2A" />
    <div className="relative overflow-hidden bg-navy text-white">
      <Clouds variant="navy" className="opacity-80" />
      <div className="relative mx-auto max-w-[1120px] px-5 py-12 sm:px-8 sm:py-14">
        <div className="flex flex-col gap-8 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-sm">
            <button
              type="button"
              onClick={() => onNavigate("dashboard")}
              className="inline-flex items-center gap-2.5 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-sky-light/50"
              aria-label="Sweep home"
            >
              <LogoMark dark className="h-8 w-8 shrink-0" />
              <span className="text-[17px] font-semibold tracking-tight text-white">
                Sweep
              </span>
            </button>
            <p className="mt-3 text-sm leading-relaxed text-white/70">
              Clear empty trustlines, open offers and data entries that lock XLM on Stellar.
            </p>
          </div>

          <nav aria-label="Footer" className="flex flex-col gap-2 sm:items-end">
            {LINKS.map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => onNavigate(link.id)}
                className="w-fit rounded-md text-sm text-white/75 outline-none transition-colors hover:text-white focus-visible:ring-2 focus-visible:ring-sky-light/50"
              >
                {link.label}
              </button>
            ))}
          </nav>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-white/10 pt-6 text-xs leading-relaxed text-white/55 sm:flex-row sm:items-center sm:justify-between">
          <p>Testnet and Mainnet (read-only) · Signing in Varial (formerly Freighter)</p>
          <p>Sweep never asks for your wallet's secret key.</p>
        </div>
      </div>
    </div>
  </footer>
);
