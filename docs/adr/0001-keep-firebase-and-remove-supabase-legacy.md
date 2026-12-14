# ADR-0001: Giữ Firebase Auth/Firestore và gỡ bỏ phần dư Supabase

**Date**: 2026-12-13
**Status**: accepted
**Deciders**: User + Engineering Agent

## Context

Dự án bắt đầu với đặc tả nháp dùng Supabase (Postgres + RLS) nhưng đã chuyển sang Firebase Auth (Google OAuth + Email/Password) và Cloud Firestore từ Slice 1 cùng cấu hình dự án thật trong `.env.local`. Tuy nhiên bản v1 vẫn còn lưu hai gói `@supabase/ssr`, `@supabase/supabase-js` trong `package.json` và thư mục `supabase/migrations/` dù toàn bộ `src/` không còn sử dụng.

## Decision

Giữ nguyên Firebase Auth + Cloud Firestore làm hạ tầng xác thực và cơ sở dữ liệu chính cho bản Clean Rebuild v2, đồng thời gỡ bỏ `@supabase/ssr`, `@supabase/supabase-js` khỏi `package.json` và xóa thư mục `supabase/` khi bước vào pha thực thi.

## Alternatives Considered

### Alternative 1: Quay lại Supabase Postgres + Prisma/RLS cho v2
- **Pros**: Truy vấn quan hệ, join và gộp dữ liệu transaction SQL mạnh hơn Firestore.
- **Cons**: Phải cấu hình lại toàn bộ OAuth, schema, RLS và env từ đầu, bỏ phí dự án Firebase đang chạy ổn.
- **Why not**: Người dùng chọn rebuild nhanh gọn trên hạ tầng miễn phí hiện có thay vì đổi lại backend.

### Alternative 2: Giữ nguyên các file Supabase để tham khảo
- **Pros**: Không tốn thao tác xóa.
- **Cons**: Làm phình `node_modules`, dễ gây nhầm lẫn cho lập trình viên hoặc công cụ tự động khi đọc cây dự án.
- **Why not**: Đi ngược mục tiêu dọn sạch và đồng bộ tài liệu với mã nguồn thật của v2.

## Consequences

### Positive
- Giảm kích thước `node_modules` và loại bỏ sự mâu thuẫn giữa `SPEC.md`, `package.json` và `src/`.
- Tập trung toàn lực vào gia cố `firestore.rules` và tối ưu đọc ghi Firestore.

### Negative
- Vẫn chịu các ràng buộc truy vấn của Firestore (không có OR trực tiếp qua hai điều kiện bảo mật khác nhau ở bản SDK cũ và giới hạn 1 MiB mỗi tài liệu).

### Risks
- Nếu cần truy vấn phân tích phức tạp hoặc lưu trữ tệp lớn ở v2.1+, cần bổ sung dịch vụ lưu trữ ngoài (như R2) hoặc tách backend riêng.
