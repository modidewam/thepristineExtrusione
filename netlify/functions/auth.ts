import type { Config } from "@netlify/functions";
import { db } from "../../db/index.js";
import { users } from "../../db/schema.js";
import { eq } from "drizzle-orm";

function hashPassword(password: string, salt: string): string {
  const input = `${salt}::${password}`;
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

function generateSalt(): string {
  return Math.random().toString(36).slice(2, 12);
}

async function ensureSeedUsers() {
  const allUsers = await db.select().from(users);
  const hasAdmin = allUsers.some((u) => u.role === "admin");
  const hasUser = allUsers.some((u) => u.role === "user");

  if (!hasAdmin) {
    const salt = generateSalt();
    await db.insert(users).values({
      username: "admin",
      role: "admin",
      salt,
      passwordHash: hashPassword("PristineEXT@2027$$%", salt),
    });
  }

  if (!hasUser) {
    const salt = generateSalt();
    await db.insert(users).values({
      username: "user",
      role: "user",
      salt,
      passwordHash: hashPassword("user@123", salt),
    });
  }
}

export default async (req: Request) => {
  const url = new URL(req.url);
  const action = url.searchParams.get("action");

  if (req.method === "POST" && action === "login") {
    await ensureSeedUsers();
    const { username, password } = await req.json();
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.username, username));
    if (!user) {
      return Response.json(
        { ok: false, error: "Invalid username or password." },
        { status: 401 }
      );
    }
    const hash = hashPassword(password, user.salt);
    if (hash !== user.passwordHash) {
      return Response.json(
        { ok: false, error: "Invalid username or password." },
        { status: 401 }
      );
    }
    return Response.json({
      ok: true,
      session: {
        username: user.username,
        role: user.role,
        loginAt: new Date().toISOString(),
      },
    });
  }

  if (req.method === "GET" && action === "list-users") {
    await ensureSeedUsers();
    const allUsers = await db.select().from(users);
    return Response.json(
      allUsers.map((u) => ({
        username: u.username,
        role: u.role,
        createdAt: u.createdAt ? u.createdAt.toISOString() : "",
      }))
    );
  }

  if (req.method === "POST" && action === "add-user") {
    const { username, password, role } = await req.json();
    const cleanUsername = (username || "").trim();
    if (!cleanUsername) {
      return Response.json(
        { ok: false, error: "Username is required." },
        { status: 400 }
      );
    }
    if (!password || password.length < 4) {
      return Response.json(
        { ok: false, error: "Password must be at least 4 characters." },
        { status: 400 }
      );
    }
    const [existing] = await db
      .select()
      .from(users)
      .where(eq(users.username, cleanUsername));
    if (existing) {
      return Response.json(
        { ok: false, error: "Username already exists." },
        { status: 409 }
      );
    }
    const salt = generateSalt();
    await db.insert(users).values({
      username: cleanUsername,
      role: role === "admin" ? "admin" : "user",
      salt,
      passwordHash: hashPassword(password, salt),
    });
    return Response.json({ ok: true });
  }

  if (req.method === "POST" && action === "delete-user") {
    const { username, currentUser } = await req.json();
    if (currentUser === username) {
      return Response.json(
        { ok: false, error: "You can't delete the currently logged-in user." },
        { status: 400 }
      );
    }
    await db.delete(users).where(eq(users.username, username));
    return Response.json({ ok: true });
  }

  if (req.method === "POST" && action === "change-password") {
    const { username, newPassword } = await req.json();
    const cleanUsername = (username || "").trim();
    if (!cleanUsername) {
      return Response.json(
        { ok: false, error: "Username is required." },
        { status: 400 }
      );
    }
    if (!newPassword || newPassword.length < 4) {
      return Response.json(
        { ok: false, error: "Password must be at least 4 characters." },
        { status: 400 }
      );
    }
    const [existing] = await db
      .select()
      .from(users)
      .where(eq(users.username, cleanUsername));
    if (!existing) {
      return Response.json(
        { ok: false, error: "User not found." },
        { status: 404 }
      );
    }
    const salt = generateSalt();
    await db
      .update(users)
      .set({ salt, passwordHash: hashPassword(newPassword, salt) })
      .where(eq(users.username, cleanUsername));
    return Response.json({ ok: true });
  }

  if (req.method === "POST" && action === "seed") {
    await ensureSeedUsers();
    return Response.json({ ok: true });
  }

  return Response.json({ error: "Unknown action" }, { status: 400 });
};

export const config: Config = {
  path: "/api/auth",
};
