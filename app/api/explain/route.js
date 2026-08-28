// app/api/explain/route.js
// สร้างคำอธิบายเฉลยละเอียด "ทีละข้อ" เรียกเฉพาะตอนผู้ใช้กดดูเฉลยจริงเท่านั้น
// (แยกออกจาก parse-exam เพื่อให้ตอนอัปโหลด PDF เร็วขึ้นมาก ไม่ต้อง generate คำอธิบายทุกข้อพร้อมกัน)

import { callGeminiWithFallback } from "@/lib/gemini-fallback";
import { buildExplainPrompt } from "@/lib/prompts";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function POST(request) {
  try {
    const { question, choices, correct_answer, passage_text } = await request.json();

    if (!question || !choices || !correct_answer) {
      return Response.json(
        { error: "ข้อมูลไม่ครบ (ต้องมี question, choices, correct_answer)" },
        { status: 400 }
      );
    }

    const { model, text } = await callGeminiWithFallback({
      prompt: buildExplainPrompt({ question, choices, correct_answer, passage_text }),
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

    return Response.json({ model_used: model, explanation: parsed.explanation ?? "" });
  } catch (err) {
    return Response.json({ error: err.message }, { status: 500 });
  }
}
