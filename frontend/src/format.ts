/** 35 → "GHS 35", 1980 → "GHS 1,980", 12.5 → "GHS 12.50" */
export function formatGhs(amount: number): string {
  const digits = Number.isInteger(amount) ? 0 : 2;
  return `GHS ${amount.toLocaleString("en-GH", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
}
