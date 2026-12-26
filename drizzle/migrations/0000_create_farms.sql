CREATE TABLE public.farms (
  user_id uuid PRIMARY KEY DEFAULT auth.uid(),
  data jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.farms TO authenticated;
GRANT ALL ON public.farms TO service_role;
ALTER TABLE public.farms ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read their farm" ON public.farms FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Owners create their farm" ON public.farms FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Owners update their farm" ON public.farms FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Owners delete their farm" ON public.farms FOR DELETE TO authenticated USING (user_id = (select auth.uid()));