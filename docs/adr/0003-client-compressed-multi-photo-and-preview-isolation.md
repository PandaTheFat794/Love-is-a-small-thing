# ADR-0003: Đa ảnh nén client (tối đa 4 ảnh/bài), tách bạch Xem thử-Cloud và bỏ gọi thoại giả lập

**Date**: 2026-12-13
**Status**: accepted
**Deciders**: User + Engineering Agent

## Context

Ở v1, mỗi bài kỷ niệm chỉ hỗ trợ 1 ảnh nén lưu nội tuyến trong Firestore, màn hình nhắn tin có overlay gọi thoại/video chỉ chạy cục bộ trên một máy (chưa có signaling WebRTC giữa hai máy), và các component màn hình lớn (961–1.553 dòng) trộn trực tiếp dữ liệu mẫu (`Minh Anh`, `318 ngày`, `/images/demo/*`) vào luồng xử lý Cloud.

## Decision

Cho phép mỗi bài kỷ niệm đính kèm tối đa 4 ảnh nén phía client (`<= 160 KB` nhị phân / `<= 220 KB` chuỗi base64 mỗi ảnh, tổng mảng `images` `<= 720 KB` và đọc tương thích ngược trường `image` cũ); tách riêng `src/lib/preview/` khỏi `src/lib/firebase/` thông qua `SpaceProvider` kèm thanh nhận diện rõ chế độ Xem thử; và cắt bỏ hoàn toàn màn hình gọi thoại/video giả lập khỏi v2.

## Alternatives Considered

### Alternative 1: Tích hợp Cloudflare R2 hoặc Firebase Storage ngay ở v2
- **Pros**: Hỗ trợ 6 ảnh/bài độ phân giải cao không lo giới hạn 1 MiB của tài liệu Firestore.
- **Cons**: Phát sinh cấu hình bucket, biến môi trường bí mật, presigned URL, CORS và kiểm soát truy cập ảnh riêng tư phức tạp hơn yêu cầu v2.
- **Why not**: Người dùng chọn phương án không tốn phí Storage ngoài nhưng nâng từ 1 lên tối đa 4 ảnh/bài đủ dùng cho nhật ký cặp đôi.

### Alternative 2: Giữ nguyên nút gọi thoại/video thử nghiệm
- **Pros**: Không cần gỡ code cũ.
- **Cons**: Gây hiểu nhầm cho người dùng thật rằng có thể gọi điện cho đối phương qua mạng, trái nguyên tắc sản phẩm trung thực.
- **Why not**: Người dùng chốt loại bỏ phần giả lập chưa có hạ tầng WebRTC thật.

## Consequences

### Positive
- Tài liệu `memories` luôn nằm an toàn dưới ngưỡng 1 MiB của Firestore mà vẫn đáp ứng nhu cầu đăng cụm nhiều ảnh.
- Phiên Cloud không bao giờ bị lẫn hay nhấp nháy dữ liệu mẫu; người dùng xem thử nhận biết rõ trạng thái.
- Cắt giảm mã chết và kỳ vọng sai ở màn hình nhắn tin.

### Negative
- Tổng độ phân giải ảnh bị giới hạn theo ngưỡng 720 KB/bài (đủ nét trên di động và desktop ở chiều rộng tối đa ~720px/ảnh).

### Risks
- Nếu người dùng chọn 4 ảnh chi tiết cao cùng lúc, nén lượt đầu có thể vượt 160 KB/ảnh; bộ nén ảnh phía client cần vòng lặp hạ chất lượng/kích thước thích ứng (`720px -> 600px`) và báo lỗi rõ ràng nếu ảnh vẫn quá lớn.
