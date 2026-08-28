export default function Home() {
  return (
    <main className="container">
      <div className="card">
        <h1>TOEIC Reading Practice</h1>
        <p>
          เว็บฝึกข้อสอบ TOEIC Reading — อัปโหลด PDF ข้อสอบ ให้ AI แยกข้อและสร้างเฉลย
          พร้อม flashcard คำศัพท์ให้อัตโนมัติ
        </p>
        <p className="muted">เริ่มต้นใช้งาน:</p>
        <ol>
          <li>ไปที่หน้า <b>"อัปโหลดข้อสอบ"</b> แล้วเลือกไฟล์ PDF หรือวางลิงก์</li>
          <li>รอ AI ประมวลผล แล้วระบบจะพาไปหน้า <b>"ทำข้อสอบ"</b> อัตโนมัติ</li>
          <li>ทำข้อสอบทีละกลุ่ม กดดูเฉลยได้ทีละข้อ พิมพ์คำศัพท์ที่อยากเก็บระหว่างอ่านได้เลย</li>
          <li>ไปที่หน้า <b>"Flashcards"</b> เพื่อทบทวนคำศัพท์ที่บันทึกไว้เอง</li>
        </ol>
        <a className="btn" href="/upload">เริ่มอัปโหลดข้อสอบ</a>
      </div>
    </main>
  );
}
