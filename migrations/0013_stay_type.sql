-- حجز الإقامة: فندق أو شقة، وعدد نجوم الفندق
ALTER TABLE bookings ADD COLUMN stay_type TEXT NOT NULL DEFAULT '';
ALTER TABLE bookings ADD COLUMN hotel_stars TEXT NOT NULL DEFAULT '';
