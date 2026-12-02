# IN-PROGRESS.md

## Bước kế tiếp ngay sau đây
- Triển khai **Slice 2** trên nhánh `feat/slice-2-handbook-firestore`: nối 2 lớp *Sổ tay về nhau* (Hồ sơ tự điền + ảnh đại diện + Ghi chú nhỏ có công tắc Bí mật/Chia sẻ) với Cloud Firestore và viết `firestore.rules` bảo vệ `isSecret == true`.

## Quyết định đang treo
- Chưa gắn Cloudflare R2 và Resend (sẽ cấu hình ở Slice 3–4); Firestore hiện dùng test mode khi dev local và cần paste `firestore.rules` lên Firebase Console trước khi deploy production.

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
