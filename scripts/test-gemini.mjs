import "dotenv/config";
import { GoogleGenAI } from "@google/genai";
const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  throw new Error("GEMINI_API_KEY tanımlanmamış.");
}
const ai = new GoogleGenAI({
  apiKey,
  httpOptions: { timeout: 20000 },
});
const models = [
  "gemini-3.6-flash",
  "gemini-3.5-flash",
  "gemini-3.5-flash-lite",
];
for (const model of models) {
  console.log(`\n--- ${model} deneniyor ---`);
  try {
    const response = await ai.models.generateContent({
      model,
      contents:
        'Yalnızca şu JSON nesnesini döndür: {"status":"ok","message":"Gemini çalışıyor"}',
      config: {
        responseMimeType: "application/json",
        maxOutputTokens: 200,
        temperature: 0,
      },
    });
    const raw = response.text;
    if (!raw) {
      console.log("Boş yanıt.");
      console.log("Finish reason:", response.candidates?.[0]?.finishReason);
      continue;
    }
    const parsed = JSON.parse(raw);
    console.log("JSON:", parsed);
    console.log("TEST BAŞARILI:", model);
    break;
  } catch (error) {
    console.log("TEST BAŞARISIZ:", model);
    console.log("HTTP kodu:", error.status ?? "Bilinmiyor");
    console.log("Açıklama:", error.message);
  }
}
