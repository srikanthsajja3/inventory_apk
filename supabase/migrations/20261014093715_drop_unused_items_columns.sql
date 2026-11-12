-- Drop legacy view if exists
DROP VIEW IF EXISTS public.staff_items CASCADE;

-- Drop unused, dead, and legacy columns from public.items table
ALTER TABLE public.items DROP COLUMN IF EXISTS barcode;
ALTER TABLE public.items DROP COLUMN IF EXISTS supplier_contact;
ALTER TABLE public.items DROP COLUMN IF EXISTS remarked_weight;
ALTER TABLE public.items DROP COLUMN IF EXISTS remarked_at;
ALTER TABLE public.items DROP COLUMN IF EXISTS min_stock_level;
ALTER TABLE public.items DROP COLUMN IF EXISTS unit;
ALTER TABLE public.items DROP COLUMN IF EXISTS dai_rd;
ALTER TABLE public.items DROP COLUMN IF EXISTS dai_pear;
ALTER TABLE public.items DROP COLUMN IF EXISTS dai_stb;
ALTER TABLE public.items DROP COLUMN IF EXISTS igi_fee;
ALTER TABLE public.items DROP COLUMN IF EXISTS other_charges;
ALTER TABLE public.items DROP COLUMN IF EXISTS quality;
ALTER TABLE public.items DROP COLUMN IF EXISTS size;
ALTER TABLE public.items DROP COLUMN IF EXISTS purch_wastage_rate;
ALTER TABLE public.items DROP COLUMN IF EXISTS dia_purchase_amt;
ALTER TABLE public.items DROP COLUMN IF EXISTS stone_purchase_amt;
ALTER TABLE public.items DROP COLUMN IF EXISTS prc_amount;
