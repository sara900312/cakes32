-- Create cake_booking_confirmation table for tracking deposits and payment proofs
CREATE TABLE IF NOT EXISTS cake_booking_confirmation (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reservation_id UUID NOT NULL REFERENCES cake_reservations(id) ON DELETE CASCADE,
  deposit_amount DECIMAL(10, 2) NOT NULL,
  payment_proof VARCHAR(500), -- URL to the uploaded image in Supabase Storage
  payment_method VARCHAR(50) NOT NULL DEFAULT 'Bank Transfer',
  status VARCHAR(50) NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Confirmed', 'Rejected')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  confirmed_at TIMESTAMP WITH TIME ZONE,
  rejection_reason TEXT
);

-- Create indexes for faster queries
CREATE INDEX idx_cake_booking_confirmation_reservation_id ON cake_booking_confirmation(reservation_id);
CREATE INDEX idx_cake_booking_confirmation_status ON cake_booking_confirmation(status);
CREATE INDEX idx_cake_booking_confirmation_created_at ON cake_booking_confirmation(created_at DESC);

-- Enable Row Level Security (RLS)
ALTER TABLE cake_booking_confirmation ENABLE ROW LEVEL SECURITY;

-- Policy: Anyone can read booking confirmations (public for shop)
CREATE POLICY "Anyone can read booking confirmations" ON cake_booking_confirmation
  FOR SELECT
  USING (true);

-- Policy: Service role can insert
CREATE POLICY "Service role can insert booking confirmations" ON cake_booking_confirmation
  FOR INSERT
  WITH CHECK (true);

-- Policy: Service role can update
CREATE POLICY "Service role can update booking confirmations" ON cake_booking_confirmation
  FOR UPDATE
  USING (true);

-- Trigger to update updated_at automatically
CREATE OR REPLACE FUNCTION update_cake_booking_confirmation_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER cake_booking_confirmation_updated_at_trigger
BEFORE UPDATE ON cake_booking_confirmation
FOR EACH ROW
EXECUTE FUNCTION update_cake_booking_confirmation_updated_at();
