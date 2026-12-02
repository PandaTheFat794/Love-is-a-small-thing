import { describe, expect, it } from "vitest";
import { t } from "@/lib/i18n";

describe("Vietnamese i18n helper", () => {
  it("returns localized strings from vi dictionary", () => {
    expect(t("app.name")).toBe("Love is a small thing");
    expect(t("nav.handbook")).toBe("Sổ tay");
    expect(t("handbook.allergyWarning")).toBe("Lưu ý dị ứng");
  });

  it("interpolates dynamic placeholders", () => {
    expect(t("today.daysTogether", { count: 128 })).toBe("128 ngày");
  });
});
