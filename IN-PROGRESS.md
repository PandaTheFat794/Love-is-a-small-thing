# IN-PROGRESS.md

## Bước kế tiếp ngay sau đây
- Triển khai **Slice 6**:
  - Dán toàn bộ `firestore.rules` (đã cập nhật khóa ghi khi `archived`) lên **Firebase Console → Firestore → Rules → Publish**.
  - Chạy `security-review` checklist rà soát cross-couple, private notes/memories, PIN lock, XSS/CSP và rate-limit.
  - Dừng dev server trước khi chạy `npm run build` sạch trên Windows, chạy lại đủ `typecheck` + `lint` + `test` + `test:e2e`, rồi release merge `develop -> main` (tag `v1.0.0`) và deploy Vercel.
- (Tùy chọn khi có domain gửi mail): gắn Resend + Vercel Cron cho email nhắc hẹn 24h, sinh nhật trước 3 ngày và email cảnh báo hủy ghép đôi.

## Quyết định đang treo
- Copy toàn bộ `firestore.rules` dán vào **Firebase Console → Firestore → Rules → Publish** trước khi public app.
- Chốt xem có dọn các file Supabase/scrapbook cũ chưa dùng trước khi ra `v1.0.0` hay giữ nguyên.

## Trở ngại hiện tại
- Không có trở ngại kỹ thuật chặn Slice 2; `.env.local` đã nối sẵn Firebase project `love-is-a-small-thing`.

## Lệnh chạy thử
```powershell
npm run dev
npm run typecheck
npm run lint
npm test
npm run build
npm run test:e2e
```
