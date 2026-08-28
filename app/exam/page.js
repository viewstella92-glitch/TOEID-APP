"use client";

import { useEffect, useState } from "react";
import { randomizePassageOrder } from "@/lib/randomize";

function saveWord(word, meaning) {
  const trimmed = word.trim();
  if (!trimmed) return;
  const raw = localStorage.getItem("toeic_saved_words");
  const list = raw ? JSON.parse(raw) : [];
  list.push({ word: trimmed, meaning: (meaning || "").trim(), created_at: Date.now() });
  localStorage.setItem("toeic_saved_words", JSON.stringify(list));
}

export default function ExamPage() {
  const [passages, setPassages] = useState(null);
  const [index, setIndex] = useState(0); // ตำแหน่งกลุ่ม passage ปัจจุบัน
  const [selected, setSelected] = useState({});
  const [revealed, setRevealed] = useState({});
  const [explanations, setExplanations] = useState({});
  const [explainLoading, setExplainLoading] = useState({});
  const [explainError, setExplainError] = useState({});
  const [notFound, setNotFound] = useState(false);
  const [wordInput, setWordInput] = useState("");
  const [meaningInput, setMeaningInput] = useState("");
  const [savedMsg, setSavedMsg] = useState("");
  const [suggestions, setSuggestions] = useState({}); // { passage_id: [{word, meaning}] }
  const [suggestLoading, setSuggestLoading] = useState({});
  const [suggestError, setSuggestError] = useState({});
  const [savedWordSet, setSavedWordSet] = useState({}); // { "passageId::word": true } กันกดซ้ำ

  useEffect(() => {
    const raw = localStorage.getItem("toeic_exam");
    if (!raw) {
      setNotFound(true);
      return;
    }
    try {
      const exam = JSON.parse(raw);
      const list = exam.passages || [];
      if (list.length === 0) setNotFound(true);
      setPassages(randomizePassageOrder(list));
    } catch {
      setNotFound(true);
    }
  }, []);

  function selectChoice(qId, letter) {
    setSelected((prev) => ({ ...prev, [qId]: letter }));
  }

  async function reveal(q, passageText) {
    setRevealed((prev) => ({ ...prev, [q.q_id]: true }));
    if (explanations[q.q_id]) return;

    setExplainLoading((prev) => ({ ...prev, [q.q_id]: true }));
    setExplainError((prev) => ({ ...prev, [q.q_id]: "" }));

    try {
      const res = await fetch("/api/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: q.question,
          choices: q.choices,
          correct_answer: q.correct_answer,
          passage_text: passageText,
        }),
      });
      const rawText = await res.text();
      let data;
      try {
        data = JSON.parse(rawText);
      } catch {
        throw new Error(`เซิร์ฟเวอร์ไม่ได้ตอบกลับเป็น JSON (สถานะ ${res.status})`);
      }
      if (!res.ok) throw new Error(data.error || "ดึงคำอธิบายไม่สำเร็จ");

      setExplanations((prev) => ({ ...prev, [q.q_id]: data.explanation }));
    } catch (err) {
      setExplainError((prev) => ({ ...prev, [q.q_id]: err.message }));
    } finally {
      setExplainLoading((prev) => ({ ...prev, [q.q_id]: false }));
    }
  }

  function handleSaveWord(e) {
    e.preventDefault();
    if (!wordInput.trim()) return;
    saveWord(wordInput, meaningInput);
    setWordInput("");
    setMeaningInput("");
    setSavedMsg(`บันทึก "${wordInput.trim()}" แล้ว`);
    setTimeout(() => setSavedMsg(""), 2000);
  }

  async function fetchSuggestions(passageId, passageText) {
    setSuggestLoading((prev) => ({ ...prev, [passageId]: true }));
    setSuggestError((prev) => ({ ...prev, [passageId]: "" }));
    try {
      const res = await fetch("/api/suggest-words", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passage_text: passageText }),
      });
      const rawText = await res.text();
      let data;
      try {
        data = JSON.parse(rawText);
      } catch {
        throw new Error(`เซิร์ฟเวอร์ไม่ได้ตอบกลับเป็น JSON (สถานะ ${res.status})`);
      }
      if (!res.ok) throw new Error(data.error || "แนะนำคำศัพท์ไม่สำเร็จ");
      setSuggestions((prev) => ({ ...prev, [passageId]: data.words }));
    } catch (err) {
      setSuggestError((prev) => ({ ...prev, [passageId]: err.message }));
    } finally {
      setSuggestLoading((prev) => ({ ...prev, [passageId]: false }));
    }
  }

  function saveSuggestedWord(passageId, word, meaning) {
    saveWord(word, meaning);
    setSavedWordSet((prev) => ({ ...prev, [`${passageId}::${word}`]: true }));
  }

  if (notFound) {
    return (
      <main className="container">
        <div className="card">
          <p>ยังไม่มีข้อสอบให้ทำ หรือแยกข้อสอบไม่สำเร็จ กรุณาอัปโหลด PDF ใหม่</p>
          <a className="btn" href="/upload">
            ไปหน้าอัปโหลด
          </a>
        </div>
      </main>
    );
  }

  if (!passages) {
    return (
      <main className="container">
        <p>กำลังโหลด...</p>
      </main>
    );
  }

  const p = passages[index];
  const total = passages.length;

  return (
    <main className="container">
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <button
            className="btn secondary"
            onClick={() => setIndex((i) => Math.max(0, i - 1))}
            disabled={index === 0}
          >
            ← ข้อก่อนหน้า
          </button>
          <span className="muted">
            กลุ่มที่ {index + 1} / {total}
          </span>
          <button
            className="btn secondary"
            onClick={() => setIndex((i) => Math.min(total - 1, i + 1))}
            disabled={index === total - 1}
          >
            ข้อถัดไป →
          </button>
        </div>
      </div>

      <div className="card">
        {p.passage_text && p.passage_type !== "none" && (
          <div className="passage-text">{p.passage_text}</div>
        )}

        {/* กล่องบันทึกคำศัพท์เอง ระหว่างอ่าน */}
        <form
          onSubmit={handleSaveWord}
          style={{ display: "flex", gap: "0.5rem", marginBottom: "1.5rem", flexWrap: "wrap" }}
        >
          <input
            type="text"
            placeholder="พิมพ์คำศัพท์ที่อยากเก็บ"
            value={wordInput}
            onChange={(e) => setWordInput(e.target.value)}
            style={{ flex: "1 1 140px", padding: "0.5rem 0.7rem", borderRadius: "8px", border: "1px solid #d8d8e0" }}
          />
          <input
            type="text"
            placeholder="ความหมาย (ถ้ามี)"
            value={meaningInput}
            onChange={(e) => setMeaningInput(e.target.value)}
            style={{ flex: "1 1 140px", padding: "0.5rem 0.7rem", borderRadius: "8px", border: "1px solid #d8d8e0" }}
          />
          <button className="btn secondary" type="submit">
            + บันทึกคำศัพท์
          </button>
          {savedMsg && <span className="muted" style={{ alignSelf: "center" }}>{savedMsg}</span>}
        </form>

        {/* AI แนะนำคำศัพท์จากบทความนี้ - ผู้ใช้เลือกกดเซฟเองทีละคำ */}
        {p.passage_text && p.passage_type !== "none" && (
          <div style={{ marginBottom: "1.5rem" }}>
            <button
              className="btn secondary"
              onClick={() => fetchSuggestions(p.passage_id, p.passage_text)}
              disabled={suggestLoading[p.passage_id]}
            >
              {suggestLoading[p.passage_id]
                ? "กำลังให้ AI แนะนำคำศัพท์..."
                : suggestions[p.passage_id]
                ? "แนะนำใหม่อีกครั้ง"
                : "✨ ให้ AI แนะนำคำศัพท์จากบทความนี้"}
            </button>
            {suggestError[p.passage_id] && (
              <div className="error-box">{suggestError[p.passage_id]}</div>
            )}
            {suggestions[p.passage_id] && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginTop: "0.8rem" }}>
                {suggestions[p.passage_id].map((w, i) => {
                  const key = `${p.passage_id}::${w.word}`;
                  const isSaved = savedWordSet[key];
                  return (
                    <div
                      key={i}
                      className="card"
                      style={{ margin: 0, padding: "0.6rem 0.8rem", display: "flex", alignItems: "center", gap: "0.6rem" }}
                    >
                      <div>
                        <b>{w.word}</b>
                        <span className="muted" style={{ marginLeft: "0.4rem" }}>
                          {w.meaning}
                        </span>
                      </div>
                      <button
                        className={isSaved ? "btn secondary" : "btn"}
                        onClick={() => saveSuggestedWord(p.passage_id, w.word, w.meaning)}
                        disabled={isSaved}
                        style={{ padding: "0.3rem 0.7rem", fontSize: "0.85rem" }}
                      >
                        {isSaved ? "บันทึกแล้ว ✓" : "+ เซฟ"}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {p.questions.map((q) => {
          const userChoice = selected[q.q_id];
          const isRevealed = revealed[q.q_id];

          return (
            <div key={q.q_id} style={{ marginBottom: "1.5rem" }}>
              <p>
                <b>{q.question_number}.</b> {q.question}
              </p>
              {Object.entries(q.choices || {}).map(([letter, text]) => {
                let cls = "choice-btn";
                if (isRevealed) {
                  if (letter === q.correct_answer) cls += " correct";
                  else if (letter === userChoice) cls += " incorrect";
                } else if (letter === userChoice) {
                  cls += " selected";
                }
                return (
                  <button
                    key={letter}
                    className={cls}
                    onClick={() => !isRevealed && selectChoice(q.q_id, letter)}
                    disabled={isRevealed}
                  >
                    {letter}. {text}
                  </button>
                );
              })}

              {!isRevealed ? (
                <button className="btn secondary" onClick={() => reveal(q, p.passage_text)}>
                  ดูเฉลย
                </button>
              ) : (
                <div className="card" style={{ background: "#fafbff" }}>
                  <p>
                    <b>เฉลย: {q.correct_answer}</b>
                  </p>
                  {explainLoading[q.q_id] && <p className="muted">กำลังสร้างคำอธิบาย...</p>}
                  {explainError[q.q_id] && <div className="error-box">{explainError[q.q_id]}</div>}
                  {explanations[q.q_id] && <p className="muted">{explanations[q.q_id]}</p>}
                </div>
              )}
            </div>
          );
        })}

        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <button
            className="btn secondary"
            onClick={() => setIndex((i) => Math.max(0, i - 1))}
            disabled={index === 0}
          >
            ← ข้อก่อนหน้า
          </button>
          <button
            className="btn"
            onClick={() => setIndex((i) => Math.min(total - 1, i + 1))}
            disabled={index === total - 1}
          >
            ข้อถัดไป →
          </button>
        </div>
      </div>
    </main>
  );
}
