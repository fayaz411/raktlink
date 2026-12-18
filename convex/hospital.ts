import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
import {
  bloodComponentValidator,
  bloodGroupValidator,
  requestStatusValidator,
  urgencyValidator,
} from "./schema";
import {
  enforceRateLimit,
  haversineDistanceKm,
  recordAuditLog,
  requireUser,
  sendDedupedNotification,
} from "./lib/utils";

async function notifyMatchingDonors(
  ctx: MutationCtx,
  request: {
    _id: Id<"bloodRequests">;
    bloodGroup: string;
    component: string;
    unitsRequired: number;
    urgency: "Normal" | "Urgent" | "Critical";
    requiredDateTime: string;
    hospitalName: string;
    hospitalCity: string;
    hospitalLatitude: number;
    hospitalLongitude: number;
    searchRadiusKm: number;
    createdByUserId: Id<"users">;
  }
): Promise<number> {
  const donors = await ctx.db
    .query("donorProfiles")
    .withIndex("by_bloodGroup_available", (q) =>
      q
        .eq("bloodGroup", request.bloodGroup as never)
        .eq("isAvailable", true)
    )
    .collect();

  let notified = 0;
  for (const donor of donors) {
    if (!donor.willingToDonate) continue;
    if (donor.userId === request.createdByUserId) continue;

    const consent = await ctx.db
      .query("consentRecords")
      .withIndex("by_user_type", (q) =>
        q.eq("userId", donor.userId).eq("consentType", "donation_requests")
      )
      .first();
    if (!consent?.granted) continue;

    let distKm: number | null = null;
    if (
      typeof donor.latitude === "number" &&
      typeof donor.longitude === "number"
    ) {
      distKm = haversineDistanceKm(
        donor.latitude,
        donor.longitude,
        request.hospitalLatitude,
        request.hospitalLongitude
      );
      if (distKm > request.searchRadiusKm) continue;
    } else if (
      donor.city.toLowerCase() !== request.hospitalCity.toLowerCase()
    ) {
      continue;
    }

    const distanceLabel =
      distKm !== null ? ` (~${distKm} km away)` : ` in ${request.hospitalCity}`;

    await sendDedupedNotification(ctx, {
      recipientUserId: donor.userId,
      type: "emergency_request",
      title: `${request.urgency} Blood Requirement: ${request.bloodGroup}`,
      message: `${request.bloodGroup} ${request.component} (${request.unitsRequired} unit${request.unitsRequired > 1 ? "s" : ""}) is required at ${request.hospitalName}${distanceLabel}. Required by ${request.requiredDateTime}.`,
      relatedRequestId: request._id,
      urgency: request.urgency,
      dedupeKey: `req_alert_${request._id}`,
    });
    notified += 1;
  }
  return notified;
}

export const getHospitalDashboard = query({
  args: {
    sessionToken: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx, args.sessionToken, ["hospital"]);
    const hospital = await ctx.db
      .query("hospitals")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .first();
    if (!hospital) throw new Error("Hospital profile not found.");

    const [
      requests,
      allResponses,
      allUsers,
      allProfiles,
      allConsents,
      banks,
      inventory,
      camps,
      reservations,
      docs,
    ] = await Promise.all([
      ctx.db
        .query("bloodRequests")
        .withIndex("by_hospitalId", (q) => q.eq("hospitalId", hospital._id))
        .collect(),
      ctx.db.query("donorResponses").collect(),
      ctx.db.query("users").collect(),
      ctx.db.query("donorProfiles").collect(),
      ctx.db.query("consentRecords").collect(),
      ctx.db
        .query("bloodBanks")
        .withIndex("by_verificationStatus", (q) =>
          q.eq("verificationStatus", "verified")
        )
        .collect(),
      ctx.db.query("bloodInventory").collect(),
      ctx.db
        .query("donationCamps")
        .withIndex("by_status", (q) => q.eq("status", "upcoming"))
        .collect(),
      ctx.db
        .query("bloodReservations")
        .withIndex("by_hospitalId", (q) => q.eq("hospitalId", hospital._id))
        .collect(),
      ctx.db
        .query("verificationDocuments")
        .withIndex("by_hospitalId", (q) => q.eq("hospitalId", hospital._id))
        .collect(),
    ]);

    const userMap = new Map(allUsers.map((u) => [u._id, u]));
    const profileByUser = new Map(allProfiles.map((p) => [p.userId, p]));
    const contactConsentByUser = new Map<string, boolean>();
    for (const c of allConsents) {
      if (c.consentType === "contact_sharing") {
        contactConsentByUser.set(c.userId, c.granted);
      }
    }

    const requestIds = new Set(requests.map((r) => r._id));
    type EnrichedDonorResponse = (typeof allResponses)[number] & {
      donorName: string;
      bloodGroup: string;
      donorCity: string;
      donorPhone: string | null;
      contactConsented: boolean;
    };
    const responsesByReq = new Map<string, EnrichedDonorResponse[]>();
    for (const resp of allResponses) {
      if (!requestIds.has(resp.requestId)) continue;
      const donorUser = userMap.get(resp.donorUserId);
      const donorProf = profileByUser.get(resp.donorUserId);
      const canShareContact =
        contactConsentByUser.get(resp.donorUserId) === true ||
        ["accepted", "scheduled", "completed"].includes(resp.status);

      const entry: EnrichedDonorResponse = {
        ...resp,
        donorName: donorUser?.name ?? "Verified Donor",
        bloodGroup: donorProf?.bloodGroup ?? "O+",
        donorCity: donorProf?.city ?? donorUser?.city ?? "",
        donorPhone: canShareContact ? donorUser?.phone ?? null : null,
        contactConsented: contactConsentByUser.get(resp.donorUserId) === true,
      };
      const arr = responsesByReq.get(resp.requestId) ?? [];
      arr.push(entry);
      responsesByReq.set(resp.requestId, arr);
    }

    const enrichedRequests = requests
      .map((req) => ({
        ...req,
        responses: responsesByReq.get(req._id) ?? [],
        reservations: reservations.filter((r) => r.requestId === req._id),
      }))
      .sort((a, b) => b.createdAt - a.createdAt);

    const invByBank = new Map<string, typeof inventory>();
    for (const row of inventory) {
      const list = invByBank.get(row.bloodBankId) ?? [];
      list.push(row);
      invByBank.set(row.bloodBankId, list);
    }

    const nearbyBloodBanks = banks
      .map((b) => {
        const bankInv = invByBank.get(b._id) ?? [];
        const distanceKm = haversineDistanceKm(
          hospital.latitude,
          hospital.longitude,
          b.latitude,
          b.longitude
        );
        return {
          ...b,
          distanceKm,
          inventory: bankInv,
          totalAvailableUnits: bankInv.reduce(
            (sum, i) => sum + Math.max(0, i.availableUnits),
            0
          ),
        };
      })
      .sort((a, b) => a.distanceKm - b.distanceKm);

    const nearbyAvailableDonors = allProfiles.filter((p) => {
      if (!p.willingToDonate || !p.isAvailable) return false;
      if (typeof p.latitude === "number" && typeof p.longitude === "number") {
        return (
          haversineDistanceKm(
            hospital.latitude,
            hospital.longitude,
            p.latitude,
            p.longitude
          ) <= 50
        );
      }
      return p.city.toLowerCase() === hospital.city.toLowerCase();
    }).length;

    const docsWithUrls = await Promise.all(
      docs.map(async (d) => ({
        ...d,
        url: await ctx.storage.getUrl(d.storageId),
      }))
    );

    const activeStatuses = ["Active", "Donor Accepted", "Donation Scheduled"];
    const activeRequestsCount = requests.filter((r) =>
      activeStatuses.includes(r.status)
    ).length;
    const criticalRequestsCount = requests.filter(
      (r) =>
        r.urgency === "Critical" &&
        (activeStatuses.includes(r.status) || r.status === "Pending")
    ).length;
    const acceptedDonorRequestsCount = allResponses.filter(
      (resp) =>
        requestIds.has(resp.requestId) &&
        ["accepted", "scheduled"].includes(resp.status)
    ).length;
    const completedRequestsCount = requests.filter(
      (r) => r.status === "Fulfilled"
    ).length;

    return {
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
      },
      hospital,
      documents: docsWithUrls,
      stats: {
        activeRequestsCount,
        criticalRequestsCount,
        nearbyAvailableDonors,
        acceptedDonorRequestsCount,
        nearbyBloodBanksCount: nearbyBloodBanks.length,
        completedRequestsCount,
      },
      requests: enrichedRequests,
      nearbyBloodBanks,
      upcomingCamps: camps.sort((a, b) =>
        a.campDate.localeCompare(b.campDate)
      ),
      reservations,
    };
  },
});

export const findMatchingDonors = query({
  args: {
    sessionToken: v.string(),
    bloodGroup: v.optional(bloodGroupValidator),
    city: v.optional(v.string()),
    maxDistanceKm: v.optional(v.number()),
    onlyAvailable: v.optional(v.boolean()),
    lastDonationBefore: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx, args.sessionToken, ["hospital"]);
    const hospital = await ctx.db
      .query("hospitals")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .first();
    if (!hospital) throw new Error("Hospital profile not found.");

    const [profiles, users, consents] = await Promise.all([
      ctx.db.query("donorProfiles").collect(),
      ctx.db.query("users").collect(),
      ctx.db.query("consentRecords").collect(),
    ]);

    const userMap = new Map(users.map((u) => [u._id, u]));
    const consentByUser = new Map<
      string,
      { requests: boolean; contact: boolean }
    >();
    for (const c of consents) {
      const current = consentByUser.get(c.userId) ?? {
        requests: false,
        contact: false,
      };
      if (c.consentType === "donation_requests") current.requests = c.granted;
      if (c.consentType === "contact_sharing") current.contact = c.granted;
      consentByUser.set(c.userId, current);
    }

    const cityFilter = args.city?.trim().toLowerCase();

    return profiles
      .map((p) => {
        const donorUser = userMap.get(p.userId);
        if (!donorUser || donorUser.accountStatus === "suspended") return null;
        const userConsent = consentByUser.get(p.userId) ?? {
          requests: false,
          contact: false,
        };
        if (!p.willingToDonate || !userConsent.requests) return null;

        const distanceKm =
          typeof p.latitude === "number" && typeof p.longitude === "number"
            ? haversineDistanceKm(
                hospital.latitude,
                hospital.longitude,
                p.latitude,
                p.longitude
              )
            : null;

        return {
          _id: p._id,
          donorUserId: p.userId,
          donorName: donorUser.name,
          bloodGroup: p.bloodGroup,
          city: p.city,
          isAvailable: p.isAvailable,
          lastDonationDate: p.lastDonationDate ?? null,
          totalCompletedDonations: p.totalCompletedDonations,
          approximateDistanceKm: distanceKm,
          contactConsented: userConsent.contact,
          phone: userConsent.contact ? donorUser.phone : null,
        };
      })
      .filter((item): item is NonNullable<typeof item> => {
        if (!item) return false;
        if (args.bloodGroup && item.bloodGroup !== args.bloodGroup) return false;
        if (args.onlyAvailable && !item.isAvailable) return false;
        if (cityFilter && !item.city.toLowerCase().includes(cityFilter))
          return false;
        if (
          args.maxDistanceKm &&
          item.approximateDistanceKm !== null &&
          item.approximateDistanceKm > args.maxDistanceKm
        ) {
          return false;
        }
        if (args.lastDonationBefore && item.lastDonationDate) {
          if (item.lastDonationDate > args.lastDonationBefore) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.approximateDistanceKm !== null && b.approximateDistanceKm !== null) {
          return a.approximateDistanceKm - b.approximateDistanceKm;
        }
        return Number(b.isAvailable) - Number(a.isAvailable);
      });
  },
});

export const createBloodRequest = mutation({
  args: {
    sessionToken: v.string(),
    bloodGroup: bloodGroupValidator,
    component: bloodComponentValidator,
    unitsRequired: v.number(),
    urgency: urgencyValidator,
    requiredDateTime: v.string(),
    contactPerson: v.string(),
    contactNumber: v.string(),
    additionalInfo: v.optional(v.string()),
    searchRadiusKm: v.number(),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx, args.sessionToken, ["hospital"]);
    const hospital = await ctx.db
      .query("hospitals")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .first();
    if (!hospital) throw new Error("Hospital profile not found.");
    if (hospital.verificationStatus !== "verified") {
      throw new Error(
        "Hospital account must be verified by an administrator before creating emergency blood requests."
      );
    }

    await enforceRateLimit(ctx, `hosp_req:${hospital._id}`, 10, 1000 * 60 * 5);

    if (args.unitsRequired < 1 || args.unitsRequired > 50) {
      throw new Error("Units required must be between 1 and 50.");
    }
    const radius = [5, 10, 25, 50].includes(args.searchRadiusKm)
      ? args.searchRadiusKm
      : 25;

    const now = Date.now();
    const requestId = await ctx.db.insert("bloodRequests", {
      createdByUserId: user._id,
      hospitalId: hospital._id,
      submittedByRole: "hospital",
      bloodGroup: args.bloodGroup,
      component: args.component,
      unitsRequired: args.unitsRequired,
      urgency: args.urgency,
      requiredDateTime: args.requiredDateTime,
      hospitalName: hospital.hospitalName,
      hospitalAddress: hospital.address,
      hospitalCity: hospital.city,
      hospitalLatitude: hospital.latitude,
      hospitalLongitude: hospital.longitude,
      contactPerson: args.contactPerson.trim(),
      contactNumber: args.contactNumber.trim(),
      additionalInfo: args.additionalInfo?.trim() || undefined,
      searchRadiusKm: radius,
      status: "Active",
      verifiedByHospital: true,
      expiresAt: now + 1000 * 60 * 60 * 48,
      createdAt: now,
      updatedAt: now,
    });

    const notifiedDonorsCount = await notifyMatchingDonors(ctx, {
      _id: requestId,
      bloodGroup: args.bloodGroup,
      component: args.component,
      unitsRequired: args.unitsRequired,
      urgency: args.urgency,
      requiredDateTime: args.requiredDateTime,
      hospitalName: hospital.hospitalName,
      hospitalCity: hospital.city,
      hospitalLatitude: hospital.latitude,
      hospitalLongitude: hospital.longitude,
      searchRadiusKm: radius,
      createdByUserId: user._id,
    });

    // Find nearby blood banks that have matching stock
    const allBanks = await ctx.db
      .query("bloodBanks")
      .withIndex("by_verificationStatus", (q) =>
        q.eq("verificationStatus", "verified")
      )
      .collect();
    const allInventory = await ctx.db.query("bloodInventory").collect();
    const matchingBanks = allBanks.filter((bank) => {
      const dist = haversineDistanceKm(
        hospital.latitude,
        hospital.longitude,
        bank.latitude,
        bank.longitude
      );
      if (dist > radius) return false;
      return allInventory.some(
        (inv) =>
          inv.bloodBankId === bank._id &&
          inv.bloodGroup === args.bloodGroup &&
          inv.component === args.component &&
          inv.availableUnits > 0
      );
    });

    await recordAuditLog(ctx, {
      actorUserId: user._id,
      actorRole: "hospital",
      action: "create_blood_request",
      targetType: "bloodRequests",
      targetId: requestId,
      summary: `Created ${args.urgency} request for ${args.unitsRequired}u ${args.bloodGroup} ${args.component}; notified ${notifiedDonorsCount} donor(s)`,
    });

    return {
      requestId,
      notifiedDonorsCount,
      matchingBloodBanksCount: matchingBanks.length,
    };
  },
});

export const verifyUserSubmittedRequest = mutation({
  args: {
    sessionToken: v.string(),
    requestId: v.id("bloodRequests"),
    searchRadiusKm: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx, args.sessionToken, ["hospital"]);
    const hospital = await ctx.db
      .query("hospitals")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .first();
    if (!hospital || hospital.verificationStatus !== "verified") {
      throw new Error("Only verified hospitals can verify blood requests.");
    }

    const request = await ctx.db.get(args.requestId);
    if (!request || request.hospitalId !== hospital._id) {
      throw new Error("Blood request not found for your hospital.");
    }

    const radius = args.searchRadiusKm ?? request.searchRadiusKm;
    await ctx.db.patch(request._id, {
      verifiedByHospital: true,
      status: "Active",
      searchRadiusKm: radius,
      updatedAt: Date.now(),
    });

    const notified = await notifyMatchingDonors(ctx, {
      ...request,
      searchRadiusKm: radius,
    });

    await sendDedupedNotification(ctx, {
      recipientUserId: request.createdByUserId,
      type: "request_update",
      title: "Blood Request Verified",
      message: `${hospital.hospitalName} verified your ${request.bloodGroup} request and alerted ${notified} nearby matching donor(s).`,
      relatedRequestId: request._id,
      urgency: request.urgency,
      dedupeKey: `req_verified_${request._id}`,
    });

    await recordAuditLog(ctx, {
      actorUserId: user._id,
      actorRole: "hospital",
      action: "verify_blood_request",
      targetType: "bloodRequests",
      targetId: request._id,
      summary: `Verified user blood request ${request._id}; notified ${notified} donors`,
    });

    return { notifiedDonorsCount: notified };
  },
});

export const updateBloodRequest = mutation({
  args: {
    sessionToken: v.string(),
    requestId: v.id("bloodRequests"),
    unitsRequired: v.optional(v.number()),
    urgency: v.optional(urgencyValidator),
    requiredDateTime: v.optional(v.string()),
    additionalInfo: v.optional(v.string()),
    status: v.optional(requestStatusValidator),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx, args.sessionToken, ["hospital"]);
    const hospital = await ctx.db
      .query("hospitals")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .first();
    if (!hospital) throw new Error("Hospital not found.");

    const request = await ctx.db.get(args.requestId);
    if (!request || request.hospitalId !== hospital._id) {
      throw new Error("Blood request not found.");
    }

    const now = Date.now();
    await ctx.db.patch(request._id, {
      unitsRequired: args.unitsRequired ?? request.unitsRequired,
      urgency: args.urgency ?? request.urgency,
      requiredDateTime: args.requiredDateTime ?? request.requiredDateTime,
      additionalInfo:
        args.additionalInfo !== undefined
          ? args.additionalInfo
          : request.additionalInfo,
      status: args.status ?? request.status,
      updatedAt: now,
    });

    if (
      args.status &&
      ["Fulfilled", "Cancelled", "Expired"].includes(args.status)
    ) {
      const responses = await ctx.db
        .query("donorResponses")
        .withIndex("by_requestId", (q) => q.eq("requestId", request._id))
        .collect();
      for (const resp of responses) {
        if (["accepted", "scheduled"].includes(resp.status)) {
          await sendDedupedNotification(ctx, {
            recipientUserId: resp.donorUserId,
            type: "request_update",
            title: `Request ${args.status}: ${request.bloodGroup}`,
            message: `The ${request.bloodGroup} request at ${hospital.hospitalName} is now marked ${args.status}. Thank you for your readiness to help.`,
            relatedRequestId: request._id,
            dedupeKey: `req_closed_${request._id}_${args.status}`,
          });
        }
      }
    }

    await recordAuditLog(ctx, {
      actorUserId: user._id,
      actorRole: "hospital",
      action: "update_blood_request",
      targetType: "bloodRequests",
      targetId: request._id,
      summary: `Updated request ${request._id}${args.status ? ` -> ${args.status}` : ""}`,
    });

    return { success: true };
  },
});

export const sendDirectDonorRequest = mutation({
  args: {
    sessionToken: v.string(),
    donorUserId: v.id("users"),
    requestId: v.id("bloodRequests"),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx, args.sessionToken, ["hospital"]);
    const hospital = await ctx.db
      .query("hospitals")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .first();
    if (!hospital || hospital.verificationStatus !== "verified") {
      throw new Error("Hospital must be verified first.");
    }

    const request = await ctx.db.get(args.requestId);
    if (!request || request.hospitalId !== hospital._id) {
      throw new Error("Blood request not found.");
    }
    if (["Fulfilled", "Cancelled", "Expired"].includes(request.status)) {
      throw new Error("Cannot notify donors for a closed request.");
    }

    const donorProfile = await ctx.db
      .query("donorProfiles")
      .withIndex("by_userId", (q) => q.eq("userId", args.donorUserId))
      .first();
    const consent = await ctx.db
      .query("consentRecords")
      .withIndex("by_user_type", (q) =>
        q.eq("userId", args.donorUserId).eq("consentType", "donation_requests")
      )
      .first();

    if (!donorProfile || !donorProfile.isAvailable || !consent?.granted) {
      throw new Error(
        "Donor is unavailable or has not consented to receive donation requests."
      );
    }

    await sendDedupedNotification(ctx, {
      recipientUserId: args.donorUserId,
      type: "emergency_request",
      title: `Direct Donation Request (${request.bloodGroup})`,
      message: `${hospital.hospitalName} (${hospital.city}) sent a ${request.urgency} request for ${request.bloodGroup} ${request.component}.`,
      relatedRequestId: request._id,
      urgency: request.urgency,
      dedupeKey: `direct_${request._id}_${args.donorUserId}`,
    });

    return { sent: true };
  },
});

export const scheduleDonorDonation = mutation({
  args: {
    sessionToken: v.string(),
    responseId: v.id("donorResponses"),
    scheduledAt: v.string(),
    instructions: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx, args.sessionToken, ["hospital"]);
    const hospital = await ctx.db
      .query("hospitals")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .first();
    if (!hospital) throw new Error("Hospital not found.");

    const response = await ctx.db.get(args.responseId);
    if (!response) throw new Error("Donor response not found.");
    const request = await ctx.db.get(response.requestId);
    if (!request || request.hospitalId !== hospital._id) {
      throw new Error("Unauthorized access to request.");
    }

    const now = Date.now();
    await ctx.db.patch(response._id, {
      status: "scheduled",
      scheduledAt: args.scheduledAt,
      donationInstructions:
        args.instructions?.trim() || response.donationInstructions,
      updatedAt: now,
    });
    await ctx.db.patch(request._id, {
      status: "Donation Scheduled",
      updatedAt: now,
    });

    await sendDedupedNotification(ctx, {
      recipientUserId: response.donorUserId,
      type: "request_update",
      title: "Donation Screening Scheduled",
      message: `Your screening at ${hospital.hospitalName} is scheduled for ${args.scheduledAt}. Final eligibility is verified by medical staff on arrival.`,
      relatedRequestId: request._id,
      dedupeKey: `scheduled_${response._id}_${args.scheduledAt}`,
    });

    return { success: true };
  },
});

export const confirmCompletedDonation = mutation({
  args: {
    sessionToken: v.string(),
    responseId: v.id("donorResponses"),
    unitsDonated: v.number(),
    donationDate: v.string(),
    markRequestFulfilled: v.boolean(),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx, args.sessionToken, ["hospital"]);
    const hospital = await ctx.db
      .query("hospitals")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .first();
    if (!hospital || hospital.verificationStatus !== "verified") {
      throw new Error("Verified hospital required.");
    }

    const response = await ctx.db.get(args.responseId);
    if (!response) throw new Error("Donor response not found.");
    const request = await ctx.db.get(response.requestId);
    if (!request || request.hospitalId !== hospital._id) {
      throw new Error("Request does not belong to your hospital.");
    }
    if (response.status === "completed") {
      throw new Error("This donation has already been verified and recorded.");
    }

    const donorProfile = await ctx.db.get(response.donorProfileId);
    if (!donorProfile) throw new Error("Donor profile not found.");

    const now = Date.now();
    await ctx.db.insert("donations", {
      donorUserId: response.donorUserId,
      donorProfileId: donorProfile._id,
      requestId: request._id,
      hospitalId: hospital._id,
      facilityName: hospital.hospitalName,
      bloodGroup: request.bloodGroup,
      component: request.component,
      units: Math.max(1, args.unitsDonated),
      donationDate: args.donationDate,
      status: "verified",
      verifiedByUserId: user._id,
      notes: args.notes?.trim() || undefined,
      createdAt: now,
      updatedAt: now,
    });

    await ctx.db.patch(donorProfile._id, {
      lastDonationDate: args.donationDate,
      totalCompletedDonations: donorProfile.totalCompletedDonations + 1,
      updatedAt: now,
    });

    await ctx.db.patch(response._id, {
      status: "completed",
      updatedAt: now,
    });

    if (args.markRequestFulfilled) {
      await ctx.db.patch(request._id, {
        status: "Fulfilled",
        updatedAt: now,
      });
    }

    await sendDedupedNotification(ctx, {
      recipientUserId: response.donorUserId,
      type: "donation_confirmed",
      title: "Verified Donation Recorded",
      message: `Thank you! ${hospital.hospitalName} verified your ${request.bloodGroup} blood donation on ${args.donationDate}.`,
      relatedRequestId: request._id,
      dedupeKey: `donation_done_${response._id}`,
    });

    await recordAuditLog(ctx, {
      actorUserId: user._id,
      actorRole: "hospital",
      action: "confirm_completed_donation",
      targetType: "donations",
      targetId: response._id,
      summary: `Confirmed verified donation by donor ${response.donorUserId} for request ${request._id}`,
    });

    return { success: true };
  },
});

export const requestBloodFromBank = mutation({
  args: {
    sessionToken: v.string(),
    requestId: v.id("bloodRequests"),
    bloodBankId: v.id("bloodBanks"),
    inventoryId: v.id("bloodInventory"),
    units: v.number(),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx, args.sessionToken, ["hospital"]);
    const hospital = await ctx.db
      .query("hospitals")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .first();
    if (!hospital || hospital.verificationStatus !== "verified") {
      throw new Error("Only verified hospitals can request blood units.");
    }

    const request = await ctx.db.get(args.requestId);
    if (!request || request.hospitalId !== hospital._id) {
      throw new Error("Blood request not found.");
    }

    const bank = await ctx.db.get(args.bloodBankId);
    if (!bank || bank.verificationStatus !== "verified") {
      throw new Error("Selected blood bank is not verified.");
    }

    const inv = await ctx.db.get(args.inventoryId);
    if (!inv || inv.bloodBankId !== bank._id) {
      throw new Error("Inventory item not found.");
    }
    if (args.units < 1 || args.units > inv.availableUnits) {
      throw new Error("Requested units exceed currently reported stock.");
    }

    const duplicate = await ctx.db
      .query("bloodReservations")
      .withIndex("by_request_bank_inventory", (q) =>
        q
          .eq("requestId", request._id)
          .eq("bloodBankId", bank._id)
          .eq("inventoryId", inv._id)
      )
      .first();
    if (
      duplicate &&
      ["requested", "accepted", "reserved"].includes(duplicate.status)
    ) {
      throw new Error(
        "A reservation request for this blood item is already active."
      );
    }

    const now = Date.now();
    const reservationId = await ctx.db.insert("bloodReservations", {
      requestId: request._id,
      hospitalId: hospital._id,
      bloodBankId: bank._id,
      inventoryId: inv._id,
      bloodGroup: inv.bloodGroup,
      component: inv.component,
      units: args.units,
      status: "requested",
      notes: args.notes?.trim() || undefined,
      createdAt: now,
      updatedAt: now,
    });

    await sendDedupedNotification(ctx, {
      recipientUserId: bank.userId,
      type: "request_update",
      title: `Incoming Hospital Request (${inv.bloodGroup})`,
      message: `${hospital.hospitalName} requested ${args.units} unit(s) of ${inv.bloodGroup} ${inv.component} (${request.urgency}).`,
      relatedRequestId: request._id,
      relatedBloodBankId: bank._id,
      urgency: request.urgency,
      dedupeKey: `bank_req_${reservationId}`,
    });

    return { reservationId };
  },
});

export const updateHospitalProfile = mutation({
  args: {
    sessionToken: v.string(),
    hospitalName: v.string(),
    representativeName: v.string(),
    phone: v.string(),
    address: v.string(),
    city: v.string(),
    latitude: v.number(),
    longitude: v.number(),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx, args.sessionToken, ["hospital"]);
    const hospital = await ctx.db
      .query("hospitals")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .first();
    if (!hospital) throw new Error("Hospital profile not found.");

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

    await ctx.db.patch(hospital._id, {
      hospitalName: args.hospitalName.trim(),
      representativeName: args.representativeName.trim(),
      phone: args.phone.trim(),
      address: args.address.trim(),
      city: args.city.trim(),
      latitude: args.latitude,
      longitude: args.longitude,
      updatedAt: now,
    });

    return { success: true };
  },
});
