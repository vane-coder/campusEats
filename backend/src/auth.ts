// Vendor login: password hashing and signed session tokens, using only node:crypto.
//
// A token is "<payload>.<signature>", where the payload holds the vendor id and
// an expiry time. The server signs it, so a vendor can't edit it to become
// another vendor, and nothing needs storing per session.

import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const SESSION_HOURS = 12;

function loadSecret(): string {
  const configured = (process.env.AUTH_SECRET ?? "").trim();
  if (configured) return configured;
  if (process.env.NODE_ENV === "production") {
    throw new Error("AUTH_SECRET must be set in production");
  }
  // Fine for development: vendors just have to log in again after a restart.
  return randomBytes(32).toString("hex");
}

const secret = loadSecret();

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const expected = Buffer.from(hash, "hex");
  const actual = scryptSync(password, salt, 64);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

/**
 * Password given to vendors that have no account yet in the mock and SQLite
 * stores. Off in production unless DEMO_VENDOR_PASSWORD is set.
 */
export function demoPassword(): string | undefined {
  const configured = (process.env.DEMO_VENDOR_PASSWORD ?? "").trim();
  if (configured) return configured;
  return process.env.NODE_ENV === "production" ? undefined : "campuseats-demo";
}

function sign(payload: string): Buffer {
  return createHmac("sha256", secret).update(payload).digest();
}

export function createToken(vendorId: string): string {
  const expiresAt = Date.now() + SESSION_HOURS * 60 * 60 * 1000;
  const payload = Buffer.from(JSON.stringify({ vendorId, expiresAt })).toString("base64url");
  return `${payload}.${sign(payload).toString("base64url")}`;
}

/** The vendor id inside a valid, unexpired token; otherwise undefined. */
export function readToken(token: string): string | undefined {
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return undefined;
  const given = Buffer.from(signature, "base64url");
  const expected = sign(payload);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return undefined;
  const { vendorId, expiresAt } = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  return expiresAt > Date.now() ? vendorId : undefined;
}
