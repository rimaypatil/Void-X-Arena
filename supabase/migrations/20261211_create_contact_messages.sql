-- Create contact_messages table for public Contact Us form submissions
CREATE TABLE IF NOT EXISTS public.contact_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL,
  message text NOT NULL,
  status text NOT NULL DEFAULT 'unread' CHECK (status IN ('unread', 'resolved')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS contact_messages_status_created_at_idx
  ON public.contact_messages (status, created_at DESC);

-- Enable Row Level Security
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;

-- Allow public form submissions with basic length validation to block empty/spam payloads
DROP POLICY IF EXISTS "Allow public contact message insert" ON public.contact_messages;
CREATE POLICY "Allow public contact message insert"
  ON public.contact_messages
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    char_length(trim(name)) BETWEEN 1 AND 100
    AND char_length(trim(email)) BETWEEN 3 AND 254
    AND position('@' IN email) > 1
    AND char_length(trim(message)) BETWEEN 1 AND 2000
    AND status = 'unread'
  );

-- Restrict SELECT / UPDATE / DELETE to service_role (backend admin API) or authenticated ADMIN role
DROP POLICY IF EXISTS "Allow admin read contact messages" ON public.contact_messages;
CREATE POLICY "Allow admin read contact messages"
  ON public.contact_messages
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public."User" u
      WHERE u.id = auth.uid()::text AND u.role = 'ADMIN'
    )
  );

DROP POLICY IF EXISTS "Allow admin update contact messages" ON public.contact_messages;
CREATE POLICY "Allow admin update contact messages"
  ON public.contact_messages
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public."User" u
      WHERE u.id = auth.uid()::text AND u.role = 'ADMIN'
    )
  );

DROP POLICY IF EXISTS "Allow admin delete contact messages" ON public.contact_messages;
CREATE POLICY "Allow admin delete contact messages"
  ON public.contact_messages
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public."User" u
      WHERE u.id = auth.uid()::text AND u.role = 'ADMIN'
    )
  );

