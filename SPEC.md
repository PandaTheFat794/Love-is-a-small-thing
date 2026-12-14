# SPEC.md — Love is a small thing (v2 Clean Rebuild)

> Trạng thái: **Đã hoàn tất triển khai v2 (nhánh `feat/v2-clean-rebuild`)** tách từ `main` tag `v1.0.1`.

## 1. Mục tiêu & Phạm vi v2 (In-Scope vs Out-of-Scope)

### Mục tiêu v2
Dựng lại sạch toàn bộ ứng dụng web **Love is a small thing** trên nền Next.js 15 + Firebase Auth + Cloud Firestore để giải quyết triệt để 4 nhóm lỗi của bản v1:
1. Vá lỗi `PERMISSION_DENIED` khi đọc ghi chú/kỷ niệm trên 2 máy thật và gia cố toàn bộ `firestore.rules`.
2. Đổi mới hoàn toàn hệ thống giao diện theo chuẩn responsive thật (Mobile `390x844` một tay + Desktop `>= 1024px` sidebar trái và bố cục 2 cột).
3. Tách kiến trúc code khỏi các file monolith, đưa mọi state không gian vào `SpaceProvider` duy nhất và tách bạch 100% chế độ Xem thử khỏi phiên Cloud.
4. Bỏ phần giả lập chưa chạy thật, biên tập sạch copy tiếng Việt tự nhiên và khóa chất lượng qua quy trình verify 4 tầng.

### In-Scope (v2 — 7 module lõi + Auth)
1. **Tài khoản, Ghép đôi & Riêng tư (`/login`, `/onboarding`, `/invite/[code]`, `/settings`)**:
   - Đăng nhập Google OAuth và Email/Password qua Firebase Auth.
   - Dùng ngay từ 1 người ở trạng thái `solo` sau `/onboarding`, mời đối phương bất cứ lúc nào qua link `/invite/[code]` hoặc mã mời 8 ký tự sinh ngẫu nhiên mật mã học (`crypto.getRandomValues`, hạn 72 giờ, tạo mới được).
   - Khi người B đang ở không gian `solo` nhập mã của người A, quy trình gộp dữ liệu 2 pha chuyển toàn bộ sổ tay, ghi chú, kỷ niệm, địa điểm, tin nhắn, lịch hẹn, ý tưởng, mốc nhớ, tâm trạng và chi tiêu của B sang cặp đôi của A mà vẫn giữ nguyên `isSecret`/`isPrivate`.
   - Khóa nhanh mã PIN 4 số trên thiết bị: băm WebCrypto `PBKDF2` SHA-256 (`100_000` vòng + salt 16 bytes), có giới hạn thử sai (sai 5 lần khóa tạm 30 giây), có nút quên PIN để đăng xuất và đăng nhập lại.
   - Cơ chế tách không gian "7 ngày suy nghĩ lại": nằm trong mục Khu vực nhạy cảm của `/settings`, yêu cầu nhập đúng cụm từ xác nhận `"TÁCH KHÔNG GIAN"`, hiện banner đếm ngược toàn ứng dụng cho cả hai người. Trong 7 ngày `unpair_pending`, cả hai vẫn đọc/ghi bình thường và một trong hai người đều có thể bấm hủy tách để quay lại `active`. Hết 7 ngày, hệ thống tự chuyển sang `archived` (chỉ đọc 30 ngày) kèm tải tệp sao lưu; người dùng có thể bấm **"Rời không gian đã lưu trữ"** sau khi sao lưu để tự rút khỏi không gian cũ và bắt đầu lại. Luồng xóa tài khoản độc lập kiểm tra phiên đăng nhập gần (`<= 4.5 phút`) trước khi xóa dữ liệu để tránh tài khoản mồ côi.
2. **Không gian chung (`/`)**:
   - Đếm số ngày bên nhau từ ngày kỷ niệm (nút chỉnh sửa ảnh bìa và ngày yêu đặt duy nhất ngay trên thẻ ảnh bìa, đồng bộ Cloud), nút gửi nhịp nhớ 1 chạm **"Đang nhớ bạn"** có phản hồi trực quan và đồng bộ vào hộp thoại `/chat`.
   - Thanh trạng thái hai người: **Tâm trạng hôm nay** (biểu cảm + dòng nhắn ngắn) và **Tin cá nhân 24h** (`storyText`, ảnh nén tùy chọn `storyPhotoUrl`, tự ẩn sau 24 giờ qua `storyExpiresAtMs`); vòng viền avatar chỉ sáng nổi bật khi người đó đang có tin 24h còn hạn.
   - **Chuỗi giữ lửa mỗi ngày**: đếm chuỗi tương tác liên tục của cặp đôi, cập nhật từ nhịp nhớ / nhắn tin / đăng kỷ niệm / đăng tin 24h. Ở cặp `active`, chuỗi tăng khi cả hai người cùng có tương tác trong ngày (hiển thị trạng thái chờ người còn lại nếu mới một bên tương tác); ở trạng thái `solo`, chỉ cần một người tương tác. Cho phép khôi phục chuỗi 1 lần mỗi tháng cho cả cặp nếu mới bị ngắt đúng ngày hôm qua.
   - Tóm tắt **Buổi hẹn kế tiếp**, **Chi tiêu tháng này**, và nút tạo nhanh từ header.
3. **Sổ tay về nhau 2 lớp (`/handbook`)**:
   - *Hồ sơ tự điền*: ảnh đại diện cá nhân, tên, biệt danh, ngày sinh, cảnh báo **Dị ứng** nổi bật, món ăn yêu thích, nước uống tủ kèm ghi chú gu pha chế, điều không thích, sở thích, địa chỉ kèm nút sao chép 1 chạm, số đo (chiều cao, cân nặng) và cỡ đồ (áo, quần, giày, nhẫn), cùng mục tùy biến tự thêm.
   - *Ghi chú nhỏ về người ấy*: phân loại (`Ý tưởng quà tặng`, `Thói quen nhỏ`, `Ăn uống`, `Khác`), công tắc **Bí mật (chỉ mình tôi thấy)** hoặc **Chia sẻ**, hỗ trợ chỉnh sửa và xóa bởi chính tác giả.
4. **Kỷ niệm 2 chế độ (`/memories`)**:
   - Hỗ trợ **tối đa 4 ảnh/bài** (nén WebP/JPEG phía trình duyệt), đọc tương thích ngược với bài cũ chỉ có trường `image`; bài bật **Riêng tư** ẩn hoàn toàn với đối phương.
   - Tab **Thư viện**: cho phép chuyển nhanh giữa chế độ **Lướt ảnh** (mặc định: chạm chuyển bài, xem đa ảnh theo thanh chuyển khung, thả cảm xúc nhanh và bình luận trực tiếp) và **Lưới ảnh** (xem toàn bộ khoảnh khắc dạng lưới, bấm vào mở ngay bài tương ứng).
   - Tab **Bản đồ địa điểm đã đi**: bản đồ tương tác Leaflet + OpenStreetMap (ẩn dòng attribution để giữ khung hình sạch) hiển thị ghim ảnh chụp tại quán ăn, quán cà phê, chỗ chơi; lọc theo nhóm, bấm ghim để phóng xem ảnh/ghi chú/đánh giá và mở chỉ đường Google Maps; hỗ trợ lưu địa điểm mới kèm ảnh.
   - Cho phép chụp ảnh trực tiếp từ camera trình duyệt (`getUserMedia`) khi thiết bị hỗ trợ, có đường dự phòng chọn tệp ảnh thông thường.
5. **Nhắn tin cặp đôi (`/chat`)**:
   - Giao diện tối giản tập trung khung chat: header hiển thị avatar người ấy kèm chấm trạng thái **Đang hoạt động** / **Ngoại tuyến** (xác định qua hoạt động gần nhất trong 15 phút), nút gửi nhịp nhớ và nút 3 gạch mở ngăn kéo **Thông tin cuộc trò chuyện** (chuỗi giữ lửa, tab xem lại **Ảnh** có phóng to và tab **Tệp & Ghi âm**); bỏ hoàn toàn khối phụ bên dưới.
   - Đồng bộ realtime qua `onSnapshot`: tin nhắn chữ, gửi ảnh nén, tin nhắn thoại ghi âm trực tiếp (`MediaRecorder`, giới hạn `<= 255 KB`), và bộ đếm nhịp nhớ trong ngày kèm thông báo nổi không làm trôi luồng chat.
6. **Lịch hẹn hò & Mốc nhớ (`/dates`)**:
   - Tạo và cập nhật trạng thái buổi hẹn (`proposed` -> `confirmed` -> `completed` / `cancelled`), lịch trình theo giờ, checklist chuẩn bị, địa điểm bấm mở trực tiếp trên **Google Maps**, và nút **"Lưu thành Kỷ niệm"** khi hoàn thành.
   - Tab **Gợi ý** tách riêng phần gợi ý địa điểm và lịch trình theo thành phố (`Hà Nội`, `TP.HCM`, `Đà Nẵng`, `Đà Lạt`, `Hải Phòng` hoặc tìm thành phố khác), buổi và tâm trạng, tự động lọc tránh Dị ứng và ưu tiên Món tủ/Sở thích từ Sổ tay người ấy. `[Quyết định kỹ thuật]` Với thành phố ngoài 5 điểm mặc định, hệ thống tra cứu tọa độ và dự báo thời tiết thật qua `/api/weather` và ghép bộ mẫu hoạt động trong nhà/ngoài trời theo Sổ tay mà không gọi thêm API địa điểm bên thứ ba.
   - Dự báo thời tiết ngày hẹn (tối đa 16 ngày tới) phân loại `Trời đẹp` / `Hơi thất thường` / `Thời tiết xấu` và chuyển sang gợi ý trong nhà khi thời tiết xấu.
   - Danh sách **Muốn làm** (nút chuyển thẳng thành buổi hẹn) và **Mốc nhớ** (tự cộng dồn đếm ngược hàng năm), kèm lưu vào lịch điện thoại (`.ics`) và Google Calendar.
7. **Quản lý chi tiêu chung (`/expenses`)**:
   - Ghi và liệt kê khoản chi chung của hai người (tiêu đề, số tiền VND, nhóm `Ăn uống` / `Hẹn hò` / `Quà tặng` / `Đi chơi` / `Khác`, người thanh toán/mời, ngày chi). Giao diện hiển thị tổng chi tiêu, tổng số khoản đã ghi và tổng từng người đã chi, gắn nhãn nhẹ `· {tên} chi` hoặc `· {tên} mời` kèm nút xóa (bỏ hoàn toàn ngôn ngữ `50/50`, đối soát công nợ và nút `Tất toán`).
   - `[Quyết định kỹ thuật]` Trong Firestore, trường `splitMode` (`"equal"` | `"treat"`) và `settled` được giữ nguyên trong schema/adapter để tương thích ngược dữ liệu cũ; trên giao diện chọn `{tên} chi` hoặc `{tên} mời` sẽ gán `paidBy` tương ứng cùng `splitMode` chuẩn hóa.

### Out-of-Scope (v2)
- **Màn hình gọi thoại / gọi video giả lập (`call-overlay.tsx`)**: cắt bỏ hoàn toàn vì chưa có máy chủ signaling WebRTC cho 2 thiết bị.
- **Hạ tầng Supabase cũ**: gỡ `@supabase/ssr`, `@supabase/supabase-js` và xóa thư mục `supabase/` (xem [ADR-0001](docs/adr/0001-keep-firebase-and-remove-supabase-legacy.md)).
- Object storage trả phí (Cloudflare R2 / Firebase Storage), thanh toán gói Pro, thông báo đẩy Web Push, email nhắc lịch tự động qua Resend cron, gợi ý bằng AI.

---

## 2. Kiến trúc ứng dụng & Tách bạch Xem thử vs Cloud

### Cấu trúc lớp mã nguồn
- `src/lib/domain/`: Nguồn chân lý duy nhất cho kiểu dữ liệu, schema `Zod` và hàm thuần nghiệp vụ (`pairing`, `handbook`, `memories`, `chat`, `dates`, `expenses`, `streak`, `safety`, `theme`, `media`).
- `src/lib/firebase/`: Lớp làm việc với Firebase Auth và Cloud Firestore, nhập schema và kiểu dữ liệu trực tiếp từ `src/lib/domain/`.
- `src/lib/preview/`: Kho lưu trữ cục bộ (`localStorage`) hoàn toàn tách biệt dành riêng cho chế độ Xem thử khi chưa đăng nhập.
- `src/components/providers/space-provider.tsx`: Provider duy nhất ở tầng layout giữ phiên `Auth`, `UserSpace`, listener trạng thái cặp đôi (`solo` / `active` / `unpair_pending` / `archived`), đồng bộ màu nền và tiếp tục hoàn tất merge nếu người dùng bị đứt mạng giữa chừng.
- `src/components/<feature>/`: Chia nhỏ thành các component chuyên biệt (`<= 300` dòng mỗi file, tách danh sách, thẻ tóm tắt, form/sheet tạo mới và điều khiển bản đồ/media riêng).

### Hợp đồng tách bạch Xem thử vs Cloud
- Người dùng chưa đăng nhập nhìn thấy ứng dụng ở **Chế độ xem thử**: có thanh nhắc gọn *"Bạn đang xem thử dữ liệu mẫu"* kèm nút **Đăng nhập để lưu thật**.
- Khi người dùng đã đăng nhập (`authUser != null`):
  - Tuyệt đối không đọc `localStorage` của chế độ Xem thử và không hiển thị tên `Minh Anh`, số `318 ngày`, hay ảnh `/images/demo/*` (trừ trường hợp hồ sơ thật của user chưa có ảnh đại diện thì dùng ảnh giữ chỗ trung tính hoặc chữ cái đầu, không mạo danh dữ liệu mẫu).
  - Trong lúc chờ đọc Firestore từ 0, hiển thị khung xương `loading` trung thực; khi cặp đôi mới chưa có dữ liệu, hiển thị `empty state` hướng dẫn thao tác tiếp theo.

### Hợp đồng Responsive (Mobile + Desktop)
- **Mobile (`390x844`)**: Khung đọc toàn màn hình, thanh điều hướng 5 tab dính đáy (`Không gian`, `Kỷ niệm`, `Nhắn tin`, `Hẹn hò`, `Sổ tay`), header gọn trên đầu có nút tạo nhanh `+` và `Cài đặt`, biểu mẫu dùng `BottomSheet` trượt đáy, vùng chạm tối thiểu `44x44px`.
- **Desktop (`>= 1024px`, kiểm chứng tại `1280x800`)**: Thanh điều hướng chuyển thành sidebar bên trái cố định (`240px-260px`) chứa đủ 5 mục chính + nút `+` tạo nhanh + `Chi tiêu` + `Cài đặt` + chỉ báo chế độ Xem thử/Cloud; vùng nội dung mở rộng hợp lý (tối đa `960px-1120px`) theo lưới 2 cột trên các màn tổng quan và lập kế hoạch thay vì nhốt vào khung điện thoại `max-w-md` ở giữa màn hình.

---

## 3. Mô hình dữ liệu Cloud Firestore & Hardened Security Rules v2

### Collections & Subcollections
| Đường dẫn | Trường chính | Quy tắc truy cập cốt lõi |
|---|---|---|
| `users/{uid}` | `uid`, `email`, `displayName`, `nickname`, `coupleId`, `pendingMergeFromCoupleId` (`string \| null`) | `allow get` cho chính `uid` hoặc thành viên cùng `coupleId`; `allow list: if false`. |
| `couple_invites/{code}` | `coupleId`, `ownerId`, `expiresAt` (`code` 8 ký tự `[A-Z2-9]`) | `allow get: if isSignedIn()`; `allow list: if false`; `create` chỉ bởi thành viên `coupleId` với `ownerId == uid`; `update: if false`; `delete` chỉ bởi `ownerId` hoặc người đang hoàn tất ghép đôi qua `getAfter()`. |
| `couples/{coupleId}` | `name`, `status` (`solo`\|`active`\|`unpair_pending`\|`archived`), `ownerId`, `partnerId`, `memberIds`, `inviteCode`, `inviteExpiresAt`, `anniversaryDate`, `coverDataUrl`, `backgroundConfig`, `streak`, `planTier`, `unpairRequestedBy`, `unpairEffectiveAt`, `unpairEffectiveAtMs`, `archiveExpiresAt`, `archiveExpiresAtMs` | Đọc bởi `memberIds`; khóa `ownerId` và `planTier` bất biến; ghép đôi `solo -> active` kiểm tra `memberIds.size() == 1 -> 2`, `memberIds.hasAll(resource.data.memberIds)`, `partnerId == uid`, `inviteCode == null`, mã mời hợp lệ; khi `status == 'unpair_pending'` và `request.time.toMillis() >= unpairEffectiveAtMs` thì chặn mọi ghi chép dữ liệu con (trừ chuyển sang `archived` hoặc tự rút khi xóa tài khoản); `archived` chặn ghi trừ tự rút khỏi `memberIds` (nếu còn 1 thành viên từ `active`/`unpair_pending`, tự rút được phép đưa về `solo` và `partnerId: null`). |
| `couples/{cid}/handbooks/{uid}` | `avatarDataUrl`, `name`, `nickname`, `birthday`, `allergies`, `height`, `weight`, `sizes`, `drinks`, `foods`, `dislikes`, `hobbies`, `addresses`, `customFields` | Thành viên couple đọc; chỉ `request.auth.uid == uid` tạo/sửa khi couple chưa `archived`. |
| `couples/{cid}/partner_notes/{id}` | `authorId`, `category`, `title`, `content`, `isSecret`, `date`, `createdAtMs` | Đọc khi `isSecret == false \|\| authorId == uid`; tạo/sửa/xóa chỉ bởi `authorId`. |
| `couples/{cid}/memories/{id}` | `authorId`, `authorName`, `authorAvatar`, `date`, `title`, `content`, `location`, `images` (`string[]`, 1–4 phần tử; đọc tương thích ngược `image`), `isPrivate`, `reactionsByUser`, `comments`, `createdAtMs` | Đọc khi `isPrivate == false \|\| authorId == uid`; tác giả toàn quyền trên bài của mình; đối phương chỉ được `update` các trường `reactionsByUser` và `comments` khi `isPrivate == false`. |
| `couples/{cid}/visited_places/{id}` | `createdBy`, `name`, `category`, `address`, `lat`, `lng`, `photo`, `visitedDate`, `rating`, `note`, `mapsQuery`, `createdAtMs` | Thành viên couple đọc/ghi khi couple chưa `archived`. |
| `couples/{cid}/messages/{id}` | `senderId`, `senderName`, `type` (`text`\|`photo`\|`audio`\|`miss_you`), `content`, `photoUrl`, `audioUrl`, `audioDurationSec`, `timeLabel`, `createdAtMs` | Thành viên couple đọc; chỉ `senderId == uid` tạo/sửa/xóa. |
| `couples/{cid}/date_plans/{id}` | `createdBy`, `title`, `location`, `date`, `time`, `statusLabel`, `itinerary`, `checklist`, `createdAtMs` | Thành viên couple đọc/ghi khi couple chưa `archived`. |
| `couples/{cid}/bucket_list/{id}` | `createdBy`, `title`, `category`, `note`, `isDone`, `createdAtMs` | Thành viên couple đọc/ghi khi couple chưa `archived`. |
| `couples/{cid}/milestones/{id}` | `createdBy`, `title`, `milestoneDate`, `isRecurringYearly`, `createdAtMs` | Thành viên couple đọc/ghi khi couple chưa `archived`. |
| `couples/{cid}/daily_moods/{uid}` | `uid`, `authorName`, `mood`, `note`, `updatedDate`, `updatedAtMs`, `storyText`, `storyPhotoUrl`, `storyCreatedAtMs`, `storyExpiresAtMs` | Thành viên couple đọc; chỉ `uid == ownerId` ghi. |
| `couples/{cid}/expenses/{id}` | `createdBy`, `title`, `amount`, `category`, `paidBy`, `paidByLabel`, `splitMode` (`equal`\|`treat`), `settled`, `spentDate`, `createdAtMs` | Thành viên couple đọc/ghi khi couple chưa `archived`. |

### Truy vấn lọc quyền riêng tư (Sửa lỗi `PERMISSION_DENIED` trên 2 máy thật)
Firestore Security Rules không đóng vai trò bộ lọc câu truy vấn; mọi truy vấn không kèm điều kiện khớp với rule sẽ bị từ chối toàn bộ nếu trong collection có 1 tài liệu bị chặn đọc. Vì vậy:
- `loadVisiblePartnerNotes(coupleId, viewerUid)` BẮT BUỘC chạy song song 2 truy vấn:
  1. `query(col, where("isSecret", "==", false))`
  2. `query(col, where("authorId", "==", viewerUid))`
  rồi gộp bằng `Map<id, PartnerNote>` và sắp xếp giảm dần theo `createdAtMs` ở phía client.
- `loadVisibleMemories(coupleId, viewerUid)` BẮT BUỘC chạy song song 2 truy vấn:
  1. `query(col, where("isPrivate", "==", false))`
  2. `query(col, where("authorId", "==", viewerUid))`
  rồi gộp bằng `Map<id, FirestoreMemory>` và sắp xếp giảm dần theo `createdAtMs`.

### Quy trình gộp dữ liệu `solo -> active` 2 pha (An toàn Transaction & Mất mạng)
Để không chạm giới hạn `get()`/`getAfter()` và giới hạn thao tác transaction của Firestore (xem [ADR-0002](docs/adr/0002-firestore-filtered-privacy-queries-and-two-phase-merge.md)):
- **Pha A (`runTransaction` — tối đa 5 tài liệu):**
  1. Đọc `couple_invites/{code}`, kiểm tra tồn tại và chưa quá hạn `expiresAt`.
  2. Đọc `couples/{targetCoupleId}`, kiểm tra `status == "solo"`, `memberIds.size() == 1`, chưa chứa `uid`.
  3. Đọc `users/{uid}`; nếu đã thuộc `currentCoupleId != targetCoupleId`, đọc `couples/{currentCoupleId}` và xác nhận `status == "solo"`.
  4. Cập nhật `couples/{targetCoupleId}` -> `status: "active"`, `partnerId: uid`, `memberIds: [...targetCouple.memberIds, uid]`, `inviteCode: null`, `inviteExpiresAt: null`, giữ `anniversaryDate` của cặp đích (hoặc lấy của `currentCoupleId` nếu cặp đích chưa có).
  5. Cập nhật `users/{uid}` -> `coupleId: targetCoupleId`, `pendingMergeFromCoupleId: oldSoloCoupleId ?? null`.
  6. Xóa `couple_invites/{code}` (và `couple_invites/{oldSoloInviteCode}` nếu có).
- **Pha B (`writeBatch` theo lô `<= 200` ops, idempotent):**
  1. Sao chép toàn bộ subdocuments từ `couples/{oldSoloCoupleId}` sang `couples/{targetCoupleId}` giữ nguyên document ID (dùng `set(..., { merge: true })` cho `handbooks/{uid}`, `daily_moods/{uid}` và `set(...)` theo ID cho `partner_notes`, `memories`, `visited_places`, `messages`, `date_plans`, `bucket_list`, `milestones`, `expenses`).
  2. Xóa các bản sao đã chuyển trong `couples/{oldSoloCoupleId}`, xóa tài liệu `couples/{oldSoloCoupleId}`, rồi xóa `users/{uid}.pendingMergeFromCoupleId = null`.
  3. Nếu rớt mạng sau Pha A, `SpaceProvider` tự phát hiện `users/{uid}.pendingMergeFromCoupleId` ở lần tải app kế tiếp và chạy tiếp Pha B một cách idempotent.

---

## 4. Hợp đồng API Route Handlers

Mọi endpoint lỗi đều trả định dạng thống nhất `{ error: { code, message, details? } }` kèm mã HTTP đúng chuẩn (`400`, `422`, `429`, `500`), không trả HTTP `200` khi thất bại và không lộ stack trace hay tên nhà cung cấp dịch vụ ngoài trong thông báo hiển thị cho người dùng.

1. **`GET /api/weather?city=<string>&date=YYYY-MM-DD`**
   - Validate bằng `Zod`: `city` (1–80 ký tự), `date` khớp `YYYY-MM-DD`.
   - Rate-limit qua `rateLimit()` (10 lượt/phút/IP), gắn header `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset` và `Retry-After` khi trả `429`.
   - Gọi Geocoding + Forecast với `AbortSignal.timeout(5000)` và cache `revalidate: 1800`.
   - Trả `DateWeatherForecast` (`verdict`: `good` | `mixed` | `bad` | `unavailable`, nhiệt độ, xác suất mưa, gió, lời khuyên). Khi ngày hẹn vượt quá ngưỡng 16 ngày hoặc lỗi mạng, `advice` / `summary` viết thuần tiếng Việt thân thiện (không nhắc tên `Open-Meteo`).
2. **`GET /api/dates/ics?title=<string>&date=YYYY-MM-DD&time=HH:mm&location=...&description=...`**
   - Validate bằng `Zod` (`title` 1–140 ký tự, `date` `YYYY-MM-DD`, `time` tùy chọn `HH:mm`, `location` <= 240, `description` <= 1000).
   - Rate-limit qua `rateLimit()` (20 lượt/phút/IP).
   - Trả file `.ics` chuẩn RFC 5545 (`Content-Type: text/calendar; charset=utf-8`, `Cache-Control: no-store`).

---

## 5. Yêu cầu phi chức năng (NFRs), Failure Modes & Bảo mật

- **Giới hạn payload trong Firestore (`1 MiB`/document):**
  - Ảnh đại diện và ảnh bìa: nén tối đa `<= 220 KB` chuỗi data URL.
  - Ảnh kỷ niệm: tối đa 4 ảnh/bài, mỗi ảnh nén mục tiêu `<= 160 KB` nhị phân (`<= 220 KB` base64 data URL), tổng độ dài mảng `images` `<= 720 KB` ở cả client lẫn schema `Zod`.
  - Tin nhắn ảnh: `<= 260 KB`; tin nhắn thoại: `<= 255 KB`, thời lượng `1-300` giây.
- **Bảo mật & Quyền riêng tư:**
  - Khóa PIN 4 số: WebCrypto `PBKDF2` SHA-256 `100_000` vòng + salt 16 bytes; sai 5 lần liên tiếp khóa nhập 30 giây (lưu mốc khóa tạm trong bộ nhớ phiên/thiết bị); quên PIN có nút đăng xuất xóa khóa cục bộ.
  - Header phản hồi HTTP trong `next.config.ts`: `Content-Security-Policy` (chỉ mở domain Firebase/Google Auth, Google Fonts, OpenStreetMap tiles), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`.
  - **Xóa tài khoản & Rời không gian (Bổ sung luồng 2 người):**
    - `[Quyết định kỹ thuật]` Do không chạy backend cron, `SpaceProvider` tự động chuyển trạng thái `unpair_pending -> archived` khi một trong hai người mở app sau `unpairEffectiveAtMs`, đồng thời `firestore.rules` khóa ghi dựa trên `request.time.toMillis() >= unpairEffectiveAtMs` ngay cả trước khi client kịp ghi `status`. Sau 30 ngày (`archiveExpiresAtMs`), client hiện thông báo hết hạn lưu trữ và nút **"Rời không gian đã lưu trữ"** (hoặc xóa bản ghi nếu là thành viên cuối cùng).
    - Xóa tài khoản: kiểm tra `lastSignInTime <= 4.5 phút` trước khi xóa dữ liệu Firestore để tránh xóa dở dang khi Firebase Auth trả `auth/requires-recent-login`. Người dùng đang ở `solo` sẽ xóa toàn bộ cặp và subcollections; người dùng đang ở `active` / `unpair_pending` / `archived` sẽ xóa hồ sơ cá nhân (`users/{uid}`, `handbooks/{uid}`, `daily_moods/{uid}`) và các bài/ghi chú/tin nhắn mình tạo, giữ lại dữ liệu chung cho người còn lại rồi tự rút khỏi `memberIds` (nếu cặp đang `active` hoặc `unpair_pending` và còn 1 người, cập nhật trạng thái về `solo` để người ở lại tiếp tục giữ kỷ niệm hoặc ghép đôi mới; quyền truy cập chỉ kiểm theo `memberIds`, không phụ thuộc `ownerId`).
- **PWA & Xử lý lỗi mạng yếu:**
  - `[Quyết định kỹ thuật]` Phạm vi PWA gồm Web App Manifest (`manifest.ts`), icon cài màn hình chính và bộ nhớ đệm cục bộ của Firestore (`persistentLocalCache` có fallback khi trình duyệt không hỗ trợ) để xem dữ liệu đã tải khi chập chờn; không cài Service Worker tự cache HTML/API của Next.js App Router. Mọi thao tác đọc/ghi Firestore thất bại đều hiện thông báo tiếng Việt cụ thể + nút thử lại, tuyệt đối không nuốt `catch {}`.
  - Thư viện `leaflet` chỉ khởi tạo phía client và hủy sạch instance khi unmount; `SpaceProvider` dọn toàn bộ listener `onSnapshot` khi chuyển cặp đôi hoặc đăng xuất.

---

## 6. Tiêu chí nghiệm thu v2 (Verify 4 tầng)

1. **Tầng 1 — Unit & Integration Tests (Vitest):** Pass toàn bộ test nghiệp vụ (`domain`, `invite`, `pin-lock` + lockout, `handbook` privacy filter, `memories` multi-photo `<= 4` + backward compatibility + privacy filter, `merge` 2 pha idempotent, `dates`/`weather`/`ics`, `expenses`, `streak`, `safety`), kiểm tra `api` validation/429 và kiểm tra bất biến cấu trúc của `firestore.rules`.
2. **Tầng 2 — Static Checks & Security:** `npm run typecheck`, `npm run lint`, `npm run build` và `npm audit --audit-level=high` đều sạch lỗi/lỗ hổng mức high+; `git diff` không lộ secrets hay biến môi trường server qua `NEXT_PUBLIC_*`.
3. **Tầng 3 — Visual, Responsive & Interactive Gate (Playwright + Impeccable):**
   - Chạy trên bản production build ở **cả Mobile (`390x844`) và Desktop (`1280x800`)**.
   - Kiểm chứng toàn bộ 7 luồng chính, thao tác từng nút/filter/form (`click-path-audit`), lưu trạng thái qua F5 reload, kiểm tra nhãn chế độ Xem thử, chụp ảnh và đối chiếu `impeccable detect --json` + `impeccable-finish-reviewer`, 0 lỗi console và 0 lỗi mạng bất thường.
4. **Tầng 4 — Goldfish Review & Copy Gate:** Subagent `code-review` độc lập (0% lịch sử phiên, chỉ đọc `SPEC.md` + `git diff`) xác nhận khớp đặc tả và sạch security; toàn bộ chữ giao diện qua `humanizer-vi` + `impeccable` `clarify`, không còn thuật ngữ kỹ thuật hay văn mẫu AI.
