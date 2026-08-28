// lib/gemini-fallback.js
// เรียก Gemini API พร้อม fallback ไล่ลำดับโมเดลอัตโนมัติ
// ถ้าตัวไหนโดนยกเลิก/โควตาหมด (429 หรือ 404) จะข้ามไปตัวถัดไปเองโดยไม่ต้องแก้โค้ด

export const MODEL_CASCADE = [
  "gemini-3.5-flash-lite", // ตัวหลัก
  "gemini-2.5-flash",
  "gemini-2.5-flash-lite",
  "gemini-flash-latest",   // ตัวสำรองสุดท้าย - alias ที่ Google ชี้ไปที่ flash รุ่นล่าสุดเสมอ
];

const GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models";

/**
 * เรียก Gemini generateContent พร้อมไล่ fallback ข้ามโมเดลอัตโนมัติ
 * @param {object} params
 * @param {string} [params.prompt] - ข้อความ prompt (ใช้ถ้าไม่มี parts)
 * @param {Array}  [params.parts] - เนื้อหาแบบ multi-part เช่น [{text},{inlineData}] สำหรับแนบ PDF/รูป
 * @param {object} [params.generationConfig] - เช่น { responseMimeType: "application/json" }
 * @returns {Promise<{model: string, text: string, raw: object}>}
 */
export async function callGeminiWithFallback({ prompt, parts, generationConfig } = {}) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("ไม่พบ GEMINI_API_KEY ใน environment variables");

  const contentParts = parts || [{ text: prompt }];
  let lastError;

  for (const model of MODEL_CASCADE) {
    try {
      const res = await fetch(
        `${GEMINI_BASE_URL}/${model}:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: contentParts }],
            generationConfig: {
              responseMimeType: "application/json",
              maxOutputTokens: 65536,
              ...generationConfig,
            },
          }),
        }
      );

      // โควตาหมด (429) หรือรุ่นถูกเลิกใช้ (404) -> ลองตัวถัดไปในลิสต์
      if (res.status === 429 || res.status === 404) {
        lastError = { model, status: res.status, body: await safeJson(res) };
        continue;
      }

      if (!res.ok) {
        lastError = { model, status: res.status, body: await safeJson(res) };
        continue; // error อื่น ๆ ก็ลองตัวถัดไปเช่นกัน กันเว็บล่ม
      }

      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
      if (!text) {
        lastError = { model, status: "empty_response", body: data };
        continue;
      }

      return { model, text, raw: data };
    } catch (err) {
      lastError = { model, status: "network_error", body: String(err) };
      continue;
    }
  }

  throw new Error(
    `ทุกโมเดลใน cascade ใช้ไม่ได้ในขณะนี้: ${JSON.stringify(lastError)}`
  );
}

async function safeJson(res) {
  try {
    return await res.json();
  } catch {
    return null;
  }
}


