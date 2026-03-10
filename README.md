# shortx

A minimal, fast, private URL shortener built with [Bun](https://bun.sh) and SQLite.

Single-binary server that handles redirects, admin dashboard, and link management — all in one process.

## Features

- **Instant redirects** — SQLite lookups with WAL mode
- **Admin dashboard** — create, edit, revoke, delete links
- **Click tracking** — automatic click count per link
- **Link expiration** — optional expiry dates
- **Custom short codes** — or auto-generated via nanoid
- **Mobile responsive** — dashboard collapses to card layout on small screens
- **Session auth** — cookie-based admin login
- **Zero dependencies** — just Bun + SQLite (built-in) + nanoid

## Setup

```bash
bun install
```

Create a `.env` file:

```env
ADMIN_USERNAME=admin
ADMIN_PASSWORD=your-secure-password
PORT=3000
BASE_URL=http://localhost:3000
SESSION_SECRET=random-secret-string
```

## Run

```bash
bun run index.ts
```

The server starts at `http://localhost:3000` (or your configured port).

## Usage

- Visit `/admin` to log in
- Create short links from the dashboard
- Share `BASE_URL/<code>` — visitors get redirected automatically

## API

All admin API routes require an authenticated session cookie.

| Method | Route | Description |
|--------|-------|-------------|
| POST | `/api/admin/login` | Login with credentials |
| POST | `/api/admin/logout` | End session |
| GET | `/api/admin/links` | List all links |
| POST | `/api/admin/create` | Create a short link |
| POST | `/api/admin/update` | Edit a link |
| POST | `/api/admin/revoke` | Deactivate a link |
| POST | `/api/admin/delete` | Delete a link |

## Project Structure

```
shortx/
├── index.ts          # server entry
├── db.ts             # sqlite setup + schema
├── auth.ts           # session auth
├── routes/
│   ├── redirect.ts   # short url redirect logic
│   └── api.ts        # admin API endpoints
├── public/
│   ├── login.html
│   ├── dashboard.html
│   ├── css/styles.css
│   └── js/
│       ├── login.js
│       └── dashboard.js
├── .env
└── urls.db           # auto-created on first run
```

## Deployment

Run with pm2 or systemd for production:

```bash
pm2 start "bun run index.ts" --name shortx
```

## License

MIT
