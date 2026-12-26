-- مكتب المثال للسفر والسياحة — بنية قاعدة البيانات

CREATE TABLE IF NOT EXISTS packages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL DEFAULT '',
  title_ar TEXT NOT NULL,
  title_en TEXT NOT NULL DEFAULT '',
  destination_ar TEXT NOT NULL DEFAULT '',
  destination_en TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'family',
  days INTEGER,
  nights INTEGER,
  price REAL,
  old_price REAL,
  price_note_ar TEXT NOT NULL DEFAULT '',
  price_note_en TEXT NOT NULL DEFAULT '',
  summary_ar TEXT NOT NULL DEFAULT '',
  summary_en TEXT NOT NULL DEFAULT '',
  program_ar TEXT NOT NULL DEFAULT '',
  program_en TEXT NOT NULL DEFAULT '',
  includes_ar TEXT NOT NULL DEFAULT '',
  includes_en TEXT NOT NULL DEFAULT '',
  excludes_ar TEXT NOT NULL DEFAULT '',
  excludes_en TEXT NOT NULL DEFAULT '',
  images TEXT NOT NULL DEFAULT '[]',
  installments INTEGER NOT NULL DEFAULT 1,
  featured INTEGER NOT NULL DEFAULT 1,
  visible INTEGER NOT NULL DEFAULT 1,
  sort INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_packages_visible ON packages (visible, sort, id);

CREATE TABLE IF NOT EXISTS flights (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  from_ar TEXT NOT NULL DEFAULT 'مسقط',
  from_en TEXT NOT NULL DEFAULT 'Muscat',
  to_ar TEXT NOT NULL,
  to_en TEXT NOT NULL DEFAULT '',
  airline TEXT NOT NULL DEFAULT '',
  trip_type TEXT NOT NULL DEFAULT 'return',
  price REAL,
  note_ar TEXT NOT NULL DEFAULT '',
  note_en TEXT NOT NULL DEFAULT '',
  valid_until TEXT NOT NULL DEFAULT '',
  visible INTEGER NOT NULL DEFAULT 1,
  sort INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS ads (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title_ar TEXT NOT NULL,
  title_en TEXT NOT NULL DEFAULT '',
  text_ar TEXT NOT NULL DEFAULT '',
  text_en TEXT NOT NULL DEFAULT '',
  image TEXT NOT NULL DEFAULT '',
  link TEXT NOT NULL DEFAULT '',
  visible INTEGER NOT NULL DEFAULT 1,
  sort INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS bookings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ref TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  services TEXT NOT NULL DEFAULT '[]',
  package_id INTEGER,
  package_title TEXT NOT NULL DEFAULT '',
  destination TEXT NOT NULL DEFAULT '',
  depart_date TEXT NOT NULL DEFAULT '',
  return_date TEXT NOT NULL DEFAULT '',
  adults INTEGER NOT NULL DEFAULT 1,
  children INTEGER NOT NULL DEFAULT 0,
  payment TEXT NOT NULL DEFAULT 'full',
  notes TEXT NOT NULL DEFAULT '',
  lang TEXT NOT NULL DEFAULT 'ar',
  status TEXT NOT NULL DEFAULT 'new',
  review_token TEXT NOT NULL DEFAULT '',
  email_sent INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings (status, id);

CREATE TABLE IF NOT EXISTS reviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  booking_id INTEGER,
  name TEXT NOT NULL DEFAULT '',
  rating INTEGER NOT NULL,
  comment TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_reviews_status ON reviews (status, id);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS login_attempts (
  ip TEXT NOT NULL,
  at INTEGER NOT NULL
);

-- إعدادات المكتب الافتراضية (تتعدل من لوحة التحكم)
INSERT OR IGNORE INTO settings (key, value) VALUES
  ('session_secret', lower(hex(randomblob(32)))),
  ('whatsapp', '96800000000'),
  ('phone1', '00000000'),
  ('phone2', '00000000'),
  ('email', ''),
  ('notify_email', ''),
  ('instagram', 'demo_travel_agency'),
  ('facebook_name', 'Demo Travel Agency'),
  ('facebook_url', ''),
  ('address_ar', 'صحار، سلطنة عُمان'),
  ('address_en', 'Sohar, Sultanate of Oman'),
  ('maps_url', ''),
  ('hours_ar', 'السبت إلى الخميس
9 صباحاً – 1 ظهراً
5 مساءً – 9 مساءً'),
  ('hours_en', 'Saturday to Thursday
9 am – 1 pm
5 pm – 9 pm'),
  ('installment_partner_ar', 'شركة التقسيط'),
  ('installment_partner_en', 'the installment company'),
  ('hero_image', ''),
  ('wa_message_ar', 'السلام عليكم، أبي أستفسر عن رحلة مع مكتب المثال'),
  ('wa_message_en', 'Hello, I would like to ask about a trip with Demo Travel Agency');
