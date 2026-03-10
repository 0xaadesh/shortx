import db, { type UrlRecord } from "../db";

export function handleRedirect(shortCode: string): Response {
  const row = db.query<UrlRecord, [string]>(
    "SELECT * FROM urls WHERE short_code = ?"
  ).get(shortCode);

  if (!row) {
    return new Response("Not Found", { status: 404, headers: { "content-type": "text/html" } });
  }

  if (!row.is_active) {
    return new Response(revokedPage(), { status: 410, headers: { "content-type": "text/html" } });
  }

  if (row.expires_at && new Date(row.expires_at) < new Date()) {
    return new Response(expiredPage(), { status: 410, headers: { "content-type": "text/html" } });
  }

  db.run("UPDATE urls SET clicks = clicks + 1 WHERE short_code = ?", [shortCode]);

  return Response.redirect(row.original_url, 302);
}

function revokedPage(): string {
  return `<!DOCTYPE html><html><head><title>Link Revoked</title>
<style>body{font-family:system-ui;display:flex;justify-content:center;align-items:center;min-height:100vh;margin:0;background:#0a0a0a;color:#fff}
.box{text-align:center;padding:2rem}.box h1{font-size:2rem;margin-bottom:0.5rem}.box p{color:#888}</style></head>
<body><div class="box"><h1>Link Revoked</h1><p>This short link has been deactivated.</p></div></body></html>`;
}

function expiredPage(): string {
  return `<!DOCTYPE html><html><head><title>Link Expired</title>
<style>body{font-family:system-ui;display:flex;justify-content:center;align-items:center;min-height:100vh;margin:0;background:#0a0a0a;color:#fff}
.box{text-align:center;padding:2rem}.box h1{font-size:2rem;margin-bottom:0.5rem}.box p{color:#888}</style></head>
<body><div class="box"><h1>Link Expired</h1><p>This short link has expired.</p></div></body></html>`;
}
