# SUMMARY.md — Love is a small thing

## Mục tiêu
Sản phẩm thương mại đầu tay **Love is a small thing** — Mobile-first Web App / PWA cho cặp đôi ghi nhớ và nâng niu những điều nhỏ bé về nhau. Miễn phí toàn bộ ở v1 để ổn định và kéo người dùng, kiến trúc sẵn sàng mở gói Pro theo cặp đôi ở v2.

## Trạng thái hiện tại
- **Pha**: Hoàn tất **v1.0.0** (Slice 0–6, Bento Blush v2, tab **Nhật ký**, **Quản lý chi tiêu** `/expenses`, đồng bộ Cloud Firestore cho Nền/Tâm trạng/Chuỗi giữ lửa/Ghi âm/Chi tiêu, dọn file cũ và đơn giản hóa ngôn ngữ cho người dùng). Đã merge `develop -> main`, gắn tag `v1.0.0` và đẩy lên GitHub.
- **Kiểm chứng mới nhất (`measured`, 2026-12-05)**:
  - `npm run typecheck`: PASS (`tsc --noEmit`)
  - `npm run lint`: PASS (`eslint .`)
  - `npm test`: PASS (`10` test files, `38` tests)
  - `npm run build`: PASS (`15/15` routes, `Compiled successfully in 3.3s`, First Load JS shared `103 kB`)
  - `npm run test:e2e`: PASS (`2 passed (18.1s)` trên `mobile-chrome` `390×844` ở bản build production)
- **Trở ngại / Lưu ý**: Cần dán `firestore.rules` (đã thêm rule cho `daily_moods` & `expenses`) lên Firebase Console → Rules → Publish trước khi public, và cấu hình biến môi trường khi deploy Vercel.

## Kiến trúc chốt cho v1
- **Stack**: Next.js 15 (App Router, TS, Tailwind v4, PWA) + **Firebase (Auth Google/Email, Cloud Firestore + Security Rules)** + Upstash Redis Rate Limit + Open-Meteo + Leaflet.
- **Thẩm mỹ & Ngôn ngữ**: Tiếng Việt thuần tự nhiên không thuật ngữ kỹ thuật (`src/messages/vi.json`); *Bento Blush & Berry Rose* (`Be Vietnam Pro` + `Bricolage Grotesque`, nền pastel **Hồng phấn `rosewater`**, 4 chủ đề tình yêu, tùy chỉnh nền đồng bộ 2 máy).
- **Trụ cột v1**: (1) Sổ tay về nhau 2 lớp + ảnh đại diện + Ghi chú bí mật, (2) Kỷ niệm 4 chế độ (`Lướt ảnh`, `Nhật ký`, `Thư viện`, `Bản đồ`) + chụp ảnh trực tiếp, (3) Không gian `/` (Hero pastel, Nhớ bạn, Tâm trạng hôm nay, **Chuỗi giữ lửa**, tóm tắt **Chi tiêu tháng này**), `/chat` (chấm online, ghi âm, xem trước gọi thoại/video), `/dates` (Boarding-Pass Ticket, thời tiết, lưu lịch), và `/expenses` (Quỹ chung & chia 50/50).
- **Ghép đôi & An toàn**: Dùng ngay 1 người + mời link/mã 6 ký tự (`joinFirebaseCoupleWithMerge` gộp cả `daily_moods` & `expenses`); hủy ghép đôi 7 ngày → archive 30 ngày + tải bản sao lưu; khóa PIN 4 số PBKDF2-SHA256; CSP + rate-limit API.
- **v1.2+**: Nhắc viết kỷ niệm nhẹ nhàng, gói Pro theo cặp đôi.

## Số liệu
- Build First Load JS: shared `103 kB`, routes `103–331 kB` (`measured`, 2026-12-05).
- Kích thước ảnh WebP/JPEG sau nén client mục tiêu: ~200–350 KB/ảnh (`<= 260 KB` giới hạn Zod Firestore).

## Con trỏ tài liệu
- Đặc tả & DB schema: `SPEC.md` | Migration SQL: `supabase/migrations/202612020001_initial_schema.sql`
- Lộ trình: `TODO.md` | Đã hoàn thành: `DONE.md` | Bước kế tiếp: `IN-PROGRESS.md`
