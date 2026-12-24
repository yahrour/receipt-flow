import { env } from "../config/env.js";
import { GeminiProvider } from "./gemini.js";
import { withRetry } from "./helpers.js";
import type { ScanReceipt } from "./interface.js";

const AI_MAX_ATTEMPTS = 3;
const AI_BASE_DELAY_MS = 500;

function selectProvider(): ScanReceipt {
  if (env.PROVIDER === "GEMINI") return GeminiProvider;
  throw new Error(`Unknown Provider: ${env.PROVIDER}`);
}

export const ScanReceiptPort = withRetry(selectProvider(), {
  attempts: AI_MAX_ATTEMPTS,
  baseDelayMs: AI_BASE_DELAY_MS,
});
