# RaktLink — Connecting Donors. Saving Lives.

RaktLink is a real-time digital healthcare platform connecting consenting blood donors, patients, verified hospitals, and licensed blood banks in Bengaluru and across India through a single synchronized Convex backend.

## Architecture & Tech Stack

- **Frontend:** Next.js (App Router), React, TypeScript, Tailwind CSS, Lucide Icons, Framer Motion
- **Backend & Real-Time Sync:** Convex (`convex/schema.ts`, queries, mutations, file storage)
- **Maps & Geolocation:** Leaflet + OpenStreetMap (`src/components/maps/LeafletMap.tsx`), Browser Geolocation API, Haversine distance calculation (`convex/lib/utils.ts`)
- **Security & Auth:** Salted PBKDF2 password hashing, HTTP-only HMAC-signed session cookies (`src/lib/session.ts`), Next.js route middleware (`src/middleware.ts`), server-side role-based access control, granular consent records, rate limiting, and audit logs.

## Real Bangalore Directory & Live Data Model

- **Verified Blood Banks & Hospitals:** Contains 26 verified licensed Bangalore blood banks (Government, Charitable/Voluntary, and Hospital-Based centres) and 17 major Bangalore emergency hospitals sourced from public KSBTC / eRaktKosh and institutional directories.
- **Live Inventory Transparency:** Blood banks manage real stock directly in the RaktLink Blood Bank Portal. Facilities that have not yet synced live units into RaktLink clearly display direct desk phone numbers and links to `eraktkosh.mohfw.gov.in` instead of synthetic stock counts.
- **Blood Donation Camps:** Camps appear dynamically as verified blood banks publish real scheduled drives from the Blood Bank Portal.

## Local Setup & CLI Operations

1. Install dependencies:
   ```bash
   npm install
   ```
2. Push schema & functions to Convex (using `.env.local`):
   ```bash
   npx convex dev
   ```
3. Import / refresh the verified Bangalore directory (idempotent):
   ```bash
   npx convex run bootstrap:importRealBangaloreDirectory
   ```
4. Bootstrap an Administrator account (CLI-only, never publicly registerable):
   ```bash
   npx convex run bootstrap:bootstrapAdmin '{"email":"<admin-email>","password":"<strong-password>","name":"Platform Admin"}'
   ```
5. Start the Next.js server:
   ```bash
   npm run dev
   ```

## External Services & Production Configuration

- **`RAKTLINK_SESSION_SECRET`:** Set a strong random secret in `.env.local` / Vercel environment variables for signing HTTP-only session cookies.
- **Maps:** Uses OpenStreetMap tiles via Leaflet (no API key required) and links to Google Maps Directions for turn-by-turn navigation.
- **Web Push:** Uses the standard browser Notification API with explicit user consent (`consentRecords`).
