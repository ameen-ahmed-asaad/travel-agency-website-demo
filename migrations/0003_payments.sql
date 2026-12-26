-- المحاسبة والدفع: السعر النهائي لكل حجز + سجل الدفعات

ALTER TABLE bookings ADD COLUMN total_amount REAL;

CREATE TABLE IF NOT EXISTS payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  booking_id INTEGER NOT NULL,
  amount REAL NOT NULL,
  method TEXT NOT NULL DEFAULT 'card',       -- card | cash | transfer | installment | other
  status TEXT NOT NULL DEFAULT 'pending',    -- pending | paid | cancelled
  note TEXT NOT NULL DEFAULT '',
  token TEXT NOT NULL DEFAULT '',            -- رابط الدفع أو الإيصال للعميل
  provider_session TEXT NOT NULL DEFAULT '', -- جلسة ثواني
  paid_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_payments_booking ON payments (booking_id);
CREATE INDEX IF NOT EXISTS idx_payments_paid ON payments (status, paid_at);
CREATE UNIQUE INDEX IF NOT EXISTS idx_payments_token ON payments (token);
