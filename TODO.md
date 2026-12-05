# TODO.md — Lộ trình triển khai v1 (Vertical Slices)

> Thứ tự triển khai theo từng vertical slice (`DB → API → UI → Test`). Mỗi slice hoàn thành phải chạy được end-to-end và build xanh.

## Chờ chốt trước khi code (Gate 1–2)
- [x] User duyệt `SPEC.md` và `TODO.md` (đã bổ sung luật gộp dữ liệu `solo -> active`)
- [x] Chốt Auth & Database chính: **Firebase Auth (Google + Email/Password) + Cloud Firestore** (`love-is-a-small-thing`); R2/Resend gắn khi tới Slice 3–4.

---

## P0 — Slice 0: Khởi tạo khung dự án & Hạ tầng (DONE)
- [x] Khởi tạo Next.js (App Router, TypeScript, Tailwind CSS) + cấu hình PWA (`manifest.ts`, icon, viewport mobile-first)
- [x] Thiết lập Design Tokens phong cách *Warm Paper / Editorial Scrapbook* (màu sắc, font tiếng Việt chuẩn dấu `Be Vietnam Pro` + `Lora`, layout bottom navigation 4 tab: Hôm nay / Sổ tay / Kỷ niệm / Hẹn hò + Cài đặt)
- [x] Cấu trúc i18n tối giản (`src/messages/vi.json` + helper `t()`)
- [x] Thiết lập Supabase client (server/browser/middleware pass-through an toàn khi chưa có env) + migration SQL ban đầu cho 13 bảng, RLS đầy đủ & RPC `join_couple_with_merge`
- [x] Thiết lập bộ test: Vitest (unit/integration) + Playwright (mobile E2E `390×844`) và xác minh pass thực tế

## P0 — Slice 1: Auth, Không gian 1 người, Ghép đôi & Khóa PIN (DONE)
- [x] Schema & Helper Firestore: `users`, `couples`, `couple_invites` (`src/lib/firebase/client.ts`, `src/lib/firebase/pairing.ts`)
- [x] UI & Flow đăng nhập/đăng ký (Firebase Auth Google OAuth + Email/Password tại `/login`)
- [x] Tự tạo `couple` trạng thái `solo` sau onboarding (`/onboarding`: nhập tên, biệt danh, ngày bắt đầu yêu tùy chọn)
- [x] Luồng mời & ghép đôi qua link `/invite/[code]` và nhập mã 6 ký tự (`joinFirebaseCoupleWithMerge` transaction + rate-limit)
- [x] Tính năng Khóa nhanh mã PIN 4 số phía thiết bị (PBKDF2 SHA-256 + salt cục bộ, màn hình mở khóa `PinLockGate`, quên PIN → đăng nhập lại)
- [x] Test unit/integration cho join code & PIN 4 số (`tests/unit/slice1-auth-pin.test.ts`) + Playwright E2E (`tests/e2e/navigation.spec.ts`) + verify live Firebase Auth & Firestore (`documents:commit HTTP 200`)

## P0 — Slice 2: Trụ cột 1 — Sổ tay về nhau (2 lớp) (DONE)
- [x] Schema Firestore + Security Rules: `couples/{cid}/handbooks/{uid}`, `couples/{cid}/partner_notes/{id}` (`firestore.rules`, `src/lib/firebase/handbook.ts`)
- [x] UI Tab Sổ tay: chuyển nhanh giữa *"Về người ấy"* và *"Hồ sơ của tôi"*
- [x] UI & CRUD Hồ sơ tự điền: Ảnh đại diện cá nhân (nén & lưu Firestore), Dị ứng (banner cảnh báo nổi bật), Món ăn yêu thích, Nước uống tủ + gu uống, Điều không thích, Sở thích, Địa chỉ (kèm Copy 1 chạm), Số đo (Chiều cao/Cân nặng) & Size đồ, mục tùy biến
- [x] UI & CRUD *"Ghi chú nhỏ về người ấy"* với phân loại + công tắc Bí mật/Chia sẻ (`isSecret`) + xóa ghi chú
- [x] Impact Sync & Test: di chuyển `handbooks` + `partner_notes` khi ghép đôi `solo -> active` (`src/lib/firebase/pairing.ts`) + unit test cô lập `isSecret` (`tests/unit/slice2-handbook.test.ts`) + E2E Playwright (`tests/e2e/navigation.spec.ts`)

## P0 — Slice 3: Trụ cột 2 — Timeline Kỷ niệm, Bản đồ ghim ảnh & Nhắn tin (DONE — bản Firestore nén client)
- [x] Schema Firestore + Security Rules: `couples/{cid}/memories/{id}`, `couples/{cid}/visited_places/{id}`, `couples/{cid}/messages/{id}` (`firestore.rules`, `src/lib/firebase/memories.ts`, `src/lib/firebase/chat.ts`)
- [ ] Tích hợp Cloudflare R2 (tùy chọn nâng cấp dung lượng ảnh lớn): `POST /api/uploads/presign` + Signed GET URL
- [x] Nén ảnh client-side (`fileToCompressedDataUrl`, `720px / 0.78`, giới hạn Zod `<= 260 KB`) lưu trực tiếp Firestore không cần trả phí Storage
- [x] UI Tab Kỷ niệm (`/memories`): **Đăng ảnh**, **Lướt kiểu Locket** (react emoji & bình luận trực tiếp), **Thư viện ảnh**, và **Bản đồ ghim ảnh (Leaflet + OpenStreetMap + Lưu chỗ)**
- [x] Impact Sync & Test: di chuyển `memories`, `visited_places`, `messages` khi ghép đôi `solo -> active` (`src/lib/firebase/pairing.ts`) + unit test cô lập `isPrivate` & `countMissYouToday` (`tests/unit/slice3-memories-chat.test.ts`) + Playwright E2E

## P0 — Slice 4: Trụ cột 3 — Lịch hẹn hò, Bucket List, Đếm ngày & Nhắc lịch (Cơ bản DONE)
- [x] Schema Firestore + Rules: `date_plans`, `bucket_list`, `milestones` (`firestore.rules`, `src/lib/firebase/dates.ts`, đồng bộ merge `solo -> active` ở `src/lib/firebase/pairing.ts`)
- [x] UI Tab Hôm nay (Dashboard): Đếm ngày bên nhau + **Đổi ngày yêu** + đổi ảnh bìa cá nhân lưu Firestore (`src/components/today/today-hero.tsx`), nút **"Đang nhớ bạn"** đồng bộ Firestore (`src/components/today/miss-you-button.tsx`)
- [x] Module **Nhắn tin cặp đôi (`/chat`)**: đồng bộ realtime `onSnapshot` trên Firestore, gửi tin chữ/ảnh/thẻ *"Đang nhớ bạn"* đồng bộ từ Trang chủ (`src/components/chat/chat-preview.tsx`)
- [x] UI & CRUD Lịch hẹn hò: nút **"+ Lên lịch"** + checklist + nút 1 chạm **"Lưu thành Kỷ niệm"** (`src/components/dates/dates-preview.tsx`)
- [x] Engine gợi ý địa điểm + lịch trình hẹn hò theo thời tiết & Sổ tay (nối dữ liệu thật `HandbookProfile` của người ấy khi đăng nhập) + API dự báo thời tiết ngày hẹn (`GET /api/weather`)
- [x] Nối dữ liệu thật Firestore vào màn hình Lịch hẹn & Gợi ý địa điểm (lưu `itinerary`, `checklist`)
- [x] UI & CRUD Danh sách "Muốn cùng nhau làm" (Date Bucket List) & "Mốc nhớ" + nút 1 chạm **"Lên lịch →"**
- [x] Xuất lịch `.ics` (`GET /api/dates/ics`) + nút thêm nhanh **Google Calendar**
- [ ] Tích hợp Resend + `GET /api/cron/daily` gửi email nhắc (trước buổi hẹn 24h; trước sinh nhật/mốc lớn 3 ngày & đúng ngày) chống trùng lặp
- [x] Test unit cho bộ tính mốc ngày yêu (`src/lib/date-planner/milestones.ts`) & sinh file `.ics` (`tests/unit/slice4-dates-ics.test.ts`) + Playwright E2E

## P1 — Slice 5: Hủy ghép đôi 7 ngày, Xuất dữ liệu & Xóa tài khoản (DONE)
- [x] Luồng yêu cầu hủy ghép đôi (ẩn trong accordion **Khu vực nhạy cảm** ở Cài đặt, BottomSheet xác nhận cụm `"TÁCH KHÔNG GIAN"`; gửi email cảnh báo để mở rộng khi gắn domain Resend)
- [x] Banner đếm ngược 7 ngày "suy nghĩ lại" (`UnpairStatusBanner` gắn toàn app) + nút hủy yêu cầu cho cả 2 thành viên
- [x] Tự chuyển `archived` (chỉ đọc 30 ngày qua `finalizeUnpairIfDue` + `firestore.rules`) + xuất JSON dữ liệu (`exportCoupleDataFromCloud` / `buildPreviewExportPayload`, lọc sạch ghi chú/kỷ niệm riêng tư của đối phương)
- [x] Luồng Xóa tài khoản độc lập (`deleteMyAccountAndData`: kiểm tra `lastSignInTime` tránh mồ côi dữ liệu, dọn sạch dữ liệu riêng + rời `memberIds` hoặc xóa `solo` + xóa Auth user + xóa PIN cục bộ)
- [x] Unit tests (`tests/unit/slice5-safety.test.ts`) + Playwright E2E (`tests/e2e/navigation.spec.ts`) + Visual sweep `390×844`

## P1 — Slice 6: Kiểm thử toàn diện, Bảo mật & Deploy Production
- [x] Chạy checklist `security-review` (`firestore.rules` cross-couple/private/archived, PBKDF2 PIN, Upstash rate-limit, Zod API validation, XSS/CSP & secrets grep)
- [x] Chạy Playwright E2E full luồng trên mobile viewport (`390×844`) + đại tu UI Bento Blush v2 (`SpaceBackground`, `BentoHub`, `Chuỗi giữ lửa` kiểu TikTok, Chụp ảnh trực tiếp, Ghi âm & Xem trước gọi thoại/video)
- [x] Tinh chỉnh UI/UX dựa trên review thực tế (làm dịu màu pastel hero & nút `+`, lấp khoảng trống, sửa CSP tile bản đồ Leaflet, bỏ thuật ngữ chuyên ngành khỏi giao diện)
- [x] Khôi phục tab **Nhật ký** (`/memories`), xây dựng **Quản lý chi tiêu** (`/expenses` + tóm tắt `/` + Firestore), đồng bộ 2 máy (**Nền**, **Tâm trạng**, **Chuỗi giữ lửa**, **Ghi âm**) và dọn 3 component cũ trang chủ
- [x] Release GitFlow: merge `develop -> main` tag `v1.0.0` & push lên GitHub `origin`
- [ ] Publish `firestore.rules` lên Firebase Console + Deploy Production lên Vercel

---

## Backlog sau v1 (chưa triển khai ở v1)
- [x] **v1.1 (Đã đưa vào v1.0.0)**: Module Quản lý chi tiêu cặp đôi (ghi chi tiêu, chia đôi 50/50 / mời riêng, cân bằng công nợ, đồng bộ Firestore)
- [ ] **v1.2**: Tối ưu chuyển đổi & giữ chân (nhắc viết kỷ niệm nhẹ nhàng, chia sẻ thẻ đếm ngày dạng ảnh)
- [ ] **v2.0**: Gói Pro theo cặp đôi (VietQR / PayOS / SePay — dung lượng ảnh lớn, xuất sách kỷ niệm PDF, bộ theme giấy cao cấp) & gói tiếng Anh
