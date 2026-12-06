CREATE TABLE "channels" (
	"company_id" uuid NOT NULL,
	"id" text NOT NULL,
	"name" text NOT NULL,
	"fixed_fee" numeric NOT NULL,
	"percent_fee" numeric NOT NULL,
	"position" bigint NOT NULL,
	CONSTRAINT "channels_company_id_id_pk" PRIMARY KEY("company_id","id"),
	CONSTRAINT "channel_values" CHECK ("channels"."fixed_fee" >= 0 AND "channels"."percent_fee" >= 0 AND "channels"."percent_fee" < 100)
);
--> statement-breakpoint
CREATE TABLE "command_receipts" (
	"company_id" uuid NOT NULL,
	"operation_id" uuid NOT NULL,
	"command_type" text NOT NULL,
	"payload_hash" text NOT NULL,
	"result" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "command_receipts_company_id_operation_id_pk" PRIMARY KEY("company_id","operation_id")
);
--> statement-breakpoint
CREATE TABLE "companies" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"revision" bigint DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "expense_categories" (
	"company_id" uuid NOT NULL,
	"name_key" text NOT NULL,
	"name" text NOT NULL,
	CONSTRAINT "expense_categories_company_id_name_key_pk" PRIMARY KEY("company_id","name_key")
);
--> statement-breakpoint
CREATE TABLE "material_movements" (
	"company_id" uuid NOT NULL,
	"id" text NOT NULL,
	"material_id" text NOT NULL,
	"type" text NOT NULL,
	"quantity_delta" numeric NOT NULL,
	"value_delta" numeric NOT NULL,
	"unit_cost" numeric NOT NULL,
	"occurred_at" date NOT NULL,
	"note" text NOT NULL,
	"source_type" text NOT NULL,
	"source_id" text NOT NULL,
	"source_purchase_id" text,
	"reverses_movement_id" text,
	"affects_balance" boolean NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"position" bigint NOT NULL,
	CONSTRAINT "material_movements_company_id_id_pk" PRIMARY KEY("company_id","id"),
	CONSTRAINT "movement_source" CHECK ("material_movements"."source_type" IN ('purchase','adjustment','migration')),
	CONSTRAINT "movement_unit_cost" CHECK ("material_movements"."unit_cost" >= 0)
);
--> statement-breakpoint
CREATE TABLE "materials" (
	"company_id" uuid NOT NULL,
	"id" text NOT NULL,
	"name" text NOT NULL,
	"kind" text NOT NULL,
	"unit" text NOT NULL,
	"minimum" numeric NOT NULL,
	"color" text,
	"created_at" timestamp with time zone NOT NULL,
	"position" bigint NOT NULL,
	CONSTRAINT "materials_company_id_id_pk" PRIMARY KEY("company_id","id"),
	CONSTRAINT "material_kind" CHECK ("materials"."kind" IN ('Filamento','Acessório','Embalagem','Outro')),
	CONSTRAINT "material_unit" CHECK ("materials"."unit" IN ('kg','un','ml')),
	CONSTRAINT "material_values" CHECK ("materials"."minimum" >= 0 AND ("materials"."kind" <> 'Filamento' OR "materials"."unit" = 'kg'))
);
--> statement-breakpoint
CREATE TABLE "payments" (
	"company_id" uuid NOT NULL,
	"id" text NOT NULL,
	"purchase_id" text NOT NULL,
	"amount" numeric NOT NULL,
	"date" date NOT NULL,
	"method" text NOT NULL,
	"note" text NOT NULL,
	"reverses_payment_id" text,
	"created_at" timestamp with time zone NOT NULL,
	"position" bigint NOT NULL,
	CONSTRAINT "payments_company_id_id_pk" PRIMARY KEY("company_id","id"),
	CONSTRAINT "payment_nonzero" CHECK ("payments"."amount" <> 0)
);
--> statement-breakpoint
CREATE TABLE "printers" (
	"company_id" uuid NOT NULL,
	"id" text NOT NULL,
	"name" text NOT NULL,
	"purchase_price" numeric NOT NULL,
	"life_hours" numeric NOT NULL,
	"used_hours" numeric NOT NULL,
	"maintenance_lifetime" numeric NOT NULL,
	"power_kw" numeric NOT NULL,
	"position" bigint NOT NULL,
	CONSTRAINT "printers_company_id_id_pk" PRIMARY KEY("company_id","id"),
	CONSTRAINT "printer_values" CHECK ("printers"."purchase_price" >= 0 AND "printers"."life_hours" > 0 AND "printers"."used_hours" >= 0 AND "printers"."maintenance_lifetime" >= 0 AND "printers"."power_kw" >= 0)
);
--> statement-breakpoint
CREATE TABLE "product_categories" (
	"company_id" uuid NOT NULL,
	"name_key" text NOT NULL,
	"name" text NOT NULL,
	CONSTRAINT "product_categories_company_id_name_key_pk" PRIMARY KEY("company_id","name_key")
);
--> statement-breakpoint
CREATE TABLE "products" (
	"company_id" uuid NOT NULL,
	"id" text NOT NULL,
	"name" text NOT NULL,
	"sku" text NOT NULL,
	"sku_key" text NOT NULL,
	"category_key" text,
	"created_at" timestamp with time zone NOT NULL,
	"position" bigint NOT NULL,
	CONSTRAINT "products_company_id_id_pk" PRIMARY KEY("company_id","id")
);
--> statement-breakpoint
CREATE TABLE "purchase_lines" (
	"company_id" uuid NOT NULL,
	"purchase_id" text NOT NULL,
	"id" text NOT NULL,
	"material_id" text NOT NULL,
	"quantity" numeric NOT NULL,
	"unit_cost" numeric NOT NULL,
	"position" bigint NOT NULL,
	CONSTRAINT "purchase_lines_company_id_purchase_id_id_pk" PRIMARY KEY("company_id","purchase_id","id"),
	CONSTRAINT "purchase_line_values" CHECK ("purchase_lines"."quantity" > 0 AND "purchase_lines"."unit_cost" > 0)
);
--> statement-breakpoint
CREATE TABLE "purchases" (
	"company_id" uuid NOT NULL,
	"id" text NOT NULL,
	"kind" text NOT NULL,
	"classification" text NOT NULL,
	"category_key" text NOT NULL,
	"description" text NOT NULL,
	"purchase_date" date NOT NULL,
	"due_date" date NOT NULL,
	"notes" text NOT NULL,
	"state" text NOT NULL,
	"reversal_of_id" text,
	"amount" numeric NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"posted_at" timestamp with time zone,
	"position" bigint NOT NULL,
	CONSTRAINT "purchases_company_id_id_pk" PRIMARY KEY("company_id","id"),
	CONSTRAINT "purchase_kind" CHECK ("purchases"."kind" IN ('materials','expense')),
	CONSTRAINT "purchase_classification" CHECK ("purchases"."classification" IN ('variable','fixed','investment')),
	CONSTRAINT "purchase_state" CHECK ("purchases"."state" IN ('draft','posted')),
	CONSTRAINT "purchase_amount" CHECK ("purchases"."amount" > 0)
);
--> statement-breakpoint
CREATE TABLE "quotes" (
	"company_id" uuid NOT NULL,
	"id" text NOT NULL,
	"product_id" text NOT NULL,
	"version" integer NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"snapshot_version" integer DEFAULT 1 NOT NULL,
	"snapshot" jsonb NOT NULL,
	CONSTRAINT "quotes_company_id_id_pk" PRIMARY KEY("company_id","id"),
	CONSTRAINT "quote_version_positive" CHECK ("quotes"."version" > 0)
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"token_hash" text PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "settings" (
	"company_id" uuid PRIMARY KEY NOT NULL,
	"energy_tariff" numeric DEFAULT 0 NOT NULL,
	CONSTRAINT "energy_tariff_nonnegative" CHECK ("settings"."energy_tariff" >= 0)
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"company_id" uuid NOT NULL,
	"login" text NOT NULL,
	"login_key" text NOT NULL,
	"password_hash" text NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "channels" ADD CONSTRAINT "channels_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "command_receipts" ADD CONSTRAINT "command_receipts_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "expense_categories" ADD CONSTRAINT "expense_categories_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "material_movements" ADD CONSTRAINT "material_movements_company_id_material_id_materials_company_id_id_fk" FOREIGN KEY ("company_id","material_id") REFERENCES "public"."materials"("company_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "material_movements" ADD CONSTRAINT "material_movements_company_id_source_purchase_id_purchases_company_id_id_fk" FOREIGN KEY ("company_id","source_purchase_id") REFERENCES "public"."purchases"("company_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "material_movements" ADD CONSTRAINT "material_movements_company_id_reverses_movement_id_material_movements_company_id_id_fk" FOREIGN KEY ("company_id","reverses_movement_id") REFERENCES "public"."material_movements"("company_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "materials" ADD CONSTRAINT "materials_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_company_id_purchase_id_purchases_company_id_id_fk" FOREIGN KEY ("company_id","purchase_id") REFERENCES "public"."purchases"("company_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_company_id_reverses_payment_id_payments_company_id_id_fk" FOREIGN KEY ("company_id","reverses_payment_id") REFERENCES "public"."payments"("company_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "printers" ADD CONSTRAINT "printers_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_categories" ADD CONSTRAINT "product_categories_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_company_id_category_key_product_categories_company_id_name_key_fk" FOREIGN KEY ("company_id","category_key") REFERENCES "public"."product_categories"("company_id","name_key") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_lines" ADD CONSTRAINT "purchase_lines_company_id_purchase_id_purchases_company_id_id_fk" FOREIGN KEY ("company_id","purchase_id") REFERENCES "public"."purchases"("company_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_lines" ADD CONSTRAINT "purchase_lines_company_id_material_id_materials_company_id_id_fk" FOREIGN KEY ("company_id","material_id") REFERENCES "public"."materials"("company_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchases" ADD CONSTRAINT "purchases_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchases" ADD CONSTRAINT "purchases_company_id_category_key_expense_categories_company_id_name_key_fk" FOREIGN KEY ("company_id","category_key") REFERENCES "public"."expense_categories"("company_id","name_key") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchases" ADD CONSTRAINT "purchases_company_id_reversal_of_id_purchases_company_id_id_fk" FOREIGN KEY ("company_id","reversal_of_id") REFERENCES "public"."purchases"("company_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quotes" ADD CONSTRAINT "quotes_company_id_product_id_products_company_id_id_fk" FOREIGN KEY ("company_id","product_id") REFERENCES "public"."products"("company_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "settings" ADD CONSTRAINT "settings_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "movement_reversal_unique" ON "material_movements" USING btree ("company_id","reverses_movement_id");--> statement-breakpoint
CREATE INDEX "movement_material_order_idx" ON "material_movements" USING btree ("company_id","material_id","position");--> statement-breakpoint
CREATE INDEX "movement_date_idx" ON "material_movements" USING btree ("company_id","occurred_at");--> statement-breakpoint
CREATE UNIQUE INDEX "payment_reversal_unique" ON "payments" USING btree ("company_id","reverses_payment_id");--> statement-breakpoint
CREATE INDEX "payment_purchase_idx" ON "payments" USING btree ("company_id","purchase_id","position");--> statement-breakpoint
CREATE INDEX "payment_date_idx" ON "payments" USING btree ("company_id","date");--> statement-breakpoint
CREATE UNIQUE INDEX "product_sku_unique" ON "products" USING btree ("company_id","sku_key");--> statement-breakpoint
CREATE INDEX "purchase_line_material_idx" ON "purchase_lines" USING btree ("company_id","material_id");--> statement-breakpoint
CREATE UNIQUE INDEX "purchase_reversal_unique" ON "purchases" USING btree ("company_id","reversal_of_id");--> statement-breakpoint
CREATE INDEX "purchase_date_idx" ON "purchases" USING btree ("company_id","purchase_date");--> statement-breakpoint
CREATE INDEX "purchase_due_idx" ON "purchases" USING btree ("company_id","due_date");--> statement-breakpoint
CREATE UNIQUE INDEX "quote_product_version_unique" ON "quotes" USING btree ("company_id","product_id","version");--> statement-breakpoint
CREATE INDEX "sessions_user_idx" ON "sessions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "sessions_expiry_idx" ON "sessions" USING btree ("expires_at");--> statement-breakpoint
CREATE UNIQUE INDEX "users_company_unique" ON "users" USING btree ("company_id");--> statement-breakpoint
CREATE UNIQUE INDEX "users_login_unique" ON "users" USING btree ("login_key");