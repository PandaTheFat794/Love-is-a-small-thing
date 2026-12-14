import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = process.cwd();

function readProjectFile(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), "utf8");
}

describe("Task 0: Hardened Firestore Rules, Security Headers & Legacy Cleanup", () => {
  it("enforces privacy, list blocks, invite/couple locks, and expired-unpair guards in firestore.rules", () => {
    const rules = readProjectFile("firestore.rules");

    // users/{uid}: allow get only, block list
    expect(rules).toMatch(/match\s+\/users\/\{uid\}[\s\S]*allow\s+get:/);
    expect(rules).toMatch(/match\s+\/users\/\{uid\}[\s\S]*allow\s+list:\s*if\s*false/);

    // couple_invites/{code}: allow get, block list, owner/member create, no update, owner or getAfter join delete
    expect(rules).toMatch(/match\s+\/couple_invites\/\{code\}[\s\S]*allow\s+get:\s*if\s*isSignedIn\(\)/);
    expect(rules).toMatch(/match\s+\/couple_invites\/\{code\}[\s\S]*allow\s+list:\s*if\s*false/);
    expect(rules).toMatch(/match\s+\/couple_invites\/\{code\}[\s\S]*allow\s+update:\s*if\s*false/);
    expect(rules).toMatch(/match\s+\/couple_invites\/\{code\}[\s\S]*getAfter\(\/databases\/\$\(database\)\/documents\/couples\//);

    // couples/{coupleId}: immutable ownerId & planTier, strict solo -> active, self-removal to solo/archived
    expect(rules).toMatch(/request\.resource\.data\.ownerId\s*==\s*resource\.data\.ownerId/);
    expect(rules).toMatch(/request\.resource\.data\.get\('planTier',\s*'free'\)\s*==\s*resource\.data\.get\('planTier',\s*'free'\)/);
    expect(rules).toMatch(/resource\.data\.memberIds\.size\(\)\s*==\s*1/);
    expect(rules).toMatch(/request\.resource\.data\.memberIds\.size\(\)\s*==\s*2/);
    expect(rules).toMatch(/request\.resource\.data\.memberIds\.hasAll\(resource\.data\.memberIds\)/);
    expect(rules).toMatch(/request\.resource\.data\.partnerId\s*==\s*request\.auth\.uid/);
    expect(rules).toMatch(/request\.resource\.data\.inviteCode\s*==\s*null/);
    expect(rules).toMatch(/exists\(\/databases\/\$\(database\)\/documents\/couple_invites\/\$\(resource\.data\.inviteCode\)\)/);
    expect(rules).toMatch(/!\(request\.auth\.uid\s+in\s+request\.resource\.data\.memberIds\)/);

    // Expired unpair_pending time-lock & archived block across subcollections
    expect(rules).toMatch(/function\s+isCoupleExpiredUnpair\(data\)/);
    expect(rules).toMatch(/data\.status\s*==\s*'unpair_pending'[\s\S]*data\.unpairEffectiveAtMs\s*!=\s*null[\s\S]*request\.time\.toMillis\(\)\s*>=\s*data\.unpairEffectiveAtMs/);
    expect(rules).toMatch(/function\s+isCoupleWritable\(coupleId\)[\s\S]*!isCoupleExpiredUnpair\(/);

    // Subcollection invariants
    expect(rules).toMatch(/match\s+\/handbooks\/\{ownerId\}[\s\S]*request\.auth\.uid\s*==\s*ownerId/);
    expect(rules).toMatch(/match\s+\/daily_moods\/\{ownerId\}[\s\S]*request\.auth\.uid\s*==\s*ownerId/);
    expect(rules).toMatch(/match\s+\/partner_notes\/\{noteId\}[\s\S]*resource\.data\.isSecret\s*==\s*false\s*\|\|\s*resource\.data\.authorId\s*==\s*request\.auth\.uid/);
    expect(rules).toMatch(/match\s+\/memories\/\{memoryId\}[\s\S]*resource\.data\.isPrivate\s*==\s*false\s*\|\|\s*resource\.data\.authorId\s*==\s*request\.auth\.uid/);
    expect(rules).toMatch(/affectedKeys\(\)\.hasOnly\(\['reactionsByUser',\s*'comments'\]\)/);
    expect(rules).toMatch(/match\s+\/messages\/\{messageId\}[\s\S]*senderId\s*==\s*request\.auth\.uid/);
  });

  it("configures strict security headers in next.config.ts and celadon theme in manifest.ts", () => {
    const nextConfig = readProjectFile("next.config.ts");
    expect(nextConfig).toContain("Content-Security-Policy");
    expect(nextConfig).toContain("X-Frame-Options");
    expect(nextConfig).toContain("DENY");
    expect(nextConfig).toContain("X-Content-Type-Options");
    expect(nextConfig).toContain("nosniff");
    expect(nextConfig).toContain("Referrer-Policy");
    expect(nextConfig).toContain("tile.openstreetmap.org");

    const manifest = readProjectFile("src/app/manifest.ts");
    expect(manifest).toContain("#EFF3F0");
  });

  it("removes legacy Supabase dependencies and migration directory", () => {
    const pkg = JSON.parse(readProjectFile("package.json")) as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    expect(pkg.dependencies?.["@supabase/ssr"]).toBeUndefined();
    expect(pkg.dependencies?.["@supabase/supabase-js"]).toBeUndefined();
    expect(fs.existsSync(path.join(ROOT, "supabase"))).toBe(false);
  });
});
