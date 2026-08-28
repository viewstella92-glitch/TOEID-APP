// app/api/parse-exam/route.js
// รับข้อสอบ PDF ได้ 2 ทาง:
//   1) multipart/form-data (อัปโหลดไฟล์ตรง) - จำกัดไม่เกิน ~4MB เพราะ Vercel function body limit
//   2) application/json { pdfUrl } (วางลิงก์ PDF) - เซิร์ฟเวอร์ไปดึงไฟล์เอง ไม่ติดข้อจำกัดขนาด body
// แล้วส่งให้ Gemini อ่านโดยตรง -> คืน JSON โครงสร้าง

import { callGeminiWithFallback } from "@/lib/gemini-fallback";
import { PARSE_EXAM_PROMPT } from "@/lib/prompts";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request) {
  try {
    const contentType = request.headers.get("content-type") || "";
    let base64Pdf;

    if (contentType.includes("application/json")) {
      // ทางที่ 2: วางลิงก์ PDF
      const { pdfUrl } = await request.json();
      if (!pdfUrl) {
        return Response.json({ error: "ไม่พบ pdfUrl ที่ส่งมา" }, { status: 400 });
      }

      let pdfRes;
      try {
        pdfRes = await fetch(pdfUrl);
      } catch {
        return Response.json(
          { error: "ดึงไฟล์จากลิงก์นี้ไม่สำเร็จ - เช็คว่าลิงก์เข้าถึงได้แบบ public ไหม" },
          { status: 502 }
        );
      }
      if (!pdfRes.ok) {
        return Response.json(
          { error: `ดึงไฟล์จาก ${pdfUrl} ไม่สำเร็จ (สถานะ ${pdfRes.status})` },
          { status: 502 }
        );
      }
      const arrayBuffer = await pdfRes.arrayBuffer();
      base64Pdf = Buffer.from(arrayBuffer).toString("base64");
    } else {
      // ทางที่ 1: อัปโหลดไฟล์ตรง
      const formData = await request.formData();
      const file = formData.get("file");
      if (!file) {
        return Response.json({ error: "ไม่พบไฟล์ PDF ที่แนบมา" }, { status: 400 });
      }
      const arrayBuffer = await file.arrayBuffer();
      base64Pdf = Buffer.from(arrayBuffer).toString("base64");
    }

    const { model, text } = await callGeminiWithFallback({
      parts: [
        { text: PARSE_EXAM_PROMPT },
        {
          inlineData: {
            mimeType: "application/pdf",
            data: base64Pdf,
          },
        },
      ],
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

    // TODO: บันทึก parsed ลง Supabase/Postgres ที่นี่ พร้อม exam_id

    return Response.json({ model_used: model, exam: parsed });
  } catch (err) {
    return Response.json({ error: err.message }, { status: 500 });
  }
}
