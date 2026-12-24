export interface ScanReceiptInput {
  imageBuffer: { data: string; mimeType: string };
  prompt: string;
  jsonSchema: Record<string, unknown>;
}

export type ScanReceipt = (data: ScanReceiptInput) => Promise<unknown>;
