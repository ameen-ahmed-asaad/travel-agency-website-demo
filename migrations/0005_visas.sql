-- التأشيرات: يضيفها المكتب من لوحة التحكم وتظهر في صفحة /visas
CREATE TABLE IF NOT EXISTS visas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  country_ar TEXT NOT NULL,
  country_en TEXT NOT NULL DEFAULT '',
  type_ar TEXT NOT NULL DEFAULT '',
  type_en TEXT NOT NULL DEFAULT '',
  processing_ar TEXT NOT NULL DEFAULT '',
  processing_en TEXT NOT NULL DEFAULT '',
  stay_ar TEXT NOT NULL DEFAULT '',
  stay_en TEXT NOT NULL DEFAULT '',
  price REAL,
  price_note_ar TEXT NOT NULL DEFAULT '',
  price_note_en TEXT NOT NULL DEFAULT '',
  requirements_ar TEXT NOT NULL DEFAULT '',
  requirements_en TEXT NOT NULL DEFAULT '',
  image TEXT NOT NULL DEFAULT '',
  visible INTEGER NOT NULL DEFAULT 1,
  sort INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_visas_visible ON visas (visible, sort);
