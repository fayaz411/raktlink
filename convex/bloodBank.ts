import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import {
  bloodComponentValidator,
  bloodGroupValidator,
} from "./schema";
import {
  computeInventoryStatus,
  recordAuditLog,
  requireUser,
  sendDedupedNotification,
} from "./lib/utils";

export const getBloodBankDashboard = query({
  args: {
    sessionToken: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx, args.sessionToken, ["blood_bank"]);
    const bloodBank = await ctx.db
      .query("bloodBanks")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .first();
    if (!bloodBank) throw new Error("Blood bank profile not found.");

    const [inventory, reservations, camps, hospitals, requests, docs] =
      await Promise.all([
        ctx.db
          .query("bloodInventory")
          .withIndex("by_bloodBankId", (q) =>
            q.eq("bloodBankId", bloodBank._id)
          )
          .collect(),
        ctx.db
          .query("bloodReservations")
          .withIndex("by_bloodBankId", (q) =>
            q.eq("bloodBankId", bloodBank._id)
          )
          .collect(),
        ctx.db
          .query("donationCamps")
          .withIndex("by_bloodBankId", (q) =>
            q.eq("bloodBankId", bloodBank._id)
          )
          .collect(),
        ctx.db.query("hospitals").collect(),
        ctx.db.query("bloodRequests").collect(),
        ctx.db
          .query("verificationDocuments")
          .withIndex("by_bloodBankId", (q) =>
            q.eq("bloodBankId", bloodBank._id)
          )
          .collect(),
      ]);

    const hospitalMap = new Map(hospitals.map((h) => [h._id, h]));
    const requestMap = new Map(requests.map((r) => [r._id, r]));

    const incomingRequests = reservations
      .map((res) => {
        const hosp = hospitalMap.get(res.hospitalId);
        const req = requestMap.get(res.requestId);
        return {
          ...res,
          hospitalName: hosp?.hospitalName ?? req?.hospitalName ?? "Hospital",
          hospitalPhone: hosp?.phone ?? req?.contactNumber ?? "",
          hospitalEmail: hosp?.officialEmail ?? "",
          hospitalCity: hosp?.city ?? req?.hospitalCity ?? "",
          urgency: req?.urgency ?? "Normal",
          requiredDateTime: req?.requiredDateTime ?? "",
        };
      })
      .sort((a, b) => b.createdAt - a.createdAt);

    const resolvedCamps = await Promise.all(
      camps.map(async (c) => {
        let bannerUrl = c.bannerUrl ?? null;
        if (c.bannerStorageId) {
          bannerUrl = (await ctx.storage.getUrl(c.bannerStorageId)) ?? bannerUrl;
        }
        return { ...c, bannerUrl };
      })
    );

    const docsWithUrls = await Promise.all(
      docs.map(async (d) => ({
        ...d,
        url: await ctx.storage.getUrl(d.storageId),
      }))
    );

    const totalAvailableUnits = inventory.reduce(
      (sum, row) => sum + Math.max(0, row.availableUnits),
      0
    );
    const totalReservedUnits = inventory.reduce(
      (sum, row) => sum + Math.max(0, row.reservedUnits),
      0
    );
    const lowStockCount = inventory.filter(
      (row) => row.status === "low_stock"
    ).length;
    const outOfStockCount = inventory.filter(
      (row) => row.status === "out_of_stock"
    ).length;

    return {
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
      },
      bloodBank,
      documents: docsWithUrls,
      inventory: inventory.sort((a, b) => b.updatedAt - a.updatedAt),
      incomingRequests,
      camps: resolvedCamps.sort((a, b) =>
        a.campDate.localeCompare(b.campDate)
      ),
      stats: {
        totalAvailableUnits,
        totalReservedUnits,
        lowStockCount,
        outOfStockCount,
        pendingHospitalRequests: incomingRequests.filter((r) =>
          ["requested", "accepted", "reserved"].includes(r.status)
        ).length,
        upcomingCampsCount: camps.filter((c) => c.status === "upcoming").length,
      },
    };
  },
});

export const upsertInventoryStock = mutation({
  args: {
    sessionToken: v.string(),
    bloodGroup: bloodGroupValidator,
    component: bloodComponentValidator,
    operation: v.union(
      v.literal("add"),
      v.literal("set"),
      v.literal("reserve"),
      v.literal("remove_expired"),
      v.literal("issue")
    ),
    units: v.number(),
    expiryDate: v.optional(v.string()),
    lowStockThreshold: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx, args.sessionToken, ["blood_bank"]);
    const bloodBank = await ctx.db
      .query("bloodBanks")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .first();
    if (!bloodBank) throw new Error("Blood bank profile not found.");
    if (bloodBank.verificationStatus !== "verified") {
      throw new Error(
        "Only verified blood banks can publish official blood inventory."
      );
    }

    if (args.units < 0 || !Number.isFinite(args.units)) {
      throw new Error("Units must be a non-negative number.");
    }

    const existing = await ctx.db
      .query("bloodInventory")
      .withIndex("by_bloodBank_group_component", (q) =>
        q
          .eq("bloodBankId", bloodBank._id)
          .eq("bloodGroup", args.bloodGroup)
          .eq("component", args.component)
      )
      .first();

    const now = Date.now();
    const defaultExpiry = new Date(now + 1000 * 60 * 60 * 24 * 35)
      .toISOString()
      .slice(0, 10);

    let availableUnits = existing?.availableUnits ?? 0;
    let reservedUnits = existing?.reservedUnits ?? 0;
    let issuedUnits = existing?.issuedUnits ?? 0;
    const threshold =
      args.lowStockThreshold ?? existing?.lowStockThreshold ?? 5;
    const expiryDate =
      args.expiryDate?.trim() || existing?.expiryDate || defaultExpiry;

    switch (args.operation) {
      case "add":
        availableUnits += args.units;
        break;
      case "set":
        availableUnits = args.units;
        break;
      case "reserve":
        if (args.units > availableUnits) {
          throw new Error(
            "Cannot reserve more units than are currently available."
          );
        }
        availableUnits -= args.units;
        reservedUnits += args.units;
        break;
      case "remove_expired":
        if (args.units > availableUnits) {
          throw new Error(
            "Cannot remove more expired units than available units."
          );
        }
        availableUnits -= args.units;
        break;
      case "issue":
        if (args.units <= reservedUnits) {
          reservedUnits -= args.units;
          issuedUnits += args.units;
        } else if (args.units <= availableUnits) {
          availableUnits -= args.units;
          issuedUnits += args.units;
        } else {
          throw new Error(
            "Issued units cannot exceed available or reserved stock."
          );
        }
        break;
    }

    if (availableUnits < 0 || reservedUnits < 0) {
      throw new Error("Inventory values cannot be negative.");
    }

    const status = computeInventoryStatus(availableUnits, threshold);

    if (existing) {
      await ctx.db.patch(existing._id, {
        availableUnits,
        reservedUnits,
        issuedUnits,
        expiryDate,
        lowStockThreshold: threshold,
        status,
        updatedBy: user._id,
        updatedAt: now,
      });
    } else {
      await ctx.db.insert("bloodInventory", {
        bloodBankId: bloodBank._id,
        bloodGroup: args.bloodGroup,
        component: args.component,
        availableUnits,
        reservedUnits,
        issuedUnits,
        expiryDate,
        lowStockThreshold: threshold,
        status,
        updatedBy: user._id,
        updatedAt: now,
      });
    }

    await ctx.db.patch(bloodBank._id, {
      lastInventoryUpdate: now,
      updatedAt: now,
    });

    if (status === "low_stock" || status === "out_of_stock") {
      await sendDedupedNotification(ctx, {
        recipientUserId: user._id,
        type: "low_stock_alert",
        title: `${status === "out_of_stock" ? "Out of Stock" : "Low Stock"} Alert: ${args.bloodGroup}`,
        message: `${args.bloodGroup} ${args.component} is now ${status.replace("_", " ")} (${availableUnits} units remaining).`,
        relatedBloodBankId: bloodBank._id,
        dedupeKey: `stock_${bloodBank._id}_${args.bloodGroup}_${args.component}_${status}_${availableUnits}`,
      });
    }

    await recordAuditLog(ctx, {
      actorUserId: user._id,
      actorRole: "blood_bank",
      action: `inventory_${args.operation}`,
      targetType: "bloodInventory",
      targetId: `${bloodBank._id}:${args.bloodGroup}:${args.component}`,
      summary: `${args.operation} ${args.units}u of ${args.bloodGroup} ${args.component} (Avail: ${availableUnits}, Res: ${reservedUnits})`,
    });

    return { availableUnits, reservedUnits, issuedUnits, status };
  },
});

export const manageHospitalReservation = mutation({
  args: {
    sessionToken: v.string(),
    reservationId: v.id("bloodReservations"),
    action: v.union(
      v.literal("accept"),
      v.literal("decline"),
      v.literal("reserve"),
      v.literal("issue")
    ),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx, args.sessionToken, ["blood_bank"]);
    const bloodBank = await ctx.db
      .query("bloodBanks")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .first();
    if (!bloodBank || bloodBank.verificationStatus !== "verified") {
      throw new Error("Verified blood bank required.");
    }

    const reservation = await ctx.db.get(args.reservationId);
    if (!reservation || reservation.bloodBankId !== bloodBank._id) {
      throw new Error("Reservation request not found.");
    }

    const inv = await ctx.db.get(reservation.inventoryId);
    if (!inv) throw new Error("Inventory record not found.");

    const hospital = await ctx.db.get(reservation.hospitalId);
    const now = Date.now();

    if (args.action === "accept") {
      if (reservation.status !== "requested") {
        throw new Error("Only pending requests can be accepted.");
      }
      await ctx.db.patch(reservation._id, {
        status: "accepted",
        notes: args.notes?.trim() || reservation.notes,
        updatedAt: now,
      });
    } else if (args.action === "reserve") {
      if (reservation.status === "reserved" || reservation.status === "issued") {
        throw new Error("Units are already reserved or issued.");
      }
      if (inv.availableUnits < reservation.units) {
        throw new Error(
          `Insufficient available units (${inv.availableUnits}) to reserve ${reservation.units}.`
        );
      }
      const newAvail = inv.availableUnits - reservation.units;
      const newRes = inv.reservedUnits + reservation.units;
      await ctx.db.patch(inv._id, {
        availableUnits: newAvail,
        reservedUnits: newRes,
        status: computeInventoryStatus(newAvail, inv.lowStockThreshold),
        updatedBy: user._id,
        updatedAt: now,
      });
      await ctx.db.patch(reservation._id, {
        status: "reserved",
        notes: args.notes?.trim() || reservation.notes,
        updatedAt: now,
      });
      await ctx.db.patch(bloodBank._id, {
        lastInventoryUpdate: now,
        updatedAt: now,
      });
    } else if (args.action === "issue") {
      if (reservation.status === "issued") {
        throw new Error("Units have already been issued.");
      }
      let newAvail = inv.availableUnits;
      let newRes = inv.reservedUnits;
      if (reservation.status === "reserved") {
        if (inv.reservedUnits < reservation.units) {
          throw new Error("Reserved units count is lower than request units.");
        }
        newRes -= reservation.units;
      } else {
        if (inv.availableUnits < reservation.units) {
          throw new Error("Available units insufficient to issue.");
        }
        newAvail -= reservation.units;
      }
      await ctx.db.patch(inv._id, {
        availableUnits: newAvail,
        reservedUnits: newRes,
        issuedUnits: inv.issuedUnits + reservation.units,
        status: computeInventoryStatus(newAvail, inv.lowStockThreshold),
        updatedBy: user._id,
        updatedAt: now,
      });
      await ctx.db.patch(reservation._id, {
        status: "issued",
        notes: args.notes?.trim() || reservation.notes,
        updatedAt: now,
      });
      await ctx.db.patch(bloodBank._id, {
        lastInventoryUpdate: now,
        updatedAt: now,
      });
    } else if (args.action === "decline") {
      if (reservation.status === "issued") {
        throw new Error("Cannot decline units that have already been issued.");
      }
      if (reservation.status === "reserved") {
        const newAvail = inv.availableUnits + reservation.units;
        const newRes = Math.max(0, inv.reservedUnits - reservation.units);
        await ctx.db.patch(inv._id, {
          availableUnits: newAvail,
          reservedUnits: newRes,
          status: computeInventoryStatus(newAvail, inv.lowStockThreshold),
          updatedBy: user._id,
          updatedAt: now,
        });
      }
      await ctx.db.patch(reservation._id, {
        status: "declined",
        notes: args.notes?.trim() || reservation.notes,
        updatedAt: now,
      });
    }

    if (hospital) {
      await sendDedupedNotification(ctx, {
        recipientUserId: hospital.userId,
        type: "inventory_update",
        title: `Blood Bank Response: ${args.action.toUpperCase()} (${reservation.bloodGroup})`,
        message: `${bloodBank.bloodBankName} marked your request for ${reservation.units}u ${reservation.bloodGroup} ${reservation.component} as ${args.action}.`,
        relatedRequestId: reservation.requestId,
        relatedBloodBankId: bloodBank._id,
        dedupeKey: `res_${reservation._id}_${args.action}_${now}`,
      });
    }

    await recordAuditLog(ctx, {
      actorUserId: user._id,
      actorRole: "blood_bank",
      action: `reservation_${args.action}`,
      targetType: "bloodReservations",
      targetId: reservation._id,
      summary: `${args.action} hospital reservation for ${reservation.units}u ${reservation.bloodGroup}`,
    });

    return { success: true };
  },
});

export const createDonationCamp = mutation({
  args: {
    sessionToken: v.string(),
    campName: v.string(),
    organizerName: v.string(),
    campDate: v.string(),
    startTime: v.string(),
    endTime: v.string(),
    venue: v.string(),
    city: v.string(),
    latitude: v.number(),
    longitude: v.number(),
    contactNumber: v.string(),
    description: v.string(),
    bannerStorageId: v.optional(v.id("_storage")),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx, args.sessionToken, ["blood_bank"]);
    const bloodBank = await ctx.db
      .query("bloodBanks")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .first();
    if (!bloodBank || bloodBank.verificationStatus !== "verified") {
      throw new Error(
        "Only verified blood banks can publish blood donation camps."
      );
    }

    const now = Date.now();
    const bannerUrl = args.bannerStorageId
      ? (await ctx.storage.getUrl(args.bannerStorageId)) ?? undefined
      : undefined;

    const campId = await ctx.db.insert("donationCamps", {
      bloodBankId: bloodBank._id,
      campName: args.campName.trim(),
      organizerName: args.organizerName.trim(),
      campDate: args.campDate,
      startTime: args.startTime,
      endTime: args.endTime,
      venue: args.venue.trim(),
      city: args.city.trim(),
      latitude: args.latitude,
      longitude: args.longitude,
      contactNumber: args.contactNumber.trim(),
      description: args.description.trim(),
      bannerStorageId: args.bannerStorageId,
      bannerUrl,
      status: "upcoming",
      createdAt: now,
      updatedAt: now,
    });

    // Announce camp to consenting donors in the same city
    const cityDonors = await ctx.db
      .query("donorProfiles")
      .withIndex("by_city", (q) => q.eq("city", args.city.trim()))
      .collect();
    for (const donor of cityDonors) {
      const consent = await ctx.db
        .query("consentRecords")
        .withIndex("by_user_type", (q) =>
          q.eq("userId", donor.userId).eq("consentType", "donation_requests")
        )
        .first();
      if (!consent?.granted) continue;
      await sendDedupedNotification(ctx, {
        recipientUserId: donor.userId,
        type: "camp_announcement",
        title: `Upcoming Donation Camp in ${args.city.trim()}`,
        message: `${args.campName.trim()} on ${args.campDate} (${args.startTime} - ${args.endTime}) at ${args.venue.trim()}.`,
        relatedCampId: campId,
        relatedBloodBankId: bloodBank._id,
        dedupeKey: `camp_${campId}`,
      });
    }

    await recordAuditLog(ctx, {
      actorUserId: user._id,
      actorRole: "blood_bank",
      action: "create_donation_camp",
      targetType: "donationCamps",
      targetId: campId,
      summary: `Published donation camp: ${args.campName.trim()} (${args.campDate})`,
    });

    return { campId };
  },
});

export const updateDonationCampStatus = mutation({
  args: {
    sessionToken: v.string(),
    campId: v.id("donationCamps"),
    status: v.union(
      v.literal("upcoming"),
      v.literal("ongoing"),
      v.literal("completed"),
      v.literal("cancelled")
    ),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx, args.sessionToken, ["blood_bank"]);
    const bloodBank = await ctx.db
      .query("bloodBanks")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .first();
    if (!bloodBank) throw new Error("Blood bank not found.");

    const camp = await ctx.db.get(args.campId);
    if (!camp || camp.bloodBankId !== bloodBank._id) {
      throw new Error("Camp not found.");
    }

    await ctx.db.patch(camp._id, {
      status: args.status,
      updatedAt: Date.now(),
    });
    return { success: true };
  },
});

export const updateBloodBankProfile = mutation({
  args: {
    sessionToken: v.string(),
    bloodBankName: v.string(),
    representativeName: v.string(),
    phone: v.string(),
    operatingHours: v.string(),
    address: v.string(),
    city: v.string(),
    latitude: v.number(),
    longitude: v.number(),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx, args.sessionToken, ["blood_bank"]);
    const bloodBank = await ctx.db
      .query("bloodBanks")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .first();
    if (!bloodBank) throw new Error("Blood bank not found.");

    const now = Date.now();
    await ctx.db.patch(user._id, {
      name: args.representativeName.trim(),
      phone: args.phone.trim(),
      address: args.address.trim(),
      city: args.city.trim(),
      latitude: args.latitude,
      longitude: args.longitude,
      updatedAt: now,
    });

    await ctx.db.patch(bloodBank._id, {
      bloodBankName: args.bloodBankName.trim(),
      representativeName: args.representativeName.trim(),
      phone: args.phone.trim(),
      operatingHours: args.operatingHours.trim(),
      address: args.address.trim(),
      city: args.city.trim(),
      latitude: args.latitude,
      longitude: args.longitude,
      updatedAt: now,
    });

    return { success: true };
  },
});
