import { nanoid } from "nanoid";
import db, { type UrlRecord } from "../db";
import { login, logout, validateSession, getSessionToken } from "../auth";

export async function handleApi(request: Request, pathname: string): Promise<Response> {
  // Login — no auth required
  if (pathname === "/api/admin/login" && request.method === "POST") {
    return handleLogin(request);
  }

  // All other API routes require auth
  const token = getSessionToken(request);
  if (!validateSession(token)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (pathname === "/api/admin/logout" && request.method === "POST") {
    return handleLogout(token!);
  }

  if (pathname === "/api/admin/links" && request.method === "GET") {
    return getLinks();
  }

  if (pathname === "/api/admin/create" && request.method === "POST") {
    return createLink(request);
  }

  if (pathname === "/api/admin/revoke" && request.method === "POST") {
    return revokeLink(request);
  }

  if (pathname === "/api/admin/update" && request.method === "POST") {
    return updateLink(request);
  }

  if (pathname === "/api/admin/delete" && request.method === "POST") {
    return deleteLink(request);
  }

  return Response.json({ error: "Not found" }, { status: 404 });
}

async function handleLogin(request: Request): Promise<Response> {
  const body = await request.json() as { username?: string; password?: string };
  const { username, password } = body;

  if (!username || !password) {
    return Response.json({ error: "Missing credentials" }, { status: 400 });
  }

  const token = login(username, password);
  if (!token) {
    return Response.json({ error: "Invalid credentials" }, { status: 401 });
  }

  return new Response(JSON.stringify({ success: true }), {
    status: 200,
    headers: {
      "content-type": "application/json",
      "set-cookie": `admin_session=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=86400`,
    },
  });
}

function handleLogout(token: string): Response {
  logout(token);
  return new Response(JSON.stringify({ success: true }), {
    status: 200,
    headers: {
      "content-type": "application/json",
      "set-cookie": "admin_session=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0",
    },
  });
}

function getLinks(): Response {
  const rows = db.query<UrlRecord, []>("SELECT * FROM urls ORDER BY created_at DESC").all();
  return Response.json(rows);
}

async function createLink(request: Request): Promise<Response> {
  const body = await request.json() as {
    url?: string;
    custom_code?: string;
    expires_at?: string;
  };

  if (!body.url) {
    return Response.json({ error: "URL is required" }, { status: 400 });
  }

  // Validate URL
  try {
    new URL(body.url);
  } catch {
    return Response.json({ error: "Invalid URL" }, { status: 400 });
  }

  const shortCode = body.custom_code?.trim() || nanoid(7);

  // Validate short code (alphanumeric, hyphens, underscores only)
  if (!/^[a-zA-Z0-9_-]+$/.test(shortCode)) {
    return Response.json({ error: "Invalid short code. Use only letters, numbers, hyphens, underscores." }, { status: 400 });
  }

  // Check for duplicate
  const existing = db.query<UrlRecord, [string]>("SELECT id FROM urls WHERE short_code = ?").get(shortCode);
  if (existing) {
    return Response.json({ error: "Short code already exists" }, { status: 409 });
  }

  db.run(
    "INSERT INTO urls (short_code, original_url, expires_at) VALUES (?, ?, ?)",
    [shortCode, body.url, body.expires_at || null]
  );

  const baseUrl = process.env.BASE_URL || "http://localhost:3000";
  return Response.json({
    success: true,
    short_code: shortCode,
    short_url: `${baseUrl}/${shortCode}`,
  });
}

async function revokeLink(request: Request): Promise<Response> {
  const body = await request.json() as { short_code?: string };

  if (!body.short_code) {
    return Response.json({ error: "short_code is required" }, { status: 400 });
  }

  db.run("UPDATE urls SET is_active = 0 WHERE short_code = ?", [body.short_code]);
  return Response.json({ success: true });
}

async function updateLink(request: Request): Promise<Response> {
  const body = await request.json() as {
    short_code?: string;
    original_url?: string;
    expires_at?: string | null;
    is_active?: boolean;
  };

  if (!body.short_code) {
    return Response.json({ error: "short_code is required" }, { status: 400 });
  }

  const existing = db.query<UrlRecord, [string]>("SELECT * FROM urls WHERE short_code = ?").get(body.short_code);
  if (!existing) {
    return Response.json({ error: "Link not found" }, { status: 404 });
  }

  if (body.original_url !== undefined) {
    try {
      new URL(body.original_url);
    } catch {
      return Response.json({ error: "Invalid URL" }, { status: 400 });
    }
    db.run("UPDATE urls SET original_url = ? WHERE short_code = ?", [body.original_url, body.short_code]);
  }

  if (body.expires_at !== undefined) {
    db.run("UPDATE urls SET expires_at = ? WHERE short_code = ?", [body.expires_at, body.short_code]);
  }

  if (body.is_active !== undefined) {
    db.run("UPDATE urls SET is_active = ? WHERE short_code = ?", [body.is_active ? 1 : 0, body.short_code]);
  }

  return Response.json({ success: true });
}

async function deleteLink(request: Request): Promise<Response> {
  const body = await request.json() as { short_code?: string };

  if (!body.short_code) {
    return Response.json({ error: "short_code is required" }, { status: 400 });
  }

  db.run("DELETE FROM urls WHERE short_code = ?", [body.short_code]);
  return Response.json({ success: true });
}
