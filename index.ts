import { validateSession, getSessionToken } from "./auth";
import { handleRedirect } from "./routes/redirect";
import { handleApi } from "./routes/api";
import { join } from "path";

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC_DIR = join(import.meta.dir, "public");

function serveStatic(filePath: string, contentType: string): Response | null {
  const file = Bun.file(filePath);
  return new Response(file, { headers: { "content-type": contentType } });
}

function getContentType(path: string): string {
  if (path.endsWith(".html")) return "text/html; charset=utf-8";
  if (path.endsWith(".css")) return "text/css; charset=utf-8";
  if (path.endsWith(".js")) return "application/javascript; charset=utf-8";
  return "application/octet-stream";
}

const server = Bun.serve({
  port: PORT,
  async fetch(request) {
    const url = new URL(request.url);
    const pathname = url.pathname;

    // API routes
    if (pathname.startsWith("/api/admin/")) {
      return handleApi(request, pathname);
    }

    // Admin login page
    if (pathname === "/admin" || pathname === "/admin/") {
      return serveStatic(join(PUBLIC_DIR, "login.html"), "text/html; charset=utf-8")!;
    }

    // Admin dashboard (auth required)
    if (pathname === "/admin/dashboard" || pathname === "/admin/dashboard/") {
      const token = getSessionToken(request);
      if (!validateSession(token)) {
        return Response.redirect("/admin", 302);
      }
      return serveStatic(join(PUBLIC_DIR, "dashboard.html"), "text/html; charset=utf-8")!;
    }

    // Static files (css, js)
    if (pathname.startsWith("/css/") || pathname.startsWith("/js/")) {
      const filePath = join(PUBLIC_DIR, pathname);
      return serveStatic(filePath, getContentType(pathname))!;
    }

    // Root
    if (pathname === "/") {
      return Response.redirect("/admin", 302);
    }

    // Short code redirect — extract the first path segment
    const shortCode = pathname.slice(1);
    if (shortCode && /^[a-zA-Z0-9_-]+$/.test(shortCode)) {
      return handleRedirect(shortCode);
    }

    return new Response("Not Found", { status: 404 });
  },
});

console.log(`shortx running on http://localhost:${server.port}`);