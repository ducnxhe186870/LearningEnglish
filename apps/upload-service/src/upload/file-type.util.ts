import { FileType } from "@duancanhan/types";

const MIME_MAP: Record<string, FileType> = {
  "application/pdf": FileType.Pdf,
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": FileType.Docx,
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": FileType.Pptx,
};

const EXT_MAP: Record<string, FileType> = {
  pdf: FileType.Pdf,
  docx: FileType.Docx,
  pptx: FileType.Pptx,
  png: FileType.Image,
  jpg: FileType.Image,
  jpeg: FileType.Image,
  gif: FileType.Image,
  webp: FileType.Image,
};

/** Resolve our FileType from the multipart mime type, falling back to extension. */
export function detectFileType(mimeType: string, filename: string): FileType | null {
  if (mimeType.startsWith("image/")) {
    return FileType.Image;
  }
  if (MIME_MAP[mimeType]) {
    return MIME_MAP[mimeType];
  }
  const ext = filename.split(".").pop()?.toLowerCase() ?? "";
  return EXT_MAP[ext] ?? null;
}

/** Whether a file type carries extractable text (vs an image for Vision). */
export function isDocument(fileType: FileType): boolean {
  return fileType !== FileType.Image;
}
