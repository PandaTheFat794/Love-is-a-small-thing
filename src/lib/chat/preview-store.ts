export type ChatSender = "me" | "partner";
export type ChatMessageType = "text" | "photo" | "audio" | "miss_you";

export interface CoupleMessage {
  id: string;
  sender: ChatSender;
  type: ChatMessageType;
  content: string;
  photoUrl?: string;
  audioUrl?: string;
  audioDurationSec?: number;
  timeLabel: string;
  createdAt: number;
}

const STORAGE_KEY = "smallthing_chat_messages";
const MISS_YOU_COUNT_KEY = "smallthing_miss_you_count_v1";
export const CHAT_UPDATED_EVENT = "smallthing:chat-updated";

export const INITIAL_CHAT_MESSAGES: CoupleMessage[] = [
  {
    id: "msg-1",
    sender: "partner",
    type: "text",
    content: "Sáng nay đi làm có mang áo khoác không đó?",
    timeLabel: "08:42",
    createdAt: 1,
  },
  {
    id: "msg-2",
    sender: "me",
    type: "text",
    content: "Có nè, chiều tan làm mình qua đón đi uống ô long nha.",
    timeLabel: "08:45",
    createdAt: 2,
  },
  {
    id: "msg-3",
    sender: "partner",
    type: "photo",
    content: "Quán mới nắng đẹp lắm!",
    photoUrl: "/images/demo/coffee-date.jpg",
    timeLabel: "11:20",
    createdAt: 3,
  },
];

function getLocalTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getMissYouCountToday(): number {
  if (typeof window === "undefined") return 0;
  try {
    const raw = window.localStorage.getItem(MISS_YOU_COUNT_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw) as { date?: string; count?: number };
    if (parsed.date === getLocalTodayKey() && typeof parsed.count === "number") {
      return Math.max(0, parsed.count);
    }
    return 0;
  } catch {
    return 0;
  }
}

export function incrementMissYouCount(): number {
  const next = getMissYouCountToday() + 1;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(
        MISS_YOU_COUNT_KEY,
        JSON.stringify({ date: getLocalTodayKey(), count: next })
      );
      window.dispatchEvent(new Event(CHAT_UPDATED_EVENT));
    } catch {
      // Ignore storage errors
    }
  }
  return next;
}

function formatNowTime(): string {
  const now = new Date();
  const h = String(now.getHours()).padStart(2, "0");
  const m = String(now.getMinutes()).padStart(2, "0");
  return `${h}:${m}`;
}

export function loadMessages(): CoupleMessage[] {
  if (typeof window === "undefined") return INITIAL_CHAT_MESSAGES;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_CHAT_MESSAGES;
    const parsed = JSON.parse(raw) as CoupleMessage[];
    return Array.isArray(parsed) && parsed.length > 0
      ? parsed
      : INITIAL_CHAT_MESSAGES;
  } catch {
    return INITIAL_CHAT_MESSAGES;
  }
}

export function saveMessages(messages: CoupleMessage[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    window.dispatchEvent(new Event(CHAT_UPDATED_EVENT));
  } catch {
    // Ignore quota or private-mode errors
  }
}

export function appendMessage(
  input: Omit<CoupleMessage, "id" | "timeLabel" | "createdAt">
): CoupleMessage[] {
  const current = loadMessages();
  const nextItem: CoupleMessage = {
    ...input,
    id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timeLabel: formatNowTime(),
    createdAt: Date.now(),
  };
  const updated = [...current, nextItem];
  saveMessages(updated);
  return updated;
}

export function sendMissYouPulse(senderName = "Bạn"): CoupleMessage[] {
  void senderName;
  incrementMissYouCount();
  return loadMessages();
}

export function countMyMissYouToday(messages?: CoupleMessage[]): number {
  void messages;
  return getMissYouCountToday();
}
