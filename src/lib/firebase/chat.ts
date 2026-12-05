import {
  addDoc,
  collection,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  type Unsubscribe,
} from "firebase/firestore";
import { z } from "zod";
import { getFirebaseDb } from "@/lib/firebase/client";

export const CHAT_MESSAGE_TYPES = ["text", "photo", "audio", "miss_you"] as const;
export type FirestoreChatMessageType = (typeof CHAT_MESSAGE_TYPES)[number];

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
    .max(260_000, "Ảnh quá lớn, vui lòng chọn ảnh nhỏ hơn.")
    .optional(),
  audioUrl: z
    .string()
    .max(260_000, "Đoạn ghi âm hơi dài, bạn thử thu ngắn hơn nhé.")
    .optional(),
  audioDurationSec: z.number().int().min(1).max(300).optional(),
});

function formatTimeLabel(date: Date): string {
  const h = String(date.getHours()).padStart(2, "0");
  const m = String(date.getMinutes()).padStart(2, "0");
  return `${h}:${m}`;
}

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

export function subscribeCoupleMessages(
  coupleId: string,
  onMessages: (messages: FirestoreChatMessage[]) => void
): Unsubscribe {
  const db = getFirebaseDb();
  if (!db) {
    return () => {};
  }

  const q = query(
    collection(db, "couples", coupleId, "messages"),
    orderBy("createdAtMs", "asc")
  );

  return onSnapshot(q, (snap) => {
    const list: FirestoreChatMessage[] = snap.docs.map((d) => {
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
    onMessages(list);
  });
}

export async function sendCoupleMessage(
  coupleId: string,
  senderUid: string,
  senderName: string,
  input: ChatMessageInput
): Promise<FirestoreChatMessage> {
  const db = getFirebaseDb();
  if (!db) {
    throw new Error("Kết nối lưu trữ trực tuyến chưa sẵn sàng.");
  }

  const validated = chatMessageInputSchema.parse(input);
  const now = new Date();
  const createdAtMs = now.getTime();
  const timeLabel = formatTimeLabel(now);

  const payload: Omit<FirestoreChatMessage, "id"> & { createdAt: unknown } = {
    senderId: senderUid,
    senderName: senderName.trim() || "Bạn",
    type: validated.type,
    content: validated.content,
    ...(validated.photoUrl ? { photoUrl: validated.photoUrl } : {}),
    ...(validated.audioUrl ? { audioUrl: validated.audioUrl } : {}),
    ...(validated.audioDurationSec
      ? { audioDurationSec: validated.audioDurationSec }
      : {}),
    timeLabel,
    createdAtMs,
    createdAt: serverTimestamp(),
  };

  const ref = await addDoc(
    collection(db, "couples", coupleId, "messages"),
    payload
  );

  return {
    id: ref.id,
    senderId: payload.senderId,
    senderName: payload.senderName,
    type: payload.type,
    content: payload.content,
    photoUrl: payload.photoUrl,
    audioUrl: payload.audioUrl,
    audioDurationSec: payload.audioDurationSec,
    timeLabel,
    createdAtMs,
  };
}
