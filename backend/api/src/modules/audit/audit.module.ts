import { Global, Module } from "@nestjs/common";
import { AuditController } from "./audit.controller.js";
import { AuditPolicy } from "./audit.policy.js";
import { AuditRepository } from "./audit.repository.js";
import { AuditService } from "./audit.service.js";

@Global()
@Module({
  controllers: [AuditController],
  providers: [AuditRepository, AuditPolicy, AuditService],
  exports: [AuditService],
})
export class AuditModule {}
