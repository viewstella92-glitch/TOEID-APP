// lib/randomize.js
// สุ่มลำดับการแสดงผลข้อสอบ โดยสุ่มที่ระดับ "หน่วย" (passage group)
// ไม่ใช่ระดับข้อเดี่ยว เพื่อให้ข้อที่ใช้บทความร่วมกันไม่ถูกแยกออกจากกัน

/**
 * @param {Array} passages - passages array จากผลลัพธ์ parse-exam
 * @returns {Array} passages ที่ถูกสุ่มลำดับใหม่ (ข้อภายใน passage เดียวกันเรียงลำดับเดิมเสมอ)
 */
export function randomizePassageOrder(passages) {
  const shuffled = [...passages];
  // Fisher-Yates shuffle ที่ระดับ passage/กลุ่มเท่านั้น
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  // เรียงคำถามภายในแต่ละ passage ตาม question_number เดิมเสมอ ห้ามสุ่มข้อในกลุ่ม
  return shuffled.map((p) => ({
    ...p,
    questions: [...p.questions].sort(
      (a, b) => (a.question_number ?? 0) - (b.question_number ?? 0)
    ),
  }));
}


