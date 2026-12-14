import { beforeEach, describe, expect, it, vi } from "vitest";

const firestoreState = {
  docs: new Map<string, Record<string, unknown>>(),
  queryCalls: [] as Array<{ path: string; filters: Array<{ field: string; op: string; value: unknown }> }>,
  unfilteredReads: [] as string[],
  batchCommits: [] as Array<Array<{ op: "set" | "delete"; path: string }>>,
  deletedPaths: [] as string[],
  updatedPaths: [] as Array<{ path: string; data: Record<string, unknown> }>,
};

const authState = {
  currentUser: null as null | {
    uid: string;
    email?: string;
    metadata: { lastSignInTime?: string };
  },
  deleted: false,
};

function makeSnap(id: string, pathStr: string, data: Record<string, unknown> | undefined) {
  return {
    id,
    ref: { id, path: pathStr },
    exists: () => data !== undefined,
    data: () => data,
  };
}

vi.mock("firebase/firestore", () => {
  return {
    getFirestore: vi.fn(() => ({ __mockDb: true })),
    initializeFirestore: vi.fn(() => ({ __mockDb: true })),
    persistentLocalCache: vi.fn((cfg: unknown) => ({ cfg })),
    persistentMultipleTabManager: vi.fn(() => ({})),
    serverTimestamp: vi.fn(() => "__SERVER_TS__"),
    arrayUnion: vi.fn((...args: unknown[]) => ({ __arrayUnion: args })),
    arrayRemove: vi.fn((...args: unknown[]) => ({ __arrayRemove: args })),
    deleteField: vi.fn(() => "__DELETE_FIELD__"),
    collection: vi.fn((_db: unknown, ...segments: string[]) => ({
      __type: "collection",
      path: segments.join("/"),
    })),
    doc: vi.fn((_db: unknown, ...segments: string[]) => ({
      __type: "doc",
      id: segments[segments.length - 1]!,
      path: segments.join("/"),
    })),
    where: vi.fn((field: string, op: string, value: unknown) => ({
      __type: "where",
      field,
      op,
      value,
    })),
    orderBy: vi.fn((field: string, dir: string) => ({ __type: "orderBy", field, dir })),
    query: vi.fn((col: { path: string }, ...constraints: Array<{ __type: string; field?: string; op?: string; value?: unknown }>) => ({
      __type: "query",
      path: col.path,
      filters: constraints
        .filter((c) => c.__type === "where")
        .map((c) => ({ field: c.field!, op: c.op!, value: c.value })),
    })),
    getDoc: vi.fn(async (ref: { id: string; path: string }) =>
      makeSnap(ref.id, ref.path, firestoreState.docs.get(ref.path))
    ),
    getDocs: vi.fn(async (target: { __type: string; path: string; filters?: Array<{ field: string; op: string; value: unknown }> }) => {
      const filters = target.filters ?? [];
      if (filters.length === 0) {
        firestoreState.unfilteredReads.push(target.path);
      } else {
        firestoreState.queryCalls.push({ path: target.path, filters });
      }
      const prefix = `${target.path}/`;
      const matched: ReturnType<typeof makeSnap>[] = [];
      for (const [docPath, data] of firestoreState.docs.entries()) {
        if (!docPath.startsWith(prefix)) continue;
        const rest = docPath.slice(prefix.length);
        if (rest.includes("/")) continue;
        const ok = filters.every((f) => f.op === "==" && data[f.field] === f.value);
        if (ok) {
          matched.push(makeSnap(rest, docPath, data));
        }
      }
      return { docs: matched };
    }),
    setDoc: vi.fn(async (ref: { path: string }, data: Record<string, unknown>, opts?: { merge?: boolean }) => {
      const prev = opts?.merge ? firestoreState.docs.get(ref.path) ?? {} : {};
      firestoreState.docs.set(ref.path, { ...prev, ...data });
    }),
    addDoc: vi.fn(async (col: { path: string }, data: Record<string, unknown>) => {
      const id = `doc-${firestoreState.docs.size + 1}`;
      const docPath = `${col.path}/${id}`;
      firestoreState.docs.set(docPath, data);
      return { id, path: docPath };
    }),
    updateDoc: vi.fn(async (ref: { path: string }, data: Record<string, unknown>) => {
      firestoreState.updatedPaths.push({ path: ref.path, data });
      const prev = firestoreState.docs.get(ref.path) ?? {};
      firestoreState.docs.set(ref.path, { ...prev, ...data });
    }),
    deleteDoc: vi.fn(async (ref: { path: string }) => {
      firestoreState.deletedPaths.push(ref.path);
      firestoreState.docs.delete(ref.path);
    }),
    onSnapshot: vi.fn(() => () => undefined),
    writeBatch: vi.fn(() => {
      const ops: Array<{ op: "set" | "update" | "delete"; path: string; data?: Record<string, unknown>; merge?: boolean }> = [];
      return {
        set: (ref: { path: string }, data: Record<string, unknown>, opts?: { merge?: boolean }) => {
          ops.push({ op: "set", path: ref.path, data, merge: opts?.merge });
        },
        update: (ref: { path: string }, data: Record<string, unknown>) => {
          ops.push({ op: "update", path: ref.path, data, merge: true });
        },
        delete: (ref: { path: string }) => {
          ops.push({ op: "delete", path: ref.path });
        },
        commit: async () => {
          firestoreState.batchCommits.push(ops.map(({ op, path }) => ({ op: op === "delete" ? "delete" : "set", path })));
          for (const item of ops) {
            if (item.op === "set" || item.op === "update") {
              const prev = item.merge ? firestoreState.docs.get(item.path) ?? {} : {};
              firestoreState.docs.set(item.path, { ...prev, ...item.data });
            } else {
              firestoreState.deletedPaths.push(item.path);
              firestoreState.docs.delete(item.path);
            }
          }
        },
      };
    }),
    runTransaction: vi.fn(async (_db: unknown, fn: (tx: unknown) => Promise<unknown>) => {
      const pending: Array<() => void> = [];
      const tx = {
        get: async (ref: { id: string; path: string }) =>
          makeSnap(ref.id, ref.path, firestoreState.docs.get(ref.path)),
        set: (ref: { path: string }, data: Record<string, unknown>, opts?: { merge?: boolean }) => {
          pending.push(() => {
            const prev = opts?.merge ? firestoreState.docs.get(ref.path) ?? {} : {};
            firestoreState.docs.set(ref.path, { ...prev, ...data });
          });
        },
        update: (ref: { path: string }, data: Record<string, unknown>) => {
          pending.push(() => {
            const prev = firestoreState.docs.get(ref.path) ?? {};
            firestoreState.docs.set(ref.path, { ...prev, ...data });
          });
        },
        delete: (ref: { path: string }) => {
          pending.push(() => {
            firestoreState.deletedPaths.push(ref.path);
            firestoreState.docs.delete(ref.path);
          });
        },
      };
      const result = await fn(tx);
      for (const apply of pending) apply();
      return result;
    }),
  };
});

vi.mock("firebase/auth", () => ({
  getAuth: vi.fn(() => authState),
  GoogleAuthProvider: vi.fn(),
  deleteUser: vi.fn(async () => {
    authState.deleted = true;
  }),
}));

vi.mock("@/lib/firebase/client", () => ({
  getFirebaseDb: () => ({ __mockDb: true }),
  getFirebaseAuth: () => authState,
  isFirebaseConfigured: () => true,
}));

import { loadVisiblePartnerNotes } from "@/lib/firebase/handbook";
import { loadVisibleMemories } from "@/lib/firebase/memories";
import {
  joinFirebaseCoupleWithMerge,
  refreshFirebaseInviteCode,
  resumePendingSoloMerge,
} from "@/lib/firebase/pairing";
import {
  deleteMyAccountAndData,
  leaveArchivedCouple,
} from "@/lib/firebase/safety";
import { GET as weatherGet } from "@/app/api/weather/route";
import { GET as icsGet } from "@/app/api/dates/ics/route";
import { createRateLimitResponse } from "@/lib/rate-limit";

describe("Task 2: Hardened Firebase Adapters & Standardized API Routes", () => {
  beforeEach(() => {
    firestoreState.docs.clear();
    firestoreState.queryCalls = [];
    firestoreState.unfilteredReads = [];
    firestoreState.batchCommits = [];
    firestoreState.deletedPaths = [];
    firestoreState.updatedPaths = [];
    authState.currentUser = null;
    authState.deleted = false;
  });

  it("queries partner_notes and memories with two filtered where() clauses instead of unfiltered reads", async () => {
    firestoreState.docs.set("couples/c1/partner_notes/n1", {
      authorId: "u2",
      isSecret: false,
      title: "Công khai",
      content: "OK",
      category: "other",
      createdAtMs: 10,
    });
    firestoreState.docs.set("couples/c1/partner_notes/n2", {
      authorId: "u2",
      isSecret: true,
      title: "Bí mật của u2",
      content: "Ẩn",
      category: "other",
      createdAtMs: 20,
    });
    firestoreState.docs.set("couples/c1/partner_notes/n3", {
      authorId: "u1",
      isSecret: true,
      title: "Bí mật của u1",
      content: "Riêng",
      category: "other",
      createdAtMs: 30,
    });

    const notes = await loadVisiblePartnerNotes("c1", "u1");
    expect(notes.map((n) => n.id)).toEqual(["n3", "n1"]);
    expect(firestoreState.unfilteredReads).not.toContain("couples/c1/partner_notes");
    expect(firestoreState.queryCalls.filter((q) => q.path === "couples/c1/partner_notes")).toHaveLength(2);

    firestoreState.docs.set("couples/c1/memories/m1", {
      authorId: "u2",
      isPrivate: true,
      title: "Riêng u2",
      image: "data:image/webp;base64,AAA",
      createdAtMs: 10,
    });
    firestoreState.docs.set("couples/c1/memories/m2", {
      authorId: "u2",
      isPrivate: false,
      title: "Legacy single image",
      image: "data:image/webp;base64,BBB",
      createdAtMs: 25,
    });
    firestoreState.docs.set("couples/c1/memories/m3", {
      authorId: "u1",
      isPrivate: true,
      title: "Riêng u1",
      images: ["data:image/webp;base64,CCC"],
      createdAtMs: 35,
    });

    const memories = await loadVisibleMemories("c1", "u1");
    expect(memories.map((m) => m.id)).toEqual(["m3", "m2"]);
    expect(memories[1]!.images).toEqual(["data:image/webp;base64,BBB"]);
    expect(firestoreState.unfilteredReads).not.toContain("couples/c1/memories");
    expect(firestoreState.queryCalls.filter((q) => q.path === "couples/c1/memories")).toHaveLength(2);
  });

  it("performs 2-phase solo->active merge with chunked batches (>200 ops) and idempotent resume", async () => {
    firestoreState.docs.set("couples/target", {
      status: "solo",
      ownerId: "u1",
      memberIds: ["u1"],
      inviteCode: "K7M4P9XQ",
      anniversaryDate: "2025-05-01",
    });
    firestoreState.docs.set("couple_invites/K7M4P9XQ", {
      coupleId: "target",
      ownerId: "u1",
      expiresAt: "2099-01-01T00:00:00.000Z",
    });
    firestoreState.docs.set("users/u2", {
      uid: "u2",
      displayName: "Minh",
      coupleId: "oldSolo",
    });
    firestoreState.docs.set("couples/oldSolo", {
      status: "solo",
      ownerId: "u2",
      memberIds: ["u2"],
      inviteCode: "OLD12345",
      anniversaryDate: "2024-01-01",
    });
    firestoreState.docs.set("couple_invites/OLD12345", {
      coupleId: "oldSolo",
      ownerId: "u2",
    });

    for (let i = 0; i < 210; i += 1) {
      firestoreState.docs.set(`couples/oldSolo/memories/m-${i}`, {
        authorId: "u2",
        isPrivate: i % 2 === 0,
        title: `Mem ${i}`,
        images: ["data:image/webp;base64,AAA"],
        createdAtMs: i,
      });
    }

    await joinFirebaseCoupleWithMerge("u2", "K7M4P9XQ");

    expect(firestoreState.batchCommits.length).toBeGreaterThanOrEqual(2);
    for (const commit of firestoreState.batchCommits) {
      expect(commit.length).toBeLessThanOrEqual(200);
    }
    expect(firestoreState.docs.get("couples/target")?.memberIds).toEqual(["u1", "u2"]);
    expect(firestoreState.docs.get("couples/oldSolo")).toBeUndefined();
    expect(firestoreState.docs.get("couple_invites/OLD12345")).toBeUndefined();
    expect(firestoreState.docs.get("couples/target/memories/m-0")?.isPrivate).toBe(true);
    expect(firestoreState.docs.get("users/u2")?.pendingMergeFromCoupleId).toBeNull();

    // Simulate interrupted resume when oldSolo already deleted
    firestoreState.docs.set("users/u2", {
      uid: "u2",
      coupleId: "target",
      pendingMergeFromCoupleId: "oldSolo",
    });
    const resumed = await resumePendingSoloMerge("u2");
    expect(resumed.resumed).toBe(true);
    expect(firestoreState.docs.get("users/u2")?.pendingMergeFromCoupleId).toBeNull();
  });

  it("blocks stale deleteMyAccountAndData before Firestore writes and lets surviving non-owner partner revert to solo and re-pair", async () => {
    firestoreState.docs.set("users/u1", { uid: "u1", coupleId: "c1", displayName: "An" });
    firestoreState.docs.set("users/u2", { uid: "u2", coupleId: "c1", displayName: "Bình" });
    firestoreState.docs.set("couples/c1", {
      status: "active",
      ownerId: "u1",
      partnerId: "u2",
      memberIds: ["u1", "u2"],
    });
    firestoreState.docs.set("couples/c1/handbooks/u1", { name: "An" });
    firestoreState.docs.set("couples/c1/memories/m1", { authorId: "u1", title: "Của An" });
    firestoreState.docs.set("couples/c1/memories/m2", { authorId: "u2", title: "Của Bình" });

    // Stale login > 4.5 minutes ago -> must throw BEFORE deleting anything
    authState.currentUser = {
      uid: "u1",
      metadata: { lastSignInTime: new Date(Date.now() - 360_000).toISOString() },
    };
    await expect(deleteMyAccountAndData("u1")).rejects.toThrow(/5 phút/);
    expect(firestoreState.deletedPaths).toEqual([]);
    expect(firestoreState.docs.get("couples/c1/handbooks/u1")).toBeDefined();

    // Fresh login -> ownerId u1 deletes account; u2 reverts to solo, keeping u2's memory
    authState.currentUser = {
      uid: "u1",
      metadata: { lastSignInTime: new Date().toISOString() },
    };
    await deleteMyAccountAndData("u1");
    expect(authState.deleted).toBe(true);
    expect(firestoreState.docs.get("couples/c1/memories/m2")).toBeDefined();
    expect(firestoreState.docs.get("couples/c1")?.status).toBe("solo");
    expect(firestoreState.docs.get("couples/c1")?.partnerId).toBeNull();
    expect(firestoreState.docs.get("couples/c1")?.memberIds).toEqual(["u2"]);
    expect(firestoreState.docs.get("couples/c1")?.ownerId).toBe("u1");

    // Surviving non-owner u2 refreshes invite and pairs with u3 without re-adding u1
    const refreshed = await refreshFirebaseInviteCode("u2");
    expect(refreshed.inviteCode).toHaveLength(8);
    firestoreState.docs.set("users/u3", { uid: "u3", displayName: "Chi" });
    await joinFirebaseCoupleWithMerge("u3", refreshed.inviteCode);
    expect(firestoreState.docs.get("couples/c1")?.memberIds).toEqual(["u2", "u3"]);
    expect(firestoreState.docs.get("couples/c1")?.status).toBe("active");

    // leaveArchivedCouple deletes space when last member leaves
    firestoreState.docs.set("couples/c2", {
      status: "archived",
      ownerId: "u2",
      memberIds: ["u2"],
    });
    firestoreState.docs.set("couples/c2/expenses/e1", { title: "Test" });
    firestoreState.docs.set("users/u2", { uid: "u2", coupleId: "c2" });
    await leaveArchivedCouple("c2", "u2");
    expect(firestoreState.docs.get("couples/c2")).toBeUndefined();
    expect(firestoreState.docs.get("couples/c2/expenses/e1")).toBeUndefined();
    expect(firestoreState.docs.get("users/u2")?.coupleId).toBeNull();
  });

  it("returns standardized error envelopes and headers from API routes without Open-Meteo leakage", async () => {
    const badWeatherRes = await weatherGet(new Request("http://localhost/api/weather?city=&date=bad"));
    expect(badWeatherRes.status).toBe(400);
    expect(badWeatherRes.headers.get("X-RateLimit-Limit")).toBeTruthy();
    const badWeatherJson = (await badWeatherRes.json()) as {
      error: { code: string; message: string };
    };
    expect(badWeatherJson.error.code).toBe("VALIDATION_ERROR");
    expect(badWeatherJson.error.message).not.toMatch(/Open-Meteo/i);

    const badIcsRes = await icsGet(new Request("http://localhost/api/dates/ics?title=&date=bad"));
    expect(badIcsRes.status).toBe(400);
    const badIcsJson = (await badIcsRes.json()) as {
      error: { code: string; message: string };
    };
    expect(badIcsJson.error.code).toBe("VALIDATION_ERROR");

    const okIcsRes = await icsGet(
      new Request("http://localhost/api/dates/ics?title=Hen%20ho&date=2026-12-20&time=19:00")
    );
    expect(okIcsRes.status).toBe(200);
    expect(okIcsRes.headers.get("Content-Type")).toContain("text/calendar");
    expect(okIcsRes.headers.get("Cache-Control")).toBe("no-store");

    const rlRes = createRateLimitResponse({
      allowed: false,
      retryAfterSec: 12,
      limit: 10,
      remaining: 0,
      resetSec: 12,
    });
    expect(rlRes.status).toBe(429);
    expect(rlRes.headers.get("Retry-After")).toBe("12");
    const rlJson = (await rlRes.json()) as { error: { code: string; message: string } };
    expect(rlJson.error.code).toBe("RATE_LIMITED");
  });
});
