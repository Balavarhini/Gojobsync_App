# GoJobSync Paid Packages & In-App Purchases Guide

## 1. How It Works

- **Single Backend Plan Config**: `E:\thejobsync-main\thejobsync-main\lib\candidatePackages.ts` defines the 3 store plans:
  - **Career Pro Bundle** (`gojobsync_career_pro_30d`) — ₹99 + 18% GST — 30 days — AI Mock Interview (3 sessions), Portfolio Generator, ATS Resume Score.
  - **Student Package** (`gojobsync_student_30d`) — ₹199 + 18% GST — 30 days — All Career Pro features, AI Mock Interview (5 sessions), 2 Verified HR Contacts, Premium Profile Badge.
  - **Ultimate Package** (`gojobsync_ultimate_30d`) — ₹299 + 18% GST — 30 days — Everything in Student, AI Mock Interview (10 sessions), 5 Verified HR Contacts, Priority Support.
- **Backend Source of Truth**: `user_entitlements` table in Supabase PostgreSQL (RLS enabled) stores `userId`, `planId`, `source` (`web` / `google_play` / `app_store`), `startsAt`, `expiresAt`, `status`, `transactionId`, `mockInterviewsUsed`, `hrContactsUsed`.
- **Web + Mobile Sync**: `GET /api/mobile/me/entitlements` returns the active plan, expiry date, remaining limits, and unlocked features. Active website `CandidateSubscription` purchases are automatically synced into `user_entitlements`.
- **Store Purchases & Webhook**: Mobile purchases use RevenueCat (`react-native-purchases`). Purchases are unlocked **only** after RevenueCat sends a verified webhook to `POST /api/webhooks/revenuecat` (`Authorization: Bearer <REVENUECAT_WEBHOOK_SECRET>`). Refunds/expirations revoke access automatically.

---

## 2. Files Changed & Created

**Backend (`E:\thejobsync-main\thejobsync-main`)**
- Created `prisma/migrations/add_user_entitlements.sql` (`user_entitlements` table + index + RLS, **applied**).
- Modified `lib/candidatePackages.ts` (added `MOBILE_STORE_PLANS` & `resolveMobilePlanById`).
- Created `lib/userEntitlements.ts` (`getUserEntitlements`, `grantOrExtendEntitlement`, `revokeEntitlementByTransaction`).
- Created `app/api/mobile/me/entitlements/route.ts` (`GET /api/mobile/me/entitlements`).
- Created `app/api/webhooks/revenuecat/route.ts` (`POST /api/webhooks/revenuecat`).
- Modified `app/api/mobile/me/career-tools/[tool]/route.ts` (enforces `user_entitlements` server-side).

**Mobile (`e:\jobsync-mobile\jobsync-mobile`)**
- Installed `react-native-purchases` in `package.json`.
- Created `lib/purchases.ts` (RevenueCat wrapper with purchase & restore handling).
- Modified `lib/auth.tsx` (loads/refreshes `entitlementsData` on login, profile refresh, and list refresh).
- Modified `app/packages.tsx` (3 plan cards with `"Most popular"` badge on Career Pro, `"Active until …"`, **Restore Purchases**, Terms & Privacy links, no website payment links).
- Modified `components/AppDrawer.tsx` & `app/(tabs)/profile.tsx` (shows active plan expiry + remaining mock interview counts; locked features open `/packages`).

---

## 3. Required `.env` Variable Names (Never Commit Values)

**Backend (`E:\thejobsync-main\thejobsync-main\.env` & Vercel)**
- `REVENUECAT_WEBHOOK_SECRET` (shared bearer secret configured in RevenueCat Webhooks)

**Mobile (`e:\jobsync-mobile\jobsync-mobile\.env` / `eas.json` — Public SDK Keys Only)**
- `EXPO_PUBLIC_REVENUECAT_ANDROID_KEY` (RevenueCat Google Play public API key)
- `EXPO_PUBLIC_REVENUECAT_IOS_KEY` (RevenueCat Apple App Store public API key)

---

## 4. Store Setup Steps (What You Must Create)

### Google Play Console
- Upload a signed build first so Billing is enabled.
- Go to **Monetize → Products → In-app products** and create 3 **one-time** products:
  - `gojobsync_career_pro_30d` — ₹99 + tax (Digital services / Software)
  - `gojobsync_student_30d` — ₹199 + tax
  - `gojobsync_ultimate_30d` — ₹299 + tax
- Under **Setup → License testing**, add your Gmail test accounts so test purchases don't charge real money.

### Apple App Store Connect
- Go to **App → Subscriptions / In-App Purchases** and create 3 **Non-Renewing Subscription** (or Non-Consumable/Consumable 30-day access) products with IDs:
  - `gojobsync_career_pro_30d`, `gojobsync_student_30d`, `gojobsync_ultimate_30d`.
- Under **Users and Access → Sandbox → Testers**, create an Apple Sandbox tester email.

### RevenueCat Dashboard
- Create a GoJobSync project, connect Google Play (service account JSON) and App Store Connect (In-App Purchase Key `.p8`).
- Add the 3 products (`gojobsync_career_pro_30d`, `gojobsync_student_30d`, `gojobsync_ultimate_30d`) and copy the **Public Android** and **Public iOS** SDK keys into `EXPO_PUBLIC_REVENUECAT_ANDROID_KEY` / `EXPO_PUBLIC_REVENUECAT_IOS_KEY`.
- Go to **Project Settings → Integrations → Webhooks**, set URL to `https://www.gojobsync.com/api/webhooks/revenuecat`, and set Authorization header to `Bearer <REVENUECAT_WEBHOOK_SECRET>`.

---

## 5. Testing Steps & Status

- **TypeScript check (`npx tsc --noEmit`) & `npx expo-doctor`**: Run and verified locally.
- **In-app purchase, restore, expiry, refund, web purchase unlock & cross-account check**: **Not confirmed** on real store builds yet (IAP does not work in Expo Go — requires an EAS `preview` APK with Google Play License Testers or iOS TestFlight Sandbox Testers).
- **Test checklist**:
  1. Buy `Career Pro Bundle` with a License Tester → webhook hits `/api/webhooks/revenuecat` → `GET /api/mobile/me/entitlements` returns active for 30 days → Profile & Side Menu show `"Active until …"` and `"3 of 3 mock interviews left"`.
  2. Tap **Restore Purchases** on another install → plan stays active.
  3. Trigger a refund in Play Console / RevenueCat → webhook marks entitlement refunded → features lock immediately.
  4. Buy a package on the website with the same account → mobile app unlocks it on pull-to-refresh.
  5. Log into Candidate B on the same phone → Candidate B sees locked features (`403` from backend).

---

## 6. Windows PowerShell Commands

```powershell
# 1. Install RevenueCat package (do NOT run npx expo prebuild)
Set-Location "e:\jobsync-mobile\jobsync-mobile"
npx expo install react-native-purchases

# 2. Run user_entitlements DB migration
Set-Location "E:\thejobsync-main\thejobsync-main"
npx prisma db execute --schema "prisma/schema.prisma" --file "prisma/migrations/add_user_entitlements.sql"

# 3. Restart Next.js backend
taskkill /IM node.exe /F
Set-Location "E:\thejobsync-main\thejobsync-main"
npm run dev -- -p 3001 -H 0.0.0.0

# 4. Build Android preview APK (to test Play Billing)
Set-Location "e:\jobsync-mobile\jobsync-mobile"
eas build -p android --profile preview
```

