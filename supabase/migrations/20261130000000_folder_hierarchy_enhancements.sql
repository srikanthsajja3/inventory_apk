-- Migration: Folder Hierarchy, Realtime & Stock Aggregations Enhancement
-- Description:
-- 1. Ensures public.categories is published to supabase_realtime.
-- 2. Adds index on parent_id for fast subfolder traversal.
-- 3. Adds sort_order, icon, and is_pinned columns to categories.
-- 4. Scopes category name uniqueness to (name, parent_id) so subfolders with identical names can exist in different branches.
-- 5. Creates category_stock_summary view for instant real-time piece and weight aggregations.

-- 1. Ensure public.categories is in supabase_realtime publication
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' 
      AND schemaname = 'public' 
      AND tablename = 'categories'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.categories;
  END IF;
END $$;

-- 2. Index parent_id on categories for fast tree traversal
CREATE INDEX IF NOT EXISTS idx_categories_parent_id ON public.categories(parent_id);

-- 3. Add visual & layout metadata columns
ALTER TABLE public.categories 
  ADD COLUMN IF NOT EXISTS sort_order INT DEFAULT 0,
  ADD COLUMN IF NOT EXISTS icon TEXT DEFAULT 'folder',
  ADD COLUMN IF NOT EXISTS is_pinned BOOLEAN DEFAULT false;

-- 4. Replace global name uniqueness with branch-scoped uniqueness (name, parent_id)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'categories_name_key'
  ) THEN
    ALTER TABLE public.categories DROP CONSTRAINT categories_name_key;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'categories_name_parent_unique'
  ) THEN
    ALTER TABLE public.categories 
      ADD CONSTRAINT categories_name_parent_unique UNIQUE NULLS NOT DISTINCT (name, parent_id);
  END IF;
END $$;

-- 5. Create category_stock_summary view for fast live counts & gold weight
CREATE OR REPLACE VIEW public.category_stock_summary AS
SELECT 
  c.id AS category_id,
  c.name,
  c.parent_id,
  c.sort_order,
  c.icon,
  c.is_pinned,
  COUNT(i.id)::int AS item_count,
  COALESCE(SUM(i.gross_wt), 0)::numeric(10,3) AS total_gross_wt,
  COALESCE(SUM(i.net_wt), 0)::numeric(10,3) AS total_net_wt
FROM public.categories c
LEFT JOIN public.items i ON i.category_id = c.id AND i.quantity > 0
GROUP BY c.id;

-- 6. Grant read access to the stock summary view
GRANT SELECT ON public.category_stock_summary TO anon, authenticated, service_role;
