# Love is a small thing (v2 Clean Rebuild) Implementation Plan

> **Execution:** Thực hiện từng vertical slice tuần tự theo TDD (`Write failing test -> Verify FAIL -> Implement -> Verify PASS -> Sync`), giữ nguyên trạng thái xanh giữa mỗi task.

**Goal:** Dựng lại sạch toàn bộ 7 module của **Love is a small thing (v2)** trên nền Next.js 15 + Firebase Auth + Cloud Firestore, vá triệt để lỗi phân quyền 2 máy thật, tách bạch chế độ Xem thử khỏi Cloud và áp dụng ngôn ngữ thị giác **Gốm Men Ngọc & Ấn Đỏ** responsive cho cả Mobile (`390x844`) và Desktop (`1280x800`).

**Architecture:** Tách mã nguồn thành 4 lớp rõ rệt: `src/lib/domain/` (nguồn chuẩn duy nhất cho schema Zod và nghiệp vụ thuần), `src/lib/firebase/` (truy vấn lọc 2 nhánh chống `PERMISSION_DENIED`, gộp `solo -> active` 2 pha idempotent), `src/lib/preview/` (kho lưu cục bộ tách biệt), và `src/components/<feature>/` (component chia nhỏ `<= 300` dòng nối qua `SpaceProvider` duy nhất).

**Tech Stack:** Next.js 15 (App Router, TypeScript), Tailwind CSS v4, Firebase Auth & Cloud Firestore (`persistentLocalCache`), Zod, Lucide React, Leaflet + OpenStreetMap, Upstash Redis rate-limit, Vitest, Playwright.

**Spec:** [SPEC.md](SPEC.md), [PRODUCT.md](PRODUCT.md), [DESIGN.md](DESIGN.md), [docs/adr/README.md](docs/adr/README.md) (`ADR-0001`–`0003`).

---

## Global Constraints

- **7 module lõi:** `/`, `/handbook`, `/memories`, `/chat`, `/dates`, `/expenses`, `/settings` + `/login`, `/onboarding`, `/invite/[code]`; loại bỏ hoàn toàn `call-overlay.tsx` (gọi thoại/video giả lập) và phần dư Supabase (`@supabase/ssr`, `@supabase/supabase-js`, `supabase/`).
- **Giới hạn payload Firestore (`1 MiB`/doc):** mỗi ảnh nén `<= 160 KB` nhị phân (`<= 220 KB` chuỗi data URL); tối đa **4 ảnh/bài kỷ niệm** (`images: string[]`, tổng `<= 720 KB`, đọc tương thích ngược trường `image` cũ); tin nhắn ảnh `<= 260 KB`; tin nhắn thoại `<= 255 KB` (`1-300` giây); avatar/ảnh bìa `<= 220 KB`.
- **Ghép đôi & Bảo mật:** mã mời 8 ký tự (`crypto.getRandomValues`, hạn 72h); PIN 4 số PBKDF2-SHA256 `100_000` vòng + salt 16 bytes + khóa 30 giây sau 5 lần nhập sai; xóa tài khoản kiểm tra `lastSignInTime <= 4.5 phút`; `ownerId` bất biến nhưng mọi quyền truy cập/tạo mã mời/ghép đôi kiểm tra theo `memberIds` để người ở lại luôn giữ được không gian `solo` kể cả khi `ownerId` gốc xóa tài khoản.
- **Tách bạch Xem thử & Cloud:** chưa đăng nhập hiển thị thanh báo *"Bạn đang xem thử dữ liệu mẫu"* + nút *"Đăng nhập để lưu thật"*; phiên Cloud (`authUser != null`) không bao giờ đọc `localStorage` xem thử hay hiển thị `Minh Anh`, `318 ngày`, `/images/demo/*`.
- **Visual & Craft Floor:** 4 chủ đề (`celadon` mặc định, `oatmilk`, `indigo`, `midnight` dark WCAG AA `>= 4.5:1`), font `Be Vietnam Pro` + `Literata` + `JetBrains Mono` (`tabular-nums`), Mobile `390x844` (bottom bar 5 tab, chạm `>= 44x44px`), Desktop `>= 1024px` (`248px` left rail `--surface-rail` + lưới 2 cột `1280x800`), cấm kicker/eyebrow, thẻ lồng thẻ, viền nhấn một bên và emoji thay icon.
- **Chất lượng mã & ngôn ngữ:** component `<= 300` dòng, mọi thao tác lỗi đều hiện thông báo + nút thử lại (không `catch {}` rỗng), không lộ thuật ngữ kỹ thuật (`JSON`, `.ics`, `Firestore`, `Open-Meteo`, `Locket`, `react`) trong chữ hoặc mã giao diện hướng người dùng (`src/messages/vi.json`).

## Review Focus

1. **Đọc riêng tư 2 máy thật (`PERMISSION_DENIED`):** Khi đối phương có `partner_notes` (`isSecret: true`) hoặc `memories` (`isPrivate: true`), câu đọc Cloud chỉ truy vấn 2 nhánh (`isSecret/isPrivate == false` và `authorId == viewerUid`) để không bị Firestore từ chối toàn bộ collection -> ghim test ở **Task 0** (`firestore-rules.test.ts`) và **Task 2** (`firebase-adapters.test.ts`).
2. **Đứt mạng giữa Pha A và Pha B khi gộp `solo -> active` & xóa tài khoản của `ownerId`:** Mất mạng sau transaction đổi cặp đôi sẽ được `SpaceProvider` tự chạy `resumePendingSoloMerge(uid)` idempotent khi mở lại app; khi `ownerId` gốc xóa tài khoản, người ở lại chuyển về `solo` và vẫn tạo mã mời + ghép đôi mới mà không re-add UID đã xóa -> ghim test ở **Task 0**, **Task 2** và **Task 3**.
3. **Đa ảnh vượt ngưỡng `720 KB` và tương thích bài cũ:** Chọn 4 ảnh độ phân giải cao phải tự nén thích ứng hoặc chặn gọn với thông báo tiếng Việt trước khi gửi Firestore; bài cũ chỉ có trường `image` vẫn đọc thành `images: [image]` -> ghim test ở **Task 1** và **Task 5**.
4. **Rò rỉ dữ liệu Xem thử vào phiên Cloud mới:** Dù `localStorage` xem thử đã có sẵn dữ liệu trước khi đăng nhập, tài khoản Cloud mới không được nháy hoặc hiển thị dữ liệu mẫu (`Minh Anh`, `318 ngày`, `/images/demo/*`), phải hiện skeleton tải thật rồi empty state rõ ràng và giữ nguyên sau F5 reload -> ghim test ở **Task 3**, **Task 4** và **Task 7**.
5. **Hết hạn `unpair_pending` (7 ngày) khi không có cron server:** Sau mốc `unpairEffectiveAtMs`, `firestore.rules` khóa ghi ngay qua `request.time.toMillis() >= resource.data.unpairEffectiveAtMs` (chỉ áp dụng khi `status == 'unpair_pending'`), đồng thời `SpaceProvider` chuyển trạng thái sang `archived` (`archiveExpiresAtMs`) và các module khóa chỉnh sửa kèm nút *"Rời không gian đã lưu trữ"* -> ghim test ở **Task 0**, **Task 2**, **Task 3** và **Task 6**.

---

### Task 0: Legacy Cleanup, Hardened Firestore Rules, Config & Test Harness

**Files:**
- Modify: `package.json`, `package-lock.json`, `firestore.rules`, `next.config.ts`, `src/app/manifest.ts`, `playwright.config.ts`
- Delete: `supabase/` (bao gồm `supabase/migrations/202612020001_initial_schema.sql`)
- Create: `tests/unit/firestore-rules.test.ts`

**Interfaces:**
- Produces: `firestore.rules` (v2 rule contract), `playwright.config.ts` (`mobile-chrome` `390x844` + `desktop-chromium` `1280x800`), `next.config.ts` (CSP chỉ mở Firebase/Google Auth, Google Fonts, OpenStreetMap tiles; `X-Frame-Options: DENY`; `nosniff`; `Referrer-Policy`).

- [x] **Step 1: Write failing test in `tests/unit/firestore-rules.test.ts`**
  Assert `firestore.rules` covers every invariant from `SPEC.md` §3:
  - `users/{uid}`: `allow get` self or same `coupleId`; `allow list: if false`.
  - `couple_invites/{code}`: `allow get: if isSignedIn()`, `allow list: if false`, `create` checks `ownerId == request.auth.uid && isCoupleMember(request.resource.data.coupleId)`, `update: if false`, `delete` allows `ownerId == request.auth.uid` OR `getAfter()` join transition to `active` with `partnerId == request.auth.uid`.
  - `couples/{coupleId}`: `ownerId` and `planTier` immutable on update; `solo -> active` enforces `resource.data.memberIds.size() == 1`, `request.resource.data.memberIds.size() == 2`, `request.resource.data.memberIds.hasAll(resource.data.memberIds)`, `partnerId == request.auth.uid`, `inviteCode == null`, and existing valid invite; self-removal from `memberIds` permitted when deleting account (transitioning 1-member remainder from `active`/`unpair_pending` to `solo` + `partnerId: null`).
  - `isCoupleWritable(coupleId)` rejects `status == 'archived'` AND `(status == 'unpair_pending' && request.time.toMillis() >= coupleDoc(coupleId).data.unpairEffectiveAtMs)` (never blocking `active`/`solo` where `unpairEffectiveAtMs` is null); `archived` blocks writes across all subcollections.
  - `handbooks/{uid}` & `daily_moods/{uid}` self-only write; `partner_notes/{id}` `isSecret == false || authorId == uid` + author-only write/delete; `memories/{id}` `isPrivate == false || authorId == uid` + non-author update enforces `resource.data.isPrivate == false && request.resource.data.isPrivate == false && affectedKeys().hasOnly(['reactionsByUser', 'comments'])`; `messages/{id}` `senderId == uid` write/delete.
  - Also assert `next.config.ts` preserves CSP, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`.
- [x] **Step 2: Run test to verify it fails**
  Run: `npx vitest run tests/unit/firestore-rules.test.ts`
  Expected: FAIL.
- [x] **Step 3: Uninstall Supabase packages, delete `supabase/`, harden `firestore.rules`, update `next.config.ts`, `src/app/manifest.ts` (`#EFF3F0`), and `playwright.config.ts` (`mobile-chrome` + `desktop-chromium`)**
- [x] **Step 4: Run test & typecheck to verify pass**
  Run: `npx vitest run tests/unit/firestore-rules.test.ts; npm run typecheck`
  Expected: PASS.

---

### Task 1: Single-Source Domain Layer (`src/lib/domain/*`) & Isolated Preview Store (`src/lib/preview/*`)

**Files:**
- Create: `src/lib/domain/invite.ts`, `src/lib/domain/pin-lock.ts`, `src/lib/domain/handbook.ts`, `src/lib/domain/memories.ts`, `src/lib/domain/chat.ts`, `src/lib/domain/dates.ts`, `src/lib/domain/expenses.ts`, `src/lib/domain/streak.ts`, `src/lib/domain/safety.ts`, `src/lib/domain/theme.ts`, `src/lib/domain/media.ts`, `src/lib/preview/store.ts`
- Test: `tests/unit/domain-v2.test.ts`

**Interfaces (Produces):**
- `src/lib/domain/invite.ts`: `INVITE_CODE_LENGTH = 8`, `generateInviteCode()`, `normalizeInviteCode()`, `getInviteExpiryIso()`, `mapJoinCoupleError()`
- `src/lib/domain/pin-lock.ts`: `MAX_PIN_ATTEMPTS = 5`, `PIN_LOCKOUT_MS = 30_000`, `hashPin()`, `verifyPin()`, `loadPinRecord()`, `savePinRecord()`, `clearStoredPinRecord()`, `getPinLockoutState()`, `recordPinFailure()`, `resetPinFailures()`, `isPinSessionUnlocked()`, `setPinSessionUnlocked()`
- `src/lib/domain/handbook.ts`: `NOTE_CATEGORIES`, `NOTE_CATEGORY_LABELS`, `HandbookProfile`, `PartnerNote`, `PartnerNoteInput`, `handbookProfileSchema`, `partnerNoteInputSchema`, `filterVisiblePartnerNotes()`, `canEditPartnerNote()`, `canEditHandbook()`, `createEmptyHandbook()`
- `src/lib/domain/memories.ts`: `MAX_MEMORY_IMAGES = 4`, `MAX_IMAGE_DATA_URL_LEN = 220_000`, `MAX_MEMORY_TOTAL_IMAGES_LEN = 720_000`, `VISITED_PLACE_CATEGORIES`, `FirestoreMemory`, `MemoryInput`, `FirestoreVisitedPlace`, `VisitedPlaceInput`, `memoryInputSchema`, `visitedPlaceInputSchema`, `normalizeMemoryImages()`, `filterVisibleMemories()`, `canInteractWithMemory()`, `aggregateReactions()`
- `src/lib/domain/chat.ts`: `CHAT_MESSAGE_TYPES`, `MAX_CHAT_PHOTO_LEN = 260_000`, `MAX_CHAT_AUDIO_LEN = 260_000`, `FirestoreChatMessage`, `ChatMessageInput`, `chatMessageInputSchema`, `countMissYouToday()`
- `src/lib/domain/dates.ts`: `ChecklistItem`, `FirestoreDatePlan`, `FirestoreBucketItem`, `FirestoreMilestone`, `CoupleHeroSettings`, `datePlanInputSchema`, `bucketItemInputSchema`, `milestoneInputSchema`, `heroSettingsPatchSchema`, `countDaysTogether()`, `getUpcomingMilestones()`, `buildDatePlanIcs()`, `buildGoogleCalendarUrl()`, `classifyWeatherDay()`, `fetchDateWeather()`, `buildDateSuggestions()` (template fallback for non-preset cities, zero `"Open-Meteo"` in user-facing messages)
- `src/lib/domain/expenses.ts`: `EXPENSE_CATEGORIES`, `EXPENSE_SPLIT_MODES = ["equal", "treat"]`, `FirestoreExpense`, `ExpenseInput`, `ExpenseSummary`, `expenseInputSchema`, `formatVnd()`, `computeExpenseSummary()`
- `src/lib/domain/streak.ts`: `CoupleStreakState`, `toLocalDateKey()`, `shiftDateKey()`, `getDaysBetweenKeys()`, `canRestoreStreak()`, `applyCoupleStreakActivity()`, `applyStreakRestore()`
- `src/lib/domain/safety.ts`: `UNPAIR_COOLDOWN_DAYS = 7`, `ARCHIVE_RETENTION_DAYS = 30`, `UNPAIR_CONFIRM_PHRASE`, `DELETE_ACCOUNT_CONFIRM_PHRASE`, `RECENT_LOGIN_WINDOW_MS = 270_000`, `CoupleExportPayload`, `isConfirmPhraseMatch()`, `computeUnpairTiming()`, `computeArchiveTiming()`, `getRemainingDays()`, `isUnpairDue()`, `isCoupleReadOnly()`, `mapDeleteAccountError()`, `buildCoupleExportPayload()`, `triggerJsonDownload()`
- `src/lib/domain/theme.ts`: `THEME_IDS = ["celadon", "oatmilk", "indigo", "midnight"]`, `DEFAULT_THEME_ID = "celadon"`, `ThemeId`, `SpaceBackgroundConfig`, `spaceBackgroundConfigSchema`, `DEFAULT_SPACE_BACKGROUND`
- `src/lib/domain/media.ts`: `MAX_SINGLE_IMAGE_BYTES = 160_000`, `MAX_SINGLE_IMAGE_DATA_URL = 220_000`, `compressImageFileToDataUrl()`
- `src/lib/preview/store.ts`: `PREVIEW_SPACE_LABEL`, isolated getters/setters & event keys for preview-only state (zero imports from `firebase`).

- [x] **Step 1: Write failing tests in `tests/unit/domain-v2.test.ts`**
  Test: `memoryInputSchema` (1..4 images, rejects 5 images, rejects `> 720_000` chars); `normalizeMemoryImages` (`{ image }` -> `[image]`); `media.ts` compression cap (`<= 160 KB` bin / `<= 220 KB` data URL, rejects oversize); avatar/cover (`<= 220 KB`), chat photo (`<= 260 KB`), chat audio (`<= 260 KB`, `1-300s`); `computeExpenseSummary` with `equal` and `treat`; `pin-lock` 30s lockout after 5 wrong tries + reset; `computeUnpairTiming`/`computeArchiveTiming` (`*Ms` fields); `streak` active-couple requires both partners on same day + 1/month 1-day-gap restore; `weather` fallback contains zero `"Open-Meteo"` string + generic template suggestions for arbitrary city.
- [x] **Step 2: Run test to verify it fails**
  Run: `npx vitest run tests/unit/domain-v2.test.ts`
  Expected: FAIL.
- [x] **Step 3: Implement all 12 `src/lib/domain/*` modules and `src/lib/preview/store.ts`**
- [x] **Step 4: Run unit tests to verify pass**
  Run: `npx vitest run tests/unit/domain-v2.test.ts`
  Expected: PASS.

---

### Task 2: Hardened Firebase Adapters (`src/lib/firebase/*`), API Routes & Legacy Domain Removal

**Files:**
- Modify: `src/lib/firebase/client.ts`, `src/lib/firebase/pairing.ts`, `src/lib/firebase/handbook.ts`, `src/lib/firebase/memories.ts`, `src/lib/firebase/chat.ts`, `src/lib/firebase/dates.ts`, `src/lib/firebase/expenses.ts`, `src/lib/firebase/space-sync.ts`, `src/lib/firebase/safety.ts`, `src/lib/rate-limit.ts`, `src/app/api/weather/route.ts`, `src/app/api/dates/ics/route.ts`
- Delete obsolete legacy modules superseded by `src/lib/domain/*`: `src/lib/couples/invite.ts`, `src/lib/security/pin-lock.ts`, `src/lib/streak/daily-streak.ts`, `src/lib/theme/space-background.ts`, `src/lib/media/image-resize.ts`, `src/lib/date-planner/*` (update any remaining callers in `tests/unit/` cleanly)
- Test: `tests/unit/firebase-adapters.test.ts` (update `tests/unit/date-planner.test.ts`, `expenses.test.ts`, `streak.test.ts`, `slice1..5` imports to `@/lib/domain/*`)

**Interfaces (Produces):**
- `src/lib/firebase/client.ts`: `getFirebaseDb()` (`persistentLocalCache` + `persistentMultipleTabManager` with `getFirestore` fallback)
- `src/lib/firebase/pairing.ts`: `UserSpace` (with `pendingMergeFromCoupleId`, `unpairEffectiveAtMs`, `archiveExpiresAtMs`), `getUserSpace()`, `createSoloSpaceForUser()`, `refreshFirebaseInviteCode()`, `joinFirebaseCoupleWithMerge()`, `resumePendingSoloMerge(uid)`
- `src/lib/firebase/handbook.ts`: `loadCoupleHandbooks()`, `saveMyHandbook()`, `loadVisiblePartnerNotes()` (2 filtered `where()` queries), `createPartnerNote()`, `updatePartnerNote()`, `deletePartnerNote()`
- `src/lib/firebase/memories.ts`: `loadVisibleMemories()` (2 filtered `where()` queries), `createMemory(coupleId, uid, name, avatar, input)`, `toggleMemoryReaction()`, `addMemoryComment()`, `loadVisitedPlaces(coupleId)`, `createVisitedPlace(coupleId, uid, input)`
- `src/lib/firebase/chat.ts`: `subscribeCoupleMessages()`, `sendCoupleMessage()`
- `src/lib/firebase/dates.ts`: `loadCoupleHeroSettings()`, `updateCoupleHeroSettings()`, `loadDatePlans()`, `createDatePlan()`, `updateDatePlan()`, `loadBucketList()`, `createBucketItem()`, `loadMilestones()`, `createMilestone()`
- `src/lib/firebase/expenses.ts`: `loadExpenses()`, `subscribeExpenses()`, `createExpense()`, `toggleExpenseSettled()`, `deleteExpense()`
- `src/lib/firebase/space-sync.ts`: `subscribeCoupleBackgroundConfig()`, `saveCoupleBackgroundConfig()`, `subscribeCoupleMoods()`, `saveMyDailyMood()`, `subscribeCoupleStreak()`, `recordCloudStreakActivity()`, `restoreCloudBrokenStreak()`
- `src/lib/firebase/safety.ts`: `requestCoupleUnpair()`, `cancelCoupleUnpair()`, `finalizeUnpairIfDue()`, `leaveArchivedCouple(coupleId, uid)`, `exportCoupleDataFromCloud()`, `deleteMyAccountAndData(uid)`

- [x] **Step 1: Write failing tests in `tests/unit/firebase-adapters.test.ts`**
  Mock Firestore SDK & Auth and test:
  - `loadVisiblePartnerNotes` & `loadVisibleMemories` issue 2 filtered `where()` queries (never unfiltered reads).
  - `joinFirebaseCoupleWithMerge` Phase A sets `memberIds: [...target.memberIds, uid]` and `pendingMergeFromCoupleId`, Phase B chunks `writeBatch` (`<= 200` ops), preserves `isSecret`/`isPrivate`, deletes `oldSoloCoupleId` & `oldSoloInviteCode`; `resumePendingSoloMerge` is idempotent even if `oldSoloCoupleId` is already gone.
  - `deleteMyAccountAndData` rejects when `lastSignInTime > 4.5 min` (`auth/requires-recent-login`) BEFORE deleting any Firestore doc; when original `ownerId` deletes account in `active`/`unpair_pending`, surviving partner reverts to `solo` with `memberIds: [survivingUid]`, `partnerId: null`, and can subsequently create an invite & merge a new partner without re-adding the deleted UID; `leaveArchivedCouple` deletes couple & subcollections when last member leaves.
  - `GET /api/weather` & `GET /api/dates/ics`: validate `400`/`422` structured `{ error: { code, message } }`, `429` with `X-RateLimit-*` + `Retry-After`, `500`/timeout fallback (`AbortSignal.timeout(5000)`) free of `"Open-Meteo"`, `.ics` `Cache-Control: no-store`.
- [x] **Step 2: Run test to verify it fails**
  Run: `npx vitest run tests/unit/firebase-adapters.test.ts`
  Expected: FAIL.
- [x] **Step 3: Implement all Firebase adapters & API routes, migrate existing unit test imports to `@/lib/domain/*`, and remove superseded legacy modules**
- [x] **Step 4: Run all Vitest unit tests & typecheck**
  Run: `npm test; npm run typecheck`
  Expected: PASS (wait: if Task 3 components still import legacy files before Task 3 runs, keep thin 1-line re-exports in legacy paths ONLY until Task 6 finishes, or delete in Task 6 — note exact cleanup in Task 6!).

---

### Task 3: Visual World CSS, Fonts, `SpaceProvider`, Responsive `AppShell` & Auth Flows

**Files:**
- Modify: `src/app/globals.css`, `src/app/layout.tsx`, `src/messages/vi.json`, `src/lib/i18n.ts`, `src/components/security/pin-lock-gate.tsx`, `src/components/safety/unpair-status-banner.tsx`, `src/components/theme/palette-switcher.tsx`, `src/components/theme/background-picker.tsx`, `src/components/auth/login-form.tsx`, `src/components/auth/onboarding-form.tsx`, `src/components/auth/invite-accept-card.tsx`
- Create: `src/components/providers/space-provider.tsx`, `src/components/layout/app-shell.tsx`
- Delete: `src/components/layout/mobile-shell.tsx`, `tests/unit/mobile-shell.test.tsx`
- Create/Update Test: `tests/unit/app-shell.test.tsx`, `tests/unit/i18n.test.ts`

**Interfaces (Produces):**
- `src/components/providers/space-provider.tsx`: `useSpace()` -> `{ mode: "loading" | "preview" | "cloud", authUser, space, coupleStatus, viewerProfile, partnerName, themeId, setThemeId, backgroundConfig, updateBackgroundConfig, pendingMergeError, retryPendingMerge, refreshSpace, signOutUser }`

- [x] **Step 1: Write failing tests in `tests/unit/app-shell.test.tsx` & `tests/unit/i18n.test.ts`**
  Test:
  - `AppShell` renders Desktop left rail (`248px`, `+ Tạo nhanh điều nhỏ bé`, 5 tabs + `Chi tiêu chung` + `Cài đặt`, mode indicator) and Mobile bottom 5-tab bar (`>= 44x44px` hit areas); Quick Create sheet opens cleanly.
  - Even with pre-seeded preview `localStorage`, `mode === "cloud"` hides Preview banner (`"Bạn đang xem thử dữ liệu mẫu"`), runs `finalizeUnpairIfDue`, surfaces 30-day archive expiry banner when `archiveExpiresAtMs <= now`, and cleans up all `onSnapshot` listeners on logout/unmount.
  - `PinLockGate` locks input for 30s after 5 wrong attempts.
  - `vi.json` contains zero forbidden tech terms (`JSON`, `.ics`, `Firestore`, `Open-Meteo`, `Locket`, `react`).
- [x] **Step 2: Run test to verify it fails**
  Run: `npx vitest run tests/unit/app-shell.test.tsx tests/unit/i18n.test.ts`
  Expected: FAIL.
- [x] **Step 3: Implement `globals.css` (4 WCAG AA themes: `celadon`, `oatmilk`, `indigo`, `midnight`), `layout.tsx` (`Be Vietnam Pro`, `Literata`, `JetBrains Mono`), `SpaceProvider` (with `resumePendingSoloMerge` + `finalizeUnpairIfDue` + listener teardown), `AppShell`, `PinLockGate`, `UnpairStatusBanner`, theme pickers, and auth forms**
  Ensure zero eyebrows/kickers, zero emoji icons, zero nested cards, and clear error + Retry banner if Firestore read fails.
- [x] **Step 4: Run tests & typecheck to verify pass**
  Run: `npx vitest run tests/unit/app-shell.test.tsx tests/unit/i18n.test.ts; npm run typecheck`
  Expected: PASS.

---

### Task 4: Modular Home (`/`) & Sổ tay 2 lớp (`/handbook`)

**Files:**
- Create: `src/components/home/home-workspace.tsx`, `src/components/home/anniversary-card.tsx`, `src/components/home/bilateral-status-bar.tsx`, `src/components/home/home-digest-column.tsx`, `src/components/handbook/handbook-workspace.tsx`, `src/components/handbook/profile-ledger.tsx`, `src/components/handbook/profile-editor-sheet.tsx`, `src/components/handbook/partner-notes-panel.tsx`, `src/components/handbook/note-editor-sheet.tsx`
- Modify: `src/app/page.tsx`, `src/app/handbook/page.tsx`, `src/components/streak/streak-sheet.tsx`
- Delete: `src/components/today/bento-hub.tsx`, `src/components/handbook/handbook-preview.tsx`
- Test: `tests/unit/home-handbook.test.tsx`

**Interfaces:**
- Consumes: `useSpace()`, `src/lib/firebase/handbook.ts`, `src/lib/firebase/dates.ts`, `src/lib/firebase/space-sync.ts`, `src/lib/preview/store.ts`.

- [x] **Step 1: Write failing tests in `tests/unit/home-handbook.test.tsx`**
  Test:
  - With pre-seeded preview `localStorage`, `mode === "cloud"` with empty Firestore renders honest loading -> actionable empty state and NEVER shows `"Minh Anh"`, `"318 ngày"`, or `/images/demo/*`.
  - On `/`, inline editing anniversary date & cover (`<= 220 KB`) updates Cloud; `"Đang nhớ bạn"` triggers pulse & bilateral streak/mood bar update; Firestore failure displays error + Retry button.
  - On `/handbook`, 1-tap address copy shows `"Đã sao chép"`, allergy alert stands out without one-sided `border-l-4`, secret note toggle works and is read-only locked when `coupleStatus === "archived"`.
- [x] **Step 2: Run test to verify it fails**
  Run: `npx vitest run tests/unit/home-handbook.test.tsx`
  Expected: FAIL.
- [x] **Step 3: Implement modular Home & Handbook components (`<= 300` lines each), wire pages, and delete legacy monoliths**
- [x] **Step 4: Run tests & typecheck to verify pass**
  Run: `npx vitest run tests/unit/home-handbook.test.tsx; npm run typecheck`
  Expected: PASS.

---

### Task 5: Modular Kỷ niệm 4 chế độ & Đa ảnh (`/memories`) & Nhắn tin (`/chat`)

**Files:**
- Create: `src/components/memories/memories-workspace.tsx`, `src/components/memories/photo-swipe-viewer.tsx`, `src/components/memories/journal-feed.tsx`, `src/components/memories/photo-gallery.tsx`, `src/components/memories/memory-composer-sheet.tsx`, `src/components/memories/place-composer-sheet.tsx`, `src/components/chat/chat-workspace.tsx`, `src/components/chat/chat-message-list.tsx`, `src/components/chat/chat-composer.tsx`, `src/components/chat/chat-side-panel.tsx`
- Modify: `src/components/memories/visited-places-map.tsx`, `src/app/memories/page.tsx`, `src/app/chat/page.tsx`
- Delete: `src/components/memories/memories-preview.tsx`, `src/components/chat/chat-preview.tsx`, `src/components/chat/call-overlay.tsx`
- Test: `tests/unit/memories-chat.test.tsx`

**Interfaces:**
- Consumes: `useSpace()`, `src/lib/firebase/memories.ts`, `src/lib/firebase/chat.ts`, `src/lib/firebase/space-sync.ts`, `src/lib/domain/media.ts`, `src/lib/preview/store.ts`.

- [x] **Step 1: Write failing tests in `tests/unit/memories-chat.test.tsx`**
  Test:
  - `MemoryComposerSheet`: allows 1..4 photos, rejects 5th photo or batch `> 720 KB` with Vietnamese error, supports `getUserMedia` camera capture with graceful fallback to file input, and triggers `recordCloudStreakActivity` / preview streak on post.
  - `PhotoSwipeViewer`: renders 1..4 photo carousel (`1/4`..`4/4`), migrates legacy single-`image` memory, disables reactions/comments when `isPrivate: true`, and forbids `"Locket"` in UI/ARIA labels.
  - `VisitedPlacesMap`: creates/lists `visited_places` and cleanly calls `map.remove()` on unmount.
  - `ChatWorkspace`: zero voice/video call buttons (`call-overlay` removed), desktop renders `ChatSidePanel` (miss-you summary + shared chat photo gallery), sends text/photo/voice (`<= 255 KB`), triggers streak update on message send, and shows miss-you toast without spamming list.
  - `cloud` empty state contains zero demo fixtures (`Minh Anh`, `/images/demo/*`) and shows Retry on Firestore error.
- [x] **Step 2: Run test to verify it fails**
  Run: `npx vitest run tests/unit/memories-chat.test.tsx`
  Expected: FAIL.
- [x] **Step 3: Implement modular Memories & Chat components (`<= 300` lines each), wire pages, and delete legacy monoliths + `call-overlay.tsx`**
- [x] **Step 4: Run tests & typecheck to verify pass**
  Run: `npx vitest run tests/unit/memories-chat.test.tsx; npm run typecheck`
  Expected: PASS.

---

### Task 6: Modular Hẹn hò (`/dates`), Chi tiêu (`/expenses`), Cài đặt (`/settings`) & Final Legacy Wrapper Cleanup

**Files:**
- Create: `src/components/dates/dates-workspace.tsx`, `src/components/dates/date-plan-list.tsx`, `src/components/dates/date-plan-sheet.tsx`, `src/components/dates/weather-suggestions-panel.tsx`, `src/components/dates/bucket-milestone-panel.tsx`, `src/components/expenses/expenses-workspace.tsx`, `src/components/expenses/expense-summary-bar.tsx`, `src/components/expenses/expense-sheet.tsx`, `src/components/settings/settings-workspace.tsx`, `src/components/settings/pairing-card.tsx`, `src/components/settings/security-theme-card.tsx`, `src/components/settings/backup-danger-card.tsx`
- Modify: `src/app/dates/page.tsx`, `src/app/expenses/page.tsx`, `src/app/settings/page.tsx`
- Delete: `src/components/dates/dates-preview.tsx`, `src/components/expenses/expenses-preview.tsx`, `src/components/settings/settings-preview.tsx`, `src/lib/chat/preview-store.ts`, `src/lib/couples/invite.ts`, `src/lib/security/pin-lock.ts`, `src/lib/streak/daily-streak.ts`, `src/lib/theme/space-background.ts`, `src/lib/media/image-resize.ts`, `src/lib/date-planner/`
- Test: `tests/unit/dates-expenses-settings.test.tsx`

**Interfaces:**
- Consumes: `useSpace()`, `src/lib/firebase/dates.ts`, `src/lib/firebase/expenses.ts`, `src/lib/firebase/safety.ts`, `src/lib/preview/store.ts`.

- [x] **Step 1: Write failing tests in `tests/unit/dates-expenses-settings.test.tsx`**
  Test:
  - `DatesWorkspace`: searches custom city outside the 5 presets (`Đà Lạt` / `Sa Pa`) showing generic handbook-filtered indoor/outdoor suggestions, filters out handbook allergies, exports calendar `.ics` & Google Calendar link, applies suggestion, and saves completed date as memory.
  - `ExpensesWorkspace`: maps `Mình mời`/`Người ấy mời` to canonical `splitMode: "treat"` + correct `paidBy`, renders bilateral summary bar consistently.
  - `SettingsWorkspace`: enforces `TÁCH KHÔNG GIAN` & `XÓA TÀI KHOẢN` (surfaces `auth/requires-recent-login` clearly when re-auth needed), switches 4 themes (`celadon`, `oatmilk`, `indigo`, `midnight`), and shows `"Rời không gian đã lưu trữ"` + read-only locks when `coupleStatus === "archived"`.
- [x] **Step 2: Run test to verify it fails**
  Run: `npx vitest run tests/unit/dates-expenses-settings.test.tsx`
  Expected: FAIL.
- [x] **Step 3: Implement modular Dates, Expenses & Settings components (`<= 300` lines each), wire pages, and delete all remaining legacy monoliths & old `src/lib/` wrappers**
- [x] **Step 4: Run full Vitest suite & typecheck to verify pass**
  Run: `npm test; npm run typecheck`
  Expected: PASS.

---

### Task 7: 4-Tier Verification, Dual-Viewport Playwright E2E, Visual Gate & Goldfish Review

**Files:**
- Modify: `tests/e2e/navigation.spec.ts`
- Modify: `DONE.md`, `SUMMARY.md`, `IN-PROGRESS.md`

- [x] **Step 1: Expand `tests/e2e/navigation.spec.ts` for dual-viewport (`390x844` + `1280x800`), `click-path-audit` & F5 reload**
  Verify all 7 modules, Preview banner visibility, responsive desktop rail vs mobile bottom bar, 1..4 photo composer, journal/gallery/map tabs, chat without call buttons, date weather + custom city + `.ics` + bucket/milestones, expenses balance + settle, 4 themes (`celadon`, `oatmilk`, `indigo`, `midnight`), PIN 4-digit setup + 5-fail 30s lockout, backup download + unpair cancel, F5 reload persistence, zero console/page errors, and zero leaked tech jargon.
- [x] **Step 2: Run Tier 1 & Tier 2 static + security checks**
  Run: `npm test; npm run typecheck; npm run lint; npm run build; npm audit --audit-level=high`
  Expected: all PASS with zero high+ audit vulnerabilities.
- [x] **Step 3: Run Tier 3 Production Playwright E2E (Mobile + Desktop) + Impeccable Detector + Visual Finish Review**
  Run: `$env:PLAYWRIGHT_USE_START='1'; $env:PLAYWRIGHT_PORT='3006'; npx playwright test`
  Run: `C:\Users\tamin\.agents\skills-full\impeccable\scripts\impeccable.cmd detect --json --changed`
  Capture Desktop (`1280x800`) and Mobile (`390x844`) screenshots into `.impeccable/review/` and dispatch `impeccable-finish-reviewer` (or degraded visual/code check if unavailable). Fix any material findings in one batch and re-verify.
- [x] **Step 4: Run Tier 4 Goldfish `code-review` & `security-review` + `humanizer-vi` copy audit**
  Dispatch fresh `research` subagent with `SPEC.md` + `DESIGN.md` + `git diff` (0% chat history). Verify zero secrets, zero `catch {}`, zero demo bleed, and clean Vietnamese copy.
- [x] **Step 5: Update `DONE.md`, `SUMMARY.md`, `IN-PROGRESS.md` and present Gate 3 before commit/merge**
  Check `git diff --stat` and file sizes (`< 5 MB`, no secrets), then report all measured outputs and request approval to commit/merge.
