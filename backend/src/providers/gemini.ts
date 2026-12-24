import { GoogleGenAI } from "@google/genai";
import { env } from "../config/env.js";
import type { ScanReceipt, ScanReceiptInput } from "./interface.js";

const AI_TIMEOUT_MS = 30_000;
const genAI = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });

export const GeminiProvider: ScanReceipt = async (data: ScanReceiptInput) => {
  const result = await genAI.models.generateContent({
    model: "gemini-3.5-flash",
    config: {
      responseJsonSchema: data.jsonSchema,
      responseMimeType: "application/json",
      abortSignal: AbortSignal.timeout(AI_TIMEOUT_MS),
    },
    contents: [
      {
        parts: [
          { text: data.prompt },
          {
            inlineData: {
              data: data.imageBuffer.data,
              mimeType: data.imageBuffer.mimeType,
            },
          },
        ],
      },
    ],
  });

  const rawText = result.text;
  if (!rawText) {
    throw new Error("Empty response from AI");
  }

  try {
    return JSON.parse(rawText);
  } catch {
    throw new Error("AI returned malformed data");
  }
};
