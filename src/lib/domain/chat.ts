import { z } from "zod";

export const CHAT_MESSAGE_TYPES = ["text", "photo", "audio", "miss_you"] as const;
export type FirestoreChatMessageType = (typeof CHAT_MESSAGE_TYPES)[number];

export const MAX_CHAT_PHOTO_LEN = 260_000;
export const MAX_CHAT_AUDIO_LEN = 260_000;

export interface FirestoreChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  type: FirestoreChatMessageType;
  content: string;
  photoUrl?: string;
  audioUrl?: string;
  audioDurationSec?: number;
  timeLabel: string;
  createdAtMs: number;
}

export interface ChatMessageInput {
  type: FirestoreChatMessageType;
  content: string;
  photoUrl?: string;
  audioUrl?: string;
  audioDurationSec?: number;
}

export const chatMessageInputSchema = z.object({
  type: z.enum(CHAT_MESSAGE_TYPES),
  content: z.string().trim().min(1, "Tin nhắn không được để trống.").max(1000),
  photoUrl: z
    .string()
    .max(MAX_CHAT_PHOTO_LEN, "Ảnh quá lớn, vui lòng chọn ảnh nhỏ hơn.")
    .optional(),
  audioUrl: z
    .string()
    .max(MAX_CHAT_AUDIO_LEN, "Đoạn ghi âm hơi dài, bạn thử thu ngắn hơn nhé.")
    .optional(),
  audioDurationSec: z.number().int().min(1).max(300).optional(),
});

export function countMissYouToday(
  messages: FirestoreChatMessage[],
  myUid: string,
  nowMs: number = Date.now()
): number {
  const startOfDay = new Date(nowMs);
  startOfDay.setHours(0, 0, 0, 0);
  const startMs = startOfDay.getTime();

  return messages.filter(
    (m) =>
      m.senderId === myUid &&
      m.type === "miss_you" &&
      m.createdAtMs >= startMs
  ).length;
}
