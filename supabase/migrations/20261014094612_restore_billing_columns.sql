-- Restore billing & profit-loss columns needed by inventory-manager app
ALTER TABLE public.items ADD COLUMN IF NOT EXISTS other_charges NUMERIC DEFAULT 0;
ALTER TABLE public.items ADD COLUMN IF NOT EXISTS prc_amount NUMERIC DEFAULT 0;
