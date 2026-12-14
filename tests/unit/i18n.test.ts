import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { t } from "@/lib/i18n";

describe("Vietnamese i18n dictionary & anti-jargon check", () => {
  it("returns localized strings from vi dictionary", () => {
    expect(t("app.name")).toBe("Love is a small thing");
    expect(t("nav.handbook")).toBe("Sổ tay");
    expect(t("handbook.allergyWarning")).toBe("Lưu ý dị ứng");
  });

  it("interpolates dynamic placeholders", () => {
    expect(t("today.daysTogether", { count: 128 })).toBe("128 ngày");
  });

  it("contains zero technical jargon in src/messages/vi.json", () => {
    const raw = fs.readFileSync(
      path.join(process.cwd(), "src/messages/vi.json"),
      "utf8"
    );
    expect(raw).not.toMatch(/\b(JSON|Firestore|Open-Meteo|Locket|React)\b/i);
    expect(raw).not.toContain(".ics");
  });
});
