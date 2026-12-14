"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { doc, onSnapshot } from "firebase/firestore";
import {
  DEFAULT_SPACE_BACKGROUND,
  DEFAULT_THEME_ID,
  isValidThemeId,
  type SpaceBackgroundConfig,
  type ThemeId,
} from "@/lib/domain/theme";
import { isCoupleReadOnly, type CoupleStatus } from "@/lib/domain/safety";
import {
  loadPreviewBackground,
  savePreviewBackground,
} from "@/lib/preview/store";
import {
  getFirebaseAuth,
  getFirebaseDb,
  isFirebaseConfigured,
} from "@/lib/firebase/client";
import {
  getUserSpace,
  resumePendingSoloMerge,
  type UserSpace,
} from "@/lib/firebase/pairing";
import { finalizeUnpairIfDue } from "@/lib/firebase/safety";
import {
  saveCoupleBackgroundConfig,
  subscribeCoupleBackgroundConfig,
} from "@/lib/firebase/space-sync";

const THEME_STORAGE_KEY = "smallthing_v2_theme";

export type SpaceMode = "loading" | "preview" | "cloud";

export interface SpaceContextValue {
  mode: SpaceMode;
  authUser: User | null;
  space: UserSpace | null;
  coupleStatus: CoupleStatus;
  viewerProfile: {
    uid: string;
    displayName: string;
    isPreview: boolean;
  };
  partnerName: string;
  themeId: ThemeId;
  setThemeId: (id: ThemeId) => void;
  backgroundConfig: SpaceBackgroundConfig;
  updateBackgroundConfig: (config: SpaceBackgroundConfig) => Promise<void>;
  pendingMergeError: string | null;
  retryPendingMerge: () => Promise<void>;
  spaceError: string | null;
  refreshSpace: () => Promise<void>;
  signOutUser: () => Promise<void>;
}

const SpaceContext = createContext<SpaceContextValue | null>(null);

function readSavedTheme(): ThemeId {
  if (typeof window === "undefined") return DEFAULT_THEME_ID;
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isValidThemeId(raw) ? raw : DEFAULT_THEME_ID;
  } catch {
    return DEFAULT_THEME_ID;
  }
}

export function SpaceProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<SpaceMode>("loading");
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [space, setSpace] = useState<UserSpace | null>(null);
  const [partnerName, setPartnerName] = useState("Người ấy");
  const [themeId, setThemeIdState] = useState<ThemeId>(DEFAULT_THEME_ID);
  const [backgroundConfig, setBackgroundConfig] =
    useState<SpaceBackgroundConfig>(DEFAULT_SPACE_BACKGROUND);
  const [pendingMergeError, setPendingMergeError] = useState<string | null>(
    null
  );
  const [spaceError, setSpaceError] = useState<string | null>(null);

  const cloudUnsubsRef = useRef<Array<() => void>>([]);

  const clearCloudListeners = useCallback(() => {
    for (const unsub of cloudUnsubsRef.current) {
      unsub();
    }
    cloudUnsubsRef.current = [];
  }, []);

  const setThemeId = useCallback((id: ThemeId) => {
    setThemeIdState(id);
    if (typeof document !== "undefined") {
      document.documentElement.dataset.theme = id;
    }
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, id);
      } catch {
        // Storage unavailable
      }
    }
  }, []);

  useEffect(() => {
    const saved = readSavedTheme();
    setThemeIdState(saved);
    if (typeof document !== "undefined") {
      document.documentElement.dataset.theme = saved;
    }
  }, []);

  const syncCloudSession = useCallback(
    async (user: User) => {
      clearCloudListeners();
      setSpaceError(null);
      setPendingMergeError(null);

      try {
        await resumePendingSoloMerge(user.uid);
      } catch (err) {
        setPendingMergeError(
          err instanceof Error
            ? err.message
            : "Chưa gộp xong dữ liệu cũ. Vui lòng thử lại."
        );
      }

      try {
        const loaded = await getUserSpace(user.uid);
        const resolved = loaded ? await finalizeUnpairIfDue(loaded) : null;
        setAuthUser(user);
        setSpace(resolved);
        setMode("cloud");

        if (!resolved) {
          setPartnerName("Người ấy");
          return;
        }

        const db = getFirebaseDb();
        if (db) {
          const unsubCouple = onSnapshot(
            doc(db, "couples", resolved.coupleId),
            (snap) => {
              if (!snap.exists()) return;
              const data = snap.data() as Partial<{
                status: CoupleStatus;
                memberIds: string[];
                anniversaryDate: string | null;
                inviteCode: string | null;
                inviteExpiresAt: string | null;
                unpairRequestedBy: string | null;
                unpairEffectiveAt: string | null;
                unpairEffectiveAtMs: number | null;
                archiveExpiresAt: string | null;
                archiveExpiresAtMs: number | null;
              }>;
              setSpace((prev) =>
                prev
                  ? {
                      ...prev,
                      coupleStatus: data.status ?? prev.coupleStatus,
                      memberIds: data.memberIds ?? prev.memberIds,
                      anniversaryDate:
                        data.anniversaryDate !== undefined
                          ? data.anniversaryDate
                          : prev.anniversaryDate,
                      inviteCode:
                        data.inviteCode !== undefined
                          ? data.inviteCode
                          : prev.inviteCode,
                      inviteExpiresAt:
                        data.inviteExpiresAt !== undefined
                          ? data.inviteExpiresAt
                          : prev.inviteExpiresAt,
                      unpairRequestedBy:
                        data.unpairRequestedBy !== undefined
                          ? data.unpairRequestedBy
                          : prev.unpairRequestedBy,
                      unpairEffectiveAt:
                        data.unpairEffectiveAt !== undefined
                          ? data.unpairEffectiveAt
                          : prev.unpairEffectiveAt,
                      unpairEffectiveAtMs:
                        data.unpairEffectiveAtMs !== undefined
                          ? data.unpairEffectiveAtMs
                          : prev.unpairEffectiveAtMs,
                      archiveExpiresAt:
                        data.archiveExpiresAt !== undefined
                          ? data.archiveExpiresAt
                          : prev.archiveExpiresAt,
                      archiveExpiresAtMs:
                        data.archiveExpiresAtMs !== undefined
                          ? data.archiveExpiresAtMs
                          : prev.archiveExpiresAtMs,
                    }
                  : prev
              );
            },
            (err) => {
              setSpaceError(
                err instanceof Error
                  ? err.message
                  : "Mất kết nối đồng bộ không gian. Vui lòng thử lại."
              );
            }
          );
          cloudUnsubsRef.current.push(unsubCouple);

          const unsubBg = subscribeCoupleBackgroundConfig(
            resolved.coupleId,
            (cfg) => {
              setBackgroundConfig(cfg);
            },
            (err) => {
              setSpaceError(err.message);
            }
          );
          cloudUnsubsRef.current.push(unsubBg);
        }
      } catch (err) {
        setAuthUser(user);
        setMode("cloud");
        setSpaceError(
          err instanceof Error
            ? err.message
            : "Không tải được thông tin không gian. Vui lòng thử lại."
        );
      }
    },
    [clearCloudListeners]
  );

  useEffect(() => {
    const auth = getFirebaseAuth();
    if (!isFirebaseConfigured() || !auth) {
      setAuthUser(null);
      setSpace(null);
      setPartnerName("Minh Anh");
      setBackgroundConfig(loadPreviewBackground());
      setMode("preview");
      return () => {
        clearCloudListeners();
      };
    }

    const unsubAuth = onAuthStateChanged(auth, (user) => {
      if (!user) {
        clearCloudListeners();
        setAuthUser(null);
        setSpace(null);
        setPartnerName("Minh Anh");
        setBackgroundConfig(loadPreviewBackground());
        setPendingMergeError(null);
        setSpaceError(null);
        setMode("preview");
        return;
      }
      void syncCloudSession(user);
    });

    return () => {
      unsubAuth();
      clearCloudListeners();
    };
  }, [clearCloudListeners, syncCloudSession]);

  const refreshSpace = useCallback(async () => {
    const auth = getFirebaseAuth();
    const current = auth?.currentUser;
    if (!current || !isFirebaseConfigured()) {
      setMode("preview");
      return;
    }
    await syncCloudSession(current);
  }, [syncCloudSession]);

  const retryPendingMerge = useCallback(async () => {
    const auth = getFirebaseAuth();
    const current = auth?.currentUser;
    if (!current) return;
    await syncCloudSession(current);
  }, [syncCloudSession]);

  const updateBackgroundConfig = useCallback(
    async (config: SpaceBackgroundConfig) => {
      if (
        mode === "cloud" &&
        space &&
        isCoupleReadOnly(space.coupleStatus, space.unpairEffectiveAtMs)
      ) {
        throw new Error("Không gian đang ở chế độ lưu trữ chỉ đọc.");
      }
      setBackgroundConfig(config);
      if (mode === "cloud" && space) {
        await saveCoupleBackgroundConfig(space.coupleId, config);
      } else {
        savePreviewBackground(config);
      }
    },
    [mode, space]
  );

  const signOutUser = useCallback(async () => {
    clearCloudListeners();
    const auth = getFirebaseAuth();
    if (auth && isFirebaseConfigured()) {
      await signOut(auth);
    }
    setAuthUser(null);
    setSpace(null);
    setMode("preview");
  }, [clearCloudListeners]);

  const value = useMemo<SpaceContextValue>(
    () => ({
      mode,
      authUser,
      space,
      coupleStatus: space?.coupleStatus ?? "active",
      viewerProfile:
        mode === "cloud" && authUser
          ? {
              uid: authUser.uid,
              displayName:
                space?.displayName || authUser.displayName || "Bạn",
              isPreview: false,
            }
          : {
              uid: "preview-me",
              displayName: "Bạn",
              isPreview: true,
            },
      partnerName: mode === "cloud" ? "Người ấy" : partnerName,
      themeId,
      setThemeId,
      backgroundConfig,
      updateBackgroundConfig,
      pendingMergeError,
      retryPendingMerge,
      spaceError,
      refreshSpace,
      signOutUser,
    }),
    [
      authUser,
      backgroundConfig,
      mode,
      partnerName,
      pendingMergeError,
      refreshSpace,
      retryPendingMerge,
      setThemeId,
      signOutUser,
      space,
      spaceError,
      themeId,
      updateBackgroundConfig,
    ]
  );

  return <SpaceContext.Provider value={value}>{children}</SpaceContext.Provider>;
}

export function useSpace(): SpaceContextValue {
  const ctx = useContext(SpaceContext);
  if (!ctx) {
    throw new Error("useSpace must be used within SpaceProvider");
  }
  return ctx;
}
