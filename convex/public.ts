import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import {
  bloodComponentValidator,
  bloodGroupValidator,
} from "./schema";
import {
  ALL_BLOOD_GROUPS,
  enforceRateLimit,
  haversineDistanceKm,
} from "./lib/utils";

export const getBloodGroupAvailability = query({
  args: {},
  handler: async (ctx) => {
    const [donors, consents, verifiedBanks, inventoryRows] = await Promise.all([
      ctx.db.query("donorProfiles").collect(),
      ctx.db.query("consentRecords").collect(),
      ctx.db
        .query("bloodBanks")
        .withIndex("by_verificationStatus", (q) =>
          q.eq("verificationStatus", "verified")
        )
        .collect(),
      ctx.db.query("bloodInventory").collect(),
    ]);

    const requestConsentUsers = new Set(
      consents
        .filter((c) => c.consentType === "donation_requests" && c.granted)
        .map((c) => c.userId)
    );

    const verifiedBankIds = new Set(verifiedBanks.map((b) => b._id));

    const donorCounts = new Map<string, number>();
    const unitCounts = new Map<string, number>();

    for (const bg of ALL_BLOOD_GROUPS) {
      donorCounts.set(bg, 0);
      unitCounts.set(bg, 0);
    }

    for (const d of donors) {
      if (
        d.willingToDonate &&
        d.isAvailable &&
        requestConsentUsers.has(d.userId)
      ) {
        donorCounts.set(d.bloodGroup, (donorCounts.get(d.bloodGroup) ?? 0) + 1);
      }
    }

    for (const inv of inventoryRows) {
      if (!verifiedBankIds.has(inv.bloodBankId)) continue;
      unitCounts.set(
        inv.bloodGroup,
        (unitCounts.get(inv.bloodGroup) ?? 0) + Math.max(0, inv.availableUnits)
      );
    }

    return ALL_BLOOD_GROUPS.map((bloodGroup) => {
      const availableDonors = donorCounts.get(bloodGroup) ?? 0;
      const reportedUnits = unitCounts.get(bloodGroup) ?? 0;

      let status: "Available" | "Low Stock" | "Out of Stock" = "Out of Stock";
      if (reportedUnits >= 10 || (reportedUnits === 0 && availableDonors > 0)) {
        status = reportedUnits > 0 || availableDonors > 0 ? "Available" : "Out of Stock";
      } else if (reportedUnits > 0) {
        status = "Low Stock";
      }

      return {
        bloodGroup,
        availableDonors,
        reportedUnits,
        status,
      };
    });
  },
});

export const getPlatformStats = query({
  args: {},
  handler: async (ctx) => {
    const [
      donors,
      verifiedHospitals,
      verifiedBanks,
      inventory,
      requests,
      donations,
      camps,
    ] = await Promise.all([
      ctx.db.query("donorProfiles").collect(),
      ctx.db
        .query("hospitals")
        .withIndex("by_verificationStatus", (q) =>
          q.eq("verificationStatus", "verified")
        )
        .collect(),
      ctx.db
        .query("bloodBanks")
        .withIndex("by_verificationStatus", (q) =>
          q.eq("verificationStatus", "verified")
        )
        .collect(),
      ctx.db.query("bloodInventory").collect(),
      ctx.db.query("bloodRequests").collect(),
      ctx.db
        .query("donations")
        .withIndex("by_status", (q) => q.eq("status", "verified"))
        .collect(),
      ctx.db
        .query("donationCamps")
        .withIndex("by_status", (q) => q.eq("status", "upcoming"))
        .collect(),
    ]);

    const verifiedBankIds = new Set(verifiedBanks.map((b) => b._id));
    const totalAvailableUnits = inventory
      .filter((row) => verifiedBankIds.has(row.bloodBankId))
      .reduce((sum, row) => sum + Math.max(0, row.availableUnits), 0);

    const activeDonors = donors.filter(
      (d) => d.willingToDonate && d.isAvailable
    ).length;
    const fulfilledRequests = requests.filter(
      (r) => r.status === "Fulfilled"
    ).length;
    const activeRequests = requests.filter((r) =>
      ["Active", "Donor Accepted", "Donation Scheduled"].includes(r.status)
    ).length;

    return {
      totalRegisteredDonors: donors.length,
      availableDonors: activeDonors,
      verifiedHospitals: verifiedHospitals.length,
      verifiedBloodBanks: verifiedBanks.length,
      totalAvailableUnits,
      fulfilledRequests,
      activeRequests,
      verifiedDonations: donations.length,
      upcomingCamps: camps.length,
    };
  },
});

export const searchPublicBloodBanks = query({
  args: {
    bloodGroup: v.optional(bloodGroupValidator),
    component: v.optional(bloodComponentValidator),
    city: v.optional(v.string()),
    category: v.optional(v.string()),
    onlyAvailable: v.optional(v.boolean()),
    userLat: v.optional(v.number()),
    userLng: v.optional(v.number()),
    radiusKm: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const banks = await ctx.db
      .query("bloodBanks")
      .withIndex("by_verificationStatus", (q) =>
        q.eq("verificationStatus", "verified")
      )
      .collect();

    const allInventory = await ctx.db.query("bloodInventory").collect();
    const invByBank = new Map<string, typeof allInventory>();
    for (const row of allInventory) {
      const list = invByBank.get(row.bloodBankId) ?? [];
      list.push(row);
      invByBank.set(row.bloodBankId, list);
    }

    const cityFilterRaw = args.city?.trim().toLowerCase();
    const cityFilter =
      cityFilterRaw === "bangalore" ? "bengaluru" : cityFilterRaw;
    const categoryFilter = args.category?.trim().toLowerCase();

    const results = banks
      .map((bank) => {
        const bankInv = invByBank.get(bank._id) ?? [];
        const matchingInv = bankInv.filter((item) => {
          if (args.bloodGroup && item.bloodGroup !== args.bloodGroup)
            return false;
          if (args.component && item.component !== args.component) return false;
          if (args.onlyAvailable && item.availableUnits <= 0) return false;
          return true;
        });

        const totalMatchingUnits = matchingInv.reduce(
          (sum, i) => sum + Math.max(0, i.availableUnits),
          0
        );
        const totalAllUnits = bankInv.reduce(
          (sum, i) => sum + Math.max(0, i.availableUnits),
          0
        );

        const distanceKm =
          typeof args.userLat === "number" && typeof args.userLng === "number"
            ? haversineDistanceKm(
                args.userLat,
                args.userLng,
                bank.latitude,
                bank.longitude
              )
            : null;

        return {
          _id: bank._id,
          bloodBankName: bank.bloodBankName,
          licenseNumber: bank.licenseNumber,
          phone: bank.phone,
          officialEmail: bank.officialEmail,
          address: bank.address,
          city: bank.city,
          latitude: bank.latitude,
          longitude: bank.longitude,
          operatingHours: bank.operatingHours,
          category: bank.category ?? "Licensed Blood Centre",
          portalClaimed: bank.portalClaimed ?? !bank.isDirectorySeeded,
          hasLiveInventory: bankInv.length > 0,
          sourceUrl: bank.sourceUrl ?? null,
          lastInventoryUpdate: bank.lastInventoryUpdate ?? null,
          distanceKm,
          totalAvailableUnits: totalAllUnits,
          matchingUnits: totalMatchingUnits,
          inventory: bankInv.map((i) => ({
            _id: i._id,
            bloodGroup: i.bloodGroup,
            component: i.component,
            availableUnits: i.availableUnits,
            reservedUnits: i.reservedUnits,
            expiryDate: i.expiryDate,
            status: i.status,
            updatedAt: i.updatedAt,
          })),
          matchingInventory: matchingInv.map((i) => ({
            _id: i._id,
            bloodGroup: i.bloodGroup,
            component: i.component,
            availableUnits: i.availableUnits,
            status: i.status,
          })),
        };
      })
      .filter((bank) => {
        if (cityFilter) {
          const bankCity = bank.city.toLowerCase();
          const normalizedBankCity =
            bankCity === "bangalore" ? "bengaluru" : bankCity;
          if (!normalizedBankCity.includes(cityFilter)) return false;
        }
        if (
          categoryFilter &&
          !bank.category.toLowerCase().includes(categoryFilter)
        ) {
          return false;
        }
        if (
          args.radiusKm &&
          bank.distanceKm !== null &&
          bank.distanceKm > args.radiusKm
        ) {
          return false;
        }
        if (args.onlyAvailable) {
          if (args.bloodGroup || args.component) {
            return bank.matchingUnits > 0;
          }
          return bank.totalAvailableUnits > 0;
        }
        return true;
      });

    results.sort((a, b) => {
      if (a.distanceKm !== null && b.distanceKm !== null) {
        return a.distanceKm - b.distanceKm;
      }
      if (a.totalAvailableUnits !== b.totalAvailableUnits) {
        return b.totalAvailableUnits - a.totalAvailableUnits;
      }
      return a.bloodBankName.localeCompare(b.bloodBankName);
    });

    return results;
  },
});

export const getPublicDonationCamps = query({
  args: {
    city: v.optional(v.string()),
    userLat: v.optional(v.number()),
    userLng: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const camps = await ctx.db.query("donationCamps").collect();
    const banks = await ctx.db.query("bloodBanks").collect();
    const bankMap = new Map(banks.map((b) => [b._id, b]));
    const cityFilterRaw = args.city?.trim().toLowerCase();
    const cityFilter =
      cityFilterRaw === "bangalore" ? "bengaluru" : cityFilterRaw;

    const filtered = camps.filter((c) => {
      if (c.status === "cancelled" || c.status === "completed") return false;
      const bank = bankMap.get(c.bloodBankId);
      if (!bank || bank.verificationStatus !== "verified") return false;
      if (cityFilter && !c.city.toLowerCase().includes(cityFilter)) {
        return false;
      }
      return true;
    });

    const resolved = await Promise.all(
      filtered.map(async (c) => {
        const bank = bankMap.get(c.bloodBankId);
        let bannerUrl = c.bannerUrl ?? null;
        if (c.bannerStorageId) {
          bannerUrl = (await ctx.storage.getUrl(c.bannerStorageId)) ?? bannerUrl;
        }
        const distanceKm =
          typeof args.userLat === "number" && typeof args.userLng === "number"
            ? haversineDistanceKm(
                args.userLat,
                args.userLng,
                c.latitude,
                c.longitude
              )
            : null;
        return {
          ...c,
          bannerUrl,
          bloodBankName: bank?.bloodBankName ?? c.organizerName,
          distanceKm,
        };
      })
    );

    resolved.sort((a, b) => a.campDate.localeCompare(b.campDate));
    return resolved;
  },
});

export const getVerifiedHospitalsDirectory = query({
  args: {},
  handler: async (ctx) => {
    const hospitals = await ctx.db
      .query("hospitals")
      .withIndex("by_verificationStatus", (q) =>
        q.eq("verificationStatus", "verified")
      )
      .collect();

    return hospitals
      .map((h) => ({
        _id: h._id,
        hospitalName: h.hospitalName,
        city: h.city,
        address: h.address,
        phone: h.phone,
        latitude: h.latitude,
        longitude: h.longitude,
        category: h.category ?? "Hospital",
        portalClaimed: h.portalClaimed ?? !h.isDirectorySeeded,
      }))
      .sort((a, b) => a.hospitalName.localeCompare(b.hospitalName));
  },
});

export const submitContactMessage = mutation({
  args: {
    name: v.string(),
    email: v.string(),
    subject: v.string(),
    message: v.string(),
  },
  handler: async (ctx, args) => {
    const email = args.email.trim().toLowerCase();
    await enforceRateLimit(ctx, `contact:${email}`, 3, 1000 * 60 * 10);

    if (args.name.trim().length < 2) {
      throw new Error("Please enter your name.");
    }
    if (!email.includes("@")) {
      throw new Error("Please enter a valid email address.");
    }
    if (args.message.trim().length < 10) {
      throw new Error("Message must be at least 10 characters.");
    }

    const id = await ctx.db.insert("contactMessages", {
      name: args.name.trim(),
      email,
      subject: args.subject.trim() || "General Inquiry",
      message: args.message.trim(),
      createdAt: Date.now(),
    });

    return { id, success: true };
  },
});
