-- التأشيرات وعروض الطيران والإعلانات تنضاف بصورة إعلانية فقط (مثل الباقات)، مع نسخة إنجليزية اختيارية للصورة
ALTER TABLE visas ADD COLUMN poster INTEGER NOT NULL DEFAULT 0;
ALTER TABLE visas ADD COLUMN image_en TEXT NOT NULL DEFAULT '';
ALTER TABLE flights ADD COLUMN poster INTEGER NOT NULL DEFAULT 0;
ALTER TABLE flights ADD COLUMN image_en TEXT NOT NULL DEFAULT '';
ALTER TABLE ads ADD COLUMN poster INTEGER NOT NULL DEFAULT 0;
ALTER TABLE ads ADD COLUMN image_en TEXT NOT NULL DEFAULT '';
