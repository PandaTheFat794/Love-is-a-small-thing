# DESIGN.md — Love is a small thing (v4 · Studio Mobile Canon)

## Visual World: Studio Crisp Mobile (`canon-v2-locket` · `seed:e085c8a51e8af60d`)
- **Mode:** `Experience` (mobile-first `390x844`, khung căn giữa `max-w-[440px]` trên trình duyệt rộng).
- **Approved Comp:** `.impeccable/mocks/canon-v2-locket.png` (chuẩn tham chiếu **Locket**, **Instagram**, **TikTok**).
- **Physical Scene:** Hai người mở nhanh bằng một tay trên điện thoại suốt cả ngày để xem trạng thái của nhau, chạm xem ảnh bìa lớn, bấm gửi nhịp *"Đang nhớ bạn"*, và liếc nhanh lịch hẹn lẫn chi tiêu tháng qua các dòng chia mảnh.
- **User Steer Applied:** Khắc phục khoảng trống hai bên vòng trạng thái phía trên bằng **thanh Story 4 ô cân đối** (`Bạn`, `Người ấy`, `Giữ lửa`, `Ảnh đôi`).

## Color System (4 Themes, WCAG 2.2 AA >= 4.5:1)

### Chủ đề mặc định: `celadon` (Studio Sáng · Rose Crimson Accent)
| Role | CSS Token | Value | Ghi chú |
|---|---|---|---|
| Desktop stage | `--surface-stage` | `#F2F3F6` | Nền ngoài trên trình duyệt máy tính |
| App canvas | `--surface-canvas` | `#FAFAFA` | Nền ứng dụng sáng sạch |
| Card & dock | `--surface-card` | `#FFFFFF` | Thẻ nội dung, sheet, thanh đáy 5 tab |
| Subtle fill | `--surface-subtle` | `#F3F4F6` | Ô nhập liệu, chip trạng thái, nút phụ |
| Hairline border | `--border-hairline` | `#ECEEF2` | Đường chia mảnh giữa hàng tóm tắt và header/dock |
| Primary ink | `--ink-primary` | `#111827` | Chữ chính sắc nét |
| Secondary ink | `--ink-secondary` | `#4B5563` | Nhãn phụ |
| Muted ink | `--ink-muted` | `#6B7280` | Thời gian, tab chưa chọn |
| Primary accent | `--accent-primary` | `#E11D48` | Dành riêng cho nút "Đang nhớ bạn", tab đang mở và vòng nhấn |

### Các chủ đề còn lại
- `oatmilk`: Sáng ấm nhẹ (`#F5F1EA` canvas, `#FFFFFF` card, `#B43B1F` accent).
- `indigo`: Sáng xanh chàm (`#EFF2F7` canvas, `#FFFFFF` card, `#A9244A` accent).
- `midnight`: Tối obsidian (`#0F1115` canvas, `#181A20` card, `#F43F5E` rose accent).

## Typography & Hierarchy
- **Primary UI & Display:** `Be Vietnam Pro` (`font-sans`, bỏ hoàn toàn serif nghiêng và chữ trang trí).
- **Numeric / Tabular:** `JetBrains Mono` (`.tabular-nums`) cho số ngày, số tiền VND, giờ hẹn và chuỗi giữ lửa.
- **Scale:** Wordmark header `18px` bold `-0.025em`; nhãn Story `12px` semibold; badge ngày yêu trên ảnh `13px–14px`; nút chính `15px` semibold `min-h-[52px]`.

## Layout & Component Grammar (`/`)
1. **Minimal Top Header (`56px`):** Wordmark + icon đồng bộ Cloud + nút `+` tạo nhanh + icon cài đặt.
2. **4-Slot Story & Live Presence Rail (`grid-cols-4`):**
   - `Bạn` (cập nhật mood), `Người ấy` (vòng gradient `.story-ring-active`, xem mood/ghi chú), `Giữ lửa` (chuỗi ngày), `Ảnh đôi` (đổi bìa & mốc yêu).
3. **Hero Cover Frame (`aspect-[5/4] rounded-[28px]`):** Ảnh tràn khung chỉ có dải scrim mỏng dưới đáy, pill kính mờ góc trái (`N ngày bên nhau · Hôm nay`) và cặp nút kính tròn góc phải (`Đổi bìa`, `Thả tim nhanh`).
4. **Primary Action (`min-h-[52px] rounded-full bg-accent`):** Nút `"Đang nhớ bạn"` đặt ngay tầm ngón cái dưới ảnh.
5. **Hairline Digest Rows (`divide-y border-y`):** Hai dòng phẳng không đóng hộp nặng cho `Buổi hẹn` (`/dates`) và `Chi tiêu tháng này` (`/expenses`), theo sau là băng ngang `Khoảnh khắc gần đây` và ghi chú sổ tay.
6. **Anchored White Bottom Dock (`5 tabs`):** `Không gian`, `Kỷ niệm`, `Nhắn tin`, `Hẹn hò`, `Sổ tay` (`min-h-[54px]`).
