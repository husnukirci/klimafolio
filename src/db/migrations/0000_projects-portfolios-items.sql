CREATE TABLE "portfolio_items" (
	"portfolio_id" uuid NOT NULL,
	"project_id" text NOT NULL,
	"tonnes" integer NOT NULL,
	CONSTRAINT "portfolio_items_portfolio_id_project_id_pk" PRIMARY KEY("portfolio_id","project_id")
);
--> statement-breakpoint
CREATE TABLE "portfolios" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"target" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "portfolios_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "projects" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"pathway" text NOT NULL,
	"method" text NOT NULL,
	"registry" text NOT NULL,
	"country" text NOT NULL,
	"vintage" integer NOT NULL,
	"price_cents_per_tonne" integer NOT NULL,
	"available_tonnes" integer NOT NULL,
	"sub_additionality" integer NOT NULL,
	"sub_durability" integer NOT NULL,
	"sub_mrv" integer NOT NULL,
	"sub_co_benefits" integer NOT NULL,
	"sub_delivery_risk" integer NOT NULL,
	"description" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "portfolio_items" ADD CONSTRAINT "portfolio_items_portfolio_id_portfolios_id_fk" FOREIGN KEY ("portfolio_id") REFERENCES "public"."portfolios"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "portfolio_items" ADD CONSTRAINT "portfolio_items_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "projects_pathway_idx" ON "projects" USING btree ("pathway");--> statement-breakpoint
CREATE INDEX "projects_vintage_idx" ON "projects" USING btree ("vintage");--> statement-breakpoint
CREATE INDEX "projects_price_cents_per_tonne_idx" ON "projects" USING btree ("price_cents_per_tonne");