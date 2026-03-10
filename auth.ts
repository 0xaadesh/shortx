import { nanoid } from "nanoid";

const sessions = new Map<string, number>(); // token -> expiry timestamp

const SESSION_DURATION = 24 * 60 * 60 * 1000; // 24 hours

export function login(username: string, password: string): string | null {
  const adminUser = process.env.ADMIN_USERNAME;
  const adminPass = process.env.ADMIN_PASSWORD;

  if (!adminUser || !adminPass) return null;

  if (username === adminUser && password === adminPass) {
    const token = nanoid(48);
    sessions.set(token, Date.now() + SESSION_DURATION);
    return token;
  }

  return null;
}

export function validateSession(token: string | undefined): boolean {
  if (!token) return false;

  const expiry = sessions.get(token);
  if (!expiry) return false;

  if (Date.now() > expiry) {
    sessions.delete(token);
    return false;
  }

  return true;
}

export function logout(token: string): void {
  sessions.delete(token);
}

export function getSessionToken(request: Request): string | undefined {
  const cookie = request.headers.get("cookie");
  if (!cookie) return undefined;

  const match = cookie.match(/admin_session=([^;]+)/);
  return match?.[1];
}
