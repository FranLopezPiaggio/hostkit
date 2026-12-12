export function formatARS(cents: number): string {
  return `$ ${(cents / 100).toLocaleString("es-AR", { maximumFractionDigits: 0 })}`;
}
