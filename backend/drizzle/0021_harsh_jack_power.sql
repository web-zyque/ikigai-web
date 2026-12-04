CREATE TYPE "public"."deal_type" AS ENUM('NEW_DROP', 'BEST_SELLING', 'HOT_DEAL');--> statement-breakpoint
CREATE TABLE "drops_deals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"product_id" uuid NOT NULL,
	"deal_type" "deal_type" NOT NULL,
	"badge" text NOT NULL,
	"headline" text NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
DROP INDEX "admins_phone_unique";--> statement-breakpoint
ALTER TABLE "drops_deals" ADD CONSTRAINT "drops_deals_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "drops_deals_product_id_idx" ON "drops_deals" USING btree ("product_id");--> statement-breakpoint
CREATE INDEX "drops_deals_is_active_sort_order_idx" ON "drops_deals" USING btree ("is_active","sort_order");