# IN-PROGRESS.md

## Bước kế tiếp ngay sau đây
- Bắt đầu **Slice 1** (tách nhánh `feat/slice-1-auth-pairing-pin` từ `develop`): Auth (Google OAuth + Email/Password), tự khởi tạo không gian `solo` sau onboarding, luồng mời & ghép đôi qua link `/invite/[code]` và mã 6 ký tự (`POST /api/couples/join` gọi `join_couple_with_merge` + rate-limit), và Khóa nhanh mã PIN 4 số phía thiết bị.

## Quyết định đang treo
- Kết nối Supabase dự án thật ngay ở Slice 1 (điền `.env.local` và chạy migration `202612020001_initial_schema.sql`) hay làm thêm chế độ local demo/mock song song cho phép bấm thử UI không cần key Supabase?

## Trở ngại hiện tại
- Chưa có `.env.local` thật cho Supabase/R2/Resend (middleware và app shell hiện chạy an toàn ở chế độ fallback chưa gắn key).

## Lệnh chạy thử
```powershell
npm run dev
npm run typecheck
npm run lint
npm test
npm run build
npm run test:e2e
```
