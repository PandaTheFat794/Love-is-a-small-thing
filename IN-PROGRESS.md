# IN-PROGRESS.md

## Git Context
- **Repo (`origin`)**: `https://github.com/PandaTheFat794/Love-is-a-small-thing.git`
- **Luồng GitFlow**: dọn 3 component trang chủ cũ (`today-hero.tsx`, `miss-you-button.tsx`, `today-summary.tsx`), bổ sung **Nhật ký**, **Quản lý chi tiêu (`/expenses`)**, đồng bộ Firestore và rà sạch thuật ngữ kỹ thuật trong nhánh `feat/v1-journal-expenses-sync` → merge `develop` → merge `main` (tag `v1.0.0`) và push lên `origin`.

## Bước kế tiếp còn lại ngoài mã nguồn
- **Firebase Console**: Dán toàn bộ `firestore.rules` (đã gồm `daily_moods` & `expenses`) vào **Firebase Console → Firestore → Rules → Publish**.
- **Vercel Production**: Gắn biến môi trường (`NEXT_PUBLIC_FIREBASE_*`, tùy chọn `UPSTASH_REDIS_REST_*`) và deploy từ nhánh `main`.
- **Nâng cấp cuộc gọi thật 2 máy (v1.2+)**: Hiện màn hình gọi thoại/video đang bật micro/camera thật để thử trên thiết bị; cần thêm dịch vụ signaling WebRTC nếu muốn gọi chéo 2 máy qua internet.

## Kết quả `security-review` (2026-12-05)
- **Secrets & Env**: Không có API key/private key hardcoded trong `src/`; `.env.local` nằm trong `.gitignore` (`git ls-files .env*` chỉ có `.env.example`).
- **Input, XSS & CSP**: Không dùng `dangerouslySetInnerHTML`/`innerHTML`/`eval`; Leaflet pin dùng `escapeHtml()`; API `/api/weather` và `/api/dates/ics` validate qua Zod + Upstash `rateLimit()` (fallback mở ở dev khi thiếu env Redis); `next.config.ts` bật `Content-Security-Policy` (mở tile OpenStreetMap), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`.
- **PIN & Firestore Rules**: PIN 4 số dùng WebCrypto `PBKDF2` SHA-256 `100_000` vòng + salt 16 bytes (`pin-lock.ts`); `firestore.rules` khóa `isPrivate`/`isSecret`, `authorId`/`senderId` và `status == 'archived'`. Lưu ý mức trung bình: `couple_invites` cho phép mọi user đã đăng nhập đọc/xóa code (cần giữ quyền xóa để người được mời consume mã khi ghép đôi), và CSP `script-src` còn `'unsafe-inline' 'unsafe-eval'` theo mặc định Next.js/Auth.

## Lệnh chạy thử
```powershell
npm run dev
npm run typecheck
npm run lint
npm test
npm run build
npm run test:e2e
```
