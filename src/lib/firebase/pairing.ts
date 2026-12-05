import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  runTransaction,
  serverTimestamp,
  where,
} from "firebase/firestore";
import {
  generateInviteCode,
  getInviteExpiryIso,
  mapJoinCoupleError,
  normalizeInviteCode,
} from "@/lib/couples/invite";
import { getFirebaseDb } from "@/lib/firebase/client";

export interface UserSpace {
  uid: string;
  displayName: string;
  nickname: string;
  coupleId: string;
  coupleStatus: "solo" | "active" | "unpair_pending" | "archived";
  inviteCode: string | null;
  inviteExpiresAt: string | null;
  anniversaryDate: string | null;
  unpairRequestedBy: string | null;
  unpairEffectiveAt: string | null;
  archiveExpiresAt: string | null;
}

export async function getUserSpace(uid: string): Promise<UserSpace | null> {
  const db = getFirebaseDb();
  if (!db) return null;

  const userSnap = await getDoc(doc(db, "users", uid));
  if (!userSnap.exists()) return null;

  const userData = userSnap.data() as {
    displayName?: string;
    nickname?: string;
    coupleId?: string;
  };
  if (!userData.coupleId) return null;

  const coupleSnap = await getDoc(doc(db, "couples", userData.coupleId));
  if (!coupleSnap.exists()) return null;

  const coupleData = coupleSnap.data() as {
    status?: UserSpace["coupleStatus"];
    inviteCode?: string | null;
    inviteExpiresAt?: string | null;
    anniversaryDate?: string | null;
    unpairRequestedBy?: string | null;
    unpairEffectiveAt?: string | null;
    archiveExpiresAt?: string | null;
  };

  return {
    uid,
    displayName: userData.displayName ?? "",
    nickname: userData.nickname ?? "",
    coupleId: userData.coupleId,
    coupleStatus: coupleData.status ?? "solo",
    inviteCode: coupleData.inviteCode ?? null,
    inviteExpiresAt: coupleData.inviteExpiresAt ?? null,
    anniversaryDate: coupleData.anniversaryDate ?? null,
    unpairRequestedBy: coupleData.unpairRequestedBy ?? null,
    unpairEffectiveAt: coupleData.unpairEffectiveAt ?? null,
    archiveExpiresAt: coupleData.archiveExpiresAt ?? null,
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
    throw new Error("Firebase chưa được cấu hình.");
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
      ownerId: input.uid,
      partnerId: null,
      memberIds: [input.uid],
      inviteCode,
      inviteExpiresAt,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    tx.set(userRef, {
      uid: input.uid,
      email: input.email,
      displayName: input.displayName.trim(),
      nickname: input.nickname.trim(),
      coupleId: coupleRef.id,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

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
    throw new Error("Firebase chưa được cấu hình.");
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

export async function joinFirebaseCoupleWithMerge(
  uid: string,
  rawCode: string
): Promise<{ coupleId: string }> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error("Firebase chưa được cấu hình.");
  }

  const code = normalizeInviteCode(rawCode);
  if (!code) {
    throw new Error("Mã mời phải gồm đúng 6 ký tự chữ hoặc số.");
  }

  // Pre-load joining user's solo data (Firestore tx cannot run collection queries)
  const myExistingSpace = await getUserSpace(uid);
    let oldHandbookData: Record<string, unknown> | null = null;
    let oldMoodData: Record<string, unknown> | null = null;
    const soloSubDocs: {
      sub: string;
      id: string;
      data: Record<string, unknown>;
    }[] = [];

    if (myExistingSpace && myExistingSpace.coupleStatus === "solo") {
      const oldHbSnap = await getDoc(
        doc(db, "couples", myExistingSpace.coupleId, "handbooks", uid)
      );
      if (oldHbSnap.exists()) {
        oldHandbookData = oldHbSnap.data() as Record<string, unknown>;
      }
      const oldMoodSnap = await getDoc(
        doc(db, "couples", myExistingSpace.coupleId, "daily_moods", uid)
      );
      if (oldMoodSnap.exists()) {
        oldMoodData = oldMoodSnap.data() as Record<string, unknown>;
      }
      const subConfigs = [
        { sub: "partner_notes", ownerField: "authorId" },
        { sub: "memories", ownerField: "authorId" },
        { sub: "visited_places", ownerField: "createdBy" },
        { sub: "messages", ownerField: "senderId" },
        { sub: "date_plans", ownerField: "createdBy" },
        { sub: "bucket_list", ownerField: "createdBy" },
        { sub: "milestones", ownerField: "createdBy" },
        { sub: "expenses", ownerField: "createdBy" },
      ] as const;

    for (const cfg of subConfigs) {
      const snap = await getDocs(
        query(
          collection(db, "couples", myExistingSpace.coupleId, cfg.sub),
          where(cfg.ownerField, "==", uid)
        )
      );
      for (const d of snap.docs) {
        soloSubDocs.push({
          sub: cfg.sub,
          id: d.id,
          data: d.data() as Record<string, unknown>,
        });
      }
    }
  }

  try {
    const targetCoupleId = await runTransaction(db, async (tx) => {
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
        status: string;
        memberIds?: string[];
        anniversaryDate?: string | null;
      };

      if (targetCouple.status !== "solo") {
        throw new Error("COUPLE_NOT_JOINABLE");
      }

      const members = targetCouple.memberIds ?? [];
      if (members.includes(uid)) {
        throw new Error("ALREADY_IN_THIS_COUPLE");
      }
      if (members.length >= 2) {
        throw new Error("COUPLE_FULL");
      }

      const userRef = doc(db, "users", uid);
      const userSnap = await tx.get(userRef);
      let currentAnniversary: string | null = null;

      if (userSnap.exists()) {
        const currentCoupleId = (userSnap.data() as { coupleId?: string })
          .coupleId;
        if (currentCoupleId && currentCoupleId !== targetCoupleRef.id) {
          const currentCoupleRef = doc(db, "couples", currentCoupleId);
          const currentCoupleSnap = await tx.get(currentCoupleRef);
          if (currentCoupleSnap.exists()) {
            const currentData = currentCoupleSnap.data() as {
              status: string;
              inviteCode?: string | null;
              anniversaryDate?: string | null;
            };
            if (currentData.status !== "solo") {
              throw new Error("USER_ALREADY_PAIRED");
            }
            currentAnniversary = currentData.anniversaryDate ?? null;
            if (currentData.inviteCode) {
              tx.delete(doc(db, "couple_invites", currentData.inviteCode));
            }
            if (oldHandbookData) {
              tx.set(
                doc(db, "couples", targetCoupleRef.id, "handbooks", uid),
                oldHandbookData,
                { merge: true }
              );
              tx.delete(doc(db, "couples", currentCoupleId, "handbooks", uid));
            }
            if (oldMoodData) {
              tx.set(
                doc(db, "couples", targetCoupleRef.id, "daily_moods", uid),
                oldMoodData,
                { merge: true }
              );
              tx.delete(
                doc(db, "couples", currentCoupleId, "daily_moods", uid)
              );
            }
            for (const item of soloSubDocs) {
              tx.set(
                doc(db, "couples", targetCoupleRef.id, item.sub, item.id),
                item.data
              );
              tx.delete(
                doc(db, "couples", currentCoupleId, item.sub, item.id)
              );
            }
            tx.delete(currentCoupleRef);
          }
        }
      }

      tx.update(targetCoupleRef, {
        status: "active",
        partnerId: uid,
        memberIds: [...members, uid],
        inviteCode: null,
        inviteExpiresAt: null,
        anniversaryDate:
          targetCouple.anniversaryDate ?? currentAnniversary ?? null,
        updatedAt: serverTimestamp(),
      });

      tx.set(
        userRef,
        {
          uid,
          coupleId: targetCoupleRef.id,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      tx.delete(inviteRef);
      return targetCoupleRef.id;
    });

    return { coupleId: targetCoupleId };
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : "";
    const mapped = mapJoinCoupleError(rawMsg);
    throw new Error(mapped.message);
  }
}
