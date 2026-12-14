# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Các cặp đôi Việt Nam sử dụng hàng ngày trên điện thoại (thao tác một tay khi di chuyển, viewport 390px) và trình duyệt máy tính (lập kế hoạch, viết nhật ký dài, rà chi tiêu ở màn hình rộng từ 1024px trở lên). Sản phẩm phục vụ cả người dùng bắt đầu một mình ở không gian cá nhân trước khi mời đối phương ghép đôi.

## Product Purpose

Tạo một không gian riêng tư chỉ dành cho hai người để ghi nhớ những chi tiết nhỏ về nhau, lưu giữ khoảnh khắc và địa điểm đã đi, nhắn tin nhẹ nhàng, lên lịch hẹn theo thời tiết và theo dõi chi tiêu chung. Thành công của bản dựng lại v2 là hai thiết bị dùng chung dữ liệu thật ổn định qua Cloud Firestore mỗi ngày, không rò rỉ ghi chú riêng tư hay kỷ niệm cá nhân, không lẫn dữ liệu mẫu vào phiên đã đăng nhập và dùng ngôn ngữ tiếng Việt đời thường.

## Positioning

Thay vì chạy theo mạng xã hội khoe ảnh hay ứng dụng quản lý công việc khô cứng, sản phẩm đặt sự để tâm hàng ngày làm trung tâm. Sổ tay hai lớp (hồ sơ tự điền và ghi chú riêng về người ấy) liên kết trực tiếp với bộ gợi ý hẹn hò để tự động tránh món gây dị ứng và ưu tiên món ăn, thức uống yêu thích. Người mới đăng ký có thể dùng toàn bộ tính năng ngay từ một người và gộp toàn vẹn dữ liệu khi ghép đôi.

## Operating Context

Ứng dụng chạy dạng web di động có thể cài ra màn hình chính (PWA) khi mạng di động chập chờn và trên trình duyệt máy tính. Người dùng thường mở nhanh để kiểm tra dị ứng, cỡ đồ, gửi nhịp nhớ trong ngày, hoặc lưu ảnh ngay tại quán, nên cần khóa nhanh bằng mã PIN 4 số trên thiết bị và cơ chế rời không gian an toàn (chờ 7 ngày suy nghĩ lại trước khi lưu trữ chỉ đọc 30 ngày kèm sao lưu).

## Capabilities and Constraints

- **7 module lõi v2:** Không gian chung (đếm ngày, nhịp nhớ, tâm trạng hôm nay, tin cá nhân 24h kèm vòng viền avatar, chuỗi giữ lửa, tóm tắt chi tiêu và buổi hẹn kế tiếp), Sổ tay 2 lớp (`/handbook`), Kỷ niệm 2 chế độ chính (`/memories`: Thư viện gồm lướt ảnh & lưới ảnh, và Bản đồ ghim ảnh), Nhắn tin (`/chat`: giao diện gọn kiểu trò chuyện nhanh có avatar kèm trạng thái hoạt động, nút 3 gạch xem ảnh/tệp ghi âm, gửi chữ, ảnh, ghi âm, nhịp nhớ), Hẹn hò (`/dates`: lịch hẹn kèm đường dẫn Google Maps, gợi ý theo thời tiết và sổ tay ở tab riêng, muốn làm, mốc nhớ, lưu lịch cá nhân), Chi tiêu chung (`/expenses`: sổ liệt kê chi tiêu chung, tổng chi mỗi người và khoản mời), và Cài đặt (`/settings`: ghép đôi mã 8 ký tự, PIN 4 số, tải bản sao lưu, tách 7 ngày, xóa tài khoản).
- **Cắt bỏ tính năng giả lập:** Loại bỏ màn hình gọi thoại và gọi video thử nghiệm cục bộ khỏi v2 vì chưa có hạ tầng kết nối hai máy qua internet.
- **Tách bạch Xem thử và Cloud:** Khi chưa đăng nhập, người dùng xem được giao diện mẫu có nhãn rõ ràng và nút đăng nhập; khi đã đăng nhập Cloud, dữ liệu thật tách biệt hoàn toàn và không hiển thị nội dung mẫu.
- **Ràng buộc hạ tầng miễn phí:** Stack giữ Next.js 15 App Router, Firebase Auth (Google và Email/Password), Cloud Firestore cùng Security Rules, dịch vụ thời tiết không cần khóa API và bản đồ nguồn mở. Ảnh kỷ niệm nén phía trình duyệt, tối đa 4 ảnh mỗi bài (tổng dung lượng mảng ảnh không vượt 720 KB), tin nhắn thoại tối đa 255 KB để nằm gọn dưới ngưỡng 1 MiB của tài liệu Firestore mà không tốn phí lưu trữ đối tượng ngoài.
- **Ngôn ngữ giao diện:** Toàn bộ chữ hướng người dùng tách qua `src/messages/vi.json`, tránh lộ thuật ngữ kỹ thuật như `JSON`, `.ics`, `Firestore`, `Open-Meteo`, `Locket` hay `react`.
- **Phạm vi chưa chốt cho các bản sau:** Thu phí gói cặp đôi, thông báo đẩy Web Push, email nhắc lịch tự động và gọi thoại/video thời gian thực qua WebRTC.

## Brand Commitments

- Tên sản phẩm cố định: **Love is a small thing** (tên rút gọn **Small Thing**).
- Thông điệp định vị: *"Ghi nhớ và nâng niu những điều nhỏ bé về nhau"*.
- Giọng điệu văn bản thẳng, ấm áp, tự nhiên theo tiếng Việt hàng ngày; toàn bộ thế giới thị giác cũ sẽ được thay thế mới trong pha thiết kế giao diện.
- Chuẩn thẩm mỹ và độ mượt tham chiếu (Canon): đứng ngang mức trực quan ưu tiên ảnh, nhịp thao tác một tay gọn nhanh và độ hoàn thiện di động của **Locket**, **Instagram** và **TikTok**.

## Evidence on Hand

- Bộ ảnh mẫu dùng riêng cho chế độ Xem thử lưu tại `public/images/demo/` (`hero-sunset.jpg`, `coffee-date.jpg`, `rainy-evening.jpg`, `pottery-date.jpg`, `book-street.jpg`, `coastal-trip.jpg`, `avatar-mine.jpg`, `avatar-partner.jpg`) và biểu tượng ứng dụng `public/icon.svg`.
- Không có số liệu người dùng thương mại, đánh giá khách hàng hay bảng giá cần hiển thị; mọi dữ liệu ở chế độ Xem thử đều gắn nhãn minh họa.

## Product Principles

1. Quyền riêng tư khóa ở tầng cơ sở dữ liệu: ghi chú bí mật và kỷ niệm riêng tư bị chặn ngay từ quy tắc truy cập, không dựa vào ẩn hiện ở giao diện.
2. Tách bạch tuyệt đối giữa Xem thử và Cloud: phiên thật chỉ đọc và hiển thị dữ liệu của cặp đôi, có trạng thái đang tải, trống và lỗi rõ ràng.
3. Gọn một tay trên điện thoại, mở rộng hợp lý trên máy tính: thanh điều hướng dưới đáy cho di động và thanh bên kết hợp bố cục hai cột cho màn rộng.
4. Ngôn ngữ đời thường, trung thực: thông báo lỗi nêu rõ nguyên nhân và cách xử lý tiếp theo, không đổ thuật ngữ kỹ thuật lên màn hình người dùng.

## Accessibility & Inclusion

- Độ tương phản chữ trên nền đạt tối thiểu WCAG 2.2 AA (`>= 4.5:1` cho văn bản thường, `>= 3:1` cho chữ lớn và viền tương tác).
- Vùng chạm trên thiết bị di động tối thiểu `44x44px` với khoảng hở rõ ràng giữa các nút.
- Điều hướng bàn phím đầy đủ, viền focus hiển thị rõ và tôn trọng `prefers-reduced-motion`.
- Hiển thị đầy đủ dấu tiếng Việt rõ nét ở mọi kích thước chữ (`>= 12px` cho nhãn phụ và thông tin bổ sung, `15-16px` cho nội dung chính).
