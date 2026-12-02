"use client";

import { useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { Heart } from "lucide-react";
import {
  CHAT_UPDATED_EVENT,
  countMyMissYouToday,
  loadMessages,
  sendMissYouPulse,
} from "@/lib/chat/preview-store";
import {
  countMissYouToday,
  sendCoupleMessage,
  subscribeCoupleMessages,
} from "@/lib/firebase/chat";
import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase/client";
import { getUserSpace } from "@/lib/firebase/pairing";

interface FloatingHeart {
  id: number;
  offsetX: number;
}

export function MissYouButton() {
  const [authUid, setAuthUid] = useState<string | null>(null);
  const [authName, setAuthName] = useState("Bạn");
  const [coupleId, setCoupleId] = useState<string | null>(null);
  const [sentCount, setSentCount] = useState(0);
  const [justSent, setJustSent] = useState(false);
  const [hearts, setHearts] = useState<FloatingHeart[]>([]);

  const isLiveCloud = Boolean(authUid && coupleId);

  useEffect(() => {
    if (isLiveCloud) return;
    const sync = () => setSentCount(countMyMissYouToday(loadMessages()));
    sync();
    window.addEventListener(CHAT_UPDATED_EVENT, sync);
    return () => window.removeEventListener(CHAT_UPDATED_EVENT, sync);
  }, [isLiveCloud]);

  useEffect(() => {
    const auth = getFirebaseAuth();
    if (!isFirebaseConfigured() || !auth) return;

    let unsubMessages: (() => void) | null = null;
    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      if (unsubMessages) {
        unsubMessages();
        unsubMessages = null;
      }

      if (!user) {
        setAuthUid(null);
        setCoupleId(null);
        return;
      }

      const space = await getUserSpace(user.uid);
      if (!space) return;

      setAuthUid(user.uid);
      setAuthName(space.displayName || "Bạn");
      setCoupleId(space.coupleId);

      unsubMessages = subscribeCoupleMessages(space.coupleId, (msgs) => {
        setSentCount(countMissYouToday(msgs, user.uid));
      });
    });

    return () => {
      unsubAuth();
      if (unsubMessages) unsubMessages();
    };
  }, []);

  const triggerFloatingHearts = () => {
    setJustSent(true);
    const baseId = Date.now();
    const burst: FloatingHeart[] = [
      { id: baseId + 1, offsetX: -14 },
      { id: baseId + 2, offsetX: 0 },
      { id: baseId + 3, offsetX: 16 },
    ];
    setHearts((prev) => [...prev, ...burst]);

    setTimeout(() => {
      setHearts((prev) =>
        prev.filter((h) => !burst.some((b) => b.id === h.id))
      );
    }, 950);

    setTimeout(() => setJustSent(false), 2000);
  };

  const handlePress = async () => {
    triggerFloatingHearts();

    if (isLiveCloud && coupleId && authUid) {
      await sendCoupleMessage(coupleId, authUid, authName, {
        type: "miss_you",
        content: `${authName} vừa gửi tín hiệu · Đang nhớ bạn`,
      });
      return;
    }

    const updated = sendMissYouPulse("Bạn");
    setSentCount(countMyMissYouToday(updated));
  };

  return (
    <section className="paper-card relative flex items-center justify-between gap-3 rounded-[22px] px-4 py-3.5">
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
          <Heart className="h-5 w-5 fill-current" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-ink-primary">
            {isLiveCloud ? "Đang nhớ người ấy" : "Đang nhớ Minh Anh"}
          </p>
          <p className="truncate text-xs text-ink-muted">
            {justSent
              ? isLiveCloud
                ? "Đã gửi nỗi nhớ tới người ấy!"
                : "Đã gửi nỗi nhớ tới Minh Anh!"
              : `Đã gửi ${sentCount} lần hôm nay · Nhấn để gửi ôm`}
          </p>
        </div>
      </div>

      <div className="relative shrink-0">
        {hearts.map((heart) => (
          <span
            key={heart.id}
            aria-hidden="true"
            style={{ left: `calc(50% + ${heart.offsetX}px)` }}
            className="animate-float-heart pointer-events-none absolute -top-2 z-10 -translate-x-1/2 text-accent"
          >
            <Heart className="h-4 w-4 fill-current" />
          </span>
        ))}
        <button
          type="button"
          onClick={() => void handlePress()}
          aria-label="Gửi tín hiệu đang nhớ bạn"
          className="inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-xs font-semibold text-white shadow-[0_6px_16px_-6px_rgba(225,29,72,0.55)] transition-transform active:scale-95 hover:bg-accent-hover"
        >
          <Heart className="h-3.5 w-3.5 fill-current" />
          <span>Gửi nhớ bạn</span>
        </button>
      </div>
    </section>
  );
}
