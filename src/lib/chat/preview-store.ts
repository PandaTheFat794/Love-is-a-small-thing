export type ChatSender = "me" | "partner";
export type ChatMessageType = "text" | "photo" | "miss_you";

export interface CoupleMessage {
  id: string;
  sender: ChatSender;
  type: ChatMessageType;
  content: string;
  photoUrl?: string;
  timeLabel: string;
  createdAt: number;
}

const STORAGE_KEY = "smallthing_chat_messages";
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
  {
    id: "msg-4",
    sender: "partner",
    type: "miss_you",
    content: "Minh Anh vừa gửi một cái ôm · Đang nhớ bạn",
    timeLabel: "13:35",
    createdAt: 4,
  },
];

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
  return appendMessage({
    sender: "me",
    type: "miss_you",
    content: `${senderName} vừa gửi tín hiệu · Đang nhớ bạn`,
  });
}

export function countMyMissYouToday(messages: CoupleMessage[]): number {
  return messages.filter(
    (m) => m.sender === "me" && m.type === "miss_you"
  ).length;
}
