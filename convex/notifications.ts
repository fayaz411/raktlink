import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { requireUser } from "./lib/utils";

export const getMyNotifications = query({
  args: {
    sessionToken: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx, args.sessionToken);
    const items = await ctx.db
      .query("notifications")
      .withIndex("by_recipientUserId", (q) => q.eq("recipientUserId", user._id))
      .collect();

    const sorted = items.sort((a, b) => b.createdAt - a.createdAt);
    return {
      notifications: sorted,
      unreadCount: sorted.filter((n) => !n.isRead).length,
    };
  },
});

export const markNotificationRead = mutation({
  args: {
    sessionToken: v.string(),
    notificationId: v.id("notifications"),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx, args.sessionToken);
    const notif = await ctx.db.get(args.notificationId);
    if (!notif || notif.recipientUserId !== user._id) {
      throw new Error("Notification not found.");
    }
    await ctx.db.patch(notif._id, { isRead: true });
    return { success: true };
  },
});

export const markAllNotificationsRead = mutation({
  args: {
    sessionToken: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx, args.sessionToken);
    const unread = await ctx.db
      .query("notifications")
      .withIndex("by_recipient_read", (q) =>
        q.eq("recipientUserId", user._id).eq("isRead", false)
      )
      .collect();

    for (const item of unread) {
      await ctx.db.patch(item._id, { isRead: true });
    }
    return { updated: unread.length };
  },
});

export const updateWebPushConsent = mutation({
  args: {
    sessionToken: v.string(),
    granted: v.boolean(),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx, args.sessionToken);
    const now = Date.now();
    const existing = await ctx.db
      .query("consentRecords")
      .withIndex("by_user_type", (q) =>
        q.eq("userId", user._id).eq("consentType", "web_push")
      )
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, {
        granted: args.granted,
        grantedAt: args.granted ? now : existing.grantedAt,
        revokedAt: args.granted ? undefined : now,
      });
    } else {
      await ctx.db.insert("consentRecords", {
        userId: user._id,
        consentType: "web_push",
        granted: args.granted,
        grantedAt: now,
      });
    }
    return { granted: args.granted };
  },
});
