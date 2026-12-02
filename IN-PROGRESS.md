# IN-PROGRESS.md

## Bước kế tiếp ngay sau đây
- Đã gộp xong đợt đại tu giao diện **Editorial Photo-First + BottomSheet** vào `develop`; `feat/ui-editorial-shell-today` sẵn sàng dọn nếu không cần giữ thêm.
- Triển khai **Slice 5** trên nhánh mới từ `develop`: luồng **Hủy ghép đôi 7 ngày "suy nghĩ lại"** (ẩn trong Cài đặt, banner đếm ngược & nút hủy), **Xuất dữ liệu JSON** (`/api/couples/export` hoặc client export có xác thực), và **Xóa tài khoản độc lập**.
- (Tùy chọn khi có domain gửi mail): gắn Resend + Vercel Cron cho email nhắc hẹn 24h & sinh nhật trước 3 ngày.

## Quyết định đang treo
- Copy toàn bộ `firestore.rules` dán vào **Firebase Console → Firestore → Rules → Publish** trước khi chia sẻ cho người dùng thật.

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
