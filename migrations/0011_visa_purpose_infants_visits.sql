-- الغرض من التأشيرة (سياحية / علاجية) وعدد الرضّع في الحجز
ALTER TABLE bookings ADD COLUMN visa_purpose TEXT NOT NULL DEFAULT '';
ALTER TABLE bookings ADD COLUMN infants INTEGER NOT NULL DEFAULT 0;

-- إحصائيات الزوار: زائر واحد لكل جهاز في اليوم (بصمة مشفّرة تتغير كل يوم، بدون كوكيز ولا عناوين IP)
CREATE TABLE IF NOT EXISTS visits (
  day TEXT NOT NULL,
  vid TEXT NOT NULL,
  views INTEGER NOT NULL DEFAULT 1,
  landing TEXT NOT NULL DEFAULT '',
  source TEXT NOT NULL DEFAULT '',
  device TEXT NOT NULL DEFAULT '',
  lang TEXT NOT NULL DEFAULT '',
  PRIMARY KEY (day, vid)
);
CREATE TABLE IF NOT EXISTS page_views (
  day TEXT NOT NULL,
  path TEXT NOT NULL,
  n INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, path)
);
