import "./globals.css";

export const metadata = {
  title: "TOEIC Reading Practice",
  description: "TOEIC Reading exam practice app",
};

export default function RootLayout({ children }) {
  return (
    <html lang="th">
      <body>
        <nav className="nav">
          <a href="/">หน้าแรก</a>
          <a href="/upload">อัปโหลดข้อสอบ</a>
          <a href="/exam">ทำข้อสอบ</a>
          <a href="/flashcards">Flashcards</a>
        </nav>
        {children}
      </body>
    </html>
  );
}
