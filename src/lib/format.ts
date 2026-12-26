export function formatXlm(amount: number): string {
  if (!Number.isFinite(amount)) return "0.00";
  const clamped = Math.max(0, amount);
  if (clamped >= 1000) {
    return clamped.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }
  return clamped.toFixed(2);
}

export function shortKey(key: string): string {
  if (key.length <= 12) return key;
  return `${key.slice(0, 4)}…${key.slice(-4)}`;
}

export function friendlyWalletMessage(message: string): string {
  return message.replace(/Freighter/g, "Varial (formerly Freighter)");
}
