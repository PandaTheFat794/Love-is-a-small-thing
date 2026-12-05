# IN-PROGRESS.md

## Git Context
- **Repo (`origin`)**: `https://github.com/PandaTheFat794/Love-is-a-small-thing.git`
- **Luồng GitFlow**: dọn phần Supabase cũ + tích hợp đại tu UI **Bento Blush v2**, **Chuỗi giữ lửa** & **Slice 6** vào nhánh `feat/slice-6-security-release`, sau đó merge `--no-ff` về `develop` (chưa push remote, chờ xác nhận user).
- **File cũ chưa dọn (giữ nguyên chờ duyệt)**: `src/components/today/today-hero.tsx`, `src/components/today/miss-you-button.tsx`, `src/components/today/today-summary.tsx`.

## Bước kế tiếp còn lại trước Public Release
- **Firebase Console**: Dán toàn bộ `firestore.rules` vào **Firebase Console → Firestore → Rules → Publish**.
- **GitHub & Production**: Khi bạn duyệt, chạy `git push origin develop`, merge `develop -> main` (tag `v1.0.0`), cấu hình env (`NEXT_PUBLIC_FIREBASE_*`, tùy chọn `UPSTASH_REDIS_REST_*`) và deploy Vercel.
- **Mở rộng đồng bộ 2 máy (tùy chọn)**: Đồng bộ `SpaceBackgroundConfig`, `daily_mood`, `streak`, tin nhắn thoại và signaling WebRTC cho cuộc gọi lên Firestore.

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
