# DONE.md

## 2026-12-02 — Gate 1–2 & Slice 0: Khởi tạo khung dự án, PWA, i18n, Warm Paper UI, SQL RLS Schema & Test Suite
- Chốt đặc tả sản phẩm v1 (`SPEC.md`, bao gồm luật gộp dữ liệu `solo → active`), lộ trình 7 vertical slices (`TODO.md`), khởi tạo Next.js 15 + TypeScript + Tailwind v4 + PWA manifest + i18n `vi` + giao diện Mobile-first 4 tab (*Warm Paper / Editorial Scrapbook*) + Supabase SSR clients/middleware + migration SQL 13 bảng với RLS & RPC `join_couple_with_merge` + Vitest & Playwright (`390×844`).
- **Đường dẫn dự án**: `d:\Code\Trường rác\Love is a small thing`
- **Kiểm chứng thực tế (`measured`)**:
  - `npm run typecheck` → PASS (`tsc --noEmit`, 5.79s)
  - `npm run lint` → PASS (`eslint .`, 7.54s)
  - `npm test` → PASS (`Test Files 2 passed (2)`, `Tests 3 passed (3)`, 4.90s)
  - `npm run build` → PASS (`Compiled successfully in 8.3s`, 9/9 static pages, First Load JS `103–106 kB`, Middleware `95.3 kB`)
  - `npm run test:e2e` → PASS (`2 passed (13.1s)` trên `mobile-chrome` viewport `390×844`)

## 2026-12-02 — Chốt bảng màu Hồng dâu (`rosewater`), chuyển bộ chọn màu vào Cài đặt & thêm Chiều cao / Cân nặng
- Nâng cấp toàn bộ 5 màn hình theo phong cách *Warm Paper / Editorial Scrapbook* với bảng màu mặc định **Hồng dâu (`rosewater`)**, thiệp Hero `.hero-postcard` nền màu đậm, thu gọn giãn cách từ trên tiêu đề `Lora` (`"318 ngày bên nhau"`).
- Chuyển bộ chọn 4 chủ đề màu sắc (`Hồng dâu`, `Hoàng hôn`, `Oải hương`, `Rượu vang`) vào card **Chủ đề màu sắc** trong `/settings` (giữ `ThemeSync` tự đồng bộ qua `localStorage`), đồng thời thêm trường **Chiều cao** & **Cân nặng** vào phần *Số đo & Size đồ cá nhân* trong `/handbook` và đồng bộ vào `SPEC.md`, `SUMMARY.md`.
- **Đường dẫn dự án**: `d:\Code\Trường rác\Love is a small thing`
- **Kiểm chứng thực tế (`measured`)**:
  - `npm run typecheck` → PASS (`tsc --noEmit`, 4.32s)
  - `npm run lint` → PASS (`eslint .`, 5.71s)
  - `npm test` → PASS (`Test Files 2 passed (2)`, `Tests 3 passed (3)`, 3.66s)
  - `npm run test:e2e` → PASS (`2 passed (4.1s)` trên `mobile-chrome` `390×844`, kiểm tra Chiều cao/Cân nặng ở `/handbook` và đổi 4 bảng màu ở `/settings`)

## 2026-12-02 — Dự báo thời tiết ngày hẹn (Open-Meteo) & Gợi ý địa điểm, lịch trình hẹn hò
- Tạo module phân loại & gọi Open-Meteo thật `src/lib/date-planner/weather.ts` + endpoint `GET /api/weather` (`src/app/api/weather/route.ts`), hỗ trợ 5 thành phố lớn (`Hà Nội`, `TP.HCM`, `Đà Nẵng`, `Đà Lạt`, `Hải Phòng`) + Geocoding và xử lý an toàn khi ngoài khung 16 ngày.
- Tạo engine gợi ý địa điểm + lịch trình theo giờ `src/lib/date-planner/suggestions.ts` tự lọc tránh dị ứng và lồng ghép sở thích/nước uống tủ từ Sổ tay, chuyển sang lịch trình trong nhà khi dự báo thời tiết xấu.
- Nâng cấp `/dates` (thêm tab `Gợi ý`, bộ lọc thành phố/ngày/buổi/tâm trạng, thẻ dự báo thời tiết + nút thử thời tiết xấu/đẹp, lịch trình theo giờ kèm link Google Maps, nút *"Áp dụng vào Lịch hẹn"* 1 chạm), cập nhật `/` và đồng bộ `SPEC.md`, `TODO.md`, `SUMMARY.md`, `supabase/migrations/202612020001_initial_schema.sql`.
- **Đường dẫn dự án**: `d:\Code\Trường rác\Love is a small thing`
- **Kiểm chứng thực tế (`measured`)**:
  - `npm run typecheck` → PASS (`tsc --noEmit`, 5.26s)
  - `npm run lint` → PASS (`eslint .`, 6.19s)
  - `npm test` → PASS (`Test Files 3 passed (3)`, `Tests 9 passed (9)`, 3.87s — gồm `tests/unit/date-planner.test.ts`)
  - `npm run test:e2e` → PASS (`2 passed (4.3s)` trên `mobile-chrome` `390×844`, kiểm tra tab `Gợi ý`, chuyển *"Trời mưa xấu"*, và bấm *"Áp dụng vào Lịch hẹn"*)

## 2026-12-02 — Đại tu giao diện Photo-First Intimate Journal (loại bỏ AI slop & thay bằng ảnh film thật)
- Cắt bỏ mô tả thừa, viền thẻ lồng nhau và "mưa" pill-badge trên toàn bộ 5 màn hình; chuyển sang nền trắng/kem độ tương phản cao (`#FAF8F7` / `#FFFFFF` / `#161113`) với điểm nhấn đỏ dâu `#E11D48` (`globals.css`, `mobile-shell.tsx`).
- Tạo 3 ảnh phong cách máy ảnh film 35mm thật qua `image-generator` lưu tại `public/images/demo/` (`hero-sunset.jpg`, `coffee-date.jpg`, `rainy-evening.jpg`).
- Dựng lại màn hình `/` (full-bleed photo hero `318 ngày bên nhau` + 2 dòng tóm tắt phẳng), `/handbook` (ledger đường kẻ mảnh không lồng thẻ), `/memories` (timeline ảnh film tràn khung), `/dates` (tab gạch chân + timeline dọc gọn gàng), `/settings` (danh sách phẳng kiểu iOS).
- **Đường dẫn dự án**: `d:\Code\Trường rác\Love is a small thing`
- **Kiểm chứng thực tế (`measured`)**:
  - `npm run typecheck` → PASS (`tsc --noEmit`, 4.33s)
  - `npm run lint` → PASS (`eslint .`, 5.66s)
  - `npm test` → PASS (`Test Files 3 passed (3)`, `Tests 9 passed (9)`, 3.49s)
  - `npm run test:e2e` → PASS (`2 passed (4.9s)` trên `mobile-chrome` `390×844`)

## 2026-12-02 — Đổi ảnh bìa/avatar cá nhân, Kỷ niệm lướt kiểu Locket, Google Maps địa điểm đã đi & + Lên lịch
- **Trang chủ (`/`)**: Thêm `TodayHero` (`src/components/today/today-hero.tsx`) cho phép bấm **Đổi ảnh** (nén ảnh phía client qua `src/lib/media/image-resize.ts` và lưu `localStorage`, kèm nút khôi phục mặc định).
- **Sổ tay (`/handbook`)**: Tạo 2 ảnh chân dung film 35mm thật (`public/images/demo/avatar-partner.jpg`, `avatar-mine.jpg`) thay cho vòng tròn chữ cái và gắn nút **Đổi ảnh đại diện** cho từng người.
- **Kỷ niệm (`/memories`)**: Làm mới thành 3 tab **Lướt (kiểu Locket)** (chạm/vuốt hoặc nút trước/sau, thả 5 cảm xúc `❤️🥰🔥🥺😂`, bình luận trực tiếp), **Thư viện**, và **Bản đồ** (nhúng `<iframe>` Google Maps cho các quán ăn, quán cà phê, chỗ chơi hai người từng đi + bộ lọc + form **Lưu chỗ**).
- **Hẹn hò (`/dates`)**: Thêm nút **+ Lên lịch** trên header, form tạo lịch hẹn mới, và liên kết **"Lên lịch →"** từ tab *Muốn làm*.
- **Impact Sync**: Cập nhật `SPEC.md`, `TODO.md`, `SUMMARY.md`, `src/messages/vi.json`, và `supabase/migrations/202612020001_initial_schema.sql` (`couples.cover_key` + bảng `visited_places` kèm RLS & merge `solo → active`).
- **Đường dẫn dự án**: `d:\Code\Trường rác\Love is a small thing`
- **Kiểm chứng thực tế (`measured`)**:
  - `npm run typecheck` → PASS (`tsc --noEmit`, 6.40s)
  - `npm run lint` → PASS (`eslint .`, 12.09s)
  - `npm test` → PASS (`Test Files 3 passed (3)`, `Tests 9 passed (9)`, 7.44s)
  - `npm run test:e2e` → PASS (`2 passed (4.8s)` trên `mobile-chrome` `390×844`)

## 2026-12-02 — Nền hồng ấm hơn, hiệu ứng chuyển trang, nút "Đang nhớ bạn", Nhắn tin (`/chat`) & Bản đồ ghim ảnh (Leaflet)
- **Nền & hiệu ứng chuyển trang**: Làm ấm/sâu hơn bảng màu hồng (`--paper-bg: #FDECEF`, `--desk-bg: #EBC4CE` + glow `#FFE0E7`) và thêm hiệu ứng `.page-enter` khi chuyển tab + `.animate-float-heart` khi thả tim (`globals.css`, `mobile-shell.tsx`).
- **Nút "Đang nhớ bạn" & Nhắn tin (`/chat`)**: Thêm `MissYouButton` trên `/` đồng bộ trực tiếp vào hộp thoại `/chat` (`src/lib/chat/preview-store.ts`, `src/components/chat/chat-preview.tsx`, `src/app/chat/page.tsx`) qua thanh 5 tab (`Hôm nay / Nhắn tin / Kỷ niệm / Hẹn hò / Sổ tay`).
- **Bản đồ ghim ảnh địa điểm đã đi (`/memories` → `Bản đồ`)**: Cài `leaflet` + `@types/leaflet`, tạo `VisitedPlacesMap` (`src/components/memories/visited-places-map.tsx`) hiển thị ảnh chụp trực tiếp thành photo-pin trên bản đồ OpenStreetMap (0 API key), bấm vào ghim mở hộp xem ảnh & chỉ đường Google Maps, và hỗ trợ chọn ảnh khi bấm *Lưu chỗ*.
- **Impact Sync**: Cập nhật `SPEC.md`, `TODO.md`, `SUMMARY.md`, `src/messages/vi.json`, `supabase/migrations/202612020001_initial_schema.sql` (`visited_places.photo_key`, bảng `couple_messages` + RLS + merge `solo → active`).
- **Đường dẫn dự án**: `d:\Code\Trường rác\Love is a small thing`
- **Kiểm chứng thực tế (`measured`)**:
  - `npm run typecheck` → PASS (`tsc --noEmit`, 5.3s)
  - `npm run lint` → PASS (`eslint .`, 6.2s)
  - `npm test` → PASS (`Test Files 3 passed (3)`, `Tests 9 passed (9)`, 3.7s)
  - `npm run test:e2e` → PASS (`2 passed (5.7s)` trên `mobile-chrome` `390×844`, kiểm tra đủ nút *Gửi nhớ bạn*, `/chat`, Locket, Leaflet Photo-Pin Map + mở ảnh tại pin, `+ Lên lịch`, Handbook và 4 bảng màu)

## 2026-12-03 — Slice 1: Firebase Auth (Google & Email), Không gian Solo, Ghép đôi 6 ký tự & Khóa PIN 4 số
- Chuyển lớp Auth & Database sang **Firebase Authentication (Google OAuth + Email/Password)** + **Cloud Firestore** (`src/lib/firebase/client.ts`, `src/lib/firebase/pairing.ts`), cấu hình `.env.local` và hoàn thiện luồng `/login`, `/onboarding` (`solo`), `/invite/[code]`, `/settings` kèm ghép đôi gộp dữ liệu transaction `joinFirebaseCoupleWithMerge`.
- Cài đặt **Khóa PIN 4 số cục bộ** mã hóa WebCrypto PBKDF2-SHA256 (`src/lib/security/pin-lock.ts`, `src/components/security/pin-lock-gate.tsx`) với nút *Khóa ngay* và quên PIN trong Cài đặt.
- **Kiểm chứng thực tế (`measured`)**:
  - `npm run typecheck` → PASS (`tsc --noEmit`)
  - `npm run lint` → PASS (`eslint .`)
  - `npm test` → PASS (`Test Files 4 passed (4)`, `Tests 16 passed (16)`)
  - `npm run test:e2e` → PASS (`2 passed (27.1s)` trên `mobile-chrome` `390×844`)
  - Live Firebase: đăng ký Email + Onboarding ghi Firestore `documents:commit HTTP 200` (tạo thật `users`, `couples`, `couple_invites`); Google `createAuthUri` trả `HTTP 200` (`accounts.google.com`).

## 2026-12-03 — Slice 2: Sổ tay về nhau 2 lớp (Cloud Firestore + `firestore.rules`)
- Tạo helper & schema Zod (`src/lib/firebase/handbook.ts`), luật cô lập cặp đôi & `isSecret` (`firestore.rules`), đồng bộ di chuyển `handbooks` và `partner_notes` trong `joinFirebaseCoupleWithMerge` (`src/lib/firebase/pairing.ts`), và nâng cấp `/handbook` (`src/components/handbook/handbook-preview.tsx`) với chỉnh sửa Hồ sơ cá nhân + đổi ảnh đại diện + CRUD Ghi chú nhỏ (Bí mật / Chia sẻ).
- **Kiểm chứng thực tế (`measured`)**:
  - `npm run typecheck` → PASS (`tsc --noEmit`)
  - `npm run lint` → PASS (`eslint .`)
  - `npm test` → PASS (`Test Files 5 passed (5)`, `Tests 19 passed (19)`)
  - `npm run test:e2e` → PASS (`2 passed (24.8s)` trên `mobile-chrome` `390×844`)

## 2026-12-03 — Slice 3: Kỷ niệm Locket, Bản đồ ghim ảnh, Nhắn tin (`/chat`) realtime & nút "Đang nhớ bạn" nối Cloud Firestore
- Tạo CRUD Firestore & kiểm tra cô lập `isPrivate` cho Kỷ niệm + địa điểm ghim ảnh (`src/lib/firebase/memories.ts`) và nhắn tin realtime `onSnapshot` + đếm *"Đang nhớ bạn"* theo ngày (`src/lib/firebase/chat.ts`).
- Cập nhật `firestore.rules` (khóa `isPrivate`, `authorId`, `senderId`), mở rộng gộp dữ liệu `solo -> active` trong `src/lib/firebase/pairing.ts`, và nối UI thật cho `/memories` (thêm **Đăng ảnh**, react, comment, Lưu chỗ), `/chat` và nút **Gửi nhớ bạn** trên `/`.
- **Kiểm chứng thực tế (`measured`)**:
  - `npm run typecheck` → PASS (`tsc --noEmit`)
  - `npm run lint` → PASS (`eslint .`)
  - `npm test` → PASS (`Test Files 6 passed (6)`, `Tests 23 passed (23)` — gồm `tests/unit/slice3-memories-chat.test.ts`)
  - `npm run test:e2e` → PASS (`2 passed (23.4s)` trên `mobile-chrome` `390×844`)

## 2026-12-03 — Slice 4: Lịch hẹn hò (`/dates`), Bucket List, Mốc nhớ, Trang chủ `/` & Xuất lịch `.ics` / Google Calendar
- Tạo module tính đếm ngày yêu & mốc sắp tới (`src/lib/date-planner/milestones.ts`), sinh file lịch chuẩn RFC 5545 & link Google Calendar (`src/lib/date-planner/ics.ts`, `GET /api/dates/ics` tại `src/app/api/dates/ics/route.ts`), và CRUD Firestore cho `date_plans`, `bucket_list`, `milestones` + `coverDataUrl`/`anniversaryDate` (`src/lib/firebase/dates.ts`).
- Cập nhật `firestore.rules` & mở rộng gộp `solo -> active` trong `src/lib/firebase/pairing.ts`; nâng cấp `TodayHero` (`/` — Đổi ngày yêu & Đổi ảnh bìa lưu Firestore) và `DatesPreview` (`/dates` — CRUD Lịch hẹn, nối `HandbookProfile` thật cho Gợi ý, thêm Ý tưởng Muốn làm, thêm Mốc nhớ, Lưu thành Kỷ niệm, tải `.ics` & Google Calendar).
- **Kiểm chứng thực tế (`measured`)**:
  - `npm run typecheck` → PASS (`tsc --noEmit`)
  - `npm run lint` → PASS (`eslint .`)
  - `npm test` → PASS (`Test Files 7 passed (7)`, `Tests 27 passed (27)` — gồm `tests/unit/slice4-dates-ics.test.ts`)
  - `npm run test:e2e` → PASS (`2 passed (13.5s)` trên `mobile-chrome` `390×844`, gồm test `GET /api/dates/ics`, Bucket List & Mốc nhớ)

## 2026-12-03 — Đại tu giao diện Editorial Photo-First & BottomSheet toàn bộ 5 tab (`feat/ui-editorial-shell-today` → `develop`)
- Chuyển nền mặc định sang **Giấy ấm (`#FAF8F5` + rosewood `#C24156`)** và làm dịu cả 4 bảng màu (`globals.css`, `layout.tsx`, `palette-switcher.tsx`), tối giản header và bottom nav (`mobile-shell.tsx`).
- Dựng `src/components/ui/bottom-sheet.tsx` (`createPortal`, `max-h-[85dvh]` cuộn mượt, `Escape` đóng) để rút toàn bộ form tạo/sửa ra khỏi luồng đọc ở `/` (`today-hero.tsx`), `/memories` (`memories-preview.tsx`), `/dates` (`dates-preview.tsx`), và `/handbook` (`handbook-preview.tsx`).
- Tái cấu trúc `/` (`today-hero.tsx`, `miss-you-button.tsx`, `today-summary.tsx`) bỏ chip đè ảnh và chú thích thừa; `/handbook` sang lưới 2 cột quét nhanh (`Nước tủ` + `Số đo`) kèm dòng kẻ mảnh; `/memories` & `/chat` tinh gọn typography và bong bóng chat (`chat-preview.tsx`).
- **Đường dẫn dự án**: `d:\Code\Trường rác\Love is a small thing`
- **Kiểm chứng thực tế (`measured`)**:
  - `npm run typecheck` → PASS (`tsc --noEmit`)
  - `npm run lint` → PASS (`eslint .`)
  - `npm test` → PASS (`Test Files 7 passed (7)`, `Tests 27 passed (27)`)
  - `npm run test:e2e` → PASS (`2 passed (16.3s)` trên `mobile-chrome` `390×844`)
  - Visual sweep `390×844` (`/`, `/handbook`, `/dates`, `/memories`, `/chat`): `0` lỗi console/mạng, BottomSheet áp sát đáy (`bottom = 844`).

## 2026-12-03 — Slice 5: Hủy ghép đôi 7 ngày "suy nghĩ lại", Lưu trữ chỉ đọc 30 ngày, Xuất JSON & Xóa tài khoản độc lập (`feat/slice-5-unpair-export-delete` → `develop`)
- Tạo module `src/lib/firebase/safety.ts` & cập nhật `src/lib/firebase/pairing.ts`: thêm chu kỳ `unpair_pending` (7 ngày) -> `archived` (30 ngày chỉ đọc via `finalizeUnpairIfDue`), xuất JSON (`exportCoupleDataFromCloud` & `buildPreviewExportPayload`, lọc nghiêm qua `filterVisiblePartnerNotes` / `filterVisibleMemories` để không rò rỉ bí mật của đối phương), và `deleteMyAccountAndData` (chặn `lastSignInTime > 4.5 phút` trước khi xóa Firestore, dọn dữ liệu riêng, rời `memberIds` hoặc xóa space `solo`, xóa Auth user & PIN cục bộ).
- Cập nhật `firestore.rules` thêm `isCoupleWritable(coupleId)` chặn mọi `create`/`update` khi `status == 'archived'`, vẫn giữ quyền đọc/xuất JSON 30 ngày và quyền thành viên tự rời `memberIds` khi xóa tài khoản.
- Tạo banner đếm ngược toàn app `src/components/safety/unpair-status-banner.tsx` gắn vào `src/components/layout/mobile-shell.tsx` và nâng cấp `src/components/settings/settings-preview.tsx` với nút **Tải JSON** thật, accordion **Khu vực nhạy cảm**, cùng 2 `BottomSheet` xác nhận bằng cụm `"TÁCH KHÔNG GIAN"` và `"XÓA TÀI KHOẢN"`.
- **Đường dẫn dự án**: `d:\Code\Trường rác\Love is a small thing`
- **Kiểm chứng thực tế (`measured`)**:
  - `npm run typecheck` → PASS (`tsc --noEmit`)
  - `npm run lint` → PASS (`eslint .`)
  - `npm test` → PASS (`Test Files 8 passed (8)`, `Tests 32 passed (32)` — gồm `tests/unit/slice5-safety.test.ts`)
  - `npm run test:e2e` → PASS (`2 passed (32.8s)` trên `mobile-chrome` `390×844`, gồm test tải `.json`, validate cụm từ xác nhận, banner 7 ngày & hủy tách)
  - Visual sweep `390×844` (`/settings` + `"Tách không gian chung"` BottomSheet): `0` lỗi console, tải file JSON `3,862` bytes, `dialogBottom = 844`.

## 2026-12-05 — Đại tu Bento Blush v2, Tùy chỉnh nền, Chat thoại/Video, Chuỗi giữ lửa & Slice 6 Security/Build (`feat/slice-6-security-release` → `develop`)
- Thiết kế lại toàn bộ frontend theo concept **Bento Blush & Berry Rose** (`globals.css`, `layout.tsx`, `mobile-shell.tsx`, `bento-hub.tsx`): thẻ đếm ngày pastel dịu `.hero-soft-blush`, nút tim cố định vị trí + pill thông báo nổi, thẻ `Tâm trạng hôm nay`, 5 tab điều hướng dưới đáy kèm nút `+` trên header, và bộ đổi nền không gian (`src/lib/theme/space-background.ts`, `src/components/theme/background-picker.tsx`).
- Nâng cấp trải nghiệm chi tiết: bản đồ Leaflet mở tile OpenStreetMap qua CSP + bỏ cờ mặc định & đóng khung thẻ quán (`visited-places-map.tsx`, `next.config.ts`); bình luận Locket dễ đọc hơn + chụp ảnh trực tiếp qua `getUserMedia` (`memories-preview.tsx`); `/chat` thêm chấm online cạnh tên, đếm `Nhớ bạn` + toast không trôi tin, ghi âm `MediaRecorder` và xem trước gọi thoại/video (`chat-preview.tsx`, `call-overlay.tsx`); đơn giản hóa ngôn ngữ nút sao lưu dữ liệu trong `/settings`.
- Bổ sung tính năng **Chuỗi giữ lửa mỗi ngày** kiểu TikTok (`src/lib/streak/daily-streak.ts`, `src/components/streak/streak-sheet.tsx`) gắn vào `/`, `/chat`, `/memories` và Quick Action, kèm khôi phục chuỗi 1 lần/tháng và unit tests (`tests/unit/streak.test.ts`).
- Hoàn tất dọn route Supabase cũ, bổ sung `src/lib/rate-limit.ts` và chạy `security-review` (`firestore.rules`, PBKDF2 PIN, CSP, Zod, quét secrets/XSS) + `npm run build` sạch cho Release.
- **Đường dẫn dự án**: `d:\Code\Trường rác\Love is a small thing`
- **Kiểm chứng thực tế (`measured`)**:
  - `npm run typecheck` → PASS (`tsc --noEmit`)
  - `npm run lint` → PASS (`eslint .`)
  - `npm test` → PASS (`Test Files 9 passed (9)`, `Tests 35 passed (35)`)
  - `npm run build` → PASS (`Compiled successfully in 5.2s`, `14/14` routes, First Load JS shared `103 kB`)
  - `npm run test:e2e` → PASS (`2 passed (15.7s)` trên `mobile-chrome` `390×844`)

## 2026-12-05 — Nhật ký, Quản lý chi tiêu (`/expenses`), Đồng bộ Firestore 2 máy, Dọn code cũ & Release `v1.0.0` (`feat/v1-journal-expenses-sync` → `develop` → `main`)
- Dọn 3 component trang chủ cũ chưa dùng (`today-hero.tsx`, `miss-you-button.tsx`, `today-summary.tsx`) và rà bỏ các thuật ngữ kỹ thuật trên giao diện (`JSON`, `.ics`, `Open-Meteo`, `Locket`, `react`, thông báo cấu hình Firebase/Domain) sang tiếng Việt thân thiện dễ hiểu (`vi.json`, `login-form.tsx`, `call-overlay.tsx`, `dates-preview.tsx`, `mobile-shell.tsx`, `bento-hub.tsx`).
- Khôi phục tab **Nhật ký** ngay trong `/memories` (`memories-preview.tsx` — 4 tab: `Lướt ảnh`, `Nhật ký`, `Thư viện`, `Bản đồ`, lọc riêng tư/chung và lối tắt `Viết nhật ký`) và tạo module **Quản lý chi tiêu** (`/expenses`, `expenses-preview.tsx`, `src/lib/firebase/expenses.ts`) với tổng chi tháng, chia đôi 50/50 / mời riêng, đánh dấu đã chia, xóa và thẻ tóm tắt `Chi tiêu tháng này` ngay trên `/`.
- Đồng bộ toàn bộ tính năng mới lên Cloud Firestore (`src/lib/firebase/space-sync.ts`, `chat.ts`, `pairing.ts`, `safety.ts`, `firestore.rules`): `backgroundConfig` (Nền không gian), `daily_moods` (Tâm trạng hôm nay), `streak` (Chuỗi giữ lửa mỗi ngày), tin nhắn thoại `audio` (`<= 255 KB`), và `expenses` (bao gồm merge `solo -> active`, xuất bản sao lưu và dọn khi xóa tài khoản).
- **Đường dẫn dự án**: `d:\Code\Trường rác\Love is a small thing`
- **Kiểm chứng thực tế (`measured`)**:
  - `npm run typecheck` → PASS (`tsc --noEmit`)
  - `npm run lint` → PASS (`eslint .`)
  - `npm test` → PASS (`Test Files 10 passed (10)`, `Tests 38 passed (38)` — gồm `tests/unit/expenses.test.ts` & test `audio` trong `slice3-memories-chat.test.ts`)
  - `npm run build` → PASS (`Compiled successfully in 3.3s`, `15/15` routes gồm `/expenses`, First Load JS shared `103 kB`)
  - `npm run test:e2e` → PASS (`2 passed (18.1s)` trên `mobile-chrome` `390×844` ở bản production cổng `3005`, kiểm tra đủ `Chi tiêu tháng này` -> `/expenses`, tab `Nhật ký`, `Chuỗi giữ lửa` 14→15 ngày)

## 2026-12-14 — v2 Clean Rebuild (Gốm Men Ngọc & Ấn Đỏ, Tasks 0–7, Gate 3)
- Xây dựng lại toàn bộ 7 module (`/`, `/handbook`, `/memories`, `/chat`, `/dates`, `/expenses`, `/settings`) cùng `/login`, `/onboarding`, `/invite/[code]` theo visual world **Gốm Men Ngọc & Ấn Đỏ** (`celadon`, `oatmilk`, `indigo`, `midnight` dark mode WCAG AA), font `Be Vietnam Pro` + `Literata` + `JetBrains Mono` (`tabular-nums`), Desktop `248px` left pine rail + bố cục 2 cột (`1280×800`) và Mobile 1 tay (`390×844`).
- Tách kiến trúc 4 lớp (`src/lib/domain/`, `src/lib/firebase/`, `src/lib/preview/`, `src/components/*`), gỡ `@supabase/*`, xóa `supabase/` và `call-overlay.tsx`, bổ sung đăng tối đa 4 ảnh/kỷ niệm (`<= 720 KB`), lọc truy vấn 2 nhánh tránh `PERMISSION_DENIED`, gộp `solo -> active` 2 pha idempotent, khóa ghi hết hạn `unpair_pending` / `archived`, bổ sung CSP cho Google Sign-In (`apis.google.com`, `*.firebaseapp.com`), và xử lý toàn bộ phát hiện P1 từ Visual Review + Goldfish Tier 4 Review.
- **Đường dẫn dự án**: `d:\Code\Trường rác\Love is a small thing`
- **Kiểm chứng thực tế (`measured`, sau chỉnh sửa cuối cùng):**
  - `npm test` → PASS (`Test Files 16 passed (16)`, `Tests 67 passed (67)`)
  - `npm run typecheck` → PASS (`tsc --noEmit`, exit `0`)
  - `npm run lint` → PASS (`0 errors`, `11 warnings` `@next/next/no-img-element` trên ảnh base64/data URL động)
  - `npm run build` → PASS (`15/15` routes compiled cleanly, First Load JS shared `103 kB`)
  - `npx playwright test --workers=1` (`PLAYWRIGHT_USE_START=1`, port `3006`) → PASS (`6/6` tests trên `mobile-chrome` `390×844` + `desktop-chromium` `1280×800`, `0` lỗi console/CSP/page, `0` tràn ngang)
  - `impeccable detect --json --changed` → `[]` (`0` vi phạm craft floor)
  - Visual Finish Reviewer (14 PNG trong `.impeccable/review/`) & Goldfish Tier 4 Reviewer → `0 P0 / 0 P1` sau vòng vá; `npm audit --audit-level=high` ghi nhận `10` upstream advisories (`2 moderate`, `6 high`, `2 critical` thuộc `firebase`/`@grpc/grpc-js`, `next@15`/`postcss`, `vitest`/`tinypool`, `zod` — giữ nguyên không ép major upgrade ngoài phạm vi).
