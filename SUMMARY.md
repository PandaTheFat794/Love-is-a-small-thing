# SUMMARY.md — Love is a small thing (v2 Clean Rebuild)

## Mục tiêu
Xây dựng lại toàn diện **Love is a small thing (v2)** — ứng dụng web responsive cho cặp đôi (mobile 1 tay `390x844` + desktop rail 2 cột `1280x800`) trên Next.js 15, Firebase Auth và Cloud Firestore, vá lỗi phân quyền 2 máy thật, cô lập Xem thử khỏi Cloud và áp dụng thế giới thị giác **Gốm Men Ngọc & Ấn Đỏ**.

## Trạng thái hiện tại
- **Nhánh làm việc:** `feat/v2-clean-rebuild` (tách từ `main` `v1.0.1`; chưa commit/push, chờ duyệt **Gate 3**).
- **Pha hiện tại:** Hoàn tất **Tasks 0–7** và kiểm chứng 4 tầng (`npm test` 16/67 PASS, `typecheck` PASS, `lint` 0 lỗi, `build` 15/15 routes PASS, Playwright dual-viewport 6/6 PASS, Visual + Goldfish Review 0 P0 / 0 P1).

## Kiến trúc & Kết quả chính v2
- **Visual World (`DESIGN.md`):** **Gốm Men Ngọc & Ấn Đỏ** (`celadon` mặc định, `oatmilk`, `indigo`, `midnight` dark WCAG AA), font `Be Vietnam Pro` + `Literata` + `JetBrains Mono`, Desktop `248px` rail + 2 cột, trục đối xứng `Bạn | Người ấy`.
- **7 module lõi + bảo mật:** Dọn sạch `@supabase/*`, `supabase/`, `call-overlay.tsx`, `*-preview.tsx` cũ; thêm đa ảnh 1–4 tấm (`<= 720 KB`), truy vấn 2 nhánh tránh `PERMISSION_DENIED`, merge `solo -> active` 2 pha idempotent, khóa `archived`/`unpairEffectiveAtMs`, PBKDF2 PIN 5 lần khóa 30s, CSP mở `apis.google.com`.

## Bước kế tiếp (Gate 3)
1. Người dùng xem kết quả kiểm chứng và duyệt commit trên nhánh `feat/v2-clean-rebuild` (lưu ý không stage ảnh tạm `.impeccable/review/*.png`).
2. Quyết định có merge `feat/v2-clean-rebuild` vào `main` / gắn tag `v2.0.0` và xử lý nâng cấp `npm audit` hay không.

## Con trỏ tài liệu
- Sản phẩm: `PRODUCT.md` | Đặc tả: `SPEC.md` | Giao diện: `DESIGN.md` | ADR: `docs/adr/README.md`
- Kế hoạch: `TODO.md` | Trạng thái: `IN-PROGRESS.md` | Đã xong: `DONE.md`
