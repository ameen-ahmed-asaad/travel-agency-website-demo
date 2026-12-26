-- رابط تطبيق شركة التقسيط على الآيفون
INSERT INTO settings (key, value) VALUES ('installment_url_ios', 'https://apps.apple.com/')
  ON CONFLICT(key) DO NOTHING;
