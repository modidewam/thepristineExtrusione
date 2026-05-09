import type { Config } from "@netlify/functions";
import { db } from "../../db/index.js";
import { entries } from "../../db/schema.js";
import { eq, desc, sql } from "drizzle-orm";

export default async (req: Request) => {
  const url = new URL(req.url);
  const action = url.searchParams.get("action");

  if (req.method === "GET" && action === "list") {
    const type = url.searchParams.get("type");
    let rows;
    if (type && type !== "all") {
      rows = await db
        .select()
        .from(entries)
        .where(eq(entries.type, type))
        .orderBy(desc(entries.id));
    } else {
      rows = await db.select().from(entries).orderBy(desc(entries.id));
    }
    return Response.json(rows);
  }

  if (req.method === "GET" && action === "next-serial") {
    const type = url.searchParams.get("type");
    if (!type) {
      return Response.json({ error: "type required" }, { status: 400 });
    }
    const [result] = await db
      .select({ maxSerial: sql<number>`COALESCE(MAX(${entries.serialNo}), 0)` })
      .from(entries)
      .where(eq(entries.type, type));
    return Response.json({ nextSerial: (result?.maxSerial ?? 0) + 1 });
  }

  if (req.method === "POST" && action === "create") {
    const { type, details, photoData, createdAt, createdBy } = await req.json();
    if (!type || !details) {
      return Response.json(
        { ok: false, error: "type and details are required." },
        { status: 400 }
      );
    }
    const [maxResult] = await db
      .select({ maxSerial: sql<number>`COALESCE(MAX(${entries.serialNo}), 0)` })
      .from(entries)
      .where(eq(entries.type, type));
    const nextSerial = (maxResult?.maxSerial ?? 0) + 1;

    const [entry] = await db
      .insert(entries)
      .values({
        type,
        serialNo: nextSerial,
        details,
        photoData: photoData || "",
        createdAt: createdAt || new Date().toLocaleString(),
        createdBy: createdBy || "",
      })
      .returning();

    return Response.json({ ok: true, entry }, { status: 201 });
  }

  if (req.method === "POST" && action === "clear") {
    await db.delete(entries);
    return Response.json({ ok: true });
  }

  return Response.json({ error: "Unknown action" }, { status: 400 });
};

export const config: Config = {
  path: "/api/entries",
};
