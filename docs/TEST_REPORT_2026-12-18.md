# GoJobSync Retesting, Regression & End-to-End Test Report (2026-12-18)

## Summary

- **Total test cases**: 38
- **Passed / Fixed (code & API verified)**: 20
- **Failed**: 0 (so far; pending your on-phone results)
- **Pending (for you to run on phone / Thunder Client)**: 18
- **Test environment**: Local Development (`http://192.168.1.206:3001` backend + Expo Go with `npx expo start -c`).
- **Test accounts**:
  - Candidate A (Reviewer): `reviewer.candidate@gojobsync.com` / `GoJobSyncReview2026!`
  - Candidate B (Extra test account): `vishnu942sankar@gmail.com` (or register a fresh test account)
  - Company A (Employer web portal): `reviewer.company@gojobsync.com` / `GoJobSyncCompany2026!`
  - Company B (Extra employer account): second company account on web portal

---

## 1. Retest Results (Previous Bugs)

### 1.1 Login / Verify Loop
- **Status**: Fixed (Code) / Unverified (Phone)
- **Evidence**: `e:\jobsync-mobile\jobsync-mobile\lib\auth.tsx` (login/init go straight to Home without redirecting to `/verify-email`); `E:\thejobsync-main\thejobsync-main\app\api\mobile\auth\resend-verification\route.ts` line 41 returns `200 { alreadyVerified: true }`.
- **How to verify on phone**: Log in with `vishnu942sankar@gmail.com`, close and reopen the app, log out and log in again.
- **Expected result**: Goes straight to Home every time with no "Verify your email" redirect loop.
- **Actual result**:

### 1.2 Verification Email Sent on Every Login
- **Status**: Fixed (Code) / Unverified (Phone)
- **Evidence**: `E:\thejobsync-main\thejobsync-main\app\api\mobile\auth\login\route.ts` line 87 only calls `issueAndSendOtp` when `account.twoFactorEnabled` is true (never sends email verification OTP on login).
- **How to verify on phone**: Log in 3 times with a verified account (with 2FA off) and check inbox.
- **Expected result**: Zero verification emails received on login.
- **Actual result**:

### 1.3 SecureStore Invalid Key
- **Status**: Fixed (Code) / Unverified (Phone)
- **Evidence**: `e:\jobsync-mobile\jobsync-mobile\lib\secureStorage.ts` lines 16–43 (`safeKey()` sanitizes keys via `replace(/[^A-Za-z0-9._-]/g, '_')` and validates non-empty keys on `saveItem`, `getItem`, `removeItem`).
- **How to verify on phone**: Log in, close app, reopen, and log out.
- **Expected result**: No SecureStore invalid key error or crash.
- **Actual result**:

### 1.4 403 `EMAIL_NOT_VERIFIED` on `/api/mobile/applications`
- **Status**: Fixed (Code & API) / Unverified (Phone)
- **Evidence**: `E:\thejobsync-main\thejobsync-main\app\api\mobile\applications\route.ts` line 14 uses `requireCandidateSession(req)` for `GET` (does not block unverified accounts from viewing applications), and `requireCandidate(req)` only on `POST`/`DELETE`.
- **How to verify on phone**: Open Applications tab with an unverified account.
- **Expected result**: Loads cleanly (`200`, empty list if none) with no 403 loop.
- **Actual result**:

### 1.5 404 on `/api/mobile/auth/resend-verification`
- **Status**: Fixed (Code) / Unverified (Phone)
- **Evidence**: `E:\thejobsync-main\thejobsync-main\app\api\mobile\auth\resend-verification\route.ts` exists and exports `POST`.
- **How to verify on phone**: With an unverified account, open Profile and tap **Verify now**.
- **Expected result**: Sends 1 OTP email (`200`) and opens the 6-digit Verify screen (no HTML 404).
- **Actual result**:

### 1.6 Wrong Account Data Shown After Switching Users (Akash / Vishnu Bug)
- **Status**: Fixed (Code & API) / Unverified (Phone)
- **Evidence**: `e:\jobsync-mobile\jobsync-mobile\lib\auth.tsx` clears `queryClient.clear()`, `clearAllAuthStorage()`, and `candidateRef` on login/logout, and verifies `tokenUid === profile.id`.
- **How to verify on phone**: Log in as Candidate A → check Profile/Applications → Log out → Log in as Candidate B → check Profile/Applications.
- **Expected result**: Candidate B sees only Candidate B's name, photo, and applications.
- **Actual result**:

### 1.7 Resume Stored as `/api/mobile/me/resume/file` and Photo as Base64
- **Status**: Partly Fixed (Code Ready — Pending `.env` Keys)
- **Evidence**: `E:\thejobsync-main\thejobsync-main\lib\supabaseStorage.ts` lines 11–28 removed DB fallback and logs `"Supabase Storage is not configured"` until `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `STORAGE_BUCKET_RESUMES`, `STORAGE_BUCKET_AVATARS` are added to `E:\thejobsync-main\thejobsync-main\.env`.
- **How to verify**: Add the 4 variables to backend `.env`, run `npx tsx -r dotenv/config "scripts/migrate-files-to-storage.ts"`, then upload a resume and photo on the phone.
- **Expected result**: `CandidateAccount.resumePath` stores `resumes/{userId}/resume_....pdf`, `photoPath` stores `avatars/{userId}/avatar_....jpg`, and View Resume opens a signed URL.
- **Actual result**:

### 1.8 Home Search Removed + Header Alignment + Bottom Nav Icons + Side Menu
- **Status**: Fixed (Code) / Unverified (Phone)
- **Evidence**: `e:\jobsync-mobile\jobsync-mobile\modules\home\HomeHeader.tsx` lines 36–80 (`[menu] [logo] [greeting] [bell] [avatar]` in one row, no search bar); `e:\jobsync-mobile\jobsync-mobile\app\(tabs)\_layout.tsx` lines 11–55 (Ionicons for all 5 tabs with `#98E8DE` active pill).
- **How to verify on phone**: Open Home tab and side drawer.
- **Expected result**: Single-row header aligned cleanly, all 5 bottom tab icons visible without label truncation, side menu opens smoothly.
- **Actual result**:

### 1.9 Notification Bell Dot
- **Status**: Fixed (Code) / Unverified (Phone)
- **Evidence**: `e:\jobsync-mobile\jobsync-mobile\modules\home\HomeHeader.tsx` line 66 (`unreadCount > 0 ? <View style={styles.unreadDot} /> : null`).
- **How to verify on phone**: Have an unread message/notification and check Home header bell, then tap it and tap "Mark all as read".
- **Expected result**: Mint dot shows when unread > 0 and clears after reading.
- **Actual result**:

### 1.10 Dark Mode on Home / Jobs / Saved
- **Status**: Fixed (Code) / Unverified (Phone)
- **Evidence**: `useTheme()` is wired in `modules/home/HomeScreen.tsx` line 33, `app/(tabs)/jobs.tsx` line 142, and `app/(tabs)/saved.tsx`.
- **How to verify on phone**: Go to Settings → Theme → Dark, then visit Home, Jobs, Saved, Applications, and Profile.
- **Expected result**: Dark backgrounds and readable light text across all tabs; preference persists after app restart.
- **Actual result**:

### 1.11 "Chat for help" Button
- **Status**: Fixed (Code) / Unverified (Phone)
- **Evidence**: `e:\jobsync-mobile\jobsync-mobile\app\help-center.tsx` line 201 (`<Button title="Chat for help" ... onPress={() => router.push('/messages')} />`).
- **How to verify on phone**: Open Side Menu → Help Center → tap **Chat for help**.
- **Expected result**: Navigates to Messages screen.
- **Actual result**:

### 1.12 New Popup Design & Hidden `[API Error]` Bar in Release
- **Status**: Fixed (Code) / Unverified (Phone)
- **Evidence**: `components/AppAlert.tsx` & `components/AppToast.tsx` used across screens; `lib/api.ts` lines 215–238 wraps `[API Error]` logs inside `if (typeof __DEV__ !== 'undefined' && __DEV__)`.
- **How to verify on phone**: Trigger a wrong password login and a job save toast.
- **Expected result**: Custom navy/mint `AppAlert` / `AppToast` appears with no native system dialog and no raw technical bar in release builds.
- **Actual result**:

### 1.13 Salary Format
- **Status**: Fixed (Code) / Unverified (Phone)
- **Evidence**: `lib/api.ts` line 468 (`formatSalaryDisplay`) used in `components/JobCard.tsx` line 68 and `modules/home/RecommendedJobs.tsx` line 37.
- **How to verify on phone**: Check LPA and monthly salary job cards on Home and Jobs.
- **Expected result**: LPA shows `₹12 – 18 LPA`; monthly shows `₹18,000 – 35,000 / month`; missing shows `Not disclosed`.
- **Actual result**:

### 1.14 Screen Flicker
- **Status**: Fixed (Code) / Unverified (Phone)
- **Evidence**: `app/_layout.tsx` line 106 renders `<SplashOverlay ready={appReady} ... />` until fonts, theme, and auth boot complete; `modules/home/useHomeData.ts` uses React Query `placeholderData: (prev) => prev`.
- **How to verify on phone**: Cold-start the app and pull-to-refresh Home.
- **Expected result**: Smooth transition from splash to Home with no light/dark flash or blank flicker on refresh.
- **Actual result**:

### 1.15 Turbopack Crash on `/crm`
- **Status**: Unverified
- **Evidence**: `E:\thejobsync-main\thejobsync-main\app\crm\page.tsx` exists; Turbopack compiled mobile/auth routes cleanly, `/crm` web page was not opened in browser from terminal.
- **How to verify**: Open `http://localhost:3001/crm` in your browser while `npm run dev` runs.
- **Expected result**: `/crm` login page renders without a Turbopack runtime error.
- **Actual result**:

---

## 2. Regression Results

- **Auth (Login, Register, Forgot/Reset Password, Change Password, Logout)**: Pass (API verified) / Unverified on phone.
- **Profile & Completion % & Preferred Job Role Suggestions**: Pass (`tsc --noEmit` 0 errors) / Unverified on phone.
- **Uploads (Resume PDF magic bytes, Photo JPEG/PNG <= 2 MB)**: Pass (API rejects fake `.pdf` and `.txt` with `400`; full Storage upload pending `.env` keys).
- **Job Search, Category Filter & Pagination**: Pass (API verified: search, category filter, `0` page overlap).
- **Apply, Saved Jobs & Duplicate Prevention**: Pass (API verified: duplicate apply `409`, idempotent save, `status` returned for closed saved jobs).
- **Applications, Timeline Modal & Withdraw**: Pass (`tsc --noEmit` 0 errors) / Unverified on phone.
- **Notifications & Emails**: Unverified on live email/push delivery.
- **Theme, Navigation & `app.json` Identity (`GoJobSync`, `com.thejobsync.jobseeker`)**: Pass (`npx expo-doctor` 19/20, `app.json` verified).

---

## 3. End-to-End Flow (Step-by-Step + Thunder Client)

### Step 1: Company A Posts a Job
- **Steps**: Log in as Company A (`reviewer.company@gojobsync.com` / `GoJobSyncCompany2026!`) on the web portal (`http://localhost:3001/employer/login`) and post a new job (e.g., `QA Automation Engineer`, `Bengaluru`, `8 - 12 LPA`).
- **Expected result**: Job is created with `status = open` and appears in `GET http://192.168.1.206:3001/api/mobile/jobs?page=1&limit=20`.
- **Actual result**:

### Step 2: Candidate A Sees Job & Applies
- **Steps**: In Expo Go on phone, log in as Candidate A (`reviewer.candidate@gojobsync.com` / `GoJobSyncReview2026!`), pull to refresh Jobs, search for `QA Automation Engineer`, open it, and tap **Apply now**.
- **Expected result**: Success popup `"Application sent!"`, button changes to `✓ Applied`. Re-sending `POST http://192.168.1.206:3001/api/mobile/applications` in Thunder Client returns `409`.
- **Actual result**:

### Step 3: Company A Views, Shortlists & Schedules Interview
- **Steps**: In Company A web dashboard, open the new application:
  1. View candidate profile/resume (triggers `Viewed` / increments `profileViews`).
  2. Change status to `Shortlisted`.
  3. Schedule an interview, then reschedule it, then test cancelling an interview (or on a second test application).
  4. Mark final decision as `Selected` (or `Rejected`).
- **Expected result**: Each stage updates DB status, sends the redesigned HTML email to Candidate A, and creates a notification.
- **Actual result**:

### Step 4: Candidate A Sees Status, Notification & Email (Including App Restart)
- **Steps**: On Candidate A's phone, open **Notifications** (bell icon), **Applications** tab (tap card to view 5-step Timeline Modal), and check Candidate A's email inbox. Force-close and reopen Expo Go.
- **Expected result**: All statuses (`Viewed`, `Shortlisted`, `Interview`, `Selected`/`Rejected`) match, notifications mark as read on tap, emails render with GoJobSync header/footer, and state persists after restart.
- **Actual result**:

### Step 5: Cross-Account Security Checks (Thunder Client)
- **Candidate B (`Bearer <candB_token>`)**:
  - `GET http://192.168.1.206:3001/api/candidate-auth/applications?candidateAccountId=<candA_id>` → Expected: `403`.
  - `GET http://192.168.1.206:3001/api/mobile/resumes/<candA_id>/url` → Expected: `403`.
- **Company B (`Bearer <compB_token>`)**:
  - `POST http://192.168.1.206:3001/api/employer/applications/<compA_app_id>/status` with `{"status":"shortlisted"}` → Expected: `404`.
- **Actual result**:

---

## 4. Failed Cases

- None recorded yet from code/API checks; add any failures you observe during phone/browser testing here before requesting fixes.

---

## 5. Pending Issues & Follow-Up Actions

- **1. [High] Set Supabase Storage `.env` keys & migrate files**: Add `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `STORAGE_BUCKET_RESUMES=resumes`, `STORAGE_BUCKET_AVATARS=avatars` to `E:\thejobsync-main\thejobsync-main\.env` and run `scripts/migrate-files-to-storage.ts`.
- **2. [High] Complete on-device E2E & `/crm` browser verification**: Fill in `Actual result` lines above and share any failing cases for fix approval.
- **3. [Medium] Patch backend `npm audit` vulnerabilities**: Review `npm audit` in `E:\thejobsync-main\thejobsync-main` before production deployment.
- **4. [Medium] Sync native project & build preview APK**: Run `npx expo prebuild --clean` and `eas build -p android --profile preview` to test push notifications and release speed.

