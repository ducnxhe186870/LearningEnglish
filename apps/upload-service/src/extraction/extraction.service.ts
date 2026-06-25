import { Injectable, Logger } from "@nestjs/common";
import { FileType } from "@duancanhan/types";
import mammoth from "mammoth";
import { parseOfficeAsync } from "officeparser";
import pdfParse from "pdf-parse";

/**
 * Extracts plain text from documents. Runs here in the upload/document-processing
 * service — never in the API Gateway. PDF→pdf-parse, DOCX→mammoth, PPTX→officeparser.
 */
@Injectable()
export class ExtractionService {
  private readonly logger = new Logger(ExtractionService.name);

  async extractText(fileType: FileType, buffer: Buffer): Promise<string> {
    switch (fileType) {
      case FileType.Pdf: {
        const result = await pdfParse(buffer);
        return result.text.trim();
      }
      case FileType.Docx: {
        const result = await mammoth.extractRawText({ buffer });
        return result.value.trim();
      }
      case FileType.Pptx: {
        const text = await parseOfficeAsync(buffer);
        return text.trim();
      }
      default:
        this.logger.warn(`No extractor for file type ${fileType}`);
        return "";
    }
  }
}
