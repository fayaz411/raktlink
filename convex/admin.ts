import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import {
  recordAuditLog,
  requireUser,
  sendDedupedNotification,
} from "./lib/utils";

export const getAdminDashboard = query({
  args: {
    sessionToken: v.string(),
  },
  handler: async (ctx, args) => {
    await requireUser(ctx, args.sessionToken, ["admin"]);

    const [
      users,
      hospitals,
      bloodBanks,
      requests,
      camps,
      docs,
      auditLogs,
      donations,
    ] = await Promise.all([
      ctx.db.query("users").collect(),
      ctx.db.query("hospitals").collect(),
      ctx.db.query("bloodBanks").collect(),
      ctx.db.query("bloodRequests").collect(),
      ctx.db.query("donationCamps").collect(),
      ctx.db.query("verificationDocuments").collect(),
      ctx.db.query("auditLogs").collect(),
      ctx.db.query("donations").collect(),
    ]);

    const docsWithUrls = await Promise.all(
      docs.map(async (d) => ({
        ...d,
        url: await ctx.storage.getUrl(d.storageId),
      }))
    );

    const sanitizedUsers = users
      .map((u) => ({
        _id: u._id,
        name: u.name,
        email: u.email,
        phone: u.phone,
        role: u.role,
        city: u.city,
        accountStatus: u.accountStatus,
        verifiedEmail: u.verifiedEmail,
        isDemo: u.isDemo ?? false,
        createdAt: u.createdAt,
      }))
      .sort((a, b) => b.createdAt - a.createdAt);

    return {
      hospitals: hospitals
        .map((h) => ({
          ...h,
          documents: docsWithUrls.filter((d) => d.hospitalId === h._id),
        }))
        .sort((a, b) => b.createdAt - a.createdAt),
      bloodBanks: bloodBanks
        .map((b) => ({
          ...b,
          documents: docsWithUrls.filter((d) => d.bloodBankId === b._id),
        }))
        .sort((a, b) => b.createdAt - a.createdAt),
      users: sanitizedUsers,
      requests: requests.sort((a, b) => b.createdAt - a.createdAt),
      camps: camps.sort((a, b) => b.createdAt - a.createdAt),
      documents: docsWithUrls.sort((a, b) => b.uploadedAt - a.uploadedAt),
      auditLogs: auditLogs.sort((a, b) => b.createdAt - a.createdAt).slice(0, 100),
      stats: {
        totalUsers: users.length,
        pendingHospitals: hospitals.filter(
          (h) => h.verificationStatus === "pending"
        ).length,
        pendingBloodBanks: bloodBanks.filter(
          (b) => b.verificationStatus === "pending"
        ).length,
        flaggedRequests: requests.filter((r) => r.isFlagged).length,
        verifiedDonations: donations.filter((d) => d.status === "verified")
          .length,
      },
    };
  },
});

export const reviewHospitalVerification = mutation({
  args: {
    sessionToken: v.string(),
    hospitalId: v.id("hospitals"),
    decision: v.union(v.literal("verified"), v.literal("rejected")),
    reason: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const admin = await requireUser(ctx, args.sessionToken, ["admin"]);
    const hospital = await ctx.db.get(args.hospitalId);
    if (!hospital) throw new Error("Hospital not found.");

    const now = Date.now();
    await ctx.db.patch(hospital._id, {
      verificationStatus: args.decision,
      rejectionReason:
        args.decision === "rejected" ? args.reason?.trim() : undefined,
      verifiedBy: admin._id,
      verifiedAt: now,
      updatedAt: now,
    });

    const docs = await ctx.db
      .query("verificationDocuments")
      .withIndex("by_hospitalId", (q) => q.eq("hospitalId", hospital._id))
      .collect();
    for (const d of docs) {
      await ctx.db.patch(d._id, {
        status: args.decision === "verified" ? "approved" : "rejected",
        reviewedBy: admin._id,
        reviewNotes: args.reason?.trim(),
      });
    }

    await sendDedupedNotification(ctx, {
      recipientUserId: hospital.userId,
      type: "verification_update",
      title: `Hospital Account ${args.decision === "verified" ? "Verified" : "Rejected"}`,
      message:
        args.decision === "verified"
          ? `${hospital.hospitalName} is now verified and authorized to broadcast emergency blood requests.`
          : `${hospital.hospitalName} verification was rejected${args.reason ? `: ${args.reason}` : "."}`,
      dedupeKey: `hosp_verify_${hospital._id}_${args.decision}_${now}`,
    });

    await recordAuditLog(ctx, {
      actorUserId: admin._id,
      actorRole: "admin",
      action: `hospital_verification_${args.decision}`,
      targetType: "hospitals",
      targetId: hospital._id,
      summary: `${args.decision} hospital ${hospital.hospitalName}`,
    });

    return { success: true };
  },
});

export const reviewBloodBankVerification = mutation({
  args: {
    sessionToken: v.string(),
    bloodBankId: v.id("bloodBanks"),
    decision: v.union(v.literal("verified"), v.literal("rejected")),
    reason: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const admin = await requireUser(ctx, args.sessionToken, ["admin"]);
    const bank = await ctx.db.get(args.bloodBankId);
    if (!bank) throw new Error("Blood bank not found.");

    const now = Date.now();
    await ctx.db.patch(bank._id, {
      verificationStatus: args.decision,
      rejectionReason:
        args.decision === "rejected" ? args.reason?.trim() : undefined,
      verifiedBy: admin._id,
      verifiedAt: now,
      updatedAt: now,
    });

    const docs = await ctx.db
      .query("verificationDocuments")
      .withIndex("by_bloodBankId", (q) => q.eq("bloodBankId", bank._id))
      .collect();
    for (const d of docs) {
      await ctx.db.patch(d._id, {
        status: args.decision === "verified" ? "approved" : "rejected",
        reviewedBy: admin._id,
        reviewNotes: args.reason?.trim(),
      });
    }

    await sendDedupedNotification(ctx, {
      recipientUserId: bank.userId,
      type: "verification_update",
      title: `Blood Bank Account ${args.decision === "verified" ? "Verified" : "Rejected"}`,
      message:
        args.decision === "verified"
          ? `${bank.bloodBankName} is now verified to publish official blood inventory and camps.`
          : `${bank.bloodBankName} verification was rejected${args.reason ? `: ${args.reason}` : "."}`,
      dedupeKey: `bank_verify_${bank._id}_${args.decision}_${now}`,
    });

    await recordAuditLog(ctx, {
      actorUserId: admin._id,
      actorRole: "admin",
      action: `blood_bank_verification_${args.decision}`,
      targetType: "bloodBanks",
      targetId: bank._id,
      summary: `${args.decision} blood bank ${bank.bloodBankName}`,
    });

    return { success: true };
  },
});

export const toggleAccountStatus = mutation({
  args: {
    sessionToken: v.string(),
    targetUserId: v.id("users"),
    status: v.union(v.literal("active"), v.literal("suspended")),
  },
  handler: async (ctx, args) => {
    const admin = await requireUser(ctx, args.sessionToken, ["admin"]);
    const target = await ctx.db.get(args.targetUserId);
    if (!target) throw new Error("User not found.");
    if (target._id === admin._id) {
      throw new Error("You cannot suspend your own admin account.");
    }

    await ctx.db.patch(target._id, {
      accountStatus: args.status,
      updatedAt: Date.now(),
    });

    if (args.status === "suspended") {
      const sessions = await ctx.db
        .query("sessions")
        .withIndex("by_userId", (q) => q.eq("userId", target._id))
        .collect();
      for (const s of sessions) {
        await ctx.db.delete(s._id);
      }
    }

    await recordAuditLog(ctx, {
      actorUserId: admin._id,
      actorRole: "admin",
      action: `account_${args.status}`,
      targetType: "users",
      targetId: target._id,
      summary: `Set account status of ${target.email} to ${args.status}`,
    });

    return { success: true };
  },
});

export const moderateBloodRequest = mutation({
  args: {
    sessionToken: v.string(),
    requestId: v.id("bloodRequests"),
    action: v.union(
      v.literal("flag"),
      v.literal("clear_flag"),
      v.literal("cancel")
    ),
    reason: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const admin = await requireUser(ctx, args.sessionToken, ["admin"]);
    const request = await ctx.db.get(args.requestId);
    if (!request) throw new Error("Blood request not found.");

    const now = Date.now();
    if (args.action === "flag") {
      await ctx.db.patch(request._id, {
        isFlagged: true,
        flagReason: args.reason?.trim() || "Flagged by administrator for review",
        updatedAt: now,
      });
    } else if (args.action === "clear_flag") {
      await ctx.db.patch(request._id, {
        isFlagged: false,
        flagReason: undefined,
        updatedAt: now,
      });
    } else if (args.action === "cancel") {
      await ctx.db.patch(request._id, {
        status: "Cancelled",
        isFlagged: true,
        flagReason: args.reason?.trim() || "Removed by administrator",
        updatedAt: now,
      });
    }

    await recordAuditLog(ctx, {
      actorUserId: admin._id,
      actorRole: "admin",
      action: `moderate_request_${args.action}`,
      targetType: "bloodRequests",
      targetId: request._id,
      summary: `Moderated request ${request._id}: ${args.action}`,
    });

    return { success: true };
  },
});

export const removeFraudulentCamp = mutation({
  args: {
    sessionToken: v.string(),
    campId: v.id("donationCamps"),
  },
  handler: async (ctx, args) => {
    const admin = await requireUser(ctx, args.sessionToken, ["admin"]);
    const camp = await ctx.db.get(args.campId);
    if (!camp) throw new Error("Camp not found.");

    await ctx.db.patch(camp._id, {
      status: "cancelled",
      updatedAt: Date.now(),
    });

    await recordAuditLog(ctx, {
      actorUserId: admin._id,
      actorRole: "admin",
      action: "cancel_camp",
      targetType: "donationCamps",
      targetId: camp._id,
      summary: `Cancelled donation camp ${camp.campName}`,
    });

    return { success: true };
  },
});
