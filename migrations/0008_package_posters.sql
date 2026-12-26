-- باقات بصورة إعلانية فقط (الصورة فيها كل التفاصيل)، مع نسخة إنجليزية اختيارية للصورة
ALTER TABLE packages ADD COLUMN poster INTEGER NOT NULL DEFAULT 0;
ALTER TABLE packages ADD COLUMN image_en TEXT NOT NULL DEFAULT '';
