"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { Archive, RotateCcw, ShieldAlert } from "lucide-react";
import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase/client";
import { getUserSpace, type UserSpace } from "@/lib/firebase/pairing";
import {
  cancelCoupleUnpair,
  clearPreviewSafetyState,
  finalizeUnpairIfDue,
  getRemainingDays,
  loadPreviewSafetyState,
  SAFETY_UPDATED_EVENT,
  savePreviewSafetyState,
} from "@/lib/firebase/safety";

interface BannerState {
  mode: "cloud" | "preview";
  coupleId: string | null;
  status: "solo" | "active" | "unpair_pending" | "archived";
  daysLeft: number;
}

const HIDDEN_STATE: BannerState = {
  mode: "preview",
  coupleId: null,
  status: "active",
  daysLeft: 0,
};

export function UnpairStatusBanner() {
  const [banner, setBanner] = useState<BannerState>(HIDDEN_STATE);
  const [canceling, setCanceling] = useState(false);

  useEffect(() => {
    const syncPreview = () => {
      const preview = loadPreviewSafetyState();
      if (preview.status === "unpair_pending") {
        const remaining = getRemainingDays(preview.unpairEffectiveAt);
        if (remaining <= 0) {
          savePreviewSafetyState({
            status: "archived",
            unpairEffectiveAt: preview.unpairEffectiveAt,
            archiveExpiresAt: preview.archiveExpiresAt,
          });
          return;
        }
        setBanner({
          mode: "preview",
          coupleId: null,
          status: "unpair_pending",
          daysLeft: remaining,
        });
        return;
      }

      if (preview.status === "archived") {
        setBanner({
          mode: "preview",
          coupleId: null,
          status: "archived",
          daysLeft: getRemainingDays(preview.archiveExpiresAt),
        });
        return;
      }

      setBanner(HIDDEN_STATE);
    };

    const syncSpace = (space: UserSpace | null) => {
      if (!space) {
        syncPreview();
        return;
      }
      if (space.coupleStatus === "unpair_pending") {
        setBanner({
          mode: "cloud",
          coupleId: space.coupleId,
          status: "unpair_pending",
          daysLeft: getRemainingDays(space.unpairEffectiveAt),
        });
        return;
      }
      if (space.coupleStatus === "archived") {
        setBanner({
          mode: "cloud",
          coupleId: space.coupleId,
          status: "archived",
          daysLeft: getRemainingDays(space.archiveExpiresAt),
        });
        return;
      }
      setBanner({
        mode: "cloud",
        coupleId: space.coupleId,
        status: space.coupleStatus,
        daysLeft: 0,
      });
    };

    syncPreview();

    const handleSafetyChanged = () => {
      const auth = getFirebaseAuth();
      const user = auth?.currentUser;
      if (user && isFirebaseConfigured()) {
        void getUserSpace(user.uid)
          .then((space) => (space ? finalizeUnpairIfDue(space) : null))
          .then(syncSpace)
          .catch(() => undefined);
      } else {
        syncPreview();
      }
    };

    window.addEventListener(SAFETY_UPDATED_EVENT, handleSafetyChanged);

    const auth = getFirebaseAuth();
    let unsubAuth: (() => void) | undefined;
    if (isFirebaseConfigured() && auth) {
      unsubAuth = onAuthStateChanged(auth, async (user) => {
        if (!user) {
          syncPreview();
          return;
        }
        try {
          const space = await getUserSpace(user.uid);
          const resolved = space ? await finalizeUnpairIfDue(space) : null;
          syncSpace(resolved);
        } catch {
          // Keep current banner state on transient read error
        }
      });
    }

    return () => {
      window.removeEventListener(SAFETY_UPDATED_EVENT, handleSafetyChanged);
      if (unsubAuth) unsubAuth();
    };
  }, []);

  if (banner.status !== "unpair_pending" && banner.status !== "archived") {
    return null;
  }

  const handleCancelUnpair = async () => {
    setCanceling(true);
    try {
      if (banner.mode === "cloud" && banner.coupleId) {
        await cancelCoupleUnpair(banner.coupleId);
      } else {
        clearPreviewSafetyState();
      }
      setBanner(HIDDEN_STATE);
      window.dispatchEvent(new Event(SAFETY_UPDATED_EVENT));
    } finally {
      setCanceling(false);
    }
  };

  if (banner.status === "unpair_pending") {
    return (
      <div
        role="status"
        className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-ochre/30 bg-ochre-soft px-3.5 py-2.5 text-xs text-ochre"
      >
        <div className="flex min-w-0 items-center gap-2">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          <p className="font-medium leading-snug">
            Đang trong 7 ngày suy nghĩ lại · Còn {banner.daysLeft} ngày
          </p>
        </div>
        <button
          type="button"
          disabled={canceling}
          onClick={() => void handleCancelUnpair()}
          className="inline-flex shrink-0 items-center gap-1 rounded-full bg-paper-surface px-3 py-1 font-semibold text-ink-primary transition-colors hover:text-accent disabled:opacity-60"
        >
          <RotateCcw className="h-3 w-3" />
          <span>{canceling ? "Đang hủy..." : "Hủy tách"}</span>
        </button>
      </div>
    );
  }

  return (
    <div
      role="status"
      className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-paper-border-strong bg-paper-soft px-3.5 py-2.5 text-xs text-ink-secondary"
    >
      <div className="flex min-w-0 items-center gap-2">
        <Archive className="h-4 w-4 shrink-0 text-ink-primary" />
        <p className="font-medium leading-snug">
          Chế độ lưu trữ chỉ đọc · Còn {banner.daysLeft} ngày
        </p>
      </div>
      <Link
        href="/settings"
        className="shrink-0 font-semibold text-accent hover:underline"
      >
        Sao lưu dữ liệu
      </Link>
    </div>
  );
}
