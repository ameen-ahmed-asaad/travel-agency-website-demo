-- إيميل المكتب ورابط تطبيق شركة التقسيط (لا يغيّر قيمة عدّلها المكتب)
UPDATE settings SET value = 'contact@example.com' WHERE key = 'email' AND value = '';
INSERT INTO settings (key, value) VALUES ('installment_url', 'https://play.google.com/store')
  ON CONFLICT(key) DO NOTHING;
