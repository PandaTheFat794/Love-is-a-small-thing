import { deleteUser } from "firebase/auth";
import {
  arrayRemove,
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from "firebase/firestore";
import { loadMessages, type CoupleMessage } from "@/lib/chat/preview-store";
import {
  CHAT_MESSAGE_TYPES,
  type FirestoreChatMessage,
  type FirestoreChatMessageType,
} from "@/lib/firebase/chat";
import { getFirebaseAuth, getFirebaseDb } from "@/lib/firebase/client";
import {
  loadBucketList,
  loadDatePlans,
  loadMilestones,
  type FirestoreBucketItem,
  type FirestoreDatePlan,
  type FirestoreMilestone,
} from "@/lib/firebase/dates";
import {
  filterVisiblePartnerNotes,
  loadCoupleHandbooks,
  loadVisiblePartnerNotes,
  type HandbookProfile,
  type PartnerNote,
} from "@/lib/firebase/handbook";
import {
  filterVisibleMemories,
  loadVisitedPlaces,
  loadVisibleMemories,
  type FirestoreMemory,
  type FirestoreVisitedPlace,
} from "@/lib/firebase/memories";
import {
  loadExpenses,
  loadPreviewExpenses,
  type FirestoreExpense,
} from "@/lib/firebase/expenses";
import { getUserSpace, type UserSpace } from "@/lib/firebase/pairing";
import {
  clearStoredPinRecord,
  setPinSessionUnlocked,
} from "@/lib/security/pin-lock";

export const UNPAIR_COOLDOWN_DAYS = 7;
export const ARCHIVE_RETENTION_DAYS = 30;
export const UNPAIR_CONFIRM_PHRASE = "TÁCH KHÔNG GIAN";
export const DELETE_ACCOUNT_CONFIRM_PHRASE = "XÓA TÀI KHOẢN";
export const PREVIEW_SAFETY_STORAGE_KEY = "smallthing_preview_safety";
export const SAFETY_UPDATED_EVENT = "smallthing:safety-changed";

const DAY_MS = 86_400_000;
const RECENT_LOGIN_WINDOW_MS = 270_000; // 4.5 minutes safe threshold under Firebase's 5-min window

export interface PreviewSafetyState {
  status: "active" | "unpair_pending" | "archived";
  unpairEffectiveAt: string | null;
  archiveExpiresAt: string | null;
}

export interface CoupleExportPayload {
  schemaVersion: "1.0";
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
  messages: Array<FirestoreChatMessage | CoupleMessage>;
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

export function computeUnpairEffectiveIso(now: Date = new Date()): string {
  return new Date(now.getTime() + UNPAIR_COOLDOWN_DAYS * DAY_MS).toISOString();
}

export function computeArchiveExpiryIso(now: Date = new Date()): string {
  return new Date(now.getTime() + ARCHIVE_RETENTION_DAYS * DAY_MS).toISOString();
}

export function getRemainingDays(
  targetIso: string | null,
  now: Date = new Date()
): number {
  if (!targetIso) return 0;
  const targetMs = new Date(targetIso).getTime();
  if (!Number.isFinite(targetMs)) return 0;
  const diffMs = targetMs - now.getTime();
  if (diffMs <= 0) return 0;
  return Math.ceil(diffMs / DAY_MS);
}

export function isUnpairDue(
  status: UserSpace["coupleStatus"],
  unpairEffectiveAt: string | null,
  now: Date = new Date()
): boolean {
  if (status !== "unpair_pending" || !unpairEffectiveAt) return false;
  const effectiveMs = new Date(unpairEffectiveAt).getTime();
  if (!Number.isFinite(effectiveMs)) return false;
  return effectiveMs <= now.getTime();
}

export function isCoupleReadOnly(status: UserSpace["coupleStatus"]): boolean {
  return status === "archived";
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
  messages: Array<FirestoreChatMessage | CoupleMessage>;
  datePlans: FirestoreDatePlan[];
  bucketList: FirestoreBucketItem[];
  milestones: FirestoreMilestone[];
  expenses?: FirestoreExpense[];
  exportedAt?: string;
}): CoupleExportPayload {
  return {
    schemaVersion: "1.0",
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

const DEFAULT_PREVIEW_SAFETY: PreviewSafetyState = {
  status: "active",
  unpairEffectiveAt: null,
  archiveExpiresAt: null,
};

export function loadPreviewSafetyState(): PreviewSafetyState {
  if (typeof window === "undefined") return DEFAULT_PREVIEW_SAFETY;
  try {
    const raw = window.localStorage.getItem(PREVIEW_SAFETY_STORAGE_KEY);
    if (!raw) return DEFAULT_PREVIEW_SAFETY;
    const parsed = JSON.parse(raw) as Partial<PreviewSafetyState>;
    if (
      parsed.status === "unpair_pending" ||
      parsed.status === "archived" ||
      parsed.status === "active"
    ) {
      return {
        status: parsed.status,
        unpairEffectiveAt: parsed.unpairEffectiveAt ?? null,
        archiveExpiresAt: parsed.archiveExpiresAt ?? null,
      };
    }
    return DEFAULT_PREVIEW_SAFETY;
  } catch {
    return DEFAULT_PREVIEW_SAFETY;
  }
}

export function savePreviewSafetyState(state: PreviewSafetyState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      PREVIEW_SAFETY_STORAGE_KEY,
      JSON.stringify(state)
    );
    window.dispatchEvent(new Event(SAFETY_UPDATED_EVENT));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearPreviewSafetyState(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(PREVIEW_SAFETY_STORAGE_KEY);
    window.dispatchEvent(new Event(SAFETY_UPDATED_EVENT));
  } catch {
    // Ignore storage errors
  }
}

export function buildPreviewExportPayload(): CoupleExportPayload {
  const safety = loadPreviewSafetyState();
  const messages = loadMessages();
  let previewMine: HandbookProfile | null = null;
  let previewNotes: PartnerNote[] = [];

  if (typeof window !== "undefined") {
    try {
      const rawMine = window.localStorage.getItem("smallthing_preview_mine");
      if (rawMine) previewMine = JSON.parse(rawMine) as HandbookProfile;
    } catch {
      // Ignore malformed preview data
    }
    try {
      const rawNotes = window.localStorage.getItem("smallthing_preview_notes");
      if (rawNotes) previewNotes = JSON.parse(rawNotes) as PartnerNote[];
    } catch {
      // Ignore malformed preview notes
    }
  }

  return buildCoupleExportPayload({
    viewerUid: "preview-me",
    mode: "preview",
    couple: {
      id: "preview-couple",
      status: safety.status,
      anniversaryDate:
        typeof window !== "undefined"
          ? window.localStorage.getItem("smallthing_anniversary_date")
          : null,
      unpairEffectiveAt: safety.unpairEffectiveAt,
      archiveExpiresAt: safety.archiveExpiresAt,
    },
    handbooks: {
      mine: previewMine,
      partner: null,
    },
    partnerNotes: previewNotes,
    memories: [],
    visitedPlaces: [],
    messages,
    datePlans: [],
    bucketList: [],
    milestones: [],
    expenses: loadPreviewExpenses(),
  });
}

export function triggerJsonDownload(
  payload: unknown,
  filename?: string
): void {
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

export async function requestCoupleUnpair(
  coupleId: string,
  uid: string
): Promise<{ unpairEffectiveAt: string }> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error("Firebase chưa được cấu hình.");
  }

  const unpairEffectiveAt = computeUnpairEffectiveIso();
  await updateDoc(doc(db, "couples", coupleId), {
    status: "unpair_pending",
    unpairRequestedBy: uid,
    unpairEffectiveAt,
    updatedAt: serverTimestamp(),
  });
  return { unpairEffectiveAt };
}

export async function cancelCoupleUnpair(coupleId: string): Promise<void> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error("Firebase chưa được cấu hình.");
  }

  await updateDoc(doc(db, "couples", coupleId), {
    status: "active",
    unpairRequestedBy: null,
    unpairEffectiveAt: null,
    updatedAt: serverTimestamp(),
  });
}

export async function finalizeUnpairIfDue(
  space: UserSpace
): Promise<UserSpace> {
  if (!isUnpairDue(space.coupleStatus, space.unpairEffectiveAt)) {
    return space;
  }

  const db = getFirebaseDb();
  if (!db) return space;

  const archiveExpiresAt = computeArchiveExpiryIso();
  await updateDoc(doc(db, "couples", space.coupleId), {
    status: "archived",
    archiveExpiresAt,
    updatedAt: serverTimestamp(),
  });

  return {
    ...space,
    coupleStatus: "archived",
    archiveExpiresAt,
  };
}

async function loadAllMessagesForExport(
  coupleId: string
): Promise<FirestoreChatMessage[]> {
  const db = getFirebaseDb();
  if (!db) return [];

  const snap = await getDocs(
    query(
      collection(db, "couples", coupleId, "messages"),
      orderBy("createdAtMs", "asc")
    )
  );

  return snap.docs.map((d) => {
    const data = d.data() as Partial<FirestoreChatMessage>;
    return {
      id: d.id,
      senderId: data.senderId ?? "",
      senderName: data.senderName ?? "Bạn",
      type: CHAT_MESSAGE_TYPES.includes(data.type as FirestoreChatMessageType)
        ? (data.type as FirestoreChatMessageType)
        : "text",
      content: data.content ?? "",
      photoUrl: data.photoUrl,
      audioUrl: data.audioUrl,
      audioDurationSec: data.audioDurationSec,
      timeLabel: data.timeLabel ?? "",
      createdAtMs: data.createdAtMs ?? 0,
    };
  });
}

export async function exportCoupleDataFromCloud(
  space: UserSpace
): Promise<CoupleExportPayload> {
  const [
    hbResult,
    partnerNotes,
    memories,
    visitedPlaces,
    messages,
    datePlans,
    bucketList,
    milestones,
    expenses,
  ] = await Promise.all([
    loadCoupleHandbooks(
      space.coupleId,
      space.uid,
      space.displayName,
      space.nickname
    ),
    loadVisiblePartnerNotes(space.coupleId, space.uid),
    loadVisibleMemories(space.coupleId, space.uid),
    loadVisitedPlaces(space.coupleId),
    loadAllMessagesForExport(space.coupleId),
    loadDatePlans(space.coupleId),
    loadBucketList(space.coupleId),
    loadMilestones(space.coupleId),
    loadExpenses(space.coupleId),
  ]);

  return buildCoupleExportPayload({
    viewerUid: space.uid,
    mode: "cloud",
    couple: {
      id: space.coupleId,
      status: space.coupleStatus,
      anniversaryDate: space.anniversaryDate,
      unpairEffectiveAt: space.unpairEffectiveAt,
      archiveExpiresAt: space.archiveExpiresAt,
    },
    handbooks: {
      mine: hbResult.mine,
      partner: hbResult.partner,
    },
    partnerNotes,
    memories,
    visitedPlaces,
    messages,
    datePlans,
    bucketList,
    milestones,
    expenses,
  });
}

export async function deleteMyAccountAndData(uid: string): Promise<void> {
  const auth = getFirebaseAuth();
  const db = getFirebaseDb();
  if (!auth || !db || !auth.currentUser || auth.currentUser.uid !== uid) {
    throw new Error("Không tìm thấy phiên đăng nhập hiện tại.");
  }

  const currentUser = auth.currentUser;
  const lastSignInTime = currentUser.metadata.lastSignInTime;
  if (lastSignInTime) {
    const elapsedMs = Date.now() - new Date(lastSignInTime).getTime();
    if (Number.isFinite(elapsedMs) && elapsedMs > RECENT_LOGIN_WINDOW_MS) {
      throw new Error(mapDeleteAccountError("auth/requires-recent-login"));
    }
  }

  const space = await getUserSpace(uid);

  if (space) {
    // Delete user's own handbook, mood, private/authored notes, and authored memories first
    await deleteDoc(doc(db, "couples", space.coupleId, "handbooks", uid)).catch(
      () => undefined
    );
    await deleteDoc(
      doc(db, "couples", space.coupleId, "daily_moods", uid)
    ).catch(() => undefined);

    const ownSubQueries = [
      { sub: "partner_notes", field: "authorId" },
      { sub: "memories", field: "authorId" },
      { sub: "messages", field: "senderId" },
      { sub: "expenses", field: "createdBy" },
    ] as const;

    for (const cfg of ownSubQueries) {
      const snap = await getDocs(
        query(
          collection(db, "couples", space.coupleId, cfg.sub),
          where(cfg.field, "==", uid)
        )
      );
      await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
    }

    if (space.coupleStatus === "solo") {
      const soloCleanupSubs = [
        "visited_places",
        "date_plans",
        "bucket_list",
        "milestones",
        "expenses",
        "daily_moods",
      ] as const;

      for (const sub of soloCleanupSubs) {
        const snap = await getDocs(
          collection(db, "couples", space.coupleId, sub)
        );
        await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
      }

      if (space.inviteCode) {
        await deleteDoc(doc(db, "couple_invites", space.inviteCode)).catch(
          () => undefined
        );
      }
      await deleteDoc(doc(db, "couples", space.coupleId));
    } else {
      await updateDoc(doc(db, "couples", space.coupleId), {
        memberIds: arrayRemove(uid),
        updatedAt: serverTimestamp(),
      });
    }
  }

  await deleteDoc(doc(db, "users", uid)).catch(() => undefined);

  clearStoredPinRecord();
  setPinSessionUnlocked(false);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("smallthing:pin-changed"));
  }

  try {
    await deleteUser(currentUser);
  } catch (err) {
    const code =
      typeof err === "object" && err !== null && "code" in err
        ? String((err as { code?: unknown }).code ?? "")
        : err instanceof Error
          ? err.message
          : "";
    throw new Error(mapDeleteAccountError(code));
  }
}
