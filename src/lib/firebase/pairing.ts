import {
  collection,
  doc,
  getDoc,
  getDocs,
  runTransaction,
  serverTimestamp,
  updateDoc,
  writeBatch,
  type Firestore,
} from "firebase/firestore";
import {
  generateInviteCode,
  getInviteExpiryIso,
  mapJoinCoupleError,
  normalizeInviteCode,
} from "@/lib/domain/invite";
import type { CoupleStatus } from "@/lib/domain/safety";
import { getFirebaseDb } from "@/lib/firebase/client";

const MAX_BATCH_OPS = 180;

const MERGE_SUBCOLLECTIONS = [
  "partner_notes",
  "memories",
  "visited_places",
  "messages",
  "date_plans",
  "bucket_list",
  "milestones",
  "expenses",
] as const;

export interface UserSpace {
  uid: string;
  displayName: string;
  nickname: string;
  coupleId: string;
  coupleStatus: CoupleStatus;
  memberIds: string[];
  inviteCode: string | null;
  inviteExpiresAt: string | null;
  anniversaryDate: string | null;
  unpairRequestedBy: string | null;
  unpairEffectiveAt: string | null;
  unpairEffectiveAtMs: number | null;
  archiveExpiresAt: string | null;
  archiveExpiresAtMs: number | null;
  pendingMergeFromCoupleId: string | null;
}

export async function getUserSpace(uid: string): Promise<UserSpace | null> {
  const db = getFirebaseDb();
  if (!db) return null;

  const userSnap = await getDoc(doc(db, "users", uid));
  if (!userSnap.exists()) return null;

  const userData = userSnap.data() as {
    displayName?: string;
    nickname?: string;
    coupleId?: string | null;
    pendingMergeFromCoupleId?: string | null;
  };
  if (!userData.coupleId) return null;

  const coupleSnap = await getDoc(doc(db, "couples", userData.coupleId));
  if (!coupleSnap.exists()) return null;

  const coupleData = coupleSnap.data() as {
    status?: CoupleStatus;
    memberIds?: string[];
    inviteCode?: string | null;
    inviteExpiresAt?: string | null;
    anniversaryDate?: string | null;
    unpairRequestedBy?: string | null;
    unpairEffectiveAt?: string | null;
    unpairEffectiveAtMs?: number | null;
    archiveExpiresAt?: string | null;
    archiveExpiresAtMs?: number | null;
  };

  return {
    uid,
    displayName: userData.displayName ?? "",
    nickname: userData.nickname ?? "",
    coupleId: userData.coupleId,
    coupleStatus: coupleData.status ?? "solo",
    memberIds: Array.isArray(coupleData.memberIds) ? coupleData.memberIds : [uid],
    inviteCode: coupleData.inviteCode ?? null,
    inviteExpiresAt: coupleData.inviteExpiresAt ?? null,
    anniversaryDate: coupleData.anniversaryDate ?? null,
    unpairRequestedBy: coupleData.unpairRequestedBy ?? null,
    unpairEffectiveAt: coupleData.unpairEffectiveAt ?? null,
    unpairEffectiveAtMs: coupleData.unpairEffectiveAtMs ?? null,
    archiveExpiresAt: coupleData.archiveExpiresAt ?? null,
    archiveExpiresAtMs: coupleData.archiveExpiresAtMs ?? null,
    pendingMergeFromCoupleId: userData.pendingMergeFromCoupleId ?? null,
  };
}

export async function createSoloSpaceForUser(input: {
  uid: string;
  email: string;
  displayName: string;
  nickname: string;
  anniversaryDate: string;
}): Promise<{ coupleId: string; inviteCode: string }> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error("Kết nối lưu trữ trực tuyến chưa sẵn sàng.");
  }

  const existing = await getUserSpace(input.uid);
  if (existing) {
    return {
      coupleId: existing.coupleId,
      inviteCode: existing.inviteCode ?? "",
    };
  }

  const inviteCode = generateInviteCode();
  const inviteExpiresAt = getInviteExpiryIso();
  const coupleRef = doc(collection(db, "couples"));
  const userRef = doc(db, "users", input.uid);
  const inviteRef = doc(db, "couple_invites", inviteCode);

  await runTransaction(db, async (tx) => {
    tx.set(coupleRef, {
      name: input.displayName.trim(),
      anniversaryDate: input.anniversaryDate || null,
      status: "solo",
      planTier: "free",
      ownerId: input.uid,
      partnerId: null,
      memberIds: [input.uid],
      inviteCode,
      inviteExpiresAt,
      unpairRequestedBy: null,
      unpairEffectiveAt: null,
      unpairEffectiveAtMs: null,
      archiveExpiresAt: null,
      archiveExpiresAtMs: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    tx.set(
      userRef,
      {
        uid: input.uid,
        email: input.email,
        displayName: input.displayName.trim(),
        nickname: input.nickname.trim(),
        coupleId: coupleRef.id,
        pendingMergeFromCoupleId: null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    tx.set(inviteRef, {
      coupleId: coupleRef.id,
      ownerId: input.uid,
      expiresAt: inviteExpiresAt,
      createdAt: serverTimestamp(),
    });
  });

  return { coupleId: coupleRef.id, inviteCode };
}

export async function refreshFirebaseInviteCode(
  uid: string
): Promise<{ inviteCode: string; inviteExpiresAt: string }> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error("Kết nối lưu trữ trực tuyến chưa sẵn sàng.");
  }

  const space = await getUserSpace(uid);
  if (!space) {
    throw new Error("Bạn chưa hoàn tất khởi tạo không gian.");
  }
  if (space.coupleStatus !== "solo") {
    throw new Error("Không gian đã ghép đôi rồi, không cần tạo mã mới.");
  }

  const newCode = generateInviteCode();
  const newExpiry = getInviteExpiryIso();

  await runTransaction(db, async (tx) => {
    const coupleRef = doc(db, "couples", space.coupleId);
    if (space.inviteCode) {
      tx.delete(doc(db, "couple_invites", space.inviteCode));
    }
    tx.update(coupleRef, {
      inviteCode: newCode,
      inviteExpiresAt: newExpiry,
      updatedAt: serverTimestamp(),
    });
    tx.set(doc(db, "couple_invites", newCode), {
      coupleId: space.coupleId,
      ownerId: uid,
      expiresAt: newExpiry,
      createdAt: serverTimestamp(),
    });
  });

  return { inviteCode: newCode, inviteExpiresAt: newExpiry };
}

async function runSoloMergeMigration(
  db: Firestore,
  uid: string,
  oldSoloCoupleId: string,
  targetCoupleId: string
): Promise<number> {
  const oldCoupleRef = doc(db, "couples", oldSoloCoupleId);
  const oldCoupleSnap = await getDoc(oldCoupleRef);
  if (!oldCoupleSnap.exists()) {
    await updateDoc(doc(db, "users", uid), {
      pendingMergeFromCoupleId: null,
      updatedAt: serverTimestamp(),
    });
    return 0;
  }

  const copyOps: Array<{
    sub: string;
    id: string;
    data: Record<string, unknown>;
    merge?: boolean;
  }> = [];

  for (const singletonSub of ["handbooks", "daily_moods"] as const) {
    const snap = await getDoc(doc(db, "couples", oldSoloCoupleId, singletonSub, uid));
    if (snap.exists()) {
      copyOps.push({
        sub: singletonSub,
        id: uid,
        data: snap.data() as Record<string, unknown>,
        merge: true,
      });
    }
  }

  for (const sub of MERGE_SUBCOLLECTIONS) {
    const snap = await getDocs(collection(db, "couples", oldSoloCoupleId, sub));
    for (const d of snap.docs) {
      copyOps.push({
        sub,
        id: d.id,
        data: d.data() as Record<string, unknown>,
      });
    }
  }

  for (let i = 0; i < copyOps.length; i += MAX_BATCH_OPS) {
    const chunk = copyOps.slice(i, i + MAX_BATCH_OPS);
    const batch = writeBatch(db);
    for (const item of chunk) {
      const targetRef = doc(db, "couples", targetCoupleId, item.sub, item.id);
      if (item.merge) batch.set(targetRef, item.data, { merge: true });
      else batch.set(targetRef, item.data);
    }
    await batch.commit();
  }

  for (let i = 0; i < copyOps.length; i += MAX_BATCH_OPS) {
    const chunk = copyOps.slice(i, i + MAX_BATCH_OPS);
    const batch = writeBatch(db);
    for (const item of chunk) {
      batch.delete(doc(db, "couples", oldSoloCoupleId, item.sub, item.id));
    }
    await batch.commit();
  }

  const cleanupBatch = writeBatch(db);
  cleanupBatch.delete(oldCoupleRef);
  cleanupBatch.update(doc(db, "users", uid), {
    pendingMergeFromCoupleId: null,
    updatedAt: serverTimestamp(),
  });
  await cleanupBatch.commit();

  return copyOps.length;
}

export async function resumePendingSoloMerge(
  uid: string
): Promise<{ resumed: boolean; migratedCount: number }> {
  const db = getFirebaseDb();
  if (!db) return { resumed: false, migratedCount: 0 };

  const userSnap = await getDoc(doc(db, "users", uid));
  if (!userSnap.exists()) return { resumed: false, migratedCount: 0 };

  const userData = userSnap.data() as {
    coupleId?: string | null;
    pendingMergeFromCoupleId?: string | null;
  };
  const pendingId = userData.pendingMergeFromCoupleId;
  const targetId = userData.coupleId;

  if (!pendingId || !targetId || pendingId === targetId) {
    return { resumed: false, migratedCount: 0 };
  }

  const migratedCount = await runSoloMergeMigration(db, uid, pendingId, targetId);
  return { resumed: true, migratedCount };
}

export async function joinFirebaseCoupleWithMerge(
  uid: string,
  rawCode: string
): Promise<{ coupleId: string }> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error("Kết nối lưu trữ trực tuyến chưa sẵn sàng.");
  }

  const code = normalizeInviteCode(rawCode);
  if (!code) {
    throw new Error("Mã mời phải gồm đúng 8 ký tự chữ hoặc số.");
  }

  try {
    const phaseA = await runTransaction(db, async (tx) => {
      const inviteRef = doc(db, "couple_invites", code);
      const inviteSnap = await tx.get(inviteRef);
      if (!inviteSnap.exists()) {
        throw new Error("INVITE_NOT_FOUND_OR_EXPIRED");
      }

      const inviteData = inviteSnap.data() as {
        coupleId: string;
        expiresAt?: string;
      };
      if (
        inviteData.expiresAt &&
        new Date(inviteData.expiresAt).getTime() <= Date.now()
      ) {
        throw new Error("INVITE_NOT_FOUND_OR_EXPIRED");
      }

      const targetCoupleRef = doc(db, "couples", inviteData.coupleId);
      const targetCoupleSnap = await tx.get(targetCoupleRef);
      if (!targetCoupleSnap.exists()) {
        throw new Error("INVITE_NOT_FOUND_OR_EXPIRED");
      }

      const targetCouple = targetCoupleSnap.data() as {
        status: CoupleStatus;
        memberIds?: string[];
        anniversaryDate?: string | null;
      };
      if (targetCouple.status !== "solo") {
        throw new Error("COUPLE_NOT_JOINABLE");
      }

      const targetMembers = targetCouple.memberIds ?? [];
      if (targetMembers.includes(uid)) {
        throw new Error("ALREADY_IN_THIS_COUPLE");
      }
      if (targetMembers.length !== 1) {
        throw new Error("COUPLE_FULL");
      }

      const userRef = doc(db, "users", uid);
      const userSnap = await tx.get(userRef);
      let oldSoloCoupleId: string | null = null;
      let oldSoloAnniversary: string | null = null;

      if (userSnap.exists()) {
        const currentCoupleId = (userSnap.data() as { coupleId?: string | null }).coupleId;
        if (currentCoupleId && currentCoupleId !== targetCoupleRef.id) {
          const currentCoupleSnap = await tx.get(doc(db, "couples", currentCoupleId));
          if (currentCoupleSnap.exists()) {
            const currentData = currentCoupleSnap.data() as {
              status: CoupleStatus;
              inviteCode?: string | null;
              anniversaryDate?: string | null;
            };
            if (currentData.status !== "solo") {
              throw new Error("USER_ALREADY_PAIRED");
            }
            oldSoloCoupleId = currentCoupleId;
            oldSoloAnniversary = currentData.anniversaryDate ?? null;
            if (currentData.inviteCode) {
              tx.delete(doc(db, "couple_invites", currentData.inviteCode));
            }
          }
        }
      }

      tx.update(targetCoupleRef, {
        status: "active",
        partnerId: uid,
        memberIds: [...targetMembers, uid],
        inviteCode: null,
        inviteExpiresAt: null,
        anniversaryDate:
          targetCouple.anniversaryDate ?? oldSoloAnniversary ?? null,
        updatedAt: serverTimestamp(),
      });

      tx.set(
        userRef,
        {
          uid,
          coupleId: targetCoupleRef.id,
          pendingMergeFromCoupleId: oldSoloCoupleId,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      tx.delete(inviteRef);
      return { targetCoupleId: targetCoupleRef.id, oldSoloCoupleId };
    });

    if (phaseA.oldSoloCoupleId) {
      await runSoloMergeMigration(
        db,
        uid,
        phaseA.oldSoloCoupleId,
        phaseA.targetCoupleId
      );
    }

    return { coupleId: phaseA.targetCoupleId };
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : "";
    const mapped = mapJoinCoupleError(rawMsg);
    throw new Error(mapped.message);
  }
}
