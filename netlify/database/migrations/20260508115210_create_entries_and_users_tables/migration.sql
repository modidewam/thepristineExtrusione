CREATE TABLE "entries" (
	"id" serial PRIMARY KEY,
	"type" text NOT NULL,
	"serial_no" integer NOT NULL,
	"details" text NOT NULL,
	"photo_data" text DEFAULT '',
	"created_at" text NOT NULL,
	"created_by" text DEFAULT ''
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" serial PRIMARY KEY,
	"username" text NOT NULL UNIQUE,
	"password_hash" text NOT NULL,
	"salt" text NOT NULL,
	"role" text DEFAULT 'user' NOT NULL,
	"created_at" timestamp DEFAULT now()
);
