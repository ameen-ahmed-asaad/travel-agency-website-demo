-- الجنسية وتفاصيل التأشيرة في طلبات الحجز
ALTER TABLE bookings ADD COLUMN nationality TEXT NOT NULL DEFAULT '';
ALTER TABLE bookings ADD COLUMN visa_country TEXT NOT NULL DEFAULT '';
ALTER TABLE bookings ADD COLUMN visa_type TEXT NOT NULL DEFAULT '';
ALTER TABLE bookings ADD COLUMN visa_category TEXT NOT NULL DEFAULT '';
