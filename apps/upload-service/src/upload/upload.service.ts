import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  PayloadTooLargeException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { EVENTS } from "@duancanhan/contracts";
import { prisma } from "@duancanhan/database";
import { FileType } from "@duancanhan/types";
import Busboy from "busboy";
import { createHash, randomUUID } from "node:crypto";
import { PassThrough } from "node:stream";
import type { Request } from "express";
import type { UploadConfig } from "../config/configuration";
import { EventPublisher } from "../events/event-publisher.service";
import { ExtractionService } from "../extraction/extraction.service";
import { type StoredObject, StorageService } from "../storage/storage.service";
import { detectFileType, isDocument } from "./file-type.util";

export interface UploadResult {
  fileId: string;
  fileType: FileType;
  r2Key: string;
  contentHash: string;
  extracted: boolean;
}

export interface UploadRecordView {
  id: string;
  fileName: string;
  fileType: string;
  status: "processing" | "done" | "failed";
  wordCount: number;
  uploadedAt: Date;
}

@Injectable()
export class UploadService {
  private readonly logger = new Logger(UploadService.name);
  private readonly maxBytes: number;

  constructor(
    private readonly storage: StorageService,
    private readonly extraction: ExtractionService,
    private readonly events: EventPublisher,
    config: ConfigService,
  ) {
    this.maxBytes = config.getOrThrow<UploadConfig["maxUploadBytes"]>("maxUploadBytes");
  }

  /**
   * Stream a single multipart file straight to object storage (no full-file
   * buffering), persist its metadata, and publish the right pipeline event.
   * Documents are tee'd into a bounded buffer so their text can be extracted.
   */
  handleUpload(req: Request, userId: string): Promise<UploadResult> {
    const requestId = String(req.headers["x-request-id"] ?? randomUUID());

    return new Promise<UploadResult>((resolve, reject) => {
      const busboy = Busboy({
        headers: req.headers,
        limits: { files: 1, fileSize: this.maxBytes },
      });
      let topicId: string | undefined;
      let handled = false;

      busboy.on("field", (name, value) => {
        if (name === "topicId") {
          topicId = value;
        }
      });

      busboy.on("file", (_field, stream, info) => {
        handled = true;
        const { filename, mimeType } = info;
        const fileType = detectFileType(mimeType, filename);
        if (!fileType) {
          stream.resume();
          reject(new BadRequestException(`Unsupported file type: ${mimeType || filename}`));
          return;
        }

        const key = `${userId}/${randomUUID()}/${filename}`;
        const hash = createHash("sha256");
        const toStorage = new PassThrough();
        const docChunks: Buffer[] = [];
        const collectDoc = isDocument(fileType);
        let truncated = false;

        const upload = this.storage.createUpload(
          key,
          toStorage,
          mimeType || "application/octet-stream",
        );

        stream.on("data", (chunk: Buffer) => {
          hash.update(chunk);
          if (collectDoc) {
            docChunks.push(chunk);
          }
        });
        stream.on("limit", () => {
          // Over the size limit: stop feeding storage and abort the in-flight
          // upload so NO (partial) object is ever persisted — the file never
          // reaches its final resting place in the bucket.
          truncated = true;
          stream.unpipe(toStorage);
          toStorage.destroy();
          void upload.abort().catch(() => undefined);
          stream.resume(); // drain the rest of the request so busboy can close
        });
        stream.pipe(toStorage);

        upload
          .done()
          .then(async () => {
            const contentHash = hash.digest("hex");
            const record = await prisma.uploadedFile.create({
              data: { userId, fileName: filename, fileUrl: key, fileType },
            });

            const base = { requestId, userId, topicId, contentHash, fileId: record.id, fileType };

            if (collectDoc) {
              let extractedText = "";
              try {
                extractedText = await this.extraction.extractText(
                  fileType,
                  Buffer.concat(docChunks),
                );
              } catch (err) {
                // A malformed document must not fail the upload — the file is
                // already stored. Publish with empty text; downstream handles it.
                this.logger.warn(`[${requestId}] extraction failed for ${key}: ${String(err)}`);
              }
              await this.events.publish(EVENTS.TextExtracted, {
                ...base,
                r2Key: key,
                extractedText,
              });
            } else {
              await this.events.publish(EVENTS.FileUploaded, { ...base, r2Key: key });
            }

            this.logger.log(`[${requestId}] stored ${key} (${fileType}), published event`);
            resolve({
              fileId: record.id,
              fileType,
              r2Key: key,
              contentHash,
              extracted: collectDoc,
            });
          })
          .catch((err: unknown) => {
            if (truncated) {
              // Guarantee nothing lingers even if a part slipped through.
              void this.storage.deleteObject(key).catch(() => undefined);
              this.logger.warn(`[${requestId}] rejected oversized upload ${key} (aborted storage)`);
              reject(
                new PayloadTooLargeException(
                  `File exceeds limit of ${String(this.maxBytes)} bytes`,
                ),
              );
              return;
            }
            reject(err instanceof Error ? err : new Error(String(err)));
          });
      });

      busboy.on("error", reject);
      busboy.on("close", () => {
        if (!handled) {
          reject(new BadRequestException("No file provided in multipart body"));
        }
      });

      req.pipe(busboy);
    });
  }

  /** Stream a stored file back to its owner (used to display an uploaded image). */
  async getFileObject(userId: string, fileId: string): Promise<StoredObject> {
    const file = await prisma.uploadedFile.findUnique({ where: { id: fileId } });
    if (!file || file.userId !== userId) {
      throw new NotFoundException("File not found");
    }
    return this.storage.getObject(file.fileUrl);
  }

  /** List the user's uploads with a derived status and extracted-word count. */
  async listUploads(userId: string): Promise<UploadRecordView[]> {
    const files = await prisma.uploadedFile.findMany({
      where: { userId },
      orderBy: { uploadedAt: "desc" },
      take: 20,
      include: {
        analysisResult: { select: { status: true } },
        _count: { select: { vocabularies: true } },
      },
    });
    return files.map((f) => {
      const wordCount = f._count.vocabularies;
      const failed = f.analysisResult?.status === "failed";
      const status: UploadRecordView["status"] = failed
        ? "failed"
        : wordCount > 0
          ? "done"
          : "processing";
      return {
        id: f.id,
        fileName: f.fileName,
        fileType: f.fileType,
        status,
        wordCount,
        uploadedAt: f.uploadedAt,
      };
    });
  }
}
