export function formatMoney(value: number, currency: string): string {
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
    }).format(value);
  } catch {
    return `${currency} ${value.toFixed(2)}`;
  }
}

export function formatCategory(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
}
