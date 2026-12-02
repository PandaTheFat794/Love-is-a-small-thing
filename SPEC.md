# SPEC.md — Love is a small thing (v1)

> Trạng thái: **Đã duyệt (Gate 1–2 passed)** — bắt đầu triển khai theo lộ trình vertical slices trong `TODO.md`.

## 1. Objective & Product Positioning

**Love is a small thing** là ứng dụng web di động (Mobile-first Web App / PWA) dành riêng cho các cặp đôi, tập trung vào triết lý *"yêu là nhớ và nâng niu những điều nhỏ bé về nhau"*.

- **Mục tiêu kinh doanh**: Sản phẩm thương mại đầu tay, deploy chạy thật, miễn phí toàn bộ tính năng v1 để ổn định trải nghiệm và thu hút người dùng trước khi mở gói Pro theo cặp đôi (1 người nâng cấp cả 2 cùng hưởng).
- **Nền tảng**: Mobile-first Web App / PWA (Next.js App Router), cài được ra màn hình chính iOS/Android (Add to Home Screen), không tốn phí App Store/Google Play ở giai đoạn đầu.
- **Ngôn ngữ**: Tiếng Việt mặc định, tách chuỗi theo cấu trúc i18n (`messages/vi.json`) để mở rộng tiếng Anh sau.
- **Phong cách thẩm mỹ**: *Warm Paper / Editorial Scrapbook* — bảng màu mặc định **Hồng dâu (`rosewater`)** sống động và lãng mạn (cho phép đổi thêm chủ đề *Hoàng hôn*, *Oải hương*, *Rượu vang* trong Cài đặt), thẻ giống bưu thiếp, polaroid và sổ tay giấy, điều hướng bottom tab dùng 1 tay trên điện thoại.

---

## 2. Phạm vi v1 (In-Scope) vs Ngoài phạm vi (Out-of-Scope)

### In-Scope (v1)
1. **Tài khoản, Ghép đôi & Riêng tư**:
   - Đăng nhập bằng Google OAuth và Email/Password.
   - **Dùng ngay từ 1 người**: Tạo không gian ngay sau khi đăng ký (điền hồ sơ bản thân, viết ghi chú về người yêu, lưu kỷ niệm trước), mời đối phương ghép đôi bất cứ lúc nào qua link hoặc mã mời 6 ký tự (hết hạn sau 72h, có thể tạo lại).
   - **Khóa nhanh mã PIN 4 số** (tùy chọn trong Cài đặt) để tránh người khác mượn điện thoại mở xem trực tiếp.
   - **Cơ chế hủy ghép đôi "7 ngày suy nghĩ lại"**: Ẩn sâu trong Cài đặt, yêu cầu nhập câu xác nhận, gửi email thông báo cho cả 2 bên, có thời gian chờ 7 ngày (1 trong 2 có thể hủy yêu cầu nếu làm lành). Hết 7 ngày, không gian chuyển sang trạng thái **Lưu trữ chỉ đọc 30 ngày** kèm tính năng xuất dữ liệu JSON trước khi dọn dẹp. Luôn có luồng **Xóa tài khoản** độc lập để đảm bảo an toàn dữ liệu cá nhân và xử lý trường hợp ghép nhầm.
2. **Trụ cột 1 — Sổ tay về nhau (2 lớp)**:
   - *Lớp 1 — Hồ sơ tự điền của mỗi người*: Ảnh đại diện cá nhân (`avatar_key`, có thể tự đổi), tên, biệt danh, ngày sinh, cảnh báo **Dị ứng** (hiển thị nổi bật), **Món ăn yêu thích**, **Nước uống tủ** (kèm gu cụ thể: ít đá, 30% đường...), **Điều không thích**, **Sở thích**, **Địa chỉ** (nhà/công ty/trường kèm nút Copy 1 chạm), **Số đo & Size đồ** (chiều cao, cân nặng, áo, quần, giày, nhẫn), và các mục tùy biến tự thêm.
   - *Lớp 2 — Ghi chú nhỏ về người ấy*: Do mình tự viết về đối phương (phân loại: Ý tưởng quà tặng, Thói quen nhỏ, Ăn uống, Khác), có công tắc **Bí mật (chỉ mình tôi thấy)** vs **Chia sẻ cho đối phương xem**.
3. **Trụ cột 2 — Kỷ niệm (Lướt kiểu Locket + Thư viện + Bản đồ địa điểm)**:
   - **Lướt kiểu Locket**: Trải nghiệm xem từng khoảnh khắc toàn khung (chạm/vuốt chuyển bài), caption đè nhẹ lên ảnh, **thanh thả cảm xúc nhanh** (`❤️`, `🥰`, `🔥`, `🥺`, `😂`) và **bình luận trực tiếp** ngay dưới mỗi khoảnh khắc; tối đa **6 ảnh/bài** tự nén WebP phía client (~200–350 KB/ảnh) lưu trên R2 Private.
   - **Chế độ hiển thị**: Chung 2 người (mặc định) hoặc **Riêng tư (chỉ mình tôi thấy)**.
   - **Thư viện ảnh (Photo Grid)**: Tổng hợp lưới ảnh từ Timeline; bấm vào ảnh mở ngay bài tương ứng ở chế độ Lướt.
   - **Bản đồ địa điểm đã đi (Photo-Pin Map)**: Bản đồ tương tác (Leaflet + OpenStreetMap/CARTO) hiển thị **ảnh chụp tại địa điểm đó dưới dạng ghim ảnh (photo pins)** trực tiếp trên bản đồ; bấm vào ghim để phóng xem ảnh, ghi chú, đánh giá và mở chỉ đường Google Maps.
4. **Trụ cột 3 — Trang chủ, Nhắn tin cặp đôi, Lịch hẹn hò & Đếm ngày**:
   - **Trang chủ & Đếm ngày bên nhau**: Ảnh bìa cá nhân hóa cho từng cặp đôi (`couples.cover_key`, đổi ảnh trực tiếp), nút nhấn nhanh 1 chạm **"Đang nhớ bạn"** (gửi tín hiệu nổi tim & đồng bộ vào hộp thoại chat), hiển thị số ngày từ ngày bắt đầu yêu + mốc sắp tới.
   - **Nhắn tin cặp đôi (`/chat`)**: Không gian nhắn tin riêng của 2 người (tin nhắn chữ, gửi ảnh kỷ niệm nhanh và thẻ xung *"Đang nhớ bạn"*).
   - **Lịch hẹn hò (Date Planner)**: Nút **"+ Lên lịch"** tạo nhanh buổi hẹn (tiêu đề, ngày giờ, thành phố/tọa độ, địa điểm + link Google Maps, lịch trình theo giờ, checklist chuẩn bị, ghi chú, trạng thái `proposed` → `confirmed` → `completed` / `cancelled`). Khi đánh dấu `completed`, có nút 1 chạm **"Lưu thành Kỷ niệm"** tạo nhanh bài trên Timeline với sẵn ngày & địa điểm.
   - **Gợi ý địa điểm & lịch trình hẹn hò**: Gợi ý địa điểm kèm lịch trình theo giờ theo thành phố, buổi (sáng/chiều/tối) và tâm trạng, tự động lọc tránh Dị ứng & ưu tiên Món tủ/Sở thích từ Sổ tay, kèm link Google Maps và nút **"Áp dụng vào Lịch hẹn"** 1 chạm.
   - **Dự báo thời tiết ngày hẹn**: Tra cứu dự báo thời tiết ngày hẹn qua Open-Meteo API (tối đa 16 ngày tới), phân loại rõ `Trời đẹp` / `Hơi thất thường` / `Thời tiết xấu` và tự động gợi ý chuyển sang lịch trình trong nhà khi dự báo mưa lớn/nắng gắt.
   - **Danh sách "Muốn cùng nhau làm" (Date Bucket List)**: Lưu ý tưởng theo nhóm (Ăn uống, Đi chơi, Du lịch, Ở nhà), nút 1 chạm **"Lên lịch hẹn"** chuyển thành buổi hẹn thật.
   - **Nhắc nhở**: Nút xuất lịch `.ics` / thêm nhanh Google Calendar + Email nhắc tự động qua Resend (trước buổi hẹn 24h; trước sinh nhật & mốc kỷ niệm lớn 3 ngày và đúng ngày).

### Out-of-Scope (v1 — đẩy sang v1.1 / v2)
- **Quản lý chi tiêu cặp đôi** (lên kế hoạch ở **v1.1** ngay sau khi v1 chạy ổn định; chừa sẵn vị trí mở rộng trong kiến trúc).
- **Thu phí / Paywall / Gói Pro** (VietQR/PayOS/SePay hoặc Stripe) — chỉ bật sau khi v1 ổn định; v1 gắn sẵn `plan_tier` trên `couples`.
- Gọi video/voice, widget màn hình khóa native iOS/Android.
- Web Push Notification realtime cho mọi hành động nhỏ.
- AI gợi ý quà tặng / kế hoạch hẹn hò.

---

## 3. Kiến trúc kỹ thuật & Hạ tầng (Free-Tier Friendly)

- **Frontend & BFF**: Next.js (App Router, TypeScript, Tailwind CSS), PWA manifest + service worker tối giản (app shell & offline fallback).
- **Auth & Database**: **Firebase Authentication** (Google OAuth + Email/Password) + **Cloud Firestore** với **Firestore Security Rules** cô lập theo `memberIds` / `authorId` / `isSecret` / `isPrivate` (file tham khảo PostgreSQL/RLS trước đó vẫn lưu tại `supabase/migrations/202612020001_initial_schema.sql`).
- **Object Storage (Ảnh)**: Cloudflare R2 (Private bucket — miễn phí egress) hoặc ảnh nén WebP/JPEG kích thước nhỏ; upload qua Presigned PUT URL, hiển thị qua Signed GET URL ngắn hạn.
- **Email & Lịch chạy định kỳ**: Resend (gửi email nhắc lịch, email cảnh báo yêu cầu hủy ghép đôi) + Vercel Cron (chạy mỗi ngày để gửi nhắc nhở & xử lý các yêu cầu hủy ghép đôi quá hạn 7 ngày).
- **Hosting**: Vercel.
- **Chiến lược cập nhật dữ liệu**: Firebase Client SDK + Next.js Route Handlers cho API ngoài/cron (`Open-Meteo`, `.ics`, Resend).

---

## 4. Thiết kế cơ sở dữ liệu (Cloud Firestore + Security Rules)

Mọi tài liệu thuộc không gian cặp đôi đều gắn với `coupleId` và mảng `memberIds` trên `couples/{coupleId}` để cô lập dữ liệu qua Firestore Security Rules (cấu trúc SQL tham khảo lưu ở `supabase/migrations/202612020001_initial_schema.sql`).

| Collection / Subcollection | Trường chính | Quyền Security Rules |
|---|---|---|
| `users/{uid}` | `uid`, `email`, `displayName`, `nickname`, `avatarDataUrl`, `birthday`, `coupleId` | Tự đọc/sửa hồ sơ mình; người cùng `coupleId` được đọc. |
| `couples/{coupleId}` | `name`, `anniversaryDate`, `coverKey`, `status` (`solo`\|`active`\|`unpair_pending`\|`archived`), `ownerId`, `partnerId`, `memberIds`, `inviteCode`, `inviteExpiresAt`, `planTier` | Chỉ `request.auth.uid in resource.data.memberIds` đọc/cập nhật. |
| `couple_invites/{code}` | `coupleId`, `ownerId`, `expiresAt` | Người dùng đã đăng nhập đọc để kiểm tra mã mời; xóa khi ghép đôi xong. |
| `couples/{cid}/handbooks/{uid}` | `avatarDataUrl`, `name`, `nickname`, `birthday`, `allergies`, `height`, `weight`, `sizes`, `drinks`, `foods`, `dislikes`, `hobbies`, `addresses`, `customFields` | Thành viên couple đọc; chỉ `request.auth.uid == uid` ghi. |
| `couples/{cid}/partner_notes/{id}` | `authorId`, `category`, `title`, `content`, `isSecret`, `createdAt`, `updatedAt` | Chỉ `authorId` sửa/xóa; đối phương chỉ đọc được khi `isSecret == false`. |
| `memories`, `visited_places`, `couple_messages`, `date_plans`, `bucket_list_items`, `milestones` | Tách thành subcollections dưới `couples/{cid}/...` theo từng slice | Ràng buộc `memberIds` và cờ `isPrivate` / `authorId`. |

---

## 5. Hợp đồng API & Route Handlers chính

- `POST /api/couples/join` — Nhập mã mời 6 ký tự (hoặc từ link `/invite/[code]`), kiểm tra mã còn hạn & couple đích chưa đủ 2 người, gọi RPC transaction `join_couple_with_merge` để:
  1. Gộp tài khoản B vào `couple_members` của couple A và đổi `couples.status = 'active'`.
  2. **Luật gộp dữ liệu khi cả 2 đều đang ở chế độ `solo`**: Nếu B đã tạo không gian `solo` trước đó, tự động di chuyển toàn bộ `personal_handbooks`, `partner_notes`, `memories`, `memory_photos`, `date_plans`, `bucket_list_items`, `milestones` của B sang `couple_id` của A (giữ nguyên cờ `is_secret` / `is_private` và key ảnh R2, giữ `anniversary_date` của A nếu đã điền hoặc lấy của B nếu A để trống), sau đó đánh dấu/xóa không gian `solo` cũ rỗng của B. Chặn ghép nếu B đang thuộc một couple `active` hoặc `unpair_pending` khác.
- `POST /api/uploads/presign` — Xác thực session + quyền sở hữu `memory_id` / `avatar`, kiểm tra MIME (`image/webp`, `image/jpeg`, `image/png`) và `size_bytes <= 1_500_000`, trả về Presigned PUT URL của R2 với key `couples/{couple_id}/...`.
- `GET /api/media/[photoId]` (hoặc batch presign khi render server) — Kiểm tra RLS quyền đọc ảnh (đặc biệt chặn ảnh của bài `is_private = true`), trả Signed GET URL hết hạn 15 phút.
- `GET /api/dates/[id]/ics` — Trả về file `.ics` chuẩn RFC 5545 để thêm vào Apple/Google Calendar.
- `GET /api/weather?city=...&date=YYYY-MM-DD` — Tra cứu dự báo thời tiết ngày hẹn từ Open-Meteo Geocoding + Forecast (cache 30 phút, timeout 5s), phân loại `good` / `mixed` / `bad` / `unavailable` để hiển thị trên lịch hẹn và lọc gợi ý địa điểm trong nhà/ngoài trời.
- `POST /api/couples/unpair/request` & `POST /api/couples/unpair/cancel` — Khởi tạo/hủy thời gian chờ 7 ngày + gửi email thông báo cho cả 2 người.
- `GET /api/couples/export` — Xuất toàn bộ sổ tay, ghi chú (của bản thân + công khai), nhật ký và lịch hẹn dưới dạng JSON.
- `POST /api/account/delete` — Xóa tài khoản, thu hồi phiên và dọn dữ liệu cá nhân/ảnh R2 liên quan.
- `GET /api/cron/daily` (bảo vệ bằng `CRON_SECRET`) — Quét gửi email nhắc lịch/mốc kỷ niệm qua Resend (idempotent qua `email_notification_logs`) và chuyển các `unpair_pending` quá 7 ngày sang `archived`.

---

## 6. Yêu cầu Bảo mật & Quyền riêng tư

1. **Cô lập tuyệt đối giữa các cặp đôi (Firestore Rules)**: Mọi đọc/ghi Firestore đều được kiểm tra bằng `request.auth.uid in resource.data.memberIds` trong `firestore.rules`; không dựa vào kiểm tra `if` thuần ở frontend.
2. **Bảo vệ dữ liệu bí mật**: `partner_notes.isSecret == true` và `memories.isPrivate == true` bị chặn ngay trong Firestore Security Rules (`isSecret == false || authorId == request.auth.uid`).
3. **Ảnh R2 không public**: Không bật Public Access cho bucket R2; mọi ảnh tải lên đều có giới hạn dung lượng, định dạng, và số lượng (tối đa 6 ảnh/bài).
4. **Khóa PIN 4 số**: Là lớp khóa màn hình cục bộ trên thiết bị (hash bằng WebCrypto PBKDF2 + salt lưu trong storage thiết bị, tự khóa khi ẩn tab/quá thời gian chờ); quên PIN có nút đăng xuất & đăng nhập lại bằng Google/Email.
5. **Chống lạm dụng endpoint nhạy cảm**: Rate-limit endpoint nhập mã mời `/api/couples/join` (chống brute-force mã 6 ký tự) và endpoint cấp presigned URL.

---

## 7. Tiêu chí nghiệm thu v1 (Acceptance Criteria)

- [ ] Người dùng mới đăng ký bằng Google hoặc Email/Password có thể dùng ngay Sổ tay, Timeline, Lịch hẹn ở chế độ 1 người, sau đó ghép đôi thành công với người thứ 2 bằng link hoặc mã 6 ký tự.
- [ ] Cả 2 xem được Hồ sơ tự điền của nhau (copy nhanh địa chỉ bằng 1 chạm, thấy rõ cảnh báo dị ứng), và ghi được Ghi chú nhỏ về đối phương (ghi chú bật "Bí mật" hoàn toàn không hiển thị phía đối phương kể cả qua API).
- [ ] Đăng bài Timeline kèm tối đa 6 ảnh: ảnh được tự nén WebP phía client trước khi upload R2 Private, hiển thị mượt trên Timeline & Photo Grid; bài bật "Riêng tư" hoàn toàn ẩn với đối phương; bài chung hỗ trợ thả tim và bình luận.
- [ ] Tạo Date Bucket List → chuyển thành Lịch hẹn hò → xuất file `.ics` / mở Google Calendar → sau khi hoàn thành bấm "Lưu thành Kỷ niệm" tạo đúng bài trên Timeline; màn hình chính đếm đúng số ngày yêu & hiển thị mốc sắp tới; cron gửi đúng 1 email nhắc/sự kiện không trùng lặp.
- [ ] Cơ chế hủy ghép đôi 7 ngày hoạt động đúng (đặt yêu cầu, gửi mail, hủy yêu cầu, quá hạn chuyển `archived` chỉ đọc + xuất JSON); xóa tài khoản hoạt động sạch.
- [ ] Kiểm thử tự động: unit/integration tests pass cho business logic & RLS isolation; Playwright E2E pass các luồng lõi trên viewport mobile (`390×844`); `npm run build` và typecheck/lint sạch lỗi.
