import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";

export type BloodGroup =
  | "A+"
  | "A-"
  | "B+"
  | "B-"
  | "AB+"
  | "AB-"
  | "O+"
  | "O-";

export type BloodComponent =
  | "Whole Blood"
  | "Packed Red Blood Cells"
  | "Plasma"
  | "Platelets";

export type UserRole = "donor" | "hospital" | "blood_bank" | "admin";

export const ALL_BLOOD_GROUPS: BloodGroup[] = [
  "A+",
  "A-",
  "B+",
  "B-",
  "AB+",
  "AB-",
  "O+",
  "O-",
];

export const ALL_COMPONENTS: BloodComponent[] = [
  "Whole Blood",
  "Packed Red Blood Cells",
  "Plasma",
  "Platelets",
];

/**
 * Computes the great-circle distance in kilometers between two coordinates using the Haversine formula.
 */
export function haversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

export function computeInventoryStatus(
  availableUnits: number,
  lowStockThreshold: number
): "available" | "low_stock" | "out_of_stock" {
  if (availableUnits <= 0) return "out_of_stock";
  if (availableUnits <= lowStockThreshold) return "low_stock";
  return "available";
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function hexToBytes(hex: string): Uint8Array {
  const arr = new Uint8Array(hex.length / 2);
  for (let i = 0; i < arr.length; i++) {
    arr[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return arr;
}

export function generateRandomHex(byteLength = 16): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return bytesToHex(bytes);
}

export async function hashPassword(
  password: string,
  saltHex: string
): Promise<string> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    enc.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const saltBytes = hexToBytes(saltHex);
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: saltBytes.buffer as ArrayBuffer,
      iterations: 100000,
      hash: "SHA-256",
    },
    keyMaterial,
    256
  );
  return bytesToHex(new Uint8Array(bits));
}

export async function verifyPassword(
  password: string,
  saltHex: string,
  expectedHashHex: string
): Promise<boolean> {
  const computed = await hashPassword(password, saltHex);
  if (computed.length !== expectedHashHex.length) return false;
  let diff = 0;
  for (let i = 0; i < computed.length; i++) {
    diff |= computed.charCodeAt(i) ^ expectedHashHex.charCodeAt(i);
  }
  return diff === 0;
}

export async function hashToken(token: string): Promise<string> {
  const enc = new TextEncoder();
  const digest = await crypto.subtle.digest("SHA-256", enc.encode(token));
  return bytesToHex(new Uint8Array(digest));
}

export async function getSessionUser(
  ctx: QueryCtx | MutationCtx,
  sessionToken?: string | null
): Promise<Doc<"users"> | null> {
  if (!sessionToken) return null;
  const tokenHash = await hashToken(sessionToken);
  const session = await ctx.db
    .query("sessions")
    .withIndex("by_tokenHash", (q) => q.eq("tokenHash", tokenHash))
    .first();

  if (!session || session.expiresAt < Date.now()) {
    return null;
  }

  const user = await ctx.db.get(session.userId);
  if (!user || user.accountStatus === "suspended") {
    return null;
  }
  return user;
}

export async function requireUser(
  ctx: QueryCtx | MutationCtx,
  sessionToken?: string | null,
  allowedRoles?: UserRole[]
): Promise<Doc<"users">> {
  const user = await getSessionUser(ctx, sessionToken);
  if (!user) {
    throw new Error("Unauthorized: Valid session required.");
  }
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    throw new Error("Forbidden: You do not have permission for this action.");
  }
  return user;
}

export async function recordAuditLog(
  ctx: MutationCtx,
  params: {
    actorUserId?: Id<"users">;
    actorRole?: string;
    action: string;
    targetType: string;
    targetId?: string;
    summary: string;
    metadata?: Record<string, unknown>;
  }
) {
  await ctx.db.insert("auditLogs", {
    actorUserId: params.actorUserId,
    actorRole: params.actorRole,
    action: params.action,
    targetType: params.targetType,
    targetId: params.targetId,
    summary: params.summary,
    metadata: params.metadata ? JSON.stringify(params.metadata) : undefined,
    createdAt: Date.now(),
  });
}

export async function enforceRateLimit(
  ctx: MutationCtx,
  key: string,
  maxCount: number,
  windowMs: number
) {
  const now = Date.now();
  const existing = await ctx.db
    .query("rateLimits")
    .withIndex("by_key", (q) => q.eq("key", key))
    .first();

  if (!existing || now - existing.windowStart > windowMs) {
    if (existing) {
      await ctx.db.patch(existing._id, { count: 1, windowStart: now });
    } else {
      await ctx.db.insert("rateLimits", { key, count: 1, windowStart: now });
    }
    return;
  }

  if (existing.count >= maxCount) {
    throw new Error("Too many requests. Please wait a moment and try again.");
  }

  await ctx.db.patch(existing._id, { count: existing.count + 1 });
}

export async function sendDedupedNotification(
  ctx: MutationCtx,
  params: {
    recipientUserId: Id<"users">;
    type: Doc<"notifications">["type"];
    title: string;
    message: string;
    dedupeKey: string;
    relatedRequestId?: Id<"bloodRequests">;
    relatedBloodBankId?: Id<"bloodBanks">;
    relatedCampId?: Id<"donationCamps">;
    urgency?: "Normal" | "Urgent" | "Critical";
  }
) {
  const existing = await ctx.db
    .query("notifications")
    .withIndex("by_recipient_dedupe", (q) =>
      q
        .eq("recipientUserId", params.recipientUserId)
        .eq("dedupeKey", params.dedupeKey)
    )
    .first();

  if (existing) return existing._id;

  return await ctx.db.insert("notifications", {
    recipientUserId: params.recipientUserId,
    type: params.type,
    title: params.title,
    message: params.message,
    relatedRequestId: params.relatedRequestId,
    relatedBloodBankId: params.relatedBloodBankId,
    relatedCampId: params.relatedCampId,
    urgency: params.urgency,
    dedupeKey: params.dedupeKey,
    isRead: false,
    createdAt: Date.now(),
  });
}

export function roundApproxCoord(coord: number | undefined): number | undefined {
  if (typeof coord !== "number" || Number.isNaN(coord)) return undefined;
  return Math.round(coord * 100) / 100;
}
