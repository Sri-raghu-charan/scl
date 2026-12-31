import { Module } from "@nestjs/common";
import { PlatformAdminController } from "./platform-admin.controller.js";
import { PlatformAdminPolicy } from "./platform-admin.policy.js";
import { PlatformAdminRepository } from "./platform-admin.repository.js";
import { PlatformAdminService } from "./platform-admin.service.js";

@Module({
  controllers: [PlatformAdminController],
  providers: [
    PlatformAdminRepository,
    PlatformAdminPolicy,
    PlatformAdminService,
  ],
})
export class PlatformAdminModule {}
