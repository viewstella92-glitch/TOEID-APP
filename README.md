# TOEIC Reading Practice (Vercel + Gemini)

## โครงสร้างไฟล์

```
lib/
  gemini-fallback.js   -> เรียก Gemini พร้อม fallback ไล่ 4 โมเดลอัตโนมัติ
  prompts.js           -> prompt สำหรับ parse ข้อสอบ และสร้าง flashcard
  randomize.js         -> สุ่มลำดับ passage โดยไม่แยกข้อที่ใช้บทความร่วมกัน
app/api/
  parse-exam/route.js       -> POST: อัปโหลด PDF -> คืน JSON ข้อสอบที่แยกแล้ว
  flashcards/route.js       -> POST: ส่ง passage/question text -> คืน flashcard คำศัพท์
  exam/[examId]/route.js    -> GET: ดึงข้อสอบที่ parse ไว้แล้ว พร้อมสุ่มลำดับ passage
schema.sql              -> ตาราง Supabase/Postgres: exams, passages, questions, flashcards, api_usage
```

## ตั้งค่าก่อนใช้งาน

1. สร้างโปรเจกต์ Next.js (App Router) ถ้ายังไม่มี แล้ววางไฟล์เหล่านี้ตามโครงสร้างด้านบน
2. ตั้งค่า Environment Variable บน Vercel:
   - `GEMINI_API_KEY` = API key จาก Google AI Studio
3. รัน `schema.sql` บน Supabase (หรือ Postgres ที่ใช้) เพื่อสร้างตาราง
4. เชื่อมต่อ DB จริงในไฟล์ `lib/db.js` (ยังไม่ได้สร้างในชุดนี้) แล้วแทนที่ `TODO` และ `mockGetExamById` ในโค้ด

**หมายเหตุเรื่องขนาดไฟล์อัปโหลด**: ตอนนี้ไฟล์ PDF อัปโหลดตรงเข้า serverless function
ซึ่ง Vercel จำกัดไว้ที่ 4.5MB (`FUNCTION_PAYLOAD_TOO_LARGE`) หน้า upload จึงกันไฟล์ที่ใหญ่กว่า 4MB
ไว้ตั้งแต่ฝั่ง client เดิมทีเคยลองใช้ Vercel Blob client-upload เพื่อเลี่ยงข้อจำกัดนี้ (รองรับไฟล์ใหญ่กว่ามาก)
แต่ปัจจุบัน (ส.ค. 2026) ฟีเจอร์นั้นมีบั๊กฝั่ง Vercel เอง — CORS header หายบน endpoint ของเขาเองบนแผน Hobby
(มีคนอื่นเจอปัญหาเดียวกัน ยืนยันจาก Vercel Community) เมื่อ Vercel แก้บั๊กนี้แล้วค่อยพิจารณากลับไปใช้ Blob
เพื่อรองรับไฟล์ใหญ่ขึ้นได้อีกครั้ง

## Flow การทำงาน

1. ผู้ใช้อัปโหลด PDF (หรือวางลิงก์) ที่ `/api/parse-exam` -> Gemini อ่าน PDF โดยตรง -> คืน JSON (แยกข้อ + เฉลยที่ถูก ยังไม่มีคำอธิบาย)
   - บันทึกผลลง DB ครั้งเดียว **ไม่ต้องเรียก Gemini ซ้ำทุกครั้งที่มีคนเปิดสอบ** (ประหยัด quota มาก)
2. ผู้ใช้ทำข้อสอบที่หน้า `/exam` — แสดงทีละกลุ่ม passage (สุ่มลำดับกลุ่ม แต่ข้อในกลุ่มเดียวกันเรียงลำดับเดิมเสมอ)
   มีปุ่ม "ข้อก่อนหน้า / ข้อถัดไป" เลื่อนไปทีละกลุ่ม
3. ผู้ใช้กดดูเฉลย -> เรียก `/api/explain` แบบ on-demand เฉพาะข้อนั้น (ไม่ generate คำอธิบายทุกข้อพร้อมกันตอนอัปโหลด เพื่อความเร็ว)
4. ระหว่างอ่านบทความ ผู้ใช้กด **"AI แนะนำคำศัพท์จากบทความนี้"** (เรียก `/api/suggest-words`) เพื่อดูคำศัพท์ที่ AI แนะนำ
   พร้อมความหมาย แล้วเลือกกด **"+ เซฟ"** เป็นรายคำที่อยากเก็บ หรือจะพิมพ์คำเองในช่องด้านบนก็ได้เช่นกัน
   ทั้งหมดบันทึกลง `localStorage` แล้วไปดูรวมที่หน้า `/flashcards`

## หมายเหตุเรื่องโควตา Gemini

Cascade ที่ตั้งไว้ใน `lib/gemini-fallback.js`:

```
gemini-3.5-flash-lite  (ตัวหลัก)
gemini-2.5-flash
gemini-2.5-flash-lite
gemini-flash-latest    (ตัวสำรองสุดท้าย)
```

ถ้า Google เลิกใช้ชื่อโมเดลใดในลิสต์ ระบบจะข้ามไปตัวถัดไปเองอัตโนมัติ (โค้ดจับ error 404/429 ไว้แล้ว)
แนะนำให้เพิ่มตาราง `api_usage` ในการนับจำนวนครั้งจริงต่อวันต่อโมเดล เพื่อสลับโมเดลล่วงหน้าก่อนโดนบล็อกจริง แทนที่จะรอ error เท่านั้น
