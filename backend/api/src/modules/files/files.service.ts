import { Injectable, NotFoundException } from "@nestjs/common";
import { StorageService } from "../../infrastructure/storage.service.js";
import { FilesRepository } from "./files.repository.js";

@Injectable()
export class FilesService {
  constructor(
    private readonly repo: FilesRepository,
    private readonly storage: StorageService,
  ) {}

  async getSignedAttachmentUrl(
    schoolId: string,
    userId: string,
    attachmentId: string,
  ) {
    const file = await this.repo.getHomeworkAttachment(
      schoolId,
      userId,
      attachmentId,
    );
    if (!file)
      throw new NotFoundException({
        title: "Attachment not found",
        code: "NOT_FOUND",
      });
    const url = await this.storage.createSignedDownloadUrl(
      file.object_key,
      120,
    );
    return {
      url,
      filename: file.original_filename,
      mimeType: file.mime_type,
      expiresInSeconds: 120,
    };
  }
}
