import { deleteUser } from "firebase/auth";
import {
  arrayRemove,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
  type Firestore,
} from "firebase/firestore";
import {
  CHAT_MESSAGE_TYPES,
  type FirestoreChatMessage,
  type FirestoreChatMessageType,
} from "@/lib/domain/chat";
import { clearStoredPinRecord, setPinSessionUnlocked } from "@/lib/domain/pin-lock";
import {
  ARCHIVE_RETENTION_DAYS,
  DELETE_ACCOUNT_CONFIRM_PHRASE,
  RECENT_LOGIN_WINDOW_MS,
  UNPAIR_CONFIRM_PHRASE,
  UNPAIR_COOLDOWN_DAYS,
  buildCoupleExportPayload,
  computeArchiveTiming,
  computeUnpairTiming,
  getRemainingDays,
  isConfirmPhraseMatch,
  isCoupleReadOnly,
  isUnpairDue,
  mapDeleteAccountError,
  triggerJsonDownload,
  type CoupleExportPayload,
  type PreviewSafetyState,
} from "@/lib/domain/safety";
import { getFirebaseAuth, getFirebaseDb } from "@/lib/firebase/client";
import {
  loadBucketList,
  loadDatePlans,
  loadMilestones,
} from "@/lib/firebase/dates";
import { loadExpenses } from "@/lib/firebase/expenses";
import {
  loadCoupleHandbooks,
  loadVisiblePartnerNotes,
} from "@/lib/firebase/handbook";
import {
  loadVisitedPlaces,
  loadVisibleMemories,
} from "@/lib/firebase/memories";
import { getUserSpace, type UserSpace } from "@/lib/firebase/pairing";

export {
  ARCHIVE_RETENTION_DAYS,
  DELETE_ACCOUNT_CONFIRM_PHRASE,
  UNPAIR_CONFIRM_PHRASE,
  UNPAIR_COOLDOWN_DAYS,
  buildCoupleExportPayload,
  computeArchiveTiming,
  computeUnpairTiming,
  getRemainingDays,
  isConfirmPhraseMatch,
  isCoupleReadOnly,
  isUnpairDue,
  mapDeleteAccountError,
  triggerJsonDownload,
};
export type { CoupleExportPayload, PreviewSafetyState };

const ALL_COUPLE_SUBCOLLECTIONS = [
  "handbooks",
  "partner_notes",
  "memories",
  "visited_places",
  "messages",
  "date_plans",
  "bucket_list",
  "milestones",
  "daily_moods",
  "expenses",
] as const;

async function deleteAllCoupleSubcollections(
  db: Firestore,
  coupleId: string
): Promise<void> {
  for (const sub of ALL_COUPLE_SUBCOLLECTIONS) {
    const snap = await getDocs(collection(db, "couples", coupleId, sub));
    await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
  }
}

export async function requestCoupleUnpair(
  coupleId: string,
  uid: string
): Promise<{ unpairEffectiveAt: string; unpairEffectiveAtMs: number }> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error("Kết nối lưu trữ trực tuyến chưa sẵn sàng.");
  }

  const timing = computeUnpairTiming();
  await updateDoc(doc(db, "couples", coupleId), {
    status: "unpair_pending",
    unpairRequestedBy: uid,
    unpairEffectiveAt: timing.unpairEffectiveAt,
    unpairEffectiveAtMs: timing.unpairEffectiveAtMs,
    updatedAt: serverTimestamp(),
  });
  return timing;
}

export async function cancelCoupleUnpair(coupleId: string): Promise<void> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error("Kết nối lưu trữ trực tuyến chưa sẵn sàng.");
  }

  await updateDoc(doc(db, "couples", coupleId), {
    status: "active",
    unpairRequestedBy: null,
    unpairEffectiveAt: null,
    unpairEffectiveAtMs: null,
    updatedAt: serverTimestamp(),
  });
}

export async function finalizeUnpairIfDue(
  space: UserSpace
): Promise<UserSpace> {
  if (
    !isUnpairDue(
      space.coupleStatus,
      space.unpairEffectiveAtMs ?? space.unpairEffectiveAt
    )
  ) {
    return space;
  }

  const db = getFirebaseDb();
  if (!db) return space;

  const archiveTiming = computeArchiveTiming();
  await updateDoc(doc(db, "couples", space.coupleId), {
    status: "archived",
    archiveExpiresAt: archiveTiming.archiveExpiresAt,
    archiveExpiresAtMs: archiveTiming.archiveExpiresAtMs,
    updatedAt: serverTimestamp(),
  });

  return {
    ...space,
    coupleStatus: "archived",
    archiveExpiresAt: archiveTiming.archiveExpiresAt,
    archiveExpiresAtMs: archiveTiming.archiveExpiresAtMs,
  };
}

export async function leaveArchivedCouple(
  coupleId: string,
  uid: string
): Promise<void> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error("Kết nối lưu trữ trực tuyến chưa sẵn sàng.");
  }

  const coupleRef = doc(db, "couples", coupleId);
  const coupleSnap = await getDoc(coupleRef);
  if (coupleSnap.exists()) {
    const data = coupleSnap.data() as { memberIds?: string[] };
    const remaining = (data.memberIds ?? []).filter((id) => id !== uid);

    if (remaining.length === 0) {
      await deleteAllCoupleSubcollections(db, coupleId);
      await deleteDoc(coupleRef);
    } else {
      await updateDoc(coupleRef, {
        memberIds: arrayRemove(uid),
        updatedAt: serverTimestamp(),
      });
    }
  }

  await updateDoc(doc(db, "users", uid), {
    coupleId: null,
    updatedAt: serverTimestamp(),
  });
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
    await deleteDoc(doc(db, "couples", space.coupleId, "handbooks", uid));
    await deleteDoc(doc(db, "couples", space.coupleId, "daily_moods", uid));

    const ownSubQueries = [
      { sub: "partner_notes", field: "authorId" },
      { sub: "memories", field: "authorId" },
      { sub: "messages", field: "senderId" },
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
      await deleteAllCoupleSubcollections(db, space.coupleId);
      if (space.inviteCode) {
        await deleteDoc(doc(db, "couple_invites", space.inviteCode));
      }
      await deleteDoc(doc(db, "couples", space.coupleId));
    } else {
      const remainingMembers = space.memberIds.filter((id) => id !== uid);
      if (space.coupleStatus === "archived" && remainingMembers.length === 0) {
        await deleteAllCoupleSubcollections(db, space.coupleId);
        await deleteDoc(doc(db, "couples", space.coupleId));
      } else if (
        space.coupleStatus === "active" ||
        space.coupleStatus === "unpair_pending"
      ) {
        await updateDoc(doc(db, "couples", space.coupleId), {
          memberIds: remainingMembers,
          ...(remainingMembers.length === 1
            ? {
                status: "solo",
                partnerId: null,
                unpairRequestedBy: null,
                unpairEffectiveAt: null,
                unpairEffectiveAtMs: null,
              }
            : {}),
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(doc(db, "couples", space.coupleId), {
          memberIds: remainingMembers,
          updatedAt: serverTimestamp(),
        });
      }
    }
  }

  await deleteDoc(doc(db, "users", uid));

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
