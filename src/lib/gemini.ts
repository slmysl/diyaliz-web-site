
import "server-only";
import { GoogleGenAI } from "@google/genai";

export function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey || apiKey === "BURAYA_GERCEK_GEMINI_ANAHTARIN") {
    throw new Error("Gemini API anahtarı .env dosyasına eklenmemiş.");
  }

  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout: 45_000,
    },
  });
}

export const GEMINI_MODEL =
  process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
