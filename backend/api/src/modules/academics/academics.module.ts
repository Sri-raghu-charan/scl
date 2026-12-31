import { Module } from "@nestjs/common";
import { AcademicsController } from "./academics.controller.js";
import { AcademicsPolicy } from "./academics.policy.js";
import { AcademicsRepository } from "./academics.repository.js";
import { AcademicsService } from "./academics.service.js";

@Module({
  controllers: [AcademicsController],
  providers: [AcademicsRepository, AcademicsPolicy, AcademicsService],
  exports: [AcademicsService],
})
export class AcademicsModule {}
