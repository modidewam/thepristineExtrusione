import { pgTable, serial, text, timestamp, integer } from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: serial().primaryKey(),
  username: text().notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  salt: text().notNull(),
  role: text().notNull().default("user"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const entries = pgTable("entries", {
  id: serial().primaryKey(),
  type: text().notNull(),
  serialNo: integer("serial_no").notNull(),
  details: text().notNull(),
  photoData: text("photo_data").default(""),
  createdAt: text("created_at").notNull(),
  createdBy: text("created_by").default(""),
});
