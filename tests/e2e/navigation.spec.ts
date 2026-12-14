import { expect, test, type Page } from "@playwright/test";

const FORBIDDEN_COPY = /\b(Locket|Open-Meteo|Firestore)\b|Gọi thoại|Gọi video/i;

async function assertViewportHealth(
  page: Page,
  expectBottomNav = true
) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth + 1
  );
  expect(overflow).toBe(false);

  const bodyText = await page.evaluate(() => document.body.innerText);
  expect(bodyText).not.toMatch(FORBIDDEN_COPY);

  if (expectBottomNav) {
    const mobileNav = page.getByRole("navigation", { name: "Điều hướng chính" });
    await expect(mobileNav).toBeVisible();
    const firstTab = mobileNav.getByRole("link").first();
    const box = await firstTab.boundingBox();
    expect(box?.width ?? 0).toBeGreaterThanOrEqual(44);
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
  }
}

async function goToModule(
  page: Page,
  label: string,
  urlRegex: RegExp
) {
  if (label === "Cài đặt") {
    await page.locator("header").getByRole("link", { name: "Cài đặt" }).click();
  } else if (label === "Chi tiêu chung") {
    await page.getByRole("link", { name: /Chi tiêu tháng này/ }).click();
  } else {
    await page
      .getByRole("navigation", { name: "Điều hướng chính" })
      .getByRole("link", { name: label })
      .click();
  }
  await page.waitForURL(urlRegex);
}

test.describe("Love is a small thing v2 dual-viewport flows", () => {
  test("verifies all 7 modules, preview banner, theme switching, PIN unlock, backup, unpair & persistence", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });

    await page.goto("/");
    const previewContainer = page.locator("main");
    await expect(
      previewContainer.getByText("Bạn đang xem thử dữ liệu mẫu")
    ).toBeVisible();
    await expect(
      previewContainer.getByRole("link", { name: "Đăng nhập để lưu thật" })
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: /\d+\s+ngày bên nhau/ })
    ).toBeVisible();
    await assertViewportHealth(page);

    // 1. Streak sheet & Anniversary cover sheet & Miss-You pulse
    await page.getByRole("button", { name: "Chuỗi giữ lửa 14 ngày" }).click();
    await expect(
      page.getByRole("dialog", { name: "Chuỗi giữ lửa mỗi ngày" })
    ).toBeVisible();
    await page.getByRole("button", { name: "Đóng" }).click();

    await page
      .getByRole("button", { name: "Tùy chỉnh ảnh bìa và ngày yêu" })
      .click();
    const coverDialog = page.getByRole("dialog", { name: "Tùy chỉnh trang bìa" });
    await expect(coverDialog).toBeVisible();
    await expect(
      coverDialog.getByRole("button", { name: "Đổi ảnh bìa", exact: true })
    ).toBeVisible();
    await page.getByRole("button", { name: "Đóng" }).click();

    await page.getByRole("button", { name: "Gửi tín hiệu đang nhớ bạn" }).click();
    await expect(page.getByText("Đã gửi tới Minh Anh!")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Chuỗi giữ lửa 15 ngày" })
    ).toBeVisible();

    // 1b. Story 24h flow: view partner story, create & delete my 24h story
    await page
      .getByRole("button", { name: "Xem tin 24h và tâm trạng của Minh Anh" })
      .click();
    const partnerStoryDialog = page.getByRole("dialog", {
      name: "Hôm nay của Minh Anh",
    });
    await expect(partnerStoryDialog).toBeVisible();
    await expect(
      partnerStoryDialog.getByText(/Góc quán quen chiều nay nắng đẹp ghê/)
    ).toBeVisible();
    await page.getByRole("button", { name: "Đóng" }).click();

    await page.getByRole("button", { name: "Đăng tin 24h" }).click();
    const storyComposerDialog = page.getByRole("dialog", {
      name: "Đăng tin 24h",
    });
    await expect(storyComposerDialog).toBeVisible();
    await storyComposerDialog
      .locator("#daily-story-text")
      .fill("Chiều nay trời nắng dịu, đi uống trà nhé!");
    await storyComposerDialog
      .locator('input[type="file"]')
      .setInputFiles("public/images/demo/pottery-date.jpg");
    await expect(
      storyComposerDialog.getByAltText("Ảnh xem trước cho tin 24h")
    ).toBeVisible();
    await storyComposerDialog
      .getByRole("button", { name: "Đăng tin (hiển thị 24h)" })
      .click();
    await expect(storyComposerDialog).toBeHidden();

    const myStoryAvatarBtn = page.getByRole("button", {
      name: "Xem tin 24h hoặc cập nhật tâm trạng hôm nay",
    });
    await expect(myStoryAvatarBtn).toBeVisible();
    await expect(myStoryAvatarBtn).toContainText("Có tin 24h");

    await myStoryAvatarBtn.click();
    const myStoryDialog = page.getByRole("dialog", {
      name: "Tin 24h của bạn",
    });
    await expect(myStoryDialog).toBeVisible();
    await expect(
      myStoryDialog.getByText("Chiều nay trời nắng dịu, đi uống trà nhé!")
    ).toBeVisible();
    await expect(myStoryDialog.getByAltText("Tin 24h của bạn")).toBeVisible();
    await myStoryDialog.getByRole("button", { name: "Xóa tin" }).click();
    await expect(myStoryDialog).toBeHidden();
    await expect(
      page.getByRole("button", { name: "Cập nhật tâm trạng hôm nay" })
    ).toBeVisible();

    // Quick Create Sheet
    await page
      .locator("header")
      .getByRole("button", { name: "Tạo nhanh điều nhỏ bé" })
      .click();
    await expect(
      page.getByRole("dialog", { name: "Tạo nhanh điều nhỏ bé" })
    ).toBeVisible();
    await page.getByRole("button", { name: "Đóng" }).click();

    // 2. Chat module (zero voice/video call buttons)
    await goToModule(page, "Nhắn tin", /\/chat$/);
    await expect(page.getByRole("button", { name: "Gọi thoại" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Gọi video" })).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Ghi âm tin nhắn thoại" })
    ).toBeVisible();

    const chatMissBtn = page.getByRole("button", { name: "Gửi nhịp nhớ bạn" });
    await chatMissBtn.click();
    await expect(
      page.getByRole("status").filter({ hasText: "Đã gửi tín hiệu nhớ Minh Anh" })
    ).toBeVisible();
    await expect(page.getByText("Đang nhớ bạn")).toHaveCount(0);

    await page
      .getByPlaceholder("Nhắn cho Minh Anh...")
      .fill("Tối nay đi ăn nhé!");
    await page.getByRole("button", { name: "Gửi tin nhắn" }).click();
    await expect(page.getByText("Tối nay đi ăn nhé!")).toBeVisible();

    await page
      .getByRole("button", { name: "Thông tin cuộc trò chuyện" })
      .click();
    const chatDrawer = page.getByRole("dialog", {
      name: "Thông tin cuộc trò chuyện",
    });
    await expect(chatDrawer).toBeVisible();
    await expect(
      chatDrawer.getByRole("tab", { name: "Ảnh (2)" })
    ).toBeVisible();
    await chatDrawer.getByRole("tab", { name: "Tệp & Ghi âm (0)" }).click();
    await expect(
      chatDrawer.getByText("Chưa có tệp hoặc ghi âm nào trong cuộc trò chuyện.")
    ).toBeVisible();
    await page.getByRole("button", { name: "Đóng" }).click();
    await assertViewportHealth(page, false);

    // 3. Expenses module
    await page.getByRole("link", { name: "Quay lại Không gian" }).click();
    await page.waitForURL(/\/$/);
    await goToModule(page, "Chi tiêu chung", /\/expenses$/);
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

    // 4. Memories module (swipe, react/comment, post, journal, gallery, Leaflet map)
    await page.getByRole("link", { name: "Quay lại Không gian" }).click();
    await page.waitForURL(/\/$/);
    await goToModule(page, "Kỷ niệm", /\/memories$/);
    await expect(page.getByText("1 / 8")).toBeVisible();
    await page.getByRole("button", { name: "Thả cảm xúc 🔥" }).click();
    await page.getByPlaceholder("Viết bình luận...").fill("Đẹp quá!");
    await page.getByRole("button", { name: "Gửi bình luận" }).click();
    await expect(page.getByText("Đẹp quá!")).toBeVisible();

    await page.getByRole("button", { name: "Khoảnh khắc tiếp theo" }).click();
    await expect(page.getByText("2 / 8")).toBeVisible();

    await page.getByRole("button", { name: "Đăng ảnh" }).click();
    await page
      .getByPlaceholder("Tiêu đề khoảnh khắc (vd: Cà phê chiều mưa)")
      .fill("Cà phê chiều mưa");
    await page.getByRole("button", { name: "Đăng kỷ niệm" }).click();
    await expect(page.getByText("1 / 9")).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Cà phê chiều mưa" })
    ).toBeVisible();

    await page.getByRole("button", { name: "Lưới ảnh" }).click();
    await expect(page.getByText("Hoàng hôn hôm mưa vừa tạnh")).toBeVisible();

    await page.getByRole("tab", { name: "Bản đồ" }).click();
    await expect(page.locator(".leaflet-container")).toBeVisible();
    await expect(page.getByText(/OpenStreetMap contributors/i)).toHaveCount(0);
    await page.getByRole("button", { name: "Lưu chỗ" }).click();
    await page
      .getByPlaceholder("Tên quán hoặc chỗ chơi")
      .fill("Tiệm sách Đinh Lễ");
    await page.getByRole("button", { name: "Lưu địa điểm" }).click();
    await expect(
      page.getByRole("dialog", { name: "Ảnh tại Tiệm sách Đinh Lễ" })
    ).toBeVisible();
    await page.getByRole("button", { name: "Đóng" }).click();
    await assertViewportHealth(page);

    // 5. Dates module
    await goToModule(page, "Hẹn hò", /\/dates$/);
    await page.getByRole("button", { name: "Lên lịch", exact: true }).click();
    await page.getByLabel("Tên buổi hẹn").fill("Xem phim tối thứ 6");
    await page.getByRole("button", { name: "Lưu lịch hẹn" }).click();
    await expect(
      page.getByRole("heading", { name: "Xem phim tối thứ 6" })
    ).toBeVisible();

    await page.getByRole("tab", { name: "Gợi ý" }).click();
    await page.getByRole("button", { name: "Trời mưa xấu" }).click();
    await expect(page.getByText("Thời tiết xấu", { exact: true })).toBeVisible();
    await page
      .getByRole("button", { name: "Áp dụng vào Lịch hẹn" })
      .first()
      .click();
    await expect(page.getByText(/Đã áp dụng/)).toBeVisible();

    await page.getByRole("tab", { name: "Muốn làm" }).click();
    await page.getByRole("button", { name: "Thêm ý tưởng" }).click();
    await page
      .getByPlaceholder("Điều hai đứa muốn làm cùng nhau...")
      .fill("Đạp xe quanh Hồ Tây");
    await page.getByRole("button", { name: "Lưu ý tưởng" }).click();
    await expect(page.getByText("Đạp xe quanh Hồ Tây")).toBeVisible();

    await page.getByRole("tab", { name: "Mốc nhớ" }).click();
    await page.getByRole("button", { name: "Thêm mốc nhớ" }).click();
    await page
      .getByPlaceholder("Tên mốc nhớ (vd: Kỷ niệm 2 năm)")
      .fill("Ngày đi Đà Lạt đầu tiên");
    await page.getByLabel("Ngày mốc nhớ").fill("2026-12-20");
    await page.getByRole("button", { name: "Lưu mốc nhớ" }).click();
    await expect(page.getByText("Ngày đi Đà Lạt đầu tiên")).toBeVisible();

    // 6. Handbook module + F5 reload persistence
    await goToModule(page, "Sổ tay", /\/handbook$/);
    await expect(page.getByText(/Hải sản có vỏ/)).toBeVisible();
    await page.getByRole("button", { name: "Sao chép địa chỉ" }).first().click();
    await expect(page.getByText("Đã sao chép")).toBeVisible();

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

    await page.reload();
    await page.getByRole("tab", { name: "Hồ sơ của tôi" }).click();
    await expect(page.getByText("Cao 175 cm")).toBeVisible();

    // 7. Settings: 4 v2 themes, background picker, PIN setup + unlock, backup, unpair/cancel
    await goToModule(page, "Cài đặt", /\/settings$/);
    const paletteGroup = page.getByRole("radiogroup", {
      name: "Chọn bảng màu không gian",
    });
    for (const [label, expectedTheme] of [
      ["Trà sữa ấm", "oatmilk"],
      ["Gốm chàm", "indigo"],
      ["Đêm rạp phim", "midnight"],
      ["Gốm men ngọc", "celadon"],
    ] as const) {
      await paletteGroup.getByRole("radio", { name: label }).click();
      await expect(page.locator("html")).toHaveAttribute(
        "data-theme",
        expectedTheme
      );
    }

    await page.getByRole("button", { name: "Tùy chỉnh chi tiết" }).click();
    await expect(
      page.getByRole("dialog", { name: "Đổi nền không gian" })
    ).toBeVisible();
    await page.getByRole("button", { name: "Ảnh đôi", exact: true }).click();
    await page.getByRole("button", { name: "Áp dụng cho không gian" }).click();
    await expect(
      page.getByRole("dialog", { name: "Đổi nền không gian" })
    ).toBeHidden();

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

    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: "Tải bản sao lưu" }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/\.json$/);
    await expect(
      page.getByText(/Đã tải xuống tệp sao lưu dữ liệu/)
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Khôi phục dữ liệu mẫu" })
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
      page.getByText(/Đang trong 7 ngày suy nghĩ lại/).first()
    ).toBeVisible();
    await page.getByRole("button", { name: "Hủy tách" }).first().click();
    await expect(page.getByText(/Đang trong 7 ngày suy nghĩ lại/)).toHaveCount(0);

    // Secondary routes
    await page.goto("/invite/K7M4P9XQ");
    await expect(
      page.getByRole("heading", { name: "Lời mời ghép đôi" })
    ).toBeVisible();
    await expect(page.getByText("K7M4P9XQ")).toBeVisible();

    await page.goto("/login");
    await expect(page.getByRole("heading", { name: "Đăng nhập" })).toBeVisible();

    await page.goto("/onboarding");
    await page.getByRole("button", { name: "Bắt đầu dùng ngay" }).click();
    await expect(page.locator("form").getByRole("alert")).toHaveText(
      "Vui lòng nhập tên của bạn trước khi bắt đầu."
    );

    expect(errors).toEqual([]);
  });

  test("enforces 30s PIN lockout after 5 wrong attempts and persists theme after F5", async ({
    page,
  }) => {
    await page.goto("/settings");
    const paletteGroup = page.getByRole("radiogroup", {
      name: "Chọn bảng màu không gian",
    });
    await paletteGroup.getByRole("radio", { name: "Đêm rạp phim" }).click();
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "midnight");

    await page.getByRole("switch", { name: "Bật khóa mã PIN 4 số" }).click();
    await page.getByLabel("Nhập mã PIN 4 số mới").fill("1403");
    await page.getByLabel("Xác nhận mã PIN 4 số").fill("1403");
    await page.getByRole("button", { name: "Lưu mã PIN" }).click();
    await page.getByRole("button", { name: "Khóa ngay" }).click();

    for (let attempt = 0; attempt < 5; attempt += 1) {
      for (const digit of ["9", "9", "9", "9"]) {
        await page.getByRole("button", { name: digit, exact: true }).click();
      }
      if (attempt < 4) {
        await expect(
          page.getByText("Mã PIN chưa đúng. Thử lại nhé.")
        ).toBeVisible();
      } else {
        await expect(page.getByText(/Thử lại sau \d+ giây/)).toBeVisible();
      }
    }
    await expect(page.getByRole("button", { name: "1", exact: true })).toBeDisabled();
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
    expect(icsRes.headers()["cache-control"]).toContain("no-store");
    expect(await icsRes.text()).toContain("BEGIN:VCALENDAR");
  });
});
