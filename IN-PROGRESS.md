# IN-PROGRESS.md

## Bước kế tiếp ngay sau đây
- Triển khai **Slice 3** trên nhánh mới từ `develop`: nối **Kỷ niệm (`/memories`: Lướt kiểu Locket + cảm xúc/bình luận + Thư viện + Bản đồ ghim ảnh)** và **Nhắn tin cặp đôi (`/chat`)** với Cloud Firestore + Cloudflare R2 Private (hoặc fallback nén ảnh nếu chưa gắn R2).

## Quyết định đang treo
- Chưa gắn Cloudflare R2 và Resend (sẽ cấu hình ở Slice 3–4); nhớ copy nội dung `firestore.rules` vào **Firebase Console → Firestore → Rules** trước khi đưa cho người dùng thật.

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
