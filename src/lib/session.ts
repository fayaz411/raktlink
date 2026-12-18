export const SESSION_COOKIE_NAME = "raktlink_session";

export type SessionCookiePayload = {
  token: string;
  role: "donor" | "hospital" | "blood_bank" | "admin";
  exp: number;
};

function getSigningSecret(): string {
  return (
    process.env.RAKTLINK_SESSION_SECRET ||
    "raktlink-local-dev-session-signing-key-2026"
  );
}

function toBase64Url(bytes: Uint8Array): string {
  let str = "";
  for (let i = 0; i < bytes.length; i++) {
    str += String.fromCharCode(bytes[i]);
  }
  return btoa(str).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(b64url: string): Uint8Array {
  const b64 = b64url.replace(/-/g, "+").replace(/_/g, "/");
  const pad = b64.length % 4 ? "=".repeat(4 - (b64.length % 4)) : "";
  const bin = atob(b64 + pad);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

async function hmacSign(data: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(getSigningSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(data));
  return toBase64Url(new Uint8Array(sig));
}

export async function createSignedSessionCookie(
  payload: SessionCookiePayload
): Promise<string> {
  const enc = new TextEncoder();
  const encodedPayload = toBase64Url(enc.encode(JSON.stringify(payload)));
  const signature = await hmacSign(encodedPayload);
  return `${encodedPayload}.${signature}`;
}

export async function verifySignedSessionCookie(
  cookieValue?: string | null
): Promise<SessionCookiePayload | null> {
  if (!cookieValue) return null;
  const parts = cookieValue.split(".");
  if (parts.length !== 2) return null;
  const [encodedPayload, signature] = parts;
  const expectedSig = await hmacSign(encodedPayload);
  if (signature.length !== expectedSig.length) return null;
  let diff = 0;
  for (let i = 0; i < signature.length; i++) {
    diff |= signature.charCodeAt(i) ^ expectedSig.charCodeAt(i);
  }
  if (diff !== 0) return null;

  try {
    const dec = new TextDecoder();
    const json = dec.decode(fromBase64Url(encodedPayload));
    const parsed = JSON.parse(json) as SessionCookiePayload;
    if (!parsed.token || !parsed.role || parsed.exp < Date.now()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}
