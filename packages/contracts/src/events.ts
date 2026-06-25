import type { FileType, VocabularyItem } from "@duancanhan/types";

/**
 * Canonical Redis Pub/Sub channel / event names.
 * Producers and consumers MUST import from here — never hardcode strings.
 */
export const EVENTS = {
  /** Upload service → AI service: an image was uploaded and is ready to analyze. */
  FileUploaded: "file.uploaded",
  /** Upload service → AI service: text was extracted from a document. */
  TextExtracted: "text.extracted",
  /** AI service → Learning service: structured vocabulary is ready to persist. */
  VocabExtracted: "vocab.extracted",
  /** Learning service → Notification service: vocab/flashcards are ready for the user. */
  VocabReady: "vocab.ready",
  /** SR service → Notification service (post-MVP): a review is due. */
  ReviewReminder: "review.reminder",
} as const;

export type EventName = (typeof EVENTS)[keyof typeof EVENTS];

/** Fields shared by every event payload for tracing + AI cost guardrails. */
export interface EventEnvelope {
  /** Correlation id propagated from the originating gateway request. */
  requestId: string;
  /** Owner of the uploaded content. */
  userId: string;
  /** Optional topic the content belongs to. */
  topicId?: string;
  /**
   * Stable hash of the source content. The AI service uses this to skip
   * Gemini calls when an identical document was already processed (dedupe/cache).
   */
  contentHash: string;
}

/** EVENTS.FileUploaded — image stored in R2, awaiting Gemini Vision. */
export interface FileUploadedPayload extends EventEnvelope {
  fileId: string;
  fileType: FileType;
  r2Key: string;
}

/** EVENTS.TextExtracted — document text pulled out, awaiting Gemini Text. */
export interface TextExtractedPayload extends EventEnvelope {
  fileId: string;
  fileType: FileType;
  r2Key: string;
  extractedText: string;
}

/** EVENTS.VocabExtracted — validated vocabulary ready for the Learning service. */
export interface VocabExtractedPayload extends EventEnvelope {
  fileId: string;
  analysisResultId: string;
  items: VocabularyItem[];
}

/** EVENTS.VocabReady — user-facing notification trigger. */
export interface VocabReadyPayload extends EventEnvelope {
  fileId: string;
  vocabCount: number;
}

/** Maps each event name to its payload type for type-safe publish/subscribe helpers. */
export interface EventPayloadMap {
  [EVENTS.FileUploaded]: FileUploadedPayload;
  [EVENTS.TextExtracted]: TextExtractedPayload;
  [EVENTS.VocabExtracted]: VocabExtractedPayload;
  [EVENTS.VocabReady]: VocabReadyPayload;
  [EVENTS.ReviewReminder]: EventEnvelope;
}
