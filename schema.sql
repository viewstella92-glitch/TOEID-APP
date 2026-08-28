-- schema.sql
-- โครงสร้างฐานข้อมูลสำหรับ Supabase/Postgres

create table exams (
  id uuid primary key default gen_random_uuid(),
  title text,
  part text, -- '5' | '6' | '7'
  model_used text, -- โมเดล Gemini ที่ใช้ parse ตอนนั้น
  raw_pdf_url text, -- path ใน Supabase Storage / Vercel Blob
  created_at timestamptz default now()
);

create table passages (
  id text primary key, -- passage_id เช่น 'p1'
  exam_id uuid references exams(id) on delete cascade,
  passage_type text, -- 'single' | 'double' | 'triple' | 'none'
  passage_text text,
  created_at timestamptz default now()
);

create table questions (
  id text primary key, -- q_id เช่น 'q1'
  passage_id text references passages(id) on delete cascade,
  question_number int,
  question text,
  choices jsonb, -- { "A": "...", "B": "...", "C": "...", "D": "..." }
  correct_answer text,
  explanation text,
  created_at timestamptz default now()
);

create table flashcards (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid references exams(id) on delete cascade,
  passage_id text references passages(id) on delete set null,
  word text,
  part_of_speech text,
  meaning_th text,
  example_sentence text,
  toeic_tip text,
  created_at timestamptz default now()
);

-- ติดตามการใช้โควตา Gemini รายวันต่อโมเดล เพื่อสลับโมเดลล่วงหน้าก่อนโดน 429 จริง
create table api_usage (
  id uuid primary key default gen_random_uuid(),
  model text not null,
  usage_date date not null default current_date,
  request_count int not null default 0,
  unique (model, usage_date)
);
