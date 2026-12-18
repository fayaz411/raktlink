import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import {
  bloodGroupValidator,
  roleValidator,
} from "./schema";
import {
  enforceRateLimit,
  generateRandomHex,
  getSessionUser,
  hashPassword,
  hashToken,
  recordAuditLog,
  requireUser,
  roundApproxCoord,
  sendDedupedNotification,
  verifyPassword,
} from "./lib/utils";

const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

export const generateDocumentUploadUrl = mutation({
  args: {
    purpose: v.union(
      v.literal("verification_document"),
      v.literal("camp_banner")
    ),
    identifier: v.string(),
  },
  handler: async (ctx, args) => {
    await enforceRateLimit(ctx, `upload:${args.identifier}`, 15, 1000 * 60 * 5);
    return await ctx.storage.generateUploadUrl();
  },
});

export const registerDonor = mutation({
  args: {
    fullName: v.string(),
    phone: v.string(),
    email: v.string(),
    dateOfBirth: v.string(),
    bloodGroup: bloodGroupValidator,
    city: v.string(),
    address: v.string(),
    latitude: v.optional(v.number()),
    longitude: v.optional(v.number()),
    lastDonationDate: v.optional(v.string()),
    willingToDonate: v.boolean(),
    password: v.string(),
    consentDonationRequests: v.boolean(),
    consentContactSharing: v.boolean(),
    consentLocationAccess: v.boolean(),
    medicalDisclaimerAccepted: v.boolean(),
  },
  handler: async (ctx, args) => {
    const email = args.email.trim().toLowerCase();
    const phone = args.phone.trim();

    await enforceRateLimit(ctx, `reg:${email}`, 5, 1000 * 60 * 10);

    if (args.fullName.trim().length < 2) {
      throw new Error("Full name must be at least 2 characters.");
    }
    if (args.password.length < 8) {
      throw new Error("Password must be at least 8 characters long.");
    }
    if (!args.medicalDisclaimerAccepted) {
      throw new Error(
        "Please acknowledge that final medical eligibility is determined by authorized medical professionals."
      );
    }
    if (args.willingToDonate && !args.consentDonationRequests) {
      throw new Error(
        "Explicit consent is required before receiving donation requests."
      );
    }

    const existingEmail = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", email))
      .first();
    if (existingEmail) {
      throw new Error("An account with this email already exists.");
    }

    const existingPhone = await ctx.db
      .query("users")
      .withIndex("by_phone", (q) => q.eq("phone", phone))
      .first();
    if (existingPhone) {
      throw new Error("An account with this phone number already exists.");
    }

    const now = Date.now();
    const salt = generateRandomHex(16);
    const passwordHash = await hashPassword(args.password, salt);

    const lat = args.consentLocationAccess ? args.latitude : undefined;
    const lon = args.consentLocationAccess ? args.longitude : undefined;

    const userId = await ctx.db.insert("users", {
      name: args.fullName.trim(),
      email,
      phone,
      passwordHash,
      passwordSalt: salt,
      role: "donor",
      city: args.city.trim(),
      address: args.address.trim(),
      latitude: lat,
      longitude: lon,
      verifiedEmail: true,
      verifiedPhone: true,
      accountStatus: "active",
      createdAt: now,
      updatedAt: now,
    });

    await ctx.db.insert("donorProfiles", {
      userId,
      dateOfBirth: args.dateOfBirth,
      bloodGroup: args.bloodGroup,
      lastDonationDate: args.lastDonationDate?.trim() || undefined,
      willingToDonate: args.willingToDonate,
      isAvailable: args.willingToDonate && args.consentDonationRequests,
      city: args.city.trim(),
      latitude: lat,
      longitude: lon,
      approxLatitude: roundApproxCoord(lat),
      approxLongitude: roundApproxCoord(lon),
      totalCompletedDonations: 0,
      medicalDisclaimerAccepted: args.medicalDisclaimerAccepted,
      updatedAt: now,
    });

    const consents: Array<{
      type:
        | "donation_requests"
        | "contact_sharing"
        | "location_access"
        | "medical_screening_ack";
      granted: boolean;
    }> = [
      { type: "donation_requests", granted: args.consentDonationRequests },
      { type: "contact_sharing", granted: args.consentContactSharing },
      { type: "location_access", granted: args.consentLocationAccess },
      { type: "medical_screening_ack", granted: args.medicalDisclaimerAccepted },
    ];

    for (const c of consents) {
      await ctx.db.insert("consentRecords", {
        userId,
        consentType: c.type,
        granted: c.granted,
        grantedAt: now,
      });
    }

    const sessionToken = generateRandomHex(32);
    const tokenHash = await hashToken(sessionToken);
    await ctx.db.insert("sessions", {
      userId,
      tokenHash,
      role: "donor",
      expiresAt: now + SESSION_TTL_MS,
      createdAt: now,
    });

    await recordAuditLog(ctx, {
      actorUserId: userId,
      actorRole: "donor",
      action: "register_donor",
      targetType: "users",
      targetId: userId,
      summary: `Donor account registered for ${args.fullName.trim()} (${args.bloodGroup})`,
    });

    return {
      sessionToken,
      role: "donor" as const,
      userId,
      name: args.fullName.trim(),
    };
  },
});

export const registerHospital = mutation({
  args: {
    hospitalName: v.string(),
    licenseNumber: v.string(),
    representativeName: v.string(),
    officialEmail: v.string(),
    phone: v.string(),
    address: v.string(),
    city: v.string(),
    latitude: v.number(),
    longitude: v.number(),
    password: v.string(),
    documents: v.optional(
      v.array(
        v.object({
          documentType: v.string(),
          fileName: v.string(),
          storageId: v.id("_storage"),
        })
      )
    ),
  },
  handler: async (ctx, args) => {
    const email = args.officialEmail.trim().toLowerCase();
    const phone = args.phone.trim();

    await enforceRateLimit(ctx, `reg_hosp:${email}`, 5, 1000 * 60 * 10);

    if (args.password.length < 8) {
      throw new Error("Password must be at least 8 characters long.");
    }

    const existing = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", email))
      .first();
    if (existing) {
      throw new Error("An account with this email already exists.");
    }

    const now = Date.now();
    const salt = generateRandomHex(16);
    const passwordHash = await hashPassword(args.password, salt);

    const userId = await ctx.db.insert("users", {
      name: args.representativeName.trim(),
      email,
      phone,
      passwordHash,
      passwordSalt: salt,
      role: "hospital",
      city: args.city.trim(),
      address: args.address.trim(),
      latitude: args.latitude,
      longitude: args.longitude,
      verifiedEmail: true,
      verifiedPhone: true,
      accountStatus: "active",
      createdAt: now,
      updatedAt: now,
    });

    const hospitalId = await ctx.db.insert("hospitals", {
      userId,
      hospitalName: args.hospitalName.trim(),
      licenseNumber: args.licenseNumber.trim(),
      representativeName: args.representativeName.trim(),
      officialEmail: email,
      phone,
      address: args.address.trim(),
      city: args.city.trim(),
      latitude: args.latitude,
      longitude: args.longitude,
      verificationStatus: "pending",
      createdAt: now,
      updatedAt: now,
    });

    if (args.documents && args.documents.length > 0) {
      for (const doc of args.documents) {
        await ctx.db.insert("verificationDocuments", {
          ownerUserId: userId,
          entityType: "hospital",
          hospitalId,
          documentType: doc.documentType,
          fileName: doc.fileName,
          storageId: doc.storageId,
          status: "pending",
          uploadedAt: now,
        });
      }
    }

    // Notify admins of new verification request
    const admins = await ctx.db
      .query("users")
      .withIndex("by_role", (q) => q.eq("role", "admin"))
      .collect();
    for (const admin of admins) {
      await sendDedupedNotification(ctx, {
        recipientUserId: admin._id,
        type: "verification_update",
        title: "New Hospital Verification Pending",
        message: `${args.hospitalName.trim()} (${args.city.trim()}) submitted registration for review.`,
        dedupeKey: `verify_hosp_${hospitalId}`,
      });
    }

    const sessionToken = generateRandomHex(32);
    const tokenHash = await hashToken(sessionToken);
    await ctx.db.insert("sessions", {
      userId,
      tokenHash,
      role: "hospital",
      expiresAt: now + SESSION_TTL_MS,
      createdAt: now,
    });

    await recordAuditLog(ctx, {
      actorUserId: userId,
      actorRole: "hospital",
      action: "register_hospital",
      targetType: "hospitals",
      targetId: hospitalId,
      summary: `Hospital registered: ${args.hospitalName.trim()} (Pending verification)`,
    });

    return {
      sessionToken,
      role: "hospital" as const,
      userId,
      hospitalId,
    };
  },
});

export const registerBloodBank = mutation({
  args: {
    bloodBankName: v.string(),
    licenseNumber: v.string(),
    representativeName: v.string(),
    officialEmail: v.string(),
    phone: v.string(),
    address: v.string(),
    city: v.string(),
    latitude: v.number(),
    longitude: v.number(),
    operatingHours: v.string(),
    password: v.string(),
    documents: v.optional(
      v.array(
        v.object({
          documentType: v.string(),
          fileName: v.string(),
          storageId: v.id("_storage"),
        })
      )
    ),
  },
  handler: async (ctx, args) => {
    const email = args.officialEmail.trim().toLowerCase();
    const phone = args.phone.trim();

    await enforceRateLimit(ctx, `reg_bank:${email}`, 5, 1000 * 60 * 10);

    if (args.password.length < 8) {
      throw new Error("Password must be at least 8 characters long.");
    }

    const existing = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", email))
      .first();
    if (existing) {
      throw new Error("An account with this email already exists.");
    }

    const now = Date.now();
    const salt = generateRandomHex(16);
    const passwordHash = await hashPassword(args.password, salt);

    const userId = await ctx.db.insert("users", {
      name: args.representativeName.trim(),
      email,
      phone,
      passwordHash,
      passwordSalt: salt,
      role: "blood_bank",
      city: args.city.trim(),
      address: args.address.trim(),
      latitude: args.latitude,
      longitude: args.longitude,
      verifiedEmail: true,
      verifiedPhone: true,
      accountStatus: "active",
      createdAt: now,
      updatedAt: now,
    });

    const bloodBankId = await ctx.db.insert("bloodBanks", {
      userId,
      bloodBankName: args.bloodBankName.trim(),
      licenseNumber: args.licenseNumber.trim(),
      representativeName: args.representativeName.trim(),
      officialEmail: email,
      phone,
      address: args.address.trim(),
      city: args.city.trim(),
      latitude: args.latitude,
      longitude: args.longitude,
      operatingHours: args.operatingHours.trim(),
      verificationStatus: "pending",
      createdAt: now,
      updatedAt: now,
    });

    if (args.documents && args.documents.length > 0) {
      for (const doc of args.documents) {
        await ctx.db.insert("verificationDocuments", {
          ownerUserId: userId,
          entityType: "blood_bank",
          bloodBankId,
          documentType: doc.documentType,
          fileName: doc.fileName,
          storageId: doc.storageId,
          status: "pending",
          uploadedAt: now,
        });
      }
    }

    const admins = await ctx.db
      .query("users")
      .withIndex("by_role", (q) => q.eq("role", "admin"))
      .collect();
    for (const admin of admins) {
      await sendDedupedNotification(ctx, {
        recipientUserId: admin._id,
        type: "verification_update",
        title: "New Blood Bank Verification Pending",
        message: `${args.bloodBankName.trim()} (${args.city.trim()}) submitted registration for review.`,
        dedupeKey: `verify_bank_${bloodBankId}`,
      });
    }

    const sessionToken = generateRandomHex(32);
    const tokenHash = await hashToken(sessionToken);
    await ctx.db.insert("sessions", {
      userId,
      tokenHash,
      role: "blood_bank",
      expiresAt: now + SESSION_TTL_MS,
      createdAt: now,
    });

    await recordAuditLog(ctx, {
      actorUserId: userId,
      actorRole: "blood_bank",
      action: "register_blood_bank",
      targetType: "bloodBanks",
      targetId: bloodBankId,
      summary: `Blood bank registered: ${args.bloodBankName.trim()} (Pending verification)`,
    });

    return {
      sessionToken,
      role: "blood_bank" as const,
      userId,
      bloodBankId,
    };
  },
});

export const login = mutation({
  args: {
    email: v.string(),
    password: v.string(),
    expectedRole: v.optional(roleValidator),
  },
  handler: async (ctx, args) => {
    const email = args.email.trim().toLowerCase();
    await enforceRateLimit(ctx, `login:${email}`, 10, 1000 * 60 * 5);

    const user = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", email))
      .first();

    if (!user) {
      throw new Error("Invalid email or password.");
    }
    if (user.accountStatus === "suspended") {
      throw new Error(
        "This account has been suspended. Please contact RaktLink support."
      );
    }

    const valid = await verifyPassword(
      args.password,
      user.passwordSalt,
      user.passwordHash
    );
    if (!valid) {
      throw new Error("Invalid email or password.");
    }

    if (args.expectedRole && user.role !== args.expectedRole) {
      throw new Error(
        `This account is registered under the ${user.role.replace("_", " ")} portal.`
      );
    }

    const now = Date.now();
    const sessionToken = generateRandomHex(32);
    const tokenHash = await hashToken(sessionToken);

    await ctx.db.insert("sessions", {
      userId: user._id,
      tokenHash,
      role: user.role,
      expiresAt: now + SESSION_TTL_MS,
      createdAt: now,
    });

    await recordAuditLog(ctx, {
      actorUserId: user._id,
      actorRole: user.role,
      action: "login",
      targetType: "users",
      targetId: user._id,
      summary: `User signed in (${user.role})`,
    });

    return {
      sessionToken,
      role: user.role,
      userId: user._id,
      name: user.name,
    };
  },
});

export const logout = mutation({
  args: {
    sessionToken: v.string(),
  },
  handler: async (ctx, args) => {
    const tokenHash = await hashToken(args.sessionToken);
    const session = await ctx.db
      .query("sessions")
      .withIndex("by_tokenHash", (q) => q.eq("tokenHash", tokenHash))
      .first();
    if (session) {
      await ctx.db.delete(session._id);
    }
    return { success: true };
  },
});

export const getCurrentSession = query({
  args: {
    sessionToken: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await getSessionUser(ctx, args.sessionToken);
    if (!user) return null;

    const donorProfile =
      user.role === "donor"
        ? await ctx.db
            .query("donorProfiles")
            .withIndex("by_userId", (q) => q.eq("userId", user._id))
            .first()
        : null;

    const hospital =
      user.role === "hospital"
        ? await ctx.db
            .query("hospitals")
            .withIndex("by_userId", (q) => q.eq("userId", user._id))
            .first()
        : null;

    const bloodBank =
      user.role === "blood_bank"
        ? await ctx.db
            .query("bloodBanks")
            .withIndex("by_userId", (q) => q.eq("userId", user._id))
            .first()
        : null;

    const consents = await ctx.db
      .query("consentRecords")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .collect();

    const unreadNotifications = await ctx.db
      .query("notifications")
      .withIndex("by_recipient_read", (q) =>
        q.eq("recipientUserId", user._id).eq("isRead", false)
      )
      .collect();

    return {
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        city: user.city,
        address: user.address,
        latitude: user.latitude,
        longitude: user.longitude,
        verifiedEmail: user.verifiedEmail,
        verifiedPhone: user.verifiedPhone,
        accountStatus: user.accountStatus,
        isDemo: user.isDemo ?? false,
      },
      donorProfile,
      hospital,
      bloodBank,
      consents,
      unreadCount: unreadNotifications.length,
    };
  },
});

export const uploadAdditionalVerificationDocument = mutation({
  args: {
    sessionToken: v.string(),
    documentType: v.string(),
    fileName: v.string(),
    storageId: v.id("_storage"),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx, args.sessionToken, [
      "hospital",
      "blood_bank",
    ]);
    const now = Date.now();

    if (user.role === "hospital") {
      const hospital = await ctx.db
        .query("hospitals")
        .withIndex("by_userId", (q) => q.eq("userId", user._id))
        .first();
      if (!hospital) throw new Error("Hospital profile not found.");

      const docId = await ctx.db.insert("verificationDocuments", {
        ownerUserId: user._id,
        entityType: "hospital",
        hospitalId: hospital._id,
        documentType: args.documentType,
        fileName: args.fileName,
        storageId: args.storageId,
        status: "pending",
        uploadedAt: now,
      });
      return docId;
    }

    const bloodBank = await ctx.db
      .query("bloodBanks")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .first();
    if (!bloodBank) throw new Error("Blood bank profile not found.");

    return await ctx.db.insert("verificationDocuments", {
      ownerUserId: user._id,
      entityType: "blood_bank",
      bloodBankId: bloodBank._id,
      documentType: args.documentType,
      fileName: args.fileName,
      storageId: args.storageId,
      status: "pending",
      uploadedAt: now,
    });
  },
});
