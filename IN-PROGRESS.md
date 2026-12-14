# IN-PROGRESS.md

## Ngữ cảnh Git
- **Nhánh hiện tại:** `feat/v2-clean-rebuild` (tách từ `main` `4880341` / `v1.0.1`).
- **Trạng thái working tree:** Đã hoàn tất sạch toàn bộ code, test, build và review v2 Clean Rebuild; chưa commit/push, đang dừng chờ duyệt **Gate 3**.

## Tổng kết kiểm chứng mới nhất (Tasks 0–7)
- `npm test`: **16 files / 67 tests PASS**.
- `npm run typecheck` & `npm run build`: **PASS** (`15/15` routes).
- `npm run lint`: **0 errors** (`11` warnings `@next/next/no-img-element` cho ảnh base64/data URL).
- `npx playwright test --workers=1` (cổng `3006`): **6/6 PASS** cả `mobile-chrome` (`390x844`) và `desktop-chromium` (`1280x800`), `0` lỗi console/CSP/tràn ngang.
- `impeccable detect`: `[]` | Visual Finish Reviewer (14 ảnh `.impeccable/review/*.png`): **0 P0 / 0 P1** (còn 2 ghi chú P2 nhỏ không chặn) | Goldfish Tier 4 Reviewer: **0 P0 / 0 P1**.

## Lưu ý trước khi stage & commit (Gate 3)
1. Khi `git add`, **không stage** thư mục ảnh tạm `.impeccable/review/` (chỉ giữ `.impeccable/surfaces/` và mã nguồn/tài liệu v2); `.env.local` đã nằm trong `.gitignore`.
2. `npm audit --audit-level=high` còn 10 upstream advisories cần major bump (`next@16`, `vitest@5`, `zod@4`, `@grpc/grpc-js` trong `firebase`) — chưa tự ý nâng cấp làm gãy build, báo cáo rõ tại Gate 3.
