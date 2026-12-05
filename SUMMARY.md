# SUMMARY.md — Love is a small thing

## Mục tiêu
Sản phẩm thương mại đầu tay **Love is a small thing** — Mobile-first Web App / PWA cho cặp đôi ghi nhớ và nâng niu những điều nhỏ bé về nhau. Miễn phí toàn bộ ở v1 để ổn định và kéo người dùng, kiến trúc sẵn sàng mở gói Pro theo cặp đôi ở v2.

## Trạng thái hiện tại
- **Pha**: Đã hoàn thành **Slice 0–5**, đại tu giao diện **Bento Blush v2** (nền tùy chỉnh, chat thoại/call preview, chụp ảnh Locket trực tiếp, **Chuỗi giữ lửa** kiểu TikTok), và bước kiểm chứng/bảo mật **Slice 6**. Sẵn sàng publish `firestore.rules`, `git push` (chờ xác nhận) & deploy Vercel.
- **Kiểm chứng mới nhất (`measured`, 2026-12-05)**:
  - `npm run typecheck`: PASS (`tsc --noEmit`)
  - `npm run lint`: PASS (`eslint .`)
  - `npm test`: PASS (`9` test files, `35` tests)
  - `npm run build`: PASS (`14/14` routes, `Compiled successfully in 5.2s`, First Load JS shared `103 kB`)
  - `npm run test:e2e`: PASS (`2 passed (15.7s)` trên `mobile-chrome` `390×844`)
- **Trở ngại / Lưu ý**: Firestore đang bật test mode khi dev — cần dán `firestore.rules` lên Firebase Console trước khi public. Các tính năng mới phía UI (**Nền không gian**, **Tâm trạng hôm nay**, **Tin nhắn thoại**, **Chuỗi giữ lửa**, **Gọi thoại/video preview**) hiện lưu/chạy cục bộ trên trình duyệt; cần đồng bộ Firestore/WebRTC nếu dùng thật 2 máy. Git dùng GitFlow (`develop` / `feat/*` / `main`).

## Kiến trúc chốt cho v1
- **Stack**: Next.js 15 (App Router, TS, Tailwind v4, PWA) + **Firebase (Auth Google/Email, Cloud Firestore + Security Rules)** + Upstash Redis Rate Limit + Open-Meteo + Leaflet.
- **Thẩm mỹ & Ngôn ngữ**: Tiếng Việt mặc định (`src/messages/vi.json`); *Bento Blush & Berry Rose* (`Be Vietnam Pro` + `Bricolage Grotesque`, nền hồng phấn dịu **Hồng phấn `rosewater`**, 4 chủ đề tình yêu, tùy chỉnh nền không gian + `BottomSheet`).
- **3 trụ cột v1**: (1) Sổ tay về nhau 2 lớp + ảnh đại diện + Ghi chú bí mật, (2) Kỷ niệm Locket (vuốt/react/bình luận lớn, chụp ảnh trực tiếp `getUserMedia`, Thư viện, Bản đồ Leaflet ghim ảnh), (3) Không gian `/` (Hero pastel đếm ngày, nút Nhớ bạn, Tâm trạng hôm nay, **Chuỗi giữ lửa** kiểu TikTok) + **Nhắn tin (`/chat`)** (chấm online, ghi âm, xem trước gọi thoại/video, toast Nhớ bạn) + Lịch hẹn hò (Boarding-Pass Ticket, Open-Meteo, `.ics` / Google Calendar).
- **Ghép đôi & An toàn**: Dùng ngay 1 người + mời link/mã 6 ký tự (`joinFirebaseCoupleWithMerge`); hủy ghép đôi 7 ngày → archive 30 ngày + tải bản sao lưu `.json`; khóa PIN 4 số PBKDF2-SHA256; CSP + rate-limit API.
- **v1.1 (Deferred)**: Quản lý chi tiêu cặp đôi.

## Số liệu
- Build First Load JS: shared `103 kB`, routes `103–331 kB` (`measured`, 2026-12-05).
- Kích thước ảnh WebP/JPEG sau nén client mục tiêu: ~200–350 KB/ảnh (`<= 260 KB` giới hạn Zod Firestore).

## Con trỏ tài liệu
- Đặc tả & DB schema: `SPEC.md` | Migration SQL: `supabase/migrations/202612020001_initial_schema.sql`
- Lộ trình: `TODO.md` | Đã hoàn thành: `DONE.md` | Bước kế tiếp: `IN-PROGRESS.md`
