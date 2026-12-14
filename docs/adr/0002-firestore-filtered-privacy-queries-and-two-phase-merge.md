# ADR-0002: Tách truy vấn lọc quyền riêng tư Firestore, gộp dữ liệu 2 pha và siết Security Rules

**Date**: 2026-12-13
**Status**: accepted
**Deciders**: User + Engineering Agent

## Context

Bản v1 đọc toàn bộ collection `partner_notes` và `memories` không kèm điều kiện lọc, dẫn đến lỗi `PERMISSION_DENIED` khi chạy trên 2 máy thật ngay khi đối phương có ghi chú bí mật hoặc kỷ niệm riêng tư. Bên cạnh đó, `joinFirebaseCoupleWithMerge` vừa chuyển trạng thái couple sang `active` vừa ghi toàn bộ dữ liệu `solo` vào cặp mới trong một `runTransaction` duy nhất dùng `get()` trong rules, đồng thời `firestore.rules` còn mở rộng quyền xóa `couple_invites`, join cặp đôi và sửa `memories`.

## Decision

Tách mọi truy vấn đọc `partner_notes` và `memories` thành 2 truy vấn lọc song song (`isSecret/isPrivate == false` và `authorId == viewerUid`) rồi gộp ở client; tách quy trình gộp `solo -> active` thành Pha A (`runTransaction` tối đa 5 doc có gắn `pendingMergeFromCoupleId`) và Pha B (`writeBatch` theo lô idempotent); đồng thời siết `firestore.rules` với `allow list: if false` cho `users` và `couple_invites`, khóa `ownerId`/`planTier`, kiểm chứng `getAfter()` khi tiêu thụ mã mời và giới hạn quyền cập nhật `memories` của đối phương bằng `affectedKeys().hasOnly(['reactionsByUser', 'comments'])`.

## Alternatives Considered

### Alternative 1: Dùng truy vấn `or(where(...), where(...))` của Firestore SDK
- **Pros**: Chỉ cần 1 câu truy vấn phía client.
- **Cons**: Yêu cầu tạo composite index thủ công trên Firebase Console; nếu người dùng chưa deploy index mới từ code thì app sẽ báo lỗi runtime trên production.
- **Why not**: Hai truy vấn đơn song song dùng sẵn single-field index mặc định của Firestore, chạy ngay sau khi publish `firestore.rules`.

### Alternative 2: Dùng Firebase Admin SDK qua Route Handler để gộp dữ liệu
- **Pros**: Bỏ qua kiểm tra client rules khi gộp `solo -> active`.
- **Cons**: Yêu cầu cấu hình `FIREBASE_SERVICE_ACCOUNT_KEY` trên môi trường deploy trong khi biến môi trường hiện chỉ có client config.
- **Why not**: Giữ gộp 2 pha thuần Client SDK giúp triển khai không cần thêm bí mật server mới mà vẫn an toàn nếu mất mạng giữa chừng.

## Consequences

### Positive
- Loại bỏ hoàn toàn lỗi `PERMISSION_DENIED` giữa 2 người dùng thật trên cùng cặp đôi.
- Chống leo thang đặc quyền (`planTier`, `ownerId`, phá hoại `couple_invites` hoặc sửa nội dung bài viết của đối phương).
- Gộp dữ liệu không bị chạm giới hạn transaction dù người dùng đã lưu nhiều bài trước khi ghép đôi.

### Negative
- Mỗi lần tải `partner_notes` hoặc `memories` tốn 2 lượt đọc song song và cần sắp xếp lại ở client.

### Risks
- Nếu user đóng trình duyệt ngay sau Pha A trước khi Pha B chạy xong, dữ liệu cũ tạm nằm lại ở không gian `solo` cho đến lần mở app tiếp theo khi `SpaceProvider` đọc `pendingMergeFromCoupleId` và hoàn tất nốt Pha B.
