-- Migration: Auto-categorize items on the server side via PostgreSQL Trigger
-- Automatically assigns items to the appropriate category on INSERT or UPDATE if category_id is NULL.

-- 1. Helper function to determine category name from item name and SKU
CREATE OR REPLACE FUNCTION public.determine_category_name(item_name TEXT, item_sku TEXT)
RETURNS TEXT AS $$
DECLARE
  v_name TEXT := UPPER(COALESCE(item_name, ''));
  v_sku  TEXT := UPPER(COALESCE(item_sku, ''));
BEGIN
  -- Diamond Jewelry
  IF v_name LIKE 'D TOPS%' OR v_sku LIKE 'DTPS%' THEN RETURN 'Diamond Tops'; END IF;
  IF v_name LIKE 'D RING%' OR v_sku LIKE 'DRG%' THEN RETURN 'Diamond Rings'; END IF;
  IF v_name LIKE 'D NEKLACE%' OR v_name LIKE 'D NECKLACE%' OR v_sku LIKE 'DNK%' THEN RETURN 'Diamond Necklaces'; END IF;
  IF v_name LIKE 'D BANAGLES%' OR v_name LIKE 'D BANGLES%' OR v_sku LIKE 'DBG%' THEN RETURN 'Diamond Bangles'; END IF;
  IF v_name LIKE 'D PENDANT%' OR v_sku LIKE 'DPNT%' THEN RETURN 'Diamond Pendants'; END IF;
  IF v_name LIKE 'D BLACK%' OR v_name LIKE 'D BB%' OR v_sku LIKE 'DBB%' THEN RETURN 'Diamond Blackbeads'; END IF;
  IF v_name LIKE 'D BRACELETE%' OR v_name LIKE 'D BRACELET%' OR v_sku LIKE 'DBR%' THEN RETURN 'Diamond Bracelets'; END IF;
  IF v_name LIKE 'D JUMKI%' OR v_name LIKE 'D JHUMKA%' OR v_sku LIKE 'DJK%' THEN RETURN 'Diamond Jhumkas'; END IF;
  IF v_name LIKE 'D HANGINGS%' OR v_name LIKE 'D HANGING%' OR v_sku LIKE 'DHG%' THEN RETURN 'Diamond Hangings'; END IF;
  IF v_name LIKE 'D VADDANAM%' OR v_sku LIKE 'DVD%' THEN RETURN 'Diamond Vaddanam'; END IF;
  IF v_name LIKE 'DIAMOND HARAM%' OR v_sku LIKE 'DHR%' THEN RETURN 'Diamond Haarams'; END IF;
  IF v_name LIKE 'D CHAIN%' OR v_sku LIKE 'DCH%' THEN RETURN 'Diamond Chains'; END IF;
  IF v_name LIKE 'D CHOUKER%' OR v_name LIKE 'D CHOKER%' OR v_sku LIKE 'DCK%' THEN RETURN 'Diamond Chokers'; END IF;
  IF v_name LIKE 'D KANTE%' THEN RETURN 'Diamond Kantes'; END IF;
  IF v_name LIKE 'D BUTTALU%' THEN RETURN 'Diamond Buttalu'; END IF;

  -- Gold Jewelry
  IF v_name LIKE 'G CHAIN%' OR v_sku LIKE 'GCH%' THEN RETURN 'Gold Chains'; END IF;
  IF v_name LIKE 'G HAARAM%' OR v_sku LIKE 'GHR%' THEN RETURN 'Gold Haarams'; END IF;
  IF v_name LIKE 'G NECKLACE%' OR v_sku LIKE 'GNL%' THEN RETURN 'Gold Necklaces'; END IF;
  IF v_name LIKE 'G PENDANT%' OR v_sku LIKE 'GPD%' OR v_sku LIKE 'GPN%' THEN RETURN 'Gold Pendants'; END IF;
  IF v_name LIKE 'G JUMKA%' OR v_name LIKE 'G JUMKI%' OR v_sku LIKE 'GJM%' THEN RETURN 'Gold Jhumkas'; END IF;
  IF v_name LIKE 'G KADA%' OR v_name LIKE 'G K %' OR v_sku LIKE 'GKD%' THEN RETURN 'Gold Kadas'; END IF;
  IF v_name LIKE 'G BALI%' OR v_sku LIKE 'GBL%' THEN RETURN 'Gold Balis'; END IF;
  IF v_name LIKE 'G BANGLE%' OR v_sku LIKE 'GBP%' THEN RETURN 'Gold Bangles'; END IF;
  IF v_name LIKE 'G HANGING%' OR v_sku LIKE 'GHG%' OR v_sku LIKE 'GHKA%' THEN RETURN 'Gold Hangings'; END IF;
  IF v_name LIKE 'G POLKI%' OR v_sku LIKE 'GPK%' OR v_name LIKE 'PLK%' THEN RETURN 'Gold Polki Sets'; END IF;
  IF v_name LIKE 'G TOPS%' OR v_sku LIKE 'GTP%' THEN RETURN 'Gold Tops'; END IF;
  IF v_name LIKE 'G MALA%' THEN RETURN 'Gold Malas'; END IF;
  IF v_name LIKE 'G TIKKA%' THEN RETURN 'Gold Tikkas'; END IF;
  IF v_name LIKE 'G BRACELETE%' OR v_name LIKE 'G BRACELET%' THEN RETURN 'Gold Bracelets'; END IF;
  IF v_name LIKE 'G CHOKER%' THEN RETURN 'Gold Chokers'; END IF;
  IF v_name LIKE 'G RING%' THEN RETURN 'Gold Rings'; END IF;
  IF v_name LIKE 'G VADDANAM%' THEN RETURN 'Gold Vaddanam'; END IF;

  -- Kundan & Blackbeads
  IF v_name LIKE '%KUNDAN%' OR v_sku LIKE 'GK%' THEN RETURN 'Kundan Jewelry'; END IF;
  IF v_name LIKE '%BLACK%' OR v_sku LIKE 'BBC%' THEN RETURN 'Blackbeads & Chains'; END IF;

  -- Fallback if starting with single letters
  IF v_sku LIKE 'D%' THEN RETURN 'Diamond Jewelry'; END IF;
  IF v_sku LIKE 'G%' THEN RETURN 'Gold Jewelry'; END IF;

  RETURN 'General Jewelry';
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- 2. Trigger function to auto-assign category_id before insert or update
CREATE OR REPLACE FUNCTION public.trg_auto_categorize_item()
RETURNS TRIGGER AS $$
DECLARE
  v_cat_name TEXT;
  v_cat_id UUID;
BEGIN
  -- Only auto-assign if category_id is not already provided
  IF NEW.category_id IS NULL THEN
    v_cat_name := public.determine_category_name(NEW.name, NEW.sku);
    
    IF v_cat_name IS NOT NULL THEN
      -- Find existing category
      SELECT id INTO v_cat_id
      FROM public.categories
      WHERE UPPER(TRIM(name)) = UPPER(TRIM(v_cat_name))
      LIMIT 1;

      -- If category doesn't exist yet, automatically create it
      IF v_cat_id IS NULL THEN
        INSERT INTO public.categories (name)
        VALUES (v_cat_name)
        RETURNING id INTO v_cat_id;
      END IF;

      NEW.category_id := v_cat_id;
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 3. Attach trigger to items table
DROP TRIGGER IF EXISTS trigger_auto_categorize_item ON public.items;

CREATE TRIGGER trigger_auto_categorize_item
BEFORE INSERT OR UPDATE OF name, sku, category_id
ON public.items
FOR EACH ROW
EXECUTE FUNCTION public.trg_auto_categorize_item();

-- 4. Retroactively auto-categorize any existing unassigned items
DO $$
DECLARE
  rec RECORD;
  v_cat_name TEXT;
  v_cat_id UUID;
BEGIN
  FOR rec IN SELECT id, name, sku FROM public.items WHERE category_id IS NULL LOOP
    v_cat_name := public.determine_category_name(rec.name, rec.sku);
    
    IF v_cat_name IS NOT NULL THEN
      SELECT id INTO v_cat_id
      FROM public.categories
      WHERE UPPER(TRIM(name)) = UPPER(TRIM(v_cat_name))
      LIMIT 1;

      IF v_cat_id IS NULL THEN
        INSERT INTO public.categories (name)
        VALUES (v_cat_name)
        RETURNING id INTO v_cat_id;
      END IF;

      UPDATE public.items
      SET category_id = v_cat_id
      WHERE id = rec.id;
    END IF;
  END LOOP;
END $$;
