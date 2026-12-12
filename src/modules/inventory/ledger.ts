export type LedgerEntry = {
  delta: number;
};

export function stockFrom(entries: LedgerEntry[]): number {
  return entries.reduce((total, entry) => total + entry.delta, 0);
}

export function auditDelta(derivedStock: number, countedQuantity: number): number {
  return countedQuantity - derivedStock;
}
