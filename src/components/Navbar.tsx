/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from "react";
import { Menu } from "lucide-react";
import { Button } from "./ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "./ui/sheet";
import { shortKey } from "../lib/format";
import { LogoMark } from "./Logo";

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  network: "TESTNET" | "MAINNET";
  setNetwork: (net: "TESTNET" | "MAINNET") => void;
  publicKey: string | null;
  onConnect: () => void;
  onDisconnect: () => void;
}

const NAV_ITEMS = [
  { id: "dashboard", label: "Scan" },
  { id: "messy-wallet", label: "Demo wallet" },
  { id: "safety-tests", label: "Safety checks" },
];

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  network,
  setNetwork,
  publicKey,
  onConnect,
  onDisconnect,
}) => {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 12);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const onBlue = !scrolled;
  const solid = !onBlue;

  const go = (tab: string) => {
    setActiveTab(tab);
    setMenuOpen(false);
  };

  const toggleNetwork = () => {
    setNetwork(network === "TESTNET" ? "MAINNET" : "TESTNET");
  };

  const networkLabel =
    network === "TESTNET" ? (
      "Testnet"
    ) : (
      <>
        Mainnet
        <span className="hidden sm:inline"> · read-only</span>
      </>
    );

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-colors duration-300 ${
        solid
          ? "border-b border-line bg-white/95 backdrop-blur-md"
          : "border-b border-white/15 bg-white/10 backdrop-blur-md"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-[1120px] items-center justify-between gap-3 px-5 sm:px-8">
        <button
          type="button"
          onClick={() => go("dashboard")}
          className="flex items-center gap-2.5 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-sky-deep/30"
          aria-label="Sweep home"
        >
          <LogoMark dark={onBlue} className="h-8 w-8 shrink-0" />
          <span
            className={`text-[17px] font-semibold tracking-tight ${
              solid ? "text-ink" : "text-white"
            }`}
          >
            Sweep
          </span>
        </button>

        <nav
          className="hidden items-center gap-1 min-[900px]:flex"
          aria-label="Main"
        >
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => go(item.id)}
                className={`rounded-full px-3.5 py-1.5 text-sm transition-colors ${
                  active
                    ? solid
                      ? "bg-mist font-medium text-ink"
                      : "bg-white/15 font-medium text-white"
                    : solid
                      ? "text-ink-soft hover:text-ink"
                      : "text-white/80 hover:text-white"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={toggleNetwork}
            title="Switch network. Mainnet is read-only."
            className={`inline-flex h-9 items-center gap-2 rounded-full border px-3 text-xs font-medium whitespace-nowrap transition-colors ${
              solid
                ? "border-line text-ink-soft hover:bg-mist hover:text-ink"
                : "border-white/25 text-white/90 hover:bg-white/10"
            }`}
          >
            <span
              aria-hidden="true"
              className={`size-1.5 rounded-full ${
                solid ? "bg-sky-deep" : "bg-sky-light"
              }`}
            />
            {networkLabel}
          </button>

          {publicKey ? (
            <div className="hidden items-center gap-2 min-[900px]:flex">
              <span
                className={`rounded-full border px-3 py-1.5 font-mono text-xs ${
                  solid
                    ? "border-line text-ink-soft"
                    : "border-white/25 text-white/85"
                }`}
              >
                {shortKey(publicKey)}
              </span>
              <Button
                type="button"
                size="sm"
                variant={solid ? "ghost" : "quiet"}
                onClick={onDisconnect}
              >
                Disconnect
              </Button>
            </div>
          ) : (
            <Button
              type="button"
              size="sm"
              variant={solid ? "default" : "inverse"}
              onClick={onConnect}
              className="hidden min-[900px]:inline-flex"
            >
              Connect wallet
            </Button>
          )}

          <Button
            type="button"
            size="icon"
            variant="ghost"
            aria-label="Open menu"
            onClick={() => setMenuOpen(true)}
            className={`min-[900px]:hidden ${
              solid
                ? "text-ink hover:bg-mist"
                : "text-white hover:bg-white/10"
            }`}
          >
            <Menu className="size-5" />
          </Button>
        </div>
      </div>

      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="right" className="p-0">
          <SheetHeader className="border-b border-line pb-5">
            <SheetTitle>Sweep</SheetTitle>
            <SheetDescription>Clear locked XLM on Stellar.</SheetDescription>
          </SheetHeader>

          <nav className="flex flex-col px-5" aria-label="Mobile">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => go(item.id)}
                  className={`rounded-md border-b border-line py-3.5 text-left text-base outline-none transition-colors focus-visible:ring-2 focus-visible:ring-sky-deep/30 focus-visible:ring-inset focus-visible:ring-offset-0 ${
                    active
                      ? "font-medium text-ink"
                      : "text-ink-soft hover:text-ink"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <SheetFooter className="mt-auto gap-3 border-t border-line">
            {publicKey ? (
              <>
                <p className="font-mono text-xs break-all text-ink-soft">
                  {publicKey}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  onClick={() => {
                    onDisconnect();
                    setMenuOpen(false);
                  }}
                >
                  Disconnect
                </Button>
              </>
            ) : (
              <Button
                type="button"
                className="w-full"
                onClick={() => {
                  onConnect();
                  setMenuOpen(false);
                }}
              >
                Connect wallet
              </Button>
            )}
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </header>
  );
};
