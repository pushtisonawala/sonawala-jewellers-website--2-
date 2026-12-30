-- Puts the clean studio photo first on the starter pieces. Photos staff have added or changed are left alone.
CREATE TEMP TABLE studio (slug TEXT, old_url TEXT, new_url TEXT) ON COMMIT DROP;
INSERT INTO studio VALUES
  ('kashi-heritage-kundan-jhumka', '/images/cat_kundan_earrings.webp', '/images/studio_jhumka.webp'),
  ('dashashwamedh-filigree-ring', '/images/cat_gold_rings.webp', '/images/studio_ring.webp'),
  ('18k-solitaire-dew-pendant', '/images/cat_diamond_pendant.webp', '/images/studio_pendant.webp'),
  ('925-silver-zircon-payal', '/images/cat_silver.webp', '/images/studio_payal.webp'),
  ('banarasi-meenakari-gold-kada', '/images/cat_bridal_bangles.webp', '/images/studio_kada.webp'),
  ('kashi-dulhan-kundan-haar-set', '/images/hero_bridal_kundan.webp', '/images/studio_haar.webp'),
  ('meenakari-gold-kangan', '/images/cat_bridal_bangles.webp', '/images/studio_bangles.webp');

-- The jhumka's gallery showed other pieces.
DELETE FROM "ProductImage" i USING "Product" p WHERE p.id = i."productId" AND p.slug = 'kashi-heritage-kundan-jhumka'
  AND i.url IN ('/images/hero_bridal_kundan.webp', '/images/cat_bridal_bangles.webp', '/images/cat_gold_rings.webp');

UPDATE "ProductImage" i SET "sortOrder" = i."sortOrder" + 1 FROM "Product" p, studio s
  WHERE p.id = i."productId" AND s.slug = p.slug
  AND EXISTS (SELECT 1 FROM "ProductImage" f WHERE f."productId" = p.id AND f."sortOrder" = 0 AND f.url = s.old_url);
INSERT INTO "ProductImage" (id, "productId", url, alt, "sortOrder")
  SELECT gen_random_uuid()::text, p.id, s.new_url, i.alt, 0 FROM studio s JOIN "Product" p ON p.slug = s.slug
  JOIN "ProductImage" i ON i."productId" = p.id AND i.url = s.old_url AND i."sortOrder" = 1
  WHERE NOT EXISTS (SELECT 1 FROM "ProductImage" f WHERE f."productId" = p.id AND f."sortOrder" = 0);

-- New banner words, only where the original ones were never edited.
UPDATE "ContentBlock" SET fields = fields || jsonb_build_object('heading', 'Banaras gold, for every day and the big day.') WHERE key = 'home.hero' AND fields->>'heading' = 'Timeless Kashi Craft, Styled for Today.';
UPDATE "ContentBlock" SET fields = fields || jsonb_build_object('body', 'Hallmarked 22K gold, Kundan bridal sets, certified diamonds and 925 silver, from our Varanasi showroom to your door. Since 1738.') WHERE key = 'home.hero' AND fields->>'body' LIKE 'Since 1738, Shri Sonawala Jewellers has brought%';
UPDATE "ContentBlock" SET fields = fields || jsonb_build_object('bodyMobile', 'Hallmarked gold, Kundan, diamonds and silver from Varanasi, since 1738.') WHERE key = 'home.hero' AND fields->>'bodyMobile' LIKE 'Authentic 22K gold, Kundan bridal sets%';
