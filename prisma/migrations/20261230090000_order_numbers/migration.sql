-- Order numbers read SSJ-9001, SSJ-9002 and so on.
ALTER SEQUENCE "Order_seq_seq" RESTART WITH 9001;
-- Last line of defence: stock can never go below zero.
ALTER TABLE "ProductVariant" ADD CONSTRAINT "ProductVariant_stock_not_negative" CHECK ("stock" >= 0);
ALTER TABLE "CartItem" ADD CONSTRAINT "CartItem_quantity_positive" CHECK ("quantity" > 0);
