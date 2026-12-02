# SUMMARY.md — Love is a small thing

## Mục tiêu
Sản phẩm thương mại đầu tay **Love is a small thing** — Mobile-first Web App / PWA cho cặp đôi ghi nhớ và nâng niu những điều nhỏ bé về nhau. Miễn phí toàn bộ ở v1 để ổn định và kéo người dùng, kiến trúc sẵn sàng mở gói Pro theo cặp đôi ở v2.

## Trạng thái hiện tại
- **Pha**: Đã hoàn thành **Slice 0 (Bootstrap, PWA, i18n, Warm Paper shell, Supabase clients + SQL RLS schema, Vitest & Playwright)**. Sẵn sàng sang **Slice 1 (Auth, Solo-Start, Ghép đôi & Khóa PIN 4 số)**.
- **Kiểm chứng mới nhất (`measured`, 2026-12-02)**:
  - `npm run typecheck`: PASS (`tsc --noEmit`)
  - `npm run lint`: PASS (`eslint .`)
  - `npm test`: PASS (2 test files, 3 tests)
  - `npm run build`: PASS (compiled 8.3s, 9/9 static pages, First Load JS 103–106 kB)
  - `npm run test:e2e`: PASS (2/2 mobile `390×844` tests trong 13.1s)
- **Trở ngại / Điểm cần xác nhận**: Chưa điền `.env.local` (Supabase / R2 / Resend). Git repo đã gắn remote GitHub (`main` / `develop`).

## Kiến trúc chốt cho v1
- **Stack**: Next.js 15 (App Router, TS, Tailwind v4, PWA) + Supabase (Auth Google/Email, PostgreSQL + RLS) + Cloudflare R2 (Private bucket, ảnh WebP nén client) + Resend + Vercel.
- **Thẩm mỹ & Ngôn ngữ**: Tiếng Việt mặc định (`src/messages/vi.json`); *Photo-First Intimate Journal* (`Be Vietnam Pro` + `Lora`, nền hồng ấm **Hồng dâu — `rosewater`**, cho phép đổi chủ đề trong Cài đặt) kèm hiệu ứng chuyển trang mượt.
- **3 trụ cột v1**: (1) Sổ tay về nhau 2 lớp (Hồ sơ tự điền + ảnh đại diện + Ghi chú nhỏ có công tắc Bí mật), (2) Kỷ niệm kiểu Locket (lướt khoảnh khắc, thả react & bình luận, Thư viện ảnh, Bản đồ Leaflet ghim ảnh chụp trực tiếp theo địa điểm), (3) Trang chủ đổi ảnh bìa + nút **"Đang nhớ bạn"** + **Nhắn tin cặp đôi (`/chat`)** + Lịch hẹn hò (`+ Lên lịch`, gợi ý địa điểm/lịch trình theo thời tiết Open-Meteo & Sổ tay) + Đếm ngày & `.ics`/Email nhắc.
- **Ghép đôi & An toàn**: Dùng ngay 1 người + mời link/mã 6 ký tự (RPC `join_couple_with_merge` gộp sạch dữ liệu nếu cả 2 đang `solo`); hủy ghép đôi 7 ngày "suy nghĩ lại" → archive 30 ngày + xuất JSON; khóa PIN 4 số cục bộ.
- **v1.1 (Deferred)**: Quản lý chi tiêu cặp đôi.

## Số liệu
- Build First Load JS: `103–106 kB`, Middleware: `95.3 kB` (`measured`).
- Kích thước ảnh WebP sau nén client mục tiêu: ~200–350 KB/ảnh, giới hạn 6 ảnh/bài (`estimated`).

## Con trỏ tài liệu
- Đặc tả & DB schema: `SPEC.md` | Migration SQL: `supabase/migrations/202612020001_initial_schema.sql`
- Lộ trình: `TODO.md` | Đã hoàn thành: `DONE.md` | Bước kế tiếp: `IN-PROGRESS.md`
