import type { FirestoreChatMessage } from "@/lib/domain/chat";
import type {
  FirestoreBucketItem,
  FirestoreDatePlan,
  FirestoreMilestone,
} from "@/lib/domain/dates";
import type { FirestoreExpense } from "@/lib/domain/expenses";
import {
  filterVisiblePartnerNotes,
  type HandbookProfile,
  type PartnerNote,
} from "@/lib/domain/handbook";
import {
  filterVisibleMemories,
  type FirestoreMemory,
  type FirestoreVisitedPlace,
} from "@/lib/domain/memories";

export const UNPAIR_COOLDOWN_DAYS = 7;
export const ARCHIVE_RETENTION_DAYS = 30;
export const RECENT_LOGIN_WINDOW_MS = 270_000;
export const UNPAIR_CONFIRM_PHRASE = "TÁCH KHÔNG GIAN";
export const DELETE_ACCOUNT_CONFIRM_PHRASE = "XÓA TÀI KHOẢN";

const DAY_MS = 86_400_000;

export type CoupleStatus = "solo" | "active" | "unpair_pending" | "archived";

export interface PreviewSafetyState {
  status: "active" | "unpair_pending" | "archived";
  unpairEffectiveAt: string | null;
  unpairEffectiveAtMs?: number | null;
  archiveExpiresAt: string | null;
  archiveExpiresAtMs?: number | null;
}

export interface CoupleExportPayload {
  schemaVersion: "2.0";
  exportedAt: string;
  mode: "cloud" | "preview";
  couple: {
    id: string;
    status: string;
    anniversaryDate: string | null;
    unpairEffectiveAt: string | null;
    archiveExpiresAt: string | null;
  };
  handbooks: {
    mine: HandbookProfile | null;
    partner: HandbookProfile | null;
  };
  partnerNotes: PartnerNote[];
  memories: FirestoreMemory[];
  visitedPlaces: FirestoreVisitedPlace[];
  messages: FirestoreChatMessage[];
  datePlans: FirestoreDatePlan[];
  bucketList: FirestoreBucketItem[];
  milestones: FirestoreMilestone[];
  expenses: FirestoreExpense[];
}

export function isConfirmPhraseMatch(input: string, expected: string): boolean {
  const normalize = (value: string) =>
    value.trim().replace(/\s+/g, " ").toLocaleUpperCase("vi");
  return normalize(input) === normalize(expected);
}

export function computeUnpairTiming(now: Date = new Date()): {
  unpairEffectiveAt: string;
  unpairEffectiveAtMs: number;
} {
  const ms = now.getTime() + UNPAIR_COOLDOWN_DAYS * DAY_MS;
  return {
    unpairEffectiveAt: new Date(ms).toISOString(),
    unpairEffectiveAtMs: ms,
  };
}

export function computeArchiveTiming(now: Date = new Date()): {
  archiveExpiresAt: string;
  archiveExpiresAtMs: number;
} {
  const ms = now.getTime() + ARCHIVE_RETENTION_DAYS * DAY_MS;
  return {
    archiveExpiresAt: new Date(ms).toISOString(),
    archiveExpiresAtMs: ms,
  };
}

export function getRemainingDays(
  targetIsoOrMs: string | number | null,
  nowOrMs: Date | number = Date.now()
): number {
  if (targetIsoOrMs == null) return 0;
  const nowMs = nowOrMs instanceof Date ? nowOrMs.getTime() : nowOrMs;
  const targetMs =
    typeof targetIsoOrMs === "number"
      ? targetIsoOrMs
      : new Date(targetIsoOrMs).getTime();
  if (!Number.isFinite(targetMs)) return 0;
  const diffMs = targetMs - nowMs;
  return diffMs <= 0 ? 0 : Math.ceil(diffMs / DAY_MS);
}

export function isUnpairDue(
  status: CoupleStatus,
  unpairEffectiveAt: string | number | null,
  nowOrMs: Date | number = Date.now()
): boolean {
  if (status !== "unpair_pending" || unpairEffectiveAt == null) return false;
  const nowMs = nowOrMs instanceof Date ? nowOrMs.getTime() : nowOrMs;
  const effectiveMs =
    typeof unpairEffectiveAt === "number"
      ? unpairEffectiveAt
      : new Date(unpairEffectiveAt).getTime();
  if (!Number.isFinite(effectiveMs)) return false;
  return effectiveMs <= nowMs;
}

export function isCoupleReadOnly(
  status: CoupleStatus,
  unpairEffectiveAtMs?: number | null,
  nowMs: number = Date.now()
): boolean {
  if (status === "archived") return true;
  return isUnpairDue(status, unpairEffectiveAtMs ?? null, nowMs);
}

export function mapDeleteAccountError(codeOrMessage: string): string {
  const raw = codeOrMessage.toLowerCase();
  if (raw.includes("requires-recent-login")) {
    return "Vì lý do bảo mật, bạn cần đăng xuất rồi đăng nhập lại trong vòng 5 phút trước khi xóa tài khoản.";
  }
  if (raw.includes("network-request-failed")) {
    return "Lỗi kết nối mạng. Vui lòng thử lại sau.";
  }
  return "Không thể hoàn tất xóa tài khoản lúc này. Vui lòng thử lại.";
}

export function buildCoupleExportPayload(input: {
  viewerUid: string;
  mode: "cloud" | "preview";
  couple: CoupleExportPayload["couple"];
  handbooks: CoupleExportPayload["handbooks"];
  partnerNotes: PartnerNote[];
  memories: FirestoreMemory[];
  visitedPlaces: FirestoreVisitedPlace[];
  messages: FirestoreChatMessage[];
  datePlans: FirestoreDatePlan[];
  bucketList: FirestoreBucketItem[];
  milestones: FirestoreMilestone[];
  expenses?: FirestoreExpense[];
  exportedAt?: string;
}): CoupleExportPayload {
  return {
    schemaVersion: "2.0",
    exportedAt: input.exportedAt ?? new Date().toISOString(),
    mode: input.mode,
    couple: input.couple,
    handbooks: input.handbooks,
    partnerNotes: filterVisiblePartnerNotes(input.partnerNotes, input.viewerUid),
    memories: filterVisibleMemories(input.memories, input.viewerUid),
    visitedPlaces: input.visitedPlaces,
    messages: input.messages,
    datePlans: input.datePlans,
    bucketList: input.bucketList,
    milestones: input.milestones,
    expenses: input.expenses ?? [],
  };
}

export function triggerJsonDownload(payload: unknown, filename?: string): void {
  if (typeof document === "undefined") return;
  const datePart = new Date().toISOString().slice(0, 10);
  const resolvedName =
    filename ?? `love-is-a-small-thing-backup-${datePart}.json`;
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = resolvedName;
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
