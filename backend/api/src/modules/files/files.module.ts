import { Module } from "@nestjs/common";
import { FilesController } from "./files.controller.js";
import { FilesPolicy } from "./files.policy.js";
import { FilesRepository } from "./files.repository.js";
import { FilesService } from "./files.service.js";

@Module({
  controllers: [FilesController],
  providers: [FilesRepository, FilesPolicy, FilesService],
  exports: [FilesService],
})
export class FilesModule {}
