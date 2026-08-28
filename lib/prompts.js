// lib/prompts.js
// รวม prompt templates ที่ใช้สั่ง Gemini ให้ตอบกลับเป็น JSON ล้วน ๆ

/**
 * Prompt สำหรับแยกข้อสอบ TOEIC Reading (Part 5-7) จาก PDF เป็น JSON โครงสร้าง
 * ข้อสำคัญ: ข้อที่ใช้ passage ร่วมกัน (double/triple passage) ต้องถูกจัดกลุ่มไว้ด้วยกัน
 */
export const PARSE_EXAM_PROMPT = `คุณคือระบบแยกโครงสร้างข้อสอบ TOEIC Reading จากไฟล์ PDF ที่แนบมา

หน้าที่ของคุณ:
1. อ่านเฉพาะ Reading Part (Part 5, 6, 7) เท่านั้น ข้าม Listening Part ทั้งหมด
2. แยกแต่ละข้อสอบออกมาเป็นหน่วยย่อย
3. สำคัญที่สุด: ถ้าข้อสอบหลายข้อใช้บทความ (passage) เดียวกัน (เช่น Part 7 แบบ single/double/triple passage)
   ให้จัดกลุ่มข้อเหล่านั้นไว้ด้วยกันภายใต้ passage เดียวกัน ห้ามแยกออกจากกันเด็ดขาด
4. สำหรับแต่ละข้อ ให้ระบุเฉลยที่ถูกต้องเท่านั้น (correct_answer) — ยังไม่ต้องเขียนคำอธิบายละเอียด
   ในขั้นนี้ (ระบบจะขอคำอธิบายแยกทีหลังเฉพาะข้อที่ผู้ใช้กดดู เพื่อความเร็ว)
5. ตอบกลับเป็น JSON เท่านั้น ห้ามมีข้อความอื่นนอก JSON ห้ามใส่ markdown code fence

โครงสร้าง JSON ที่ต้องการ:
{
  "part": "5 | 6 | 7",
  "passages": [
    {
      "passage_id": "string เช่น p1",
      "passage_type": "single | double | triple | none (สำหรับ Part 5 ที่ไม่มีบทความ)",
      "passage_text": "เนื้อหาบทความทั้งหมด (ถ้ามีหลายบทความในกลุ่มเดียวกัน ให้ต่อกันและระบุหัวข้อแยกให้ชัดเจน)",
      "questions": [
        {
          "q_id": "string เช่น q1",
          "question_number": number,
          "question": "โจทย์คำถาม",
          "choices": { "A": "...", "B": "...", "C": "...", "D": "..." },
          "correct_answer": "A | B | C | D"
        }
      ]
    }
  ]
}`;

/**
 * Prompt สำหรับสร้างคำอธิบายเฉลยแบบละเอียด "ทีละข้อ" (เรียกตอนผู้ใช้กดดูเฉลยเท่านั้น)
 */
export function buildExplainPrompt({ question, choices, correct_answer, passage_text }) {
  return `นี่คือข้อสอบ TOEIC Reading 1 ข้อ พร้อมบริบทบทความ (ถ้ามี)

บทความ (ถ้ามี):
"""
${passage_text || "(ไม่มีบทความ - เป็นข้อ Part 5 grammar/vocabulary)"}
"""

คำถาม: ${question}
ตัวเลือก: ${JSON.stringify(choices)}
เฉลยที่ถูกต้อง: ${correct_answer}

จงอธิบายเป็นภาษาไทยแบบละเอียดว่าทำไมตัวเลือก ${correct_answer} ถึงถูกต้อง
และตัวเลือกอื่นผิดเพราะอะไร (อ้างอิง grammar point, บริบท, หรือ vocabulary ที่เกี่ยวข้อง)

ตอบกลับเป็น JSON เท่านั้น ไม่ต้องมีข้อความอื่นนอก JSON:
{
  "explanation": "คำอธิบายละเอียดเป็นภาษาไทย"
}`;
}


/**
 * Prompt สำหรับให้ AI "แนะนำ" คำศัพท์ที่ควรจำจากบทความ พร้อมความหมาย
 * (แค่แนะนำเฉยๆ - ผู้ใช้เป็นคนเลือกกดเซฟเองทีละคำ ไม่ auto-save ทั้งหมด)
 */
export function buildSuggestWordsPrompt(passageText) {
  return `จากบทความข้อสอบ TOEIC ต่อไปนี้ ให้แนะนำคำศัพท์ภาษาอังกฤษที่ควรจำ
(เลือกคำที่มีประโยชน์ต่อการทำข้อสอบ TOEIC ไม่เอาคำง่ายเกินไปอย่าง "the", "is", "and"
เลือกมาประมาณ 8-15 คำ เรียงตามลำดับที่ปรากฏในบทความ)

บทความ:
"""
${passageText}
"""

ตอบกลับเป็น JSON เท่านั้น ห้ามมีข้อความอื่นนอก JSON:
{
  "words": [
    { "word": "คำศัพท์ภาษาอังกฤษ", "meaning": "ความหมายภาษาไทยสั้นๆ" }
  ]
}`;
}
