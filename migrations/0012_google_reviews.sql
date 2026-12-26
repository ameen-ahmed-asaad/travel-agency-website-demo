-- تقييم المكتب في خرائط جوجل: يظهر في الموقع مع رابط لقراءة التقييمات وكتابة تقييم
-- (الرقم والعدد يحدّثهما المكتب من الإعدادات في لوحة التحكم)
INSERT OR IGNORE INTO settings (key, value) VALUES ('google_rating', '');
INSERT OR IGNORE INTO settings (key, value) VALUES ('google_reviews', '0');
INSERT OR IGNORE INTO settings (key, value) VALUES ('google_place_id', '');
