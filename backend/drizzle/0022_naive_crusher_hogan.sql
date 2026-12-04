ALTER TABLE "cart_items" ADD COLUMN "color" text;--> statement-breakpoint
CREATE INDEX "cart_items_cart_product_idx" ON "cart_items" USING btree ("cart_id","product_id");