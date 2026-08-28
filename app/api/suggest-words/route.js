// app/api/suggest-words/route.js
// ให้ AI "แนะนำ" คำศัพท์จากบทความพร้อมความหมาย - แค่แนะนำเฉยๆ
// ผู้ใช้เป็นคนเลือกกดเซฟเองทีละคำที่หน้า /exam ไม่ auto-save ทั้งหมด

import { callGeminiWithFallback } from "@/lib/gemini-fallback";
import { buildSuggestWordsPrompt } from "@/lib/prompts";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function POST(request) {
  try {
    const { passage_text } = await request.json();

    if (!passage_text || !passage_text.trim()) {
      return Response.json({ error: "ไม่พบเนื้อหาบทความ" }, { status: 400 });
    }

    const { model, text } = await callGeminiWithFallback({
      prompt: buildSuggestWordsPrompt(passage_text),
    });

    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      return Response.json(
        { error: "โมเดลตอบกลับไม่ใช่ JSON ที่ถูกต้อง", raw: text, model },
        { status: 502 }
      );
    }

    return Response.json({ model_used: model, words: parsed.words ?? [] });
  } catch (err) {
    return Response.json({ error: err.message }, { status: 500 });
  }
}
