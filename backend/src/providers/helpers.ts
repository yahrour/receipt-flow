import type { ScanReceipt } from "./interface.js";

export function withRetry(
  extract: ScanReceipt,
  options: { attempts: number; baseDelayMs: number },
): ScanReceipt {
  return async (data) => {
    for (let attempt = 1; ; attempt++) {
      try {
        return await extract(data);
      } catch (err) {
        if (attempt >= options.attempts) throw err;
        await new Promise((resolve) =>
          setTimeout(resolve, 2 ** (attempt - 1) * options.baseDelayMs),
        );
      }
    }
  };
}
