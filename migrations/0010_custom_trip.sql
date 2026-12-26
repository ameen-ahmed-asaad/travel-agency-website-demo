-- باقة حسب الطلب: نوع الرحلة وعدد الأيام ومستوى الفنادق والميزانية التقريبية
ALTER TABLE bookings ADD COLUMN trip_kind TEXT NOT NULL DEFAULT '';
ALTER TABLE bookings ADD COLUMN trip_days INTEGER NOT NULL DEFAULT 0;
ALTER TABLE bookings ADD COLUMN hotel_level TEXT NOT NULL DEFAULT '';
ALTER TABLE bookings ADD COLUMN budget TEXT NOT NULL DEFAULT '';
