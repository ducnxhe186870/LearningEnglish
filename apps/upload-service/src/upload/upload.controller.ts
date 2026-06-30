import { Controller, Get, Post, Req, UseGuards } from "@nestjs/common";
import type { Request } from "express";
import { CurrentUser, type JwtPayload, JwtAccessGuard } from "../auth/jwt-access.guard";
import { type UploadRecordView, UploadService, type UploadResult } from "./upload.service";

@Controller("uploads")
@UseGuards(JwtAccessGuard)
export class UploadController {
  constructor(private readonly uploads: UploadService) {}

  /** Recent uploads for the current user (with derived status + word count). */
  @Get()
  list(@CurrentUser() user: JwtPayload): Promise<UploadRecordView[]> {
    return this.uploads.listUploads(user.sub);
  }

  /**
   * Streaming multipart upload. The raw request stream is handed to the service
   * (no global body parsing of the file) so it pipes straight to storage.
   */
  @Post()
  upload(@Req() req: Request, @CurrentUser() user: JwtPayload): Promise<UploadResult> {
    return this.uploads.handleUpload(req, user.sub);
  }
}
