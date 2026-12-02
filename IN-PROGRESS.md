# IN-PROGRESS.md

## Bước kế tiếp ngay sau đây
- Triển khai **Slice 4** trên nhánh mới từ `develop`: nối **Lịch hẹn hò (`/dates`: tạo lịch hẹn `+ Lên lịch`, áp dụng gợi ý địa điểm/thời tiết, Bucket List, Mốc nhớ, xuất `.ics`)** và **Trang chủ (`/`: đổi ảnh bìa & ngày kỷ niệm)** với Cloud Firestore.

## Quyết định đang treo
- Nhớ copy nội dung `firestore.rules` (đã cập nhật thêm `memories`, `visited_places`, `messages`) vào **Firebase Console → Firestore → Rules → Publish** trước khi chia sẻ cho người dùng thật; Cloudflare R2 và Resend gắn sau khi cần lưu ảnh gốc dung lượng lớn hoặc gửi email nhắc tự động.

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
