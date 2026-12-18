import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const bloodGroupValidator = v.union(
  v.literal("A+"),
  v.literal("A-"),
  v.literal("B+"),
  v.literal("B-"),
  v.literal("AB+"),
  v.literal("AB-"),
  v.literal("O+"),
  v.literal("O-")
);

export const bloodComponentValidator = v.union(
  v.literal("Whole Blood"),
  v.literal("Packed Red Blood Cells"),
  v.literal("Plasma"),
  v.literal("Platelets")
);

export const roleValidator = v.union(
  v.literal("donor"),
  v.literal("hospital"),
  v.literal("blood_bank"),
  v.literal("admin")
);

export const urgencyValidator = v.union(
  v.literal("Normal"),
  v.literal("Urgent"),
  v.literal("Critical")
);

export const requestStatusValidator = v.union(
  v.literal("Pending"),
  v.literal("Active"),
  v.literal("Donor Accepted"),
  v.literal("Donation Scheduled"),
  v.literal("Fulfilled"),
  v.literal("Cancelled"),
  v.literal("Expired")
);

export default defineSchema({
  users: defineTable({
    name: v.string(),
    email: v.string(),
    phone: v.string(),
    passwordHash: v.string(),
    passwordSalt: v.string(),
    role: roleValidator,
    city: v.string(),
    address: v.string(),
    latitude: v.optional(v.number()),
    longitude: v.optional(v.number()),
    verifiedEmail: v.boolean(),
    verifiedPhone: v.boolean(),
    accountStatus: v.union(
      v.literal("active"),
      v.literal("pending"),
      v.literal("suspended")
    ),
    isDemo: v.optional(v.boolean()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_email", ["email"])
    .index("by_phone", ["phone"])
    .index("by_role", ["role"])
    .index("by_city", ["city"])
    .index("by_role_status", ["role", "accountStatus"]),

  donorProfiles: defineTable({
    userId: v.id("users"),
    dateOfBirth: v.string(),
    bloodGroup: bloodGroupValidator,
    lastDonationDate: v.optional(v.string()),
    willingToDonate: v.boolean(),
    isAvailable: v.boolean(),
    city: v.string(),
    latitude: v.optional(v.number()),
    longitude: v.optional(v.number()),
    approxLatitude: v.optional(v.number()),
    approxLongitude: v.optional(v.number()),
    totalCompletedDonations: v.number(),
    medicalDisclaimerAccepted: v.boolean(),
    updatedAt: v.number(),
  })
    .index("by_userId", ["userId"])
    .index("by_bloodGroup", ["bloodGroup"])
    .index("by_bloodGroup_available", ["bloodGroup", "isAvailable"])
    .index("by_city", ["city"]),

  hospitals: defineTable({
    userId: v.id("users"),
    hospitalName: v.string(),
    licenseNumber: v.string(),
    representativeName: v.string(),
    officialEmail: v.string(),
    phone: v.string(),
    address: v.string(),
    city: v.string(),
    latitude: v.number(),
    longitude: v.number(),
    verificationStatus: v.union(
      v.literal("pending"),
      v.literal("verified"),
      v.literal("rejected")
    ),
    rejectionReason: v.optional(v.string()),
    verifiedBy: v.optional(v.id("users")),
    verifiedAt: v.optional(v.number()),
    isDemo: optionalBoolean(),
    isDirectorySeeded: optionalBoolean(),
    portalClaimed: optionalBoolean(),
    category: v.optional(v.string()),
    sourceUrl: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_userId", ["userId"])
    .index("by_verificationStatus", ["verificationStatus"])
    .index("by_city", ["city"]),

  bloodBanks: defineTable({
    userId: v.id("users"),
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
    verificationStatus: v.union(
      v.literal("pending"),
      v.literal("verified"),
      v.literal("rejected")
    ),
    rejectionReason: v.optional(v.string()),
    verifiedBy: v.optional(v.id("users")),
    verifiedAt: v.optional(v.number()),
    lastInventoryUpdate: optionalNumber(),
    isDemo: optionalBoolean(),
    isDirectorySeeded: optionalBoolean(),
    portalClaimed: optionalBoolean(),
    category: v.optional(v.string()),
    sourceUrl: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_userId", ["userId"])
    .index("by_verificationStatus", ["verificationStatus"])
    .index("by_city", ["city"]),

  bloodInventory: defineTable({
    bloodBankId: v.id("bloodBanks"),
    bloodGroup: bloodGroupValidator,
    component: bloodComponentValidator,
    availableUnits: v.number(),
    reservedUnits: v.number(),
    issuedUnits: v.number(),
    expiryDate: v.string(),
    lowStockThreshold: v.number(),
    status: v.union(
      v.literal("available"),
      v.literal("low_stock"),
      v.literal("out_of_stock")
    ),
    updatedBy: v.id("users"),
    updatedAt: v.number(),
  })
    .index("by_bloodBankId", ["bloodBankId"])
    .index("by_bloodGroup", ["bloodGroup"])
    .index("by_bloodBank_group_component", [
      "bloodBankId",
      "bloodGroup",
      "component",
    ])
    .index("by_status", ["status"]),

  bloodRequests: defineTable({
    createdByUserId: v.id("users"),
    hospitalId: v.id("hospitals"),
    submittedByRole: v.union(v.literal("donor"), v.literal("hospital")),
    bloodGroup: bloodGroupValidator,
    component: bloodComponentValidator,
    unitsRequired: v.number(),
    urgency: urgencyValidator,
    requiredDateTime: v.string(),
    hospitalName: v.string(),
    hospitalAddress: v.string(),
    hospitalCity: v.string(),
    hospitalLatitude: v.number(),
    hospitalLongitude: v.number(),
    contactPerson: v.string(),
    contactNumber: v.string(),
    additionalInfo: v.optional(v.string()),
    searchRadiusKm: v.number(),
    status: requestStatusValidator,
    verifiedByHospital: v.boolean(),
    isFlagged: v.optional(v.boolean()),
    flagReason: v.optional(v.string()),
    expiresAt: v.number(),
    createdAt: numberValidator(),
    updatedAt: numberValidator(),
  })
    .index("by_hospitalId", ["hospitalId"])
    .index("by_status", ["status"])
    .index("by_bloodGroup_status", ["bloodGroup", "status"])
    .index("by_createdByUserId", ["createdByUserId"])
    .index("by_urgency", ["urgency"]),

  donorResponses: defineTable({
    requestId: v.id("bloodRequests"),
    donorUserId: v.id("users"),
    donorProfileId: v.id("donorProfiles"),
    status: v.union(
      v.literal("pending"),
      v.literal("accepted"),
      v.literal("declined"),
      v.literal("scheduled"),
      v.literal("completed"),
      v.literal("cancelled")
    ),
    distanceKm: v.number(),
    scheduledAt: v.optional(v.string()),
    donationCenterName: v.optional(v.string()),
    donationInstructions: v.optional(v.string()),
    respondedAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_requestId", ["requestId"])
    .index("by_donorUserId", ["donorUserId"])
    .index("by_request_donor", ["requestId", "donorUserId"]),

  bloodReservations: defineTable({
    requestId: v.id("bloodRequests"),
    hospitalId: v.id("hospitals"),
    bloodBankId: v.id("bloodBanks"),
    inventoryId: v.id("bloodInventory"),
    bloodGroup: bloodGroupValidator,
    component: bloodComponentValidator,
    units: v.number(),
    status: v.union(
      v.literal("requested"),
      v.literal("accepted"),
      v.literal("reserved"),
      v.literal("issued"),
      v.literal("declined"),
      v.literal("cancelled")
    ),
    notes: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_requestId", ["requestId"])
    .index("by_bloodBankId", ["bloodBankId"])
    .index("by_hospitalId", ["hospitalId"])
    .index("by_request_bank_inventory", [
      "requestId",
      "bloodBankId",
      "inventoryId",
    ]),

  donations: defineTable({
    donorUserId: v.id("users"),
    donorProfileId: v.id("donorProfiles"),
    requestId: v.optional(v.id("bloodRequests")),
    hospitalId: v.optional(v.id("hospitals")),
    bloodBankId: optionalId("bloodBanks"),
    facilityName: v.string(),
    bloodGroup: bloodGroupValidator,
    component: bloodComponentValidator,
    units: v.number(),
    donationDate: v.string(),
    status: v.union(
      v.literal("scheduled"),
      v.literal("verified"),
      v.literal("deferred"),
      v.literal("cancelled")
    ),
    verifiedByUserId: v.optional(v.id("users")),
    notes: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_donorUserId", ["donorUserId"])
    .index("by_hospitalId", ["hospitalId"])
    .index("by_bloodBankId", ["bloodBankId"])
    .index("by_status", ["status"]),

  donationCamps: defineTable({
    bloodBankId: v.id("bloodBanks"),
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
    bannerUrl: v.optional(v.string()),
    status: v.union(
      v.literal("upcoming"),
      v.literal("ongoing"),
      v.literal("completed"),
      v.literal("cancelled")
    ),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_bloodBankId", ["bloodBankId"])
    .index("by_status", ["status"])
    .index("by_city", ["city"])
    .index("by_campDate", ["campDate"]),

  notifications: defineTable({
    recipientUserId: v.id("users"),
    type: v.union(
      v.literal("emergency_request"),
      v.literal("donor_accepted"),
      v.literal("donor_declined"),
      v.literal("request_update"),
      v.literal("inventory_update"),
      v.literal("camp_announcement"),
      v.literal("low_stock_alert"),
      v.literal("donation_confirmed"),
      v.literal("verification_update")
    ),
    title: v.string(),
    message: v.string(),
    relatedRequestId: v.optional(v.id("bloodRequests")),
    relatedBloodBankId: v.optional(v.id("bloodBanks")),
    relatedCampId: v.optional(v.id("donationCamps")),
    urgency: v.optional(urgencyValidator),
    dedupeKey: v.string(),
    isRead: v.boolean(),
    createdAt: v.number(),
  })
    .index("by_recipientUserId", ["recipientUserId"])
    .index("by_recipient_read", ["recipientUserId", "isRead"])
    .index("by_recipient_dedupe", ["recipientUserId", "dedupeKey"]),

  verificationDocuments: defineTable({
    ownerUserId: v.id("users"),
    entityType: v.union(v.literal("hospital"), v.literal("blood_bank")),
    hospitalId: v.optional(v.id("hospitals")),
    bloodBankId: v.optional(v.id("bloodBanks")),
    documentType: v.string(),
    fileName: v.string(),
    storageId: v.id("_storage"),
    status: v.union(
      v.literal("pending"),
      v.literal("approved"),
      v.literal("rejected")
    ),
    reviewedBy: v.optional(v.id("users")),
    reviewNotes: v.optional(v.string()),
    uploadedAt: v.number(),
  })
    .index("by_ownerUserId", ["ownerUserId"])
    .index("by_hospitalId", ["hospitalId"])
    .index("by_bloodBankId", ["bloodBankId"])
    .index("by_status", ["status"]),

  consentRecords: defineTable({
    userId: v.id("users"),
    consentType: v.union(
      v.literal("donation_requests"),
      v.literal("contact_sharing"),
      v.literal("location_access"),
      v.literal("web_push"),
      v.literal("medical_screening_ack")
    ),
    granted: v.boolean(),
    grantedAt: v.number(),
    revokedAt: v.optional(v.number()),
    ipOrDeviceNote: v.optional(v.string()),
  })
    .index("by_userId", ["userId"])
    .index("by_user_type", ["userId", "consentType"]),

  auditLogs: defineTable({
    actorUserId: v.optional(v.id("users")),
    actorRole: v.optional(v.string()),
    action: v.string(),
    targetType: v.string(),
    targetId: v.optional(v.string()),
    summary: v.string(),
    metadata: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_actorUserId", ["actorUserId"])
    .index("by_targetType", ["targetType"])
    .index("by_createdAt", ["createdAt"]),

  sessions: defineTable({
    userId: v.id("users"),
    tokenHash: v.string(),
    role: roleValidator,
    expiresAt: v.number(),
    createdAt: v.number(),
  })
    .index("by_tokenHash", ["tokenHash"])
    .index("by_userId", ["userId"]),

  verificationCodes: defineTable({
    email: v.string(),
    phone: v.string(),
    code: v.string(),
    verified: v.boolean(),
    expiresAt: v.number(),
    createdAt: v.number(),
  }).index("by_email", ["email"]),

  rateLimits: defineTable({
    key: v.string(),
    count: v.number(),
    windowStart: v.number(),
  }).index("by_key", ["key"]),

  contactMessages: defineTable({
    name: v.string(),
    email: v.string(),
    subject: v.string(),
    message: v.string(),
    createdAt: v.number(),
  }).index("by_createdAt", ["createdAt"]),
});

function optionalNumber() {
  return v.optional(v.number());
}

function numberValidator() {
  return v.number();
}

function optionalId<T extends "bloodBanks">(tableName: T) {
  return v.optional(v.id(tableName));
}

function optionalBoolean() {
  return v.optional(v.boolean());
}
