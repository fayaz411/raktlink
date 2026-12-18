import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import {
  bloodComponentValidator,
  bloodGroupValidator,
  urgencyValidator,
} from "./schema";
import {
  enforceRateLimit,
  haversineDistanceKm,
  recordAuditLog,
  requireUser,
  roundApproxCoord,
  sendDedupedNotification,
} from "./lib/utils";

export const getDonorDashboard = query({
  args: {
    sessionToken: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx, args.sessionToken, ["donor"]);
    const profile = await ctx.db
      .query("donorProfiles")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .first();

    if (!profile) {
      throw new Error("Donor profile not found.");
    }

    const consents = await ctx.db
      .query("consentRecords")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .collect();
    const consentMap = new Map(consents.map((c) => [c.consentType, c.granted]));

    const [
      myRequests,
      myResponses,
      allRequests,
      donations,
      banks,
      inventory,
      camps,
    ] = await Promise.all([
      ctx.db
        .query("bloodRequests")
        .withIndex("by_createdByUserId", (q) => q.eq("createdByUserId", user._id))
        .collect(),
      ctx.db
        .query("donorResponses")
        .withIndex("by_donorUserId", (q) => q.eq("donorUserId", user._id))
        .collect(),
      ctx.db.query("bloodRequests").collect(),
      ctx.db
        .query("donations")
        .withIndex("by_donorUserId", (q) => q.eq("donorUserId", user._id))
        .collect(),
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
    ]);

    const responseByRequestId = new Map(
      myResponses.map((r) => [r.requestId, r])
    );

    const now = Date.now();
    const hasRequestConsent = consentMap.get("donation_requests") === true;

    // Incoming alerts: either donor already responded, or request is active/accepted/scheduled,
    // verified by hospital, matches donor blood group, donor is opted-in & available, and within search radius
    const incomingAlerts = allRequests
      .filter((req) => {
        const existingResp = responseByRequestId.get(req._id);
        if (existingResp) return true;
        if (!hasRequestConsent || !profile.willingToDonate || !profile.isAvailable)
          return false;
        if (!req.verifiedByHospital) return false;
        if (
          !["Active", "Donor Accepted", "Donation Scheduled"].includes(
            req.status
          )
        )
          return false;
        if (req.expiresAt < now) return false;
        if (req.createdByUserId === user._id) return false;
        if (req.bloodGroup !== profile.bloodGroup) return false;

        if (
          typeof profile.latitude === "number" &&
          typeof profile.longitude === "number"
        ) {
          const dist = haversineDistanceKm(
            profile.latitude,
            profile.longitude,
            req.hospitalLatitude,
            req.hospitalLongitude
          );
          return dist <= req.searchRadiusKm;
        }
        return (
          req.hospitalCity.toLowerCase() === profile.city.toLowerCase()
        );
      })
      .map((req) => {
        const resp = responseByRequestId.get(req._id) ?? null;
        const distanceKm =
          typeof profile.latitude === "number" &&
          typeof profile.longitude === "number"
            ? haversineDistanceKm(
                profile.latitude,
                profile.longitude,
                req.hospitalLatitude,
                req.hospitalLongitude
              )
            : null;
        const accepted =
          resp &&
          ["accepted", "scheduled", "completed"].includes(resp.status);

        return {
          _id: req._id,
          bloodGroup: req.bloodGroup,
          component: req.component,
          unitsRequired: req.unitsRequired,
          urgency: req.urgency,
          requiredDateTime: req.requiredDateTime,
          hospitalName: req.hospitalName,
          hospitalCity: req.hospitalCity,
          status: req.status,
          distanceKm,
          response: resp,
          // Only reveal verified hospital address, contact & directions after donor accepts
          verifiedCentreDetails: accepted
            ? {
                hospitalAddress: req.hospitalAddress,
                hospitalLatitude: req.hospitalLatitude,
                hospitalLongitude: req.hospitalLongitude,
                contactPerson: req.contactPerson,
                contactNumber: req.contactNumber,
                donationInstructions:
                  resp?.donationInstructions ??
                  req.additionalInfo ??
                  "Please bring a valid government photo ID and report to the hospital blood bank reception for medical screening and compatibility testing.",
              }
            : null,
        };
      })
      .sort((a, b) => {
        const order = { Critical: 0, Urgent: 1, Normal: 2 };
        return order[a.urgency] - order[b.urgency];
      });

    const invByBank = new Map<string, typeof inventory>();
    for (const row of inventory) {
      const list = invByBank.get(row.bloodBankId) ?? [];
      list.push(row);
      invByBank.set(row.bloodBankId, list);
    }

    const nearbyBloodBanks = banks
      .map((b) => {
        const bankInv = invByBank.get(b._id) ?? [];
        const distanceKm =
          typeof profile.latitude === "number" &&
          typeof profile.longitude === "number"
            ? haversineDistanceKm(
                profile.latitude,
                profile.longitude,
                b.latitude,
                b.longitude
              )
            : null;
        return {
          ...b,
          distanceKm,
          totalUnits: bankInv.reduce(
            (sum, item) => sum + Math.max(0, item.availableUnits),
            0
          ),
          matchingGroupUnits: bankInv
            .filter((i) => i.bloodGroup === profile.bloodGroup)
            .reduce((sum, item) => sum + Math.max(0, item.availableUnits), 0),
        };
      })
      .sort((a, b) => {
        if (a.distanceKm !== null && b.distanceKm !== null)
          return a.distanceKm - b.distanceKm;
        return b.totalUnits - a.totalUnits;
      });

    const verifiedDonations = donations.filter((d) => d.status === "verified");

    return {
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        city: user.city,
        address: user.address,
        verifiedEmail: user.verifiedEmail,
        verifiedPhone: user.verifiedPhone,
      },
      profile,
      consents,
      incomingAlerts,
      myRequests: myRequests.sort((a, b) => b.createdAt - a.createdAt),
      donations: donations.sort((a, b) =>
        b.donationDate.localeCompare(a.donationDate)
      ),
      totalVerifiedDonations: verifiedDonations.length,
      nearbyBloodBanks,
      upcomingCamps: camps.sort((a, b) =>
        a.campDate.localeCompare(b.campDate)
      ),
    };
  },
});

export const toggleDonorAvailability = mutation({
  args: {
    sessionToken: v.string(),
    isAvailable: v.boolean(),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx, args.sessionToken, ["donor"]);
    const profile = await ctx.db
      .query("donorProfiles")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .first();

    if (!profile) throw new Error("Donor profile not found.");

    if (args.isAvailable) {
      const consent = await ctx.db
        .query("consentRecords")
        .withIndex("by_user_type", (q) =>
          q.eq("userId", user._id).eq("consentType", "donation_requests")
        )
        .first();
      if (!consent?.granted) {
        throw new Error(
          "Please grant consent to receive donation requests in Settings before marking yourself available."
        );
      }
      if (!profile.willingToDonate) {
        await ctx.db.patch(profile._id, {
          willingToDonate: true,
          isAvailable: true,
          updatedAt: Date.now(),
        });
      } else {
        await ctx.db.patch(profile._id, {
          isAvailable: true,
          updatedAt: Date.now(),
        });
      }
    } else {
      await ctx.db.patch(profile._id, {
        isAvailable: false,
        updatedAt: Date.now(),
      });
    }

    await recordAuditLog(ctx, {
      actorUserId: user._id,
      actorRole: "donor",
      action: "toggle_donor_availability",
      targetType: "donorProfiles",
      targetId: profile._id,
      summary: `Donor availability set to ${args.isAvailable ? "Available" : "Unavailable"}`,
    });

    return { isAvailable: args.isAvailable };
  },
});

export const updateDonorProfileAndConsents = mutation({
  args: {
    sessionToken: v.string(),
    name: v.string(),
    phone: v.string(),
    city: v.string(),
    address: v.string(),
    lastDonationDate: v.optional(v.string()),
    willingToDonate: v.boolean(),
    latitude: v.optional(v.number()),
    longitude: v.optional(v.number()),
    consentDonationRequests: v.boolean(),
    consentContactSharing: v.boolean(),
    consentLocationAccess: v.boolean(),
    consentWebPush: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx, args.sessionToken, ["donor"]);
    const profile = await ctx.db
      .query("donorProfiles")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .first();

    if (!profile) throw new Error("Donor profile not found.");

    const now = Date.now();
    const lat = args.consentLocationAccess
      ? args.latitude ?? profile.latitude
      : undefined;
    const lon = args.consentLocationAccess
      ? args.longitude ?? profile.longitude
      : undefined;

    await ctx.db.patch(user._id, {
      name: args.name.trim(),
      phone: args.phone.trim(),
      city: args.city.trim(),
      address: args.address.trim(),
      latitude: lat,
      longitude: lon,
      updatedAt: now,
    });

    await ctx.db.patch(profile._id, {
      city: args.city.trim(),
      lastDonationDate: args.lastDonationDate?.trim() || undefined,
      willingToDonate: args.willingToDonate,
      isAvailable:
        args.willingToDonate && args.consentDonationRequests
          ? profile.isAvailable
          : false,
      latitude: lat,
      longitude: lon,
      approxLatitude: roundApproxCoord(lat),
      approxLongitude: roundApproxCoord(lon),
      updatedAt: now,
    });

    const updates: Array<{
      type:
        | "donation_requests"
        | "contact_sharing"
        | "location_access"
        | "web_push";
      granted: boolean;
    }> = [
      { type: "donation_requests", granted: args.consentDonationRequests },
      { type: "contact_sharing", granted: args.consentContactSharing },
      { type: "location_access", granted: args.consentLocationAccess },
    ];
    if (typeof args.consentWebPush === "boolean") {
      updates.push({ type: "web_push", granted: args.consentWebPush });
    }

    for (const item of updates) {
      const existing = await ctx.db
        .query("consentRecords")
        .withIndex("by_user_type", (q) =>
          q.eq("userId", user._id).eq("consentType", item.type)
        )
        .first();
      if (existing) {
        await ctx.db.patch(existing._id, {
          granted: item.granted,
          grantedAt: item.granted ? now : existing.grantedAt,
          revokedAt: item.granted ? undefined : now,
        });
      } else {
        await ctx.db.insert("consentRecords", {
          userId: user._id,
          consentType: item.type,
          granted: item.granted,
          grantedAt: now,
        });
      }
    }

    await recordAuditLog(ctx, {
      actorUserId: user._id,
      actorRole: "donor",
      action: "update_donor_profile",
      targetType: "donorProfiles",
      targetId: profile._id,
      summary: "Updated donor profile and consent preferences",
    });

    return { success: true };
  },
});

export const submitUserBloodRequest = mutation({
  args: {
    sessionToken: v.string(),
    hospitalId: v.id("hospitals"),
    bloodGroup: bloodGroupValidator,
    component: bloodComponentValidator,
    unitsRequired: v.number(),
    urgency: urgencyValidator,
    requiredDateTime: v.string(),
    contactPerson: v.string(),
    contactNumber: v.string(),
    additionalInfo: v.optional(v.string()),
    searchRadiusKm: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx, args.sessionToken, ["donor"]);
    await enforceRateLimit(ctx, `user_req:${user._id}`, 5, 1000 * 60 * 10);

    if (args.unitsRequired < 1 || args.unitsRequired > 20) {
      throw new Error("Units required must be between 1 and 20.");
    }

    const hospital = await ctx.db.get(args.hospitalId);
    if (!hospital || hospital.verificationStatus !== "verified") {
      throw new Error(
        "Please select a verified hospital to verify and process your blood request."
      );
    }

    const now = Date.now();
    const radius = [5, 10, 25, 50].includes(args.searchRadiusKm ?? 25)
      ? (args.searchRadiusKm ?? 25)
      : 25;

    const requestId = await ctx.db.insert("bloodRequests", {
      createdByUserId: user._id,
      hospitalId: hospital._id,
      submittedByRole: "donor",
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
      status: "Pending",
      verifiedByHospital: false,
      expiresAt: now + 1000 * 60 * 60 * 48,
      createdAt: now,
      updatedAt: now,
    });

    await sendDedupedNotification(ctx, {
      recipientUserId: hospital.userId,
      type: "request_update",
      title: `New Blood Request Pending Verification (${args.bloodGroup})`,
      message: `${args.unitsRequired} unit(s) of ${args.bloodGroup} ${args.component} requested by ${args.contactPerson.trim()} (${args.urgency}). Verify to alert nearby donors.`,
      relatedRequestId: requestId,
      urgency: args.urgency,
      dedupeKey: `pending_verify_${requestId}`,
    });

    await recordAuditLog(ctx, {
      actorUserId: user._id,
      actorRole: "donor",
      action: "submit_blood_request",
      targetType: "bloodRequests",
      targetId: requestId,
      summary: `Submitted ${args.urgency} request for ${args.unitsRequired}u ${args.bloodGroup} via ${hospital.hospitalName}`,
    });

    return { requestId };
  },
});

export const respondToBloodRequest = mutation({
  args: {
    sessionToken: v.string(),
    requestId: v.id("bloodRequests"),
    decision: v.union(v.literal("accepted"), v.literal("declined")),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx, args.sessionToken, ["donor"]);
    const profile = await ctx.db
      .query("donorProfiles")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .first();
    if (!profile) throw new Error("Donor profile not found.");

    const request = await ctx.db.get(args.requestId);
    if (!request) throw new Error("Blood request not found.");

    if (["Fulfilled", "Cancelled", "Expired"].includes(request.status)) {
      throw new Error(
        `This blood request is already ${request.status.toLowerCase()}.`
      );
    }
    if (!request.verifiedByHospital) {
      throw new Error("This request is awaiting hospital verification.");
    }

    const existing = await ctx.db
      .query("donorResponses")
      .withIndex("by_request_donor", (q) =>
        q.eq("requestId", request._id).eq("donorUserId", user._id)
      )
      .first();

    const distanceKm =
      typeof profile.latitude === "number" &&
      typeof profile.longitude === "number"
        ? haversineDistanceKm(
            profile.latitude,
            profile.longitude,
            request.hospitalLatitude,
            request.hospitalLongitude
          )
        : 0;

    const now = Date.now();
    if (existing) {
      await ctx.db.patch(existing._id, {
        status: args.decision,
        distanceKm,
        updatedAt: now,
      });
    } else {
      await ctx.db.insert("donorResponses", {
        requestId: request._id,
        donorUserId: user._id,
        donorProfileId: profile._id,
        status: args.decision,
        distanceKm,
        donationCenterName: request.hospitalName,
        donationInstructions:
          request.additionalInfo ??
          "Report to the hospital blood bank desk with valid government ID. Final eligibility will be screened by medical staff.",
        respondedAt: now,
        updatedAt: now,
      });
    }

    const hospital = await ctx.db.get(request.hospitalId);

    if (args.decision === "accepted") {
      if (request.status === "Active") {
        await ctx.db.patch(request._id, {
          status: "Donor Accepted",
          updatedAt: now,
        });
      }

      if (hospital) {
        await sendDedupedNotification(ctx, {
          recipientUserId: hospital.userId,
          type: "donor_accepted",
          title: `Donor Accepted (${request.bloodGroup})`,
          message: `${user.name} (${profile.bloodGroup}, ~${distanceKm} km away) accepted your ${request.urgency} blood request.`,
          relatedRequestId: request._id,
          urgency: request.urgency,
          dedupeKey: `donor_acc_${request._id}_${user._id}`,
        });
      }
    } else if (hospital) {
      await sendDedupedNotification(ctx, {
        recipientUserId: hospital.userId,
        type: "donor_declined",
        title: `Donor Declined (${request.bloodGroup})`,
        message: `A donor declined the ${request.bloodGroup} request at ${request.hospitalName}.`,
        relatedRequestId: request._id,
        dedupeKey: `donor_dec_${request._id}_${user._id}`,
      });
    }

    await recordAuditLog(ctx, {
      actorUserId: user._id,
      actorRole: "donor",
      action: `donor_${args.decision}_request`,
      targetType: "bloodRequests",
      targetId: request._id,
      summary: `Donor ${args.decision} request ${request._id}`,
    });

    return { status: args.decision };
  },
});
