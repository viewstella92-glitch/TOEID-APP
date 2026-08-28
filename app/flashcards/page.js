"use client";

import { useEffect, useState } from "react";

export default function FlashcardsPage() {
  const [words, setWords] = useState([]);
  const [flipped, setFlipped] = useState({});

  useEffect(() => {
    loadWords();
  }, []);

  function loadWords() {
    const raw = localStorage.getItem("toeic_saved_words");
    setWords(raw ? JSON.parse(raw) : []);
  }

  function toggleFlip(idx) {
    setFlipped((prev) => ({ ...prev, [idx]: !prev[idx] }));
  }

  function removeWord(idx) {
    const updated = words.filter((_, i) => i !== idx);
    setWords(updated);
    localStorage.setItem("toeic_saved_words", JSON.stringify(updated));
  }

  return (
    <main className="container">
      <div className="card">
        <h2>Flashcards คำศัพท์ของฉัน</h2>
        <p className="muted">
          คำศัพท์ที่คุณบันทึกไว้เองระหว่างทำข้อสอบในหน้า "ทำข้อสอบ" จะมาโชว์รวมที่นี่
        </p>
      </div>

      {words.length === 0 && (
        <div className="card">
          <p className="muted">ยังไม่มีคำศัพท์ที่บันทึกไว้ — ลองไปที่หน้าทำข้อสอบแล้วพิมพ์คำที่อยากเก็บดูครับ</p>
          <a className="btn" href="/exam">
            ไปหน้าทำข้อสอบ
          </a>
        </div>
      )}

      {words.map((card, idx) => (
        <div
          key={idx}
          className="flashcard"
          style={{ cursor: "pointer", position: "relative" }}
        >
          <button
            onClick={(e) => {
              e.stopPropagation();
              removeWord(idx);
            }}
            style={{
              position: "absolute",
              top: "0.6rem",
              right: "0.6rem",
              background: "transparent",
              border: "none",
              color: "#a01d1d",
              cursor: "pointer",
              fontSize: "0.85rem",
            }}
          >
            ลบ
          </button>
          <div onClick={() => toggleFlip(idx)}>
            <span className="word">{card.word}</span>
            {flipped[idx] ? (
              <div style={{ marginTop: "0.6rem" }}>
                <p>{card.meaning || <span className="muted">(ยังไม่ได้ใส่ความหมายไว้)</span>}</p>
              </div>
            ) : (
              <p className="muted">แตะเพื่อดูความหมาย</p>
            )}
          </div>
        </div>
      ))}
    </main>
  );
}
