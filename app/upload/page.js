"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const MAX_FILE_SIZE = 4 * 1024 * 1024; // 4MB - ข้อจำกัดของ Vercel serverless function (เฉพาะโหมดอัปโหลดไฟล์)

export default function UploadPage() {
  const router = useRouter();
  const [mode, setMode] = useState("file"); // "file" | "url"
  const [file, setFile] = useState(null);
  const [pdfUrl, setPdfUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  function handleFileChange(e) {
    const selected = e.target.files?.[0] ?? null;
    if (selected && selected.size > MAX_FILE_SIZE) {
      setError(
        `ไฟล์ใหญ่เกินไป (${(selected.size / 1024 / 1024).toFixed(
          1
        )}MB) โหมดอัปโหลดไฟล์รองรับไม่เกิน 4MB — ถ้าไฟล์ใหญ่กว่านี้ ให้ใช้โหมด "วางลิงก์ PDF" แทน`
      );
      setFile(null);
      return;
    }
    setError("");
    setFile(selected);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    let res;
    try {
      setLoading(true);

      if (mode === "file") {
        if (!file) {
          setError("กรุณาเลือกไฟล์ PDF ก่อน");
          setLoading(false);
          return;
        }
        setStatus("กำลังให้ AI แยกข้อสอบ (อาจใช้เวลาถึง 1 นาที)...");
        const formData = new FormData();
        formData.append("file", file);
        res = await fetch("/api/parse-exam", { method: "POST", body: formData });
      } else {
        if (!pdfUrl.trim()) {
          setError("กรุณาวางลิงก์ PDF ก่อน");
          setLoading(false);
          return;
        }
        setStatus("กำลังดึงไฟล์และให้ AI แยกข้อสอบ (อาจใช้เวลาถึง 1 นาที)...");
        res = await fetch("/api/parse-exam", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ pdfUrl: pdfUrl.trim() }),
        });
      }

      const rawText = await res.text();
      let data;
      try {
        data = JSON.parse(rawText);
      } catch {
        throw new Error(
          `เซิร์ฟเวอร์ไม่ได้ตอบกลับเป็น JSON (สถานะ ${res.status}) — อาจเกิดจาก timeout หรือลิงก์เข้าถึงไม่ได้ รายละเอียดดิบ: ${rawText.slice(
            0,
            200
          )}`
        );
      }

      if (!res.ok) {
        throw new Error(data.error || "เกิดข้อผิดพลาดในการประมวลผล PDF");
      }

      localStorage.setItem("toeic_exam", JSON.stringify(data.exam));
      localStorage.setItem("toeic_exam_model", data.model_used || "");

      router.push("/exam");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      setStatus("");
    }
  }

  return (
    <main className="container">
      <div className="card">
        <h2>อัปโหลดข้อสอบ TOEIC (PDF)</h2>
        <p className="muted">
          รองรับเฉพาะ Reading Part (5-7) — ระบบจะแยกข้อ จัดกลุ่มบทความที่ใช้ร่วมกัน
          และระบุเฉลย อาจใช้เวลา 10-60 วินาทีขึ้นกับความยาวไฟล์
        </p>

        <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1rem" }}>
          <button
            type="button"
            className={mode === "file" ? "btn" : "btn secondary"}
            onClick={() => setMode("file")}
            disabled={loading}
          >
            อัปโหลดไฟล์
          </button>
          <button
            type="button"
            className={mode === "url" ? "btn" : "btn secondary"}
            onClick={() => setMode("url")}
            disabled={loading}
          >
            วางลิงก์ PDF
          </button>
        </div>

        {error && <div className="error-box">{error}</div>}

        <form onSubmit={handleSubmit}>
          {mode === "file" ? (
            <input
              type="file"
              accept="application/pdf"
              onChange={handleFileChange}
              disabled={loading}
              style={{ marginBottom: "1rem", display: "block" }}
            />
          ) : (
            <div style={{ marginBottom: "1rem" }}>
              <input
                type="url"
                placeholder="https://example.com/toeic-exam.pdf"
                value={pdfUrl}
                onChange={(e) => setPdfUrl(e.target.value)}
                disabled={loading}
                style={{
                  width: "100%",
                  padding: "0.6rem 0.9rem",
                  borderRadius: "8px",
                  border: "1px solid #d8d8e0",
                }}
              />
              <p className="muted" style={{ marginTop: "0.4rem" }}>
                ลิงก์ต้องเข้าถึงได้แบบ public (ดาวน์โหลดตรงได้โดยไม่ต้องล็อกอิน) —
                ถ้าใช้ Google Drive ต้องแปลงเป็น direct-download link ก่อน ไม่ใช่ลิงก์แชร์ปกติ
              </p>
            </div>
          )}

          <button className="btn" type="submit" disabled={loading}>
            {loading ? status || "กำลังประมวลผล..." : "อัปโหลดและแยกข้อสอบ"}
          </button>
        </form>
      </div>
    </main>
  );
}
