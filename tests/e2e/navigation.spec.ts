import { expect, test } from "@playwright/test";

test.describe("Mobile shell navigation & interactive couple flows (390x844)", () => {
  test("verifies Miss You pulse, Chat, Locket, Photo-Pin Map, Handbook avatars, and + Lên lịch", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(
      page.locator("header").getByText("Love is a small thing")
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "318 ngày bên nhau" })
    ).toBeVisible();

    // 0. TikTok-style Daily Streak badge & sheet
    await page.getByRole("button", { name: "Chuỗi giữ lửa 14 ngày" }).click();
    await expect(
      page.getByRole("dialog", { name: "Chuỗi giữ lửa mỗi ngày" })
    ).toBeVisible();
    await page.getByRole("button", { name: "Đóng" }).click();

    await page.getByRole("button", { name: "Tùy chỉnh ảnh bìa và ngày yêu" }).click();
    await expect(
      page.getByRole("dialog", { name: "Tùy chỉnh trang bìa" })
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "Đổi ảnh bìa" })).toBeVisible();
    await page.getByRole("button", { name: "Đóng" }).click();
    await expect(
      page.getByRole("dialog", { name: "Tùy chỉnh trang bìa" })
    ).toBeHidden();

    // 1. Quick "Gửi nhớ bạn" pulse on Home updates streak to 15 days
    await page.getByRole("button", { name: "Gửi tín hiệu đang nhớ bạn" }).click();
    await expect(
      page.getByText("Đã gửi nỗi nhớ tới Minh Anh!")
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Chuỗi giữ lửa 15 ngày" })
    ).toBeVisible();

    const bottomNav = page.getByRole("navigation", {
      name: "Điều hướng chính",
    });

    // 2. Chat tab via bottom nav: checks synced Streak + Miss You counter & toast (no message spam), call/voice controls, and sends text message
    await bottomNav.getByRole("link", { name: "Nhắn tin" }).click();
    await page.waitForURL(/\/chat$/);
    await expect(page).toHaveURL(/\/chat$/);
    await expect(
      page.getByRole("button", { name: "Chuỗi giữ lửa 15 ngày" })
    ).toBeVisible();
    const chatMissBtn = page.getByRole("button", { name: "Gửi nhịp nhớ bạn" });
    await expect(chatMissBtn).toContainText("1");
    await chatMissBtn.click();
    await expect(page.getByRole("status")).toContainText(
      "Đã gửi tín hiệu nhớ Minh Anh"
    );
    await expect(chatMissBtn).toContainText("2");
    await expect(page.getByText(/Đang nhớ bạn/)).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Gọi thoại" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Gọi video" })).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Ghi âm tin nhắn thoại" })
    ).toBeVisible();
    await page
      .getByPlaceholder("Nhắn gì đó cho Minh Anh...")
      .fill("Tối nay đi ăn nhé!");
    await page.getByRole("button", { name: "Gửi tin nhắn" }).click();
    await expect(page.getByText("Tối nay đi ăn nhé!")).toBeVisible();

    await page.getByRole("link", { name: "Quay lại Không gian" }).click();
    await page.waitForURL(/\/$/);

    // 2b. Expenses summary card on Home -> navigate to /expenses and log new expense
    await page.getByRole("link", { name: /Chi tiêu tháng này/ }).click();
    await page.waitForURL(/\/expenses$/);
    await expect(
      page.getByRole("heading", { name: "Chi tiêu chung" })
    ).toBeVisible();
    await page.getByRole("button", { name: "Ghi chi tiêu" }).click();
    await page
      .getByPlaceholder("Tên khoản chi (vd: Trà sữa chiều)")
      .fill("Trà sữa chiều");
    await page.getByLabel("Số tiền").fill("95000");
    await page.getByRole("button", { name: "Lưu khoản chi" }).click();
    await expect(page.getByText("Trà sữa chiều")).toBeVisible();
    await page.getByRole("link", { name: "Quay lại Không gian" }).click();
    await page.waitForURL(/\/$/);

    // Return to Space Hub and verify "+" Quick Action Sheet
    await page.getByRole("button", { name: "Tạo nhanh điều nhỏ bé" }).click();
    await expect(
      page.getByRole("dialog", { name: "Tạo nhanh điều nhỏ bé" })
    ).toBeVisible();
    await page.getByRole("button", { name: "Đóng" }).click();
    await expect(
      page.getByRole("dialog", { name: "Tạo nhanh điều nhỏ bé" })
    ).toBeHidden();

    // 3. Memories: Locket swipe/react/comment + Thư viện + Leaflet Photo-Pin Map
    await bottomNav.getByRole("link", { name: "Kỷ niệm" }).click();
    await page.waitForURL(/\/memories$/);
    await expect(page).toHaveURL(/\/memories$/);
    await expect(page.getByText("1 / 3")).toBeVisible();
    await page.getByRole("button", { name: "Thả cảm xúc 🔥" }).click();
    await page.getByPlaceholder("Viết bình luận...").fill("Đẹp quá!");
    await page.getByRole("button", { name: "Gửi bình luận" }).click();
    await expect(page.getByText("Đẹp quá!")).toBeVisible();

    await page.getByRole("button", { name: "Khoảnh khắc tiếp theo" }).click();
    await expect(page.getByText("2 / 3")).toBeVisible();

    await page.getByRole("button", { name: "Đăng ảnh" }).click();
    await page
      .getByPlaceholder("Tiêu đề khoảnh khắc (vd: Cà phê chiều mưa)")
      .fill("Cà phê chiều mưa");
    await page.getByRole("button", { name: "Đăng kỷ niệm" }).click();
    await expect(page.getByText("1 / 4")).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Cà phê chiều mưa" })
    ).toBeVisible();

    await page.getByRole("tab", { name: "Nhật ký" }).click();
    await expect(page.getByRole("button", { name: "Viết nhật ký" })).toBeVisible();
    await expect(page.getByText("Hoàng hôn hôm mưa vừa tạnh")).toBeVisible();

    await page.getByRole("tab", { name: "Thư viện" }).click();
    await expect(page.getByText("Hoàng hôn hôm mưa vừa tạnh")).toBeVisible();

    await page.getByRole("tab", { name: "Bản đồ" }).click();
    await expect(
      page.locator(".leaflet-container")
    ).toBeVisible();
    const photoPin = page.getByRole("button", {
      name: /Xem ảnh tại Quán trà ngõ Phan Đình Phùng/,
    });
    await expect(photoPin).toBeVisible();
    await photoPin.click();
    await expect(
      page.getByRole("dialog", { name: "Ảnh tại Quán trà ngõ Phan Đình Phùng" })
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "Chỉ đường" })).toBeVisible();

    await page.getByRole("button", { name: "Lưu chỗ" }).click();
    await page
      .getByPlaceholder("Tên quán hoặc chỗ chơi")
      .fill("Tiệm sách Đinh Lễ");
    await page.getByRole("button", { name: "Lưu địa điểm" }).click();
    await expect(
      page.getByRole("dialog", { name: "Ảnh tại Tiệm sách Đinh Lễ" })
    ).toBeVisible();

    // 4. Dates: "+ Lên lịch" creation + Weather suggestion engine + Bucket & Milestones
    await bottomNav.getByRole("link", { name: "Hẹn hò" }).click();
    await page.waitForURL(/\/dates$/);
    await expect(page).toHaveURL(/\/dates$/);
    await page.getByRole("button", { name: "Lên lịch", exact: true }).click();
    await page.getByLabel("Tên buổi hẹn").fill("Xem phim tối thứ 6");
    await page.getByRole("button", { name: "Lưu lịch hẹn" }).click();
    await expect(
      page.getByRole("heading", { name: "Xem phim tối thứ 6" })
    ).toBeVisible();

    await page.getByRole("tab", { name: "Gợi ý" }).click();
    await page.getByRole("button", { name: "Trời mưa xấu" }).click();
    await expect(
      page.getByText("Thời tiết xấu", { exact: true })
    ).toBeVisible();
    await expect(page.getByText(/Không lo ướt mưa/).first()).toBeVisible();
    await page.getByRole("button", { name: "Áp dụng vào Lịch hẹn" }).first().click();
    await expect(page.getByText(/Đã áp dụng/)).toBeVisible();

    await page.getByRole("tab", { name: "Muốn làm" }).click();
    await expect(
      page.getByText("Cùng tự làm gốm 1 buổi chiều ở Bát Tràng")
    ).toBeVisible();
    await page.getByRole("button", { name: "Thêm ý tưởng" }).click();
    await page
      .getByPlaceholder("Điều hai đứa muốn làm cùng nhau...")
      .fill("Đạp xe quanh Hồ Tây");
    await page.getByRole("button", { name: "Lưu ý tưởng" }).click();
    await expect(page.getByText("Đạp xe quanh Hồ Tây")).toBeVisible();

    await page.getByRole("tab", { name: "Mốc nhớ" }).click();
    await expect(page.getByText("Kỷ niệm 1 năm bên nhau")).toBeVisible();
    await page.getByRole("button", { name: "Thêm mốc nhớ" }).click();
    await page
      .getByPlaceholder("Tên mốc nhớ (vd: Kỷ niệm 2 năm)")
      .fill("Ngày đi Đà Lạt đầu tiên");
    await page.getByLabel("Ngày mốc nhớ").fill("2026-12-20");
    await page.getByRole("button", { name: "Lưu mốc nhớ" }).click();
    await expect(page.getByText("Ngày đi Đà Lạt đầu tiên")).toBeVisible();

    // 5. Handbook: personal portrait avatar + measurements + allergy
    await bottomNav.getByRole("link", { name: "Sổ tay" }).click();
    await expect(page).toHaveURL(/\/handbook$/);
    await expect(
      page.getByRole("button", { name: "Đổi ảnh đại diện" })
    ).toBeVisible();
    await expect(page.getByAltText("Minh Anh")).toBeVisible();
    await expect(page.getByText(/Hải sản có vỏ/)).toBeVisible();
    await expect(page.getByText("Cao 162 cm")).toBeVisible();
    await expect(page.getByText("Nặng 49 kg")).toBeVisible();

    await page.getByRole("button", { name: "Thêm ghi chú" }).click();
    await page
      .getByPlaceholder("Tiêu đề (vd: Cỡ nhẫn ngón áp út)")
      .fill("Thích trà hoa cúc");
    await page
      .getByPlaceholder("Ghi chú chi tiết về người ấy...")
      .fill("Uống ấm trước khi ngủ");
    await page.getByRole("button", { name: "Lưu ghi chú" }).click();
    await expect(page.getByText("Thích trà hoa cúc")).toBeVisible();

    await page.getByRole("tab", { name: "Hồ sơ của tôi" }).click();
    await page.getByRole("button", { name: "Chỉnh sửa" }).click();
    await page.getByLabel("Chiều cao").fill("175 cm");
    await page.getByRole("button", { name: "Lưu hồ sơ" }).click();
    await expect(page.getByText("Cao 175 cm")).toBeVisible();

    // 6. Settings: theme palette switcher + copy invite code
    await page.getByRole("link", { name: "Cài đặt" }).click();
    await expect(page).toHaveURL(/\/settings$/);
    const paletteGroup = page.getByRole("radiogroup", {
      name: "Chọn bảng màu không gian",
    });
    for (const [label, expectedTheme] of [
      ["Đào ấm", "sunset"],
      ["Oải hương", "twilight"],
      ["Rượu vang", "burgundy"],
      ["Hồng phấn", "rosewater"],
    ] as const) {
      await paletteGroup.getByRole("radio", { name: label }).click();
      await expect(page.locator("html")).toHaveAttribute(
        "data-theme",
        expectedTheme
      );
    }

    // 6b. Settings: Customizable Space Background Picker
    await page.getByRole("button", { name: "Tùy chỉnh chi tiết" }).click();
    await expect(
      page.getByRole("dialog", { name: "Đổi nền không gian" })
    ).toBeVisible();
    await page.getByRole("button", { name: "Ảnh đôi", exact: true }).click();
    await page.getByRole("button", { name: "Áp dụng cho không gian" }).click();
    await expect(
      page.getByRole("dialog", { name: "Đổi nền không gian" })
    ).toBeHidden();
    await page.getByRole("button", { name: "Sao chép mã" }).click();
    await expect(page.getByText("Đã sao chép")).toBeVisible();

    // 7. Settings: 4-digit PIN setup + lock + unlock + Invite & Login routes
    await page.getByRole("switch", { name: "Bật khóa mã PIN 4 số" }).click();
    await page.getByLabel("Nhập mã PIN 4 số mới").fill("1403");
    await page.getByLabel("Xác nhận mã PIN 4 số").fill("1403");
    await page.getByRole("button", { name: "Lưu mã PIN" }).click();
    await page.getByRole("button", { name: "Khóa ngay" }).click();
    await expect(
      page.getByRole("dialog", { name: "Mở khóa ứng dụng bằng mã PIN 4 số" })
    ).toBeVisible();
    for (const digit of ["1", "4", "0", "3"]) {
      await page.getByRole("button", { name: digit, exact: true }).click();
    }
    await expect(
      page.getByRole("dialog", { name: "Mở khóa ứng dụng bằng mã PIN 4 số" })
    ).toBeHidden();

    // 8. Settings: backup download + 7-day unpair cool-down & cancel
    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: "Tải bản sao lưu" }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/\.json$/);
    await expect(
      page.getByText(/Đã tải xuống tệp sao lưu dữ liệu/)
    ).toBeVisible();

    await page.getByRole("button", { name: /Khu vực nhạy cảm/ }).click();
    await page.getByRole("button", { name: "Yêu cầu tách không gian" }).click();
    await page.getByRole("button", { name: "Xác nhận tách (7 ngày)" }).click();
    await expect(
      page
        .getByRole("dialog", { name: "Tách không gian chung" })
        .getByRole("alert")
    ).toHaveText(/TÁCH KHÔNG GIAN/);
    await page
      .getByLabel("Nhập cụm từ xác nhận tách không gian")
      .fill("TÁCH KHÔNG GIAN");
    await page.getByRole("button", { name: "Xác nhận tách (7 ngày)" }).click();
    await expect(
      page.getByRole("dialog", { name: "Tách không gian chung" })
    ).toBeHidden();
    await expect(
      page.getByText(/Đang trong 7 ngày suy nghĩ lại/)
    ).toBeVisible();
    await page.getByRole("button", { name: "Hủy tách" }).click();
    await expect(
      page.getByText(/Đang trong 7 ngày suy nghĩ lại/)
    ).toBeHidden();

    await page.goto("/invite/K7M4P9XQ");
    await expect(
      page.getByRole("heading", { name: "Lời mời ghép đôi" })
    ).toBeVisible();
    await expect(page.getByText("K7M4P9XQ")).toBeVisible();

    await page.goto("/login");
    await expect(
      page.getByRole("heading", { name: "Đăng nhập" })
    ).toBeVisible();

    await page.goto("/onboarding");
    await expect(page.getByRole("button", { name: "Bắt đầu dùng ngay" })).toBeVisible();
    await page.getByRole("button", { name: "Bắt đầu dùng ngay" }).click();
    await expect(page.locator("form").getByRole("alert")).toHaveText(
      "Vui lòng nhập tên của bạn trước khi bắt đầu."
    );
  });

  test("serves valid PWA web manifest and .ics calendar export", async ({
    request,
  }) => {
    const res = await request.get("/manifest.webmanifest");
    expect(res.ok()).toBeTruthy();
    const manifest = await res.json();
    expect(manifest.name).toBe("Love is a small thing");
    expect(manifest.display).toBe("standalone");

    const icsRes = await request.get(
      "/api/dates/ics?title=Hen%20ho%20Ho%20Tay&date=2026-12-05&time=19:00"
    );
    expect(icsRes.ok()).toBeTruthy();
    expect(icsRes.headers()["content-type"]).toContain("text/calendar");
    expect(await icsRes.text()).toContain("BEGIN:VCALENDAR");
  });
});
