"use client";

import { useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Lock,
  MapPin,
  Send,
  Users,
} from "lucide-react";
import {
  aggregateReactions,
  canInteractWithMemory,
  normalizeMemoryImages,
  type FirestoreMemory,
} from "@/lib/domain/memories";

const REACTION_OPTIONS = ["❤️", "🔥", "🥹", "✨"] as const;

interface PhotoSwipeViewerProps {
  memories: readonly FirestoreMemory[];
  activeIndex: number;
  viewerUid: string;
  readOnly: boolean;
  onChangeIndex: (index: number) => void;
  onReact: (memory: FirestoreMemory, emoji: string) => Promise<void>;
  onComment: (memory: FirestoreMemory, text: string) => Promise<void>;
}

export function PhotoSwipeViewer({
  memories,
  activeIndex,
  viewerUid,
  readOnly,
  onChangeIndex,
  onReact,
  onComment,
}: PhotoSwipeViewerProps) {
  const [slideIdx, setSlideIdx] = useState(0);
  const [commentText, setCommentText] = useState("");
  const [submittingComment, setSubmittingComment] = useState(false);
  const [interactError, setInteractError] = useState<string | null>(null);

  const safeIndex = Math.min(Math.max(0, activeIndex), Math.max(0, memories.length - 1));
  const memory = memories[safeIndex] ?? null;

  useEffect(() => {
    setSlideIdx(0);
    setCommentText("");
    setInteractError(null);
  }, [safeIndex, memory?.id]);

  if (!memory) {
    return (
      <div className="rounded-[24px] bg-surface-card p-8 text-center shadow-[0_6px_24px_rgba(17,24,39,0.06)]">
        <p className="font-sans text-base font-semibold text-ink-primary">
          Chưa có kỷ niệm nào
        </p>
        <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
          Đăng khung hình đầu tiên của hai người để lưu giữ tại đây.
        </p>
      </div>
    );
  }

  const photos = normalizeMemoryImages(memory);
  const currentSlide = Math.min(slideIdx, Math.max(0, photos.length - 1));
  const currentPhoto = photos[currentSlide] ?? "";
  const canInteract = canInteractWithMemory(memory) && !readOnly;
  const reactionCounts = aggregateReactions(memory.reactionsByUser);
  const myReaction = memory.reactionsByUser[viewerUid] ?? null;

  const handleReactClick = async (emoji: string) => {
    if (!canInteract) return;
    setInteractError(null);
    try {
      await onReact(memory, emoji);
    } catch (err) {
      setInteractError(
        err instanceof Error ? err.message : "Chưa gửi được cảm xúc lúc này."
      );
    }
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canInteract || submittingComment || !commentText.trim()) return;
    setSubmittingComment(true);
    setInteractError(null);
    try {
      await onComment(memory, commentText.trim());
      setCommentText("");
    } catch (err) {
      setInteractError(
        err instanceof Error ? err.message : "Không gửi được bình luận lúc này."
      );
    } finally {
      setSubmittingComment(false);
    }
  };

  return (
    <div className="space-y-4">
      <article className="overflow-hidden rounded-[28px] bg-surface-card shadow-[0_18px_42px_rgba(17,24,39,0.12)]">
        <div className="relative aspect-[4/5] max-h-[440px] w-full bg-surface-subtle">
          {currentPhoto ? (
            <img
              src={currentPhoto}
              alt={memory.title}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-ink-muted">
              Không có ảnh hiển thị
            </div>
          )}

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/45 to-transparent"
          />

          <div className="absolute top-3.5 right-3.5 left-3.5 flex items-center justify-between gap-2 text-xs">
            <span className="inline-flex min-w-0 items-center gap-1.5 rounded-full bg-black/40 px-3 py-1 font-medium text-white backdrop-blur-md">
              <span className="truncate">{memory.authorName}</span>
              <span>·</span>
              <span className="font-mono tabular-nums shrink-0">{memory.date}</span>
            </span>

            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-black/45 px-2.5 py-1 font-medium text-white backdrop-blur-md">
              {memory.isPrivate ? (
                <Lock className="h-3 w-3" />
              ) : (
                <Users className="h-3 w-3" />
              )}
              <span>{memory.isPrivate ? "Riêng tư" : "Chung"}</span>
              {photos.length > 1 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums font-semibold">
                    {currentSlide + 1}/{photos.length}
                  </span>
                </>
              )}
            </span>
          </div>

          {photos.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Ảnh trước"
                onClick={() =>
                  setSlideIdx((prev) => (prev - 1 + photos.length) % photos.length)
                }
                className="absolute top-1/2 left-3 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-md transition-colors hover:bg-black/55"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                aria-label="Ảnh tiếp theo"
                onClick={() => setSlideIdx((prev) => (prev + 1) % photos.length)}
                className="absolute top-1/2 right-3 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-md transition-colors hover:bg-black/55"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          )}
        </div>

        <div className="space-y-2.5 p-5">
          <h2 className="font-sans text-[22px] font-semibold leading-snug text-ink-primary">
            {memory.title}
          </h2>

          {memory.content && (
            <p className="text-sm leading-relaxed text-ink-secondary">
              {memory.content}
            </p>
          )}

          {memory.location && (
            <p className="flex items-center gap-1.5 text-xs text-ink-muted">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-accent" />
              <span>{memory.location}</span>
            </p>
          )}

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              disabled={memories.length <= 1}
              aria-label="Khoảnh khắc trước"
              onClick={() =>
                onChangeIndex((safeIndex - 1 + memories.length) % memories.length)
              }
              className="inline-flex min-h-[40px] items-center gap-1 rounded-full bg-surface-subtle px-3.5 py-1.5 text-xs font-semibold text-ink-primary transition-colors hover:bg-border-hairline disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Trước</span>
            </button>

            <span className="font-mono tabular-nums text-xs font-semibold text-ink-secondary">
              {safeIndex + 1} / {memories.length}
            </span>

            <button
              type="button"
              disabled={memories.length <= 1}
              aria-label="Khoảnh khắc tiếp theo"
              onClick={() => onChangeIndex((safeIndex + 1) % memories.length)}
              className="inline-flex min-h-[40px] items-center gap-1 rounded-full bg-surface-subtle px-3.5 py-1.5 text-xs font-semibold text-ink-primary transition-colors hover:bg-border-hairline disabled:opacity-40"
            >
              <span>Tiếp theo</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </article>

      <section
        aria-label="Cảm xúc và bình luận"
        className="space-y-4 rounded-[24px] bg-surface-card p-4 shadow-[0_4px_20px_rgba(17,24,39,0.05)]"
      >
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            {REACTION_OPTIONS.map((emoji) => {
              const active = myReaction === emoji;
              const count = reactionCounts[emoji] ?? 0;
              return (
                <button
                  key={emoji}
                  type="button"
                  disabled={!canInteract}
                  onClick={() => void handleReactClick(emoji)}
                  aria-label={`Thả cảm xúc ${emoji}`}
                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 py-1 text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                    active
                      ? "bg-accent-soft text-accent-ink ring-1 ring-accent/35"
                      : "bg-surface-subtle/80 text-ink-primary hover:bg-surface-subtle"
                  }`}
                >
                  <span>{emoji}</span>
                  {count > 0 && (
                    <span className="font-mono tabular-nums text-xs font-semibold">
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          {memory.isPrivate && (
            <p className="text-xs text-ink-muted">
              Kỷ niệm riêng tư không mở thả cảm xúc hay bình luận.
            </p>
          )}
        </div>

        <div className="space-y-2.5">
          <h3 className="text-xs font-semibold text-ink-secondary">
            Bình luận ({memory.comments.length})
          </h3>
          {memory.comments.length === 0 ? (
            <p className="text-xs text-ink-muted">Chưa có bình luận nào.</p>
          ) : (
            <ul className="space-y-2">
              {memory.comments.map((comment) => (
                <li
                  key={comment.id}
                  className="rounded-[18px] bg-surface-subtle/75 px-3.5 py-2.5 text-xs leading-relaxed"
                >
                  <span className="font-semibold text-ink-primary">
                    {comment.author}:{" "}
                  </span>
                  <span className="text-ink-secondary">{comment.text}</span>
                </li>
              ))}
            </ul>
          )}

          {interactError && (
            <p role="alert" className="text-xs text-danger">
              {interactError}
            </p>
          )}

          <form onSubmit={(e) => void handleSubmitComment(e)} className="flex gap-2 pt-1">
            <input
              type="text"
              disabled={!canInteract}
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Viết bình luận..."
              className="min-h-[44px] flex-1 rounded-full bg-surface-subtle/80 px-4 py-2 text-sm text-ink-primary placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-accent/35 disabled:cursor-not-allowed disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={!canInteract || submittingComment || !commentText.trim()}
              aria-label="Gửi bình luận"
              className="inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-full bg-accent text-white transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:text-ink-muted"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
