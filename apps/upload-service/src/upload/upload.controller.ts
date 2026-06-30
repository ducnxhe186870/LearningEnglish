import { Controller, Get, Param, Post, Req, Res, UseGuards } from "@nestjs/common";
import type { Request, Response } from "express";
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

  /** Stream the raw uploaded file back to its owner (e.g. to render the image). */
  @Get(":id/file")
  async file(
    @CurrentUser() user: JwtPayload,
    @Param("id") id: string,
    @Res() res: Response,
  ): Promise<void> {
    const obj = await this.uploads.getFileObject(user.sub, id);
    res.setHeader("Content-Type", obj.contentType);
    if (obj.contentLength !== undefined) {
      res.setHeader("Content-Length", String(obj.contentLength));
    }
    res.setHeader("Cache-Control", "private, max-age=300");
    obj.body.pipe(res);
  }
}
