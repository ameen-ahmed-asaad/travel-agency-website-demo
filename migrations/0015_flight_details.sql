-- تفاصيل طلب الطيران: مدينة المغادرة، ذهاب فقط أو ذهاب وعودة، الدرجة، الوقت المفضل
-- وعدد الغرف لطلب الفندق أو الشقة
ALTER TABLE bookings ADD COLUMN flight_from TEXT NOT NULL DEFAULT '';
ALTER TABLE bookings ADD COLUMN flight_trip TEXT NOT NULL DEFAULT '';
ALTER TABLE bookings ADD COLUMN flight_class TEXT NOT NULL DEFAULT '';
ALTER TABLE bookings ADD COLUMN flight_time TEXT NOT NULL DEFAULT '';
ALTER TABLE bookings ADD COLUMN hotel_rooms INTEGER NOT NULL DEFAULT 0;
