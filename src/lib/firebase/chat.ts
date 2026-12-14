import {
  addDoc,
  collection,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  type Unsubscribe,
} from "firebase/firestore";
import {
  CHAT_MESSAGE_TYPES,
  chatMessageInputSchema,
  countMissYouToday,
  type ChatMessageInput,
  type FirestoreChatMessage,
  type FirestoreChatMessageType,
} from "@/lib/domain/chat";
import { getFirebaseDb } from "@/lib/firebase/client";

export { CHAT_MESSAGE_TYPES, chatMessageInputSchema, countMissYouToday };
export type {
  ChatMessageInput,
  FirestoreChatMessage,
  FirestoreChatMessageType,
};

function formatTimeLabel(date: Date): string {
  const h = String(date.getHours()).padStart(2, "0");
  const m = String(date.getMinutes()).padStart(2, "0");
  return `${h}:${m}`;
}

export function subscribeCoupleMessages(
  coupleId: string,
  onMessages: (messages: FirestoreChatMessage[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const db = getFirebaseDb();
  if (!db) {
    return () => {};
  }

  const q = query(
    collection(db, "couples", coupleId, "messages"),
    orderBy("createdAtMs", "asc")
  );

  return onSnapshot(
    q,
    (snap) => {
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
    },
    (err) => {
      onError?.(
        err instanceof Error
          ? err
          : new Error("Không đồng bộ được tin nhắn lúc này.")
      );
    }
  );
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
