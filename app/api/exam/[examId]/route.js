// app/api/exam/[examId]/route.js
// ดึงข้อสอบที่ parse ไว้แล้วจาก DB มาสุ่มลำดับ passage ก่อนส่งให้ frontend
// (การ parse ทำครั้งเดียวตอนอัปโหลด ไม่ต้องเรียก Gemini ซ้ำทุกครั้งที่เปิดสอบ)

import { randomizePassageOrder } from "@/lib/randomize";
// import { getExamById } from "@/lib/db"; // เชื่อมต่อ Supabase/Postgres จริงที่นี่

export const runtime = "nodejs";

export async function GET(request, { params }) {
  const { examId } = params;

  // ตัวอย่าง: const examData = await getExamById(examId);
  const examData = await mockGetExamById(examId); // <-- แทนที่ด้วยการดึงจาก DB จริง

  if (!examData) {
    return Response.json({ error: "ไม่พบข้อสอบนี้" }, { status: 404 });
  }

  const randomized = randomizePassageOrder(examData.passages);

  return Response.json({
    exam_id: examId,
    part: examData.part,
    passages: randomized,
  });
}

// placeholder ชั่วคราว - ลบออกเมื่อเชื่อม DB จริงแล้ว
async function mockGetExamById(examId) {
  return null;
}
