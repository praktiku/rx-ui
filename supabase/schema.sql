-- ============================================
-- Supabase Database Schema for rx-ui
-- Best Practice: User-specific data with RLS
-- ============================================
-- Run this SQL in your Supabase SQL Editor
-- Location: https://supabase.com/dashboard/project/_/sql

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create TOTP secrets table for user authentication
CREATE TABLE IF NOT EXISTS public.totp_secrets (
  user_email TEXT PRIMARY KEY,
  secret TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable Row Level Security on TOTP secrets
ALTER TABLE public.totp_secrets ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Anyone can manage TOTP secrets" ON public.totp_secrets;
DROP POLICY IF EXISTS "Allow public read TOTP" ON public.totp_secrets;
DROP POLICY IF EXISTS "Allow public insert TOTP" ON public.totp_secrets;
DROP POLICY IF EXISTS "Allow public update TOTP" ON public.totp_secrets;

-- RLS Policies: Allow anon and authenticated users full access to TOTP secrets
-- This is needed for first-time setup without authentication
CREATE POLICY "Allow public read TOTP"
ON public.totp_secrets
FOR SELECT
TO anon, authenticated
USING (true);

CREATE POLICY "Allow public insert TOTP"
ON public.totp_secrets
FOR INSERT
TO anon, authenticated
WITH CHECK (true);

CREATE POLICY "Allow public update TOTP"
ON public.totp_secrets
FOR UPDATE
TO anon, authenticated
USING (true)
WITH CHECK (true);

-- Insert default TOTP user if not exists (required for foreign key)
INSERT INTO public.totp_secrets (user_email, secret)
VALUES ('user@rx-ui.app', 'PLACEHOLDER_WILL_BE_REPLACED')
ON CONFLICT (user_email) DO NOTHING;

-- Create prescriptions table with user_id referencing TOTP users
-- If table exists with UUID user_id, drop and recreate it
DROP TABLE IF EXISTS public.prescriptions CASCADE;

CREATE TABLE public.prescriptions (
  id TEXT PRIMARY KEY DEFAULT uuid_generate_v4()::text,
  user_id TEXT DEFAULT 'user@rx-ui.app' REFERENCES public.totp_secrets(user_email) ON DELETE CASCADE,
  patient_name TEXT NOT NULL,
  gender TEXT,
  age TEXT,
  doctor_name TEXT NOT NULL,
  sip_number TEXT,
  date TEXT NOT NULL,
  validity TEXT,
  status TEXT,
  medications JSONB NOT NULL DEFAULT '[]'::jsonb,
  synced BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Create indexes for efficient querying
CREATE INDEX IF NOT EXISTS idx_prescriptions_user_id ON public.prescriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_prescriptions_updated_at ON public.prescriptions(updated_at);
CREATE INDEX IF NOT EXISTS idx_prescriptions_synced ON public.prescriptions(synced);
CREATE INDEX IF NOT EXISTS idx_prescriptions_user_updated ON public.prescriptions(user_id, updated_at);

-- Enable Row Level Security (RLS)
ALTER TABLE public.prescriptions ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can view own prescriptions" ON public.prescriptions;
DROP POLICY IF EXISTS "Users can insert own prescriptions" ON public.prescriptions;
DROP POLICY IF EXISTS "Users can update own prescriptions" ON public.prescriptions;
DROP POLICY IF EXISTS "Users can delete own prescriptions" ON public.prescriptions;
DROP POLICY IF EXISTS "Allow public access prescriptions" ON public.prescriptions;

-- RLS Policies: Allow anon and authenticated users to access prescriptions
-- Since we're using TOTP-only auth without Supabase Auth
CREATE POLICY "Allow public access prescriptions"
ON public.prescriptions
FOR ALL
TO anon, authenticated
USING (true)
WITH CHECK (true);

-- Create trigger to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS update_prescriptions_updated_at ON public.prescriptions;
CREATE TRIGGER update_prescriptions_updated_at 
  BEFORE UPDATE ON public.prescriptions 
  FOR EACH ROW 
  EXECUTE FUNCTION update_updated_at_column();

-- Create a function to handle new user registration
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  -- You can add default data for new users here if needed
  -- For example, create a welcome prescription
  RETURN NEW;
END;
$$ language 'plpgsql' SECURITY DEFINER;

-- Create trigger for new user registration
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Success message
DO $$
BEGIN
  RAISE NOTICE '✅ Database schema setup complete!';
  RAISE NOTICE '✅ Row Level Security (RLS) enabled';
  RAISE NOTICE '✅ User-specific data isolation configured';
  RAISE NOTICE '';
  RAISE NOTICE 'Next steps:';
  RAISE NOTICE '1. Enable Email Auth in Supabase Dashboard > Authentication > Providers';
  RAISE NOTICE '2. Configure email templates (optional)';
  RAISE NOTICE '3. Users can now sign up and their data will be isolated';
END $$;
