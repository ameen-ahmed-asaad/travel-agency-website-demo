-- الدفع الفوري: المكتب يكتب السعر مرة وحدة (بالغ / طفل / رضيع) للباقة أو التأشيرة
-- إذا الأسعار فاضية يطلع زر الطلب العادي
ALTER TABLE packages ADD COLUMN pay_adult REAL;
ALTER TABLE packages ADD COLUMN pay_child REAL;
ALTER TABLE packages ADD COLUMN pay_infant REAL;
ALTER TABLE visas ADD COLUMN pay_adult REAL;
ALTER TABLE visas ADD COLUMN pay_child REAL;
ALTER TABLE visas ADD COLUMN pay_infant REAL;
-- حجز من الدفع الفوري: حالته 'unpaid' لين تأكد ثواني الدفع، بعدها 'confirmed' تلقائياً
ALTER TABLE bookings ADD COLUMN instant INTEGER NOT NULL DEFAULT 0;
CREATE INDEX IF NOT EXISTS idx_bookings_created ON bookings (status, created_at);
