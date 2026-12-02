# SUMMARY.md — Love is a small thing

## Mục tiêu
Sản phẩm thương mại đầu tay **Love is a small thing** — Mobile-first Web App / PWA cho cặp đôi ghi nhớ và nâng niu những điều nhỏ bé về nhau. Miễn phí toàn bộ ở v1 để ổn định và kéo người dùng, kiến trúc sẵn sàng mở gói Pro theo cặp đôi ở v2.

## Trạng thái hiện tại
- **Pha**: Đã hoàn thành **Slice 0–4** và đại tu **UI Editorial Photo-First + BottomSheet** đồng bộ toàn bộ 5 tab (`/` Hôm nay, `/chat`, `/memories`, `/dates`, `/handbook`) + bảng màu **Giấy ấm (`#FAF8F5`)**. Sẵn sàng sang **Slice 5 (Hủy ghép đôi 7 ngày, Xuất JSON & Xóa tài khoản)** và **Slice 6 (Kiểm thử tổng, Security Audit & Deploy Vercel)**.
- **Kiểm chứng mới nhất (`measured`, 2026-12-03)**:
  - `npm run typecheck`: PASS (`tsc --noEmit`)
  - `npm run lint`: PASS (`eslint .`)
  - `npm test`: PASS (`7` test files, `27` tests)
  - `npm run test:e2e`: PASS (`2 passed (16.3s)` trên `mobile-chrome` `390×844`)
  - Browser sweep `390×844` (`/`, `/handbook`, `/dates`, `/memories`, `/chat` + BottomSheet): `0` console/network errors, `dialogBottom = 844`.
  - Live Firebase: Email/Password + Google `createAuthUri HTTP 200` + Firestore `documents:commit HTTP 200`.
- **Trở ngại / Điểm cần xác nhận**: Firestore hiện bật test mode khi dev; cần dán `firestore.rules` lên Console trước khi public. Git repo dùng GitFlow (`main` / `develop`).

## Kiến trúc chốt cho v1
- **Stack**: Next.js 15 (App Router, TS, Tailwind v4, PWA) + **Firebase (Auth Google/Email, Cloud Firestore + Security Rules)** + Cloudflare R2 (Private bucket, ảnh WebP nén client) + Resend + Vercel.
- **Thẩm mỹ & Ngôn ngữ**: Tiếng Việt mặc định (`src/messages/vi.json`); *Editorial Photo-First* (`Be Vietnam Pro` + `Lora`, nền giấy ấm **Giấy ấm — `rosewater` `#FAF8F5`**, cho phép đổi chủ đề trong Cài đặt, `BottomSheet` gom form tạo/sửa khỏi luồng đọc) kèm hiệu ứng chuyển trang mượt.
- **3 trụ cột v1**: (1) Sổ tay về nhau 2 lớp (Hồ sơ tự điền + ảnh đại diện + Ghi chú nhỏ có công tắc Bí mật), (2) Kỷ niệm kiểu Locket (lướt khoảnh khắc, thả react & bình luận, Thư viện ảnh, Bản đồ Leaflet ghim ảnh chụp trực tiếp theo địa điểm), (3) Trang chủ đổi ảnh bìa + nút **"Đang nhớ bạn"** + **Nhắn tin cặp đôi (`/chat`)** + Lịch hẹn hò (`+ Lên lịch`, gợi ý địa điểm/lịch trình theo thời tiết Open-Meteo & Sổ tay) + Đếm ngày & `.ics`/Email nhắc.
- **Ghép đôi & An toàn**: Dùng ngay 1 người + mời link/mã 6 ký tự (RPC `join_couple_with_merge` gộp sạch dữ liệu nếu cả 2 đang `solo`); hủy ghép đôi 7 ngày "suy nghĩ lại" → archive 30 ngày + xuất JSON; khóa PIN 4 số cục bộ.
- **v1.1 (Deferred)**: Quản lý chi tiêu cặp đôi.

## Số liệu
- Build First Load JS: `103–106 kB`, Middleware: `95.3 kB` (`measured`).
- Kích thước ảnh WebP sau nén client mục tiêu: ~200–350 KB/ảnh, giới hạn 6 ảnh/bài (`estimated`).

## Con trỏ tài liệu
- Đặc tả & DB schema: `SPEC.md` | Migration SQL: `supabase/migrations/202612020001_initial_schema.sql`
- Lộ trình: `TODO.md` | Đã hoàn thành: `DONE.md` | Bước kế tiếp: `IN-PROGRESS.md`
