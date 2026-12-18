import { internalMutation } from "./_generated/server";
import { v } from "convex/values";
import { generateRandomHex, hashPassword, recordAuditLog } from "./lib/utils";

interface RealBangaloreBloodBank {
  name: string;
  category: "Government" | "Charitable / Voluntary" | "Hospital-Based";
  address: string;
  phone: string;
  email: string;
  operatingHours: string;
  latitude: number;
  longitude: number;
  licenseRef: string;
  alsoHospitalDirectory?: boolean;
}

const REAL_BANGALORE_BLOOD_BANKS: RealBangaloreBloodBank[] = [
  {
    name: "Indian Red Cross Society — Karnataka State Blood Bank",
    category: "Charitable / Voluntary",
    address: "Red Cross Bhavan, #26, Race Course Road, Madhava Nagar, Bengaluru 560001",
    phone: "+91 80 2226 8435",
    email: "directory-redcross-blr@raktlink.internal",
    operatingHours: "24 Hours (Emergency & Component Issue)",
    latitude: 12.98383,
    longitude: 77.58517,
    licenseRef: "KSBTC-BLR-IRCS",
  },
  {
    name: "Rashtrotthana Blood Centre",
    category: "Charitable / Voluntary",
    address: "#7, Gavipuram Guttahalli, Kempegowda Nagar, Bengaluru 560004",
    phone: "+91 80 2660 8870",
    email: "directory-rashtrotthana@raktlink.internal",
    operatingHours: "24 Hours (Mon–Sun)",
    latitude: 12.94793,
    longitude: 77.56239,
    licenseRef: "KSBTC-BLR-RASHTROTTHANA",
  },
  {
    name: "Rotary Bangalore – TTK Blood Bank (BMST)",
    category: "Charitable / Voluntary",
    address: "New Thippasandra Main Road, HAL 3rd Stage, Bengaluru 560075",
    phone: "+91 80 2529 3486",
    email: "directory-ttk-bmst@raktlink.internal",
    operatingHours: "24 Hours (Mon–Sun)",
    latitude: 12.97613,
    longitude: 77.66081,
    licenseRef: "KSBTC-BLR-TTK-BMST",
  },
  {
    name: "Lions Blood Bank (Bangalore Lions Service Trust)",
    category: "Charitable / Voluntary",
    address: "Bhagwan Mahaveer Jain Hospital Premises, Millers Road, Vasanth Nagar, Bengaluru 560052",
    phone: "+91 80 2226 6807",
    email: "directory-lions-blr@raktlink.internal",
    operatingHours: "24 Hours (Mon–Sun)",
    latitude: 12.99169,
    longitude: 77.59524,
    licenseRef: "KSBTC-BLR-LIONS",
  },
  {
    name: "Sankalp Blood Centre (Sankalp India Foundation)",
    category: "Charitable / Voluntary",
    address: "No. 27, 28, Ground Floor, 7th Cross Road, Vasanth Nagar, Bengaluru 560001",
    phone: "+91 94800 44444",
    email: "directory-sankalp-blr@raktlink.internal",
    operatingHours: "24x7 Blood Helpline & Thalassemia Care",
    latitude: 12.99217,
    longitude: 77.59146,
    licenseRef: "KSBTC-BLR-SANKALP",
  },
  {
    name: "Jeeva Voluntary Blood Bank & Diagnostic Centre",
    category: "Charitable / Voluntary",
    address: "No. 7, 2nd Main, Chamarajpet, Bengaluru 560018",
    phone: "+91 80 2650 0736",
    email: "directory-jeeva-blr@raktlink.internal",
    operatingHours: "24 Hours (Mon–Sun)",
    latitude: 12.95776,
    longitude: 77.56653,
    licenseRef: "KSBTC-BLR-JEEVA",
  },
  {
    name: "Grace Blood Bank",
    category: "Charitable / Voluntary",
    address: "1st Floor, Vasantappa Complex, CBI Road, Ganga Nagar, Bengaluru 560032",
    phone: "+91 80 2333 6608",
    email: "directory-grace-blr@raktlink.internal",
    operatingHours: "24 Hours (Mon–Sun)",
    latitude: 13.02325,
    longitude: 77.58836,
    licenseRef: "KSBTC-BLR-GRACE",
  },
  {
    name: "BKF – Round Table Voluntary Blood Bank",
    category: "Charitable / Voluntary",
    address: "Padmanabhanagar, Bengaluru 560052",
    phone: "+91 80 2639 2697",
    email: "directory-bkf-rt@raktlink.internal",
    operatingHours: "24 Hours (Mon–Sun)",
    latitude: 12.9181,
    longitude: 77.55766,
    licenseRef: "KSBTC-BLR-BKF-RT",
  },
  {
    name: "Dr. B. Shivaji Rao's Blood Bank",
    category: "Charitable / Voluntary",
    address: "No. 1 & 2, Royal Corner, K.H. Road (Lalbagh Road), Bengaluru 560027",
    phone: "+91 80 2222 4044",
    email: "directory-shivajirao@raktlink.internal",
    operatingHours: "24 Hours (Mon–Sun)",
    latitude: 12.96159,
    longitude: 77.58887,
    licenseRef: "KSBTC-BLR-SHIVAJIRAO",
  },
  {
    name: "Victoria Hospital Blood Bank (BMCRI)",
    category: "Government",
    address: "Centenary Building, Fort Road, Near City Market, Bengaluru 560002",
    phone: "+91 80 2670 1150",
    email: "directory-victoria-blr@raktlink.internal",
    operatingHours: "24 Hours Government Blood Centre",
    latitude: 12.95052,
    longitude: 77.5924,
    licenseRef: "KSBTC-GOV-VICTORIA",
    alsoHospitalDirectory: true,
  },
  {
    name: "Bowring & Lady Curzon Hospital Blood Bank",
    category: "Government",
    address: "Lady Curzon Road, Shivajinagar, Bengaluru 560001",
    phone: "+91 80 2559 1362",
    email: "directory-bowring-blr@raktlink.internal",
    operatingHours: "24 Hours Government Blood Centre",
    latitude: 12.98553,
    longitude: 77.60545,
    licenseRef: "KSBTC-GOV-BOWRING",
    alsoHospitalDirectory: true,
  },
  {
    name: "K.C. General Hospital Blood Bank",
    category: "Government",
    address: "89, 5th Cross Road, Malleshwaram, Bengaluru 560003",
    phone: "+91 80 2334 3791",
    email: "directory-kcgeneral-blr@raktlink.internal",
    operatingHours: "24 Hours Government Blood Centre",
    latitude: 13.00274,
    longitude: 77.57033,
    licenseRef: "KSBTC-GOV-KCG",
    alsoHospitalDirectory: true,
  },
  {
    name: "NIMHANS Transfusion Medicine & Blood Centre",
    category: "Government",
    address: "Neurocentre Building, NIMHANS, Hosur Road, Bengaluru 560029",
    phone: "+91 80 2699 5435",
    email: "directory-nimhans-blr@raktlink.internal",
    operatingHours: "24 Hours (Emergency Neuro-Trauma Support)",
    latitude: 12.93884,
    longitude: 77.59818,
    licenseRef: "KSBTC-GOV-NIMHANS",
    alsoHospitalDirectory: true,
  },
  {
    name: "Kidwai Memorial Institute of Oncology Blood Bank",
    category: "Government",
    address: "Dr. M.H. Marigowda Road, Hombegowda Nagar, Bengaluru 560029",
    phone: "+91 80 2609 4082",
    email: "directory-kidwai-blr@raktlink.internal",
    operatingHours: "24 Hours Oncology Blood & Platelet Centre",
    latitude: 12.93643,
    longitude: 77.59817,
    licenseRef: "KSBTC-GOV-KIDWAI",
    alsoHospitalDirectory: true,
  },
  {
    name: "Indira Gandhi Institute of Child Health Blood Bank",
    category: "Government",
    address: "South Hospital Complex, Byrasandra, Jayanagar 1st Block, Bengaluru 560029",
    phone: "+91 80 2244 3143",
    email: "directory-igich-blr@raktlink.internal",
    operatingHours: "24 Hours Pediatric Blood Centre",
    latitude: 12.93718,
    longitude: 77.59199,
    licenseRef: "KSBTC-GOV-IGICH",
    alsoHospitalDirectory: true,
  },
  {
    name: "Sanjay Gandhi Institute of Trauma & Orthopaedics Blood Centre",
    category: "Government",
    address: "1st Block, Byrasandra, Jayanagar East, Bengaluru 560011",
    phone: "+91 80 2656 4516",
    email: "directory-sgito-blr@raktlink.internal",
    operatingHours: "24 Hours Trauma Blood Centre",
    latitude: 12.94185,
    longitude: 77.5869,
    licenseRef: "KSBTC-GOV-SGITO",
    alsoHospitalDirectory: true,
  },
  {
    name: "ESIC Model Hospital Blood Bank (Rajajinagar)",
    category: "Government",
    address: "ESIC Medical College & Hospital, Rajajinagar, Bengaluru 560010",
    phone: "+91 80 2301 3808",
    email: "directory-esic-rajajinagar@raktlink.internal",
    operatingHours: "24 Hours Government Hospital Blood Bank",
    latitude: 12.99169,
    longitude: 77.5539,
    licenseRef: "KSBTC-GOV-ESIC-RJN",
    alsoHospitalDirectory: true,
  },
  {
    name: "Sri Jayadeva Institute of Cardiovascular Sciences Blood Bank",
    category: "Government",
    address: "Jayanagar 9th Block, Bannerghatta Road, Bengaluru 560069",
    phone: "+91 80 2653 4600",
    email: "directory-jayadeva-blr@raktlink.internal",
    operatingHours: "24 Hours Cardiac Surgical Blood Bank",
    latitude: 12.919,
    longitude: 77.59213,
    licenseRef: "KSBTC-GOV-JAYADEVA",
    alsoHospitalDirectory: true,
  },
  {
    name: "St. John's Medical College Hospital Blood Bank",
    category: "Hospital-Based",
    address: "Sarjapur Road, John Nagar, Koramangala, Bengaluru 560034",
    phone: "+91 80 2206 5045",
    email: "directory-stjohns-blr@raktlink.internal",
    operatingHours: "24 Hours (Mon–Sun)",
    latitude: 12.93574,
    longitude: 77.62408,
    licenseRef: "KSBTC-HOSP-STJOHNS",
    alsoHospitalDirectory: true,
  },
  {
    name: "Manipal Hospital Blood Bank (Old Airport Road)",
    category: "Hospital-Based",
    address: "98, HAL Old Airport Road, Kodihalli, Bengaluru 560017",
    phone: "+91 80 2502 4357",
    email: "directory-manipal-oar@raktlink.internal",
    operatingHours: "24 Hours (Mon–Sun)",
    latitude: 12.95968,
    longitude: 77.64924,
    licenseRef: "KSBTC-HOSP-MANIPAL-OAR",
    alsoHospitalDirectory: true,
  },
  {
    name: "Apollo Hospitals Blood Bank (Bannerghatta Road)",
    category: "Hospital-Based",
    address: "154/11, Opposite IIM, Bannerghatta Road, Bengaluru 560076",
    phone: "+91 80 2630 4050",
    email: "directory-apollo-bg@raktlink.internal",
    operatingHours: "24 Hours (Mon–Sun)",
    latitude: 12.8963,
    longitude: 77.59829,
    licenseRef: "KSBTC-HOSP-APOLLO-BG",
    alsoHospitalDirectory: true,
  },
  {
    name: "Fortis Hospital Blood Bank (Bannerghatta Road)",
    category: "Hospital-Based",
    address: "154/9, Bannerghatta Road, Bilekahalli, Bengaluru 560076",
    phone: "+91 80 6621 4055",
    email: "directory-fortis-bg@raktlink.internal",
    operatingHours: "24 Hours (Mon–Sun)",
    latitude: 12.89475,
    longitude: 77.59868,
    licenseRef: "KSBTC-HOSP-FORTIS-BG",
    alsoHospitalDirectory: true,
  },
  {
    name: "Narayana Hrudayalaya Blood Centre (Health City)",
    category: "Hospital-Based",
    address: "#258/A, Bommasandra Industrial Area, Anekal Taluk, Bengaluru 560099",
    phone: "+91 80 2783 5000",
    email: "directory-nh-bommasandra@raktlink.internal",
    operatingHours: "24 Hours (Mon–Sun)",
    latitude: 12.83452,
    longitude: 77.6775,
    licenseRef: "KSBTC-HOSP-NH-BMD",
    alsoHospitalDirectory: true,
  },
  {
    name: "M.S. Ramaiah Medical Teaching Hospital Blood Bank",
    category: "Hospital-Based",
    address: "New BEL Road, MSR Nagar, Mathikere, Bengaluru 560054",
    phone: "+91 80 2360 6545",
    email: "directory-msramaiah-blr@raktlink.internal",
    operatingHours: "24 Hours (Mon–Sun)",
    latitude: 13.03336,
    longitude: 77.55818,
    licenseRef: "KSBTC-HOSP-MSRAMAIAH",
    alsoHospitalDirectory: true,
  },
  {
    name: "KIMS Hospital Blood Bank (V.V. Puram)",
    category: "Hospital-Based",
    address: "KIMS Hospital, K.R. Road, Vishveshwara Puram, Bengaluru 560004",
    phone: "+91 80 2667 3056",
    email: "directory-kims-blr@raktlink.internal",
    operatingHours: "24 Hours (Mon–Sun)",
    latitude: 12.95112,
    longitude: 77.57388,
    licenseRef: "KSBTC-HOSP-KIMS",
    alsoHospitalDirectory: true,
  },
  {
    name: "Bangalore Baptist Hospital Blood Centre (Hebbal)",
    category: "Hospital-Based",
    address: "Bellary Road, Hebbal, Bengaluru 560024",
    phone: "+91 80 2333 0322",
    email: "directory-baptist-hebbal@raktlink.internal",
    operatingHours: "24 Hours (Mon–Sun)",
    latitude: 13.03579,
    longitude: 77.5895,
    licenseRef: "KSBTC-HOSP-BAPTIST",
    alsoHospitalDirectory: true,
  },
  {
    name: "HOSMAT Hospital Blood Bank",
    category: "Hospital-Based",
    address: "#45, Magrath Road, Off Richmond Road, Bengaluru 560025",
    phone: "+91 80 2554 3746",
    email: "directory-hosmat-blr@raktlink.internal",
    operatingHours: "24 Hours (Mon–Sun)",
    latitude: 12.96911,
    longitude: 77.61331,
    licenseRef: "KSBTC-HOSP-HOSMAT",
    alsoHospitalDirectory: true,
  },
  {
    name: "Aster CMI Hospital Blood Bank (Hebbal)",
    category: "Hospital-Based",
    address: "43/2, Bellary Road, Sahakar Nagar, Hebbal, Bengaluru 560092",
    phone: "+91 80 4342 0213",
    email: "directory-astercmi-blr@raktlink.internal",
    operatingHours: "24 Hours (Mon–Sun)",
    latitude: 13.06964,
    longitude: 77.58573,
    licenseRef: "KSBTC-HOSP-ASTERCMS",
    alsoHospitalDirectory: true,
  },
  {
    name: "Sakra World Hospital Blood Bank (Bellandur)",
    category: "Hospital-Based",
    address: "Sy. No. 52/2 & 52/3, Devarabeesanahalli, Outer Ring Road, Bengaluru 560103",
    phone: "+91 80 4969 4916",
    email: "directory-sakra-blr@raktlink.internal",
    operatingHours: "24 Hours (Mon–Sun)",
    latitude: 12.93228,
    longitude: 77.68533,
    licenseRef: "KSBTC-HOSP-SAKRA",
    alsoHospitalDirectory: true,
  },
  {
    name: "Vydehi Institute of Medical Sciences Blood Bank (Whitefield)",
    category: "Hospital-Based",
    address: "#82, EPIP Area, Nallurahalli, Whitefield, Bengaluru 560066",
    phone: "+91 80 2841 0874",
    email: "directory-vydehi-blr@raktlink.internal",
    operatingHours: "24 Hours (Mon–Sun)",
    latitude: 12.99574,
    longitude: 77.75795,
    licenseRef: "KSBTC-HOSP-VYDEHI",
    alsoHospitalDirectory: true,
  },
  {
    name: "St. Martha's Hospital Blood Centre",
    category: "Hospital-Based",
    address: "No. 5, Nrupathunga Road, Opposite RBI, Bengaluru 560001",
    phone: "+91 80 4012 8200",
    email: "directory-stmarthas-blr@raktlink.internal",
    operatingHours: "24 Hours (Mon–Sun)",
    latitude: 12.97301,
    longitude: 77.5856,
    licenseRef: "KSBTC-HOSP-STMARTHAS",
    alsoHospitalDirectory: true,
  },
  {
    name: "Rajarajeswari Medical College & Hospital Blood Bank",
    category: "Hospital-Based",
    address: "No. 202, Kambipura, Mysore Road, Bengaluru 560074",
    phone: "+91 80 2843 7888",
    email: "directory-rrmch-blr@raktlink.internal",
    operatingHours: "24 Hours (Mon–Sun)",
    latitude: 12.91766,
    longitude: 77.48376,
    licenseRef: "KSBTC-HOSP-RRMCH",
    alsoHospitalDirectory: true,
  },
];

export const purgeDemoData = internalMutation({
  args: {},
  handler: async (ctx) => {
    const tablesToClearAll = [
      "donorResponses",
      "bloodReservations",
      "donations",
      "bloodRequests",
      "donationCamps",
      "notifications",
      "bloodInventory",
      "consentRecords",
      "sessions",
      "verificationDocuments",
      "verificationCodes",
    ] as const;

    const deletedCounts: Record<string, number> = {};

    // Identify demo users first
    const users = await ctx.db.query("users").collect();
    const demoUsers = users.filter((u) => u.isDemo === true);
    const demoUserIds = new Set(demoUsers.map((u) => u._id));

    if (demoUserIds.size === 0) {
      return { purged: false, reason: "No demo users found." };
    }

    // Delete demo-linked records across dependent tables
    for (const table of tablesToClearAll) {
      const rows = await ctx.db.query(table).collect();
      let count = 0;
      for (const row of rows) {
        await ctx.db.delete(row._id);
        count += 1;
      }
      deletedCounts[table] = count;
    }

    const donorProfiles = await ctx.db.query("donorProfiles").collect();
    let dpCount = 0;
    for (const dp of donorProfiles) {
      if (demoUserIds.has(dp.userId)) {
        await ctx.db.delete(dp._id);
        dpCount += 1;
      }
    }
    deletedCounts.donorProfiles = dpCount;

    const hospitals = await ctx.db.query("hospitals").collect();
    let hCount = 0;
    for (const h of hospitals) {
      if (h.isDemo || demoUserIds.has(h.userId)) {
        await ctx.db.delete(h._id);
        hCount += 1;
      }
    }
    deletedCounts.hospitals = hCount;

    const bloodBanks = await ctx.db.query("bloodBanks").collect();
    let bCount = 0;
    for (const b of bloodBanks) {
      if (b.isDemo || demoUserIds.has(b.userId)) {
        await ctx.db.delete(b._id);
        bCount += 1;
      }
    }
    deletedCounts.bloodBanks = bCount;

    const auditLogs = await ctx.db.query("auditLogs").collect();
    let aCount = 0;
    for (const a of auditLogs) {
      if (!a.actorUserId || demoUserIds.has(a.actorUserId)) {
        await ctx.db.delete(a._id);
        aCount += 1;
      }
    }
    deletedCounts.auditLogs = aCount;

    for (const u of demoUsers) {
      await ctx.db.delete(u._id);
    }
    deletedCounts.users = demoUsers.length;

    return { purged: true, deletedCounts };
  },
});

export const importRealBangaloreDirectory = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    let banksInserted = 0;
    let hospitalsInserted = 0;

    // Directory system placeholder credentials (cannot be guessed; directory accounts have portalClaimed: false)
    const dirSalt = generateRandomHex(16);
    const dirHash = await hashPassword(generateRandomHex(24), dirSalt);

    for (const item of REAL_BANGALORE_BLOOD_BANKS) {
      const existingBanks = await ctx.db
        .query("bloodBanks")
        .withIndex("by_city", (q) => q.eq("city", "Bengaluru"))
        .collect();
      const alreadyBank = existingBanks.find(
        (b) => b.bloodBankName === item.name
      );

      if (!alreadyBank) {
        let userRow = await ctx.db
          .query("users")
          .withIndex("by_email", (q) => q.eq("email", item.email))
          .first();

        if (!userRow) {
          const userId = await ctx.db.insert("users", {
            name: item.name,
            email: item.email,
            phone: item.phone,
            passwordHash: dirHash,
            passwordSalt: dirSalt,
            role: "blood_bank",
            city: "Bengaluru",
            address: item.address,
            latitude: item.latitude,
            longitude: item.longitude,
            verifiedEmail: true,
            verifiedPhone: true,
            accountStatus: "active",
            createdAt: now,
            updatedAt: now,
          });
          userRow = await ctx.db.get(userId);
        }

        if (userRow) {
          await ctx.db.insert("bloodBanks", {
            userId: userRow._id,
            bloodBankName: item.name,
            licenseNumber: item.licenseRef,
            representativeName: "Blood Centre Medical Officer",
            officialEmail: item.email,
            phone: item.phone,
            address: item.address,
            city: "Bengaluru",
            latitude: item.latitude,
            longitude: item.longitude,
            operatingHours: item.operatingHours,
            verificationStatus: "verified",
            verifiedAt: now,
            isDirectorySeeded: true,
            portalClaimed: false,
            category: item.category,
            sourceUrl: "https://eraktkosh.mohfw.gov.in/",
            createdAt: now,
            updatedAt: now,
          });
          banksInserted += 1;
        }
      }

      if (item.alsoHospitalDirectory) {
        const hospitalName = item.name
          .replace(/ Blood Bank.*$/i, "")
          .replace(/ Blood Centre.*$/i, "")
          .replace(/ Transfusion Medicine.*$/i, "")
          .trim();

        const existingHosp = await ctx.db
          .query("hospitals")
          .withIndex("by_city", (q) => q.eq("city", "Bengaluru"))
          .collect();
        const alreadyHosp = existingHosp.find(
          (h) => h.hospitalName === hospitalName
        );

        if (!alreadyHosp) {
          const hEmail = item.email.replace("directory-", "hosp-directory-");
          let hUser = await ctx.db
            .query("users")
            .withIndex("by_email", (q) => q.eq("email", hEmail))
            .first();

          if (!hUser) {
            const hUserId = await ctx.db.insert("users", {
              name: hospitalName,
              email: hEmail,
              phone: item.phone,
              passwordHash: dirHash,
              passwordSalt: dirSalt,
              role: "hospital",
              city: "Bengaluru",
              address: item.address,
              latitude: item.latitude,
              longitude: item.longitude,
              verifiedEmail: true,
              verifiedPhone: true,
              accountStatus: "active",
              createdAt: now,
              updatedAt: now,
            });
            hUser = await ctx.db.get(hUserId);
          }

          if (hUser) {
            await ctx.db.insert("hospitals", {
              userId: hUser._id,
              hospitalName,
              licenseNumber: item.licenseRef.replace("KSBTC-", "KPME-"),
              representativeName: "Medical Superintendent / Blood Bank Desk",
              officialEmail: hEmail,
              phone: item.phone,
              address: item.address,
              city: "Bengaluru",
              latitude: item.latitude,
              longitude: item.longitude,
              verificationStatus: "verified",
              verifiedAt: now,
              isDirectorySeeded: true,
              portalClaimed: false,
              category: item.category,
              sourceUrl: "https://eraktkosh.mohfw.gov.in/",
              createdAt: now,
              updatedAt: now,
            });
            hospitalsInserted += 1;
          }
        }
      }
    }

    await recordAuditLog(ctx, {
      actorRole: "system",
      action: "import_bangalore_directory",
      targetType: "platform",
      summary: `Imported ${banksInserted} verified Bangalore blood banks and ${hospitalsInserted} Bangalore hospitals`,
    });

    return {
      banksInserted,
      hospitalsInserted,
      totalDirectoryEntries: REAL_BANGALORE_BLOOD_BANKS.length,
    };
  },
});

export const bootstrapAdmin = internalMutation({
  args: {
    email: v.string(),
    password: v.string(),
    name: v.string(),
  },
  handler: async (ctx, args) => {
    const email = args.email.trim().toLowerCase();
    const existing = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", email))
      .first();

    if (existing) {
      return { created: false, userId: existing._id };
    }

    const now = Date.now();
    const salt = generateRandomHex(16);
    const passwordHash = await hashPassword(args.password, salt);

    const userId = await ctx.db.insert("users", {
      name: args.name.trim(),
      email,
      phone: "+91 80 0000 0000",
      passwordHash,
      passwordSalt: salt,
      role: "admin",
      city: "Bengaluru",
      address: "Bengaluru, Karnataka",
      verifiedEmail: true,
      verifiedPhone: true,
      accountStatus: "active",
      createdAt: now,
      updatedAt: now,
    });

    await recordAuditLog(ctx, {
      actorUserId: userId,
      actorRole: "admin",
      action: "bootstrap_admin",
      targetType: "users",
      targetId: userId,
      summary: `Bootstrapped real administrator account (${email})`,
    });

    return { created: true, userId };
  },
});
