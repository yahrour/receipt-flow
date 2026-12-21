export function isValidId(value: unknown): boolean {
  const num = Number(value);

  return Number.isInteger(num) && num > 0;
}
